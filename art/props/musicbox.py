"""A music box with its lid open: walnut, a brass drum with pins, a comb, a dancer before a mirror. 0.34 x 0.24 x 0.36 m. Origin: its middle. See keepsakes.md."""
import numpy as np
from kit import ball, circle, move, rot_x, rot_y

EYES = [((0.42, 0.34, 0.80), (0, 0.02, 0), 50), ((-0.30, 0.42, 0.35), (0, -0.03, 0), 45)]
BEVEL = 0.0012
NEAR = 0.02
FAR = 0.18
GLOW = 2.0
W, D, H, LOW = 0.170, 0.115, 0.105, -0.17


def build(w):
    top = LOW + H
    # four boards with an edge below, and little feet
    for s in (-1, 1):
        w.box('walnut1', -W, LOW + 0.012, s * (D - 0.007) - 0.007, W, top, s * (D - 0.007) + 0.007, 0.0015)
        w.box('walnut2', s * (W - 0.007) - 0.007, LOW + 0.012, -D + 0.014, s * (W - 0.007) + 0.007, top, D - 0.014, 0.0015)
    w.box('walnut3', -W - 0.008, LOW, -D - 0.008, W + 0.008, LOW + 0.014, D + 0.008, 0.003)
    w.box('velvet', -W + 0.014, top - 0.050, -D + 0.014, W - 0.014, top - 0.046, D - 0.014)
    for x in (-1, 1):
        for z in (-1, 1):
            ball(w, 'brass', 0.012, (x * (W - 0.012), LOW - 0.004, z * (D - 0.012)), 14, (1, 0.7, 1))
    # the movement: a plate, a drum full of pins between two cheeks, a steel comb, a fan
    y = top - 0.046
    w.box('brass', -0.140, y, 0.004, 0.050, y + 0.005, 0.090, 0.001)
    with w.push(move(-0.050, y + 0.031, 0.062)):
        import kit
        with w.push(kit.rot_z(90)):
            w.lathe('brass', [(0, -0.070), (0.019, -0.070), (0.0195, -0.069), (0.0195, 0.069), (0.019, 0.070), (0, 0.070)], 40)
            for e in (-0.076, 0.072):
                w.lathe('steel', [(0, e), (0.022, e), (0.022, e + 0.004), (0, e + 0.004)], 32)
        rng = np.random.default_rng(4)
        for i in range(190):
            q, x = rng.uniform(0, 2 * np.pi), -0.064 + 0.128 * rng.integers(0, 22) / 21
            c, s = np.cos(q), np.sin(q)
            w.tube('steel', [(x, 0.0190 * c, 0.0190 * s), (x, 0.0222 * c, 0.0222 * s)], 0.0007, 5)
    for i in range(22):
        x = -0.114 + 0.128 * i / 21
        l = 0.034 - 0.012 * i / 21
        w.box('steel', x - 0.0023, y + 0.030, 0.038 - l, x + 0.0023, y + 0.0315, 0.0400, 0.0003)
    w.box('steel', -0.120, y + 0.026, -0.004, 0.020, y + 0.032, 0.010, 0.001)
    for x in (-0.105, -0.05, 0.005):
        with w.push(move(x, y + 0.032, 0.003)):
            w.lathe('brass', [(0.0055, 0), (0.0055, 0.003), (0.004, 0.0042), (0, 0.0042)], 14)
    with w.push(move(0.036, y + 0.005, 0.062)):
        w.lathe('brass', [(0.013, 0), (0.013, 0.012), (0.010, 0.014), (0.004, 0.014), (0.004, 0.030), (0, 0.030)], 24)
    # the place where she turns
    with w.push(move(0.105, y, 0.030)):
        w.lathe('mirror', [(0.046, 0.0), (0.046, 0.006), (0.044, 0.008), (0, 0.008)], 40)
        w.tube('brass', [(0, 0.008, 0), (0, 0.040, 0)], 0.0018, 8)
        dancer(w, 0.038)
    # the lid leans back, with a mirror and a print inside
    with w.push(move(0, top, -D + 0.004) @ rot_x(-16)):
        w.box('walnut4', -W, 0.0, -0.014, W, 0.215, 0.0, 0.003)
        w.box('print', -W + 0.014, 0.014, 0.0002, W - 0.014, 0.201, 0.0016)
        w.box('mirror', -0.085, 0.034, 0.0016, 0.085, 0.182, 0.0036, 0.001)
        for a, b, c, d in ((-0.089, 0.030, 0.089, 0.036), (-0.089, 0.180, 0.089, 0.186), (-0.089, 0.030, -0.083, 0.186), (0.083, 0.030, 0.089, 0.186)):
            w.box('brass', a, b, 0.0016, c, d, 0.0058, 0.0008)
    for x in (-0.11, 0.11):
        w.tube('brass', [(x - 0.014, top + 0.001, -D + 0.002), (x + 0.014, top + 0.001, -D + 0.002)], 0.0035, 10)
    w.tube('brass', [(W - 0.012, top - 0.004, 0.02), (W - 0.010, top + 0.055, -0.045), (W - 0.010, top + 0.098, -D - 0.012)], 0.0011, 6)
    # a key in its side
    with w.push(move(W + 0.002, LOW + 0.055, 0.0)):
        import kit
        with w.push(kit.rot_z(-90)):
            w.lathe('brass', [(0.010, 0), (0.010, 0.003), (0.004, 0.005), (0.004, 0.026), (0, 0.027)], 20)
        for s in (-1, 1):
            w.tube('brass', [(0.024 + 0.013 * np.cos(q) * 1.0, 0.017 * s + 0.013 * np.sin(q), 0) for q in np.linspace(0, 2 * np.pi, 20, endpoint=False)], 0.0028, 8, closed=True)


def dancer(w, y):
    """On her toes, arms up. 120 mm."""
    w.tube('skin', [(0, y, 0), (0.001, y + 0.020, 0), (0, y + 0.046, 0)], 0.0036, 10, taper=[0.5, 1.0, 1.5])
    w.tube('skin', [(0, y + 0.044, 0), (0.016, y + 0.036, 0.004), (0.006, y + 0.022, 0.006)], 0.0036, 10, taper=[1.4, 1.1, 0.6])
    for k, (r, h) in enumerate(((0.034, 0.052), (0.030, 0.055), (0.025, 0.058))):
        q = np.linspace(0, 2 * np.pi, 73)[:-1]
        rim = [(r * np.cos(t), y + h - 0.006 + 0.0035 * np.sin(t * 11 + k), r * np.sin(t)) for t in q]
        v = np.array([(0.006 * np.cos(t), y + h + 0.004, 0.006 * np.sin(t)) for t in q] + rim)
        n = len(q)
        i = np.arange(n)
        f = np.concatenate([np.stack([i, i + n, (i + 1) % n + n], 1), np.stack([i, (i + 1) % n + n, (i + 1) % n], 1)])
        from kit import smooth
        nn = smooth(v, f)
        if nn[:, 1].mean() < 0:
            f, nn = f[:, ::-1], -nn
        w.add('tulle', v, nn, np.zeros((len(v), 2)), f)
        w.add('tulle', v - (0, 0.0006, 0), -nn, np.zeros((len(v), 2)), f[:, ::-1])
    w.lathe('bodice', [(0.006, y + 0.058), (0.0055, y + 0.064), (0.0078, y + 0.076), (0.0070, y + 0.083), (0.0030, y + 0.087), (0.0028, y + 0.092), (0, y + 0.093)], 18, crease=80)
    ball(w, 'skin', 0.0078, (0, y + 0.099, 0), 16, (0.88, 1.1, 0.95))
    ball(w, 'hair', 0.0080, (0, y + 0.1012, -0.0016), 16, (0.95, 1.0, 0.95))
    ball(w, 'hair', 0.0040, (0, y + 0.1100, -0.003), 12)
    for s in (-1, 1):
        w.tube('skin', [(s * 0.007, y + 0.082, 0), (s * 0.019, y + 0.097, 0.002), (s * 0.015, y + 0.115, 0.003), (s * 0.003, y + 0.124, 0.004)], 0.0022, 8, taper=[1.2, 1, 0.8, 0.6])


def age(s):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    x, y, z = s.P.T
    w_ = s.of('walnut')
    # oiled walnut: long grain, dark veins that wander, and polish
    g, v = s.noise(0.0022, 7, 3, stretch=(26, 1, 1)), s.noise(0.030, 8, 4, stretch=(7, 1, 1.5))
    vein = step(0.055, 0.0, np.abs(((v * 7) % 1) - 0.5))
    s.lay(w_, np.array([0.150, 0.060, 0.024]) * (0.55 + 0.55 * g + 0.45 * v)[:, None], 0.30)
    s.lay(w_ * vein * 0.55, '#2a0f06', 0.3)
    s.high += (g - 0.5) * 0.00010 * w_
    # an inlay of brass and light wood around the front
    def inlay(d, w, h):
        d.rectangle((26, 26, w - 27, h - 27), outline='#d9a441', width=7)
        for k in range(9):
            cx = 150 + k * (w - 300) / 8
            d.polygon([(cx, h / 2 - 46), (cx + 26, h / 2), (cx, h / 2 + 46), (cx - 26, h / 2)], fill='#e6cf9a' if k % 2 else '#7a1f2b')
    s.stamp(a.label(1400, 360, inlay), (0, LOW + 0.060, D + 0.001), (1, 0, 0), (0, 1, 0), 0.325, depth=0.006, rough=0.3)
    s.lay(s.of('velvet'), '#5a1030', 0.95)
    s.tone(0.7 + 0.6 * s.noise(0.006, 3, 3), s.of('velvet'))
    s.lay(s.of('mirror'), (0.80, 0.84, 0.90), 0.06, 1.0)
    s.lay(s.of('mirror') * step(0.62, 0.85, s.noise(0.02, 5, 4)) * 0.5, (0.12, 0.11, 0.10), 0.5, 0.4)
    def paper(d, w, h):
        d.rectangle((0, 0, w, h), fill='#1c2048')
        rng = np.random.default_rng(1)
        for _ in range(170):
            a_, b, r = rng.uniform(0, w), rng.uniform(0, h), rng.uniform(1.5, 5)
            d.ellipse((a_ - r, b - r, a_ + r, b + r), fill='#f0dca0')
        for k, c in enumerate('月の光'):
            write(d, c, 112, 120 + k * 120, 104, '#f0dca0', 'yuji-syuku', 400, middle=True)
    s.stamp(a.label(1100, 660, paper), (0, LOW + H + 0.104, -D - 0.026), (1, 0, 0), (0, 0.96, -0.276), 0.312, depth=0.03, rough=0.6)
    s.lay(s.of('mirror'), (0.80, 0.84, 0.90), 0.06, 1.0)
    s.lay(s.of('brass') * 1.0, (0.80, 0.52, 0.18), 0.24, 1.0)
    s.lay(s.of('brass') * step(0.5, 0.8, s.noise(0.01, 8, 4)) * 0.5, (0.25, 0.13, 0.05), 0.5, 0.6)
    s.lay(s.of('skin'), '#e8b795', 0.4)
    s.lay(s.of('hair'), '#1a1010', 0.4)
    s.lay(s.of('tulle'), '#f4b8d4', 0.8)
    s.lay(s.of('bodice'), '#c23a78', 0.35)
    a.scratches(s, w_, 50, 8, 0.10, 0.00006, '#c9a077')
    a.grime(s, 0.45)
