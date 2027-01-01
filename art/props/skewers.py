"""A market seller's place: skewers over charcoal. 1.62 x 1.24 x 0.94 m. Buyers at +z, origin in the middle of the counter's top. See skewers.md."""
import numpy as np
import stall as m_
from kit import ball, move, rot_x, rot_y, rot_z, scale

EYES = [((0.75, 0.95, 1.95), (0, 0.38, 0), 46), ((-0.45, 0.62, 1.00), (-0.25, 0.12, 0.0), 46)]
BEVEL = 0.0015
NEAR = 0.025
FAR = 0.14
SCALE = m_.SCALE | {'iron': 0.7, 'meat': 1.4, 'leek': 1.4, 'stick': 0.8, 'coal': 0.9, 'paint': 0.7, 'sauce': 0.8, 'paper': 0.7, 'menu': 1.6, 'brick': 0.5, 'bristle': 0.8}
MENU = (('ねぎま', 220), ('もも', 200), ('かわ', 180), ('つくね', 240), ('ハツ', 210), ('ししとう', 160), ('なんこつ', 190), ('昨日の夢', 900))

HUNG = []


def skewer(w, rng, kind):
    """Lying along z, its handle toward +z."""
    w.tube('stick', [(0, 0, -0.095), (0, 0, 0.115)], 0.0016, 6)
    w.box('stick', -0.0040, -0.0010, 0.088, 0.0040, 0.0010, 0.122, 0.0005)
    z = -0.082
    while z < 0.060:
        i = int(round((z + 0.082) / 0.028))
        if kind == 0 and i % 2 or kind == 3 and i % 3 == 2:
            with w.push(move(0, 0, z) @ rot_z(90 + float(rng.uniform(-12, 12)))):
                w.push(rot_x(float(rng.uniform(-8, 8))))
                w.lathe('leek', [(0, -0.0120), (0.0062, -0.0125), (0.0072, -0.0145), (0.0098, -0.0145), (0.0102, 0.0), (0.0098, 0.0145), (0.0072, 0.0145), (0.0062, 0.0125), (0, 0.0120)], 16, crease=50)
                w.pop()
            z += 0.021
        elif kind == 2:
            ball(w, 'meat1', 0.0165, (0, 0, z + 0.008), 16, (1, 0.9, 1)); z += 0.032
        elif kind == 4:
            with w.push(move(0, 0, z + 0.006) @ rot_z(float(rng.uniform(-15, 15)))):
                ball(w, 'pepper', 0.0115, (0, 0, 0), 14, (2.2, 0.75, 1.0)); z += 0.026
        else:
            n = 14
            with w.push(move(float(rng.normal(0, 0.0012)), 0, z + 0.008) @ rot_z(float(rng.uniform(-20, 20))) @ rot_y(float(rng.uniform(-10, 10)))):
                from kit import smooth
                t, u = np.meshgrid(np.linspace(0, np.pi, 11), np.linspace(0, 2 * np.pi, n, endpoint=False), indexing='ij')
                f_ = lambda q, e: np.sign(q) * np.abs(q) ** e  # noqa: E731
                p = np.stack([0.0195 * f_(np.sin(t), .6) * f_(np.cos(u), .6), 0.0125 * f_(np.cos(t), .6), 0.0130 * f_(np.sin(t), .6) * f_(np.sin(u), .6)], -1).reshape(-1, 3)
                a, b, c = rng.uniform(0, 6, 3)
                p *= (1 + 0.10 * np.sin(p[:, 0] * 230 + a) * np.sin(p[:, 2] * 260 + b) + 0.07 * np.sin(p[:, 1] * 300 + c))[:, None]
                i_, j_ = np.meshgrid(np.arange(10), np.arange(n), indexing='ij')
                q, r = (i_ * n + j_).ravel(), (i_ * n + (j_ + 1) % n).ravel()
                f = np.concatenate([np.stack([q, r + n, r], 1)[:, ::-1], np.stack([q, q + n, r + n], 1)[:, ::-1]])
                keep = np.linalg.norm(np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]), axis=1) > 1e-9
                f = f[keep]
                if (np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]) * p[f].mean(1)).sum() < 0:
                    f = f[:, ::-1]
                w.add('meat0', p, smooth(p, f), p[:, [0, 2]], f)
            z += 0.0255


def build(w):
    rng = np.random.default_rng(6)
    m_.CARDS.clear(); HUNG.clear()
    # the trough: sheet iron on two fire bricks, coals, two square bars
    x0, x1, z0, z1, h = -0.78, 0.22, -0.13, 0.13, 0.17
    for x in (-0.62, 0.06):
        w.box('brick', x - 0.055, 0, -0.115, x + 0.055, 0.045, 0.115, 0.004)
    with w.push(move(0, 0.045, 0)):
        m_.tray(w, 'iron', x0, x1, z0, z1, h, 0.005)
        for z in (z0 - 0.004, z1 + 0.004):
            w.tube('iron', [(x0 - 0.004, h, z), (x1 + 0.004, h, z)], 0.006, 8)
        for x in (x0, x1):
            w.tube('iron', [(x, h, z0), (x, h, z1)], 0.006, 8)
            s = -1 if x < 0 else 1
            w.tube('iron', [(x, h - 0.05, -0.05), (x + s * 0.03, h - 0.045, -0.05), (x + s * 0.03, h - 0.045, 0.05), (x, h - 0.05, 0.05)], 0.005, 8)
        for k in range(9):
            w.box('hole', x0 + 0.07 + k * 0.105, 0.030, z1 - 0.0005, x0 + 0.115 + k * 0.105, 0.042, z1 + 0.0006)
        w.box('ash', x0 + 0.005, 0.02, z0 + 0.005, x1 - 0.005, 0.075, z1 - 0.005)
        for x, z in m_.heap(rng, 105, x0 + 0.055, x1 - 0.055, z0 + 0.052, z1 - 0.052, 0.027):
            r, l = float(rng.uniform(0.014, 0.022)), float(rng.uniform(0.022, 0.045))
            with w.push(move(x, 0.086 + float(rng.uniform(-0.006, 0.014)), z) @ rot_y(float(rng.uniform(0, 360))) @ rot_z(90 + float(rng.uniform(-25, 25)))):
                w.lathe('coal', [(0, -l), (r * 0.9, -l), (r, -l * 0.7), (r * 0.96, l * 0.7), (r * 0.88, l), (0, l * 0.96)], 9, crease=20)
        for z in (-0.060, 0.062):
            w.box('iron', x0 - 0.01, h + 0.004, z - 0.005, x1 + 0.01, h + 0.014, z + 0.005, 0.001)
        for k in range(19):
            x = -0.735 + k * 0.0495 + float(rng.normal(0, 0.003))
            kind = (0, 0, 0, 0, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 4, 4, 1, 0, 0)[k]
            with w.push(move(x, h + 0.026, 0.012 + float(rng.normal(0, 0.005))) @ rot_y(float(rng.normal(0, 3))) @ rot_z(float(rng.uniform(-60, 60)))):
                skewer(w, rng, kind)
    # a jar of sauce older than the seller, with its brush
    with w.push(move(0.345, 0, -0.03)):
        w.lathe('glaze#3a1c0c', m_.soft([(0, 0), (0.058, 0), (0.074, 0.030), (0.080, 0.085), (0.066, 0.135), (0.060, 0.150), (0.066, 0.158), (0.056, 0.158), (0.054, 0.140)], 2), 44, crease=60)
        w.lathe('sauce', [(0.0585, 0.134), (0, 0.134)], 32)
        for k in range(7):
            a = rng.uniform(0, 6.28)
            e = np.linspace(0, 1, 6)
            d = float(rng.uniform(0.03, 0.10))
            w.tube('sauce', [((0.064 + 0.016 * np.sin(min(1, d * u * 9) * 1.57)) * np.cos(a), 0.158 - d * u, (0.064 + 0.016 * np.sin(min(1, d * u * 9) * 1.57)) * np.sin(a)) for u in e], 0.0042, 7, taper=0.55 + 0.6 * e)
        with w.push(move(0.02, 0.13, 0.01) @ rot_z(-24) @ rot_x(8)):
            w.tube('stick', [(0, 0.02, 0), (0, 0.20, 0)], 0.008, 12)
            w.tube('steel', [(0, 0.0, 0), (0, 0.03, 0)], 0.0095, 14)
            w.tube('bristle', [(0, -0.04, 0), (0, 0.005, 0)], 0.011, 12)
    # a tray of raw ones, done ones on a steel plate, paper bags, a jar of used sticks
    m_.tray(w, 'brushed', -0.76, -0.30, 0.19, 0.45, 0.022, 0.003)
    for k in range(9):
        with w.push(move(-0.725 + k * 0.049, 0.018 + 0.0, 0.312) @ rot_y(float(rng.normal(0, 3)))):
            skewer(w, rng, (0, 0, 0, 3, 3, 2, 2, 4, 4)[k])
    with w.push(move(-0.07, 0, 0.325)):
        w.lathe('glaze#e6e0d0', [(0, 0.004), (0.07, 0.004), (0.072, 0), (0.078, 0), (0.084, 0.006), (0.140, 0.018), (0.139, 0.021), (0.080, 0.011), (0, 0.010)], 48)
        for k in range(5):
            with w.push(move(-0.060 + k * 0.030, 0.027, -0.010) @ rot_y(-16 + k * 7)):
                skewer(w, rng, (1, 0, 2, 0, 1)[k])
    with w.push(move(0.16, 0, 0.345)):
        w.lathe('paint#a81a14', [(0, 0.002), (0.036, 0.002), (0.041, 0.10), (0.039, 0.10), (0.035, 0.006), (0, 0.006)], 32, crease=40)
        for k in range(30):
            a, r = rng.uniform(0, 6.28), 0.026 * np.sqrt(rng.uniform())
            w.tube('stick', [(r * np.cos(a), 0.01, r * np.sin(a)), (r * 1.5 * np.cos(a), 0.15 + rng.uniform(0, 0.05), r * 1.5 * np.sin(a))], 0.0016, 5)
    m_.card(w, 0.16, 0.0, 0.415, '串はここ', '', wide=0.085, tall=0.034, stem=0.0, lean=-10)
    with w.push(move(0.60, 0, 0.22)):
        for k in range(9):
            with w.push(move(float(rng.normal(0, 0.002)), 0.0032 * k, float(rng.normal(0, 0.002))) @ rot_y(float(rng.normal(8, 1.5)))):
                w.box('paper', -0.085, 0, -0.13, 0.085, 0.0026, 0.13, 0.0006)
        with w.push(move(0, 0.031, 0) @ rot_y(-14)):
            ball(w, 'stone', 0.036, (0, 0.016, 0), 20, (1.25, 0.55, 0.9))
    # shakers, a fan of paper, a can the seller drinks from, tongs
    for k, c in enumerate(('#d8d4c8', '#a81a14', '#c8901c')):
        with w.push(move(0.33 + k * 0.060, 0, 0.13)):
            w.lathe('paint' + c, [(0, 0), (0.021, 0), (0.022, 0.003), (0.019, 0.070), (0, 0.070)], 26, crease=40)
            w.lathe('steel', [(0.0205, 0.066), (0.0205, 0.082), (0.014, 0.092), (0, 0.094)], 26, crease=40)
    with w.push(move(0.415, 0.006, 0.325) @ rot_y(28) @ rot_x(-90)):
        n = 26
        for k in range(n):
            a0, a1 = np.radians(-62 + 124 * k / n + 90), np.radians(-62 + 124 * (k + 1) / n + 90)
            for (p, q) in ((a0, a1),):
                pts = [(0.035 * np.cos(p), 0.035 * np.sin(p), 0.0015 * (k % 2)), (0.150 * np.cos(p), 0.150 * np.sin(p), 0.004 * (k % 2)), (0.150 * np.cos(q), 0.150 * np.sin(q), 0.004 * ((k + 1) % 2)), (0.035 * np.cos(q), 0.035 * np.sin(q), 0.0015 * ((k + 1) % 2))]
                w.quad('fan', *pts[::1])
        w.box('stick', -0.008, -0.13, -0.004, 0.008, 0.06, 0.001, 0.002)
    with w.push(move(0.55, 0, -0.17)):
        w.lathe('paint#c8cacc', [(0, 0.004), (0.024, 0.004), (0.027, 0), (0.033, 0.010), (0.033, 0.110), (0.027, 0.122), (0.025, 0.120), (0, 0.119)], 36, crease=50)
    with w.push(move(0.70, 0, -0.10)):
        w.lathe('paint#2a5aa8', [(0, 0), (0.060, 0), (0.060, 0.19), (0.030, 0.215), (0.022, 0.222), (0.022, 0.236), (0, 0.238)], 36, crease=40)
        w.tube('black', [(0, 0.236, 0), (0, 0.262, 0), (-0.05, 0.266, 0), (-0.12, 0.20, 0.03), (-0.16, 0.02, 0.05), (-0.22, 0.008, 0.02)], 0.005, 8)
        w.lathe('brass', [(0.012, 0.236), (0.012, 0.256), (0, 0.258)], 14)
    # a menu on strips of wood along the rail, and a fan with a cord
    m_.rail(w, 1.20, -0.40)
    for k, (name, yen) in enumerate(MENU):
        x = -0.665 + k * 0.19
        with w.push(move(x, 1.20, -0.388) @ rot_z(float(rng.normal(0, 1.4))) @ move(0, -1.20, 0)):
            HUNG.append(w.at.copy())
            w.box(f'menu{k}', -0.047, 0.820, 0, 0.047, 1.165, 0.008, 0.001)
            for s in (-1, 1):
                w.tube('rope', [(s * 0.030, 1.160, 0.004), (s * 0.030, 1.206, -0.002)], 0.0013, 5)


def age(s):
    import wear as a
    from type import write
    from wear import step
    p = a.basics(s, 0.3)
    t = a.tints(s)
    x, y, z = s.P.T
    iron = s.of('iron')
    s.lay(iron, np.array([0.060, 0.056, 0.055]) * (0.5 + 1.0 * s.noise(0.02, 3))[:, None], 0.6, 0.7)
    heat = iron * step(0.10, 0.20, y) * s.noise(0.05, 4)
    s.lay(heat * 0.6, (0.16, 0.07, 0.035), 0.7, 0.3)
    a.rust(s, iron * step(0.58, 0.72, s.noise(0.03, 5)) * 0.8, 6)
    brick = s.of('brick')
    s.lay(brick, np.array([0.42, 0.30, 0.19]) * (0.6 + 0.6 * s.noise(0.006, 7))[:, None], 0.9)
    s.lay(s.of('ash'), np.array([0.34, 0.33, 0.32]) * (0.5 + 0.7 * s.noise(0.006, 8))[:, None], 0.95)
    coal = s.of('coal')
    gray = step(0.40, 0.62, s.noise(0.016, 9, 3) + 0.25 * (s.N[:, 1] - 0.3))
    s.lay(coal, (0.012, 0.011, 0.011), 0.85)
    s.lay(coal * gray * 0.85, (0.42, 0.40, 0.38), 0.95)
    hot = coal * step(0.42, 0.66, s.noise(0.030, 10, 2) + 0.30 * (1 - gray) + 0.18 * s.hollow) * step(0.30, 0.0, np.abs(z) - 0.02)
    meat = s.of('meat')
    browned = s.noise(0.008, 11, 3)
    raw = (y < 0.06) * (z > 0.17) * (x < -0.25)
    c = np.array([0.30, 0.115, 0.032]) * (0.45 + 1.0 * browned)[:, None]
    c = np.where(raw[:, None], np.array([0.56, 0.24, 0.20]) * (0.75 + 0.5 * browned)[:, None], c)
    s.lay(meat, c, 0.15)
    s.lay(meat * ~raw * step(0.52, 0.72, s.noise(0.007, 12, 3) + 0.25 * s.edge), (0.022, 0.010, 0.006), 0.4)
    s.lay(meat * raw * step(0.60, 0.66, s.noise(0.012, 13, 2)) * 0.8, (0.78, 0.66, 0.58), 0.2)
    s.high += meat * (s.noise(0.0035, 14, 3) - 0.5) * 0.0016
    leek = s.of('leek')
    s.lay(leek, np.array([0.60, 0.66, 0.34]) * (0.7 + 0.5 * s.noise(0.0012, 15, 2, stretch=(12, 1, 1)))[:, None], 0.3)
    s.lay(leek * ~raw * step(0.55, 0.66, s.noise(0.008, 16, 2)), (0.05, 0.028, 0.012), 0.5)
    s.lay(s.of('pepper'), np.array([0.07, 0.22, 0.03]) * (0.6 + 0.7 * s.noise(0.01, 17))[:, None], 0.15)
    s.lay(s.of('pepper') * ~raw * step(0.60, 0.68, s.noise(0.006, 18, 2)) * 0.8, (0.03, 0.025, 0.01), 0.5)
    s.lay(s.of('stick'), np.array([0.46, 0.32, 0.16]) * (0.7 + 0.5 * s.noise(0.002, 19, 2, stretch=(1, 1, 14)))[:, None], 0.6)
    s.lay(s.of('stick') * np.exp(-((z + 0.02) / 0.10) ** 2) * (y > 0.2) * 0.75, (0.05, 0.025, 0.012), 0.7)
    s.lay(s.of('sauce'), (0.035, 0.010, 0.004), 0.04)
    s.lay(s.of('bristle'), np.array([0.30, 0.20, 0.10]) * (0.4 + 1.0 * s.noise(0.001, 20, 2, stretch=(1, 20, 1)))[:, None], 0.8)
    s.lay(s.of('paper'), np.array([0.52, 0.40, 0.24]) * (0.9 + 0.2 * s.noise(0.01, 21))[:, None], 0.85)
    s.lay(s.of('stone'), np.array([0.16, 0.16, 0.17]) * (0.5 + 1.0 * s.noise(0.003, 22))[:, None], 0.6)
    s.lay(s.of('fan'), np.array([0.62, 0.10, 0.06]) * (0.85 + 0.3 * s.noise(0.01, 23))[:, None], 0.8)
    s.lay(s.of('rope'), (0.30, 0.22, 0.12), 0.9)
    s.lay(s.of('hole'), (0.9, 0.25, 0.04), 0.6)
    a.boards(s, 'menu', 24, (0.42, 0.28, 0.14), 0.7)
    for k, (name, yen) in enumerate(MENU):
        def strip(d, w, h, name=name, yen=yen):
            size = min(215, int(h * 0.62 / len(name)))
            write(d, name, w / 2, 70, size, '#a81a14' if yen == 900 else '#1a1008', 'yuji-mai', 400, vertical=True, middle=True)
            write(d, str(yen), w / 2, h - 150, 100, '#1a1008', 'yuji-mai', 400, middle=True)
        s.stamp(a.label(300, 1100, strip), (HUNG[k] @ np.array([0, 0.9925, 0.008, 1]))[:3], HUNG[k][:3, 0], HUNG[k][:3, 1], 0.094, depth=0.006, rough=0.8, wear=s.of(f'menu{k}'))
    def bag(d, w, h):
        write(d, '夜市', w / 2, 120, 260, '#a81a14', 'dela-gothic-one', 400, middle=True)
        write(d, '串 一本の 思い出', w / 2, 480, 74, '#1a1a1c', 'yuji-mai', 400, middle=True)
    s.lay(s.of('paper') * 0, None)
    s.stamp(a.label(800, 1200, bag), (0.60, 0.028, 0.22), (0.99, 0, -0.139), (-0.139, 0, -0.99), 0.16, depth=0.006, rough=0.85, wear=s.of('paper'))
    m_.cards(s, 0.8)
    # fat and smoke
    a.chips(s, p, seed=26, much=0.4, size=0.008)
    fat = step(0.50, 0.75, s.noise(0.03, 27)) * step(0.55, 0.0, np.abs(x + 0.28)) * step(0.5, 0.1, np.abs(z)) * (1 - meat - leek)
    s.lay(np.clip(fat, 0, 1) * 0.35, (0.05, 0.028, 0.010), 0.12)
    keep = s.color.copy()
    a.grime(s, 0.9)
    s.color += (keep - s.color) * (np.clip(meat + leek + s.of('pepper', 'coal'), 0, 1) * 0.85)[:, None]
    flick = s.noise(0.006, 28, 2)
    s.glow = ((hot * (0.35 + 0.9 * flick))[:, None] * np.array([1.0, 0.22, 0.028]) + s.of('hole')[:, None] * np.array([0.9, 0.22, 0.03])).astype(np.float32)


GLOW = 2.4
