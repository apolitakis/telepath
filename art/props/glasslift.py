"""An elevator on the outside of a tower, glass on three sides. 2.5 m wide. Its floor at y = 0, the wall toward +z. See climbers.md."""
import numpy as np
from carriage import SCALE as OTHERS, Car, led, words
from kit import bend, move, rot_x, rot_y, rot_z, rounded

EYES = [((-3.6, 2.2, -5.4), (0, 1.25, 0), 34), ((0.9, 1.65, -1.9), (0.1, 1.3, 0.6), 62), ((2.6, 5.0, 3.0), (0, 2.6, 0), 36)]
BEVEL, NEAR, FAR, GLOW = 0.002, 0.06, 0.18, 2.6
SCALE = OTHERS
X, B, F, HIGH, KNEE, TOP = 1.22, 0.80, -0.92, 2.75, 0.42, 2.36
COPPER, NIGHT = '#8a5a3a', '#14181f'
ROUND = 0.34


STEPS = 15


def plan(grow=0.0, steps=STEPS):
    """Its outline from above, seen with z down: square toward the wall, round toward the city."""
    x, f, r = X + grow, F - grow, ROUND + grow
    a = np.linspace(0, np.pi / 2, steps)
    left = [(-x + r - r * np.cos(q), f + r - r * np.sin(q)) for q in a]
    right = [(x - r + r * np.sin(q), f + r - r * np.cos(q)) for q in a]
    return [(-x, B + grow), *left, *right, (x, B + grow)]


def ring(w, mat, y0, y1, out, into):
    """A band around it at a height."""
    p, q = plan(out), plan(-into)
    for (a, b), (c, d) in zip(zip(p, p[1:]), zip(q, q[1:])):
        w.quad(mat, (a[0], y0, a[1]), (a[0], y1, a[1]), (b[0], y1, b[1]), (b[0], y0, b[1]))
        w.quad(mat, (c[0], y0, c[1]), (d[0], y0, d[1]), (d[0], y1, d[1]), (c[0], y1, c[1]))
        for y, up in ((y1, True), (y0, False)):
            e = [(a[0], y, a[1]), (c[0], y, c[1]), (d[0], y, d[1]), (b[0], y, b[1])]
            w.quad(mat, *(e if up else e[::-1]))


def disc(w, mat, y, grow, up):
    p = plan(grow)
    w.poly(mat, [(x, y, z) for x, z in (p if not up else p[::-1])], (0, 1 if up else -1, 0))


def fill(me, w):
    r = me.rng
    # the floor: a tub of copper with a light under it
    ring(w, 'paint' + COPPER, -0.16, 0.02, 0.03, 0.02)
    disc(w, 'black', -0.16, 0.03, False)
    for k, (a, b) in enumerate(zip(plan(-0.10)[1:-1], plan(-0.10)[2:-1])):
        w.beam('bulb#ffd9a0', (a[0], -0.165, a[1]), (b[0], -0.165, b[1]), 0.03, 0.016)
    for i in range(12):
        for j in range(9):
            x, z = -1.1 + (i + 0.5) * 2.2 / 12, -0.80 + (j + 0.5) * 1.54 / 9
            if abs(x) > 0.95 and z < -0.62:
                continue
            w.box('case' + ('#4a3a30' if (i + j) % 2 else '#b8ab94'), x - 0.0905, 0.0, z - 0.0845, x + 0.0905, 0.012, z + 0.0845, 0.001)
    disc(w, 'case#4a3a30', 0.004, -0.02, True)
    # up to the knee: pressed copper, inside and outside, and the rail somebody leans on
    ring(w, 'paint' + COPPER, 0.02, KNEE, 0.0, 0.045)
    ring(w, 'bright', KNEE, KNEE + 0.03, 0.012, 0.055)
    ring(w, 'bright', 0.10, 0.118, 0.010, 0.0)
    ring(w, 'bright', 0.34, 0.358, 0.010, 0.0)
    for (x, z), (x1, z1) in zip(plan(0.0), plan(0.0)[1:]):
        long = np.hypot(x1 - x, z1 - z)
        for q in np.arange(0.06, long - 0.02, 0.12):
            a = (x + (x1 - x) * q / long, z + (z1 - z) * q / long); n = np.array([-(z1 - z), x1 - x]) / long
            n = n if n @ np.array(a) > 0 or a[1] > 0 and n[0] * a[0] > 0 else -n
            w.tube('bright', [(a[0], 0.128, a[1]), (a[0], 0.33, a[1])], 0.005, 6)
    rail = [(x, 1.00, z) for x, z in plan(-0.10)]
    rail[0], rail[-1] = (rail[0][0], 1.0, 0.55), (rail[-1][0], 1.0, 0.55)
    w.tube('wood#6a3d20', rail, 0.021, 14)
    # posts: two at the wall, four where the glass turns
    p = plan(0.0)
    for k in (1, STEPS, STEPS + 1, 2 * STEPS):
        x, z = p[k]
        w.tube('bright', [rail[k], (x * 0.985, 1.0, z * 0.985)], 0.008, 8)
        w.tube('bright', [(x * 0.985, KNEE, z * 0.985), (x * 0.985, TOP, z * 0.985)], 0.018, 12)
    for s in (-1, 1):
        w.box('paint' + COPPER, s * X - 0.035, 0.0, B - 0.07, s * X + 0.035, HIGH - 0.1, B, 0.006)
        w.box('bright', s * X - 0.039, KNEE, B - 0.045, s * X + 0.039, TOP, B - 0.030)
    # the crown: a drum with a lit band, and the ceiling
    ring(w, 'paint' + COPPER, TOP, TOP + 0.10, 0.02, 0.06)
    ring(w, 'bulb#ffc684', TOP + 0.10, TOP + 0.145, 0.006, 0.0)
    ring(w, 'paint' + COPPER, TOP + 0.145, HIGH - 0.06, 0.02, 0.06)
    ring(w, 'bright', HIGH - 0.06, HIGH - 0.03, 0.035, 0.06)
    disc(w, 'case#d8cfbe', TOP + 0.09, -0.02, False)
    disc(w, 'skirt', HIGH - 0.035, 0.03, True)
    for a, c in (((0, -0.05), 0.50), ((0, -0.05), 0.40)):
        w.tube('bright' if c > 0.45 else 'bulb#ffe6c0', [(a[0] + c * np.cos(q), TOP + 0.080, a[1] + c * 0.85 * np.sin(q)) for q in np.linspace(0, 2 * np.pi, 41)], 0.016 if c > 0.45 else 0.024, 10)
    for x in (-0.85, 0.85):
        for z in (-0.55, 0.45):
            with w.push(move(x, TOP + 0.088, z) @ rot_x(180)):
                w.lathe('bright', [(0.055, 0), (0.055, 0.008), (0.042, 0.010)], 24, crease=40); w.lathe('bulb#ffe6c0', [(0.042, 0.004), (0, 0.006)], 24)
    # toward the wall: doors of steel, the panel, a sign
    w.box('inox', -X + 0.03, 0.0, B - 0.05, X - 0.03, TOP + 0.10, B - 0.01)
    for s in (-1, 1):
        w.box('inox', min(0.003 * s, 0.50 * s), 0.02, B - 0.066, max(0.003 * s, 0.50 * s), 2.10, B - 0.048, 0.002)
        w.box('bright', s * 0.53 - 0.028, 0.02, B - 0.080, s * 0.53 + 0.028, 2.16, B - 0.046, 0.004)
        for k in range(5):
            w.box('bright', s * (0.10 + k * 0.085) - 0.002, 0.10, B - 0.068, s * (0.10 + k * 0.085) + 0.002, 2.02, B - 0.064)
    w.box('bright', -0.56, 2.12, B - 0.080, 0.56, 2.18, B - 0.046, 0.004)
    me.sign(w, (0, 2.265, B - 0.052), 0.44, 0.12, led('▲ 上', 'Up, mostly'), glow=0.9, rough=0.1, mat='plate#060504', face='-z')
    with w.push(move(0.86, 1.25, B - 0.05)):
        w.box('bright', -0.13, -0.42, -0.022, 0.13, 0.42, 0.0, 0.006)
        for k in range(14):
            with w.push(move(-0.055 + (k % 2) * 0.11, -0.28 + (k // 2) * 0.075, -0.022) @ rot_x(-90)):
                w.lathe('black', [(0.026, 0), (0.026, 0.004)], 18, crease=40); w.lathe('bulb#ff9a3c' if k in (5, 11) else 'dot#e4ded0', [(0.021, 0.002), (0.021, 0.010), (0, 0.011)], 18, crease=40)
        me.sign(w, (0, 0.33, -0.022), 0.20, 0.10, led('27', 'F'), glow=1.0, rough=0.1, mat='plate#060504', face='-z')
    me.sign(w, (-0.86, 1.62, B - 0.052), 0.44, 0.30, words('#e8e4d8', [('定員 8名  600 kg', 0.10, 0.24, '#16171a', 800), ('8 persons', 0.38, 0.17, '#16171a', 700), ('思い出は重量に含みます', 0.62, 0.13, '#8a2a1c', 700), ('Memories count toward the weight', 0.80, 0.085, '#8a2a1c', 600)]), face='-z')
    me.sign(w, (-0.86, 1.22, B - 0.052), 0.44, 0.30, words(NIGHT, [('景色を見て', 0.14, 0.28, '#e8dcc0', 800), ('Look at the city.', 0.52, 0.15, '#e8dcc0', 700), ('It looks at you.', 0.72, 0.15, '#ff9a5a', 700)]), face='-z', mat='plate' + NIGHT)
    # the roof, which was not made for anybody to see: a hatch, the sling, boxes, a wrench
    y = HIGH - 0.035
    w.box('skirt', -0.50, y, -0.62, 0.10, y + 0.05, -0.05, 0.006); w.tube('bright', bend([(-0.34, y + 0.05, -0.56), (-0.34, y + 0.10, -0.56), (-0.06, y + 0.10, -0.56), (-0.06, y + 0.05, -0.56)], 0.02, 4), 0.007, 8)
    w.beam('paint#c8a020', (-X + 0.02, y + 0.06, 0.36), (X - 0.02, y + 0.06, 0.36), 0.11, 0.12, 0.006)
    for s in (-1, 1):
        w.box('paint#c8a020', s * 0.62 - 0.06, -0.10, B + 0.005, s * 0.62 + 0.06, HIGH + 0.20, B + 0.045, 0.004)
        for h in (-0.02, HIGH + 0.10):
            with w.push(move(s * 0.62, h, B + 0.085) @ rot_z(90)):
                w.lathe('rubber#17181a', [(0.02, -0.03), (0.055, -0.03), (0.06, -0.02), (0.06, 0.02), (0.055, 0.03), (0.02, 0.03)], 20, crease=40)
        with w.push(move(s * 0.24, y + 0.12, 0.36)):
            w.lathe('bright', [(0.03, 0), (0.03, 0.03), (0.016, 0.05), (0.016, 0.16)], 14, crease=40)
    w.box('case#4a5258', 0.45, y, -0.45, 0.95, y + 0.22, -0.10, 0.008)
    me.sign(w, (0.70, y + 0.12, -0.452), 0.30, 0.12, words('#c8a020', [('乗るな', 0.06, 0.48, '#16171a', 800), ('Do not ride here', 0.62, 0.25, '#16171a', 700)]), face='-z', mat='plate#c8a020')
    w.tube('black', bend([(0.60, y + 0.10, -0.10), (0.60, y + 0.03, 0.10), (0.30, y + 0.03, 0.20), (0.24, y + 0.10, 0.34)], 0.05, 5), 0.011, 8)
    with w.push(move(-0.72, y + 0.012, 0.08) @ rot_y(34)):
        w.box('bright', -0.012, -0.004, -0.13, 0.012, 0.006, 0.13, 0.002)
        for z in (-0.145, 0.145):
            w.lathe('bright', [(0.016, -0.005), (0.028, -0.005), (0.028, 0.007), (0.016, 0.007)], 14, crease=40) if z > 0 else w.box('bright', -0.026, -0.005, z - 0.02, 0.026, 0.007, z + 0.02, 0.003)


def panes(w):
    for (x, z), (x1, z1) in zip(plan(-0.012), plan(-0.012)[1:]):
        w.quad('pane', (x, KNEE + 0.02, z), (x, TOP + 0.01, z), (x1, TOP + 0.01, z1), (x1, KNEE + 0.02, z1))


D = Car(fill, 517)
build = D.build


def age(s):
    D.age(s)
    # Its lamps light it from inside, day and night: everything within that looks at the middle of the ceiling.
    lamp = np.array([0.0, TOP + 0.02, -0.05])
    way = lamp - s.P
    far = np.linalg.norm(way, axis=1)
    facing = np.clip(np.einsum('ij,ij->i', way / far[:, None], s.N), 0, 1)
    within = (np.abs(s.P[:, 0]) < X - 0.02) & (s.P[:, 2] < B - 0.012) & (s.P[:, 2] > F + 0.02) & (s.P[:, 1] > -0.005) & (s.P[:, 1] < TOP)
    much = within * (0.10 + 0.90 * facing) / (0.55 + 0.45 * far ** 2)
    ceiling = within * 0 + ((s.P[:, 1] > TOP + 0.05) & (s.P[:, 1] < TOP + 0.1) & (s.N[:, 1] < -0.5)) * 0.35
    lit = s.color * np.array([1.0, 0.80, 0.56]) * (0.30 * much + ceiling)[:, None]
    s.glow = np.maximum(s.glow, lit.astype(np.float32))
