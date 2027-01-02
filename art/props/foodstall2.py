"""The sweet counter of the food court: wax parfaits, a soft-serve machine, a cone as tall as a child. See court.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court, pancakes, parfait, soda
from kit import ball, bend, move, rot_x, rot_y, rot_z
from till import T, W

EYES = [((-1.3, 1.85, -3.1), (0, 1.0, 0), 48), ((-0.5, 1.65, -1.25), (-0.65, 1.20, -0.1), 50), ((1.0, 1.7, -1.9), (0.7, 1.15, 0), 50)]
PINK, CREAM, MINT = '#d88a9a', '#f0e4d0', '#8ac0ae'


def cone(w, big):
    """Soft ice in a cone. big: how tall, in meters."""
    h = big
    w.lathe('wax#c8863a', m_.soft([(h * 0.07, 0), (h * 0.155, h * 0.34), (h * 0.165, h * 0.42)], 1), 40, crease=70)
    for k in range(10):
        q = k * np.pi / 5
        for s in (-1, 1):
            w.tube('wax#a86a26', [((h * (0.072 + 0.085 * t)) * np.cos(q + s * t * 1.3), h * 0.34 * t, (h * (0.072 + 0.085 * t)) * np.sin(q + s * t * 1.3)) for t in np.linspace(0, 1, 9)], h * 0.006, 6)
    w.lathe('wax#b87630', [(h * 0.165, h * 0.40), (h * 0.180, h * 0.42), (h * 0.180, h * 0.46), (h * 0.165, h * 0.47)], 40, crease=40)
    t = np.linspace(0, 1, 150)
    path = [(h * 0.105 * (1 - u) ** 0.8 * np.cos(u * 22), h * (0.47 + 0.44 * u), h * 0.105 * (1 - u) ** 0.8 * np.sin(u * 22)) for u in t]
    w.tube('wax#fbf4e4', path, h * 0.068, 14, taper=list(1.0 - 0.80 * t ** 1.3))
    ball(w, 'wax#fbf4e4', h * 0.09, (0, h * 0.52, 0), 18)


def fill(me, w):
    r = me.rng
    me.body(w, 'lacquer' + CREAM, 'lacquer' + PINK, 'plaster#d8c8b8')
    for i in range(30):
        for j in range(8):
            x, y = -1.49 + i * 0.0995, 0.105 + j * 0.1035
            w.box('tile' + (PINK if (i + j) % 2 else CREAM), x + 0.002, y + 0.002, -0.319, x + 0.0975, y + 0.1015, -0.309, 0.003)
    me.sign(w, (0.10, 0.54, -0.3195), 1.25, 0.46, words(CREAM, [('あまい記憶', 0.10, 0.44, '#a83a54', 800), ('Sweet memories', 0.56, 0.20, '#5a3a3a', 700), ('食べるとなくなります Gone once eaten', 0.81, 0.095, '#5a3a3a', 600)], line='#a83a54'), face='-z', mat='plate' + CREAM, rough=0.16, thick=0.010)
    me.case(w, -1.46, -0.02, 0.52, [
        [(lambda q: soda(q), 'メロン Melon', '¥420'), (lambda q: pancakes(q, 3), '三段 Three', '¥560'), (lambda q: parfait(q), '苺 Berry', '¥640'), (lambda q: soda(q, '#1c5ac8'), '海 Sea', '¥420'), (lambda q: parfait(q, '#8a5a30'), 'チョコ Choco', '¥640')],
        [(lambda q: pancakes(q, 5), '五段 Five', '¥780'), (lambda q: soda(q, '#c82a3a'), '夕焼け Sunset', '¥420'), (lambda q: parfait(q, '#9ac050'), '抹茶 Matcha', '¥660'), (lambda q: soda(q, '#8a8c90', False), '透明 Nothing', '¥420')]])
    # the machine: a box of steel with three levers, and a cup under one of them
    with w.push(move(0.30, T, 0.06)):
        w.box('bright', -0.23, 0.0, -0.20, 0.23, 0.045, 0.24, 0.005); w.box('inox', -0.22, 0.045, -0.06, 0.22, 0.66, 0.24, 0.010); w.box('black', -0.205, 0.33, -0.066, 0.205, 0.56, -0.058, 0.004)
        for k in range(18):
            w.box('black', -0.18, 0.06, -0.17 + k * 0.006, 0.18, 0.0462, -0.168 + k * 0.006) if k % 2 else None
        for k, tone in enumerate((CREAM, '#b98a6a', PINK)):
            x = 0.13 - k * 0.13
            w.box('bright', x - 0.032, 0.34, -0.125, x + 0.032, 0.46, -0.060, 0.008)
            with w.push(move(x, 0.300, -0.095)):
                w.lathe('bright', [(0.012, 0), (0.020, 0.02), (0.022, 0.045)], 20, crease=40)
            w.tube('bright', [(x, 0.45, -0.10), (x, 0.50, -0.155 if k != 1 else -0.20)], 0.006, 10); ball(w, 'black', 0.017, (x, 0.512, -0.165 if k != 1 else -0.212), 16)
            me.sign(w, (x, 0.520, -0.066), 0.10, 0.042, words(CREAM, [(('ミルク Milk', '両方 Both', '苺 Berry')[k], 0.22, 0.52, '#5a3a3a', 700)]), face='-z', mat='plate' + CREAM)
        me.light(w, (0.18, 0.60, -0.062), '#30ff70', 0.006); me.light(w, (0.15, 0.60, -0.062), '#3a1a08', 0.006)
        with w.push(move(0.0, 0.046, -0.095)):
            w.lathe('dot#f0ece0', [(0.024, 0), (0.034, 0.085), (0.036, 0.086)], 26, crease=40); w.tube('wax#fbf4e4', [(0.016 * (1 - u) * np.cos(u * 16), 0.085 + 0.055 * u, 0.016 * (1 - u) * np.sin(u * 16)) for u in np.linspace(0, 1, 40)], 0.014, 10, taper=list(1 - 0.75 * np.linspace(0, 1, 40)))
    # cups in towers, cones in a stand, sprinkles in shakers
    for k in range(3):
        for j in range(8 - 2 * k):
            with w.push(move(0.60 + k * 0.085, T + j * 0.013, 0.16)):
                w.lathe('dot' + (PINK, CREAM, MINT)[k], [(0.026, 0), (0.036, 0.085), (0.038, 0.086), (0.036, 0.083)], 24, crease=40)
    for k in range(4):
        with w.push(move(0.59 + k * 0.062, T, 0.03)):
            w.lathe('dot' + ('#c8281c', '#3a2014', '#e8b020', '#2a8a5a')[k], [(0.022, 0), (0.022, 0.060)], 20, crease=40); w.lathe('bright', m_.soft([(0.024, 0.060), (0.022, 0.082), (0, 0.088)], 1), 20, crease=60)
    me.register(w, 1.02, '¥640', CREAM); me.coins(w, 0.72, -0.22, '#a83a54')
    # the one that calls people over
    with w.push(move(1.34, T, 0.02)):
        w.lathe('lacquer' + PINK, [(0.12, 0), (0.12, 0.05), (0.09, 0.06), (0, 0.06)], 40, crease=40)
        with w.push(move(0, 0.055, 0)):
            cone(w, 0.78)
    me.bell(w, 1.16, -0.25)


D = Court(fill, 513)
build, age = D.build, D.age


def panes(w):
    w.box('pane', -1.44, T + 0.03, -0.329, -0.04, T + 0.485, -0.325)
    for x in (-1.457, -0.027):
        w.box('pane', x, T + 0.03, -0.31, x + 0.004, T + 0.485, 0.0)
