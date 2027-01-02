"""Pine and bamboo at the door for the New Year. See mall.md."""
import numpy as np
from carriage import words
from kit import ball, bend, move, rot_x, rot_y, rot_z, unit
from mall import SCALE as OTHERS, Hall

SCALE = OTHERS | {'needle': 0.45, 'bark': 0.6}
EYES = [((-1.3, 1.5, -2.0), (0, 0.80, 0), 40), ((-0.5, 1.1, -1.0), (0, 0.75, -0.1), 42)]
BEVEL, NEAR, FAR, GLOW, GAP, OFF = 0.002, 0.10, 0.45, 1.0, 2, 0.01


def stalk(w, x, z, r, high, turn, lean=0.0):
    """Bamboo, cut slanting so that it seems to smile."""
    with w.push(move(x, 0.30, z) @ rot_z(lean) @ rot_y(turn)):
        k, n = 28, int(high / 0.30)
        knots = [0.24 + q * (high - 0.2) / n for q in range(n)]
        ys = sorted({0.0, *[y + e for y in knots for e in (-0.014, -0.005, 0.0, 0.005, 0.014)]})
        ring = lambda y: r * (1 - 0.06 * y / high) * (1 + 0.07 * max(np.exp(-((y - q) / 0.007) ** 2) for q in knots))
        a = np.linspace(0, 2 * np.pi, k + 1)
        cut = high + 2.0 * r * np.sin(a)   # the cut rises toward +z and looks to the front
        v = [np.stack([ring(y) * np.cos(a), np.full(k + 1, y), ring(y) * np.sin(a)], 1) for y in ys]
        top = np.stack([r * 0.94 * np.cos(a), cut, r * 0.94 * np.sin(a)], 1)
        v = np.concatenate(v + [top])
        rows = len(ys) + 1
        i = (np.arange(rows - 1)[:, None] * (k + 1) + np.arange(k)).ravel()
        f = np.concatenate([np.stack([i, i + k + 2, i + 1], 1), np.stack([i, i + k + 1, i + k + 2], 1)])
        no = np.tile(np.stack([np.cos(a), 0 * a, np.sin(a)], 1), (rows, 1))
        w.add('cane#4a6a2c', v, no, np.zeros((len(v), 2)), f)
        # the cut: a pale ring, and the hollow
        q = np.stack([0 * a, 0 * a - 2.0 * 0.45, 0 * a - 1], 1)
        up = unit(np.array([0, 1, -2.0]))
        inner = np.stack([r * 0.72 * np.cos(a), high + 2.0 * r * 0.766 * np.sin(a), r * 0.72 * np.sin(a)], 1)
        for s in range(k):
            w.quad('cane#d8cc94', top[s], inner[s], inner[s + 1], top[s + 1]) if np.cross(inner[s] - top[s], top[s + 1] - top[s]) @ up > 0 else w.quad('cane#d8cc94', top[s], top[s + 1], inner[s + 1], inner[s])
        low = inner.copy(); low[:, 1] = high - 1.55 * r
        for s in range(k):
            w.quad('cane#a89a60', inner[s], low[s], low[s + 1], inner[s + 1]) if np.cross(low[s] - inner[s], inner[s + 1] - inner[s]) @ np.array([-np.cos(a[s]), 0, -np.sin(a[s])]) > 0 else w.quad('cane#a89a60', inner[s], inner[s + 1], low[s + 1], low[s])
        w.poly('cane#a89a60', low[:-1], np.array([0, 1.0, 0]))


def twig(w, rng, at, way, long, needles=90):
    """A branch of pine: bark, and needles by twos."""
    way = unit(np.array(way, float)); side = unit(np.cross(way, [0.3, 1, 0.2])); up = np.cross(side, way)
    p = [np.array(at) + way * long * t + up * 0.04 * np.sin(t * 2.2) for t in np.linspace(0, 1, 6)]
    w.tube('bark', p, 0.006, 7, taper=[1, 0.9, 0.8, 0.7, 0.6, 0.4])
    for _ in range(needles):
        t = 0.25 + 0.75 * rng.random() ** 0.7
        b = np.array(at) + way * long * t + up * 0.04 * np.sin(t * 2.2)
        q = rng.uniform(0, 2 * np.pi); out = unit(way * rng.uniform(0.5, 1.3) + side * np.cos(q) + up * np.sin(q))
        n = rng.uniform(0.055, 0.095)
        e = b + out * n; mid = b + out * n * 0.5
        s1 = unit(np.cross(out, [0.1, 1, 0.3])) * 0.0019; s2 = np.cross(s1, out)
        for s_ in (s1, s2):
            tri = np.array([b - s_, b + s_, e])
            no = unit(np.cross(tri[1] - tri[0], tri[2] - tri[0]))
            w.add('needle', tri, np.repeat(no[None], 3, 0), np.zeros((3, 2)), [[0, 1, 2]])


def fill(me, w):
    r = me.rng
    # a tub wrapped in straw, tied three times
    w.lathe('black', [(0.24, 0), (0.24, 0.30), (0, 0.30)], 40)
    a = np.linspace(0, 2 * np.pi, 97)
    for k in range(96):
        q = a[k]; rr = 0.262 + 0.006 * r.random()
        top = 0.425 + 0.05 * r.random()
        w.tube('straw#b89a58', [(rr * 1.10 * np.cos(q), 0.002, rr * 1.10 * np.sin(q)), (rr * np.cos(q), 0.06, rr * np.sin(q)), (rr * np.cos(q + 0.02), 0.34, rr * np.sin(q + 0.02)), (rr * 1.09 * np.cos(q + 0.03), top, rr * 1.09 * np.sin(q + 0.03))], 0.0115, 6)
    for y, n in ((0.10, 3), (0.20, 5), (0.30, 7)):
        for j in range(n):
            yy = y + (j - (n - 1) / 2) * 0.011
            w.tube('rope#a8884a', [(0.281 * np.cos(q), yy, 0.281 * np.sin(q)) for q in np.linspace(0, 2 * np.pi, 48, endpoint=False)], 0.0062, 7, closed=True)
    with w.push(move(0, 0.34, 0)):
        w.lathe('bark', [(0.25, 0), (0, 0.012)], 32)
    stalk(w, 0.0, 0.03, 0.062, 1.34, 4)
    stalk(w, -0.115, -0.02, 0.055, 1.08, -6, 1.5)
    stalk(w, 0.110, -0.05, 0.052, 0.84, 9, -1.5)
    # pine around it, plum with its first flowers, red berries
    for k in range(17):
        q = k / 17 * 2 * np.pi + r.normal(0, 0.1)
        front = -np.sin(q)
        long = 0.30 + 0.16 * r.random() - 0.10 * max(0, front)
        twig(w, r, (0.15 * np.cos(q), 0.34, 0.15 * np.sin(q)), (np.cos(q) * 0.75, 0.75 + 0.5 * r.random(), np.sin(q) * 0.75), long, 110)
    for k in range(7):
        q = -np.pi / 2 + (k - 3) * 0.34
        twig(w, r, (0.17 * np.cos(q), 0.36, 0.17 * np.sin(q)), (np.cos(q), 0.28 + 0.3 * r.random(), np.sin(q)), 0.22, 80)
    for k in range(4):
        q = (-2.3, -1.0, 0.5, 2.8)[k]
        p = [np.array([0.15 * np.cos(q), 0.34, 0.15 * np.sin(q)])]
        for j in range(4):
            p.append(p[-1] + np.array([np.cos(q) * 0.055 + r.normal(0, 0.03), 0.15, np.sin(q) * 0.055 + r.normal(0, 0.03)]))
        w.tube('bark', p, 0.0055, 7, taper=[1, 0.9, 0.7, 0.55, 0.4])
        for j in range(9):
            t = r.uniform(1.2, 4.0); i = min(int(t), 3); b = p[i] + (p[i + 1] - p[i]) * (t - i)
            ball(w, 'dot#d84870' if k % 2 else 'dot#e8dcd8', 0.012, b + r.normal(0, 0.004, 3), 10, (1, 0.8, 1))
    for k in range(3):
        b = np.array([(-0.17, 0.44, -0.20), (0.16, 0.50, -0.19), (0.02, 0.42, -0.25)][k])
        for j in range(14):
            ball(w, 'lacquer#a01008', 0.0085, b + r.normal(0, 0.022, 3), 8)
    w.twin('needle', 0.0004)
    # folded paper in red and white, and a card
    for s in (-1, 1):
        for j in range(4):
            x, y = s * (0.012 + 0.020 * (j % 2)), 0.46 - j * 0.045
            w.quad('plate#ece8dc', (x + 0.022, y, -0.293 - j * 0.001), (x - 0.022, y, -0.293 - j * 0.001), (x - 0.022 + s * 0.012, y - 0.055, -0.296 - j * 0.001), (x + 0.022 + s * 0.012, y - 0.055, -0.296 - j * 0.001))
    w.twin('plate#ece8dc', 0.001)
    me.sign(w, (0, 0.235, -0.292), 0.085, 0.20, words('#a81a14', [('賀', 0.05, 0.36, '#f4e0a0', 800), ('春', 0.42, 0.36, '#f4e0a0', 800), ('New Year', 0.84, 0.10, '#ffffff', 700)]), face='-z', mat='plate#a81a14')


class Pine(Hall):
    def age(self, s):
        super().age(s)
        q = s.of('needle')
        s.lay(q, np.array([0.030, 0.075, 0.028]) * (0.6 + 0.9 * s.noise(0.05, 501))[:, None], 0.5)
        s.lay(q * (s.noise(0.09, 502) > 0.66), (0.10, 0.10, 0.03), 0.6)
        s.lay(s.of('bark'), np.array([0.075, 0.045, 0.028]) * (0.6 + 0.8 * s.noise(0.008, 503, 3))[:, None], 0.9)
        q = s.of('straw'); t = np.array([0.42, 0.29, 0.11])
        s.lay(q, t * (0.55 + 0.8 * s.noise(0.006, 504, 2))[:, None], 0.8)


D_ = Pine(fill, 415)
build, age = D_.build, D_.age
