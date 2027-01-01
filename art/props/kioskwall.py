"""The shelves behind a kiosk in the station: drinks, noodles in cups, crisps, chocolate and things one needs at night. 1.62 x 2.34 x 0.44 m. Front toward +z, origin: middle of its foot, at its back. See kioskwall.md."""
import os
import sys
import numpy as np
import shelfwall
from kit import move, rot_x, rot_y, rot_z, rounded

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from snacks import noodle, pillow  # noqa: E402

EYES = [((0.95, 1.45, 3.0), (0, 1.12, 0.2), 46), ((-0.30, 1.50, 1.30), (-0.30, 1.30, 0.2), 48)]
BEVEL = 0.0015
NEAR = 0.03
FAR = 0.3
SCALE = shelfwall.SCALE
SCALE_IN = {'wall': 0.3, 'shelf': 0.45, 'led': 0.3, 'bag': 1.1, 'rear': 0.45, 'cup': 1.2, 'lid': 0.8, 'hook': 0.8, 'tag': 2.2, 'label': 1.2, 'juice': 0.7, 'milk': 0.7, 'peg': 0.4, 'tray': 0.5, 'rail': 0.5}
FLOORS = (0.18, 0.56, 0.93, 1.29, 1.70)
PETS = ('tea', 'barley', 'water', 'jasmine', 'mute', 'cola', 'orange', 'lemon', 'salt')
CANS = ('night', 'pulse', 'melon', 'black', 'plum', 'grape', 'latte', 'corn', 'beans', 'slight')
CUPS = ('soba', 'hell', 'curry', 'sea', 'fox')
BAGS = ('salt chips', 'seaweed chips', 'fire chips', 'wasabi', 'shrimp', 'puffs', 'moon')
BARS = ('kuro', 'nuts', 'awake', 'mint', 'caramel', 'milk')
CARDS = ('battery', 'mask', 'plugs', 'memory', 'cable')
GOODS = []


def build(w):
    shelfwall.carcass(w)


def inside(w):
    import goods
    from goods import put
    goods.SIDES = 22      # there are seventy of them
    GOODS.clear()
    shelfwall.walls(w, FLOORS, 'dfe3e2', strips=True)
    rng = np.random.default_rng(31)
    told, n = [], 0
    def gone(p):
        return rng.random() < p
    # bottles below, cans on top, two deep
    for y, names, kind, step, k_of in ((FLOORS[0], PETS, 'pet', 0.080, 2), (FLOORS[4], CANS, 'can', 0.076, 2)):
        many = int(1.50 / step)
        for deep in range(2):
            for k in range(many):
                if gone(0.10 if deep == 0 else 0.25):
                    continue
                n += 1
                x = (k - (many - 1) / 2) * step + float(rng.normal(0, 0.002))
                with w.push(move(x, y, 0.335 - deep * 0.085 + float(rng.normal(0, 0.004)))):
                    GOODS.append(put(w, kind, names[k // k_of % len(names)], n, float(rng.normal(0, 10))))
    # noodles, stacked by two
    for k in range(15):
        x = (k - 7) * 0.1005
        for up in range(2):
            if up and gone(0.35):
                continue
            n += 1
            with w.push(move(x + float(rng.normal(0, 0.003)), FLOORS[1] + up * 0.105, 0.330 + float(rng.normal(0, 0.004)))):
                told.append(noodle(w, f'{n:03d}', CUPS[k // 3 % 5]) | dict(turn=float(rng.normal(0, 14))))
    def front(mat, name, wide, high, thick, r):
        told.append(dict(kind='front', name=name, mat=mat, m=w.at.copy(), wide=wide, high=high, thick=thick, r=r))
    # crisps, leaning on each other
    for deep in range(2):
        for k in range(11):
            if gone(0.06 if deep == 0 else 0.3):
                continue
            n += 1
            mat = ('bag' if deep == 0 else 'rear') + f'{n:03d}'
            with w.push(move((k - 5) * 0.136, FLOORS[2] + 0.002, 0.318 - deep * 0.085) @ rot_y(float(rng.normal(0, 4))) @ rot_x(float(rng.normal(-7, 2))) @ rot_z(float(rng.normal(0, 1.6)))):
                pillow(w, mat, 0.128, 0.188, 0.046 * float(rng.uniform(0.8, 1.05)), n, *((14, 30) if deep == 0 else (8, 12)))
                front(mat, BAGS[(k * 3 + deep) % 7], 0.128, 0.188, 0.046, 0)
    # cards on pegs, and a tray of bars in front
    y = FLOORS[3]
    w.quad('wall#c4cccb', (-0.77, y, 0.150), (0.77, y, 0.150), (0.77, y + 0.38, 0.150), (-0.77, y + 0.38, 0.150))
    for row in range(2):
        for k in range(15):
            x, top = (k - 7) * 0.101, y + 0.345 - row * 0.145
            w.tube('peg', [(x, top + 0.010, 0.15), (x, top + 0.010, 0.245), (x, top + 0.016, 0.250)], 0.0022, 6)
            if gone(0.08):
                continue
            n += 1
            mat = f'bag{n:03d}'
            with w.push(move(x, top - 0.118, 0.215) @ rot_x(float(rng.normal(-2, 1))) @ rot_z(float(rng.normal(0, 1.5)))):
                w.extrude(mat, rounded(0.082, 0.128, 0.004, 4, 0, 0.064), 0, 0.0008)
                with w.push(move(0, 0.043, 0)):
                    w.extrude('hook#f4f7f8', rounded(0.066, 0.066, 0.006, 4), 0.0008, 0.011)
                front(mat, CARDS[(k // 3 + row * 2) % 5], 0.082, 0.128, 0.012, 4)
    w.box('tray#5a5f62', -0.76, y, 0.270, 0.76, y + 0.012, 0.392, 0.001)
    w.box('tray#5a5f62', -0.76, y, 0.385, 0.76, y + 0.040, 0.392, 0.002)
    for k in range(27):
        for deep in range(2):
            if gone(0.07 + 0.2 * deep):
                continue
            n += 1
            mat = ('bag' if deep == 0 else 'rear') + f'{n:03d}'
            with w.push(move((k - 13) * 0.0555 + float(rng.normal(0, 0.002)), y + 0.012, 0.352 - deep * 0.035) @ rot_x(float(rng.normal(-14, 3))) @ rot_z(float(rng.normal(0, 3)))):
                pillow(w, mat, 0.044, 0.124, 0.014, n, *((8, 18) if deep == 0 else (5, 6)))
                front(mat, BARS[k // 2 % 6], 0.044, 0.124, 0.014, 2)
    for k, (x, f, name, price) in enumerate(((-0.55, 0, '冷たい', '150'), (0.15, 0, '他人のお茶', '130'), (-0.35, 1, '夜食', '240'), (0.45, 1, '湯は無料', '0'), (-0.6, 2, '音がします', '180'), (0.1, 2, '静かに食べて', '180'), (0.55, 4, '眠らない', '160'), (-0.2, 4, '目がさめる', '140'))):
        shelfwall.tag(w, x, FLOORS[f] - (0.030 if f else 0), name, price, 0.392)
    return told


def paint(s, told):
    import wear as a
    from wear import step
    from brands import pack
    from goods import print_all
    print_all(s, GOODS, 0.9)
    t = shelfwall.paint(s)
    s.lay(s.of('shelf'), (0.62, 0.64, 0.64), 0.35, 0.3)
    s.lay(s.of('tray'), t, 0.4, 0.5)
    s.lay(s.of('peg'), (0.6, 0.6, 0.62), 0.25, 1.0)
    s.lay(s.of('lid'), t, 0.3, 0.3)
    s.lay(s.of('hook'), t, 0.12)
    cache = {}
    def art(name, wide, high, zoom):
        if (name, zoom) not in cache:
            p = pack(name, high if wide < 42 else wide, wide if wide < 42 else high, zoom)
            cache[name, zoom] = p
        return cache[name, zoom]
    for g in told:
        if g['kind'] == 'cup':
            s.wrap(art(g['name'], g['r'] * 2000 * np.pi, 100, 0.9), g['m'], g['y0'], g['y1'], s.of('cup' + g['tag']), g['turn'], 0.45)
            continue
        m, on, foil = g['m'], s.of(g['mat']), g['r'] != 4
        size = {0: (126, 186), 2: (41, 122), 4: (78, 120)}[g['r']]
        pic = art(g['name'], *size, 0.9 if g['mat'].startswith('bag') else 0.5)
        if size[0] < 42:
            pic = np.rot90(pic)
        s.lay(on, '#b9bcc0', 0.26, 0.9 if foil else 0.0)
        s.stamp(pic, m[:3, 3] + m[:3, 1] * g['high'] / 2 + m[:3, 2] * 0.01, m[:3, 0], m[:3, 1], g['wide'], depth=0.09, rough=0.27 if foil else 0.35, wear=on, metal=0.32 if foil else 0.0, steep=-0.5)
        if g['r'] == 4:
            near = np.linalg.norm(s.P - (m[:3, 3] + m[:3, 1] * 0.043 + m[:3, 2] * 0.005), axis=1) < 0.055
            s.stamp(pic, m[:3, 3] + m[:3, 1] * g['high'] / 2 + m[:3, 2] * 0.01, m[:3, 0], m[:3, 1], g['wide'], depth=0.02, rough=0.08, wear=s.of('hook') * near * 0.92)
        s.lay(on * step(0.70, 0.86, s.noise(0.0025, 5, 3)) * step(0.3, 0.8, s.edge) * 0.5, (0.7, 0.7, 0.7), 0.3)
    s.glow = (s.of('led')[:, None] * np.array([0.92, 0.97, 1.0])).astype(np.float32)


def shine(s, back):
    s.seen = s.shoot((0.0, 1.45, 2.6), shelfwall.strips(FLOORS, (0.92, 0.97, 1.0), 6.5), back, samples=SAMPLES)
    s.color = s.color * 0.38


SAMPLES = 32
GLOW, GLOW_IN = 1.0, 0.85


def age(s, *_):
    shelfwall.age(s, '地下売店', 'LAST SHOP BEFORE THE TUNNEL', '#e8e4d8', '#0c5a7a', '#a8281c', (0.24, 0.27, 0.27), 'dela-gothic-one')
