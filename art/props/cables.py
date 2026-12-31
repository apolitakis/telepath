"""Three meters of wires along a wall: two conduits, four loose cables that sag between clips, a joint box. Joins itself end to end. See cables.md."""
import numpy as np
from kit import circle, move, rot_y

EYES = [((0.5, 0.45, 1.25), (0.15, 0.0, 0.03), 45), ((0.72, 0.16, 0.42), (0.55, 0.0, 0.04), 55)]
SPLIT = 0.5
BEHIND = ([(-3, -2, 0), (3, -2, 0), (3, 2, 0), (-3, 2, 0)], [(0, 1, 2), (0, 2, 3)])


def build(w):
    L = 1.5
    for y, r, c in ((0.10, 0.016, 'paint#8b8d86'), (0.055, 0.0125, 'paint#8b8d86')):
        w.tube(c, [(x, y, 0.030) for x in np.linspace(-L, 0.38, 5)], r, 16, caps=False)
        w.tube(c, [(x, y, 0.030) for x in np.linspace(0.60, L, 3)], r, 16, caps=False)
        for x in (-1.0, 0.0, 1.0):
            w.box('steel', x - 0.010, y - r - 0.018, 0.0, x + 0.010, y - r + 0.001, 0.003, 0.0008)
            with w.push(move(x - 0.01, y, 0.030) @ rot_y(90)):
                w.extrude('steel', circle(r + 0.0022, 16), 0, 0.020)
            with w.push(move(x, y - r - 0.010, 0.003)):
                w.extrude('steel', circle(0.005, 8), 0, 0.003)
        for x in (0.37, 0.592):
            with w.push(move(x, y, 0.030) @ rot_y(90)):
                w.extrude('steel', circle(r + 0.006, 6), 0, 0.018)
    w.box('paint#9a9c94', 0.385, 0.015, 0, 0.595, 0.145, 0.062, 0.004)
    w.box('paint#9a9c94', 0.378, 0.008, 0.062, 0.602, 0.152, 0.070, 0.003)
    for x in (0.395, 0.585):
        for y in (0.025, 0.135):
            with w.push(move(x, y, 0.070)):
                w.extrude('steel', circle(0.0055, 10), 0, 0.002)
                w.box('black', -0.004, -0.0006, 0.002, 0.004, 0.0006, 0.0023)
    rng = np.random.default_rng(4)
    for k, (c, r) in enumerate((('rubber#141416', 0.0075), ('rubber#1a1a1c', 0.006), ('rubber#77736a', 0.0045), ('rubber#101a2e', 0.0035), ('rubber#141414', 0.0055))):
        y0 = -0.01 - 0.016 * k
        x = np.linspace(-L, L, 73)
        clip = np.array([-1.5, -0.95, -0.25, 0.5, 1.02, 1.5])
        i = np.clip(np.searchsorted(clip, x) - 1, 0, 4)
        t = (x - clip[i]) / (clip[i + 1] - clip[i])
        drop = rng.uniform(0.012, 0.07, 5)[i]
        y = y0 - drop * 4 * t * (1 - t)
        z = 0.012 + r + 0.012 * np.sin(x * 5 + k) * 4 * t * (1 - t) + 0.004 * k * 4 * t * (1 - t)
        w.tube(c, np.stack([x, y, z], 1), r, 9, caps=False)
    for x in (-0.95, -0.25, 0.5, 1.02):
        w.box('steel', x - 0.006, -0.10, 0.0, x + 0.006, 0.012, 0.0025, 0.0006)
        w.tube('rubber#d8d4c4', [(x, 0.006, 0.006), (x, 0.008, 0.026), (x, -0.04, 0.031), (x, -0.09, 0.026), (x, -0.092, 0.006)], 0.0022, 6)
        w.tube('rubber#d8d4c4', [(x, -0.09, 0.026), (x + 0.008, -0.115, 0.034), (x + 0.012, -0.128, 0.040)], 0.0018, 5)


def age(s):
    import wear as a
    from wear import step
    p = a.basics(s, 0.45)
    hole = a.chips(s, p, seed=41, much=0.7)
    steel = s.of('steel')
    a.rust(s, steel * step(0.42, 0.6, s.noise(0.02, 45)), 46)
    a.bleed(s, hole + steel * 0.6, 0.06)
    a.grime(s, 0.9)
    a.dust(s, 1.3)
