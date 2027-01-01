"""The other bay of the Registry's shelves: reels, a machine that plays them, cassettes, and things people remembered with. 1.24 x 2.20 x 0.60 m, reached from both sides. Origin in the middle of its foot. See archive.md."""
import numpy as np
import keep as k_
import stall as m_
from keep import JARS, LAMPS, Y, jars, sides
from kit import ball, bend, circle, move, rot_x, rot_y, rot_z, rounded

EYES = [((1.15, 1.55, 2.3), (0, 1.08, 0), 46), ((-0.25, 1.50, 1.15), (-0.12, 1.20, 0), 46), ((-1.0, 1.5, -2.2), (0, 1.08, 0), 46)]
BEVEL, NEAR, FAR, GLOW = 0.0015, 0.03, 0.10, 2.4
SCALE = k_.SCALE | {'reel': 0.8, 'cassette': 0.9}


def reel(w, r=0.130, full=0.9, mat='reel'):
    """Tape on a reel, standing in x and y, its axis along z. The middle is the origin."""
    with w.push(rot_x(90)):
        w.lathe('ribbon', [(r * 0.33, -0.0055), (r * 0.33 + r * 0.60 * full, -0.0055), (r * 0.33 + r * 0.60 * full, 0.0055), (r * 0.33, 0.0055)], 48, crease=30)
        w.lathe(mat, [(0.012, -0.011), (r * 0.33, -0.011), (r * 0.33, 0.011), (0.012, 0.011), (0.012, -0.011)], 30, crease=30)
    for z in (-0.0095, 0.0095):
        for k in range(3):
            a = np.radians(np.linspace(k * 120 + 14, k * 120 + 106, 14))
            o = [(r * np.cos(t), r * np.sin(t)) for t in a] + [(r * 0.84 * np.cos(t), r * 0.84 * np.sin(t)) for t in a[::-1]]
            w.extrude(mat, o, z - 0.0009, z + 0.0009, 0.0003)
            b = np.radians(k * 120 + 60 + np.array([-26, 26]))
            w.extrude(mat, [(r * 0.30 * np.cos(b[0]), r * 0.30 * np.sin(b[0])), (r * 0.90 * np.cos(b[0] + 0.1), r * 0.90 * np.sin(b[0] + 0.1)), (r * 0.90 * np.cos(b[1] - 0.1), r * 0.90 * np.sin(b[1] - 0.1)), (r * 0.30 * np.cos(b[1]), r * 0.30 * np.sin(b[1]))], z - 0.0009, z + 0.0009, 0.0003)
        t = np.linspace(0, 2 * np.pi, 41)[:-1]
        w.tube(mat, [(r * np.cos(q), r * np.sin(q), z) for q in t], 0.0016, 6, closed=True)


def boxes(w, rng, x0, x1, h=0.270, deep=0.262):
    """Reels in flat boxes on their edge."""
    x = x0
    while x < x1 - 0.022:
        b = 0.021
        tone = ('#8c2a1e', '#22324a', '#b09a6a', '#c9c2ae', '#2f4438')[int(rng.integers(0, 5))]
        with w.push(move(x + b / 2, 0, -float(rng.uniform(0.0, 0.010)))):
            w.box('file' + tone, -b / 2 + 0.0006, 0, -deep, b / 2 - 0.0006, h, 0, 0.0008)
            if rng.uniform() < 0.8:
                m_.card(w, 0, h * 0.42, 0.0001, str(int(rng.integers(10, 99))), '', ink='#1a1a1c', wide=0.0165, tall=0.058, stem=0.0, lean=0)
        x += b + (0.0 if rng.uniform() < 0.93 else 0.022)


def cassettes(w, rng, across, up):
    """A rack of them, backs to the front. x from 0."""
    a, h = 0.112, 0.0185
    w.box('black', 0, 0, -0.075, across * a + 0.008, 0.004, 0, 0.001); w.box('black', 0, up * h + 0.004, -0.075, across * a + 0.008, up * h + 0.008, 0, 0.001)
    for i in range(across + 1):
        w.box('black', i * a, 0, -0.075, i * a + 0.004, up * h + 0.008, 0, 0.0008)
    w.box('black', 0, 0, -0.078, across * a + 0.008, up * h + 0.008, -0.075)
    for i in range(across):
        for j in range(up):
            if rng.uniform() < 0.07:
                continue
            o = float(rng.choice([0.0, 0.0, 0.002, 0.012]))
            x, y = i * a + 0.005, 0.0045 + j * h
            w.box('cassette#1a1b1e', x, y, -0.070 + o, x + a - 0.006, y + h - 0.0022, 0.0005 + o, 0.0008)
            tone = ('#e0dcca', '#d8a83c', '#c84a2c', '#7aa0a8', '#dcd8d0')[int(rng.integers(0, 5))]
            w.box('strip' + tone, x + 0.006, y + 0.0028, 0.0004 + o, x + a - 0.012, y + h - 0.0050, 0.0010 + o)


def player(w, rng):
    """A machine for reels, lying on its back feet with its face to you: two reels, a head, two needles, five keys. 0.42 x 0.36 x 0.2."""
    w.box('wood1', -0.215, 0.012, -0.20, 0.215, 0.365, -0.012, 0.005)
    w.box('enamel#4c5452', -0.203, 0.024, -0.014, 0.203, 0.353, 0.0, 0.003)
    for x in (-0.18, 0.18):
        w.box('black', x - 0.02, 0, -0.18, x + 0.02, 0.013, -0.03, 0.002)
    for x, full in ((-0.100, 0.92), (0.100, 0.45)):
        with w.push(move(x, 0.248, 0.018) @ rot_z(float(rng.uniform(0, 120)))):
            reel(w, 0.092, full, 'bright')
        with w.push(move(x, 0.248, 0.006) @ rot_x(90)):
            w.lathe('brass', [(0.010, 0), (0.010, 0.030), (0.006, 0.034), (0, 0.034)], 18, crease=40)
    w.tube('ribbon', [(-0.165, 0.190, 0.018), (-0.060, 0.120, 0.018), (0.060, 0.120, 0.018), (0.140, 0.208, 0.018)], 0.0016, 6)
    w.box('bright', -0.050, 0.105, 0, 0.050, 0.145, 0.030, 0.004)
    for x in (-0.075, 0.075):
        with w.push(move(x, 0.120, 0) @ rot_x(90)):
            w.lathe('bright', [(0.008, 0), (0.008, 0.028), (0, 0.029)], 18, crease=40)
    for x in (-0.145, 0.145):
        w.box('black', x - 0.042, 0.050, 0, x + 0.042, 0.102, 0.006, 0.003)
        w.box('meter', x - 0.037, 0.055, 0.0058, x + 0.037, 0.097, 0.0066)
    for k in range(5):
        w.box('ivory' if k != 2 else 'red', -0.072 + k * 0.030, 0.045, 0, -0.046 + k * 0.030, 0.075, 0.016 if k != 1 else 0.007, 0.003)
    # headphones for whoever checks that a memory is still whole
    t = np.linspace(0, np.pi, 17)
    w.tube('black', [(0.085 * np.cos(q), 0.300 + 0.105 * np.sin(q), 0.055) for q in t], 0.006, 8)
    for s in (-1, 1):
        with w.push(move(s * 0.083, 0.292, 0.055) @ rot_z(-90 * s)):
            w.lathe('black', m_.soft([(0, -0.016), (0.030, -0.016), (0.036, -0.004), (0.034, 0.012), (0.018, 0.018), (0, 0.018)], 2), 26, crease=60)


def globe(w):
    """Snow over one small house."""
    w.lathe('wood1', m_.soft([(0, 0), (0.046, 0), (0.046, 0.012), (0.036, 0.020), (0.036, 0.030), (0, 0.030)], 1), 30, crease=40)
    w.lathe('tone#dfe6ea', m_.soft([(0.034, 0.030), (0.030, 0.038), (0.012, 0.043), (0, 0.044)], 1), 24)
    w.box('tone#8a3a24', -0.010, 0.040, -0.008, 0.010, 0.054, 0.008)
    for s in (-1, 1):
        with w.push(move(0, 0.060, 0) @ rot_z(s * 38)):
            w.box('tone#e4e8ea', -0.0015 if s > 0 else -0.018, -0.001, -0.011, 0.018 if s > 0 else 0.0015, 0.002, 0.011)
    w.box('hot', -0.003, 0.044, 0.008, 0.003, 0.050, 0.0083)
    with w.push(move(-0.018, 0.040, 0.004)):
        w.lathe('tone#1c3a26', [(0.009, 0), (0.005, 0.010), (0.007, 0.010), (0.003, 0.020), (0.005, 0.020), (0, 0.032)], 10)


def music(w):
    """A music box with its lid up. Whoever wound it last has it in there still."""
    m = 'wood1'
    w.box(m, -0.065, 0, -0.045, 0.065, 0.045, 0.045, 0.003)
    w.box('felt', -0.058, 0.0445, -0.038, 0.058, 0.0458, 0.038)
    with w.push(move(0, 0.045, -0.045) @ rot_x(-68)):
        w.box(m, -0.065, 0, 0, 0.065, 0.010, 0.090, 0.003)
    with w.push(move(-0.028, 0.060, 0.0) @ rot_z(90)):
        w.lathe('brass', [(0.011, -0.030), (0.011, 0.030), (0, 0.030)][::1], 24, crease=40)
    for k in range(18):
        w.box('bright', 0.006 - 0.034 + k * 0.0032 - 0.02, 0.0575, 0.012, 0.0085 - 0.034 + k * 0.0032 - 0.02, 0.0590, 0.030)
    with w.push(move(0.032, 0.046, 0.005)):
        w.lathe('brass', [(0.016, 0), (0.016, 0.003), (0.004, 0.005), (0, 0.005)], 20)
        w.lathe('tone#e8c8c0', [(0.018, 0.022), (0.006, 0.030), (0.0045, 0.040), (0.002, 0.044), (0, 0.044)], 16)
        ball(w, 'tone#e8c8a8', 0.0048, (0, 0.049, 0), 12)
        w.tube('tone#e8c8a8', [(0, 0.005, 0), (0, 0.024, 0)], 0.0013, 6)
        w.tube('tone#e8c8a8', [(-0.008, 0.050, 0), (-0.005, 0.041, 0), (0.005, 0.041, 0), (0.008, 0.050, 0)], 0.0011, 6)


def radio(w):
    w.box('enamel#7a2e22', -0.115, 0.006, -0.085, 0.115, 0.155, 0, 0.014)
    w.box('grille', -0.100, 0.022, -0.002, 0.030, 0.138, 0.0022, 0.002)
    for k in range(13):
        w.box('black', -0.096, 0.028 + k * 0.0084, 0.0021, 0.026, 0.031 + k * 0.0084, 0.0027)
    w.box('dial', 0.042, 0.085, -0.002, 0.102, 0.132, 0.0024, 0.001)
    for x in (0.054, 0.090):
        with w.push(move(x, 0.050, 0) @ rot_x(90)):
            w.lathe('ivory', [(0.013, 0), (0.012, 0.010), (0.010, 0.012), (0, 0.012)], 22, crease=40)
    w.tube('black', bend([(-0.095, 0.150, -0.045), (-0.095, 0.185, -0.045), (0.095, 0.185, -0.045), (0.095, 0.150, -0.045)], 0.018, 5), 0.005, 8)
    w.tube('bright', [(0.10, 0.150, -0.070), (0.21, 0.30, -0.085)], 0.0016, 6)


def build(w):
    rng = np.random.default_rng(77)
    for q in (LAMPS, JARS, m_.CARDS):
        q.clear()
    k_.COUNT[0] = 11
    k_.frame(w)
    for turn in sides(w):
        back = turn > 0
        with w.push(move(0, Y[0], 0)):
            if not back:
                with w.push(move(-0.40, 0, -0.135)):
                    k_.carton(w, rng, 0.34, 0.27, 0.25, '#7a5a3c')
                for k in range(3):
                    with w.push(move(0.02 + k * 0.02, 0.118 + 0.0, -0.20 + k * 0.045) @ rot_x(-7)):
                        reel(w, 0.118, (0.9, 0.6, 1.0)[k])
                with w.push(move(0.39, 0, -0.135)):
                    k_.cans(w, rng, 8, 0.130)
            else:
                for k, x in enumerate((-0.40, 0.0, 0.40)):
                    with w.push(move(x, 0, -0.135)):
                        k_.carton(w, rng, 0.35, (0.29, 0.25, 0.29)[k], 0.25, ('#9a8a68', '#8a8474', '#6c7468')[k])
        with w.push(move(0, Y[1], 0)):
            if not back:
                boxes(w, rng, -0.565, 0.18)
                with w.push(move(0.36, 0, -0.06)):
                    radio(w)
                    k_.tag(w, 0.060, 0.118, 0.012, '第 31 号', '朝六時')
                with w.push(move(0.52, 0, -0.10) @ rot_y(-20)):
                    globe(w)
            else:
                k_.files(w, rng, -0.565, 0.0)
                with w.push(move(0.05, 0, -0.01)):
                    cassettes(w, rng, 4, 15)
                with w.push(move(0.30, 0.287, -0.07) @ rot_y(8)):
                    music(w)
        with w.push(move(0, Y[2], 0)):
            if not back:
                with w.push(move(-0.33, 0, -0.045) @ rot_y(6)):
                    player(w, rng)
                jars(w, [(-0.04 + i * 0.112, 0, -0.07 - 0.10 * (i % 2)) for i in range(6)], rng, 0.046, 0.215, 0.25)
            else:
                boxes(w, rng, -0.565, 0.565)
        with w.push(move(0, Y[3], 0)):
            if not back:
                with w.push(move(-0.565, 0, -0.01)):
                    cassettes(w, rng, 5, 14)
                jars(w, [(-0.50 + i * 0.1, 0.268, -0.045) for i in range(3)], rng, 0.034, 0.105)
                with w.push(move(0.13, 0, -0.08) @ rot_y(-12)):
                    music(w)
                    k_.tag(w, 0.050, 0.004, 0.052, '第 12 号', '返却待ち')
                k_.files(w, rng, 0.26, 0.565)
            else:
                with w.push(move(-0.565, 0, -0.005)):
                    k_.drawers(w, rng, 7, 2, out=((1, 1), (5, 0)))
        with w.push(move(0, Y[4], 0)):
            for k, x in enumerate((-0.37, 0.04, 0.42)):
                with w.push(move(x, 0, -0.14) @ rot_y(float(rng.normal(0, 3)))):
                    if (k + back) % 3 == 1:
                        k_.cans(w, rng, 9, 0.120)
                    else:
                        k_.carton(w, rng, 0.33, (0.24, 0.17, 0.27)[k], 0.25, ('#8a8474', '#9a8a68', '#6c7468')[(k + back) % 3])


def panes(w):
    from kit import Kit
    build(Kit())
    for m, r, h in JARS:
        with w.push(m):
            k_.glasses(w, r, h)
    with w.push(move(0, Y[1], 0.27) @ move(0.52, 0, -0.10)):
        w.lathe('pane', [(0.030, 0.030), (0.040, 0.046), (0.043, 0.066), (0.038, 0.088), (0.024, 0.104), (0.0, 0.110)], 24)


def age(s):
    import wear as a
    from type import write
    k_.paint(s, 23)
    s.lay(s.of('reel'), (0.30, 0.30, 0.31), 0.4, 0.6)
    s.lay(s.of('bright'), (0.55, 0.55, 0.56), 0.25, 1.0)
    rings = np.sin(np.hypot(s.P[:, 0] + s.P[:, 2], s.P[:, 1]) * 2 * np.pi / 0.0016)
    s.lay(s.of('ribbon'), np.array([0.075, 0.040, 0.024]) * (0.9 + 0.15 * rings)[:, None], 0.3)
    s.lay(s.of('cassette', 'strip'), a.tints(s), 0.4)
    x, y, z = s.P.T
    s.lay(s.of('strip') * (np.sin(x * 1100 + 2 * np.sin(y * 700)) > 0.3) * (s.noise(0.007, 5) > 0.45) * 0.8, (0.06, 0.06, 0.09), 0.6)
    s.lay(s.of('ivory'), (0.60, 0.53, 0.38), 0.35)
    s.lay(s.of('red'), (0.45, 0.02, 0.012), 0.3)
    s.lay(s.of('grille'), (0.34, 0.25, 0.13), 0.8)
    s.lay(s.of('felt'), (0.16, 0.018, 0.026), 0.95)
    m_.cards(s)
    def needle(d, w, h):
        d.rectangle((0, 0, w, h), '#f0dca0')
        for k in range(13):
            q = np.radians(210 + k * 10)
            c, n = (w / 2, h * 1.25), h * 1.0
            d.line((c[0] + n * np.cos(q), c[1] + n * np.sin(q), c[0] + n * 1.12 * np.cos(q), c[1] + n * 1.12 * np.sin(q)), '#a01c14' if k > 8 else '#1c1c1c', 6)
        d.line((w / 2, h * 1.25, w * 0.40, h * 0.18), '#1c1c1c', 5)
    face = move(0, Y[2], 0.27) @ move(-0.33, 0, -0.045) @ rot_y(6)
    for sx in (-0.145, 0.145):
        s.stamp(a.label(370, 210, needle), (face @ np.array([sx, 0.076, 0.0066, 1]))[:3], face[:3, 0], (0, 1, 0), 0.074, depth=0.003, rough=0.2, glow=0.35, wear=s.of('meter'))
    def band(d, w, h):
        d.rectangle((0, 0, w, h), '#e8d8a0')
        for k in range(21):
            d.line((20 + k * 18, 30, 20 + k * 18, 62 if k % 5 else 84), '#1c1c1c', 4)
        d.line((250, 16, 250, 200), '#c02818', 7)
        write(d, '夢 波', w / 2, 110, 80, '#1c1c1c', weight=700, middle=True)
    s.stamp(a.label(400, 313, band), (0.36 + 0.072, Y[1] + 0.1085, 0.27 - 0.06 + 0.0024), (1, 0, 0), (0, 1, 0), 0.060, depth=0.003, rough=0.2, glow=0.25, wear=s.of('dial'))
    a.grime(s, 0.7)
    a.dust(s, 0.9)
    k_.warm(s, LAMPS)
