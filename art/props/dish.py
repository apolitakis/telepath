"""A 60 cm satellite dish that nobody watches anymore. Origin: the wall plate. See dish.md."""
import numpy as np
from kit import Kit, circle, move, rot_x, rot_y

EYES = [((1.0, 0.55, 1.45), (0.0, 0.18, 0.42), 45)]
BEVEL = 0.002


def build(w):
    s, c = 'steel', 'paint#c9c9c2'
    w.box(s, -0.06, -0.10, 0, 0.06, 0.10, 0.006, 0.001)
    for a in (-0.04, 0.04):
        for b in (-0.08, 0.08):
            with w.push(move(a, b, 0.006)):
                w.extrude(s, circle(0.009, 6), 0, 0.007)
                w.extrude(s, circle(0.005, 8), 0.007, 0.014)
    w.tube(s, [(0, -0.04, 0.0), (0, -0.04, 0.17), (0, -0.03, 0.195), (0, 0.0, 0.205), (0, 0.24, 0.205)], 0.019, 16)
    with w.push(move(0, 0.17, 0.205) @ rot_y(24) @ rot_x(-38)):
        w.box(s, -0.035, -0.05, 0.005, 0.035, 0.05, 0.030, 0.003)
        w.box(s, -0.075, -0.075, 0.030, 0.075, 0.075, 0.034, 0.001)
        # an offset dish: a shallow bowl, 60 x 66 cm, thin, with a rolled rim
        n, k = 14, 56
        r = np.linspace(0, 1, n)
        a = np.linspace(0, 2 * np.pi, k + 1)
        R, A = np.meshgrid(r, a, indexing='ij')
        x, y = 0.30 * R * np.cos(A), 0.33 * R * np.sin(A)
        z = 0.040 + 0.085 * R ** 2
        i = (np.arange(n - 1)[:, None] * (k + 1) + np.arange(k)).ravel()
        f = np.concatenate([np.stack([i, i + k + 1, i + k + 2], 1), np.stack([i, i + k + 2, i + 1], 1)])
        nn = np.stack([-2 * 0.085 * x / 0.09, -2 * 0.085 * y / 0.109, np.ones_like(x)], -1).reshape(-1, 3)
        nn /= np.linalg.norm(nn, axis=1)[:, None]
        p = np.stack([x, y, z], -1).reshape(-1, 3)
        w.add(c, p, nn, p[:, :2], f)
        w.add(c, p - nn * 0.0015, -nn, p[:, :2], f[:, ::-1])
        w.tube(c, np.stack([0.302 * np.cos(a[:-1]), 0.332 * np.sin(a[:-1]), np.full(k, 0.1245)], 1), 0.0045, 7, closed=True)
        for bx, by in ((-0.05, -0.05), (0.05, -0.05), (0.05, 0.05), (-0.05, 0.05)):
            with w.push(move(bx, by, 0.045)):
                w.extrude(s, circle(0.008, 10), 0, 0.004)
        # the arm and its receiver
        w.tube(s, [(0, -0.075, 0.032), (0, -0.33, 0.055), (0, -0.40, 0.14), (0, -0.335, 0.50)], 0.0105, 10)
        with w.push(move(0, -0.325, 0.50) @ rot_x(18)):
            w.box(s, -0.02, -0.03, -0.015, 0.02, 0.02, 0.0, 0.002)
            w.tube('rubber#d6d5cc', [(0, 0.03, 0.03), (0, 0.03, -0.07)], 0.028, 20)
            w.tube('rubber#8e9092', [(0, 0.03, -0.07), (0, 0.03, -0.078)], 0.026, 20)
            w.box('rubber#d6d5cc', -0.028, -0.045, -0.01, 0.028, 0.02, 0.055, 0.006)
            w.tube('steel', [(0, -0.045, 0.035), (0, -0.062, 0.035)], 0.0055, 8)
        w.tube('rubber#17171a', [(0, -0.36, 0.525), (0.012, -0.42, 0.45), (0.014, -0.43, 0.25), (0.014, -0.36, 0.05), (0.02, -0.20, -0.02), (0.02, -0.10, -0.04)], 0.0042, 7)


def age(s):
    import wear as a
    from wear import step
    from type import write
    p = a.basics(s, 0.5)
    a.sun(s, 1.2)
    # The sheet is thinner than the feeler that looks for edges, so only the rim and the bolts count as edges here.
    s.edge *= 1 - p * (np.abs(s.G[:, 2]) > 0.2) * 0.8
    hole = a.chips(s, p, seed=151, much=0.8)
    steel = s.of('steel')
    a.rust(s, steel * step(0.36, 0.52, s.noise(0.03, 152)), 153)
    a.bleed(s, hole + steel * 0.5, 0.14, 0.7)
    a.grime(s, 1.0)
    # rain leaves its dirt in the bowl's lower half
    low = step(0.45, -0.05, s.P[:, 1]) * p
    s.lay(low * s.noise(0.04, 155, stretch=(1, 3, 1)) * 0.55, (0.06, 0.055, 0.042), 0.8)
    a.dust(s, 1.0)
