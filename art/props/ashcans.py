"""Three cans of zinc in front of a stoop, one lid off, paper in a bundle beside them. 1.55 x 1.0 x 0.6 m. Front at -z. See sidewalks.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z, sag

EYES = [((-1.6, 1.4, -2.2), (0, 0.42, 0), 44), ((0.1, 1.3, -1.25), (0.05, 0.55, 0), 48), ((1.5, 0.9, -1.1), (0.6, 0.25, 0), 44)]


def lid(w):
    w.lathe('galv', m_.soft([(0.238, -0.020), (0.240, 0.004), (0.226, 0.010), (0.190, 0.022), (0.120, 0.046), (0.050, 0.056), (0, 0.057)], 1), 56, crease=50); w.lathe('galv', [(0, 0.053), (0.118, 0.042), (0.188, 0.018), (0.232, 0.0), (0.234, -0.020)], 56, crease=50)
    w.tube('galv', bend([(-0.060, 0.050, 0), (-0.060, 0.092, 0), (0.060, 0.092, 0), (0.060, 0.050, 0)], 0.02, 6), 0.0065, 10)


def can(w, rng, bent=0.0):
    """Ribs all around, hoops, two handles. Dented where the truck drops it."""
    n = 168
    def wall(p, u, t):
        a = u * 2 * np.pi; rib = 0.0060 * np.clip(np.sin(a * 28) * 1.6, -1, 1) * np.clip(np.minimum(t - 0.10, 0.84 - t) * 30, 0, 1)
        q = 0.186 + 0.036 * t + rib - bent * np.exp(-((u - 0.72) / 0.045) ** 2 - ((t - 0.35) / 0.16) ** 2)
        return np.stack([q * np.cos(a), 0.035 + 0.625 * t, q * np.sin(a)], 1)
    w.grid('galv', (0, 0, 0), (-1, 0, 0), (0, 1, 0), n, 18, bend=lambda p, u, t: wall(p, 1 - u, t))
    w.lathe('galv', [(0, 0.030), (0.180, 0.030), (0.196, 0), (0.200, 0), (0.198, 0.060), (0.190, 0.062)], 56, crease=35)
    for y, q in ((0.10, 0.194), (0.56, 0.220), (0.658, 0.224)):
        w.lathe('galv', m_.soft([(q - 0.004, y - 0.012), (q + 0.007, y - 0.005), (q + 0.007, y + 0.005), (q - 0.004, y + 0.012)], 1), 56, crease=60)
    w.lathe('galv', [(0.222, 0.660), (0.214, 0.656), (0.150, 0.500), (0, 0.480)], 56, crease=50)
    for s in (-1, 1):
        w.box('galv', s * 0.222 - 0.006, 0.455, -0.045, s * 0.222 + 0.006, 0.500, 0.045, 0.003); w.tube('galv', bend([(s * 0.226, 0.478, -0.058), (s * 0.262, 0.440, -0.058), (s * 0.262, 0.440, 0.058), (s * 0.226, 0.478, 0.058)], 0.02, 6), 0.0055, 10)


def bag(w, rng, tone, r=0.2, y=0.0):
    """A full sack, tied at the top."""
    def skin(p, u, t):
        a = u * 2 * np.pi; f = np.sin(np.pi * np.clip(0.06 + t * 0.90, 0, 1)) ** 0.62
        crease = 1 + 0.05 * np.sin(a * 5 + t * 6) + 0.045 * np.sin(a * 9 - t * 11) + 0.10 * t ** 4 * np.sin(a * 14)
        return np.stack([r * f * crease * np.cos(a), y + r * 1.55 * t ** 1.05, r * f * crease * np.sin(a)], 1)
    w.grid('dot' + tone, (0, 0, 0), (-1, 0, 0), (0, 1, 0), 90, 34, bend=lambda p, u, t: skin(p, 1 - u, t))
    for k in range(4):
        q = np.radians(90 * k + 20); w.tube('dot' + tone, [(0.01 * np.cos(q), y + r * 1.50, 0.01 * np.sin(q)), (0.035 * np.cos(q), y + r * 1.66, 0.035 * np.sin(q)), (0.055 * np.cos(q), y + r * 1.68, 0.055 * np.sin(q))], 0.012, 8)


def fill(me, w):
    r = me.rng
    for k, (x, z, a, bent) in enumerate(((-0.50, 0.02, 10, 0.0), (0.0, -0.01, 64, 0.030), (0.49, 0.03, -30, 0.0))):
        with w.push(move(x, 0, z) @ rot_y(a)):
            can(w, r, bent)
            if k != 1:
                with w.push(move(0, 0.676, 0) @ rot_x((0, 0, -7)[k])):
                    lid(w)
        house = ('12', '12½', '14')[k]
        me.sign(w, (x, 0.36, z - (0.214 if k != 1 else 0.208)), 0.13, 0.11, words('#a8aaa6', [(house, 0.10, 0.62, '#1a1c1e', 800), ('西十七丁目 W 17', 0.76, 0.17, '#1a1c1e', 700)]), face='-z', rough=0.7, mat='plate#a8aaa6', thick=0.004)
    # the middle one is too full for its lid, which leans in front
    with w.push(move(0.0, 0.52, -0.01)):
        bag(w, r, '#1c1e22', 0.200)
    with w.push(move(0.235, 0.236, -0.255) @ rot_x(-76) @ rot_y(24)):
        lid(w)
    # newspapers and a broken lamp's box, tied with string, waiting for Tuesday
    with w.push(move(-0.25, 0, -0.27) @ rot_y(12)):
        for k in range(17):
            y = 0.011 * k; d = float(r.normal(0, 0.003)); w.box('paper' + ('#c8c2b0', '#d8d2c0', '#bab4a2')[k % 3], -0.145 + d, y, -0.105 + d, 0.145 + d, y + 0.0102, 0.105 + d, 0.002)
        me.sign(w, (0, 0.0935, -0.1095), 0.24, 0.15, words('#c8c2b0', [('~' * 30, 0.06 + 0.115 * j, 0.03, '#6a665c', 600) for j in range(8)]), face='-z', rough=0.95, mat='plate#c8c2b0', thick=0.0004) if False else None
        w.tube('rope#c8b48a', [(0, -0.001, -0.108), (0, 0.1885, -0.108), (0, 0.1885, 0.108), (0, -0.001, 0.108)], 0.0022, 6, closed=True); w.tube('rope#c8b48a', [(-0.149, -0.001, 0), (-0.149, 0.1888, 0), (0.149, 0.1888, 0), (0.149, -0.001, 0)], 0.0022, 6, closed=True)
        for s in (-1, 1):
            w.tube('rope#c8b48a', [(0.020 * np.sin(q) * s * 1.5 + s * 0.022, 0.191 + 0.006 * np.sin(q * 0.5), 0.016 * np.cos(q)) for q in np.linspace(0, 6.28, 14, endpoint=False)], 0.0020, 5, closed=True)
    with w.push(move(0.72, 0, -0.14) @ rot_y(-18)):
        for a, b, c, d in ((-0.13, -0.11, 0.13, -0.106), (-0.13, 0.106, 0.13, 0.11), (-0.13, -0.106, -0.126, 0.106), (0.126, -0.106, 0.13, 0.106)):
            w.box('paper#a07c50', a, 0, b, c, 0.27, d)
        me.sign(w, (0, 0.15, -0.1102), 0.19, 0.13, words('#a07c50', [('ご自由に', 0.06, 0.40, '#16171a', 800), ('FREE — still works', 0.56, 0.20, '#16171a', 700), ('mostly', 0.80, 0.15, '#a81a14', 700)]), face='-z', rough=0.95, mat='plate#a07c50', thick=0.0004)
        with w.push(move(-0.02, 0.05, 0.0) @ rot_z(9) @ rot_x(-6)):
            w.lathe('bright', m_.soft([(0, 0), (0.075, 0), (0.070, 0.012), (0.014, 0.024), (0.009, 0.05), (0.009, 0.30)], 1), 32, crease=50); w.lathe('cloth#d8c8a0', [(0.100, 0.27), (0.060, 0.42)], 36); w.lathe('cloth#c8b890', [(0.058, 0.42), (0.098, 0.27)], 36); ball(w, 'glaze#f0ece0', 0.027, (0, 0.335, 0), 16)


D = Court(fill, 557)
build, age = D.build, D.age
