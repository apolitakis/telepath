"""Two steel posts and the belt between them, which says what the Registry thinks of queues. 1.9 x 1.0 x 0.35 m, posts 1.6 m apart. Front at -z. See registry.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z
from registry import INK, PALE, plate

EYES = [((-1.1, 1.5, -2.0), (0, 0.55, 0), 50), ((-0.95, 1.25, -0.75), (-0.5, 0.88, 0), 48), ((0.3, 1.2, -1.1), (0.1, 0.88, 0), 46)]
BELT = '#2c3590'


def fill(me, w):
    for s in (-1, 1):
        with w.push(move(s * 0.80, 0, 0)):
            w.lathe('rubber#16181c', [(0, 0), (0.172, 0), (0.172, 0.008), (0.16, 0.009)], 48, crease=35); w.lathe('bright', m_.soft([(0.168, 0.008), (0.166, 0.018), (0.10, 0.032), (0.045, 0.044), (0.030, 0.060), (0.026, 0.075)], 2), 56)
            w.lathe('bright', [(0.026, 0.07), (0.026, 0.84)], 32); w.lathe('black', m_.soft([(0.026, 0.835), (0.036, 0.838), (0.036, 0.955), (0.030, 0.965), (0, 0.968)], 1), 36); w.lathe('bright', [(0.0365, 0.842), (0.0372, 0.844), (0.0372, 0.850), (0.0365, 0.852)], 36)
            for k in range(4):
                with w.push(rot_y(90 * k)):
                    w.box('dot#1c1e24', -0.026, 0.862, -0.044, 0.026, 0.938, -0.030, 0.003); w.box('steel', -0.006, 0.880, -0.0455, 0.006, 0.922, -0.043, 0.001)
    # the belt: woven, it hangs by a finger's width, its clip at one end
    n = 25; x = np.linspace(-0.757, 0.757, n); y = 0.900 - 0.020 * (1 - (x / 0.757) ** 2)
    for side in (1, -1):
        v, nn, uv, f = [], [], [], []
        for a, b in zip(x, y):
            for h in (-0.027, 0.027):
                v.append((a, b + h, -0.0008 * side)); nn.append((0, 0, -side)); uv.append((a, h))
        for i in range(n - 1):
            a, b, c, d = 2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 3
            f += [(a, b, c), (b, d, c)] if side > 0 else [(a, c, b), (b, c, d)]
        w.add('cloth' + BELT, v, nn, uv, f)
    for s in (-1, 1):
        w.box('dot#1c1e24', s * 0.757 - 0.014, 0.868, -0.006, s * 0.757 + 0.014, 0.932, 0.006, 0.003)
    for k in range(3):
        a = -0.46 + 0.46 * k; b = 0.900 - 0.020 * (1 - (a / 0.757) ** 2)
        rows = ([('自分の番を忘れずに', 0.24, 0.54, '#ffffff', 800)], [('Remember your place', 0.28, 0.48, '#ffffff', 700)], [('自分の番を忘れずに', 0.24, 0.54, '#ffffff', 800)])[k]
        with w.push(move(a, b, 0) @ rot_z(np.degrees(np.arctan(0.040 * a / 0.573)))):
            me.sign(w, (0, 0, -0.0009), 0.36, 0.046, words(BELT, rows), face='-z', rough=0.85, mat='plate' + BELT, thick=0.0003); me.sign(w, (0, 0, 0.0009), 0.36, 0.046, words(BELT, rows), face='+z', rough=0.85, mat='plate' + BELT, thick=0.0003)
    # a frame on one post: which queue this is
    with w.push(move(0.80, 0.968, 0)):
        w.tube('bright', [(0, 0, 0), (0, 0.045, 0)], 0.007, 10); w.box('bright', -0.125, 0.045, -0.008, 0.125, 0.245, 0.008, 0.004)
        for face, z in (('-z', -0.0085), ('+z', 0.0085)):
            me.sign(w, (0, 0.145, z), 0.225, 0.175, words(PALE, [('届出の列', 0.10, 0.34, INK, 800), ('Deposits', 0.50, 0.20, INK, 700), ('約 11 年  About 11 years', 0.78, 0.12, '#a81a14', 700)]), face=face, rough=0.45, mat='plate' + PALE, thick=0.0008)
    w.box('rubber#e8a0b0', -0.815, 0.60, -0.0285, -0.790, 0.618, -0.024, 0.004)


D = Court(fill, 769)
build, age = D.build, D.age
