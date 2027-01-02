"""The same table, wiped, with what always stands on it. See court.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Y, Court, number, table
from kit import ball, move, rot_x, rot_y

EYES = [((-1.0, 1.55, -1.7), (0, 0.55, 0), 46), ((0.1, 1.25, -0.75), (0.02, 0.76, 0), 50)]


def fill(me, w):
    r = me.rng
    table(me, w, '#2f6a68')
    number(me, w, 12, -0.16, 0.02, -20)
    w.box('wood#3a2012', -0.03, Y, -0.06, 0.16, Y + 0.012, 0.10, 0.003)
    for k, (tone, cap) in enumerate((('#2a1408', '#a81a14'), ('#c8b070', '#e8e2d0'), ('#8a1c10', '#16171a'))):
        with w.push(move(0.0 + k * 0.055, Y + 0.012, 0.065)):
            w.lathe('lens' + tone, m_.soft([(0.020, 0), (0.022, 0.006), (0.021, 0.055), (0.011, 0.080)], 1), 20, crease=60); w.lathe('dot' + cap, [(0.014, 0.078), (0.013, 0.096), (0, 0.098)], 16, crease=40)
    with w.push(move(0.005, Y + 0.012, -0.015)):
        w.lathe('bright', [(0.030, 0), (0.030, 0.10), (0.028, 0.10), (0.028, 0.005), (0, 0.005)], 28, crease=40)
        for k in range(14):
            a, b = r.uniform(-0.018, 0.018, 2); w.beam('wood#c89a60', (a, 0.01, b), (a * 1.5, 0.215, b * 1.5), 0.005, 0.005)
    w.box('bright', 0.055, Y + 0.012, -0.050, 0.150, Y + 0.075, 0.030, 0.004)
    def leaf(p, s, t):
        return np.stack([0.075 + 0.055 * s, Y + 0.074 + 0.045 * t, -0.010 + 0.012 * np.sin(s * 5) * t], 1)
    w.grid('dot#f4f0e8', (1, 0, 0), (0, 0, 0), (1, 1, 0), 10, 6, bend=leaf); w.twin('dot#f4f0e8', 0.0006)
    with w.push(move(0.04, Y, -0.22) @ rot_y(4)):
        for s in (-1, 1):
            with w.push(move(0, 0.118, 0) @ rot_x(s * 14)):
                me.sign(w, (0, -0.058, 0), 0.10, 0.112, words('#f4ead2', [('相席 お願いします', 0.10, 0.13, '#a81a14', 800), ('Please share', 0.28, 0.12, '#16171a', 700), ('考えは', 0.50, 0.15, '#16171a', 700), ('別々に', 0.65, 0.15, '#16171a', 700), ('Not your thoughts', 0.85, 0.085, '#16171a', 600)]), face='+z' if s < 0 else '-z', mat='plate#f4ead2')
    # a cloth somebody forgot
    def rag(p, s, t):
        return np.stack([-0.30 + 0.20 * s + 0.01 * np.sin(t * 8), Y + 0.006 + 0.010 * np.abs(np.sin(s * 9 + t * 4) * np.cos(t * 7)), -0.10 - 0.16 * t + 0.01 * np.sin(s * 7)], 1)
    w.grid('cloth#c8d8d8', (0, 0, 0), (1, 0, 0), (0, 0, 1), 30, 24, bend=rag); w.twin('cloth#c8d8d8', 0.0015)


D = Court(fill, 516)
build, age = D.build, D.age
