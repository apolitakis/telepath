"""New York's cars on wheels: one closed skin lofted along the car, wheels, mirrors, and everything else (glass, lamps, seams, grille) laid on as paint, so that a car stays small
enough to stand a thousand times. Front toward +z, wheels on y = 0. Bare paint is left half gray, and the game mixes in each car's own color, as with the flying cars.
Build with a picture of 1024: python tools/forge/prop.py nysedan 1024
"""
import numpy as np
from scipy.interpolate import PchipInterpolator
from car import inside
from kit import move, rot_x, rot_y, rot_z, smooth

BASE = 0.5
BEVEL, NEAR, GLOW, FAR, OFF = 0.004, 0.08, 3.0, 0.16, 0.012
SCALE = {'shell': 1.0, 'tire': 0.45, 'rim': 0.9, 'black': 0.25, 'trim': 0.4, 'sign': 2.0, 'plate': 1.6}


def curve(keys):
    k = np.array(sorted(keys), float)
    f = PchipInterpolator(k[:, 0], k[:, 1])
    return lambda q: f(np.clip(q, k[0, 0], k[-1, 0]))


class Shape:
    def __init__(self, ends, axles, r, arch, w, b, hb, ht, wt, crown=0.03, tire=0.24, bulge=0.035):
        self.ends, self.axles, self.r, self.arch, self.tire, self.crown, self.bulge = ends, axles, r, arch, tire, crown, bulge
        self.keys = sorted({q for c in (w, b, hb, ht, wt) for q, _ in c})
        self.w, self.b, self.hb, self.ht, self.wt = (curve(c) for c in (w, b, hb, ht, wt))

    def bottom(self, z):
        y = float(self.b(z))
        for a in self.axles:
            d = abs(z - a)
            if d < self.arch:
                y = max(y, self.r + np.sqrt(self.arch ** 2 - d * d))
        return y

    def section(self, z):
        """Half of a cut across the car, from the middle underneath over the flank to the middle on top."""
        b, w, hb, wt = self.bottom(z), float(self.w(z)), float(self.hb(z)), float(self.wt(z))
        ht = max(float(self.ht(z)), hb + 0.012)
        up = lambda d: max(hb + 0.004, ht - d)
        y9 = up(0.075)
        p = [(0, b), (w - 0.16, b), (w - 0.040, b + 0.030), (w - 0.006, b + 0.11), (w, b + 0.46 * (hb - b)), (w - 0.008, hb - 0.12), (w - 0.026, hb - 0.040), (w - 0.065, hb),
             ((w - 0.065 + wt) / 2 + 0.014, (hb + y9) / 2), (wt, y9), (wt - 0.032, up(0.026)), (wt - 0.11, ht + 0.002), (wt * 0.52, ht + self.crown * 0.72), (0, ht + self.crown)]
        return np.array([(x, y, z) for x, y in p])

    def loft(self, w_, extra=()):
        f0, f1 = self.ends
        z = [*np.linspace(f0, f1, int((f1 - f0) / 0.11)), *self.keys, *extra]
        for a in self.axles:
            z += [a + self.arch * np.sin(t) for t in np.linspace(-np.pi / 2, np.pi / 2, 17)]
        z = np.unique(np.round(np.clip(z, f0, f1), 4))
        z = z[np.concatenate([[True], np.diff(z) > 0.012])]
        z[-1] = f1
        half = np.array([self.section(q) for q in z])
        full = np.concatenate([half, (half * (-1, 1, 1))[:, -2:0:-1]], 1)
        full = np.concatenate([full, full[:, :1]], 1)   # closed around
        m, k = full.shape[:2]
        v = full.reshape(-1, 3)
        i, j = np.meshgrid(np.arange(m - 1), np.arange(k - 1), indexing='ij')
        a = (i * k + j).ravel()
        f = np.concatenate([np.stack([a, a + 1, a + k + 1], 1), np.stack([a, a + k + 1, a + k], 1)])
        n = smooth(v, f)
        # the seam where it closes shares its normals
        ring = n.reshape(m, k, 3)
        ring[:, 0] = ring[:, -1] = (ring[:, 0] + ring[:, -1]) / np.linalg.norm(ring[:, 0] + ring[:, -1], axis=1)[:, None]
        n = ring.reshape(-1, 3)
        mid = np.stack([0 * v[:, 0], v[:, 1] - 0.9, 0 * v[:, 2]], 1)
        if (n * mid).sum() < 0:
            n, f = -n, f[:, ::-1]
        w_.add('shell', v, n, np.zeros((len(v), 2)), f)
        for row, zz, way in ((full[-1], f1, 1), (full[0], f0, -1)):
            c = np.array([0, (row[:, 1].min() + row[:, 1].max()) / 2, zz])
            rings = np.array([c + (row - c) * s + (0, 0, way * self.bulge * (1 - s * s)) for s in (1.0, 0.94, 0.84, 0.66, 0.44, 0.22, 0.001)])
            mm, kk = rings.shape[:2]
            vv = rings.reshape(-1, 3)
            i, j = np.meshgrid(np.arange(mm - 1), np.arange(kk - 1), indexing='ij')
            a = (i * kk + j).ravel()
            ff = np.concatenate([np.stack([a, a + kk, a + kk + 1], 1), np.stack([a, a + kk + 1, a + 1], 1)])
            nn = smooth(vv, ff)
            if (nn[:, 2] * way).sum() < 0:
                nn, ff = -nn, ff[:, ::-1]
            w_.add('shell', vv, nn, np.zeros((len(vv), 2)), ff)


def wheel(w, sh, x, z, s):
    r, h, q = sh.r, sh.tire / 2, sh.r * 0.70
    with w.push(move(x, r, z) @ rot_z(-90 * s)):
        w.lathe('tire', [(q, -h * 0.9), (r - 0.05, -h), (r - 0.016, -h * 0.84), (r, -h * 0.55), (r, h * 0.55), (r - 0.016, h * 0.84), (r - 0.05, h), (q, h * 0.9)], 28)
        w.lathe('black', [(q + 0.004, h * 0.25), (0, h * 0.26)], 20)
        w.lathe('rim', [(q + 0.004, h * 0.9), (q, h * 1.02), (q - 0.022, h * 1.02), (q - 0.030, h * 0.55)], 28)
        w.lathe('rim', [(0.085, h * 0.55), (0.072, h * 0.86), (0.035, h * 0.98), (0, h * 1.0)], 20)
        for k in range(5):
            with w.push(rot_y(72 * k + 18)):
                for e in (-1, 1):
                    with w.push(rot_y(e * 7)):
                        w.box('rim', 0.06, h * 0.55, -0.018, q - 0.018, h * 0.86, 0.018, 0.006)


def wheels(w, sh, track):
    for z in sh.axles:
        for s in (-1, 1):
            wheel(w, sh, s * track, z, s)


def mirrors(w, x, y, z, high=0.14):
    for s in (-1, 1):
        w.box('trim', min(s * (x - 0.10), s * (x + 0.05)), y - 0.01, z - 0.04, max(s * (x - 0.10), s * (x + 0.05)), y + 0.03, z + 0.03, 0.008)
        w.box('shell', min(s * (x + 0.01), s * (x + 0.17)), y, z - 0.06, max(s * (x + 0.01), s * (x + 0.17)), y + high, z + 0.07, 0.04)


def plates(w, z0, z1, y0, y1):
    w.box('plate', -0.16, y1 - 0.075, z1 - 0.02, 0.16, y1 + 0.075, z1 + 0.012, 0.004)
    w.box('plate', -0.16, y0 - 0.075, z0 - 0.012, 0.16, y0 + 0.075, z0 + 0.02, 0.004)


# ---- the four

CROSS = Shape(
    ends=(-2.28, 2.30), axles=(1.40, -1.32), r=0.355, arch=0.43,
    w=[(-2.28, 0.80), (-2.17, 0.88), (-1.9, 0.925), (-1.0, 0.935), (1.2, 0.930), (1.95, 0.905), (2.18, 0.855), (2.30, 0.755)],
    b=[(-2.28, 0.46), (-2.05, 0.31), (-1.0, 0.235), (1.0, 0.235), (2.05, 0.27), (2.30, 0.38)],
    hb=[(-2.28, 1.08), (-1.9, 1.14), (-0.9, 1.10), (0.4, 1.075), (1.05, 1.085), (1.6, 1.02), (2.05, 0.93), (2.22, 0.86), (2.30, 0.79)],
    ht=[(-2.28, 1.10), (-2.18, 1.24), (-2.0, 1.50), (-1.75, 1.615), (-1.2, 1.68), (-0.4, 1.695), (0.1, 1.665), (0.30, 1.61), (0.70, 1.37), (1.05, 1.12), (1.2, 1.06)],
    wt=[(-2.28, 0.60), (-1.9, 0.645), (-0.4, 0.675), (0.3, 0.66), (0.7, 0.71), (1.05, 0.77), (1.6, 0.74), (2.30, 0.54)])

SEDAN = Shape(
    ends=(-2.40, 2.42), axles=(1.46, -1.37), r=0.335, arch=0.405,
    w=[(-2.40, 0.74), (-2.26, 0.855), (-1.9, 0.90), (-0.8, 0.915), (1.3, 0.915), (2.0, 0.885), (2.28, 0.825), (2.42, 0.70)],
    b=[(-2.40, 0.46), (-2.1, 0.28), (-1.0, 0.195), (1.0, 0.195), (2.15, 0.22), (2.42, 0.34)],
    hb=[(-2.40, 0.93), (-2.2, 1.04), (-1.6, 1.035), (-0.5, 0.965), (0.6, 0.945), (1.05, 0.955), (1.7, 0.85), (2.15, 0.755), (2.32, 0.695), (2.42, 0.64)],
    ht=[(-2.40, 0.90), (-1.85, 1.06), (-1.55, 1.18), (-1.05, 1.41), (-0.55, 1.455), (0.0, 1.43), (0.25, 1.36), (0.70, 1.13), (1.05, 0.975), (1.2, 0.93)],
    wt=[(-2.40, 0.60), (-1.6, 0.66), (-1.0, 0.60), (-0.3, 0.625), (0.25, 0.61), (1.05, 0.74), (1.8, 0.70), (2.42, 0.48)])

VAN = Shape(
    ends=(-2.90, 2.80), axles=(1.86, -1.50), r=0.385, arch=0.47, tire=0.27, crown=0.05, bulge=0.012,
    w=[(-2.90, 1.04), (-2.82, 1.09), (-2.6, 1.10), (2.2, 1.10), (2.55, 1.075), (2.72, 1.02), (2.80, 0.93)],
    b=[(-2.90, 0.52), (-2.5, 0.48), (2.4, 0.46), (2.80, 0.50)],
    hb=[(-2.90, 1.35), (2.2, 1.35), (2.55, 1.40), (2.80, 1.30)],
    ht=[(-2.90, 2.64), (-2.80, 2.70), (1.9, 2.70), (2.30, 2.64), (2.44, 2.54), (2.54, 2.20), (2.64, 1.60), (2.70, 1.47), (2.80, 1.35)],
    wt=[(-2.90, 1.04), (2.2, 1.04), (2.55, 0.99), (2.80, 0.84)])


def crossover(w):
    CROSS.loft(w)
    wheels(w, CROSS, 0.815)
    mirrors(w, 0.90, 1.11, 0.92)
    plates(w, CROSS.ends[0] - 0.035, CROSS.ends[1] + 0.035, 0.80, 0.52)
    for s in (-1, 1):   # roof rails
        w.tube('trim', [(s * 0.55, 1.70, -1.6), (s * 0.57, 1.745, -1.45), (s * 0.57, 1.755, -0.3), (s * 0.55, 1.705, -0.12)], 0.016, 6)


def topper(w):
    """The light a taxi wears: a low lit box across the roof."""
    y = 1.722
    w.box('trim', -0.30, y - 0.01, -0.62, 0.30, y + 0.03, -0.36, 0.008)
    w.box('sign', -0.36, y + 0.028, -0.585, 0.36, y + 0.175, -0.395, 0.035)


def sedan(w):
    SEDAN.loft(w)
    wheels(w, SEDAN, 0.805)
    mirrors(w, 0.875, 0.965, 0.84, 0.12)
    plates(w, SEDAN.ends[0] - 0.035, SEDAN.ends[1] + 0.035, 0.78, 0.45)


def stepvan(w):
    VAN.loft(w, extra=(2.44, 2.49, 2.54, 2.59))
    wheels(w, VAN, 0.93)
    for s in (-1, 1):   # tall mirrors on arms, and the step at the door
        w.tube('trim', [(s * 1.07, 1.95, 2.48), (s * 1.27, 1.90, 2.52), (s * 1.27, 1.45, 2.52), (s * 1.07, 1.40, 2.48)], 0.016, 6)
        w.box('trim', min(s * 1.20, s * 1.34), 1.46, 2.48, max(s * 1.20, s * 1.34), 1.86, 2.55, 0.02)
    w.box('trim', -1.08, 0.40, -3.02, 1.08, 0.52, -2.86, 0.02)
    w.box('trim', -1.04, 0.40, 2.74, 1.04, 0.62, 2.87, 0.04)
    plates(w, -3.02, 2.87, 0.75, 0.51)


# ---- paint

def mirrored(poly):
    return poly + [(-x, y) for x, y in poly[::-1]]


def paint(s, sh, side=(), screen=(), hatch=(), head=(), tail=(), grille=(), seams=(), black=(), cladding=False, rocker=0.40, seed=5):
    """side: windows as outlines in (z, y). screen, hatch: outlines in (x, y) with the z from which on they are. head, tail: (x0, x1, y0, y1) of a lamp on one side.
    grille: (half width, y0, y1). seams: (distance to a line, where). black: places of plain black plastic."""
    x, y, z = s.P.T
    gx, gy, gz = s.G.T
    shell = s.of('shell')
    f0, f1 = sh.ends
    s.mask = np.zeros(len(s.P), np.float32)
    s.glow = np.zeros((len(s.P), 3), np.float32)
    s.high += shell * 0

    def cover(m, color, rough, metal=0.0):
        m = np.clip(m, 0, 1)
        s.lay(m, color, rough, metal)
        s.mask *= 1 - m

    s.lay(shell, (BASE, BASE, BASE), 0.26, 0.0)
    s.mask = shell.astype(np.float32)
    for d, on in seams:
        line = shell * on * np.exp(-(d / 0.006) ** 2)
        cover(line * 0.92, (0.012, 0.012, 0.012), 0.6)
        s.high -= line * 0.004
    # glass with rubber around it
    flank = shell * (np.abs(gx) > 0.55)
    glass = np.zeros(len(s.P), np.float32)
    edge = np.zeros(len(s.P), np.float32)
    for c in side:
        d = inside(s.P[:, [2, 1]], c, 0.045)
        glass = np.maximum(glass, flank * np.clip(d / 0.004, 0, 1))
        edge = np.maximum(edge, flank * np.clip((d + 0.028) / 0.004, 0, 1))
    for panes, on in ((screen, gz > 0.12), (hatch, gz < -0.12)):
        for c, zz, way in panes:
            here = shell * on * (z * way > zz * way) * (np.abs(gx) < 0.80)
            d = inside(s.P[:, [0, 1]], c, 0.07)
            glass = np.maximum(glass, here * np.clip(d / 0.004, 0, 1))
            edge = np.maximum(edge, here * np.clip((d + 0.03) / 0.004, 0, 1))
    cover(edge, (0.012, 0.012, 0.013), 0.45)
    belt = edge * flank * (y < float(sh.hb(0)) + 0.075)
    cover(belt, (0.30, 0.31, 0.33), 0.2, 0.9)
    # a hint of seats and a pale band of sky in the glass
    inner = np.clip((y - (float(sh.hb(0)) + 0.02)) / 0.55, 0, 1)
    cover(glass, np.stack([0.02 + 0.10 * inner ** 2, 0.028 + 0.14 * inner ** 2, 0.04 + 0.20 * inner ** 2], 1), 0.03, 0.85)
    # plain black plastic: underneath, the wheel houses, the foot of the flanks
    under = shell * np.maximum(np.clip((-gy - 0.45) * 6, 0, 1), np.clip((rocker - y) / 0.008, 0, 1))
    arches = np.zeros(len(s.P), np.float32)
    for a in sh.axles:
        d = np.hypot(z - a, y - sh.r)
        arches = np.maximum(arches, (d < sh.arch + (0.085 if cladding else 0.02)) * (y > 0.15) * 1.0)
    cover(np.maximum(under, shell * arches), (0.016, 0.016, 0.017), 0.55)
    for m in black:
        cover(shell * m, (0.014, 0.014, 0.015), 0.45)
    nose, back = shell * (z > f1 - 0.42) * (gz > 0.22), shell * (z < f0 + 0.42) * (gz < -0.22)
    ax = np.abs(x)
    if grille:
        half, y0, y1 = grille
        g = nose * np.clip(inside(s.P[:, [0, 1]], [(-half * 0.86, y0), (half * 0.86, y0), (half, y1), (-half, y1)], 0.04) / 0.004, 0, 1)
        slat = (np.sin(y * 2 * np.pi / 0.046) > 0.55) * 1.0
        cover(g, np.array([0.008, 0.008, 0.009]) + (g * slat)[:, None] * 0.14, 0.3, 0.5)
        s.high += g * slat * 0.002
    for boxes, on, color, glow, chrome in ((head, nose, (0.62, 0.66, 0.70), (1.0, 0.93, 0.80), 0.7), (tail, back, (0.22, 0.004, 0.006), (1.0, 0.03, 0.02), 0.2)):
        for x0, x1, y0, y1 in boxes:
            d = inside(np.stack([ax, y], 1), [(x0, y0), (x1, y0 + 0.012), (x1, y1), (x0, y1 - 0.012)], 0.03)
            m = on * np.clip(d / 0.004, 0, 1)
            cover(on * np.clip((d + 0.015) / 0.004, 0, 1), (0.012, 0.012, 0.013), 0.3)
            ribs = 0.75 + 0.25 * np.sin(ax * 2 * np.pi / 0.03)
            cover(m, np.array(color) * ribs[:, None], 0.06, chrome)
            core = m * np.clip((d - 0.012) / 0.01, 0, 1) * (0.35 + 0.65 * (np.sin(ax * 2 * np.pi / 0.085) > -0.2))
            s.glow += (core * (0.75 if chrome > 0.5 else 0.5))[:, None].astype(np.float32) * np.array(glow, np.float32)
    # tires, rims and the rest
    s.lay(s.of('tire'), np.array([0.014, 0.014, 0.015]) * (0.8 + 0.4 * s.noise(0.02, seed))[:, None], 0.82, 0.0)
    rad = np.full(len(s.P), 9.0)
    for a in sh.axles:
        rad = np.minimum(rad, np.hypot(z - a, y - sh.r))
    tread = s.of('tire') * (rad > sh.r - 0.012) * (np.abs(np.sin(x * 2 * np.pi / 0.055)) > 0.86)
    s.lay(tread, (0.004, 0.004, 0.004), 0.9)
    s.lay(s.of('tire') * (np.abs(rad - sh.r * 0.84) < 0.006), (0.04, 0.04, 0.042), 0.6)
    s.lay(s.of('rim'), np.array([0.42, 0.43, 0.45]) * (0.9 + 0.2 * s.noise(0.03, seed + 1))[:, None], 0.28, 0.9)
    s.lay(s.of('black'), (0.012, 0.012, 0.013), 0.7, 0.0)
    s.lay(s.of('trim'), (0.018, 0.018, 0.019), 0.42, 0.0)
    s.lay(s.of('plate'), (0.62, 0.55, 0.20), 0.35, 0.0)
    s.lay(s.of('plate') * (np.abs(np.sin(x * 2 * np.pi / 0.058)) > 0.5) * (np.abs(x) < 0.125) * (np.abs(y - np.where(z > 0, _plate(z, y, s, 1), _plate(z, y, s, 0))) < 0.032), (0.01, 0.014, 0.05), 0.4)
    # a little road film low down, on paint and tires
    dirt = np.clip((0.62 - y) / 0.35, 0, 1) * (0.3 + 0.7 * s.noise(0.08, seed + 2)) * (shell + s.of('tire') * 0.5) * (1 - glass)
    s.lay(dirt * 0.45, (0.052, 0.045, 0.038), 0.65)
    s.mask *= 1 - dirt * 0.4


def _plate(z, y, s, front):
    on = (s.of('plate') > 0.5) & ((z > 0) == bool(front))
    return float(y[on].mean()) if on.any() else 0.0


def sign(s, y, z, text='TAXI'):
    import wear as a
    from type import write
    m = s.of('sign')
    s.lay(m, (0.80, 0.70, 0.40), 0.3, 0.0)
    s.mask *= 1 - m
    s.glow += (m * 0.38)[:, None].astype(np.float32) * np.array((1.0, 0.76, 0.34), np.float32)
    face = a.label(460, 120, lambda d, w, h: (d.rectangle((0, 0, w, h), '#f2d58a'), write(d, text, w / 2, 8, 96, '#141414', 'overpass', 800, middle=True)))
    for way in (1, -1):
        s.stamp(face, (0, y, z + way * 0.095), (way, 0, 0), (0, 1, 0), 0.56, depth=0.05, rough=0.25, wear=m, glow=0.4, steep=0.3)


def cross_paint(s):
    x, y, z = s.P.T
    flank = np.abs(s.G[:, 0]) > 0.55
    door = flank * (y > 0.40) * (y < 1.09)
    up = s.G[:, 1] > 0.5
    handles = [flank * (np.abs(z - q) < 0.085) * (np.abs(y - 0.985) < 0.018) * 1.0 for q in (0.02, -0.92)]
    paint(s, CROSS,
          side=[[(0.86, 1.14), (-0.17, 1.135), (-0.17, 1.585), (0.22, 1.565)], [(-0.28, 1.135), (-1.08, 1.15), (-1.04, 1.585), (-0.28, 1.60)], [(-1.18, 1.16), (-1.74, 1.23), (-1.48, 1.50), (-1.15, 1.56)]],
          screen=[([(-0.755, 1.14), (0.755, 1.14), (0.605, 1.62), (-0.605, 1.62)], 0.2, 1)],
          hatch=[([(-0.64, 1.23), (0.64, 1.23), (0.57, 1.56), (-0.57, 1.56)], -1.7, -1)],
          head=[(0.44, 0.80, 0.725, 0.855)], tail=[(0.56, 0.79, 0.93, 1.06)], grille=(0.42, 0.50, 0.80), cladding=True,
          seams=[(z - 0.92, door), (z + 0.225, door), (z + 1.30, flank * (y > 0.80) * (y < 1.12)), (y - 0.40, flank * (z < 0.92) * (z > -0.9)),
                 (np.abs(x) - 0.70, up * (z > 1.15) * (z < 2.2)), (z - 2.2, up * (np.abs(x) < 0.70)), (y - 0.62, (s.G[:, 2] < -0.5) * (np.abs(x) < 0.8))],
          black=[*handles, (z < -2.0) * (y < 0.60), (z > 2.0) * (y < 0.47)], rocker=0.40, seed=21)


def sedan_paint(s):
    x, y, z = s.P.T
    flank = np.abs(s.G[:, 0]) > 0.55
    door = flank * (y > 0.33) * (y < 0.955)
    up = s.G[:, 1] > 0.5
    handles = [flank * (np.abs(z - q) < 0.085) * (np.abs(y - 0.855) < 0.016) * 1.0 for q in (0.02, -0.92)]
    paint(s, SEDAN,
          side=[[(0.78, 0.995), (-0.16, 0.99), (-0.16, 1.37), (0.15, 1.355)], [(-0.26, 0.99), (-1.30, 1.055), (-0.96, 1.345), (-0.26, 1.385)]],
          screen=[([(-0.72, 0.99), (0.72, 0.99), (0.555, 1.385), (-0.555, 1.385)], 0.2, 1)],
          hatch=[([(-0.64, 1.10), (0.64, 1.10), (0.54, 1.40), (-0.54, 1.40)], -0.9, -1)],
          head=[(0.38, 0.77, 0.575, 0.685)], tail=[(0.40, 0.76, 0.83, 0.93)], grille=(0.36, 0.40, 0.62),
          seams=[(z - 0.88, door), (z + 0.215, flank * (y > 0.33) * (y < 1.38)), (z + 1.22, flank * (y > 0.70) * (y < 0.98)), (y - 0.31, flank * (z < 0.88) * (z > -0.93)),
                 (np.abs(x) - 0.69, up * (z > 1.12) * (z < 2.28)), (np.abs(x) - 0.66, up * (z < -1.75)), (z - 2.28, up * (np.abs(x) < 0.69))],
          black=[*handles, (z < -2.15) * (y < 0.52), (z > 2.2) * (y < 0.36)], rocker=0.30, seed=31)


def van_paint(s):
    x, y, z = s.P.T
    flank = np.abs(s.G[:, 0]) > 0.6
    rear = s.G[:, 2] < -0.6
    # the panels of the box, its sliding door, and the roll door at the back with its slats
    seams = [(z - q, flank * (y > 0.55) * (y < 2.60) * (z < 1.3)) for q in (1.22, 0.10, -1.05, -2.20)]
    seams += [(z - q, flank * (y > 0.55) * (y < 2.45)) for q in (2.40, 1.40)]
    seams += [(y - 2.52, flank), (y - 1.02, flank * (z < 1.30)), (y - 2.45, flank * (z > 1.40) * (z < 2.40))]
    seams += [(y - q, rear * (np.abs(x) < 0.90)) for q in np.arange(0.72, 2.45, 0.19)]
    seams += [(np.abs(x) - 0.92, rear * (y > 0.6) * (y < 2.45)), (y - 2.45, rear * (np.abs(x) < 0.92))]
    handles = [flank * (np.abs(z - 1.52) < 0.03) * (np.abs(y - 1.25) < 0.10) * 1.0, rear * (np.abs(x) < 0.07) * (np.abs(y - 0.95) < 0.02) * 1.0]
    paint(s, VAN,
          side=[[(2.33, 1.50), (1.52, 1.50), (1.52, 2.35), (2.30, 2.35)]],
          screen=[([(-0.93, 1.62), (-0.03, 1.62), (-0.03, 2.42), (-0.90, 2.42)], 2.3, 1), ([(0.03, 1.62), (0.93, 1.62), (0.90, 2.42), (0.03, 2.42)], 2.3, 1)],
          head=[(0.62, 0.88, 0.90, 1.08)], tail=[(0.92, 1.03, 0.90, 1.22)], grille=(0.50, 0.72, 1.20), seams=seams, black=handles, rocker=0.62, seed=41)
