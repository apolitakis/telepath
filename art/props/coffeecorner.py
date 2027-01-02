"""What stands on the break room's counter: coffee, tea and a microwave with a past. 1.9 x 0.55 x 0.5 m, its foot on the counter. Front at -z. See memorybank.md."""
import numpy as np
import stall as m_
from bank import CREAM, INK, TEAL
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z

EYES = [((-1.1, 0.85, -1.9), (0, 0.18, 0), 44), ((-0.75, 0.55, -0.85), (-0.45, 0.17, 0), 46), ((0.55, 0.55, -0.85), (0.45, 0.17, 0), 48)]


def mug(me, w, x, z, turn, tone, name, ink='#ffffff', full=None, y=0.0):
    with w.push(move(x, y, z) @ rot_y(turn)):
        w.lathe('glaze' + tone, m_.soft([(0, 0.002), (0.034, 0), (0.039, 0.006), (0.040, 0.092), (0.037, 0.093), (0.035, 0.012), (0, 0.010)], 1), 34, crease=60)
        w.tube('glaze' + tone, bend([(0.038, 0.074, 0), (0.070, 0.072, 0), (0.066, 0.026, 0), (0.038, 0.022, 0)], 0.022, 6), 0.0055, 10)
        if full:
            w.lathe('glaze' + full, [(0.036, 0.070), (0, 0.070)], 28)
        if name:
            me.sign(w, (0, 0.048, -0.0398), 0.040, 0.040, words(tone, [(name[0], 0.06, 0.48, ink, 800), (name[1], 0.60, 0.30, ink, 700)]), face='-z', rough=0.2, mat='plate' + tone, thick=0.0006)


def fill(me, w):
    r = me.rng
    # the drip machine: a tower, a hood, a pot with two hours of coffee in it
    with w.push(move(-0.72, 0, 0.02)):
        w.box('dot#26282c', -0.105, 0, -0.15, 0.105, 0.035, 0.13, 0.008); w.box('dot#26282c', -0.100, 0.03, 0.045, 0.100, 0.36, 0.13, 0.010); w.box('dot#26282c', -0.105, 0.24, -0.13, 0.105, 0.37, 0.13, 0.016); w.box('bright', -0.1055, 0.262, -0.1315, 0.1055, 0.272, 0.10, 0.002)
        with w.push(move(0, 0.035, -0.05)):
            w.lathe('steel', [(0.070, 0), (0.070, 0.004), (0, 0.004)], 36, crease=35); w.lathe('glaze#1c0e06', m_.soft([(0, 0.005), (0.060, 0.005), (0.074, 0.030), (0.070, 0.085)], 2), 44); w.lathe('glaze#8a9a9a', m_.soft([(0.070, 0.085), (0.058, 0.130), (0.060, 0.148)], 2), 44); w.lathe('dot#26282c', m_.soft([(0.061, 0.140), (0.064, 0.156), (0.045, 0.168), (0, 0.170)], 1), 36)
            w.tube('dot#26282c', bend([(-0.055, 0.150, -0.01), (-0.125, 0.150, -0.03), (-0.120, 0.040, -0.03), (-0.074, 0.040, -0.015)], 0.03, 6), 0.0095, 12)
        me.light(w, (0.07, 0.020, -0.151), '#ff5030', 0.005)
        me.sign(w, (0, 0.315, -0.1305), 0.155, 0.060, words('#f0d848', [('最後の人は洗う', 0.10, 0.40, INK, 800), ('Last one washes it', 0.58, 0.28, INK, 700)]), face='-z', rough=0.7, mat='plate#f0d848', thick=0.0005)
    # the cups: names in rows on a little rack, one of them a question
    with w.push(move(-0.40, 0, 0.04)):
        for x in (-0.17, 0.17):
            w.tube('bright', bend([(x, 0, -0.10), (x, 0.30, -0.02), (x, 0.30, 0.10), (x, 0, 0.12)], 0.02, 5), 0.005, 10)
        for y, z0, z1 in ((0.012, -0.095, 0.11), (0.150, -0.055, 0.11)):
            for k in range(6):
                z = z0 + (z1 - z0) * k / 5; w.tube('bright', [(-0.17, y, z), (0.17, y, z)], 0.0028, 7)
        for k, (tone, name, ink) in enumerate((('#1f5a8a', ('佐藤', 'Sato'), '#ffffff'), ('#e8e2d0', ('部長', 'Boss'), INK), ('#b8342a', ('誰?', 'Who?'), '#ffffff'))):
            mug(me, w, -0.112 + 0.112 * k, -0.045, (4, -7, 3)[k], tone, name, ink, y=0.016)
        for k, (tone, name, ink) in enumerate((('#2a6a4a', ('客', 'Guest'), '#ffffff'), ('#d8a83a', ('鈴木', 'Suzuki'), INK), ('#e8e2d0', ('鈴木', 'Suzuki'), '#a81a14'))):
            mug(me, w, -0.112 + 0.112 * k, -0.005, (-5, 6, 24)[k], tone, name, ink, y=0.154)
    mug(me, w, -0.545, -0.155, 22, '#2a2c34', ('残業', 'Late'), '#ffd070', full='#1c0e06')
    # a pot of hot water with its button, tins of tea, sugar, a jar of spoons
    with w.push(move(-0.09, 0, 0.0)):
        w.lathe('dot' + CREAM, m_.soft([(0, 0), (0.095, 0), (0.100, 0.02), (0.100, 0.21), (0.088, 0.235)], 1), 44, crease=50); w.lathe('bright', [(0.1005, 0.040), (0.1012, 0.041), (0.1012, 0.060), (0.1005, 0.061)], 44); w.lathe('dot#3a3e44', m_.soft([(0.090, 0.232), (0.092, 0.250), (0.060, 0.272), (0, 0.276)], 2), 44)
        w.beam('dot#3a3e44', (0, 0.245, -0.07), (0, 0.222, -0.140), 0.046, 0.030, 0.008); w.box('dot#d8d4c4', -0.026, 0.268, -0.045, 0.026, 0.282, 0.015, 0.006); w.tube('bright', bend([(-0.095, 0.225, 0), (-0.118, 0.225, 0.05), (-0.03, 0.225, 0.135), (0.03, 0.225, 0.135), (0.118, 0.225, 0.05), (0.095, 0.225, 0)], 0.04, 5), 0.005, 9)
        for k in range(6):
            a = -1.571 + (k - 2.5) * 0.22; q = 0.1015
            ball(w, 'glaze#d87a8a', 0.014, (q * np.cos(a), 0.130 + 0.012 * (k % 2), q * np.sin(a)), 10, (0.9, 0.9, 0.25))
        me.sign(w, (0, 0.085, -0.1015), 0.060, 0.030, words('#101a18', [('98°C', 0.14, 0.72, '#ff7a50', 800)]), face='-z', glow=0.8, mat='plate#101a18', thick=0.001)
    for k, (x, tone, a, b) in enumerate(((0.065, '#2a5a34', '緑茶', 'Green'), (0.150, '#8a2a1c', 'ほうじ茶', 'Roasted'))):
        with w.push(move(x, 0, 0.06)):
            w.lathe('lacquer' + tone, [(0, 0), (0.036, 0), (0.036, 0.100)], 34, crease=35); w.lathe('lacquer' + tone, m_.soft([(0.0372, 0.082), (0.0372, 0.118), (0.034, 0.121), (0, 0.121)], 1), 34, crease=45)
            me.sign(w, (0, 0.050, -0.0362), 0.040, 0.050, words('#f0e8d0', [(a, 0.12, 0.34, INK, 800), (b, 0.60, 0.24, INK, 700)]), face='-z', rough=0.6, mat='plate#f0e8d0', thick=0.0005)
    with w.push(move(0.10, 0, -0.10)):
        w.lathe('glaze#9ab0b0', m_.soft([(0, 0.002), (0.030, 0), (0.032, 0.008), (0.032, 0.080), (0.034, 0.083), (0.030, 0.083), (0.028, 0.008), (0, 0.006)], 1), 32)
        for k in range(7):
            a = k * 0.9; w.tube('bright', [(0.008 * np.cos(a), 0.010, 0.008 * np.sin(a)), (0.027 * np.cos(a), 0.105, 0.027 * np.sin(a)), (0.033 * np.cos(a), 0.130, 0.033 * np.sin(a))], 0.0022, 6); ball(w, 'bright', 0.011, (0.036 * np.cos(a), 0.142, 0.036 * np.sin(a)), 12, (0.7, 1.15, 0.5))
    # the microwave: a door of dots, a dial, and a list of what may not go in again. On top bread, and a radio that the night shift likes
    with w.push(move(0.60, 0, 0.03)):
        for x in (-0.20, 0.20):
            w.box('rubber#1a1a1a', x - 0.015, 0, -0.14, x + 0.015, 0.012, 0.16)
        w.box('dot#d4d4cc', -0.245, 0.010, -0.17, 0.245, 0.285, 0.19, 0.010); w.box('dot#2a2c30', -0.235, 0.022, -0.186, 0.105, 0.272, -0.168, 0.006); w.box('glaze#14181a', -0.205, 0.052, -0.1875, 0.060, 0.242, -0.184, 0.004); w.tube('bright', bend([(0.085, 0.06, -0.186), (0.085, 0.06, -0.212), (0.085, 0.235, -0.212), (0.085, 0.235, -0.186)], 0.015, 5), 0.0065, 12)
        ball(w, 'lens#ffb050', 0.030, (-0.07, 0.10, -0.176), 14, (1.4, 0.7, 0.3))
        me.sign(w, (0.177, 0.235, -0.1705), 0.095, 0.036, words('#081410', [('0:42', 0.08, 0.84, '#60ffc0', 800)]), face='-z', glow=0.9, mat='plate#081410', thick=0.0008)
        for k in range(6):
            w.box('dot#a8a8a0', 0.140 + 0.040 * (k % 2), 0.176 - 0.030 * (k // 2), -0.1735, 0.174 + 0.040 * (k % 2), 0.198 - 0.030 * (k // 2), -0.168, 0.003)
        with w.push(move(0.177, 0.068, -0.170) @ rot_x(-90)):
            w.lathe('dot#2a2c30', m_.soft([(0.030, 0), (0.028, 0.018), (0, 0.020)], 1), 28, crease=45); w.box('dot#e8e4d8', -0.002, 0.0195, 0.006, 0.002, 0.0212, 0.026)
        with w.push(move(-0.075, 0.190, -0.1882) @ rot_z(-4)):
            me.sign(w, (0, 0, 0), 0.135, 0.120, words('#f4f0e0', [('禁止 No:', 0.05, 0.17, '#a81a14', 800), ('魚 Fish', 0.27, 0.14, INK, 700), ('卵 Eggs', 0.43, 0.14, INK, 700), ('手紙 Letters', 0.59, 0.14, INK, 700), ('記憶 Memories!!', 0.76, 0.15, '#a81a14', 800)]), face='-z', rough=0.7, mat='plate#f4f0e0', thick=0.0005)
        with w.push(move(-0.11, 0.285, 0.02) @ rot_y(7)):
            for k in range(5):
                with w.push(move(-0.075 + 0.030 * k, 0, 0) @ rot_z(-6 if k > 3 else 0)):
                    w.box('dot#e8c890', -0.012, 0.004, -0.055, 0.012, 0.108, 0.055, 0.009); w.box('dot#a8682a', -0.0125, 0.0, -0.057, 0.0125, 0.012, 0.057, 0.004)
            w.box('glaze#c8b8a0', -0.094, 0.0, -0.060, -0.091, 0.114, 0.060, 0.001)
        with w.push(move(0.12, 0.285, 0.03) @ rot_y(-9)):
            w.box('lacquer#a8341c', -0.095, 0, -0.035, 0.095, 0.120, 0.035, 0.012); w.box('bright', -0.080, 0.012, -0.0365, 0.015, 0.108, -0.034, 0.003)
            for k in range(9):
                w.box('black', -0.074 + 0.010 * k, 0.018, -0.0372, -0.069 + 0.010 * k, 0.102, -0.0362)
            me.sign(w, (0.053, 0.085, -0.0355), 0.064, 0.030, words('#2a1808', [('88  92  96  104', 0.1, 0.34, '#ffc060', 700), ('憶 FM', 0.52, 0.40, '#ffc060', 800)]), face='-z', glow=0.7, mat='plate#2a1808', thick=0.0008)
            for x in (0.033, 0.072):
                with w.push(move(x, 0.040, -0.035) @ rot_x(-90)):
                    w.lathe('bright', [(0.013, 0), (0.012, 0.012), (0, 0.013)], 20, crease=35)
            w.tube('bright', [(0.085, 0.118, 0.02), (0.20, 0.36, 0.05)], 0.0022, 7); ball(w, 'bright', 0.004, (0.20, 0.36, 0.05), 8)
    # crumbs, a wet cloth, a sponge with a face
    with w.push(move(0.245, 0, -0.14) @ rot_y(14)):
        def rag(p, u, t):
            return np.stack([(u - 0.5) * 0.15 + 0.006 * np.sin(t * 9), 0.007 + 0.010 * np.abs(np.sin(u * 7 + t * 5)) * (0.4 + 0.6 * np.sin(t * 3.1)), (0.5 - t) * 0.12 + 0.005 * np.sin(u * 11)], 1)
        w.grid('cloth#5a8ab0', (0, 0, 0), (1, 0, 0), (0, 1, 0), 30, 26, bend=rag); w.twin('cloth#5a8ab0', 0.003)
    for k in range(16):
        ball(w, 'dot#a8682a', float(r.uniform(0.0012, 0.003)), (0.32 + 0.09 * r.normal(), 0.0015, -0.19 + 0.03 * r.normal()), 5, (1, 0.6, 1))


D = Court(fill, 613)
build, age = D.build, D.age
