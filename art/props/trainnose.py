"""The driver's end of a metro train, 2.80 m wide, seen from the track. Origin in the middle at the floor's height, the front toward +z. See train.md."""
import numpy as np
from carriage import CREAM, LOW, ORANGE, SCALE, Car, led, words
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded

EYES = [((-1.9, 1.1, 3.4), (0, 1.1, 0), 38), ((0.9, 1.6, 2.2), (0.3, 1.7, 0), 46), ((-0.5, 0.4, 1.9), (-0.7, 0.2, 0), 46)]
BEVEL, NEAR, FAR, GLOW = 0.002, 0.04, 0.30, 2.4
A, TOP = 1.40, 2.62


def face(x, y):
    """How far the front stands out."""
    side = np.clip(1 - np.abs(x / A) ** 7, 0, 1) ** 0.5
    top = np.clip(1 - np.clip((y - 1.95) / (TOP - 1.95), 0, 1) ** 4, 0, 1) ** 0.5
    return (0.30 - 0.10 * np.clip((y - 0.85) / 1.6, 0, 1) ** 1.3) * side * top


def fill(me, w):
    def skin(p, s, t):
        # more rows where it bends
        x = A * np.sign(2 * s - 1) * (1 - (1 - np.abs(2 * s - 1)) ** 1.5)
        y = LOW + 0.05 + (TOP - LOW - 0.05) * (1 - (1 - t) ** 1.25)
        return np.stack([x, y, face(x, y)], 1)
    w.grid('mask', (-A, LOW, 0), (A, LOW, 0), (-A, TOP, 0), 96, 96, bend=skin)
    on = lambda x, y, more=0.0: (x, y, float(face(np.float64(x), np.float64(y))) + more)
    # the windscreen sits in rubber, in three parts
    for x0, x1, y0, y1 in ((-1.22, -0.40, 0.98, 1.92), (-0.33, 0.33, 0.55, 1.92), (0.40, 1.22, 0.98, 1.92)):
        pts = rounded(x1 - x0, y1 - y0, 0.07, 5, (x0 + x1) / 2, (y0 + y1) / 2)
        dense = []
        for (xa, ya), (xb, yb) in zip(pts, np.roll(pts, -1, 0)):
            for q in np.linspace(0, 1, max(2, int(np.hypot(xb - xa, yb - ya) / 0.06) + 1))[:-1]:
                dense.append(on(xa + (xb - xa) * q, ya + (yb - ya) * q, 0.002))
        w.tube('rubber#0c0d0e', dense, 0.013, 8, closed=True)
    # the middle one is a door for bad days: hinges, a handle
    for y in (0.72, 1.20, 1.74):
        q = on(-0.345, y, 0.004)
        w.tube('bright', [(q[0], y - 0.045, q[2]), (q[0], y + 0.045, q[2])], 0.011, 10)
    q = on(0.27, 0.68, 0.012); w.tube('bright', [(q[0] - 0.09, 0.68, q[2] + 0.018), (q[0], 0.68, q[2] + 0.018), (q[0], 0.68, q[2] - 0.02)], 0.010, 10)
    # where it goes, over the glass
    z = on(0, 2.14)[2]
    w.box('rubber#08090a', -0.60, 2.015, z - 0.09, 0.60, 2.265, z + 0.030, 0.010)
    me.sign(w, (0, 2.14, z + 0.030), 1.14, 0.205, led('昨日', 'Yesterday'), glow=0.8, rough=0.1, mat='plate#060504')
    me.sign(w, on(-0.93, 2.13, -0.010), 0.26, 0.16, words(ORANGE, [('終電', 0.06, 0.50, '#ffffff', 800), ('Last train', 0.62, 0.26, '#ffffff', 700)]), mat='plate' + ORANGE, thick=0.045)
    me.sign(w, on(0.93, 2.13, -0.010), 0.24, 0.14, words('#060504', [('27', 0.05, 0.84, '#ffa838', 800)]), glow=0.6, mat='plate#060504', thick=0.045)
    # lights: two white, two red, in one housing
    for s in (-1, 1):
        for k, (x, r, tone) in enumerate(((1.06, 0.085, '#fff0d4'), (0.84, 0.065, '#ff2a18'))):
            p = on(s * x, 0.56)
            with w.push(move(p[0], p[1], p[2] - 0.022) @ rot_x(90)):
                w.lathe('bright', [(r + 0.022, 0), (r + 0.022, 0.026), (r + 0.008, 0.036), (r, 0.030)], 36, crease=40)
                w.lathe(('lens' if k == 0 else 'bulb') + tone, [(r, 0.024), (r * 0.7, 0.036), (0, 0.042)], 36, crease=80)
                for q in np.linspace(-0.7, 0.7, 5):
                    h = r * np.sqrt(1 - q * q)
                    w.tube('bright', [(q * r, 0.041, -h), (q * r, 0.046, 0), (q * r, 0.041, h)], 0.0018, 5)
    # wipers asleep at an angle
    for s, x0 in ((1, -0.95), (1, 0.66), (1, -0.10)):
        a, b = on(x0, 1.00 if x0 != -0.10 else 0.60, 0.030), on(x0 + 0.34, 1.50 if x0 != -0.10 else 1.12, 0.026)
        w.tube('black', [a, b], 0.007, 8); w.tube('black', [on(x0 + 0.24, b[1] - 0.24, 0.016), on(x0 + 0.44, b[1] + 0.24, 0.016)], 0.006, 6)
        with w.push(move(a[0], a[1], a[2] - 0.03) @ rot_x(90)):
            w.lathe('black', [(0.024, 0), (0.024, 0.030), (0.014, 0.040), (0, 0.041)], 18, crease=40)
    # rails to hold on to, and a step
    for s in (-1, 1):
        x = s * 1.29
        w.tube('pipe', [on(x, 0.80, -0.02)] + [on(x, q, 0.055) for q in np.linspace(0.82, 1.90, 9)] + [on(x, 1.92, -0.02)], 0.012, 12)
        w.tube('pipe', [on(s * 1.18, 0.16, -0.02)] + [on(s * q, 0.16, 0.07) for q in np.linspace(1.18, 0.86, 7)] + [on(s * 0.86, 0.16, -0.02)], 0.012, 12)
    me.sign(w, on(0.0, 0.34, 0.003), 0.40, 0.13, words(ORANGE, [('27-01', 0.10, 0.76, '#ffffff', 800)]), mat='plate' + ORANGE)
    me.sign(w, on(0.60, 0.28, 0.003), 0.26, 0.09, words(CREAM, [('環状線 Loop Line', 0.24, 0.48, '#16171a', 700)]), mat='plate' + CREAM)
    # below: a coupler with its jaw, hoses, a plow
    w.box('skirt', -1.20, LOW - 0.25, -0.05, 1.20, LOW + 0.16, 0.16, 0.02)
    w.box('black', -0.24, LOW - 0.06, 0.14, 0.24, LOW + 0.24, 0.20, 0.01)
    w.box('skirt', -0.085, LOW + 0.02, 0.16, 0.085, LOW + 0.16, 0.46, 0.012)
    w.box('skirt', -0.15, LOW - 0.04, 0.44, 0.15, LOW + 0.20, 0.56, 0.02)
    w.box('bright', -0.11, LOW - 0.01, 0.556, 0.03, LOW + 0.17, 0.572, 0.008)
    with w.push(move(0.085, LOW + 0.08, 0.56) @ rot_x(90)):
        w.lathe('bright', [(0.038, 0), (0.032, 0.05), (0.014, 0.085), (0, 0.088)], 24, crease=60)
    for s, k in ((-1, 0), (-1, 1), (1, 0), (1, 1)):
        x = s * (0.34 + k * 0.11)
        w.tube('rubber#0c0d0e', bend([(x, LOW + 0.13, 0.14), (x, LOW + 0.13, 0.26), (x + s * 0.02, LOW - 0.14, 0.28), (x - s * 0.06, LOW - 0.16, 0.22)], 0.06, 6), 0.018, 12)
        w.tube('dot#a81a14' if k else 'dot#c8a020', [(x, LOW + 0.13, 0.135), (x, LOW + 0.13, 0.175)], 0.024, 14)
    plow = [(-1.15, LOW - 0.24), (1.15, LOW - 0.24), (1.15, LOW - 0.10), (-1.15, LOW - 0.10)]
    w.extrude('paint#c8a020', plow, 0.158, 0.172, 0.003)
    me.domes(w, [(x, LOW - 0.17, 0.172) for x in np.linspace(-1.08, 1.08, 13)], 0.010, 'bright')


D = Car(fill, 209)
build = D.build


def age(s):
    import wear as a
    from wear import step
    D.age(s)
    x, y, z = s.P.T
    m = s.of('mask')
    glass = np.zeros(len(x), np.float32)
    for x0, x1, y0, y1 in ((-1.22, -0.40, 0.98, 1.92), (-0.33, 0.33, 0.55, 1.92), (0.40, 1.22, 0.98, 1.92)):
        cx, cy, hx, hy, r = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, 0.07
        d = np.hypot(np.clip(np.abs(x - cx) - hx + r, 0, None), np.clip(np.abs(y - cy) - hy + r, 0, None)) - r
        glass = np.maximum(glass, 1 - step(-0.002, 0.002, d))
    low = step(0.795, 0.800, y) * 0 + (1 - step(0.795, 0.800, y))
    line = step(0.795, 0.800, y) * (1 - step(0.830, 0.835, y))
    from bake import linear
    orange, cream = (np.array(linear(c.lstrip('#')), np.float32) for c in (ORANGE, CREAM))
    gray = np.array([0.055, 0.058, 0.064], np.float32)
    cloud = (0.9 + 0.2 * s.noise(0.25, 401))[:, None]
    s.lay(m, gray * cloud, 0.22); s.lay(m * low, orange * cloud, 0.26); s.lay(m * line, cream * cloud, 0.28)
    chips = a.chips(s, m * (1 - glass), seed=402, much=0.42, size=0.012, thick=0.0001, bare=(0.34, 0.34, 0.34))
    s.lay(m * glass, (0.006, 0.007, 0.008), 0.05)
    # the cab's faint lamps behind the glass
    cab = m * glass * step(0.98, 1.25, y) * np.exp(-((y - 1.05) / 0.10) ** 2)
    grime = step(0.50, 0.85, s.noise(0.02, 403, 3, stretch=(1, 16, 1)))
    s.lay(m * (1 - glass) * grime * 0.45, (0.035, 0.029, 0.024), 0.8)
    s.lay(m * (1 - glass) * np.clip(0.55 - y, 0, 1) * step(0.3, 0.75, s.noise(0.20, 404)), (0.030, 0.024, 0.019), 0.85)
    s.lay(m * glass * step(0.45, 0.9, s.noise(0.25, 405)) * 0.10, (0.20, 0.18, 0.15), 0.6)
    s.glow = np.maximum(s.glow, (cab[:, None] * np.array([0.020, 0.034, 0.040]) * step(0.4, 0.8, s.noise(0.03, 406))[:, None]).astype(np.float32))
