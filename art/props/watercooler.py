"""A water cooler, with cups and a small ecology around it. 0.5 x 1.45 x 0.5 m. Front at -z. See memorybank.md."""
import numpy as np
import stall as m_
from bank import INK, TEAL
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z

EYES = [((-1.0, 1.55, -1.7), (0, 0.72, 0), 42), ((-0.3, 1.25, -0.85), (0.02, 0.95, 0), 46), ((0.9, 0.9, -0.8), (0.05, 0.55, 0), 46)]
BODY = '#e4e4de'


def fill(me, w):
    r = me.rng
    w.box('black', -0.145, 0, -0.14, 0.145, 0.03, 0.15); w.box('dot' + BODY, -0.16, 0.025, -0.16, 0.16, 0.98, 0.16, 0.022)
    # the alcove with two taps, a grid under them, a drop that hangs
    w.box('black', -0.125, 0.66, -0.164, 0.125, 0.87, -0.150, 0.008); w.box('dot#c8c8c2', -0.115, 0.67, -0.1655, 0.115, 0.86, -0.158, 0.004)
    w.box('dot#8a8e90', -0.13, 0.635, -0.235, 0.13, 0.662, -0.150, 0.006)
    for k in range(9):
        w.box('black', -0.112 + 0.026 * k, 0.6615, -0.225, -0.100 + 0.026 * k, 0.6635, -0.165)
    for s, tone, a, b in ((-1, '#c83020', '温', 'Hot'), (1, '#2a70c0', '冷', 'Cold')):
        with w.push(move(s * 0.055, 0.795, -0.162)):
            w.beam('dot' + BODY, (0, 0, 0), (0, 0, -0.045), 0.026, 0.026, 0.005); w.tube('dot' + BODY, [(0, 0.004, -0.040), (0, -0.040, -0.040)], 0.010, 14); w.box('dot' + tone, -0.014, 0.010, -0.062, 0.014, 0.020, -0.012, 0.004); w.tube('dot' + tone, [(0, 0.012, -0.055), (0, -0.012, -0.066)], 0.006, 10)
        me.sign(w, (s * 0.055, 0.838, -0.1660), 0.058, 0.026, words('#c8c8c2', [(a + ' ' + b, 0.12, 0.76, tone, 800)]), face='-z', rough=0.5, mat='plate#c8c8c2', thick=0.0004)
    ball(w, 'glaze#bcd8e8', 0.0045, (0.055, 0.744, -0.202), 10, (0.8, 1.3, 0.8))
    me.light(w, (-0.055, 0.905, -0.161), '#ff5030', 0.005); me.light(w, (0.055, 0.905, -0.161), '#30ff90', 0.005)
    me.sign(w, (0, 0.945, -0.1605), 0.20, 0.036, words(BODY, [('お水 Water', 0.1, 0.8, '#2a70c0', 800)]), face='-z', rough=0.5, mat='plate' + BODY, thick=0.0004)
    # a low door, a note on it
    w.box('dot' + BODY, -0.140, 0.06, -0.166, 0.140, 0.60, -0.158, 0.006); w.box('black', -0.05, 0.575, -0.1675, 0.05, 0.590, -0.164, 0.002)
    with w.push(move(0.01, 0.40, -0.1664) @ rot_z(-3)):
        me.sign(w, (0, 0, 0), 0.20, 0.27, words('#f0e8d0', [('噂話は', 0.07, 0.17, INK, 800), ('3分まで', 0.26, 0.17, INK, 800), ('Gossip: 3 minutes.', 0.52, 0.092, INK, 700), ('Then please forget', 0.65, 0.092, INK, 700), ('what you heard.', 0.77, 0.092, INK, 700), ('総務 Office', 0.90, 0.060, '#a81a14', 700)]), face='-z', rough=0.75, mat='plate#f0e8d0', thick=0.0005)
        for x in (-0.085, 0.085):
            w.box('paper#d8d0a0', x - 0.018, 0.122, -0.0012, x + 0.018, 0.140, -0.0006)
    # the bottle: ribs, a neck that sits in a collar, water to two thirds, air on top
    with w.push(move(0, 0.98, 0)):
        w.lathe('dot#c8c8c2', m_.soft([(0.125, 0), (0.118, 0.022), (0.075, 0.030)], 1), 48); prof = [(0.045, 0.02), (0.060, 0.045), (0.128, 0.080)]
        for k in range(4):
            y = 0.095 + 0.070 * k; prof += [(0.134, y), (0.134, y + 0.046), (0.128, y + 0.054), (0.128, y + 0.060)]
        prof += [(0.134, 0.380), (0.120, 0.405), (0.06, 0.412), (0, 0.406)]
        w.lathe('glaze#3a78a8', m_.soft(prof, 2), 64, crease=70)
        w.lathe('glaze#8ac0e0', [(0.1352, 0.262), (0.1352, 0.266)], 64)
        for k in range(14):
            a = r.uniform(0, 6.28); ball(w, 'glaze#a8d8f0', float(r.uniform(0.003, 0.008)), (0.1335 * np.cos(a), float(r.uniform(0.11, 0.25)), 0.1335 * np.sin(a)), 8, (0.6, 1, 0.6))
        a0 = -np.pi / 2
        def label(p, u, t):
            a = a0 + (0.5 - u) * 1.25; return np.stack([0.1362 * np.cos(a), 0.118 + 0.125 * t, 0.1362 * np.sin(a)], 1)
        w.grid('dot#f4f4f0', (0, 0, 0), (1, 0, 0), (0, 1, 0), 16, 2, bend=label)
        me.sign(w, (0, 0.180, -0.1368), 0.085, 0.085, words('#f4f4f0', [('レテ', 0.05, 0.50, '#1c5aa0', 800), ('Lethe', 0.62, 0.30, '#1c5aa0', 700)]), face='-z', rough=0.4, mat='plate#f4f4f0', thick=0.0004)
    # paper cups in a tube at the side, a small bin, and the cups that missed it
    with w.push(move(-0.195, 0.72, -0.03)):
        w.lathe('glaze#8a9498', [(0.036, 0.02), (0.036, 0.36)], 30); w.lathe('dot#c8c8c2', m_.soft([(0.040, 0.35), (0.040, 0.375), (0, 0.38)], 1), 30); w.box('steel', 0.0, 0.10, -0.012, 0.04, 0.13, 0.012, 0.002)
        for k in range(5):
            w.lathe('paper#f0eee6', [(0.022, -0.055 + 0.016 * k), (0.033, 0.012 + 0.016 * k)], 28)
        w.lathe('paper#f0eee6', [(0.0335, 0.012), (0.0345, 0.015), (0.0335, 0.017)], 28); w.lathe('paper#e0ded6', [(0.0, -0.055), (0.022, -0.055)][::-1], 28)
    with w.push(move(0.29, 0, -0.02)):
        w.lathe('dot#3a3e44', m_.soft([(0, 0), (0.085, 0), (0.105, 0.28), (0.108, 0.285), (0.102, 0.285), (0.082, 0.01), (0, 0.008)], 1), 40, crease=45)
        for k in range(9):
            a = k * 2.4
            with w.push(move(0.045 * np.cos(a), 0.10 + 0.022 * k, 0.045 * np.sin(a)) @ rot_x(float(r.uniform(-150, 150))) @ rot_z(float(r.uniform(-90, 90)))):
                w.lathe('paper#f0eee6', [(0.022, 0), (0.033, 0.07), (0.0345, 0.071), (0.032, 0.070), (0.021, 0.002), (0, 0.002)], 22, crease=45)
    for x, z, q in ((0.17, -0.28, 40), (0.36, -0.24, 160), (0.05, -0.33, 250)):
        with w.push(move(x, 0.029, z) @ rot_y(q) @ rot_z(97)):
            w.lathe('paper#f0eee6', [(0, 0), (0.022, 0), (0.033, 0.07), (0.0345, 0.071), (0.032, 0.070), (0.021, 0.002), (0, 0.002)], 24, crease=45)


D = Court(fill, 593)
build, age = D.build, D.age
