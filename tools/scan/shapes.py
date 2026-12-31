"""Shapes for the scanned corner, as plain arrays. Game axes: x east, y up, z south, meters.

Large faces go into the light map ("map"), small ones carry their light in their corners ("prop").
Every face has texture coordinates in meters, so a scan always shows at its real size.
"""
import json, struct
import numpy as np

class Bag:
    """Corners and triangles of one material."""
    def __init__(s): s.p, s.n, s.uv, s.uv1, s.c, s.t, s.count = [], [], [], [], [], [], 0
    def add(s, p, n, uv, t, uv1=None, c=None):
        k = len(p); s.p.append(np.asarray(p, np.float32)); s.n.append(np.asarray(n, np.float32)); s.uv.append(np.asarray(uv, np.float32))
        s.uv1.append(np.zeros((k, 2), np.float32) if uv1 is None else np.array(np.broadcast_to(np.asarray(uv1, np.float32), (k, 2))))
        s.c.append(np.ones((k, 3), np.float32) if c is None else np.broadcast_to(np.asarray(c, np.float32), (k, 3)))
        s.t.append(np.asarray(t, np.int64).reshape(-1, 3) + s.count); s.count += k
    def done(s): return {k: np.concatenate(getattr(s, k)) for k in ('p', 'n', 'uv', 'uv1', 'c', 't')}

BAGS: dict[str, Bag] = {}
CHARTS = []  # faces that want a piece of the light map: (material, first corner, corners in chart axes, meters wide, high, density)
def bag(mat): return BAGS.setdefault(mat, Bag())
rng = np.random.default_rng(20261231)
def V(*a): return np.array(a, np.float64)
def unit(a): return a / (np.linalg.norm(a) + 1e-12)

# Tints a prop can have, in linear light. The shader has the same list, by number.
TINTS = {'none': 0, 'white': 1, 'cream': 2, 'grey': 3, 'dark': 4, 'black': 5, 'green': 6, 'blue': 7, 'red': 8, 'yellow': 9, 'teal': 10, 'brown': 11, 'alu': 12, 'orange': 13, 'pink': 14, 'iron': 15}

def density(c):
    """Pixels of light map per meter: most where the judge stands."""
    x, y, z = c
    if y > 9: return 5 if y > 24 else 8
    if -14 < z < 9: return 30 if y < 4.2 else 16
    return 14 if z > -30 else 6

def quad(mat, a, b, c, d, uv=None, grp='map', tint='none', n=None, cut=None, dens=None):
    """a, b, c, d go round against the clock seen from the front, a at the lower left. uv is in meters."""
    a, b, c, d = [np.asarray(q, np.float64) for q in (a, b, c, d)]
    w, h = np.linalg.norm(b - a), np.linalg.norm(d - a)
    if w < 1e-6 or h < 1e-6: return
    n = unit(np.cross(b - a, d - a)) if n is None else n
    if uv is None: uv = world_uv(a, b, d, n, w, h)
    if grp == 'prop':
        cut = cut or .45; nu, nv = max(1, int(np.ceil(w / cut))), max(1, int(np.ceil(h / cut)))
    else: nu = nv = 1
    i, j = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1)); i, j = i.ravel()[:, None], j.ravel()[:, None]
    p = (a * (1 - i) + b * i) * (1 - j) + (d * (1 - i) + c * i) * j
    u = (uv[0] * (1 - i) + uv[1] * i) * (1 - j) + (uv[3] * (1 - i) + uv[2] * i) * j
    k = np.arange((nu + 1) * (nv + 1)).reshape(nv + 1, nu + 1)
    t = np.stack([k[:-1, :-1], k[:-1, 1:], k[1:, 1:], k[:-1, :-1], k[1:, 1:], k[1:, :-1]], -1).reshape(-1, 3)
    g = bag(f'{mat}|{grp}')
    if grp == 'map': CHARTS.append((f'{mat}|map', g.count, np.array([[0, 0], [1, 0], [0, 1], [1, 1]]), w, h, dens or density((a + c) / 2)))
    g.add(p, np.tile(n, (len(p), 1)), u, t, uv1=(TINTS[tint], 0))

def world_uv(a, b, d, n, w, h):
    """Texture laid in the world's own axes, so that neighbors fit together."""
    ax = np.abs(n)
    if ax[1] > .7: f = lambda q: V(q[0], -q[2])
    elif ax[0] > ax[2]: f = lambda q: V(-q[2] * np.sign(n[0]), q[1])
    else: f = lambda q: V(q[0] * np.sign(n[2]), q[1])
    c = b + d - a
    return np.array([f(a), f(b), f(c), f(d)])

def box(mat, x0, y0, z0, x1, y1, z1, bevel=0., grp='prop', skip='', tint='none', cut=None, dens=None, m=None):
    """A box with softened edges. skip leaves faces out: e w u d s n for east, west, up, down, south, north. m moves it: a function of points and of directions."""
    lo, hi = np.minimum([x0, y0, z0], [x1, y1, z1]).astype(float), np.maximum([x0, y0, z0], [x1, y1, z1]).astype(float)
    b = min(bevel, *(hi - lo) * .45); X0, Y0, Z0 = lo; X1, Y1, Z1 = hi
    mv = m or (lambda q, d=False: q)
    f = {
        's': [(X0 + b, Y0 + b, Z1), (X1 - b, Y0 + b, Z1), (X1 - b, Y1 - b, Z1), (X0 + b, Y1 - b, Z1)], 'n': [(X1 - b, Y0 + b, Z0), (X0 + b, Y0 + b, Z0), (X0 + b, Y1 - b, Z0), (X1 - b, Y1 - b, Z0)],
        'e': [(X1, Y0 + b, Z1 - b), (X1, Y0 + b, Z0 + b), (X1, Y1 - b, Z0 + b), (X1, Y1 - b, Z1 - b)], 'w': [(X0, Y0 + b, Z0 + b), (X0, Y0 + b, Z1 - b), (X0, Y1 - b, Z1 - b), (X0, Y1 - b, Z0 + b)],
        'u': [(X0 + b, Y1, Z1 - b), (X1 - b, Y1, Z1 - b), (X1 - b, Y1, Z0 + b), (X0 + b, Y1, Z0 + b)], 'd': [(X0 + b, Y0, Z0 + b), (X1 - b, Y0, Z0 + b), (X1 - b, Y0, Z1 - b), (X0 + b, Y0, Z1 - b)]}
    N = {'s': (0, 0, 1), 'n': (0, 0, -1), 'e': (1, 0, 0), 'w': (-1, 0, 0), 'u': (0, 1, 0), 'd': (0, -1, 0)}
    uvs, chart = {}, {}
    for k, q in f.items():
        q = [np.array(v, float) for v in q]; n = np.array(N[k], float)
        o = (lo + hi) / 2 if m else np.zeros(3)
        uvs[k] = world_uv(q[0], q[1], q[3], n, 0, 0) if not m else world_uv(q[0] - o, q[1] - o, q[3] - o, n, 0, 0)
        if k not in skip:
            chart[k] = len(CHARTS)
            quad(mat, *[mv(v) for v in q], uv=uvs[k], grp=grp, tint=tint, n=mv(n, True) if m else n, cut=cut, dens=dens)
    if not b: return
    # The edges between faces take both faces' directions, so light runs softly round them.
    g = bag(f'{mat}|{grp}')
    for A, B in ('se', 'en', 'nw', 'ws', 'su', 'eu', 'nu', 'wu', 'sd', 'ed', 'nd', 'wd'):
        if A in skip or B in skip: continue
        qa, qb = [np.array(v, float) for v in f[A]], [np.array(v, float) for v in f[B]]
        pairs = sorted(((np.linalg.norm(p - q), i, j) for i, p in enumerate(qa) for j, q in enumerate(qb)))[:2]
        (_, i0, j0), (_, i1, j1) = pairs
        P = [qa[i0], qa[i1], qb[j1], qb[j0]]; na, nb = np.array(N[A], float), np.array(N[B], float)
        order = [i0, i1, i1, i0]; ns = [na, na, nb, nb]; uv = [uvs[A][i0], uvs[A][i1], uvs[A][i1] + b, uvs[A][i0] + b]
        if np.dot(np.cross(P[1] - P[0], P[3] - P[0]), na + nb) < 0: P, ns, uv, order = P[::-1], ns[::-1], uv[::-1], order[::-1]
        k = g.count; g.add([mv(v) for v in P], [mv(v, True) for v in ns], uv, [[0, 1, 2], [0, 2, 3]], uv1=(TINTS[tint], 0))
        if grp == 'map': EDGES.append((f'{mat}|map', k, chart[A], [(0, 1, 3, 2)[i] for i in order]))
EDGES = []  # softened edges in the light map borrow light from the nearest face

def turn(at, yaw=0., pitch=0., roll=0., scale=1.):
    """Moves a thing: roll, pitch, yaw in degrees, then to its place."""
    y, p, r = np.radians([yaw, pitch, roll])
    R = np.array([[np.cos(y), 0, np.sin(y)], [0, 1, 0], [-np.sin(y), 0, np.cos(y)]]) @ np.array([[1, 0, 0], [0, np.cos(p), -np.sin(p)], [0, np.sin(p), np.cos(p)]]) @ np.array([[np.cos(r), -np.sin(r), 0], [np.sin(r), np.cos(r), 0], [0, 0, 1]])
    at = np.asarray(at, float)
    return lambda q, d=False: R @ q if d else R @ (np.asarray(q, float) * scale) + at

def tube(mat, pts, r, seg=8, tint='none', cap=False, step=.5, m=None, grp='prop', uv1=None, round_corners=0):
    """A pipe or cable along points."""
    P = [np.asarray(q, float) for q in pts]
    if round_corners:
        Q = [P[0]]
        for a, b, c in zip(P, P[1:], P[2:]):
            k = min(round_corners, np.linalg.norm(b - a) * .49, np.linalg.norm(c - b) * .49); s, e = b + unit(a - b) * k, b + unit(c - b) * k
            Q += [s * (1 - t) ** 2 + 2 * b * t * (1 - t) + e * t * t for t in np.linspace(0, 1, 5)]
        P = Q + [P[-1]]
    Q = [P[0]]
    for a, b in zip(P, P[1:]):
        k = max(1, int(np.ceil(np.linalg.norm(b - a) / step))); Q += [a + (b - a) * i / k for i in range(1, k + 1)]
    P = np.array([(m(q) if m else q) for q in Q]); keep = np.r_[True, np.linalg.norm(np.diff(P, axis=0), axis=1) > 1e-6]; P = P[keep]
    T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-12
    u = unit(np.cross(T[0], [0, 1, 0] if abs(T[0][1]) < .9 else [1, 0, 0])); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    ang = np.linspace(0, 2 * np.pi, seg + 1); ps, ns, uvs = [], [], []
    rr = np.broadcast_to(r, len(P)) if np.ndim(r) == 0 else np.interp(np.linspace(0, 1, len(P)), np.linspace(0, 1, len(r)), r)
    for i, (p, t) in enumerate(zip(P, T)):
        u = unit(u - t * np.dot(u, t)); w = np.cross(t, u)
        d = np.cos(ang)[:, None] * u + np.sin(ang)[:, None] * w; ps.append(p + d * rr[i]); ns.append(d); uvs.append(np.stack([ang * max(rr[i], .004), np.full(seg + 1, L[i])], 1))
    k = np.arange(len(P) * (seg + 1)).reshape(len(P), seg + 1)
    t = np.stack([k[:-1, :-1], k[1:, 1:], k[1:, :-1], k[:-1, :-1], k[:-1, 1:], k[1:, 1:]], -1).reshape(-1, 3)
    ps, ns = np.concatenate(ps), np.concatenate(ns)
    f = np.cross(ps[t[0][1]] - ps[t[0][0]], ps[t[0][2]] - ps[t[0][0]])
    if np.dot(f, ns[t[0][0]]) < 0: t = t[:, ::-1]
    g = bag(f'{mat}|{grp}'); g.add(ps, ns, np.concatenate(uvs), t, uv1=uv1 if uv1 is not None else (TINTS[tint], 0))
    if cap:
        for i, s in ((0, -1), (len(P) - 1, 1)): disc(mat, P[i], T[i] * s, rr[i], seg, tint, grp)

def disc(mat, at, n, r, seg=16, tint='none', grp='prop', uv1=None, r0=0.):
    n = unit(np.asarray(n, float)); u = unit(np.cross([0, 1, 0] if abs(n[1]) < .9 else [1, 0, 0], n)); w = np.cross(n, u)
    ang = np.linspace(0, 2 * np.pi, seg + 1)[:-1]; d = np.cos(ang)[:, None] * u + np.sin(ang)[:, None] * w; at = np.asarray(at, float)
    uv = np.stack([np.cos(ang), np.sin(ang)], 1)
    if r0: p = np.r_[at + d * r0, at + d * r]; U = np.r_[uv * r0, uv * r]; t = [[i, i + seg, (i + 1) % seg + seg] for i in range(seg)] + [[i, (i + 1) % seg + seg, (i + 1) % seg] for i in range(seg)]
    else: p = np.r_[[at], at + d * r]; U = np.r_[[[0, 0]], uv * r]; t = [[0, i + 1, (i + 1) % seg + 1] for i in range(seg)]
    bag(f'{mat}|{grp}').add(p, np.tile(n, (len(p), 1)), U, t, uv1=uv1 if uv1 is not None else (TINTS[tint], 0))

def lathe(mat, profile, at, seg=24, tint='none', m=None, grp='prop', smooth=True):
    """Turns a profile of (radius, height) round the upright axis. The outside is to the right going up."""
    pr = np.asarray(profile, float); at = np.asarray(at, float); ang = np.linspace(0, 2 * np.pi, seg + 1)
    d = np.gradient(pr, axis=0); nr, ny = d[:, 1], -d[:, 0]; l = np.hypot(nr, ny) + 1e-9; nr, ny = nr / l, ny / l
    L = np.r_[0, np.cumsum(np.hypot(*np.diff(pr, axis=0).T))]; ps, ns, uv = [], [], []
    for (r, h), a, b, s in zip(pr, nr, ny, L):
        ps.append(np.stack([np.cos(ang) * r, np.full(seg + 1, h), np.sin(ang) * r], 1)); ns.append(np.stack([np.cos(ang) * a, np.full(seg + 1, b), np.sin(ang) * a], 1)); uv.append(np.stack([ang * pr[:, 0].max(), np.full(seg + 1, s)], 1))
    k = np.arange(len(pr) * (seg + 1)).reshape(len(pr), seg + 1)
    t = np.stack([k[:-1, :-1], k[1:, :-1], k[1:, 1:], k[:-1, :-1], k[1:, 1:], k[:-1, 1:]], -1).reshape(-1, 3)
    ps, ns = np.concatenate(ps), np.concatenate(ns)
    if m: ps, ns = np.array([m(q) for q in ps]), np.array([m(q, True) for q in ns])
    bag(f'{mat}|{grp}').add(ps + at, ns, np.concatenate(uv), t, uv1=(TINTS[tint], 0))

def wall(mat, axis, at, face, u0, v0, u1, v1, holes=(), depth=.2, reveal=None, grp='map', dens=None):
    """An upright wall with holes. axis 'x' stands at x = at and runs along z, 'z' the other way. face is +1 or -1. holes are (u0, v0, u1, v1), with their sides going in by depth."""
    us = sorted({u0, u1, *[h[0] for h in holes], *[h[2] for h in holes]}); vs = sorted({v0, v1, *[h[1] for h in holes], *[h[3] for h in holes]})
    P = (lambda u, v, d=0.: V(at + d * face, v, u)) if axis == 'x' else (lambda u, v, d=0.: V(u, v, at + d * face))
    flip = (face > 0) == (axis == 'x')
    def q(a, b, c, d, m=mat): quad(m, *((b, a, d, c) if flip else (a, b, c, d)), grp=grp, dens=dens)
    for v, w in zip(vs, vs[1:]):
        run = None
        for a, b in zip(us, us[1:]):
            inside = any(h[0] <= a + 1e-6 and h[2] >= b - 1e-6 and h[1] <= v + 1e-6 and h[3] >= w - 1e-6 for h in holes)
            if inside:
                if run is not None: q(P(run, v), P(a, v), P(a, w), P(run, w)); run = None
            elif run is None: run = a
        if run is not None: q(P(run, v), P(us[-1], v), P(us[-1], w), P(run, w))
    r = reveal or mat
    for a, v, b, w in holes:
        if depth <= 0: continue
        for A, B in (((b, v), (a, v)), ((a, w), (b, w)), ((a, v), (a, w)), ((b, w), (b, v))): q(P(*A), P(*B), P(*B, -depth), P(*A, -depth), r)

def pack(size):
    """Finds every face a place in the light map. Returns how much is used."""
    pad = 2; W, H = size; items = []
    for i, (mat, first, uv, w, h, dens) in enumerate(CHARTS):
        a, b = max(2, int(np.ceil(w * dens))), max(2, int(np.ceil(h * dens))); a, b = min(a, W - 2 * pad), min(b, W - 2 * pad)
        items.append((b, a, i, False) if a >= b else (a, b, i, True))
    items.sort(reverse=True); x = y = shelf = 0; used = 0
    first_uv, by_chart = {}, {}
    for h, w, i, t in items:
        if x + w + 2 * pad > W: x = 0; y += shelf; shelf = 0
        if shelf == 0: shelf = h + 2 * pad
        if y + shelf > H: raise RuntimeError(f'the light map is too small, {used / W / H:.0%} used')
        mat, first, uv, *_ = CHARTS[i]; c = uv[:, ::-1] if t else uv
        # Pixel middles, so that light doesn't bleed over the edge.
        g = np.stack([(x + pad + .5 + c[:, 0] * (w - 1)) / W, (y + pad + .5 + c[:, 1] * (h - 1)) / H], 1)
        first_uv.setdefault(mat, {})[first] = by_chart[i] = g; used += (w + 2 * pad) * (h + 2 * pad); x += w + 2 * pad
    for mat, first, chart, order in EDGES: first_uv[mat][first] = by_chart[chart][order]
    return first_uv, used / W / H, (y + shelf) / H

def write_glb(path, meshes, extra=None):
    """meshes: name -> dict of p, n, uv, uv1, t and maybe c (0 to 1) , j, w. One mesh each, material by name."""
    blob = bytearray(); views, acc, ms, mats, nodes = [], [], [], [], []
    def put(a, comp, typ, target, mm=False, norm=False):
        while len(blob) % 4: blob.append(0)
        b = a.tobytes(); views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(b), 'target': target}); blob.extend(b)
        d = {'bufferView': len(views) - 1, 'componentType': comp, 'count': len(a) if typ != 'SCALAR' else a.size, 'type': typ}
        if norm: d['normalized'] = True
        if mm: d['min'], d['max'] = a.min(0).tolist(), a.max(0).tolist()
        acc.append(d); return len(acc) - 1
    for name, g in meshes.items():
        at = {'POSITION': put(g['p'].astype('<f4'), 5126, 'VEC3', 34962, True), 'NORMAL': put(g['n'].astype('<f4'), 5126, 'VEC3', 34962), 'TEXCOORD_0': put(g['uv'].astype('<f4'), 5126, 'VEC2', 34962), 'TEXCOORD_1': put(g['uv1'].astype('<f4'), 5126, 'VEC2', 34962)}
        if 'light' in g: at['COLOR_0'] = put((np.clip(np.c_[g['light'], np.ones(len(g['light']))], 0, 1) * 65535 + .5).astype('<u2'), 5123, 'VEC4', 34962, norm=True)
        idx = put(g['t'].astype('<u4').ravel(), 5125, 'SCALAR', 34963)
        mats.append({'name': name}); ms.append({'name': name, 'primitives': [{'attributes': at, 'indices': idx, 'material': len(mats) - 1}]}); nodes.append({'mesh': len(ms) - 1, 'name': name})
    while len(blob) % 4: blob.append(0)
    js = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}], 'nodes': nodes, 'meshes': ms, 'materials': mats, 'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': len(blob)}]}
    j = json.dumps(js, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(j) + 8 + len(blob)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(blob), b'BIN\0') + bytes(blob))
