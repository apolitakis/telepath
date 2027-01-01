"""A claw machine full of plush moles. 0.90 x 2.02 x 0.90 m. Front toward +z, origin: middle of its foot. See crane.md."""
import numpy as np
from kit import ball, circle, move, rot_x, rot_y, rot_z, rounded, scale

EYES = [((0.95, 1.55, 2.5), (0, 0.98, 0), 42), ((0.25, 1.45, 1.35), (0.02, 1.08, 0), 46)]
BEVEL = 0.002
NEAR = 0.03
FAR = 0.3
SCALE = {'paint': 0.8, 'header': 1.3, 'steel': 0.8, 'black': 0.4, 'deck': 1.4, 'key': 1.5, 'knob': 1.3, 'card': 1.6, 'foot': 0.2, 'back': 0.2}
SCALE_IN = {'wall': 0.35, 'fur': 1.0, 'nose': 1.0, 'eye': 1.4, 'claw': 1.0, 'rail': 0.5, 'led': 0.3, 'felt': 0.5, 'prize': 1.3}
H = 0.45
FLOOR, TOP, X, GLASS = 0.86, 1.70, 0.405, 0.418


def build(w):
    pink = 'paint#d6336c'
    w.box('foot', -0.40, 0, -0.40, 0.40, 0.07, 0.40)
    w.box(pink, -H, 0.07, -H, H, FLOOR - 0.02, H, 0.012)
    for sx in (-1, 1):
        for sz in (-1, 1):
            w.box(pink, *sorted((sx * 0.398, sx * H))[:1], FLOOR - 0.025, min(sz * 0.398, sz * H), max(sx * 0.398, sx * H), TOP + 0.03, max(sz * 0.398, sz * H), 0.008)
            w.tube('glowline', [(sx * 0.438, FLOOR, sz * (H + 0.002)), (sx * 0.438, TOP, sz * (H + 0.002))], 0.004, 6)
    w.box('back', -0.40, FLOOR - 0.02, -0.436, 0.40, TOP, -0.428)
    w.box(pink, -H, TOP, -H, H, TOP + 0.06, H, 0.010)
    w.box('header', -H, TOP + 0.055, -H + 0.02, H, 2.02, H - 0.01, 0.016)
    for y in (FLOOR - 0.02, TOP - 0.008):
        w.box('steel', -0.40, y, 0.414, 0.40, y + 0.014, 0.438, 0.002)
        for s in (-1, 1):
            w.box('steel', min(s * 0.414, s * 0.438), y, -0.40, max(s * 0.414, s * 0.438), y + 0.014, 0.40, 0.002)
    # the board juts out: a stick, a big button that glows, slots
    with w.push(move(0, 0.80, H)):
        w.box(pink, -0.33, -0.14, -0.02, 0.33, -0.012, 0.13, 0.010)
        w.box('deck', -0.318, -0.0125, 0.0, 0.318, -0.008, 0.120, 0.001)
        with w.push(move(-0.17, -0.008, 0.062) @ rot_x(-90)):
            w.extrude('black', circle(0.034, 30), 0, 0.006, 0.002)
            with w.push(rot_x(6) @ rot_y(-8)):
                w.tube('steel', [(0, 0, 0), (0, 0, 0.070)], 0.006, 12)
                ball(w, 'knob', 0.021, (0, 0, 0.085), 26)
        with w.push(move(0.02, -0.008, 0.062) @ rot_x(-90)):
            w.extrude('steel', circle(0.037, 36), 0, 0.005, 0.0015)
            w.extrude('key', circle(0.031, 34), 0.005, 0.016, 0.004)
        with w.push(move(0.20, -0.008, 0.060) @ rot_x(-90)):
            w.extrude('steel', rounded(0.10, 0.075, 0.006, 4), 0, 0.005, 0.001)
            w.box('black', -0.022, -0.0016, 0.005, 0.022, 0.0016, 0.0054)
    # the flap where a mole comes out, and the door for coins
    for x0, x1, y0, y1 in ((-0.36, -0.08, 0.30, 0.56),):
        for a in ((x0 - 0.016, y0 - 0.016, x0, y1 + 0.016), (x1, y0 - 0.016, x1 + 0.016, y1 + 0.016), (x0, y0 - 0.016, x1, y0), (x0, y1, x1, y1 + 0.016)):
            w.box('steel', a[0], a[1], H - 0.01, a[2], a[3], H + 0.014, 0.003)
        w.box('black', x0, y0, H - 0.004, x1, y1, H + 0.001)
        with w.push(move((x0 + x1) / 2, y1 - 0.002, H + 0.006) @ rot_x(7)):
            w.box('flap', x0 - (x0 + x1) / 2 + 0.003, -(y1 - y0) + 0.01, -0.002, x1 - (x0 + x1) / 2 - 0.003, 0, 0.002, 0.001)
    with w.push(move(0.20, 0.42, H)):
        w.extrude('steel', rounded(0.24, 0.30, 0.008, 4), 0, 0.004, 0.001)
        with w.push(move(0.085, 0.0, 0.004)):
            w.extrude('steel', circle(0.011, 22), 0, 0.006, 0.001)
            w.box('black', -0.001, -0.005, 0.006, 0.001, 0.005, 0.0064)
        w.extrude('black', rounded(0.10, 0.05, 0.005, 4, -0.03, -0.08), 0.004, 0.0046)
    w.box('card', 0.10, 1.50, 0.4385, 0.36, 1.62, 0.4393, 0.0004)
    w.box('card2', -0.36, 0.915, 0.4385, -0.19, 1.035, 0.4393, 0.0004)
    from goods import behind
    behind(w, -0.9)


def mole(w, t, k, big=1.0):
    """A mole of plush: a pear of fur, a pink nose, two hands like spades, eyes shut or very round."""
    fur, belly = f'fur{t}#{("4a3a34", "6a4a34", "3a3a44", "8a7a6c", "d8a8b8")[k % 5]}', f'fur{t}b#d8c4a8'
    with w.push(scale(big)):
        w.lathe(fur, [(0, 0), (0.046, 0.002), (0.060, 0.018), (0.062, 0.045), (0.055, 0.075), (0.045, 0.100), (0.030, 0.118), (0.012, 0.126), (0, 0.127)], 26, crease=80)
        ball(w, belly, 0.040, (0, 0.042, 0.028), 20, (1.0, 1.05, 0.92))
        ball(w, f'fur{t}c#e8d8c0', 0.022, (0, 0.090, 0.040), 16, (1.15, 0.85, 1.0))
        ball(w, 'nose#ff6a8a', 0.0095, (0, 0.094, 0.062), 14, (1.15, 0.9, 0.9))
        for s in (-1, 1):
            ball(w, 'eye#0c0a0a', 0.0052, (s * 0.021, 0.107, 0.033), 12)
            ball(w, 'eye#ffffff', 0.0017, (s * 0.021 + 0.0015, 0.109, 0.0375), 8)
            ball(w, 'nose#ffb0bc', 0.016, (s * 0.058, 0.060, 0.026), 14, (0.75, 1.15, 0.55))
            ball(w, 'nose#ffb0bc', 0.015, (s * 0.026, 0.006, 0.050), 12, (1.0, 0.55, 1.3))
        if k % 4 == 0:      # some wear a helmet with a lamp, as they dig
            w.lathe('prize#f2c21a', [(0.041, 0.106), (0.043, 0.108), (0.036, 0.126), (0.022, 0.137), (0, 0.140)], 24, crease=70)
            with w.push(move(0, 0.124, 0.034) @ rot_x(-20)):
                w.extrude('prize#fff4c0', circle(0.0085, 16), 0, 0.006, 0.001)


def inside(w):
    c = 'wall#2a1a3a'
    w.quad(c, (-X, FLOOR, -0.42), (X, FLOOR, -0.42), (X, TOP, -0.42), (-X, TOP, -0.42))
    w.quad('wall#1a1420', (-X, TOP, -0.42), (X, TOP, -0.42), (X, TOP, GLASS), (-X, TOP, GLASS))
    w.quad('felt#3c1f5c', (-X, FLOOR, GLASS), (X, FLOOR, GLASS), (X, FLOOR, -0.42), (-X, FLOOR, -0.42))
    for s in (-1, 1):
        # the sides are glass too: behind them it's dark
        x = s * (X + 0.004)
        q = [(x, FLOOR, -0.42), (x, FLOOR, GLASS), (x, TOP, GLASS), (x, TOP, -0.42)]
        w.quad('wall#14101c', *(q if s > 0 else q[::-1]))
        w.box('led#ffffff', min(s * 0.395, s * 0.404), FLOOR + 0.02, 0.398, max(s * 0.395, s * 0.404), TOP - 0.02, 0.410, 0.001)
    # the chute in the corner, clear walls with a rim
    for a, b in (((-0.40, 0.17), (-0.13, 0.17)), ((-0.13, 0.17), (-0.13, 0.41))):
        w.beam('rail', (a[0], FLOOR + 0.17, a[1]), (b[0], FLOOR + 0.17, b[1]), 0.008, 0.008, 0.001)
        w.beam('prize#8a3a6a', (a[0], FLOOR + 0.05, a[1]), (b[0], FLOOR + 0.05, b[1]), 0.004, 0.10, 0.001)
    rng = np.random.default_rng(21)
    # moles lie in a heap, lower toward the chute
    spots, n = [], 0
    for layer, (many, lift) in enumerate(((26, 0.0), (16, 0.075), (8, 0.15))):
        tries = 0
        k = 0
        while k < many and tries < 3000:
            tries += 1
            px, pz = rng.uniform(-0.34, 0.34), rng.uniform(-0.35, 0.34)
            if px < -0.06 and pz > 0.10:
                continue
            if layer and (px < -0.02 and pz > 0.0 or abs(px) > 0.36 - 0.05 * layer):
                continue
            if any(l == layer and (px - a) ** 2 + (pz - b) ** 2 < 0.108 ** 2 for a, b, l in spots):
                continue
            spots.append((px, pz, layer)); k += 1
            with w.push(move(px, FLOOR + lift + 0.012, pz) @ rot_y(float(rng.uniform(-70, 70))) @ rot_x(float(rng.normal(-12, 34 if layer else 18))) @ rot_z(float(rng.normal(0, 26)))):
                mole(w, f'{n % 9}', int(rng.integers(0, 20)), float(rng.uniform(0.92, 1.12)))
            n += 1
    # one big one against the back wall that nobody will ever get
    with w.push(move(0.20, FLOOR + 0.14, -0.24) @ rot_y(-12)):
        mole(w, '9', 4, 2.6)
    # rails, the carriage, and a claw that has closed on nothing
    for z in (-0.30, 0.30):
        w.tube('rail', [(-X, TOP - 0.03, z), (X, TOP - 0.03, z)], 0.008, 10)
    for x in (0.02, 0.10):
        w.tube('rail', [(x, TOP - 0.045, -0.32), (x, TOP - 0.045, 0.32)], 0.007, 10)
    w.box('rail', 0.0, TOP - 0.10, 0.02, 0.12, TOP - 0.035, 0.16, 0.006)
    cx, cz, cy = 0.06, 0.09, 1.42
    w.tube('claw', [(cx, TOP - 0.10, cz), (cx, cy + 0.03, cz)], 0.0035, 8)
    with w.push(move(cx, cy, cz)):
        w.lathe('claw', [(0, -0.05), (0.022, -0.05), (0.034, -0.035), (0.034, 0.010), (0.026, 0.026), (0.010, 0.032), (0, 0.032)], 28)
        for k in range(3):
            with w.push(rot_y(k * 120 + 20)):
                w.tube('claw', [(0, -0.030, 0.030), (0, -0.045, 0.066), (0, -0.090, 0.074), (0, -0.128, 0.048), (0, -0.146, 0.016)], [0.0065, 0.006, 0.0055, 0.005, 0.0045], 8)
                w.box('claw', -0.011, -0.150, 0.010, 0.011, -0.146, 0.028, 0.001)
    return {}


def paint(s, told):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    t = a.tints(s)
    fur = s.of('fur')
    nap = s.noise(0.0016, 31, 3)
    s.lay(fur, t * (0.55 + 0.85 * nap)[:, None], 0.95)
    s.high += fur * (nap - 0.5) * 0.0006
    s.lay(s.of('nose') + s.of('prize'), t, 0.45)
    s.lay(s.of('eye'), t, 0.08)
    s.lay(s.of('wall') + s.of('felt'), t, 0.7)
    s.lay(s.of('led'), '#ffffff', 0.3)
    s.lay(s.of('claw'), (0.66, 0.64, 0.60), 0.18, 1.0)
    s.lay(s.of('rail'), (0.50, 0.50, 0.50), 0.3, 1.0)
    def sky(d, w, h):
        d.rectangle((0, 0, w, h), '#2a1a3a')
        rng = np.random.default_rng(4)
        for _ in range(140):
            x, y, r = rng.uniform(0, w), rng.uniform(0, h * 0.8), rng.uniform(1, 5)
            d.ellipse((x - r, y - r, x + r, y + r), ('#ffffff', '#ffd6f0', '#a8d8ff')[int(rng.integers(3))])
        d.ellipse((w * 0.08, h * 0.08, w * 0.08 + 300, h * 0.08 + 300), '#ffe8a0'); d.ellipse((w * 0.08 + 90, h * 0.05, w * 0.08 + 380, h * 0.05 + 290), '#2a1a3a')
        write(d, '連れて帰って', w * 0.62, h * 0.10, 130, '#ff9ac8', 'mochiy-pop-one', 400, middle=True)
        write(d, '（記憶も）', w * 0.62, h * 0.27, 84, '#ffe8a0', 'mochiy-pop-one', 400, middle=True)
    s.stamp(a.label(1200, 1240, sky), (0, (FLOOR + TOP) / 2, -0.42), (1, 0, 0), (0, 1, 0), 0.81, depth=0.003, rough=0.6, wear=s.of('wall'))
    s.glow = (s.of('led')[:, None] * np.array([1.0, 0.86, 0.95])).astype(np.float32)


def shine(s, back):
    lamps = [((x, (FLOOR + TOP) / 2, 0.400), (q, 0, -0.8), 0.008, TOP - FLOOR - 0.06, (1.0, 0.84, 0.92), 5.0) for x, q in ((-0.390, 1), (0.390, -1))]
    lamps.append(((0, TOP - 0.008, 0.05), (0, -1, 0), 0.55, 0.30, (0.96, 0.92, 1.0), 2.2))
    s.seen = s.shoot((0.0, 1.50, 1.95), lamps, back, samples=SAMPLES)
    s.color = s.color * 0.35


SAMPLES = 24
GLOW, GLOW_IN = 1.1, 0.75
PANES = [[(-X, FLOOR, GLASS), (X, FLOOR, GLASS), (X, TOP, GLASS), (-X, TOP, GLASS)]]


def age(s, *_):
    import wear as a
    from wear import step
    from type import write
    p = a.basics(s, 0.25)
    x, y, z = s.P.T
    s.lay(s.of('deck'), '#1a1420', 0.3)
    s.lay(s.of('key') + s.of('knob'), '#ffcf2a', 0.15)
    s.lay(s.of('flap'), (0.10, 0.09, 0.11), 0.12)
    s.lay(s.of('foot') + s.of('back'), (0.02, 0.02, 0.02), 0.6)
    s.lay(s.of('card'), '#fff6d8', 0.6)
    s.lay(s.of('glowline'), '#ffd0e8', 0.3)
    glow = (s.of('glowline')[:, None] * np.array([1.0, 0.30, 0.62])).astype(np.float32)
    glow += s.of('key')[:, None] * np.array([1.0, 0.62, 0.06]) * 0.55
    s.glow = None
    def head(d, w, h):
        d.rectangle((0, 0, w, h), '#fff0f6')
        for k in range(16):
            d.polygon([(w / 2, h * 1.6), (w * (k / 15) * 1.5 - w * 0.25, -10), (w * ((k + 0.5) / 15) * 1.5 - w * 0.25, -10)], '#ffb8d6')
        write(d, 'モグラとり', w / 2 + 7, 40, 250, '#7a1038', 'mochiy-pop-one', 400, middle=True)
        write(d, 'モグラとり', w / 2, 30, 250, '#ff2f7e', 'mochiy-pop-one', 400, middle=True)
        write(d, 'MOLE CATCHER', w / 2, h - 120, 96, '#7a1038', 'bebas-neue', 400, middle=True)
    s.lay(s.of('header'), '#fff0f6', 0.2)
    s.stamp(a.label(1680, 480, head), (0, 1.888, H - 0.010), (1, 0, 0), (0, 1, 0), 0.88, depth=0.01, rough=0.2, glow=1.0)
    for k in (-1, 1):
        s.stamp(a.label(1680, 480, head), (k * H, 1.888, 0.005), (0, 0, -k), (0, 1, 0), 0.84, depth=0.01, rough=0.2, glow=1.0)
    if s.glow is not None:
        glow += s.glow * 0.6
    s.glow = None
    for k in (-1, 1):
        s.stamp(a.label(900, 760, lambda d, w, h: (d.ellipse((w * 0.14, h * 0.20, w * 0.86, h * 1.25), '#4a3a34'), d.ellipse((w * 0.30, h * 0.52, w * 0.70, h * 1.2), '#d8c4a8'), d.ellipse((w * 0.43, h * 0.44, w * 0.57, h * 0.56), '#ff6a8a'), [d.ellipse((w * q - 34, h * 0.36, w * q + 34, h * 0.36 + 68), '#ffffff') for q in (0.37, 0.63)], [d.ellipse((w * q - 16, h * 0.385, w * q + 16, h * 0.385 + 32), '#100c0a') for q in (0.37, 0.63)], write(d, '？', w * 0.84, h * 0.02, 260, '#ffcf2a', 'mochiy-pop-one', 400, middle=True))), (k * H, 0.46, 0), (0, 0, -k), (0, 1, 0), 0.82, depth=0.006, rough=0.3, wear=p)
    s.stamp(a.label(1000, 190, lambda d, w, h: (write(d, '← → 動かす', w * 0.24, 20, 62, '#ffd0e8', weight=800, middle=True), write(d, 'つかむ', w * 0.53, 20, 62, '#ffcf2a', weight=900, middle=True), write(d, '100円', w * 0.815, 20, 62, '#ffd0e8', weight=800, middle=True))), (0, 0.792, H + 0.022), (1, 0, 0), (0, 0, -1), 0.63, depth=0.004, rough=0.3, wear=s.of('deck'))
    s.stamp(a.label(900, 415, lambda d, w, h: (d.rectangle((0, 0, w, h), '#fff6d8'), write(d, '大きい子は非売品です', w / 2, 40, 82, '#1a1a1c', 'yuji-mai', 400, middle=True), write(d, '（本人の希望）', w / 2, 180, 82, '#a81a14', 'yuji-mai', 400, middle=True))), (0.23, 1.56, 0.4393), (1, 0, 0), (0, 1, 0), 0.26, depth=0.003, rough=0.8, wear=s.of('card'))
    s.stamp(a.label(600, 424, lambda d, w, h: (d.rectangle((0, 0, w, h), '#ffcf2a'), write(d, '1回', w / 2, 10, 110, '#a81a14', weight=900, middle=True), write(d, '100円', w / 2, 140, 190, '#a81a14', 'bebas-neue', 400, middle=True))), (-0.275, 0.975, 0.4393), (1, 0, 0), (0, 1, 0), 0.17, depth=0.003, rough=0.4, wear=s.of('card2'))
    s.stamp(a.label(500, 120, lambda d, w, h: write(d, 'でぐち', w / 2, 0, 100, '#fff0f6', 'mochiy-pop-one', 400, middle=True)), (-0.22, 0.60, H), (1, 0, 0), (0, 1, 0), 0.16, depth=0.004, rough=0.3)
    s.glow = None
    s.edge *= 0.6
    hole = a.chips(s, p, seed=65, much=0.5, size=0.010, thick=0.0002)
    a.scratches(s, p + s.of('deck') + s.of('steel'), 200, seed=66, long=0.06)
    a.bleed(s, hole, 0.03, 0.3)
    shut = 1 - 0.85 * s.of('header')
    s.lay(step(0.28, 0.04, y) * s.noise(0.02, 67) * 0.5, (0.03, 0.025, 0.025), 0.7)
    a.grime(s, 0.45 * shut)
    a.dust(s, 0.8 * shut)
    s.glow = glow
