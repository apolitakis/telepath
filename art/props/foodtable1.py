"""A table of the food court with four seats on arms. Somebody left in the middle of it all. See court.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Y, Court, bowl, noodles, number, soda, table
from kit import ball, bend, move, rot_x, rot_y, rot_z

EYES = [((-1.0, 1.55, -1.7), (0, 0.55, 0), 46), ((0.1, 1.35, -0.75), (0.02, 0.74, 0), 50)]
def fill(me, w):
    r = me.rng
    table(me, w, '#b8452a')
    number(me, w, 27, 0.10, 0.20, 12)
    with w.push(rot_y(6)):
        me.trays(w, -0.02, -0.20, 1, '#6a2018', y=Y)
        y = Y + 0.010
        with w.push(move(-0.10, y, -0.20)):
            bowl(w, '#a81a14', fill='#8a5020'); noodles(w, r, 0.05, 0.056, '#d8b060', 9)
            ball(w, 'wax#f4efe6', 0.018, (0.03, 0.060, 0.01), 14, (1, 0.5, 1.2))
        for s in (-1, 1):
            w.beam('wood#c89a60', (-0.16 + 0.010 * s, y + 0.078, -0.30), (-0.05 + 0.016 * s, y + 0.080, -0.09), 0.005, 0.005)
        with w.push(move(0.10, y, -0.13)):
            w.lathe('glaze#7a9094', [(0.028, 0), (0.034, 0.085), (0.031, 0.085), (0.027, 0.045), (0, 0.045)], 26, crease=50)
        for k in range(4):
            with w.push(move(0.08 + 0.006 * k, y + 0.003 * k, -0.255) @ rot_y(18 * k)):
                w.box('dot#f4f0e8', -0.045, 0, -0.030, 0.045, 0.003, 0.030, 0.001)
        ball(w, 'dot#f4f0e8', 0.022, (0.14, y + 0.016, -0.20), 7, (1.2, 0.8, 1))
    # across: a cream soda, half gone, and a phone that rings for nobody
    with w.push(move(0.20, Y, 0.06)):
        soda(w, '#2ab04a', False)
    with w.push(move(-0.17, Y, 0.17) @ rot_y(-32)):
        w.box('black', -0.037, 0, -0.077, 0.037, 0.009, 0.077, 0.004)
        me.flat(w, (0, 0.0085, 0), 0.068, 0.146, words('#0c1426', [('着信', 0.12, 0.12, '#ffffff', 700), ('Calling', 0.25, 0.07, '#a8b8d8', 600), ('自分', 0.40, 0.20, '#7fe0ff', 800), ('Me', 0.62, 0.12, '#7fe0ff', 700), ('× 27', 0.82, 0.08, '#ff7060', 700)]), turn=0, glow=0.9, rough=0.06, mat='plate#0c1426', thick=0.0008)
    # a coat over one of the seats, a bag at its foot
    with w.push(rot_y(45) @ move(0.60, 0.455, 0)):
        def drape(p, s, t):
            x, z = (s - 0.5) * 0.66, (t - 0.5) * 0.58; d = np.hypot(x, z); q = np.arctan2(z, x); out = np.clip(d - 0.165, 0, 1)
            k = np.where(d > 0.165, (0.165 + out * 0.22) / np.maximum(d, 1e-6), 1.0) * (1 + out * 0.9 * np.sin(q * 7 + 1))
            return np.stack([x * k, 0.014 - out * 1.15 + 0.0015 * np.sin(x * 40) * np.cos(z * 31), z * k], 1)
        w.grid('cloth#3a4a5a', (0, 0, 1), (1, 0, 1), (0, 0, 0), 56, 56, bend=drape); w.twin('cloth#3a4a5a', 0.004)


D = Court(fill, 515)
build, age = D.build, D.age
