"""The New Year's lottery: a drum to turn, a tray for the ball, a bell for the winner, and what one could win. See mall.md."""
import numpy as np
import stall as m_
from carriage import words
from kit import ball, bend, circle, move, rot_x, rot_y, rot_z, rounded
from mall import SCALE, Hall, curtain, print_rows

EYES = [((-1.7, 1.8, -3.1), (0, 1.1, 0), 40), ((0.3, 1.5, -1.6), (-0.15, 1.05, 0), 42), ((0.9, 1.4, -1.5), (0.6, 0.95, 0), 44)]
BEVEL, NEAR, FAR, GLOW = 0.002, 0.06, 0.25, 2.0
T = 0.78
RED, MILK = '#a81a14', '#ece8dc'


def fill(me, w):
    # a folding table under cloth in red and white
    w.box('wood#6a4a2c', -0.95, T - 0.04, -0.38, 0.95, T - 0.012, 0.38, 0.003)
    for x in (-0.88, 0.88):
        for z in (-0.31, 0.31):
            w.tube('pipe', [(x, 0, z), (x, T - 0.04, z)], 0.014, 10)
            with w.push(move(x, 0, z)):
                w.lathe('rubber#101112', [(0.019, 0), (0.019, 0.03), (0.014, 0.035)], 14)
    w.box('cloth' + RED, -0.965, T - 0.010, -0.395, 0.965, T, 0.395, 0.004)
    n = 12
    for k in range(n):
        x0 = -0.965 + k * 1.93 / n
        curtain(w, 'cloth' + (RED if k % 2 == 0 else MILK), x0, x0 + 1.93 / n, 0.10, T - 0.002, -0.402, 1.0, 0.016)
    for s in (-1, 1):
        for k in range(5):
            a, b = -0.395 + k * 0.158, -0.395 + (k + 1) * 0.158
            with w.push(rot_y(90 * s)):
                # on the sides, seen from there
                curtain(w, 'cloth' + (RED if k % 2 else MILK), a, b, 0.10, T - 0.002, -0.970, 1.0, 0.014)
    me.sign(w, (0, 0.47, -0.430), 1.10, 0.36, words(MILK, [('福引', 0.05, 0.56, RED, 800, 0.05), ('新春', 0.10, 0.22, '#16171a', 800, 0.58), ('NEW YEAR', 0.33, 0.14, '#16171a', 800, 0.58), ('LUCKY DRAW', 0.49, 0.15, RED, 800, 0.58), ('はずれなし Every ball wins something', 0.76, 0.14, '#16171a', 700)], line=RED), face='-z', mat='plate' + MILK, thick=0.004)
    # the drum: eight sides of wood on a stand, a crank, one golden ball in the tray
    with w.push(move(-0.28, T, 0.06)):
        for z in (-0.17, 0.17):
            w.box('wood#8a5a30', -0.20, 0, z - 0.018, 0.20, 0.028, z + 0.018, 0.004)
            for s in (-1, 1):
                w.beam('wood#8a5a30', (s * 0.15, 0.02, z), (s * 0.012, 0.30, z), 0.030, 0.024, 0.003)
            with w.push(move(0, 0.30, z) @ rot_x(90)):
                w.lathe('wood#6a4020', [(0.035, -0.016), (0.035, 0.016), (0, 0.016)], 24, crease=40)
                w.lathe('wood#6a4020', [(0, -0.016), (0.035, -0.016)], 24, crease=40)
        w.tube('bright', [(0, 0.30, -0.30), (0, 0.30, 0.22)], 0.009, 14)
        with w.push(move(0, 0.30, 0) @ rot_z(11)):
            p = circle(0.205, 8, start=np.pi / 8)
            w.extrude('wood#b07a40', p, -0.135, 0.135, 0.004)
            for q in range(8):
                c = (p[q] + p[(q + 1) % 8]) / 2
                with w.push(rot_z(np.degrees(np.arctan2(c[1], c[0])) - 90)):
                    y = np.linalg.norm(c)
                    for z in (-0.115, 0.115):
                        w.box('brass', -0.072, y, z - 0.012, 0.072, y + 0.0022, z + 0.012, 0.0005)
                        for x in (-0.06, 0.06):
                            ball(w, 'brass', 0.0035, (x, y + 0.002, z), 8)
                    if q == 5:
                        with w.push(move(0, y, 0)):
                            w.lathe('brass', [(0.020, 0), (0.020, 0.010), (0.013, 0.012), (0.012, 0.002), (0, 0.002)], 24, crease=40)
            me.sign(w, (0, 0, -0.1352), 0.15, 0.15, words('#b07a40', [('福', 0.06, 0.86, RED, 800)]), face='-z', mat='plate#b07a40', thick=0.0008, rough=0.5)
        # the crank
        w.tube('bright', bend([(0, 0.30, -0.30), (0, 0.30, -0.315), (0.10, 0.215, -0.315)], 0.01, 4), 0.008, 12)
        w.tube('wood#3a2010', [(0.10, 0.215, -0.300), (0.10, 0.215, -0.400)], 0.014, 16)
    with w.push(move(-0.30, T, -0.285)):
        m_.tray(w, 'wood#8a5a30', -0.15, 0.15, -0.075, 0.065, high=0.030, thick=0.010, floor='cloth#1c3a6a')
        ball(w, 'brass', 0.0085, (0.03, 0.016, -0.02), 20)
    # a bell with a wooden handle
    with w.push(move(0.08, T, -0.18) @ rot_z(0)):
        w.lathe('brass', m_.soft([(0.062, 0.0), (0.060, 0.008), (0.046, 0.030), (0.040, 0.065), (0.030, 0.085), (0.012, 0.092)], 2), 36, crease=70)
        w.lathe('wood#3a2010', m_.soft([(0.010, 0.090), (0.016, 0.115), (0.011, 0.150), (0.015, 0.195), (0.0, 0.205)], 2), 20, crease=70)
    # prizes: a jar with a day in it, tissues in towers, noodles, a daruma with one eye
    for k in range(11):
        row = k % 4
        with w.push(move(0.36 + row * 0.125, T + 0.055 * (k // 4), 0.20 + float(me.rng.normal(0, 0.004))) @ rot_y(float(me.rng.normal(0, 3)))):
            tone = ('#d8d4c8', '#a8c8d8', '#e0b8c0')[k % 3]
            w.box('dot' + tone, -0.057, 0, -0.055, 0.057, 0.052, 0.055, 0.005); w.box('dot#ffffff', -0.030, 0.052, -0.010, 0.030, 0.054, 0.010, 0.001)
    with w.push(move(0.72, T, -0.14)):
        ball(w, 'lacquer#b01c10', 0.088, (0, 0.078, 0), 34, (1.0, 0.95, 0.95))
        ball(w, 'dot#e8d8c0', 0.056, (0, 0.096, -0.040), 26, (1.0, 0.86, 0.90))
        for s in (-1, 1):
            ball(w, 'dot#ffffff', 0.019, (s * 0.021, 0.106, -0.079), 16, (1, 1, 0.55))
            w.tube('fold', [(s * 0.005, 0.126, -0.089), (s * 0.022, 0.133, -0.084), (s * 0.044, 0.120, -0.072)], 0.0035, 8)
            w.tube('fold', [(s * 0.008, 0.080, -0.091), (s * 0.028, 0.074, -0.083), (s * 0.040, 0.088, -0.074)], 0.0028, 8)
        ball(w, 'fold', 0.0085, (-0.021, 0.106, -0.0885), 12, (1, 1, 0.5))
        w.tube('brass', [(-0.045, 0.022, -0.068), (0, 0.030, -0.084), (0.045, 0.022, -0.068)], 0.003, 8)
    me.sign(w, (0.72, T + 0.012, -0.268), 0.20, 0.05, words(MILK, [('片目は まだ One eye to go', 0.20, 0.52, '#16171a', 700)]), face='-z')
    for k in range(3):
        with w.push(move(0.38 + k * 0.10, T, -0.16 + 0.02 * (k % 2))):
            tone = (RED, '#c8a020', '#1c5a3a')[k]
            w.lathe('dot' + tone, [(0.034, 0), (0.048, 0.088), (0.050, 0.092), (0.050, 0.096), (0, 0.097)], 28, crease=40)
            w.lathe('dot#e8e2d0', [(0.0395, 0.030), (0.0452, 0.066)], 28)
    # the board behind: what there is to win
    for s in (-1, 1):
        w.box('wood#8a5a30', s * 0.90 - 0.022, 0, 0.42, s * 0.90 + 0.022, 2.20, 0.464, 0.003)
        w.beam('wood#8a5a30', (s * 0.90, 0.02, 0.44), (s * 0.90, 0.55, 0.44), 0.03, 0.03)
    w.box('wood#8a5a30', -0.98, 1.18, 0.425, 0.98, 2.14, 0.445, 0.003)
    me.sign(w, (0, 1.62, 0.425), 1.86, 0.90, prizes, face='-z', mat='plate' + MILK, rough=0.5, thick=0.002)
    # paper in the colors of the day along the top, and two lanterns
    for k in range(23):
        x = -0.97 + k * 0.088
        w.poly('dot' + (RED, MILK, '#c8a020')[k % 3], [(x - 0.040, 2.205, 0.418), (x + 0.040, 2.205, 0.418), (x, 2.115, 0.414)], np.array([0, 0, -1.0]))
    w.tube('rope#d8d0b8', [(-1.0, 2.207, 0.42), (1.0, 2.207, 0.42)], 0.003, 6)
    for s in (-1, 1):
        with w.push(move(s * 0.90, 1.86, 0.30)):
            y = np.linspace(-0.13, 0.13, 27); body = [(0.050 + 0.062 * np.sqrt(max(0, 1 - (q / 0.135) ** 2)) + (0.0025 if k % 2 else 0), q) for k, q in enumerate(y)]
            w.lathe('lens#d83018', body, 32, crease=70)
            for q in (-0.145, 0.130):
                w.lathe('fold', [(0.0, q), (0.056, q), (0.056, q + 0.016), (0.0, q + 0.016)], 28, crease=40)
            w.tube('rope#201c18', [(0, 0.146, 0), (0, 0.24, 0.02), (0, 0.34, 0.11)], 0.003, 6)
    me.sign(w, (-0.90, 1.86, 0.184), 0.085, 0.14, words('#d83018', [('福', 0.02, 0.48, '#16100c', 800), ('引', 0.50, 0.48, '#16100c', 800)]), face='-z', glow=0.7, mat='plate#d83018', thick=0.001)
    me.sign(w, (0.90, 1.86, 0.184), 0.085, 0.14, words('#d83018', [('福', 0.02, 0.48, '#16100c', 800), ('引', 0.50, 0.48, '#16100c', 800)]), face='-z', glow=0.7, mat='plate#d83018', thick=0.001)


def prizes(d, w, h):
    d.rectangle((0, 0, w, h), MILK); d.rectangle((0, 0, w, h * 0.17), RED)
    rows = (('一等', '1st', '休日 一日分', 'One day off', '#c8a020', '残り 0'), ('二等', '2nd', '思い出 一瓶', 'A jar of memory', '#a81a14', '残り 1'), ('三等', '3rd', 'カップ麺', 'Instant noodles', '#1c5a8a', '残り 12'), ('四等', '4th', 'ティッシュ', 'Tissues', '#3a8a4a', '残り 999'))
    print_rows(d, w, h, [('景品 PRIZES', 0.025, 0.12, '#ffffff', 800)])
    for k, (jp, en, a, b, tone, left) in enumerate(rows):
        y = 0.19 + k * 0.20
        d.ellipse((w * 0.025, h * (y + 0.015), w * 0.025 + h * 0.165, h * (y + 0.18)), tone)
        from type import write
        write(d, jp, w * 0.025 + h * 0.0825, h * (y + 0.040), int(h * 0.065), '#ffffff', weight=800, middle=True); write(d, en, w * 0.025 + h * 0.0825, h * (y + 0.112), int(h * 0.045), '#ffffff', weight=700, middle=True)
        write(d, a, w * 0.135, h * (y + 0.045), int(h * 0.095), '#16171a', weight=800); write(d, b, w * 0.50, h * (y + 0.065), int(h * 0.070), '#16171a', weight=700)
        write(d, left + ' left', w * 0.80, h * (y + 0.075), int(h * 0.050), tone if k else '#a81a14', weight=700)
        d.line((w * 0.13, h * (y + 0.19), w * 0.98, h * (y + 0.19)), '#c8c0ac', 3)
        if k == 0:
            d.line((w * 0.135, h * (y + 0.10), w * 0.78, h * (y + 0.10)), '#a81a14', 9)


D_ = Hall(fill, 416)
build, age = D_.build, D_.age
