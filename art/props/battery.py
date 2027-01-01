"""Where scooters get a full battery for an empty one. 1260 x 2160 x 1160 mm. Origin: middle of its back, on the ground. See battery.md."""
import numpy as np
from kit import circle, move, rot_x, rot_y

EYES = [((2.0, 1.6, 3.9), (0, 1.05, 0.6), 42), ((0.75, 1.35, 2.1), (0.1, 1.15, 1.1), 45)]
BEVEL = 0.003
NEAR = 0.04
SHELL = 'paint#b9bdba'
COLS = (-0.40, 0.0, 0.40)
ROWS = (0.36, 0.66, 0.96, 1.26)
FULL = {(0, 0), (2, 0), (1, 1), (0, 2), (2, 3), (1, 3)}
EMPTY = {(1, 0), (2, 2)}


def build(w):
    X, D = 0.62, 1.10
    w.box('dark', -X + 0.03, 0.0, 0.02, X - 0.03, 0.11, D - 0.05, 0.004)
    for s in (-1, 1):
        w.box(SHELL, min(0.002 * s, s * X), 0.11, 0.0, max(0.002 * s, s * X), 2.10, D, 0.014)
    # the hood, which keeps rain off the slots
    w.box(SHELL, -X - 0.005, 2.04, 0.0, X + 0.005, 2.16, D + 0.06, 0.02)
    w.box('rubber#eef4f4', -X + 0.06, 2.034, D + 0.012, X - 0.06, 2.041, D + 0.045)
    # the front is one black sheet with frames around the slots
    w.box('rubber#1a1c1e', -X + 0.02, 0.17, D, X - 0.02, 1.98, D + 0.010, 0.004)
    for i, x in enumerate(COLS):
        for j, y in enumerate(ROWS):
            h, k = 0.165, 0.115
            z = D + 0.010
            for a, b, c, d in ((-h, k, h, k + 0.018), (-h, -k - 0.018, h, -k), (-h - 0.018, -k - 0.018, -h, k + 0.018), (h, -k - 0.018, h + 0.018, k + 0.018)):
                w.box('rubber#26292b', x + a, y + b, z - 0.002, x + c, y + d, z + 0.022, 0.005)
            if (i, j) in EMPTY:
                w.box('black', x - h, y - k, z, x + h, y + k, z + 0.001)
                for q in (-0.10, 0.10):
                    w.box('steel', x + q - 0.008, y - k + 0.002, z + 0.001, x + q + 0.008, y - k + 0.012, z + 0.018, 0.002)
            else:
                # the battery's face, with a handle to pull it by
                w.box('rubber#34383a', x - h + 0.006, y - k + 0.006, z, x + h - 0.006, y + k - 0.006, z + 0.016, 0.012)
                w.tube('rubber#c65a1e', [(x - 0.085, y - 0.01, z + 0.014), (x - 0.075, y - 0.012, z + 0.046), (x + 0.075, y - 0.012, z + 0.046), (x + 0.085, y - 0.01, z + 0.014)], 0.011, 10)
                w.box('black', x - 0.07, y - 0.045, z + 0.0155, x + 0.07, y + 0.02, z + 0.0165)
            w.box('rubber#f4f4f4', x - h + 0.01, y + k + 0.005, z + 0.021, x + h - 0.01, y + k + 0.013, z + 0.0235)
    # the screen leans back a little, a reader under it
    with w.push(move(-0.20, 1.70, D + 0.012) @ rot_x(-6)):
        w.box('rubber#1a1c1e', -0.27, -0.17, -0.02, 0.27, 0.17, 0.022, 0.010)
        w.box('glaze#0a0c10', -0.245, -0.145, 0.022, 0.245, 0.145, 0.024, 0.001)
    w.box('rubber#1f2224', 0.20, 1.60, D + 0.008, 0.46, 1.80, D + 0.034, 0.010)
    w.box('rubber#dfe6e6', 0.25, 1.655, D + 0.034, 0.41, 1.755, D + 0.0355, 0.004)
    # vents, hinges and a lock on both sides
    for s in (-1, 1):
        with w.push(move(s * X, 0, 0.55) @ rot_y(90 * s)):
            for y0 in (0.35, 1.45):
                for k in range(11):
                    y = y0 + k * 0.034
                    w.box(SHELL, -0.30, y, 0, 0.30, y + 0.014, 0.010, 0.003)
                    w.box('black', -0.295, y - 0.012, 0.0005, 0.295, y, 0.0015)
            w.box(SHELL, -0.47, 0.20, 0, 0.47, 0.205, 0.004)
            for y in (0.45, 1.15, 1.85):
                w.tube('steel', [(-0.50, y - 0.05, 0.006), (-0.50, y + 0.05, 0.006)], 0.009, 10)
            with w.push(move(0.45, 1.08, 0)):
                w.extrude('steel', circle(0.020, 18), 0, 0.008, 0.002)
                w.box('black', -0.002, -0.009, 0.008, 0.002, 0.009, 0.0086)
    # leads into the ground
    for x in (-0.44, -0.37):
        w.tube('rubber#151515', [(x, 0.30, 0.0), (x, 0.28, -0.02), (x, 0.0, -0.02)], 0.017, 10)


def age(s):
    import wear as a
    from wear import step
    from type import write
    p = a.basics(s, 0.34)
    x, y, z = s.P.T
    side = np.abs(s.G[:, 0]) > 0.7
    # a band of color that runs round, so you find it from across the street
    s.lay(p * step(1.985, 1.99, y) * step(2.05, 2.045, y), '#d8742a', 0.35)
    s.lay(p * side * step(0.0, 0.004, z - 0.72 - 0.25 * (y - 1.1)) * step(0.15, 0.146, z - 0.72 - 0.25 * (y - 1.1)), '#d8742a', 0.35)
    for sx in (-1, 1):
        s.stamp(a.label(220, 620, lambda d, w, h: write(d, '電池交換', w / 2, 0, 140, '#2a2d2f', vertical=True, weight=800)), (sx * 0.62, 1.12, 0.32), (0, 0, -sx), (0, 1, 0), 0.20, rough=0.4, wear=step(0.2, 0.3, s.noise(0.02, 21)))
        for k, (py, pz, c, t) in enumerate(((0.95, 0.90, '#c9b23a', '引越 24H'), (0.84, 0.16, '#b8c4c8', '鍵 0120'), (1.33, 0.95, '#b04a3c', '求人'))):
            s.stamp(a.label(260, 100, lambda d, w, h: write(d, t, w / 2, 18, 54, '#1c1a18', middle=True, weight=800), c, 6), (sx * 0.62, py, pz), (0, 0.06 * (k - 1), -sx), (0, 1, 0.06 * (k - 1)), 0.15, depth=0.02, wear=step(0.3, 0.4, s.noise(0.015, 25 + k)))
    s.stamp(a.label(800, 90, lambda d, w, h: write(d, 'SWAP 電池 24H', w / 2, 2, 72, '#26292b', middle=True, weight=800)), (0, 2.10, 1.16), (1, 0, 0), (0, 1, 0), 0.62, rough=0.35)
    a.sun(s, 0.6)
    hole = a.chips(s, p, seed=31, much=0.6, size=0.02)
    low = step(0.32, 0.12, y) * p
    rot = step(0.62, 0.70, low * 0.5 + s.noise(0.04, 33) * 0.6) * low
    a.rust(s, rot, 34)
    a.scratches(s, p * side, 70, seed=35, long=0.2)
    a.scratches(s, s.of('dark', 'rubber') * (z > 1.1) * (y < 1.5), 90, seed=36, long=0.1)
    a.bleed(s, hole + rot, 0.18, 0.6)
    a.grime(s, 0.9)
    a.dust(s, 0.7)
    # lights last, so that dirt doesn't put them out
    ready = lambda i, j: '#37f0a0' if (i, j) in FULL else '#ff4a2a' if (i, j) in EMPTY else '#ffa733'
    for i, cx in enumerate(COLS):
        for j, cy in enumerate(ROWS):
            s.stamp(np.ones((8, 64, 4), np.float32), (cx, cy + 0.124, 1.1335), (1, 0, 0), (0, 1, 0), 0.31, depth=0.0025, color=ready(i, j), glow=1.0)
            if (i, j) not in EMPTY:
                full = 100 if (i, j) in FULL else 23 + (i * 31 + j * 17) % 60
                s.stamp(a.label(140, 64, lambda d, w, h: write(d, f'{full}%', w / 2, 8, 40, '#ffffff', middle=True, weight=800)), (cx, cy - 0.075, 1.126), (1, 0, 0), (0, 1, 0), 0.10, depth=0.003, color=None, glow=0.8)
    def screen(d, w, h):
        d.rectangle((0, 0, w, h), fill='#082028')
        write(d, '電池 交換', 40, 24, 74, '#7ff3e2', weight=800)
        write(d, '満充電 6', 40, 130, 54, '#ffffff')
        write(d, 'スマホをかざす', 40, 210, 44, '#ffb057')
        for k in range(12):
            on = (k % 3, k // 3) in FULL
            q, r = 440 + (k % 3) * 62, 330 - 80 - (k // 3) * 62
            d.rounded_rectangle((q, r, q + 48, r + 46), 8, '#37f0a0' if on else '#15444a')
    s.stamp(a.label(660, 380, screen), (-0.20, 1.70, 1.136), (1, 0, 0), (0, 1, 0.1), 0.49, depth=0.03, rough=0.1, glow=0.75)
    lamp = s.of('rubber#eef4f4')
    s.lay(lamp, '#e6fbff', 0.4)
    if s.glow is None:
        s.glow = np.zeros((len(s.P), 3), np.float32)
    s.glow += lamp[:, None] * np.array([0.8, 0.95, 1.0], np.float32)
