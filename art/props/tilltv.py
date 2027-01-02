"""The television shop's counter: a set with its back off, a scope that shows its pulse, remotes without homes. See till.md."""
import numpy as np
import stall as m_
from carriage import words
from kit import ball, bend, move, rot_x, rot_y, rot_z, rounded
from till import BEVEL, FAR, GLOW, NEAR, SCALE, T, W, Till, price

EYES = [((-1.3, 1.75, -3.0), (0, 0.85, 0), 46), ((-0.5, 1.7, -1.4), (-0.4, 1.1, 0), 50), ((-0.9, 1.7, 1.5), (-0.4, 1.1, 0), 46)]
ICE = '#9fe8ff'


def wave(d, w, h):
    d.rectangle((0, 0, w, h), '#06180e')
    for k in range(1, 10):
        d.line((w * k / 10, 0, w * k / 10, h), '#12402a', 2)
    for k in range(1, 8):
        d.line((0, h * k / 8, w, h * k / 8), '#12402a', 2)
    p = []
    for x in np.linspace(0, 1, 300):
        beat = (x * 3) % 1
        y = 0.55 - 0.34 * np.exp(-((beat - 0.40) / 0.018) ** 2) + 0.16 * np.exp(-((beat - 0.46) / 0.02) ** 2) - 0.07 * np.exp(-((beat - 0.70) / 0.06) ** 2)
        p.append((w * x, h * y))
    d.line(p, '#a8ffc0', 7, joint='curve')


def picture(d, w, h):
    """Whoever looks at it, from behind, in a room like this one."""
    from type import write
    for y in range(0, int(h), 4):
        v = 30 + int(26 * (y / h)); d.rectangle((0, y, w, y + 2), (v // 2, v, v + 14)); d.rectangle((0, y + 2, w, y + 4), (v // 3, v // 2, v // 2 + 8))
    for k in range(3):
        d.rectangle((w * (0.06 + k * 0.32), h * 0.10, w * (0.30 + k * 0.32), h * 0.40), '#a8d8e8' if k != 1 else '#d8f4ff')
    d.ellipse((w * 0.40, h * 0.30, w * 0.60, h * 0.62), '#0a1014'); d.chord((w * 0.24, h * 0.58, w * 0.76, h * 1.5), 180, 360, '#0a1014')
    write(d, 'CH 27', w * 0.06, h * 0.84, int(h * 0.10), '#a8ffc0', weight=700); write(d, 'あなた', w * 0.72, h * 0.84, int(h * 0.10), '#a8ffc0', weight=700)


def remote(w, k, rng):
    """One of a hundred: they all turn on something somewhere."""
    a, b = float(rng.uniform(0.020, 0.027)), float(rng.uniform(0.070, 0.100))
    w.box('dot' + ('#1a1b1e', '#3a3d44', '#c8c4b8', '#2a2220')[k % 4], -a, 0, -b, a, 0.018, b, 0.005)
    for r in range(6):
        for c in range(3):
            w.box('dot' + ('#d8d2c0', '#a8a8a8', '#3a3d44', '#c8b890')[k % 4], (c - 1) * a * 0.60 - 0.0042, 0.0175, -b * 0.50 + r * b * 0.24, (c - 1) * a * 0.60 + 0.0042, 0.0205, -b * 0.50 + r * b * 0.24 + 0.0065, 0.001)
    w.box('dot#c8281c', -a * 0.72, 0.0175, -b * 0.84, -a * 0.72 + 0.008, 0.0205, -b * 0.84 + 0.008, 0.001)


def fill(me, w):
    me.body(w, 'skirt', 'bright', 'panel')
    for k in range(25):
        x = -1.44 + k * 0.12
        w.box('panel', x - 0.014, 0.11, -0.336, x + 0.014, 0.93, -0.309, 0.004)
    # three small sets in the front, in a hole of the slats
    w.box('black', -0.74, 0.28, -0.345, 0.74, 0.80, -0.309, 0.004)
    for j in range(3):
        x = -0.485 + j * 0.485
        w.box('paint' + ('#d8401c', '#d8d0bc', '#5a9a8a')[j], x - 0.215, 0.32, -0.362, x + 0.215, 0.76, -0.340, 0.012); w.box('black', x - 0.185, 0.38, -0.365, x + 0.185, 0.73, -0.360, 0.008)
        rows = [[('開', 0.10, 0.50, ICE, 800), ('Open', 0.64, 0.20, ICE, 700)], [('眠らない', 0.18, 0.28, '#ffd070', 800), ('We never sleep', 0.58, 0.15, '#ffd070', 700)], [('直します', 0.14, 0.28, '#ff90b0', 800), ('We mend it', 0.50, 0.17, '#ff90b0', 700), ('たぶん Probably', 0.74, 0.11, '#ff90b0', 600)]][j]
        me.sign(w, (x, 0.555, -0.3655), 0.345, 0.315, words(('#06202c', '#2a1c06', '#2c0a18')[j], rows), face='-z', glow=0.85, rough=0.08, mat='plate#101418', thick=0.004)
        for q in range(4):
            with w.push(move(x - 0.15 + q * 0.03, 0.350, -0.362) @ rot_x(-90)):
                w.lathe('bright', [(0.008, 0), (0.007, 0.008), (0, 0.009)], 16, crease=40)
    # the patient: its face to those who wait, its back open to whoever mends it
    with w.push(move(-0.42, T, -0.02)):
        w.box('cloth#3a4a52', -0.36, 0, -0.28, 0.36, 0.003, 0.33, 0.001)
        wd, hg = 0.52, 0.42
        for a, b, c, d in ((-wd / 2, 0.012, wd / 2, 0.030), (-wd / 2, hg - 0.018, wd / 2, hg), (-wd / 2, 0.03, -wd / 2 + 0.018, hg - 0.018), (wd / 2 - 0.018, 0.03, wd / 2, hg - 0.018)):
            w.box('wood#6a3a1c', a, b, -0.20, c, d, 0.20, 0.003)
        w.box('paint#2a2420', -wd / 2 + 0.012, 0.024, -0.205, wd / 2 - 0.012, hg - 0.012, -0.190, 0.004)
        me.sign(w, (0.055, 0.215, -0.209), 0.345, 0.285, picture, face='-z', glow=0.9, rough=0.05, mat='plate#101418', thick=0.004)
        w.tube('bright', [(x + 0.055, y + 0.215, -0.209) for x, y in rounded(0.358, 0.298, 0.022, 6)], 0.006, 8, closed=True)
        for k in range(2):
            with w.push(move(-0.185, 0.325 - k * 0.085, -0.205) @ rot_x(-90)):
                w.lathe('bright', [(0.030, 0), (0.028, 0.004), (0.020, 0.006), (0.019, 0.022), (0, 0.023)], 30, crease=40)
        for k in range(6):
            w.box('black', -0.215, 0.085 + k * 0.016, -0.2062, -0.155, 0.092 + k * 0.016, -0.2045)
        for s in (-1, 1):
            w.tube('bright', [(0, hg, 0.05), (s * 0.19, hg + 0.30, 0.10)], 0.0028, 8); ball(w, 'bright', 0.006, (s * 0.19, hg + 0.30, 0.10), 10)
        ball(w, 'black', 0.026, (0, hg, 0.05), 18, (1, 0.7, 1))
        # inside: the neck of the tube with its coil of copper, boards, valves that glow
        with w.push(move(0.05, 0.225, -0.18) @ rot_x(90)):
            w.lathe('dot#26282c', m_.soft([(0.165, 0), (0.150, 0.06), (0.060, 0.17), (0.026, 0.20)], 2) + [(0.024, 0.33), (0, 0.335)], 40, crease=70)
            w.lathe('dot#b06a34', m_.soft([(0.055, 0.155), (0.074, 0.17), (0.066, 0.205), (0.040, 0.215)], 2), 36, crease=60); w.lathe('bright', [(0.030, 0.23), (0.032, 0.235), (0.032, 0.250), (0.026, 0.252)], 24, crease=40)
            w.lathe('dot#d8c8a0', [(0.028, 0.318), (0.030, 0.32), (0.030, 0.345), (0, 0.346)], 24, crease=40)
        w.box('dot#1c5a34', -0.235, 0.050, -0.16, 0.235, 0.054, 0.185, 0.0005)
        for k in range(6):
            x = -0.20 + k * 0.078
            with w.push(move(x, 0.054, 0.125 - 0.05 * (k % 2))):
                if k % 3 == 0:
                    w.lathe('dot#1c2a5a', [(0.016, 0), (0.016, 0.050), (0.013, 0.053), (0, 0.053)], 18, crease=40)
                else:
                    w.lathe('black', [(0.014, 0), (0.014, 0.010), (0, 0.010)], 18, crease=40); w.lathe('lens' + ('#ff8a30' if k != 4 else '#3a2418'), m_.soft([(0.012, 0.010), (0.012, 0.052), (0.004, 0.062), (0, 0.066)], 2), 18, crease=70)
        for k in range(16):
            x, z = float(me.rng.uniform(-0.21, 0.21)), float(me.rng.uniform(0.14, 0.18))
            w.box('dot' + ('#c8a860', '#8a2a1c', '#3a3d44', '#d8c8a0')[k % 4], x - 0.008, 0.054, z - 0.003, x + 0.008, 0.060, z + 0.003, 0.001)
        for k, tone in enumerate(('#c8281c', '#d8a01c', '#1c5aa8', '#e8e2d0')):
            w.tube('rubber' + tone, bend([(-0.16 + 0.05 * k, 0.056, 0.10), (-0.17 + 0.06 * k, 0.16 + 0.03 * k, 0.15), (0.04, 0.24, 0.155)], 0.05, 6), 0.0022, 6)
    # its back, with holes, leans on the other side
    with w.push(move(-0.96, T, 0.14) @ rot_x(14)):
        w.extrude('dot#4a3a2c', rounded(0.46, 0.36, 0.02, 5, 0, 0.185), -0.003, 0.003, 0.001)
        for r in range(5):
            for c in range(12):
                w.box('black', -0.17 + c * 0.029, 0.20 + r * 0.026, -0.0036, -0.152 + c * 0.029, 0.208 + r * 0.026, -0.0028)
        me.sign(w, (0, 0.10, -0.0032), 0.30, 0.085, words('#e8c81c', [('開けるな 夢が出る', 0.12, 0.38, '#16171a', 800), ('Do not open. Dreams inside', 0.60, 0.24, '#16171a', 700)], line='#16171a'), face='-z', mat='plate#e8c81c')
    # a scope, its probe on the patient
    with w.push(move(0.20, T, 0.08) @ rot_y(-8)):
        w.box('paint#5a6a70', -0.17, 0.012, -0.15, 0.17, 0.235, 0.17, 0.008); w.box('panel', -0.160, 0.022, -0.1535, 0.160, 0.225, -0.1495, 0.002)
        me.sign(w, (0.060, 0.135, -0.1535), 0.165, 0.135, wave, face='-z', glow=1.0, rough=0.05, mat='plate#06180e', thick=0.003)
        for r in range(3):
            for c in range(2):
                with w.push(move(-0.125 + c * 0.052, 0.195 - r * 0.055, -0.1535) @ rot_x(-90)):
                    w.lathe('dot#3a3d44', [(0.016, 0), (0.014, 0.014), (0, 0.015)], 20, crease=40); w.box('dot#f0ece0', -0.001, 0.0150, -0.013, 0.001, 0.0156, 0.0)
        for k in range(3):
            with w.push(move(0.010 + k * 0.045, 0.042, -0.1535) @ rot_x(-90)):
                w.lathe('bright', [(0.009, 0), (0.009, 0.012), (0.005, 0.012), (0.005, 0.004), (0, 0.004)], 16, crease=40)
        w.tube('black', bend([(-0.10, 0.235, 0.0), (-0.10, 0.285, 0.0), (0.10, 0.285, 0.0), (0.10, 0.235, 0.0)], 0.02, 4), 0.008, 10)
        w.tube('rubber#101112', [(0.010, 0.042, -0.168), (0.005, 0.020, -0.215), (-0.05, 0.005, -0.25), (-0.17, 0.005, -0.235), (-0.26, 0.010, -0.15), (-0.34, 0.05, 0.0), (-0.37, 0.10, 0.07)], 0.003, 8)
    # an iron in its coil, solder, a basket of remotes
    with w.push(move(0.50, T, 0.13)):
        w.box('black', -0.05, 0, -0.06, 0.05, 0.014, 0.06, 0.004)
        q = np.linspace(0, 10 * np.pi, 120)
        with w.push(move(0, 0.03, -0.03) @ rot_x(-52)):
            w.tube('bright', [(0.019 * np.cos(a), 0.0030 * a, 0.019 * np.sin(a)) for a in q], 0.0018, 6)
            w.lathe('bright', [(0, 0.005), (0.004, 0.02), (0.005, 0.09), (0.011, 0.10)], 14, crease=40); w.lathe('lacquer#c8281c', m_.soft([(0.011, 0.10), (0.014, 0.13), (0.011, 0.20), (0, 0.21)], 2), 20, crease=60)
    me.tape(w, (0.44, T + 0.001, -0.10), 0.034, 'foil', stand=False, wide=0.030)
    with w.push(move(0.52, T, -0.20)):
        for y in (0.012, 0.045, 0.078):
            w.tube('bright', [(x, y, z) for x, z in rounded(0.26 + y * 0.3, 0.17 + y * 0.3, 0.03, 5)], 0.0028, 7, closed=True)
        for k in range(26):
            p = rounded(0.26, 0.17, 0.03, 5); u = rounded(0.2834, 0.1934, 0.03, 5); i = (k * len(p)) // 26
            w.tube('bright', [(p[i][0], 0.008, p[i][1]), (u[i][0], 0.080, u[i][1])], 0.0018, 6)
        for k in range(11):
            with w.push(move(float(me.rng.uniform(-0.06, 0.06)), 0.014 + 0.0085 * k, float(me.rng.uniform(-0.03, 0.03))) @ rot_y(float(me.rng.uniform(0, 180))) @ rot_x(float(me.rng.normal(0, 7)))):
                remote(w, k, me.rng)
        me.sign(w, (0, 0.046, -0.106), 0.20, 0.060, words('#e8e2d0', [('どれでも ¥50', 0.08, 0.46, '#c8281c', 800), ('One of them is yours', 0.62, 0.26, '#16171a', 700)]), face='-z', mat='plate#e8e2d0')
    me.register(w, 0.98, '¥9,800', '#8a8c90'); me.coins(w, 0.78, -0.27, '#22262c'); me.reader(w, 1.28, -0.20); me.bell(w, 1.42, -0.22)
    me.stand(w, 1.33, 0.10, words('#06202c', [('昨夜の夢', 0.08, 0.14, ICE, 800), ('録画します', 0.23, 0.14, ICE, 800), ('We record dreams', 0.45, 0.085, '#e8e2d0', 700), ('一晩 ¥700', 0.62, 0.12, '#ffd070', 800), ('per night', 0.77, 0.075, '#ffd070', 700)]), wide=0.20, tall=0.27, mat='plate#06202c', turn=-6)
    me.tape(w, (-1.34, T, -0.14), 0.045, 'dot#1a1b1e', stand=False, wide=0.018); me.tape(w, (-1.34, T + 0.018, -0.14), 0.045, 'dot#c8281c', stand=False, wide=0.018)


D = Till(fill, 506)
build, age = D.build, D.age
