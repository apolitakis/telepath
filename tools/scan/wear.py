"""Clothes that hang and plates that fit, made round a measured body (see human.py). Meters, y up."""
import bmesh, bpy, cv2
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter

B = lambda p: np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1)      # to Blender
Y = lambda p: np.stack([p[..., 0], p[..., 2], -p[..., 1]], -1)      # and back
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)

def tris(faces):
    out = []
    for f in faces: out += [(f[0], f[i], f[i + 1]) for i in range(1, len(f) - 1) if len({f[0], f[i], f[i + 1]}) == 3]
    return np.array(out, int)
def normals(p, t):
    n = np.zeros_like(p); f = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    for k in range(3): np.add.at(n, t[:, k], f)
    return unit(n)

class Body:
    """What clothes rest on: the body with its smooth under-suit, and which bones each point follows."""
    def __init__(self, h):
        self.h = h; f, _ = h.part('helper-tights'); g, _ = h.part('body'); self.suit = f; self.skin = g; self.P = h.P; self.T = tris(np.concatenate([f, g])); used = np.unique(self.T); self.used = used
        self.tree = cKDTree(h.P[used]); self.who = h.W.argmax(1); self.names = h.names
    def weights(self, p, k=8, only=None):
        used = self.used
        if only is not None: used = used[np.isin(self.who[used], [self.names.index(n) for n in only])]
        t = cKDTree(self.P[used]) if only is not None else self.tree
        d, i = t.query(p, k); w = 1 / (d + .004) ** 2; w /= w.sum(1, keepdims=True); return (self.h.W[used[i]] * w[..., None]).sum(1)
    def hull(self, bones):
        k = [self.names.index(n) for n in bones]; t = self.T[np.isin(self.who[self.T], k).all(1)]; return BVHTree.FromPolygons([Vector(v) for v in B(self.P)], [list(map(int, x)) for x in t])
    def bone(self, n): b = self.h.bones[n]; return b['head'], b['tail']

# ---------- cloth ----------

def shell(body, cuts, ease, levels=1, drop=None):
    """The under-suit cut off by planes, a little larger than the body. cuts: (point, normal, bones it applies to)."""
    h = body.h; me = bpy.data.meshes.new('shell'); used = np.unique(body.suit); at = np.full(len(h.P), -1); at[used] = np.arange(len(used)); me.from_pydata(B(h.P[used]).tolist(), [], [[int(at[v]) for v in dict.fromkeys(f)] for f in body.suit]); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    for point, normal, bones in cuts:
        k = [body.names.index(b) for b in bones]; bm.verts.ensure_lookup_table(); who = body.who[body.used[body.tree.query(Y(np.array([v.co for v in bm.verts])))[1]]]; near = np.isin(who, k)
        geo = [f for f in bm.faces if any(near[v.index] for v in f.verts)]; bm.verts.index_update(); geo = list({e for f in geo for e in f.edges} | {v for f in geo for v in f.verts} | set(geo))
        q, n = Vector(B(np.asarray(point, float))), Vector(B(np.asarray(normal, float))); bmesh.ops.bisect_plane(bm, geom=geo, plane_co=q, plane_no=n, dist=1e-5); bm.verts.index_update(); bm.verts.ensure_lookup_table()
        who = body.who[body.used[body.tree.query(Y(np.array([v.co for v in bm.verts])))[1]]]; gone = [f for f in bm.faces if np.isin(who[[v.index for v in f.verts]], k).any() and (f.calc_center_median() - q).dot(n) > 1e-4]; bmesh.ops.delete(bm, geom=gone, context='FACES')
    loose = [v for v in bm.verts if not v.link_faces]; bmesh.ops.delete(bm, geom=loose, context='VERTS')
    # Only the largest connected piece is the garment.
    seen, best = set(), []
    for f in bm.faces:
        if f in seen: continue
        stack, piece = [f], []
        seen.add(f)
        while stack:
            g = stack.pop(); piece.append(g)
            for e in g.edges:
                for o in e.link_faces:
                    if o not in seen: seen.add(o); stack.append(o)
        if len(piece) > len(best): best = piece
    keep = set(best); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f not in keep], context='FACES'); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if levels: bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=levels, use_grid_fill=True)
    bm.verts.index_update(); p = Y(np.array([v.co for v in bm.verts])); f = [[v.index for v in x.verts] for x in bm.faces]; bm.free(); bpy.data.meshes.remove(me)
    n = normals(p, tris(f)); mid = p[tris(f)].mean((0, 1)); n *= np.sign(((p - mid) * n).sum(1).mean()); e = np.array([ease(q) for q in p]) if callable(ease) else ease
    return smooth(p + n * np.reshape(e, (-1, 1)), f, 2), f

def smooth(p, faces, times, hold=None, much=.5):
    import scipy.sparse as sp
    e = np.array([(a, b) for f in faces for a, b in zip(f, [*f[1:], f[0]])]); n = len(p); A = sp.coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr(); A.data[:] = 1; A = sp.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
    edge = np.zeros(n, bool); edge[rims(faces, flat=True)] = True; hold = edge if hold is None else hold | edge
    for _ in range(times): q = p + (A @ p - p) * much; q[hold] = p[hold]; p = q
    return p

def rims(faces, flat=False):
    """Open edges, as loops of corner numbers."""
    e = {}
    for f in faces:
        for a, b in zip(f, [*f[1:], f[0]]): e[a, b] = 1
    go = {a: b for a, b in e if (b, a) not in e}
    if flat: return np.array(sorted(set(go) | set(go.values())), int)
    loops = []
    while go:
        a, b = go.popitem(); loop = [a]
        while b in go: loop.append(b); b = go.pop(b)
        loops.append(loop)
    return loops

def grow(p, faces, loop, rows):
    """Adds rows of cloth to an open edge. rows: functions from the edge's corners to where the next row lies."""
    base = p[loop]; last = list(loop); n = len(loop); faces = list(faces); out = [p]; at = len(p)
    for r in rows:
        q = r(base); new = list(range(at, at + n)); at += n; out.append(q)
        faces += [[last[i], new[i], new[(i + 1) % n], last[(i + 1) % n]][::1] for i in range(n)]; last = new
    return np.concatenate(out), faces, last

def hang(p, faces, body, steps=70, rounds=9, along=.10, round_=.06, pin=None, stiff=1., bend=.35, gravity=.5, gap=.004, seed=1, solid=None, grip=.5, noise=.0025):
    """Lets cloth settle on the body. along and round_: how much longer and wider it's cut than it lies, which is what folds.
    Lengths are kept by moving both ends of every thread, again and again (position based, all threads at once)."""
    from numpy import bincount
    n = len(p); r = np.random.default_rng(seed); e = np.unique(np.sort(np.array([(x, y) for f in faces for x, y in zip(f, [*f[1:], f[0]])] + [(f[0], f[2]) for f in faces if len(f) == 4] + [(f[1], f[3]) for f in faces if len(f) == 4]), 1), axis=0); real = np.unique(np.sort(np.array([(x, y) for f in faces for x, y in zip(f, [*f[1:], f[0]])]), 1), axis=0)
    # Threads that skip one corner resist bending.
    near = [[] for _ in range(n)]
    for x, y in real: near[x].append(y); near[y].append(x)
    skip = set(); 
    for v, k in enumerate(near):
        if len(k) == 4:
            d = unit(p[k] - p[v]); g = d @ d.T
            for i in range(4):
                j = int(g[i].argmin())
                if g[i, j] < -.75: skip.add((min(k[i], k[j]), max(k[i], k[j])))
    skip = np.array(sorted(skip)) if skip else np.zeros((0, 2), int)
    who = body.who[body.used[body.tree.query(p)[1]]]; axis = np.stack([unit(body.bone(m)[1] - body.bone(m)[0]) for m in body.names]); axis[body.names.index('pelvis')] = [0, 1, 0]; ax = axis[who]
    for m in ('clavicle_l', 'clavicle_r'): ax[who == body.names.index(m)] = [0, 1, 0]
    al, ro = (np.broadcast_to(np.asarray(v, float), n) for v in (along, round_))
    def rest(e): d = p[e[:, 1]] - p[e[:, 0]]; L = np.linalg.norm(d, axis=1); c = np.abs((d / np.maximum(L, 1e-9)[:, None] * ax[e[:, 0]]).sum(1)) ** 2; return L * (1 + c * al[e].mean(1) + (1 - c) * ro[e].mean(1))
    L1, L2 = rest(e), rest(skip); free = np.ones(n) if pin is None else 1 - np.clip(pin, 0, 1)
    # The body as many points with a way out each.
    ts = tris(body.suit) if solid is None else solid[1]; P0 = body.P if solid is None else solid[0]; N0 = normals(P0, ts); w = np.array([(i, j, 5 - i - j) for i in range(6) for j in range(6 - i)]) / 5; S = (P0[ts][:, None] * w[None, :, :, None]).sum(2).reshape(-1, 3); SN = unit((N0[ts][:, None] * w[None, :, :, None]).sum(2)).reshape(-1, 3); c = S.mean(0); SN *= np.sign(((S - c) * SN).sum(1).mean()); tree = cKDTree(S)
    x = p + r.normal(size=p.shape) * noise * free[:, None]; old = x.copy(); dt = 1 / 60
    def pull(x, e, L, k, count):
        d = x[e[:, 1]] - x[e[:, 0]]; l = np.linalg.norm(d, axis=1); m = (d * ((l - L) / np.maximum(l, 1e-9) * k)[:, None]); wa, wb = free[e[:, 0]], free[e[:, 1]]; s = np.maximum(wa + wb, 1e-9); a, b = m * (wa / s)[:, None], -m * (wb / s)[:, None]
        for i in range(3): x[:, i] += (bincount(e[:, 0], a[:, i], n) + bincount(e[:, 1], b[:, i], n)) / count
        return x
    c1 = np.maximum((bincount(e[:, 0], minlength=n) + bincount(e[:, 1], minlength=n)) * .5, 1); c2 = np.maximum((bincount(skip[:, 0], minlength=n) + bincount(skip[:, 1], minlength=n)) * .7, 1) if len(skip) else 1
    for step in range(steps):
        v = (x - old) * .93; old = x.copy(); x = x + (v + np.array([0, -gravity * dt * dt, 0])) * free[:, None]; i = tree.query(x, workers=-1)[1]
        for _ in range(rounds):
            x = pull(x, e, L1, stiff, c1)
            if len(skip): x = pull(x, skip, L2, bend, c2)
            deep = gap - ((x - S[i]) * SN[i]).sum(1); hit = (deep > 0) & (deep < .06); x[hit] += SN[i][hit] * (deep[hit] * np.maximum(free[hit], .0))[:, None]
        x[hit] -= (x - old)[hit] * grip * free[hit][:, None]
    return x

def rounder(p, faces, times=1):
    """Catmull-Clark, for softer folds. Returns corners and faces."""
    me = bpy.data.meshes.new('r'); me.from_pydata(p.tolist(), [], [list(map(int, f)) for f in faces]); o = bpy.data.objects.new('r', me); bpy.context.scene.collection.objects.link(o); m = o.modifiers.new('s', 'SUBSURF'); m.levels = times
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); q = e.to_mesh(); out = np.array([v.co for v in q.vertices]), [list(f.vertices) for f in q.polygons]; e.to_mesh_clear(); bpy.data.objects.remove(o, do_unlink=True); return out

def cloth_uv(p, faces, angle=66):
    """Flat places for cloth in meters. Returns corners, triangles, uv, with corners doubled where the cloth is cut."""
    me = bpy.data.meshes.new('u'); me.from_pydata(B(p).tolist(), [], [list(map(int, f)) for f in faces]); o = bpy.data.objects.new('u', me); sc = bpy.context.scene; sc.collection.objects.link(o)
    for x in bpy.data.objects: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=np.radians(angle), island_margin=.002, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
    n = len(me.loops); uv = np.empty(n * 2, np.float32); me.uv_layers.active.uv.foreach_get('vector', uv); uv = uv.reshape(-1, 2).astype(np.float64); vi = np.empty(n, np.int32); me.loops.foreach_get('vertex_index', vi); me.calc_loop_triangles(); T = np.array([t.loops for t in me.loop_triangles]); bpy.data.objects.remove(o, do_unlink=True)
    q, w = p[vi[T]], uv[T]; a3 = np.linalg.norm(np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]), axis=1); d1, d2 = w[:, 1] - w[:, 0], w[:, 2] - w[:, 0]; a2 = np.abs(d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]); uv *= np.sqrt(a3.sum() / a2.sum())
    key, first, back = np.unique(np.c_[vi, (uv * 20000).round()], axis=0, return_index=True, return_inverse=True); return vi[first], back.ravel()[T], uv[first]

def hem(p, faces, loop, wide=.012, thick=.004, snug=1.):
    """Turns an open edge in, so that cloth has a thickness where it ends. snug: how far an elastic draws it together."""
    q = p[loop]; mid = q.mean(0); far = np.linalg.norm(q - mid, axis=1).mean(); axis = np.linalg.svd(q - mid)[2][2]; flat = np.abs((q - mid) @ axis).mean() < .16 * far; inner = np.delete(np.arange(len(p)), loop); inner = p[inner[np.argsort(np.linalg.norm(p[inner] - mid, axis=1))[:len(loop) * 4]]].mean(0)
    if flat:
        # A sleeve or a skirt ends in one plane, near enough. The edge is evened out, and everything follows the plane.
        for _ in range(5): q = q * .5 + (np.roll(q, 1, 0) + np.roll(q, -1, 0)) * .25
        axis = axis * np.sign((mid - inner) @ axis); e = q - mid; h = e @ axis; q = mid + (e - h[:, None] * axis) * snug + (h * .5)[:, None] * axis; out = unit((e - h[:, None] * axis)); away = np.broadcast_to(axis, q.shape); p = p.copy(); p[loop] = q
    else:
        out = normals(p, tris(faces))[loop]; along = unit(np.roll(q, -1, 0) - np.roll(q, 1, 0)); away = unit(np.cross(along, out)); away = away * np.sign(((q - p.mean(0)) * away).sum(1).mean())
    return grow(p, faces, loop, [lambda b: b + away * thick * .5 - out * thick * .5, lambda b: b - out * thick * 1.6, lambda b: b - out * thick * 1.8 - away * wide])[:2]

# ---------- plates ----------

def plate(body, bones, a, b, front, span, along=(0, 1), off=.012, thick=.012, n=(26, 30), corner=.10, soften=1.6, bulge=0., taper=(1, 1), lift=None, least=0., near=None):
    """A hard shell round the line a-b, a being the upper end. front: which way its middle faces. span: half angles in degrees (right, left).
    Returns points [rows, columns, 3] with a rounded edge that turns in."""
    a, b, front = (np.asarray(x, float) for x in (a, b, front)); axis = unit(b - a); front = unit(front - axis * front.dot(axis)); side = np.cross(-axis, front); hull = near or body.hull(bones); L = np.linalg.norm(b - a)
    v = np.linspace(0, 1, n[1]); u = np.linspace(-1, 1, n[0]); U, V = np.meshgrid(u, v); e = V * 2 - 1
    # Rounded corners: the ends draw in where the sides end, and the other way round.
    round_u = 1 - corner * np.abs(e) ** 8; round_v = 1 - corner * np.abs(U) ** 8; wide = taper[0] + (taper[1] - taper[0]) * V; th = np.radians(np.where(U < 0, span[0], span[1]) * U * round_u * wide); t = along[0] + (along[1] - along[0]) * (e * round_v + 1) / 2
    d = np.cos(th)[..., None] * front + np.sin(th)[..., None] * side; o = a + axis * (t * L)[..., None]; r = np.zeros(U.shape)
    for i in np.ndindex(U.shape):
        q, dd = Vector(B(o[i])), Vector(B(d[i])); far = 0.
        for _ in range(4):
            hit, _, _, dist = hull.ray_cast(q, dd, .5)
            if hit is None: break
            far += dist + 1e-4; q = hit + dd * 1e-4
        r[i] = far
    bad = r <= 0; r[bad] = np.median(r[~bad]) if (~bad).any() else .06; s = gaussian_filter(r, soften * 1.5, mode='nearest'); r = np.maximum(gaussian_filter(np.maximum(r, s), soften, mode='nearest'), least) + off + bulge * (1 - U ** 2) * (1 - e ** 2)
    if lift is not None: r = r + lift(U, V)
    return rim(o + d * r[..., None], d, thick)

def under(p, f, q, g, gap=.008, reach=.06):
    """Presses one cloth in where another lies over it."""
    t = tris(g); n = normals(q, t); m = q[t].mean((0, 1)); n *= np.sign((n * (q - m)).sum(1).mean()); w = np.array([(1, 1, 1), (2, 1, 0), (0, 2, 1), (1, 0, 2)]) / 3; Q = np.concatenate([q, (q[t][:, None] * w[None, :, :, None]).sum(2).reshape(-1, 3)]); N = unit(np.concatenate([n, (n[t][:, None] * w[None, :, :, None]).sum(2).reshape(-1, 3)])); tree = cKDTree(Q); p = p.copy()
    for _ in range(3):
        d, i = tree.query(p); high = ((p - Q[i]) * N[i]).sum(1); bad = (d < reach) & (high > -gap); p[bad] -= N[i][bad] * (high + gap)[bad][:, None]; s = smooth(p, f, 1); p[bad] = s[bad]
    return p

def rim(top, d, thick, soft=.0016):
    """Turns the edge of a surface in: a small round, then its thickness."""
    d = np.broadcast_to(d, top.shape)
    def ring(p, d, out, down):
        q = np.pad(p, ((1, 1), (1, 1), (0, 0)), 'edge'); dq = np.pad(d, ((1, 1), (1, 1), (0, 0)), 'edge')
        q[1:-1, 0] -= unit(p[:, 1] - p[:, 0]) * out; q[1:-1, -1] += unit(p[:, -1] - p[:, -2]) * out; q[0, 1:-1] -= unit(p[1] - p[0]) * out; q[-1, 1:-1] += unit(p[-1] - p[-2]) * out
        for c, w, x, y in ((np.s_[0, 0], np.s_[1, 1], np.s_[0, 1], np.s_[1, 0]), (np.s_[0, -1], np.s_[1, -2], np.s_[0, -2], np.s_[1, -1]), (np.s_[-1, 0], np.s_[-2, 1], np.s_[-1, 1], np.s_[-2, 0]), (np.s_[-1, -1], np.s_[-2, -2], np.s_[-1, -2], np.s_[-2, -1])): q[c] = q[w] + (q[x] - q[w] + q[y] - q[w]) * .6
        m = np.ones(q.shape[:2], bool); m[1:-1, 1:-1] = False; q[m] -= dq[m] * down; return q, dq
    p, d = ring(top, d, soft, soft * .55); p, d = ring(p, d, soft * .45, soft * 1.3); return ring(p, d, 0., thick)[0]

def dome(center, size, az, el, n=(30, 22), off=0., thick=.006, shape=None, corner=.06, power=2.3):
    """A shell round a head. size: half its width, height and depth. az, el: degrees from straight ahead. shape: extra reach at (az, el)."""
    u, v = np.meshgrid(np.linspace(-1, 1, n[0]), np.linspace(1, -1, n[1])); ru, rv = 1 - corner * np.abs(v) ** 8, 1 - corner * np.abs(u) ** 8
    a = np.radians((az[0] + az[1]) / 2 + (az[1] - az[0]) / 2 * u * ru); e = np.radians((el[0] + el[1]) / 2 + (el[1] - el[0]) / 2 * v * rv); d = np.stack([np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)], -1)
    r = (np.abs(d / np.asarray(size)) ** power).sum(-1) ** (-1 / power) + off
    if shape: r = r + shape(np.degrees(a), np.degrees(e))
    return rim(np.asarray(center) + d * r[..., None], d, thick)

def block(center, right, up, size, n=(10, 10), corner=.12, puff=.0):
    """A pouch or a box: right and up say how it sits, size is width, height, depth."""
    right, up = unit(np.asarray(right, float)), unit(np.asarray(up, float)); out = np.cross(right, up); u, v = np.meshgrid(np.linspace(-1, 1, n[0]), np.linspace(1, -1, n[1])); w, h, t = size
    x, y = u * (1 - corner * np.abs(v) ** 6), v * (1 - corner * np.abs(u) ** 6); top = np.asarray(center) + right * (x * w / 2)[..., None] + up * (y * h / 2)[..., None] + out * (t + puff * (1 - u ** 4) * (1 - v ** 4))[..., None]; return rim(top, out, t, .003)

def rod(a, b, r, n=12, cap=True, r2=None):
    """A plain bar with softened ends. Corners, triangles, places."""
    a, b = np.asarray(a, float), np.asarray(b, float); d = unit(b - a); s = unit(np.cross(d, [.3, .9, .1])); q = np.cross(d, s); r2 = r if r2 is None else r2; L = np.linalg.norm(b - a); rows = [(0, 0), (0, r * .8), (r * .2, r), (L - r2 * .2, r2), (L, r2 * .8), (L, 0)]; th = np.linspace(0, 2 * np.pi, n + 1)
    p = np.array([[a + d * h + (s * np.cos(t) + q * np.sin(t)) * k for t in th] for h, k in rows]); uv = np.array([[[t * r, h] for t in th] for h, _ in rows]); i = np.arange(p.shape[0] * p.shape[1]).reshape(p.shape[:2]); f = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4); t = np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]]); return p.reshape(-1, 3), t, uv.reshape(-1, 2)
