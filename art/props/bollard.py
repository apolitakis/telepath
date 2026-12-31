"""A steel post in the sidewalk, hit by many scooters. See bollard.md."""
import numpy as np
from kit import circle, move, rot_x

EYES = [((0.8, 1.05, 1.5), (0, 0.45, 0), 45), ((0.28, 0.92, 0.42), (0, 0.76, 0.03), 60)]


def build(w):
    p = 'paint#d3a11a'
    r = 0.057
    w.lathe(p, [(r, 0.0), (r, 0.10), (r, 0.30), (r, 0.50), (r, 0.70), (r, 0.835), (r - 0.002, 0.848), (r - 0.010, 0.862), (r - 0.024, 0.873), (r - 0.042, 0.879), (0, 0.881)], 36)
    w.lathe('steel', [(0.115, 0.0), (0.115, 0.008), (0.112, 0.010), (r + 0.006, 0.010), (r + 0.001, 0.016)], 36)
    for k in range(4):
        a = k * np.pi / 2 + np.pi / 4
        with w.push(move(0.092 * np.cos(a), 0.010, 0.092 * np.sin(a)) @ rot_x(-90)):
            w.extrude('steel', circle(0.014, 14), 0, 0.002)
            w.extrude('steel', circle(0.0095, 6), 0.002, 0.010)
            w.extrude('steel', circle(0.006, 9), 0.010, 0.017)


def age(s):
    import wear as a
    from wear import step
    p = a.basics(s, 0.38)
    y = s.P[:, 1] + s.P[:, 0] * 0.0
    band = (step(0.10, 0.101, (y - 0.28) % 0.22) * (y > 0.28) * (y < 0.80)) * p
    s.lay(band, '#101012', 0.4)
    sheet = p * (y > 0.60) * (y < 0.70)
    hole = a.chips(s, p, seed=61, much=0.95, size=0.02, thick=0.0003)
    a.scratches(s, p * (y > 0.12) * (y < 0.62), 90, long=0.10, depth=0.0001, color=np.array([0.24, 0.23, 0.22]))
    foot = step(0.55, 0.65, step(0.14, 0.02, y) * 0.55 + s.noise(0.02, 63) * 0.5)
    a.rust(s, np.clip(foot, 0, 1), 64)
    a.rust(s, s.of('steel') * step(0.3, 0.5, s.noise(0.03, 65)), 66)
    a.bleed(s, hole, 0.08, 0.6)
    a.grime(s, 1.2)
    splash = step(0.35, 0.0, y) * s.noise(0.01, 67)
    s.lay(splash * 0.8, (0.030, 0.027, 0.024), 0.8)
    a.dust(s, 0.5)
