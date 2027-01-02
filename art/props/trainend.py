"""Where one metro car goes over into the next: a wall with an open way, folds of rubber behind it. See train.md."""
import numpy as np
from carriage import SCALE, Car, line_map, poster, words
from kit import bend, move, rot_x, rounded

EYES = [((-0.9, 1.5, -2.4), (0, 1.25, 0), 40), ((0.3, 1.5, -1.4), (0.85, 1.3, 0), 46)]
BEVEL, NEAR, FAR, GLOW = 0.002, 0.04, 0.20, 2.2


def fill(me, w):
    # the wall, 2.60 wide, its middle at z = 0, seen from -z
    for s in (-1, 1):
        w.box('liner', min(s * 0.50, s * 1.30), 0.10, -0.058, max(s * 0.50, s * 1.30), 2.34, 0.0, 0.0015)
        w.box('bright', min(s * 0.50, s * 1.30), 0.0, -0.062, max(s * 0.50, s * 1.30), 0.10, 0.0, 0.002)
        w.box('bright', s * 0.505 - 0.020, 0.0, -0.072, s * 0.505 + 0.020, 2.02, 0.050, 0.008)
        me.domes(w, [(s * x, y, -0.058) for x in (0.60, 1.22) for y in (0.16, 0.9, 1.6, 2.26)], 0.005, 'bright', '-z')
    w.box('liner', -0.50, 2.0, -0.058, 0.50, 2.34, 0.0, 0.0015); w.box('bright', -0.528, 1.985, -0.075, 0.528, 2.028, 0.053, 0.008)
    w.box('bright', -0.50, -0.02, -0.075, 0.50, 0.006, 0.34, 0.003)
    for k in range(14):
        w.box('bright', -0.47, 0.005, -0.060 + k * 0.027, 0.47, 0.009, -0.050 + k * 0.027, 0.001)
    # folds: every second frame is wider
    for k in range(7):
        z = 0.055 + k * 0.042
        r = 0.020 if k % 2 else 0.0
        p = rounded(1.06 + 2 * r, 2.10 + 2 * r, 0.10, 5, 0, 1.0)
        q = rounded(1.06 + 2 * (0.020 - r), 2.10 + 2 * (0.020 - r), 0.10, 5, 0, 1.0)
        n = len(p)
        for i in range(n):
            j = (i + 1) % n
            w.quad('fold', (*p[j], z), (*p[i], z), (*q[i], z + 0.042), (*q[j], z + 0.042))
    # a door that slid away, its handle still out
    w.box('inox', 0.455, 0.02, 0.008, 0.500, 1.98, 0.034, 0.002); w.tube('bright', [(0.462, 0.95, 0.040), (0.462, 1.12, 0.040)], 0.007, 8)
    me.sign(w, (-0.90, 1.52, -0.058), 0.58, 0.20, line_map(1), face='-z', rough=0.25)
    me.sign(w, (-0.90, 1.18, -0.058), 0.50, 0.36, poster(1), face='-z', rough=0.4)
    me.sign(w, (0.0, 2.17, -0.058), 0.44, 0.13, words('#d8d4c8', [('1  2', 0.12, 0.62, '#16171a', 800, 0.08), ('号車', 0.16, 0.34, '#16171a', 700, 0.55), ('Cars', 0.56, 0.28, '#16171a', 600, 0.56)]), face='-z')
    me.sign(w, (0.90, 1.72, -0.058), 0.44, 0.15, words('#1d4f6a', [('走らないで', 0.10, 0.38, '#ffffff', 700), ('No running between cars', 0.58, 0.22, '#c8dce8', 600)]), face='-z', mat='plate#1d4f6a')
    # a cabinet for brakes, with a seal on it, and a lever
    w.box('liner', 0.66, 0.55, -0.090, 1.14, 1.50, -0.050, 0.006)
    w.box('black', 0.665, 1.02, -0.0905, 1.135, 1.024, -0.089)
    for y in (0.72, 1.32):
        with w.push(move(0.70, y, -0.090) @ rot_x(-90)):
            w.lathe('bright', [(0.014, 0), (0.014, 0.004), (0, 0.005)], 18, crease=40)
    me.sign(w, (0.90, 1.24, -0.090), 0.32, 0.19, words('#d8d4c8', [('ブレーキ', 0.08, 0.34, '#a81a14', 800), ('Brakes', 0.44, 0.24, '#a81a14', 700), ('係員以外は触れないこと', 0.74, 0.13, '#16171a', 500)]), face='-z')
    w.tube('dot#a81a14', bend([(0.90, 0.90, -0.088), (0.90, 0.90, -0.13), (0.90, 0.70, -0.14)], 0.02, 4), 0.010, 10)


D = Car(fill, 208)
build, age = D.build, D.age
