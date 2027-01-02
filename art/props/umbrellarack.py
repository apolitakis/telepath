"""Umbrellas to rent by the hour, each in a lock of its own. 1.3 x 1.5 x 0.45 m. Front at -z. See skywalk.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z

EYES = [((-1.0, 1.55, -1.9), (0, 0.72, 0), 46), ((0.3, 1.35, -0.95), (0.05, 0.82, 0), 50)]
BLUE = '#1d5a8a'
TONES = ('#c8d4d8', '#c8d4d8', '#141a2a', '#c8d4d8', '#8a2a1c', '#c8d4d8', '#c8d4d8', '#1c4a3a', '#c8d4d8')


def brolly(w, tone, long=0.80):
    """Rolled, its point down at the origin, its crook up."""
    n = 64
    for k in range(8):
        q0 = k * np.pi / 4
        w.grid('cloth' + tone, (0, 0, 0), (1, 0, 0), (0, 1, 0), 7, 16, bend=lambda p, s, t, q0=q0: np.stack([(0.005 + 0.028 * np.sin(np.clip(t * 1.05, 0, 1) * np.pi * 0.82) ** 0.8) * np.cos(q0 - s * 1.0) * (0.72 + 0.34 * s), 0.05 + t * 0.54, (0.005 + 0.028 * np.sin(np.clip(t * 1.05, 0, 1) * np.pi * 0.82) ** 0.8) * np.sin(q0 - s * 1.0) * (0.72 + 0.34 * s)], 1))
    w.tube('bright', [(0, 0, 0), (0, long - 0.10, 0)], 0.0045, 9); w.lathe('black', [(0, 0), (0.005, 0.005), (0.006, 0.05), (0, 0.05)], 10, crease=40)
    w.tube('cloth' + tone, [(0.030 * np.cos(a), 0.40, 0.030 * np.sin(a)) for a in np.linspace(0, 6.28, 20, endpoint=False)], 0.005, 6, closed=True)
    w.tube('dot#f0ece0' if tone == '#c8d4d8' else 'wood#3a1c10', bend([(0, long - 0.16, 0), (0, long, 0), (0, long + 0.045, -0.035), (0, long, -0.075), (0, long - 0.035, -0.075)], 0.035, 6), 0.0095, 12)


def fill(me, w):
    r = me.rng
    for s in (-1, 1):
        w.box('lacquer' + BLUE, s * 0.62 - 0.025, 0, -0.20, s * 0.62 + 0.025, 1.18, 0.18, 0.008)
    w.box('lacquer' + BLUE, -0.60, 0, -0.18, 0.60, 0.06, 0.16, 0.006); w.box('black', -0.58, 0.060, -0.16, 0.58, 0.064, 0.14)
    w.box('inox', -0.60, 0.06, 0.15, 0.60, 1.16, 0.165, 0.002)
    for j, (y, z) in enumerate(((0.66, -0.13), (0.80, 0.03))):
        w.box('bright', -0.60, y - 0.045, z - 0.012, 0.60, y + 0.045, z + 0.012, 0.004)
        for k in range(8):
            x = -0.525 + k * 0.15; n = j * 8 + k + 1
            w.tube('bright', [(x - 0.040, y, z - 0.010), (x - 0.040, y, z - 0.085), (x + 0.040, y, z - 0.085), (x + 0.040, y, z - 0.010)], 0.0055, 8)
            w.box('black', x - 0.018, y - 0.030, z - 0.020, x + 0.018, y + 0.022, z - 0.011, 0.002)
            gone = (k * 5 + j * 3) % 7 == 0
            me.light(w, (x, y + 0.012, z - 0.021), '#ff3020' if gone else '#30ff70', 0.0045)
            me.sign(w, (x, y - 0.014, z - 0.020), 0.030, 0.022, words('#e8e2d0', [(str(n), 0.08, 0.84, '#16171a', 800)]), face='-z', mat='plate#e8e2d0', thick=0.0006)
            if not gone:
                with w.push(move(x + float(r.normal(0, 0.004)), 0.066, z - 0.050) @ rot_x(float(r.normal(2, 1.5))) @ rot_z(float(r.normal(0, 1.5))) @ rot_y(float(r.normal(0, 24)))):
                    brolly(w, TONES[(k * 2 + j) % 9], 0.80 + 0.14 * j)
    w.box('lacquer' + BLUE, -0.645, 1.16, -0.22, 0.645, 1.50, 0.18, 0.010)
    me.sign(w, (-0.14, 1.33, -0.22), 0.94, 0.29, words('#1d5a8a', [('貸し傘', 0.10, 0.48, '#ffffff', 800, 0.05), ('Umbrellas', 0.20, 0.30, '#ffffff', 700, 0.56), ('一時間 ¥100  雨は無料 Rain is free', 0.70, 0.19, '#ffcf80', 700, 0.05)]), face='-z', glow=0.5, mat='plate#1d5a8a', thick=0.004)
    w.box('black', 0.36, 1.19, -0.226, 0.62, 1.47, -0.218, 0.003); me.sign(w, (0.49, 1.385, -0.226), 0.20, 0.11, words('#0c1a24', [('残り 11', 0.14, 0.40, '#8dff9a', 800), ('11 left', 0.60, 0.24, '#8dff9a', 700)]), face='-z', glow=0.9, rough=0.06, mat='plate#0c1a24')
    w.box('bright', 0.40, 1.21, -0.232, 0.58, 1.30, -0.224, 0.003); w.box('black', 0.487, 1.24, -0.2335, 0.493, 1.28, -0.2315)


D = Court(fill, 525)
build, age = D.build, D.age
