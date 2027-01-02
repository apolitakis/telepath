"""The monument in the Registry's hall: the first memory anybody kept, a hundred times its size, on a plinth with steps and a plaque. 2.2 x 4.6 x 2.2 m, round. Front at -z. See registry.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z
from registry import BLUE, INK, PALE, plate

EYES = [((-2.9, 1.7, -4.6), (0, 2.15, 0), 50), ((-0.7, 1.6, -2.4), (0, 1.05, -0.4), 46), ((1.3, 2.5, -2.6), (0, 2.9, 0), 46)]


def fill(me, w):
    r = me.rng
    # two steps and a drum of pale stone with eight faces, a seam of blue light under each lip
    def drum(mat, R, y0, y1, bevel=0.02, n=8):
        a = np.arange(n) * 2 * np.pi / n + np.pi / n
        with w.push(rot_x(-90)):
            w.extrude(mat, [(R * np.cos(q), R * np.sin(q)) for q in a], y0, y1, bevel)
    drum('plaster#8f8e8a', 1.10, 0, 0.14); drum('plaster#8f8e8a', 0.92, 0.14, 0.28); drum('lens' + BLUE, 0.926, 0.258, 0.270, 0.001); drum('plaster#b9b8b2', 0.78, 0.28, 1.16); drum('bright', 0.80, 1.16, 1.20, 0.004)
    # a base of brass as a clock's, with rivets, a valve, a ring of names
    w.lathe('brass', m_.soft([(0.66, 1.20), (0.70, 1.22), (0.70, 1.34), (0.62, 1.40), (0.58, 1.52), (0.60, 1.56)], 2), 96); w.lathe('brass', [(0.72, 1.235), (0.735, 1.245), (0.735, 1.315), (0.72, 1.325)], 96, crease=35)
    for k in range(24):
        a = k * np.pi / 12
        with w.push(rot_y(np.degrees(a)) @ move(0, 1.28, -0.735) @ rot_x(-90)):
            w.lathe('brass', m_.soft([(0.016, 0), (0.015, 0.008), (0, 0.011)], 1), 14)
    w.lathe('black', [(0.60, 1.54), (0.60, 1.575), (0, 1.575)], 64, crease=35)
    # the wire: one long turn after another, thicker where it was warmest, and its cold end that broke
    t = np.linspace(0, 1, 420); turns = 9
    R = 0.34 + 0.055 * np.sin(t * 9.0)
    path = [(R[i] * np.cos(q * turns * 6.283), 1.66 + 2.02 * q, R[i] * np.sin(q * turns * 6.283)) for i, q in enumerate(t)]
    w.tube('lens#ffa040', path, 0.030, 14)
    w.tube('brass', bend([(0, 1.57, 0), (0, 1.64, 0), (path[0][0], path[0][1] - 0.02, path[0][2])], 0.05, 6), 0.022, 12); w.tube('glaze#3a2c22', bend([path[-1], (0.10, 3.75, 0.05), (0, 3.86, 0)], 0.05, 6), 0.026, 12)
    w.tube('brass', [(0, 1.57, 0), (0, 3.90, 0)], 0.012, 12)
    for y in np.linspace(1.85, 3.60, 6):
        w.lathe('glaze#e8e2d0', m_.soft([(0.012, y - 0.02), (0.045, y - 0.012), (0.045, y + 0.012), (0.012, y + 0.02)], 1), 24)
    for y in (1.95, 2.65, 3.35):
        me.lamps.append(np.array([0, y, 0]))
    # eight staves with collars, and two hoops that hold them
    for k in range(8):
        a = k * np.pi / 4 + np.pi / 8
        x, z = 0.565 * np.cos(a), 0.565 * np.sin(a); w.tube('brass', [(x, 1.52, z), (x, 3.84, z)], 0.020, 14)
        for y in (1.60, 2.66, 3.76):
            with w.push(move(x, y, z)):
                w.lathe('brass', m_.soft([(0.020, -0.03), (0.032, -0.022), (0.032, 0.022), (0.020, 0.03)], 1), 18)
    for y in (2.66,):
        w.lathe('brass', [(0.552, y - 0.016), (0.580, y - 0.016), (0.580, y + 0.016), (0.552, y + 0.016), (0.552, y - 0.016)], 96, crease=35)
    # its lid: a dome in steps, and the handle that somebody carried it by
    w.lathe('brass', m_.soft([(0.50, 3.80), (0.66, 3.82), (0.70, 3.86), (0.70, 3.98), (0.60, 4.04), (0.44, 4.16), (0.24, 4.24), (0, 4.26)], 2), 96); w.lathe('black', [(0, 3.805), (0.52, 3.805)], 64)
    w.tube('brass', bend([(-0.30, 4.16, 0), (-0.30, 4.50, 0), (0.30, 4.50, 0), (0.30, 4.16, 0)], 0.18, 10), 0.032, 18)
    for s in (-1, 1):
        ball(w, 'brass', 0.055, (s * 0.30, 4.18, 0), 20, (1, 0.7, 1))
    for k in range(16):
        a = k * np.pi / 8
        with w.push(rot_y(np.degrees(a)) @ move(0, 3.92, -0.700) @ rot_x(-90)):
            w.lathe('brass', m_.soft([(0.013, 0), (0.012, 0.007), (0, 0.009)], 1), 12)
    # the plaque, its label of paper under glass, what people leave: flowers, coins, a jar of their own, a note
    ap = 0.78 * np.cos(np.pi / 8)
    w.box('brass', -0.265, 0.50, -ap - 0.014, 0.265, 1.02, -ap + 0.01, 0.006)
    me.sign(w, (0, 0.76, -ap - 0.0145), 0.50, 0.49, words('#8a6224', [('最初の記憶', 0.07, 0.19, '#fff0c8', 800), ('The First Memory', 0.30, 0.095, '#fff0c8', 800), ('昭和五十二年 1977', 0.45, 0.080, '#fff0c8', 700), ('十一分間の行列。', 0.59, 0.080, '#fff0c8', 700), ('Eleven minutes of standing in line.', 0.70, 0.058, '#fff0c8', 600), ('提供者は覚えていない', 0.81, 0.058, '#fff0c8', 600), ('The donor does not recall it.', 0.89, 0.050, '#fff0c8', 600)], line='#fff0c8'), face='-z', rough=0.35, mat='plate#8a6224', thick=0.0008)
    for k, (x, z, tone, n) in enumerate(((0.36, -0.85 + 0.03, '#e8e4f0', 6), (-0.34, -0.83, '#e8b030', 5))):
        with w.push(move(x, 0.30, z) @ rot_y(20 - 50 * k) @ rot_z(64 - 8 * k)):
            w.extrude('paper#d8d2c0', [(-0.02, -0.16), (0.02, -0.16), (0.085, 0.10), (0, 0.14), (-0.085, 0.10)], -0.022, 0.022, 0.006)
            for i in range(n):
                q = i / (n - 1) - 0.5; x1, y1, z1 = q * 0.17, 0.20 + 0.05 * np.cos(q * 5) + 0.02 * (i % 2), 0.02 * ((i % 3) - 1)
                w.tube('rubber#3a6a34', [(q * 0.03, -0.20, 0), (q * 0.09, 0.06, 0), (x1, y1, z1)], 0.0030, 6)
                for j in range(6):
                    b = j * 1.047; ball(w, 'dot' + tone, 0.013, (x1 + 0.018 * np.cos(b), y1 + 0.010, z1 + 0.018 * np.sin(b)), 9, (1, 0.55, 1))
                ball(w, 'dot#c88020', 0.009, (x1, y1 + 0.014, z1), 9)
    for k in range(11):
        a, q = r.uniform(-2.2, -0.9), r.uniform(0.83, 0.88)
        with w.push(move(q * np.cos(a), 0.282, q * np.sin(a))):
            w.lathe('brass' if k % 3 else 'steel', [(0.011, 0), (0.011, 0.0018), (0, 0.0018)], 16, crease=35)
    from bank import jar
    with w.push(move(0.02, 0.282, -0.835) @ rot_y(20)):
        jar(w, 0.15, 0.036, '#ff8a50')
    with w.push(move(-0.12, 0.286, -0.86) @ rot_y(-18) @ rot_x(78)):
        me.sign(w, (0, 0.05, 0), 0.13, 0.09, words('#f4f0e0', [('並んでくれてありがとう', 0.18, 0.15, INK, 700), ('Thank you for waiting', 0.46, 0.13, INK, 600), ('— 0042', 0.72, 0.13, INK, 600)]), face='-z', rough=0.8, mat='plate#f4f0e0', thick=0.0006)


D = Court(fill, 739)
build, age = D.build, D.age
