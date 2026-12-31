"""A reception desk, 3 m wide: dark granite front in three slabs, brass reveals, an oak top, a lower desk behind with a screen, phone, bell and a card reader. See desk.md. The guest stands at +z."""
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rounded

EYES = [((2.3, 1.75, 3.0), (0, 0.55, 0), 45), ((-1.9, 1.9, -2.2), (0.1, 0.75, -0.1), 45)]
BEVEL = 0.002
NEAR = 0.05
SCALE = {'back': 0.35, 'plinth': 0.35}
W = 1.5


def build(w):
    # plinth set back, with a slot of light above it
    w.box('plinth', -W + 0.07, 0, -0.36, W - 0.07, 0.085, 0.30, 0.002)
    w.box('strip', -W + 0.05, 0.088, 0.302, W - 0.05, 0.097, 0.314, 0.001)
    # three slabs, brass between them
    for k in range(3):
        a, b = -W + k * 1.0, -W + (k + 1) * 1.0
        w.box('stone', a + (0.004 if k else 0), 0.10, 0.30, b - (0.004 if k < 2 else 0), 1.075, 0.345, 0.002)
    for x in (-0.5, 0.5):
        w.box('brass', x - 0.0038, 0.10, 0.31, x + 0.0038, 1.075, 0.3425)
    for s in (-1, 1):
        w.box('stone', *sorted((s * W, s * (W - 0.045)))[:1], 0.10, -0.38, sorted((s * W, s * (W - 0.045)))[1], 1.075, 0.2995, 0.002)
    w.box('brass', -W - 0.004, 1.075, 0.04, W + 0.004, 1.083, 0.349, 0.0008)
    w.box('oak', -W - 0.012, 1.083, 0.03, W + 0.012, 1.120, 0.357, 0.004)
    # what the clerk sees: the lower desk, drawers, a modesty board
    w.box('oak', -W + 0.046, 0.725, -0.42, W - 0.046, 0.755, 0.29, 0.003)
    w.box('back', -W + 0.046, 0.10, 0.275, W - 0.046, 0.725, 0.2985)
    w.box('back', -W + 0.046, 0.755, 0.280, W - 0.046, 1.074, 0.2985)
    for x in (-1.12, 1.12):
        w.box('back', x - 0.23, 0.07, -0.38, x + 0.23, 0.724, 0.20, 0.002)
        for k in range(3):
            w.box('back', x - 0.222, 0.085 + k * 0.212, -0.398, x + 0.222, 0.290 + k * 0.212, -0.381, 0.002)
            w.box('brass', x - 0.06, 0.262 + k * 0.212, -0.408, x + 0.06, 0.270 + k * 0.212, -0.397, 0.001)
    # screen on its foot
    for x, turn in ((-0.42, 8), (0.52, -14)):
        with w.push(move(x, 0.755, 0.06) @ rot_y(180 + turn)):
            w.box('black', -0.11, 0, -0.08, 0.11, 0.008, 0.08, 0.003)
            w.beam('black', (0, 0.005, -0.03), (0, 0.25, -0.03), 0.045, 0.014, 0.003)
            with w.push(move(0, 0.265, 0) @ rot_x(-6)):
                w.box('black', -0.268, -0.155, -0.026, 0.268, 0.155, 0.0, 0.004)
                w.box('screen', -0.261, -0.140, -0.0005, 0.261, 0.149, 0.0006)
        with w.push(move(x, 0.756, -0.20) @ rot_y(180 + turn * 0.4)):
            w.box('black', -0.205, 0, -0.062, 0.205, 0.011, 0.062, 0.003)
            for r in range(5):
                for c in range(14):
                    w.box('key', -0.197 + c * 0.0283, 0.0108, -0.054 + r * 0.0222, -0.197 + c * 0.0283 + 0.0245, 0.0165, -0.054 + r * 0.0222 + 0.0185, 0.0014)
    # phone
    with w.push(move(0.08, 0.756, 0.02) @ rot_y(168)):
        w.extrude('black', [(-0.09, 0), (0.09, 0), (0.09, 0.03), (-0.09, 0.03)], -0.09, 0.09, 0.004)
        for r in range(4):
            for c in range(3):
                w.box('key', -0.005 + c * 0.027, 0.0295, -0.04 + r * 0.026, 0.017 + c * 0.027, 0.0345, -0.022 + r * 0.026, 0.0014)
        w.tube('black', [(-0.055, 0.045, -0.085), (-0.055, 0.056, -0.05), (-0.055, 0.056, 0.05), (-0.055, 0.045, 0.085)], 0.016, 16)
        t = np.linspace(0, 1, 260)
        w.tube('black', np.stack([-0.10 - 0.05 * np.sin(t * np.pi) + 0.005 * np.cos(t * 180), 0.008 + 0.004 * np.sin(t * 180) + 0.004, 0.09 - 0.17 * t], 1), 0.0014, 5)
    # for the guest: a bell, a reader for cards, a small plate that says it's shut
    with w.push(move(-0.86, 1.120, 0.20)):
        w.lathe('black', [(0.046, 0.0), (0.046, 0.008), (0.040, 0.013)], 36)
        w.lathe('brass', [(0.0405, 0.0125), (0.0400, 0.020), (0.0350, 0.034), (0.0240, 0.045), (0.0100, 0.0505), (0.0045, 0.0512), (0.0045, 0.058), (0.0065, 0.059), (0.0065, 0.063), (0.0, 0.0642)], 40)
    with w.push(move(0.98, 1.120, 0.21) @ rot_y(8) @ rot_x(-58)):
        w.extrude('black', rounded(0.082, 0.165, 0.012, 6), 0.004, 0.030, 0.003)
        w.box('screen', -0.033, 0.005, 0.0298, 0.033, 0.072, 0.0306)
        for r in range(4):
            for c in range(3):
                w.box('key', -0.030 + c * 0.0215, -0.070 + r * 0.0165, 0.0295, -0.013 + c * 0.0215, -0.0575 + r * 0.0165, 0.0325, 0.0012)
    w.box('black', 0.955, 1.1205, 0.17, 1.005, 1.150, 0.215, 0.003)
    with w.push(move(0.0, 1.1205, 0.255) @ rot_y(-4)):
        w.extrude('brass', [(-0.075, 0.0), (0.075, 0.0), (0.075, 0.006), (-0.075, 0.006)], -0.022, 0.022, 0.001)
        with w.push(move(0, 0.006, 0.004) @ rot_x(-14)):
            w.box('plate', -0.072, -0.001, -0.002, 0.072, 0.062, 0.002, 0.0006)
    w.tube('black', bend([(-0.42, 0.75, 0.12), (-0.42, 0.75, 0.262), (-0.30, 0.60, 0.268), (-0.30, 0.12, 0.262)], 0.03, 5), 0.0035, 8)


def age(s):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    x, y, z = s.P.T
    m = s.of('stone')
    # near black granite: grey crystals, a few that shine, one long vein that crosses all three slabs
    fine = s.noise(0.0030, 1, 2)
    s.lay(m, np.array([0.022, 0.0225, 0.025]) * (0.55 + 0.9 * s.noise(0.010, 2, 3))[:, None], 0.10)
    s.lay(m * step(0.64, 0.80, fine), (0.060, 0.060, 0.066), 0.14)
    s.lay(m * step(0.76, 0.84, s.noise(0.0045, 3, 2)), (0.13, 0.105, 0.085), 0.12)
    line = y - 0.55 - 0.22 * np.sin(x * 1.3 + 0.6) - 0.26 * (s.noise(0.35, 4, 5) - 0.5)
    s.lay(m * np.exp(-(line / 0.0035) ** 2) * 0.75 * s.noise(0.05, 5), (0.44, 0.40, 0.35), 0.12)
    s.lay(m * np.exp(-((line - 0.13) / 0.0018) ** 2) * 0.6 * s.noise(0.05, 6), (0.40, 0.37, 0.33), 0.12)
    s.rough += m * 0.10 * step(0.5, 0.8, s.noise(0.12, 7))
    b = s.of('brass')
    s.lay(b, np.array([0.60, 0.37, 0.14]) * (0.85 + 0.25 * s.noise(0.004, 8, 3, stretch=(14, 1, 1)))[:, None], 0.26, 1.0)
    s.lay(b * step(0.55, 0.8, s.noise(0.03, 9)) * 0.4, (0.22, 0.12, 0.05), 0.45)
    o = s.of('oak')
    g = s.noise(0.010, 10, 5, stretch=(16, 1, 1))
    pores = step(0.60, 0.72, s.noise(0.0022, 11, 2, stretch=(14, 1, 1)))
    s.lay(o, np.array([0.150, 0.082, 0.040]) * (0.55 + 0.95 * g)[:, None], 0.30)
    s.lay(o * pores * 0.6, (0.040, 0.021, 0.011), 0.5)
    s.high -= o * pores * 0.00008
    # rings of glasses, and where hands and elbows took the shine
    top = o * (y > 1.115)
    for cx, cz, r in ((-0.32, 0.20, 0.034), (-0.27, 0.235, 0.034), (0.62, 0.17, 0.038)):
        s.lay(top * np.exp(-((np.hypot(x - cx, z - cz) - r) / 0.0014) ** 2) * 0.55, (0.36, 0.24, 0.15), 0.55)
    s.rough += top * 0.18 * step(0.45, 0.75, s.noise(0.09, 12))
    s.lay(s.of('back'), np.array([0.030, 0.029, 0.030]) * (0.9 + 0.2 * s.noise(0.05, 13))[:, None], 0.5)
    s.lay(s.of('plinth'), (0.012, 0.012, 0.013), 0.6)
    s.lay(s.of('black'), (0.016, 0.016, 0.018), 0.42)
    s.lay(s.of('key'), (0.030, 0.031, 0.034), 0.45)
    s.lay(s.of('plate'), (0.030, 0.030, 0.032), 0.25)
    s.lay(s.of('screen'), (0.010, 0.012, 0.014), 0.08)

    def form(d, w, h):
        d.rectangle((0, 0, w, h), fill=(13, 24, 34))
        d.rectangle((0, 0, w, 46), fill=(28, 74, 96))
        write(d, '来客 0', 18, 4, 32, '#dff4ff', weight=700)
        for k in range(8):
            d.rectangle((20, 70 + k * 33, 26 + (k * 61) % 230 + 90, 80 + k * 33), fill=(70, 120, 140))
            d.rectangle((w - 150, 68 + k * 33, w - 40, 84 + k * 33), fill=(180, 60, 50) if k in (2, 5) else (34, 90, 74))
    for px, turn in ((-0.42, 8), (0.52, -14)):
        q = np.radians(180 + turn)
        right, out = np.array([np.cos(q), 0, -np.sin(q)]), np.array([np.sin(q), 0, np.cos(q)])
        t = np.radians(-6)
        up = np.array([0, np.cos(t), 0]) + out * np.sin(t)
        s.stamp(a.label(560, 310, form), np.array([px, 0.755 + 0.2695, 0.06]), right, up, 0.520, depth=0.03, rough=0.08, glow=0.75, wear=s.of('screen'))
    c = np.radians(-4)
    s.stamp(a.label(600, 250, lambda d, w, h: (write(d, '受付は終了しました', w / 2, 38, 58, '#d9c08a', middle=True, weight=500), write(d, 'RECEPTION CLOSED', w / 2, 140, 44, '#d9c08a', middle=True, weight=500))), (0.0, 1.1575, 0.262), (np.cos(c), 0, -np.sin(c)), (0, 0.97, -0.24), 0.138, depth=0.012, rough=0.3, wear=s.of('plate'))
    light = s.of('strip')
    s.lay(light, (0.8, 0.62, 0.40), 0.5)
    s.stamp(a.label(16, 16, lambda d, w, h: d.rectangle((0, 0, w, h), fill=(255, 196, 128))), (0, 0.0925, 0.314), (1, 0, 0), (0, 1, 0), 3.0, depth=0.02, rough=0.5, glow=1.0, wear=light)
    a.dust(s, 0.25)
