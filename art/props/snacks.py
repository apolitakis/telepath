"""A machine with a glass front: spirals push crisps, chocolate, noodles and things one needs at night. 1000 x 1830 x 850 mm. Origin: middle of its back, on the ground. See snacks.md."""
import numpy as np
from kit import circle, move, rot_x, rot_y, rot_z, rounded

EYES = [((0.6, 1.5, 2.6), (0, 0.98, 0.6), 40), ((-0.15, 1.45, 1.55), (-0.12, 1.34, 0.7), 50), ((0.45, 1.25, 1.50), (0.34, 1.10, 0.85), 50), ((-1.6, 1.5, 2.3), (0, 0.9, 0.4), 42)]
BEVEL = 0.002
BODY = '16343a'
SIDE, FRONT = f'paint#{BODY}', f'front#{BODY}'
SCALE = {'paint': 0.42, 'front': 0.9, 'dark': 0.3, 'black': 0.15, 'rubber': 0.5, 'brushed': 1.5, 'header': 2.0, 'panel': 2.2, 'screen': 2.6, 'gloss': 1.8, 'steel': 0.9, 'note': 2.4}
SCALE_IN = {'wall': 0.25, 'tray': 0.35, 'rail': 0.7, 'wire': 0.6, 'card': 1.3, 'bag': 1.5, 'cup': 1.5, 'foil': 0.9, 'hook': 0.8, 'rear': 0.5, 'lid': 1.0, 'led': 0.2}
W, H, D = 0.5, 1.83, 0.85
X0, X1, Y0, Y1 = -0.455, 0.225, 0.455, 1.715    # the window
BACK, GLASS = 0.330, 0.822
SHELF = 0.776                                   # the front of the trays
# floor, how wide one place is, how deep one thing is, and what stands there with its price. None: sold out
ROWS = (
    (1.478, 0.136, 0.062, (('salt chips', 180), ('seaweed chips', 180), ('fire chips', 200), ('wasabi', 190), ('shrimp', 180))),
    (1.246, 0.136, 0.062, (('puffs', 150), ('salt chips', 180), ('moon', 260), (None, 190), ('puffs', 150))),
    (1.076, 0.0755, 0.030, (('kuro', 160), ('kuro', 160), ('nuts', 170), ('awake', 220), ('awake', 220), ('mint', 120), ('caramel', 130), ('milk', 150), ('milk', 150))),
    (0.914, 0.1133, 0.108, (('soba', 240), ('hell', 260), ('curry', 250), ('sea', 240), ('fox', 230), ('hell', 260))),
    (0.744, 0.0971, 0.034, (('battery', 480), ('mask', 300), ('plugs', 350), ('memory', 980), ('cable', 890), ('battery', 480), ('mask', 300))),
    (0.505, 0.136, 0.062, (('moon', 260), ('fire chips', 200), ('shrimp', 180), ('seaweed chips', 180), ('wasabi', 190))),
)
SIZE = {0: (0.126, 0.186, 0.046), 1: (0.126, 0.186, 0.046), 2: (0.041, 0.122, 0.016), 3: (0.094, 0.106, 0.094), 4: (0.078, 0.120, 0.018), 5: (0.126, 0.186, 0.046)}


def bolt(w, x, y, z, r=0.006, mat='steel'):
    with w.push(move(x, y, z)):
        w.extrude(mat, circle(r, 12), 0, 0.0016)
        w.extrude(mat, circle(r * 0.62, 6), 0.0016, 0.0030)


def frame(w, mat, x0, y0, x1, y1, wide, z0, z1, bevel=0.002):
    w.box(mat, x0 - wide, y0 - wide, z0, x0, y1 + wide, z1, bevel)
    w.box(mat, x1, y0 - wide, z0, x1 + wide, y1 + wide, z1, bevel)
    w.box(mat, x0, y0 - wide, z0, x1, y0, z1, bevel)
    w.box(mat, x0, y1, z0, x1, y1 + wide, z1, bevel)


def build(w):
    w.box(SIDE, -W, 0.09, 0.0, W, H, 0.745, 0.010, 's')
    w.box('dark', -0.47, 0.03, 0.05, 0.47, 0.10, 0.72)
    for x in (-0.42, 0.42):
        for z in (0.08, 0.70):
            with w.push(move(x, 0, z) @ rot_x(-90)):
                w.extrude('steel', circle(0.030, 14), 0, 0.012)
                w.extrude('steel', circle(0.011, 10), 0.012, 0.10)
    for s in (-1, 1):
        with w.push(rot_y(90 * s) @ move(0, 0, W)):
            q = -s
            x0, x1 = sorted((q * 0.06, q * 0.68))
            frame(w, SIDE, x0, 0.50, x1, 1.72, 0.006, -0.001, 0.0035, 0.0015)
            for k in range(8):
                a, b = sorted((q * 0.14, q * 0.60))
                with w.push(move((a + b) / 2, 0.19 + k * 0.030, 0.0) @ rot_x(24)):
                    w.box(SIDE, a - (a + b) / 2, -0.010, -0.003, b - (a + b) / 2, 0.010, 0.0035, 0.001)
            for y in (0.14, 0.47, 0.9, 1.3, 1.79):
                for x in (q * 0.025, q * 0.72):
                    bolt(w, x, y, 0.0, 0.005)
    w.box('rubber#101012', -W + 0.006, 0.108, 0.7445, W - 0.006, H - 0.008, 0.7555, 0.0, 'sn')
    z0, z1 = 0.755, D
    # the door around the big pane, and the wide post on the right that holds everything that thinks
    w.box(FRONT, -W, 0.10, z0, X0, H, z1, 0.008)
    w.box(FRONT, X1, 0.10, z0, W, H, z1, 0.008)
    w.box(FRONT, X0 - 0.004, Y1, z0, X1 + 0.004, H, z1 - 0.0004, 0.008)
    w.box(FRONT, X0 - 0.004, 0.10, z0, X1 + 0.004, Y0, z1 - 0.0004, 0.008)
    for y in (0.35, 1.0, 1.6):
        w.tube('steel', [(-W - 0.004, y - 0.035, 0.750), (-W - 0.004, y + 0.035, 0.750)], 0.008, 12)
    frame(w, 'rubber#141416', X0, Y0, X1, Y1, 0.010, z1 - 0.030, z1 + 0.003, 0.003)
    frame(w, 'steel', -0.440, 1.742, 0.440, 1.806, 0.005, z1 - 0.002, z1 + 0.004, 0.0015)
    w.box('header', -0.440, 1.742, z1 - 0.002, 0.440, 1.806, z1 + 0.0015)
    # the post: a screen, keys with letters and numbers, notes, coins, cards, change
    cx, P = 0.3625, z1 + 0.003
    w.extrude('brushed', rounded(0.226, 1.060, 0.010, 4, cx, 1.145), z1 - 0.001, P)
    for x in (cx - 0.103, cx + 0.103):
        for y in (0.630, 1.145, 1.660):
            bolt(w, x, y, P, 0.0045)
    w.extrude('panel', rounded(0.196, 0.262, 0.010, 4, cx, 1.525), P, P + 0.006)
    w.box('screen', cx - 0.086, 1.408, P + 0.006, cx + 0.086, 1.642, P + 0.0072, 0.001)
    w.extrude('panel', rounded(0.150, 0.170, 0.008, 4, cx - 0.018, 1.290), P, P + 0.004)
    for r in range(5):
        for c in range(4):
            w.extrude('gloss', rounded(0.0285, 0.0255, 0.004, 3, cx - 0.018 + (c - 1.5) * 0.0345, 1.290 + (2 - r) * 0.0315), P + 0.004, P + 0.0095 - (0.002 if (r, c) in ((4, 0), (0, 3)) else 0), 0.0)
    w.extrude('panel', rounded(0.090, 0.082, 0.008, 4, cx - 0.045, 1.145), P, P + 0.006)
    w.box('gloss', cx - 0.082, 1.130, P + 0.006, cx - 0.008, 1.158, P + 0.018, 0.004)
    w.box('black', cx - 0.075, 1.1425, P + 0.018, cx - 0.015, 1.1452, P + 0.0183)
    w.extrude('panel', rounded(0.064, 0.082, 0.008, 4, cx + 0.060, 1.145), P, P + 0.004)
    with w.push(move(cx + 0.060, 1.152, P + 0.004)):
        w.extrude('steel', circle(0.022, 32), 0, 0.005)
        w.extrude('steel', circle(0.0165, 32), 0.005, 0.007)
        w.box('black', -0.0013, -0.0135, 0.0070, 0.0013, 0.0135, 0.0073)
    w.extrude('panel', rounded(0.170, 0.150, 0.014, 5, cx, 1.000), P, P + 0.012)
    w.extrude('gloss', rounded(0.154, 0.134, 0.010, 5, cx, 1.000), P + 0.012, P + 0.0135)
    w.box('note#f0eee4', cx - 0.085, 0.800, P, cx + 0.085, 0.900, P + 0.0015, 0.0005)
    w.box('steel', cx - 0.070, 0.665, P, cx + 0.070, 0.757, P + 0.010, 0.004)
    w.box('black', cx - 0.058, 0.675, P + 0.010, cx + 0.058, 0.747, P + 0.0104)
    with w.push(move(cx, 0.745, P + 0.012) @ rot_x(-9)):
        w.box('gloss', -0.056, -0.066, -0.001, 0.056, 0.0, 0.003, 0.0015)
        w.tube('steel', [(-0.058, 0, 0.001), (0.058, 0, 0.001)], 0.0025, 8)
    with w.push(move(0.482, 1.02, z1)):
        w.extrude('steel', circle(0.011, 28), 0, 0.007)
        w.extrude('brass', circle(0.007, 20), 0.007, 0.0085)
    # where it falls: a wide flap with a grip, set into the door
    xm = (X0 + X1) / 2
    frame(w, 'panel', xm - 0.300, 0.190, xm + 0.300, 0.395, 0.022, z1 - 0.004, z1 + 0.014, 0.006)
    w.box('black', xm - 0.300, 0.190, z1 - 0.003, xm + 0.300, 0.395, z1 + 0.0005)
    with w.push(move(xm, 0.390, z1 + 0.008) @ rot_x(4)):
        w.box('gloss', -0.293, -0.192, -0.002, 0.293, 0.0, 0.003, 0.001)
        w.box('panel', -0.120, -0.185, 0.003, 0.120, -0.145, 0.006, 0.001)
        w.tube('steel', [(-0.300, 0.001, 0), (0.300, 0.001, 0)], 0.0035, 10)
    w.box('steel', -0.44, 0.112, z1 - 0.001, 0.44, 0.160, z1 + 0.002, 0.001)
    for x in (-0.478,):
        for y in (0.135, 0.45, 0.925, 1.45, 1.795):
            bolt(w, x, y, z1, 0.005)
    # a page somebody has taped to the glass
    with w.push(move(-0.165, 1.150, GLASS + 0.0015) @ rot_z(-5)):
        w.grid('note#efe3a8', (0, 0, 0), (0.088, 0, 0.0), (0, 0.064, 0), 8, 6, bend=lambda v, a, b: v + np.stack([0 * a, 0 * a, 0.010 * np.clip(a - b - 0.1, 0, 1) ** 2], 1))
    w.tube('rubber#151517', [(0.44, 0.16, 0.02), (0.515, 0.13, 0.025), (0.532, 0.05, 0.03), (0.535, 0.006, 0.05), (0.56, 0.006, 0.02), (0.60, 0.006, 0.004)], 0.0055, 8)
    from goods import behind
    behind(w, -0.9)


def pillow(w, mat, wide, high, thick, seed, nu=22, nv=46):
    """A bag full of air and a few crisps: flat seams above and below, folds that run out of them."""
    rng = np.random.default_rng(seed)
    a = rng.uniform(0, 6.3, 6)
    def bend(v):
        x, y = v[:, 0] / (wide / 2), v[:, 1] / high * 2 - 1
        seam = np.clip((1 - np.abs(y)) / 0.10 - 0.35, 0, 1)
        belly = (1 - np.abs(x) ** 2.6) ** 0.62 * np.clip(1 - np.abs(y) ** 3.0, 0, 1) ** 0.55 * seam ** 0.7
        folds = np.sin(x * 9 + a[0] + 1.3 * np.sin(y * 3 + a[1])) * np.abs(y) ** 3 * 0.10 + np.sin(x * 21 + a[2]) * np.abs(y) ** 5 * 0.05 + 0.05 * np.sin((x * np.cos(a[3]) + y) * 7 + a[4]) * np.abs(x) ** 1.5
        crimp = 0.0006 * np.cos(v[:, 1] * 2 * np.pi / 0.0022) * (seam == 0)
        v = v.copy()
        v[:, 2] += thick * (belly * (1 + folds)) + crimp + 0.004 * np.sin(x * 2 + a[5]) * (1 - seam)
        v[:, 0] *= 1 - 0.07 * belly
        return v
    w.grid(mat, (-wide / 2, 0, 0), (wide / 2, 0, 0), (-wide / 2, high, 0), nu, nv, bend=lambda p, s, t: bend(p))


def spiral(w, r, pitch, turns, z1, start):
    # the first loops are seen from close up, those behind hardly at all
    for a0, a1, k, sides in ((0, 1.5, 36, 8), (1.5, turns, 14, 4)):
        t = np.linspace(a0 * 2 * np.pi, a1 * 2 * np.pi, int((a1 - a0) * k) + 1)
        w.tube('wire', [(r * np.sin(a + start), r * np.cos(a + start) + r, z1 - pitch * a / (2 * np.pi)) for a in t], 0.0021, sides)


def noodle(w, t, name):
    """A cup that opens upward, with a paper lid whose tab sticks out."""
    w.lathe(f'cup{t}', [(0.0335, 0.0), (0.0350, 0.0005), (0.0362, 0.004), (0.0455, 0.1005)], 48)
    w.lathe('lid#e8e4d8', [(0.0455, 0.1005), (0.0478, 0.1010), (0.0482, 0.1030), (0.0474, 0.1046), (0.0452, 0.1042), (0.0, 0.1042)], 48)
    return dict(kind='cup', name=name, tag=t, m=w.at.copy(), y0=0.0005, y1=0.1005, r=0.041)


def inside(w):
    c = 'wall#9fa8ab'
    w.quad(c, (X0, Y0, BACK), (X1, Y0, BACK), (X1, Y1, BACK), (X0, Y1, BACK))
    for s, x in ((-1, X0 + 0.0008), (1, X1 - 0.0008)):
        q = [(x, Y0, BACK), (x, Y0, GLASS), (x, Y1, GLASS), (x, Y1, BACK)]
        w.quad(c, *(q if s > 0 else q[::-1]))
    w.quad(c, (X0, Y1, BACK), (X1, Y1, BACK), (X1, Y1, GLASS), (X0, Y1, GLASS))
    w.quad(c, (X0, Y0, GLASS), (X1, Y0, GLASS), (X1, Y0, BACK), (X0, Y0, BACK))
    for x, s in ((X0, 1), (X1, -1)):
        # a strip of little lamps up both sides of the door
        w.box('led#f4f8ff', min(x, x + s * 0.007), Y0 + 0.02, 0.800, max(x, x + s * 0.007), Y1 - 0.02, 0.812, 0.001)
    told, rng, n = [], np.random.default_rng(8), 0
    for r, (floor, step, deep, things) in enumerate(ROWS):
        wide, high, thick = SIZE[r]
        w.box('tray#4a4f54', X0 + 0.004, floor - 0.0035, BACK, X1 - 0.004, floor, SHELF, 0.0, 'n')
        w.box('rail#d9dcde', X0 + 0.004, floor - 0.034, SHELF - 0.002, X1 - 0.004, floor + 0.005, SHELF + 0.002, 0.001)
        first = (X0 + X1) / 2 - step * (len(things) - 1) / 2
        for k, (name, price) in enumerate(things):
            x = first + k * step
            told.append(dict(kind='price', at=(x, floor - 0.0155, SHELF + 0.0035), code='ABCDEF'[r] + str(k + 1), price=price, name=name, step=step))
            w.box('card', x - min(step * 0.46, 0.046), floor - 0.029, SHELF + 0.002, x + min(step * 0.46, 0.046), floor - 0.002, SHELF + 0.0035, 0.0006)
            if k:
                w.tube('wire', [(x - step / 2, floor + 0.002, SHELF - 0.008), (x - step / 2, floor + 0.05, SHELF - 0.010), (x - step / 2, floor + 0.05, BACK)], 0.0016, 6)
            coil = min(step * 0.43, 0.054) if r != 3 else 0.049
            spiral_at = float(rng.uniform(-0.3, 0.3))
            with w.push(move(x, floor + 0.0025, 0)):
                spiral(w, coil, deep, (SHELF - 0.02 - BACK) / deep, SHELF - 0.010, np.pi + spiral_at)
            if name is None:
                continue
            many = {0: 4, 1: 4, 2: 5, 3: 2, 4: 4, 5: 4}[r]
            for q in range(many):
                n += 1
                t = f'{n:03d}'
                z = SHELF - 0.016 - deep * (q + 0.62) + float(rng.uniform(-0.003, 0.003))
                lean, twist = float(rng.normal(-3, 2)), float(rng.normal(0, 3))
                if (r, k, q) == (0, 2, 0):
                    # the one that didn't fall
                    z, lean, twist = SHELF - 0.040, 17.0, 6.0
                with w.push(move(x + float(rng.uniform(-0.003, 0.003)), floor + 0.003, z) @ rot_y(twist) @ rot_x(lean) @ rot_z(float(rng.normal(0, 1.2)))):
                    if r == 3:
                        told.append(noodle(w, t, name) | dict(turn=float(rng.normal(0, 12))))
                        continue
                    mat = ('bag' if q == 0 else 'rear') + t
                    if r in (0, 1, 5):
                        pillow(w, mat, wide, high, thick * float(rng.uniform(0.8, 1.05)), n, *((22, 46) if q == 0 else (10, 16)))
                    elif r == 2:
                        pillow(w, mat, wide, high, thick, n, *((10, 34) if q == 0 else (6, 8)))
                    else:
                        w.extrude(mat, rounded(wide, high, 0.004, 4, 0, high / 2), 0, 0.0008)
                        with w.push(move(0, high * 0.34, 0)):
                            w.extrude('hook#f4f7f8', rounded(wide * 0.80, high * 0.52, 0.006, 4), 0.0008, 0.0012)
                    told.append(dict(kind='front', name=name, mat=mat, m=w.at.copy(), wide=wide, high=high, thick=thick, r=r))
    return told


def paint(s, told):
    import wear as a
    from wear import step
    from brands import pack
    from type import write
    a.basics(s)
    s.clear = np.zeros(len(s.P), np.float32)
    tint = a.tints(s)
    s.lay(s.of('wall'), tint, 0.5)
    s.lay(s.of('tray'), tint, 0.45, 0.6)
    s.lay(s.of('rail'), tint, 0.3, 0.9)
    s.lay(s.of('wire'), (0.55, 0.55, 0.56), 0.28, 1.0)
    s.lay(s.of('lid'), tint, 0.3, 0.3)
    s.lay(s.of('led') + s.of('card'), '#f4f5f2', 0.25)
    s.lay(s.of('hook'), tint, 0.12)
    glow = np.zeros((len(s.P), 3), np.float32)
    cache = {}
    def art(name, wide, high, zoom):
        if (name, zoom) not in cache:
            p = pack(name, high if wide < 42 else wide, wide if wide < 42 else high, zoom)
            cache[name, zoom] = np.rot90(p) if wide < 42 else p
        return cache[name, zoom]
    for g in told:
        if g['kind'] == 'cup':
            s.wrap(art(g['name'], g['r'] * 2000 * np.pi, 100, 1.0), g['m'], g['y0'], g['y1'], s.of('cup' + g['tag']), g['turn'], 0.45)
        elif g['kind'] == 'front':
            m, on = g['m'], s.of(g['mat'])
            foil = g['r'] in (0, 1, 2, 5)
            pic = art(g['name'], g['wide'] * 1000, g['high'] * 1000, 1.0 if g['mat'].startswith('bag') else 0.5)
            s.lay(on, '#b9bcc0', 0.26, 0.9 if foil else 0.0)
            s.stamp(pic, m[:3, 3] + m[:3, 1] * g['high'] / 2 + m[:3, 2] * 0.01, m[:3, 0], m[:3, 1], g['wide'] * (1.0 if g['r'] != 2 else 1.02), depth=0.09, rough=0.27 if foil else 0.35, wear=on, metal=0.32 if foil else 0.0, steep=-0.5)
            if g['r'] == 4:
                # what's in the blister, seen through its plastic
                s.stamp(pic, m[:3, 3] + m[:3, 1] * g['high'] / 2 + m[:3, 2] * 0.01, m[:3, 0], m[:3, 1], g['wide'], depth=0.02, rough=0.08, wear=s.of('hook') * 0.92)
            # creases catch the light where the print has cracked
            s.lay(on * step(0.70, 0.86, s.noise(0.0025, 5, 3)) * step(0.3, 0.8, s.edge) * 0.5, (0.7, 0.7, 0.7), 0.3)
        else:
            out = g['name'] is None
            def card(d, w, h, g=g, out=out):
                d.rounded_rectangle((0, 0, w - 1, h - 1), 10, '#f8f8f4')
                d.rounded_rectangle((8, 8, 168, h - 9), 10, '#16343a')
                write(d, g['code'], 88, 12, 150, '#ffffff', 'bebas-neue', 400, middle=True)
                if out:
                    write(d, '売切', 340, 34, 120, '#c3161c', 'dela-gothic-one', 400, middle=True)
                else:
                    write(d, str(g['price']), 310, 10, 156, '#15171a', 'bebas-neue', 400, middle=True)
                    write(d, '円', 445, 92, 62, '#15171a', weight=700)
            wide = 2 * min(g['step'] * 0.46, 0.046)
            s.stamp(a.label(500, 190, card), g['at'], (1, 0, 0), (0, 1, 0), min(wide, 0.071), depth=0.002, rough=0.16)
    glow += s.of('led')[:, None] * np.array([0.9, 0.96, 1.0]) * (0.5 + 0.5 * (np.cos(s.P[:, 1] * 2 * np.pi / 0.0166) > 0))[:, None]
    s.lay(step(0.8, 0.95, s.G[:, 1]) * (s.of('tray') + s.of('rail')) * (0.25 + 0.5 * s.noise(0.02, 4)), (0.16, 0.14, 0.12), 0.85)
    s.lay(s.of('wall') * np.clip(s.hollow * 1.2, 0, 1) * 0.5, (0.08, 0.07, 0.06), 0.8)
    s.glow = glow


def shine(s, back):
    """Two strips of lamps beside the glass."""
    lamps = [((x, (Y0 + Y1) / 2, 0.806), (q, 0, -0.75), 0.008, Y1 - Y0 - 0.06, (0.90, 0.96, 1.0), 6.5) for x, q in ((X0 + 0.012, 1), (X1 - 0.012, -1))]
    lamps.append((((X0 + X1) / 2, Y1 - 0.006, 0.79), (0, -1, -0.5), 0.60, 0.010, (1.0, 0.95, 0.88), 5.0))
    s.seen = s.shoot((-0.11, 1.40, 1.95), lamps, back, samples=SAMPLES)
    s.color = s.color * 0.35


SAMPLES = 32
GLOW, GLOW_IN = 1.15, 0.66
PANES = [[(X0, Y0, GLASS), (X1, Y0, GLASS), (X1, Y1, GLASS), (X0, Y1, GLASS)]]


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
    tint = a.tints(s)
    s.lay(s.of('panel'), '#26282c', 0.42, 0.0)
    s.high += s.of('panel') * (s.noise(0.0012, 41, 2) - 0.5) * 0.00006
    s.lay(s.of('gloss') + s.of('screen'), '#0b0c0e', 0.10, 0.0)
    s.lay(s.of('header'), '#ffffff', 0.14, 0.0)
    s.lay(s.of('note'), tint, 0.75, 0.0)
    glow = np.zeros((len(s.P), 3), np.float32)
    def lit(pic, at, wide, much, mask=None, depth=0.004):
        s.glow = None
        s.stamp(pic, at, (1, 0, 0), (0, 1, 0), wide, depth=depth, rough=0.14, glow=1.0)
        if s.glow is not None:
            glow[:] = np.maximum(glow, s.glow * (much if mask is None else (much * mask)[:, None]))
    # a moon that rises out of the lower edge, and hills of paint around the corner
    for c, r0, col in ((0.46, 0.34, '#e8a23a'), (0.42, 0.30, '#16343a')):
        s.lay(step(r0 + 0.001, r0 - 0.001, np.hypot(x - 0.30, y - 0.10)) * p * front * (z > 0.83) * (c == 0.46), col, 0.24)
    wave = 0.20 + 0.035 * np.sin(x * 7) + 0.02 * np.sin(x * 17 + 1)
    s.lay(step(0.001, -0.001, y - wave) * p * front * (z > 0.83), '#0c1d22', 0.24)
    for sx in (-1, 1):
        s.stamp(a.label(330, 1180, lambda d, w, h: write(d, '夜食', w / 2, 0, 300, '#e8a23a', 'dela-gothic-one', 400, vertical=True)), (sx * W, 1.10, 0.38), (0, 0, -sx), (0, 1, 0), 0.34, rough=0.3)
        s.stamp(a.label(1100, 130, lambda d, w, h: write(d, 'MIDNIGHT SNACKS', w / 2, 0, 116, '#e9e5d8', 'bebas-neue', 400, middle=True, gap=1.1)), (sx * W, 0.62, 0.38), (0, 0, -sx), (0, 1, 0), 0.52, rough=0.3)
    def head(d, w, h):
        d.rectangle((0, 0, w, h), '#fff6dc')
        d.rectangle((0, 0, 330, h), '#16343a')
        d.ellipse((100, 30, 230, 160), '#e8a23a')
        d.ellipse((135, 15, 245, 125), '#16343a')
        write(d, '夜食', 380, -12, 140, '#16343a', 'dela-gothic-one', 400)
        write(d, 'おなかも心も、からっぽの人へ', 780, 52, 74, '#b3341c', 'mochiy-pop-one', 400)
        write(d, '24H', 2260, -20, 150, '#16343a', 'anton', 400)
    lit(a.label(2600, 190, head), (0, 1.774, D + 0.0015), 0.876, 0.62, 0.45 + 0.65 * np.exp(-((y - 1.780) / 0.03) ** 2) * (0.85 + 0.3 * s.noise(0.15, 31)))
    cx, P = 0.3625, D + 0.003
    def screen(d, w, h):
        d.rectangle((0, 0, w, h), '#06262b')
        for k in range(0, h, 6):
            d.line((0, k, w, k), '#072f35', 2)
        write(d, 'いらっしゃいませ', w / 2, 40, 66, '#9ff5e6', 'dotgothic16', 400, middle=True)
        write(d, '番号を押してください', w / 2, 126, 50, '#5fd6c6', 'dotgothic16', 400, middle=True)
        d.rounded_rectangle((70, 220, w - 70, 450), 16, None, '#ffb648', 6)
        write(d, 'E4', w / 2, 226, 220, '#ffb648', 'bebas-neue', 400, middle=True)
        write(d, '記憶カード 64時間', w / 2, 476, 48, '#9ff5e6', 'dotgothic16', 400, middle=True)
        write(d, '980円', w / 2, 540, 82, '#ffffff', 'dotgothic16', 400, middle=True)
        write(d, '残高 10円', w / 2, 670, 54, '#ff6a4a', 'dotgothic16', 400, middle=True)
        write(d, 'もう一度考えますか？', w / 2, 760, 50, '#5fd6c6', 'dotgothic16', 400, middle=True)
        d.rounded_rectangle((60, 832, w / 2 - 15, 910), 12, '#5fd6c6')
        d.rounded_rectangle((w / 2 + 15, 832, w - 60, 910), 12, None, '#5fd6c6', 4)
        write(d, 'はい', w / 4 + 22, 838, 54, '#06262b', 'dotgothic16', 400, middle=True)
        write(d, 'もう一度', w * 3 / 4 - 22, 838, 54, '#5fd6c6', 'dotgothic16', 400, middle=True)
    lit(a.label(690, 940, screen), (cx, 1.525, P + 0.0072), 0.170, 0.7)
    keys = ['ABC', '123', '456', '789', '#0<']
    rows = [('A', '1', '2', '3'), ('B', '4', '5', '6'), ('C', '7', '8', '9'), ('D', '取消', '0', 'OK'), ('E', 'F', '', '返')]
    for r in range(5):
        for c in range(4):
            t = rows[r][c]
            ink = '#ffb648' if c == 0 or r == 4 else '#ff6a4a' if t == '取消' else '#7dffb0' if t == 'OK' else '#eaf6ff'
            if t:
                lit(a.label(200, 180, lambda d, w, h: write(d, t, w / 2, 20 if len(t) < 2 else 46, 130 if len(t) < 2 else 78, ink, weight=800, middle=True)), (cx - 0.018 + (c - 1.5) * 0.0345, 1.290 + (2 - r) * 0.0315, P + 0.0092), 0.0265, 0.5)
    def touch(d, w, h):
        d.ellipse((230, 30, 470, 270), None, '#ff5a8a', 12)
        for k in range(3):
            d.arc((345 - k * 24, 150 - 45 - k * 24, 435 + k * 24 - 20, 150 + 45 + k * 24), -50, 50, '#fff0f4', 11)
        d.rounded_rectangle((280, 105, 345, 195), 8, None, '#fff0f4', 9)
        write(d, 'かざしてください', w / 2, 300, 66, '#fff0f4', weight=700, middle=True)
        write(d, '電子マネー・社員証・定期', w / 2, 400, 46, '#d88aa2', weight=700, middle=True)
    lit(a.label(700, 500, touch), (cx, 1.000, P + 0.0135), 0.150, 0.55)
    lit(a.label(350, 60, lambda d, w, h: [d.polygon([(40 + k * 110, 8), (90 + k * 110, 8), (65 + k * 110, 50)], '#39ff7a') for k in range(3)]), (cx - 0.045, 1.1735, P + 0.006), 0.060, 0.9)
    for text, at, wide in ((('紙幣', '千円札のみ'), (cx - 0.045, 1.1165, P + 0.006), 0.060), (('硬貨', '10〜500'), (cx + 0.060, 1.1175, P + 0.004), 0.054)):
        s.stamp(a.label(560, 150, lambda d, w, h: (write(d, text[0], w / 2, 0, 66, '#f0f0ec', weight=800, middle=True), write(d, text[1], w / 2, 82, 54, '#c9c9c4', weight=500, middle=True))), at, (1, 0, 0), (0, 1, 0), wide, depth=0.003, rough=0.4)
    def rules(d, w, h):
        d.rectangle((0, 0, w, 120), '#b3341c')
        write(d, 'お願い', w / 2, 14, 82, '#ffffff', weight=800, middle=True)
        for k, t in enumerate(('・ガラスをたたかないでください', '・熱湯は右どなりの自販機へ', '・商品が落ちない時は 0120-000-714')):
            write(d, t, 30, 146 + k * 106, 62, '#1a1a1c', weight=700)
    s.stamp(a.label(1020, 590, rules, '#f0eee4'), (cx, 0.850, P + 0.0015), (1, 0, 0), (0, 1, 0), 0.170, depth=0.002, rough=0.45)
    xm = (X0 + X1) / 2
    s.stamp(a.label(900, 150, lambda d, w, h: (write(d, '取出口', 260, 6, 108, '#e9e7dc', weight=800, middle=True), write(d, 'PUSH', 640, 0, 130, '#e9e7dc', 'anton', 400, middle=True))), (xm, 0.222, D + 0.006), (1, 0, 0), (0, 1, 0), 0.20, depth=0.03, rough=0.3, wear=s.of('panel'))
    def note(d, w, h):
        for k, t in enumerate(('A3 が', 'ひっかかっています', '（三日前から）')):
            write(d, t, 30, 20 + k * 92, 68 if k != 1 else 62, '#22222a', 'yuji-mai', 400)
        d.rectangle((w / 2 - 60, 0, w / 2 + 60, 26), '#d9d4bc')
    with_tilt = np.radians(-5)
    c_, s_ = np.cos(with_tilt), np.sin(with_tilt)
    s.stamp(a.label(640, 330, note), (-0.165 + 0.044 * c_ - 0.030 * s_, 1.150 + 0.044 * s_ + 0.030 * c_, GLASS + 0.003), (c_, s_, 0), (-s_, c_, 0), 0.084, depth=0.02, rough=0.8, wear=s.of('note') * front)
    a.sun(s, 0.7 * (1 - s.of('header') - s.of('screen')))
    hole = a.chips(s, p, seed=211, much=0.55, size=0.016, thick=0.0002)
    low = step(0.30, 0.10, y) * p
    rot = step(0.60, 0.68, low * 0.5 + s.noise(0.03, 213) * 0.6) * low
    a.rust(s, rot, 214)
    a.scratches(s, p * front * (y < 0.9), 90, seed=215, long=0.07)
    a.scratches(s, s.of('brushed'), 120, seed=216, long=0.04)
    a.scratches(s, s.of('gloss'), 160, seed=218, long=0.05, color=(0.05, 0.05, 0.052))
    for at, r in (((cx, 1.29, P), 0.06), ((cx, 1.0, P), 0.06), ((xm, 0.22, D), 0.12), ((cx, 0.70, P), 0.04)):
        s.rough += s.near(at, r) * (0.10 + 0.35 * s.noise(0.006, 219)) * (s.metal * 0.8 + 0.3)
    def sticker(text, ground, ink, face='dela-gothic-one'):
        return a.label(420, 160, lambda d, w, h: write(d, text, w / 2, 26, 92, ink, face, 400, middle=True), ground, 12)
    torn = step(0.28, 0.40, s.noise(0.012, 217))
    for text, g, ink, face, at, wide, tilt in (('LISTEN', '#f2e03a', '#151515', 'anton', (0.30, 0.52, D), 0.085, 0.12), ('ねむれない', '#e9e6da', '#3a1a5a', 'mochiy-pop-one', (0.405, 0.47, D), 0.10, -0.10), ('東港ラジオ', '#b3341c', '#f2f2ea', 'reggae-one', (0.36, 0.40, D), 0.11, 0.05),
                                               ('NO SIGNAL', '#141414', '#e8d23a', 'anton', (-0.478, 1.10, D), 0.050, 1.55), ('カモメ運送', '#2f6a9a', '#f2f2ea', 'dela-gothic-one', (0.40, 0.145, D), 0.10, 0.03)):
        c = np.array([1, tilt, 0]) / np.hypot(1, tilt)
        s.stamp(sticker(text, g, ink, face), at, c, (-c[1], c[0], 0), wide, rough=0.5, wear=torn * (1 - s.of('steel')))
    clean = np.clip(s.of('gloss') + s.of('header') + s.of('screen') + s.of('black') + s.of('note'), 0, 1)[:, None]
    was = s.color.copy(), s.rough.copy()
    a.bleed(s, hole + rot, 0.10, 0.6)
    a.grime(s, 0.75)
    s.lay(step(0.45, 0.05, y) * s.noise(0.012, 118) * 0.7, (0.03, 0.027, 0.024), 0.8)
    a.dust(s, 0.9)
    s.color = s.color * (1 - 0.85 * clean) + was[0] * 0.85 * clean
    s.rough = s.rough * (1 - 0.7 * clean[:, 0]) + was[1] * 0.7 * clean[:, 0]
    s.glow = glow
