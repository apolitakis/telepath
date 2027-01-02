"""What else the band keeps in its bay: two cabinets, a head, a keyboard on an ironing board, a microphone. 2.6 x 1.6 x 1.0 m. Front at -z. See garage.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, circle, move, rot_x, rot_y, rot_z, sag

EYES = [((-1.6, 1.5, -2.6), (0, 0.6, 0), 42), ((-1.0, 1.3, -1.1), (-0.75, 0.85, 0), 46), ((0.9, 1.5, -1.0), (0.6, 0.9, 0), 46)]


def knob(w, x, y, z, q=0.011, turn=0.0):
    with w.push(move(x, y, z) @ rot_x(-90) @ rot_y(turn)):
        w.lathe('black', [(q * 1.25, 0), (q * 1.2, 0.003), (q, 0.004), (q * 0.9, 0.015), (0, 0.016)], 20, crease=35); w.box('paint#e8e4d8', -0.0009, 0.0155, -q * 0.9, 0.0009, 0.0170, 0)


def cabinet(w, me, x, y, half, high, cones, name):
    """Cloth of woven plastic over round speakers, piping, corners of steel."""
    d = 0.17
    w.box('leather#16171a', x - half, y, -d, x + half, y + high, d, 0.014); w.box('black', x - half + 0.025, y + 0.025, -d - 0.002, x + half - 0.025, y + high - 0.025, -d + 0.01)
    for cx, cy, q in cones:
        with w.push(move(x + cx, y + cy, -d - 0.003) @ rot_x(-90)):
            w.lathe('rubber#1c1d20', m_.soft([(q, 0.0), (q * 0.97, 0.010), (q * 0.88, 0.011), (q * 0.82, 0.002), (q * 0.36, -0.001)], 1), 40); w.lathe('paint#3a3c40', [(q * 0.36, -0.001), (q * 0.30, 0.008), (0, 0.011)], 26); w.lathe('steel', [(q * 1.08, 0), (q * 1.08, 0.004), (q, 0.004)], 44, crease=35)
    for k in range(int(half * 2 / 0.020)):
        q = x - half + 0.03 + k * 0.020
        if q < x + half - 0.028:
            w.box('cloth#4a4438', q, y + 0.03, -d - 0.020, q + 0.0035, y + high - 0.03, -d - 0.0185)
    for k in range(int(high / 0.020)):
        q = y + 0.034 + k * 0.020
        if q < y + high - 0.032:
            w.box('cloth#4a4438', x - half + 0.03, q, -d - 0.0215, x + half - 0.03, q + 0.0035, -d - 0.0200)
    w.tube('paint#d8d2c0', bend([(x - half + 0.022, y + 0.022, -d - 0.016), (x + half - 0.022, y + 0.022, -d - 0.016), (x + half - 0.022, y + high - 0.022, -d - 0.016), (x - half + 0.022, y + high - 0.022, -d - 0.016)], 0.01, 3), 0.005, 7, closed=True)
    for sx in (-1, 1):
        for sy in (0, 1):
            for sz in (-1, 1):
                ball(w, 'bright', 0.024, (x + sx * (half - 0.010), y + sy * high + (0.010 if sy == 0 else -0.010), sz * (d - 0.010)), 12)
        w.box('black', x + sx * half - 0.006, y + high * 0.5 - 0.05, -0.07, x + sx * half + 0.006, y + high * 0.5 + 0.05, 0.07, 0.004); w.tube('leather#101012', bend([(x + sx * (half + 0.004), y + high * 0.5 + 0.02, -0.06), (x + sx * (half + 0.030), y + high * 0.5 + 0.01, -0.03), (x + sx * (half + 0.030), y + high * 0.5 + 0.01, 0.03), (x + sx * (half + 0.004), y + high * 0.5 + 0.02, 0.06)], 0.02, 4), 0.009, 9)
    me.sign(w, (x - half * 0.42, y + high - 0.075, -d - 0.0225), 0.17, 0.045, words('#101114', [(name, 0.16, 0.62, '#e8e0c8', 800)]), face='-z', rough=0.3, mat='plate#101114', thick=0.002)


def fill(me, w):
    r = me.rng
    # a dolly, a cabinet with four speakers, a head, a towel's worth of dust
    w.box('wood#9a7a50', -1.16, 0.085, -0.20, -0.38, 0.105, 0.20, 0.004)
    for x in (-1.08, -0.46):
        for z in (-0.13, 0.13):
            with w.push(move(x, 0.036, z) @ rot_x(90) @ move(0, -0.012, 0)):
                w.lathe('rubber#1a1a1c', [(0, 0), (0.030, 0), (0.036, 0.005), (0.036, 0.019), (0.030, 0.024), (0, 0.024)], 24, crease=40)
            w.box('zinc', x - 0.03, 0.074, z - 0.03, x + 0.03, 0.085, z + 0.03, 0.002); w.box('zinc', x - 0.016, 0.034, z - 0.020, x + 0.016, 0.076, z - 0.016, 0.001); w.box('zinc', x - 0.016, 0.034, z + 0.016, x + 0.016, 0.076, z + 0.020, 0.001)
    cabinet(w, me, -0.77, 0.107, 0.36, 0.70, [(-0.17, 0.19, 0.125), (0.17, 0.19, 0.125), (-0.17, 0.49, 0.125), (0.17, 0.49, 0.125)], 'KODAMA 木霊')
    with w.push(move(-0.77, 0.809, 0)):
        for x in (-0.28, 0.28):
            for z in (-0.10, 0.10):
                w.box('rubber#141414', x - 0.016, 0, z - 0.016, x + 0.016, 0.013, z + 0.016, 0.003)
        w.box('leather#16171a', -0.33, 0.013, -0.13, 0.33, 0.245, 0.13, 0.012); w.box('paint#c8a85a', -0.305, 0.045, -0.136, 0.305, 0.125, -0.128, 0.002); w.box('cloth#4a4438', -0.305, 0.135, -0.134, 0.305, 0.222, -0.128, 0.002)
        for k in range(8):
            knob(w, -0.215 + 0.052 * k, 0.090, -0.136, turn=float(r.uniform(-130, 130)))
        for k, x in enumerate((-0.275, -0.255)):
            with w.push(move(x, 0.083, -0.136) @ rot_x(-90)):
                w.lathe('bright', [(0.008, 0), (0.008, 0.004), (0.0045, 0.0045), (0.0045, -0.004), (0, -0.004)], 18, crease=35)
        me.light(w, (0.255, 0.085, -0.139), '#ff4a2a', 0.007); w.box('black', 0.272, 0.070, -0.139, 0.290, 0.100, -0.135, 0.002)
        me.sign(w, (0, 0.056, -0.1365), 0.56, 0.014, words('#c8a85a', [('GAIN   BASS   MID   TREBLE   夢 DREAM   ECHO   静 HUSH   ALL', 0.10, 0.78, '#16171a', 700)]), face='-z', rough=0.4, mat='plate#c8a85a', thick=0.0004)
        w.tube('leather#101012', bend([(-0.10, 0.243, 0), (-0.085, 0.272, 0), (0.085, 0.272, 0), (0.10, 0.243, 0)], 0.02, 4), 0.010, 9)
        # cans of tea on it, and headphones for everybody
        for k, (x, tone) in enumerate(((0.20, '#2a7a4a'), (0.265, '#c8a030'))):
            with w.push(move(x, 0.246, 0.05 - 0.05 * k)):
                w.lathe('dot' + tone, [(0.026, 0), (0.033, 0.008), (0.033, 0.104), (0.027, 0.114)], 30, crease=45); w.lathe('bright', [(0.027, 0.114), (0.026, 0.117), (0.023, 0.112), (0, 0.112)], 26, crease=40)
    # the small one, leaning back, with a splitter for eight pairs of headphones
    with w.push(move(0.02, 0.012, 0.03) @ rot_y(-11)):
        cabinet(w, me, 0, 0, 0.215, 0.40, [(0.0, 0.16, 0.135)], 'mimi 耳')
        w.box('paint#22252a', -0.15, 0.402, -0.11, 0.15, 0.446, 0.07, 0.005)
        for k in range(8):
            x = -0.122 + 0.035 * k; knob(w, x, 0.433, -0.110, 0.0065, float(r.uniform(-120, 120)))
            with w.push(move(x, 0.415, -0.110) @ rot_x(-90)):
                w.lathe('bright', [(0.006, 0), (0.006, 0.003), (0.0035, 0.0035), (0, -0.003)], 14, crease=35)
        for k, a in ((1, -30), (4, 25), (6, 70)):
            x = -0.122 + 0.035 * k; w.tube('rubber#121315', bend([(x, 0.415, -0.108), (x, 0.413, -0.165), (x + 0.02 * (k - 3), 0.15, -0.235), (x + 0.05 * (k - 3), 0.005, -0.30), (x + 0.12 * (k - 3), 0.004, -0.42)], 0.05, 6), 0.0028, 7)
    for x, z, a in ((-0.22, -0.40, 20), (0.34, -0.36, -40)):
        with w.push(move(x, 0.008, z) @ rot_y(a)):
            w.tube('black', [(0.085 * np.cos(q), 0.018, 0.10 * np.sin(q)) for q in np.linspace(0.25, np.pi - 0.25, 24)], 0.007, 8)
            for s in (-1, 1):
                with w.push(move(s * 0.083, 0.030, 0.015) @ rot_z(s * 78)):
                    w.lathe('leather#1a1a1c', m_.soft([(0.018, -0.018), (0.040, -0.016), (0.042, 0.0), (0.030, 0.014), (0, 0.016)], 2), 26)
    # an ironing board with a keyboard on it
    with w.push(move(0.82, 0, 0.06)):
        for s in (-1, 1):
            w.tube('paint#c8ccd0', [(-0.40, 0.012, s * 0.13), (0.30, 0.82, s * 0.07)], 0.011, 10); w.tube('paint#c8ccd0', [(0.40, 0.012, s * 0.15), (-0.28, 0.82, s * 0.09)], 0.011, 10)
        for x, q in ((-0.40, 0.17), (0.40, 0.19)):
            w.tube('paint#c8ccd0', [(x, 0.012, -q), (x, 0.012, q)], 0.011, 10)
            for s in (-1, 1):
                ball(w, 'rubber#c83a2a', 0.016, (x, 0.014, s * q), 10)
        u = np.linspace(-0.60, 0.60, 40); half = np.interp(u, [-0.60, -0.57, -0.45, -0.2, 0.55, 0.60], [0.02, 0.06, 0.11, 0.165, 0.165, 0.14])
        ring = [(a, -b) for a, b in zip(u, half)] + [(a, b) for a, b in zip(u[::-1], half[::-1])]
        with w.push(move(0, 0.822, 0) @ rot_x(90) @ move(0, 0, -0.022)):
            w.extrude('cloth#6a9ab0', ring, 0, 0.022)
        with w.push(move(0.04, 0.846, -0.01)):
            w.box('dot#22252a', -0.49, 0, -0.145, 0.49, 0.045, 0.135, 0.008); w.box('dot#a83a2a', -0.485, 0.0452, 0.095, 0.485, 0.0468, 0.128)
            n = 35; wide = 0.94 / n
            for k in range(n):
                x = -0.47 + k * wide; down = 0.004 if k in (12, 16, 19) else 0
                w.box('dot#eae6da', x + 0.0007, 0.040, -0.140, x + wide - 0.0007, 0.056 - down, -0.010, 0.0012)
                if k % 7 not in (2, 6) and k < n - 1:
                    w.box('dot#16171a', x + wide - 0.0068, 0.046, -0.098, x + wide + 0.0068, 0.0665, -0.010, 0.0015)
            for k in range(9):
                with w.push(move(-0.43 + 0.05 * k, 0.045, 0.040)):
                    w.lathe('black', [(0.012, 0), (0.010, 0.015), (0, 0.016)], 18, crease=35)
            with w.push(move(0.20, 0.0455, 0.045) @ rot_x(-90)):
                me.sign(w, (0, 0, 0), 0.16, 0.050, words('#0c1a14', [('夢 04 Rain in E', 0.24, 0.42, '#7affb0', 700)]), face='+z', glow=0.9, mat='plate#0c1a14', thick=0.0006)
            for k in range(10):
                w.box('dot#c8c4b8' if k % 4 else 'dot#e87a3a', 0.305 + 0.032 * (k % 5), 0.045, 0.028 + 0.026 * (k // 5), 0.328 + 0.032 * (k % 5), 0.050, 0.045 + 0.026 * (k // 5), 0.001)
    # a microphone on a boom, a sock over it
    with w.push(move(0.36, 0, 0.30)):
        w.lathe('steel', [(0.125, 0), (0.128, 0.010), (0.11, 0.022), (0.03, 0.030), (0, 0.030)], 44, crease=30); w.tube('bright', [(0, 0.03, 0), (0, 1.28, 0)], 0.010, 12); w.lathe('black', [(0.018, 0.78), (0.018, 0.86), (0, 0.86)], 18, crease=35)
        ball(w, 'black', 0.022, (0, 1.29, 0), 14); w.tube('bright', [(0.10, 1.19, 0.16), (-0.18, 1.47, -0.30)], 0.0075, 10); ball(w, 'black', 0.024, (0.11, 1.18, 0.175), 14)
        with w.push(move(-0.18, 1.47, -0.30) @ rot_y(31) @ rot_x(62)):
            w.tube('black', [(0, 0.0, 0), (0, -0.01, 0.10)], 0.012, 12); w.tube('cloth#c83a4a', [(0, 0.005, -0.10), (0, 0.004, -0.06), (0, 0.0, 0.02)], 0.026, 16, taper=[0.7, 1.05, 0.75]); w.tube('cloth#e8e2d4', [(0, 0.004, -0.045), (0, 0.003, -0.030)], 0.0275, 16)
        w.tube('rubber#121315', bend([(-0.14, 1.44, -0.22), (-0.03, 1.27, -0.02), (0.012, 0.9, 0.012), (0.014, 0.10, 0.02), (0.05, 0.006, 0.14), (-0.20, 0.006, 0.18), (-0.50, 0.006, 0.05)], 0.05, 5), 0.0032, 7)


D = Court(fill, 543)
build, age = D.build, D.age
