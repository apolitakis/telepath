"""A crêpe cart with its shutter down and its chairs up. See mall.md."""
import numpy as np
import stall as m_
from carriage import words
from kit import ball, bend, move, rot_x, rot_y, rot_z, rounded
from mall import SCALE, Hall, curtain, print_rows

EYES = [((-1.9, 1.7, -3.4), (0, 1.1, 0), 40), ((0.3, 1.5, -1.9), (0.1, 1.15, 0), 42), ((1.2, 1.3, -2.0), (0.7, 0.9, 0), 44)]
BEVEL, NEAR, FAR, GLOW = 0.002, 0.06, 0.25, 2.2
MINT, MILK, RED = '#7aa898', '#e4dccb', '#b8321e'


def fill(me, w):
    # on two wheels with spokes, and a leg
    for s in (-1, 1):
        with w.push(move(0, 0.27, s * 0.50) @ rot_x(90)):
            w.lathe('rubber#101112', [(0.262, -0.014), (0.270, -0.006), (0.270, 0.006), (0.262, 0.014), (0.250, 0.014), (0.250, -0.014), (0.262, -0.014)], 48, crease=30)
            w.lathe('lacquer' + RED, [(0.250, -0.012), (0.250, 0.012), (0.232, 0.010), (0.232, -0.010), (0.250, -0.012)], 48, crease=30)
            w.lathe('brass', [(0, -0.028), (0.030, -0.024), (0.030, 0.024), (0, 0.028)], 20, crease=40)
            for k in range(12):
                q = k * np.pi / 6
                w.tube('lacquer' + RED, [(0.028 * np.cos(q), 0, 0.028 * np.sin(q)), (0.235 * np.cos(q), 0, 0.235 * np.sin(q))], 0.008, 8)
    for x in (-0.86, 0.86):
        w.box('black', x - 0.02, 0, -0.03, x + 0.02, 0.36, 0.03, 0.004)
    # the body: panels with a bead around each, the top of steel
    w.box('lacquer' + MINT, -0.95, 0.36, -0.42, 0.95, 1.00, 0.42, 0.006)
    for k in range(3):
        x0, x1 = -0.92 + k * 0.62, -0.32 + k * 0.62
        p = rounded(x1 - x0 - 0.05, 0.50, 0.05, 6, (x0 + x1) / 2, 0.68)
        w.tube('lacquer' + MILK, [(x, y, -0.421) for x, y in p], 0.007, 8, closed=True)
    w.box('bright', -1.0, 1.00, -0.50, 1.0, 1.035, 0.46, 0.005)
    me.sign(w, (-0.62, 0.68, -0.4205), 0.44, 0.36, words('#7aa898', [('本日 終了', 0.12, 0.34, '#ffffff', 800), ('Closed for today', 0.54, 0.16, '#ffffff', 700), ('昨日も Yesterday too', 0.76, 0.13, '#f4e0a0', 600)]), face='-z', mat='plate#7aa898')
    me.sign(w, (0.0, 0.68, -0.4205), 0.46, 0.38, folded, face='-z', mat='plate#e4dccb')
    me.sign(w, (0.62, 0.68, -0.4205), 0.44, 0.36, words('#7aa898', [('焼きたて', 0.12, 0.34, '#ffffff', 800), ('Made while you wait', 0.54, 0.15, '#ffffff', 700), ('待てる人に If you can', 0.76, 0.13, '#f4e0a0', 600)]), face='-z', mat='plate#7aa898')
    # four posts, a shutter of slats halfway stuck, dark behind it
    for x in (-0.93, 0.93):
        for z in (-0.40, 0.40):
            w.box('lacquer' + MILK, x - 0.022, 1.03, z - 0.022, x + 0.022, 2.02, z + 0.022, 0.004)
    w.box('black', -0.91, 1.035, 0.37, 0.91, 2.0, 0.40)
    for s in (-1, 1):
        w.box('lacquer' + MILK, s * 0.925 - 0.006, 1.035, -0.38, s * 0.925 + 0.006, 2.0, 0.40, 0.002)
    for k in range(19):
        y = 1.215 + k * 0.040
        w.box('skirt', -0.908, y, -0.395, 0.908, y + 0.036, -0.383, 0.005)
    w.box('bright', -0.908, 1.185, -0.400, 0.908, 1.217, -0.378, 0.004)
    with w.push(move(0, 1.20, -0.402) @ rot_x(-90)):
        w.lathe('brass', [(0.018, 0), (0.018, 0.012), (0, 0.014)], 20, crease=40)
    me.sign(w, (0.02, 1.62, -0.396), 0.62, 0.30, words('#e4dccb', [('また昨日', 0.06, 0.52, RED, 800), ('See you yesterday', 0.64, 0.22, '#16171a', 700)], line=RED), face='-z', mat='plate#e4dccb', thick=0.003)
    # what one sees under the shutter: two hot plates, a ladle, batter that dried
    for x in (-0.48, 0.10):
        with w.push(move(x, 1.035, 0.0)):
            w.lathe('black', [(0.20, 0), (0.205, 0.05), (0.20, 0.060), (0.195, 0.064), (0, 0.066)], 44, crease=30)
    with w.push(move(0.55, 1.035, 0.02)):
        w.lathe('bright', m_.soft([(0.06, 0), (0.10, 0.03), (0.115, 0.10)], 2) + [(0.110, 0.10), (0.095, 0.035), (0, 0.02)], 36, crease=50)
    # the menu: eight of them, folded, in the glass case beside the shutter's foot
    w.box('bright', -0.96, 1.035, -0.495, 0.96, 1.045, -0.41, 0.002)
    for k in range(9):
        x = -0.84 + k * 0.21
        if k in (3, 7):
            continue
        with w.push(move(x, 1.045, -0.452) @ rot_y(180 + float(me.rng.normal(0, 4)))):
            w.lathe('bright', [(0.030, 0), (0.030, 0.006), (0.011, 0.012), (0.011, 0.05)], 20, crease=40)
            tone = ('#e890a8', '#e8c060', '#6a3a20', '#90b860')[k % 4]
            w.lathe('dot#d8a860', [(0.006, 0.030), (0.046, 0.150)], 24)
            w.lathe('dot#e8c48a', [(0.046, 0.150), (0.038, 0.146), (0, 0.120)], 24)
            for j in range(3):
                q = j * 2.1 + k
                ball(w, 'dot#f0e8dc', 0.021, (0.017 * np.cos(q), 0.155 + 0.006 * j, 0.017 * np.sin(q)), 14)
            ball(w, 'dot' + tone, 0.013, (0.0, 0.180, 0.006), 12, (1, 1.2, 1))
            for j in range(3):
                ball(w, 'dot' + tone, 0.009, (0.024 * np.cos(j * 2.1 + 1 + k), 0.168, 0.024 * np.sin(j * 2.1 + 1 + k)), 10)
        me.sign(w, (x, 1.020, -0.5005), 0.125, 0.026, words('#e4dccb', [((('苺 Strawberry', '芋 Potato', '餡 Red bean', '', '抹茶 Matcha', '桃 Peach', '黒蜜 Syrup', '', '無 Nothing')[k]), 0.16, 0.66, '#16171a', 700)]), face='-z')
    # the roof: a striped awning that hangs a little, a sign on top
    n, W = 16, 2.16
    for k in range(n):
        x0, x1 = -W / 2 + k * W / n, -W / 2 + (k + 1) * W / n
        mat = 'cloth' + (RED if k % 2 else MILK)
        def top(p, s, t):
            return np.stack([p[:, 0], 2.14 - 0.20 * t - 0.020 * np.sin(t * np.pi) - 0.008 * np.sin(s * np.pi), 0.44 - 1.16 * t], 1)
        w.grid(mat, (x1, 0, 0), (x0, 0, 0), (x1, 0, 1), 6, 14, bend=top)
        def lip(p, s, t):
            return np.stack([p[:, 0], 1.94 - t * (0.085 + 0.045 * np.sin(s * np.pi)), np.full(len(s), -0.722) + 0.006 * np.sin(s * 6.28 + k) * t], 1)
        w.grid(mat, (x1, 0, 0), (x0, 0, 0), (x1, 1, 0), 10, 5, bend=lambda p, s, t: lip(p, s, 1 - t))
    w.twin('cloth' + RED, 0.002); w.twin('cloth' + MILK, 0.002)
    w.tube('bright', [(-W / 2, 1.938, -0.715), (W / 2, 1.938, -0.715)], 0.010, 10)
    for s in (-1, 1):
        w.tube('bright', [(s * 1.05, 1.938, -0.715), (s * 0.94, 1.60, -0.42)], 0.008, 8)
    w.box('lacquer' + MILK, -0.62, 2.10, 0.0, 0.62, 2.40, 0.05, 0.02)
    me.sign(w, (0, 2.25, 0.0), 1.16, 0.25, words('#b8321e', [('クレープ', 0.06, 0.56, '#fff4e0', 800, 0.05), ('CRÊPES', 0.14, 0.44, '#f8d890', 800, 0.60), ('二つの国の味 The taste of two countries', 0.70, 0.18, '#fff4e0', 600)]), face='-z', glow=0.45, mat='plate#b8321e')
    # two chairs put up on the side, a stand with cones of paper
    w.box('lacquer' + RED, 0.955, 0.60, -0.30, 1.05, 0.62, 0.30, 0.003)
    for k in range(7):
        with w.push(move(1.0, 0.62 + k * 0.016, -0.10)):
            w.lathe('dot#e4dccb', [(0.045, 0.0), (0.012, 0.13)], 20) if k == 6 else w.lathe('dot#e4dccb', [(0.045, 0.0), (0.040, 0.016)], 20)
    # a board on the floor
    with w.push(move(1.02, 0, -0.80) @ rot_y(-18)):
        for s in (-1, 1):
            with w.push(move(0, 0.86, 0) @ rot_x(s * 13) @ rot_y(0 if s > 0 else 180)):
                w.box('wood#4a3018', -0.24, -0.86, -0.016, 0.24, 0.0, 0.0, 0.004)
                me.sign(w, (0, -0.37, -0.016), 0.42, 0.62, board, face='-z', mat='plate#1a201c', rough=0.8)


def board(d, w, h):
    from type import write
    d.rectangle((0, 0, w, h), '#1a201c')
    rng = np.random.default_rng(5)
    for _ in range(26):
        x, y = rng.uniform(0, w), rng.uniform(0, h); d.line((x, y, x + rng.uniform(-90, 90), y + rng.uniform(-14, 14)), '#232a26', 7)
    print_rows(d, w, h, [('本日の クレープ', 0.05, 0.10, '#f4f0e0', 700), ("Today's crêpe", 0.17, 0.07, '#f4f0e0', 600), ('ありません', 0.62, 0.13, '#f0b0c0', 800), ('There is none', 0.78, 0.075, '#f0b0c0', 700), ('またどうぞ Come again', 0.91, 0.05, '#b8c8b0', 600)])
    d.polygon([(w * 0.50, h * 0.58), (w * 0.34, h * 0.33), (w * 0.66, h * 0.33)], outline='#f4f0e0', width=6)
    for x in (0.40, 0.50, 0.60):
        d.ellipse((w * (x - 0.07), h * 0.27, w * (x + 0.07), h * 0.27 + w * 0.14), outline='#f4f0e0', width=6)


def folded(d, w, h):
    """One crêpe, large, as the sun."""
    d.rectangle((0, 0, w, h), MILK)
    for k in range(16):
        q = k * np.pi / 8
        d.polygon([(w / 2, h * 0.5), (w / 2 + w * np.cos(q - 0.09), h * 0.5 + w * np.sin(q - 0.09)), (w / 2 + w * np.cos(q + 0.09), h * 0.5 + w * np.sin(q + 0.09))], '#e8b8a0')
    d.polygon([(w * 0.50, h * 0.97), (w * 0.27, h * 0.36), (w * 0.73, h * 0.36)], '#d8a050'); d.polygon([(w * 0.50, h * 0.97), (w * 0.27, h * 0.36), (w * 0.44, h * 0.36)], '#c08838')
    for x, y, r, tone in ((0.36, 0.33, 0.10, '#ffffff'), (0.50, 0.28, 0.12, '#fff8f0'), (0.64, 0.33, 0.10, '#ffffff'), (0.45, 0.20, 0.06, '#d02838'), (0.58, 0.22, 0.055, '#d02838')):
        d.ellipse((w * (x - r), h * y - w * r, w * (x + r), h * y + w * r), tone)


D_ = Hall(fill, 417)
build, age = D_.build, D_.age
