"""A bookcase with comics for people who eat alone. 0.92 x 1.28 x 0.24 m. Origin: middle of its back, on the floor. See mangashelf.md."""
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded

EYES = [((0.6, 1.15, 1.95), (0, 0.66, 0.1), 42), ((-0.12, 1.02, 0.85), (-0.16, 0.80, 0.1), 46)]
BEVEL = 0.0012
NEAR = 0.02
FAR = 0.25
SCALE = {'plank': 0.7, 'back': 0.3, 'pages': 0.4, 'spine': 0.35, 'front': 4.2, 'cover': 1.5, 'radio': 1.6, 'metal': 1.0, 'black': 0.6, 'card': 1.5}
ROWS = (0.060, 0.345, 0.630, 0.915)
SERIES = [('夜鳴き番長', '#c3161c', '#fff3d6', 'dela-gothic-one', 400), ('心の鍵', '#f4efdc', '#1a1a1c', 'shippori-mincho-b1', 800), ('モグラ探偵', '#f2b21a', '#2a1408', 'mochiy-pop-one', 400), ('月の裏の家', '#1d2a5a', '#e8ecff', 'yuji-mai', 400),
          ('鉄腕店長', '#1c7a36', '#fff200', 'reggae-one', 400), ('忘れ屋', '#e9e6da', '#a81a14', 'yuji-mai', 400), ('静かな隣人', '#3a3a40', '#d8d8d0', 'm-plus-rounded-1c', 800), ('ラーメン戦記', '#e8641c', '#ffffff', 'dela-gothic-one', 400)]
BOOKS = []


def build(w):
    BOOKS.clear()
    rng = np.random.default_rng(9)
    for i, x in enumerate((-0.46, 0.442)):
        w.box(f'plank{i}', x, 0, 0, x + 0.018, 1.215, 0.235, 0.003)
    for i, y in enumerate((*ROWS, 1.200)):
        w.box(f'plank{i + 2}', -0.442, y - 0.016, 0.006, 0.442, y, 0.230, 0.002)
    w.box('plank8', -0.442, 0.0, 0.20, 0.442, 0.044, 0.214, 0.002)
    w.box('back', -0.45, 0.02, 0.0, 0.45, 1.20, 0.006)
    n = 0
    for r, y in enumerate(ROWS):
        x = -0.438
        plan = ((0, 21), (4, 18), (2, 12)) if r == 2 else ((7, 24), (1, 9), (3, 14)) if r == 3 else ((5, 11), (2, 16), (6, 8), (0, 6)) if r == 1 else ((3, 9), (7, 9), (1, 13))
        for series, many in plan:
            vol = 1
            for _ in range(many):
                t = float(rng.uniform(0.0125, 0.0168))
                if x + t > 0.405:
                    break
                if rng.random() < 0.08:      # somebody is reading this one
                    vol += 1
                high = 0.182 if series not in (1, 3) else 0.210
                z1 = 0.152 + float(rng.normal(0, 0.006)) + (0.035 if rng.random() < 0.05 else 0)
                lean = 0.0
                with w.push(move(x + t / 2, y + 0.0005, 0) @ rot_z(lean)):
                    w.box(f'pages{series}', -t / 2 + 0.0008, 0.003, 0.020, t / 2 - 0.0008, high - 0.003, z1 - 0.002)
                    w.box('spine', -t / 2 + 0.0002, 0, 0.018, t / 2 - 0.0002, high, z1, 0.0014)
                    w.quad('front', (-t / 2 + 0.0009, 0.0006, z1 + 0.0002), (t / 2 - 0.0009, 0.0006, z1 + 0.0002), (t / 2 - 0.0009, high - 0.0006, z1 + 0.0002), (-t / 2 + 0.0009, high - 0.0006, z1 + 0.0002))
                BOOKS.append((x + t / 2, y, z1, t, high, series, vol))
                x += t + 0.0002
                vol += 1
                n += 1
        # the last one leans into the gap
        if r != 0 and x < 0.33:
            with w.push(move(x + 0.030, y + 0.001, 0) @ rot_z(13)):
                w.box('spine', -0.007, 0, 0.018, 0.007, 0.182, 0.150, 0.0014)
                w.box('pages0', -0.006, 0.003, 0.02, 0.006, 0.1795, 0.151)
    # magazines lying on the lowest shelf, a stack on top with one open, face down
    for k in range(6):
        with w.push(move(0.30, ROWS[0] + 0.0045 * k, 0.118) @ rot_y(float(rng.normal(0, 4)))):
            w.box('cover' if k == 5 else 'pages9', -0.095, 0, -0.095, 0.095, 0.0042, 0.10, 0.0008)
    for k in range(4):
        with w.push(move(-0.28, 1.200 + 0.0155 * k, 0.115) @ rot_y(float(rng.normal(8, 9)))):
            w.box('spine', -0.062, 0, -0.088, 0.062, 0.015, 0.088, 0.0012)
            w.box('pages0', -0.0605, 0.001, -0.0885, 0.0630, 0.014, 0.0885)
    with w.push(move(-0.28, 1.262, 0.115) @ rot_y(-20)):
        for s in (-1, 1):
            w.grid('cover', (0, 0, 0.088), (s * 0.118, 0, 0.088), (0, 0, -0.088), 10, 4, bend=lambda p, q, t, s=s: p * np.array([1, 0, 1]) + np.stack([0 * q, 0.022 * (1 - q) ** 1.5 + 0.001, 0 * q], 1)) if s > 0 else w.grid('cover', (-0.118, 0, 0.088), (0, 0, 0.088), (-0.118, 0, -0.088), 10, 4, bend=lambda p, q, t: p * np.array([1, 0, 1]) + np.stack([0 * q, 0.022 * q ** 1.5 + 0.001, 0 * q], 1))
    # a radio that only gets one station
    with w.push(move(0.20, 1.200, 0.115) @ rot_y(-9)):
        w.box('radio#8a1c14', -0.135, 0.006, -0.040, 0.135, 0.165, 0.040, 0.010)
        w.box('metal', -0.126, 0.018, 0.0395, 0.020, 0.152, 0.0415, 0.002)
        for k in range(13):
            for q in range(12):
                with w.push(move(-0.119 + k * 0.0110, 0.0245 + q * 0.0110, 0.0415)):
                    w.extrude('black', circle(0.0032, 8), 0, 0.0002)
        w.box('dial', 0.030, 0.096, 0.0395, 0.124, 0.150, 0.0412, 0.001)
        w.box('needle', 0.0905, 0.098, 0.0412, 0.0915, 0.148, 0.0418)
        for x_ in (0.052, 0.102):
            with w.push(move(x_, 0.052, 0.040)):
                w.extrude('metal', circle(0.018, 36), 0, 0.016, 0.0015)
                w.box('black', -0.0008, 0.004, 0.016, 0.0008, 0.016, 0.0163)
        w.tube('metal', bend([(-0.118, 0.150, 0), (-0.118, 0.205, 0), (0.118, 0.205, 0), (0.118, 0.150, 0)], 0.02, 5), 0.0045, 10)
        w.tube('metal', [(0.120, 0.165, -0.030), (0.215, 0.49, -0.045)], [0.0028, 0.0012], 8)
        for x_ in (-0.11, 0.11):
            w.box('black', x_ - 0.012, 0, -0.03, x_ + 0.012, 0.006, 0.03)
    with w.push(move(0.0, 1.10, 0.2305)):
        w.box('card', -0.11, 0.0845, 0, 0.11, 0.0985, 0.0008)


def age(s, *_):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    x, y, z = s.P.T
    a.boards(s, 'plank', 52, (0.27, 0.155, 0.075), 0.5)
    s.lay(s.of('back'), (0.10, 0.065, 0.035), 0.8)
    pg = s.of('pages')
    s.lay(pg, np.array([0.52, 0.45, 0.31]) * (0.72 + 0.5 * s.noise(0.0007, 53, 2, stretch=(1, 30, 30)))[:, None], 0.9)
    sp = s.of('spine')
    s.lay(sp, '#d8d2c0', 0.45)
    # one picture for a whole shelf: cheaper than a stamp for each of 160 books
    from PIL import Image, ImageDraw
    K = 5200
    for r, y0 in enumerate(ROWS):
        row = [b for b in BOOKS if b[1] == y0]
        def spines(d, w, h):
            for bx, _, _, t, high, series, vol in row:
                name, ground, ink, face, weight = SERIES[series]
                x0, x1, top = (bx - t / 2 + 0.442) * K, (bx + t / 2 + 0.442) * K, h - high * K
                d.rectangle((x0, top, x1, h), ground)
                m = (x0 + x1) / 2
                size = min(int((x1 - x0) * 0.84), int((high * K - 290) / (len(name) * 1.02)))
                for q, c in enumerate(name):
                    if c == 'ー':
                        d.line((m, top + 52 + q * size * 1.02 + size * 0.1, m, top + 52 + (q + 0.95) * size * 1.02), ink, max(4, size // 9))
                    else:
                        write(d, c, m, top + 36 + q * size * 1.02, size, ink, face, weight, middle=True)
                d.ellipse((m - 29, h - 184, m + 29, h - 126), ink)
                write(d, str(vol), m, h - 185, 42, ground, weight=800, middle=True)
                d.rectangle((x0, h - 80, x1, h - 62), ink)
        pic = a.label(int(0.884 * K), int(0.24 * K), spines)
        s.stamp(pic, (0, y0 + 0.12, 0.155), (1, 0, 0), (0, 1, 0), 0.884, depth=0.05, rough=0.38, wear=s.of('front'))
    # a cover's sides are as its spine
    from bake import linear
    for r, y0 in enumerate(ROWS):
        row = [b for b in BOOKS if b[1] == y0]
        tones = np.array([linear(SERIES[b[5]][1].lstrip('#')) for b in row], np.float32)
        which = np.clip(np.searchsorted([b[0] + b[3] / 2 for b in row], x - 0.0001), 0, len(row) - 1)
        s.lay(sp * (np.abs(y - y0 - 0.105) < 0.125) * (x < row[-1][0] + 0.01), tones[which], 0.4)
    # white where thumbs pull them out, yellow from smoke
    s.lay(s.of('front') * step(0.60, 0.95, s.noise(0.004, 54, 4, stretch=(1, 6, 1))) * 0.35, (0.55, 0.50, 0.40), 0.7)
    s.lay((sp + pg) * step(0.5, 0.95, s.noise(0.12, 55, 3)) * 0.25, (0.22, 0.14, 0.05), 0.7)
    co = s.of('cover')
    s.lay(co, '#e8641c', 0.4)
    s.stamp(a.label(500, 480, lambda d, w, h: (d.rectangle((0, 0, w, h), '#16343a'), write(d, '週刊 耳', w / 2, 20, 120, '#ffe48a', 'mochiy-pop-one', 400, middle=True), d.ellipse((110, 170, 390, 450), '#e8641c'), write(d, '?', w / 2, 170, 230, '#16343a', 'mochiy-pop-one', 400, middle=True))), (0.30, 0.088, 0.120), (1, 0, 0), (0, 0, -1), 0.19, depth=0.01, rough=0.4, wear=co)
    s.lay(s.of('radio'), a.tints(s), 0.3)
    s.lay(s.of('metal'), (0.60, 0.58, 0.54), 0.25, 1.0)
    s.lay(s.of('dial'), '#f4e6b0', 0.3)
    c9, s9 = np.cos(np.radians(9)), np.sin(np.radians(9))
    def dial(d, w, h):
        d.rectangle((0, 0, w, h), '#f4e6b0')
        for k in range(25):
            d.line((20 + k * (w - 40) / 24, 78, 20 + k * (w - 40) / 24, 120 if k % 4 == 0 else 100), '#2a1408', 4)
        for k, q in enumerate(('53', '60', '80', '100', '130', '160')):
            write(d, q, 40 + k * (w - 90) / 5, 18, 46, '#2a1408', 'bebas-neue', 400, middle=True)
        write(d, '夜の声 のみ', w / 2, 150, 72, '#a81a14', weight=900, middle=True)
    o = np.array([0.20 + 0.077 * c9 - 0.0412 * s9, 1.323, 0.115 + 0.077 * s9 + 0.0412 * c9])
    s.stamp(a.label(480, 270, dial), o, (c9, 0, s9), (0, 1, 0), 0.092, depth=0.004, rough=0.2, wear=s.of('dial'))
    s.lay(s.of('needle'), '#d8140c', 0.3)
    s.glow = (s.of('dial')[:, None] * s.color * 0.55).astype(np.float32)
    s.lay(s.of('card'), '#f4f1e2', 0.8)
    s.edge *= 0.6
    a.scratches(s, s.of('plank'), 90, seed=56, long=0.06)
    a.grime(s, 0.45)
    a.dust(s, 0.9)
