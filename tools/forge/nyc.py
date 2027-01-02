"""What New York's street furniture shares: eight-sided poles, galvanized steel, bolts, bands and paper."""
import numpy as np
from kit import circle, unit


def octagon(w, mat, profile):
    """A pole of eight flat faces. profile: (radius to the corners, height), bottom to top. One face looks toward +z."""
    turn = np.radians(22.5 + 45 * np.arange(9))
    for (r0, y0), (r1, y1) in zip(profile, profile[1:]):
        for a, b in zip(turn[:-1], turn[1:]):
            p = [(r0 * np.sin(a), y0, r0 * np.cos(a)), (r0 * np.sin(b), y0, r0 * np.cos(b)), (r1 * np.sin(b), y1, r1 * np.cos(b)), (r1 * np.sin(a), y1, r1 * np.cos(a))]
            if r1 < 1e-6:
                p = p[:3]
                n = unit(np.cross(np.subtract(p[1], p[0]), np.subtract(p[2], p[0])))
                w.add(mat, p, np.tile(n, (3, 1)), [(0, 0), (1, 0), (0.5, 1)], [[0, 1, 2]])
            else:
                w.quad(mat, *p)


def bolt(w, r=0.018):
    """Along +z."""
    w.extrude('steel', circle(r * 1.5, 12), 0, r * 0.25)
    w.extrude('steel', circle(r, 6), r * 0.25, r * 1.1)
    w.extrude('steel', circle(r * 0.5, 8), r * 1.1, r * 1.9)


def band(w, y, r, wide=0.022):
    """A steel strap around a pole of radius r."""
    octagon(w, 'band', [(r + 0.004, y - wide / 2), (r + 0.004, y + wide / 2)])


def galvanized(s, m, seed=2, base=(0.33, 0.35, 0.36), rough=0.46):
    """Silver gray steel that has stood outside for years: spangle, pale runs and a dull film."""
    s.lay(m, np.array(base, np.float32) * (0.9 + 0.14 * s.noise(0.014, seed, 2, 0.4) + 0.10 * s.noise(0.3, seed + 1))[:, None], rough, 0.55)
    s.rough += (s.noise(0.06, seed + 2) - 0.5) * 0.18 * m
    s.high += (s.noise(0.003, seed + 3, 2) - 0.5) * 0.00006 * m


def around(s, pic, y, turn, r, wide, wear=None, rough=0.6):
    """A sticker or bill on a pole, its middle facing `turn` degrees from +z toward +x."""
    t = np.radians(turn)
    n = np.array([np.sin(t), 0, np.cos(t)])
    s.stamp(pic, n * r + (0, y, 0), (np.cos(t), 0, -np.sin(t)), (0, 1, 0), wide, depth=0.04, rough=rough, wear=wear, steep=0.35)
