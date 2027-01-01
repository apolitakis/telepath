"""Hair from strips of strands that grow out of the scalp, follow the head and fall off it. Meters, y up, facing +z.

Every strip's picture runs along v: 0 at the root, 1 at the tip. Materials: `hair`, and `hair brow` for the brows.
"""
import cv2
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from scipy.spatial import ConvexHull
import wear as W
unit, V = W.unit, lambda *a: np.array(a, float)
STRIPS = 8      # across the picture: 0 1 full, 2 3 in locks, 4 5 thin, 6 a few loose ones, 7 short ones for edges and brows
def srgb(a): a = np.clip(a, 0, 1); return np.where(a <= .0031308, a * 12.92, 1.055 * np.power(np.maximum(a, 1e-6), 1 / 2.4) - .055)

# ---------- the picture ----------

def picture(shades, roots=None, coil=0., wide=.022, size=(2048, 1024), seed=1, dark=.5, uneven=.30):
    """Draws strands, the deepest first. shades: linear colors with how common each is. roots: (color, how far down it reaches, 0 to 1).
    coil: how far each strand winds to the side, in strips. Returns color with holes, and the way each strand is round."""
    r = np.random.default_rng(seed); w, h = size; cell = w // STRIPS; up = 2; color = np.zeros((h, w * up, 3), np.float32); alpha = np.zeros((h, w * up), np.float32); side = np.zeros((h, w * up), np.float32); pick = np.array([s[1] for s in shades], float); pick /= pick.sum(); shade = np.array([s[0] for s in shades], float)
    y = np.linspace(0, 1, 65); W1 = cell * up
    #      strands, locks, how far ends differ, how much locks close, longest
    plan = [(190, 9, .16, .25, 1.), (190, 7, .22, .35, 1.), (120, 6, .36, .75, 1.), (105, 5, .42, .85, 1.), (44, 4, .45, .8, 1.), (32, 3, .5, .7, 1.), (9, 2, .5, .2, 1.), (64, 64, .0, .0, 1.)]
    for k, (n, locks, rag, close, _) in enumerate(plan):
        n = n // 6 + 5 if coil else n
        at = (np.arange(locks) + .5 + r.uniform(-.25, .25, locks)) / locks; bend = r.normal(0, .035, (locks, 2)); ends = 1 - r.uniform(0, rag * .6, locks)
        for i in range(n):
            deep = i / n; l = r.integers(locks); home = np.clip(at[l] + r.normal(0, .55 / locks if locks < 20 else .01), .05, .95); t = y * (ends[l] - abs(r.normal(0, rag * .35))); a = 0.
            if k == 7: a = r.uniform(0, .62); t = a + y * r.uniform(.22, .38); home = r.uniform(.08, .92)
            x = home + (at[l] - home) * close * t ** 1.5 + bend[l, 0] * np.sin(t * 3 + bend[l, 1] * 40) + r.normal(0, .012) * np.sin(t * r.uniform(4, 9) + r.uniform(0, 6)) + (r.normal(0, .10) * (t - a) if k >= 6 else 0)
            x = np.clip(x, .02, .98); pts = np.stack([(k + x) * W1, np.clip(t, 0, 1) * (h - 1)], -1); thick = r.uniform(.8, 1.35); c = shade[r.choice(len(shade), p=pick)] * np.exp(r.normal(0, uneven)) * (.30 + .70 * deep ** .8)
            if coil: pts = coils(k, W1, h, home, coil, r, t)
            p = np.round(pts * 16).astype(np.int32); m = len(p)
            # A strand is thick for most of its length and ends in a point.
            for a0, b0, q in ((0, int(m * .72), 3.4), (int(m * .70), int(m * .90), 2.3), (int(m * .88), m, 1.2)):
                g = p[a0:b0]; 
                if len(g) < 2: continue
                full = max(1, int(round(q * thick)))
                s = np.zeros((h, W1), np.uint8); o = np.array([k * W1 * 16, 0]); cv2.polylines(s, [g - o], False, 255, full, cv2.LINE_AA, 4); hit = s > 0; x0 = k * W1; m1 = (s / 255.).astype(np.float32)
                e = np.zeros((h, W1), np.uint8); cv2.polylines(e, [g - o + [int(full * 5), 0]], False, 255, max(1, full // 2), cv2.LINE_AA, 4); ee = e / 255.; e[:] = 0; cv2.polylines(e, [g - o - [int(full * 5), 0]], False, 255, max(1, full // 2), cv2.LINE_AA, 4); e2 = e / 255.; rnd = (ee - e2).astype(np.float32)
                z = np.s_[:, x0:x0 + W1]; color[z] = color[z] * (1 - m1[..., None]) + c.astype(np.float32) * m1[..., None]; side[z] = side[z] * (1 - m1) + rnd * m1; alpha[z] = np.maximum(alpha[z], m1)
    v = np.linspace(0, 1, h)[:, None]; grow = np.broadcast_to(v, alpha.shape).copy(); fade = dark + (1 - dark) * np.clip(grow / .22, 0, 1) ** .7
    if roots is not None:
        edge = roots[1] * (1 + cv2.GaussianBlur(r.normal(size=(1, w * up)).astype(np.float32), (0, 0), 3) * 1.6); m = np.clip((edge - grow) / (roots[1] * .7) + .5, 0, 1)[..., None]; lum = color.mean(-1, keepdims=True) / max(shade.mean(), 1e-4); color = color * (1 - m) + np.array(roots[0], np.float32) * lum * m
    fade[:, 7 * W1:] = 1; color = color * fade[..., None]; get = lambda a: cv2.resize(a, (w, h), interpolation=cv2.INTER_AREA)
    color, alpha, side = get(color * alpha[..., None]), get(alpha), get(side); a = alpha[..., None]; full = np.zeros_like(color); top = color.copy(); ta = a.copy()
    # The color runs on under the holes, so that edges don't pick up the background.
    for s in (2, 6, 20, 60): b = cv2.GaussianBlur(a, (0, 0), s)[..., None]; c = cv2.GaussianBlur(color, (0, 0), s); m = np.clip(1 - ta, 0, 1); top += c / np.maximum(b, 1e-4) * m * np.clip(b * 20, 0, 1); ta += m * np.clip(b * 20, 0, 1)
    top = np.where(ta > .02, top / np.maximum(ta, .02), np.average(color.reshape(-1, 3), axis=0, weights=alpha.ravel() + 1e-6) / max(float((alpha ** 2).sum() / alpha.sum()), .1)); nx = np.clip(side * .75, -.8, .8); n = np.stack([nx, np.zeros_like(nx), np.sqrt(1 - nx ** 2)], -1); return np.dstack([srgb(top), np.clip(alpha * 1.25, 0, 1)]).astype(np.float32), cv2.resize(n, (w // 2, h // 2), interpolation=cv2.INTER_AREA).astype(np.float32) * .5 + .5
def coils(k, W1, h, home, coil, r, t):
    """A tightly wound strand, seen from the side: loops that drift."""
    s = np.linspace(0, 1, 260); reach = float(t.max()); f = r.uniform(5, 9); a = r.uniform(0, 6.3); c = coil * r.uniform(.5, 1.2); x = home + r.normal(0, .10) * s + c * np.sin(f * 6.283 * s + a) * np.minimum(s * 9, 1) + c * .4 * np.sin(f * 2.3 * 6.283 * s + a * 2) * s; y = s * reach + c * .22 * np.cos(f * 6.283 * s + a) * np.minimum(s * 9, 1)
    return np.stack([(k + np.clip(x, .02, .98)) * W1, np.clip(y, 0, 1) * (h - 1)], -1)

# ---------- the head ----------

class Scalp:
    def __init__(self, o, h, line):
        """line: (degrees from straight ahead, height over the eyes) where hair begins, the same on both sides."""
        self.press = None
        self.h = h; f, _ = h.part('body'); self.eye = h.wear('eyes_high-poly')['p'].mean(0); e = self.eye; k = h.P[f][:, :, 1].max(1) > e[1] - .30; self.t = W.tris([list(dict.fromkeys(map(int, q))) for q in f[k]]); self.P = h.P; self.n = W.normals(h.P, self.t); self.tree = BVHTree.FromPolygons([Vector(v) for v in h.P], self.t.tolist())
        up = h.P[np.unique(f)]; up = up[up[:, 1] > e[1]]; self.c = V(0, e[1] + .025, (up[:, 2].min() + up[:, 2].max()) / 2); self.top = up[:, 1].max(); self.line = np.array(line, float)
        ear = np.zeros(len(h.P), bool)
        for n in h.src.files:
            if n.startswith('ears/') and n.endswith('ear-wing-incr'): i, d = h.src.target(n); d = np.linalg.norm(d, axis=1); ear[i[d > d.max() * .30]] = True
        self.ear = ear
        # Long hair lies on a head without hollows, so it passes over the ears.
        q = h.P[np.unique(f)]; q = q[(q[:, 1] > e[1] - .10) & ~((np.abs(q[:, 0]) < .022) & (q[:, 1] < e[1] + .01) & (q[:, 2] > e[2]))]; u = ConvexHull(q); t = u.simplices.copy(); g = np.cross(q[t[:, 1]] - q[t[:, 0]], q[t[:, 2]] - q[t[:, 0]]); back = (g * u.equations[:, :3]).sum(1) < 0; t[back] = t[back][:, ::-1]; self.hull = BVHTree.FromPolygons([Vector(v) for v in q], t.tolist())
    def az(self, p): return np.degrees(np.arctan2(p[..., 0], p[..., 2] - self.c[2]))
    def over(self, p):
        """How far inside the hairline, in meters upward."""
        return p[..., 1] - self.eye[1] - np.interp(np.abs(self.az(p)), self.line[:, 0], self.line[:, 1])
    def near(self, p, far=.5, long=False):
        out = [(self.hull if long else self.tree).find_nearest(Vector(q), far) for q in p]; c = np.array([a[0] if a[0] else q for a, q in zip(out, p)]); n = np.array([a[1] if a[1] else (0, 1, 0) for a in out]); return c, n
    def roots(self, gap, r, inside=0., most=1., keep=None):
        """Places on the scalp, no two closer than gap."""
        t = self.t[~self.ear[self.t].any(1)]; q = self.P[t]; ok = q[:, :, 1].max(1) > self.eye[1] - .10; t, q = t[ok], q[ok]; area = np.linalg.norm(np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]), axis=1); n = int(area.sum() / gap ** 2 * 6); i = r.choice(len(q), n, p=area / area.sum()); a = r.dirichlet((1, 1, 1), n); p = (q[i] * a[..., None]).sum(1); nn = unit((self.n[t[i]] * a[..., None]).sum(1)); z = self.over(p); k = (z > inside + (r.random(n) ** 2 * .014 if inside > 0 else 0)) & (z < most); k &= True if keep is None else keep(p); p, nn = p[k], nn[k]; cells = {}; out = []
        for j, v in enumerate(p):
            c = tuple((v // gap).astype(int)); near = [cells.get((c[0] + x, c[1] + y, c[2] + z), ()) for x in (-1, 0, 1) for y in (-1, 0, 1) for z in (-1, 0, 1)]
            if all(np.sum((v - u) ** 2) > gap * gap for l in near for u in l): cells.setdefault(c, []).append(v); out.append(j)
        return p[out], nn[out]

def wave(p, seed, size=.03):
    """A slow, smooth wandering of three numbers over space, so that neighbors lean together."""
    r = np.random.default_rng(seed); k = r.normal(size=(6, 3)) / size; a = r.uniform(0, 6.3, (6, 1)); d = r.normal(size=(6, 3)); return (np.sin(k @ p.T + a)[..., None] * d[:, None]).sum(0) / 2.4

def grow(s, p, n, way, length, lift, base=.002, steps=9, fall=0., wander=.25, cling=.5, seed=1, stop=None, rise=.5, keep=8):
    """Lets strands run over the head. way: direction at each point. length, lift: meters for each. base: how far off the skin it lies at least.
    fall: how soon it hangs. stop: a height for each where it's cut. Returns points [strand, step, 3] and the way out of the head at each."""
    length, lift, base, fall = (np.broadcast_to(np.asarray(a, float), len(p)).copy() for a in (length, lift, base, fall)); x = p - n * .0008; w = way(p); d = unit(unit(w - n * (w * n).sum(1)[:, None]) + n * rise); P, N = [x], [n]; dl = (length / (steps - 1))[:, None]; long = bool(fall.any())
    for j in range(1, steps):
        k = j / (steps - 1); hang = np.clip(fall * (k * 1.6), 0, 1)[:, None]; w = way(x); w = unit(w - N[-1] * (w * N[-1]).sum(1)[:, None] * .8) * (1 - hang) + V(0, -1, 0) * hang + wave(p, seed, .02) * wander * k + wave(x, seed + 1, .03) * wander * .5; d = unit(d * .55 + w * .75); y = x + d * dl; c, nn = s.near(y, long=long); off = ((y - c) * nn).sum(1); out_ = unit((y - s.c) * [1, .6, 1]); high = base + lift * np.sin(min(k * 1.5 + .12, 1.7))
        low = off < high; y = y + nn * np.where(low, high - off, np.where(y[:, 1] > s.eye[1] - .01, (high - off) * cling, 0))[:, None]; e = y - x; y = x + unit(e) * dl
        c, nn = s.near(y, long=long); off = ((y - c) * nn).sum(1); m = np.minimum(base, high) * .8; y = y + nn * np.where(off < m, m - off, 0)[:, None]; d = unit(y - x); x = y; P.append(x); N.append(unit(nn * .5 + out_ * .5))
    P, N = np.stack(P, 1), np.stack(N, 1)
    if stop is not None: P = cut(P, np.broadcast_to(stop, len(p)))
    return sparse(P, N, keep)
def sparse(P, N, m):
    """Leaves m points on each line, more of them where it bends."""
    if m >= P.shape[1]: return P, N
    e = np.linalg.norm(np.diff(P, axis=1), axis=2); d = unit(np.diff(P, axis=1)); turn = np.zeros_like(e); turn[:, 1:] += np.arccos(np.clip((d[:, 1:] * d[:, :-1]).sum(2), -1, 1)); turn[:, :-1] += turn[:, 1:]; q = np.c_[np.zeros(len(P)), np.cumsum(e / e.sum(1, keepdims=True) + turn * .45, 1)]; z = np.linspace(0, 1, m); pick = lambda A: np.stack([np.stack([np.interp(z * b[-1], b, a[:, c]) for c in range(3)], -1) for a, b in zip(A, q)]); return pick(P), unit(pick(N))
def cut(P, stop):
    """Ends each strand where it passes below a height, and spreads its steps again over what's left."""
    out = P.copy(); m = P.shape[1]
    for i, (q, y) in enumerate(zip(P, stop)):
        b = np.flatnonzero(q[:, 1] < y); b = b[b > 1]
        if not len(b): continue
        j = b[0]; a = np.clip((q[j - 1, 1] - y) / max(q[j - 1, 1] - q[j, 1], 1e-6), 0, 1); q = np.concatenate([q[:j], [q[j - 1] + (q[j] - q[j - 1]) * a]]); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; z = np.linspace(0, L[-1], m); out[i] = np.stack([np.interp(z, L, q[:, c]) for c in range(3)], -1)
    return out

class Cards:
    def __init__(self, s): self.s, self.out, self.at = s, [], 0
    def put(self, P, N, wide, strips, r, shade=(.5, 1.), rows=2, arch=.10, tip=.75, roll=.15, v=(0, 1), root=.8, ball=.45):
        """One strip along each line of points. strips: which of the picture's. shade: how dark at root and tip."""
        P = self.s.press(P) if self.s.press else P; n, m = P.shape[:2]; wide = np.broadcast_to(np.asarray(wide, float), n); d = unit(np.gradient(P, axis=1)); side = unit(np.cross(N, d)); a = r.normal(0, roll, n)[:, None, None]; out = unit(np.cross(d, side)); side, out = side * np.cos(a) + out * np.sin(a), out * np.cos(a) - side * np.sin(a); k = np.linspace(0, 1, m); w = wide[:, None] * np.interp(k, (0, .25, .7, 1), (root, 1, 1, tip))[None] / 2; u = np.linspace(-1, 1, rows); q = P[:, :, None] + side[:, :, None] * (w[..., None] * u)[..., None] + out[:, :, None] * (w[..., None] * arch * 2 * (1 - u ** 2))[..., None]
        from_ = unit((P - self.s.c) * [1, .45, 1]); nn = unit(out[:, :, None] * (1 - ball) + from_[:, :, None] * ball + side[:, :, None] * (u * .45)[None, None, :, None]); strip = r.choice(strips, n); flip = np.where(r.random(n) < .5, -1, 1)[:, None]; uv = np.stack(np.broadcast_arrays(((strip[:, None] + .5 + u[None] * flip * .47) / STRIPS)[:, None], (v[0] + (v[1] - v[0]) * np.clip(k, .01, .965))[None, :, None]), -1); c = np.interp(k, (0, .35, 1), (shade[0], (shade[0] + shade[1]) / 2, shade[1]))[None, :, None, None] * np.exp(r.normal(0, .10, n))[:, None, None, None]; i = np.arange(n * m * rows).reshape(n, m, rows); f = np.stack([i[:, :-1, :-1], i[:, :-1, 1:], i[:, 1:, 1:], i[:, 1:, :-1]], -1).reshape(-1, 4); t = np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]]); q = q.reshape(-1, 3); nn = nn.reshape(-1, 3)
        # What faces out is the front.
        g = np.cross(q[t[:, 1]] - q[t[:, 0]], q[t[:, 2]] - q[t[:, 0]]); back = (g * nn[t[:, 0]]).sum(1) < 0; t[back] = t[back][:, ::-1]; self.out.append((q, t + self.at, uv.reshape(-1, 2), nn, np.clip(np.broadcast_to(c, (n, m, rows, 3)).reshape(-1, 3), 0, 1))); self.at += len(q)
    def add(self, o, material='hair', w='head'):
        p, t, uv, n, c = (np.concatenate([x[i] for x in self.out]) for i in range(5)); o.add(material, p, t, uv, w, c, n=n); return len(t)

# ---------- cuts ----------

def layers(s, r, way, length, lift, few=False, tall=1., fall=0., stop=None, wander=.25, curl=1., rise=.5, thin=1., wide=1., sets=None, seed=5, fine=2, **put):
    """The whole head from the skin outward: full strips below, locks above, and a few loose ones. length, lift, fall, stop: of a place on the scalp."""
    c = Cards(s); at = lambda f, p: np.asarray(f(p) if callable(f) else f, float) * np.ones(len(p))
    #               gap, width, strips, base, lift, steps, rows, shade, inside
    sets = sets or ([(.022, .050, (0, 1), .003, .9, 5, 2, (.5, .9), .004)] if few else [(.0105, .026, (0, 1), .0012, .45, 7, 2, (.30, .62), .003), (.0105, .021, (0, 2, 3), .0035, .8, 8, 2, (.42, .85), .005), (.0125, .017, (2, 3, 4), .0055, 1.05, 8, 3, (.55, 1.), .007), (.024, .015, (5, 6), .0070, 1.25, 8, 2, (.7, 1.), .006)])
    for i, (gap, w, strips, base, up, steps, rows, shade, inside) in enumerate(sets):
        p, n = s.roots(gap / thin ** .5, r, inside); L = at(length, p) * r.uniform(.86, 1.08, len(p)); P, N = grow(s, p, n, way, L, at(lift, p) * up * r.uniform(.8, 1.2, len(p)), base * tall, steps * fine, at(fall, p), wander * (1 + .5 * i), seed=seed + i // 2, rise=rise, keep=steps, stop=None if stop is None else at(stop, p) + r.normal(0, .003 + .003 * (i > 1), len(p))); c.put(P, N, w * wide * r.uniform(.8, 1.2, len(p)), strips, r, shade, rows, **put)
    return c
def edge(s, c, r, way, length=.016, gap=.0045, deep=.010, wide=.010, strips=(7, 5), shade=(.6, .8), rise=.35, lift=.001, keep=None):
    """Short thin hairs along the hairline, so that it starts softly."""
    p, n = s.roots(gap, r, -.0015, deep, keep); P, N = grow(s, p, n, way, length * r.uniform(.6, 1.3, len(p)), lift, .0008, 4, wander=.5, seed=9, rise=rise); c.put(P, N, wide, strips, r, shade, 2, roll=.3, v=(0, .8))

FRONT = lambda high, temple, side=.000: [(0, high), (18, high - .001), (34, high - .006), (44, temple), (56, temple - .012), (64, side), (69, side - .030), (76, side - .034), (80, side + .012), (100, side + .022), (112, side + .002), (124, side - .030), (140, side - .062), (180, side - .072)]

def swept(s, r, few):
    """Combed back from the face with a parting, short at the sides."""
    part = .026; side = lambda p: np.sign(p[:, 0] - part)
    def way(p):
        a = np.abs(s.az(p)); high = np.clip((p[:, 1] - s.eye[1] - .035) / .04, 0, 1); k = side(p); return unit(np.stack([k * (.10 + .45 * np.clip(np.abs(p[:, 0] - part) / .030, 0, 1)) * high + np.sign(p[:, 0]) * .05, -.25 - .55 * (1 - high) - np.clip((a - 110) / 50, 0, 1) * 1.2, -1. + np.clip((a - 120) / 50, 0, 1) * .9], -1))
    high = lambda p: np.clip((p[:, 1] - s.eye[1] - .005) / .06, 0, 1); length = lambda p: .030 + .055 * high(p); lift = lambda p: .002 + .010 * high(p) * np.clip(1.3 - np.abs(s.az(p)) / 120, .3, 1)
    c = layers(s, r, way, length, lift, few, wander=.28, rise=.35, tall=.9, sets=None if few else [(.0105, .024, (0, 1), .0010, .45, 7, 2, (.42, .75), .010), (.0098, .019, (2, 3), .0028, .8, 7, 2, (.55, .95), .005), (.0105, .015, (2, 3, 4), .0045, 1.05, 7, 3, (.68, 1.1), .004), (.018, .014, (5, 6), .0060, 1.25, 7, 2, (.8, 1.1), .004)]); parting(s, c, r, way, part, .060, .005, few)
    few or edge(s, c, r, way, .026, .0040, .011, .009, strips=(4, 5), shade=(.8, 1.)); return c
def parting(s, c, r, way, part, length, lift, few=False, **k):
    """Hair set close along the parting, so that only a line of skin shows."""
    if few: return
    z = np.arange(s.c[2] - .012, s.c[2] + .095, .0034); p = np.concatenate([np.stack([part + q * r.uniform(.0002, .0018, len(z)), np.full(len(z), s.top + .01), z + r.normal(0, .001, len(z))], -1) for q in (1, -1)]); p, n = s.near(p); k0 = s.over(p) > .002; p, n = p[k0], n[k0]
    P, N = grow(s, p, n, way, length, lift, .0025, 16, seed=5, wander=.10, rise=.06, keep=7, **k); c.put(P, N, .013, (0, 2, 3), r, (.6, 1.), 3, v=(.03, 1), root=1.)

def bob(s, r, few, part=-.018, low=-.105, fringe=.010, sweep=0., out=0., lock=None, fall=.9):
    """Hangs from a parting to the jaw, cut straight, with hair over the brow. low, fringe: where it ends, from the eyes."""
    front = lambda p: (np.abs(s.az(p)) < 42) & (p[:, 2] > s.c[2] + .030)
    # The parting runs from the brow to the crown. Behind it, hair turns out of the crown to all sides.
    def way(p): d = (p - np.stack([np.full(len(p), part), p[:, 1], np.clip(p[:, 2], s.c[2] - .012, 9)], -1)) + [1e-5, 0, 0]; far = np.linalg.norm(d, axis=1, keepdims=True); return unit(d / far * np.clip(1 - far / .09, .05, 1) + V(0, -.35, 0) - V(0, 1, 0) * far / .05 + V(0, 0, -.22) * (p[:, 2:] > s.c[2] + .02))
    stop = lambda p: s.eye[1] + low + .012 * np.clip((np.abs(s.az(p)) - 90) / 90, 0, 1); lift = lambda p: .006 + .007 * np.clip((p[:, 1] - s.eye[1] - .03) / .05, 0, 1)
    c = layers(s, r, way, .30, lift, few, fall=fall, stop=stop, wander=.13, tall=1.1, fine=3)
    # The fringe comes forward from a little behind the hairline.
    def ahead(p): return unit(np.stack([p[:, 0] * 3 + sweep * (1 - 2 * (p[:, 0] > part + .002)), -.55 * np.ones(len(p)), .55 * np.ones(len(p))], -1))
    for gap, w, strips, base, rows, shade in ([(.016, .034, (2, 3), .006, 2, (.6, .95))] if few else [(.0085, .018, (0, 2), .0035, 2, (.35, .75)), (.0095, .014, (2, 3), .0060, 3, (.55, 1.)), (.016, .012, (4, 5, 6), .0080, 2, (.7, 1.))]):
        p, n = s.roots(gap, r, .003, .034, front)
        if not len(p): continue
        P, N = grow(s, p, n, ahead, .15, .007, base, 16, 1.1 if not sweep else .55, .12, seed=12, keep=5 if few else 8, stop=s.eye[1] + fringe + (p[:, 0] - part) * (.9 if sweep else 0) - np.abs(p[:, 0]) * (0 if sweep else .25) + r.normal(0, .004, len(p))); c.put(P, N, w, strips, r, shade, rows, tip=.6)
    parting(s, c, r, way, part, .24, .012, few, fall=fall, stop=s.eye[1] + low); few or edge(s, c, r, way, .030, .0060, .007, .010, keep=lambda p: ~front(p)); return c
def coiled(s, r, few):
    """Short and tightly wound, longer on top and nearly nothing at the edges."""
    high = lambda p: np.clip(s.over(p) / .060, 0, 1); way = lambda p: unit(unit(p - s.c) * .2 + wave(p, 31, .018) * 1.2 + V(0, .1, .25)); length = lambda p: .0045 + .0165 * high(p) ** 1.3; lift = lambda p: length(p) * .55
    sets = [(.014, .030, (0, 1), .003, .8, 4, 2, (.6, 1.), .002)] if few else [(.0056, .016, (0, 1), .0004, .4, 3, 2, (.45, .7), -.001), (.0056, .014, (1, 2, 3), .0010, 1.0, 4, 2, (.5, .95), .003), (.0080, .013, (2, 3, 4), .0016, 1.7, 4, 2, (.7, 1.), .008)]
    return layers(s, r, way, length, lift, few, wander=.6, rise=1.6, sets=sets, ball=1., roll=.8, tip=1., root=1.)
def cropped(s, r, few):
    """Thin, gray, cut by himself."""
    way = lambda p: unit(np.stack([p[:, 0] * 6, -.5 - .6 * np.clip((np.abs(s.az(p)) - 100) / 60, 0, 1), np.where(p[:, 1] > s.eye[1] + .07, .5, -.5)], -1)); high = lambda p: np.clip(s.over(p) / .05, 0, 1)
    c = layers(s, r, way, lambda p: .012 + .020 * high(p), lambda p: .002 + .004 * high(p), few, wander=.35, rise=.8, sets=None if few else [(.0085, .020, (0, 2), .0008, .5, 5, 2, (.35, .75), .002), (.0100, .016, (2, 3), .0016, 1., 5, 2, (.5, 1.), .004), (.020, .014, (5, 6), .003, 1.3, 5, 2, (.7, 1.), .006)]); few or edge(s, c, r, way, .012, .0055, .007, .009); return c
def ruffled(s, r, few):
    """Short at the nape and the sides, longer on top, pushed back by the wind and left that way."""
    high = lambda p: np.clip(s.over(p) / .05, 0, 1); round_ = lambda p: np.clip((np.abs(s.az(p)) - 95) / 50, 0, 1)
    way = lambda p: unit(np.stack([p[:, 0] * 5 + .25, -.35 - .9 * round_(p) - .5 * (1 - high(p)), -.9 + .9 * round_(p)], -1)); length = lambda p: .016 + .040 * high(p) * (1 - .35 * round_(p)); lift = lambda p: .002 + .011 * high(p)
    c = layers(s, r, way, length, lift, few, wander=.55, rise=.7, sets=None if few else [(.0085, .020, (0, 2), .0008, .5, 6, 2, (.35, .75), .002), (.0085, .016, (2, 3), .0020, 1., 6, 2, (.5, 1.), .004), (.0100, .013, (2, 3, 4), .0036, 1.3, 6, 3, (.65, 1.), .006), (.018, .011, (5, 6), .0045, 1.6, 6, 2, (.7, 1.), .008)]); few or edge(s, c, r, way, .016, .0050, .008, .009); return c
def brows(s, q, alpha, r, gap=.0015):
    """Short hairs where the brow's own picture has them. They rise at the nose and lie down toward the temple."""
    c = Cards(s); n = alpha.shape[0]
    for side in (1, -1):
        T, U = [], []
        for f, g in zip(q['f'], q['ft']):
            if q['p'][f][:, 0].mean() * side > 0: T += [(f[0], f[i], f[i + 1]) for i in range(1, len(f) - 1)]; U += [(g[0], g[i], g[i + 1]) for i in range(1, len(g) - 1)]
        t, u = q['p'][np.array(T)], q['uv'][np.array(U)]; area = np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1); i = r.choice(len(t), 6000, p=area / area.sum()); a = r.dirichlet((1, 1, 1), 6000); p, w = (t[i] * a[..., None]).sum(1), (u[i] * a[..., None]).sum(1); k = alpha[np.clip(((1 - w[:, 1]) * n).astype(int), 0, n - 1), np.clip((w[:, 0] * n).astype(int), 0, n - 1)] > .55; p = p[k]; out = []
        for v in p:
            if all(np.sum((v - o) ** 2) > gap ** 2 for o in out): out.append(v)
        p = np.array(out); x = np.abs(p[:, 0]); z = (x - x.min()) / np.ptp(x); d = unit(np.stack([side * (.35 + 1.2 * z), 1. - 1.55 * z + r.normal(0, .28, len(p)), -.3 * z], -1)); p, nn = s.near(p); P = [p - nn * .0003]; L = r.uniform(.0055, .0085, len(p)) * (1 - .3 * z)
        for j in range(3): y = P[-1] + d * (L / 3)[:, None]; b, nn = s.near(y); P.append(b + nn * (.0005 + .0003 * j)); d = unit(d + V(side * .15, -.10, 0))
        P = np.stack(P, 1); N = np.repeat(s.near(P[:, 0])[1][:, None], 4, 1); c.put(P, N, .0038 - .0012 * z, (4, 5), r, (.8, 1.), 2, roll=.1, tip=.6, v=(.05, .9))
    return c
