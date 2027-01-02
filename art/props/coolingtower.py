"""What cools a whole building, on its roof: louvers all round, a fan in a ring, pipes, a ladder. 3.0 x 2.3 x 2.2 m. The ladder at -z. See roofs.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, circle, move, rot_x, rot_y, rot_z

EYES = [((-2.6, 2.3, -3.6), (0, 1.0, 0), 48), ((0.9, 3.1, -1.9), (0.1, 1.95, 0), 52), ((-1.2, 1.2, -2.2), (-0.7, 0.7, -0.9), 48)]
SKIN, H, A, B = '#8e948e', 1.90, 1.50, 1.10


def fill(me, w):
    r = me.rng
    # feet with springs, a frame, a basin
    for x in (-1.25, 0, 1.25):
        for z in (-0.90, 0.90):
            w.box('steel', x - 0.10, 0, z - 0.10, x + 0.10, 0.015, z + 0.10, 0.002)
            w.tube('steel', [(x + 0.045 * np.cos(a), 0.018 + 0.0085 * a / 6.28 * 1.6, z + 0.045 * np.sin(a)) for a in np.linspace(0, 6.28 * 5, 70)], 0.007, 6); w.box('steel', x - 0.08, 0.088, z - 0.08, x + 0.08, 0.100, z + 0.08, 0.002)
    for z in (-0.90, 0.90):
        w.box('zinc', -A, 0.10, z - 0.05, A, 0.16, z + 0.05, 0.003)
    w.box('lacquer' + SKIN, -A, 0.16, -B, A, 0.34, B, 0.012); w.box('black', -A + 0.10, 0.34, -B + 0.10, A - 0.10, H - 0.10, B - 0.10)
    for x in (-A, -0.50, 0.50, A):
        for z in (-B, B):
            w.box('lacquer' + SKIN, max(-A, x - 0.045), 0.34, z if z < 0 else z - 0.05, min(A, x + 0.045), H - 0.16, z + 0.05 if z < 0 else z, 0.004)
    for x in (-A, A - 0.05):
        w.box('lacquer' + SKIN, x, 0.34, -0.065, x + 0.05, H - 0.16, 0.025, 0.004)
    w.box('lacquer' + SKIN, -A, H - 0.18, -B, A, H, B, 0.012)
    # louvers, some bent, one gone
    for k in range(13):
        y = 0.37 + k * 0.1045
        for x0, x1 in ((-A + 0.045, -0.545), (-0.455, 0.455), (0.545, A - 0.045)):
            for z, s in ((-B, -1), (B, 1)):
                if (k, x0 > 0.5, s) == (8, True, -1):
                    continue
                d = float(r.normal(0, 0.004)); w.beam('lacquer' + SKIN, (x0, y + 0.03 + d, z - s * 0.055), (x1, y + 0.03 - d, z - s * 0.055), 0.095, 0.004, 0.001, up=(0, 0.72, s * 0.70))
        for z0, z1 in ((-B + 0.05, -0.07), (0.03, B - 0.05)):
            for s in (-1, 1):
                w.beam('lacquer' + SKIN, (s * (A - 0.055), y + 0.03, z0), (s * (A - 0.055), y + 0.03, z1), 0.095, 0.004, 0.001, up=(s * 0.70, 0.72, 0))
    # the ring and its fan, a guard of wire, the motor on a bridge
    q = 0.86
    w.lathe('lacquer' + SKIN, [(q + 0.06, H), (q + 0.035, H + 0.05), (q + 0.02, H + 0.30), (q + 0.055, H + 0.36), (q + 0.050, H + 0.372), (q - 0.005, H + 0.34), (q - 0.01, H + 0.02)], 72, crease=35)
    w.lathe('black', [(q, H + 0.004), (0, H + 0.004)], 48)
    for k in range(12):
        a = k * np.pi / 6
        with w.push(move((q + 0.035) * np.cos(a), H + 0.17, (q + 0.035) * np.sin(a)) @ rot_y(-np.degrees(a))):
            w.box('lacquer' + SKIN, -0.02, -0.16, -0.012, 0.022, 0.16, 0.012, 0.003)
    for k in range(6):
        with w.push(move(0, H + 0.20, 0) @ rot_y(k * 60 + 11)):
            def blade(p, u, t):
                wide = 0.15 + 0.13 * t; tilt = np.radians(38 - 18 * t); c = (u - 0.5) * wide
                return np.stack([0.12 + (q - 0.15) * t, c * np.sin(tilt) + 0.02 * np.sin(np.pi * u), c * np.cos(tilt) + 0.05 * t], 1)
            w.grid('steel', (0, 0, 0), (0, 0, 1), (1, 0, 0), 8, 14, bend=lambda p, u, t, f=blade: f(p, u, t)); w.beam('steel', (0.05, 0, 0), (0.20, 0, 0), 0.05, 0.016, 0.003)
    w.lathe('dark', [(0.14, H + 0.10), (0.14, H + 0.27), (0.10, H + 0.31), (0, H + 0.32)], 30, crease=30)
    for t in np.linspace(0.14, 1.0, 11):
        w.tube('bright', [((q + 0.045) * t * np.cos(a), H + 0.385 + 0.035 * (1 - t * t), (q + 0.045) * t * np.sin(a)) for a in np.linspace(0, 6.2832, 60, endpoint=False)], 0.0035, 6, closed=True)
    for k in range(8):
        a = k * np.pi / 4 + 0.2; w.tube('bright', [((q + 0.05) * t * np.cos(a), H + 0.379 + 0.035 * (1 - t * t), (q + 0.05) * t * np.sin(a)) for t in np.linspace(0.05, 1, 9)], 0.006, 7)
    # pipes wrapped in foil with a valve each, a box with switches, a ladder, warnings
    for s, tone in ((-1, '#2a5a9a'), (1, '#a83a2a')):
        x = -0.98 + 0.17 * s
        w.tube('foil', bend([(x, 0.24, -B + 0.02), (x, 0.24, -B - 0.22), (x, 0.0, -B - 0.22)], 0.11, 7), 0.062, 20)
        with w.push(move(x, 0.24, -B - 0.01) @ rot_x(-90)):
            w.lathe('steel', [(0.095, 0), (0.095, 0.022), (0, 0.022)], 28, crease=30)
            for k in range(8):
                a = k * np.pi / 4; ball(w, 'bright', 0.010, (0.079 * np.cos(a), 0.026, 0.079 * np.sin(a)), 8)
        w.tube('dot' + tone, [(x + 0.0665 * np.cos(a), 0.10, -B - 0.22 + 0.0665 * np.sin(a)) for a in np.linspace(0, 6.28, 24, endpoint=False)], 0.012, 6, closed=True)
        w.tube('brass', [(x, 0.30, -B - 0.12), (x, 0.38, -B - 0.12)], 0.011, 10); w.tube('lacquer' + tone, [(x + 0.052 * np.cos(a), 0.385, -B - 0.12 + 0.052 * np.sin(a)) for a in np.linspace(0, 6.28, 24, endpoint=False)], 0.007, 8, closed=True)
        for a in (0, 1.57):
            w.tube('lacquer' + tone, [(x - 0.05 * np.cos(a), 0.385, -B - 0.12 - 0.05 * np.sin(a)), (x + 0.05 * np.cos(a), 0.385, -B - 0.12 + 0.05 * np.sin(a))], 0.005, 7)
    w.box('paint#c8ccc8', -0.24, 0.92, -B - 0.15, 0.20, 1.46, -B + 0.0, 0.006); w.box('black', -0.225, 0.935, -B - 0.1525, 0.185, 1.445, -B - 0.149); w.box('paint#c8ccc8', -0.220, 0.940, -B - 0.156, 0.180, 1.440, -B - 0.151, 0.003); w.box('bright', 0.140, 1.14, -B - 0.168, 0.158, 1.24, -B - 0.155, 0.002)
    me.sign(w, (-0.03, 1.33, -B - 0.156), 0.30, 0.13, words('#f0c81c', [('危険 高圧', 0.10, 0.46, '#16171a', 800), ('Danger. High voltage', 0.64, 0.22, '#16171a', 700)], line='#16171a'), face='-z', rough=0.4, mat='plate#f0c81c')
    for k, tone in enumerate(('#30ff70', '#ffb030', '#ff3020')):
        with w.push(move(-0.15 + 0.07 * k, 1.20, -B - 0.155) @ rot_x(-90)):
            w.lathe('bright', [(0.018, 0), (0.016, 0.006), (0.012, 0.007)], 18, crease=40)
        me.light(w, (-0.15 + 0.07 * k, 1.20, -B - 0.162), tone if k == 0 else '#3a2a20', 0.010)
    w.tube('rubber#101112', bend([(-0.02, 0.93, -B - 0.07), (-0.02, 0.06, -B - 0.07), (-0.02, 0.03, -B - 0.34)], 0.05, 5), 0.016, 10)
    for x in (0.86, 1.22):
        w.tube('zinc', bend([(x, 0.0, -B - 0.16), (x, H + 0.55, -B - 0.16), (x, H + 0.55, -B + 0.20), (x, H + 0.0, -B + 0.20)], 0.10, 6), 0.019, 12)
        for y in (0.5, 1.5):
            w.box('zinc', x - 0.015, y, -B - 0.16, x + 0.015, y + 0.03, -B + 0.02, 0.002)
    for k in range(8):
        w.tube('zinc', [(0.86, 0.22 + 0.24 * k, -B - 0.16), (1.22, 0.22 + 0.24 * k, -B - 0.16)], 0.013, 10)
    me.sign(w, (-1.02, 1.60, -B - 0.004), 0.70, 0.26, words(SKIN, [('冷却塔 2', 0.08, 0.50, '#1c2a3a', 800, 0.04), ('Cooling tower 2', 0.64, 0.24, '#1c2a3a', 700, 0.04)]), face='-z', rough=0.5, mat='plate' + SKIN)


D = Court(fill, 534)
build, age = D.build, D.age
