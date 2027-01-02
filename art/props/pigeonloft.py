"""A loft for homing pigeons on a roof, and the ones that are home. 2.2 x 2.2 x 1.5 m. Front at -z. See roofs.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z

EYES = [((-1.9, 1.9, -2.6), (0, 1.05, 0), 46), ((0.25, 1.75, -1.55), (-0.25, 1.35, 0), 48), ((0.9, 2.5, -1.7), (0.2, 2.0, 0), 42)]
WOOD, GREEN = '#8a6a48', '#4a6a5a'


def pigeon(w, rng, pose=0, tone=0):
    """One bird, looking toward -z. pose 0 stands, 1 sits puffed up, 2 pecks."""
    body, neck, wing = (('#7a8088', '#3a5a58', '#8a9098'), ('#d8d4cc', '#c8c0b8', '#e0dcd4'), ('#5a4a44', '#4a3a5a', '#7a6458'))[tone % 3]
    tip = (0, 10, 42)[pose]
    y0 = 0.0 if pose == 1 else 0.045
    if pose != 1:
        for s in (-1, 1):
            w.tube('dot#b04a3a', [(s * 0.018, 0.05, 0.0), (s * 0.020, 0.004, -0.004)], 0.0032, 7)
            for a in (-28, 0, 28):
                w.tube('dot#b04a3a', [(s * 0.020, 0.0035, -0.004), (s * 0.020 + 0.022 * np.sin(np.radians(a)), 0.002, -0.004 - 0.022 * np.cos(np.radians(a)))], 0.0022, 5)
            w.tube('dot#b04a3a', [(s * 0.020, 0.0035, -0.004), (s * 0.020, 0.002, 0.012)], 0.0022, 5)
    fat = 1.18 if pose == 1 else 1.0
    with w.push(move(0, y0 + 0.055 * fat, 0) @ rot_x(tip if pose == 2 else -14)):
        ball(w, 'dot' + body, 0.060, (0, 0, 0.004), 22, (0.92 * fat, 0.95 * fat, 1.45))
        for s in (-1, 1):
            def fold(p, u, t, s=s):
                a = (u - 0.5) * 1.9; r0 = 0.0605 * fat * (1 - 0.75 * np.clip(t - 0.45, 0, 1) ** 1.4)
                return np.stack([s * r0 * np.cos(a) * 0.96, 0.010 + r0 * np.sin(a) * 0.85 * (1 - 0.4 * t) + 0.006 * t, -0.050 + 0.190 * t], 1)
            a, b = ((1, 0, 0), (0, 1, 0)) if s > 0 else ((0, 1, 0), (1, 0, 0))
            w.grid('dot' + wing, (0, 0, 0), a, b, 12, 12, bend=(lambda p, u, t, f=fold: f(p, u, t)) if s > 0 else (lambda p, u, t, f=fold: f(p, t, u)))
            for k in range(2):
                w.beam('dot#1c1e22', (s * 0.0600 * fat, 0.030, 0.030 + 0.030 * k), (s * 0.0585 * fat, -0.022, 0.050 + 0.030 * k), 0.003, 0.009, 0.001)
        for k in range(5):
            w.beam('dot' + ('#1c1e22' if tone != 1 else '#c8c0b8'), ((k - 2) * 0.008, 0.004, 0.070), ((k - 2) * 0.015, -0.004, 0.155), 0.013, 0.0022, 0.0008)
        up = 0.045 if pose == 1 else 0.082
        w.tube('dot' + neck, [(0, 0.012, -0.048), (0, 0.040, -0.072), (0, up + 0.012, -0.078)], 0.032, 16, taper=[1.25, 0.95, 0.72])
        ball(w, 'dot' + neck, 0.026, (0, up + 0.022, -0.084), 16, (0.9, 0.95, 1.15))
        w.beam('dot#3a3438', (0, up + 0.018, -0.108), (0, up + 0.010, -0.133), 0.007, 0.006, 0.002); ball(w, 'dot#e8e4dc', 0.0055, (0, up + 0.023, -0.112), 8)
        for s in (-1, 1):
            ball(w, 'dot#d86a1c', 0.0055, (s * 0.0215, up + 0.027, -0.092), 9, (0.5, 1, 1)); ball(w, 'black', 0.0030, (s * 0.0240, up + 0.027, -0.0925), 7, (0.5, 1, 1))


def fill(me, w):
    r = me.rng
    for x in (-1.0, 1.0):
        for z in (-0.50, 0.50):
            w.box('wood#5a4430', x - 0.045, 0, z - 0.045, x + 0.045, 0.62 if z > 0 else 0.62, z + 0.045, 0.004)
    w.beam('wood#5a4430', (-1.0, 0.12, 0.50), (1.0, 0.55, 0.50), 0.03, 0.07, 0.003)
    w.box('wood' + WOOD, -1.08, 0.60, -0.58, 1.08, 0.66, 0.58, 0.004)
    # walls of boards, painted long ago
    for k in range(9):
        y = 0.66 + k * 0.132
        w.box('lacquer' + GREEN, -1.05, y, 0.50, 1.05, y + 0.128, 0.522, 0.003)
        for s in (-1, 1):
            w.box('lacquer' + GREEN, s * 1.05 - 0.011, y, -0.50, s * 1.05 + 0.011, y + 0.128, 0.50, 0.003)
    for x in (-1.04, -0.02, 1.04):
        w.box('wood' + WOOD, x - 0.03, 0.66, -0.53, x + 0.03, 1.86, -0.47, 0.003)
    for y in (0.66, 1.80):
        w.box('wood' + WOOD, -1.07, y, -0.53, 1.07, y + 0.06, -0.47, 0.003)
    # left: wire, perches behind it. Right: boxes with a hole for each
    for k in range(25):
        x = -1.0 + 0.0395 * k; w.tube('bright', [(x, 0.72, -0.503), (x, 1.80, -0.503)], 0.0014, 4, caps=False)
    for k in range(28):
        y = 0.73 + 0.0385 * k; w.tube('bright', [(-1.01, y, -0.505), (-0.05, y, -0.505)], 0.0014, 4, caps=False)
    for y, z in ((1.05, -0.12), (1.38, 0.15)):
        w.tube('wood#a08058', [(-1.04, y, z), (-0.02, y, z)], 0.016, 10)
    w.box('wood#6a5238', -0.035, 0.66, -0.47, 0.0, 1.80, 0.50)
    for k, (x, y, z, p, t) in enumerate(((-0.82, 1.066, -0.12, 0, 0), (-0.60, 1.066, -0.12, 1, 2), (-0.28, 1.066, -0.12, 0, 1), (-0.70, 1.396, 0.15, 1, 0), (-0.38, 1.396, 0.15, 1, 1), (-0.55, 0.66, -0.25, 2, 0))):
        with w.push(move(x, y, z) @ rot_y(float(r.normal(0, 28)))):
            pigeon(w, r, p, t)
    for i in range(3):
        for j in range(3):
            x0, y0 = 0.03 + 0.335 * i, 0.72 + 0.36 * j
            w.box('wood#9a7a54', x0, y0, 0.0, x0 + 0.325, y0 + 0.012, -0.0 + 0.48) ; w.box('wood#9a7a54', x0, y0, -0.47, x0 + 0.325, y0 + 0.016, 0.0)
            w.box('wood#8a6a48', x0 + 0.325, y0, -0.47, x0 + 0.335, y0 + 0.36, 0.48); w.box('wood#9a7a54', x0, y0 + 0.016, -0.480, x0 + 0.325, y0 + 0.075, -0.468, 0.002)
            me.sign(w, (x0 + 0.162, y0 + 0.046, -0.480), 0.10, 0.040, words('#e8dcc0', [(('月', '火', '水', '木', '金', '土', '日', '昨日', '空')[j * 3 + i], 0.08, 0.84, '#8a1a14', 800)]), face='-z', rough=0.8, mat='plate#e8dcc0', thick=0.001)
            if (i, j) in ((0, 1), (2, 0), (1, 2)):
                with w.push(move(x0 + 0.16, y0 + 0.045, -0.25) @ rot_y(float(r.normal(0, 20)))):
                    pigeon(w, r, 1, i)
            for k in range(26):
                a, q = float(r.uniform(0, 6.28)), float(r.uniform(0.04, 0.12)); w.tube('dot#c8a868', [(x0 + 0.16 + q * np.cos(a), y0 + 0.020 + 0.0008 * k, -0.25 + q * np.sin(a)), (x0 + 0.16 + q * np.cos(a + 0.9), y0 + 0.030 + 0.0008 * k, -0.25 + q * np.sin(a + 0.9))], 0.0022, 4)
    # a roof of corrugated iron, a trap they come home through, birds on it
    q = np.linspace(0, 1, 2)
    def wave(p, u, t):
        x = (u - 0.5) * 2.44; return np.stack([x, 1.905 + 0.22 * t + 0.012 * np.cos(x * 2 * np.pi / 0.076), -0.78 + 1.46 * t], 1)
    w.grid('zinc', (0, 0, 0), (0, 0, 1), (1, 0, 0), 2, 260, bend=lambda p, u, t: wave(p, t, u)); w.twin('zinc', 0.003)
    for z in (-0.5, 0.5):
        w.box('wood' + WOOD, -1.07, 1.84, z - 0.03, 1.07, 1.895 + 0.22 * (z + 0.78) / 1.46 - 0.012, z + 0.03)
    with w.push(move(0.62, 2.055, -0.05)):
        w.box('lacquer' + GREEN, -0.24, 0, -0.18, 0.24, 0.26, 0.18, 0.005); w.box('black', -0.20, 0.05, -0.183, 0.20, 0.22, -0.179)
        for k in range(8):
            w.tube('bright', [(-0.175 + 0.05 * k, 0.215, -0.190), (-0.175 + 0.05 * k, 0.055 + 0.006 * (k % 3), -0.196)], 0.0025, 6)
        w.box('wood' + WOOD, -0.30, 0.0, -0.46, 0.30, 0.018, -0.18, 0.003)
        me.sign(w, (0, 0.285, -0.181), 0.44, 0.075, words('#e8dcc0', [('おかえり Home', 0.14, 0.66, '#8a1a14', 800)]), face='-z', rough=0.8, mat='plate#e8dcc0', thick=0.010)
        for k, x in enumerate((-0.17, 0.12)):
            with w.push(move(x, 0.018, -0.34) @ rot_y(-30 + 70 * k)):
                pigeon(w, r, k * 2, k)
    for x, z, p, t, a in ((-0.85, -0.58, 0, 0, 12), (-0.62, -0.60, 1, 1, -30), (-0.15, -0.50, 0, 2, 140)):
        with w.push(move(x, 1.920 + 0.22 * (z + 0.78) / 1.46, z) @ rot_y(a)):
            pigeon(w, r, p, t)
    # the keeper's things
    me.sign(w, (-0.53, 1.83, -0.531), 0.62, 0.052, words('#4a6a5a', [('伝書鳩 昨日までに届きます Delivered by yesterday', 0.16, 0.60, '#f0e4c0', 700)]), face='-z', rough=0.7, mat='plate#4a6a5a', thick=0.002)
    with w.push(move(-0.72, 0, -0.72) @ rot_y(20)):
        w.lathe('zinc', [(0.10, 0), (0.135, 0.24), (0.140, 0.242), (0.132, 0.236), (0.098, 0.006), (0, 0.006)], 32, crease=40); w.lathe('dot#c8a050', [(0.118, 0.150), (0.06, 0.172), (0, 0.178)], 24)
        w.tube('bright', [(0.137 * np.cos(a), 0.236 + 0.11 * np.sin(a) * 0.9, 0.05 * np.sin(a)) for a in np.linspace(0, np.pi, 18)], 0.003, 6)
    with w.push(move(0.45, 0, -0.66)):
        w.box('dot#c8b088', -0.20, 0, -0.10, 0.20, 0.13, 0.12, 0.030); me.sign(w, (0, 0.066, -0.1005), 0.22, 0.075, words('#c8b088', [('鳩のエサ', 0.06, 0.52, '#8a1a14', 800), ('Pigeon feed 10 kg', 0.64, 0.26, '#16171a', 700)]), face='-z', rough=0.9, mat='plate#c8b088')


D = Court(fill, 530)
build, age = D.build, D.age
