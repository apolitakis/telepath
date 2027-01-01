"""A clerk's desk that lost the fight: files, two screens, a plant that is doing better than anybody. See clerk.md."""
import numpy as np
import keep as k_
import stall as m_
from clerk import SCALE, Desk, T, table, wave
from kit import ball, bend, move, rot_x, rot_y, rot_z

EYES = [((0.95, 1.55, 1.45), (0, 0.80, 0), 46), ((0.25, 1.35, 0.90), (0.10, 0.84, -0.05), 50), ((-1.2, 1.2, -1.5), (0, 0.6, 0), 46)]
BEVEL, NEAR, FAR, GLOW = 0.0015, 0.03, 0.10, 2.2


def telephone(w, x, z, turn):
    """Black, with a dial."""
    with w.push(move(x, 0, z) @ rot_y(turn)):
        w.grid('black', (-0.10, 0, 0.09), (0.10, 0, 0.09), (-0.10, 0, -0.09), 16, 16, bend=lambda p, *_: np.stack([p[:, 0] * (1 - 0.28 * np.clip(1 - np.maximum(np.abs(p[:, 0]) / 0.10, np.abs(p[:, 2]) / 0.09) ** 6, 0, 1)), 0.088 * np.clip(1 - np.maximum(np.abs(p[:, 0]) / 0.10, np.abs(p[:, 2]) / 0.09) ** 6, 0, 1) ** 0.5 * (0.72 - p[:, 2] * 3.0), p[:, 2]], 1))
        with w.push(move(0, 0.050, 0.030) @ rot_x(38)):
            w.lathe('bright', [(0.046, 0), (0.046, 0.004), (0.043, 0.005)], 36, crease=40)
            w.lathe('ivory', [(0.043, 0.0035), (0, 0.0035)], 36)
            for k in range(10):
                a = np.radians(50 + k * 28)
                t = np.linspace(0, 2 * np.pi, 13)[:-1]
                w.tube('bright', [(0.032 * np.cos(a) + 0.0068 * np.cos(q), 0.0062, -0.032 * np.sin(a) + 0.0068 * np.sin(q)) for q in t], 0.0014, 5, closed=True)
            w.lathe('bright', [(0.020, 0.0035), (0.019, 0.007), (0, 0.0075)], 24)
        for s in (-1, 1):
            w.tube('black', bend([(s * 0.040, 0.075, -0.030), (s * 0.060, 0.100, -0.030), (s * 0.066, 0.115, -0.030)], 0.01, 3), 0.007, 8)
            ball(w, 'black', 0.028, (s * 0.096, 0.108, -0.030), 18, (1, 0.72, 1))
        w.tube('black', bend([(-0.090, 0.116, -0.030), (-0.05, 0.136, -0.030), (0.05, 0.136, -0.030), (0.090, 0.116, -0.030)], 0.03, 5), 0.0125, 12)
        t = np.linspace(0, 1, 120)
        w.tube('black', [(-0.10 - 0.045 * np.sin(q * np.pi) + 0.006 * np.cos(q * 130), 0.085 * (1 - q) ** 2 + 0.012 + 0.006 * np.sin(q * 130), -0.03 + 0.11 * q) for q in t], 0.0016, 5)


def fill(me, w):
    rng = me.rng
    me.flat(w, -0.33, -0.22, 14, table('未処理  4 217'))
    me.flat(w, 0.18, -0.24, -12, wave('初雪  00318', ['見た人：二人', '残り一人'], '#9fe0c0', '#3a7a60'), 0.42, 0.27)
    me.keyboard(w, -0.22, 0.16, 10, '#26282a', '#3a3d40')
    # files: a tower, and one that lies open
    y = 0.0
    for k in range(6):
        b = (0.052, 0.045, 0.070, 0.045, 0.052, 0.045)[k]
        with w.push(move(0.62 + float(rng.normal(0, 0.012)), y + b, -0.22 + float(rng.normal(0, 0.010))) @ rot_y(float(rng.normal(0, 7))) @ rot_z(-90) @ move(0, -0.15, 0.125)):
            k_.binder(w, rng, b, 0.305, 0.25, label=True)
        y += b + 0.001
    with w.push(move(0.64, y, -0.20) @ rot_y(-20)):
        k_.jar(w, 0.040, 0.165, False)
        me.jars.append((w.at.copy(), 0.040, 0.165))
    with w.push(move(0.30, 0, 0.20) @ rot_y(-9)):
        for s in (-1, 1):
            w.box('file#4a2620', s * 0.008, 0, -0.155, s * 0.250, 0.004, 0.155, 0.001)
            w.box('sheet', s * 0.014, 0.004, -0.148, s * 0.226, 0.020 if s < 0 else 0.009, 0.148, 0.001)
        w.box('file#4a2620', -0.010, 0, -0.155, 0.010, 0.006, 0.155, 0.001)
        for z in (-0.05, 0.05):
            w.tube('bright', bend([(-0.030, 0.018, z), (-0.020, 0.040, z), (0.020, 0.034, z), (0.030, 0.008, z)], 0.012, 4), 0.0018, 6)
        me.paper(w, -0.120, 0, 0, 'keep', 0.205, 0.290, 0.0206)
        me.paper(w, 0.120, 0, 0, 'blank', 0.205, 0.290, 0.0096)
    telephone(w, -0.66, 0.06, 28)
    me.cup(w, 0.02, 0.36, '#3a5a68', False, -40)
    me.cup(w, -0.56, 0.32, '#dcd8cc', False, 70)
    me.pile(w, -0.66, -0.26, 16, 4, top='forget')
    # noodles from last night
    with w.push(move(0.05, 0, -0.06)):
        w.lathe('tone#e6e0d0', [(0, 0), (0.036, 0), (0.050, 0.095), (0.053, 0.096), (0.053, 0.099), (0.048, 0.099), (0.035, 0.006), (0, 0.006)], 32, crease=36)
        w.lathe('tone#b8281c', [(0.0395, 0.022), (0.0478, 0.076)], 32)
        for s in (-1, 1):
            w.tube('wood2', [(-0.05, 0.103, s * 0.006), (0.14, 0.106, s * 0.014)], 0.0028, 6)
    # a plant that gets all the light from the screens
    with w.push(move(0.445, 0, -0.34)):
        w.lathe('tone#8a4a30', [(0, 0), (0.036, 0), (0.048, 0.072), (0.053, 0.072), (0.053, 0.086), (0.046, 0.086), (0.043, 0.074), (0, 0.072)], 28, crease=36)
        for k in range(22):
            a, r, h = rng.uniform(0, 2 * np.pi), rng.uniform(0.04, 0.13), rng.uniform(0.10, 0.22)
            c, s = np.cos(a), np.sin(a)
            p0, p1, p2 = np.array([0, 0.07, 0]), np.array([r * 0.5 * c, 0.07 + h, r * 0.5 * s]), np.array([r * c, 0.05 + h * 0.8, r * s])
            q = np.linspace(0, 1, 8)[:, None]
            line = (1 - q) ** 2 * p0 + 2 * q * (1 - q) * p1 + q ** 2 * p2
            side = np.array([-s, 0, c])
            b = 0.011 * np.sin(np.linspace(0.25, np.pi, 8))[:, None]
            v0, v1 = line - side * b, line + side * b
            for i in range(7):
                w.quad('leaf#2e6a34', v0[i], v1[i], v1[i + 1], v0[i + 1])
                w.quad('leaf#245428', v0[i + 1] - [0, .0006, 0], v1[i + 1] - [0, .0006, 0], v1[i] - [0, .0006, 0], v0[i] - [0, .0006, 0])
    for k, (x, y, t) in enumerate(((-0.53, 0.155, '昼'), (-0.455, 0.150, '母に|電話'), (0.335, 0.150, 'だれ？'))):
        turn = 14 if x < 0 else -12
        cx, cz = (-0.33, -0.22) if x < 0 else (0.18, -0.24)
        me.note(w, move(cx, 0, cz) @ rot_y(turn) @ move(x - cx, y, 0.0125), t, ('#f0d848', '#f0a0a8', '#9ad8c0')[k])
    me.pens(w, -0.06, -0.33)
    # a bag under it
    with w.push(move(-0.50, -T, 0.02) @ rot_y(80)):
        w.box('leather', -0.17, 0.0, -0.055, 0.17, 0.25, 0.055, 0.022)
        w.box('leather', -0.175, 0.13, 0.045, 0.175, 0.262, 0.066, 0.006)
        for x in (-0.09, 0.09):
            w.box('brass', x - 0.012, 0.118, 0.066, x + 0.012, 0.150, 0.071, 0.002)
        w.tube('leather', bend([(-0.06, 0.258, 0), (-0.05, 0.300, 0), (0.05, 0.300, 0), (0.06, 0.258, 0)], 0.02, 4), 0.008, 10)


D = Desk(fill, 38)
build, panes, age = D.build, D.panes, D.age
