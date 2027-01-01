"""Shoes: a measured shoe's shape with paint of our own, a sole that has thickness, and laces that are really there. Meters, y up."""
import cv2
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from scipy.spatial import ConvexHull
import wear as W
unit, V = W.unit, lambda *a: np.array(a, float)
def srgb(a): a = np.clip(a, 0, 1); return np.where(a <= .0031308, a * 12.92, 1.055 * np.power(np.maximum(a, 1e-6), 1 / 2.4) - .055)

class Last:
    """One shoe as it stands: u from heel 0 to toe 1, v across, outward positive, in meters, y up."""
    def __init__(self, p, side):
        self.side = side; low = p[p[:, 1] < .05]; self.c = low.mean(0) * [1, 0, 1]; q = (low - self.c)[:, [0, 2]]; d = np.linalg.svd(q, full_matrices=False)[2][0]; d = d * np.sign(d[1]); self.d = V(d[0], 0, d[1]); self.o = V(d[1], 0, -d[0]) * side; s = low @ self.d; self.s0, self.s1 = s.min(), s.max(); self.long = self.s1 - self.s0
    def local(self, p): return np.stack([(p @ self.d - self.s0) / self.long, (p - self.c) @ self.o, p[..., 1]], -1)
    def world(self, u, v, y): s = self.s0 + np.asarray(u) * self.long - self.c @ self.d; return self.c + s[..., None] * self.d + np.asarray(v)[..., None] * self.o + np.asarray(y)[..., None] * V(0, 1, 0)

def spread(a, m, times=(2, 6, 20)):
    """Lets a picture run on past the edges of its parts."""
    out, have = a * m[..., None], m.copy()
    for s in times: b = cv2.GaussianBlur(m, (0, 0), s); c = cv2.GaussianBlur(a * m[..., None], (0, 0), s).reshape(a.shape); k = ((1 - have) * (b > 1e-3))[..., None]; out += k * c / np.maximum(b, 1e-3)[..., None]; have = np.maximum(have, (b > 1e-3) * 1.)
    return out
def places(q, lasts, size):
    """Where on the shoe each point of its picture lies. Both shoes share one picture."""
    at, m = np.zeros((size, size, 3), np.float32), np.zeros((size, size), np.float32)
    for f, g in zip(q['f'], q['ft']):
        if q['p'][f][:, 0].mean() < 0: continue
        l = lasts[1].local(q['p'][f]); w = np.c_[q['uv'][g][:, 0], 1 - q['uv'][g][:, 1]] * size - .5
        for i in range(1, len(f) - 1):
            a, b, c = w[0], w[i], w[i + 1]; x0, y0 = np.floor(np.minimum(np.minimum(a, b), c)).astype(int) - 1; x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c)).astype(int) + 2; x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, size), min(y1, size)
            if x1 <= x0 or y1 <= y0: continue
            X, Y = np.meshgrid(np.arange(x0, x1), np.arange(y0, y1)); D = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
            if abs(D) < 1e-9: continue
            s = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / D; t = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / D; k = (s > -.02) & (t > -.02) & (s + t < 1.02); at[Y[k], X[k]] = l[0] * (1 - s - t)[k][:, None] + l[i] * s[k][:, None] + l[i + 1] * t[k][:, None]; m[Y[k], X[k]] = 1
    return spread(at, m), m

def noise(n, mm, seed): r = np.random.default_rng(seed); a = cv2.GaussianBlur(r.normal(size=(n, n)).astype(np.float32), (0, 0), mm); return a / a.std()
def relief(high, much): gy, gx = np.gradient(high); n = np.stack([-gx * much, gy * much, np.ones_like(gx)], -1); return n / np.linalg.norm(n, axis=-1, keepdims=True) * .5 + .5

def sneaker(at, m, size, main=(.60, .58, .54), block=(.50, .11, .015), dark=(.030, .031, .034)):
    """A runner of our own: knitted front, a heel in one bold color cut on a slant, dark leather round the laces. No stripes and no sign on it."""
    u, v, y = at[..., 0], at[..., 1], at[..., 2]; r = noise(size, 1.2, 3); big = noise(size, 30, 4); Y, X = np.mgrid[0:size, 0:size]; knit = np.sin(X * .9 + np.sin(Y * .45) * 1.2) * np.sin(Y * .9); high = knit * .35; col = np.ones((size, size, 3), np.float32) * np.array(main, np.float32) * (1 + .10 * knit + .04 * big)[..., None]; ro = np.full((size, size), .82, np.float32)
    # Each panel: how far inside it a point is, in meters, its color, height and shine.
    L = .25; panels = [('heel', np.minimum((.40 - u) * L + (y - .03) * .55, .2), block, 1.4, .42), ('lace', np.minimum(.021 - np.abs(v - (u - .6) * .01) + (.62 - u) * .03, np.minimum((u - .40) * L, (.735 - u) * L)), dark, 1.6, .5), ('toe', np.maximum((u - .90) * L, np.where(u > .58, .030 - y + (u - .58) * .02, -1)), dark, 1.2, .55), ('collar', y - .088 + np.abs(u - .2) * .04, dark, 1.0, .85), ('inside', np.where(u < .42, y - .096, -1), (.02, .02, .022), .4, .9)]
    for i, (name, d, c, up, shine) in enumerate(panels):
        d = cv2.GaussianBlur(d.astype(np.float32), (0, 0), 2); k = np.clip(d / .0006 + .5, 0, 1); grain = noise(size, 1.6, 9 + i); col = col * (1 - k[..., None]) + np.array(c, np.float32) * (1 + .06 * grain + .05 * big)[..., None] * k[..., None]; high = high * (1 - k) + k * (up * 2.2 + grain * .10); ro = ro * (1 - k) + shine * k
        # Two rows of stitches run inside each edge.
        for off in (.0022, .0042)[:2 if name != 'toe' else 1]: run = np.sin((u * L * 1000 + y * 1000) * 2.1) > -.25; s = np.exp(-((d - off) / .00035) ** 2) * run; col = col * (1 - s[..., None] * .8) + np.array((.42, .41, .38), np.float32) * s[..., None] * .8; high += s * 1.1 - np.exp(-((d - off) / .0008) ** 2) * .7
    tongue = np.clip((.011 - np.abs(v)) / .0008, 0, 1) * (u > .40) * (u < .72); col = col * (1 - tongue[..., None]) + np.array((.10, .10, .105), np.float32) * tongue[..., None]; high -= tongue * 2.5; return worn(col, high, ro, at, size, .5, (.22, .20, .17))
def worn(col, high, ro, at, size, much=1., mud=(.10, .085, .07), toe=(.34, .30, .26)):
    """Walked in for years: toes scuffed pale, dirt climbing from the ground, the bend at the ball of the foot creased."""
    u, v, y = at[..., 0], at[..., 1], at[..., 2]; r = np.random.default_rng(6); fine, mid, big = noise(size, 1.0, 1), noise(size, 6, 2), noise(size, 26, 5); up = lambda a: np.clip(a, 0, 1)[..., None]
    ball = np.exp(-((u - .70) / .055) ** 2) * np.clip((y - .03) / .015, 0, 1); crease = sum(np.exp(-((u - c - .012 * np.sin(v * 90 + i) - .004 * mid) / .0035) ** 2) for i, c in enumerate((.655, .685, .715, .74))) * ball; high = high - crease * 2.2; col = col * (1 - crease * .25)[..., None]; ro = ro + crease * .1
    s = np.zeros((size, size), np.float32)
    for _ in range(260): a = r.uniform(0, size, 2); d = r.normal(size=2) * size * .012; cv2.line(s, tuple(map(int, a)), tuple(map(int, a + d)), float(r.uniform(.3, 1)), 1, cv2.LINE_AA)
    rub = np.clip((u - .86) / .10, 0, 1) * np.clip((.055 - y) / .025, 0, 1) + np.clip((.10 - u) / .08, 0, 1) * np.clip((.05 - y) / .03, 0, 1) * .7; k = np.clip(rub * (.75 + .35 * mid + .25 * fine + .2 * big) - .30 + s * rub * .9, 0, 1) * much * .7; col = col * (1 - k[..., None]) + np.array(toe, np.float32) * k[..., None]; ro = ro * (1 - k) + .8 * k; high -= k * .5 + s * .25 * much
    d = np.clip((.030 - y) / .022 + .25 * big + .12 * mid, 0, 1) * .55 * much; col = col * (1 - d[..., None]) + np.array(mud, np.float32) * d[..., None]; ro = np.clip(ro + d * .25, .15, .95); return col, high, ro

def dress(o, h, kind, plates, paint=None, photo=None, bright=1., rough=.35, size=1024, sole=dict(), lace=None, much=1.):
    """Puts one pair on. photo: a picture to start from, else paint draws it. sole: how the edge under it looks. lace: where the rows lie along the foot."""
    q = h.wear(f'shoes_shoes{kind}'); y = q['p'][:, 1]; low = y.min(); q['p'][:, 1] = np.where(y < .03, (y - low) / (.03 - low) * .03, y); lasts = {s: Last(q['p'][q['p'][:, 0] * s > 0], s) for s in (1, -1)}; at, m = places(q, lasts, size)
    if photo is not None: a = cv2.resize(photo, (size, size), interpolation=cv2.INTER_AREA).astype(np.float32); a = np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4) * bright; l = a.mean(-1); got = worn(a, (l / (l.max() + 1e-6) * 6 + noise(size, 1.3, 8) * .12).astype(np.float32), np.full((size, size), rough, np.float32), at, size, much, (.050, .044, .038), (.075, .066, .058))
    else: got = paint(at, m, size)
    col, high, ro = got; o.material('boots', color=srgb(spread(np.clip(col, 0, 1), m)), normal=relief(cv2.GaussianBlur(high, (0, 0), .7), .55), orm=np.stack([np.ones_like(ro), np.clip(ro, .1, 1), np.zeros_like(ro)], -1)); return q, lasts

def soles(o, P, lasts, high=.024, heel=0., out=.004, base=dict(color=(.50, .48, .44), rough=.7), draw=None, under=dict(color=(.03, .03, .03), rough=.85), q=None, n=64, toe=.006):
    """A slab under each shoe that follows its outline. heel: how much higher the back stands."""
    for s, l in lasts.items():
        a = l.local(q['p'][q['p'][:, 0] * s > 0]); low = a[a[:, 2] < .040][:, :2] * [l.long, 1]; c0 = low.mean(0); ring = low[ConvexHull(low).vertices]; ring = np.r_[ring, ring[:1]]; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(ring, axis=0), axis=1))]; z = np.linspace(0, L[-1], n + 1); rim = np.stack([np.interp(z, L, ring[:, k]) for k in (0, 1)], -1)[:-1]
        for _ in range(3): rim = rim * .5 + (np.roll(rim, 1, 0) + np.roll(rim, -1, 0)) * .25
        # The arch draws in on the inside of the foot.
        rim[:, 1] += .009 * np.exp(-((rim[:, 0] / l.long - .42) / .14) ** 2) * (rim[:, 1] < c0[1]); rim = np.r_[rim, rim[:1]] / [l.long, 1]
        p0 = l.world(rim[:, 0], rim[:, 1], np.zeros(n + 1)); g = np.gradient(p0, axis=0); g[0] = g[-1] = p0[1] - p0[-2]; side = unit(np.cross(g, V(0, 1, 0))); c = p0[:-1].mean(0); side *= np.sign((side * (p0 - c)).sum(1).mean()); tall = high + heel * np.clip((.42 - rim[:, 0]) / .06, 0, 1); lift = toe * np.clip((rim[:, 0] - .78) / .22, 0, 1) ** 2
        rows = [(0., -.030), (0., -.004), (.0012, out * .4), (.004, out * .9), (.5, out), (.5, out), (-.003, out), (-.0008, out * .75), (0., out * .2), (.0005, -.008)]; G = []
        for i, (y, e) in enumerate(rows): yy = tall + y if i > 5 else (tall * y if y == .5 else np.full(n + 1, y)); G.append(p0 + side * e + V(0, 1, 0) * (yy + lift * (1 - i / len(rows) * .6))[:, None])
        G = np.stack(G)[::-1]; P.put(G, 'sole', draw, base=base, w=None, only=[f'foot_{"l" if s > 0 else "r"}', f'ball_{"l" if s > 0 else "r"}'], rain=.2, wear=0., away=c + V(0, high / 2, 0))

def laces(o, P, lasts, q, rows, wide=.019, r=.0016, color=(.55, .54, .50), bow=True, flat=1.7):
    """Crossed laces that lie on the shoe, and a bow with two loops."""
    def tube(line, name='lace', rr=r):
        L = np.array(line); d = unit(np.gradient(L, axis=0)); up = V(0, 1, 0); s = unit(np.cross(d, up)); n = np.cross(s, d); a = np.linspace(0, 2 * np.pi, 7); return np.stack([L + s * np.cos(t) * rr * flat + n * np.sin(t) * rr for t in a], 1)
    for s, l in lasts.items():
        k = [i for i, f in enumerate(q['f']) if q['p'][f][:, 0].mean() * s > 0]; tree = BVHTree.FromPolygons([Vector(x) for x in q['p']], W.tris([q['f'][i] for i in k]).tolist())
        def on(u, v, off):
            w = l.world(np.array(u), np.array(v), np.array(.30)); hit = tree.ray_cast(Vector(w), Vector((0, -1, 0))); return (np.array(hit[0]) + unit(np.array(hit[1]) * np.sign(hit[1][1])) * off) if hit[0] is not None else None
        only = ['foot_l' if s > 0 else 'foot_r']; base = dict(color=color, rough=.85); weave = lambda d: [d.groove([(0, y), (1, y + .02)], .35, .25) for y in np.linspace(0, .98, 40)]
        def put(line, name='lace'):
            line = [x for x in line if x is not None]
            if len(line) > 3: P.put(tube(line), name, weave, base=base, only=only, rain=0, wear=0, away='tube')
        z = np.linspace(-1, 1, 9)
        for i, u in enumerate(rows):
            put([on(u, x * wide, r * (.6 + 1.1 * (1 - x * x))) for x in z])
            if i: [put([on(u + (rows[i - 1] - u) * (x + 1) / 2, k0 * x * wide, r * (1.3 + 1.2 * (1 - x * x))) for x in z]) for k0 in (1, -1)]
        if bow:
            u = rows[-1]
            for k0 in (1, -1):
                t = np.linspace(0, 1, 15); loop = np.stack([.030 * np.sin(t * np.pi) * k0 + .004 * k0 * np.sin(2 * np.pi * t), .013 * np.sin(t * 2 * np.pi)], -1); put([on(u + b / l.long + .02 * abs(a) / .03, a, r * 1.4 + .007 * np.sin(np.pi * tt)) for (a, b), tt in zip(loop, t)], 'lace'); put([on(u + .10 * tt + .01 * np.sin(tt * 5), k0 * (.004 + .020 * tt), r * (2.2 - tt)) for tt in np.linspace(0, 1, 11)], 'lace')
