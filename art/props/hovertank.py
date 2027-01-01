"""A hover tank's hull, 6.6 m long. The turret (tankturret) and its cannon (tankgun) are things of their own. See hovertank.md. Front toward +z, its belly at y = 0."""
import numpy as np
from armor import bolts, finish, handle, loft, pad, prism, stencil
from kit import circle, move, rot_x, rot_y, rot_z, rounded

EYES = [((6.6, 3.2, 7.6), (0.0, 0.6, 0.1), 46), ((-6.6, 2.8, -7.4), (0.0, 0.6, -0.1), 46)]
BEVEL = 0.010
NEAR = 0.12
GLOW = 6.0
SCALE = {'duct': 0.6, 'steel': 0.6, 'dark': 0.7, 'black': 0.4}
FAR = 0.18


def build(w):
    # the trough between the pontoons
    loft(w, 'hull', [
        (3.18, [(0.86, 0.50), (0.98, 0.58), (0.94, 0.70), (0.80, 0.72)]),
        (2.45, [(0.90, 0.10), (1.06, 0.30), (1.04, 0.88), (0.96, 0.93)]),
        (1.35, [(0.92, 0.04), (1.08, 0.20), (1.06, 1.06), (1.00, 1.09)]),
        (-2.30, [(0.92, 0.04), (1.08, 0.20), (1.06, 1.06), (1.00, 1.09)]),
        (-3.05, [(0.86, 0.34), (1.00, 0.44), (1.00, 0.98), (0.92, 1.02)]),
    ])
    for s in (1, -1):
        # pontoons: three coffers each, with a slot of light between
        for z0, z1, a, b in ((0.95, 3.30, 0.62, 0.0), (-1.30, 0.85, 0.0, 0.0), (-3.30, -1.40, 0.0, 0.42)):
            prism(w, 'deck', [(z0 + b * 0.5, -0.02), (z1 - a * 0.9, -0.02), (z1, 0.34 if a else -0.02), (z1, 0.50), (z1 - a, 0.86), (z0 + b, 0.86), (z0, 0.62), (z0, 0.30 if b else -0.02)], s * 1.04, s * 1.66, 0.03)
            # skirts bolted on
            m = (z0 + z1) / 2
            prism(w, 'deck', [(z0 + 0.10 + b * 0.5, 0.10), (z1 - 0.10 - a * 0.7, 0.10), (z1 - 0.10 - a * 0.3, 0.44), (z1 - 0.10 - a * 0.8, 0.72), (z0 + 0.10 + b * 0.5, 0.72)], s * 1.655, s * 1.705, 0.015)
            bolts(w, 'steel', [(s * 1.705, y, z) for y in (0.18, 0.64) for z in np.linspace(z0 + 0.30 + b * 0.4, z1 - 0.36 - a * 0.7, 4)], (s, 0, 0), 0.022, 0.012)
            pad(w, s * 1.35, -0.02, m - a * 0.25 + b * 0.25, 0.24, (z1 - z0) * 0.5 - 0.24 - a * 0.22 - b * 0.1)
        for z in (0.90, -1.35):
            w.box('burn', *sorted((s * 1.10, s * 1.60))[:1], 0.06, z - 0.030, sorted((s * 1.10, s * 1.60))[1], 0.70, z + 0.030)
        # mudguards on top, stowage, a rolled net, tow cable
        w.box('deck', *sorted((s * 1.02, s * 1.64))[:1], 0.86, -3.0, sorted((s * 1.02, s * 1.64))[1], 0.885, 2.62, 0.01)
        for z, l in ((-2.35, 0.50), (-1.15, 0.52), (0.10, 0.55)):
            w.box('hull', *sorted((s * 1.14, s * 1.60))[:1], 0.885, z - l, sorted((s * 1.14, s * 1.60))[1], 1.12, z + l, 0.016)
            for k in (-0.6, 0.6):
                w.box('dark', *sorted((s * 1.59, s * 1.615))[:1], 0.98, z + k * l - 0.04, sorted((s * 1.59, s * 1.615))[1], 1.08, z + k * l + 0.04, 0.005)
            handle(w, (s * 1.30, 1.118, z - 0.07), (s * 1.30, 1.118, z + 0.07), (0, 0.035, 0), 0.009)
        w.tube('steel', [(s * 1.52, 0.915, z) for z in np.linspace(0.75, 2.45, 12)], 0.020, 10)
        # lamps behind bars
        with w.push(move(s * 1.33, 0.70, 3.05) @ rot_x(-52)):
            w.extrude('dark', rounded(0.38, 0.20, 0.02, 4), -0.06, 0.06, 0.01)
            for k in (-0.09, 0.09):
                w.extrude('white', rounded(0.14, 0.13, 0.02, 4, k), 0.06, 0.064)
            for k in (-0.16, 0, 0.16):
                w.tube('dark', [(k, -0.11, 0.05), (k, -0.09, 0.11), (k, 0.09, 0.11), (k, 0.11, 0.05)], 0.010, 8)
        w.box('red', *sorted((s * 1.20, s * 1.50))[:1], 0.52, -3.315, sorted((s * 1.20, s * 1.50))[1], 0.58, -3.28, 0.004)
        # tow hooks
        with w.push(move(s * 0.60, 0.40, 2.86) @ rot_x(-40)):
            w.tube('dark', [(-0.08, 0, 0), (-0.08, 0.02, 0.13), (0.08, 0.02, 0.13), (0.08, 0, 0)], 0.026, 10)
        # jets at the back
        with w.push(move(s * 0.50, 0.70, -3.02) @ rot_x(-90)):
            w.lathe('duct', [(0.20, -0.06), (0.26, -0.02), (0.29, 0.18), (0.255, 0.18), (0.20, 0.02)], 34)
            w.lathe('burn', [(0.20, 0.03), (0, 0.03)], 34)
            for k in range(8):
                with w.push(rot_y(45 * k)):
                    w.box('dark', 0.03, 0.04, -0.006, 0.205, 0.10, 0.006, 0.003)
    # the glacis: reactive bricks in rows that follow the slope
    lo, hi = np.array([0.72, 3.18]), np.array([0.93, 2.45])
    slope = np.degrees(np.arctan2(hi[0] - lo[0], lo[1] - hi[1]))
    for r in range(2):
        t = 0.22 + r * 0.50
        yy, zz = lo + (hi - lo) * t
        for k in range(5):
            with w.push(move((k - 2) * 0.335, yy, zz) @ rot_x(slope)):
                w.box('hull', -0.155, 0.0, -0.165, 0.155, 0.075, 0.165, 0.018)
                for bx in (-0.11, 0.11):
                    with w.push(move(bx, 0.075, 0) @ rot_x(-90)):
                        w.extrude('steel', circle(0.018, 6), 0, 0.010, 0.002)
    for k in range(5):
        with w.push(move((k - 2) * 0.335, 1.035, 1.90) @ rot_x(8.5)):
            w.box('hull', -0.155, -0.03, -0.24, 0.155, 0.05, 0.24, 0.018)
    # driver's hatch with three eyes, engine deck
    with w.push(move(0, 1.085, 1.12)):
        w.extrude('deck', circle(0.01, 6), 0, 0.001) if False else None
        w.box('deck', -0.36, 0, -0.22, 0.36, 0.05, 0.22, 0.02)
        for k in (-1, 0, 1):
            with w.push(move(k * 0.24, 0.05, 0.20) @ rot_y(k * 24)):
                w.box('dark', -0.085, 0, -0.06, 0.085, 0.085, 0.04, 0.008)
                w.box('glass', -0.065, 0.02, 0.0401, 0.065, 0.068, 0.0412)
    w.box('deck', -0.92, 1.085, -2.92, 0.92, 1.13, -1.42, 0.02)
    for sx in (-0.48, 0.48):
        w.box('black', sx - 0.36, 1.1302, -2.80, sx + 0.36, 1.1306, -1.56)
        for k in range(14):
            with w.push(move(sx, 1.138, -2.76 + k * 0.0885) @ rot_x(28)):
                w.box('dark', -0.36, -0.006, -0.032, 0.36, 0.006, 0.032, 0.003)
    w.box('dark', -0.36, 0.56, -3.20, 0.36, 0.70, -3.02, 0.012)
    with w.push(move(0, 1.09, 0.10)):
        w.lathe('dark', [(1.02, -0.02), (1.02, 0.05), (0.96, 0.07), (0, 0.07)], 72)


def age(s):
    x, y, z = s.P.T
    finish(s, (0.082, 0.088, 0.066), (0.052, 0.057, 0.046), seed=41, size=0.70, chip=0.52, dirt=0.9)
    for sx in (-1, 1):
        stencil(s, '07', (sx * 1.71, 0.42, 0.05), (0, 0, -sx), (0, 1, 0), 0.62, '#d9d3c2', depth=0.05)
    stencil(s, '07', (0, 1.11, -1.0), (1, 0, 0), (0, 0, -1), 0.5, '#d9d3c2', depth=0.1)
