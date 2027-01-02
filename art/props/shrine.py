"""A shrine for whoever digs below the city, small enough for a corner of the skywalk. 1.1 x 1.95 x 0.9 m. Front at -z. See skywalk.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z

EYES = [((-1.1, 1.6, -2.1), (0, 0.95, 0), 46), ((0.2, 1.35, -1.15), (0, 1.0, 0), 48), ((1.6, 1.9, -0.9), (0, 1.15, 0), 44)]
RED, STONE, WOOD, COPPER = '#b02a18', '#6a6c6a', '#6a4428', '#4a7a6a'


def mole(w, side):
    """Of stone, with a bib."""
    c = 'plaster#7a7c78'
    ball(w, c, 0.070, (0, 0.085, 0), 26, (0.92, 1.25, 1.0)); ball(w, c, 0.056, (0, 0.190, -0.018), 26, (1, 0.95, 1.05)); ball(w, c, 0.026, (0, 0.180, -0.070), 18, (0.9, 0.8, 1.2)); ball(w, c, 0.011, (0, 0.184, -0.101), 12)
    for s in (-1, 1):
        ball(w, c, 0.014, (s * 0.040, 0.232, 0.0), 12); ball(w, 'dot#1a1a18', 0.0055, (s * 0.024, 0.206, -0.065), 10)
        with w.push(move(s * 0.055, 0.075, -0.055) @ rot_z(s * 12)):
            ball(w, c, 0.030, (0, 0, 0), 16, (0.9, 1.2, 0.6))
        ball(w, c, 0.030, (s * 0.042, 0.014, -0.050), 14, (0.9, 0.5, 1.4))
    w.lathe('plaster' + STONE, [(0.095, -0.035), (0.095, 0.0), (0.085, 0.006), (0, 0.006)], 6, crease=20)
    def bib(p, s, t):
        a = (s - 0.5) * 2.3; rr = 0.052 + 0.040 * t
        return np.stack([rr * np.sin(a), 0.155 - 0.075 * t * (1 - 0.35 * np.abs(s - 0.5) * 2), -rr * np.cos(a) - 0.012 * t], 1)
    w.grid('cloth' + RED, (1, 0, 0), (0, 0, 0), (1, 1, 0), 24, 10, bend=bib); w.twin('cloth' + RED, 0.002)


def fill(me, w):
    r = me.rng
    for k, (a, b, y0, y1) in enumerate(((0.55, 0.45, 0, 0.14), (0.48, 0.38, 0.14, 0.27), (0.40, 0.32, 0.27, 0.62))):
        w.box('plaster' + STONE, -a, y0, -b, a, y1, b * 0.9, 0.014)
    me.sign(w, (0, 0.46, -0.3205), 0.40, 0.16, words('#55574f', [('地下の神様', 0.10, 0.44, '#d8d4c4', 800), ('To those who dig below', 0.62, 0.22, '#d8d4c4', 600)]), face='-z', rough=0.9, mat='plate#55574f')
    # the house: floor, posts, walls of boards, doors of lattice, a light inside
    w.box('wood' + WOOD, -0.33, 0.62, -0.26, 0.33, 0.66, 0.24, 0.004)
    for x in (-0.25, 0.25):
        for z in (-0.17, 0.17):
            w.box('lacquer' + RED, x - 0.018, 0.66, z - 0.018, x + 0.018, 1.13, z + 0.018, 0.003)
    for s in (-1, 1):
        for k in range(4):
            w.box('wood' + WOOD, s * 0.248 - 0.006, 0.665 + k * 0.115, -0.15, s * 0.248 + 0.006, 0.775 + k * 0.115, 0.15, 0.002)
    w.box('wood' + WOOD, -0.235, 0.66, 0.160, 0.235, 1.13, 0.172, 0.002)
    w.box('lens#ffb060', -0.230, 0.68, -0.135, 0.230, 1.10, -0.130)
    for s in (-1, 1):
        for a, b, c, d in ((0.008, 0.67, 0.232, 0.70), (0.008, 1.085, 0.232, 1.115), (0.008, 0.70, 0.032, 1.085), (0.208, 0.70, 0.232, 1.085)):
            w.box('wood#3a2214', min(s * a, s * c), b, -0.172, max(s * a, s * c), d, -0.155, 0.002)
        for k in range(5):
            x = s * (0.058 + 0.030 * k); w.box('wood#3a2214', x - 0.0035, 0.70, -0.166, x + 0.0035, 1.085, -0.158)
        for k in range(7):
            y = 0.75 + 0.048 * k; w.box('wood#3a2214', min(s * 0.032, s * 0.208), y - 0.0035, -0.168, max(s * 0.032, s * 0.208), y + 0.0035, -0.160)
        ball(w, 'brass', 0.010, (s * 0.024, 0.90, -0.176), 12)
    for z in (-0.175, 0.175):
        w.box('lacquer' + RED, -0.31, 1.115, z - 0.016, 0.31, 1.150, z + 0.016, 0.003)
    me.lamps.append(np.array([0, 0.95, -0.22]))
    # the roof: two curved sheets of copper gone green, a ridge, crossed horns
    for s in (-1, 1):
        def sheet(p, u, t, s=s):
            x = (u - 0.5) * 0.98; out = 0.005 + 0.44 * t; y = 1.475 - 0.44 * t ** 0.62 * 0.76 + 0.030 * (np.abs(x) / 0.49) ** 3
            return np.stack([x, y, s * out], 1)
        a = dict(nu=36, nv=18, bend=sheet)
        if s < 0:
            w.grid('lacquer#4a7b6a', (1, 0, 0), (0, 0, 0), (1, 1, 0), **a)
        else:
            w.grid('lacquer#4a7b6a', (0, 0, 0), (1, 0, 0), (0, 1, 0), **a)
        for k in range(15):
            x = -0.455 + 0.065 * k
            w.tube('lacquer' + COPPER, [(x, 1.478 - 0.44 * t ** 0.62 * 0.76 + 0.030 * (abs(x) / 0.49) ** 3, s * (0.005 + 0.44 * t)) for t in np.linspace(0, 1, 12)], 0.007, 7)
    w.twin('lacquer#4a7b6a', 0.016)
    for s in (-1, 1):
        with w.push(rot_y(-90)):
            w.extrude('wood' + WOOD, [(-0.19, 1.13), (0.19, 1.13), (0.10, 1.27), (0.0, 1.45), (-0.10, 1.27)], -s * 0.245 - 0.006, -s * 0.245 + 0.006, 0.001)
    w.tube('wood#3a2214', [(-0.50, 1.505, 0), (-0.25, 1.487, 0), (0.25, 1.487, 0), (0.50, 1.505, 0)], 0.030, 14)
    for s in (-1, 1):
        for a in (-1, 1):
            w.beam('wood#3a2214', (s * 0.43, 1.42, a * 0.07), (s * 0.43, 1.70, -a * 0.12), 0.018, 0.030, 0.003)
    for x in (-0.18, 0, 0.18):
        with w.push(move(x - 0.05, 1.525, 0) @ rot_z(-90)):
            w.lathe('wood#3a2214', [(0, 0), (0.016, 0.004), (0.020, 0.05), (0.016, 0.096), (0, 0.10)], 16, crease=50)
    # a rope of straw with paper lightning, a bell with its cord
    q = np.linspace(-1, 1, 40)
    w.tube('rope#c8a868', [(0.27 * u, 1.075 - 0.05 * (1 - u * u), -0.205) for u in q], 0.019, 14, taper=list(0.45 + 0.55 * (1 - q ** 2)))
    for k, x in enumerate((-0.17, -0.06, 0.06, 0.17)):
        with w.push(move(x, 1.035 - 0.05 * (1 - (x / 0.27) ** 2) + 0.02, -0.222)):
            for j in range(4):
                w.box('dot#f4f2ec', -0.016 + 0.014 * (j % 2) - 0.006, -0.030 * (j + 1), -0.001 * j, 0.016 + 0.014 * (j % 2) - 0.006, -0.030 * j, -0.001 * j + 0.0008)
    ball(w, 'brass', 0.036, (0, 1.10, -0.255), 24); w.tube('brass', [(0.0365 * np.cos(a), 1.10, -0.255 + 0.0365 * np.sin(a)) for a in np.linspace(0, 6.28, 28, endpoint=False)], 0.003, 6, closed=True)
    w.tube('rope' + RED, [(0, 1.07, -0.255), (0.004, 0.95, -0.262), (-0.004, 0.80, -0.258), (0, 0.72, -0.262)], 0.010, 12); w.tube('rope#f0ece0', [(0, 1.065, -0.247), (0.004, 0.95, -0.254), (-0.004, 0.80, -0.250), (0, 0.735, -0.254)], 0.007, 10)
    # two moles on watch, a box for coins, cups, cans of coffee, a radish, a candle
    for s in (-1, 1):
        with w.push(move(s * 0.44, 0.305, -0.26) @ rot_y(s * 10)):
            mole(w, s)
        with w.push(move(s * 0.435, 0.0, -0.26)):
            w.box('plaster' + STONE, -0.085, 0.13, -0.085, 0.085, 0.272, 0.085, 0.010)
    with w.push(move(0, 0.14, -0.415)):
        w.box('wood#4a2c18', -0.16, 0, -0.065, 0.16, 0.13, 0.03, 0.004)
        for k in range(9):
            w.beam('wood#4a2c18', (-0.140 + 0.035 * k, 0.126, -0.060), (-0.140 + 0.035 * k, 0.126, 0.025), 0.012, 0.012)
        me.sign(w, (0, 0.062, -0.065), 0.16, 0.070, words('#4a2c18', [('奉納 Offerings', 0.22, 0.52, '#e8d8a8', 800)]), face='-z', rough=0.8, mat='plate#4a2c18')
    for k, (x, tone, h) in enumerate(((-0.26, '#5a3018', 0.088), (0.23, '#c8281c', 0.118), (0.30, '#5a3018', 0.088))):
        with w.push(move(x, 0.27, -0.345) @ rot_y(40 * k)):
            w.lathe('dot' + tone, [(0.022, 0), (0.026, 0.004), (0.026, h - 0.008), (0.021, h)], 20, crease=40); w.lathe('bright', [(0.021, h), (0, h - 0.002)], 18); w.lathe('dot#e8e2d0', [(0.0263, h * 0.3), (0.0263, h * 0.6)], 20)
    for s in (-1, 1):
        with w.push(move(s * 0.29, 0.66, -0.215)):
            w.lathe('glaze#f4f2ec', m_.soft([(0.020, 0), (0.026, 0.02), (0.024, 0.055), (0.009, 0.075), (0.010, 0.095)], 1), 22, crease=60)
            for k in range(9):
                a = k * 2.4; w.tube('green#2a5a2a', [(0, 0.09, 0), (0.03 * np.cos(a), 0.14 + 0.01 * k, 0.03 * np.sin(a)), (0.055 * np.cos(a), 0.165 + 0.012 * k, 0.055 * np.sin(a))], 0.0018, 5)
                for j in range(3):
                    f = 0.55 + 0.22 * j; ball(w, 'green#2a6a34', 0.015, (0.055 * f * np.cos(a), 0.095 + (0.07 + 0.012 * k) * f, 0.055 * f * np.sin(a)), 7, (1, 0.25, 0.7))
    with w.push(move(0.085, 0.66, -0.215)):
        w.lathe('glaze#f4f2ec', [(0.024, 0), (0.026, 0.008), (0, 0.006)], 20, crease=40); w.lathe('dot#f0e8d8', [(0.011, 0.006), (0.0105, 0.045), (0, 0.046)], 16, crease=40); ball(w, 'lens#ffb050', 0.0065, (0, 0.060, 0), 12, (0.8, 1.9, 0.8))
    with w.push(move(-0.09, 0.66, -0.225)):
        for k in range(5):
            x, y = ((-0.018, 0), (0.018, 0), (0, 0.022), (-0.045, 0), (0.0, 0))[k]
            ball(w, 'dot#f4f0e4', 0.017, (x, 0.014 + y, -0.01 * (k // 3)), 12)


D = Court(fill, 526)
build, age = D.build, D.age
