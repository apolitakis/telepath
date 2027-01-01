"""Cars that fly: the body of an old car from car.py, with a turbine lying flat where each wheel was, a belly worth looking at from the street, and paint that the game can change.

A flyer's file gives its curves as in car.py. Front toward +z, y = 0 is the ground when it stands on its legs (`carleg`). The color of its paint is left open: every texel says how much of it is bare paint, and the game mixes in the color of each single car.
"""
import numpy as np
import car as c
from armor import fan
from car import Car
from kit import ball, circle, move, rot_x, rot_y, rot_z, rounded

# the paint as it is baked. The game divides by it: see FLEET in src/render/real.ts
BASE = 0.5
SCALE = c.SCALE | {'under': 0.5, 'well': 0.35, 'belly': 0.85, 'duct': 0.6, 'steel': 0.6, 'dark': 0.7, 'black': 0.5, 'casing': 0.9, 'sign': 1.6, 'strip': 1.4, 'seatback': 0.5}
LIGHTS = {'lamp': (1.0, 0.94, 0.82), 'red': (1.0, 0.035, 0.03), 'amber': (1.0, 0.40, 0.05), 'burn': (0.26, 0.62, 1.0), 'strip': (1.0, 0.035, 0.03), 'white': (1.0, 0.95, 0.86), 'room': (1.0, 0.82, 0.58)}


class Flyer(Car):
    # low wide openings instead of round ones: their middle is at r, their top at r + arch
    axles, r, arch = (1.42, -1.40), 0.065, 0.415
    fan = 0.300            # how wide a turbine is, how high it lies, and how far it looks out of the flank
    lie = 0.290
    off = 0.095
    nose = 0.06
    tilt = 7
    sag = 0.040
    well = 0.38            # how far the openings reach in
    legs = ((0.46, 0.86), (0.46, -0.86))

    def face(self, x, y, way=1):
        """Where the skin of its nose or tail is."""
        f = self.ends[1] if way > 0 else self.ends[0]
        h = np.interp(y, *self._end(way))
        return f + way * self.nose * (1 - np.clip(np.abs(x) / h, 0, 1) ** 2) * 0.93

    def _end(self, way):
        f = self.ends[1] if way > 0 else self.ends[0]
        y = np.linspace(float(self.low(f)), float(self.top(f)), 12)
        return y, np.array([float(self.flank(f, q)) for q in y])

    def underside(self, x, z):
        h = self.half(z) - 0.055
        return self.low(z) - self.sag * (1 - np.clip(np.abs(x) / h, 0, 1) ** 4) * np.clip((z - self.ends[0]) / 0.3, 0, 1) * np.clip((self.ends[1] - z) / 0.3, 0, 1)

    def wells(self, w):
        """The inside of the openings, from the belly up. A car's own floor would show under the belly, so there is none."""
        cy = self.r + 0.012
        for z in self.axles:
            e0, e1 = (np.arcsin(np.clip((float(self.low(z + q * self.arch * 0.97)) + 0.004 - cy) / self.arch, -0.2, 0.9)) for q in (1, -1))
            x = float(self.flank(z, cy + self.arch * 0.7)) - 0.006
            a = np.linspace(e0, np.pi - e1, 40)
            for s in (-1, 1):
                def lip(y, q):  # the flank rolls in at its foot, and the sheet with it
                    return min(x, float(np.interp(y - self.low(q), [0, 0.012, 0.045, 0.08], self.half(q) - np.array([0.058, 0.026, 0.014, 0.010]))))
                v = np.array([[(s * (lip(yy, zz) if q is None else q), yy, zz) for q in (None, x - self.well * 0.5, x - self.well)] for b in a for yy, zz in [(cy + self.arch * np.sin(b), z + self.arch * np.cos(b))]])
                c.sheet(w, 'well', v, lambda p: np.stack([0 * p[:, 0], cy - p[:, 1], z - p[:, 2]], 1))
                w.poly('well', [(s * (x - self.well), cy + self.arch * np.sin(b), z + self.arch * np.cos(b)) for b in a], (s, 0, 0))

    def belly(self, w):
        """A floor of plates with openings for the turbines."""
        f0, f1 = self.ends
        cut = [a + s * self.arch for a in self.axles for s in (-1, 1)]
        z = np.unique(np.concatenate([np.linspace(f0, f1, 64), cut]))
        inner = min([float(self.half(a)) for a in self.axles] or [0.8]) - self.well + 0.02
        rows = []
        for q in z:
            e = float(self.half(q)) - 0.055
            i = min(inner, e * 0.9)
            x = np.concatenate([[-e], np.linspace(-e, -i, 4)[1:-1], np.linspace(-i, i, 13), np.linspace(i, e, 4)[1:-1], [e]])
            rows.append(np.stack([x, self.underside(x, q), np.full(len(x), q)], 1))
        v = np.array(rows)
        mid = (v[:-1, :-1] + v[1:, 1:]) / 2
        keep = np.ones(mid.shape[:2], bool)
        for a in self.axles:
            keep &= ~((np.abs(mid[..., 2] - a) < self.arch) & (np.abs(mid[..., 0]) > inner))
        c.sheet(w, 'belly', v, lambda p: np.tile([0, -1.0, 0], (len(p), 1)), {'belly': keep})

    def turbines(self, w, skin='casing'):
        for z in self.axles:
            for s in (-1, 1):
                turbine(w, s * (float(self.flank(z, 0.4)) + self.off - self.fan - 0.055), self.lie, z, self.fan, s, self.tilt, skin)

    def plumbing(self, w, glow=True):
        """What hangs under it: rails, a cooler, pipes, hatches of its legs, and a beacon."""
        f0, f1 = self.ends
        y = float(self.underside(0, 0))
        a0, a1 = max(f0 + 0.45, -9), f1 - 0.45
        for s in (-1, 1):
            w.box('dark', s * 0.30 - 0.035, y - 0.035, a0, s * 0.30 + 0.035, y + 0.03, a1, 0.008)
            for z in np.arange(a0 + 0.12, a1, 0.32):
                with w.push(move(s * 0.30, y - 0.035, z) @ rot_x(180)):
                    w.lathe('steel', [(0.013, 0), (0.012, 0.007), (0, 0.008)], 6)
            path = [(s * 0.17, y - 0.012, a0 + 0.1), (s * 0.17, y - 0.016, -0.5), (s * 0.22, y - 0.016, -0.3), (s * 0.22, y - 0.016, a1 - 0.3)]
            w.tube('steel' if s > 0 else 'rubber#5a1a10', path, 0.011, 8)
            for k in range(3):
                w.box('black', s * 0.22 - 0.03, y - 0.030, -0.1 + k * 0.5, s * 0.22 + 0.03, y, -0.07 + k * 0.5, 0.004)
        for z in np.linspace(a0 + 0.35, a1 - 0.35, max(3, round((a1 - a0) / 0.9))):
            w.box('dark', -0.40, y - 0.022, z - 0.03, 0.40, y + 0.02, z + 0.03, 0.006)
        # a cooler in the middle, warm from work
        for z, long in ((0.35, 0.44), (-0.55, 0.36)):
            w.box('black', -0.155, y - 0.012, z - long / 2, 0.155, y + 0.02, z + long / 2, 0.004)
            for k in np.arange(-long / 2 + 0.02, long / 2, 0.030):
                w.box('steel', -0.15, y - 0.030, z + k - 0.004, 0.15, y - 0.008, z + k + 0.004, 0.0015)
        for x, z in self.legs:
            for s in (-1, 1):
                yy = float(self.underside(x, z))
                w.box('black', s * x - 0.095, yy - 0.006, z - 0.155, s * x + 0.095, yy + 0.02, z + 0.155, 0.004)
                for e in (-1, 1):  # two flaps that hang open a little
                    with w.push(move(s * x + e * 0.098, yy - 0.004, z) @ rot_z(e * 62)):
                        w.box('belly', min(0, -e * 0.085), -0.004, -0.150, max(0, -e * 0.085), 0.004, 0.150, 0.002)
        with w.push(move(0, y - 0.01, -0.12) @ rot_x(180)):
            w.lathe('chrome', [(0.050, 0), (0.050, 0.012), (0.042, 0.016)], 28)
            w.lathe('red', [(0.041, 0.010), (0.036, 0.034), (0.020, 0.048), (0, 0.052)], 24)
        for s in (-1, 1):  # landing lamps
            z = f1 - 0.36
            with w.push(move(s * 0.34, float(self.underside(0.34, z)) - 0.004, z) @ rot_x(180 - 22)):
                w.lathe('black', [(0.058, -0.03), (0.058, 0.020), (0.050, 0.024), (0.047, 0.016)], 24)
                w.lathe('lamp', [(0.047, 0.015), (0.030, 0.021), (0, 0.023)], 24)

    def body(self, w, glass, floor=0.28, **tub):
        self.lower(w)
        self.cabin(w, glass)
        self.wells(w)
        self.belly(w)
        self.turbines(w)
        self.plumbing(w)
        if floor is not None:
            self.tub(w, floor, **tub)


def turbine(w, x, y, z, r, s, tilt=7, skin='casing'):
    """A wheel turned flat: a ring with blades in it, on an arm."""
    with w.push(move(x, y, z) @ rot_z(-s * tilt)):
        h = 0.155
        o = r + 0.055
        w.lathe(skin, [(r + 0.012, -h * 0.50), (o - 0.020, -h * 0.52), (o - 0.004, -h * 0.40), (o, -h * 0.20), (o, h * 0.18), (o - 0.006, h * 0.36), (o - 0.026, h * 0.50), (r + 0.016, h * 0.50), (r, h * 0.36)], 64)
        w.lathe('chrome', [(o + 0.0005, -h * 0.06), (o + 0.006, -h * 0.03), (o + 0.006, h * 0.03), (o + 0.0005, h * 0.06)], 64)
        w.lathe('duct', [(r, h * 0.36), (r - 0.004, -h * 0.2), (r + 0.012, -h * 0.50)][::-1], 64)
        w.lathe('burn', [(r - 0.006, -h * 0.46), (r - 0.022, -h * 0.40), (r - 0.020, -h * 0.30), (r - 0.003, -h * 0.28)], 64)
        w.lathe('dark', [(0, -h * 0.62), (r * 0.15, -h * 0.56), (r * 0.25, -h * 0.28), (r * 0.27, h * 0.10), (r * 0.20, h * 0.34), (0, h * 0.40)], 30)
        w.lathe('burn', [(r * 0.275, -h * 0.10), (r * 0.285, -h * 0.05), (r * 0.275, 0.0)], 30)
        for k in range(20):
            with w.push(rot_y(18 * k) @ move(0, -h * 0.05, 0) @ rot_x(32)):
                w.box('steel', r * 0.25, -h * 0.20, -0.004, r * 0.985, h * 0.20, 0.004, 0.0015)
        for k in range(3):  # what guards it, above and below
            with w.push(rot_y(120 * k + 30)):
                w.box('dark', r * 0.1, h * 0.38, -0.009, r * 1.02, h * 0.48, 0.009, 0.003)
                w.box('dark', r * 0.1, -h * 0.60, -0.007, r * 1.02, -h * 0.50, 0.007, 0.002)
        w.tube('dark', [(r * 0.62 * np.cos(t), h * 0.43, r * 0.62 * np.sin(t)) for t in np.linspace(0, 2 * np.pi, 41)[:-1]], 0.005, 6, closed=True)
        for k in range(8):
            with w.push(rot_y(45 * k + 12) @ move(o - 0.022, h * 0.5, 0)):
                w.lathe('steel', [(0.0085, -0.002), (0.0080, 0.005), (0, 0.006)], 6)
    # the arm it turns on, and a hose
    w.beam('dark', (x - s * 0.02, y + 0.075, z), (x - s * (r + 0.26), y + 0.13, z), 0.075, 0.05, 0.010)
    w.tube('steel', [(x - s * (r + 0.05), y + 0.20, z + 0.10), (x - s * 0.05, y + 0.07, z + 0.04)], 0.016, 10)
    w.tube('rubber#0c0c0d', [(x - s * 0.03, y + 0.07, z - 0.03), (x - s * 0.12, y + 0.16, z - 0.07), (x - s * (r + 0.16), y + 0.14, z - 0.10)], 0.010, 8)


def pod(w, x, y, z, r, front, back, h=0.34, skin='shell', vanes=22, e=2.5):
    """A turbine in a smooth shell of its own, longer behind than in front."""
    o = r + 0.075
    a = np.linspace(0, 2 * np.pi, 97)
    sx, sz = np.sin(a), np.cos(a)
    far = np.where(sz > 0, front, back)
    R = 1 / ((np.abs(sx) / o) ** e + (np.abs(sz) / far) ** e) ** (1 / e)
    tip = np.clip((R - o) / max(front - o, back - o, 1e-3), 0, 1)
    prof = [(0, -0.40), (0.10, -0.47), (0.35, -0.50), (0.70, -0.42), (0.92, -0.24), (1.0, -0.02), (0.96, 0.16), (0.80, 0.34), (0.50, 0.46), (0.22, 0.50), (0.06, 0.48), (0, 0.42)]
    v = np.array([[(x + sx[i] * (r + (R[i] - r) * t), y + h * q * (1 - 0.50 * tip[i] * t), z + sz[i] * (r + (R[i] - r) * t)) for t, q in prof] for i in range(len(a))])
    def way(p):
        d = np.stack([p[:, 0] - x, p[:, 2] - z], 1)
        l = np.linalg.norm(d, axis=1)
        an = np.arctan2(d[:, 0], d[:, 1]) % (2 * np.pi)
        m = (r + np.interp(an, a, R)) / 2
        return np.stack([d[:, 0] * (1 - m / l), (p[:, 1] - y) * 1.5, d[:, 1] * (1 - m / l)], 1)
    c.sheet(w, skin, v, way)
    with w.push(move(x, y, z)):
        w.lathe('duct', [(r, -h * 0.40), (r - 0.004, 0), (r, h * 0.42)][::-1], 72)
        w.lathe('burn', [(r - 0.004, -h * 0.40), (r - 0.026, -h * 0.34), (r - 0.022, -h * 0.26), (r - 0.003, -h * 0.24)], 72)
        w.lathe('dark', [(0, -h * 0.50), (r * 0.14, -h * 0.44), (r * 0.23, -h * 0.2), (r * 0.24, h * 0.12), (r * 0.17, h * 0.30), (0, h * 0.36)], 32)
        for k in range(vanes):
            with w.push(rot_y(360 / vanes * k) @ move(0, 0.0, 0) @ rot_x(30)):
                w.box('steel', r * 0.22, -h * 0.13, -0.005, r * 0.99, h * 0.13, 0.005, 0.002)
        for k in range(4):
            with w.push(rot_y(90 * k + 45)):
                w.box('dark', r * 0.1, h * 0.30, -0.012, r * 1.0, h * 0.38, 0.012, 0.004)
                w.box('dark', r * 0.1, -h * 0.46, -0.010, r * 1.0, -h * 0.38, 0.010, 0.003)
        for q in (0.45, 0.72):
            w.tube('dark', [(r * q * np.cos(t), h * 0.36, r * q * np.sin(t)) for t in np.linspace(0, 2 * np.pi, 49)[:-1]], 0.006, 6, closed=True)


def band(w, K, mat, y0, y1, way, wide, out=0.0, x0=None, n=49, thick=0.03):
    """A strip that follows the nose or the tail from -wide to wide, or from x0 to wide on both sides."""
    for a, b in ([(-wide, wide)] if x0 is None else [(-wide, -x0), (x0, wide)]):
        xs = np.linspace(a, b, n)
        prof = [(y0, -thick), (y0, out - 0.003), (y0 + 0.003, out), (y1 - 0.003, out), (y1, out - 0.003), (y1, -thick)]
        v = np.array([[(x, y, float(K.face(x, (y0 + y1) / 2, way)) + way * o) for y, o in prof] for x in xs])
        c.sheet(w, mat, v, lambda p: np.stack([0 * p[:, 0], 0 * p[:, 0], way + 0 * p[:, 0]], 1))
        for x, s in ((a, -1), (b, 1)):
            w.poly(mat, [(x, y, float(K.face(x, (y0 + y1) / 2, way)) + way * o) for y, o in prof], (s, 0, 0))


def mirror(w, K, s, y, z, out=0.10, size=0.062, mat='shell'):
    """A round mirror on a thin arm."""
    x = float(K.flank(z, y))
    w.beam('chrome', (s * (x - 0.05), y, z), (s * (x + out - 0.03), y + 0.055, z - 0.01), 0.03, 0.012, 0.004)
    with w.push(move(s * (x + out), y + 0.065, z - 0.01) @ rot_y(180 - s * 10) @ rot_x(90)):
        k = size / 0.066
        w.lathe(mat, [(0.0, -0.062 * k), (0.035 * k, -0.054 * k), (0.058 * k, -0.030 * k), (size, 0.0), (0.062 * k, 0.006)], 36)
        w.lathe('mirror', [(0.060 * k, 0.004), (0, 0.0045)], 36)


def grip(w, K, s, y, z, long=0.15, mat='chrome'):
    x = float(K.flank(z, y))
    a, b = sorted((s * (x - 0.002), s * (x + 0.020)))
    w.box(mat, a, y - 0.009, z - long / 2, b, y + 0.009, z + long / 2, 0.005)


def line(w, K, s, y, z0, z1, r=0.0055, mat='chrome', n=50):
    zz = np.linspace(z0, z1, n)
    w.tube(mat, [(s * (float(K.flank(q, y)) + 0.002), y, q) for q in zz], r, 8)


def gills(w, K, s, y0, y1, z, n=5, step=0.040, mat='chrome'):
    for k in range(n):
        q = z - step * k
        x = float(K.flank(q, (y0 + y1) / 2))
        a, b = sorted((s * (x - 0.01), s * (x + 0.006)))
        w.box(mat, a, y0, q - 0.005, b, y1, q + 0.005, 0.002)


def gutter(w, K, s, y, z0, z1, mat='chrome'):
    w.tube(mat, [(s * (float(K.side_x(z, y)) + 0.002), y, z) for z in np.linspace(z0, z1, 30)], 0.0055, 8)


def eye(w, K, x, y, r, way=1, mat='lamp', turn=8, sink=0.012, rim='chrome'):
    """A round lamp in its ring."""
    s = np.sign(x) or 1
    with w.push(move(x, y, float(K.face(x, y, way)) - way * sink) @ rot_y((0 if way > 0 else 180) + s * way * turn) @ rot_x(90)):
        w.lathe(rim, [(r + 0.006, 0), (r + 0.008, 0.022), (r + 0.002, 0.028), (r - 0.003, 0.020)], 40)
        w.lathe(mat, [(r - 0.002, 0.018), (r * 0.7, 0.028), (0, 0.034)], 36)


def bumper(w, K, way, y0, y1, wide, mat='chrome', out=0.046, rubber='rubber#121213'):
    xs = np.linspace(-wide, wide, 49)
    prof = [(y0, -0.03), (y0, out - 0.016), (y0 + 0.014, out), (y1 - 0.014, out), (y1, out - 0.016), (y1, -0.03)]
    v = np.array([[(x, y, float(K.face(x * 0.9, (y0 + y1) / 2, way)) + way * (o - 0.14 * np.clip((abs(x) - wide + 0.16) / 0.16, 0, 1) ** 2)) for y, o in prof] for x in xs])
    c.sheet(w, mat, v, lambda p: np.stack([0 * p[:, 0], 0 * p[:, 0], way + 0 * p[:, 0]], 1))
    if rubber:
        band(w, K, rubber, y0 + 0.022, y1 - 0.022, way, wide * 0.84, out + 0.005)


def jet(w, x, y, z, r, long=0.34, skin='casing'):
    """A nozzle that looks backward."""
    with w.push(move(x, y, z) @ rot_x(-90)):
        w.lathe(skin, [(r * 1.02, -long), (r * 1.16, -long * 0.6), (r * 1.12, -0.03), (r * 1.05, 0), (r * 0.98, 0), (r * 0.94, -0.03), (r * 0.80, -long * 0.55)], 48)
        w.lathe('burn', [(r * 0.80, -long * 0.55), (r * 0.5, -long * 0.50), (0, -long * 0.45)], 40)
        for k in range(12):
            with w.push(rot_y(30 * k)):
                w.box('steel', r * 0.80, -long * 0.5, -0.004, r * 0.97, -0.02, 0.004, 0.001)
        w.lathe('dark', [(r * 0.22, -long * 0.52), (r * 0.20, -long * 0.2), (0, -long * 0.02)], 24)


def paint(s, K, gaps=(), seats=(0.05, 0.05, 0.055), lining=(0.24, 0.23, 0.21), seed=300, rough=0.13, base='shell'):
    """Lays the stuff of car.py, and from then on keeps count of how much bare paint shows."""
    shell = c.paint(s, K, (BASE, BASE, BASE), gaps, rough, 0.0, seats, lining, seed=seed)
    s.mask = s.of(base) * 1.0
    dark = np.zeros(len(s.P), np.float32)
    for d, on in gaps:
        dark = np.maximum(dark, np.exp(-(d / 0.0026) ** 2) * 0.95 * on)
    s.mask *= 1 - dark
    was = s.was = s.lay
    def lay(m, color=None, *more, **named):
        was(m, color, *more, **named)
        if color is not None:
            s.mask = s.mask * (1 - np.clip(np.broadcast_to(np.asarray(m, np.float32), s.mask.shape), 0, 1))
    s.lay = lay
    s.lay(s.of('dark'), (0.022, 0.023, 0.025), 0.46, 0.4)
    s.lay(s.of('casing'), np.array([0.075, 0.077, 0.082]) * (0.9 + 0.2 * s.noise(0.2, seed + 40))[:, None], 0.38, 0.55)
    s.lay(s.of('duct'), (0.10, 0.10, 0.105), 0.30, 0.9)
    s.lay(s.of('steel'), np.array([0.34, 0.35, 0.36]) * (0.8 + 0.4 * s.noise(0.03, seed + 41))[:, None], 0.34, 1.0)
    from armor import plates
    belly = s.of('belly')
    s.lay(belly, np.array([0.105, 0.108, 0.114]) * (0.85 + 0.3 * s.noise(0.4, seed + 42))[:, None], 0.52, 0.25)
    plates(s, belly, 0.36, seed + 43, tone=0.16, bolt=0.006)
    return shell


def shine(s, much=None, K=None):
    """Turns on what glows. With a car, its turbines also light the belly beside them, which is what the street sees of it."""
    x, y, z = s.P.T
    if s.glow is None:
        s.glow = np.zeros((len(s.P), 3), np.float32)
    for name, color in LIGHTS.items():
        m = s.of(name)
        if not m.any():
            continue
        k = (much or {}).get(name, {'burn': 0.8, 'lamp': 1.0, 'red': 0.5, 'amber': 0.25, 'strip': 0.9, 'white': 0.6, 'room': 0.5}[name])
        ribs = 0.8 + 0.2 * np.sin(x * 2 * np.pi / 0.0075)
        s.glow += (m * k * ribs)[:, None].astype(np.float32) * np.array(color, np.float32)
    if K is not None:
        near = np.full(len(x), 9.0)
        for q in K.axles:
            near = np.minimum(near, np.hypot(np.abs(x) - (float(K.flank(q, 0.5)) + K.off - K.fan - 0.055), z - q))
        under = (s.of('belly') + s.of('dark') + s.of('steel') + s.of('well')) * (y < K.lie + 0.1)
        s.glow += (under * 0.030 * np.exp(-np.clip(near - K.fan, 0, 9) / 0.22) * (0.5 + 0.5 * s.noise(0.05, 61)))[:, None].astype(np.float32) * np.array(LIGHTS['burn'], np.float32)
    s.was(s.of('burn'), (0.20, 0.34, 0.45), 0.3)
    s.lay(s.of('white') + s.of('room'), (0.6, 0.58, 0.52), 0.25)


def worn(s, K, shell, chipped=0.14, film=0.5, wet=0.3, seed=300, primer=(0.20, 0.19, 0.18)):
    """A year in the air: chips on the nose, soot around the turbines, oil under the belly, beads of rain."""
    import wear as a
    from wear import step
    glow, s.glow = s.glow, None
    x, y, z = s.P.T
    away = 1 - np.clip(s.of('cloth') + s.of('tub') + s.of('lining') + s.of('dash') + s.of('dial') + s.of('sign'), 0, 1)
    a.chips(s, shell * step(0.2, 1.6, np.abs(z)), seed=seed + 1, much=chipped, size=0.006, thick=0.00010, bare=np.array(primer))
    a.scratches(s, shell, 110, seed=seed + 5, long=0.35, depth=0.00003, color=(0.30, 0.30, 0.30), thin=0.5)
    a.grime(s, 0.32 * away)
    near = np.full(len(x), 9.0)
    for q in K.axles:
        near = np.minimum(near, np.hypot(z - q + 0.05, (y - K.lie) * 1.3))
    f = step(0.55, 0.18, y) * (0.3 + 0.7 * s.noise(0.09, seed + 6)) * 0.7 + 0.7 * step(0.62, 0.36, near)
    s.lay(np.clip(f, 0, 1) * shell * film * 0.8, (0.030, 0.027, 0.024), 0.60, 0.0)
    under = s.of('belly') + s.of('dark') + s.of('steel')
    streak = s.noise(0.05, seed + 8, 4, 0.6, stretch=(1, 1, 9))
    s.lay(under * step(0.52, 0.80, streak) * 0.75, (0.012, 0.010, 0.009), 0.30)
    soot = (s.of('duct') + s.of('casing')) * step(0.35, 0.8, s.noise(0.07, seed + 9)) * 0.55
    s.lay(soot, (0.014, 0.013, 0.012), 0.72)
    cell = 0.0085
    q = s.P / cell
    i = np.floor(q)
    j = np.stack([np.modf(np.abs(np.sin((i * g).sum(1)) * 9187.3))[0] for g in ([12.9, 78.2, 37.7], [93.9, 67.3, 11.1], [45.3, 21.7, 88.8], [127.1, 311.7, 74.7])], 1)
    size = 0.12 + 0.20 * j[:, 0]
    d = np.linalg.norm(q - i - (0.3 + 0.4 * j[:, :3]), axis=1)
    bead = np.sqrt(np.clip(1 - (d / size) ** 2, 0, 1)) * (j[:, 3] < wet) * np.clip(shell + s.of('chrome'), 0, 1) * step(0.35, 0.5, y)
    s.high += bead * size * cell * 0.55
    s.lay(step(0.05, 0.3, bead), None, 0.03)
    s.glow = glow


def letters(s, text, at, right, up, wide, color='#e8e4d8', family='russo-one', size=170, rough=0.3, wear=None, depth=0.08, glow=0.0, weight=700):
    import wear as a
    from type import write, font
    w = int(sum(font(ch, size, family, weight).getlength(ch) for ch in text)) + 30
    s.stamp(a.label(w, int(size * 1.3), lambda d, ww, h: write(d, text, ww / 2, size * 0.03, size, color, family, weight, middle=True)), at, right, up, wide, depth=depth, rough=rough, wear=wear, glow=glow)


def under_number(s, K, text, z=-0.95, wide=0.62, color='#d8d4c6'):
    """The police read it from the street."""
    from wear import step
    keep = s.of('belly') * np.clip(1.3 - 0.9 * s.noise(0.04, 77), 0, 1)
    letters(s, text, (0, float(K.underside(0, z)), z), (-1, 0, 0), (0, 0, 1), wide, color, wear=keep, depth=0.05, rough=0.5)
