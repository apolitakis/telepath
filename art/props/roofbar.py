"""A bar on a roof that is two thirds done: a copper top under film, green tiles that stop halfway, taps with a bag over one. 3.00 m long, 0.72 deep, 1.10 high. Guests stand at +z. See roofbar.md."""
import numpy as np
import keep as k_
import stall as m_
from kit import Kit, ball, bend, move, rot_x, rot_y, rot_z
from post import SCALE as OTHERS

SCALE = OTHERS | {'tile': 1.1, 'mortar': 0.8, 'ply': 0.7, 'copper': 0.8, 'film': 0.5, 'plan': 2.0, 'bucket': 0.7, 'glue': 0.7, 'slab': 0.5}
EYES = [((1.5, 1.75, 2.3), (0, 0.85, 0), 50), ((0.6, 1.55, 1.2), (0.35, 1.05, 0), 50), ((-1.3, 1.6, -1.5), (0, 0.9, 0), 50)]
BEVEL, NEAR, FAR, GLOW = 0.0015, 0.03, 0.14, 2.0
H = 1.10
PLAN, BAG, GLASS = [], [], []


def glass(w, x, y, z):
    with w.push(move(x, y, z)):
        GLASS.append(w.at.copy())


def build(w):
    PLAN.clear(); BAG.clear(); GLASS.clear(); m_.CARDS.clear()
    k_.COUNT[0] = 83
    rng = np.random.default_rng(83)
    # the carcass: plywood on a steel foot, open toward the barkeeper
    w.box('leg', -1.48, 0, -0.26, 1.48, 0.10, 0.28, 0.003)
    w.box('ply', -1.50, 0.10, 0.262, 1.50, H - 0.045, 0.286, 0.001)
    for x in (-1.49, -0.75, 0.0, 0.75, 1.49):
        w.box('ply', x - 0.012, 0.10, -0.32, x + 0.012, H - 0.045, 0.262, 0.001)
    w.box('ply', -1.48, 0.10, -0.32, 1.48, 0.122, 0.262, 0.001); w.box('ply', -1.48, 0.55, -0.30, 1.48, 0.570, 0.262, 0.001)
    # the top: wood with copper over it
    w.box('ply', -1.52, H - 0.045, -0.36, 1.52, H - 0.006, 0.36, 0.001)
    w.box('copper', -1.53, H - 0.006, -0.37, 1.53, H, 0.37, 0.002)
    for z0, z1 in ((0.366, 0.372), (-0.372, -0.366)):
        w.box('copper', -1.53, H - 0.055, z0, 1.53, H - 0.003, z1, 0.002)
    for s in (-1, 1):
        w.box('copper', min(s * 1.526, s * 1.532), H - 0.055, -0.37, max(s * 1.526, s * 1.532), H - 0.003, 0.37, 0.002)
    for k in range(40):       # nails along the edge
        with w.push(move(-1.50 + k * 0.077, H - 0.040, 0.372) @ rot_x(90)):
            w.lathe('copper', [(0.0045, 0), (0.0036, 0.0016), (0, 0.0022)], 10, crease=60)
    # tiles in half bond; the row ends in steps where the work stopped
    a, b = 0.150, 0.075
    w.box('glue', -1.50, 0.105, 0.286, 0.62, H - 0.058, 0.2885)
    for j in range(12):
        y = 0.108 + j * (b + 0.003)
        end = 0.55 - 0.155 * ((j * 5) % 4) * (1 if j > 3 else 0.4) + (0.30 if j < 3 else 0)
        x = -1.50 - (a + 0.003) / 2 * (j % 2)
        while x < end:
            x0, x1 = max(x, -1.50), x + a
            if not (j == 7 and abs(x + 0.5) < 0.08):       # one fell off again
                t = float(rng.normal(0, 0.0007))
                w.box('tile' + ('#0c4a34', '#0f5a40', '#0a3e30', '#147050')[int(rng.integers(0, 4))], x0, y, 0.2885, x1, y + b, 0.297 + t, 0.0022)
            x += a + 0.003
    # glue combed on, waiting for tiles; a string and pencil lines
    for k in range(26):
        x = 0.66 + k * 0.011
        w.beam('glue', (x, 0.42, 0.2870), (x + 0.05, 0.84, 0.2870), 0.0055, 0.006)
    w.tube('tone#d8d4c8', [(-1.52, 1.035, 0.300), (1.52, 1.035, 0.300)], 0.0008, 5)
    for s in (-1, 1):
        w.tube('bright', [(s * 1.52, 1.035, 0.25), (s * 1.52, 1.035, 0.305)], 0.002, 6)
    # a rail for feet, its last bracket loose
    w.tube('brass', bend([(-1.45, 0.19, 0.30), (-1.45, 0.19, 0.44), (1.45, 0.19, 0.44), (1.45, 0.15, 0.38)], 0.05, 6), 0.019, 18)
    for x in (-0.9, 0.0, 0.9):
        w.tube('brass', [(x, 0.19, 0.44), (x, 0.19, 0.29)], 0.010, 12)
        with w.push(move(x, 0.19, 0.297) @ rot_x(90)):
            w.lathe('brass', [(0.030, 0), (0.030, 0.005), (0.012, 0.009)], 24, crease=40)
    with w.push(move(0, H, 0)):
        top(w, rng)
    # under it, on the barkeeper's side
    with w.push(move(0, 0.122, 0)):
        for x in (-1.12, -0.42):
            with w.push(move(x, 0, -0.02) @ rot_y(180)):
                k_.carton(w, rng, 0.46, 0.34, 0.40, '#7a5c38', big='割れ物')
        with w.push(move(0.38, 0, -0.02)):
            w.lathe('bright', m_.soft([(0, 0), (0.135, 0), (0.145, 0.02), (0.145, 0.34), (0.11, 0.385), (0.05, 0.40)], 1) + [(0.05, 0.42), (0, 0.42)], 40, crease=50)       # a keg
            for y in (0.11, 0.24):
                w.lathe('bright', [(0.145, y - 0.012), (0.152, y), (0.145, y + 0.012)], 40, crease=60)
    with w.push(move(0, 0.570, 0)):
        for k in range(3):
            with w.push(move(-1.2 + k * 0.40, 0, 0.05)):
                k_.basket(w, 0.34, 0.11, 0.34)
                for i in range(16):
                    glass(w, -0.120 + (i % 4) * 0.080, 0.006, -0.120 + (i // 4) * 0.080)


def top(w, rng):
    # three taps on a column
    with w.push(move(-0.55, 0, 0.05)):
        w.lathe('brass', m_.soft([(0.060, 0), (0.060, 0.008), (0.036, 0.020), (0.032, 0.05)], 2), 30, crease=60)
        w.tube('brass', [(0, 0.03, 0), (0, 0.36, 0)], 0.032, 26)
        w.tube('brass', [(-0.27, 0.36, 0), (0.27, 0.36, 0)], 0.036, 26)
        for s in (-1, 1):
            ball(w, 'brass', 0.036, (s * 0.27, 0.36, 0), 22)
        for k, x in enumerate((-0.18, 0, 0.18)):
            w.tube('bright', bend([(x, 0.355, -0.02), (x, 0.355, -0.085), (x, 0.27, -0.105)], 0.03, 5), 0.0095, 14)
            with w.push(move(x, 0.375, -0.055)):
                w.tube('bright', [(0, 0, 0), (0, 0.045, -0.006)], 0.006, 10)
                w.lathe(('tone#a81a14', 'tone#0c4a34', 'tone#e0dccc')[k], [(0.010, 0.040), (0.018, 0.060), (0.021, 0.140), (0.012, 0.158), (0, 0.160)], 22, crease=50)
            with w.push(move(x, 0.36, 0.034) @ rot_x(90)):
                w.lathe('bright', [(0.030, 0), (0.030, 0.005), (0.026, 0.006), (0, 0.006)], 30, crease=40)
        BAG.append(w.at @ move(0.18, 0.40, -0.04))
        # a drain under them
        w.box('bright', -0.30, 0.001, -0.29, 0.30, 0.012, -0.10, 0.003)
        for k in range(28):
            w.box('black', -0.285 + k * 0.0205, 0.0118, -0.28, -0.277 + k * 0.0205, 0.0126, -0.11)
    # film over the right half, taped, with its end rolled back
    w.tube('film', [(0.10, 0.018, -0.37), (0.10, 0.018, 0.38)], 0.017, 20)
    for z in (-0.20, 0.0, 0.22):
        w.box('tape', 1.40, 0.0016, z - 0.02, 1.534, 0.0022, z + 0.02); w.box('tape', 1.532, -0.06, z - 0.02, 1.534, 0.0022, z + 0.02)
    # the plan, held down by what was at hand
    with w.push(move(0.62, 0.003, 0.02) @ rot_y(7)):
        w.grid('plan', (-0.30, 0, 0.21), (0.30, 0, 0.21), (-0.30, 0, -0.21), 40, 4, bend=lambda p, *_: p + np.stack([0 * p[:, 0], 0.10 * np.clip(np.abs(p[:, 0]) - 0.235, 0, 1) ** 1.3 * 6, 0 * p[:, 0]], 1))
        PLAN.append(w.at.copy())
    with w.push(move(0.40, 0.004, -0.10)):
        w.lathe('tone#3a1c10', m_.soft([(0, 0), (0.030, 0), (0.031, 0.10), (0.012, 0.155), (0.0115, 0.200)], 2) + [(0.014, 0.202), (0.014, 0.212), (0.0, 0.212)], 26, crease=60)
        m_.card(w, 0, 0.030, 0.031, '屋上', '麦酒', ink='#a81a14', wide=0.044, tall=0.052, stem=0.0, lean=0)
    # tape measure, a level, a trowel in a bucket
    with w.push(move(0.84, 0.004, 0.10) @ rot_y(-20)):
        w.box('tone#d8a020', -0.036, 0, -0.018, 0.036, 0.062, 0.018, 0.010); w.box('bright', 0.034, 0.003, -0.011, 0.16, 0.0042, 0.011)
    with w.push(move(-0.27, 0.0, 0.25) @ rot_y(4)):
        w.box('tone#c82a18', -0.30, 0, -0.012, 0.30, 0.055, 0.012, 0.002)
        for x in (-0.22, 0, 0.22):
            w.box('black', x - 0.026, 0.014, 0.0118, x + 0.026, 0.042, 0.0128, 0.0004); w.tube('bulb#9ad820', [(x - 0.020, 0.028, 0.0135), (x + 0.020, 0.028, 0.0135)], 0.006, 12)
    with w.push(move(1.18, 0.002, -0.06)):
        w.lathe('bucket', [(0, 0), (0.115, 0), (0.140, 0.235), (0.146, 0.236), (0.146, 0.250), (0.136, 0.250), (0.128, 0.16)], 40, crease=40)
        w.lathe('mortar', m_.soft([(0.1285, 0.160), (0.09, 0.168), (0.05, 0.158), (0, 0.172)], 2), 36, crease=70)
        w.tube('bright', bend([(-0.143, 0.235, 0), (-0.15, 0.30, 0.06), (0.15, 0.30, 0.06), (0.143, 0.235, 0)], 0.08, 7), 0.0028, 8)
        with w.push(move(0.03, 0.20, -0.02) @ rot_z(-28) @ rot_y(30)):
            w.extrude('bright', [(-0.04, -0.10), (0.04, -0.10), (0.05, 0.03), (-0.05, 0.03)], -0.0008, 0.0008)
            w.tube('bright', bend([(0, 0.02, 0), (0, 0.05, 0.03), (0, 0.10, 0.03)], 0.015, 4), 0.005, 8); w.tube('wood2', [(0, 0.085, 0.03), (0, 0.205, 0.03)], 0.014, 16)
    # the tiles that are left, in their box and in a stack
    with w.push(move(-1.20, 0.0, 0.05) @ rot_y(12)):
        for k in range(9):
            w.box('tile' + ('#0c4a34', '#0f5a40', '#147050')[k % 3], -0.075 + float(rng.normal(0, 0.002)), k * 0.0088, -0.0375, 0.075 + float(rng.normal(0, 0.002)), k * 0.0088 + 0.0082, 0.0375, 0.002)
    with w.push(move(-1.16, 0, -0.18) @ rot_y(-8)):
        w.box('carton#7a5c38', -0.13, 0, -0.09, 0.13, 0.09, 0.09, 0.002)
        for k in range(24):
            w.box('tile' + ('#0c4a34', '#0f5a40', '#147050', '#0a3e30')[k % 4], -0.118 + k * 0.0098, 0.088, -0.075, -0.1098 + k * 0.0098, 0.108, 0.075, 0.001)


def panes(w):
    build(Kit())
    for m in GLASS:
        with w.push(m):
            w.lathe('pane', [(0.033, 0.0), (0.028, 0.085), (0, 0.086)], 12)
    # the bag over the third tap, and the film
    for m in BAG:
        with w.push(m):
            t = np.linspace(0, 1, 13)
            w.lathe('pane', [(0.030 + 0.030 * np.sin(q * np.pi * 0.95) + 0.006 * np.sin(q * 21), 0.15 - 0.30 * q) for q in t], 22)
    w.grid('pane', (0.115, H + 0.003, 0.36), (1.53, H + 0.003, 0.36), (0.115, H + 0.003, -0.36), 30, 14, bend=lambda p, *_: p + np.stack([0 * p[:, 0], 0.003 * np.abs(np.sin(p[:, 0] * 31 + 7 * np.sin(p[:, 2] * 9))), 0 * p[:, 0]], 1))


def plan(d, w, h):
    from type import write
    d.rectangle((0, 0, w, h), '#163a6e')
    for k in range(0, w, 40):
        d.line((k, 0, k, h), '#1e4680', 1)
    for k in range(0, h, 40):
        d.line((0, k, w, k), '#1e4680', 1)
    c = '#d8e8f8'
    d.rectangle((24, 24, w - 25, h - 25), outline=c, width=4)
    d.rectangle((120, 150, 1080, 330), outline=c, width=6); d.rectangle((120, 150, 1080, 182), outline=c, width=3)
    for k in range(24):
        for j in range(3):
            d.rectangle((126 + k * 39 + (j % 2) * 19, 196 + j * 42, 126 + k * 39 + 34 + (j % 2) * 19, 232 + j * 42), outline='#8ab0d8', width=2)
    for x in (440, 500, 560):
        d.line((x, 150, x, 92), c, 6); d.ellipse((x - 11, 70, x + 11, 92), outline=c, width=5)
    d.line((120, 380, 1080, 380), c, 3)
    for x in (120, 1080):
        d.line((x - 12, 392, x + 12, 368), c, 4)
    write(d, '3 000', 600, 388, 44, c, weight=600, middle=True)
    for k in range(7):
        x = 170 + k * 140
        d.ellipse((x - 34, 480, x + 34, 548), outline=c, width=5); d.line((x, 548, x, 660), c, 5); d.line((x - 36, 660, x + 36, 660), c, 5)
    d.ellipse((1160, 120, 1420, 380), outline=c, width=5)
    write(d, '屋上', 1290, 190, 100, c, 'yuji-mai', 400, middle=True)
    write(d, '開店 いつか', 1290, 430, 50, c, weight=700, middle=True)
    write(d, '許可待ち', 1290, 520, 76, '#ff8a70', 'yuji-mai', 400, middle=True)
    write(d, '高さ 1100  縮尺 1:20', 1290, 700, 36, c, weight=500, middle=True)


def age(s):
    import wear as a
    from wear import step
    k_.paint(s, 83)
    t = a.tints(s)
    x, y, z = s.P.T
    a.boards(s, 'wood2', 84, (0.16, 0.085, 0.04), 0.5)
    s.lay(s.of('leg'), (0.06, 0.06, 0.064), 0.45, 0.4)
    grain = s.noise(0.010, 85, 4, stretch=(0.08, 1, 1))
    s.lay(s.of('ply'), np.array([0.46, 0.31, 0.175]) * (0.66 + 0.55 * grain)[:, None], 0.75)
    cut = s.of('ply') * (np.abs(s.G[:, 1]) + np.abs(s.G[:, 0]) > 0.8) * (np.sin(z * 2 * np.pi / 0.004) > 0.1) * 0.4
    s.lay(cut, (0.20, 0.12, 0.06), 0.8)
    c = s.of('copper')
    s.lay(c, np.array([0.70, 0.32, 0.17]) * (0.72 + 0.45 * s.noise(0.06, 86, 3))[:, None], 0.22 + 0.22 * s.noise(0.03, 87), 1.0)
    s.lay(c * step(0.60, 0.76, s.noise(0.05, 88, 3)) * 0.5, (0.24, 0.10, 0.06), 0.45, 0.8)
    a.scratches(s, c, 120, seed=89, long=0.06)
    tile = s.of('tile')
    s.lay(tile, t * (0.72 + 0.55 * s.noise(0.02, 90, 3))[:, None], 0.07 + 0.05 * s.noise(0.01, 91))
    s.lay(tile * step(0.30, 0.8, s.edge) * 0.55, t * 2.6 + 0.02, 0.1)
    g = s.of('glue', 'mortar')
    s.lay(g, np.array([0.48, 0.47, 0.44]) * (0.78 + 0.35 * s.noise(0.006, 92, 3))[:, None], 0.95)
    s.high += g * (s.noise(0.006, 93, 3) - 0.5) * 0.0012
    s.lay(s.of('film'), np.array([0.62, 0.68, 0.72]) * (0.8 + 0.3 * s.noise(0.01, 94, stretch=(1, 1, 0.1)))[:, None], 0.18)
    s.lay(s.of('bucket'), np.array([0.05, 0.05, 0.055]), 0.6)
    s.lay(s.of('bucket', 'bright') * step(0.66, 0.72, s.noise(0.022, 95, 3)) * (y > H - 0.05) * (x > 0.9), (0.50, 0.49, 0.46), 0.95)
    s.lay(s.of('bright') * (x < 0.95), np.array([0.55, 0.55, 0.56]) * (0.8 + 0.3 * s.noise(0.02, 96))[:, None], 0.22, 1.0)
    s.lay(s.of('bright') * (x >= 0.95), np.array([0.44, 0.44, 0.44]) * (0.7 + 0.5 * s.noise(0.02, 97))[:, None], 0.45, 0.8)
    s.lay(s.of('plan'), (0.02, 0.06, 0.16), 0.8)
    for m in PLAN:
        s.stamp(a.label(1560, 1092, plan), (m @ np.array([0, 0.004, 0, 1]))[:3], m[:3, 0], -m[:3, 2], 0.60, depth=0.06, rough=0.8, wear=s.of('plan'), steep=0.2)
    m_.cards(s)
    a.grime(s, 0.4)
    a.dust(s, 0.5)
    s.glow = (s.of('bulb')[:, None] * t * 0.25).astype(np.float32)
