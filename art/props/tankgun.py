"""The hover tank's cannon, 2.6 m from its pivot to the muzzle. It lifts around the origin, and points along +z. See hovertank.md."""
import numpy as np
from armor import finish
from kit import circle, move, rot_x, rot_y, rot_z, rounded

EYES = [((2.6, 1.1, 2.9), (0.0, 0.0, 1.05), 42)]
BEVEL = 0.006
NEAR = 0.06
GLOW = 6.0
FAR = 0.25


def build(w):
    # mantlet
    with w.push(rot_y(90)):
        w.extrude('hull', circle(0.27, 36), -0.28, 0.28, 0.02)
    with w.push(move(0, 0, 0.12)):
        w.extrude('hull', rounded(0.52, 0.46, 0.06, 5), 0, 0.22, 0.03)
        w.extrude('deck', rounded(0.38, 0.34, 0.08, 5), 0.22, 0.42, 0.03)
    for s in (-1, 1):
        w.box('dark', s * 0.20 - 0.03, 0.05, 0.30, s * 0.20 + 0.03, 0.11, 0.38, 0.01)
    with w.push(rot_x(90)):
        w.lathe('hull', [(0.125, 0.50), (0.135, 0.56), (0.135, 1.18), (0.120, 1.22)], 36)
        w.lathe('dark', [(0.096, 1.20), (0.096, 1.96)], 32)
        for k in range(7):
            w.lathe('deck', [(0.096, 1.27 + k * 0.095), (0.112, 1.28 + k * 0.095), (0.112, 1.33 + k * 0.095), (0.096, 1.34 + k * 0.095)], 32)
        # a brake with slots that glow when it's hot
        w.lathe('dark', [(0.10, 1.94), (0.150, 1.97), (0.158, 2.05), (0.158, 2.52), (0.145, 2.58), (0.072, 2.58), (0.066, 2.30)], 40)
        w.lathe('black', [(0.068, 2.36), (0, 2.36)], 30)
    for k in range(3):
        for a in range(8):
            with w.push(rot_z(45 * a) @ move(0.1585, 0, 2.12 + k * 0.13)):
                w.box('burn' if k == 1 else 'black', -0.002, -0.026, -0.032, 0.0015, 0.026, 0.032)


def age(s):
    finish(s, (0.082, 0.088, 0.066), (0.052, 0.057, 0.046), seed=61, size=0.45, chip=0.55, dirt=0.8)
