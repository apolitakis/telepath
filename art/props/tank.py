"""A rooftop water tank: ribbed stainless drum on a steel stand, 1.1 m across, 2.1 m high. See tank.md."""
import numpy as np
from kit import bend, circle, move, rot_x

EYES = [((2.6, 1.5, 3.4), (0, 1.05, 0), 42)]
BEVEL = 0.004
NEAR = 0.04


def build(w):
    s, p = 'brushed', 'paint#5d6a66'
    R = 0.55
    for k in range(4):
        a = np.pi / 4 + k * np.pi / 2
        x, z = 0.44 * np.cos(a), 0.44 * np.sin(a)
        b = np.pi / 4 + (k + 1) * np.pi / 2
        x2, z2 = 0.44 * np.cos(b), 0.44 * np.sin(b)
        w.beam(p, (x, 0, z), (x, 0.60, z), 0.05, 0.05, 0.003)
        w.box(p, x - 0.07, 0, z - 0.07, x + 0.07, 0.008, z + 0.07, 0.001)
        w.beam(p, (x, 0.575, z), (x2, 0.575, z2), 0.05, 0.05, 0.003)
        w.beam(p, (x, 0.06, z), (x2, 0.54, z2), 0.004, 0.035, 0.001)
        w.beam(p, (x, 0.54, z), (x2, 0.06, z2), 0.004, 0.035, 0.001)
    prof = [(0.0, 0.60), (R - 0.03, 0.60), (R, 0.63)]
    for k in range(7):
        y = 0.66 + k * 0.17
        prof += [(R, y), (R, y + 0.115), (R + 0.010, y + 0.127), (R + 0.013, y + 0.137), (R + 0.010, y + 0.147), (R, y + 0.159)]
    prof += [(R, 1.86), (R - 0.02, 1.89), (R - 0.14, 1.945), (0.21, 1.985), (0.205, 1.99), (0.205, 2.03), (0.225, 2.032), (0.225, 2.05), (0.21, 2.06), (0.0, 2.085)]
    w.lathe(s, prof, 64)
    with w.push(move(0, 2.08, 0) @ rot_x(0)):
        w.tube('steel', bend([(-0.07, 0, 0), (-0.07, 0.05, 0), (0.07, 0.05, 0), (0.07, 0, 0)], 0.02, 4), 0.006, 8)
    w.tube('steel', bend([(R - 0.02, 1.80, 0.12), (R + 0.07, 1.80, 0.12), (R + 0.07, 0.12, 0.12), (R + 0.5, 0.12, 0.12)], 0.06, 6), 0.0165, 12)
    w.tube('steel', bend([(0.1, 0.61, 0.0), (0.1, 0.36, 0.0), (0.1, 0.36, 0.75), (0.1, 0.03, 0.75)], 0.06, 6), 0.021, 12)
    with w.push(move(0.1, 0.36, 0.62)):
        w.tube('brass', [(0, 0, -0.045), (0, 0, 0.045)], 0.030, 14)
        w.tube('brass', [(0, 0, 0), (0, 0.07, 0)], 0.012, 10)
        with w.push(move(0, 0.07, 0)):
            w.lathe('paint#a02a1c', [(0.0, 0), (0.042, 0.002), (0.045, 0.008), (0.042, 0.014), (0, 0.016)], 20)
    for y in (0.7, 1.4):
        w.box('steel', R - 0.01, y - 0.012, 0.095, R + 0.09, y + 0.012, 0.099, 0.001)


def age(s):
    import wear as a
    from wear import step
    p = a.basics(s, 0.5)
    drum = s.of('brushed')
    y = s.P[:, 1]
    s.high += (s.noise(0.25, 7, 2) - 0.5) * 0.010 * drum
    seam = np.exp(-(((np.arctan2(s.P[:, 2], s.P[:, 0]) - 0.4) * 0.55) / 0.004) ** 2) * drum * (y < 1.86) * (y > 0.63)
    s.high += seam * 0.0012
    s.lay(seam * 0.7, (0.09, 0.07, 0.05), 0.5)
    hole = a.chips(s, p, seed=171, much=1.0, size=0.03, thick=0.0003)
    a.rust(s, s.of('steel') * step(0.35, 0.55, s.noise(0.04, 172)), 173)
    spots = step(0.70, 0.76, s.noise(0.02, 174) * 0.75 + s.hollow * 0.35) * drum
    s.lay(spots, (0.10, 0.045, 0.02), 0.7, 0.0)
    a.bleed(s, spots + hole + seam * 0.5, 0.35, 0.7)
    s.lay(s.runs(step(0.55, 0.7, s.noise(0.02, 175)) * (y > 1.8), 0.7, 6) * 0.55, (0.10, 0.10, 0.085), 0.65, 0.2)
    a.grime(s, 1.1)
    a.dust(s, 1.4)
