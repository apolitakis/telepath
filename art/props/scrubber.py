"""A robot that washes the parking house's floor, and has a name. 1.0 x 1.35 x 1.3 m. It drives toward -z. See garage.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, circle, move, rot_x, rot_y, rot_z, sag

EYES = [((-1.5, 1.3, -2.0), (0, 0.5, 0), 42), ((0.5, 1.0, -1.4), (0, 0.55, -0.3), 46), ((-1.1, 0.5, -1.2), (-0.25, 0.15, -0.35), 46)]
SKIN, DEEP_ = '#e2dfd2', '#1d6f78'


def loft(w, mat, rows, n=72, e=0.42):
    """A body from rows of (height, half width, front, back)."""
    rows = np.array(rows, float)
    def at(p, u, t):
        k = t * (len(rows) - 1); i = np.clip(k.astype(int), 0, len(rows) - 2); f = k - i; f = f * f * (3 - 2 * f) * 0 + f
        q = rows[i] * (1 - f)[..., None] + rows[i + 1] * f[..., None]; a = u * 2 * np.pi; c, s = np.cos(a), np.sin(a)
        x = q[..., 1] * np.sign(c) * np.abs(c) ** e; z0 = (q[..., 2] + q[..., 3]) / 2; z = z0 - (q[..., 3] - q[..., 2]) / 2 * np.sign(s) * np.abs(s) ** e
        return np.stack([x, q[..., 0], z], -1)
    w.grid(mat, (0, 0, 0), (1, 0, 0), (0, 1, 0), n, (len(rows) - 1) * 4, bend=at)


def fill(me, w):
    r = me.rng
    # the tub and its hood, a seam between them, a bumper with stripes
    loft(w, 'lacquer' + DEEP_, [(0.085, 0.30, -0.44, 0.44), (0.10, 0.33, -0.48, 0.47), (0.30, 0.345, -0.50, 0.49), (0.36, 0.34, -0.495, 0.485)])
    loft(w, 'black', [(0.355, 0.325, -0.48, 0.47), (0.375, 0.325, -0.48, 0.47)])
    loft(w, 'lacquer' + SKIN, [(0.372, 0.34, -0.495, 0.485), (0.50, 0.335, -0.485, 0.480), (0.66, 0.315, -0.44, 0.465), (0.76, 0.285, -0.36, 0.44), (0.80, 0.24, -0.28, 0.40), (0.812, 0.10, -0.12, 0.24), (0.813, 0.001, 0.05, 0.06)])
    w.tube('rubber#17181a', bend([(-0.365, 0.20, 0.20), (-0.365, 0.20, -0.52), (0.365, 0.20, -0.52), (0.365, 0.20, 0.20)], 0.16, 10), 0.030, 14)
    for k in range(7):
        x = -0.18 + 0.06 * k; w.box('paint#e8c020', x - 0.013, 0.176, -0.5515, x + 0.013, 0.224, -0.5475, 0.001)
    # a face: a dark pane with two eyes and how it feels
    with w.push(move(0, 0.585, -0.462) @ rot_x(-16)):
        w.box('black', -0.185, -0.075, -0.016, 0.185, 0.075, 0.03, 0.014)
        me.sign(w, (0, 0, -0.016), 0.33, 0.125, words('#061012', [('◕  ‿  ◕', 0.06, 0.58, '#8ff6ff', 800), ('今日もぴかぴか Nice floor', 0.72, 0.17, '#8ff6ff', 600)]), face='-z', glow=1.1, mat='plate#061012', thick=0.002)
    # lamps, a laser's turret, a stalk with an orange lamp and a flag
    for s in (-1, 1):
        with w.push(move(s * 0.245, 0.43, -0.478) @ rot_x(-90) @ rot_z(s * 6)):
            w.lathe('black', [(0.036, -0.02), (0.036, 0.012), (0.030, 0.014)], 28, crease=35); w.lathe('lens#f4f8ff', m_.soft([(0.030, 0.010), (0.020, 0.018), (0, 0.021)], 2), 28)
    with w.push(move(0, 0.81, -0.12)):
        w.lathe('black', [(0.060, 0), (0.060, 0.022), (0.050, 0.026), (0.050, 0.058), (0.060, 0.062), (0.056, 0.080), (0, 0.084)], 36, crease=35); w.lathe('glaze#3a0a10', [(0.0505, 0.028), (0.0505, 0.056)], 36)
    w.tube('bright', [(0.20, 0.79, 0.30), (0.20, 1.22, 0.30)], 0.008, 10)
    with w.push(move(0.20, 1.22, 0.30)):
        w.lathe('black', [(0.030, 0), (0.030, 0.014), (0, 0.014)], 24, crease=35); w.lathe('lens#ff9a20', m_.soft([(0.026, 0.014), (0.026, 0.060), (0.016, 0.078), (0, 0.082)], 2), 24)
    def flag(p, u, t):
        return p + np.stack([0 * u, -0.012 * u, 0.020 * np.sin(u * 8) * u], 1)
    w.grid('cloth#e86a2a', (0.208, 1.03, 0.30), (0.40, 1.03, 0.30), (0.208, 1.15, 0.30), 20, 10, bend=flag)
    w.twin('cloth#e86a2a', 0.002)
    # a tank's cap, a grip, a red button, its name, and stickers of those who like it
    with w.push(move(-0.13, 0.800, 0.20)):
        w.lathe('dot#2a6ab0', [(0.062, 0), (0.062, 0.030), (0.055, 0.036), (0, 0.036)], 32, crease=35)
        for k in range(16):
            a = k * np.pi / 8; w.box('dot#2a6ab0', 0.062 * np.cos(a) - 0.005, 0.002, 0.062 * np.sin(a) - 0.005, 0.062 * np.cos(a) + 0.005, 0.028, 0.062 * np.sin(a) + 0.005, 0.002)
    w.tube('bright', bend([(-0.22, 0.60, 0.455), (-0.22, 0.90, 0.56), (0.22, 0.90, 0.56), (0.22, 0.60, 0.455)], 0.06, 6), 0.013, 12); w.tube('rubber#17181a', [(-0.14, 0.90, 0.56), (0.14, 0.90, 0.56)], 0.018, 12)
    with w.push(move(0.10, 0.800, 0.12)):
        w.lathe('dot#e8c020', [(0.032, 0), (0.032, 0.006), (0, 0.006)], 26, crease=40); w.lathe('dot#c81a14', m_.soft([(0.015, 0.006), (0.015, 0.018), (0.026, 0.022), (0.026, 0.030), (0, 0.036)], 1), 26)
    for s in (-1, 1):
        face = '-x' if s < 0 else '+x'
        me.sign(w, (s * 0.3475, 0.285, 0.0), 0.36, 0.100, words(DEEP_, [('ポチ POCHI', 0.10, 0.60, '#f4f0e0', 800), ('床を洗います I wash floors', 0.74, 0.20, '#f4f0e0', 600)]), face=face, rough=0.3, mat='plate' + DEEP_, thick=0.0012)
    # two round brushes in front, one a little worn, a rubber lip behind that drinks the water, a hose
    for s in (-1, 1):
        with w.push(move(s * 0.24, 0.0, -0.44) @ rot_y(s * 20)):
            w.lathe('dot#e8c020', [(0.095, 0.060), (0.095, 0.078), (0.03, 0.084), (0.03, 0.13), (0, 0.13)], 36, crease=35)
            for ring, q0, q1 in ((34, 0.085, 0.185 if s < 0 else 0.170), (26, 0.060, 0.130)):
                for k in range(ring):
                    a = k * 2 * np.pi / ring + float(r.uniform(-0.04, 0.04)); b = a + 0.16; w.tube('dot#3a8ac0' if k % 3 else 'dot#e8e4d8', [(q0 * np.cos(a), 0.062, q0 * np.sin(a)), (0.5 * (q0 + q1) * np.cos(a + 0.05), 0.040, 0.5 * (q0 + q1) * np.sin(a + 0.05)), (q1 * np.cos(b), 0.004, q1 * np.sin(b))], 0.0042, 5)
    a = np.linspace(-0.95, 0.95, 24)
    w.tube('steel', [(0.44 * np.sin(x), 0.060, 0.18 + 0.44 * np.cos(x) * 0.95) for x in a], 0.016, 10); 
    for x0, x1 in zip(a[:-1], a[1:]):
        w.beam('rubber#8a2a20', (0.45 * np.sin(x0), 0.027, 0.18 + 0.45 * np.cos(x0) * 0.95), (0.45 * np.sin(x1), 0.027, 0.18 + 0.45 * np.cos(x1) * 0.95), 0.006, 0.050, 0.0, up=(0, 1, 0))
    w.tube('rubber#26282c', bend([(0.0, 0.07, 0.60), (0.0, 0.20, 0.63), (0.10, 0.45, 0.58), (0.10, 0.50, 0.46)], 0.07, 7), 0.024, 14)
    for k in range(14):
        t = k / 13; w.tube('rubber#26282c', [(0.0245 * np.cos(q), 0.085 + 0.10 * t, 0.605 + 0.022 * t + 0.0245 * np.sin(q)) for q in np.linspace(0, 6.283, 18, endpoint=False)], 0.0035, 5, closed=True)
    for s in (-1, 1):
        with w.push(move(s * 0.27, 0.095, 0.16) @ rot_z(90)):
            w.lathe('rubber#151617', [(0, -0.028), (0.080, -0.028), (0.095, -0.018), (0.095, 0.018), (0.080, 0.028), (0, 0.028)], 36, crease=35)


D = Court(fill, 546)
build, age = D.build, D.age
