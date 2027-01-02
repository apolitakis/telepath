"""Where trays go back: bins with holes of their own, bowls in tubs, water, wipes. See court.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court, bowl
from kit import ball, bend, circle, move, rot_x, rot_y, rot_z

EYES = [((-1.1, 1.75, -2.6), (0, 0.95, 0), 46), ((0.5, 1.65, -1.3), (0.45, 1.15, 0), 50), ((-0.6, 1.7, -1.2), (-0.5, 0.95, 0), 50)]
H = 1.02


def fill(me, w):
    r = me.rng
    # four doors with a flap in each: what burns, what doesn't, what one drank, what one forgot
    w.box('black', -1.18, 0, -0.26, 1.18, 0.08, 0.30); w.box('wood#6a4a2c', -1.20, 0.08, -0.28, 1.20, H - 0.04, 0.32, 0.004); w.box('bright', -1.22, H - 0.04, -0.31, 1.22, H, 0.33, 0.005)
    for k, (jp, en, tone) in enumerate((('燃える', 'Burns', '#b8452a'), ('燃えない', "Doesn't", '#2a5a8a'), ('飲みのこし', 'Liquids', '#2a8a7a'), ('忘れもの', 'Regrets', '#5a4a6a'))):
        x0, x1 = -1.19 + k * 0.40, -0.80 + k * 0.40; x = (x0 + x1) / 2
        w.box('wood#8a6238', x0 + 0.004, 0.10, -0.298, x1 - 0.004, H - 0.055, -0.279, 0.004); w.box('bright', x0 + 0.04, 0.60, -0.304, x1 - 0.04, 0.88, -0.296, 0.003); w.box('black', x0 + 0.055, 0.615, -0.306, x1 - 0.055, 0.865, -0.300)
        with w.push(move(x, 0.862, -0.303) @ rot_x(0 if k != 1 else 16)):
            w.box('bright', -0.135, -0.240, -0.006, 0.135, 0, 0.0, 0.002); me.sign(w, (0, -0.12, -0.006), 0.215, 0.17, words(tone, [(jp, 0.16, 0.40, '#ffffff', 800), (en, 0.62, 0.24, '#ffffff', 700)]), face='-z', mat='plate' + tone)
        w.tube('bright', [(x1 - 0.05, 0.22, -0.298), (x1 - 0.05, 0.22, -0.318), (x1 - 0.05, 0.36, -0.318), (x1 - 0.05, 0.36, -0.298)], 0.005, 8)
    # the open part: two rails with trays pushed in, more or less
    w.box('black', 0.42, 0.10, -0.2815, 1.18, H - 0.055, -0.2795)
    for c in range(2):
        for k in range(8):
            y = 0.14 + k * 0.098; x = 0.61 + c * 0.38
            w.box('bright', x - 0.185, y - 0.004, -0.290, x - 0.170, y, -0.279); w.box('bright', x + 0.170, y - 0.004, -0.290, x + 0.185, y, -0.279)
            if (k * 3 + c) % 7 == 2:
                continue
            z = -0.300 - 0.05 * r.uniform()
            w.box('dot' + ('#8a2a1c', '#6a2018', '#8a2a1c', '#3a4a4a')[(k + c) % 4], x - 0.172, y, z, x + 0.172, y + 0.006, -0.279, 0.002); w.box('dot#a83a28', x - 0.172, y, z, x + 0.172, y + 0.018, z + 0.006, 0.002)
            if k % 3 == 1:
                w.box('dot#f4f0e8', x - 0.05, y + 0.006, z + 0.006, x + 0.03, y + 0.010, -0.281)
    # on top, from one end: tubs with bowls in them
    for k, tone in enumerate(('#5a7a80', '#5a7a80')):
        with w.push(move(-0.92 + k * 0.42, H, 0.02)):
            m_.tray(w, 'dot' + tone, -0.19, 0.19, -0.24, 0.24, high=0.14, thick=0.006)
            for j in range(9):
                with w.push(move(-0.095 + 0.19 * (j % 2) + r.normal(0, 0.006), 0.012 + 0.030 * (j // 4), -0.13 + 0.25 * ((j // 2) % 2) + r.normal(0, 0.006)) @ rot_x(float(r.normal(0, 7))) @ rot_z(float(r.normal(0, 7)))):
                    bowl(w, ('#a81a14', '#1c3a5a', '#2a2420')[j % 3], empty=j % 4 != 0, fill='#6a3a18')
            for j in range(12):
                q = r.uniform(0, 180)
                with w.push(move(r.uniform(-0.07, 0.07), 0.125 + 0.003 * j, r.uniform(-0.1, 0.1)) @ rot_y(q)):
                    w.beam('wood#c89a60' if j % 3 else 'bright', (-0.11, 0, 0), (0.11, 0.012, 0), 0.005, 0.005)
    # the water: a cooler with two taps and glasses in a rack
    with w.push(move(0.22, H, 0.06)):
        w.box('inox', -0.17, 0, -0.16, 0.17, 0.50, 0.20, 0.010); w.box('black', -0.15, 0.10, -0.163, 0.15, 0.34, -0.158, 0.003); w.box('bright', -0.15, 0.0, -0.26, 0.15, 0.030, -0.158, 0.004)
        for k in range(13):
            w.box('black', -0.13 + k * 0.021, 0.0302, -0.245, -0.120 + k * 0.021, 0.0308, -0.175)
        for s, tone in ((-1, '#2a6ad0'), (1, '#c8281c')):
            w.tube('bright', bend([(s * 0.07, 0.30, -0.16), (s * 0.07, 0.30, -0.215), (s * 0.07, 0.25, -0.215)], 0.02, 4), 0.010, 12); w.box('dot' + tone, s * 0.07 - 0.018, 0.19, -0.180, s * 0.07 + 0.018, 0.245, -0.172, 0.003)
        me.sign(w, (0, 0.42, -0.160), 0.28, 0.10, words('#1d4f6a', [('お水 Water', 0.10, 0.46, '#ffffff', 800), ('無料 Free, for now', 0.62, 0.24, '#a8d8f0', 700)]), face='-z', glow=0.35, mat='plate#1d4f6a')
        with w.push(move(-0.07, 0.031, -0.208)):
            w.lathe('glaze#7a9094', [(0.026, 0), (0.032, 0.09), (0.029, 0.09), (0.025, 0.05), (0, 0.05)], 26, crease=50)
    for j in range(3):
        for k in range(5):
            for q in range(3 - (j + k) % 2):
                with w.push(move(0.50 + k * 0.074, H + q * 0.022, -0.16 + j * 0.10)):
                    w.lathe('glaze#7a9094', [(0.026, 0), (0.033, 0.088), (0.030, 0.088), (0.025, 0.006), (0, 0.006)], 24, crease=50)
    w.box('dot#3a4a4a', 0.455, H, -0.215, 0.85, H + 0.012, 0.11, 0.003)
    # wipes, and a box for what one would like to say
    with w.push(move(0.98, H, -0.08)):
        w.lathe('dot#e8e2d0', [(0.055, 0), (0.055, 0.17)], 30); w.lathe('dot#2a8a7a', [(0.058, 0.17), (0.058, 0.19), (0.045, 0.20), (0, 0.20)], 30, crease=40); w.lathe('dot#2a8a7a', [(0.0556, 0.05), (0.0556, 0.12)], 30)
        w.grid('dot#f4f0e8', (0.02, 0.19, 0), (-0.02, 0.19, 0), (0.02, 0.28, 0), 6, 8, bend=lambda p, s, t: p + np.stack([0.02 * np.sin(t * 4) * (s - 0.5), 0 * s, 0.03 * t * np.sin(t * 3)], 1)); w.twin('dot#f4f0e8', 0.0008)
    with w.push(move(1.11, H, 0.13) @ rot_y(-10)):
        w.box('wood#8a6238', -0.085, 0, -0.06, 0.085, 0.24, 0.06, 0.004); w.box('black', -0.05, 0.2398, -0.006, 0.05, 0.2406, 0.006)
        me.sign(w, (0, 0.13, -0.060), 0.145, 0.15, words('#f4ead2', [('ご意見箱', 0.08, 0.22, '#a81a14', 800), ('Your opinion', 0.34, 0.14, '#16171a', 700), ('もう知って います', 0.56, 0.13, '#16171a', 700), ('We already know', 0.76, 0.12, '#16171a', 600)]), face='-z', mat='plate#f4ead2')
    # a board on two pipes over it all
    for s in (-1, 1):
        w.tube('black', [(s * 1.10, H, 0.28), (s * 1.10, 2.06, 0.28)], 0.014, 12)
    me.sign(w, (0, 1.93, 0.262), 2.26, 0.26, words('#16171a', [('返却口', 0.16, 0.56, '#ffcf80', 800, 0.05), ('Tray return', 0.20, 0.36, '#ffcf80', 700, 0.36), ('ごちそうさまでした Thank you', 0.64, 0.20, '#e8e2d0', 600, 0.36)]), face='-z', glow=0.6, mat='plate#16171a', thick=0.022)


D = Court(fill, 517)
build, age = D.build, D.age
