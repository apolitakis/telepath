"""The trolley that takes memories from the chair to the shelf. 0.85 x 1.15 x 0.5 m. Front at -z. See memorybank.md."""
import numpy as np
import stall as m_
from bank import CREAM, INK, TEAL, jar
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z

EYES = [((-1.15, 1.5, -1.6), (0, 0.6, 0), 42), ((-0.35, 1.35, -0.85), (-0.02, 0.95, 0), 46), ((0.8, 0.85, -0.9), (0.05, 0.5, 0), 46)]
NAMES = [('八月の海', 'A sea in August'), ('母の声', "Mother's voice"), ('雪の朝', 'First snow'), ('駅の別れ', 'Platform 3'), ('犬', 'The dog'), ('試験', 'The exam'), ('花火', 'Fireworks'), ('何もない午後', 'An afternoon')]


def label(me, w, y, z, k):
    a, b = NAMES[k % len(NAMES)]
    me.sign(w, (0, y, z), 0.062, 0.034, words('#f0e8d0', [(a, 0.06, 0.48, INK, 800), (b, 0.60, 0.30, INK, 600)]), face='-z', rough=0.7, mat='plate#f0e8d0', thick=0.0005)


def fill(me, w):
    r = me.rng
    for s in (-1, 1):
        for z in (-0.19, 0.19):
            w.tube('bright', bend([(s * 0.36, 0.10, z), (s * 0.36, 0.90, z), (s * (0.36 + (0.06 if s > 0 else 0)), 0.98, z)], 0.04, 6), 0.0115, 14)
            with w.push(move(s * 0.36, 0.045, z) @ rot_y(float(r.uniform(-80, 80)))):
                w.box('steel', -0.018, 0.02, -0.012, 0.018, 0.058, 0.020, 0.004)
                with w.push(rot_z(90)):
                    w.lathe('rubber#3a3c40', m_.soft([(0.038, -0.010), (0.045, -0.006), (0.045, 0.006), (0.038, 0.010)], 1), 26); w.lathe('steel', [(0, -0.012), (0.018, -0.012), (0.018, 0.012), (0, 0.012)][::1], 20, crease=35)
    w.tube('bright', [(0.42, 0.98, -0.19), (0.42, 0.98, 0.19)], 0.0125, 14); w.tube('rubber#1c6a62', [(0.42, 0.98, -0.12), (0.42, 0.98, 0.12)], 0.0165, 16)
    # three decks with a lip, a rail around the upper one, holes cut for jars
    for y in (0.20, 0.52, 0.86):
        w.box('steel', -0.375, y, -0.205, 0.375, y + 0.010, 0.205, 0.003)
        for a, b, c, d in ((-0.375, -0.208, 0.375, -0.202), (-0.375, 0.202, 0.375, 0.208), (-0.378, -0.205, -0.372, 0.205), (0.372, -0.205, 0.378, 0.205)):
            w.box('steel', a, y, b, c, y + 0.032, d, 0.002)
    w.tube('bright', bend([(-0.36, 0.95, -0.20), (0.36, 0.95, -0.20), (0.36, 0.95, 0.20), (-0.36, 0.95, 0.20), (-0.36, 0.95, -0.20)], 0.02, 5), 0.005, 10)
    w.box('felt#1a2a2c', -0.35, 0.870, -0.18, 0.16, 0.886, 0.18, 0.004)
    # above: five jars in felt, one gone dark, a pair of gloves, a clipboard with what was taken
    for k, (x, z, lit, tone, h) in enumerate(((-0.29, -0.11, 1, '#ffa040', 0.17), (-0.155, -0.11, 1, '#ffc070', 0.15), (-0.02, -0.11, 0, '', 0.17), (-0.225, 0.05, 1, '#ff7a50', 0.19), (-0.085, 0.05, 1, '#ffa040', 0.16), (0.055, 0.06, 1, '#9ad8ff', 0.17))):
        with w.push(move(x, 0.884, z)):
            jar(w, h, 0.038, tone, bool(lit)); label(me, w, h * 0.45, -0.0415, k)
    with w.push(move(0.265, 0.874, -0.02) @ rot_y(9)):
        w.box('wood#8a5a30', -0.082, 0, -0.145, 0.082, 0.006, 0.145, 0.002); w.box('bright', -0.035, 0.006, 0.118, 0.035, 0.016, 0.142, 0.003)
        for k in range(4):
            w.box('paper#f0eee4', -0.074, 0.0062 + 0.0006 * k, -0.138 + 0.001 * k, 0.074, 0.0066 + 0.0006 * k, 0.120, 0.0)
        with w.push(move(0, 0.0092, -0.010) @ rot_x(90)):
            me.sign(w, (0, 0, 0), 0.146, 0.252, words('#f0eee4', [('採取票 Taken', 0.04, 0.085, INK, 800), ('1 八月の海  ¥30,000', 0.17, 0.052, INK, 600), ('2 母の声  取消 Kept', 0.26, 0.052, '#a81a14', 700), ('3 雪の朝  ¥12,000', 0.35, 0.052, INK, 600), ('4 駅の別れ  無料 Free', 0.44, 0.052, INK, 600), ('5 犬  返却 Returned', 0.53, 0.052, '#1a7a4a', 700), ('署名 Signed', 0.72, 0.050, INK, 600), ('_________', 0.80, 0.060, INK, 500)]), face='-z', rough=0.8, mat='plate#f0eee4', thick=0.0004)
        with w.push(move(0.05, 0.014, 0.04) @ rot_y(-30) @ rot_x(90)):
            w.lathe('dot#1a3c9a', [(0, -0.065), (0.003, -0.062), (0.0045, -0.05), (0.0045, 0.06), (0, 0.062)], 12)
    # the middle: a steel drawer box of empties, lids, a roll of labels
    with w.push(move(-0.14, 0.530, 0)):
        w.box('dot' + CREAM, -0.19, 0, -0.16, 0.19, 0.105, 0.16, 0.006); w.box('black', -0.176, 0.100, -0.146, 0.176, 0.1065, 0.146)
        for i in range(5):
            for j in range(4):
                with w.push(move(-0.14 + 0.070 * i, 0.055, -0.108 + 0.072 * j)):
                    if (i * 3 + j) % 7:
                        jar(w, 0.14, 0.029, '', False, 3)
        me.sign(w, (0, 0.050, -0.1605), 0.24, 0.060, words(TEAL, [('空 Empty', 0.14, 0.72, '#ffffff', 800)]), face='-z', rough=0.4, mat='plate' + TEAL, thick=0.0006)
    with w.push(move(0.20, 0.530, -0.06)):
        w.lathe('paper#f0e8d0', [(0.022, 0), (0.060, 0), (0.060, 0.040), (0.022, 0.040)], 40, crease=35); w.lathe('wood#a87a44', [(0.021, 0.041), (0.016, 0.041), (0.016, 0.0)], 24, crease=35)
    for k in range(6):
        with w.push(move(0.24 + 0.05 * np.cos(k * 1.9), 0.531 + 0.008 * (k > 3), 0.09 + 0.05 * np.sin(k * 1.9)) @ rot_z(float(r.uniform(-8, 8)))):
            w.lathe('brass', m_.soft([(0, 0), (0.030, 0), (0.031, 0.008), (0.014, 0.014), (0, 0.014)], 1), 22)
    # below: a canister of cold with a gauge, a folded cloth, a battery that hums
    with w.push(move(-0.17, 0.212, 0.0) @ rot_z(0)):
        with w.push(move(0, 0.095, 0) @ rot_z(90)):
            w.lathe('lacquer' + TEAL, m_.soft([(0, -0.17), (0.050, -0.17), (0.090, -0.135), (0.090, 0.115), (0.050, 0.15), (0.022, 0.155), (0.022, 0.175), (0, 0.175)], 2), 44)
            for y in (-0.09, 0.07):
                w.lathe('steel', [(0.0915, y), (0.0925, y + 0.001), (0.0925, y + 0.019), (0.0915, y + 0.020)], 44)
        for x in (-0.08, 0.08):
            w.box('rubber#1a1a1a', x - 0.012, 0, -0.07, x + 0.012, 0.03, 0.07, 0.004)
        me.sign(w, (0.0, 0.095, -0.0915), 0.13, 0.055, words(TEAL, [('冷 Cold −196°', 0.1, 0.5, '#ffffff', 800), ('触るな Hands off', 0.66, 0.26, '#ffe070', 700)]), face='-z', rough=0.3, mat='plate' + TEAL, thick=0.0005)
    with w.push(move(0.19, 0.212, 0.0)):
        w.box('dot#2a2c32', -0.11, 0, -0.13, 0.11, 0.15, 0.13, 0.010); w.tube('black', bend([(-0.07, 0.15, 0), (-0.07, 0.185, 0), (0.07, 0.185, 0), (0.07, 0.15, 0)], 0.02, 5), 0.007, 10)
        for k in range(5):
            me.light(w, (-0.05 + 0.025 * k, 0.11, -0.131), '#30ffb0' if k < 2 else '#0a3a2a', 0.006)
        w.tube('rubber#b82a20', bend([(0.06, 0.12, -0.125), (0.06, 0.12, -0.18), (0.16, 0.20, -0.19), (0.172, 0.50, -0.185), (0.172, 0.655, -0.185)], 0.04, 6), 0.0045, 8)


D = Court(fill, 601)
build, age = D.build, D.age
