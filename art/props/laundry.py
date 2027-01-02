"""Washing on a roof between two posts. 3.2 x 2.1 x 1.2 m. See roofs.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z, sag

EYES = [((-2.0, 1.5, -2.9), (0, 1.15, 0), 48), ((0.3, 1.6, -1.6), (0.1, 1.45, 0), 50), ((-1.5, 1.4, 2.2), (0, 1.0, 0), 50)]
Y = 1.95




def sheet(w, tone, x0, x1, long, z, folds=4, blow=0.05, seed=0.0, shape=None, y=Y, nu=44, nv=34):
    """Cloth that hangs from a line at y. `shape` gives the edges at each height, 0 at the line."""
    def hang(p, u, t):
        a = shape(t) if shape else (np.zeros_like(t), np.ones_like(t))
        q = a[0] + (a[1] - a[0]) * u; x = x0 + (x1 - x0) * q
        d = y - t * long
        sway = blow * t ** 1.3 * (1 + 0.5 * np.sin(q * 3 + seed)); ripple = (0.010 + 0.030 * t) * np.sin(q * np.pi * folds + seed + 0.8 * t) + 0.006 * np.sin(q * np.pi * folds * 2.7 + 2 * seed + 4 * t)
        return np.stack([x, d + 0.018 * np.abs(np.sin(q * np.pi * 2)) * (1 - t) * -1, z + sway + ripple], 1)
    w.grid('cloth' + tone, (0, 0, 0), (0, 1, 0), (1, 0, 0), nv, nu, bend=lambda p, u, t: hang(p, t, u))


def peg(w, x, z, tone, y=Y):
    for s in (-1, 1):
        w.beam('dot' + tone, (x, y + 0.022, z + s * 0.004), (x, y - 0.045, z + s * 0.011), 0.012, 0.006, 0.001)


def shirt(t):
    """Left and right edge of a T-shirt on a hanger: neck, shoulders, sleeves, body."""
    a = np.interp(t, [0, 0.02, 0.10, 0.20, 0.335, 0.345, 1.0], [0.38, 0.36, 0.14, 0.03, 0.0, 0.19, 0.175]); return a, 1 - a


def fill(me, w):
    r = me.rng
    for s in (-1, 1):
        with w.push(move(s * 1.50, 0, 0)):
            w.lathe('plaster#8a8c88', [(0.20, 0), (0.205, 0.02), (0.185, 0.16), (0.17, 0.17), (0, 0.17)], 28, crease=30)
            w.tube('bright', [(0, 0.16, 0), (0, 2.06, 0)], 0.019, 14); ball(w, 'dot#3a6a9a', 0.024, (0, 2.065, 0), 12)
            w.box('bright', -0.016, Y - 0.025, -0.44, 0.016, Y + 0.005, 0.44, 0.004)
            for z in (-0.40, 0.0, 0.40):
                w.tube('bright', [(0, Y - 0.005, z - 0.03), (0, Y + 0.030, z - 0.022), (0, Y + 0.030, z + 0.022), (0, Y - 0.005, z + 0.03)], 0.005, 7)
    for z, stuff in ((-0.40, 0), (0.0, 1), (0.40, 2)):
        w.tube('bright' if stuff else 'dot#3a6a9a', [(-1.62, Y + 0.004, z), (1.62, Y + 0.004, z)], 0.0125, 12)
    # in front: two shirts, a tea towel, socks on a ring. Then a futon cover. Behind: overalls and a sheet
    sheet(w, '#d8d2c4', -1.36, -0.66, 0.74, -0.40, 3, 0.07, 0.4, shirt, y=Y - 0.09, nv=70); sheet(w, '#1c2a4a', -0.58, 0.14, 0.78, -0.40, 3, 0.08, 2.1, shirt, y=Y - 0.09, nv=70)
    sheet(w, '#c83a2a', 0.26, 0.60, 0.46, -0.40, 2, 0.05, 1.3); sheet(w, '#e0d8c8', 0.66, 0.98, 0.50, -0.40, 2, 0.06, 2.9)
    sheet(w, '#3a5a8a', -1.25, 0.05, 1.20, 0.0, 6, 0.10, 0.9, nu=70, nv=44); sheet(w, '#c8a8b0', 0.18, 1.32, 1.05, 0.0, 5, 0.09, 3.3, nu=60, nv=40)
    sheet(w, '#e4e0d6', -1.30, 0.50, 1.38, 0.40, 8, 0.12, 1.9, nu=90, nv=48); sheet(w, '#4a5a3a', 0.68, 1.26, 1.16, 0.40, 3, 0.07, 0.2, lambda t: (np.interp(t, [0, 0.3, 1], [0.12, 0.0, 0.05]), np.interp(t, [0, 0.3, 1], [0.88, 1.0, 0.95])))
    for x in (-1.01, -0.22):
        w.tube('wood#b08a58', [(x - 0.24, Y - 0.155, -0.39), (x - 0.03, Y - 0.085, -0.395), (x + 0.03, Y - 0.085, -0.395), (x + 0.24, Y - 0.155, -0.39)], 0.008, 8); w.tube('bright', [(x, Y - 0.085, -0.395), (x, Y - 0.03, -0.395), (x + 0.02, Y - 0.01, -0.395), (x + 0.016, Y + 0.018, -0.398), (x, Y + 0.024, -0.40), (x - 0.016, Y + 0.018, -0.402)], 0.0026, 7)
    for tone in ('#d8d2c4', '#1c2a4a', '#c83a2a', '#e0d8c8', '#3a5a8a', '#c8a8b0', '#e4e0d6', '#4a5a3a'):
        w.twin('cloth' + tone, 0.0022)
    for k, (x, z) in enumerate(((0.29, -0.4), (0.57, -0.4), (0.69, -0.4), (0.95, -0.4), (-1.2, 0), (-0.6, 0), (0.0, 0), (0.24, 0), (0.76, 0), (1.26, 0), (-1.24, 0.4), (-0.4, 0.4), (0.44, 0.4), (0.80, 0.4), (1.14, 0.4))):
        peg(w, x, z, ('#3a8ac8', '#e8c83a', '#d85a7a', '#5aa85a')[k % 4])
    with w.push(move(1.24, Y - 0.20, -0.40)):
        w.tube('bright', [(0, 0.20, 0), (0, 0.235, 0.0)], 0.003, 6); w.tube('dot#e8e4dc', [(0.15 * np.cos(a), 0, 0.15 * np.sin(a)) for a in np.linspace(0, 6.28, 30, endpoint=False)], 0.005, 7, closed=True)
        for k in range(4):
            a = k * np.pi / 2; w.tube('bright', [(0, 0.20, 0), (0.15 * np.cos(a), 0, 0.15 * np.sin(a))], 0.0016, 5)
        for k in range(7):
            a = k * 0.897; x, z = 0.15 * np.cos(a), 0.15 * np.sin(a); tone = ('#e8e2d4', '#2a2c34', '#c8783a', '#e8e2d4')[k // 2 % 4]
            w.beam('dot#3a8ac8', (x, 0.012, z), (x, -0.040, z), 0.010, 0.010, 0.001)
            with w.push(move(x, -0.03, z) @ rot_y(float(r.uniform(0, 360)))):
                w.tube('cloth' + tone, bend([(0, 0, 0), (0, -0.17, 0), (0.0, -0.20, -0.085)], 0.03, 5), 0.028, 12, taper=[0.9] + [1.0] * (len(bend([(0, 0, 0), (0, -0.17, 0), (0.0, -0.20, -0.085)], 0.03, 5)) - 2) + [0.75])
    # a basket with the rest, and a box of powder
    with w.push(move(-0.95, 0, -0.62) @ rot_y(16)):
        for k in range(9):
            y = 0.02 + k * 0.032; a = 0.24 + 0.05 * k / 8; b = 0.17 + 0.04 * k / 8
            w.tube('dot#6ab0c8', [(a * np.sign(np.cos(q)) * abs(np.cos(q)) ** 0.5, y, b * np.sign(np.sin(q)) * abs(np.sin(q)) ** 0.5) for q in np.linspace(0, 6.28, 40, endpoint=False)], 0.009 if k in (0, 8) else 0.005, 7, closed=True)
        for k in range(22):
            q = k * 2 * np.pi / 22; c, e = np.sign(np.cos(q)) * abs(np.cos(q)) ** 0.5, np.sign(np.sin(q)) * abs(np.sin(q)) ** 0.5
            w.beam('dot#6ab0c8', (0.24 * c, 0.02, 0.17 * e), (0.29 * c, 0.276, 0.21 * e), 0.016, 0.006, 0.001)
        w.box('dot#6ab0c8', -0.23, 0.010, -0.16, 0.23, 0.020, 0.16, 0.004)
        for k, tone in enumerate(('#d8d2c4', '#8a5a7a', '#e4e0d6', '#4a6a8a', '#c8b898')):
            ball(w, 'cloth' + tone, 0.115, (-0.12 + 0.06 * k, 0.11 + 0.055 * (k % 3), 0.05 * np.sin(k * 2.2)), 22, (1.15, 0.62, 0.95))
    with w.push(move(-0.50, 0, -0.66) @ rot_y(-12)):
        w.box('dot#e8c83a', -0.085, 0, -0.045, 0.085, 0.235, 0.045, 0.004)
        me.sign(w, (0, 0.118, -0.045), 0.168, 0.230, words('#e8c83a', [('白い', 0.08, 0.34, '#1c4a9a', 800), ('昨日より White', 0.48, 0.14, '#c8281c', 700), ('Whiter than yesterday', 0.68, 0.085, '#16171a', 600)]), face='-z', rough=0.5, mat='plate#e8c83a', thick=0.0004)


D = Court(fill, 533)
build, age = D.build, D.age
