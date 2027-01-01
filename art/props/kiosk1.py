"""Half of the station's kiosk: magazines, sweets and gum, the evening paper, a register. See platform.md."""
import numpy as np
import stall as m_
from carriage import SCALE as OTHERS, news, words
from kit import bend, move, rot_x, rot_y, ball
from platform_ import Counter

SCALE = OTHERS | {'dot': 0.9}
EYES = [((-1.0, 1.6, -2.0), (0, 0.8, 0), 40), ((0.5, 1.6, -1.1), (0.3, 1.1, 0), 46), ((-0.5, 0.8, -1.3), (-0.4, 0.5, -0.4), 46)]
BEVEL, NEAR, FAR, GLOW = 0.002, 0.04, 0.20, 2.2


def fill(me, w):
    me.body(w)
    me.magazines(w, -0.87, 0.87, 3, seed=0)
    T = 1.05
    # trays that lean toward whoever is late
    for k, (x0, x1, tall, tones) in enumerate(((-0.88, -0.48, 0.052, ('#2a6a3a', '#c8a020', '#a81a14', '#1c4a7a')), (-0.46, -0.06, 0.066, ('#8a3a5a', '#d8782a', '#3a8a8a')))):
        with w.push(move((x0 + x1) / 2, T, -0.20) @ rot_x(-0)):
            a = (x1 - x0) / 2
            m_.tray(w, 'skirt', -a, a, -0.20, 0.16, high=0.035)
            me.packs(w, -a + 0.015, a - 0.012, -0.185, 0.145, 0.006, tall, tones)
            m_.card(w, 0, 0.06, 0.18, ('ガム Gum', 'あめ Sweets')[k], ('¥90', '¥120')[k], wide=0.16, tall=0.075, stem=0.05, lean=-10, turn=180)
    # the evening paper, in a pile with a stone on it
    for k in range(9):
        me.paper(w, (0.17 + float(me.rng.normal(0, 0.003)), T + k * 0.0085, -0.24), turn=180 + float(me.rng.normal(0, 1.5)), a=0.30, b=0.22)
    del me.signs[-9:-1]
    with w.push(move(0.08, T + 0.085, -0.17)):
        ball(w, 'dot#5a5c5a', 0.030, (0, 0.012, 0), 18, (1.3, 0.7, 1))
    # where money changes hands
    w.box('rubber#1c3a30', 0.42, T, -0.36, 0.64, T + 0.012, -0.22, 0.004)
    for k in range(9):
        with w.push(move(0.47 + float(me.rng.uniform(0, 0.12)), T + 0.012, -0.32 + float(me.rng.uniform(0, 0.07)))):
            w.lathe('brass' if k % 3 else 'bright', [(0.011, 0), (0.011, 0.0016), (0, 0.0016)], 16, crease=40)
    with w.push(move(0.62, T, 0.12) @ rot_y(0)):
        w.box('case#d0c8b0', -0.20, 0, -0.17, 0.20, 0.10, 0.20, 0.010); w.box('case#d0c8b0', -0.19, 0.10, -0.02, 0.19, 0.20, 0.19, 0.014)
        with w.push(move(0, 0.16, 0.10) @ rot_x(0)):
            w.box('case#1a1b1d', -0.15, 0.03, -0.10, 0.15, 0.19, -0.06, 0.006)
        me.sign(w, (0, 0.27, 0.0005), 0.27, 0.12, words('#060504', [('¥ 570', 0.14, 0.66, '#8affc0', 700)]), face='-z', glow=0.7, mat='plate#060504', thick=0.0016)
        for i in range(7):
            for j in range(4):
                w.box('ivory', -0.15 + i * 0.044, 0.196, 0.02 + j * 0.038, -0.115 + i * 0.044, 0.212, 0.050 + j * 0.038, 0.003)
    me.sign(w, (0.62, T + 0.055, -0.0505), 0.34, 0.075, words('#ece8dc', [('両方の言葉で どうぞ Either language is fine', 0.30, 0.34, '#1c2a5a', 600)]), face='-z')
    # a cat of china that waves
    with w.push(move(0.30, T, 0.10) @ rot_y(180)):
        w.lathe('china#e8e2d4', m_.soft([(0, 0), (0.045, 0), (0.052, 0.03), (0.046, 0.075), (0.034, 0.090)], 2), 30, crease=70)
        ball(w, 'china#e8e2d4', 0.040, (0, 0.118, 0.004), 22, (1.1, 0.95, 1))
        for s in (-1, 1):
            with w.push(move(s * 0.026, 0.146, 0)):
                w.lathe('china#e8e2d4', [(0.014, 0), (0.008, 0.014), (0, 0.022)], 12, crease=70)
            ball(w, 'ink#101012', 0.0045, (s * 0.015, 0.122, 0.042), 10)
        w.lathe('ink#a81a14', [(0.0375, 0.086), (0.0385, 0.094)], 30)
        ball(w, 'brass', 0.009, (0, 0.082, 0.040), 14)
        w.tube('china#e8e2d4', [(0.042, 0.075, 0.012), (0.060, 0.125, 0.018), (0.056, 0.160, 0.026)], 0.012, 12); ball(w, 'china#e8e2d4', 0.0155, (0.056, 0.164, 0.028), 14)


D = Counter(fill, 224)
build, age = D.build, D.age
