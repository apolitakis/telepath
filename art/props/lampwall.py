"""Shelves full of lamps, all of them on. 1.62 x 2.34 x 0.44 m. Front toward +z, origin: middle of its foot, at its back. See lampwall.md."""
import numpy as np
from kit import ball, circle, move, rot_x, rot_y, rot_z, rounded
from plush import mole
import shelfwall

EYES = [((0.95, 1.45, 3.0), (0, 1.12, 0.2), 46), ((-0.30, 1.35, 1.45), (-0.25, 1.22, 0.2), 48)]
BEVEL = 0.002
NEAR = 0.03
FAR = 0.3
SCALE = shelfwall.SCALE
SCALE_IN = {'wall': 0.45, 'shelf': 0.5, 'shade': 0.9, 'base': 1.1, 'metal': 1.1, 'cord': 0.6, 'tag': 2.6, 'fur': 1.4, 'nose': 1.3, 'eye': 1.6, 'neon': 1.0, 'blob': 1.0, 'prize': 1.3}
FLOORS = (0.18, 0.70, 1.20, 1.66)
LAMPS = []       # where light comes from: at, how wide, color, how much


def build(w):
    shelfwall.carcass(w)


def soft(p, times=3):
    """An outline with its corners rounded off. The ends stay."""
    p = np.array(p, float)
    for _ in range(times):
        q = np.empty((2 * (len(p) - 1), 2))
        q[0::2], q[1::2] = p[:-1] * 0.75 + p[1:] * 0.25, p[:-1] * 0.25 + p[1:] * 0.75
        p = np.vstack([p[:1], q, p[-1:]])
    return [tuple(x) for x in p]


def light(at, size, color, much):
    LAMPS.append((at, size, color, much))


def table(w, hue, warm, h=0.30, r=0.115, ribbed=False):
    """A base like a vase and a shade of cloth."""
    w.lathe(f'base#{hue}', [(0, 0), (0.055, 0), (0.057, 0.006)] + soft([(0.055, 0.007), (0.028, 0.014), (0.018, 0.035), (0.050, 0.085), (0.058, 0.115), (0.030, 0.155), (0.011, 0.165), (0.010, h - 0.10)]), 44, crease=50)
    a = [(r, h - 0.14), (r * 0.66, h)]
    n = 56
    w.lathe(f'shade#{warm}', [(r, h - 0.14), (r * 0.66, h)], n)
    w.lathe(f'shade#{warm}', [(r * 0.66 - 0.002, h), (r - 0.002, h - 0.14)], n)
    for q, y in a:
        w.tube('metal', [(q * np.cos(t), y, q * np.sin(t)) for t in np.linspace(0, 2 * np.pi, 41)[:-1]], 0.0018, 6, closed=True)
    ball(w, 'bulb', 0.024, (0, h - 0.085, 0), 16)


def globe(w, warm, r=0.085):
    w.lathe('metal', [(0, 0), (0.050, 0), (0.052, 0.008), (0.022, 0.018), (0.018, 0.045), (0.034, 0.052), (0, 0.054)], 34, crease=40)
    ball(w, f'shade#{warm}', r, (0, 0.045 + r, 0), 36)


def shroom(w, hue, warm):
    w.lathe(f'base#{hue}', [(0, 0), (0.060, 0)] + soft([(0.062, 0.003), (0.052, 0.028), (0.032, 0.080), (0.029, 0.140), (0.032, 0.160)]), 44, crease=60)
    w.lathe(f'shade#{warm}', soft([(0.125, 0.135), (0.127, 0.175), (0.105, 0.222), (0.060, 0.247), (0, 0.248)]), 52, crease=70)
    w.lathe(f'shade#{warm}', [(0, 0.160), (0.123, 0.135)], 44)


def lava(w, hue, hot, seed):
    rng = np.random.default_rng(seed)
    w.lathe('metal', [(0, 0), (0.060, 0), (0.046, 0.075), (0.042, 0.085)], 36, crease=40)
    w.lathe('metal', [(0.030, 0.300), (0.029, 0.318), (0.020, 0.350), (0, 0.352)], 36, crease=40)
    w.lathe(f'liquid#{hue}', soft([(0.042, 0.085), (0.049, 0.130), (0.047, 0.200), (0.039, 0.260), (0.030, 0.300)]), 40)
    for k in range(6):          # wax presses against the glass
        y, t = 0.105 + k * 0.032, rng.uniform(-1.0, 1.0)
        r = rng.uniform(0.012, 0.022)
        ball(w, f'blob#{hot}', r, (0.032 * np.sin(t), y, 0.032 * np.cos(t)), 18, (1, rng.uniform(0.8, 1.6), 0.9))


def plasma(w):
    w.lathe('base#101014', [(0, 0), (0.062, 0), (0.064, 0.010), (0.046, 0.055), (0.030, 0.062)], 36, crease=40)
    ball(w, 'liquid#1a0630', 0.080, (0, 0.135, 0), 36)
    rng = np.random.default_rng(8)
    for k in range(13):         # bolts crawl over the inside of the glass
        a, b = rng.uniform(-1.5, 1.5), rng.uniform(-0.2, 1.2)
        pts, r = [], 0.0808
        for q in range(9):
            pts.append((r * np.cos(b) * np.sin(a), 0.135 + r * np.sin(b), r * np.cos(b) * np.cos(a)))
            a += rng.normal(0, 0.10); b += rng.normal(0.0, 0.12)
        w.tube('bolt', pts, 0.0011, 5)
    ball(w, 'bulb', 0.010, (0, 0.135, 0.0745), 12)


def paper(w, warm, h=0.30, r=0.085):
    """A drum of folded paper on three short legs."""
    for k in range(3):
        t = k * 2.094 + 0.5
        w.tube('metal', [(r * 0.7 * np.cos(t), 0, r * 0.7 * np.sin(t)), (r * 0.6 * np.cos(t), 0.03, r * 0.6 * np.sin(t))], 0.003, 6)
    n = 40
    ring = [((r + (0.006 if i % 2 else -0.004)) * np.cos(i / n * 2 * np.pi), (r + (0.006 if i % 2 else -0.004)) * np.sin(i / n * 2 * np.pi)) for i in range(n)]
    with w.push(move(0, 0.028, 0) @ rot_x(-90)):
        w.extrude(f'shade#{warm}', ring, 0, h)


def desk(w, hue):
    w.lathe(f'base#{hue}', [(0, 0), (0.062, 0), (0.064, 0.008), (0.056, 0.018), (0, 0.022)], 36, crease=40)
    w.tube('metal', [(0, 0.02, 0), (-0.045, 0.17, -0.02)], 0.005, 10)
    w.tube('metal', [(-0.045, 0.17, -0.02), (0.035, 0.300, 0.03)], 0.005, 10)
    ball(w, 'metal', 0.010, (-0.045, 0.17, -0.02), 14)
    with w.push(move(0.035, 0.300, 0.03) @ rot_x(38) @ rot_z(14)):
        w.lathe(f'base#{hue}', [(0.064, -0.085)] + soft([(0.064, -0.084), (0.060, -0.040), (0.030, -0.010), (0.016, 0.004), (0.013, 0.018), (0, 0.020)]), 40, crease=50)
        w.lathe('shade#ffe2b0', [(0, -0.030), (0.040, -0.030), (0.062, -0.084)], 36)
        ball(w, 'bulb', 0.024, (0, -0.060, 0), 16)


def cat(w, hue):
    """A cat of bent glass on a block of wood."""
    w.box('base#3a2418', -0.085, 0, -0.03, 0.085, 0.03, 0.03, 0.004)
    path = [(-0.060, 0.045), (-0.066, 0.12), (-0.056, 0.170), (-0.060, 0.228), (-0.030, 0.196), (0.010, 0.196), (0.040, 0.228), (0.036, 0.170), (0.046, 0.12), (0.040, 0.045), (-0.055, 0.045)]
    pts = []
    for p, q in zip(path, path[1:]):
        pts += [(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, 0.0) for t in np.linspace(0, 1, 5)[:-1]]
    w.tube(f'neon#{hue}', pts + [(path[-1][0], path[-1][1], 0)], 0.0045, 10)
    w.tube(f'neon#{hue}', [(0.044, 0.06, 0), (0.078, 0.07, 0), (0.088, 0.12, 0), (0.074, 0.15, 0)], 0.0045, 10)
    for s in (-0.032, 0.012):
        w.tube('neon#fff2c0', [(s - 0.007, 0.152, 0.003), (s, 0.160, 0.003), (s + 0.007, 0.152, 0.003)], 0.0028, 8)
    w.tube('cord', [(0.05, 0.03, -0.01), (0.05, 0.05, -0.012)], 0.003, 6)


def inside(w):
    LAMPS.clear()
    shelfwall.walls(w, FLOORS, '3a2c24')
    rng = np.random.default_rng(5)
    warm, amber, white, rose = (1.0, 0.62, 0.28), (1.0, 0.45, 0.14), (1.0, 0.84, 0.62), (1.0, 0.36, 0.42)
    sets = [
        [('table', '1f4a5a', 'ffc98a', warm, 0.34, 0.135), ('lava', 'c83a10', 'ffd02a', amber), ('mole',), ('globe', 'ffe8c8', white, 0.100), ('table', 'd8cfc0', 'ff9a5a', amber, 0.30, 0.115)],
        [('shroom', 'd8d0c4', 'ff7a2a', amber), ('cat', 'ff3f8e', rose), ('paper', 'ffe0b0', warm), ('desk', '1a6a4a', white), ('lava', '1a3ac8', '6affd0', (0.3, 0.6, 1.0)), ('globe', 'ffd0a0', warm, 0.070)],
        [('globe', 'fff0dc', white, 0.085), ('table', '8a1a26', 'ffe0a8', warm, 0.32, 0.125), ('plasma',), ('shroom', '20242a', 'fff0d8', white), ('table', '2a3a2a', 'a8d88a', (0.7, 1.0, 0.4), 0.31, 0.120)],
        [('paper', 'ffd8a8', warm), ('desk', 'c8401c', white), ('lava', '6a10a8', 'ff6ab0', (0.9, 0.3, 1.0)), ('table', 'c8a03a', 'ffb0a0', rose, 0.33, 0.130), ('cat', '35d0ff', (0.3, 0.8, 1.0)), ('shroom', '7a2a1a', 'ffd890', warm)],
    ]
    for y, row in zip(FLOORS, sets):
        n = len(row)
        for k, it in enumerate(row):
            x = (k + 0.5) / n * 1.50 - 0.75 + float(rng.normal(0, 0.012))
            z = 0.215 + float(rng.uniform(-0.03, 0.05))
            with w.push(move(x, y, z) @ rot_y(float(rng.uniform(-14, 14)))):
                kind = it[0]
                if kind == 'table':
                    table(w, it[1], it[2], it[4], it[5]); light((x, y + it[4] + 0.01, z), 0.13, it[3], 1.1); light((x, y + it[4] - 0.145, z), 0.20, it[3], 1.6)
                elif kind == 'globe':
                    globe(w, it[1], it[3]); light((x, y + 0.05 + it[3] * 2.02, z), 0.16, it[2], 1.5); light((x, y + 0.05 + it[3], z + it[3] * 1.05), 0.14, it[2], 0.5)
                elif kind == 'shroom':
                    shroom(w, it[1], it[2]); light((x, y + 0.132, z), 0.20, it[3], 1.5)
                elif kind == 'lava':
                    lava(w, it[1], it[2], k + int(y * 10)); light((x, y + 0.20, z + 0.055), 0.08, it[3], 0.5)
                elif kind == 'plasma':
                    plasma(w); light((x, y + 0.14, z + 0.09), 0.10, (0.7, 0.3, 1.0), 0.6)
                elif kind == 'paper':
                    paper(w, it[1]); light((x, y + 0.34, z), 0.14, it[2], 1.2); light((x, y + 0.18, z + 0.10), 0.14, it[2], 0.5)
                elif kind == 'desk':
                    desk(w, it[1]); light((x + 0.03, y + 0.21, z + 0.08), 0.09, it[2], 1.5)
                elif kind == 'cat':
                    cat(w, it[1]); light((x, y + 0.14, z + 0.02), 0.12, it[2], 0.7)
                elif kind == 'mole':
                    mole(w, '0', 4, 1.9)
                    ball(w, 'bulb', 0.018, (0, 0.238, 0.078), 14)
                    light((x, y + 0.245, z + 0.11), 0.05, white, 0.9)
            if k % 2 == int(y * 10) % 2:
                shelfwall.tag(w, x + 0.095, y, *SAYS[len(shelfwall.TAGS) % len(SAYS)])
    return {}


SAYS = [('夕方六時', '1200'), ('考える人用', '800'), ('ひとりじゃない', '3000'), ('消えません', '450'), ('前の家の光', '900'), ('誰か来ると光る', '2400'), ('祖母の台所', '非売品'), ('眠れない夜に', '600'), ('嘘をつくと青', '1500'), ('片思い', '100'), ('停電の記憶', '700'), ('月の代わり', '5000')]


def paint(s, told):
    t = shelfwall.paint(s)
    for name, rough in (('base', 0.22), ('nose', 0.45), ('prize', 0.25), ('eye', 0.08), ('liquid', 0.05), ('blob', 0.05), ('shade', 0.7), ('neon', 0.3)):
        s.lay(s.of(name), t, rough)
    fur = s.of('fur')
    nap = s.noise(0.0016, 31, 3)
    s.lay(fur, t * (0.55 + 0.85 * nap)[:, None], 0.95)
    s.lay(s.of('metal'), (0.62, 0.50, 0.30), 0.25, 1.0)
    s.lay(s.of('cord'), (0.02, 0.02, 0.02), 0.5)
    s.lay(s.of('bulb'), (1, 1, 1), 0.3)
    s.lay(s.of('bolt'), (0.9, 0.5, 1.0), 0.3)
    weave = s.noise(0.0018, 9, 2, stretch=(1, 3, 1))
    glow = s.of('shade')[:, None] * t * (0.72 + 0.35 * weave)[:, None] * 0.95
    glow = glow + s.of('bulb')[:, None] * np.array([1.0, 0.92, 0.74]) + s.of('neon')[:, None] * t * 1.15 + s.of('blob')[:, None] * t * 0.85 + s.of('liquid')[:, None] * t * 0.32
    glow = glow + s.of('bolt')[:, None] * np.array([0.95, 0.55, 1.0])
    s.glow = np.clip(glow, 0, 1.2).astype(np.float32)


def shine(s, back):
    lamps = []
    for (x, y, z), wide, color, much in LAMPS:
        floor = max(f for f in FLOORS if f < y)
        down = y - floor < 0.23
        aim = (0, -1, 0.05) if down else (0, 1, 0.0)
        lamps.append(((x, y, z), aim, wide, wide, color, much * 1.5))
        lamps.append(((x, y, z + 0.02), (0, 0, -1), wide, wide, color, much * 0.35))
    s.seen = s.shoot((0.0, 1.45, 2.6), lamps, back, samples=SAMPLES)
    s.color = s.color * 0.4


SAMPLES = 40
GLOW, GLOW_IN = 1.0, 1.0


def age(s, *_):
    shelfwall.age(s, 'あかりの店', 'EVERY LAMP REMEMBERS A ROOM')
