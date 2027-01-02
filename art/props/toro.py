"""A stone lantern with moss on its shoulders and a candle that takes two batteries. 0.75 x 2.0 x 0.75 m. Front at -z. See garden.md."""
import numpy as np
import stall as m_
from carriage import words
from garden import BEVEL, FAR, GLOW, NEAR, SCALE, STONE, Garden
from kit import ball, bend, move, rot_x, rot_y, rot_z

EYES = [((-1.7, 1.5, -2.9), (0, 1.0, 0), 42), ((-0.5, 1.75, -1.1), (0, 1.45, 0), 48)]


def six(w, mat, profile, at=0.0, bulge=0.0, n=18):
    """A body with six sides from a profile of radius and height, its sides hollowed a little where bulge is below 0."""
    p = np.array(profile, float); m = 72
    def body(q, u, t):
        a = u * 2 * np.pi; k = t * (len(p) - 1); r, y = np.interp(k, np.arange(len(p)), p[:, 0]), np.interp(k, np.arange(len(p)), p[:, 1]); d = np.abs(np.mod(a + np.pi / 6, np.pi / 3) - np.pi / 6)
        f = np.cos(np.pi / 6) / np.cos(np.pi / 6 - d) * (1 + bulge * (d / (np.pi / 6)) ** 2)
        return np.stack([r * f * np.cos(a), y, r * f * np.sin(a)], 1)
    w.grid(mat, (0, 0, 0), (-1, 0, 0), (0, 1, 0), m, len(p) * 2 - 2, bend=lambda q, u, t: body(q, 1 - u, t))


def fill(me, w):
    M = 'mossy' + STONE
    w.lathe(M, m_.soft([(0.360, -0.01), (0.372, 0.06), (0.345, 0.115), (0.10, 0.12), (0, 0.12)], 1), 9, crease=35)
    # a foot with petals, a shaft with a ring, a platform with petals
    w.lathe(M, m_.soft([(0.245, 0.11), (0.250, 0.165), (0.225, 0.205), (0.150, 0.235), (0.128, 0.255)], 1), 48, crease=50)
    for k in range(12):
        a = np.radians(30 * k)
        with w.push(move(0.205 * np.cos(a), 0.190, 0.205 * np.sin(a)) @ rot_y(-30 * k + 90)):
            ball(w, M, 0.055, (0, 0, 0), 14, (0.95, 0.62, 0.70))
    w.lathe(M, m_.soft([(0.128, 0.25), (0.118, 0.34), (0.112, 0.60), (0.120, 0.625), (0.134, 0.645), (0.134, 0.685), (0.120, 0.705), (0.112, 0.73), (0.116, 0.98), (0.130, 1.06)], 1), 40, crease=60)
    w.lathe(M, m_.soft([(0.130, 1.04), (0.170, 1.075), (0.235, 1.135), (0.255, 1.17)], 1), 48, crease=60)
    for k in range(12):
        a = np.radians(30 * k + 15)
        with w.push(move(0.200 * np.cos(a), 1.115, 0.200 * np.sin(a)) @ rot_y(-30 * k + 75) @ rot_x(-28)):
            ball(w, M, 0.054, (0, 0, 0), 14, (0.95, 0.75, 0.55))
    six(w, M, [(0.285, 1.165), (0.300, 1.175), (0.300, 1.225), (0.285, 1.238), (0.0, 1.240)])
    # the box for the fire: six posts, two windows of paper, a moon and a sun cut through, a deer on the back
    for k in range(6):
        a = np.radians(60 * k)
        with w.push(move(0.198 * np.cos(a), 1.236, 0.198 * np.sin(a)) @ rot_y(-60 * k + 90)):
            w.box(M, -0.026, 0, -0.022, 0.026, 0.285, 0.022, 0.006)
        with w.push(rot_y(-60 * k - 30 + 90) @ move(0, 0, 0)):
            z = 0.172; y0 = 1.236
            w.box(M, -0.085, y0, z - 0.018, 0.085, y0 + 0.045, z + 0.014, 0.004); w.box(M, -0.085, y0 + 0.240, z - 0.018, 0.085, y0 + 0.285, z + 0.014, 0.004)
            if k in (1, 4):
                w.box('lens#ffb060', -0.085, y0 + 0.045, z - 0.012, 0.085, y0 + 0.240, z - 0.008, 0)
                for x in (-0.045, 0, 0.045):
                    w.box('wood#4a3826', x - 0.0035, y0 + 0.045, z - 0.008, x + 0.0035, y0 + 0.240, z - 0.001, 0.001)
                for y in (0.095, 0.145, 0.195):
                    w.box('wood#4a3826', -0.085, y0 + y - 0.0035, z - 0.0085, 0.085, y0 + y + 0.0035, z - 0.002, 0.001)
            else:
                w.box(M, -0.085, y0 + 0.040, z - 0.016, 0.085, y0 + 0.245, z + 0.004, 0.003)
                # a moon of light in each closed side
                with w.push(move(0, y0 + 0.155, z + 0.004) @ rot_x(90)):
                    w.lathe('lens#ffb060', [(0.040 if k % 2 else 0.032, 0), (0.0, 0.001)], 28); w.lathe(M, m_.soft([(0.058, 0), (0.056, 0.008), (0.044, 0.008), (0.040, 0)], 1), 30, crease=50)
    # the roof: six curls at its corners, moss where the rain stays
    six(w, M, [(0.20, 1.515), (0.345, 1.520), (0.372, 1.538), (0.366, 1.560), (0.285, 1.610), (0.200, 1.665), (0.120, 1.715), (0.085, 1.735)], bulge=-0.045)
    for k in range(6):
        a = np.radians(60 * k); c, s = np.cos(a), np.sin(a)
        t = np.linspace(0, 1, 26); g = -0.9 + 5.2 * t; r = 0.046 * (1 - 0.72 * t)
        pts = [((0.352 + q * np.sin(h)) * c, 1.585 - q * np.cos(h) + 0.006, (0.352 + q * np.sin(h)) * s) for q, h in zip(r, g)]
        w.tube(M, pts, 0.021, 10, taper=list(1 - 0.45 * t))
        w.tube(M, [(0.12 * c, 1.728, 0.12 * s), (0.20 * c, 1.680, 0.20 * s), (0.28 * c, 1.628, 0.28 * s), (0.322 * c, 1.586, 0.322 * s)], 0.018, 10)
    w.lathe(M, m_.soft([(0.090, 1.728), (0.105, 1.750), (0.100, 1.775), (0.060, 1.790), (0.055, 1.805), (0.088, 1.840), (0.092, 1.880), (0.065, 1.930), (0.018, 1.968), (0, 1.985)], 2), 36, crease=60)
    # cushions of moss on the shoulders and on the foot
    def side(a):
        d = abs((a + np.pi / 6) % (np.pi / 3) - np.pi / 6); return np.cos(np.pi / 6) / np.cos(np.pi / 6 - d)
    for k in range(90):
        a = float(me.rng.uniform(0, 6.28)); f = side(a)
        if k % 3 == 0:
            r, y = float(me.rng.uniform(0.27, 0.335)), 0.117
        elif k % 3 == 1:
            r, y = float(me.rng.uniform(0.235, 0.275)) * f, 1.237
        else:
            q = float(me.rng.uniform(0.15, 0.345)); r, y = q * f, float(np.interp(q, [0.12, 0.20, 0.285, 0.366], [1.713, 1.663, 1.608, 1.560]))
        ball(w, 'moss', float(me.rng.uniform(0.010, 0.027)), (r * np.cos(a), y, r * np.sin(a)), 8, (1.3, 0.30, 1.3))
    # a candle from the store for a hundred yen stands on the platform, its switch on, its box beside the foot
    me.sign(w, (0, 0.46, -0.1165), 0.082, 0.165, words('#8d8f88', [('奉', 0.02, 0.44, '#2e302c', 800), ('納', 0.50, 0.44, '#2e302c', 800)]), face='-z', rough=0.95, mat='plate#8d8f88', thick=0.0006)
    with w.push(move(0.235, 0.121, -0.20) @ rot_y(24)):
        w.box('dot#e8e4d8', -0.042, 0, -0.022, 0.042, 0.088, 0.022, 0.002); me.sign(w, (0, 0.044, -0.0222), 0.080, 0.082, words('#f0b030', [('LEDキャンドル', 0.08, 0.20, '#7a1a14', 800), ('Eternal flame', 0.36, 0.17, '#7a1a14', 700), ('単3×2本 · 2 x AA', 0.64, 0.14, '#3a2a14', 700)]), face='-z', rough=0.4, mat='plate#f0b030', thick=0.0004)
    for k in range(2):
        with w.push(move(0.165 + 0.02 * k, 0.1285, -0.285 + 0.03 * k) @ rot_y(20 + 50 * k) @ rot_z(90)):
            w.lathe('dot#1c1c1e', [(0, -0.024), (0.007, -0.024), (0.007, 0.012), (0, 0.012)], 14, crease=35); w.lathe('brass', [(0, 0.012), (0.007, 0.012), (0.007, 0.024), (0.003, 0.024), (0.003, 0.027), (0, 0.027)], 14, crease=35)
    me.lamps.append(np.array([0, 1.38, -0.30])); me.lamps.append(np.array([0, 1.38, 0.30]))


D = Garden(fill, 802)
build, age = D.build, D.age
