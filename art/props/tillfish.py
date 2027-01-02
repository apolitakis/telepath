"""The fish shop's counter: tiles, water, bags to carry fish home in. See till.md."""
import numpy as np
import stall as m_
from carriage import words
from kit import ball, bend, move, rot_x, rot_y, rot_z
from till import BEVEL, FAR, GLOW, NEAR, SCALE, T, W, Till, price

EYES = [((-1.3, 1.75, -3.0), (0, 0.85, 0), 46), ((0.5, 1.7, -1.3), (0.15, 1.05, 0), 50), ((-1.2, 1.55, -1.6), (-0.9, 1.2, 0), 46)]
SEA, FOAM = '#123a4c', '#2f8fa8'
FISH = (('#ff6a1c', '#ffe8d0'), ('#f4f0e4', '#ff4a2a'), ('#ff5a2a', '#f4f0e4'), ('#1a1a22', '#e8c86a'), ('#ff8a3a', '#fff0d8'))


def fish(w, at, long, k, turn=0, roll=0):
    a, b = FISH[k % 5]
    with w.push(move(*at) @ rot_y(turn) @ rot_z(roll)):
        ball(w, 'dot' + a, long * 0.5, (0, 0, 0), 14, (1, 0.50, 0.34)); ball(w, 'dot' + b, long * 0.33, (long * 0.07, -long * 0.045, 0), 12, (1, 0.50, 0.50))
        for s in (-1, 1):
            ball(w, 'black', long * 0.040, (long * 0.33, long * 0.05, s * long * 0.105), 8)
            tail = [(-long * 0.42, 0.0), (-long * 0.85, s * long * 0.30), (-long * 0.70, s * long * 0.04)]
            w.extrude('dot' + a, tail if s < 0 else tail[::-1], -0.0006, 0.0006)
        w.extrude('dot' + a, [(long * 0.16, long * 0.20), (-long * 0.10, long * 0.42), (-long * 0.30, long * 0.16)], -0.0006, 0.0006)


def sack(w, h=0.20, r=0.062, water=0.58):
    """A bag's water, as one sees it: what is above is air and film, for panes()."""
    w.lathe('pane', m_.soft([(0.004, 0), (r * 0.8, 0.008), (r, h * 0.30), (r * 0.96, h * 0.62), (r * 0.45, h * 0.88), (0.010, h)], 2), 30, crease=70)


BAGS = [(-1.24, 0.118, 0), (-1.06, 0.10, 3), (-0.88, 0.115, 2), (-0.70, 0.105, 4)]
BAR = 1.60


def fill(me, w):
    me.body(w, 'skirt', 'bright', 'bright')
    # tiles, here and there one of another blue, and one that is a fish
    for i in range(20):
        for j in range(5):
            x, y = -1.49 + i * 0.149, 0.115 + j * 0.165
            pick = (i * 7 + j * 5) % 11
            tone = FOAM if pick == 0 else '#1b5068' if pick in (3, 6) else '#d8e4e0' if pick == 8 else SEA
            w.box('tile' + tone, x + 0.0025, y + 0.0025, -0.322, x + 0.1465, y + 0.1625, -0.309, 0.004)
    me.sign(w, (-0.45, 0.53, -0.3225), 1.17, 0.315, words('#d8e4e0', [('金魚と 相談', 0.05, 0.42, SEA, 800), ('Goldfish & advice', 0.53, 0.18, '#c8401c', 700), ('三秒で忘れます They forget in three seconds', 0.78, 0.095, SEA, 600)], line=SEA), face='-z', mat='plate#d8e4e0', rough=0.16, thick=0.006)
    # a basin let into the top, with water in it, a net, a fish that waits
    x0, x1, z0, z1, h = -0.38, 0.50, -0.27, 0.25, 0.13
    for a, b, c, d in ((x0, z0, x1, z0 + 0.012), (x0, z1 - 0.012, x1, z1), (x0, z0, x0 + 0.012, z1), (x1 - 0.012, z0, x1, z1)):
        w.box('lacquer#e8ece8', a, T, b, c, T + h, d, 0.004)
    w.tube('lacquer#1c4a9a', [(x0, T + h, z0), (x1, T + h, z0), (x1, T + h, z1), (x0, T + h, z1)], 0.008, 8, closed=True)
    w.box('lacquer#a8c4c4', x0 + 0.012, T, z0 + 0.012, x1 - 0.012, T + 0.008, z1 - 0.012)
    for k in range(11):
        fish(w, (x0 + 0.10 + 0.068 * k, T + 0.045 + 0.016 * (k % 3), -0.16 + 0.31 * ((k * 0.618) % 1)), 0.058 + 0.008 * (k % 3), k, float(me.rng.uniform(0, 360)))
    for k in range(40):
        ball(w, 'dot' + ('#5a6a60', '#c8c0ac', '#8a7a64')[k % 3], float(me.rng.uniform(0.006, 0.012)), (float(me.rng.uniform(x0 + 0.03, x1 - 0.03)), T + 0.012, float(me.rng.uniform(z0 + 0.03, z1 - 0.03))), 8, (1, 0.7, 1))
    with w.push(move(0.40, T + h + 0.010, -0.10) @ rot_y(200)):
        q = np.linspace(0, 2 * np.pi, 28, endpoint=False)
        w.tube('dot#c8281c', [(0.055 * np.cos(a), 0, 0.055 * np.sin(a)) for a in q], 0.004, 8, closed=True); w.lathe('dot#f0ece0', [(0.054, 0.001), (0.0, -0.001)], 28); w.lathe('dot#f0ece0', [(0.0, -0.002), (0.054, 0.0)], 28)
        w.tube('dot#c8281c', [(0.055, 0, 0), (0.18, 0.004, 0)], 0.005, 8)
    me.sign(w, (0.06, T + 0.062, z0), 0.58, 0.072, words('#e8ece8', [('金魚すくい 一回 ¥300', 0.10, 0.44, '#c8401c', 800), ('One try. They choose you', 0.60, 0.28, SEA, 700)]), face='-z', mat='plate#e8ece8')
    # a bar with bags on hooks, each with a fish for somebody
    for x in (-1.36, -0.56):
        w.tube('bright', [(x, T, 0.16), (x, BAR, 0.16)], 0.010, 12)
        with w.push(move(x, T, 0.16)):
            w.lathe('bright', [(0.036, 0), (0.034, 0.008), (0.012, 0.012)], 24, crease=40)
    w.tube('bright', [(-1.40, BAR, 0.16), (-0.52, BAR, 0.16)], 0.010, 12)
    for k, (x, drop, kind) in enumerate(BAGS):
        y = BAR - 0.115 - 0.20
        w.tube('bright', [(x, BAR + 0.012, 0.16), (x, BAR + 0.012, 0.145), (x, BAR - 0.05, 0.145), (x, BAR - 0.065, 0.135), (x, BAR - 0.055, 0.125)], 0.0022, 7)
        w.tube('dot' + ('#c8281c', '#1c5aa8', '#d8a01c', '#c8281c')[k], [(x + 0.010, y + 0.20, 0.13), (x + 0.018, y + 0.26, 0.13), (x, y + 0.262, 0.13), (x - 0.018, y + 0.26, 0.13), (x - 0.010, y + 0.20, 0.13)], 0.0018, 6)
        w.tube('dot#f0ece0', [(x + 0.011 * np.cos(a), y + 0.196, 0.13 + 0.011 * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 14, endpoint=False)], 0.003, 6, closed=True)
        fish(w, (x, y + 0.062, 0.13), 0.060, kind, 160 + 50 * k, 4)
        if k % 2:
            fish(w, (x + 0.005, y + 0.098, 0.135), 0.044, kind + 1, 20 + 50 * k, -6)
    me.sign(w, (-0.96, BAR + 0.055, 0.16), 0.52, 0.085, words('#123a4c', [('お持ち帰り To go', 0.18, 0.60, '#7fe0ff', 800)]), face='-z', glow=0.6, mat='plate#123a4c', thick=0.010)
    # food in tubs, a stack of bowls
    for k, tone in enumerate(('#d8a01c', '#c3281c', '#2a8a4a')):
        with w.push(move(-1.32 + k * 0.125, T, -0.20)):
            w.lathe('dot' + tone, [(0.044, 0), (0.046, 0.004), (0.046, 0.115)], 30, crease=40); w.lathe('black', [(0.048, 0.112), (0.048, 0.132), (0.044, 0.135), (0, 0.135)], 30, crease=40)
            me.sign(w, (0, 0.060, -0.0455), 0.056, 0.062, words('#f0ece0', [(('餌', '薬', '夢')[k], 0.06, 0.58, '#16171a', 800), (('Food', 'Cure', 'Dreams')[k], 0.70, 0.22, '#16171a', 700)]), face='-z', mat='plate#f0ece0')
    for k in range(3):
        with w.push(move(-0.72, T + k * 0.030, -0.18)):
            w.lathe('glaze#a8c8cc', m_.soft([(0.05, 0), (0.10, 0.03), (0.095, 0.10)], 2) + [(0.092, 0.10), (0.095, 0.035), (0.045, 0.006), (0, 0.006)], 36, crease=60) if k == 2 else w.lathe('glaze#a8c8cc', m_.soft([(0.05, 0), (0.10, 0.03), (0.095, 0.10)], 2), 36, crease=60)
    me.register(w, 1.02, '¥300', '#5a8a98'); me.coins(w, 0.68, -0.24, SEA); me.reader(w, 1.36, -0.16)
    me.stand(w, 0.70, 0.10, words('#d8e4e0', [('水をかえる日', 0.07, 0.12, SEA, 800), ('Water day', 0.21, 0.09, SEA, 700), ('昨日', 0.38, 0.26, '#c8401c', 800), ('Yesterday', 0.68, 0.11, '#c8401c', 700), ('毎日 Every day', 0.86, 0.06, SEA, 600)]), wide=0.17, tall=0.24, mat='plate#d8e4e0', turn=10)
    # puddles: this counter never dries
    for k in range(16):
        r = float(me.rng.uniform(0.008, 0.032))
        with w.push(move(float(me.rng.uniform(-0.55, 0.62)), T, float(me.rng.uniform(-0.345, -0.285)))):
            w.lathe('bright', [(r, 0), (r * 0.9, 0.0012), (0, 0.0016)], 18, crease=80)


D = Till(fill, 503)
build, age = D.build, D.age


def panes(w):
    for x, drop, kind in BAGS:
        with w.push(move(x, BAR - 0.315, 0.13)):
            sack(w)
    w.box('pane', -0.366, T + 0.098, -0.256, 0.486, T + 0.100, 0.236)
