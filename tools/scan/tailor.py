"""What a tailor and a long day add to cloth: folds where it's pulled, seams with stitches, and ends that are clean. Meters, y up.

A place on a garment is said as on a pipe: how far down a limb or the trunk, and how far round it, in degrees from the front.
"""
import numpy as np
from mathutils import Vector
from scipy.ndimage import gaussian_filter, maximum_filter
from scipy.spatial import cKDTree
import wear as W
unit, V = W.unit, lambda *a: np.array(a, float)

class Pipe:
    """A limb or the trunk, from a down to b. front: where 0 degrees looks. round_: its usual radius."""
    def __init__(self, a, b, front, round_, side=1):
        self.a, self.b = np.asarray(a, float), np.asarray(b, float); self.d = unit(self.b - self.a); f = np.asarray(front, float); self.f = unit(f - self.d * (f @ self.d)); self.s = np.cross(self.d, self.f); self.s *= np.sign(self.s[0] * side) or 1; self.long = np.linalg.norm(self.b - self.a); self.r = round_
    def of(self, p): q = p - self.a; return q @ self.d, np.degrees(np.arctan2(q @ self.s, q @ self.f)), np.hypot(q @ self.s, q @ self.f)
    def way(self, th): t = np.radians(th); return np.cos(t)[..., None] * self.f + np.sin(t)[..., None] * self.s
    def on(self, near, s, th, off=0., reach=.45):
        """The outermost cloth at each place."""
        s, th = np.broadcast_arrays(np.asarray(s, float), np.asarray(th, float)); o = self.a + s[..., None] * self.d; w = self.way(th); far = np.zeros(s.shape)
        for i in np.ndindex(s.shape): hit = near.ray_cast(Vector(W.B(o[i] + w[i] * reach)), Vector(W.B(-w[i])), reach); far[i] = reach - hit[3] if hit[0] is not None else np.nan
        return o, w, far

def limb(b, kind, s):
    """arm: 0 is its inside, where the elbow bends. leg: 0 is the front."""
    k = 1 if s == 'l' else -1; J = b.bone
    if kind == 'arm': u, l = J('upperarm_' + s), J('lowerarm_' + s); return Pipe(u[0], l[1], (-.25 * k, .1, 1), .055, k), np.linalg.norm(l[0] - u[0])
    u, l = J('thigh_' + s), J('calf_' + s); return Pipe(u[0], l[1], (0, 0, 1), .075, k), np.linalg.norm(l[0] - u[0])

def folds(p, n, pipe, lines, mask=None):
    """Raises each fold on the cloth: a crest with a hollow beside it. lines: (s0, deg0, s1, deg1, high, wide, bend)."""
    s, th, _ = pipe.of(p); out = np.zeros(len(p)); R = np.radians(1) * pipe.r
    for s0, t0, s1, t1, high, wide, bow in lines:
        x = np.stack([s - s0, ((th - t0 + 180) % 360 - 180) * R], -1); d = V(s1 - s0, (t1 - t0) * R); L = np.linalg.norm(d) + 1e-9; d = d / L; u = x @ d / L; side = x @ V(-d[1], d[0]); side = side - bow * np.sin(np.clip(u, 0, 1) * np.pi); k = np.clip(u / .18, 0, 1) * np.clip((1 - u) / .30, 0, 1); k = k * k * (3 - 2 * k); out += high * k * (np.exp(.5 - np.sqrt((side / wide) ** 2 * 2.2 + .25)) - .55 * np.exp(-((side - 1.7 * wide) / (1.2 * wide)) ** 2) - .30 * np.exp(-((side + 1.6 * wide) / (1.3 * wide)) ** 2))
    if mask is not None: out *= mask
    return p + n * out[:, None]

def arm_folds(r, elbow, whole, high=.0045, wide=.008, cuff=True, n=7):
    """An arm that has been bent: cross folds inside the elbow, long ones running to it from the shoulder, and a pile over the wrist."""
    out = []
    for i in range(n): s = elbow + (i - (n - 1) / 2) * .019 + r.normal(0, .003); k = 1 - abs(i - (n - 1) / 2) / n; w = r.uniform(55, 95); t = r.normal(0, 14); lean = r.normal(0, .016); out.append((s - lean, t - w, s + lean, t + w * r.uniform(.7, 1.1), high * (.55 + .7 * k), wide * r.uniform(.75, 1.15), r.normal(0, .006)))
    for i in range(4): t = -60 + 45 * i + r.normal(0, 10); out.append((.05 + r.uniform(0, .05), t + r.normal(95, 25), elbow - .03, t, high * .8, wide * 1.7, r.normal(0, .012)))
    for i in range(3): t = -50 + 50 * i + r.normal(0, 10); out.append((elbow + .04, t, elbow + .13, t + r.normal(40, 20), high * .6, wide * 1.3, r.normal(0, .008)))
    if cuff: out += [(whole - .035 - .021 * i + r.normal(0, .003), a - 75, whole - .030 - .021 * i + r.normal(0, .004), a + 75, high * .7, wide * .85, r.normal(0, .005)) for i, a in enumerate(r.uniform(-180, 180, 4))]
    return out
def leg_folds(r, knee, whole, high=.005, wide=.010, front=False):
    """Whiskers at the hip, creases behind the knee, and a break where the leg meets the shoe. front: an ironed crease."""
    out = [(.03 + .030 * i, 75 - 6 * i, .055 + .045 * i, 10 - 10 * i, high * .9, wide * .9, .006) for i in range(4)]
    for i in range(6): s = knee + (i - 2.5) * .024 + r.normal(0, .004); w = r.uniform(50, 90); t = 180 + r.normal(0, 15); lean = r.normal(0, .02); out.append((s - lean, t - w, s + lean, t + w, high * .9, wide * r.uniform(.8, 1.1), r.normal(0, .006)))
    for i in range(3): t = r.choice((-70, 70)) + r.normal(0, 15); out.append((knee - .02 + .03 * i, t, knee + .05 + .03 * i, t * .1, high * .7, wide * 1.2, r.normal(0, .008)))
    for i in range(4): s = whole - .035 - .030 * i; t = r.normal(0, 25) + (180 if i % 2 else 0); out.append((s + r.normal(0, .008), t - r.uniform(70, 110), s + r.normal(0, .008), t + r.uniform(70, 110), high * (1.15 - .15 * i), wide * 1.05, r.normal(0, .008)))
    if front: out += [(.10, 0, whole - .05, 0, .0028, .0035, 0.), (.12, 180, whole - .05, 180, .0028, .0035, 0.)]
    return out

def even(p, pipe, where, mask, soft=(1.5, 2.), much=1.):
    """Takes dents and gaps out of a stretch of cloth. where: 0 to 1 for each corner."""
    s, th, rad = pipe.of(p); k = (where > 0) & (mask > .5)
    if k.sum() < 50: return p
    S, T = np.linspace(s[k].min(), s[k].max(), 40), np.linspace(-180, 180, 73); g = np.full((40, 73), np.nan); i, j = np.clip(np.searchsorted(S, s[k]), 0, 39), np.clip(((th[k] + 180) / 5).round().astype(int), 0, 72); m = np.zeros((40, 73)); np.maximum.at(m, (i, j), rad[k]); w = (m > 0) * 1.; f = lambda a: gaussian_filter(a, soft, mode=('nearest', 'wrap')); g = f(m) / np.maximum(f(w), 1e-4); near = g[i, j]; q = p.copy(); add = np.zeros(len(p)); add[k] = (near - rad[k]) * where[k] * much; return q + pipe.way(th) * add[:, None]

def finer(o, p, f, lines, soft=1):
    """Cloth with half the spacing and every fold on it. lines: (pipe, folds, weights of corners or None)."""
    q, g = W.rounder(p, f); t = W.tris(g); mid = q.mean(0); n = W.normals(q, t); w = o.body.weights(q)
    for pipe, l, mask in lines: q = folds(q, n, pipe, l, None if mask is None else mask(w, q))
    return W.smooth(q, g, soft), g
def limb_mask(b, kind, s): names = {'arm': ('upperarm_', 'lowerarm_', 'hand_'), 'leg': ('thigh_', 'calf_', 'foot_')}[kind]; k = [b.names.index(n + s) for n in names]; return lambda w, p: np.clip(w[:, k].sum(1) * 2 - .5, 0, 1)
def trunk_mask(b): k = [i for i, n in enumerate(b.names) if n.startswith(('upperarm', 'lowerarm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky'))]; return lambda w, p: np.clip(1.4 - w[:, k].sum(1) * 2.4, 0, 1)

# ---------- seams and ends ----------

def strip(near, pipe, path, wide, n=40, off=.0011, across=3, soft=.8, thick=.0020, reach=.45):
    """A narrow band along places on a pipe. path: (s, degrees) points. Returns a grid: rows along it."""
    path = np.array(path, float); L = np.r_[0, np.cumsum(np.hypot(np.diff(path[:, 0]), np.radians(np.diff(path[:, 1])) * pipe.r))]; z = np.linspace(0, L[-1], n); s, th = (np.interp(z, L, path[:, k]) for k in (0, 1)); o, w, far = pipe.on(near, s, th, 0., reach); ok = ~np.isnan(far); far = np.interp(np.arange(n), np.flatnonzero(ok), far[ok]); mid = o + w * gaussian_filter(far, soft, mode='nearest')[:, None]; d = unit(np.gradient(mid, axis=0)); side = unit(np.cross(d, w)); u = np.linspace(-1, 1, across); G = np.empty((n, across, 3))
    for j, a in enumerate(u):
        x = mid + side * (a * wide / 2); q = [near.find_nearest(Vector(W.B(v))) for v in x]; c = np.array([W.Y(np.array(h[0])) for h in q]); nn = np.array([W.Y(np.array(h[1])) for h in q]); nn *= np.sign((nn * w).sum(1))[:, None]; up = ((c + nn * off - x) * w).sum(1); G[:, j] = x + w * np.maximum(up, gaussian_filter(up, soft, mode='nearest'))[:, None]
    return W.rim(G, unit(mid - (pipe.a + ((mid - pipe.a) @ pipe.d)[:, None] * pipe.d))[:, None], thick, soft=.0005)
def band(near, pipe, s0, s1, off=.003, span=(-179.7, 179.7), rows=5, n=41, soft=2.5, lean=None, thick=.005, parts=1, grow=1):
    """A cuff, a hem or a belt: a clean ring that hides the end of the cloth under it. parts: into how many pieces, which can share one drawing."""
    T, S = np.meshgrid(np.linspace(*span, n), np.linspace(0, 1, rows)); at = lambda x: x(T) if callable(x) else x; S = at(s0) + (at(s1) - at(s0)) * S; o, w, far = pipe.on(near, S, T); bad = np.isnan(far); far[bad] = np.nanmedian(far); far = maximum_filter(far, (1, grow), mode=('nearest', 'wrap')); whole = span[1] - span[0] > 355; far = gaussian_filter(np.maximum(far, gaussian_filter(far, (1, soft), mode=('nearest', 'wrap' if whole else 'nearest'))), (1, soft), mode=('nearest', 'wrap' if whole else 'nearest')) + off
    if lean is not None: far = far + lean(np.linspace(0, 1, rows))[:, None]
    G = o + w * far[..., None]; cut = np.linspace(0, n - 1, parts + 1).round().astype(int); out = [W.rim(G[:, i:j + 1], w[:, i:j + 1], thick, soft=.0010) for i, j in zip(cut, cut[1:])]; return out if parts > 1 else out[0]
def stitched(rows=(.28, .72), pitch=3.2, ridge=.0, groove=.5, thread=(.0, .0, .0), strong=.5):
    """Draws a seam: a fine valley down the middle and dashes beside it."""
    def draw(s):
        y = np.arange(s.h) / s.px; x = (np.arange(s.w) + .5) / s.w; dash = np.clip(np.sin(y / pitch * 2 * np.pi) * 3 + 1.2, 0, 1)
        if groove is not None: s.high -= (np.exp(-((x - groove) * s.mm[0] / .55) ** 2) * 1.1)[None]; s.high += ridge * np.clip((groove - x) * 40, 0, 1)[None]
        for r in rows: k = np.exp(-((x - r) * s.mm[0] / .32) ** 2)[None] * dash[:, None]; s.high += k * .5 - np.exp(-((x - r) * s.mm[0] / .9) ** 2)[None] * .35; s.color = s.color * (1 - k[..., None] * strong) + np.array(thread, np.float32) * k[..., None] * strong
    return draw

def sew(P, near, pipe, path, base, wide=.010, name='seam', draw=None, piece=.20, reach=.45, off=.0011, **k):
    """A seam along a path on a pipe, in pieces that share one drawing."""
    path = np.array(path, float); L = np.r_[0, np.cumsum(np.hypot(np.diff(path[:, 0]), np.radians(np.diff(path[:, 1])) * pipe.r))]; m = max(1, int(np.ceil(L[-1] / piece - .2))); z = np.linspace(0, L[-1], m * 6 + 1); q = np.stack([np.interp(z, L, path[:, i]) for i in (0, 1)], -1)
    for i in range(m): x = q[i * 6:i * 6 + 7].copy(); x[-1] += (x[-1] - x[-2]) * .10; x[0] -= (x[1] - x[0]) * .10; P.put(strip(near, pipe, x, wide, 11, off, reach=reach), name, draw or stitched(), base=base, away=pipe.a + pipe.d * x[:, 0].mean(), **k)
def edge_of(pipe, q):
    """How far down a hem lies all the way round, from the points of its edge."""
    s, th, _ = pipe.of(q); T = np.linspace(-180, 180, 49); i = np.argsort(th); g = gaussian_filter(np.interp(T, th[i], s[i], period=360), 1.2, mode='wrap'); return lambda a, off=0.: np.interp(a, T, g) + off
def ring(P, near, pipe, s0, s1, base, name, draw=None, parts=2, put=None, **k):
    """A band all the way round, put on as pieces."""
    q = band(near, pipe, s0, s1, parts=parts, **k)
    for g in q if parts > 1 else [q]: P.put(g, name, draw, base=base, away='tube', **(put or {}))
def trim(p, f, which, n=14):
    """Cuts an edge straight that was cut along triangles."""
    p = p.copy()
    for l in W.rims(f):
        if not which(p[l]): continue
        q = p[l]
        for _ in range(n): q = q * .5 + (np.roll(q, 1, 0) + np.roll(q, -1, 0)) * .25
        p[l] = q
    return p
def roll(near, loop, body, tall, off, n=61, rows=7):
    """Cloth turned up at the end of a sleeve. loop: the points of its edge. body: any place toward the shoulder."""
    m = loop.mean(0); ax = np.linalg.svd(loop - m)[2][2]; ax = ax * np.sign((body - m) @ ax); u = unit(np.cross(ax, [0, 0, 1.])); v = np.cross(ax, u); q = loop - m; th = np.degrees(np.arctan2(q @ v, q @ u)); i = np.argsort(th); A = np.linspace(-180, 180, n); f = lambda a: gaussian_filter(np.interp(A, th[i], a[i], period=360), 1.5, mode='wrap'); rad, low = f(np.hypot(q @ u, q @ v)), f(q @ ax); w = np.cos(np.radians(A))[:, None] * u + np.sin(np.radians(A))[:, None] * v; G = np.empty((rows, n, 3))
    for k, t in enumerate(np.linspace(-.004, tall, rows)):
        x = m + ax * (low + t)[:, None]; far = np.array([next((.05 + rad[j] - h[3] for h in [near.ray_cast(Vector(W.B(x[j] + w[j] * (rad[j] + .05))), Vector(W.B(-w[j])), .09)] if h[0] is not None), rad[j]) for j in range(n)]); far = gaussian_filter(np.maximum(far, rad if k < 2 else far), 1.2, mode='wrap'); G[k] = x + w * (far + off + .0020 * np.sin(np.pi * k / (rows - 1)))[:, None]
    G = G[::-1]; c = [0, n // 2, n - 1]; return [W.rim(G[:, a:b + 1], np.broadcast_to(w[None, a:b + 1], G[:, a:b + 1].shape), .005, soft=.0010) for a, b in zip(c, c[1:])]
def double(s):
    """The hem's two rows of stitches."""
    y = (np.arange(s.h) + .5) / s.h; x = np.arange(s.w) / s.px; dash = np.clip(np.sin(x / 3.2 * 2 * np.pi) * 3 + 1.2, 0, 1)
    for r in (.16, .26): k = np.exp(-((y - r) * s.mm[1] / .32) ** 2)[:, None] * dash[None]; s.high += k * .5 - np.exp(-((y - r) * s.mm[1] / .9) ** 2)[:, None] * .5; s.color = s.color * (1 - k[..., None] * .5)
def button(o, near, pipe, s, th, material, r=.0075, thick=.0032, off=.0015):
    """A round button that sits on the cloth, with a sunk middle."""
    O, w, far = pipe.on(near, np.array([s]), np.array([float(th)])); c = O[0] + w[0] * (far[0] + off); p, t, uv = W.rod(c - w[0] * .002, c + w[0] * thick, r, 12); o.add(material, p, t, uv)
