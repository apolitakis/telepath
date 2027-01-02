"""Where cars drink: a post with a screen, two plugs in holsters and their cables. 0.9 x 1.75 x 0.7 m. Front at -z. See garage.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, circle, move, rot_x, rot_y, rot_z, sag

EYES = [((-1.5, 1.6, -2.2), (0, 0.8, 0), 42), ((-0.5, 1.5, -0.9), (0, 1.25, -0.1), 46), ((0.9, 1.0, -0.9), (0.25, 0.8, -0.1), 46)]
SKIN, BLUE = '#d8dcdc', '#35c8ff'


def fill(me, w):
    r = me.rng
    w.box('plaster#8a8c88', -0.42, 0, -0.26, 0.42, 0.10, 0.26, 0.012)
    for x in (-0.36, 0.36):
        w.tube('paint#e8c020', bend([(x, 0.10, -0.20), (x, 0.52, -0.20), (x, 0.52, 0.18), (x, 0.10, 0.18)], 0.10, 6), 0.022, 14)
        for y in (0.20, 0.36):
            w.tube('rubber#141414', [(x, y, -0.20), (x, y + 0.06, -0.20)], 0.0232, 14)
    # the post: a slab with round edges, a hood of light around its top
    out = [(0.20 * np.sign(np.cos(a)) * abs(np.cos(a)) ** 0.55, 0.125 * np.sign(np.sin(a)) * abs(np.sin(a)) ** 0.55) for a in np.linspace(0, 2 * np.pi, 56, endpoint=False)]
    def ring(k):
        return [(x * k, z * k) for x, z in out]
    def column(mat, y0, y1, k):
        with w.push(move(0, y0, 0) @ rot_x(-90)):
            w.extrude(mat, ring(k), 0, y1 - y0)
    column('steel', 0.10, 0.16, 1.05); column('lacquer' + SKIN, 0.16, 1.52, 1.0); column('black', 1.52, 1.535, 0.97); column('lacquer' + SKIN, 1.575, 1.66, 1.0); column('black', 1.535, 1.575, 0.93)
    for k in range(4):
        y = 0.24 + 0.022 * k; w.box('black', -0.11, y, -0.1265, 0.11, y + 0.010, -0.12)
    me.sign(w, (0, 1.555, -0.1185), 0.30, 0.030, words(BLUE, [('', 0.1, 0.5, '#ffffff', 700)]), face='-z', glow=1.2, mat='plate' + BLUE, thick=0.003)
    w.box('black', -0.135, 1.17, -0.131, 0.135, 1.47, -0.115, 0.008)
    me.sign(w, (0, 1.325, -0.131), 0.235, 0.265, words('#071018', [('充電中 Charging', 0.05, 0.12, '#9adcff', 700), ('87%', 0.20, 0.30, '#ffffff', 800), ('昨夜の夢 Last night', 0.56, 0.085, '#9adcff', 600), ('¥1,240', 0.68, 0.13, '#ffd070', 700), ('思考禁止 Clear your mind', 0.86, 0.075, '#ff8a6a', 600)]), face='-z', glow=0.9, mat='plate#071018', thick=0.002)
    # where a card goes, a red mushroom, a number, warnings
    w.box('black', -0.085, 1.045, -0.139, 0.035, 1.125, -0.120, 0.006); w.box('steel', -0.065, 1.078, -0.1405, 0.015, 1.083, -0.138)
    for k in range(3):
        me.light(w, (-0.055 + 0.020 * k, 1.108, -0.1405), ('#30ff70', '#30ff70', '#2a3a30')[k], 0.0045)
    with w.push(move(0.095, 1.085, -0.122) @ rot_x(-90)):
        w.lathe('dot#e8c020', [(0.030, 0), (0.030, 0.006), (0, 0.006)], 28, crease=40); w.lathe('dot#c81a14', m_.soft([(0.014, 0.006), (0.014, 0.018), (0.024, 0.022), (0.024, 0.030), (0, 0.035)], 1), 28)
    me.sign(w, (0, 0.93, -0.1265), 0.24, 0.13, words('#1a4a7a', [('急速 充電', 0.10, 0.44, '#ffffff', 800), ('Fast charging', 0.62, 0.24, '#ffffff', 700)]), face='-z', rough=0.4, mat='plate#1a4a7a', thick=0.0008)
    me.sign(w, (0.10, 0.80, -0.1262), 0.085, 0.085, words('#f0c81c', [('E4', 0.16, 0.62, '#16171a', 800)]), face='-z', rough=0.4, mat='plate#f0c81c', thick=0.0008)
    me.sign(w, (-0.06, 0.80, -0.1262), 0.15, 0.060, words('#e8e4d8', [('故障は 0120-0-YUME', 0.18, 0.30, '#16171a', 700), ('Broken? Tell nobody', 0.56, 0.26, '#a81a14', 700)]), face='-z', rough=0.5, mat='plate#e8e4d8', thick=0.0006)
    # holsters on both sides: on the left the plug is in, on the right it was dropped and hangs
    for s in (-1, 1):
        with w.push(move(s * 0.205, 1.12, -0.02)):
            w.box('black', -0.022 if s > 0 else -0.03, -0.11, -0.065, 0.03 if s > 0 else 0.022, 0.09, 0.065, 0.012)
        if s < 0:
            plug, tail = (-0.27, 1.12, -0.02), (-0.33, 0.93, -0.05)
            path = [tail, (-0.35, 0.72, -0.06), (-0.37, 0.42, -0.04), (-0.34, 0.24, 0.02), (-0.27, 0.30, 0.10), (-0.24, 0.62, 0.12), (-0.215, 1.05, 0.085), (-0.19, 1.16, 0.07)]
        else:
            plug, tail = (0.33, 0.33, -0.30), (0.335, 0.50, -0.285)
            path = [tail, (0.33, 0.66, -0.25), (0.31, 0.86, -0.12), (0.28, 0.98, 0.03), (0.235, 1.10, 0.09), (0.19, 1.16, 0.07)]
        p = np.array(path); t = np.linspace(0, len(p) - 1, 60); i = np.clip(t.astype(int), 0, len(p) - 2); f = (t - i)[:, None]
        q = [np.clip(i + k, 0, len(p) - 1) for k in (-1, 0, 1, 2)]; c = 0.5 * (2 * p[q[1]] + (p[q[2]] - p[q[0]]) * f + (2 * p[q[0]] - 5 * p[q[1]] + 4 * p[q[2]] - p[q[3]]) * f ** 2 + (3 * p[q[1]] - p[q[0]] - 3 * p[q[2]] + p[q[3]]) * f ** 3)
        w.tube('rubber#15171a', [tuple(x) for x in c], 0.0145, 14)
        with w.push(move(s * 0.19, 1.16, 0.07) @ rot_z(-90 * s)):
            w.lathe('black', [(0.026, -0.012), (0.026, 0.006), (0.019, 0.022), (0, 0.022)], 22, crease=35)
        # the plug: a pistol's grip, a head with five pins
        with w.push(move(*plug) @ (rot_z(-18) if s < 0 else rot_z(4) @ rot_x(168))):
            w.tube('dot#1a1c20', bend([(0, -0.19, -0.03), (0, -0.09, -0.01), (0.0, 0.0, 0.0), (0.05 if s < 0 else 0.0, 0.015, 0.0 if s < 0 else 0.05)], 0.04, 5), 0.021, 16)
            w.tube('dot' + BLUE, [(0.0, -0.088, -0.0095), (0.0, -0.076, -0.0070)], 0.0222, 16)
            if s > 0:
                with w.push(move(0, 0.015, 0.05) @ rot_x(90)):
                    w.lathe('dot#1a1c20', [(0.021, -0.02), (0.033, 0.0), (0.033, 0.045), (0.029, 0.045), (0.029, 0.020), (0, 0.020)], 30, crease=35)
                    for k in range(5):
                        a = k * 2 * np.pi / 5; ball(w, 'brass', 0.0045, (0.017 * np.cos(a), 0.026, 0.017 * np.sin(a)), 8, (1, 3, 1))
    # a cap on the ground that belongs on the plug
    with w.push(move(0.20, 0.112, -0.21) @ rot_x(8)):
        w.lathe('rubber#1a1a1c', [(0.036, 0), (0.036, 0.018), (0.033, 0.018), (0.032, 0.004), (0, 0.004)], 24, crease=40)


D = Court(fill, 544)
build, age = D.build, D.age
