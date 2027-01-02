"""The lamp shop's counter: a lamp on the table for repairs, a board that tests bulbs. See till.md."""
import numpy as np
import stall as m_
from carriage import words
from kit import ball, bend, move, rot_x, rot_y, rot_z
from till import BEVEL, FAR, GLOW, NEAR, SCALE, T, W, Till, price

EYES = [((-1.3, 1.75, -3.0), (0, 0.85, 0), 46), ((-0.2, 1.6, -1.5), (-0.5, 1.1, 0), 50), ((0.9, 1.6, 1.9), (0, 0.8, 0), 56)]


def bulb(w, at, r, lit=None, turn=0):
    with w.push(move(*at) @ rot_z(turn)):
        w.lathe('brass', [(0.0, 0), (0.008, 0.001), (0.013, 0.006), (0.013, 0.028), (0.011, 0.030)], 16, crease=40)
        w.lathe('lens' + (lit or '#4a4642'), m_.soft([(0.012, 0.030), (0.016, 0.045), (r, 0.045 + r * 1.1), (r * 0.8, 0.045 + r * 1.95), (0, 0.045 + r * 2.1)], 2), 22, crease=70)


def fill(me, w):
    me.body(w, 'wood#3a2418', 'brass', 'wood#5a3a22')
    # the front: five panels in frames, and in the middle a shelf of bulbs in paper sleeves
    for k in range(6):
        x0, x1 = -1.47 + k * 0.49, -1.00 + k * 0.49
        if k in (2, 3):
            continue
        for a, b, c, d in ((x0, 0.13, x1, 0.19), (x0, 0.86, x1, 0.92), (x0, 0.19, x0 + 0.055, 0.86), (x1 - 0.055, 0.19, x1, 0.86)):
            w.box('wood#4a2e1c', a, b, -0.332, c, d, -0.309, 0.005)
        w.box('wood#30200f', x0 + 0.055, 0.19, -0.314, x1 - 0.055, 0.86, -0.309)
    w.box('black', -0.48, 0.13, -0.3125, 0.47, 0.92, -0.3095)
    for r in range(3):
        y = 0.15 + r * 0.255
        w.box('wood#4a2e1c', -0.48, y - 0.018, -0.395, 0.47, y, -0.309, 0.003); w.tube('brass', [(-0.475, y + 0.045, -0.388), (0.465, y + 0.045, -0.388)], 0.004, 8)
        for k in range(11):
            if me.rng.uniform() < 0.12:
                continue
            x = -0.437 + k * 0.0865
            tone = ('#c8a860', '#b8482a', '#3a5a6a')[r]
            with w.push(move(x, y, -0.350) @ rot_y(float(me.rng.normal(0, 4)))):
                for s in (-1, 1):
                    w.box('dot' + tone, s * 0.033 - 0.001, 0, -0.033, s * 0.033 + 0.001, 0.105, 0.033); w.box('dot' + tone, -0.033, 0, s * 0.033 - 0.001, 0.033, 0.105, s * 0.033 + 0.001)
                w.box('dot#e8e2d0', -0.024, 0.025, -0.0346, 0.024, 0.066, -0.0339)
                bulb(w, (0, 0.160, 0), 0.029, None, 180)
        me.sign(w, (-0.005, y - 0.009, -0.395), 0.30, 0.017, words('#e4dccb', [(('昼 Daylight 40W', '夕方 Evening 25W', '昨夜 Last night 15W')[r], 0.08, 0.82, '#16171a', 700)]), face='-z')
    # a board to test a bulb on: sockets in a row, the last one is empty
    with w.push(move(-0.52, T, -0.02)):
        w.box('wood#1e140c', -0.42, 0, -0.10, 0.42, 0.055, 0.10, 0.006)
        for k in range(7):
            x = -0.36 + k * 0.105
            with w.push(move(x, 0.055, 0.0)):
                w.lathe('dot#e8e2d8', [(0.034, 0), (0.032, 0.014), (0.021, 0.020), (0.020, 0.034), (0.015, 0.034), (0.015, 0.006)], 26, crease=40)
            if k != 6:
                bulb(w, (x, 0.068, 0.0), (0.030, 0.042, 0.026, 0.036, 0.030, 0.046)[k], ('#ffb060', '#ffd8a0', '#ff6a50', None, '#ffe8c8', '#ffb060')[k])
            w.box('black', x - 0.008, 0.018, -0.1055, x + 0.008, 0.038, -0.099, 0.001); w.box('dot#d8d2c0', x - 0.005, 0.029 if k != 3 else 0.019, -0.109, x + 0.005, 0.037 if k != 3 else 0.027, -0.105, 0.001)
    me.stand(w, -1.10, -0.16, words('#3a2418', [('電球', 0.08, 0.22, '#ffc880', 800), ('試せます', 0.31, 0.15, '#ffc880', 800), ('Try your bulb', 0.55, 0.085, '#f0e6d0', 700), ('here first', 0.65, 0.085, '#f0e6d0', 700), ('無料 Free', 0.83, 0.075, '#c8a070', 600)]), mat='plate#3a2418')
    # the patient: a lamp on its side, its shade beside it, cord, tools on a cloth
    w.box('cloth#4a5a52', -0.02, T, -0.27, 0.68, T + 0.003, 0.20, 0.001)
    with w.push(move(0.13, T + 0.058, -0.02) @ rot_y(24) @ rot_z(-90)):
        w.lathe('lacquer#1c5a5a', [(0, 0), (0.055, 0), (0.057, 0.006)] + m_.soft([(0.055, 0.007), (0.028, 0.014), (0.018, 0.035), (0.050, 0.085), (0.056, 0.115), (0.030, 0.165), (0.011, 0.185), (0.010, 0.24)], 2), 40, crease=50)
        w.lathe('brass', [(0.014, 0.235), (0.016, 0.24), (0.016, 0.275), (0.011, 0.278), (0, 0.27)], 20, crease=40)
    with w.push(move(0.54, T + 0.003, 0.08)):
        w.lathe('cloth#d8b888', [(0.115, 0), (0.072, 0.15)], 44); w.lathe('cloth#c8a070', [(0.070, 0.15), (0.113, 0)], 44)
        for r, y in ((0.115, 0.002), (0.072, 0.15)):
            w.tube('brass', [(r * np.cos(q), y, r * np.sin(q)) for q in np.linspace(0, 2 * np.pi, 40, endpoint=False)], 0.002, 6, closed=True)
    q = np.linspace(0, 7.2 * np.pi, 120)
    w.tube('cloth#8a2a1c', [(0.33 + (0.048 + 0.002 * k / 12) * np.cos(a), T + 0.008 + 0.00022 * k, -0.17 + (0.048 + 0.002 * k / 12) * np.sin(a)) for k, a in enumerate(q)] + [(0.24, T + 0.008, -0.10), (0.16, T + 0.010, -0.05)], 0.0038, 8)
    for k, tone in enumerate(('#c8281c', '#d8a01c', '#1c5aa8')):
        with w.push(move(0.45 + k * 0.035, T + 0.013, -0.20) @ rot_y(6 - 5 * k) @ rot_x(90)):
            w.lathe('lacquer' + tone, [(0, -0.05), (0.009, -0.048), (0.011, -0.02), (0.007, 0.026), (0.009, 0.034), (0.004, 0.038)], 14, crease=50); w.lathe('bright', [(0.0028, 0.036), (0.0028, 0.12), (0, 0.122)], 10, crease=40)
    # a magnifier on an arm with a ring of light
    with w.push(move(0.74, T, 0.14)):
        w.lathe('black', [(0.065, 0), (0.065, 0.014), (0.02, 0.022), (0.012, 0.05), (0, 0.05)], 28, crease=40)
        w.tube('bright', [(0, 0.04, 0), (0.06, 0.33, 0.02)], 0.007, 10); w.tube('bright', [(0.06, 0.33, 0.02), (-0.20, 0.40, -0.07)], 0.007, 10); ball(w, 'black', 0.016, (0.06, 0.33, 0.02), 14)
        with w.push(move(-0.29, 0.375, -0.10) @ rot_x(-14) @ rot_z(8)):
            w.lathe('black', [(0.062, -0.012), (0.094, -0.012), (0.098, 0.0), (0.094, 0.016), (0.062, 0.016), (0.062, -0.012)], 44, crease=40); w.lathe('lens#e8f0ff', [(0.066, -0.0125), (0.088, -0.0125)], 44); w.lathe('lens#28343a', [(0.062, 0.006), (0.03, 0.011), (0, 0.012)], 36)
    me.register(w, 1.10, '¥1,280', '#8a7a5a')
    me.coins(w, 0.80, -0.22, '#3a1810'); me.bell(w, 1.42, -0.24)
    me.flat(w, (-1.24, T, 0.12), 0.21, 0.15, words('#e4dccb', [('修理票 Repair slip', 0.06, 0.13, '#16171a', 700), ('影が出ない', 0.28, 0.18, '#1c3a8a', 700), ('"It gives no shadow"', 0.52, 0.11, '#1c3a8a', 600), ('済 Done', 0.74, 0.17, '#a81a14', 800)]), turn=172)
    w.tube('brass', [(-W + 0.06, 0.16, -0.43), (W - 0.06, 0.16, -0.43)], 0.018, 14)
    for x in (-1.3, -0.65, 0.62, 1.3):
        w.tube('brass', [(x, 0.16, -0.43), (x, 0.16, -0.31)], 0.010, 10)


D = Till(fill, 501)
build, age = D.build, D.age
