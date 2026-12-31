"""Where a kitchen breathes out: a tin duct from the wall, an elbow, a louvered mouth, twenty years of grease. Origin: duct's middle at the wall. See hood.md."""
import numpy as np
from kit import circle, move, rot_x

EYES = [((1.05, -0.15, 1.45), (0.0, -0.12, 0.25), 45)]
BEVEL = 0.002


def build(w):
    s = 'steel'
    # wall flange with rivets
    for a, b, c, d in ((-0.26, 0.20, 0.26, 0.26), (-0.26, -0.26, 0.26, -0.20), (-0.26, -0.20, -0.20, 0.20), (0.20, -0.20, 0.26, 0.20)):
        w.box(s, a, b, 0, c, d, 0.002, 0.0006)
    for t in np.linspace(-0.23, 0.23, 6):
        for x, y in ((t, 0.23), (t, -0.23), (0.23, t), (-0.23, t)):
            with w.push(move(x, y, 0.002) @ rot_x(90)):
                w.lathe(s, [(0.005, 0), (0.004, 0.0025), (0, 0.0035)], 8)
    W = 0.20
    # straight piece, then a quarter turn down in five folds, as ducts are made
    ring = [((-0.0, 0.20, 0.0), (0.0, -0.20, 0.0))]
    ang = np.radians(np.linspace(0, 90, 6))
    piv = np.array([0, -0.24, 0.12])
    prof = [(np.array([0, 0.20, 0.0]), np.array([0, -0.20, 0.0]))]
    for a in ang:
        out = piv + [0, 0.44 * np.cos(a), 0.44 * np.sin(a)]
        inn = piv + [0, 0.04 * np.cos(a), 0.04 * np.sin(a)]
        prof.append((out, inn))
    prof.append((piv + [0, -0.14, 0.44], piv + [0, -0.14, 0.04]))
    for (o0, i0), (o1, i1) in zip(prof[:-1], prof[1:]):
        X = np.array([W, 0, 0])
        w.quad(s, o0 + X, o0 - X, o1 - X, o1 + X)
        w.quad(s, i0 - X, i0 + X, i1 + X, i1 - X)
        w.quad(s, i0 + X, o0 + X, o1 + X, i1 + X)
        w.quad(s, o0 - X, i0 - X, i1 - X, o1 - X)
        # standing seams at each fold
        w.tube(s, [o1 + X * 1.02, o1 - X * 1.02, i1 - X * 1.02, i1 + X * 1.02], 0.004, 6, closed=True)
    o, i = prof[-1]
    # mouth: frame and louvers, dark behind
    y = o[1]
    z0, z1 = i[2], o[2]
    for a, b, c, d in ((-W - 0.02, z0 - 0.02, W + 0.02, z0 + 0.004), (-W - 0.02, z1 - 0.004, W + 0.02, z1 + 0.02), (-W - 0.02, z0, -W + 0.004, z1), (W - 0.004, z0, W + 0.02, z1)):
        w.box(s, a, y - 0.025, b, c, y, d, 0.001)
    w.quad('black', (-W, y + 0.04, z0), (W, y + 0.04, z0), (W, y + 0.04, z1), (-W, y + 0.04, z1))
    for k in range(9):
        z = z0 + 0.02 + k * 0.045
        w.beam(s, (-W, y - 0.008, z), (W, y - 0.008, z), 0.034, 0.0015, up=(0, 0.6, 0.8))
    # two straps to the wall
    for x in (-0.225, 0.225):
        w.box(s, x - 0.012, 0.12, 0, x + 0.012, 0.36, 0.003, 0.0006)
        w.beam(s, (x, 0.34, 0.003), (x * 0.93, 0.13, 0.33), 0.024, 0.003)


def age(s):
    import wear as a
    from wear import step
    a.basics(s)
    steel = s.of('steel')
    s.high += (s.noise(0.12, 7, 2) - 0.5) * 0.006 * steel
    y = s.P[:, 1]
    a.rust(s, step(0.60, 0.70, s.edge * 0.25 + s.noise(0.05, 161) * 0.8 + step(-0.2, -0.38, y) * 0.12) * steel, 162)
    # grease: brown, shiny, thick at the mouth and running down the wall side
    from_mouth = step(-0.10, -0.40, y)
    grease = np.clip(from_mouth * (0.45 + 0.7 * s.noise(0.03, 163)) + s.hollow * 0.8, 0, 1) * steel
    s.lay(grease * 0.92, np.array([0.045, 0.026, 0.010]) * (0.5 + s.noise(0.02, 164))[:, None], 0.26, 0.0)
    drops = step(0.60, 0.68, s.noise(0.008, 165, 2)) * step(-0.25, -0.40, y)
    s.high += drops * 0.0008
    r = s.runs(np.clip(s.hollow * 1.4, 0, 1) * step(0.4, 0.7, s.noise(0.02, 166)), 0.18, 5)
    s.lay(r * 0.8, (0.035, 0.020, 0.009), 0.30, 0.0)
    a.grime(s, 0.8)
    a.dust(s, 1.4)
