"""Steps on wheels for shelves too high: four treads, a rail, files that somebody left on them and a flask. 0.75 x 2.0 x 1.2 m. You climb toward +z. Front at -z. See registry.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z
from registry import INK, PALE, carton, castor, folder, plate

EYES = [((-1.5, 1.7, -2.2), (0, 0.80, 0), 48), ((-0.45, 1.75, -1.0), (0, 1.02, 0.25), 48), ((1.3, 1.0, -1.1), (0, 0.5, 0), 48)]


def fill(me, w):
    tone = 'paint#9a3a24'
    tops = [0.28, 0.54, 0.80, 1.06]; zs = [-0.42, -0.17, 0.08, 0.36]
    for s in (-1, 1):
        # a side of pipe: a stringer, a back leg, a foot rail, a handrail that turns over the top
        w.tube(tone, [(s * 0.31, 0.10, -0.56), (s * 0.31, 1.04, 0.24)], 0.016, 14); w.tube(tone, [(s * 0.31, 0.10, 0.52), (s * 0.31, 1.06, 0.50)], 0.016, 14); w.tube(tone, [(s * 0.31, 0.12, -0.56), (s * 0.31, 0.12, 0.52)], 0.016, 14)
        w.tube('bright', bend([(s * 0.335, 0.34, -0.42), (s * 0.335, 1.02, -0.42), (s * 0.335, 1.94, 0.22), (s * 0.335, 1.94, 0.52), (s * 0.335, 1.04, 0.52)], 0.12, 8), 0.0135, 14)
        w.tube(tone, [(s * 0.31, 0.55, 0.51), (s * 0.31, 0.12, -0.02)], 0.011, 10)
        for z in (-0.50, 0.46):
            with w.push(move(s * 0.31, 0, z) @ rot_y(25 * s + 30 * (z > 0))):
                castor(w, 0.048)
        for y, z in ((0.34, -0.42), (1.04, 0.52)):
            w.tube('steel', [(s * 0.30, y, z), (s * 0.352, y, z)], 0.007, 8)
    w.tube('bright', [(-0.335, 1.94, 0.52), (0.335, 1.94, 0.52)], 0.0135, 14); w.tube(tone, [(-0.31, 0.12, 0.52), (0.31, 0.12, 0.52)], 0.016, 14); w.tube(tone, [(-0.31, 1.42, 0.52), (0.31, 1.42, 0.52)], 0.010, 10)
    for k, (y, z) in enumerate(zip(tops, zs)):
        d = 0.13 if k < 3 else 0.17
        w.box(tone, -0.30, y - 0.030, z - d, 0.30, y - 0.004, z + d, 0.004); w.box('rubber#202226', -0.285, y - 0.005, z - d + 0.012, 0.285, y + 0.001, z + d - 0.010, 0.001)
        for i in range(11):
            w.box('rubber#2c2e34', -0.28, y, z - d + 0.020 + i * (2 * d - 0.045) / 11, 0.28, y + 0.003, z - d + 0.030 + i * (2 * d - 0.045) / 11, 0)
        w.box('paint#d8a820', -0.30, y - 0.028, z - d - 0.003, 0.30, y + 0.003, z - d + 0.010, 0.002)
    # the brake you step on, a plate with a rule
    w.box('steel', -0.09, 0.085, -0.60, 0.09, 0.10, -0.545, 0.003); w.box('rubber#a81a14', -0.08, 0.099, -0.62, 0.08, 0.110, -0.565, 0.004)
    plate(me, w, (0, 0.91, -0.053), 0.50, 0.15, [('踏み台に登る前に、理由を思い出すこと', 0.16, 0.26, INK, 800), ('Before climbing, recall what for', 0.56, 0.24, INK, 700)], '#e8c43a', line=INK); w.box(tone, -0.27, 0.825, -0.0515, 0.27, 0.99, -0.044, 0.003)
    # left on the treads: files that lean, a box of film, a flask with its cup, one glove, a torch that still burns
    y, z = tops[3] + 0.002, zs[3]
    for k, (x, tn, lean) in enumerate(((0.235, '#4a2a24', 0), (0.170, '#24443a', 0), (0.105, '#2a3a5a', 0), (0.035, '#6a5a2a', 9))):
        with w.push(move(x, y, z - 0.10) @ rot_z(lean)):
            folder(w, 0.058, 0.30, 0.24, tn)
    with w.push(move(-0.17, y, z + 0.04)):
        w.lathe('paint#2a6a5a', m_.soft([(0, 0), (0.044, 0), (0.045, 0.20), (0.030, 0.232), (0.027, 0.236)], 1), 32); w.lathe('steel', [(0.0455, 0.02), (0.0463, 0.022), (0.0463, 0.034), (0.0455, 0.036)], 32); w.lathe('steel', m_.soft([(0.029, 0.232), (0.029, 0.262), (0, 0.265)], 1), 26)
        w.tube('black', bend([(0.045, 0.17, 0), (0.078, 0.165, 0), (0.078, 0.06, 0), (0.045, 0.055, 0)], 0.022, 5), 0.0055, 9)
    with w.push(move(-0.245, y, z - 0.08)):
        w.lathe('steel', m_.soft([(0, 0), (0.030, 0), (0.037, 0.050), (0.034, 0.050), (0.028, 0.006)], 1), 28, crease=40); w.lathe('glaze#6a7a1c', [(0.033, 0.038), (0, 0.038)], 24)
    with w.push(move(0.04, tops[2] + 0.002, zs[2] - 0.01) @ rot_y(8)):
        carton(me, w, 0.34, 0.15, 0.19, ('未整理', 'Unsorted'))
        for k in range(3):
            with w.push(move(-0.09 + 0.05 * k, 0.152 + 0.016 * k, 0.01) @ rot_z(2 * k)):
                w.lathe('steel', m_.soft([(0, 0), (0.078, 0), (0.078, 0.015), (0, 0.015)], 1), 36); w.lathe('paper#e8dcc0', [(0.050, 0.0152), (0, 0.0156)], 24)
    with w.push(move(-0.17, tops[1] + 0.022, zs[1] - 0.02) @ rot_y(62)):
        with w.push(rot_z(90)):
            w.lathe('dot#1c1e24', m_.soft([(0, -0.085), (0.016, -0.085), (0.016, 0.045), (0.024, 0.062), (0.024, 0.085), (0.021, 0.085)], 1), 24); w.lathe('lens#fff0c8', [(0.021, 0.080), (0, 0.082)], 20)
    me.lamps.append(np.array([-0.25, tops[1] + 0.05, zs[1] - 0.20]))
    with w.push(move(0.13, tops[0] + 0.006, zs[0]) @ rot_y(-35)):
        w.box('cloth#d8d4c8', -0.045, 0, -0.050, 0.045, 0.014, 0.060, 0.007)
        for k in range(4):
            w.box('cloth#d8d4c8', -0.044 + 0.0225 * k, 0.001, -0.125 + 0.010 * abs(k - 1.6), -0.0235 + 0.0225 * k, 0.014, -0.040, 0.006)
        w.box('cloth#4a5a9a', -0.046, 0, 0.055, 0.046, 0.016, 0.072, 0.004)


D = Court(fill, 757)
build, age = D.build, D.age
