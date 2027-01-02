"""The hat shop's counter: a hat on a block under steam, foil by the meter, boxes. See till.md."""
import numpy as np
import stall as m_
from carriage import words
from kit import ball, bend, move, rot_x, rot_y, rot_z
from till import BEVEL, FAR, GLOW, NEAR, SCALE, T, W, Till, price

EYES = [((-1.3, 1.75, -3.0), (0, 0.85, 0), 46), ((0.3, 1.6, -1.5), (-0.1, 1.1, 0), 50), ((1.3, 1.6, -1.7), (0.9, 1.1, 0), 46)]
GREEN, GOLD = '#1c3028', '#c8b06a'


def ruler(d, w, h):
    from type import write
    d.rectangle((0, 0, w, h), '#e8d070')
    for k in range(61):
        x = w * (k + 0.5) / 61
        d.line((x, 0, x, h * (0.55 if k % 10 == 0 else 0.42 if k % 5 == 0 else 0.26)), '#16171a', 3)
        if k % 10 == 0:
            write(d, str(k), x, h * 0.55, int(h * 0.36), '#a81a14' if k == 50 else '#16171a', weight=700, middle=True)


def hatbox(me, w, x, z, y, r, h, tone, band, turn):
    with w.push(move(x, y, z) @ rot_y(turn)):
        w.lathe('dot' + tone, [(r, 0), (r, h)], 48); w.lathe('dot' + band, [(r + 0.004, h - 0.045), (r + 0.005, h + 0.002), (r, h + 0.005), (0, h + 0.005)], 48, crease=40)
        w.tube('dot' + band, [(-r - 0.003, h * 0.55, 0), (-r * 0.9, h + 0.02, 0), (-r * 0.4, h + 0.065, 0), (r * 0.4, h + 0.065, 0), (r * 0.9, h + 0.02, 0), (r + 0.003, h * 0.55, 0)], 0.0045, 8)
        me.sign(w, (0, h * 0.42, -r - 0.001), 0.15, 0.075, words(tone, [('静かな頭', 0.10, 0.46, band, 800), ('Quiet Heads', 0.62, 0.24, band, 700)]), face='-z', mat='plate' + tone)


def fill(me, w):
    me.body(w, 'wood' + GREEN, 'brass', 'wood#3a2a1c')
    for k in range(5):
        x0, x1 = -1.48 + k * 0.592, -0.908 + k * 0.592
        for a, b, c, d in ((x0, 0.13, x1, 0.20), (x0, 0.85, x1, 0.92), (x0, 0.20, x0 + 0.06, 0.85), (x1 - 0.06, 0.20, x1, 0.85)):
            w.box('wood#26402f', a, b, -0.334, c, d, -0.309, 0.006)
        w.box('wood#16261e', x0 + 0.06, 0.20, -0.314, x1 - 0.06, 0.85, -0.309)
        if k != 2:
            # a hat of brass set into each panel
            with w.push(move((x0 + x1) / 2, 0.47, -0.314) @ rot_y(180)):
                w.extrude('brass', m_.soft([(-0.13, 0.0), (0.13, 0.0), (0.135, 0.014), (0.07, 0.022), (0.062, 0.12), (0.03, 0.135), (0, 0.122), (-0.03, 0.135), (-0.062, 0.12), (-0.07, 0.022), (-0.135, 0.014)], 1), 0, 0.006, 0.002)
    me.sign(w, (-0.01, 0.525, -0.3145), 0.44, 0.60, words('#16261e', [('帽子', 0.08, 0.28, GOLD, 800), ('Hats', 0.37, 0.12, GOLD, 700), ('考えが', 0.56, 0.11, '#e8e2d0', 700), ('もれません', 0.67, 0.11, '#e8e2d0', 700), ('Nothing leaks out', 0.84, 0.065, GOLD, 600)]), face='-z', mat='plate#16261e')
    w.tube('brass', [(-W + 0.06, 0.16, -0.43), (W - 0.06, 0.16, -0.43)], 0.018, 14)
    for x in (-1.3, -0.45, 0.45, 1.3):
        w.tube('brass', [(x, 0.16, -0.43), (x, 0.16, -0.31)], 0.010, 10)
    # the hat in work: on a block of wood, half its lining of foil still out
    with w.push(move(0.05, T, -0.02)):
        w.lathe('wood#8a5a30', [(0.10, 0), (0.10, 0.018), (0.03, 0.026), (0.022, 0.10), (0.03, 0.108)], 36, crease=40)
        brim = [(0.084, 0.118), (0.125, 0.112), (0.160, 0.122), (0.163, 0.126), (0.158, 0.129), (0.125, 0.119), (0.096, 0.124)]
        w.lathe('cloth#3a2a24', m_.soft(brim, 2) + m_.soft([(0.094, 0.128), (0.090, 0.185), (0.082, 0.235), (0.050, 0.250), (0.020, 0.232), (0, 0.228)], 2), 52, crease=70)
        w.lathe('cloth#a8402a', [(0.0975, 0.128), (0.0945, 0.160)], 52)
        w.lathe('foil', [(0.06, 0.110), (0.150, 0.111)], 52); w.tube('bright', [(0.095, 0.145, -0.02), (0.112, 0.17, -0.05)], 0.0012, 6); ball(w, 'dot#e8e2d0', 0.004, (0.112, 0.17, -0.05), 8)
    # foil on a roll in a stand with a blade, a tongue of it pulled out
    with w.push(move(-0.62, T, 0.02)):
        for s in (-1, 1):
            w.box('black', s * 0.215 - 0.006, 0, -0.07, s * 0.215 + 0.006, 0.125, 0.07, 0.004)
        with w.push(move(-0.205, 0.095, 0) @ rot_z(-90)):
            w.lathe('foil', [(0.018, 0), (0.066, 0), (0.066, 0.41), (0.018, 0.41)], 44, crease=40); w.lathe('dot#a8845a', [(0.020, -0.001), (0.012, -0.001), (0.012, 0.411), (0.020, 0.411)], 24, crease=40)
        def tongue(p, s, t):
            a = np.clip(t / 0.45, 0, 1); b = np.clip((t - 0.45) / 0.55, 0, 1)
            return np.stack([p[:, 0], 0.030 * (1 - a) ** 2 + 0.006 + 0.004 * np.sin(s * 11 + t * 7) * b, -0.03 - 0.045 * a - 0.20 * b], 1)
        w.grid('foil', (0.20, 0, 0), (-0.20, 0, 0), (0.20, 0, 1), 24, 20, bend=tongue); w.twin('foil', 0.0006)
        w.box('bright', -0.21, 0.016, -0.090, 0.21, 0.020, -0.072, 0.0005)
    me.stand(w, -0.62, 0.20, words('#16261e', [('二重アルミ', 0.12, 0.34, GOLD, 800), ('Double foil, by the meter', 0.50, 0.15, '#e8e2d0', 700), ('¥400', 0.70, 0.24, GOLD, 800)]), wide=0.34, tall=0.19, mat='plate#16261e')
    # a kettle that steams, tape, scissors, pins in a cushion
    with w.push(move(0.36, T, 0.10)):
        w.lathe('black', [(0.10, 0), (0.10, 0.03), (0.08, 0.036), (0, 0.036)], 36, crease=40)
        w.lathe('bright', m_.soft([(0.075, 0.037), (0.105, 0.06), (0.095, 0.14), (0.045, 0.175), (0.040, 0.178)], 2) + [(0.034, 0.186), (0, 0.190)], 44, crease=60); ball(w, 'black', 0.014, (0, 0.20, 0), 14)
        w.tube('bright', bend([(-0.085, 0.09, 0), (-0.14, 0.14, -0.01), (-0.17, 0.20, -0.02)], 0.03, 5), 0.013, 12)
        w.tube('wood#2a1810', bend([(0.065, 0.155, 0), (0.06, 0.26, 0), (-0.06, 0.26, 0), (-0.065, 0.155, 0)], 0.04, 6), 0.008, 10); me.light(w, (0, 0.018, -0.101), '#ff8a20', 0.005)
    me.flat(w, (0.10, T, -0.285), 0.61, 0.018, ruler, turn=184, mat='plate#e8d070')
    with w.push(move(-0.22, T, -0.20)):
        for s in (-1, 1):
            with w.push(rot_y(s * 9 + 30)):
                w.beam('bright', (0, 0.004 + 0.001 * s, 0), (0.15, 0.004 + 0.001 * s, 0), 0.003, 0.014, 0.001)
                with w.push(move(-0.055, 0.005, s * 0.0)):
                    w.tube('black', [(0.030 * np.cos(a) - 0.01, 0, 0.018 * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 20, endpoint=False)], 0.0045, 8, closed=True)
    with w.push(move(0.24, T, -0.19)):
        ball(w, 'cloth#a82838', 0.042, (0, 0.022, 0), 20, (1, 0.6, 1))
        for k in range(14):
            a, b = k * 2.4, 0.9 * np.sqrt(k / 14)
            p = np.array([np.sin(b) * np.cos(a), np.cos(b) * 0.62, np.sin(b) * np.sin(a)])
            w.tube('bright', [tuple(np.array([0, 0.02, 0]) + p * 0.03), tuple(np.array([0, 0.02, 0]) + p * 0.064)], 0.0007, 5); ball(w, 'dot' + ('#f0ece0', '#1c5aa8', '#d8a01c')[k % 3], 0.0032, tuple(np.array([0, 0.02, 0]) + p * 0.065), 8)
    # boxes for hats, one on the other
    hatbox(me, w, -1.22, 0.06, T, 0.185, 0.20, '#26402f', GOLD, 8); hatbox(me, w, -1.20, 0.05, T + 0.212, 0.165, 0.17, '#e4dccb', '#7a2a20', -14); hatbox(me, w, -1.23, 0.06, T + 0.394, 0.14, 0.13, '#5a2848', GOLD, 20)
    me.hat(w, (-0.90, T, -0.17), '#5a4a30')
    me.old_register(w, 0.86, '¥980'); me.coins(w, 0.53, -0.24, '#16302a'); me.bell(w, 1.18, -0.24)
    # a mirror on a foot, turned to whoever tries one on
    with w.push(move(1.32, T, 0.08) @ rot_y(-14)):
        w.lathe('brass', [(0.085, 0), (0.08, 0.010), (0.02, 0.022), (0.010, 0.05), (0.010, 0.20), (0, 0.20)], 32, crease=40)
        with w.push(move(0, 0.36, 0) @ rot_x(-90 + 8)):
            w.lathe('brass', [(0.155, -0.008), (0.168, 0.0), (0.155, 0.014), (0.146, 0.008), (0.146, -0.008), (0.155, -0.008)], 52, crease=50); w.lathe('pipe', [(0.147, 0.002), (0, 0.002)], 52); w.lathe('wood' + GREEN, [(0, -0.006), (0.147, -0.006)], 52)


D = Till(fill, 504)
build, age = D.build, D.age
