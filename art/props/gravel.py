"""A garden of raked gravel: three rocks, rings around them, and the robot that rakes it every night. 3.3 x 0.9 x 4.2 m. Front at -z. See garden.md."""
import numpy as np
import stall as m_
from carriage import words
from garden import BEVEL, FAR, GLOW, NEAR, SCALE, Garden, bamboo, boulder, flow
from kit import ball, bend, move, rot_x, rot_y, rot_z

EYES = [((-2.6, 1.95, -3.6), (0, 0.1, 0.1), 52), ((0.3, 1.25, -2.2), (0.55, 0.15, -0.75), 48), ((-1.2, 1.5, -1.0), (-0.5, 0.2, 0.9), 50)]
A, B = 1.55, 2.00                               # half of its width and of its depth
ROCKS = [(-0.55, 0.80, 0.52, 0.40), (-0.02, 1.13, 0.27, 0.22), (0.72, -0.10, 0.30, 0.25)]      # where, and how far their rings start
BOT = (0.62, -1.18, 64.0)


def rake(x, z):
    """The height of the gravel in 0..1: rings near the rocks, straight lines elsewhere, smoothed where the robot hasn't been."""
    gap = 0.066
    d = np.full_like(x, 9.0)
    for a, b, r, s in ROCKS:
        q = np.arctan2(z - b, x - a); d = np.minimum(d, np.hypot(x - a, z - b) - r * (1 + 0.06 * np.sin(3 * q + a * 9)))
    ring = d < 0.42
    return np.where(ring, 0.5 + 0.5 * np.cos(d * 2 * np.pi / gap), 0.5 + 0.5 * np.cos((x + 0.012 * np.sin(z * 2.1)) * 2 * np.pi / gap)), d


def fill(me, w):
    r = me.rng
    # a frame of dark stone, the bed of gravel a hand below its edge
    for x0, z0, x1, z1 in ((-A - 0.10, -B - 0.10, A + 0.10, -B), (-A - 0.10, B, A + 0.10, B + 0.10), (-A - 0.10, -B, -A, B), (A, -B, A + 0.10, B)):
        long = max(x1 - x0, z1 - z0); n = round(long / 0.85); flat = x1 - x0 > z1 - z0
        for k in range(n):
            a, b = k / n * long + 0.002, (k + 1) / n * long - 0.002
            w.box('mossy#5c5e5a', x0 + a if flat else x0, -0.01, z0 if flat else z0 + a, x0 + b if flat else x1, 0.115 + float(r.normal(0, 0.002)), z1 if flat else z0 + b, 0.010)
    def bed(p, u, t):
        x, z = (u - 0.5) * 2 * A, (t - 0.5) * 2 * B; _, d = rake(x, z); return np.stack([x, 0.072 + 0.012 * np.exp(-np.clip(d, 0, 9) * 8), z], 1)
    w.grid('gravel', (0, 0, 0), (1, 0, 0), (0, 0, 1), 44, 56, bend=lambda p, u, t: bed(p, u, 1 - t))
    # three rocks, each with a collar of moss
    for k, (x, z, a, _) in enumerate(ROCKS):
        high = (0.62, 0.30, 0.42)[k]
        boulder(w, 'mossy#6f716c', (x, 0.05 + high * 0.15, z), (a * 0.90, high, a * 0.76), r, (20, 70, -35)[k], 30)
        def collar(p, u, t, x=x, z=z, a=a):
            g = u * 2 * np.pi; q = a * (0.45 + 0.50 * t) * (1 + 0.06 * np.sin(3 * g + x * 9) + 0.03 * np.sin(11 * g)); return np.stack([x + q * np.cos(g), 0.075 + 0.055 * np.sqrt(np.clip(1 - t ** 3, 0, 1)), z + q * np.sin(g)], 1)
        w.grid('moss', (0, 0, 0), (1, 0, 0), (0, 0, 1), 64, 9, bend=collar)
    # the robot: a round floor cleaner with a straw hat and a rake tied on behind
    x, z, turn = BOT
    with w.push(move(x, 0.078, z) @ rot_y(turn)):
        w.lathe('dot#d6d8d8', m_.soft([(0.165, 0.012), (0.176, 0.022), (0.176, 0.066), (0.160, 0.086), (0, 0.090)], 2), 52, crease=60); w.lathe('black', [(0.168, 0.004), (0.172, 0.014), (0.160, 0.016)], 44)
        w.lathe('black', [(0.1772, 0.036), (0.1772, 0.052)], 52); w.lathe('lens#7f8cff', [(0.060, 0.0902), (0.064, 0.0915), (0.068, 0.0902)], 40)
        me.sign(w, (0, 0.045, -0.1778), 0.10, 0.018, words('#0a0c10', [('●   ●', 0.05, 0.85, '#8fe8ff', 800)]), face='-z', glow=1.0, rough=0.1, mat='plate#0a0c10', thick=0.0006)
        for s in (-1, 1):
            with w.push(move(s * 0.135, 0.030, 0.02) @ rot_z(90)):
                w.lathe('rubber#26282c', m_.soft([(0, -0.016), (0.034, -0.014), (0.036, 0), (0.034, 0.014), (0, 0.016)], 1), 24)
        # the hat
        q = np.linspace(0, 1, 15); w.lathe('straw', [(0.215 - 0.005, 0.098)] + [(0.215 * (1 - a), 0.100 + 0.115 * a ** 0.85) for a in q], 48, crease=70)
        for k in range(9):
            a = (k + 1) / 10; w.tube('straw', [(0.217 * (1 - a) * np.cos(g), 0.1015 + 0.115 * a ** 0.85, 0.217 * (1 - a) * np.sin(g)) for g in np.linspace(0, 6.28, 48, endpoint=False)], 0.0022, 5, closed=True)
        for s in (-1, 1):
            w.tube('rope#a8281c', flow([(s * 0.150, 0.118, 0), (s * 0.172, 0.085, -0.01), (s * 0.176, 0.040, -0.02)], 10), 0.0035, 6)
        # the rake: a bar with wooden teeth on two bent rods
        for s in (-1, 1):
            w.tube('steel', bend([(s * 0.09, 0.060, 0.150), (s * 0.09, 0.100, 0.215), (s * 0.13, 0.060, 0.315)], 0.03, 5), 0.006, 10)
        w.box('wood#9a7448', -0.235, 0.040, 0.300, 0.235, 0.070, 0.334, 0.005)
        for k in range(8):
            with w.push(move(-0.231 + 0.066 * k, 0.040, 0.317) @ rot_x(180)):
                w.lathe('wood#9a7448', [(0.012, 0), (0.011, 0.026), (0.005, 0.042), (0, 0.044)], 12, crease=50)
        for s in (-1, 1):
            w.tube('rope#3a2c20', [(s * 0.13 + 0.012 * (g / 12.6 - 0.5), 0.055 + 0.021 * np.cos(g), 0.317 + 0.023 * np.sin(g)) for g in np.linspace(0, 25, 50)], 0.0035, 5)
    me.lamps.append(np.array([x, 0.14, z]))
    # leaves it hasn't got to, and a low fence of bent cane in front
    for k in range(46):
        a, b = float(r.uniform(-A + 0.05, A - 0.05)), float(r.uniform(-B + 0.05, B - 0.05)); g = float(r.uniform(0.028, 0.048))
        if rake(np.array([a]), np.array([b]))[1][0] < 0.02 or np.hypot(a - x, b - z) < 0.45:
            continue
        with w.push(move(a, 0.086, b) @ rot_y(float(r.uniform(0, 360))) @ rot_x(float(r.normal(0, 9)))):
            w.grid('fallen', (-1, 0, 0), (1, 0, 0), (-1, 0, 1), 4, 6, bend=lambda p, u, t, g=g: np.stack([(u - 0.5) * g * 1.1 * np.sin(np.clip(t, 0.02, 0.98) * np.pi) ** 0.8, 0.010 * (np.abs(u - 0.5) * 2) ** 1.5 + 0.006 * np.sin(t * 5), (t - 0.5) * g * 1.9], 1)[:, :] * (1, 1, -1))
    w.twin('fallen', 0.0008)
    n = 7
    for k in range(n):
        x0 = -A + k * 2 * A / n; x1 = x0 + 2 * A / n; t = np.linspace(0, np.pi, 18)
        w.tube('bamboo#7a7a3c', [((x0 + x1) / 2 - (x1 - x0) * 0.56 * np.cos(g), 0.05 + 0.27 * np.sin(g) ** 0.75, -B - 0.05 + 0.006 * (k % 2)) for g in t], 0.0085, 9)
    with w.push(move(-A + 0.30, 0.02, -B - 0.16) @ rot_y(6)):
        w.box('wood#6a4a30', -0.016, 0, 0.012, 0.016, 0.42, 0.034, 0.002); w.box('wood#7a5836', -0.155, 0.25, -0.006, 0.155, 0.46, 0.012, 0.003)
        me.sign(w, (0, 0.355, -0.0062), 0.292, 0.192, words('#e9e0c8', [('立入禁止', 0.07, 0.30, '#1c1a1c', 800), ('Please stay off', 0.40, 0.15, '#1c1a1c', 700), ('三号が泣きます', 0.62, 0.13, '#a8281c', 700), ('Unit 3 will start over', 0.79, 0.12, '#a8281c', 700)]), face='-z', rough=0.8, mat='plate#e9e0c8', thick=0.0008)


class Raked(Garden):
    def last(self, s, seed):
        from wear import step
        q = s.of('gravel'); x, y, z = s.P.T
        high, d = rake(x, z)
        # its own track, from the edge to where it is now, a hand wider than the rake
        a = np.radians(BOT[2]); bx, bz = np.sin(a), np.cos(a); u, v = (x - BOT[0]) * np.cos(a) - (z - BOT[1]) * np.sin(a), (x - BOT[0]) * bx + (z - BOT[1]) * bz
        on = (np.abs(u) < 0.25) & (v > 0.30) & (d > 0.05); high = np.where(on, 0.5 + 0.5 * np.cos((u - 0.033) * 2 * np.pi / 0.066), high)
        grain, fine = s.noise(0.0060, seed + 31, 2), s.noise(0.0026, seed + 32, 2); rough = s.noise(0.30, seed + 33, 3)
        h = high * (0.78 + 0.4 * rough)
        s.lay(q, np.array([0.56, 0.55, 0.51]) * (0.34 + 0.42 * h + 0.42 * grain + 0.18 * fine)[:, None], 0.92)
        s.lay(q * step(0.66, 0.72, grain) * 0.5, (0.20, 0.20, 0.20), 0.9); s.high += q * (h * 0.017 + grain * 0.0035 + fine * 0.001)
        q = s.of('fallen'); s.lay(q, np.array([0.30, 0.13, 0.035])[None] * (0.4 + 1.1 * s.noise(0.05, seed + 34, 2))[:, None], 0.6)


SCALE = SCALE | {'gravel': 0.95, 'fallen': 0.5}
D = Raked(fill, 805)
build, age = D.build, D.age
