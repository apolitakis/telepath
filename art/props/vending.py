"""A drinks machine, red once, on a sidewalk for fifteen years. 1000 x 1830 x 720 mm. Origin: middle of its back, on the ground. See vending.md."""
import numpy as np
from kit import circle, move, rot_x, rounded

EYES = [((1.25, 1.5, 2.7), (0, 0.92, 0.5), 38), ((0.62, 1.10, 1.45), (0.26, 0.92, 0.70), 50)]
BEVEL = 0.003
RED = 'paint#a81d17'
CANS = ['#b8231c', '#d8d2c4', '#1f4f8a', '#2c6f46', '#e0a62a', '#1c1c20', '#d8692a', '#5c3a63', '#c9ccd0', '#6b3a1e']


def build(w):
    W, H, D = 0.5, 1.83, 0.62
    w.box(RED, -W, 0.09, 0.0, W, H, D, 0.012)
    for x in (-0.42, 0.42):
        for z in (0.08, 0.54):
            with w.push(move(x, 0, z) @ rot_x(-90)):
                w.extrude('steel', circle(0.028, 12), 0, 0.012)
                w.extrude('steel', circle(0.012, 10), 0.012, 0.10)
    w.box('dark', -0.47, 0.03, 0.05, 0.47, 0.10, D - 0.05)
    # the door: a frame round the window, 100 mm thick
    z0, z1 = D, D + 0.10
    y0, y1, x0, x1 = 0.95, 1.70, -0.43, 0.43
    for a, b, c, d in ((-W, 0.10, x0, H - 0.005), (x1, 0.10, W, H - 0.005), (x0, y1, x1, H - 0.005), (x0, 0.10, x1, y0)):
        w.box(RED, a, b, z0 + 0.004, c, d, z1, 0.0)
    w.box('black', -W + 0.004, 0.104, z0 - 0.001, W - 0.004, H - 0.009, z0 + 0.005)
    # rounded lip on the outside of the door
    path = [(-W + 0.004, 0.104), (W - 0.004, 0.104), (W - 0.004, H - 0.009), (-W + 0.004, H - 0.009)]
    w.tube(RED, [(x, y, z1 - 0.004) for x, y in path], 0.007, 8, closed=True)
    w.tube('rubber#0c0c0c', [(x, y, z1 + 0.001) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))], 0.006, 8, closed=True)
    # inside the window: three shelves of cans under a white back
    w.quad('rubber#eef2f4', (x0, y0, z0 + 0.006), (x1, y0, z0 + 0.006), (x1, y1, z0 + 0.006), (x0, y1, z0 + 0.006))
    rng = np.random.default_rng(8)
    for row in range(3):
        y = 1.005 + row * 0.235
        w.box('rubber#d9dde0', x0, y - 0.052, z0 + 0.008, x1, y, z1 - 0.012, 0.002)
        for i in range(11):
            x = x0 + 0.045 + i * 0.077
            tall = rng.random() < 0.45
            c = CANS[int(rng.integers(len(CANS)))]
            with w.push(move(x, y, z0 + 0.048)):
                if tall:
                    w.lathe(f'glaze{c}', [(0.028, 0), (0.030, 0.004), (0.030, 0.10), (0.029, 0.115), (0.020, 0.138), (0.0125, 0.150), (0.0125, 0.156)], 18)
                    w.lathe('rubber#f0f0ee', [(0.0145, 0.152), (0.0145, 0.170), (0.0, 0.171)], 14)
                else:
                    w.lathe(f'glaze{c}', [(0.022, 0), (0.026, 0.006), (0.026, 0.108), (0.021, 0.118)], 18)
                    w.lathe('brushed', [(0.021, 0.117), (0.022, 0.121), (0.019, 0.121), (0.018, 0.117), (0, 0.117)], 18)
            w.box('rubber#23262a', x - 0.024, y - 0.044, z1 - 0.012, x + 0.024, y - 0.010, z1 - 0.004, 0.003)
    # below: panel with coin slot, note reader, lever, change; the flap at the bottom
    w.box('brushed', 0.13, 0.60, z1, 0.42, 0.90, z1 + 0.004, 0.0015)
    w.box('dark', 0.16, 0.78, z1 + 0.004, 0.27, 0.86, z1 + 0.022, 0.005)
    w.box('black', 0.175, 0.812, z1 + 0.0221, 0.255, 0.818, z1 + 0.0226)
    w.box('dark', 0.33, 0.795, z1 + 0.004, 0.385, 0.865, z1 + 0.012, 0.004)
    w.box('black', 0.355, 0.812, z1 + 0.0121, 0.359, 0.848, z1 + 0.0126)
    w.box('steel', 0.335, 0.72, z1 + 0.004, 0.38, 0.745, z1 + 0.020, 0.005)
    w.box('dark', 0.17, 0.62, z1 + 0.004, 0.27, 0.69, z1 + 0.010, 0.004)
    w.box('black', 0.18, 0.628, z1 + 0.0101, 0.26, 0.682, z1 + 0.0108)
    w.box('steel', 0.30, 0.64, z1 + 0.004, 0.40, 0.66, z1 + 0.008, 0.002)
    w.box('dark', -0.33, 0.22, z1 - 0.002, 0.20, 0.44, z1 + 0.014, 0.008)
    w.box('black', -0.305, 0.24, z1 + 0.0141, 0.175, 0.42, z1 + 0.0148)
    w.box('rubber#2b2d30', -0.30, 0.245, z1 + 0.0149, 0.17, 0.405, z1 + 0.021, 0.006)
    w.box('steel', -0.12, 0.262, z1 + 0.021, -0.01, 0.272, z1 + 0.026, 0.002)
    with w.push(move(0.455, 0.98, z1)):
        w.extrude('steel', circle(0.017, 18), 0, 0.010)
        w.extrude('steel', circle(0.010, 14), 0.010, 0.016)
    for x in (-0.46, 0.46):
        for y in (0.14, 0.60, 1.40, 1.78):
            if x > 0.4 and 0.9 < y < 1.0:
                continue
            with w.push(move(x, y, z1)):
                w.extrude('steel', circle(0.006, 10), 0, 0.002)


def age(s):
    import wear as a
    from wear import step
    from type import write
    p = a.basics(s, 0.22)
    y, x, z = s.P[:, 1], s.P[:, 0], s.P[:, 2]
    front = s.G[:, 2] > 0.7
    # three straight stripes and letters across the lower door and the sides
    slant = y - 0.22 * x
    lines = sum(step(-0.001, 0.001, slant - c) * step(0.001, -0.001, slant - c - t) for c, t in ((0.470, 0.045), (0.530, 0.018), (0.560, 0.007)))
    s.lay(lines * p * front * (z > 0.70), '#e6e2d8', 0.24)
    def words(d, w, h):
        write(d, '冷', 95, 0, 170, '#f1eee6', middle=True, weight=800)
        write(d, 'つめた〜い', 470, 20, 104, '#f1eee6', middle=True, weight=800)
        write(d, 'HINODE DRINKS', 470, 140, 44, '#f1eee6', middle=True)
    s.stamp(a.label(760, 200, words), (-0.17, 0.745, 0.72), (1, 0, 0), (0, 1, 0), 0.52, rough=0.25)
    side = a.label(200, 900, lambda d, w, h: write(d, '日の出飲料', w / 2, 0, 170, '#f1eee6', vertical=True))
    for sx in (-1, 1):
        s.stamp(side, (sx * 0.5, 1.10, 0.31), (0, 0, -sx), (0, 1, 0), 0.24, rough=0.3)
    s.stamp(a.label(700, 80, lambda d, w, h: write(d, '24H  日の出  HINODE', w / 2, 2, 64, '#f1eee6', middle=True, weight=800)), (0, 1.762, 0.72), (1, 0, 0), (0, 1, 0), 0.62, rough=0.25)
    # labels round the cans
    inside = (z > 0.622) & (z < 0.712) & (y > 0.99) & (np.abs(x) < 0.43)
    can = s.of('glaze')
    row = (y - 1.005) % 0.235
    band = can * (np.abs(row - 0.06) < 0.022)
    s.lay(band * 0.9, '#e9e4d6', 0.2)
    s.lay(can * (np.abs(row - 0.06) < 0.010) * step(0.35, 0.55, s.noise(0.006, 5, 1, stretch=(0.5, 3, 1))), '#1a1a1a', 0.2)
    # the lamp behind the header lights the back, the shelves and the cans; prices glow
    lit = inside * (0.35 + 0.65 * step(0.62, 0.72, z)) * (0.55 + 0.45 * s.ao)
    s.glow = (s.color * np.array([0.86, 0.96, 1.0], np.float32)) * (lit * 0.42)[:, None]
    for r0 in range(3):
        for i in range(11):
            cx, cy = -0.385 + i * 0.077, 1.005 + r0 * 0.235 - 0.027
            out = (i * 7 + r0 * 3) % 13 == 0
            tag = a.label(96, 68, lambda d, w, h: write(d, '売切' if out else ('130', '160', '110')[(i * 5 + r0) % 3], w / 2, 6, 44, '#ff5230' if out else '#b9f5c8', middle=True, weight=800))
            s.stamp(tag, (cx, cy, 0.716), (1, 0, 0), (0, 1, 0), 0.044, depth=0.004, rough=0.2, glow=0.9)
    # years
    a.sun(s, 0.8)
    s.lay(step(0.9, 0.2, y) * 0.0 * p, '#000000')
    hole = a.chips(s, p, seed=111, much=0.62, size=0.02, thick=0.0002)
    low = step(0.30, 0.10, y) * p
    rot = step(0.60, 0.68, low * 0.5 + s.noise(0.03, 113) * 0.6) * low
    a.rust(s, rot, 114)
    a.scratches(s, p * front * (y < 0.9), 70, seed=115, long=0.09)
    a.scratches(s, s.of('brushed') * (y > 0.5), 50, seed=116, long=0.05)
    def sticker(text, ground, ink):
        return a.label(300, 120, lambda d, w, h: write(d, text, w / 2, 26, 62, ink, middle=True, weight=800), ground, 10)
    torn = step(0.30, 0.42, s.noise(0.015, 117))
    for text, g, ink, at, wide, tilt in (('ギンヤンマ', '#e9e6da', '#151515', (-0.33, 0.66, 0.72), 0.10, 0.08), ('NO SIGNAL', '#141414', '#e8d23a', (0.33, 0.50, 0.72), 0.09, -0.12), ('夜市 7F', '#2f9a6a', '#f2f2ea', (-0.40, 0.33, 0.72), 0.075, 0.2), ('故障中?', '#d8cf8a', '#a01c14', (0.31, 0.33, 0.72), 0.10, -0.04)):
        s.stamp(sticker(text, g, ink), at, (1, tilt, 0), (-tilt, 1, 0), wide, rough=0.5, wear=torn)
    a.bleed(s, hole + rot, 0.10, 0.6)
    was = s.glow.copy()
    a.grime(s, 0.75 * (1 - 0.9 * inside))
    s.lay(step(0.45, 0.05, y) * s.noise(0.012, 118) * 0.75, (0.03, 0.027, 0.024), 0.8)
    a.dust(s, 0.9 * (1 - 0.9 * inside))
    s.glow = was


