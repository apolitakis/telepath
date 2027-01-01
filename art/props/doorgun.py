"""A heavy gun on an arm for a door, 1.5 m. Its pivot is the origin and the barrel points along +z. See doorgun.md."""
import numpy as np
from armor import finish
from kit import circle, move, rot_x, rot_y, rounded

EYES = [((1.3, 0.55, 1.5), (0.0, 0.0, 0.25), 42)]
BEVEL = 0.002
NEAR = 0.03
FAR = 0.2


def build(w):
    w.box('dark', -0.055, -0.065, -0.34, 0.055, 0.065, 0.28, 0.008)
    w.box('hull', -0.075, 0.00, -0.20, 0.075, 0.075, 0.16, 0.008)
    for k in range(9):
        w.box('dark', -0.022, 0.074, -0.18 + k * 0.036, 0.022, 0.084, -0.162 + k * 0.036, 0.002)
    # six barrels in clamps
    for k in range(6):
        a = k * np.pi / 3
        with w.push(move(0.036 * np.cos(a), 0.036 * np.sin(a), 0.28)):
            w.extrude('steel', circle(0.0135, 14), 0, 0.90, 0.001)
            w.extrude('black', circle(0.0085, 10), 0.9005, 0.901)
    for z, r, t in ((0.28, 0.072, 0.06), (0.62, 0.060, 0.022), (0.90, 0.060, 0.022), (1.12, 0.062, 0.035)):
        with w.push(move(0, 0, z)):
            w.extrude('dark', circle(r, 28), 0, t, 0.003)
    # motor, belt and its box, spade grips
    with w.push(move(0.0, 0.10, 0.10)):
        w.extrude('dark', circle(0.045, 22), 0, 0.20, 0.004)
    w.box('hull', -0.30, -0.24, -0.16, -0.10, 0.02, 0.16, 0.010)
    for k in range(12):
        t = k / 11
        with w.push(move(-0.19 + 0.135 * t, 0.03 + 0.055 * np.sin(t * np.pi), 0.0)):
            w.extrude('brass', circle(0.009, 10), -0.055, 0.045)
    for s in (-1, 1):
        w.tube('rubber#151515', [(s * 0.055, -0.045, -0.44), (s * 0.055, 0.075, -0.44)], 0.018, 12)
        w.box('dark', s * 0.055 - 0.02, -0.055, -0.45, s * 0.055 + 0.02, -0.045, -0.32, 0.003)
        w.box('dark', s * 0.055 - 0.02, 0.065, -0.45, s * 0.055 + 0.02, 0.078, -0.32, 0.003)
    # fork and post
    for s in (-1, 1):
        w.box('dark', s * 0.082 - 0.012, -0.17, -0.05, s * 0.082 + 0.012, 0.03, 0.05, 0.005)
        with w.push(move(s * 0.095, 0, 0) @ rot_y(90 * s)):
            w.extrude('steel', circle(0.024, 6), 0, 0.012, 0.002)
    w.box('dark', -0.094, -0.19, -0.05, 0.094, -0.165, 0.05, 0.005)
    with w.push(move(0, -0.19, 0) @ rot_x(90)):
        w.extrude('steel', circle(0.030, 24), 0, 0.72, 0.003)


def age(s):
    finish(s, (0.050, 0.058, 0.052), (0.05, 0.05, 0.05), seed=31, size=0.30, chip=0.5)
    s.lay(s.of('brass'), (0.55, 0.33, 0.11), 0.3, 1.0)
