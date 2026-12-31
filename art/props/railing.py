"""Two meters of the fence between sidewalk and road. Joins itself end to end. See railing.md."""
import numpy as np
from kit import bend, circle, move

EYES = [((1.4, 1.2, 2.2), (0.1, 0.45, 0), 40), ((-0.62, 0.95, 0.55), (-0.90, 0.72, 0), 55)]


def build(w):
    p = 'paint#dcdcd4'
    for x in (-1.0,):
        with w.push(move(x + 0.05, 0, 0)):
            w.lathe(p, [(0.030, 0), (0.030, 0.80), (0.024, 0.812), (0, 0.816)], 24)
            w.lathe(p, [(0.060, 0), (0.058, 0.004), (0.036, 0.006), (0.031, 0.02)], 24)
    for y, r in ((0.755, 0.0215), (0.17, 0.017)):
        w.tube(p, [(-1.0, y, 0), (1.0, y, 0)], r, 16, caps=False)
    for x in np.arange(-0.80, 1.0, 0.15):
        w.tube(p, [(x, 0.17, 0), (x, 0.755, 0)], 0.008, 10, caps=False)
    with w.push(move(-0.95, 0.755, 0)):
        for s in (-1, 1):
            w.box('steel', s * 0.034 - 0.003, -0.024, -0.028, s * 0.034 + 0.003, 0.024, 0.028, 0.001)
        with w.push(move(0, 0, 0.029)):
            w.extrude('steel', circle(0.010, 6), 0, 0.008)


def age(s):
    import wear as a
    from wear import step
    p = a.basics(s, 0.4)
    s.high += 0.0006 * s.noise(0.02, 7) * p
    hole = a.chips(s, p, seed=71, much=0.98, size=0.014, thick=0.0003)
    y = s.P[:, 1]
    foot = step(0.58, 0.68, step(0.20, 0.0, y) * 0.5 + s.noise(0.02, 73) * 0.55)
    a.rust(s, foot, 74)
    joints = np.exp(-((y - 0.17) / 0.03) ** 2) * step(0.45, 0.6, s.noise(0.02, 75))
    a.rust(s, joints * p, 76)
    a.bleed(s, hole + joints * 0.8, 0.10, 0.8)
    a.grime(s, 1.2)
    s.lay(step(0.4, 0.0, y) * s.noise(0.012, 77) * 0.8, (0.03, 0.027, 0.024), 0.8)
    a.dust(s, 0.9)
