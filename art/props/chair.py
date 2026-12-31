"""An office chair on five casters: mesh back, cloth seat, arms. 640 mm wide, 1020 mm high. See chair.md."""
import math
import numpy as np
from kit import bend, move, rot_x, rot_y, rot_z, smooth

EYES = [((1.15, 1.10, 1.70), (0, 0.50, 0), 45), ((-0.9, 1.0, -1.3), (0, 0.55, 0), 45)]
BEVEL = 0.0015
NEAR = 0.03


def pillow(w, mat, wide, deep, high, at, nose=0.03, nu=44, nv=40):
    """A cushion: flat below, domed on top, its front edge rolled down."""
    t = np.linspace(-1, 1, nu)
    a = np.linspace(0, 2 * np.pi, nv, endpoint=False)
    V = []
    for u in t:
        e = (1 - abs(u) ** 5) ** 0.4
        c, d = np.cos(a), np.sin(a)
        z = np.sign(c) * np.abs(c) ** 0.42 * deep / 2 * (0.80 + 0.20 * e)
        y = np.sign(d) * np.abs(d) ** 0.55 * high / 2 * e
        front = np.clip(z / (deep / 2) - 0.35, 0, 1)
        back = np.clip(-z / (deep / 2) - 0.5, 0, 1)
        dish = 0.012 * (1 - u * u) * (1 - (2 * z / deep) ** 2) * (d > 0)
        V.append(np.stack([np.full(nv, u * wide / 2), y - nose * front ** 2 * 1.8 + 0.012 * back - dish, z], 1))
    V = np.concatenate(V) + at
    r, j = np.meshgrid(np.arange(nu - 1), np.arange(nv), indexing='ij')
    q, b = (r * nv + j).ravel(), (r * nv + (j + 1) % nv).ravel()
    f = np.concatenate([np.stack([q, b, b + nv], 1), np.stack([q, b + nv, q + nv], 1)])
    n = smooth(V, f)
    if ((V - np.asarray(at)) * n).sum() < 0:
        f, n = f[:, ::-1], -n
    w.add(mat, V, n, np.zeros((len(V), 2)), f)


def spine(v):
    """Where the back is at height v from 0 to 1: it leaves the hips, comes forward at the waist and leans away."""
    return 0.545 + 0.475 * v, -0.215 - 0.075 * v + 0.040 * math.exp(-((v - 0.27) / 0.20) ** 2)


def build(w):
    hard = 'plastic#1c1e21'
    # five legs, each with a twin caster
    for k in range(5):
        with w.push(rot_y(72 * k + 9)):
            top = np.array([[0.030, 0.108, 0.026], [0.10, 0.112, 0.025], [0.20, 0.100, 0.021], [0.285, 0.084, 0.017], [0.305, 0.080, 0.014]])
            low = np.array([0.066, 0.066, 0.064, 0.060, 0.062])
            ring = [np.array([[x, lo, h], [x, y - 0.006, h], [x, y, h - 0.006], [x, y, -h + 0.006], [x, y - 0.006, -h], [x, lo, -h]]) for (x, y, h), lo in zip(top, low)]
            for a, b in zip(ring, ring[1:]):
                for i in range(6):
                    j = (i + 1) % 6
                    w.quad(hard, a[i], b[i], b[j], a[j])
            w.poly(hard, ring[-1], (1, 0, 0))
            with w.push(move(0.292, 0, 0) @ rot_y([20, -65, 130, 80, -20][k])):
                w.tube('steel', [(0, 0.045, 0), (0, 0.074, 0)], 0.0055, 10)
                for s in (-1, 1):
                    with w.push(move(0.012, 0.0255, s * 0.0145) @ rot_x(90)):
                        w.lathe('rubber', [(0.0, -0.0085), (0.021, -0.0085), (0.0245, -0.006), (0.0255, 0.0), (0.0245, 0.006), (0.021, 0.0085), (0.0, 0.0085)], 26)
                a = np.radians(np.linspace(-12, 170, 13))
                for r0, r1 in ((0.0275, 0.0305),):
                    outer = np.stack([0.012 + r1 * np.cos(a), 0.0255 + r1 * np.sin(a)], 1)
                    inner = np.stack([0.012 + r0 * np.cos(a), 0.0255 + r0 * np.sin(a)], 1)[::-1]
                    w.extrude(hard, np.concatenate([outer, inner]), -0.022, 0.022)
                w.box(hard, -0.010, 0.030, -0.0045, 0.020, 0.050, 0.0045, 0.001)
    # the lift
    w.lathe(hard, [(0.0, 0.062), (0.040, 0.062), (0.042, 0.070), (0.040, 0.112), (0.034, 0.120), (0.0, 0.120)], 28)
    w.lathe(hard, [(0.026, 0.118), (0.026, 0.265), (0.024, 0.270), (0.0145, 0.270)], 24)
    w.lathe('chrome', [(0.0140, 0.268), (0.0140, 0.385)], 20)
    # the machine under the seat, a lever, a knob
    w.box('paint#1a1b1d', -0.075, 0.372, -0.115, 0.075, 0.408, 0.095, 0.006)
    w.tube(hard, bend([(0.07, 0.388, 0.03), (0.17, 0.386, 0.035), (0.235, 0.374, 0.040)], 0.03), 0.0055, 10)
    w.box(hard, 0.222, 0.366, 0.028, 0.262, 0.378, 0.054, 0.004)
    with w.push(move(0, 0.386, 0.095) @ rot_x(90)):
        w.lathe(hard, [(0.0, 0.0), (0.020, 0.0), (0.020, 0.030), (0.017, 0.034), (0.0, 0.034)], 18)
    # seat: a shell and a cushion
    pillow(w, hard, 0.470, 0.455, 0.040, (0, 0.424, 0.012), 0.022, 30, 30)
    pillow(w, 'cloth', 0.500, 0.485, 0.080, (0, 0.462, 0.015))
    # the bar that carries the back
    w.tube(hard, bend([(0, 0.390, -0.10), (0, 0.392, -0.262), (0, 0.545, -0.272), (0, 0.700, -0.243)], 0.06, 8), 0.019, 14)
    # the back: a frame bent in two directions and a net across it
    def at(u, v):
        y, z = spine(v)
        return np.array([u * (0.222 + 0.018 * math.sin(math.pi * v)), y, z + 0.050 * u * u])
    loop, c = [], 0.20
    for q in np.linspace(0, 2 * math.pi, 73)[:-1]:
        a, b = math.cos(q), math.sin(q)
        loop.append(at(math.copysign(abs(a) ** 0.42, a), 0.5 + 0.5 * math.copysign(abs(b) ** 0.42, b)))
    w.tube(hard, loop, 0.0125, 12, closed=True)
    m, k = 30, 36
    u, v = np.meshgrid(np.linspace(-1, 1, m + 1), np.linspace(0, 1, k + 1))
    r = (np.abs(u) ** 5 + np.abs(2 * v - 1) ** 5) ** 0.2
    s = np.where(r > 1, 1 / np.maximum(r, 1e-6), 1.0)
    P = np.array([at(a, 0.5 + b) for a, b in zip((u * s).ravel(), ((v - 0.5) * s).ravel())])
    i = (np.arange(k)[:, None] * (m + 1) + np.arange(m)).ravel()
    f = np.concatenate([np.stack([i, i + 1, i + m + 2], 1), np.stack([i, i + m + 2, i + m + 1], 1)])
    n = smooth(P, f)
    w.add('net', P + n * 0.002, n, P[:, :2], f)
    w.add('net', P - n * 0.002, -n, P[:, :2], f[:, ::-1])
    # a pad for the small of the back
    w.box(hard, -0.150, 0.655, -0.247, 0.150, 0.705, -0.229, 0.006)
    # arms
    for sx in (-1, 1):
        x = sx * 0.285
        w.box(hard, min(sx * 0.07, x), 0.392, -0.030, max(sx * 0.07, x), 0.402, 0.030, 0.002)
        w.box(hard, x - 0.012, 0.392, -0.030, x + 0.012, 0.640, 0.030, 0.005)
        w.box('paint#2a2c2f', x - 0.015, 0.480, -0.034, x + 0.015, 0.560, 0.034, 0.004)
        w.box('foam', x - 0.043, 0.640, -0.125, x + 0.043, 0.668, 0.125, 0.010)


def age(s):
    import wear as a
    from wear import step
    a.basics(s)
    x, y, z = s.P.T
    s.lay(s.of('plastic'), np.array([0.185, 0.192, 0.200]) * (0.9 + 0.2 * s.noise(0.08, 8))[:, None], 0.46)
    s.lay(s.of('rubber'), (0.018, 0.018, 0.020), 0.55)
    s.lay(s.of('chrome'), (0.60, 0.60, 0.61), 0.14, 1.0)
    s.lay(s.of('foam'), (0.020, 0.020, 0.022), 0.62)
    m = s.of('cloth')
    weave = 0.5 + 0.25 * (np.sin(2 * np.pi * x / 0.0040) * np.sign(np.sin(np.pi * z / 0.0040)) + np.sin(2 * np.pi * z / 0.0040) * np.sign(np.sin(np.pi * x / 0.0040)))
    s.lay(m, np.array([0.050, 0.056, 0.066]) * (0.6 + 0.8 * weave)[:, None] * (0.85 + 0.3 * s.noise(0.05, 2))[:, None], 0.88)
    s.high += m * (weave - 0.5) * 0.00045
    # sat shiny in the middle, a coffee ring nobody owned up to
    s.lay(m * np.exp(-(x / 0.13) ** 2 - ((z + 0.03) / 0.13) ** 2) * step(0.7, 0.9, s.G[:, 1]) * 0.35, (0.085, 0.090, 0.098), 0.70)
    stain = np.abs(np.hypot(x - 0.11, z - 0.10) - 0.036 - 0.004 * s.noise(0.02, 6))
    s.lay(m * np.exp(-(stain / 0.0035) ** 2) * 0.55, (0.030, 0.020, 0.014), 0.8)
    n = s.of('net')
    p = 0.0060
    hole = (np.abs((x / p) % 1 - 0.5) < 0.30) & (np.abs((y / p + np.floor(x / p) % 2 * 0.5) % 1 - 0.5) < 0.32)
    s.lay(n, np.where(hole[:, None], np.array([0.0045, 0.0045, 0.005]), np.array([0.040, 0.042, 0.046])), 0.75)
    s.high -= n * hole * 0.0008
    a.scratches(s, s.of('plastic'), 90, 7, 0.05, 0.00003, (0.05, 0.05, 0.052))
    a.grime(s, 0.25)
    a.dust(s, 0.5)
