"""Arcade cabinets: one shape of pressed steel and wood with a picture tube, a board with two sticks, and a game that nobody else has. Each game's file in art/props says which one it is.

  Front toward +z. 0.74 x 1.72 x 0.80 m. Origin: middle of its foot.
"""
import numpy as np
from kit import ball, circle, move, rot_x, rot_y, rot_z, rounded

# name on top, name in the city's script, body, trim, and the color its name is lit in
GAMES = [
    dict(top='MIND LINE', says='マインドライン', body='#1a1c24', trim='#ff2f7e', hue='#ff3f8e', ink='#fff2f8'),
    dict(top='MOLE', says='モグラ探偵', body='#2a1712', trim='#ffb21a', hue='#ffb21a', ink='#2a1408'),
    dict(top='LAST BUS', says='終バス', body='#101d2a', trim='#35d0ff', hue='#35d0ff', ink='#06202c'),
    dict(top='FORGET', says='忘却', body='#e4e0d2', trim='#2aa85a', hue='#7dff9a', ink='#06280f'),
]
SCALE = {'side': 0.8, 'body': 0.6, 'deck': 1.3, 'tube': 2.3, 'marquee': 1.5, 'black': 0.4, 'steel': 0.9, 'knob': 1.3, 'key': 1.6, 'trim': 0.6, 'card': 1.8, 'back': 0.2, 'foot': 0.2}
EYES = [((0.75, 1.55, 2.05), (0, 0.92, 0), 42), ((0.10, 1.48, 0.98), (0.0, 1.05, 0.0), 50)]
W = 0.37
# the cheek from the side: z, y
CHEEK = [(-0.38, 0.03), (0.30, 0.03), (0.30, 0.70), (0.385, 0.80), (0.385, 0.855), (0.13, 0.985), (-0.005, 1.395), (0.155, 1.47), (0.185, 1.50), (0.160, 1.70), (0.13, 1.715), (-0.38, 1.715)]
GLASS = ((0.112, 0.990), (-0.018, 1.392))      # the screen's foot and its top: z, y


def build(w):
    for s in (-1, 1):
        with w.push(move(s * W, 0, 0) @ rot_y(-90)):
            # turned so that the outline's x is z
            w.extrude('side', [(z, y) for z, y in CHEEK], -0.011, 0.011, 0.003)
            # a strip of soft plastic along its edge
        line = [(s * W, y, z) for z, y in CHEEK[1:-1]]
        w.tube('trim', line, 0.0085, 8)
    x = W - 0.011
    w.box('back', -x, 0.06, -0.375, x, 1.70, -0.355)
    w.box('body', -x, 1.690, -0.355, x, 1.706, 0.13, 0.002)
    w.box('foot', -x, 0.0, -0.33, x, 0.05, 0.25)
    w.box('body', -x, 0.05, 0.270, x, 0.700, 0.288, 0.003)
    w.quad('body', (-x, 0.698, 0.288), (x, 0.698, 0.288), (x, 0.800, 0.376), (-x, 0.800, 0.376))
    w.box('trim', -x, 0.798, 0.366, x, 0.846, 0.380, 0.005)
    # the board: slopes up to the glass
    a, b = np.array([0.380, 0.846]), np.array([0.128, 0.974])
    d = b - a
    long = float(np.hypot(*d))
    tilt = float(np.degrees(np.arctan2(d[1], -d[0])))
    with w.push(move(0, a[1], a[0]) @ rot_x(-90 + tilt)):
        # from here x is x, y runs up the board, z stands on it
        w.box('deck', -x, 0, -0.006, x, long, 0.004, 0.001)
        for p, k in ((-0.18, 0), (0.17, 1)):
            with w.push(move(p - 0.085, 0.135, 0.004)):
                w.extrude('black', circle(0.030, 30), 0, 0.0022, 0.0008)
                w.extrude('steel', circle(0.016, 24), 0.002, 0.0035, 0.0005)
                lean = (9, -5)[k]
                with w.push(rot_x(-4) @ rot_y(lean)):
                    w.tube('steel', [(0, 0, 0), (0, 0, 0.052)], 0.0048, 12)
                    ball(w, 'knob', 0.0175, (0, 0, 0.064), 26)
            # six buttons in an arc for the right hand
            for q in range(6):
                c, r = q % 3, q // 3
                bx, by = p - 0.012 + c * 0.037, 0.150 - r * 0.040 + (0.006, 0.014, 0.010)[c]
                with w.push(move(bx, by, 0.004)):
                    w.extrude(f'key{k * 6 + q}', circle(0.0155, 30), 0, 0.0045, 0.0012)
                    w.extrude(f'key{k * 6 + q}', circle(0.0118, 28), 0.0045, 0.0085 - (0.002 if (k, q) == (0, 2) else 0), 0.0015)
        for p, k in ((-0.03, 0), (0.03, 1)):
            with w.push(move(p, long - 0.028, 0.004)):
                w.extrude('steel', circle(0.0135, 26), 0, 0.003, 0.0008)
                w.extrude(f'key{12 + k}', circle(0.0105, 24), 0.003, 0.0065, 0.001)
        for p, q in ((-x + 0.02, 0.02), (x - 0.02, 0.02), (-x + 0.02, long - 0.02), (x - 0.02, long - 0.02)):
            with w.push(move(p, q, 0.004)):
                w.extrude('steel', circle(0.0048, 14), 0, 0.0016, 0.0006)
    # the tube behind its black frame, a little round
    (z0, y0), (z1, y1) = GLASS
    up = np.array([0, y1 - y0, z1 - z0])
    tall = float(np.linalg.norm(up)); up /= tall
    out = np.array([0, -up[2], up[1]])
    def at(u, v, h):
        return np.array([0, y0, z0]) + up * v + np.array([u, 0, 0]) + out * h
    X, B, T = 0.272, 0.030, tall - 0.014
    w.grid('tube', at(-X, B, 0), at(X, B, 0), at(-X, T, 0), 22, 18, bend=lambda p, s, t: p + out * (-0.030 + 0.016 * (1 - (2 * s - 1) ** 2) * (1 - (2 * t - 1) ** 2))[:, None])
    for a0, b0, a1, b1, inner in (((-x, 0), (x, 0), (X, B), (-X, B), 0), ((x, 0), (x, tall), (X, T), (X, B), 0), ((x, tall), (-x, tall), (-X, T), (X, T), 0), ((-x, tall), (-x, 0), (-X, B), (-X, T), 0)):
        w.quad('bezel', at(*a0, 0), at(*b0, 0), at(*a1, -0.033), at(*b1, -0.033))
    w.box('back', -x, 0.960, 0.085, x, 0.992, 0.118)
    # under the light: a grille for the loudspeakers, then the name
    w.quad('body', (-x, 1.394, -0.016), (x, 1.394, -0.016), (x, 1.474, 0.152), (-x, 1.474, 0.152))
    m0, m1 = np.array([1.496, 0.172]), np.array([1.692, 0.148])
    w.box('black', -x, 1.474, 0.10, x, 1.497, 0.176, 0.002)
    w.quad('marquee', (-x, m0[0], m0[1]), (x, m0[0], m0[1]), (x, m1[0], m1[1]), (-x, m1[0], m1[1]))
    for yy, zz in ((m0[0], m0[1]), (m1[0], m1[1])):
        w.box('steel', -x, yy - 0.006, zz - 0.008, x, yy + 0.006, zz + 0.005, 0.002)
    # the door for coins
    with w.push(move(0, 0.43, 0.288)):
        w.extrude('steel', rounded(0.30, 0.27, 0.010, 4), 0, 0.004, 0.001)
        for s in (-1, 1):
            with w.push(move(s * 0.07, 0.03, 0.004)):
                w.extrude('black', rounded(0.072, 0.13, 0.006, 4), 0, 0.006, 0.002)
                w.extrude('coin', rounded(0.034, 0.042, 0.003, 3, 0, 0.026), 0.006, 0.012, 0.002)
                w.box('black', -0.0016, 0.014, 0.012, 0.0016, 0.038, 0.0123)
                w.extrude('steel', rounded(0.046, 0.042, 0.004, 3, 0, -0.034), 0.006, 0.008, 0.001)
                w.box('black', -0.018, -0.050, 0.008, 0.018, -0.020, 0.0083)
        with w.push(move(0, -0.095, 0.004)):
            w.extrude('steel', circle(0.010, 22), 0, 0.005, 0.001)
            w.box('black', -0.001, -0.0045, 0.005, 0.001, 0.0045, 0.0054)
    for k in range(7):
        w.box('black', -0.12, 0.13 + k * 0.016, 0.288, 0.12, 0.1375 + k * 0.016, 0.2886)
    w.box('card', 0.16, 0.60, 0.288, 0.30, 0.68, 0.2888, 0.0004)


def scene(d, w, h, n, g):
    """What runs on the tube."""
    from type import write
    rng = np.random.default_rng(40 + n)
    px = 6
    def dot(x, y, a, b, c):
        d.rectangle((int(x) * px, int(y) * px, int(x + a) * px - 1, int(y + b) * px - 1), c)
    a, b = w // px, h // px
    if n == 0:       # thoughts fly at you as words, and you thread a line between them
        d.rectangle((0, 0, w, h), '#06040e')
        for k in range(15):
            y = h * (0.52 + 0.48 * (k / 14) ** 2)
            d.line((0, y, w, y), '#3a1a6a', 3)
        for k in range(-12, 13):
            d.line((w / 2 + k * 26, h * 0.52, w / 2 + k * 170, h), '#3a1a6a', 3)
        d.pieslice((w * 0.30, h * 0.16, w * 0.70, h * 0.16 + w * 0.40), 180, 360, '#ff3f8e')
        for k in range(6):
            d.rectangle((w * 0.28, h * (0.33 + k * 0.032), w * 0.72, h * (0.338 + k * 0.034)), '#06040e')
        for t, x, y, s, c in (('腹へった', 0.10, 0.30, 62, '#9fe8ff'), ('帰りたい', 0.70, 0.38, 74, '#ffe27a'), ('誰？', 0.24, 0.56, 110, '#ffffff'), ('眠い', 0.80, 0.62, 130, '#9fe8ff'), ('見るな', 0.06, 0.74, 150, '#ff6a9a')):
            write(d, t, w * x, h * y, s, c, 'dela-gothic-one', 400)
        pts = [(w * 0.5, h), (w * 0.46, h * 0.86), (w * 0.60, h * 0.74), (w * 0.52, h * 0.62), (w * 0.55, h * 0.53)]
        d.line(pts, '#7dfff0', 18, 'curve'); d.line(pts, '#ffffff', 6, 'curve')
    elif n == 1:     # a mole with a lamp in a dark house, as big blocks
        d.rectangle((0, 0, w, h), '#140c08')
        for y in range(0, b, 8):
            for x in range(0, a, 14):
                dot(x + (y // 8 % 2) * 7, y, 13, 7, '#2a1a10' if rng.random() < 0.8 else '#3a2414')
        dot(0, b * 0.82, a, b * 0.18, '#5a3a1c'); dot(0, b * 0.82, a, 2, '#8a5a2a')
        cx, cy = a * 0.36, b * 0.82
        d.polygon([(cx * px + 70, (cy - 22) * px), (w, (cy - 52) * px), (w, cy * px)], '#6a5a20')
        for y in range(28):
            r = 11 * np.sqrt(max(0, 1 - ((y - 15) / 15.5) ** 2))
            dot(cx - r, cy - 28 + y, 2 * r, 1, '#3c2c26')
        dot(cx + 8, cy - 18, 5, 4, '#ff8aa0'); dot(cx + 1, cy - 20, 4, 4, '#ffffff'); dot(cx + 3, cy - 19, 2, 2, '#000000')
        dot(cx - 12, cy - 30, 24, 3, '#8a6a3a'); dot(cx - 7, cy - 38, 15, 8, '#8a6a3a'); dot(cx - 7, cy - 32, 15, 2, '#c3161c')
        dot(cx + 9, cy - 12, 9, 3, '#3c2c26'); dot(cx + 17, cy - 15, 5, 8, '#ffe27a')
        x0 = a * 0.74
        dot(x0, cy - 34, 20, 34, '#4a2a14'); dot(x0 + 2, cy - 32, 16, 32, '#1a0e08'); dot(x0 + 7, cy - 22, 2, 2, '#ff3a1c'); dot(x0 + 12, cy - 22, 2, 2, '#ff3a1c')
        d.rectangle((0, 0, w, 118), '#000000')
        write(d, '手がかり 3/8', 34, 20, 66, '#ffe27a', weight=900); write(d, 'たべた 5', w - 330, 20, 66, '#ff8aa0', weight=900)
        write(d, 'だれかが 考えている…', w / 2, 150, 62, '#ffffff', weight=900, middle=True)
    elif n == 2:     # the last bus, seen from behind its wheel
        for k in range(h // 2):
            q = k / (h / 2)
            d.line((0, k, w, k), (int(6 + 20 * q), int(10 + 20 * q), int(34 + 46 * q)))
        x = 0
        while x < w:
            s = int(rng.integers(40, 120)); t = int(h * rng.uniform(0.18, 0.42))
            d.rectangle((x, t, x + s, h / 2), '#070b18')
            for _ in range(s // 7):
                i, j = x + int(rng.integers(6, s - 6)), t + int(rng.integers(8, max(10, h // 2 - t)))
                d.rectangle((i, j, i + 7, j + 9), ('#ffcf70', '#7fe0ff', '#ff6aa8')[int(rng.integers(3))])
            x += s
        d.rectangle((0, h / 2, w, h), '#0c1420')
        d.polygon([(w * 0.47, h / 2), (w * 0.53, h / 2), (w * 1.1, h), (w * -0.1, h)], '#1c2430')
        for k in range(6):
            q0, q1 = (k / 6) ** 2, ((k + 0.5) / 6) ** 2
            y0, y1 = h * (0.5 + 0.5 * q0), h * (0.5 + 0.5 * q1)
            d.polygon([(w / 2 - 1 - 9 * q0, y0), (w / 2 + 1 + 9 * q0, y0), (w / 2 + 1 + 9 * q1, y1), (w / 2 - 1 - 9 * q1, y1)], '#ffe27a')
        d.rounded_rectangle((w * 0.40, h * 0.40, w * 0.545, h * 0.60), 12, '#c3361c'); d.rectangle((w * 0.415, h * 0.425, w * 0.53, h * 0.50), '#ffe8b0')
        for k in (0.425, 0.505):
            d.ellipse((w * k, h * 0.545, w * k + 24, h * 0.545 + 24), '#ff2a1a')
        d.arc((w * 0.18, h * 0.80, w * 0.82, h * 1.55), 180, 360, '#04060a', 46)
        write(d, '03:59', w * 0.5, 30, 130, '#ff3a2a', 'bebas-neue', 400, middle=True)
        write(d, '乗客 1', 40, 40, 70, '#7fe0ff', weight=900); write(d, '降ります', w - 320, 40, 70, '#ffe27a', weight=900)
    else:            # blocks fall, and every row you fill is a day you lose
        d.rectangle((0, 0, w, h), '#04140a')
        s = h // 21
        x0 = w * 0.30
        cols = ['#7dff9a', '#ffe27a', '#ff6aa8', '#6ad0ff', '#ffffff']
        d.rectangle((x0 - 8, 10, x0 + 10 * s + 8, h - 10), '#020a05', '#7dff9a', 6)
        days = '月火水木金土日朝夜昼春夏秋冬母友名声顔夢'
        for r in range(8):
            for c in range(10):
                if rng.random() < 0.80 - 0.07 * (7 - r) and (r, c) != (6, 4):
                    x, y = x0 + c * s, h - 14 - (8 - r) * s
                    d.rectangle((x + 2, y + 2, x + s - 3, y + s - 3), cols[int(rng.integers(5))])
                    write(d, days[int(rng.integers(len(days)))], x + s / 2, y - 1, int(s * 0.74), '#04140a', weight=900, middle=True)
        for c, r in ((4, 6), (4, 7), (4, 8), (5, 8)):
            x, y = x0 + c * s, 16 + (r - 1) * s
            d.rectangle((x + 2, y + 2, x + s - 3, y + s - 3), '#ff6aa8'); write(d, '母', x + s / 2, y - 1, int(s * 0.74), '#04140a', weight=900, middle=True)
        write(d, '忘れた日', 26, 60, 58, '#7dff9a', weight=900); write(d, '1204', 26, 130, 130, '#ffffff', 'bebas-neue', 400)
        write(d, '次', w - 190, 60, 70, '#7dff9a', weight=900)
        for c, r in ((0, 0), (1, 0), (0, 1), (1, 1)):
            d.rectangle((w - 200 + c * s, 160 + r * s, w - 203 + (c + 1) * s, 157 + (r + 1) * s), '#ffe27a')
        write(d, '残り', 26, h - 250, 58, '#ffe27a', weight=900); write(d, '？', 50, h - 190, 130, '#ffe27a', weight=900)


def art(d, w, h, n, g, name=True):
    """The picture on its cheeks."""
    from type import write
    d.rectangle((0, 0, w, h), g['body'])
    hue, trim = g['hue'], g['trim']
    if n == 0:
        for k in range(9):
            pts = [(w * (0.1 + 0.8 * t) + 60 * np.sin(t * 7 + k * 0.5), h * (0.95 - 0.9 * t) + k * 26) for t in np.linspace(0, 1, 30)]
            d.line(pts, (hue, '#35d0ff', '#ffffff')[k % 3], 14 if k % 3 == 0 else 6, 'curve')
        d.ellipse((w * 0.24, h * 0.24, w * 0.80, h * 0.24 + w * 0.56), '#ffffff'); d.ellipse((w * 0.38, h * 0.29, w * 0.66, h * 0.29 + w * 0.28), hue); d.ellipse((w * 0.46, h * 0.32, w * 0.58, h * 0.32 + w * 0.12), '#101018')
    elif n == 1:
        d.polygon([(w * 0.42, h * 0.46), (w * 1.0, h * 0.16), (w * 1.0, h * 0.66)], '#6a4a14')
        d.ellipse((w * 0.08, h * 0.38, w * 0.72, h * 0.98), '#4a362e')
        d.ellipse((w * 0.50, h * 0.50, w * 0.68, h * 0.50 + w * 0.15), '#ff8aa0')
        for q in (0.26, 0.46):
            d.ellipse((w * q, h * 0.44, w * q + w * 0.13, h * 0.44 + w * 0.13), '#ffffff'); d.ellipse((w * q + w * 0.05, h * 0.455, w * q + w * 0.10, h * 0.455 + w * 0.05), '#1a1008')
        d.rectangle((w * 0.02, h * 0.385, w * 0.80, h * 0.42), '#c89a4a'); d.rounded_rectangle((w * 0.18, h * 0.25, w * 0.62, h * 0.40), 30, '#c89a4a'); d.rectangle((w * 0.18, h * 0.355, w * 0.62, h * 0.385), '#a81a14')
    elif n == 2:
        d.ellipse((w * 0.30, h * 0.14, w * 0.86, h * 0.14 + w * 0.56), '#ffe8a8')
        d.polygon([(0, h * 0.72), (w * 0.72, h * 0.46), (w * 0.78, h * 0.46), (w, h * 0.98), (0, h * 0.98)], '#24384c')
        d.polygon([(w * 0.30, h * 0.74), (w * 0.745, h * 0.462), (w * 0.755, h * 0.462), (w * 0.50, h * 0.90)], '#ffe27a')
        d.rounded_rectangle((w * 0.10, h * 0.40, w * 0.62, h * 0.64), 30, '#c3361c'); d.rectangle((w * 0.15, h * 0.435, w * 0.57, h * 0.51), '#ffe8b0')
        for q in (0.18, 0.44):
            d.ellipse((w * q, h * 0.60, w * q + w * 0.13, h * 0.60 + w * 0.13), '#0a0c10')
        d.ellipse((w * 0.33, h * 0.445, w * 0.33 + w * 0.06, h * 0.445 + w * 0.06), '#2a2018')
    else:
        rng = np.random.default_rng(3)
        s = w // 7
        for k in range(30):
            c, r = int(rng.integers(0, 7)), int(rng.integers(0, 15))
            t = 1 - r / 16
            if rng.random() < t + 0.15:
                d.rectangle((c * s + 6, h - (16 - r) * s, c * s + s - 6, h - (16 - r) * s + s - 12), ('#2aa85a', '#ffcf3a', '#ff6aa8', '#6ab8e8')[int(rng.integers(4))])
                write(d, '月火水木金土日母友夢'[int(rng.integers(10))], c * s + s / 2, h - (16 - r) * s + 2, int(s * 0.66), g['body'], weight=900, middle=True)
    if name:
        write(d, g['says'], w * 0.90 if n != 0 else w * 0.12, h * 0.05 if n != 1 else h * 0.03, int(w * 0.17), trim, 'dela-gothic-one', 400, vertical=True)


def age(s, n):
    import wear as a
    from wear import step
    from type import write
    g = GAMES[n]
    a.basics(s)
    x, y, z = s.P.T
    sd = s.of('side')
    s.lay(sd, g['body'], 0.35)
    for k in (-1, 1):
        s.stamp(a.label(900, 1960, lambda d, w, h: art(d, w, h, n, g)), (k * (W + 0.011), 0.87, -0.02), (0, 0, -k), (0, 1, 0), 0.78, depth=0.006, rough=0.32, wear=sd)
    s.lay(s.of('body'), g['body'], 0.45)
    s.high += s.of('body') * (s.noise(0.0011, 41, 2) - 0.5) * 0.00006
    s.lay(s.of('back') + s.of('foot') + s.of('bezel'), (0.02, 0.02, 0.022), 0.55)
    s.lay(s.of('trim'), g['trim'], 0.35)
    s.lay(s.of('deck'), '#16171b', 0.35)
    s.lay(s.of('knob'), '#b3120e' if n != 3 else '#f2c21a', 0.12)
    s.lay(s.of('coin'), '#c3361c', 0.3)
    s.lay(s.of('card'), '#f2ead0', 0.8)
    tones = ('#c3161c', '#f2b21a', '#1763b5', '#1c7a36', '#e8e8e4', '#15151a')
    for q in range(14):
        m = (s.mat == s.names.index(f'key{q}')).astype(np.float32)
        s.lay(m, tones[(q + n) % 6] if q < 12 else '#e8e8e4', 0.16)
    # the board's own print
    a0, b0 = np.array([0.380, 0.846]), np.array([0.128, 0.974])
    mid = (a0 + b0) / 2
    up = np.array([0, b0[1] - a0[1], b0[0] - a0[0]]); long = np.linalg.norm(up); up /= long
    def deck(d, w, h):
        d.rectangle((0, 0, w, h), '#16171b')
        for k in range(5):
            d.line([(0, h * (0.2 + k * 0.05)), (w * 0.34, h * (0.2 + k * 0.05)), (w * 0.5, h * (0.66 + k * 0.05)), (w, h * (0.66 + k * 0.05))], (g['trim'], '#3a3c44')[k % 2], 5)
        for p, t in ((0.245, '1P'), (0.725, '2P')):
            write(d, t, w * p, h * 0.10, 70, g['trim'], 'bebas-neue', 400, middle=True)
            for q, c in enumerate(('思', '聴', '忘', '見', '話', '逃')):
                write(d, c, w * (p - 0.012 + (q % 3) * 0.052), h * (0.30 + (q // 3) * 0.44), 34, '#d8d8d2', weight=800, middle=True)
        write(d, '1P　スタート　2P', w / 2, h * 0.215, 30, '#d8d8d2', weight=800, middle=True)
    s.stamp(a.label(1440, 560, deck), (0, mid[1], mid[0]), (1, 0, 0), up, 0.718, depth=0.012, rough=0.3, wear=s.of('deck'))
    hands = np.zeros(len(x))
    for p in (-0.265, 0.085, -0.145, 0.205):
        hands = np.maximum(hands, np.exp(-((x - p) ** 2 + (z - 0.27) ** 2) / 0.0035))
    s.lay(s.of('deck') * hands * s.noise(0.006, 42, 4) * 0.75, (0.16, 0.16, 0.16), 0.55)
    # two burns from cigarettes, from when that was allowed
    for p, q in ((-0.33, 0.33), (0.31, 0.345)):
        s.lay(s.of('deck') * step(0.011, 0.004, np.hypot(x - p, (z - q) * 0.5)) * 0.9, (0.05, 0.02, 0.008), 0.8)
    glow = np.zeros((len(x), 3), np.float32)
    (z0, y0), (z1, y1) = GLASS
    up = np.array([0, y1 - y0, z1 - z0]); tall = np.linalg.norm(up); up /= tall
    c = np.array([0, y0, z0]) + up * (0.030 + tall - 0.014) / 2
    s.glow = None
    s.stamp(a.label(1260, 882, lambda d, w, h: scene(d, w, h, n, g)), c, (1, 0, 0), up, 0.544, depth=0.08, rough=0.08, wear=s.of('tube'), glow=1.0)
    if s.glow is not None:
        v = (s.P - c) @ up
        r = np.maximum(np.abs(x) / 0.272, np.abs(v) / 0.19)
        line = 0.80 + 0.20 * np.cos(v * 2 * np.pi / 0.0034)
        glow += s.glow * (line * step(1.02, 0.90, r) * (1.05 - 0.25 * r ** 2))[:, None]
        s.color *= (1 - 0.85 * s.of('tube'))[:, None]
    s.glow = None
    def head(d, w, h):
        d.rectangle((0, 0, w, h), g['hue'])
        for k in range(14):
            d.polygon([(w / 2, h * 1.5), (w * (k / 13.0) * 1.6 - w * 0.3, -20), (w * ((k + 0.5) / 13.0) * 1.6 - w * 0.3, -20)], '#ffffff' if n == 0 else g['trim'] if n == 3 else '#ffe9b0' if n == 1 else '#a8ecff')
        write(d, g['top'], w / 2 + 6, 22, 250, '#000000', 'russo-one', 400, middle=True)
        write(d, g['top'], w / 2, 14, 250, g['ink'] if n else '#1a0410', 'russo-one', 400, middle=True)
        write(d, g['says'], w / 2, h - 108, 78, g['ink'] if n else '#1a0410', weight=900, middle=True)
    s.stamp(a.label(1440, 396, head), (0, 1.594, 0.160), (1, 0, 0), (0, 0.9926, -0.1215), 0.718, depth=0.01, rough=0.15, wear=s.of('marquee'), glow=1.0)
    if s.glow is not None:
        glow += s.glow * (0.62 + 0.38 * np.exp(-((y - 1.594) / 0.055) ** 2))[:, None]
    for k in (-1, 1):
        s.stamp(a.label(240, 300, lambda d, w, h: (d.rectangle((0, 0, w, h), '#c3361c'), write(d, '100', w / 2, 20, 150, '#fff2d0', 'bebas-neue', 400, middle=True), write(d, '円', w / 2, 180, 90, '#fff2d0', weight=900, middle=True))), (k * 0.07, 0.486, 0.300), (1, 0, 0), (0, 1, 0), 0.030, depth=0.004, rough=0.3, wear=s.of('coin'))
        glow += (s.of('coin') * 0.5)[:, None] * s.color
    s.stamp(a.label(700, 400, lambda d, w, h: (write(d, ('記録 田中 99,999', '犯人はモグラです', '降りた人はいません', '遊んだ記憶は消えます')[n], w / 2, 50, 74, '#1a1a1c', 'yuji-mai', 400, middle=True), write(d, ('抜けるものなら', '（ネタバレ）', '運転手より', '店は責任を負いません')[n], w / 2, 200, 66, '#a81a14', 'yuji-mai', 400, middle=True))), (0.23, 0.64, 0.2888), (1, 0, 0), (0, 1, 0), 0.136, depth=0.003, rough=0.8, wear=s.of('card'))
    s.glow = None
    s.edge *= 0.6
    hole = a.chips(s, sd + s.of('body'), seed=45 + n, much=0.5, size=0.009, thick=0.0002, bare=(0.16, 0.10, 0.055))
    a.scratches(s, sd + s.of('body') + s.of('deck'), 200, seed=46, long=0.05)
    shut = 1 - 0.85 * np.clip(s.of('tube') + s.of('marquee'), 0, 1)
    s.lay(step(0.30, 0.03, y) * s.noise(0.02, 47) * 0.55, (0.035, 0.03, 0.025), 0.7)
    a.grime(s, 0.5 * shut)
    a.dust(s, 0.9 * shut)
    s.glow = glow
