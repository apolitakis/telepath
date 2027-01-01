"""Shelves for the bottles that guests keep at a bar, each with a name on a tag, and the cat that brings luck. 1.5 x 1.05 x 0.25 m. Origin: middle of its back, at its foot. See keepshelf.md."""
import numpy as np
import kitchen as k_
from kit import ball, circle, move, rot_x, rot_y, rot_z, rounded

EYES = [((0.6, 0.75, 2.1), (0, 0.50, 0.1), 42), ((0.28, 0.72, 0.85), (0.34, 0.66, 0.1), 46)]
BEVEL = 0.0012
NEAR = 0.02
FAR = 0.25
SCALE = {'plank': 0.8, 'iron': 0.6, 'glass': 0.7, 'tag': 1.5, 'name': 2.2, 'cap': 0.8, 'cat': 1.8, 'string': 0.4, 'coin': 2.0, 'bell': 1.6}
NAMES = ('田中', '佐藤', '部長', 'モグラ', '鈴木', '先生', '誰？', '隣の人', '山本', '夜勤', '昔の私', '松田', '社長', '母', '空席')
TAGS = []


def cat(w):
    """The cat of luck: one paw up, and this one holds its other over its eyes' story, a coin that says nothing."""
    white, red, black, gold, pink = 'cat#f1ece0', 'cat#b3160f', 'cat#15120f', 'bell#d9a82a', 'cat#e8a0a0'
    w.lathe(white, [(0, 0), (0.052, 0), (0.060, 0.010), (0.062, 0.034), (0.055, 0.070), (0.044, 0.098), (0.040, 0.112), (0, 0.118)], 36, crease=80)
    ball(w, white, 0.050, (0, 0.148, 0.004), 30, (1.10, 0.92, 0.94))
    for s in (-1, 1):
        with w.push(move(s * 0.033, 0.178, 0.0) @ rot_z(-s * 22)):
            w.lathe(white, [(0.020, 0), (0.014, 0.018), (0.003, 0.034), (0, 0.036)], 14)
            with w.push(move(0, 0, 0.009)):
                w.lathe(pink, [(0.012, 0.004), (0.007, 0.018), (0, 0.026)], 10)
        ball(w, black, 0.0062, (s * 0.019, 0.152, 0.045), 12, (0.8, 1.15, 0.5))
        ball(w, white, 0.0015, (s * 0.019 + 0.002, 0.155, 0.0480), 8)
        ball(w, white, 0.022, (s * 0.030, 0.012, 0.046), 18, (0.9, 0.62, 1.1))
        for q in (-1, 0, 1):
            w.tube(black, [(s * 0.030, 0.140 + q * 0.006, 0.040), (s * 0.058, 0.142 + q * 0.011, 0.030)], 0.0006, 5)
    ball(w, pink, 0.004, (0, 0.143, 0.0500), 10, (1.2, 0.8, 0.6))
    for s in (-1, 1):
        w.tube(black, [(0, 0.1395, 0.0505), (s * 0.004, 0.1345, 0.0500), (s * 0.010, 0.1360, 0.0480)], 0.0007, 5)
    # the paw that is up
    w.tube(white, [(0.040, 0.080, 0.016), (0.058, 0.115, 0.024), (0.061, 0.160, 0.026)], [0.0165, 0.0155, 0.0150], 16)
    ball(w, white, 0.0185, (0.061, 0.170, 0.028), 18, (0.95, 1.05, 0.9))
    # collar, bell, coin
    a = np.linspace(0, 2 * np.pi, 41)
    w.tube(red, [(0.0425 * np.cos(q), 0.109, 0.0425 * np.sin(q)) for q in a], 0.0045, 9)
    ball(w, gold, 0.009, (0, 0.101, 0.046), 16)
    with w.push(move(-0.014, 0.056, 0.060) @ rot_x(-8) @ rot_z(12)):
        w.extrude('coin', np.array(circle(0.5, 30)) * np.array([0.052, 0.074]), 0, 0.005, 0.001)
    w.tube(white, [(-0.040, 0.078, 0.018), (-0.048, 0.060, 0.045), (-0.028, 0.052, 0.066)], [0.016, 0.0145, 0.0135], 14)


def build(w):
    k_.SHELF.clear()
    TAGS.clear()
    rng = np.random.default_rng(11)
    for i, y in enumerate((0.10, 0.60)):
        w.box(f'plank{i}', -0.75, y - 0.028, 0.0, 0.75, y, 0.215, 0.004)
        w.box(f'plank{i + 2}', -0.75, y, 0.206, 0.75, y + 0.016, 0.216, 0.002)
        for x in (-0.62, 0.0, 0.62):
            w.box('iron', x - 0.013, y - 0.19 if i else y - 0.10, 0, x + 0.013, y - 0.028, 0.004, 0.001)
            w.box('iron', x - 0.013, y - 0.033, 0.0, x + 0.013, y - 0.028, 0.20, 0.001)
            w.beam('iron', (x, y - 0.17 if i else y - 0.09, 0.006), (x, y - 0.034, 0.17 if i else 0.10), 0.018, 0.004, 0.001)
    w.box('plank5', -0.75, 1.02, 0.0, 0.75, 1.045, 0.20, 0.004)
    for x in (-0.738, 0.738):
        w.box('plank6' if x < 0 else 'plank7', x - 0.012, 0.072, 0.0, x + 0.012, 1.02, 0.20, 0.003)
    n = 0
    for i, y in enumerate((0.10, 0.60)):
        x = -0.655
        for c in range(9):
            if (i, c) in ((1, 6), (1, 7)):
                x += 0.155
                continue
            big = rng.random() < 0.55
            r, h = (0.050, 0.385) if big else (0.041, 0.300)
            kind = ('12301c', '1a0c08', '3a1c0a', '12301c')[int(rng.integers(4))]
            m = {'12301c': 'glass#12301c', '1a0c08': 'glass#1c2a3a', '3a1c0a': 'glass#3a1c0a'}[kind]
            z = 0.105 + rng.uniform(-0.03, 0.03)
            with w.push(move(x + rng.uniform(-0.006, 0.006), y, z) @ rot_y(float(rng.uniform(-38, 38)))):
                k_.bottle(w, m, ('cap#a81a14', 'cap#c9a040', 'cap#e8e4d4')[int(rng.integers(3))], r, h, 0.0145)
                # the tag on a string round its neck
                a = np.linspace(0, 2 * np.pi, 17)
                ny = h * 0.80
                w.tube('string', [(0.0175 * np.cos(q), ny - 0.003 * np.sin(q), 0.0175 * np.sin(q)) for q in a], 0.0009, 5)
                w.tube('string', [(0.0, ny - 0.003, 0.0175), (0.002, ny - 0.03, r * 0.9), (0.001, ny - 0.055, r + 0.003)], 0.0009, 5)
                with w.push(move(0.001, ny - 0.052, r + 0.0035) @ rot_z(float(rng.normal(0, 7))) @ rot_x(2)):
                    w.box(f'name{n}', -0.023, -0.068, 0, 0.023, 0.002, 0.0012, 0.0004)
                    TAGS.append((w.at.copy(), n))
            n += 1
            x += 0.155 if big else 0.143
    with w.push(move(0.42, 0.60, 0.095) @ rot_y(-14)):
        cat(w)
    # small glasses upside down on top, and a dusty trophy for eating
    for k in range(7):
        with w.push(move(-0.60 + 0.075 * k + rng.uniform(-0.004, 0.004), 1.045, 0.10 + 0.05 * (k % 2))):
            w.lathe('clear', [(0.031, 0), (0.0315, 0.002), (0.026, 0.070), (0.0245, 0.074), (0, 0.074)], 24)
    with w.push(move(0.45, 1.045, 0.10)):
        w.box('black', -0.05, 0, -0.04, 0.05, 0.045, 0.04, 0.003)
        w.lathe('bell#d9a82a', [(0, 0.045), (0.030, 0.045), (0.030, 0.052), (0.008, 0.062), (0.007, 0.088), (0.018, 0.098), (0.044, 0.135), (0.048, 0.178), (0.049, 0.180), (0.045, 0.179), (0.040, 0.138), (0, 0.105)], 32)
        for s in (-1, 1):
            a = np.linspace(-1.2, 1.5, 11)
            w.tube('bell#d9a82a', [(s * (0.046 + 0.022 * np.cos(q)), 0.145 + 0.026 * np.sin(q), 0) for q in a], 0.0028, 7)


def age(s):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    t = k_.paint(s, 41)
    a.boards(s, 'plank', 42, (0.20, 0.105, 0.052), 0.42)
    s.lay(s.of('iron'), (0.022, 0.021, 0.020), 0.6, 0.3)
    s.lay(s.of('cat'), t, 0.14)
    s.lay(s.of('bell'), np.array([0.80, 0.52, 0.12]) * (0.7 + 0.4 * s.noise(0.01, 43))[:, None], 0.28, 1.0)
    s.lay(s.of('coin'), np.array([0.80, 0.55, 0.14]), 0.3, 0.9)
    s.lay(s.of('string'), (0.45, 0.38, 0.26), 0.9)
    s.lay(s.of('clear'), (0.36, 0.40, 0.40), 0.08)
    s.stamp(a.label(200, 280, lambda d, w, h: [write(d, c, w / 2, 12 + q * 84, 80, '#1a120a', 'yuji-mai', 400, middle=True) for q, c in enumerate('忘千万')]), (0.405, 0.658, 0.158), (0.97, 0, 0.24), (0, 1, 0), 0.046, depth=0.02, rough=0.4, wear=s.of('coin'))
    for m, n in TAGS:
        name = NAMES[n % len(NAMES)]
        mine = (s.mat == s.names.index(f'name{n}')).astype(np.float32)
        s.lay(mine, ('#f0e8d0', '#e8d8b0', '#f4f1e6')[n % 3], 0.85)
        def tag(d, w, h):
            size = min(130, int(330 / len(name)))
            for q, c in enumerate(name):
                write(d, c, w / 2, 64 + q * size * 1.04, size, '#1a2450' if n % 2 else '#1a1a1c', 'yuji-mai', 400, middle=True)
            if name == '昔の私':
                d.line((w * 0.3, 60, w * 0.72, h - 40), '#a81a14', 9)
        s.stamp(a.label(240, 430, tag), (m @ np.array([0, -0.034, 0.0012, 1]))[:3], m[:3, 0], m[:3, 1], 0.041, depth=0.003, rough=0.85, wear=mine)
    s.stamp(a.label(420, 170, lambda d, w, h: (write(d, '大食い 昭百', w / 2, 8, 64, '#e8c87a', weight=800, middle=True), write(d, '四十一杯', w / 2, 84, 74, '#e8c87a', 'yuji-mai', 400, middle=True))), (0.45, 1.067, 0.140), (1, 0, 0), (0, 1, 0), 0.085, depth=0.003, rough=0.4)
    s.edge *= 0.6
    a.scratches(s, s.of('plank'), 90, seed=44, long=0.06)
    a.grime(s, 0.45)
    a.dust(s, 1.2)
