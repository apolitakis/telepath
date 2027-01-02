"""A mole on a spring of iron that rocks for a coin. Children rode it, and one of them still does at night. See court.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z, rounded, scale

EYES = [((-1.5, 1.45, -1.9), (0, 0.62, 0), 42), ((-0.35, 1.05, -1.75), (0, 0.72, -0.2), 42), ((-1.9, 1.3, 0.6), (0, 0.62, 0), 40)]
FUR, BELLY, NOSE = '#6a4636', '#d8b890', '#e86a88'


def fill(me, w):
    # its pedestal, with a slot and stars
    with w.push(rot_x(-90)):
        w.extrude('lacquer#1d4f8a', rounded(0.72, 1.16, 0.16, 10), 0.0, 0.20, 0.014); w.extrude('rubber#101112', rounded(0.74, 1.18, 0.17, 10), 0.0, 0.035, 0.004); w.extrude('bright', rounded(0.70, 1.14, 0.15, 10), 0.198, 0.212, 0.003)
    for k in range(7):
        a = 0.03 + 0.012 * (k % 3); p = []
        for q in range(10):
            d = a if q % 2 == 0 else a * 0.42; p.append((d * np.sin(q * np.pi / 5), d * np.cos(q * np.pi / 5)))
        z = -0.42 + k * 0.14
        for s in (-1, 1):
            with w.push(move(s * 0.3605, 0.11 + 0.02 * ((k * 2) % 3 - 1), z) @ rot_y(90 * s)):
                w.extrude('lacquer#e8b020', p[::-1], -0.002, 0.003, 0.001)
    w.tube('black', [(0, 0.20, 0.06), (0, 0.42, 0.06)], 0.045, 20)
    for k in range(6):
        w.tube('black', [(0.068 * np.cos(q), 0.225 + 0.030 * (k + q / 6.283), 0.06 + 0.068 * np.sin(q)) for q in np.linspace(0, 6.283, 24)], 0.010, 8)
    # the mole: lacquer over fiberglass, a back to sit on
    with w.push(move(0, 0.36, 0) @ rot_x(-5)):
        ball(w, 'lacquer' + FUR, 0.30, (0, 0.24, 0.10), 48, (0.86, 0.82, 1.50)); ball(w, 'lacquer' + BELLY, 0.27, (0, 0.17, 0.06), 44, (0.86, 0.76, 1.46))
        ball(w, 'lacquer' + FUR, 0.235, (0, 0.42, -0.34), 44, (1.0, 0.92, 1.02)); ball(w, 'lacquer' + BELLY, 0.135, (0, 0.365, -0.50), 36, (1.12, 0.84, 1.0)); ball(w, 'lacquer' + NOSE, 0.058, (0, 0.405, -0.640), 28, (1.2, 0.9, 0.85))
        for s in (-1, 1):
            ball(w, 'lacquer#f8f4ec', 0.052, (s * 0.098, 0.500, -0.500), 26, (0.9, 1.15, 0.6)); ball(w, 'lacquer#0c0a0a', 0.030, (s * 0.094, 0.500, -0.530), 20, (0.9, 1.15, 0.55)); ball(w, 'lacquer#ffffff', 0.009, (s * 0.086, 0.515, -0.548), 10)
            ball(w, 'lacquer' + FUR, 0.052, (s * 0.222, 0.500, -0.290), 22, (0.7, 1, 0.9))
            # hands like spades in front, feet behind, each on a short thick limb
            for a, b, r0 in (((0.15, 0.25, -0.16), (0.262, 0.115, -0.265), 0.085), ((0.13, 0.20, 0.34), (0.215, 0.045, 0.385), 0.080)):
                w.tube('lacquer' + FUR, [(s * (a[0] + (b[0] - a[0]) * u), a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u) for u in np.linspace(0, 1, 6)], r0, 22, taper=[1.0, 1.0, 0.95, 0.88, 0.78, 0.66])
            with w.push(move(s * 0.27, 0.10, -0.30) @ rot_y(-s * 14) @ rot_x(12)):
                ball(w, 'lacquer' + NOSE, 0.105, (0, 0, 0), 30, (0.82, 0.42, 1.15))
                for k in range(4):
                    ball(w, 'lacquer#f4e0c8', 0.027, (-0.054 + k * 0.036, -0.004, -0.120 + 0.012 * abs(k - 1.5)), 16, (0.62, 0.55, 1.5))
            ball(w, 'lacquer' + NOSE, 0.085, (s * 0.225, 0.03, 0.40), 26, (0.72, 0.50, 1.35))
            for k in range(3):
                w.tube('black', [(s * 0.09, 0.375 + 0.012 * (k - 1), -0.60), (s * 0.27, 0.390 + 0.040 * (k - 1), -0.57)], 0.0022, 6)
        w.tube('lacquer' + NOSE, bend([(0, 0.26, 0.52), (0, 0.34, 0.62), (0.05, 0.45, 0.64), (0.02, 0.53, 0.60)], 0.05, 6), 0.022, 14, taper=None)
        # helmet with a lamp, as they dig; saddle, grips
        with w.push(move(0, 0.560, -0.285) @ rot_x(14)):
            w.lathe('lacquer#e8b020', m_.soft([(0.196, 0), (0.202, 0.010), (0.176, 0.014), (0.160, 0.066), (0.096, 0.112), (0, 0.122)], 2), 48, crease=60)
            w.tube('lacquer#c89010', [(0, 0.126 - 3.0 * z * z, z) for z in np.linspace(-0.155, 0.155, 15)], 0.012, 10)
        with w.push(move(0, 0.660, -0.420) @ rot_x(-72)):
            w.lathe('bright', [(0.040, -0.02), (0.046, 0.030), (0.040, 0.034), (0.036, 0.026)], 30, crease=40); w.lathe('lens#ffe8b0', [(0.037, 0.026), (0, 0.032)], 26)
        def seat(p, s, t):
            a, v = (s - 0.5) * 2.0, (t - 0.5) * 2
            z = 0.12 + 0.20 * v; r = np.sqrt(1 - ((z - 0.10) / 0.45) ** 2)
            lift = 0.022 + 0.050 * np.clip(np.abs(v) - 0.55, 0, 1) - 0.010 * np.clip(np.abs(a) - 0.7, 0, 1)
            return np.stack([(0.258 * r + lift) * np.sin(a), 0.24 + (0.246 * r + lift) * np.cos(a), z], 1)
        w.grid('hide#a82a1c', (0, 0, 1), (1, 0, 1), (0, 0, 0), 26, 22, bend=lambda p, s, t: seat(p, s, 1 - t)); w.twin('hide#a82a1c', 0.014)
        w.tube('bright', bend([(-0.24, 0.62, -0.10), (-0.10, 0.56, -0.13), (0.10, 0.56, -0.13), (0.24, 0.62, -0.10)], 0.05, 5), 0.011, 12)
        for s in (-1, 1):
            w.tube('rubber#c8281c', [(s * 0.165, 0.587, -0.115), (s * 0.250, 0.624, -0.098)], 0.018, 14)
    # the post that takes the coin
    with w.push(move(0.43, 0, -0.34)):
        w.box('lacquer#a82a1c', -0.06, 0, -0.07, 0.06, 0.86, 0.07, 0.010); w.box('bright', -0.045, 0.50, -0.074, 0.045, 0.66, -0.069, 0.003); w.box('black', -0.004, 0.57, -0.0755, 0.004, 0.61, -0.0735)
        with w.push(move(0, 0.53, -0.074) @ rot_x(-90)):
            w.lathe('bright', [(0.012, 0), (0.011, 0.008), (0, 0.009)], 18, crease=40)
        me.sign(w, (0, 0.765, -0.070), 0.108, 0.155, words('#f4ead2', [('一回', 0.05, 0.20, '#a81a14', 800), ('¥100', 0.27, 0.24, '#a81a14', 800), ('大人も可', 0.58, 0.14, '#16171a', 700), ('Adults too', 0.78, 0.12, '#16171a', 600)]), face='-z', mat='plate#f4ead2')
        ball(w, 'lens#ffb040', 0.040, (0, 0.89, 0), 24)
    me.sign(w, (0, 0.110, -0.582), 0.46, 0.120, words('#1d4f8a', [('もぐら号', 0.10, 0.50, '#ffe080', 800), ('The Mole Express', 0.66, 0.24, '#ffe080', 700)]), face='-z', mat='plate#1d4f8a', thick=0.003)


D = Court(fill, 518)
build, age = D.build, D.age
