"""A massage chair that takes coins. Somebody left a shoe. See mall.md."""
import numpy as np
from carriage import words
from kit import bend, move, rot_x, rot_y, rot_z, rounded, unit
from mall import SCALE, Hall

EYES = [((-1.5, 1.4, -1.9), (0, 0.55, 0.05), 40), ((1.2, 1.2, -1.0), (0.2, 0.7, 0), 42)]
BEVEL, NEAR, FAR, GLOW = 0.004, 0.07, 0.25, 2.4
HIDE = 'hide#3a2420'


def pad(w, path, half, thick, ribs=0, mat=HIDE, curl=0.03):
    """Upholstery along a bent line, seen from the side: path holds (z, y). It swells between its seams."""
    p = np.array(bend([(z, y, 0) for z, y in path], 0.10, 6), float)[:, :2]
    run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); long = run[-1]
    def at(t):
        q = np.stack([np.interp(t * long, run, p[:, k]) for k in (0, 1)], 1)
        e = np.stack([np.interp(np.clip(t * long + 0.01, 0, long), run, p[:, k]) - np.interp(np.clip(t * long - 0.01, 0, long), run, p[:, k]) for k in (0, 1)], 1)
        return q, unit(e)
    def shape(_, s, t):
        q, e = at(t)
        n = np.stack([-e[:, 1], e[:, 0]], 1)
        side = np.clip(np.minimum(s, 1 - s) * 2 * half / curl, 0, 1); end = np.clip(np.minimum(t, 1 - t) * long / curl, 0, 1)
        up = thick * np.sqrt(1 - (1 - side) ** 2) * np.sqrt(1 - (1 - end) ** 2)
        if ribs:
            up = up - 0.016 * np.exp(-(np.minimum((t * ribs) % 1, 1 - (t * ribs) % 1) / 0.07) ** 2)
        up = up - 0.014 * np.exp(-((np.abs(s - 0.5) - 0.17) / 0.022) ** 2)
        return np.stack([(0.5 - s) * 2 * half, q[:, 1] + n[:, 1] * up, q[:, 0] + n[:, 0] * up], 1)
    w.grid(mat, (half, 0, 0), (-half, 0, 0), (half, 1, 0), 40, max(24, int(long / 0.016)), bend=shape)


def fill(me, w):
    # the body, with feet
    for x in (-0.28, 0.28):
        for z in (-0.28, 0.34):
            with w.push(move(x, 0, z)):
                w.lathe('black', [(0.03, 0), (0.03, 0.05), (0, 0.05)], 16)
    w.box('case#1e1f22', -0.30, 0.05, -0.36, 0.30, 0.36, 0.42, 0.03)
    # seat and back in one, a footrest that folds out, a pillow
    pad(w, [(-0.40, 0.46), (0.20, 0.40), (0.50, 1.16)], 0.27, 0.075, ribs=7)
    w.box('case#1e1f22', -0.275, 0.33, -0.38, 0.275, 0.44, 0.24, 0.02)
    with w.push(move(0, 0.40, 0.20) @ rot_x(21.5)):
        w.box('case#1e1f22', -0.285, -0.02, 0.0, 0.285, 0.84, 0.13, 0.05)
    pad(w, [(-0.58, 0.10), (-0.43, 0.45)], 0.25, 0.060, ribs=3)
    with w.push(move(0, 0.10, -0.57) @ rot_x(23)):
        w.box('case#1e1f22', -0.26, 0.0, 0.005, 0.26, 0.385, 0.07, 0.02)
    pad(w, [(0.395, 0.965), (0.475, 1.165)], 0.17, 0.115, curl=0.06, mat='hide#50342c')
    # arms one can put one's own into
    for s in (-1, 1):
        arm = rounded(0.66, 0.24, 0.09, 6, -0.02, 0.50)
        with w.push(rot_y(-90)):
            w.extrude('case#26272b', arm, -s * 0.375 - 0.045, -s * 0.375 + 0.045, 0.02)
        w.box(HIDE, s * 0.375 - 0.050, 0.605, -0.30, s * 0.375 + 0.050, 0.645, 0.24, 0.018)
        w.box('bright', s * 0.375 - 0.046, 0.50, -0.20, s * 0.375 + 0.046, 0.506, 0.20, 0.002)
    # the box it wants to be fed through, on a stalk of steel
    w.tube('pipe', bend([(-0.47, 0.40, 0.05), (-0.52, 0.40, 0.05), (-0.52, 0.86, 0.05)], 0.05, 5), 0.016, 14)
    with w.push(move(-0.52, 0.86, 0.05) @ rot_y(14) @ rot_x(18)):
        w.box('lacquer#a81a14', -0.085, 0, -0.045, 0.085, 0.26, 0.045, 0.012)
        me.sign(w, (0, 0.200, -0.045), 0.145, 0.085, words('#ece8dc', [('10分 ¥200', 0.08, 0.44, '#a81a14', 800), ('Ten minutes of nothing', 0.60, 0.22, '#16171a', 700)]), face='-z')
        me.sign(w, (0, 0.128, -0.045), 0.10, 0.034, words('#060504', [('おやすみ Good night', 0.20, 0.54, '#ff9a40', 700)]), face='-z', glow=0.7, mat='plate#060504')
        w.box('bright', -0.030, 0.040, -0.048, 0.030, 0.090, -0.044, 0.001); w.box('black', -0.003, 0.050, -0.0488, 0.003, 0.082, -0.0475)
    me.sign(w, (0.421, 0.50, 0.02), 0.42, 0.13, words('#26272b', [('極楽 二号', 0.10, 0.46, '#c8a860', 800), ('PARADISE MODEL 2', 0.62, 0.24, '#c8a860', 700)]), face='+x', mat='plate#26272b')
    # a towel over the back, a slipper below
    def cloth(p, s, t):
        over = np.clip((t - 0.45) / 0.1, 0, 1)
        y = np.where(t < 0.5, 1.205 - (0.5 - t) * 0.5, 1.205 - (t - 0.5) * 0.62) + 0.004 * np.sin(s * 22)
        z = np.where(t < 0.5, 0.40 - (0.5 - t) * 0.19, 0.40 + 0.0 * t) + over * 0.25 * np.clip(1, 0, 1) * (1 - 0.25 * np.clip(t - 0.55, 0, 1)) - 0.012
        return np.stack([p[:, 0] + 0.006 * np.sin(t * 8), y, z], 1)
    w.grid('cloth#a8a498', (0.15, 0, 0), (-0.15, 0, 0), (0.15, 1, 0), 24, 34, bend=cloth)
    w.twin('cloth#a8a498', 0.004)
    with w.push(move(-0.02, 0.004, -0.78) @ rot_y(24)):
        with w.push(rot_x(-90)):
            w.extrude('dot#1a8a4a', rounded(0.10, 0.27, 0.046, 7), 0, 0.016, 0.004)
        w.grid('dot#1a8a4a', (0.050, 0, -0.115), (-0.050, 0, -0.115), (0.050, 0, 0.010), 16, 8, bend=lambda p, s, t: np.stack([p[:, 0] * (0.72 + 0.28 * np.sin(np.clip(t * 2.2, 0, 1) * np.pi / 2)), 0.014 + (0.022 + 0.036 * t) * np.sqrt(np.clip(1 - ((s - 0.5) * 2) ** 2, 0, 1)), p[:, 2]], 1))
    w.tube('rubber#101112', bend([(0.20, 0.10, 0.42), (0.24, 0.012, 0.50), (0.10, 0.012, 0.64), (-0.20, 0.012, 0.66)], 0.06, 5), 0.006, 8)


D_ = Hall(fill, 414)
build, age = D_.build, D_.age
