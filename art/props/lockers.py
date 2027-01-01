"""Coin lockers, three wide. 1.5 x 1.85 x 0.55 m. Back against a wall at z = 0. One stands open and isn't empty. See lockers.md."""
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded

EYES = [((0.9, 1.5, 2.6), (0, 0.92, 0.3), 42), ((-0.15, 1.45, 1.25), (-0.1, 1.15, 0.5), 46)]
BEVEL = 0.0015
NEAR = 0.03
GLOW = 1.5
FAR = 0.3
SCALE = {'case': 0.5, 'door': 1.0, 'in': 0.5, 'steel': 1.3, 'key': 1.4, 'sign': 1.4, 'lock': 1.6, 'black': 0.3, 'bag': 0.9, 'dark': 0.3}
F = 0.53
COLS = ((-0.73, 5), (-0.245, 4), (0.24, 3))         # left edge, doors from bottom to top
WIDE, Y0, Y1 = 0.485, 0.11, 1.64
OPEN = (1, 2)


def doors():
    n = 0
    for c, (x, rows) in enumerate(COLS):
        h = (Y1 - Y0) / rows
        for r in range(rows):
            n += 1
            yield n, c, r, x, Y0 + r * h, h


def build(w):
    w.box('case#3a4a4e', -0.75, 0.10, 0.0, 0.75, 1.85, 0.02, 0.0)
    for a, b in ((-0.75, -0.73), (0.725, 0.75)):
        w.box('case#3a4a4e', a, 0.10, 0.0, b, 1.85, F, 0.003)
    w.box('case#3a4a4e', -0.75, 1.64, 0.0, 0.75, 1.85, F, 0.004)
    w.box('dark', -0.74, 0.0, 0.03, 0.74, 0.10, F - 0.05)
    w.box('case#3a4a4e', -0.75, 0.095, 0.0, 0.75, 0.112, F, 0.002)
    w.box('sign', -0.70, 1.675, F - 0.002, 0.70, 1.815, F + 0.002, 0.001)
    for n, c, r, x, y, h in doors():
        open_ = (c, r) == OPEN
        if open_:
            within(w, x, y, h)
        color = 'door#c98a1c' if c == 2 else 'door#b9c0bd'
        with w.push(move(x + 0.004, y + 0.003, F) @ (rot_y(-112) if open_ else move(0, 0, 0))):
            d, hh = WIDE - 0.008, h - 0.006
            w.box(color, 0, 0, -0.018, d, hh, 0.0, 0.003)
            # a field pressed into the sheet, hinges, air slots
            w.box(color, 0.055, 0.035, -0.016, d - 0.085, hh - 0.035, 0.0018, 0.0015)
            for q in (0.16, 0.84):
                w.tube('steel', [(0.0, hh * q - 0.022, 0.003), (0.0, hh * q + 0.022, 0.003)], 0.005, 10)
            for k in range(4):
                w.box('black', 0.085 + k * 0.016, hh - 0.060, 0.0016, 0.093 + k * 0.016, hh - 0.048, 0.0021)
            # the lock takes coins and gives a key with a big orange head
            with w.push(move(d - 0.044, hh * 0.5, 0.0)):
                w.extrude('lock', rounded(0.056, min(0.165, hh * 0.72), 0.008, 5), -0.001, 0.008, 0.0)
                w.box('black', -0.0016, 0.022, 0.008, 0.0016, 0.048, 0.0083)
                w.extrude('steel', circle(0.0125, 24, 0, -0.018), 0.008, 0.014)
                w.box('black', -0.0011, -0.026, 0.0138, 0.0011, -0.010, 0.0143)
                if n not in (2, 6, 7, 11):
                    w.box('steel', -0.0012, -0.0225, 0.0135, 0.0012, -0.0135, 0.030)
                    w.extrude('key#e8641c', rounded(0.022, 0.036, 0.009, 7, 0, -0.022), 0.029, 0.0345, 0.0)
    w.tube('case#3a4a4e', [(-0.75, 1.85, F - 0.02), (0.75, 1.85, F - 0.02)], 0.004, 6)


def within(w, x, y, h):
    c = 'in#8a908e'
    a, b, t = x + 0.003, x + WIDE - 0.003, y + h
    w.quad(c, (a, y, 0.03), (b, y, 0.03), (b, t, 0.03), (a, t, 0.03))
    w.quad(c, (a, y, 0.03), (a, t, 0.03), (a, t, F - 0.02), (a, y, F - 0.02))
    w.quad(c, (b, y, F - 0.02), (b, t, F - 0.02), (b, t, 0.03), (b, y, 0.03))
    w.quad(c, (a, y + 0.002, F - 0.02), (b, y + 0.002, F - 0.02), (b, y + 0.002, 0.03), (a, y + 0.002, 0.03))
    w.quad(c, (a, t - 0.002, 0.03), (b, t - 0.002, 0.03), (b, t - 0.002, F - 0.02), (a, t - 0.002, F - 0.02))
    # left behind: a gym bag, and a paper crane on top of it
    def soft(p, s, t_):
        q = p - np.array([x + 0.22, y + 0.115, 0.30])
        return p + np.stack([0.008 * np.sin(q[:, 1] * 60 + q[:, 0] * 25), -0.018 * np.clip(q[:, 1] * 9, 0, 1) * (1 + np.sin(q[:, 0] * 21)), 0.006 * np.sin(q[:, 0] * 48 + q[:, 1] * 31)], 1)
    ang = np.linspace(0, 2 * np.pi, 29)
    path = [(x + 0.06, y + 0.115, 0.30), (x + 0.075, y + 0.115, 0.30), (x + 0.10, y + 0.113, 0.30), (x + 0.20, y + 0.105, 0.30), (x + 0.30, y + 0.110, 0.30), (x + 0.36, y + 0.115, 0.30), (x + 0.385, y + 0.115, 0.30), (x + 0.395, y + 0.115, 0.30)]
    w.tube('bag#22304a', path, 0.105, 48, taper=[0.55, 0.85, 1.0, 0.96, 0.98, 1.0, 0.85, 0.55])
    for q in (0.15, 0.30):
        w.tube('strap#c8402a', [(x + q, y + 0.112 + 0.108 * np.sin(s), 0.30 + 0.110 * np.cos(s)) for s in np.linspace(-0.6, 3.5, 22)], 0.0075, 6)
    w.tube('strap#c8402a', bend([(x + 0.15, y + 0.21, 0.335), (x + 0.16, y + 0.27, 0.36), (x + 0.29, y + 0.265, 0.37), (x + 0.30, y + 0.21, 0.335)], 0.04, 5), 0.006, 6)
    w.tube('steel', [(x + 0.085, y + 0.2215, 0.300), (x + 0.37, y + 0.2215, 0.300)], 0.0028, 6)
    with w.push(move(x + 0.10, y + 0.004, 0.46) @ rot_y(35)):
        p = {'nose': (0.05, 0.040, 0), 'neck': (0.035, 0.050, 0), 'mid': (0.0, 0.016, 0.006), 'mad': (0.0, 0.016, -0.006), 'tail': (-0.045, 0.050, 0), 'l': (-0.005, 0.040, 0.055), 'r': (-0.005, 0.040, -0.055), 'low': (0.0, 0.0, 0.0), 'a': (0.02, 0.004, 0), 'b': (-0.02, 0.004, 0)}
        for t3 in (('neck', 'a', 'mid'), ('neck', 'mad', 'a'), ('nose', 'neck', 'mid'), ('tail', 'mid', 'b'), ('tail', 'b', 'mad'), ('l', 'b', 'a'), ('l', 'a', 'b'), ('r', 'a', 'b'), ('r', 'b', 'a')):
            q = np.array([p[k] for k in t3])
            m = np.cross(q[1] - q[0], q[2] - q[0])
            w.add('crane#f2efe6', q, [m / np.linalg.norm(m)] * 3, q[:, :2], [[0, 1, 2]])


def age(s):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    x, y, z = s.P.T
    tint = a.tints(s)
    p = s.of('case') + s.of('door') + s.of('in')
    a.enamel(s, p, 2, 0.34)
    s.lay(s.of('lock'), np.array([0.34, 0.34, 0.35]) * (0.85 + 0.3 * s.noise(0.001, 3, 2, stretch=(1, 30, 1)))[:, None], 0.32, 1.0)
    a.plastic(s, s.of('key'), 4, 0.4)
    s.lay(s.of('bag') + s.of('strap'), tint, 0.9)
    s.high += s.of('bag') * ((np.sin(x * 2600) * np.sin(y * 2600)) * 0.00012 + (s.noise(0.03, 41, 3) - 0.5) * 0.004)
    s.lay(s.of('crane'), tint, 0.8)
    s.lay(s.of('sign'), '#eef2ee', 0.15)
    glow = np.zeros((len(s.P), 3), np.float32)
    def lit(pic, at_, wide, much, mask=1.0):
        s.glow = None
        s.stamp(pic, at_, (1, 0, 0), (0, 1, 0), wide, depth=0.004, rough=0.15, glow=1.0)
        if s.glow is not None:
            glow[:] = np.maximum(glow, s.glow * (much * np.broadcast_to(mask, len(s.P)))[:, None])
    def head(d, w, h):
        d.rectangle((0, 0, w, h), '#f0c020')
        d.rectangle((30, 26, 190, h - 27), '#151515')
        d.ellipse((75, 50, 145, 120), '#f0c020'); d.polygon([(100, 100), (120, 100), (132, 180), (88, 180)], '#f0c020')
        write(d, 'コインロッカー', 230, 16, 130, '#151515', 'dela-gothic-one', 400)
        write(d, 'COIN LOCKERS', 1180, 34, 120, '#151515', 'bebas-neue', 400)
        write(d, '三日を過ぎると忘れます', 1690, 66, 52, '#a81a14', weight=800)
    lit(a.label(2300, 230, head), (0, 1.745, F + 0.002), 1.40, 0.62, 0.7 + 0.3 * np.cos(x * 2 * np.pi / 0.35) ** 2)
    for n, c, r, x0, y0, h in doors():
        if (c, r) == OPEN:
            continue
        cy = y0 + h / 2
        s.stamp(a.label(260, 200, lambda d, w, hh: write(d, f'{n:02d}', w / 2, 4, 190, '#22262a', 'bebas-neue', 400, middle=True)), (x0 + 0.115, cy, F + 0.0018), (1, 0, 0), (0, 1, 0), 0.085, depth=0.003, rough=0.4)
        free = n in (4, 9, 12)
        price = (300, 500, 700)[c]
        def tag(d, w, hh):
            write(d, f'{price}', w / 2, 8, 84, '#1a1a1c', 'bebas-neue', 400, middle=True)
            write(d, '円', w / 2, 98, 46, '#1a1a1c', weight=800, middle=True)
        k = 1.0 if h > 0.32 else 0.84
        s.stamp(a.label(160, 160, tag, '#f0c020', 10), (x0 + 0.004 + WIDE - 0.008 - 0.044, cy + 0.066 * k, 0.5385), (1, 0, 0), (0, 1, 0), 0.030, depth=0.003, rough=0.4)
        at_ = (x0 + WIDE - 0.048, cy - 0.052 * k, 0.538)
        s.stamp(a.label(200, 90, lambda d, w, hh: write(d, '使用中' if not free else '空き', w / 2, 14, 52, '#ffffff', weight=800, middle=True), '#b01810' if not free else '#0a7a3a', 8), at_, (1, 0, 0), (0, 1, 0), 0.040, depth=0.003, rough=0.3)
        if s.glow is not None:
            pass
        d2 = s.near(at_, 0.02)
        glow += (d2 > 0.25)[:, None] * (s.of('lock') > 0)[:, None] * (np.array([0.0, 0.16, 0.05]) if free else np.array([0.16, 0.008, 0.005]))
    torn = step(0.28, 0.40, s.noise(0.012, 117))
    for text, g, ink, f, at_, wide, turn in (('NO SIGNAL', '#141414', '#e8d23a', 'anton', (-0.50, 1.47, F + 0.0018), 0.11, 6), ('耳、あります', '#e9e6da', '#3a1a5a', 'mochiy-pop-one', (0.06, 0.62, F + 0.0018), 0.13, -8), ('東港ラジオ', '#b3341c', '#f2f2ea', 'reggae-one', (0.50, 1.28, F + 0.0018), 0.12, 3), ('LISTEN', '#f2e03a', '#151515', 'anton', (0.44, 0.33, F + 0.0018), 0.10, -14), ('探しています', '#f4f1e2', '#1a1a1c', 'yuji-mai', (-0.49, 0.58, F + 0.0018), 0.13, 2)):
        t = np.radians(turn)
        s.stamp(a.label(560, 160, lambda d, w, h: write(d, text, w / 2, 30, 78, ink, f, 400, middle=True), g, 12), at_, (np.cos(t), np.sin(t), 0), (-np.sin(t), np.cos(t), 0), wide, rough=0.5, wear=torn, depth=0.004)
    # a field on a door counts as all edge, and it isn't
    s.edge[(s.P[:, 2] > F + 0.0012) & (s.G[:, 2] > 0.9)] *= 0.1
    s.edge[(s.P[:, 2] > F + 0.02) & (s.of('door') > 0)] *= 0.3
    hole = a.chips(s, p, seed=911, much=0.8, size=0.010, thick=0.0002)
    a.scratches(s, p, 320, seed=912, long=0.07)
    for n, c, r, x0, y0, h in doors():
        # keys that missed
        s.lay(s.near((x0 + WIDE - 0.048, y0 + h / 2 - 0.018, F + 0.008), 0.022) * step(0.5, 0.65, s.noise(0.0016, 913, 2, stretch=(1, 0.2, 1))) * 0.6, (0.55, 0.55, 0.55), 0.3, 1.0)
    rot = step(0.60, 0.70, 0.6 * step(0.35, 0.05, y) + 0.3 * s.hollow + 0.45 * s.noise(0.03, 914)) * p
    a.rust(s, rot, 915)
    clean = s.of('sign')[:, None]
    was = s.color.copy()
    a.bleed(s, hole + rot, 0.10, 0.7)
    a.grime(s, 0.9)
    s.rough += p * 0.18 * step(0.45, 0.7, s.noise(0.05, 916))
    a.dust(s, 0.7)
    s.color = s.color * (1 - 0.85 * clean) + was * 0.85 * clean
    s.glow = glow
