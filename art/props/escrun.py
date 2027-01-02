"""Six steps from the middle of the escalator. See mall.md."""
import numpy as np
from kit import move, rot_x, rot_y, rot_z
from mall import D, N, R, S, SCALE, Hall, edge, off, words

EYES = [((-1.6, 2.2, 2.6), (1.0, 0.9, 0), 40), ((0.2, 2.0, 0.4), (1.1, 0.9, 0), 46), ((0.4, -0.9, 2.4), (1.0, 0.5, 0), 42)]
BEVEL, NEAR, FAR, GLOW = 0.002, 0.10, 0.30, 2.4
K = 6


def fill(me, w):
    me.steps(w, K)
    a, b = edge(0), edge(K)
    low, top = -0.62, 0.285
    me.sides(w, [a, b], [off(a, low), off(b, low), off(b, top), off(a, top)], [off(a, 0.95), off(b, 0.95)])
    long = float(np.linalg.norm(b - a)); turn = np.degrees(np.arctan2(R, D))
    with w.push(move(a[0], a[1], 0) @ rot_z(turn)):
        # below: panels with a gap between them, a line of light down each side
        for k in range(2):
            w.box('inox', k * long / 2 + 0.006, low - 0.008, -1.13, (k + 1) * long / 2 - 0.006, low + 0.004, 1.13, 0.003)
        w.box('black', 0, low + 0.004, -1.15, long, low + 0.02, 1.15)
        for s in (-1, 1):
            w.box('inox', 0, low - 0.016, s * 1.128, long, low + 0.05, s * 1.166, 0.003)
            # seams and screws of the cheeks
            for k in range(3):
                x = k * long / 2
                w.box('black', x - 0.002 if k else 0, low + 0.05, s * 1.1596, x + 0.002 if k < 2 else long, top - 0.02, s * 1.1604)
            me.domes(w, [(q, y, s * 1.160) for q in np.arange(0.06, long, 0.37) for y in (low + 0.075, top - 0.035)], 0.005, 'bright', 'z' if s > 0 else '-z')
            me.domes(w, [(q, 0.18, s * 0.9905) for q in np.arange(0.10, long, 0.52)], 0.0045, 'bright', '-z' if s > 0 else 'z')
        me.sign(w, (long * 0.25, -0.16, 1.160), 0.62, 0.16, words('#d8d4c8', [('手すりに つかまって', 0.10, 0.42, '#16171a', 700), ('Hold the handrail', 0.60, 0.26, '#a81a14', 700)], line='#16171a'))
        me.sign(w, (long * 0.75, -0.16, -1.160), 0.62, 0.16, words('#c8a020', [('ベビーカーは エレベーターへ', 0.12, 0.36, '#16171a', 700), ('Strollers, use the elevator', 0.58, 0.28, '#16171a', 700)], line='#16171a'), face='-z', mat='plate#c8a020')


D_ = Hall(fill, 401)
build, age = D_.build, D_.age
