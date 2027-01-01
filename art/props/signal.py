"""Traffic lights on a mast arm that reaches 4.5 m toward +x. Red for cars, green for people. Post 6.2 m. Origin: middle of the post, on the ground. See signal.md."""
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded

EYES = [((2.2, 1.7, 7.6), (1.9, 3.3, 0.0), 30), ((0.9, 1.6, 1.5), (0, 1.35, 0.0), 42), ((3.0, 4.6, 2.9), (3.55, 5.65, 0.1), 46), ((0.9, 2.3, 1.7), (0.1, 2.55, 0.1), 46)]
BEVEL = 0.002
NEAR = 0.05
GLOW = 4.0
FAR = 0.25
SCALE = {'post': 1.0, 'high': 0.42, 'arm': 0.42, 'steel': 0.8, 'case': 0.9, 'visor': 0.5, 'lens': 2.0, 'button': 2.0, 'plate': 1.2, 'rubber': 0.5, 'band': 1.0, 'black': 0.3, 'walk': 2.2, 'foot': 0.7}
GRAY = '8f9592'
ARM = 5.62


def at(y):
    return 0.095 - 0.020 * y / 6.2


def strap(w, y, wide=0.019):
    r = at(y) + 0.0015
    w.lathe('band#9a9c9c', [(r - 0.001, y - wide / 2), (r + 0.0012, y - wide / 2), (r + 0.0012, y + wide / 2), (r - 0.001, y + wide / 2)], 32)


def bolt(w, r=0.014):
    w.extrude('steel', circle(r * 1.5, 16), 0, r * 0.2)
    w.extrude('steel', circle(r, 6), r * 0.2, r * 0.95)
    w.extrude('steel', circle(r * 0.55, 12), r * 0.95, r * 1.7)


def lamp(w, r, name):
    """One eye: a rim, glass full of little lamps, and a hood against the sun."""
    w.extrude('black', circle(r + 0.012, 40), 0, 0.010)
    a = np.linspace(0, 2 * np.pi, 41)
    w.tube('case#23262a', [((r + 0.008) * np.cos(q), (r + 0.008) * np.sin(q), 0.011) for q in a], 0.007, 8)
    w.extrude(f'lens#{name}', circle(r, 40), 0.008, 0.016)
    # the hood: three quarters of a pipe, cut at a slant
    t = np.linspace(np.radians(-28), np.radians(208), 31)
    inner, outer = r + 0.010, r + 0.0125
    for rr, flip in ((outer, False), (inner, True)):
        u = np.linspace(0, 1, 6)
        deep = 0.085 + 0.125 * np.clip(np.sin(t), -0.2, 1)
        v = np.array([[(rr * np.cos(q), rr * np.sin(q), 0.008 + k * d) for q, d in zip(t, deep)] for k in u]).reshape(-1, 3)
        n = np.tile(np.stack([np.cos(t), np.sin(t), 0 * t], 1), (len(u), 1)) * (-1 if flip else 1)
        m = len(t)
        i = (np.arange(len(u) - 1)[:, None] * m + np.arange(m - 1)).ravel()
        f = np.concatenate([np.stack([i, i + 1, i + m + 1], 1), np.stack([i, i + m + 1, i + m], 1)])
        w.add('visor#1c1f22', v, n, np.zeros((len(v), 2)), f[:, ::-1] if flip else f)
    d = 0.085 + 0.125 * np.clip(np.sin(t), -0.2, 1)
    w.tube('visor#1c1f22', [((inner + outer) / 2 * np.cos(q), (inner + outer) / 2 * np.sin(q), 0.008 + e) for q, e in zip(t, d)], 0.0016, 5)


def row(w):
    """Three eyes side by side in a flat case."""
    w.extrude('case#2b2f33', rounded(1.16, 0.40, 0.17, 10), -0.10, 0.0, 0.008)
    for k, name in enumerate(('1d8a5a', '8a6a14', 'ff2a1a')):
        with w.push(move((k - 1) * 0.365, 0, 0)):
            lamp(w, 0.150, name)
    for x in (-0.19, 0.19):
        w.box('steel', x - 0.025, 0.19, -0.075, x + 0.025, 0.235, -0.025, 0.003)


def build(w):
    w.box('foot#6a6a66', -0.26, 0, -0.26, 0.26, 0.03, 0.26, 0.006)
    w.box('steel', -0.18, 0.03, -0.18, 0.18, 0.052, 0.18, 0.004)
    for x in (-1, 1):
        for z in (-1, 1):
            with w.push(move(x * 0.142, 0.052, z * 0.142) @ rot_x(-90)):
                bolt(w)
    w.lathe('post#' + GRAY, [(at(0) + 0.012, 0.052), (at(0) + 0.012, 0.11), (at(0.14), 0.14)] + [(at(y), y) for y in np.linspace(0.2, 2.9, 15)], 40)
    w.lathe('high#' + GRAY, [(at(y), y) for y in np.linspace(2.9, 6.12, 8)] + [(at(6.12) + 0.005, 6.122), (at(6.2) + 0.005, 6.16), (0.03, 6.195), (0, 6.20)], 32)
    # a mat of small knobs low on the post, so that no bill sticks. It didn't help
    for r in range(11):
        for k in range(22):
            t = (k + 0.5 * (r % 2)) * 2 * np.pi / 22
            y = 0.95 + r * 0.030
            with w.push(rot_y(np.degrees(t)) @ move(0, y, at(y) - 0.0005)):
                w.extrude('knob#7c827f', circle(0.0065, 6), 0, 0.0035, 0.0)
    # the arm, with its flange, two pipes and a stay between them
    for y, r, x1 in ((ARM, 0.052, 4.50), (ARM + 0.34, 0.030, 2.30)):
        w.tube('arm#' + GRAY, [(0.02, y, 0), (1.2, y + 0.05 * (r > 0.05), 0), (x1 if r > 0.05 else 2.15, y + (0.07 if r > 0.05 else -0.22), 0)], [r, r * 0.9, r * (0.72 if r > 0.05 else 0.9)], 20)
        w.lathe('steel', [(at(y) - 0.002, y - 0.06), (at(y) + 0.010, y - 0.057), (at(y) + 0.010, y + 0.057), (at(y) - 0.002, y + 0.06)], 32)
    for x in (0.75, 1.45):
        w.tube('arm#' + GRAY, [(x, ARM + 0.03, 0), (x, ARM + 0.34 - 0.11 * x / 1.0 + 0.02, 0)], 0.014, 10)
    with w.push(move(4.505, ARM + 0.07, 0) @ rot_y(90)):
        w.extrude('arm#' + GRAY, circle(0.040, 20), 0, 0.012)
    # lights for cars: one at the arm's end, one on the post for whoever stands too far forward
    for x in (3.62,):
        with w.push(move(x, ARM + 0.065, 0.17)):
            row(w)
            for q in (-0.19, 0.19):
                w.box('steel', q - 0.02, -0.06, -0.24, q + 0.02, 0.215, -0.10, 0.003)
    # a blue name over the crossing, lit from inside, and a small camera that counts cars
    with w.push(move(2.05, ARM - 0.02, 0.055)):
        w.box('case#c4c8c6', -0.60, -0.17, -0.05, 0.60, 0.17, 0.035, 0.008)
        w.box('plate', -0.585, -0.155, 0.035, 0.585, 0.155, 0.0375, 0.001)
        for x in (-0.4, 0.4):
            w.box('steel', x - 0.02, 0.16, -0.09, x + 0.02, 0.23, 0.0, 0.003)
    with w.push(move(2.95, ARM + 0.06, 0)):
        w.tube('steel', [(0, 0.03, 0), (0, 0.26, 0)], 0.014, 10)
        with w.push(move(0, 0.30, 0.02) @ rot_x(18)):
            w.box('case#d5d7d4', -0.045, -0.045, -0.10, 0.045, 0.045, 0.15, 0.010)
            w.box('case#d5d7d4', -0.052, 0.045, -0.09, 0.052, 0.050, 0.20, 0.002)
            w.extrude('gloss#08090b', circle(0.031, 24), 0.15, 0.1515)
    # for people: a box with two windows, red above, green below, and a small roof over each
    with w.push(move(0.0, 2.55, at(2.55) + 0.13)):
        w.box('case#2b2f33', -0.18, -0.36, -0.075, 0.18, 0.36, 0.045, 0.014)
        for k, y in enumerate((0.17, -0.17)):
            w.box('walk', -0.145, y - 0.145, 0.045, 0.145, y + 0.145, 0.047, 0.0)
            for s in (-1, 1):
                w.box('visor#1c1f22', s * 0.157 - 0.0015, y - 0.05, 0.04, s * 0.157 + 0.0015, y + 0.157, 0.155, 0.0)
            w.box('visor#1c1f22', -0.1585, y + 0.155, 0.04, 0.1585, y + 0.158, 0.175, 0.0)
        for y in (-0.28, 0.28):
            w.box('steel', -0.035, y - 0.02, -0.135, 0.035, y + 0.02, -0.07, 0.003)
    for y in (2.27, 2.83):
        strap(w, y, 0.03)
    # the speaker that chirps for those who can't see it
    with w.push(move(0, 3.05, 0) @ rot_y(-35)):
        r = at(3.05)
        w.box('case#c4c8c6', -0.07, -0.07, r + 0.01, 0.07, 0.07, r + 0.09, 0.008)
        for k in range(6):
            w.box('black', -0.05, -0.045 + k * 0.016, r + 0.0902, 0.05, -0.038 + k * 0.016, r + 0.0906)
        w.box('steel', -0.02, -0.10, r - 0.004, 0.02, 0.10, r + 0.012, 0.002)
    # the button, in yellow, with a lit window over it and a raised arrow
    with w.push(move(0, 1.10, at(1.1) + 0.006)):
        w.box('steel', -0.035, -0.16, -0.012, 0.035, 0.16, 0.004, 0.002)
        w.extrude('button#e0a312', rounded(0.125, 0.245, 0.016, 6), 0.0, 0.062, 0.006)
        w.box('walk', -0.050, 0.030, 0.062, 0.050, 0.100, 0.0632, 0.0)
        w.extrude('steel', circle(0.037, 36), 0.060, 0.066, 0.0)
        for r in ((0.030, 0.066, 0.0745),):
            w.extrude('push#c8201a', circle(r[0], 36), r[1], r[2], 0.002)
    for y in (0.965, 1.235):
        strap(w, y)
    # the control box behind, as tall as a child
    with w.push(move(0, 1.62, 0) @ rot_y(180)):
        r = at(1.6)
        w.box('case#9ba19e', -0.19, -0.32, r + 0.012, 0.19, 0.32, r + 0.20, 0.008)
        w.box('case#a4aaa7', -0.182, -0.312, r + 0.198, 0.182, 0.312, r + 0.206, 0.003)
        w.box('case#9ba19e', -0.205, 0.32, r + 0.0, 0.205, 0.332, r + 0.225, 0.003)
        w.box('steel', 0.13, -0.05, r + 0.206, 0.155, 0.05, r + 0.222, 0.003)
        for y in (-0.22, 0.22):
            w.box('steel', -0.20, y - 0.02, r + 0.02, -0.185, y + 0.02, r + 0.215, 0.002)
        for x in (-0.1, 0, 0.1):
            with w.push(move(x, -0.32, r + 0.1) @ rot_x(90)):
                w.extrude('rubber#1a1a1c', circle(0.018, 14), 0, 0.026)
        w.box('steel', -0.03, -0.36, r - 0.004, 0.03, 0.36, r + 0.014, 0.002)
    for y in (1.28, 1.95):
        strap(w, y)
    w.tube('rubber#161618', bend([(0, 1.28, -0.20), (0, 1.05, -0.20), (0, 1.0, -0.09), (0, 0.15, -0.098)], 0.05, 5), 0.016, 10)
    w.tube('rubber#161618', [(0.1, 1.28, -0.2), (0.13, 1.2, -0.12), (0.112, 1.35, 0.0), (0.098, 1.7, 0.02), (0.094, 2.25, 0.03), (0.088, 3.5, 0.0), (0.085, 5.4, 0.0), (0.16, 5.50, 0.02), (0.5, 5.565, 0.03)], 0.008, 8)
    for y in (2.05, 3.5, 4.2, 4.9):
        strap(w, y, 0.008)
    for k in range(9):
        with w.push(move(0.45 + k * 0.45, ARM + 0.045 + 0.005 * k, 0) @ rot_y(90)):
            w.extrude('band#9a9c9c', circle(0.0525 - 0.0014 * k, 24), 0, 0.008)


def age(s):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    y, x, z = s.P[:, 1], s.P[:, 0], s.P[:, 2]
    p = s.of('post') + s.of('high') + s.of('arm') + s.of('knob')
    a.enamel(s, p, 2, 0.42)
    a.enamel(s, s.of('case'), 3, 0.38)
    a.zinc(s, s.of('band'))
    a.plastic(s, s.of('button') + s.of('push'), 5, 0.30)
    a.plastic(s, s.of('visor'), 6, 0.6)
    s.lay(s.of('foot'), a.tints(s) * (0.7 + 0.6 * s.noise(0.01, 9)[:, None]), 0.9)
    s.lay(s.of('gloss') + s.of('walk'), '#08090b', 0.10)
    s.lay(s.of('plate'), '#f2f3f0', 0.2)
    glow = np.zeros((len(s.P), 3), np.float32)
    def lit(pic, at_, right, wide, much, depth=0.004):
        s.glow = None
        s.stamp(pic, at_, right, (0, 1, 0), wide, depth=depth, rough=0.16, glow=1.0)
        if s.glow is not None:
            glow[:] = np.maximum(glow, s.glow * much)
    # the eyes: a honeycomb of small lamps. Only red is on
    for k, (dark, on) in enumerate((('#0b2a20', None), ('#2a2208', None), ('#3a0a06', '#ff2410'))):
        cx, cy = 3.62 + (k - 1) * 0.365, ARM + 0.065
        m = s.of('lens') * (np.hypot(x - cx, y - cy) < 0.16)
        u, v = (x - cx) / 0.0125, (y - cy) / 0.0108
        u = u + 0.5 * (np.round(v) % 2)
        dot = step(0.42, 0.24, np.hypot(u - np.round(u), v - np.round(v)))
        s.lay(m, dark, 0.14)
        s.lay(m * dot, (0.16, 0.16, 0.15), 0.10)
        if on:
            from stuff import linear
            glow += (m * (0.16 + 0.84 * dot))[:, None] * np.array(linear(on.lstrip('#')))
    # the two people in the small box, drawn with lamps
    def man(walks, ink, back):
        def draw(d, w, h):
            d.rectangle((0, 0, w, h), back)
            d.ellipse((w / 2 - 34, 40, w / 2 + 34, 108), ink)
            if walks:
                d.polygon([(165, 122), (235, 122), (250, 230), (215, 245), (160, 230)], ink)
                for a_, b_ in (((175, 135), (105, 215)), ((228, 135), (300, 205)), ((185, 225), (120, 370)), ((215, 225), (290, 365))):
                    d.line((*a_, *b_), ink, 30)
            else:
                d.rounded_rectangle((148, 120, 252, 250), 16, ink)
                d.line((152, 135, 152, 240), ink, 30)
                d.line((248, 135, 248, 240), ink, 30)
                d.rectangle((158, 240, 192, 372), ink)
                d.rectangle((208, 240, 242, 372), ink)
            for q in range(0, w, 10):
                d.line((q, 0, q, h), back, 3)
                d.line((0, q, w, q), back, 3)
        return a.label(400, 400, draw)
    face = at(2.55) + 0.13 + 0.047
    s.stamp(man(False, '#3a0d08', '#0a0606'), (0, 2.72, face), (1, 0, 0), (0, 1, 0), 0.288, depth=0.003, rough=0.12)
    lit(man(True, '#2affb0', '#04140e'), (0, 2.38, face), (1, 0, 0), 0.288, 0.9)
    def please(d, w, h):
        write(d, 'おまちください', w / 2, 30, 74, '#ff5a2a', weight=800, middle=True)
        write(d, 'WAIT', w / 2, 150, 150, '#ff5a2a', 'bebas-neue', 400, middle=True)
    lit(a.label(560, 360, please), (0, 1.165, at(1.1) + 0.006 + 0.0632), (1, 0, 0), 0.098, 0.9)
    s.stamp(a.label(560, 170, lambda d, w, h: (write(d, '押しボタン', w / 2, 6, 78, '#1a1a1c', weight=800, middle=True), write(d, 'PUSH', w / 2, 92, 74, '#1a1a1c', 'bebas-neue', 400, middle=True))), (0, 1.117, at(1.1) + 0.068), (1, 0, 0), (0, 1, 0), 0.100, depth=0.004, rough=0.4, wear=s.of('button'))
    def street(d, w, h):
        d.rectangle((0, 0, w, h), '#0c4fa0')
        d.rounded_rectangle((16, 16, w - 17, h - 17), 24, None, '#eef4ff', 9)
        write(d, '記憶銀行前', w / 2, 38, 200, '#eef4ff', weight=800, middle=True)
        write(d, 'MEMORY BANK CROSSING', w / 2, 290, 84, '#eef4ff', 'bebas-neue', 400, middle=True, gap=1.1)
    lit(a.label(1500, 400, street), (2.05, ARM - 0.02, 0.055 + 0.0375), (1, 0, 0), 1.168, 0.42)
    def box(d, w, h):
        d.rectangle((0, 0, w, h), '#f0c818')
        write(d, '信号制御', w / 2, 20, 110, '#1a1a1c', weight=800, middle=True)
        write(d, '港 K-0417', w / 2, 170, 100, '#1a1a1c', 'bebas-neue', 400, middle=True)
        write(d, '警察署 管理', w / 2, 290, 60, '#1a1a1c', weight=700, middle=True)
    back = -(at(1.6) + 0.206)
    s.stamp(a.label(560, 380, box), (0.06, 1.80, back), (-1, 0, 0), (0, 1, 0), 0.15, depth=0.004, rough=0.4)
    torn = step(0.30, 0.42, s.noise(0.014, 117))
    def sticker(text, ground, ink, f='dela-gothic-one'):
        return a.label(420, 160, lambda d, w, h: write(d, text, w / 2, 26, 92, ink, f, 400, middle=True), ground, 12)
    for text, g, ink, f, px, py, wide, tilt in (('WHO ASKED', '#f2f2ea', '#111111', 'anton', -0.07, 1.62, 0.12, 0.10), ('東港ラジオ', '#b3341c', '#f2f2ea', 'reggae-one', 0.05, 1.50, 0.13, -0.05), ('夜市 7F', '#2f9a6a', '#f2f2ea', 'dela-gothic-one', -0.10, 1.42, 0.10, 0.2), ('LISTEN', '#f2e03a', '#151515', 'anton', 0.09, 1.38, 0.09, 0.0), ('限界', '#0b0d12', '#c8ff1a', 'dela-gothic-one', -0.02, 1.70, 0.08, -0.2)):
        c = np.array([-1, tilt, 0]) / np.hypot(1, tilt)
        s.stamp(sticker(text, g, ink, f), (px, py, back), c, (c[1], -c[0], 0), wide, depth=0.004, rough=0.5, wear=torn)
    def around(pic, yy, turn, wide):
        t = np.radians(turn)
        n = np.array([np.sin(t), 0, np.cos(t)])
        s.stamp(pic, n * at(yy) + (0, yy, 0), (np.cos(t), 0, -np.sin(t)), (0, 1, 0), wide, depth=0.035, rough=0.6, wear=torn * s.of('post'), steep=0.35)
    def bill(d, w, h):
        d.rectangle((0, 0, w, h), '#e8e2ce')
        write(d, '聞こえて', w / 2, 30, 120, '#c3161c', 'dela-gothic-one', 400, middle=True)
        write(d, 'いますか', w / 2, 170, 120, '#c3161c', 'dela-gothic-one', 400, middle=True)
        for k, t in enumerate(('声のする方は', '左を向いてください', '毎週木曜 7F')):
            write(d, t, w / 2, 340 + k * 66, 50, '#1a1a1c', weight=700, middle=True)
    around(a.label(560, 580, bill), 1.55, 62, 0.16)
    around(a.label(560, 580, bill), 1.50, -70, 0.16)
    around(sticker('ギンヤンマ', '#e9e6da', '#151515', 'reggae-one'), 0.80, 20, 0.12)
    around(sticker('ねむれない', '#3a1a5a', '#e9e6da', 'mochiy-pop-one'), 0.70, -30, 0.11)
    a.sun(s, 0.6 * (1 - s.of('lens') - s.of('walk')))
    hole = a.chips(s, p + s.of('case'), seed=411, much=0.52, size=0.014, thick=0.0002)
    low = step(0.55, 0.05, y) * p
    rot = step(0.58, 0.68, low * 0.55 + s.noise(0.03, 413) * 0.6) * low
    a.rust(s, rot, 414)
    a.scratches(s, (s.of('post') + s.of('button')) * (y < 1.4), 160, seed=415, long=0.05)
    clean = np.clip(s.of('lens') + s.of('walk') + s.of('plate') + s.of('gloss'), 0, 1)[:, None]
    was = s.color.copy(), s.rough.copy()
    a.bleed(s, hole + rot, 0.22, 0.7)
    a.grime(s, 0.9)
    s.lay(step(0.4, 0.0, y) * s.noise(0.012, 418) * 0.8, (0.03, 0.027, 0.024), 0.85)
    a.dust(s, 0.9)
    s.color = s.color * (1 - 0.8 * clean) + was[0] * 0.8 * clean
    s.rough = s.rough * (1 - 0.7 * clean[:, 0]) + was[1] * 0.7 * clean[:, 0]
    s.glow = glow
