"""The upper end of the escalator: four steps, the comb, the newels. See mall.md."""
import numpy as np
from carriage import words
from kit import bend, move, rot_x, rot_y, rot_z
from mall import D, R, SCALE, Hall, edge, landing, newel, off

TOP = 4 * R
EYES = [((-0.9, 2.5, 2.2), (1.0, 0.9, 0), 40), ((2.9, 2.3, 1.0), (1.3, 0.9, 0), 42), ((0.2, -0.9, 2.6), (1.0, 0.5, 0), 42)]
BEVEL, NEAR, FAR, GLOW = 0.002, 0.10, 0.30, 2.4
K = 4


def fill(me, w):
    me.steps(w, K - 1)
    a, turn, end = edge(0), edge(K - 1), np.array([4 * D + 0.95, TOP])
    half = np.tan(np.arctan2(R, D) / 2)
    low, top = -0.62, 0.285
    slab = 4 * D
    cheek = [off(a, low), (turn[0] + 0.62 * half, TOP + low), (slab, TOP + low), (slab, TOP), (end[0], TOP), (end[0], TOP + top), *[tuple(q) for q in bend([(slab, TOP + top), (turn[0] - top * half, TOP + top), off(a, top)], 1.085, 7)]]
    flat = 0.95
    belt = [*[tuple(q) for q in bend([off(a, flat), (turn[0] - flat * half, TOP + flat), (end[0] - 0.10, TOP + flat)], 0.9, 7)], *newel((end[0] - 0.10, TOP + flat), 1)[1:], (end[0] - 0.43, TOP + flat - 0.64)]
    me.sides(w, bend([a, turn, end], 0.8, 7), cheek, belt)
    # the last step is level with the floor
    w.box('tread', (K - 1) * D + 0.002, TOP - 0.035, -0.985, slab + 0.01, TOP, 0.985, 0.003)
    w.grid('tread', ((K - 1) * D + 0.006, TOP - R, -0.985), ((K - 1) * D + 0.006, TOP - R, 0.985), ((K - 1) * D + 0.006, TOP - 0.006, -0.985), 1, 4)
    w.box('yellow', (K - 1) * D + 0.0025, TOP, -0.985, (K - 1) * D + 0.030, TOP + 0.0012, 0.985)
    landing(me, w, slab + 1.70, slab + 0.02, TOP)
    long = float(np.linalg.norm(turn - a))
    with w.push(move(a[0], a[1], 0) @ rot_z(np.degrees(np.arctan2(R, D)))):
        w.box('inox', 0.006, low - 0.008, -1.13, long - 0.62 * half, low + 0.004, 1.13, 0.003)
        for s in (-1, 1):
            w.box('inox', 0, low - 0.016, s * 1.128, long - 0.60 * half, low + 0.05, s * 1.166, 0.003)
            me.domes(w, [(q, y, s * 1.160) for q in np.arange(0.06, long, 0.37) for y in (low + 0.075, top - 0.035)], 0.005, 'bright', 'z' if s > 0 else '-z')
    x = turn[0] + 0.62 * half
    w.box('inox', x, TOP + low - 0.008, -1.13, slab, TOP + low + 0.004, 1.13, 0.003)
    for s in (-1, 1):
        w.box('inox', x - 0.004, TOP + low - 0.016, s * 1.128, slab, TOP + low + 0.05, s * 1.166, 0.003)
        w.box('inox', end[0] - 0.01, TOP, s * 0.990, end[0] + 0.02, TOP + top + 0.016, s * 1.160, 0.004)
        w.box('fold', end[0] - 0.53, TOP + top + 0.016, s * 1.015, end[0] - 0.35, TOP + top + 0.075, s * 1.130, 0.012)
        w.box('lacquer#c8a020', end[0] - 0.20, TOP + top + 0.016, s * 1.03, end[0] - 0.12, TOP + top + 0.030, s * 1.116, 0.003)
        with w.push(move(end[0] - 0.16, TOP + top + 0.030, s * 1.073)):
            w.lathe('lacquer#a01008', [(0.022, 0), (0.022, 0.012), (0.014, 0.018), (0, 0.019)], 20, crease=50)
        me.sign(w, (slab + 0.45, TOP + 0.15, s * 1.160), 0.56, 0.17, words('#d8d4c8', [('1階 お菓子・金魚・灯り', 0.12, 0.34, '#16171a', 700), ('1F Sweets, goldfish, lamps', 0.56, 0.26, '#a81a14', 700)]), face='+z' if s > 0 else '-z')
    with w.push(move(slab + 1.10, TOP + 0.0105, 0) @ rot_y(90) @ rot_x(-90)):
        me.sign(w, (0, 0, 0), 0.94, 0.26, words('#c8a020', [('足もとに 気をつけて', 0.10, 0.44, '#16171a', 800), ('Mind your step', 0.62, 0.26, '#16171a', 700)], line='#16171a'), mat='plate#c8a020')


D_ = Hall(fill, 403)
build, age = D_.build, D_.age
