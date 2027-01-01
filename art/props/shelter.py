"""A bus stop: two sheets of scratched glass, a bench nobody can lie down on, a timetable and a light box. 4.0 x 2.5 x 1.5 m. Open toward +z. Origin: middle of its back, on the ground. See shelter.md."""
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded

EYES = [((2.6, 1.65, 5.2), (0, 1.15, 0.6), 36), ((0.3, 1.6, 2.5), (1.5, 1.25, 0.6), 42), ((-0.6, 1.5, 2.2), (-1.0, 0.95, 0.2), 42)]
BEVEL = 0.002
NEAR = 0.05
GLOW = 1.6
FAR = 0.3
SCALE = {'frame': 0.7, 'roof': 0.3, 'seat': 0.9, 'poster': 1.9, 'lamp': 0.5, 'sheet': 2.2, 'sign': 1.3, 'screen': 2.0, 'steel': 0.7, 'rubber': 0.5, 'black': 0.3, 'dark': 0.4}
C = 'frame#2c3436'
POSTS = (-1.94, -0.62, 0.70)
PX = 1.37                                       # the middle of the light box
Z0, Z1 = 0.06, 1.30


def bolt(w, r=0.007):
    w.extrude('steel', circle(r, 12), 0, r * 0.35)
    w.extrude('steel', circle(r * 0.6, 6), r * 0.35, r * 0.7)


def build(w):
    for x in POSTS:
        w.box(C, x - 0.035, 0, Z0, x + 0.035, 2.36, Z0 + 0.07, 0.005)
        w.box('steel', x - 0.085, 0, Z0 - 0.03, x + 0.085, 0.010, Z0 + 0.13, 0.002)
        for q in (-0.062, 0.062):
            with w.push(move(x + q, 0.010, Z0 + 0.10) @ rot_x(-90)):
                bolt(w, 0.011)
        # an arm that carries the roof
        with w.push(move(x, 0, 0) @ rot_y(-90)):
            w.extrude(C, np.array([(Z0 + 0.02, 2.16), (Z0 + 0.10, 2.25), (1.30, 2.385), (1.30, 2.42), (Z0 + 0.02, 2.36)]), -0.022, 0.022, 0.002)
    for y in (0.16, 2.10):
        w.box(C, POSTS[0], y, Z0 + 0.012, POSTS[-1], y + 0.045, Z0 + 0.058, 0.003)
    # roof: corrugated milky plastic in a frame, a gutter, a strip of light below
    for z, h in ((-0.02, 0.07), (1.42, 0.075)):
        y = 2.36 + 0.05 * (z + 0.02) / 1.44
        w.box(C, -2.0, y, z, 2.0, y + h, z + 0.05, 0.004)
    for x in (-2.0, 1.96):
        with w.push(move(x, 2.36, 0.0) @ rot_x(-2.0)):
            w.box(C, 0, 0, 0, 0.04, 0.07, 1.45, 0.004)
    w.grid('roof#8a9492', (-1.97, 2.415, 1.44), (1.97, 2.415, 1.44), (-1.97, 2.375, 0.02), 320, 4, bend=lambda p, s, t: p + np.stack([0 * s, 0.012 * np.sin(s * 2 * np.pi * 52), 0 * s], 1))
    w.grid('roof#8a9492', (1.97, 2.412, 1.44), (-1.97, 2.412, 1.44), (1.97, 2.372, 0.02), 320, 4, bend=lambda p, s, t: p + np.stack([0 * s, 0.012 * np.sin((1 - s) * 2 * np.pi * 52), 0 * s], 1))
    w.box(C, -1.7, 2.315, 0.66, 1.7, 2.365, 0.74, 0.004)
    w.box('lamp#f4f8ff', -1.68, 2.308, 0.672, 1.68, 2.3155, 0.728, 0.001)
    # the light box, as tall as a person and brighter than any
    w.box(C, PX - 0.63, 0.30, Z0 - 0.02, PX + 0.63, 2.14, Z0 + 0.15, 0.008)
    for s, z in ((1, Z0 + 0.15), (-1, Z0 - 0.02)):
        with w.push(move(PX, 1.22, z) @ rot_y(0 if s > 0 else 180)):
            w.box('poster', -0.565, -0.855, 0, 0.565, 0.855, 0.0025, 0.0)
            for a, b, c_, d in ((-0.60, -0.89, -0.565, 0.89), (0.565, -0.89, 0.60, 0.89), (-0.565, -0.89, 0.565, -0.855), (-0.565, 0.855, 0.565, 0.89)):
                w.box('steel', a, b, 0, c_, d, 0.012, 0.002)
    for x in (PX - 0.55, PX + 0.55):
        w.box(C, x - 0.035, 0, Z0 + 0.02, x + 0.035, 0.31, Z0 + 0.10, 0.004)
        w.box(C, x - 0.02, 2.13, Z0 + 0.03, x + 0.02, 2.40, Z0 + 0.07, 0.003)
    # the bench: four boards of wood that is none, on two feet, with arms against sleeping
    for k in range(4):
        w.box('seat#6a4a30', -1.86, 0.445, 0.20 + k * 0.088, 0.55, 0.47, 0.20 + k * 0.088 + 0.078, 0.005)
    for x in (-1.45, -0.05):
        w.box(C, x - 0.025, 0.0, 0.33, x + 0.025, 0.42, 0.40, 0.004)
        w.box(C, x - 0.025, 0.415, 0.20, x + 0.025, 0.446, 0.55, 0.004)
        w.box('steel', x - 0.07, 0, 0.27, x + 0.07, 0.009, 0.46, 0.002)
    for x in (-1.06, -0.26):
        w.tube('steel', bend([(x, 0.455, 0.235), (x, 0.68, 0.235), (x, 0.68, 0.50), (x, 0.455, 0.50)], 0.06, 6), 0.014, 12)
    # a timetable in a frame, a screen that counts minutes, a button for those who can't read it
    with w.push(move(-1.28, 1.42, Z0 + 0.075)):
        w.box(C, -0.25, -0.34, -0.01, 0.25, 0.34, 0.012, 0.004)
        w.box('sheet', -0.225, -0.315, 0.012, 0.225, 0.315, 0.0135, 0.0)
        for x in (-0.237, 0.237):
            for y in (-0.327, 0.327):
                with w.push(move(x, y, 0.012)):
                    bolt(w, 0.005)
    with w.push(move(-0.03, 2.17, 1.05) @ rot_x(8)):
        w.box(C, -0.46, -0.14, -0.06, 0.46, 0.12, 0.03, 0.008)
        w.box('screen', -0.435, -0.118, 0.030, 0.435, 0.098, 0.0312, 0.0)
        for x in (-0.3, 0.3):
            w.tube('steel', [(x, 0.11, -0.015), (x, 0.22, 0.02)], 0.010, 8)
    with w.push(move(0.70, 1.28, Z0 + 0.07)):
        w.box('steel', -0.03, -0.06, 0, 0.03, 0.06, 0.016, 0.003)
        w.extrude('push#d8a010', circle(0.016, 24), 0.016, 0.023, 0.002)
    # the stop's own sign on top, and a bin hung on the post
    with w.push(move(-1.94, 2.44, 0.80) @ rot_y(-90)):
        w.box('sign', -0.33, 0.06, -0.018, 0.33, 0.50, 0.018, 0.004)
        for x in (-0.2, 0.2):
            w.tube('steel', [(x, -0.04, 0), (x, 0.08, 0)], 0.014, 10)
    with w.push(move(-1.94, 0.62, Z0 + 0.20)):
        w.lathe('bin#4a5254', [(0.11, 0.0), (0.118, 0.006), (0.135, 0.38), (0.142, 0.385), (0.142, 0.40), (0.131, 0.40), (0.128, 0.37), (0.108, 0.02), (0.0, 0.02)], 36)
        for k in range(18):
            with w.push(rot_y(k * 20)):
                w.box('black', -0.004, 0.06, 0.120, 0.004, 0.33, 0.1365, 0.0)
    # what people leave: a can on the bench, a paper cup below it, a folded newspaper
    from goods import put
    told = []
    with w.push(move(0.42, 0.470, 0.42) @ rot_y(30)):
        told.append(put(w, 'can', 'lemon', 1, 10))
    with w.push(move(-1.72, 0.027, 0.46) @ rot_y(60) @ rot_z(90)):
        told.append(put(w, 'slim', 'pulse', 2, 60))
    with w.push(move(-0.66, 0.472, 0.37) @ rot_y(17)):
        for k in range(5):
            w.box('news', -0.15 + 0.002 * k, k * 0.0016, -0.105, 0.15 - 0.001 * k, k * 0.0016 + 0.0012, 0.105 + 0.002 * k, 0.0)
    # a strip of raised dots and bars in front, for canes
    return told


PANES = [[(a + 0.035, 0.22, Z0 + 0.035), (b - 0.035, 0.22, Z0 + 0.035), (b - 0.035, 2.09, Z0 + 0.035), (a + 0.035, 2.09, Z0 + 0.035)] for a, b in zip(POSTS, POSTS[1:])] + [[(-1.94, 0.22, 1.18), (-1.94, 0.22, 0.14), (-1.94, 2.09, 0.14), (-1.94, 2.09, 1.18)]]


def ad():
    """A company asks for memories, politely."""
    from brands import Print, MIN
    p = Print(600, 910, seed=12, zoom=1.0)
    w, h = p.w, p.h
    p.fade(['#07151c', '#0d3a44', '#1f8f8a', '#f2b27a', '#f7d9b4'])
    p.disc(0, h * 0.62, w * 0.25, '#fff0d4')
    # a head from behind that is a hill with a town on it
    p.disc(0, h * 0.60, w * 0.235, '#0a1f28', ry=h * 0.175)
    p.card(-w * 0.10, h * 0.70, w * 0.10, h * 0.86, '#0a1f28', 20)
    p.disc(0, h * 0.95, w * 0.42, '#0a1f28', ry=h * 0.14)
    for k in range(150):
        a, r = p.rnd.uniform(0, 6.28), p.rnd.random() ** 0.5
        x, y = w * 0.21 * r * np.cos(a), h * 0.60 + h * 0.155 * r * np.sin(a)
        c = ['#ffd27a', '#ffefc8', '#ff9a5a', '#7fe0d8'][int(p.rnd.integers(4))]
        p.card(x, y, x + p.rnd.uniform(2, 5), y + p.rnd.uniform(3, 9), c, 0.4)
    p.words('その思い出、', -w * 0.02, h * 0.045, 62, '#fff4de', MIN)
    p.words('まだ要りますか。', 0, h * 0.135, 62, '#fff4de', MIN)
    p.words('高価買取・即日お支払い・痛みはありません', 0, h * 0.235, 21, '#bfe8e2', MIN)
    p.card(-w * 0.5, h * 0.905, w * 0.5, h, '#f4f0e6', 0)
    p.words('記憶銀行', -w * 0.27, h * 0.920, 46, '#0d3a44', 'dela-gothic-one')
    p.words('MEMORY BANK', w * 0.24, h * 0.922, 20, '#0d3a44', weight=800)
    p.words('東港支店 この先 200m →', w * 0.24, h * 0.953, 18, '#0d3a44', weight=800)
    p.grain()
    return p.done(1)


def other():
    from brands import Print, DELA
    p = Print(600, 910, seed=13, zoom=1.0)
    w, h = p.w, p.h
    p.fade(['#ff5a2a', '#ffb02a', '#ffe48a'])
    p.rays(0, h * 0.60, 20, h, 34, '#ffc84a')
    p.disc(0, h * 0.60, w * 0.36, '#b5121b')
    p.disc(0, h * 0.60, w * 0.33, '#f6e6c8')
    p.disc(0, h * 0.60, w * 0.29, '#c8742a')
    for k in range(44):
        t = np.linspace(-1, 1, 60)
        a = p.rnd.uniform(-0.92, 0.92)
        wide, turn = w * 0.262 * (1 - a * a) ** 0.5, 0.35 + p.rnd.uniform(-0.25, 0.25)
        at = [(wide * q, w * 0.262 * a + 9 * np.sin(q * 8 + k) * (1 - q * q)) for q in t]
        at = [(x * np.cos(turn) - y * np.sin(turn), h * 0.60 + x * np.sin(turn) + y * np.cos(turn)) for x, y in at]
        p.line(at, '#a85a1c', 7.5)
        p.line(at, ['#f8d67a', '#f2c65e', '#ffe39a'][k % 3], 5)
    for x, y in ((-60, -40), (50, 30)):
        p.disc(x, h * 0.60 + y, 46, '#fffaf0')
        p.disc(x + 4, h * 0.60 + y, 24, '#ff9a1a')
    for k in range(5):
        p.disc(-30 + k * 26, h * 0.60 + 62 - 7 * k, 13, '#2f8a3a', ring=5)
    p.words('夜鳴き', 0, h * 0.03, 130, '#ffffff', DELA, rim='#b5121b', rim_wide=7)
    p.words('三分で、ひとりじゃない。', 0, h * 0.235, 36, '#b5121b', 'mochiy-pop-one')
    p.words('夜光食品', 0, h * 0.90, 44, '#b5121b', DELA)
    p.grain()
    return p.done(1)


def age(s, told):
    import wear as a
    from wear import step
    from type import write
    from goods import print_all
    a.basics(s)
    print_all(s, told, 0.8)
    y, x, z = s.P[:, 1], s.P[:, 0], s.P[:, 2]
    tint = a.tints(s)
    fr = s.of('frame') + s.of('bin')
    a.enamel(s, fr, 2, 0.40)
    s.lay(s.of('roof'), tint, 0.35)
    a.plastic(s, s.of('seat'), 4, 0.55)
    s.high += s.of('seat') * (s.noise(0.004, 31, 3, stretch=(0.06, 1, 1)) - 0.5) * 0.0008
    s.tone(0.8 + 0.4 * s.noise(0.006, 32, 3, stretch=(0.05, 1, 1)), s.of('seat'))
    s.lay(s.of('poster') + s.of('sign') + s.of('sheet'), '#f2f2ee', 0.15)
    s.lay(s.of('screen'), '#050607', 0.12)
    s.lay(s.of('push'), tint, 0.3)
    s.lay(s.of('news'), '#c9c4b4', 0.85)
    s.lay(s.of('lamp'), tint, 0.2)
    glow = np.zeros((len(s.P), 3), np.float32)
    dying = 0.75 + 0.25 * step(0.2, 0.6, s.noise(0.5, 77))
    glow += s.of('lamp')[:, None] * tint * (1.3 * dying)[:, None]
    # the roof glows a little where the lamp is below it
    glow += (s.of('roof') * np.exp(-((z - 0.70) / 0.22) ** 2))[:, None] * np.array([0.16, 0.19, 0.20])
    def lit(pic, at_, right, wide, much, mask=None, depth=0.004, up=(0, 1, 0)):
        s.glow = None
        s.stamp(pic, at_, right, up, wide, depth=depth, rough=0.12, glow=1.0)
        if s.glow is not None:
            glow[:] = np.maximum(glow, s.glow * (much if mask is None else (much * mask)[:, None]))
    tubes = 0.72 + 0.28 * np.cos((x - PX) * 2 * np.pi / 0.28) ** 2
    lit(ad(), (PX, 1.22, Z0 + 0.1525), (1, 0, 0), 1.13, 0.75, tubes)
    lit(other(), (PX, 1.22, Z0 - 0.0225), (-1, 0, 0), 1.13, 0.70, tubes)
    def when(d, w, h):
        rows = (('東08', '新月駅前', 'まもなく'), ('深夜3', '港湾倉庫', '14分'), ('東02', '記憶銀行', '遅れ'))
        for k, (a_, b_, c_) in enumerate(rows):
            write(d, a_, 20, 12 + k * 92, 76, '#ffb020', 'dotgothic16', 400)
            write(d, b_, 290, 12 + k * 92, 76, '#ffd890', 'dotgothic16', 400)
            write(d, c_, 800, 12 + k * 92, 76, '#ff4a2a' if k == 2 else '#7dffb0', 'dotgothic16', 400)
    t = np.radians(8)
    lit(a.label(1180, 290, when), (-0.03, 2.17 - 0.0312 * np.sin(t) - 0.01 * np.cos(t), 1.05 + 0.0312 * np.cos(t) - 0.010 * np.sin(t)), (1, 0, 0), 0.86, 1.0, None, 0.008, (0, np.cos(t), np.sin(t)))
    def table(d, w, h):
        d.rectangle((0, 0, w, h), '#f4f3ea')
        d.rectangle((0, 0, w, 130), '#0c6a5a')
        write(d, '東港七丁目', 30, 14, 88, '#ffffff', weight=800)
        write(d, 'HIGASHIMINATO 7', w - 250, 40, 50, '#ffffff', 'bebas-neue', 400, middle=True)
        rng = np.random.default_rng(3)
        for r in range(20):
            yy = 160 + r * 40
            d.line((20, yy + 38, w - 20, yy + 38), '#b9b8ae', 2)
            write(d, str((5 + r) % 24), 60, yy, 32, '#0c6a5a', weight=800, middle=True)
            for c in range(3):
                write(d, '  '.join(f'{m:02d}' for m in sorted(rng.choice(60, int(rng.integers(1, 5)), replace=False))), 130 + c * 250, yy + 4, 27, '#22262a', weight=500)
        for c in (110, 360, 610):
            d.line((c, 150, c, h - 130), '#b9b8ae', 2)
        write(d, '時刻は目安です。あなたの時計も目安です。', w / 2, h - 96, 34, '#c3161c', weight=700, middle=True)
    s.stamp(a.label(860, 1200, table), (-1.28, 1.42, Z0 + 0.0885), (1, 0, 0), (0, 1, 0), 0.449, depth=0.003, rough=0.2)
    def stop(d, w, h):
        d.rectangle((0, 0, w, h), '#0c6a5a')
        d.ellipse((40, 40, 300, 300), '#ffffff')
        d.rounded_rectangle((95, 95, 245, 235), 18, '#0c6a5a')
        d.rectangle((110, 110, 230, 165), '#ffffff')
        d.ellipse((108, 215, 142, 250), '#0c6a5a'); d.ellipse((198, 215, 232, 250), '#0c6a5a')
        write(d, 'バス', 330, 30, 130, '#ffffff', weight=800)
        write(d, 'BUS STOP', 335, 190, 110, '#ffffff', 'bebas-neue', 400)
        write(d, '東港七丁目', w / 2, 330, 110, '#ffffff', weight=800, middle=True)
    for q in (-1, 1):
        s.stamp(a.label(720, 480, stop), (-1.94 + q * 0.018, 2.72, 0.80), (0, 0, -q), (0, 1, 0), 0.655, depth=0.004, rough=0.25)
    def paper(d, w, h):
        write(d, '新月日報', 20, 10, 96, '#1a1a1c', 'yuji-mai', 400)
        d.line((20, 128, w - 20, 128), '#1a1a1c', 5)
        write(d, '市長、夢を見たと認める', w / 2, 146, 58, '#1a1a1c', weight=800, middle=True)
        for c in range(4):
            for r in range(16):
                d.line((24 + c * 168, 240 + r * 16, 24 + c * 168 + (150 if r % 5 else 90), 240 + r * 16), '#55554f', 5)
        d.rectangle((360, 236, 690, 400), '#8a8880')
    t = np.radians(17)
    s.stamp(a.label(720, 510, paper), (-0.66, 0.4805, 0.37), (np.cos(t), 0, -np.sin(t)), (-np.sin(t), 0, -np.cos(t)), 0.30, depth=0.006, rough=0.8)
    torn = step(0.28, 0.40, s.noise(0.012, 117))
    def sticker(text, ground, ink, f='dela-gothic-one'):
        return a.label(420, 160, lambda d, w, h: write(d, text, w / 2, 26, 92, ink, f, 400, middle=True), ground, 12)
    for text, g, ink, f, at_, wide in (('NO SIGNAL', '#141414', '#e8d23a', 'anton', (-0.62, 1.55, Z0 + 0.07), 0.062), ('ねむれない', '#e9e6da', '#3a1a5a', 'mochiy-pop-one', (-0.62, 1.05, Z0 + 0.07), 0.066), ('東港ラジオ', '#b3341c', '#f2f2ea', 'reggae-one', (-1.94, 1.35, Z0 + 0.07), 0.066), ('LISTEN', '#f2e03a', '#151515', 'anton', (0.70, 1.10, Z0 + 0.07), 0.062), ('I HEARD THAT', '#f2f2ea', '#c3161c', 'bebas-neue', (PX + 0.2, 0.345, Z0 + 0.15), 0.12)):
        s.stamp(sticker(text, g, ink, f), at_, (1, 0, 0), (0, 1, 0), wide, rough=0.5, wear=torn)
    for text, q, zz in (('ずっと待ってる', -1.35, 0.33), ('遅い', 0.25, 0.42)):
        s.stamp(a.label(700, 150, lambda d, w, h: write(d, text, w / 2, 10, 100, '#e8e4d8', 'yuji-mai', 400, middle=True)), (q, 0.470, zz), (1, 0, 0), (0, 0, -1), 0.20, depth=0.004, rough=0.6, wear=s.of('seat') * 0.8)
    hole = a.chips(s, fr, seed=511, much=0.55, size=0.012, thick=0.0002)
    a.scratches(s, s.of('seat'), 200, seed=512, long=0.10)
    rot = step(0.60, 0.70, 0.5 * step(0.30, 0.0, y) + 0.6 * s.noise(0.03, 513)) * (fr + s.of('steel')) * (y < 0.4)
    a.rust(s, rot, 514)
    clean = np.clip(s.of('poster') + s.of('lamp') + s.of('screen') + s.of('sheet') + s.of('sign'), 0, 1)[:, None]
    was = s.color.copy(), s.rough.copy()
    a.bleed(s, hole + rot, 0.14, 0.6)
    a.grime(s, 0.85)
    s.lay(s.of('roof') * step(0.45, 0.75, s.noise(0.05, 520)) * 0.5, (0.030, 0.038, 0.020), 0.8)
    s.lay(step(0.4, 0.0, y) * s.noise(0.012, 518) * 0.8, (0.03, 0.027, 0.024), 0.85)
    a.dust(s, 0.7)
    s.color = s.color * (1 - 0.8 * clean) + was[0] * 0.8 * clean
    s.rough = s.rough * (1 - 0.7 * clean[:, 0]) + was[1] * 0.7 * clean[:, 0]
    s.glow = glow
