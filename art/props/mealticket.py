"""The machine by the door of a noodle bar that sells meal tickets. 0.62 x 1.62 x 0.38 m. Front toward +z, back at z = 0. See mealticket.md."""
import numpy as np
from kit import circle, move, rot_x, rot_z, rounded

EYES = [((0.6, 1.5, 1.8), (0, 0.86, 0.2), 42), ((0.10, 1.42, 1.0), (0.02, 1.16, 0.3), 46)]
BEVEL = 0.002
NEAR = 0.03
FAR = 0.3
GLOW = 1.0
SCALE = {'paint': 0.7, 'key': 1.5, 'panel': 1.0, 'steel': 0.9, 'black': 0.4, 'screen': 1.5, 'note': 1.5, 'header': 1.2, 'foot': 0.3}
D = 0.38
MENU = [('醤油', '750', '#c3661c'), ('味噌', '820', '#b5651a'), ('塩', '750', '#d8c78a'), ('地獄', '980', '#a80f0a'), ('つけ麺', '900', '#8a5a2a'), ('冷やし', '', '#5a9a8a'),
        ('大盛', '+100', ''), ('半分', '-50', ''), ('替玉', '150', ''), ('味玉', '120', ''), ('叉焼', '380', ''), ('海苔', '100', ''), ('白飯', '180', ''), ('炒飯', '420', ''), ('餃子', '450', ''), ('枝豆', '350', ''), ('ビール', '480', ''), ('麦茶', '0', ''),
        ('無口', '30', ''), ('静かな席', '200', ''), ('相席', '0', ''), ('思い出抜き', '50', ''), ('店長の話', '-100', ''), ('おまかせ', '?', '')]
KEYS = []


def frame(w, mat, x0, y0, x1, y1, wide, z0, z1, bevel=0.002):
    w.box(mat, x0 - wide, y0 - wide, z0, x0, y1 + wide, z1, bevel)
    w.box(mat, x1, y0 - wide, z0, x1 + wide, y1 + wide, z1, bevel)
    w.box(mat, x0, y0 - wide, z0, x1, y0, z1, bevel)
    w.box(mat, x0, y1, z0, x1, y1 + wide, z1, bevel)


def build(w):
    KEYS.clear()
    w.box('foot', -0.29, 0, 0.03, 0.29, 0.06, D - 0.03, 0.004)
    w.box('paint#d8d4c6', -0.31, 0.06, 0, 0.31, 1.46, D - 0.012, 0.010)
    w.box('paint#a81a14', -0.306, 0.07, D - 0.012, 0.306, 0.66, D, 0.006)
    w.box('paint#d8d4c6', -0.306, 0.664, D - 0.012, 0.306, 1.45, D, 0.006)
    w.box('header', -0.31, 1.462, 0.02, 0.31, 1.62, D - 0.01, 0.010)
    # the field of buttons: six with pictures, eighteen without
    w.box('panel', -0.286, 0.905, D, 0.286, 1.435, D + 0.003, 0.001)
    for k in range(24):
        if k < 6:
            c, r = k % 3, k // 3
            x, y, a, b = -0.190 + c * 0.190, 1.376 - r * 0.108, 0.086, 0.046
        else:
            c, r = (k - 6) % 6, (k - 6) // 6
            x, y, a, b = -0.2375 + c * 0.095, 1.160 - r * 0.092, 0.041, 0.036
        down = 0.0045 if k != 22 else 0.0015
        frame(w, 'black', x - a, y - b, x + a, y + b, 0.0022, D + 0.002, D + 0.0062, 0.0006)
        w.box(f'key{k}', x - a + 0.0008, y - b + 0.0008, D + 0.001, x + a - 0.0008, y + b - 0.0008, D + 0.0035 + down, 0.0022)
        KEYS.append((x, y, a, b, D + 0.0035 + down))
    # lower face: screen, notes, coins, the lever that gives them back, the mouth for tickets
    w.box('black', -0.276, 0.765, D, -0.060, 0.885, D + 0.006, 0.003)
    w.box('screen', -0.268, 0.773, D + 0.005, -0.068, 0.877, D + 0.0066)
    frame(w, 'steel', -0.030, 0.800, 0.110, 0.868, 0.010, D, D + 0.016, 0.003)
    w.box('black', -0.030, 0.800, D, 0.110, 0.868, D + 0.002)
    w.box('slot', -0.018, 0.828, D + 0.002, 0.098, 0.8345, D + 0.0115, 0.001)
    for q in (0, 1, 2):
        w.box('arrow', 0.026 + q * 0.014, 0.812, D + 0.002, 0.034 + q * 0.014, 0.820, D + 0.0028)
    with w.push(move(0.205, 0.836, D)):
        w.extrude('steel', rounded(0.100, 0.078, 0.008, 4), 0, 0.004, 0.001)
        w.extrude('steel', circle(0.021, 28), 0.004, 0.009, 0.001)
        w.box('black', -0.0016, -0.0145, 0.009, 0.0016, 0.0145, 0.0094)
    with w.push(move(0.205, 0.756, D)):
        w.extrude('steel', circle(0.016, 26), 0, 0.007, 0.001)
        w.box('steel', -0.005, -0.022, 0.007, 0.005, 0.010, 0.016, 0.002)
    frame(w, 'steel', -0.190, 0.500, 0.190, 0.615, 0.014, D - 0.010, D + 0.012, 0.004)
    w.box('black', -0.190, 0.500, D - 0.09, 0.190, 0.615, D + 0.0008)
    with w.push(move(0, 0.613, D + 0.007) @ rot_x(13)):
        w.box('flap', -0.187, -0.110, -0.0012, 0.187, 0.0, 0.0012, 0.001)
        w.tube('steel', [(-0.189, 0, 0), (0.189, 0, 0)], 0.0028, 9)
    # a ticket that nobody took, half out of the flap
    with w.push(move(-0.07, 0.507, D + 0.020) @ rot_x(-58) @ rot_z(9)):
        w.grid('ticket', (-0.0145, -0.028, 0), (0.0145, -0.028, 0), (-0.0145, 0.028, 0), 3, 8, bend=lambda p, s, t: p + np.stack([0 * s, 0 * s, 0.006 * (t - 0.5) ** 2], 1))
    # lock, vents, screws
    for x, y in ((0.278, 1.02), (0.278, 0.36)):
        with w.push(move(x + 0.008, y, D - 0.001)):
            w.extrude('steel', circle(0.011, 24), 0, 0.005, 0.001)
            w.box('black', -0.001, -0.005, 0.005, 0.001, 0.005, 0.0053)
    for k in range(9):
        w.box('black', -0.13, 0.13 + k * 0.013, D, 0.13, 0.1355 + k * 0.013, D + 0.0006)
    # what people have written on it
    with w.push(move(-0.175, 0.72, D + 0.0008) @ rot_z(-2)):
        w.grid('note', (-0.095, -0.026, 0), (0.095, -0.026, 0), (-0.095, 0.026, 0), 8, 4, bend=lambda p, s, t: p + np.stack([0 * s, 0 * s, 0.003 * np.abs(s - 0.5) ** 2 * t], 1))
    # a little bowl with coins on top, a fern in a mug
    with w.push(move(-0.17, 1.62, 0.20)):
        w.lathe('bowl', [(0.0, 0.0), (0.024, 0), (0.027, 0.005), (0.055, 0.028), (0.0535, 0.030), (0.025, 0.009), (0, 0.008)], 30)
        rng = np.random.default_rng(3)
        for k in range(9):
            q, r = rng.uniform(0, 6.28), rng.uniform(0, 0.022)
            with w.push(move(r * np.cos(q), 0.0085 + 0.0016 * k, r * np.sin(q)) @ rot_x(-90 + rng.uniform(-14, 14))):
                w.extrude('coin', circle(0.0112, 20), 0, 0.0015)


def age(s):
    import wear as a
    from wear import step
    from type import write
    p = a.basics(s, 0.32)
    x, y, z = s.P.T
    t = a.tints(s)
    s.lay(s.of('header'), '#f4efdc', 0.2)
    s.lay(s.of('panel'), '#22201e', 0.5)
    s.lay(s.of('foot') + s.of('slot'), (0.02, 0.02, 0.02), 0.6)
    s.lay(s.of('flap'), (0.07, 0.065, 0.06), 0.15)
    s.lay(s.of('bowl'), '#1c3a5a', 0.15)
    s.lay(s.of('coin'), (0.66, 0.60, 0.48), 0.3, 1.0)
    glow = np.zeros((len(s.P), 3), np.float32)
    s.glow = None
    def head(d, w, h):
        d.rectangle((0, 0, w, h), '#f4efdc')
        d.rectangle((0, 0, 190, h), '#a81a14')
        for q, c in enumerate('食券'):
            write(d, c, 95, 20 + q * 165, 150, '#f4efdc', 'yuji-mai', 400, middle=True)
        write(d, '先にお買い求めください', 225, 42, 84, '#1a1a1c', weight=900)
        write(d, 'MEAL TICKETS', 225, 158, 112, '#a81a14', 'bebas-neue', 400)
        write(d, '考えるより先に押す', 225, 282, 54, '#1a1a1c', weight=700)
        d.pieslice((1010, 120, 1230, 340), 0, 180, '#a81a14')
        for q in range(3):
            d.line([(1060 + q * 60 + 12 * np.sin(k * 0.8), 205 - k * 12) for k in range(12)], '#1a1a1c', 7, 'curve')
    s.stamp(a.label(1260, 370, head), (0, 1.541, D - 0.010), (1, 0, 0), (0, 1, 0), 0.604, depth=0.01, rough=0.2, glow=1.0)
    for k, (kx, ky, ka, kb, kz) in enumerate(KEYS):
        name, price, tint = MENU[k]
        mine = (s.mat == s.names.index(f'key{k}')).astype(np.float32)
        out = name == '冷やし'
        ground = '#f6f1e2' if k < 18 else '#f4d23a'
        def key(d, w, h):
            d.rectangle((0, 0, w, h), ground)
            if k < 6:
                cx, cy, r = 150, h * 0.52, 118
                d.ellipse((cx - r, cy - r, cx + r, cy + r), '#1a1a1c')
                d.ellipse((cx - r + 12, cy - r + 12, cx + r - 12, cy + r - 12), '#a81a14')
                d.ellipse((cx - r + 22, cy - r + 22, cx + r - 22, cy + r - 22), tint)
                rng = np.random.default_rng(k)
                for q in range(9):
                    a0 = rng.uniform(0, 300)
                    u = rng.uniform(20, 74)
                    d.arc((cx - u, cy - u * 0.7, cx + u, cy + u * 0.7), a0, a0 + 120, '#f0dc9a', 6)
                d.ellipse((cx - 62, cy - 30, cx - 8, cy + 24), '#c98a70'); d.ellipse((cx - 50, cy - 18, cx - 22, cy + 10), '#e0b09a')
                d.ellipse((cx + 8, cy + 8, cx + 54, cy + 46), '#ffffff'); d.ellipse((cx + 19, cy + 15, cx + 43, cy + 39), '#f09a1a')
                d.rectangle((cx + 22, cy - 78, cx + 62, cy - 14), '#10201a')
                write(d, name, 440, 18, 112 if len(name) < 3 else 92, '#1a1a1c', 'dela-gothic-one', 400, middle=True)
                write(d, price, 440, 168, 120, '#a81a14', 'bebas-neue', 400, middle=True)
            else:
                size = min(104, int((w - 20) / len(name)))
                write(d, name, w / 2, 62 - size * 0.42, size, '#1a1a1c', weight=900, middle=True)
                write(d, price, w / 2, 148, 96, '#a81a14', 'bebas-neue', 400, middle=True)
            if out:
                d.line((40, h - 50, w - 40, 50), '#c3161c', 22)
                write(d, '売切', w * 0.70, h * 0.50, 90, '#c3161c', weight=900, middle=True)
        W = 620 if k < 6 else 300
        s.stamp(a.label(W, int(W * kb / ka), key), (kx, ky, kz), (1, 0, 0), (0, 1, 0), 2 * ka - 0.001, depth=0.006, rough=0.22, wear=mine)
        hot = (0.50 if k not in (5, 13) else 0.05) * (0.75 + 0.35 * np.exp(-(((x - kx) / ka) ** 2 + ((y - ky) / kb) ** 2)))
        glow += (mine * (s.G[:, 2] > 0.5) * hot)[:, None] * s.color
        thumb = np.exp(-((x - kx) ** 2 + (y - ky + 0.006) ** 2) / 0.00022) * mine * (0.5 if k in (0, 8, 16) else 0.15)
        s.lay(thumb * s.noise(0.003, 60 + k), (0.20, 0.15, 0.09), 0.5)
    if s.glow is not None:
        glow += s.glow * 0.55
    s.glow = None
    def screen(d, w, h):
        d.rectangle((0, 0, w, h), '#06140c')
        write(d, '投入金額', 24, 18, 50, '#40ff9a', weight=800)
        write(d, '0', w - 190, 60, 150, '#40ff9a', 'bebas-neue', 400)
        write(d, '円', w - 90, 120, 70, '#40ff9a', weight=800)
        write(d, 'いつもの、ですか？', 24, 236, 54, '#ffb020', weight=800)
    s.stamp(a.label(640, 333, screen), (-0.168, 0.825, D + 0.0066), (1, 0, 0), (0, 1, 0), 0.198, depth=0.002, rough=0.1, wear=s.of('screen'), glow=1.6)
    if s.glow is not None:
        glow += s.glow
    glow += s.of('arrow')[:, None] * np.array([0.1, 1.0, 0.4])
    s.glow = None
    s.lay(s.of('note'), '#f2ead0', 0.85)
    s.stamp(a.label(900, 240, lambda d, w, h: (write(d, '故障ではありません。', w / 2, 20, 82, '#1a1a1c', 'yuji-mai', 400, middle=True), write(d, '考え中です。', w / 2, 125, 82, '#a81a14', 'yuji-mai', 400, middle=True))), (-0.175, 0.72, D + 0.002), (1, -0.035, 0), (0.035, 1, 0), 0.184, depth=0.006, rough=0.85, wear=s.of('note'))
    s.lay(s.of('ticket'), '#f4c8d0', 0.8)
    # drawn below: a big number, and the way in
    s.stamp(a.label(900, 420, lambda d, w, h: (write(d, '夜鳴き屋', w / 2, 20, 190, '#f2e4c0', 'yuji-mai', 400, middle=True), write(d, '24h — 一杯、ひとつ忘れる', w / 2, 262, 66, '#f2e4c0', weight=800, middle=True))), (0, 0.375, D), (1, 0, 0), (0, 1, 0), 0.46, depth=0.004, rough=0.34, wear=p * step(0.16, 0.30, s.noise(0.006, 61, 3)))
    s.stamp(a.label(300, 90, lambda d, w, h: write(d, '取出口', w / 2, 4, 70, '#3a3a3a', weight=800, middle=True)), (0, 0.645, D), (1, 0, 0), (0, 1, 0), 0.085, depth=0.004, rough=0.4)
    s.stamp(a.label(300, 90, lambda d, w, h: write(d, '返却', w / 2, 4, 66, '#3a3a3a', weight=800, middle=True)), (0.205, 0.722, D), (1, 0, 0), (0, 1, 0), 0.060, depth=0.004, rough=0.4)
    s.edge *= 0.6
    hole = a.chips(s, p, seed=62, much=0.72, size=0.009, thick=0.0002)
    a.scratches(s, p + s.of('steel'), 220, seed=63, long=0.05)
    a.bleed(s, hole, 0.05, 0.5)
    shut = 1 - 0.8 * (s.of('key') + s.of('screen') + s.of('header'))
    a.grime(s, 0.55 * shut)
    s.lay(step(0.25, 0.05, y) * s.noise(0.02, 64) * 0.6, (0.035, 0.028, 0.02), 0.7)
    a.dust(s, 0.7 * shut)
    s.glow = glow.astype(np.float32)
