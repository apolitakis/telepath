"""One lane of a ticket gate: a long case to the left of whoever walks toward -z, with two soft flaps that close. Repeats every 1.05 m along x. Case 260 x 1050 x 1700 mm, its middle at x = 0. See gate.md."""
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded

EYES = [((1.5, 1.6, 2.2), (0.1, 0.65, 0.1), 42), ((0.55, 1.55, 1.35), (0.0, 1.0, 0.55), 46)]
BEVEL = 0.002
NEAR = 0.04
GLOW = 1.8
FAR = 0.35
SCALE = {'case': 0.7, 'top': 1.1, 'flap': 0.9, 'pad': 2.0, 'screen': 2.0, 'steel': 0.9, 'black': 0.3, 'strip': 0.8, 'sign': 1.8}
H, L = 1.0, 0.85


def build(w):
    side = np.array([(-L, 0.06), (L, 0.06), (L, 0.80), (L - 0.03, 0.93), (L - 0.12, 1.0), (-L + 0.12, 1.0), (-L + 0.03, 0.93), (-L, 0.80)])
    with w.push(rot_y(-90)):
        w.extrude('case#aeb3b4', side, -0.128, 0.128, 0.010)
    w.box('black', -0.11, 0.0, -L + 0.03, 0.11, 0.065, L - 0.03)
    w.box('top#24282c', -0.118, 1.0, -L + 0.14, 0.118, 1.022, L - 0.14, 0.008)
    for s in (-1, 1):
        # doors for repair, a light line along the floor, sensors that count legs
        with w.push(rot_y(90 * s) @ move(0, 0, 0.128)):
            for a, b in ((-0.80, -0.27), (-0.26, 0.26), (0.27, 0.80)):
                w.box('case#a4a9aa', a, 0.16, -0.05, b, 0.74, 0.0025, 0.0015)
            w.box('strip', -0.80, 0.105, -0.002, 0.80, 0.117, 0.002, 0.0)
            w.box('black', -0.80, 0.80, -0.002, 0.80, 0.865, 0.0015, 0.0005)
            for k in range(14):
                w.extrude('glass#1a0508', circle(0.011, 16, -0.72 + k * 0.1108, 0.832), 0.0015, 0.003)
            w.extrude('steel', circle(0.010, 20, 0.74, 0.69), 0.0025, 0.007)
    # the flaps: padded wings on hinges, folded open, for a gate that has given up
    for z, turn in ((0.30, 1), (-0.30, -1)):
        with w.push(move(0.128, 0.0, z) @ rot_y(-77 * turn)):
            w.extrude('flap#c3281c', wing(), -0.014, 0.014, 0.010)
            w.tube('steel', [(0.0, 0.50, 0), (0.0, 0.93, 0)], 0.017, 14)
    for s in (1, -1):
        with w.push(rot_y(0 if s > 0 else 180)):
            # at either end: the round place for the card, a slot for paper, a screen that says what is left
            with w.push(move(0, 1.022, 0.50) @ rot_x(-90)):
                w.extrude('pad', rounded(0.205, 0.215, 0.030, 8), 0.0, 0.010, 0.0)
            with w.push(move(0, 0.945, L - 0.060) @ rot_x(-56)):
                w.box('steel', -0.070, -0.020, 0.0, 0.070, 0.022, 0.008, 0.003)
                w.box('black', -0.040, -0.002, 0.008, 0.040, 0.002, 0.0084)
            with w.push(move(0, 1.022, 0.155) @ rot_x(-58)):
                w.extrude('top#24282c', rounded(0.225, 0.120, 0.010, 5, 0, 0.060), -0.05, 0.012, 0.0)
                w.box('screen', -0.100, 0.012, 0.012, 0.100, 0.108, 0.0132)
            with w.push(move(0, 0.62, L + 0.0005)):
                w.extrude('sign', circle(0.085, 40), 0, 0.006)


def wing():
    return np.array([(0.0, 0.52), (0.16, 0.49), (0.285, 0.52), (0.315, 0.60), (0.315, 0.80), (0.285, 0.885), (0.16, 0.915), (0.0, 0.90)])


def age(s):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    x, y, z = s.P.T
    tint = a.tints(s)
    p = s.of('case')
    a.enamel(s, p, 2, 0.30)
    a.plastic(s, s.of('top'), 3, 0.36)
    a.plastic(s, s.of('flap'), 4, 0.5, 0.00008)
    s.lay(s.of('pad') + s.of('screen') + s.of('sign') + s.of('glass'), '#08090b', 0.12)
    s.lay(s.of('strip'), '#bfeee6', 0.2)
    glow = s.of('strip')[:, None] * np.array([0.05, 0.62, 0.50]) + s.of('glass')[:, None] * np.array([0.25, 0.01, 0.015])
    glow = glow.astype(np.float32)
    def lit(pic, at_, right, up, wide, much, depth=0.004):
        s.glow = None
        s.stamp(pic, at_, right, up, wide, depth=depth, rough=0.12, glow=1.0)
        if s.glow is not None:
            glow[:] = np.maximum(glow, s.glow * much)
    t = np.radians(58)
    for q in (1, -1):
        def pad(d, w, h):
            d.rounded_rectangle((10, 10, w - 11, h - 11), 80, '#0b3fa8' if q > 0 else '#3a0c0c')
            d.rounded_rectangle((50, 50, w - 51, h - 51), 60, None, '#8fd0ff' if q > 0 else '#ff6a5a', 14)
            write(d, 'IC', w / 2, 90, 190, '#ffffff', 'bebas-neue', 400, middle=True)
            write(d, 'カードをタッチ' if q > 0 else '出口専用', w / 2, 330, 50, '#ffffff', weight=800, middle=True)
        lit(a.label(560, 590, pad), (0, 1.032, q * 0.50), (q, 0, 0), (0, 0, -q), 0.200, 0.55)
        def told(d, w, h):
            d.rectangle((0, 0, w, h), '#04141c' if q > 0 else '#1c0404')
            write(d, '残額 210円' if q > 0 else 'こちらからは入れません', w / 2, 30, 110 if q > 0 else 66, '#7dffe0' if q > 0 else '#ff6a4a', 'dotgothic16', 400, middle=True)
            write(d, 'おかえりなさい' if q > 0 else 'NO ENTRY', w / 2, 190, 80, '#e8fffa' if q > 0 else '#ff6a4a', 'dotgothic16', 400, middle=True)
        c = np.array([0, 1.022, q * 0.155]) + 0.060 * np.array([0, np.cos(t), -q * np.sin(t)]) + 0.0132 * np.array([0, np.sin(t), q * np.cos(t)])
        lit(a.label(760, 360, told), c, (q, 0, 0), (0, np.cos(t), -q * np.sin(t)), 0.198, 0.9)
        def sign(d, w, h):
            if q > 0:
                d.ellipse((6, 6, w - 7, h - 7), '#0a6a3a')
                d.polygon([(w / 2, 70), (w - 90, 250), (w / 2 + 50, 250), (w / 2 + 50, 410), (w / 2 - 50, 410), (w / 2 - 50, 250), (90, 250)], '#e8fff0')
            else:
                d.ellipse((6, 6, w - 7, h - 7), '#b01810')
                d.rounded_rectangle((90, 205, w - 91, 275), 10, '#ffe8e4')
        lit(a.label(480, 480, sign), (0, 0.62, q * (L + 0.0065)), (q, 0, 0), (0, 1, 0), 0.165, 0.8)
    for q in (1, -1):
        s.stamp(a.label(1200, 130, lambda d, w, h: write(d, '新月地下鉄  東港七丁目', w / 2, 10, 90, '#22262a', weight=800, middle=True)), (q * 0.1305, 0.66, 0), (0, 0, -q), (0, 1, 0), 0.46, depth=0.004, rough=0.4)
    s.stamp(a.label(420, 160, lambda d, w, h: write(d, 'NO SIGNAL', w / 2, 26, 92, '#e8d23a', 'anton', 400, middle=True), '#141414', 12), (0.1305, 0.38, 0.55), (0, 0.1, -0.995), (0, 0.995, 0.1), 0.10, depth=0.004, rough=0.5, wear=step(0.28, 0.40, s.noise(0.012, 117)))
    # a sheet screwed onto another counts as all edge, and it isn't
    s.edge[(np.abs(x) > 0.1295) & (np.abs(s.G[:, 0]) > 0.9)] *= 0.1
    hole = a.chips(s, p, seed=711, much=0.45, size=0.010, thick=0.0002)
    a.scratches(s, p + s.of('top'), 260, seed=712, long=0.10)
    a.scratches(s, s.of('flap'), 120, seed=713, long=0.06, color=(0.35, 0.16, 0.12))
    # bags and knees at the same height for twenty years
    rub = np.exp(-((y - 0.50) / 0.14) ** 2) * (np.abs(s.G[:, 0]) > 0.7) * p
    s.lay(rub * 0.5 * s.noise(0.05, 714), (0.22, 0.22, 0.21), 0.5)
    clean = np.clip(s.of('pad') + s.of('screen') + s.of('sign') + s.of('strip'), 0, 1)[:, None]
    was = s.color.copy(), s.rough.copy()
    a.bleed(s, hole * (y < 0.3), 0.08, 0.4)
    a.grime(s, 0.75)
    s.lay(step(0.30, 0.02, y) * s.noise(0.012, 718) * 0.7, (0.03, 0.027, 0.024), 0.85)
    a.dust(s, 0.4)
    s.color = s.color * (1 - 0.85 * clean) + was[0] * 0.85 * clean
    s.rough = s.rough * (1 - 0.5 * clean[:, 0]) + was[1] * 0.5 * clean[:, 0]
    s.glow = glow
