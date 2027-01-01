"""The shelves that the shops in the mall share: 1.62 x 2.34 x 0.44 m, a lit name on top, cards with prices. A shop's own file fills them."""
import numpy as np
from kit import move, rot_x

X, BACK, FRONT, TOP = 0.775, 0.022, 0.425, 2.10
SCALE = {'wood': 0.7, 'head': 1.3, 'foot': 0.2, 'back': 0.15}
TAGS = []


def carcass(w, foot=0.18):
    for s in (-1, 1):
        w.box('wood', min(s * 0.776, s * 0.810), 0.0, 0.0, max(s * 0.776, s * 0.810), 2.16, 0.43, 0.004)
    w.box('wood', -0.776, 0.03, 0.0, 0.776, foot - 0.002, 0.425, 0.003)
    w.box('foot', -0.776, 0, 0.02, 0.776, 0.03, 0.39)
    w.box('wood', -0.810, TOP + 0.002, 0.0, 0.810, 2.16, 0.435, 0.004)
    w.box('head', -0.80, 2.16, 0.30, 0.80, 2.34, 0.395, 0.006)
    w.box('back', -0.776, 0.0, 0.002, 0.776, TOP, 0.016)
    from goods import behind
    behind(w, -0.9)


def walls(w, floors, wall, strips=False):
    """What can be seen in the shelves, and the boards. strips: a line of light under the front edge of each."""
    TAGS.clear()
    c, y = f'wall#{wall}', floors[0]
    w.quad(c, (-X, y, BACK), (X, y, BACK), (X, TOP, BACK), (-X, TOP, BACK))
    w.quad(c, (-X, TOP, BACK), (X, TOP, BACK), (X, TOP, FRONT), (-X, TOP, FRONT))
    for s in (-1, 1):
        q = [(s * X, y, BACK), (s * X, y, FRONT), (s * X, TOP, FRONT), (s * X, TOP, BACK)]
        w.quad(c, *(q if s > 0 else q[::-1]))
    w.quad('shelf', (-X, y, FRONT), (X, y, FRONT), (X, y, BACK), (-X, y, BACK))
    for y in floors[1:]:
        w.box('shelf', -X, y - 0.026, BACK, X, y, 0.400, 0.002)
    if strips:
        for y in (*[f - 0.026 for f in floors[1:]], TOP):
            w.box('led', -X + 0.03, y - 0.006, 0.380, X - 0.03, y, 0.392, 0.001)


def strips(floors, color=(1.0, 0.90, 0.76), much=5.0):
    """The lamps of those lines, for shoot."""
    return [((0, y - 0.008, 0.384), (0, -1, -0.45), 2 * X - 0.1, 0.012, color, much) for y in (*[f - 0.026 for f in floors[1:]], TOP)]


def tag(w, x, y, name, price, z=0.372):
    with w.push(move(x, y, z) @ rot_x(-18)):
        w.box(f'tag{len(TAGS)}', -0.040, 0, -0.0005, 0.040, 0.036, 0.0005)
    TAGS.append((x, y, z, name, price))


def paint(s):
    import wear as a
    from type import write
    t = a.tints(s)
    s.lay(s.of('wall'), t, 0.8)
    grain = s.noise(0.05, 4, 4, stretch=(1, 7, 7))
    s.lay(s.of('shelf'), np.array([0.30, 0.17, 0.08]) * (0.6 + 0.8 * grain)[:, None], 0.4)
    s.lay(s.of('led'), (1, 1, 1), 0.3)
    s.lay(s.of('tag'), '#fff8e4', 0.7)
    up = (0, np.cos(np.radians(18)), -np.sin(np.radians(18)))
    for k, (x, y, z, name, price) in enumerate(TAGS):
        def face(d, w, h, name=name, price=price):
            d.rectangle((0, 0, w, h), '#fff8e4')
            write(d, name, w / 2, 30, 100 if len(name) < 6 else 78 if len(name) < 8 else 64, '#1a1a1c', 'yuji-mai', 400, middle=True)
            write(d, price + ('' if price[0] > '9' else '円'), w / 2, 170, 96, '#a81a2e', weight=900, middle=True)
        s.stamp(a.label(700, 315, face), (x, y + 0.018 * up[1], z + 0.0005 + 0.018 * up[2]), (1, 0, 0), up, 0.080, depth=0.005, rough=0.7, wear=s.of(f'tag{k}'))
    return t


def age(s, ja, en, ground='#1c120c', ink='#ffc96a', second='#f4dcb0', wood=(0.20, 0.11, 0.06), font='yuji-mai'):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    grain = s.noise(0.06, 4, 4, stretch=(7, 1, 7))
    w_ = s.of('wood')
    s.lay(w_, np.array(wood) * (0.55 + 0.85 * grain)[:, None], 0.4)
    s.lay(s.of('foot') + s.of('back'), (0.02, 0.02, 0.02), 0.6)
    s.lay(s.of('head'), ground, 0.35)
    def name(d, w, h):
        d.rectangle((0, 0, w, h), ground)
        write(d, ja, 90, 20, 190, ink, font, 400)
        write(d, en, w - 90 - len(en) * 37, 84, 96, second, 'bebas-neue', 400)
    s.stamp(a.label(2200, 238, name), (0, 2.25, 0.395), (1, 0, 0), (0, 1, 0), 1.58, depth=0.004, rough=0.35, wear=s.of('head'), glow=0.8)
    glow, s.glow = s.glow, None
    worn = step(0.45, 0.8, s.edge) * s.noise(0.03, 21)
    s.lay(w_ * worn * 0.7, np.array(wood) * 2.3 + 0.03, 0.6)
    a.scratches(s, w_, 120, seed=22, long=0.07)
    a.grime(s, 0.4 * (1 - 0.9 * s.of('head')))
    a.dust(s, 0.4 * (1 - 0.9 * s.of('head')))
    s.glow = glow
