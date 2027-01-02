"""A small stone man with a red bib who looks after travelers, and what people bring him. 0.75 x 1.0 x 0.6 m. Front at -z. See sidewalks.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z, sag

EYES = [((-1.0, 0.9, -1.7), (0, 0.45, 0), 42), ((0.15, 0.85, -0.85), (0, 0.66, 0), 46), ((0.7, 0.7, -0.9), (0.1, 0.25, -0.1), 48)]
STONE, RED = '#8a8c86', '#b0201c'


def fill(me, w):
    r = me.rng
    # two steps of stone, moss in the joints, the upper one with his name
    w.box('plaster#7c7e78', -0.36, 0, -0.28, 0.36, 0.12, 0.28, 0.014); w.box('plaster#868882', -0.25, 0.12, -0.16, 0.25, 0.27, 0.22, 0.012)
    for k in range(70):
        x, z = float(r.uniform(-0.27, 0.27)), float(r.choice((-0.168, 0.228))) + float(r.uniform(-0.02, 0.02)); ball(w, 'green#4a6a34', float(r.uniform(0.008, 0.020)), (x, 0.120, z), 7, (1.4, 0.35, 1.0))
    me.sign(w, (0, 0.195, -0.1605), 0.20, 0.105, words('#868882', [('記憶地蔵', 0.08, 0.46, '#2a2c2a', 800), ('He remembers for you', 0.62, 0.20, '#2a2c2a', 600)]), face='-z', rough=0.95, mat='plate#868882', thick=0.0008)
    # the lotus he stands on, a robe with folds, hands that hold a ball, a round head
    w.lathe('plaster' + STONE, m_.soft([(0.125, 0.27), (0.150, 0.285), (0.135, 0.315), (0.118, 0.322), (0, 0.322)], 2), 44, crease=70)
    for k in range(12):
        a = np.radians(30 * k)
        with w.push(move(0.128 * np.cos(a), 0.298, 0.128 * np.sin(a)) @ rot_y(-30 * k + 90)):
            ball(w, 'plaster' + STONE, 0.034, (0, 0, 0), 12, (1.0, 0.62, 0.55))
    def robe(p, u, t):
        a = u * 2 * np.pi; y = 0.318 + 0.325 * t
        q = np.interp(t, [0, 0.1, 0.45, 0.75, 0.92, 1.0], [0.108, 0.112, 0.116, 0.112, 0.088, 0.045]) + 0.0042 * np.sin(a * 13 + 2 * t) * (1 - t) ** 0.6
        return np.stack([q * np.cos(a) * 1.04, y, q * np.sin(a) * 0.82], 1)
    w.grid('plaster' + STONE, (0, 0, 0), (-1, 0, 0), (0, 1, 0), 110, 30, bend=lambda p, u, t: robe(p, 1 - u, t))
    for s in (-1, 1):
        w.tube('plaster' + STONE, bend([(s * 0.098, 0.575, 0.0), (s * 0.122, 0.49, -0.025), (s * 0.070, 0.462, -0.100), (s * 0.018, 0.478, -0.112)], 0.035, 7), 0.031, 18, taper=[1.0, 1.0, 1.05, 1.1, 1.12, 1.12, 1.1, 1.05, 1.0, 0.95, 0.85, 0.75, 0.62, 0.55, 0.5][:0] or None)
    ball(w, 'glaze#d8dce0', 0.026, (0, 0.500, -0.122), 24)
    ball(w, 'plaster' + STONE, 0.083, (0, 0.722, -0.002), 44, (0.94, 1.08, 0.96))
    for s in (-1, 1):
        ball(w, 'plaster' + STONE, 0.020, (s * 0.079, 0.706, 0.004), 14, (0.42, 1.35, 0.8))
        w.tube('black', [(s * (0.030 + 0.017 * np.cos(q)), 0.724 - 0.0055 * np.sin(q), -0.0775 + 0.004 * abs(np.cos(q)) + (0.0015 if abs(np.cos(q)) < 0.5 else 0.002)) for q in np.linspace(0.1, np.pi - 0.1, 9)], 0.0017, 6)
    ball(w, 'plaster' + STONE, 0.0115, (0, 0.706, -0.0815), 12, (0.8, 1.2, 0.8))
    w.tube('black', [(0.014 * np.cos(q), 0.682 - 0.0045 * np.sin(q), -0.0735) for q in np.linspace(0.1, np.pi - 0.1, 9)], 0.0015, 6); ball(w, 'dot#c8a040', 0.0042, (0, 0.752, -0.0785), 8)
    # a knitted hat with a seam and a bobble, a bib tied at the back, by somebody's grandmother
    def knit(p, u, t):
        a = u * 2 * np.pi; c = np.cos(t * np.pi / 2 * 0.985); q = 0.0915 * c ** 0.8 * (1 + 0.018 * np.abs(np.sin(a * 26))) + (0.006 if 0 else 0) * 0
        return np.stack([q * np.cos(a) * 0.97, 0.752 + 0.088 * np.sin(t * np.pi / 2), q * np.sin(a)], 1)
    w.grid('cloth' + RED, (0, 0, 0), (-1, 0, 0), (0, 1, 0), 156, 18, bend=lambda p, u, t: knit(p, 1 - u, t))
    w.tube('cloth#e8e0d0', [(0.092 * np.cos(q) * 0.97, 0.754 + 0.002 * np.sin(q * 30), 0.092 * np.sin(q)) for q in np.linspace(0, 2 * np.pi, 90, endpoint=False)], 0.0105, 10, closed=True); ball(w, 'cloth#e8e0d0', 0.024, (0, 0.855, 0), 18)
    def bib(p, u, t):
        a = (u - 0.5) * 2.5; q = 0.083 + 0.045 * np.sin(np.clip(t * 1.5, 0, 1) * np.pi / 2); drop = t * (0.155 - 0.05 * (2 * u - 1) ** 2)
        return np.stack([q * np.sin(a) * 1.04, 0.640 - drop + 0.004 * np.sin(u * 30) * t, -q * np.cos(a) * 1.0 - 0.006 + 0.004 * np.sin(u * 21) * t - 0.010 * t], 1)
    w.grid('cloth' + RED, (1, 0, 0), (0, 0, 0), (1, 1, 0), 50, 18, bend=lambda p, u, t: bib(p, 1 - u, 1 - t)); w.twin('cloth' + RED, 0.0016)
    w.tube('cloth#e8e0d0', [tuple(bib(None, np.array([u]), np.array([1.0]))[0] + np.array([0, -0.001, 0])) for u in np.linspace(0, 1, 36)], 0.0038, 8)
    # what people bring: a cup of tea, coins, a bun on paper, a pinwheel, flowers in a can, and a phone somebody wants to forget
    with w.push(move(-0.235, 0.12, -0.215)):
        w.lathe('glaze#3a5a4a', m_.soft([(0, 0), (0.022, 0), (0.030, 0.012), (0.034, 0.058), (0.031, 0.058), (0.028, 0.046)], 2), 30, crease=70); w.lathe('glaze#7a8a34', [(0.029, 0.046), (0, 0.046)], 24)
    for k in range(15):
        x, z = float(r.normal(-0.06, 0.07)), float(r.uniform(-0.262, -0.185))
        with w.push(move(x, 0.1205 + 0.0016 * (k % 3), z) @ rot_x(float(r.normal(0, 3)))):
            w.lathe(('dot#b88a4a', 'bright', 'dot#c8a860')[k % 3], [(0, 0), (0.0115, 0), (0.0115, 0.0016), (0, 0.0016)], 18, crease=35)
    with w.push(move(0.105, 0.121, -0.225) @ rot_y(14)):
        w.box('paper#f0ece0', -0.045, 0, -0.040, 0.045, 0.001, 0.040); ball(w, 'dot#e8dcc4', 0.030, (0, 0.016, 0), 22, (1, 0.62, 1)); ball(w, 'dot#c83a50', 0.0045, (0, 0.034, 0), 8)
    with w.push(move(0.205, 0.12, -0.215) @ rot_y(-24)):
        w.box('black', -0.036, 0, -0.072, 0.036, 0.008, 0.072, 0.004); me.sign(w, (0, 0.0081, 0), 0.064, 0.130, words('#0a1420', [('着信 31', 0.20, 0.17, '#e8f0ff', 800), ('31 missed', 0.42, 0.11, '#e8f0ff', 600), ('お母さん Mum', 0.66, 0.11, '#ff9ab0', 700)]), face='+y', glow=0.5, rough=0.15, mat='plate#0a1420', thick=0.0004) if False else w.box('glaze#12202c', -0.032, 0.008, -0.066, 0.032, 0.0086, 0.066)
    with w.push(move(0.285, 0.12, 0.05)):
        w.lathe('bright', [(0, 0), (0.033, 0), (0.033, 0.112), (0.030, 0.112), (0.030, 0.09), (0, 0.09)], 30, crease=35); me.sign(w, (0, 0.055, -0.0335), 0.040, 0.070, words('#1c4a8a', [('眠気', 0.1, 0.4, '#f4f0e4', 800), ('COFFEE', 0.58, 0.18, '#f4f0e4', 700)]), face='-z', rough=0.3, mat='plate#1c4a8a', thick=0.0006)
        for k in range(7):
            a = np.radians(k * 137.5); d = 0.055 * (k + 1) / 7; top = (d * np.cos(a), 0.25 + 0.05 * (k % 3), d * np.sin(a)); w.tube('green#4a7a34', [(0, 0.09, 0), (d * 0.4 * np.cos(a), 0.18, d * 0.4 * np.sin(a)), top], 0.0024, 5)
            for j in range(3):
                ball(w, 'cloth' + ('#f0ece0', '#e8c020', '#d8a0c0')[k % 3], 0.0175 - 0.004 * j, (top[0], top[1] + 0.006 * j, top[2]), 12, (1, 0.42, 1))
            w.tube('green#3a6a30', [(d * 0.3 * np.cos(a), 0.14, d * 0.3 * np.sin(a)), (d * 0.3 * np.cos(a) + 0.03 * np.cos(a + 1), 0.19, d * 0.3 * np.sin(a) + 0.03 * np.sin(a + 1))], 0.0045, 6)
    with w.push(move(-0.300, 0.12, 0.02)):
        w.tube('wood#d8b888', [(0, 0, 0), (0, 0.36, 0)], 0.0036, 8)
        with w.push(move(0, 0.36, -0.012) @ rot_z(18)):
            for k in range(6):
                with w.push(rot_z(60 * k)):
                    def sail(p, u, t):
                        return np.stack([0.012 + 0.058 * u - 0.020 * t, 0.046 * t * (1 - 0.35 * u), -0.022 * np.sin(u * np.pi) * t + 0.004], 1)
                    w.grid('paper' + ('#c8281c', '#e8e0d0')[k % 2], (0, 0, 0), (0, 1, 0), (1, 0, 0), 5, 8, bend=lambda p, u, t, f=sail: f(p, t, u))
            ball(w, 'dot#e8c020', 0.0065, (0, 0, -0.006), 10)
    w.twin('paper#c8281c', 0.0008); w.twin('paper#e8e0d0', 0.0008)


D = Court(fill, 556)
build, age = D.build, D.age
