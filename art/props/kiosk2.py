"""The other half of the station's kiosk: rice balls and sandwiches behind glass, warm cans, umbrellas. See platform.md."""
import numpy as np
import stall as m_
from carriage import SCALE as OTHERS, words
from kit import bend, move, rot_x, rot_y, rot_z, ball
from platform_ import Counter

SCALE = OTHERS | {'dot': 0.9}
EYES = [((-1.0, 1.6, -2.0), (0, 0.8, 0), 40), ((-0.5, 1.6, -1.1), (-0.3, 1.2, 0), 46), ((0.7, 1.4, -1.2), (0.5, 1.0, -0.2), 46)]
BEVEL, NEAR, FAR, GLOW = 0.002, 0.04, 0.20, 2.2


def riceball(me, w, x, y, z, k):
    """A triangle of rice in its film, a dark sheet around it."""
    out = [(-0.042, 0.0), (0.042, 0.0), (0.047, 0.012), (0.008, 0.078), (-0.008, 0.078), (-0.047, 0.012)]
    with w.push(move(x, y, z) @ rot_x(6) @ rot_y(float(me.rng.normal(0, 5)))):
        w.extrude('ivory', out, -0.016, 0.016, 0.006)
        w.extrude('dot#0c120e', [(-0.034, -0.0008), (0.034, -0.0008), (0.036, 0.030), (0.010, 0.072), (-0.010, 0.072), (-0.036, 0.030)], -0.0168, 0.0168, 0.004)
        w.box('dot' + ('#d8782a', '#a81a14', '#2a6a3a', '#1c4a7a')[k % 4], -0.014, 0.020, -0.0176, 0.014, 0.056, -0.0166)


def fill(me, w):
    me.body(w)
    T = 1.05
    # below: drinks in a row behind a bar, and newspapers from four cities standing in slots
    me.magazines(w, -0.87, -0.20, 3, seed=5)
    w.box('black', -0.17, 0.12, -0.345, 0.87, 0.97, -0.338)
    for r in range(3):
        y = 0.125 + r * 0.285
        w.box('bright', -0.17, y - 0.010, -0.445, 0.87, y, -0.34, 0.002); w.tube('pipe', [(-0.17, y + 0.07, -0.440), (0.87, y + 0.07, -0.440)], 0.003, 8)
        for i in range(14):
            x = -0.13 + i * 0.0735
            if me.rng.uniform() < 0.14:
                continue
            tone = ('#a81a14', '#1c4a7a', '#2a6a3a', '#c8a020', '#d8d2c0', '#5a2848')[(i // 3 + r * 2) % 6]
            with w.push(move(x, y, -0.395) @ rot_y(float(me.rng.uniform(0, 360)))):
                if r == 1:
                    w.lathe('dot' + tone, [(0.030, 0), (0.0325, 0.006), (0.0325, 0.130), (0.026, 0.152), (0.012, 0.185), (0.012, 0.196)], 22, crease=40); w.lathe('ivory', [(0.0145, 0.190), (0.0145, 0.208), (0, 0.209)], 16, crease=40); w.lathe('dot#e8e2d0', [(0.0329, 0.045), (0.0329, 0.085)], 22)
                else:
                    w.lathe('dot' + tone, [(0.026, 0), (0.0325, 0.006), (0.0325, 0.108), (0.027, 0.118)], 22, crease=40); w.lathe('bright', [(0.027, 0.118), (0.0265, 0.120), (0.025, 0.116), (0, 0.116)], 20, crease=40); w.lathe('dot#e8e2d0', [(0.0329, 0.030), (0.0329, 0.056)], 22)
    # on top: a case with three shelves and a lamp in it
    x0, x1, z0, z1, h = -0.86, 0.10, -0.40, 0.05, 0.46
    w.box('bright', x0, T, z0, x1, T + 0.030, z1, 0.004); w.box('bright', x0, T + h - 0.030, z0, x1, T + h, z1, 0.004)
    for x in (x0 + 0.010, x1 - 0.010):
        for z in (z0 + 0.010, z1 - 0.010):
            w.box('bright', x - 0.010, T + 0.03, z - 0.010, x + 0.010, T + h - 0.03, z + 0.010, 0.002)
    w.tube('tube', [(x0 + 0.05, T + h - 0.040, z0 + 0.06), (x1 - 0.05, T + h - 0.040, z0 + 0.06)], 0.008, 10)
    me.lamps.append(np.array([(x0 + x1) / 2, T + h - 0.06, z0 + 0.10]))
    for r in range(2):
        y = T + 0.032 + r * 0.19
        if r:
            w.box('bright', x0 + 0.02, y - 0.006, z0 + 0.04, x1 - 0.02, y, z1 - 0.02, 0.001)
        for j in range(3):
            for i in range(8):
                x, z = x0 + 0.085 + i * 0.110, z0 + 0.095 + j * 0.105
                if me.rng.uniform() < 0.22:
                    continue
                if r == 0:
                    riceball(me, w, x, y, z, i // 2)
                else:
                    with w.push(move(x, y, z) @ rot_y(float(me.rng.normal(0, 4)))):
                        for q in range(2):
                            w.extrude('dot#e8dcc0', [(-0.045, 0), (0.045, 0), (0.045, 0.075)], -0.020 + q * 0.021, -0.003 + q * 0.021, 0.002)
                            w.extrude('dot' + ('#5a8a3a', '#d8b040', '#c86a50')[i % 3], [(-0.041, 0.002), (0.044, 0.002), (0.044, 0.071)], -0.003 + q * 0.021, 0.001 + q * 0.021)
        for i, (big, small) in enumerate((('鮭 Salmon', '¥150'), ('梅 Plum', '¥130'), ('卵 Egg', '¥210')) if r == 0 else (('卵 Egg', '¥240'), ('野菜 Green', '¥220'), ('? Surprise', '¥200'))):
            m_.card(w, x0 + 0.18 + i * 0.30, y + 0.006, z0 + 0.030, big, small, wide=0.13, tall=0.040, stem=0.0, lean=0, turn=180)
    me.sign(w, ((x0 + x1) / 2, T + h + 0.055, z0 + 0.05), 0.72, 0.11, words('#a81a14', [('おにぎり Rice balls & sandwiches', 0.24, 0.46, '#f0e6d0', 700)]), face='-z', glow=0.45, mat='plate#a81a14', thick=0.012)
    # a cabinet that keeps cans warm
    with w.push(move(0.40, T, -0.05)):
        w.box('paint#a01810', -0.17, 0, -0.20, 0.17, 0.44, 0.20, 0.010); w.box('black', -0.145, 0.035, -0.203, 0.145, 0.345, -0.195)
        for r in range(3):
            w.box('bright', -0.145, 0.038 + r * 0.102, -0.245, 0.145, 0.042 + r * 0.102, -0.198)
            for i in range(4):
                if (r, i) != (1, 2):
                    with w.push(move(-0.108 + i * 0.072, 0.042 + r * 0.102, -0.222) @ rot_y(i * 70)):
                        w.lathe('dot' + ('#5a3018', '#d8d2c0', '#1c3a2a')[r], [(0.024, 0), (0.027, 0.004), (0.027, 0.080), (0.022, 0.088)], 20, crease=40); w.lathe('bright', [(0.022, 0.088), (0, 0.087)], 18); w.lathe('dot#c8a020', [(0.0273, 0.022), (0.0273, 0.046)], 20)
        me.sign(w, (0, 0.392, -0.20), 0.30, 0.075, words('#a01810', [('あたたかい Warm', 0.18, 0.60, '#f0e6d0', 700)]), face='-z', glow=0.4, mat='plate#a01810')
        me.light(w, (0.14, 0.02, -0.20), '#ff8a20', 0.005)
    # umbrellas for those who believed the poster
    with w.push(move(0.74, T, -0.16)):
        w.lathe('bright', [(0.075, 0), (0.085, 0.22), (0.088, 0.225), (0.082, 0.22), (0.072, 0.006), (0, 0.006)], 30, crease=40)
        for k in range(7):
            q = k * 0.9
            with w.push(move(0.045 * np.cos(q), 0.01, 0.045 * np.sin(q)) @ rot_x(6 * np.sin(q)) @ rot_z(-6 * np.cos(q)) @ rot_z(90)):
                me.umbrella(w, (0, 0, 0), 0, ('#d8d2c0', '#a8c0c8', '#141a2a', '#8a2a1c')[k % 4], 0.70)
    m_.card(w, 0.74, T + 0.02, -0.27, '傘 Umbrella', '¥500', wide=0.15, tall=0.075, stem=0.0, lean=0, turn=180)


D = Counter(fill, 225)
build, age = D.build, D.age


def panes(w):
    T = 1.05
    w.box('pane', -0.855, T + 0.03, -0.398, 0.095, T + 0.43, -0.394)
    for x in (-0.857, 0.093):
        w.box('pane', x, T + 0.03, -0.39, x + 0.004, T + 0.43, 0.04)
