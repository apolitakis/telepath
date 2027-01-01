"""Hats lined with foil, for people who want their thoughts to themselves. 1.62 x 2.34 x 0.44 m. Front toward +z, origin: middle of its foot, at its back. See hatwall.md."""
import numpy as np
import shelfwall
from kit import ball, circle, move, rot_x, rot_y, rot_z

EYES = [((0.95, 1.45, 3.0), (0, 1.12, 0.2), 46), ((-0.30, 1.55, 1.45), (-0.25, 1.32, 0.2), 48)]
BEVEL = 0.002
NEAR = 0.03
FAR = 0.3
SCALE = shelfwall.SCALE
SCALE_IN = {'wall': 0.45, 'shelf': 0.5, 'led': 0.3, 'head': 1.1, 'felt': 1.1, 'knit': 1.3, 'foil': 1.1, 'band': 1.2, 'metal': 1.1, 'leather': 1.1, 'straw': 1.2, 'tag': 2.6, 'wire': 0.7}
FLOORS = (0.18, 0.66, 1.14, 1.62)
SAYS = [('静かな帽子', '4800'), ('二重アルミ', '7200'), ('考えごと用', '3900'), ('会議用', '5400'), ('台所製', '980'), ('祖父の方式', '非売品'), ('夢もれ防止', '6600'), ('片耳だけ', '2100'), ('雨の日用', '3300'), ('恋人に会う日', '8800'), ('試着は無言で', '0'), ('無印', '1200')]


def build(w):
    shelfwall.carcass(w)


def soft(p, times=3):
    p = np.array(p, float)
    for _ in range(times):
        q = np.empty((2 * (len(p) - 1), 2))
        q[0::2], q[1::2] = p[:-1] * 0.75 + p[1:] * 0.25, p[:-1] * 0.25 + p[1:] * 0.75
        p = np.vstack([p[:1], q, p[-1:]])
    return [tuple(x) for x in p]


def head(w, hue='c8b698'):
    """A head of linen on a turned foot. It has no face, which is the point."""
    w.lathe('metal', [(0, 0), (0.062, 0), (0.064, 0.006), (0.020, 0.014), (0.014, 0.05)], 34, crease=40)
    w.lathe(f'head#{hue}', soft([(0.014, 0.045), (0.050, 0.050), (0.046, 0.090), (0.062, 0.130), (0.088, 0.190), (0.086, 0.250), (0.050, 0.290), (0, 0.292)], 2), 28, crease=70)


def crown(w, mat, y, r, h, brim, curl=0.0, top=1.0, dent=0.0, oval=1.12):
    """A hat: a crown, and a brim that may curl up at the sides."""
    from kit import scale
    with w.push(move(0, y, 0) @ scale(1, 1, oval)):
        w.lathe(mat, soft([(r + 0.004, 0), (r, h * 0.35), (r * top, h * 0.86), (r * top * 0.78, h), (r * top * 0.3, h - dent), (0, h - dent)], 2), 46, crease=70)
        w.lathe('band#1a1614', [(r + 0.0065, 0.002), (r + 0.0045, 0.030), (r + 0.002, 0.031)], 46)
        if brim:
            rings, n = 7, 46
            v = []
            for i in range(rings):
                q = i / (rings - 1)
                for k in range(n):
                    t = 2 * np.pi * k / n
                    v.append(((r + brim * q) * np.cos(t), curl * q * q * abs(np.cos(t)) ** 2 - 0.012 * q * abs(np.sin(t)), (r + brim * q) * np.sin(t)))
            v = np.array(v)
            f = [t_ for i in range(rings - 1) for k in range(n) for a, b in ((i * n + k, i * n + (k + 1) % n),) for t_ in ((a, b, b + n), (a, b + n, a + n))]
            nn = np.tile([0.0, 1.0, 0.0], (len(v), 1))
            w.add(mat, v, nn, np.zeros((len(v), 2)), np.array(f))
            w.add('foil', v - [0, 0.003, 0], -nn, np.zeros((len(v), 2)), np.array(f)[:, ::-1])
            edge = v[-n:] - [0, 0.0015, 0]
            w.tube(mat, [tuple(p) for p in edge], 0.0024, 6, closed=True)


def cone(w, y, seed):
    """Folded at home, from the roll in the kitchen."""
    rng = np.random.default_rng(seed)
    n, rings = 22, 9
    v = []
    for i in range(rings):
        q = i / (rings - 1)
        r = 0.100 * (1 - q) ** 0.85 + 0.003
        for k in range(n):
            t = 2 * np.pi * k / n
            j = rng.normal(0, 0.0045) * (1 - q * 0.5)
            v.append(((r + j) * np.cos(t), y + 0.20 * q + rng.normal(0, 0.003), (r + j) * 1.1 * np.sin(t)))
    v = np.array(v)
    f = np.array([t_ for i in range(rings - 1) for k in range(n) for a, b in ((i * n + k, i * n + (k + 1) % n),) for t_ in ((a, a + n, b + n), (a, b + n, b))])
    p = v[f].reshape(-1, 3)          # every crease is sharp
    m = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); m /= np.linalg.norm(m, axis=1)[:, None]
    w.add('foil', p, np.repeat(m, 3, 0), np.zeros((len(p), 2)), np.arange(len(p)).reshape(-1, 3))
    ball(w, 'foil', 0.009, (0, y + 0.203, 0), 10)


def colander(w, y):
    w.lathe('metal', soft([(0.108, 0), (0.106, 0.050), (0.085, 0.095), (0.045, 0.120), (0, 0.122)]), 46, crease=70)
    for s in (-1, 1):
        w.tube('metal', [(s * 0.106, 0.012, -0.030), (s * 0.140, 0.016, -0.022), (s * 0.140, 0.016, 0.022), (s * 0.106, 0.012, 0.030)], 0.004, 8)
        w.tube('leather#5a2f18', [(s * 0.104, 0.0, 0.01), (s * 0.088, -0.10, 0.045), (s * 0.02, -0.185, 0.055)], 0.004, 6)
    for row, (r, h, n) in enumerate(((0.1035, 0.055, 22), (0.092, 0.084, 18), (0.066, 0.109, 12), (0.034, 0.1205, 7))):
        for k in range(n):
            t = 2 * np.pi * (k + row * 0.5) / n
            ball(w, 'hole', 0.0052, (r * np.cos(t), h, r * np.sin(t)), 8, (0.7, 0.7, 0.7))
    w.tube('wire', [(0.0, 0.12, 0), (0.0, 0.16, 0), (0.02, 0.19, 0.0), (0.05, 0.20, 0)], 0.002, 6)
    ball(w, 'bulb', 0.008, (0.053, 0.20, 0), 12)


def beanie(w, hue, y):
    w.lathe(f'knit#{hue}', soft([(0.097, 0.0), (0.101, 0.02), (0.099, 0.046), (0.093, 0.048)], 2), 44, crease=60)
    w.lathe(f'knit#{hue}', soft([(0.094, 0.040), (0.094, 0.085), (0.070, 0.135), (0.030, 0.152), (0, 0.153)]), 44, crease=70)
    ball(w, f'knit#{hue}', 0.026, (0, 0.170, 0), 18)


def cap(w, hue, y):
    from kit import scale
    with w.push(scale(1, 1, 1.12)):
        w.lathe(f'felt#{hue}', soft([(0.095, 0), (0.096, 0.045), (0.080, 0.088), (0.040, 0.108), (0, 0.110)]), 44, crease=70)
    ball(w, f'felt#{hue}', 0.008, (0, 0.110, 0), 12, (1, 0.5, 1))
    n, rings = 20, 5
    v = np.array([((0.096 - 0.006 * i / 4) * np.cos(t), 0.006 - 0.020 * (i / 4) ** 1.4 + 0.012 * np.sin(t), 0.100 * np.sin(t) + 0.075 * i / 4 * np.sin(t) ** 0.5) for i in range(rings) for t in np.linspace(0.18, np.pi - 0.18, n)])
    f = np.array([t_ for i in range(rings - 1) for k in range(n - 1) for a in (i * n + k,) for t_ in ((a, a + 1, a + n + 1), (a, a + n + 1, a + n))])[:, ::-1]
    nn = np.tile([0.0, 1.0, 0.0], (len(v), 1))
    w.add(f'felt#{hue}', v, nn, np.zeros((len(v), 2)), f)
    w.add('foil', v - [0, 0.003, 0], -nn, np.zeros((len(v), 2)), f[:, ::-1])


def flaps(w, hue):
    """Fur, with flaps for the ears."""
    w.lathe(f'felt#{hue}', soft([(0.096, 0.02), (0.100, 0.07), (0.086, 0.115), (0, 0.122)]), 44, crease=70)
    w.lathe('fur#8a6a48', soft([(0.094, -0.004), (0.116, 0.006), (0.118, 0.050), (0.098, 0.060)], 3), 44, crease=70)
    for s in (-1, 1):
        ball(w, 'fur#8a6a48', 0.052, (s * 0.094, -0.050, 0.0), 24, (0.40, 1.25, 0.95))
    ball(w, 'foil', 0.022, (0, 0.040, 0.112), 16, (1, 1, 0.35))


def turned(w, hue):
    """Lying on its crown, so that one sees what it's made for."""
    with w.push(move(0, 0.098, 0) @ rot_x(24) @ rot_x(180)):
        crown(w, f'felt#{hue}', 0, 0.088, 0.100, 0.050, 0.012, 0.92, 0.012)
        w.lathe('foil', [(0, 0.088), (0.076, 0.084), (0.084, 0.03), (0.0885, 0.0)], 30, crease=20)


def inside(w):
    shelfwall.walls(w, FLOORS, 'd8d0c0', strips=True)
    rng = np.random.default_rng(6)
    linen, dark, rose = 'c8b698', '3a3430', 'c88a78'
    sets = [
        [('fedora', '4a3a2a', linen), ('beanie', 'c8401c', dark), ('turned', '2a3a4a'), ('cone', 1, linen), ('bowler', '16161a', linen)],
        [('cap', '1f4a7a', linen), ('wide', 'e0c890', rose), ('colander', linen), ('flaps', '3a4a30', linen), ('beanie', '2a8a6a', linen)],
        [('bowler', '5a1a24', linen), ('cone', 2, dark), ('fedora', '8a8a86', linen), ('cap', 'd8a01c', dark), ('turned', '5a2a5a')],
        [('wide', '1a1a1e', linen), ('flaps', '6a1a1a', dark), ('beanie', 'e8e0d0', linen), ('fedora', '1a3a3a', rose), ('cone', 3, linen)],
    ]
    for y, row in zip(FLOORS, sets):
        for k, it in enumerate(row):
            x, z = (k + 0.5) / 5 * 1.50 - 0.75 + float(rng.normal(0, 0.008)), 0.205 + float(rng.uniform(-0.015, 0.025))
            with w.push(move(x, y, z) @ rot_y(float(rng.uniform(-24, 24)))):
                kind = it[0]
                if kind == 'turned':
                    turned(w, it[1])
                else:
                    head(w, it[-1])
                    with w.push(move(0, 0.205 if kind != 'cone' else 0.215, 0) @ rot_x(float(rng.uniform(-5, 7))) @ rot_z(float(rng.normal(0, 4)))):
                        if kind == 'fedora':
                            crown(w, f'felt#{it[1]}', 0, 0.092, 0.112, 0.055, 0.022, 0.84, 0.020)
                        elif kind == 'bowler':
                            crown(w, f'felt#{it[1]}', 0, 0.093, 0.110, 0.036, 0.026, 0.96, 0.0)
                        elif kind == 'wide':
                            crown(w, f'{"straw" if it[1][0] == "e" else "felt"}#{it[1]}', 0, 0.092, 0.098, 0.105 if k else 0.075, -0.010, 0.92, 0.006)
                        elif kind == 'beanie':
                            beanie(w, it[1], 0)
                        elif kind == 'cap':
                            cap(w, it[1], 0)
                        elif kind == 'flaps':
                            flaps(w, it[1])
                        elif kind == 'cone':
                            cone(w, 0, it[1])
                        elif kind == 'colander':
                            colander(w, 0)
            if (k + int(y * 10)) % 2 == 0:
                shelfwall.tag(w, x + 0.075, y, *SAYS[len(shelfwall.TAGS) % len(SAYS)])
    return {}


def paint(s, told):
    from wear import step
    t = shelfwall.paint(s)
    weave = s.noise(0.0016, 9, 2)
    s.lay(s.of('head'), t * (0.7 + 0.6 * s.noise(0.0022, 8, 2))[:, None], 0.9)
    s.lay(s.of('felt'), t * (0.65 + 0.7 * weave)[:, None], 0.95)
    s.lay(s.of('band') + s.of('leather'), t, 0.45)
    fur = s.of('fur')
    nap = s.noise(0.004, 12, 4)
    s.lay(fur, t * (0.35 + 1.3 * nap)[:, None], 0.95)
    s.high += fur * (nap - 0.5) * 0.004
    knit = s.of('knit')
    around = np.sin(s.P[:, 0] * 900) * np.sin(s.P[:, 1] * 700)
    s.lay(knit, t * (0.75 + 0.35 * around)[:, None], 0.95)
    s.high += knit * around * 0.0007
    straw = np.sin(s.P[:, 0] * 1100 + s.P[:, 2] * 300) * np.sin(s.P[:, 2] * 1100)
    s.lay(s.of('straw'), t * (0.75 + 0.4 * straw)[:, None], 0.8)
    s.high += s.of('straw') * straw * 0.0005
    crush = np.abs(s.noise(0.014, 14, 3) - 0.5)
    s.lay(s.of('foil'), (0.82, 0.83, 0.84), 0.16 + 0.3 * crush, 1.0)
    s.high += s.of('foil') * np.clip(crush, 0, 0.12) * 0.014
    s.lay(s.of('metal'), (0.60, 0.60, 0.58), 0.25, 1.0)
    s.lay(s.of('hole'), (0.01, 0.01, 0.01), 0.8)
    s.lay(s.of('wire'), (0.5, 0.05, 0.03), 0.4)
    s.lay(s.of('bulb'), (1.0, 0.25, 0.10), 0.2)
    s.glow = (s.of('led')[:, None] * np.array([1.0, 0.92, 0.80]) + s.of('bulb')[:, None] * np.array([1.0, 0.16, 0.06])).astype(np.float32)


def shine(s, back):
    s.seen = s.shoot((0.0, 1.45, 2.6), shelfwall.strips(FLOORS, much=7.0), back, samples=SAMPLES)
    s.color = s.color * 0.4


SAMPLES = 32
GLOW, GLOW_IN = 1.0, 0.85


def age(s, *_):
    shelfwall.age(s, '無口な帽子屋', 'KEEP IT UNDER YOUR HAT', '#20302a', '#f4ecd8', '#8dff9a', (0.10, 0.15, 0.12))
