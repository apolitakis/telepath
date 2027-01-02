"""Behind the noodle counter: boilers, a hood of light and menus, orders on a rail. See court.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court, bowl, menu
from kit import ball, bend, move, rot_x, rot_y, rot_z
from till import W

EYES = [((-1.3, 1.75, -3.6), (0, 1.35, 0), 48), ((-0.2, 1.6, -1.7), (-0.5, 1.25, 0), 50), ((0.9, 1.6, -1.8), (0.8, 1.35, 0), 48)]
RED = '#8a1c14'


def fill(me, w):
    r = me.rng
    me.frame(w, RED)
    Y = 0.90
    boards = (('麺', 'Noodles', (('醤油', 'Soy', '680'), ('塩', 'Salt', '680'), ('辛', 'Hot', '700'), ('昨日の', "Yesterday's", '400'))),
              ('飯', 'Rice', (('カレー', 'Curry', '720'), ('大盛', 'Large curry', '820'), ('オムライス', 'Omelet', '780'), ('白い飯', 'Only rice', '200'))),
              ('洋', 'Western', (('洋麺', 'Spaghetti', '750'), ('ナポリ', 'Napoli', '750'), ('汁', 'Soup', '150'), ('水', 'Water', '0'))))
    for k, (a, b, c) in enumerate(boards):
        me.sign(w, (-0.70 + k * 0.72, 2.36, -0.352), 0.69, 0.47, menu(a, b, c, '#f4ead2', '#2a1a14', '#a81a14'), face='-z', glow=0.55, mat='plate#f4ead2', thick=0.008)
    me.sign(w, (-1.28, 2.36, -0.352), 0.38, 0.47, words(RED, [('昨日軒', 0.16, 0.30, '#f4dca8', 800), ('Yesterday', 0.56, 0.16, '#f4dca8', 700), ('Kitchen', 0.73, 0.16, '#f4dca8', 700)], line='#f4dca8'), face='-z', glow=0.45, mat='plate' + RED, thick=0.008)
    # three wells of boiling water with baskets on their rims
    w.box('bright', -1.40, Y, -0.20, -0.55, Y + 0.10, 0.18, 0.006)
    for k in range(3):
        x = -1.245 + k * 0.27
        with w.push(move(x, Y + 0.10, -0.01)):
            w.lathe('bright', [(0.115, 0), (0.118, 0.006), (0.108, 0.006), (0.106, 0.002)], 40, crease=40); w.lathe('lens#3a342a', [(0.106, 0.001), (0, 0.001)], 36)
            for j in range(9):
                q = j * 2.4; ball(w, 'dot#d8d0b8', 0.008 + 0.004 * (j % 3), (0.07 * np.sqrt(j / 9) * np.cos(q), 0.002, 0.07 * np.sqrt(j / 9) * np.sin(q)), 9, (1, 0.5, 1))
            if k != 1:
                with w.push(rot_y(30 * k - 20) @ move(0, 0.02, 0.03)):
                    w.lathe('perf', m_.soft([(0, -0.05), (0.040, -0.045), (0.052, 0.045)], 2), 26, crease=70); w.tube('bright', [(0.053 * np.cos(q), 0.045, 0.053 * np.sin(q)) for q in np.linspace(0, 6.28, 26, endpoint=False)], 0.0032, 7, closed=True)
                    w.tube('bright', [(0, 0.045, -0.053), (0, 0.115, -0.20)], 0.0045, 8); w.tube('wood#2a1810', [(0, 0.085, -0.135), (0, 0.118, -0.205)], 0.010, 10)
        with w.push(move(x, Y + 0.05, -0.201) @ rot_x(-90)):
            w.lathe('black', [(0.022, 0), (0.019, 0.018), (0, 0.019)], 22, crease=40); w.box('dot#e8e2d0', -0.0015, 0.0190, -0.017, 0.0015, 0.0196, 0.0)
        me.light(w, (x + 0.045, Y + 0.05, -0.203), '#ff8a20' if k != 1 else '#3a1a08', 0.0045)
    # a pot as tall as a child, and a ladle that rests across it
    with w.push(move(-0.33, Y, 0.0)):
        w.lathe('bright', [(0.16, 0), (0.165, 0.008), (0.165, 0.34), (0.172, 0.346), (0.160, 0.346), (0.158, 0.30)], 48, crease=40); w.lathe('lens#3a2210', [(0.158, 0.302), (0, 0.302)], 40)
        for s in (-1, 1):
            w.tube('bright', bend([(s * 0.165, 0.27, -0.05), (s * 0.205, 0.27, -0.05), (s * 0.205, 0.27, 0.05), (s * 0.165, 0.27, 0.05)], 0.02, 4), 0.007, 8)
        w.tube('bright', [(-0.20, 0.352, -0.06), (0.08, 0.354, 0.02)], 0.0045, 8); ball(w, 'bright', 0.045, (0.11, 0.345, 0.03), 20, (1, 0.5, 1))
    # bowls in towers, a board with leeks half cut, a knife
    for k, (x, n, tone) in enumerate(((0.05, 7, '#a81a14'), (0.25, 5, '#1c3a5a'), (0.45, 8, '#a81a14'))):
        for j in range(n):
            with w.push(move(x + r.normal(0, 0.002), Y + j * 0.026, 0.06 + r.normal(0, 0.002))):
                bowl(w, tone, empty=True)
    w.box('wood#c8a070', 0.62, Y, -0.22, 1.00, Y + 0.022, 0.03, 0.004)
    for k in range(3):
        w.tube('dot#e8f0d0', [(0.70, Y + 0.036, -0.06 - 0.035 * k), (0.86, Y + 0.036, -0.06 - 0.035 * k)], 0.013, 12); w.tube('dot#5a9a3a', [(0.86, Y + 0.036, -0.06 - 0.035 * k), (0.99, Y + 0.034, -0.06 - 0.035 * k)], 0.013, 12)
    for k in range(40):
        with w.push(move(0.655 + r.uniform(-0.025, 0.02), Y + 0.022 + 0.004 * (k % 4), -0.10 + r.uniform(-0.06, 0.06)) @ rot_x(r.uniform(-25, 25))):
            w.lathe('dot#7ab04a', [(0.0125, 0), (0.0125, 0.004), (0.008, 0.004)], 10, crease=30)
    w.box('bright', 0.70, Y + 0.0225, -0.205, 0.88, Y + 0.0245, -0.165, 0.0008); w.box('wood#1a100a', 0.88, Y + 0.0225, -0.195, 0.985, Y + 0.038, -0.172, 0.004)
    # the wall: a shelf with bottles, ladles on hooks, orders on a rail
    w.box('bright', -1.40, 1.52, 0.0, 1.00, 1.535, 0.225, 0.002)
    for k in range(17):
        x, tone = -1.33 + k * 0.115, ('#2a1408', '#c8a020', '#a81a14', '#3a5a2a', '#e0d8c4')[(k * 3) % 5]
        if k in (6, 12):
            continue
        with w.push(move(x, 1.535, 0.11 + 0.02 * (k % 2))):
            h = 0.19 + 0.05 * (k % 3)
            w.lathe('lens' + tone if k % 2 else 'dot' + tone, m_.soft([(0.034, 0), (0.036, 0.008), (0.036, h * 0.62), (0.013, h * 0.84), (0.012, h)], 1), 22, crease=60); w.lathe('dot' + ('#c8281c' if k % 3 else '#e8e2d0'), [(0.015, h - 0.004), (0.015, h + 0.014), (0, h + 0.015)], 16, crease=40)
            w.lathe('dot#e8e2d0', [(0.0366, 0.03), (0.0366, 0.09)], 22)
    w.tube('bright', [(-1.38, 1.44, 0.20), (-0.20, 1.44, 0.20)], 0.006, 8)
    for k in range(7):
        x = -1.30 + k * 0.165
        w.tube('bright', [(x, 1.45, 0.195), (x, 1.437, 0.190), (x, 1.15, 0.19)], 0.0038, 7)
        if k % 3 == 0:
            ball(w, 'bright', 0.040, (x, 1.12, 0.175), 20, (1, 0.9, 0.6))
        elif k % 3 == 1:
            with w.push(move(x, 1.11, 0.19) @ rot_x(90)):
                w.lathe('perf', [(0.055, 0), (0, 0.003)], 26); w.tube('bright', [(0.055 * np.cos(q), 0, 0.055 * np.sin(q)) for q in np.linspace(0, 6.28, 26, endpoint=False)], 0.003, 7, closed=True)
        else:
            w.box('bright', x - 0.035, 1.06, 0.188, x + 0.035, 1.16, 0.190, 0.001)
    w.box('bright', -0.95, 1.955, -0.345, 1.0, 1.980, -0.335, 0.002)
    for k in range(13):
        if k in (4, 9):
            continue
        x = -0.88 + k * 0.145
        with w.push(move(x, 1.955, -0.346) @ rot_x(float(r.uniform(-4, 5)))):
            me.sign(w, (0, -0.075, 0), 0.080, 0.155, words('#f4f0e4', [('%d番' % (k * 7 % 30 + 1), 0.05, 0.22, '#16171a', 800), (('醤油', '辛', 'カレー', '塩', '水')[k % 5], 0.36, 0.17, '#1c3a8a', 700), (('soy', 'hot', 'curry', 'salt', 'water')[k % 5], 0.58, 0.11, '#1c3a8a', 600), ('急 Rush' if k % 4 == 1 else 'x%d' % (k % 3 + 1), 0.78, 0.14, '#a81a14', 700)]), face='-z', mat='plate#f4f0e4', thick=0.0008)
    # a tall fridge at the end
    w.box('inox', 1.06, 0.90, -0.26, 1.46, 2.04, 0.22, 0.004); w.box('bright', 1.075, 0.93, -0.272, 1.445, 2.02, -0.258, 0.004); w.tube('pipe', bend([(1.11, 1.25, -0.272), (1.11, 1.25, -0.315), (1.11, 1.70, -0.315), (1.11, 1.70, -0.272)], 0.02, 4), 0.009, 10)
    for k, (t, e, g) in enumerate((('開けたら閉める', 'You open it, you close it', '#f2d84a'), ('ぼくの', 'Mine', '#f0a0b8'), ('これは昨日', 'This is yesterday', '#a8d8a0'))):
        with w.push(move(1.30 - 0.03 * k, 1.80 - 0.15 * k, -0.2725) @ rot_z((-4, 6, -2)[k])):
            me.sign(w, (0, 0, 0), 0.15, 0.10, words(g, [(t, 0.20, 0.28, '#16171a', 700), (e, 0.58, 0.19, '#16171a', 600)]), face='-z', mat='plate' + g, thick=0.0006)


D = Court(fill, 512)
build, age = D.build, D.age
