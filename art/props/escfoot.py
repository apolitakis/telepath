"""The lower end of the escalator: the plate, the comb, the newels and five steps. See mall.md."""
import numpy as np
from carriage import words
from kit import bend, move, rot_x, rot_y, rot_z
from mall import D, R, SCALE, Hall, clip, edge, landing, newel, off

EYES = [((-2.6, 1.7, 1.9), (0.2, 0.55, 0), 40), ((-1.7, 1.1, 0.2), (-0.3, 0.1, 0), 46), ((-1.5, 1.2, 2.4), (-0.3, 0.5, 1.1), 42)]
BEVEL, NEAR, FAR, GLOW = 0.002, 0.10, 0.30, 2.4
K = 5


def fill(me, w):
    me.steps(w, K)
    end = edge(K)
    start, turn, low, top = np.array([-0.98, 0.0]), np.array([-D, 0.0]), -0.62, 0.285
    a = off(end, top); knee = (-D - 0.285 * np.tan(np.arctan2(R, D) / 2), top)
    cheek = clip([(-0.98, 0.0), (-D + 0.62 * np.tan(np.arctan2(R, D) / 2), low), off(end, low), *[tuple(q) for q in bend([a, knee, (-0.98, top)], 0.515, 7)]], 0.0)
    flat = 0.95
    knee2 = (-D - flat * np.tan(np.arctan2(R, D) / 2), flat)
    belt = [(-0.55, flat - 0.64), *list(reversed(newel((-0.88, flat), -1)))[:-1], *[tuple(q) for q in bend([(-0.88, flat), knee2, off(end, 0.95)], 0.5, 7)]]
    me.sides(w, bend([start, turn, end], 0.8, 7), cheek, belt)
    landing(me, w, -1.75, -0.02, 0.0)
    for s in (-1, 1):
        # the round end of the edge, and the box the belt goes back into
        w.box('inox', -1.00, 0, s * 0.990, -0.97, top + 0.016, s * 1.160, 0.004)
        w.box('fold', -0.62, top + 0.016, s * 1.015, -0.44, top + 0.075, s * 1.130, 0.012)
        # a button that everyone wants to press
        w.box('lacquer#c8a020', -0.86, top + 0.016, s * 1.03, -0.78, top + 0.030, s * 1.116, 0.003)
        with w.push(move(-0.82, top + 0.030, s * 1.073)):
            w.lathe('lacquer#a01008', [(0.022, 0), (0.022, 0.012), (0.014, 0.018), (0, 0.019)], 20, crease=50)
    # the cheek outside, with a sign
    me.sign(w, (-0.62, 0.15, 1.160), 0.56, 0.17, words('#a81a14', [('停止中', 0.08, 0.46, '#ffffff', 800), ('Stopped. Walk, please', 0.60, 0.26, '#ffffff', 700)]), mat='plate#a81a14')
    me.sign(w, (-0.62, 0.15, -1.160), 0.56, 0.17, words('#a81a14', [('停止中', 0.08, 0.46, '#ffffff', 800), ('Stopped. Walk, please', 0.60, 0.26, '#ffffff', 700)]), mat='plate#a81a14', face='-z')
    for s in (-1, 1):
        me.sign(w, (-0.66, 0.15, s * 0.990), 0.30, 0.20, words('#1d4f6a', [('非常停止', 0.10, 0.36, '#ffffff', 700), ('Emergency stop', 0.52, 0.20, '#ffffff', 600), ('↑', 0.72, 0.24, '#ffffff', 700)]), mat='plate#1d4f6a', face='-z' if s > 0 else '+z')
    # on the plate, upside down for whoever comes down
    with w.push(move(-1.20, 0.0105, 0) @ rot_y(-90) @ rot_x(-90)):
        me.sign(w, (0, 0, 0), 0.94, 0.26, words('#c8a020', [('足もとに 気をつけて', 0.10, 0.44, '#16171a', 800), ('Mind your step', 0.62, 0.26, '#16171a', 700)], line='#16171a'), mat='plate#c8a020')


D_ = Hall(fill, 402)
build, age = D_.build, D_.age
