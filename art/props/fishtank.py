"""A tank of fish on a steel stand, lit from above. 1.50 x 1.53 x 0.56 m. Front toward +z, origin: middle of its foot, at its back. See fishtank.md."""
import numpy as np
from kit import ball, circle, move, rot_x, rot_y, rot_z, rounded, scale

EYES = [((0.85, 1.55, 2.55), (0, 0.92, 0.25), 42), ((-0.25, 1.28, 1.45), (-0.10, 1.10, 0.25), 46)]
BEVEL = 0.002
NEAR = 0.03
FAR = 0.3
SCALE = {'steel': 0.7, 'black': 0.5, 'hood': 0.7, 'card': 1.8, 'foot': 0.2, 'back': 0.2, 'paint': 0.7}
SCALE_IN = {'wall': 0.35, 'sand': 0.9, 'rock': 0.8, 'weed': 1.0, 'fish': 2.2, 'eye': 2.0, 'led': 0.3, 'bubble': 0.8, 'house': 1.4, 'top': 0.3}
X, Y0, Y1, Z0, Z1 = 0.735, 0.800, 1.440, 0.045, 0.540
KINDS = [  # body, belly, fin, length, how high, how fat, stripes
    ('ff6a1c', 'ffe8d0', 'ff8a2a', 0.085, 0.50, 0.24), ('2f6aff', '9adfff', 'ffd02a', 0.070, 0.62, 0.18), ('f4f0e4', 'ffffff', 'ff4a2a', 0.120, 0.42, 0.30),
    ('20d0c0', 'c8fff0', '7a5aff', 0.050, 0.40, 0.20), ('1a1a22', 'e8c86a', '1a1a22', 0.100, 0.80, 0.16), ('ff5a9a', 'ffd0e4', 'ff9ac4', 0.060, 0.46, 0.22),
]
# rings of the body that are as pale as the belly
BANDS = [(4, 5, 10, 11, 12, 17, 18), (), (), (11, 12), (4, 5, 9, 10, 15, 16), (17, 18, 19)]
SWIM = []


def build(w):
    # the stand: square pipe, a shelf with what fish need
    for x in (-0.72, 0.72):
        for z in (0.035, 0.535):
            w.box('steel', x - 0.018, 0.02, z - 0.018, x + 0.018, Y0 - 0.035, z + 0.018, 0.003)
            w.box('black', x - 0.022, 0, z - 0.022, x + 0.022, 0.022, z + 0.022, 0.003)
    for y in (0.14, Y0 - 0.055):
        for z in (0.035, 0.535):
            w.box('steel', -0.702, y - 0.014, z - 0.014, 0.702, y + 0.014, z + 0.014, 0.003)
        for x in (-0.72, 0.72):
            w.box('steel', x - 0.014, y - 0.014, 0.053, x + 0.014, y + 0.014, 0.517, 0.003)
    w.box('board', -0.735, 0.154, 0.03, 0.735, 0.170, 0.545, 0.002)
    w.box('board', -0.745, Y0 - 0.036, 0.015, 0.745, Y0 - 0.012, 0.558, 0.003)
    # tubs of food, a canister filter with its hoses, a bucket, a net
    for k, (x, r, h, c) in enumerate(((-0.58, 0.050, 0.16, 'paint#d8a01c'), (-0.46, 0.050, 0.16, 'paint#1c6ad8'), (-0.34, 0.038, 0.11, 'paint#c3281c'), (-0.255, 0.038, 0.11, 'paint#2a8a4a'))):
        with w.push(move(x, 0.170, 0.40 + 0.03 * (k % 2))):
            w.lathe(c, [(0, 0), (r, 0), (r, h), (0, h)], 34, crease=40)
            w.lathe('black', [(r + 0.002, h - 0.004), (r + 0.002, h + 0.018), (r - 0.002, h + 0.020), (0, h + 0.020)], 34, crease=40)
    with w.push(move(0.16, 0.170, 0.30)):
        w.lathe('black', [(0, 0), (0.105, 0), (0.108, 0.01), (0.108, 0.29), (0.115, 0.295), (0.115, 0.315), (0.100, 0.335), (0.03, 0.345), (0, 0.345)], 44, crease=40)
        for s in (-1, 1):
            w.tube('hose', [(s * 0.045, 0.34, 0), (s * 0.045, 0.40, -0.01), (s * 0.05, 0.50, -0.20), (s * 0.06, 0.60, -0.29), (s * 0.06, 1.10, -0.292)], 0.009, 10)
    with w.push(move(0.50, 0.170, 0.30)):
        w.lathe('paint#2a5aa8', [(0, 0.002), (0.115, 0.002), (0.145, 0.25), (0.152, 0.252), (0.152, 0.262), (0.140, 0.262), (0.112, 0.012), (0, 0.012)], 44, crease=40)
        w.tube('steel', [(0.150 * np.cos(t), 0.245 + 0.03 * np.sin(t) * 0, 0.150 * np.sin(t) + 0.0) for t in np.linspace(0.05, np.pi - 0.05, 24)], 0.0025, 6)
    with w.push(move(-0.765, 0.60, 0.47) @ rot_z(4)):
        w.tube('steel', [(0, 0.10, 0), (0, -0.20, 0)], 0.004, 8)
        w.tube('steel', [(0, -0.20, 0), (0, -0.215, 0.05), (0, -0.31, 0.06), (0, -0.325, 0), (0, -0.31, -0.06), (0, -0.215, -0.05)], 0.003, 6, closed=True)
    # seams of black silicone at the corners, a rim, a hood with a lamp in it
    for s in (-1, 1):
        w.box('black', min(s * 0.736, s * 0.745), Y0 - 0.012, Z1 - 0.004, max(s * 0.736, s * 0.745), Y1 + 0.01, Z1 + 0.006, 0.001)
    w.box('black', -0.747, Y0 - 0.014, Z1 - 0.002, 0.747, Y0 + 0.010, 0.552, 0.003)
    w.box('hood', -0.750, Y1 - 0.004, 0.012, 0.750, Y1 + 0.085, 0.556, 0.010)
    w.box('black', -0.30, Y1 + 0.080, 0.20, 0.30, Y1 + 0.090, 0.36, 0.003)
    w.box('steel', -0.06, Y1 + 0.030, 0.555, 0.06, Y1 + 0.042, 0.572, 0.003)
    for s in (-1, 1):
        w.box('black', min(s * 0.742, s * 0.747), Y0 - 0.012, 0.014, max(s * 0.742, s * 0.747), Y1, Z1)
    w.box('back', -0.745, Y0 - 0.012, 0.012, 0.745, Y1, 0.030)
    w.box('card', 0.36, Y0 + 0.030, 0.5460, 0.62, Y0 + 0.150, 0.5466, 0.0003)
    w.box('card2', -0.66, Y1 + 0.008, 0.5565, -0.30, Y1 + 0.074, 0.5572, 0.0003)
    from goods import behind
    behind(w, -0.9)


def fish(w, k):
    """One fish, nose toward +x."""
    body, belly, fin, long, high, fat = KINDS[k]
    t = np.linspace(0, 1, 23) ** 1.12
    wide = np.sin(np.pi * np.clip(t, 0, 1) ** 0.74) ** 0.72 * (1 - 0.50 * t ** 2.4) + 0.075
    rings = 20
    a = np.linspace(0, 2 * np.pi, rings, endpoint=False)
    v, f = [], []
    from kit import unit
    for i, q in enumerate(t):
        r = wide[i] * long
        v += [((0.5 - q) * long, r * high * 0.62 * np.sin(b), r * fat * np.cos(b)) for b in a]
    v = np.array(v, float)
    n = v * np.array([0.15, 1 / max(high, 0.1) ** 2, 1 / fat ** 2]); n /= np.maximum(np.linalg.norm(n, axis=1)[:, None], 1e-9)
    parts = {}
    for i in range(len(t) - 1):
        for j in range(rings):
            p, q = i * rings + j, i * rings + (j + 1) % rings
            low = np.sin(a[j] + np.pi / rings) < -0.55
            band = i in BANDS[k]
            parts.setdefault(belly if low or band else body, []).extend([(p, q + rings, p + rings), (p, q, q + rings)])
    for hue, f in parts.items():
        w.add(f'fish{k}#{hue}', v, n, np.zeros((len(v), 2)), np.array(f))
    fin = f'fin{k}#{fin}'
    h = high * long
    def blade(pts, lean=0.0):
        with w.push(rot_x(lean)):
            w.extrude(fin, pts, -0.0006, 0.0006)
    L = long
    def arc(a_, b_, lift, steps=7):
        a_, b_ = np.array(a_, float), np.array(b_, float)
        side = np.array([-(b_ - a_)[1], (b_ - a_)[0]])
        return [tuple(a_ + (b_ - a_) * q + side * lift * 4 * q * (1 - q)) for q in np.linspace(0, 1, steps)]
    def shape(*arcs):
        pts = []
        for x_ in arcs:
            pts += x_[:-1]
        area = sum(p_[0] * q_[1] - q_[0] * p_[1] for p_, q_ in zip(pts, pts[1:] + pts[:1]))
        return pts if area > 0 else pts[::-1]
    blade(shape(arc((-0.44 * L, 0.05 * h), (-0.84 * L, 0.56 * h), 0.14), arc((-0.84 * L, 0.56 * h), (-0.68 * L, 0.0), 0.16), arc((-0.68 * L, 0.0), (-0.84 * L, -0.56 * h), 0.16), arc((-0.84 * L, -0.56 * h), (-0.44 * L, -0.05 * h), 0.14), [(-0.44 * L, -0.05 * h), 0]))
    blade(shape(arc((0.14 * L, 0.48 * h), (-0.20 * L, 0.98 * h), -0.16), arc((-0.20 * L, 0.98 * h), (-0.34 * L, 0.22 * h), -0.10), [(-0.34 * L, 0.22 * h), 0]))
    blade(shape(arc((0.0, -0.48 * h), (-0.22 * L, -0.86 * h), 0.14), arc((-0.22 * L, -0.86 * h), (-0.32 * L, -0.24 * h), 0.10), [(-0.32 * L, -0.24 * h), 0]))
    for s in (-1, 1):
        with w.push(move(0.13 * L, -0.12 * h, s * fat * L * 0.90) @ rot_y(s * 34) @ rot_x(s * 24)):
            w.extrude(fin, shape(arc((0.02 * L, 0), (-0.22 * L, 0.12 * h), -0.2), arc((-0.22 * L, 0.12 * h), (-0.18 * L, -0.24 * h), -0.2), arc((-0.18 * L, -0.24 * h), (0.02 * L, 0), -0.1)), -0.0005, 0.0005)
        ball(w, 'eye#f8f4e8', 0.050 * long, (0.33 * long, 0.10 * h, s * fat * long * 0.68), 14)
        ball(w, 'eye#0a0a0c', 0.032 * long, (0.345 * long, 0.10 * h, s * fat * long * 0.755), 12)


def inside(w):
    rng = np.random.default_rng(12)
    c = 'wall#0c3a6a'
    w.quad(c, (-X, Y0, Z0), (X, Y0, Z0), (X, Y1, Z0), (-X, Y1, Z0))
    w.quad('top#0a1c2c', (-X, Y1, Z0), (X, Y1, Z0), (X, Y1, Z1), (-X, Y1, Z1))
    for s in (-1, 1):
        q = [(s * X, Y0, Z0), (s * X, Y0, Z1), (s * X, Y1, Z1), (s * X, Y1, Z0)]
        w.quad(c, *(q if s > 0 else q[::-1]))
    # sand in low dunes
    def dune(x, z):
        return Y0 + 0.052 + 0.020 * np.sin(x * 5.1 + 1) + 0.014 * np.sin(z * 13 + x * 3) + 0.05 * (1 - (z - Z0) / (Z1 - Z0)) ** 2
    nx, nz = 56, 20
    gx, gz = np.meshgrid(np.linspace(-X, X, nx), np.linspace(Z0, Z1, nz))
    v = np.stack([gx, dune(gx, gz), gz], -1).reshape(-1, 3)
    e = 1e-3
    n = np.stack([-(dune(gx + e, gz) - dune(gx - e, gz)) / (2 * e), np.ones_like(gx), -(dune(gx, gz + e) - dune(gx, gz - e)) / (2 * e)], -1).reshape(-1, 3)
    n /= np.linalg.norm(n, axis=1)[:, None]
    f = [t for j in range(nz - 1) for i in range(nx - 1) for p in (j * nx + i,) for t in ((p, p + nx, p + nx + 1), (p, p + nx + 1, p + 1))]
    w.add('sand#d8c49a', v, n, np.zeros((len(v), 2)), np.array(f))
    for p, q in zip(np.linspace(-X, X, nx)[:-1], np.linspace(-X, X, nx)[1:]):
        w.quad('sand#b8a47a', (p, Y0, Z1), (q, Y0, Z1), (q, dune(q, Z1), Z1), (p, dune(p, Z1), Z1))
    # rocks, and a small copy of the Registry's tower that somebody sank
    for x, z, r, s in ((-0.50, 0.22, 0.105, 1.1), (-0.38, 0.30, 0.060, 0.9), (0.52, 0.17, 0.085, 1.3), (0.10, 0.14, 0.05, 1.0), (0.62, 0.28, 0.045, 0.8)):
        with w.push(move(x, dune(x, z) + r * 0.25, z) @ rot_y(float(rng.uniform(0, 360))) @ rot_z(float(rng.uniform(-14, 14)))):
            ball(w, 'rock#4a4a52', r, (0, 0, 0), 22, (1.0, s * 0.8, 0.8))
    with w.push(move(0.30, dune(0.30, 0.24) - 0.01, 0.24) @ rot_z(-9) @ rot_y(20)):
        w.box('house#8a8f98', -0.05, 0, -0.04, 0.05, 0.07, 0.04, 0.002)
        for k in range(9):
            r = 0.036 - k * 0.0018
            w.box('house#8a8f98', -r, 0.072 + k * 0.032, -r * 0.8, r, 0.100 + k * 0.032, r * 0.8, 0.001)
            w.box('lamp', -r - 0.0006, 0.080 + k * 0.032, -r * 0.5, r + 0.0006, 0.090 + k * 0.032, r * 0.5)
            w.box('lamp', -r * 0.7, 0.080 + k * 0.032, -r * 0.8 - 0.0006, r * 0.7, 0.090 + k * 0.032, r * 0.8 + 0.0006)
        w.tube('house#8a8f98', [(0, 0.36, 0), (0, 0.42, 0)], 0.002, 6)
    # weeds that lean with the current
    for x, z, many, tall, hue in ((-0.66, 0.16, 9, 0.46, '2a8a3a'), (-0.20, 0.12, 12, 0.34, '5aa83a'), (0.64, 0.14, 10, 0.50, '1f7a4a'), (0.44, 0.10, 7, 0.28, 'a83a4a'), (-0.44, 0.13, 7, 0.42, '3a9a4a'), (0.02, 0.10, 8, 0.48, '2a8a3a')):
        for _ in range(many):
            a, b = x + rng.normal(0, 0.035), z + rng.normal(0, 0.018)
            h, lean, twist, wide = tall * rng.uniform(0.55, 1.0), rng.uniform(0.02, 0.10), rng.uniform(0, 6), rng.uniform(0.006, 0.011)
            steps = 12
            pts = [(a + lean * (i / steps) ** 2 + 0.012 * np.sin(i * 0.9 + twist), dune(a, b) - 0.01 + h * i / steps, b + 0.010 * np.cos(i * 0.8 + twist)) for i in range(steps + 1)]
            for i in range(steps):
                u, v_ = wide * (1 - (i / steps) ** 2.2), wide * (1 - ((i + 1) / steps) ** 2.2)
                p, q = np.array(pts[i]), np.array(pts[i + 1])
                side = np.array([np.cos(twist + i * 0.12), 0, np.sin(twist + i * 0.12)]); side2 = np.array([np.cos(twist + (i + 1) * 0.12), 0, np.sin(twist + (i + 1) * 0.12)])
                if side[0] < 0:
                    side, side2 = -side, -side2
                w.quad(f'weed#{hue}', p - side * u, p + side * u, q + side2 * v_, q - side2 * v_)
    # a string of bubbles
    for k in range(26):
        y = dune(-0.05, 0.3) + 0.03 + k * 0.021 + float(rng.normal(0, 0.004))
        if y < Y1 - 0.02:
            ball(w, 'bubble', float(rng.uniform(0.0025, 0.0055)) * (1 + k * 0.02), (-0.05 + 0.014 * np.sin(k * 0.8), y, 0.30 + 0.01 * np.cos(k)), 10)
    # fish: a school of small ones, pairs, and one that looks at you
    SWIM.clear()
    spots = []
    for k, many in ((0, 4), (1, 3), (2, 2), (3, 13), (4, 2), (5, 5)):
        tries = 0
        while many and tries < 800:
            tries += 1
            if k == 3:
                x, y, z = rng.normal(-0.34, 0.14), rng.normal(1.28, 0.045), rng.uniform(0.18, 0.44)
            else:
                x, y, z = rng.uniform(-0.62, 0.62), rng.uniform(1.00, 1.36), rng.uniform(0.18, 0.47)
            if abs(x) > 0.66 or y > 1.38 or any((x - a) ** 2 + 2 * (y - b) ** 2 + 0.6 * (z - c_) ** 2 < ((KINDS[k][3] + l) * 0.62) ** 2 for a, b, c_, l in spots):
                continue
            spots.append((x, y, z, KINDS[k][3])); many -= 1
            turn = float(rng.normal(8, 14)) if k == 3 else float(rng.choice([0, 180])) + float(rng.normal(0, 26))
            with w.push(move(x, y, z) @ rot_y(turn) @ rot_z(float(rng.normal(0, 7)))):
                fish(w, k)
    with w.push(move(0.12, 1.12, 0.44) @ rot_y(-72)):
        fish(w, 2)
    w.box('led', -0.60, Y1 - 0.006, 0.24, 0.60, Y1 - 0.002, 0.30)
    return {}


def paint(s, told):
    import wear as a
    from wear import step
    from type import write
    t = a.tints(s)
    x, y, z = s.P.T
    for name, rough in (('wall', 0.5), ('top', 0.5), ('rock', 0.85), ('weed', 0.5), ('fish', 0.18), ('fin', 0.25), ('eye', 0.06), ('house', 0.6)):
        s.lay(s.of(name), t, rough)
    # deeper water is darker, and toward the back it turns blue
    deep = np.clip((y - Y0) / (Y1 - Y0), 0, 1)
    s.color *= 1 - (s.of('wall') * (1 - 0.35 - 0.65 * deep ** 1.5))[:, None]
    grain = s.noise(0.0022, 5, 2)
    s.lay(s.of('sand'), t * (0.55 + 0.9 * grain)[:, None], 0.9)
    pebbles = step(0.62, 0.66, s.noise(0.007, 9, 2))
    s.lay(s.of('sand') * pebbles * 0.8, (0.30, 0.26, 0.22), 0.7)
    s.high += s.of('sand') * (grain - 0.5) * 0.0012
    moss = step(0.50, 0.66, s.noise(0.03, 15) + 0.25 * (s.N[:, 1] - 0.2))
    s.lay(s.of('rock') * moss * 0.8, (0.05, 0.14, 0.04), 0.9)
    s.lay(s.of('rock') * (1 - moss) * s.noise(0.01, 16) * 0.5, (0.02, 0.02, 0.025), 0.9)
    s.lay(s.of('house') * step(0.45, 0.7, s.noise(0.02, 17)) * 0.6, (0.06, 0.15, 0.06), 0.9)
    s.lay(s.of('weed') * step(0.55, 0.75, s.noise(0.012, 18)) * 0.5, (0.12, 0.16, 0.03), 0.6)
    s.lay(s.of('fish') * s.noise(0.0024, 19, 1) * 0.35, (1, 1, 1), 0.12)
    s.lay(s.of('fish2') * step(0.52, 0.55, s.noise(0.05, 20, 2)), (0.85, 0.14, 0.02), 0.14)
    s.lay(s.of('bubble'), (0.75, 0.92, 1.0), 0.03)
    s.lay(s.of('led'), '#ffffff', 0.3)
    s.lay(s.of('lamp'), (1.0, 0.72, 0.30), 0.4)
    glow = s.of('led')[:, None] * np.array([0.85, 0.96, 1.0]) + s.of('lamp')[:, None] * np.array([1.0, 0.62, 0.20]) * 0.9
    # the net of light that water throws on sand and stones
    net = np.abs(s.noise(0.055, 21, 2) - 0.5)
    lines = np.clip(1 - net / 0.055, 0, 1) ** 2 * np.clip(s.N[:, 1], 0, 1)
    glow = glow + (lines * (s.of('sand') + s.of('rock')) * 0.16)[:, None] * np.array([0.8, 1.0, 0.95])
    s.glow = glow.astype(np.float32)


def shine(s, back):
    lamps = [((0, Y1 - 0.008, 0.27), (0, -1, 0), 1.2, 0.07, (0.80, 0.95, 1.0), 9.0), ((0, Y1 - 0.02, 0.50), (0, -0.7, -0.6), 1.3, 0.03, (0.65, 0.88, 1.0), 4.0)]
    s.seen = s.shoot((0.0, 1.50, 2.3), lamps, back, samples=SAMPLES)
    s.color = s.color * 0.35


SAMPLES = 32
GLOW, GLOW_IN = 1.0, 0.9
PANES = [[(-X, Y0, Z1), (X, Y0, Z1), (X, Y1, Z1), (-X, Y1, Z1)]]


def age(s, *_):
    import wear as a
    from wear import step
    from type import write
    p = a.basics(s, 0.3)
    x, y, z = s.P.T
    s.lay(s.of('hood'), (0.012, 0.012, 0.014), 0.35)
    s.lay(s.of('board'), (0.16, 0.10, 0.06), 0.6)
    s.lay(s.of('hose'), (0.16, 0.30, 0.26), 0.15)
    s.lay(s.of('foot') + s.of('back'), (0.02, 0.02, 0.02), 0.6)
    s.lay(s.of('card') + s.of('card2'), '#fff6d8', 0.7)
    def note(d, w, h):
        d.rectangle((0, 0, w, h), '#fff6d8')
        write(d, '何も覚えていません', w / 2, 56, 96, '#1a1a1c', 'yuji-mai', 400, middle=True)
        write(d, '秘密の相談にどうぞ', w / 2, 200, 84, '#1a1a1c', 'yuji-mai', 400, middle=True)
        write(d, '一匹 300円', w / 2, 330, 80, '#a81a14', weight=900, middle=True)
    s.stamp(a.label(1000, 462, note), (0.49, Y0 + 0.090, 0.5466), (1, 0, 0), (0, 1, 0), 0.26, depth=0.003, rough=0.7, wear=s.of('card'))
    def name(d, w, h):
        d.rectangle((0, 0, w, h), '#0e5a8a')
        write(d, '金魚 と 無口な友だち', w / 2, 46, 110, '#ffffff', 'mochiy-pop-one', 400, middle=True)
    s.stamp(a.label(1400, 256, name), (-0.48, Y1 + 0.041, 0.5572), (1, 0, 0), (0, 1, 0), 0.36, depth=0.003, rough=0.3, wear=s.of('card2'))
    for cx, cz, r, text, ink in ((-0.58, 0.40, 0.050, '赤虫', '#3a1408'), (-0.46, 0.43, 0.050, 'エサ', '#ffffff')):
        s.stamp(a.label(500, 400, lambda d, w, h, text=text, ink=ink: write(d, text, w / 2, 80, 210, ink, weight=900, middle=True)), (cx, 0.245, cz + r), (1, 0, 0), (0, 1, 0), 0.085, depth=0.03, rough=0.35, wear=s.of('paint'))
    # lime where water has run over and dried
    lime = step(0.45, 0.75, s.noise(0.02, 51, 3)) * step(0.02, 0.0, np.abs(y - Y0))
    s.lay(lime * (s.of('black') + s.of('board') + s.of('steel')) * 0.7, (0.55, 0.56, 0.52), 0.9)
    hole = a.chips(s, s.of('steel') + p, seed=75, much=0.5, size=0.010, thick=0.0002)
    a.scratches(s, p + s.of('hood') + s.of('steel'), 160, seed=76, long=0.06)
    a.bleed(s, hole, 0.05, 0.5)
    a.grime(s, 0.5)
    a.dust(s, 0.6)
