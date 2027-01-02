"""A water basin cut into a rough stone, with a spout of bamboo that never stops, a ladle, and a sign that says what it's for. 1.5 x 1.25 x 1.25 m. Front at -z. See garden.md."""
import numpy as np
import stall as m_
from carriage import words
from garden import BEVEL, FAR, GLOW, NEAR, SCALE, Garden, bamboo, boulder, flow
from kit import ball, bend, move, rot_x, rot_y, rot_z

EYES = [((-1.5, 1.55, -1.9), (0, 0.45, 0), 46), ((-0.25, 1.35, -0.85), (0.02, 0.62, 0), 48)]
RIM, WATER = 0.62, 0.575


def fill(me, w):
    r = me.rng; M = 'mossy#7c7e78'
    # pebbles in a ring of larger stones, where the water runs away
    def bed(p, u, t):
        a = u * 2 * np.pi; q = t * (0.66 + 0.05 * np.sin(3 * a)); return np.stack([q * np.cos(a), 0.018 + 0.020 * (1 - t) + 0 * a, q * np.sin(a)], 1)
    w.grid('moss', (0, 0, 0), (1, 0, 0), (0, 0, 1), 60, 8, bend=bed)
    for k in range(150):
        a, q = float(r.uniform(0, 6.28)), 0.60 * float(r.uniform(0.3, 1)) ** 0.5; s = float(r.uniform(0.018, 0.038))
        with w.push(move(q * np.cos(a), 0.034, q * np.sin(a)) @ rot_y(float(r.uniform(0, 360)))):
            ball(w, 'glaze' + ('#3a3c3e', '#55565a', '#6e6c66', '#2c2e30')[k % 4], s, (0, 0, 0), 9, (1.3, 0.55, 0.9))
    for k in range(13):
        a = k * 6.283 / 13 + float(r.normal(0, 0.05)); boulder(w, M, (0.68 * np.cos(a), 0.03, 0.68 * np.sin(a)), (float(r.uniform(0.11, 0.17)), float(r.uniform(0.07, 0.15)), float(r.uniform(0.09, 0.13))), r, float(r.uniform(0, 360)), 9)
    # the stone: one surface that goes up the outside, over the rim and down into the bowl
    cuts = [(np.radians(d), q) for d, q in ((10, 0.40), (62, 0.44), (118, 0.41), (170, 0.45), (214, 0.40), (262, 0.37), (318, 0.44))]
    def stone(p, u, t):
        a = u * 2 * np.pi; out = np.full_like(a, 0.47)
        for d, q in cuts:
            out = np.minimum(out, q / np.maximum(np.cos(a - d), 0.35))
        out = out * (1 + 0.018 * np.sin(9 * a + 1)); k = np.clip(t / 0.55, 0, 1); y = RIM * k ** 0.9
        body = out * np.interp(k, [0, 0.25, 0.6, 0.9, 1.0], [1.0, 1.05, 1.02, 0.96, 0.90]) * (1 + 0.020 * np.sin(6 * a + 9 * y) * np.sin(17 * y + 2))
        m = np.clip((t - 0.55) / 0.45, 0, 1); inside = np.interp(m, [0, 0.16, 0.24, 0.42, 0.75, 1], [0, 0.345, 0.285, 0.265, 0.20, 0.0]); deep = np.interp(m, [0, 0.10, 0.18, 0.24, 0.42, 0.75, 1], [0, 0.010, 0.006, 0.020, 0.14, 0.20, 0.21])
        over = np.where(m <= 0, body, np.where(m < 0.16, body + (0.290 - body) * (m / 0.16), np.minimum(0.290, inside)))
        return np.stack([over * np.cos(a), np.where(m > 0, RIM - deep + 0.008 * np.sin(5 * a) * (m < 0.2), y), over * np.sin(a)], 1)
    w.grid(M, (0, 0, 0), (-1, 0, 0), (0, 1, 0), 96, 70, bend=lambda p, u, t: stone(p, 1 - u, t))
    # water, with rings where it falls
    hit = np.array((0.03, 0.035))
    def water(p, u, t):
        a = u * 2 * np.pi; x, z = 0.283 * t * np.cos(a), 0.283 * t * np.sin(a); d = np.hypot(x - hit[0], z - hit[1])
        return np.stack([x, WATER + 0.0045 * np.sin(d * 95) * np.exp(-d * 9), z], 1)
    w.grid('water', (0, 0, 0), (1, 0, 0), (0, 0, 1), 64, 34, bend=water)
    # the spout: a post of thick cane, a cut beak, and the thread of water
    bamboo(w, (0.10, 0.0, 0.47), (0.10, 1.16, 0.47), 0.050, '#8a8a44', 0.30, 22)
    bamboo(w, (0.105, 1.00, 0.56), (0.035, 0.90, 0.10), 0.026, '#a89a4a', 0.20, 18)
    with w.push(move(0.10, 1.16, 0.47)):
        w.lathe('bamboo#8a8a44', [(0.050, 0), (0.046, 0.004), (0, -0.004)], 22)
    for y in (0.945, 1.035):
        w.tube('rope#2c241c', [(0.10 + 0.0545 * np.cos(q), y + 0.0016 * q, 0.47 + 0.0545 * np.sin(q)) for q in np.linspace(0, 6.28 * 3, 60)], 0.0042, 6)
    s = np.linspace(0, 1, 18); w.tube('water', [(0.033 - 0.003 * q, 0.890 - 0.315 * q * q - 0.0 * q, 0.095 - 0.060 * q ** 0.8) for q in s], 0.0075, 10, taper=list(1 - 0.35 * s + 0.12 * np.sin(s * 30)))
    # two canes across the rim, and the ladle on them
    for z in (-0.17, -0.085):
        bamboo(w, (-0.42, RIM + 0.014, z + 0.02), (0.42, RIM + 0.014, z - 0.01), 0.0115, '#a89a4a', 0.17, 12)
    with w.push(move(-0.10, RIM + 0.030, -0.13) @ rot_y(-17)):
        w.lathe('bamboo#b8a458', m_.soft([(0, 0.0), (0.040, 0.0), (0.043, 0.006), (0.043, 0.074), (0.0385, 0.074), (0.0385, 0.010), (0, 0.010)], 1), 30, crease=40); w.lathe('water', [(0.038, 0.050), (0, 0.050)], 28)
        w.tube('bamboo#b8a458', [(0.030, 0.045, 0), (0.25, 0.048, 0.002), (0.47, 0.030, 0.004)], 0.0062, 10)
    # what people left at the bottom: coins, a ring, and a photo that floats face down
    for k in range(16):
        a, q = float(r.uniform(0, 6.28)), float(r.uniform(0.02, 0.17))
        with w.push(move(q * np.cos(a), 0.583, q * np.sin(a) - 0.03) @ rot_x(float(r.normal(0, 3)))):
            w.lathe(('dot#b88a4a', 'bright', 'dot#c8a860')[k % 3], [(0, -0.008), (0.0105, -0.008), (0.0105, -0.0068), (0, -0.0068)], 16, crease=35)
    with w.push(move(-0.10, WATER + 0.004, 0.13) @ rot_y(32)):
        w.box('paper#eeeade', -0.042, 0, -0.030, 0.042, 0.0008, 0.030)
    # the sign, on a stake
    with w.push(move(0.80, 0, -0.16) @ rot_y(-16)):
        w.box('wood#6a4a30', -0.020, 0, -0.012, 0.020, 0.72, 0.012, 0.003); w.box('wood#7a5836', -0.150, 0.70, -0.022, 0.150, 1.10, 0.0, 0.004)
        w.box('wood#5a3c26', -0.170, 1.095, -0.050, 0.170, 1.115, 0.022, 0.004)
        me.sign(w, (0, 0.90, -0.0222), 0.280, 0.375, words('#e9e0c8', [('手水', 0.04, 0.20, '#1c1a1c', 800), ('1 左手 Left hand', 0.31, 0.072, '#1c1a1c', 700, 0.08), ('2 右手 Right hand', 0.42, 0.072, '#1c1a1c', 700, 0.08), ('3 口 Mouth', 0.53, 0.072, '#1c1a1c', 700, 0.08), ('4 昨日 Yesterday', 0.64, 0.072, '#a8281c', 800, 0.08), ('飲まないでください', 0.80, 0.062, '#1c1a1c', 600), ('Do not drink', 0.88, 0.062, '#1c1a1c', 600)]), face='-z', rough=0.8, mat='plate#e9e0c8', thick=0.0008)


class Water(Garden):
    def last(self, s, seed):
        q = s.of('water'); s.lay(q, np.array([0.030, 0.048, 0.046]) * (0.7 + 0.6 * s.noise(0.05, seed + 30, 2))[:, None], 0.04)


SCALE = SCALE | {'water': 0.7}
D = Water(fill, 804)
build, age = D.build, D.age
