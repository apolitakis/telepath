"""Four bamboo steamer baskets in a stack, the top one lidded. 290 mm across. See steamer.md."""
import numpy as np
from kit import move, rot_y, rot_z

EYES = [((0.42, 0.48, 0.62), (0, 0.13, 0), 50), ((0.18, 0.36, 0.30), (0.03, 0.22, 0.03), 50)]
BEVEL = 0.0008
NEAR = 0.012
R, HIGH = 0.145, 0.058


def basket(w):
    m = 'reed'
    w.lathe(m, [(R - 0.005, 0.001), (R, 0.002), (R, HIGH - 0.006), (R - 0.0015, HIGH - 0.004), (R - 0.0045, HIGH - 0.004), (R - 0.006, HIGH - 0.006), (R - 0.006, 0.004), (R - 0.005, 0.001)], 96)
    # bands outside, one low, one high, each with a lapped end
    for y0, y1, r in ((0.0, 0.017, 0.0036), (HIGH - 0.024, HIGH - 0.012, 0.0030)):
        w.lathe(m, [(R, y0), (R + r, y0 + 0.0006), (R + r, y1 - 0.0006), (R, y1)], 96)
        with w.push(rot_y(24)):
            w.lathe(m, [(R + r, y0 + 0.0004), (R + r + 0.0024, y0 + 0.001), (R + r + 0.0024, y1 - 0.001), (R + r, y1 - 0.0004)], 14, arc=34)
    # the inner ring that the next basket sits on
    w.lathe(m, [(R - 0.0060, HIGH - 0.012), (R - 0.0062, HIGH + 0.004), (R - 0.0070, HIGH + 0.005), (R - 0.0095, HIGH + 0.005), (R - 0.0102, HIGH + 0.004), (R - 0.0102, 0.006)], 96)
    # stitches of split cane
    for a in (15, 33, 46, 190, 204):
        with w.push(rot_y(a) @ move(R + 0.0064, 0, 0)):
            for z in (-0.004, 0.004):
                w.box('cane', -0.0008, 0.0025, z - 0.0016, 0.0010, 0.0150, z + 0.0016, 0.0004)
    # floor of slats
    for x in np.linspace(-R + 0.018, R - 0.018, 15):
        z = np.sqrt((R - 0.008) ** 2 - x ** 2)
        w.box(m, x - 0.0065, 0.008, -z, x + 0.0065, 0.011, z, 0.0006)


def build(w):
    for k, (turn, dx, dz) in enumerate(((0, 0, 0), (68, 0.0014, -0.001), (151, -0.0012, 0.0016), (222, 0.001, 0.001))):
        with w.push(move(dx, k * (HIGH + 0.0006), dz) @ rot_y(turn)):
            basket(w)
    with w.push(move(0.0015, 4 * (HIGH + 0.0006), 0.0) @ rot_y(-30)):
        m = 'reed'
        w.lathe(m, [(R - 0.004, 0.0), (R + 0.0005, 0.001), (R + 0.0005, 0.030), (R - 0.001, 0.032), (R - 0.006, 0.032), (R - 0.007, 0.028)], 96)
        w.lathe(m, [(R, 0.0), (R + 0.0036, 0.0006), (R + 0.0036, 0.0125), (R, 0.0130)], 96)
        with w.push(rot_y(70)):
            w.lathe(m, [(R + 0.0036, 0.0004), (R + 0.0060, 0.001), (R + 0.0060, 0.0118), (R + 0.0036, 0.0124)], 14, arc=34)
        r = np.linspace(R - 0.006, 0, 26)
        w.lathe('weave', [(q, 0.027 + 0.014 * (1 - (q / R) ** 2)) for q in r], 96)
        # a handle of bent cane through the weave
        a = np.linspace(0, np.pi, 16)
        w.tube('cane', [(0.034 * np.cos(q), 0.036 + 0.034 * np.sin(q), 0) for q in a], 0.0042, 10)
        w.tube('cane', [(0.034 * np.cos(q), 0.036 + 0.034 * np.sin(q), 0.0062) for q in a], 0.0030, 8)
        for s in (-1, 1):
            w.box('cane', s * 0.034 - 0.008, 0.038, -0.006, s * 0.034 + 0.008, 0.0425, 0.010, 0.001)


def age(s):
    import wear as a
    from wear import step
    a.basics(s)
    x, y, z = s.P.T
    turn = np.arctan2(z, x)
    fiber = s.noise(0.006, 1, 4, stretch=(1, 10, 1), at=np.stack([np.hypot(x, z), turn * 0.012, y], 1).astype(np.float32))
    m = s.of('reed') + s.of('weave') + s.of('cane')
    s.lay(m, np.array([0.47, 0.315, 0.145]) * (0.62 + 0.75 * fiber)[:, None] * (0.86 + 0.28 * s.noise(0.06, 2))[:, None], 0.52)
    s.lay(s.of('cane') * 0.6, (0.34, 0.19, 0.075), 0.45)
    s.high += (fiber - 0.5) * 0.00035 * m
    # the weave of the lid: strips over two, under two
    w = s.of('weave')
    p = 0.0085
    u, v = (x + z) / 1.4142 / p, (x - z) / 1.4142 / p
    i, j = np.floor(u), np.floor(v)
    over = ((i + j) % 4 < 2)
    fu, fv = u - i - 0.5, v - j - 0.5
    across, along = np.where(over, fv, fu), np.where(over, fu, fv)
    s.high += w * ((1 - (2 * np.abs(across)) ** 4) * 0.0006 + 0.0005 * np.cos(along * np.pi) * 1.0)
    s.lay(w * step(0.40, 0.49, np.abs(across)) * 0.85, (0.050, 0.028, 0.012), 0.8)
    s.color *= (1 + w * (np.where(over, 0.10, -0.10) + 0.5 * (s.noise(0.002, 3, 2, stretch=(1, 1, 1)) - 0.5)))[:, None]
    # steam has browned it, most where it leaves
    steam = np.clip(s.hollow * 0.8 + 0.5 * step(0.4, 0.8, s.noise(0.035, 4)), 0, 1) * m
    s.lay(steam * 0.55, (0.135, 0.070, 0.028), 0.6)
    s.lay(m * s.edge * 0.35, (0.55, 0.40, 0.21), 0.5)
    s.rough -= m * 0.16 * step(0.45, 0.7, s.noise(0.05, 5))
    a.grime(s, 0.3)
