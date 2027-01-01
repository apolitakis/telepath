"""A glass-door fridge for beer, the kind a brewery lends to a bar. 0.62 x 1.88 x 0.60 m. Front toward +z, back at z = 0. See beerfridge.md."""
import numpy as np
import kitchen as k_
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded

EYES = [((0.75, 1.5, 2.4), (0, 0.93, 0.3), 42), ((0.18, 1.30, 1.35), (0.0, 1.02, 0.4), 46)]
BEVEL = 0.002
NEAR = 0.03
FAR = 0.3
SCALE = {'paint': 0.7, 'door': 0.8, 'header': 1.3, 'steel': 0.9, 'black': 0.4, 'note': 1.5, 'foot': 0.3, 'rubber': 0.5}
SCALE_IN = {'wall': 0.25, 'wire': 0.3, 'glass': 1.0, 'led': 0.3}
X, Y0, Y1 = 0.252, 0.285, 1.585
BACK, GLASS, D = 0.075, 0.566, 0.60
FLOORS = (0.305, 0.625, 0.875, 1.115, 1.355)
CANS = ('night', 'pulse', 'melon', 'night', 'lemon', 'plum', 'black')
PETS = ('tea', 'barley', 'water', 'jasmine', 'mute', 'barley', 'cola')


def frame(w, mat, x0, y0, x1, y1, wide, z0, z1, bevel=0.002):
    w.box(mat, x0 - wide, y0 - wide, z0, x0, y1 + wide, z1, bevel)
    w.box(mat, x1, y0 - wide, z0, x1 + wide, y1 + wide, z1, bevel)
    w.box(mat, x0, y0 - wide, z0, x1, y0, z1, bevel)
    w.box(mat, x0, y1, z0, x1, y1 + wide, z1, bevel)


def build(w):
    white = 'paint#d9dad4'
    # a cabinet that is open in front
    w.box(white, -0.31, 0.06, 0, -X - 0.006, 1.64, 0.535, 0.006)
    w.box(white, X + 0.006, 0.06, 0, 0.31, 1.64, 0.535, 0.006)
    w.box(white, -X - 0.006, 0.06, 0, X + 0.006, Y0 - 0.004, 0.535, 0.004)
    w.box(white, -X - 0.006, Y1 + 0.004, 0, X + 0.006, 1.64, 0.535, 0.004)
    w.box(white, -X - 0.006, Y0 - 0.004, 0, X + 0.006, Y1 + 0.004, 0.05)
    w.box('header', -0.31, 1.643, 0.03, 0.31, 1.88, 0.585, 0.014)
    for s in (-1, 1):
        for z in (0.06, 0.50):
            with w.push(move(s * 0.27, 0, z) @ rot_x(-90)):
                w.extrude('foot', circle(0.022, 18), 0, 0.062)
    # the door: an aluminum frame with a rubber lip, hinges, a long handle
    frame(w, 'door', -X, Y0, X, Y1, 0.046, 0.542, D, 0.005)
    frame(w, 'rubber', -X, Y0, X, Y1, 0.006, 0.536, D - 0.006, 0.001)
    frame(w, 'rubber', -X - 0.004, Y0 - 0.004, X + 0.004, Y1 + 0.004, 0.034, 0.534, 0.543, 0.001)
    for y in (0.232, 1.628):
        w.box('steel', 0.235, y, 0.52, 0.300, y + 0.010, D - 0.004, 0.002)
    w.tube('steel', bend([(-0.275, 0.80, D - 0.002), (-0.275, 0.80, D + 0.038), (-0.275, 1.20, D + 0.038), (-0.275, 1.20, D - 0.002)], 0.016, 5), 0.0085, 14)
    # a grille for the machine below, one slat bent by a boot
    w.box('black', -0.285, 0.075, 0.535, 0.285, 0.225, 0.540)
    for k in range(11):
        y = 0.082 + k * 0.013
        hit = 0.016 * np.exp(-((k - 4) / 1.5) ** 2)
        xs = np.linspace(-0.285, 0.285, 23)
        w.tube('steel', [(q, y - 0.3 * hit * np.exp(-((q - 0.07) / 0.05) ** 2), 0.552 - hit * np.exp(-((q - 0.07) / 0.05) ** 2)) for q in xs], 0.0036, 6)
    with w.push(move(0.245, 0.263, D)):
        w.extrude('steel', circle(0.0095, 22), 0, 0.005, 0.001)
        w.box('black', -0.0009, -0.004, 0.005, 0.0009, 0.004, 0.0053)
    # what hangs on it: a bottle opener on a string, a note, a magnet
    w.tube('string', [(0.275, 1.56, D + 0.001), (0.276, 1.40, D + 0.003), (0.274, 1.245, D + 0.003)], 0.0012, 5)
    with w.push(move(0.274, 1.195, D + 0.002) @ rot_z(4)):
        w.extrude('steel', rounded(0.022, 0.100, 0.009, 5), 0, 0.0022, 0.0005)
        w.extrude('black', circle(0.0075, 16, 0, -0.032), 0.0022, 0.0024)
    # a crate's worth of things on top
    with w.push(move(0.10, 1.88, 0.27) @ rot_y(7)):
        for k, (a, b, h) in enumerate(((0.32, 0.24, 0.10), (0.27, 0.20, 0.075))):
            y = (0, 0.1005)[k]
            w.box('card', -a / 2, y, -b / 2, a / 2, y + h, b / 2, 0.003)
            w.box('tape', -a / 2 - 0.0005, y + 0.012, -0.024, a / 2 + 0.0005, y + h + 0.0006, 0.024)
    from goods import behind
    behind(w, -0.9)


def inside(w):
    from goods import put
    k_.SHELF.clear()
    c = 'wall#c9d0d2'
    w.quad(c, (-X, Y0, BACK), (X, Y0, BACK), (X, Y1, BACK), (-X, Y1, BACK))
    for s in (-1, 1):
        x = s * X
        q = [(x, Y0, BACK), (x, Y0, GLASS), (x, Y1, GLASS), (x, Y1, BACK)]
        w.quad(c, *(q if s > 0 else q[::-1]))
        w.box('led', *sorted((x - s * 0.009, x - s * 0.001))[:1], Y0 + 0.02, 0.535, max(x - s * 0.009, x - s * 0.001), Y1 - 0.02, 0.548, 0.001)
    w.quad(c, (-X, Y1, BACK), (X, Y1, BACK), (X, Y1, GLASS), (-X, Y1, GLASS))
    w.quad(c, (-X, Y0, GLASS), (X, Y0, GLASS), (X, Y0, BACK), (-X, Y0, BACK))
    rng = np.random.default_rng(12)
    goods, n = [], 0
    for r, y in enumerate(FLOORS):
        # shelves of white wire, with a strip for prices
        for k in range(21):
            x = -X + 0.012 + k * (2 * X - 0.024) / 20
            w.tube('wire', [(x, y - 0.003, BACK + 0.01), (x, y - 0.003, 0.518)], 0.0018, 5)
        for z in (BACK + 0.02, 0.28, 0.518):
            w.tube('wire', [(-X + 0.004, y - 0.006, z), (X - 0.004, y - 0.006, z)], 0.0026, 6)
        w.box('strip', -X + 0.004, y - 0.030, 0.518, X - 0.004, y + 0.004, 0.521, 0.0008)
        for z_, deep in ((0.475, 0), (0.395, 1), (0.315, 2)):
            for k in range(7):
                x = -0.216 + k * 0.072 + rng.uniform(-0.003, 0.003)
                z = z_ + rng.uniform(-0.006, 0.006)
                # somebody has been here already
                if (r, k, deep) in ((0, 2, 0), (0, 3, 0), (0, 3, 1), (1, 5, 0), (2, 1, 0), (3, 4, 0), (3, 4, 1), (4, 6, 0)):
                    continue
                with w.push(move(x, y, z) @ rot_y(float(rng.normal(0, 16)))):
                    if r == 0:
                        k_.bottle(w, 'glass#3a1c0a', 'cap#c9a040', 0.0345, 0.285, 0.0135)
                    elif r == 1:
                        k_.bottle(w, 'glass#12301c' if k > 4 else 'glass#3a1c0a', 'cap#a81a14' if k < 5 else 'cap#e8e4d4', 0.0300, 0.215, 0.0125)
                    elif r in (2, 3) and deep < 2:
                        n += 1
                        goods.append(put(w, 'can' if r == 2 else 'pet', (CANS if r == 2 else PETS)[k], n, float(rng.normal(0, 9))))
                    elif r == 4 and deep < 2:
                        # glasses kept cold, rim down
                        w.lathe('ice', [(0.0335, 0), (0.0340, 0.002), (0.0300, 0.118), (0.0285, 0.122), (0, 0.122)], 26)
    return goods


def paint(s, goods):
    import wear as a
    from wear import step
    from goods import print_all
    from type import write
    a.basics(s)
    k_.paint(s, 13)
    print_all(s, goods)
    s.lay(s.of('wall'), a.tints(s), 0.45)
    s.lay(s.of('wire'), (0.66, 0.67, 0.66), 0.4)
    s.lay(s.of('led') + s.of('strip'), '#f4f6f4', 0.25)
    s.lay(s.of('ice'), np.array([0.62, 0.70, 0.74]) * (0.75 + 0.4 * s.noise(0.006, 14, 3))[:, None], 0.5)
    for r, (y, words) in enumerate(zip(FLOORS, (('新月 大びん', '680'), ('新月 小びん', '480'), ('冷たい缶', '250'), ('お茶・水', '180'), ('グラスはご自由に', '')))):
        def strip(d, w, h):
            d.rectangle((0, 0, w, h), '#f6f4ea'); d.rectangle((0, h - 12, w, h), '#a81a14')
            for q in (0, 1):
                write(d, words[0], 60 + q * 900, 14, 76, '#1a1a1c', weight=900)
                write(d, words[1], 60 + 560 + q * 900, 0, 104, '#a81a14', 'bebas-neue', 400)
        s.stamp(a.label(1800, 122, strip), (0, y - 0.013, 0.521), (1, 0, 0), (0, 1, 0), 0.492, depth=0.002, rough=0.3)
    s.lay(s.of('wall') * np.clip(s.hollow * 1.2, 0, 1) * 0.4, (0.12, 0.11, 0.09), 0.8)
    s.glow = (s.of('led')[:, None] * np.array([0.88, 0.96, 1.0])).astype(np.float32)


def shine(s, back):
    """Two strips beside the glass, one in the roof."""
    lamps = [((x, (Y0 + Y1) / 2, 0.538), (q, 0, -0.75), 0.008, Y1 - Y0 - 0.06, (0.84, 0.94, 1.0), 6.0) for x, q in ((-X + 0.014, 1), (X - 0.014, -1))]
    lamps.append(((0, Y1 - 0.006, 0.50), (0, -1, -0.3), 0.44, 0.012, (0.95, 0.97, 1.0), 4.0))
    s.seen = s.shoot((0.0, 1.45, 1.95), lamps, back, samples=SAMPLES)
    s.color = s.color * 0.35


SAMPLES = 32
GLOW, GLOW_IN = 1.1, 0.62
PANES = [[(-X, Y0, GLASS), (X, Y0, GLASS), (X, Y1, GLASS), (-X, Y1, GLASS)]]


def age(s, *_):
    import wear as a
    from wear import step
    from type import write
    p = a.basics(s, 0.32)
    x, y, z = s.P.T
    s.lay(s.of('door'), np.array([0.40, 0.41, 0.42]) * (0.85 + 0.25 * s.noise(0.0008, 80, 2, stretch=(1, 30, 1)))[:, None], 0.36, 0.9)
    s.lay(s.of('foot') + s.of('rubber'), (0.02, 0.02, 0.02), 0.7)
    s.lay(s.of('string'), '#d8d0b8', 0.9)
    s.lay(s.of('card'), np.array([0.34, 0.225, 0.125]) * (0.85 + 0.25 * s.noise(0.0015, 81, 3, stretch=(30, 1, 1)))[:, None], 0.85)
    s.lay(s.of('tape'), (0.38, 0.26, 0.12), 0.25)
    s.lay(s.of('header'), '#123a22', 0.2)
    def head(d, w, h):
        d.rectangle((0, 0, w, h), '#123a22')
        d.ellipse((60, 40, 420, 400), '#e8c040'); d.ellipse((20, 20, 340, 350), '#123a22')
        write(d, '新月ビール', 470, 36, 172, '#f4ead0', 'dela-gothic-one', 400)
        write(d, '冷えてます。あなたより。', 476, 268, 88, '#e8c040', 'yuji-mai', 400)
        d.rectangle((0, h - 16, w, h), '#e8c040')
    s.stamp(a.label(1480, 560, lambda d, w, h: head(d, w, h)), (0, 1.7615, 0.585), (1, 0, 0), (0, 1, 0), 0.60, depth=0.006, rough=0.2, glow=1.0)
    lit = s.glow
    for sx in (-1, 1):
        s.stamp(a.label(300, 1150, lambda d, w, h: write(d, '新月ビール', w / 2, 0, 215, '#123a22', 'dela-gothic-one', 400, vertical=True)), (sx * 0.31, 1.02, 0.29), (0, 0, -sx), (0, 1, 0), 0.25, rough=0.35, wear=p * step(0.12, 0.3, s.noise(0.008, 82, 3)))
    s.stamp(a.label(420, 300, lambda d, w, h: (d.rectangle((0, 0, w, h), '#f4e27a'), write(d, '開けたら', w / 2, 30, 84, '#1a1a1c', 'yuji-mai', 400, middle=True), write(d, '閉める！', w / 2, 150, 92, '#a81a14', 'yuji-mai', 400, middle=True))), (-0.05, 1.608, D), (1, 0.03, 0), (-0.03, 1, 0), 0.052, depth=0.004, rough=0.8)
    s.edge *= 0.55
    hole = a.chips(s, p, seed=83, much=0.7, size=0.010, thick=0.0002)
    a.scratches(s, p + s.of('door'), 200, seed=84, long=0.06)
    a.bleed(s, hole, 0.06, 0.5)
    low = step(0.30, 0.04, y)
    s.lay(low * s.noise(0.02, 85) * 0.6, (0.04, 0.03, 0.022), 0.7)
    a.grime(s, 0.55)
    a.dust(s, 1.0)
    if lit is not None:
        s.glow = (lit * 0.5).astype(np.float32)
