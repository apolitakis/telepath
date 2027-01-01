"""A drinks machine, red once, on a sidewalk for fifteen years. 1000 x 1830 x 720 mm. Origin: middle of its back, on the ground. See vending.md."""
import numpy as np
from kit import circle, move, rot_x, rot_y, rot_z, rounded

EYES = [((0.55, 1.45, 2.35), (0, 0.98, 0.6), 40), ((-0.12, 1.42, 1.42), (-0.12, 1.30, 0.66), 50), ((0.42, 1.0, 1.35), (0.20, 0.66, 0.70), 50), ((1.5, 1.5, 2.2), (0, 0.9, 0.4), 42)]
BEVEL = 0.002
RED = 'a81d17'
SIDE, FRONT = f'paint#{RED}', f'front#{RED}'
SCALE = {'paint': 0.42, 'front': 0.95, 'dark': 0.3, 'black': 0.15, 'rubber': 0.5, 'brushed': 1.5, 'poster': 2.4, 'header': 2.2, 'panel': 2.4, 'gloss': 1.9, 'steel': 0.9}
SCALE_IN = {'shelf': 0.3, 'strip': 0.8, 'cup': 0.3, 'card': 1.5, 'button': 1.3, 'pop': 1.2, 'juice': 0.7, 'milk': 0.7, 'tin': 0.9, 'cap': 0.8, **{f'label{i:02d}': 1.5 for i in range(1, 40)}}
W, H = 0.5, 1.83
BACK, FACE = 0.575, 0.720            # where the shelves begin, and the front of the door
Y0, Y1, X = 0.940, 1.728, 0.430      # the window
FLOORS = (0.985, 1.247, 1.509)
SLOT = 0.0775
ROWS = (
    (('short', 'black', 130), ('short', 'black', 130), ('flask', 'black', 150), ('short', 'slight', 130), ('flask', 'slight', 150), ('short', 'latte', 130), ('short', 'corn', 140), ('short', 'beans', 0), ('small', 'milktea', 150), ('small', 'tea', 140), ('small', 'plum', 150)),
    (('can', 'cola', 140), ('can', 'cola', 140), ('can', 'melon', 140), ('can', 'lemon', 130), ('can', 'grape', 130), ('slim', 'night', 210), ('slim', 'night', 210), ('slim', 'pulse', 200), ('can', 'mute', 180), ('can', 'mute', 0), ('can', 'orange', 130)),
    (('box', 'tea', 160), ('box', 'tea', 160), ('box', 'barley', 160), ('box', 'jasmine', 160), ('pet', 'water', 120), ('pet', 'water', 120), ('waist', 'salt', 160), ('pet', 'lemon', 170), ('pet', 'orange', 170), ('pet', 'cola', 0), ('pet', 'cola', 170)),
)


def places():
    return [(r, i, -0.3875 + i * SLOT, FLOORS[r], *ROWS[r][i]) for r in range(3) for i in range(11)]


def bolt(w, x, y, z, r=0.006, mat='steel'):
    with w.push(move(x, y, z)):
        w.extrude(mat, circle(r, 12), 0, 0.0016)
        w.extrude(mat, circle(r * 0.62, 6), 0.0016, 0.0030)


def frame(w, mat, x0, y0, x1, y1, wide, z0, z1, bevel=0.002):
    """Four strips around a hole."""
    w.box(mat, x0 - wide, y0 - wide, z0, x0, y1 + wide, z1, bevel)
    w.box(mat, x1, y0 - wide, z0, x1 + wide, y1 + wide, z1, bevel)
    w.box(mat, x0, y0 - wide, z0, x1, y0, z1, bevel)
    w.box(mat, x0, y1, z0, x1, y1 + wide, z1, bevel)


def build(w):
    # the cabinet, with the seam of its back, feet, and a bracket so that it doesn't fall on anybody
    w.box(SIDE, -W, 0.09, 0.0, W, H, 0.555, 0.010, 's')
    w.box('dark', -0.47, 0.03, 0.05, 0.47, 0.10, 0.60)
    for x in (-0.42, 0.42):
        for z in (0.08, 0.58):
            with w.push(move(x, 0, z) @ rot_x(-90)):
                w.extrude('steel', circle(0.030, 14), 0, 0.012)
                w.extrude('steel', circle(0.011, 10), 0.012, 0.10)
                w.extrude('steel', circle(0.018, 6), 0.040, 0.054)
    for x in (-0.3, 0.3):
        w.box('steel', x - 0.025, H - 0.001, 0.002, x + 0.025, H + 0.004, 0.12, 0.001)
        w.box('steel', x - 0.025, H, 0.0, x + 0.025, H + 0.07, 0.005, 0.001)
        for z in (0.05, 0.09):
            with w.push(move(x, H + 0.004, z) @ rot_x(-90)):
                bolt(w, 0, 0, 0, 0.008)
    for s in (-1, 1):
        # panels on the sides: a pressed field, slots for the machine to breathe, a handle to carry it
        with w.push(rot_y(90 * s) @ move(0, 0, W)):
            q = -s
            x0, x1 = sorted((q * 0.06, q * 0.50))
            frame(w, SIDE, x0, 0.62, x1, 1.68, 0.006, -0.001, 0.0035, 0.0015)
            for k in range(9):
                a, b = sorted((q * 0.12, q * 0.44))
                with w.push(move((a + b) / 2, 0.22 + k * 0.028, 0.0) @ rot_x(24)):
                    w.box(SIDE, a - (a + b) / 2, -0.010, -0.003, b - (a + b) / 2, 0.010, 0.0035, 0.001)
            for y in (0.14, 0.56, 1.0, 1.4, 1.79):
                for x in (q * 0.025, q * 0.535):
                    bolt(w, x, y, 0.0, 0.005)
    # the door: a red shell around the window, hinges on the left, a gasket where it closes
    w.box('rubber#101012', -W + 0.006, 0.108, 0.5545, W - 0.006, H - 0.008, 0.5655, 0.0, 'sn')
    z0, z1 = 0.565, FACE
    w.box(FRONT, -W, 0.10, z0, -X, H, z1, 0.007)
    w.box(FRONT, X, 0.10, z0, W, H, z1, 0.007)
    w.box(FRONT, -X - 0.004, Y1, z0, X + 0.004, H, z1 - 0.0004, 0.007)
    w.box(FRONT, -X - 0.004, 0.10, z0, X + 0.004, Y0, z1 - 0.0004, 0.007)
    for y in (0.35, 1.0, 1.6):
        w.tube('steel', [(-W - 0.004, y - 0.035, 0.560), (-W - 0.004, y + 0.035, 0.560)], 0.008, 12)
    # the lid of the door, lit from behind, with the maker's name
    frame(w, 'steel', -0.415, 1.748, 0.415, 1.812, 0.005, z1 - 0.002, z1 + 0.004, 0.0015)
    w.box('header', -0.415, 1.748, z1 - 0.002, 0.415, 1.812, z1 + 0.0015)
    # a chromed frame that holds the panes, and the strips between them belong to the shelves
    frame(w, 'brushed', -X, Y0, X, Y1, 0.009, z1 - 0.003, z1 + 0.005, 0.002)
    # an advertisement behind plastic
    frame(w, 'steel', -0.440, 0.585, -0.045, 0.905, 0.007, z1 - 0.002, z1 + 0.006, 0.002)
    w.box('poster', -0.440, 0.585, z1 - 0.002, -0.045, 0.905, z1 + 0.002)
    # where the money goes: a steel plate with everything that hands touch
    P = z1 + 0.003
    w.extrude('brushed', rounded(0.420, 0.335, 0.010, 4, 0.215, 0.745), z1 - 0.001, P, 0.0)
    for x in (0.018, 0.412):
        for y in (0.590, 0.900):
            bolt(w, x, y, P, 0.0045)
    # coins: a funnel worn bright, a slot, and the tray that sets a jam free
    w.extrude('panel', rounded(0.070, 0.090, 0.008, 4, 0.370, 0.840), P, P + 0.004)
    with w.push(move(0.370, 0.846, P + 0.004)):
        w.extrude('steel', circle(0.024, 32), 0, 0.005)
        w.extrude('steel', circle(0.018, 32), 0.005, 0.007)
        w.box('black', -0.0013, -0.0145, 0.0070, 0.0013, 0.0145, 0.0073)
    w.extrude('panel', rounded(0.070, 0.050, 0.006, 4, 0.370, 0.762), P, P + 0.004)
    with w.push(move(0.370, 0.764, P + 0.004)):
        w.extrude('steel', circle(0.010, 20), 0, 0.010)
        with w.push(rot_z(-12)):
            w.box('steel', -0.029, -0.0055, 0.010, 0.011, 0.0055, 0.017, 0.0025)
    # notes
    w.extrude('panel', rounded(0.140, 0.090, 0.008, 4, 0.235, 0.840), P, P + 0.006)
    w.box('gloss', 0.180, 0.824, P + 0.006, 0.290, 0.858, P + 0.018, 0.004)
    w.box('black', 0.190, 0.8395, P + 0.018, 0.280, 0.8425, P + 0.0183)
    for k in range(3):
        w.box('steel', 0.2000 + k * 0.032, 0.8425, P + 0.0170, 0.2060 + k * 0.032, 0.8570, P + 0.0195, 0.001)
    # how much you have put in
    w.extrude('panel', rounded(0.126, 0.052, 0.006, 4, 0.085, 0.866), P, P + 0.005)
    w.box('gloss', 0.030, 0.848, P + 0.005, 0.140, 0.884, P + 0.0065, 0.001)
    # cards and phones
    w.extrude('panel', rounded(0.126, 0.150, 0.012, 5, 0.085, 0.748), P, P + 0.012, 0.0)
    w.extrude('gloss', rounded(0.110, 0.134, 0.008, 5, 0.085, 0.748), P + 0.012, P + 0.0135)
    w.box('panel', 0.170, 0.690, P, 0.300, 0.775, P + 0.002, 0.001)
    # change comes back here, behind a little door
    w.box('steel', 0.245, 0.588, P, 0.405, 0.672, P + 0.010, 0.004)
    w.box('black', 0.257, 0.598, P + 0.010, 0.393, 0.662, P + 0.0104)
    with w.push(move(0.325, 0.660, P + 0.012) @ rot_x(-9)):
        w.box('gloss', -0.065, -0.058, -0.001, 0.065, 0.0, 0.003, 0.0015)
        w.tube('steel', [(-0.067, 0, 0.001), (0.067, 0, 0.001)], 0.0025, 8)
    w.box('panel', 0.022, 0.592, P, 0.225, 0.656, P + 0.0015, 0.001)
    # the lock, in its dent, with a guard plate somebody added after the first break-in
    with w.push(move(0.466, 1.02, z1)):
        w.extrude('brushed', rounded(0.046, 0.125, 0.006, 4), 0, 0.004)
        w.extrude('steel', circle(0.0165, 28), 0.004, 0.012)
        w.extrude('brass', circle(0.0095, 20), 0.012, 0.0135)
        w.box('black', -0.0009, -0.005, 0.0135, 0.0009, 0.005, 0.0137)
        for y in (-0.05, 0.05):
            bolt(w, 0, y, 0.004, 0.005)
    # where the can falls: a deep mouth, a flap of smoked plastic on a rod, its stops
    frame(w, 'panel', -0.330, 0.215, 0.330, 0.455, 0.020, z1 - 0.004, z1 + 0.012, 0.005)
    w.box('black', -0.330, 0.215, z1 - 0.003, 0.330, 0.455, z1 + 0.0005)
    with w.push(move(0, 0.449, z1 + 0.007) @ rot_x(3.5)):
        w.box('gloss', -0.322, -0.222, -0.002, 0.322, 0.0, 0.002, 0.001)
        w.box('gloss', -0.322, -0.226, -0.002, 0.322, -0.208, 0.008, 0.003)
        w.tube('steel', [(-0.330, 0.001, 0), (0.330, 0.001, 0)], 0.0035, 10)
    # a plate at the bottom with slots, kicked by everybody who lost a coin
    w.box('steel', -0.44, 0.112, z1 - 0.001, 0.44, 0.176, z1 + 0.002, 0.001)
    for k in range(22):
        with w.push(move(-0.40 + k * 0.0381, 0.144, z1 + 0.002) @ rot_z(18)):
            w.box('black', -0.005, -0.022, 0, 0.005, 0.022, 0.0004)
    for x in (-0.465, 0.465):
        for y in (0.135, 0.52, 0.925, 1.45, 1.795):
            bolt(w, x, y, z1, 0.006)
    # the cord
    w.tube('rubber#151517', [(0.44, 0.16, 0.02), (0.515, 0.13, 0.025), (0.532, 0.05, 0.03), (0.535, 0.006, 0.05), (0.56, 0.006, 0.02), (0.60, 0.006, 0.004)], 0.0055, 8)
    # it stands against a wall, so nobody sees what faces backward
    from goods import behind
    behind(w, -0.9)


def inside(w):
    """Everything behind the pane: shelves, strips with prices and buttons, and 33 drinks. None of them is full, all of them are real."""
    from goods import put
    white = 'shelf#c3c9cd'
    w.quad(white, (-X, Y0, BACK), (X, Y0, BACK), (X, Y1, BACK), (-X, Y1, BACK))
    for s in (-1, 1):
        x = s * (X - 0.0008)
        q = [(x, Y0, BACK), (x, Y0, FACE), (x, Y1, FACE), (x, Y1, BACK)]
        w.quad(white, *(q if s > 0 else q[::-1]))
    w.quad(white, (-X, Y1, BACK), (X, Y1, BACK), (X, Y1, FACE), (-X, Y1, FACE))
    goods = []
    for r, y in enumerate(FLOORS):
        w.box(white, -X, y - 0.004, BACK, X, y, 0.700, 0.0, 'b')
        w.box('strip#dfe3e6', -X, y - 0.0445, 0.694, X, y + 0.001, 0.713, 0.002)
        # ribs behind the drinks, as the back is one sheet of pressed plastic
        for k in range(12):
            w.box(white, -X + 0.0015 + k * SLOT - 0.0012, y, BACK, -X + 0.0015 + k * SLOT + 0.0012, y + 0.19, BACK + 0.006, 0.0008, 'b')
    rng = np.random.default_rng(5)
    for n, (r, i, x, y, kind, brand, price) in enumerate(places()):
        # a foot of clear plastic that each one stands in
        with w.push(move(x, y, 0.638)):
            w.lathe('cup#cfd6da', [(0.0355, 0), (0.0355, 0.0055), (0.0345, 0.0055), (0.0345, 0.0)], 30)
            with w.push(move(0, 0.0006, rng.uniform(-0.002, 0.002)) @ rot_z(float(rng.uniform(-0.5, 0.5)))):
                goods.append(put(w, kind, brand, n + 1, float(rng.normal(0, 7))))
        # its price, and its button
        w.box('card', x - 0.0345, y - 0.0205, 0.713, x + 0.0345, y - 0.0015, 0.7145, 0.0006)
        w.extrude('button', rounded(0.046, 0.0145, 0.0045, 4, x, y - 0.0325), 0.713, 0.7185)
    # round cards that shout
    for n, x, y in ((1, FLOOR_X(8), FLOORS[1] + 0.030), (2, FLOOR_X(4) + 0.038, FLOORS[2] + 0.026), (3, FLOOR_X(6) + 0.036, FLOORS[0] + 0.024)):
        with w.push(move(x, y, 0.690) @ rot_z([0, 8, -10, 6][n])):
            w.extrude('pop', circle(0.0175, 36), 0, 0.0008)
            w.box('pop', -0.002, -0.030, 0.0, 0.002, -0.015, 0.0006)
    return goods


def FLOOR_X(i):
    return -0.3875 + i * SLOT


def paint(s, goods):
    import wear as a
    from wear import step
    from goods import print_all
    from type import write
    a.basics(s)
    print_all(s, goods)
    tint = a.tints(s)
    s.lay(s.of('shelf') + s.of('strip'), tint, 0.42, 0.0)
    s.lay(s.of('cup'), tint, 0.15)
    s.lay(s.of('card'), '#f6f6f2', 0.18)
    s.lay(s.of('button'), '#1c1f24', 0.2)
    s.lay(s.of('pop'), '#ffd21a', 0.4)
    # fifteen years of sun on white plastic, dust in the corners and on the shelves
    s.lay(s.of('shelf') * (0.25 + 0.35 * s.noise(0.2, 3)), (0.62, 0.56, 0.40), 0.5)
    s.lay(s.of('shelf') * np.clip(s.hollow * 1.2, 0, 1) * 0.5, (0.16, 0.14, 0.11), 0.8)
    s.lay(step(0.8, 0.95, s.G[:, 1]) * (0.18 + 0.35 * s.noise(0.02, 4)), (0.22, 0.20, 0.17), 0.85)
    glow = np.zeros((len(s.P), 3), np.float32)
    def lit(pic, at, wide, much, depth=0.003):
        before = s.color.copy()
        s.glow = None
        s.stamp(pic, at, (1, 0, 0), (0, 1, 0), wide, depth=depth, rough=0.2, glow=1.0)
        if s.glow is not None:
            glow[:] = np.maximum(glow, s.glow * much)
        return before
    for r, i, x, y, kind, brand, price in places():
        hot, out = r == 0, price == 0
        def card(d, w, h):
            d.rounded_rectangle((0, 0, w - 1, h - 1), 10, '#f8f8f4')
            write(d, str(price or 150), 190, 6, 150, '#15171a', 'bebas-neue', 400, middle=True)
            write(d, '円', 318, 78, 62, '#15171a', weight=700)
            d.rounded_rectangle((392, 12, w - 12, h - 12), 14, '#c6281c' if hot else '#1763b5')
            for k, row in enumerate(('あったか', '〜い') if hot else ('つめた', '〜い')):
                write(d, row, (392 + w - 12) / 2, 16 + k * 78, 58 if hot else 66, '#ffffff', 'mochiy-pop-one', 400, middle=True)
        s.stamp(a.label(690, 190, card), (x, y - 0.011, 0.7145), (1, 0, 0), (0, 1, 0), 0.069, depth=0.002, rough=0.16)
        def knob(d, w, h):
            c = '#ff3a1e' if out else '#35e06a'
            d.rounded_rectangle((14, 14, w - 15, h - 15), 34, None, c, 9)
            write(d, '売切' if out else '押す', w / 2, 22, 92, '#ff5a3a' if out else '#d9ffe6', weight=800, middle=True)
        lit(a.label(460, 145, knob), (x, y - 0.0325, 0.7185), 0.046, 0.55)
    def shout(big, small, ink='#c3161c'):
        return a.label(350, 350, lambda d, w, h: (d.ellipse((12, 12, w - 13, h - 13), None, ink, 10), write(d, big, w / 2, 62, 120, ink, 'dela-gothic-one', 400, middle=True), write(d, small, w / 2, 212, 54, ink, 'mochiy-pop-one', 400, middle=True)))
    for (big, small), x, y, q in ((('新', '発売'), FLOOR_X(8), FLOORS[1] + 0.030, 8), (('特価', '今だけ'), FLOOR_X(4) + 0.038, FLOORS[2] + 0.026, -10), (('眠い', '人へ'), FLOOR_X(6) + 0.036, FLOORS[0] + 0.024, 6)):
        t = np.radians(q)
        s.stamp(shout(big, small), (x, y, 0.6908), (np.cos(t), np.sin(t), 0), (-np.sin(t), np.cos(t), 0), 0.035, depth=0.002, rough=0.4)
    s.glow = glow


def shine(s, back):
    """A tube under every shelf, and one that has seen better days."""
    lamps = [((0, y + (0.2160 if r < 2 else 0.2130), 0.690), (0, -1, -0.62), 0.84, 0.014, c, p) for r, (y, c, p) in enumerate(zip(FLOORS, ((1.0, 0.93, 0.80), (0.86, 0.94, 1.0), (0.86, 0.94, 1.0)), (4.6, 5.0, 5.0)))]
    s.seen = s.shoot((0.0, 1.42, 1.75), lamps, back, samples=SAMPLES)
    # the game adds the street's light on top, so what it starts from is darker than the print
    s.color = s.color * 0.35
    # prices can be read by whoever stands in front
    told = s.color * ((s.of('card') + s.of('strip')) * 0.85)[:, None]
    s.glow = told if s.glow is None else np.maximum(s.glow, told)


SAMPLES = 32
GLOW, GLOW_IN = 1.15, 0.70
PANES = [[(-X, FLOORS[r] + 0.002, 0.7165), (X, FLOORS[r] + 0.002, 0.7165), (X, top, 0.7165), (-X, top, 0.7165)] for r, top in ((0, FLOORS[1] - 0.045), (1, FLOORS[2] - 0.045), (2, Y1))]


def age(s):
    import wear as a
    from wear import step
    from type import write
    front_paint = s.of('front')
    p = a.basics(s, 0.22)
    a.enamel(s, front_paint, 2, 0.20)
    p = p + front_paint
    y, x, z = s.P[:, 1], s.P[:, 0], s.P[:, 2]
    front = s.G[:, 2] > 0.7
    s.lay(s.of('panel'), '#2a2c30', 0.42, 0.0)
    s.high += s.of('panel') * (s.noise(0.0012, 41, 2) - 0.5) * 0.00006
    s.lay(s.of('gloss'), '#0b0c0e', 0.10, 0.0)
    s.lay(s.of('poster') + s.of('header'), '#ffffff', 0.14, 0.0)
    glow = np.zeros((len(s.P), 3), np.float32)
    def lit(pic, at, wide, much, mask=None, depth=0.004):
        s.glow = None
        s.stamp(pic, at, (1, 0, 0), (0, 1, 0), wide, depth=depth, rough=0.14, glow=1.0)
        if s.glow is not None:
            glow[:] = np.maximum(glow, s.glow * (much if mask is None else (much * mask)[:, None]))
    # three stripes that turn the corner
    slant = y - 0.22 * (x - 0.05)
    lines = sum(step(-0.0008, 0.0008, slant - c) * step(0.0008, -0.0008, slant - c - t) for c, t in ((0.484, 0.030), (0.522, 0.012), (0.541, 0.005)))
    s.lay(lines * p * front * (z > 0.70), '#e6e2d8', 0.24)
    for sx in (-1, 1):
        s.stamp(a.label(260, 1150, lambda d, w, h: write(d, '日の出飲料', w / 2, 0, 220, '#f1eee6', 'dela-gothic-one', 400, vertical=True)), (sx * 0.5, 1.15, 0.28), (0, 0, -sx), (0, 1, 0), 0.235, rough=0.3)
        s.stamp(a.label(700, 90, lambda d, w, h: write(d, 'HINODE BEVERAGE CO.', w / 2, 0, 80, '#f1eee6', 'bebas-neue', 400, middle=True, gap=1.1)), (sx * 0.5, 0.585, 0.28), (0, 0, -sx), (0, 1, 0), 0.40, rough=0.3)
    # the header: a tube behind white plastic, darker where it's dying
    def head(d, w, h):
        d.rectangle((0, 0, w, h), '#fbf6ea')
        d.rectangle((0, h - 34, w, h), '#c3161c')
        d.ellipse((60, -60, 340, 220), '#c3161c')
        write(d, '日の出', 380, -14, 136, '#c3161c', 'dela-gothic-one', 400)
        write(d, 'HINODE', 900, -14, 132, '#1a1a1c', 'anton', 400)
        write(d, '24時間 いつでも', 1480, 22, 62, '#c3161c', 'mochiy-pop-one', 400)
        write(d, 'つめた〜い・あったか〜い', 1480, 98, 46, '#1a1a1c', 'mochiy-pop-one', 400)
        write(d, '新貨幣対応', 2110, 30, 90, '#1a1a1c', weight=800)
    tube = np.exp(-((y - 1.786) / 0.030) ** 2) * (0.45 + 0.55 * step(0.415, 0.30, x)) * (0.85 + 0.3 * s.noise(0.15, 31))
    lit(a.label(2600, 200, head), (0, 1.780, FACE + 0.0015), 0.830, 0.62, 0.35 + 0.75 * tube)
    lit(poster(), (-0.2425, 0.745, FACE + 0.002), 0.395, 0.50, 0.50 + 0.5 * np.exp(-((y - 0.80) / 0.13) ** 2 - ((x + 0.24) / 0.24) ** 2))
    P = FACE + 0.003
    # digits, in red segments: somebody's last coin is still in there
    def amount(d, w, h):
        seg = {'0': 'abcdef', '1': 'bc', '8': 'abcdefg', ' ': ''}
        for k, ch in enumerate('  10'):
            x0 = 60 + k * 120
            bars = dict(a=(x0 + 10, 22, x0 + 74, 34), g=(x0 + 10, 84, x0 + 74, 96), d=(x0 + 10, 146, x0 + 74, 158), f=(x0, 30, x0 + 12, 88), b=(x0 + 72, 30, x0 + 84, 88), e=(x0, 92, x0 + 12, 150), c=(x0 + 72, 92, x0 + 84, 150))
            for q, box in bars.items():
                d.rounded_rectangle(box, 5, '#ff3b22' if q in seg[ch] else '#2a0a08')
    lit(a.label(550, 180, amount), (0.085, 0.866, P + 0.0065), 0.108, 0.9)
    def touch(d, w, h):
        d.ellipse((90, 60, w - 90, h - 130 + 20), None, '#29b6ff', 12)
        for k in range(3):
            d.arc((175 - k * 22 + 60, 185 - k * 28, 265 + k * 22 + 60, 275 + k * 28), -55, 55, '#e8f6ff', 12)
        d.rounded_rectangle((165, 190, 240, 275), 8, None, '#e8f6ff', 10)
        write(d, 'カードをタッチ', w / 2, h - 112, 62, '#e8f6ff', weight=700, middle=True)
        write(d, '電子マネー', w / 2, h - 46, 36, '#7fbfe6', weight=700, middle=True)
    lit(a.label(550, 670, touch), (0.085, 0.748, P + 0.0135), 0.110, 0.55)
    def arrow(d, w, h):
        for k in range(3):
            d.polygon([(40 + k * 110, 8), (90 + k * 110, 8), (65 + k * 110, 50)], '#39ff7a')
    lit(a.label(350, 60, arrow), (0.235, 0.8735, P + 0.006), 0.070, 0.9)
    for text, at, wide, size in ((('紙幣', '千円札のみ 使えます'), (0.235, 0.8075, P + 0.006), 0.120, 66), (('硬貨', '10・50・100・500'), (0.370, 0.8065, P + 0.004), 0.064, 70), (('返却', 'レバー'), (0.370, 0.7465, P + 0.004), 0.05, 60)):
        s.stamp(a.label(760, 150, lambda d, w, h: (write(d, text[0], w / 2, 0, size, '#f0f0ec', weight=800, middle=True), write(d, text[1], w / 2, 82, 52, '#c9c9c4', weight=500, middle=True))), at, (1, 0, 0), (0, 1, 0), wide, depth=0.003, rough=0.4)
    def how(d, w, h):
        d.rectangle((0, 0, w, h), '#f0eee4')
        for k, t in enumerate(('① お金を入れる', '② ボタンを押す', '③ 何を考えていたか忘れる')):
            write(d, t, 24, 18 + k * 56, 42, '#1a1a1c', weight=700)
        d.rectangle((0, h - 190, w, h), '#c3161c')
        write(d, '故障・お問い合わせ', w / 2, h - 180, 52, '#ffffff', weight=800, middle=True)
        write(d, '0120-000-417', w / 2, h - 118, 88, '#ffffff', 'bebas-neue', 400, middle=True, gap=1.06)
    s.stamp(a.label(760, 490, how), (0.235, 0.7325, P + 0.002), (1, 0, 0), (0, 1, 0), 0.126, depth=0.002, rough=0.45)
    s.stamp(a.label(1200, 360, lambda d, w, h: (d.rectangle((0, 0, w, h), '#e9e7dc'), d.rectangle((0, 0, 330, h), '#1a8f4a'), write(d, '住所', 165, 90, 130, '#ffffff', weight=800, middle=True), write(d, '新月市東港7丁目4-17', 380, 50, 84, '#1a1a1c', weight=800), write(d, '警察 110  救急 119', 380, 190, 76, '#1a1a1c', weight=700))), (0.1235, 0.624, P + 0.0015), (1, 0, 0), (0, 1, 0), 0.196, depth=0.002, rough=0.4)
    s.stamp(a.label(900, 150, lambda d, w, h: (write(d, '取出口', 250, 6, 108, '#e9e7dc', weight=800, middle=True), write(d, 'PUSH', 640, 0, 130, '#e9e7dc', 'anton', 400, middle=True))), (0, 0.300, FACE + 0.0), (1, 0, 0), (0, 1, 0), 0.24, depth=0.03, rough=0.3)
    s.stamp(a.label(900, 90, lambda d, w, h: write(d, '手をはさまないように ご注意ください', w / 2, 10, 50, '#f0c93a', weight=700, middle=True)), (0, 0.4655, FACE + 0.012), (1, 0, 0), (0, 1, 0), 0.25, depth=0.004, rough=0.4)
    # years
    a.sun(s, 0.7 * (1 - s.of('poster') - s.of('header')))
    hole = a.chips(s, p, seed=111, much=0.56, size=0.016, thick=0.0002)
    low = step(0.30, 0.10, y) * p
    rot = step(0.60, 0.68, low * 0.5 + s.noise(0.03, 113) * 0.6) * low
    a.rust(s, rot, 114)
    a.scratches(s, p * front * (y < 0.9), 90, seed=115, long=0.07)
    a.scratches(s, s.of('brushed') * (y < 0.92), 120, seed=116, long=0.04)
    a.scratches(s, s.of('gloss'), 160, seed=118, long=0.05, color=(0.05, 0.05, 0.052))
    # fingers: where coins go in, the card plate, the flap
    for at, r in (((0.345, 0.840, P), 0.035), ((0.085, 0.75, P), 0.05), ((0.0, 0.235, FACE), 0.12), ((0.33, 0.62, P), 0.04)):
        s.rough += s.near(at, r) * (0.10 + 0.35 * s.noise(0.006, 119)) * (s.metal * 0.8 + 0.3)
    def sticker(text, ground, ink, face='dela-gothic-one'):
        return a.label(420, 160, lambda d, w, h: write(d, text, w / 2, 26, 92, ink, face, 400 if face != 'm-plus-rounded-1c' else 800, middle=True), ground, 12)
    torn = step(0.28, 0.40, s.noise(0.012, 117))
    for text, g, ink, face, at, wide, tilt in (('ギンヤンマ', '#e9e6da', '#151515', 'reggae-one', (-0.345, 0.505, FACE), 0.10, 0.10), ('NO SIGNAL', '#141414', '#e8d23a', 'anton', (0.462, 0.70, FACE), 0.055, 1.5), ('夜市 7F', '#2f9a6a', '#f2f2ea', 'dela-gothic-one', (-0.405, 0.30, FACE), 0.085, 0.16),
                                               ('故障中？', '#d8cf8a', '#a01c14', 'yuji-mai', (0.395, 0.33, FACE), 0.10, -0.06), ('I HEARD THAT', '#f2f2ea', '#c3161c', 'bebas-neue', (-0.463, 1.28, FACE), 0.055, 1.55), ('月', '#151a3a', '#f2e6a0', 'yuji-mai', (0.463, 1.24, FACE), 0.045, 0.1)):
        c = np.array([1, tilt, 0]) / np.hypot(1, tilt)
        s.stamp(sticker(text, g, ink, face), at, c, (-c[1], c[0], 0), wide, rough=0.5, wear=torn)
    clean = np.clip(s.of('gloss') + s.of('poster') + s.of('header') + s.of('black'), 0, 1)[:, None]
    was = s.color.copy(), s.rough.copy()
    a.bleed(s, hole + rot, 0.10, 0.6)
    shut = 1 - 0.85 * (s.of('poster') + s.of('header') + s.of('gloss'))
    a.grime(s, 0.75 * shut)
    s.lay(step(0.45, 0.05, y) * s.noise(0.012, 118) * 0.7 * shut, (0.03, 0.027, 0.024), 0.8)
    a.dust(s, 0.9 * shut)
    s.color = s.color * (1 - 0.8 * clean) + was[0] * 0.8 * clean
    s.rough = s.rough * (1 - 0.6 * clean[:, 0]) + was[1] * 0.6 * clean[:, 0]
    # dead flies over the tube
    flies = step(0.735, 0.76, s.noise(0.0035, 121, 2)) * (s.of('header') * step(1.768, 1.750, y) + s.of('poster') * step(0.600, 0.588, y))
    glow *= (1 - 0.9 * flies)[:, None]
    s.glow = glow


def poster():
    from brands import Print, MIN
    p = Print(395, 320, seed=9, zoom=3.2)
    w, h = p.w, p.h
    p.fade(['#070b1e', '#1b2350', '#c8492c', '#ffb14a'])
    p.disc(w * 0.16, h * 0.74, 21, '#ffe9a8')
    for k, (c, y, n) in enumerate((('#5a2440', 0.70, 17), ('#2c1430', 0.79, 13), ('#0c0712', 0.88, 11))):
        for i in range(n):
            x = -w / 2 + i * w / n
            t = h * y - p.rnd.uniform(0, 20 - k * 4)
            p.band(t, h, c, x, x + w / n + 0.2)
            for yy in np.arange(t + 1.5, h * (y + 0.1), 2.2):
                for xx in np.arange(x + 1, x + w / n - 1, 1.6):
                    if p.rnd.random() < 0.16:
                        p.band(yy, yy + 1.0, '#ffd27a' if k else '#c98a6a', xx, xx + 0.8)
    p.words('まだ、', -w * 0.20, 7, 13, '#fff4dc', MIN)
    p.words('起きてる。', -w * 0.06, 24, 17, '#fff4dc', MIN)
    p.words('深夜労働者のための珈琲  夜明け', -w * 0.10, h - 12, 4.6, '#ffe2a8', MIN)
    # a can of it, in front of the sun
    p.card(w * 0.29, 16, w * 0.46, h - 6, '#15100d', 2.5)
    p.card(w * 0.29 + 1, 16, w * 0.29 + 3, h - 7, '#4a3a30', 1)
    p.card(w * 0.46 - 2, 18, w * 0.46 - 1, h - 8, '#2c221c', 0.5)
    p.card(w * 0.30, 13.4, w * 0.45, 17.5, '#b9bcc0', 1)
    p.disc(w * 0.375, 38, 6.6, '#c69a4a')
    p.disc(w * 0.375, 38, 6.0, '#15100d')
    p.rays(w * 0.375, 40, 2.6, 4.9, 20, '#c69a4a')
    p.band(40, 45, '#15100d', w * 0.33, w * 0.42)
    p.words('夜明け', w * 0.375, 48, 5.2, '#f2e3c2', MIN)
    p.words('BLACK', w * 0.375, 57, 3.4, '#c69a4a', 'bebas-neue', gap=1.2)
    p.band(h - 14, h - 13.3, '#c69a4a', w * 0.29 + 0.5, w * 0.46 - 0.5)
    p.grain()
    return p.done(1)
