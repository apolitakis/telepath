"""The orange and white chimney that New York puts over a leaking steam pipe. 1.3 x 2.5 x 1.1 m. Front at -z. See sidewalks.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z, sag

EYES = [((-2.2, 1.9, -3.0), (0, 1.2, 0), 46), ((0.2, 1.3, -1.9), (0, 0.7, -0.3), 50), ((1.9, 2.4, 1.7), (0, 1.3, 0), 46)]
ORANGE, WHITE = '#d8521c', '#dcd8cc'


def fill(me, w):
    r = me.rng
    # a plate over the hole, its foot of sheet steel with sandbags on it
    w.lathe('rust', [(0, 0), (0.43, 0), (0.43, 0.012), (0.24, 0.016)], 56, crease=35)
    for k in range(10):
        a = k * np.pi / 5; w.box('rust', 0.385 * np.cos(a) - 0.012, 0.010, 0.385 * np.sin(a) - 0.012, 0.385 * np.cos(a) + 0.012, 0.022, 0.385 * np.sin(a) + 0.012, 0.003)
    w.lathe('paint' + ORANGE, m_.soft([(0.330, 0.012), (0.325, 0.05), (0.215, 0.26), (0.205, 0.30)], 2), 56, crease=70)
    # the pipe in rings, orange and white, one dented, each with a seam
    rings = [(0.30, 0.66, ORANGE), (0.66, 1.00, WHITE), (1.00, 1.34, ORANGE), (1.34, 1.68, WHITE), (1.68, 2.02, ORANGE), (2.02, 2.34, WHITE)]
    for k, (y0, y1, tone) in enumerate(rings):
        def dent(p, u, t, k=k):
            a = u * 2 * np.pi; q = 0.205 - (0.030 * np.exp(-((u - 0.70) / 0.05) ** 2 - ((t - 0.5) / 0.22) ** 2) if k == 1 else 0)
            return np.stack([q * np.cos(a), y0 + (y1 - y0) * t, q * np.sin(a)], 1)
        w.grid('paint' + tone, (0, 0, 0), (0, 1, 0), (1, 0, 0), 10 if k == 1 else 1, 72, bend=lambda p, u, t, f=dent: f(p, t, u)) if False else w.grid('paint' + tone, (0, 0, 0), (-1, 0, 0), (0, 1, 0), 72, 12 if k == 1 else 1, bend=lambda p, u, t, f=dent: f(p, 1 - u, t))
        w.lathe('steel', [(0.2052, y1 - 0.014), (0.212, y1 - 0.011), (0.212, y1 + 0.011), (0.2052, y1 + 0.014)], 56, crease=35)
        for j in range(6):
            a = 1.1 + 0.9 * k; y = y0 + 0.05 + (y1 - y0 - 0.1) * j / 5; ball(w, 'steel', 0.006, (0.205 * np.cos(a), y, 0.205 * np.sin(a)), 8)
    w.lathe('paint' + WHITE, [(0.206, 2.34), (0.212, 2.345), (0.212, 2.36), (0.200, 2.36), (0.198, 2.0)], 56, crease=40); w.lathe('black', [(0.198, 2.05), (0, 2.05)], 40)
    # who owns it, and what it says about what comes out
    me.sign(w, (0, 1.17, -0.2085), 0.20, 0.155, words('#f0c81c', [('高温蒸気', 0.08, 0.32, '#16171a', 800), ('HOT STEAM', 0.44, 0.22, '#16171a', 800), ('夢を含む May contain dreams', 0.74, 0.12, '#a81a14', 700)]), face='-z', rough=0.4, mat='plate#f0c81c', thick=0.002)
    me.sign(w, (0, 0.83, -0.2085), 0.16, 0.055, words(WHITE, [('都市蒸気局 CITY STEAM', 0.1, 0.40, '#1c3a6a', 800), ('№ 0417', 0.58, 0.32, '#1c3a6a', 700)]), face='-z', rough=0.4, mat='plate' + WHITE, thick=0.002)
    # a fence of two boards with stripes, a lamp on it that blinks
    for s in (-1, 1):
        w.beam('galv', (s * 0.56, 0.0, -0.62), (s * 0.56, 1.02, -0.40), 0.035, 0.035, 0.002, up=(0, 0, 1)); w.beam('galv', (s * 0.56, 0.0, -0.18), (s * 0.56, 1.00, -0.395), 0.035, 0.035, 0.002, up=(0, 0, 1))
        w.beam('galv', (s * 0.56, 0.30, -0.555), (s * 0.56, 0.30, -0.245), 0.012, 0.025, 0.001)
    for y0, y1, z in ((0.74, 0.94, -0.4555), (0.36, 0.56, -0.537)):
        with w.push(move(0, y0, z) @ rot_x(12.2)):
            w.box('plaster' + WHITE, -0.63, 0, -0.022, 0.63, y1 - y0, 0.0, 0.004)
            for k in range(7):
                x = -0.60 + 0.18 * k
                w.quad('paint' + ORANGE, (x + 0.10, 0.004, -0.0226), (x, 0.004, -0.0226), (x + 0.08 if x + 0.18 < 0.62 else x + 0.06, y1 - y0 - 0.004, -0.0226), (min(x + 0.18, 0.622), y1 - y0 - 0.004, -0.0226))
    with w.push(move(0.47, 0.935, -0.42)):
        w.box('dot#e8b020', -0.055, 0, -0.035, 0.055, 0.075, 0.035, 0.008)
        with w.push(move(0, 0.135, -0.026) @ rot_x(-90)):
            w.lathe('lens#ff8a14', m_.soft([(0, -0.022), (0.060, -0.018), (0.066, -0.006), (0.066, 0.046), (0.060, 0.058), (0, 0.062)], 1), 36, crease=60)
        me.light(w, (0.0, 0.135, -0.092), '#ffa030', 0.018)
    # bags of sand on the fence's feet
    for x, z, a in ((-0.55, -0.55, 12), (0.55, -0.24, -20), (-0.52, -0.22, 80)):
        with w.push(move(x, 0.05, z) @ rot_y(a)):
            ball(w, 'cloth#8a8068', 0.16, (0, 0, 0), 26, (0.78, 0.36, 1.35)); w.tube('cloth#8a8068', [(0, 0.0, 0.20), (0.01, 0.012, 0.255)], 0.022, 10)


D = Court(fill, 554)
build, age = D.build, D.age
