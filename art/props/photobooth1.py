"""A photo booth for fun, which makes everybody's eyes bigger. See mall.md."""
import numpy as np
from carriage import words
from kit import ball, circle, move, rot_x, rot_y, rot_z, rounded
from mall import SCALE, Hall, curtain, sky, snap, strip

EYES = [((-1.9, 1.6, -3.3), (0, 1.05, 0), 40), ((0.9, 1.5, -2.2), (0.6, 1.2, -0.7), 42), ((-0.4, 1.3, -1.9), (-0.2, 1.1, 0), 40)]
BEVEL, NEAR, FAR, GLOW = 0.003, 0.05, 0.25, 2.6
PINK, MILK = '#d8789c', '#e0dad2'


def fill(me, w):
    w.box('black', -0.93, 0, -0.70, 0.93, 0.05, 0.73)
    w.box('lacquer' + MILK, -0.95, 0.05, -0.72, 0.95, 0.12, 0.75, 0.01)
    w.box('lacquer' + MILK, -0.95, 0.12, 0.70, 0.95, 2.10, 0.75, 0.008)
    w.box('lacquer' + PINK, -0.95, 0.12, -0.62, -0.90, 1.86, 0.70, 0.008)
    w.box('lacquer' + MILK, -0.95, 1.86, -0.72, 0.95, 2.10, 0.70, 0.02)
    # the machine on the right
    w.box('lacquer' + MILK, 0.36, 0.12, -0.72, 0.95, 1.86, 0.70, 0.02)
    w.box('lacquer' + PINK, 0.340, 0.12, -0.70, 0.362, 1.86, 0.68, 0.004)
    # inside: a wall one stands before, green for the machine
    w.box('plaster#2a8a4a', -0.90, 0.12, 0.66, 0.34, 1.86, 0.70)
    w.box('fold', -0.90, 0.12, -0.60, 0.34, 0.135, 0.66)
    w.box('mask#08090c', 0.330, 0.95, -0.32, 0.341, 1.50, 0.42, 0.004)
    for z0, z1, y0, y1 in ((-0.50, -0.38, 0.70, 1.70), (0.48, 0.60, 0.70, 1.70)):
        w.box('lens#ffe8f0', 0.328, y0, z0, 0.341, y1, z1, 0.003)
    w.box('lens#ffe8f0', -0.80, 1.845, -0.40, 0.20, 1.858, 0.40, 0.003)
    # the curtain, pulled a little aside
    w.tube('bright', [(-0.90, 1.80, -0.655), (0.34, 1.80, -0.655)], 0.011, 10)
    curtain(w, 'cloth#b03464', -0.34, 0.33, 0.50, 1.785, -0.655, 8)
    curtain(w, 'cloth#b03464', -0.895, -0.72, 0.50, 1.785, -0.655, 4, 0.034)
    w.twin('cloth#b03464')
    for x in (*np.linspace(-0.33, 0.32, 9), *np.linspace(-0.885, -0.73, 5)):
        with w.push(move(x, 1.797, -0.655) @ rot_z(90)):
            w.lathe('bright', [(0.018, -0.002), (0.018, 0.002), (0.014, 0.002), (0.014, -0.002)], 14)
    # over the entrance, bulbs around it
    me.sign(w, (0, 1.98, -0.720), 1.66, 0.20, sky('#f080b0', '#8a3ad0', [('昨日のあなた', 0.06, 0.52, '#ffffff', 800, 0.05), ('YOU, AS YOU WERE', 0.64, 0.28, '#4a1060', 800, 0.055), ('写真', 0.10, 0.74, '#fff0a0', 800, 0.74)], 0, 3), face='-z', glow=0.62, mat='plate#f0a0c0', rough=0.2)
    for x in np.arange(-0.88, 0.89, 0.088):
        for y in (1.872, 2.088):
            ball(w, 'lens#ffd890', 0.011, (x, y, -0.722), 10)
    # the front of the machine: what one could look like, a slot for coins, a box the pictures fall into
    for k in range(6):
        me.sign(w, (0.545 + (k % 2) * 0.220, 1.68 - (k // 2) * 0.235, -0.720), 0.205, 0.215, snap(k, ('#f4a8c8', '#a8d8f0', '#c8b0f0', '#f8d890')[k % 4]), face='-z', rough=0.15, glow=0.10, mat='plate#f0e8f0', thick=0.003)
    me.sign(w, (0.655, 1.035, -0.720), 0.44, 0.085, words('#3a2a6a', [('1回 ¥400  一生もの', 0.10, 0.46, '#ffffff', 800), ('One go ¥400, yours for life', 0.60, 0.30, '#ffe680', 700)]), face='-z', mat='plate#3a2a6a')
    w.box('skirt', 0.44, 0.60, -0.734, 0.87, 0.96, -0.715, 0.006)
    me.sign(w, (0.545, 0.845, -0.7345), 0.15, 0.10, words('#060504', [('あと3人', 0.10, 0.40, '#ff8ab0', 700), ('3 more may fit', 0.58, 0.24, '#ffffff', 600)]), face='-z', glow=0.6, mat='plate#060504')
    w.box('black', 0.700, 0.800, -0.7350, 0.706, 0.835, -0.7335); w.box('bright', 0.685, 0.785, -0.7347, 0.721, 0.850, -0.7335, 0.0005)
    for k, tone in enumerate(('#d8282a', '#28a048', '#d8b020')):
        with w.push(move(0.765 + k * 0.035, 0.83, -0.734) @ rot_x(-90)):
            w.lathe('lacquer' + tone, [(0.012, 0), (0.012, 0.006), (0.009, 0.010), (0, 0.011)], 18, crease=50)
    w.box('black', 0.50, 0.635, -0.7352, 0.80, 0.725, -0.7335); w.box('bright', 0.49, 0.625, -0.752, 0.81, 0.650, -0.733, 0.003)
    with w.push(move(0.62, 0.652, -0.745) @ rot_y(12) @ rot_x(-82)):
        me.sign(w, (0, 0, 0), 0.10, 0.075, snap(9, '#f4a8c8'), mat='plate#f0e8f0', thick=0.0008)
    # down below, scuffed by shoes
    w.box('skirt', 0.40, 0.13, -0.728, 0.91, 0.52, -0.718, 0.004)
    for y in np.arange(0.20, 0.44, 0.022):
        w.box('black', 0.52, y, -0.7292, 0.79, y + 0.010, -0.7275)
    # the left side: one large picture
    me.sign(w, (-0.950, 1.02, 0.02), 1.24, 1.58, side, face='-x', rough=0.25, mat='plate#f0a0c0')
    me.sign(w, (0.950, 1.02, 0.0), 1.30, 1.58, side, face='+x', rough=0.25, mat='plate#f0a0c0')
    # pens for writing on the pictures, on a cord at the right
    w.box('lacquer' + PINK, 0.90, 0.98, -0.742, 0.945, 1.06, -0.72, 0.004)


def side(d, w, h):
    sky('#f8b0d0', '#9a60e0', [], 46, 8, 0.27)(d, w, h)
    from mall import HAIR, SKIN, face, print_rows
    for k, (x, y, r) in enumerate(((0.27, 0.58, 0.135), (0.74, 0.60, 0.13), (0.50, 0.47, 0.155))):
        face(d, w * x, h * y, h * r, SKIN[k], HAIR[k + 1], k + 1)
    d.rectangle((0, h * 0.80, w, h), '#ffffff')
    print_rows(d, w, h, [('盛れる 忘れる', 0.03, 0.13, '#ffffff', 800), ('Look better. Remember less.', 0.175, 0.055, '#5a1a8a', 800), ('目が大きくなります', 0.825, 0.075, '#d02878', 800), ('Eyes up to three times larger', 0.915, 0.042, '#3a2a6a', 700)])


D_ = Hall(fill, 411)
build, age = D_.build, D_.age
