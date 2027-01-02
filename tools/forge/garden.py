"""What grows, weathers and is raked in the garden on the plaza. See art/props/garden.md."""
import numpy as np
import court
from court import Court
from kit import ball, bend, move, rot_x, rot_y, rot_z

SCALE = court.SCALE | {'bark': 0.62, 'moss': 0.40, 'gravel': 0.62, 'mossy': 0.62, 'rope': 0.9, 'straw': 0.5, 'bamboo': 0.9, 'leaf': 0.5}
BEVEL, NEAR, FAR, GLOW = 0.003, 0.05, 0.20, 2.2
STONE = '#8d8f88'


class Garden(Court):
    """Adds bark, moss, gravel and stone that has stood in the rain."""
    def age(self, s):
        import wear as a
        from wear import step
        super().age(s)
        seed, t = self.seed + 900, a.tints(s)
        up = np.clip(s.G[:, 1], 0, 1)
        q = s.of('bark')
        if q.any():
            crack = s.noise(0.030, seed, 4, stretch=(1, 0.16, 1)); fine = s.noise(0.007, seed + 1, 3, stretch=(1, 0.3, 1))
            deep = step(0.36, 0.56, crack)
            s.lay(q, t * (0.30 + 0.75 * deep + 0.35 * fine)[:, None], 0.90)
            s.high += q * (deep * 0.010 + fine * 0.0025)
            s.lay(q * step(0.52, 0.68, s.noise(0.16, seed + 2, 4)) * step(0.35, 0.60, fine) * 0.75, (0.19, 0.21, 0.17), 0.95)
            wet = q * step(0.50, 0.72, s.noise(0.22, seed + 3, 3) + 0.30 * up + 0.10 * np.clip(0.8 - s.P[:, 1], 0, 1))
            s.lay(wet * 0.85, np.array([0.050, 0.085, 0.022]) * (0.55 + 0.9 * s.noise(0.010, seed + 4, 3))[:, None], 0.97); s.high += wet * s.noise(0.006, seed + 5, 3) * 0.004
        q = s.of('moss')
        if q.any():
            pile = s.noise(0.006, seed + 6, 3); tone = s.noise(0.18, seed + 7, 3)
            s.lay(q, (np.array([0.046, 0.088, 0.020])[None] * (1 - tone)[:, None] + np.array([0.105, 0.135, 0.030])[None] * tone[:, None]) * (0.45 + 1.0 * pile)[:, None], 0.97)
            s.high += q * (pile * 0.006 + s.noise(0.05, seed + 8, 3) * 0.006)
        q = s.of('mossy')
        if q.any():
            speck = s.noise(0.004, seed + 9, 2); cloud = s.noise(0.14, seed + 10, 4)
            s.lay(q, t * (0.62 + 0.45 * cloud + 0.25 * speck)[:, None], 0.88); s.high += q * (s.noise(0.020, seed + 11, 4) * 0.0030 + speck * 0.0006)
            s.lay(q * step(0.60, 0.70, s.noise(0.035, seed + 12, 3)) * 0.6, (0.33, 0.34, 0.29), 0.95)
            green = q * step(0.66, 0.86, 0.62 * s.noise(0.09, seed + 13, 4) + 0.42 * up + 0.25 * np.clip(s.hollow, 0, 1))
            s.lay(green, np.array([0.060, 0.100, 0.026]) * (0.5 + 0.9 * s.noise(0.007, seed + 14, 3))[:, None], 0.97); s.high += green * s.noise(0.005, seed + 15, 3) * 0.0035
            run = q * step(0.58, 0.80, s.noise(0.03, seed + 16, 3, stretch=(1, 14, 1))) * (1 - up) * 0.45
            s.lay(run, (0.035, 0.036, 0.030), 0.85)
        q = s.of('bamboo')
        s.lay(q, t * (0.72 + 0.5 * s.noise(0.004, seed + 17, 2, stretch=(1, 0.04, 1)))[:, None], 0.42); s.lay(q * step(0.60, 0.75, s.noise(0.05, seed + 18, 3)) * 0.5, t * 0.45, 0.6)
        q = s.of('straw'); s.lay(q, np.array([0.40, 0.29, 0.13]) * (0.45 + 0.9 * s.noise(0.005, seed + 19, 2, stretch=(1, 0.1, 1)))[:, None], 0.85); s.high += q * s.noise(0.004, seed + 20, 2) * 0.002
        q = s.of('rope'); s.lay(q, t * (0.55 + 0.7 * s.noise(0.0025, seed + 21, 2))[:, None], 0.92)
        self.last(s, seed)

    def last(self, s, seed):
        pass


def rope(w, mat, path, r, strands=3, twist=9.0, sides=8, taper=None):
    """Strands laid around each other along a path."""
    p = np.asarray(path, float); d = np.gradient(p, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True)
    run = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    x = np.cross(d, (0.13, 0.97, 0.2)); x /= np.linalg.norm(x, axis=1, keepdims=True); y = np.cross(d, x)
    k = np.ones(len(p)) if taper is None else np.asarray(taper, float)
    for i in range(strands):
        a = run * twist / r * 0.11 + i * 2 * np.pi / strands
        w.tube(mat, p + (x * np.cos(a)[:, None] + y * np.sin(a)[:, None]) * (r * 0.52 * k)[:, None], r * 0.56, sides, taper=list(k))


def boulder(w, mat, at, size, rng, turn=0.0, n=34):
    """A rock with flat sides, sunk a little into the ground."""
    sx, sy, sz = size; cuts = [(v / np.linalg.norm(v), float(rng.uniform(0.62, 0.90))) for v in rng.normal(size=(13, 3))]
    ph = rng.uniform(0, 6.28, 6)
    def shape(p, u, t):
        a, b = u * 2 * np.pi, (t - 0.5) * np.pi
        d = np.stack([np.cos(b) * np.cos(a), np.sin(b), np.cos(b) * np.sin(a)], 1); r = np.ones(len(d))
        for v, far in cuts:
            k = d @ v; r = np.where(k > 0.05, np.minimum(r, far / np.maximum(k, 0.05)), r)
        r *= 1 + 0.030 * np.sin(5 * d[:, 0] + ph[0]) * np.sin(6 * d[:, 1] + ph[1]) + 0.014 * np.sin(13 * d[:, 2] + ph[2]) * np.sin(11 * d[:, 0] + ph[3])
        return d * r[:, None] * (sx, sy, sz)
    with w.push(move(*at) @ rot_y(turn)):
        w.grid(mat, (0, 0, 0), (-1, 0, 0), (0, 1, 0), n * 2, n, bend=lambda p, u, t: shape(p, 1 - u, t))


def bamboo(w, a, b, r, tone='#a89a4a', node=0.24, sides=16):
    """A cane from a to b, with its knots."""
    a, b = np.array(a, float), np.array(b, float); long = np.linalg.norm(b - a); n = max(2, int(long / node)); pts, rs = [], []
    for i in range(n):
        for f, k in ((0.0, 1.0), (0.03, 1.10), (0.06, 0.97), (0.5, 0.965), (0.94, 0.98)):
            pts.append(a + (b - a) * (i + f) / n); rs.append(k)
    pts.append(b); rs.append(1.0)
    w.tube('bamboo' + tone, pts, r, sides, taper=rs)


def flow(points, n=40):
    """A smooth line through points, n evenly spaced ones."""
    from scipy.interpolate import CubicSpline
    p = np.asarray(points, float); run = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    return CubicSpline(run, p)(np.linspace(0, run[-1], n))
