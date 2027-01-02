"""The tree the plaza was built around: trunk, roots over the slab, boughs on crutches, a rope of straw, a jar in its hollow. 5 x 6 x 5 m without leaves. Front at -z. See garden.md."""
import numpy as np
import stall as m_
from bank import jar
from carriage import words
from garden import BEVEL, FAR, GLOW, NEAR, SCALE, Garden, flow, rope
from kit import ball, bend, move, rot_x, rot_y, rot_z, unit

EYES = [((-3.4, 1.55, -5.2), (0, 2.1, 0), 50), ((-0.5, 1.6, -2.1), (0.05, 1.45, 0), 52), ((2.6, 1.5, -2.4), (0.2, 0.7, 0), 48)]
LOBES = [(0.35, 1.0), (1.45, 0.75), (2.5, 1.05), (3.5, 0.8), (4.55, 1.0), (5.55, 0.7)]
HOLLOW = (4.60, 1.42)                           # where the trunk opens: its angle and its height


def trunk(a, y):
    """How far the bark is from the middle, by angle and height."""
    base = np.interp(y, [0, 0.10, 0.35, 0.8, 1.5, 2.3, 3.0, 3.6], [0.60, 0.55, 0.455, 0.395, 0.365, 0.365, 0.40, 0.38])
    lobe = np.zeros_like(a)
    for at, much in LOBES:
        d = np.angle(np.exp(1j * (a - at - 0.16 * y))); lobe += much * np.exp(-(d / 0.24) ** 2)
    r = base + lobe * np.interp(y, [0, 0.12, 0.5, 1.2, 2.6, 3.4], [0.40, 0.30, 0.170, 0.105, 0.085, 0.110]) + 0.016 * np.sin(3 * a + 2.1 * y) + 0.010 * np.sin(7 * a - 3.3 * y) + 0.010 * np.abs(np.sin(11 * a + 1.6 * np.sin(1.7 * y) + 0.5 * y)) + 0.006 * np.sin(23 * a + 2 * np.sin(2.3 * y))
    d = np.angle(np.exp(1j * (a - HOLLOW[0]))); e = (d / 0.34) ** 2 + ((y - HOLLOW[1]) / 0.29) ** 2
    return r + 0.060 * np.exp(-((np.sqrt(e) - 1.12) / 0.20) ** 2) - 0.255 * np.clip(1.08 - e, 0, 1) ** 0.45


def heart(under):
    """The screen of the tree doctor: words, and a beat about once a minute."""
    def draw(d, w, h):
        under(d, w, h); x = np.linspace(0.05, 0.95, 240); y = 0.80 - 0.13 * np.exp(-((x - 0.42) / 0.012) ** 2) + 0.06 * np.exp(-((x - 0.455) / 0.012) ** 2)
        d.line([(a * w, b * h) for a, b in zip(x, y)], fill='#38a070', width=max(3, int(h * 0.022)))
    return draw


def crook(p, d, n, step, rng, wild, up):
    out = [np.array(p, float)]; d = unit(np.array(d, float))
    for k in range(n):
        d = unit(d + rng.normal(0, wild, 3) * (1, 0.6, 1) + (0, up, 0)); out.append(out[-1] + d * step)
    return np.array(out)


def fill(me, w):
    rng = me.rng
    # a bed of moss, flat at its edge, with stones to step on
    def bed(p, u, t):
        a = u * 2 * np.pi; r = t * (1.95 + 0.20 * np.sin(3 * a + 1) + 0.10 * np.sin(7 * a)); k = np.clip(1 - t, 0, 1)
        y = 0.075 * np.sin(np.clip(k * 2.2, 0, 1) * np.pi / 2) + 0.018 * np.sin(9 * r * np.cos(a)) * np.sin(8 * r * np.sin(a) + 1) * np.clip(k * 5, 0, 1)
        return np.stack([r * np.cos(a), np.maximum(y, 0.0) + 0.002, r * np.sin(a)], 1)
    w.grid('moss', (0, 0, 0), (1, 0, 0), (0, 0, 1), 110, 30, bend=lambda p, u, t: bed(p, u, t))
    for x, z, a, b, turn in ((-0.10, -1.28, 0.27, 0.20, 10), (0.16, -1.80, 0.25, 0.19, -24), (-0.16, -2.34, 0.28, 0.21, 18)):
        with w.push(move(x, 0, z) @ rot_y(turn)):
            n = 15; e = 1 + rng.uniform(-0.13, 0.13, n); q = np.linspace(0, 2 * np.pi, n, endpoint=False)
            def slab(p, u, v):
                g = u * 2 * np.pi; k = np.interp(g, q, e, period=2 * np.pi); m = np.interp(v, [0, 0.10, 0.20, 0.32, 1], [1.03, 1.01, 0.985, 0.93, 0.0]); h = np.interp(v, [0, 0.10, 0.20, 0.32, 1], [0, 0.060, 0.080, 0.090, 0.093])
                return np.stack([a * k * m * np.cos(g), h, b * k * m * np.sin(g)], 1)
            w.grid('mossy#8f918a', (0, 0, 0), (-1, 0, 0), (0, 1, 0), 60, 10, bend=lambda p, u, v: slab(p, 1 - u, v))
    # the trunk, one skin from the slab to where it divides
    def skin(p, u, t):
        a, y = u * 2 * np.pi, 3.5 * t ** 1.15; r = trunk(a, y); lean = (0.05 * np.sin(y * 0.9), 0.07 * np.sin(y * 0.8 + 0.4) - 0.027)
        top = np.clip((y - 3.15) / 0.35, 0, 1); r = r * (1 - 0.55 * top ** 2)
        return np.stack([r * np.cos(a) + lean[0], y, r * np.sin(a) + lean[1]], 1)
    w.grid('bark#4c3a2c', (0, 0, 0), (-1, 0, 0), (0, 1, 0), 140, 84, bend=lambda p, u, t: skin(p, 1 - u, t))
    # roots that came out from under the slab long ago
    for at, much in LOBES + [(0.9, 0.5), (3.0, 0.5), (5.05, 0.45), (1.95, 0.4)]:
        long = 0.9 + 0.95 * much; n = 16; a = at + np.cumsum(rng.normal(0, 0.055, n)); d = np.linspace(0.50, long, n)
        y = np.interp(np.linspace(0, 1, n), [0, 0.15, 0.4, 0.8, 1], [0.24 * much + 0.05, 0.12, 0.055, 0.035, -0.03]) + 0.018 * np.sin(np.arange(n) * 1.1 + at)
        path = flow([(r * np.cos(q), h, r * np.sin(q)) for r, q, h in zip(d, a, y)], 44); k = np.linspace(1, 0.20, len(path)) * (1 + 0.05 * np.sin(np.arange(len(path)) * 0.42 + at))
        w.tube('bark#4c3a2c', path, 0.125 * (0.55 + 0.5 * much), 13, taper=list(k), caps=False)
        for s in (-1, 1):
            i = int(len(path) * (0.45 + 0.12 * s)); p = np.array(path[i]); q = a[-1] + s * 0.75
            side = flow([p, p + (0.20 * np.cos(q), -0.005, 0.20 * np.sin(q)), p + (0.42 * np.cos(q + 0.2), -0.035 - p[1] * 0.4, 0.42 * np.sin(q + 0.2)), p + (0.55 * np.cos(q + 0.1), -p[1] - 0.03, 0.55 * np.sin(q + 0.1))], 14)
            w.tube('bark#4c3a2c', side, 0.042, 9, taper=list(np.linspace(1, 0.25, len(side))), caps=False)
    # five boughs, each dividing twice, all of them ending among the leaves
    low = []
    for k, (a, lift, size, r) in enumerate(((0.35, 0.44, 2.9, 0.215), (1.72, 0.62, 2.6, 0.19), (2.95, 0.40, 3.1, 0.225), (4.15, 0.66, 2.5, 0.185), (5.30, 0.52, 2.8, 0.20), (2.2, 1.9, 2.5, 0.20))):
        d = np.array((np.cos(a), lift, np.sin(a))); p0 = np.array((0.14 * np.cos(a), 2.72 + 0.10 * (k % 3), 0.14 * np.sin(a)))
        b = crook(p0, d, 15, size / 15, rng, 0.10, 0.012); low.append(b); w.tube('bark#4c3a2c', flow(b, 46), r, 20, taper=list(np.interp(np.linspace(0, 1, len(flow(b, 46))), [0, 0.18, 1], [1.35, 0.95, 0.30])), caps=False)
        for j in range(5):
            i = 5 + int(j * 2.1); ahead = unit(b[i + 1] - b[i]) if i + 1 < len(b) else unit(b[i] - b[i - 1]); side = unit(np.cross(ahead, rng.normal(size=3))); side[1] = abs(side[1]) * 0.6
            c = crook(b[i], ahead * 0.7 + side, 9, 0.125, rng, 0.17, 0.05); f = flow(c, 22); w.tube('bark#57443a', f, r * 0.30, 9, taper=list(np.linspace(1, 0.28, len(f))), caps=False)
            for m in range(2):
                e = crook(c[4 + 3 * m], unit(c[5 + 3 * m] - c[4 + 3 * m]) + rng.normal(0, 0.7, 3), 6, 0.10, rng, 0.25, 0.03); w.tube('bark#57443a', e, r * 0.105, 4, taper=list(np.linspace(1, 0.3, len(e))), caps=False)
    # crutches with straw where they touch, tied as gardeners tie them
    for b, i, spread in ((low[0], 10, 0.35), (low[2], 11, -0.3)):
        p = b[i]; foot = np.array((p[0] + 0.10, 0, p[2] + 0.06)); top = np.array((p[0], p[1] - 0.14, p[2])); ahead = unit((b[i + 1] - b[i]) * (1, 0, 1)); side = np.array((ahead[2], 0, -ahead[0]))
        for s in (-1, 1):
            w.tube('wood#7a6248', [foot + side * s * 0.42, top + side * s * 0.10 + (0, 0.16, 0)], 0.042, 14)
        w.tube('wood#7a6248', [top - side * 0.34, top + side * 0.34], 0.040, 14)
        for s in (-1, 1):
            c = top + side * s * 0.12
            w.tube('rope#3a2c20', [c + ahead * 0.055 * np.cos(q) + np.array((0, 0.055, 0)) * np.sin(q) + side * 0.0035 * (q / 6.28 - 2.5) for q in np.linspace(0, 6.28 * 5, 70)], 0.0045, 6)
        t = np.linspace(-0.17, 0.17, 7); near = [b[i] + ahead * x for x in t]; w.tube('straw', near, 0.125, 18, taper=[0.92, 1.0, 1.03, 1.0, 1.03, 1.0, 0.92])
        for x in (-0.11, 0.0, 0.11):
            w.tube('rope#a8884a', [b[i] + ahead * x + side * 0.131 * np.cos(q) + np.array((0, 0.131, 0)) * np.sin(q) for q in np.linspace(0, 6.28, 26, endpoint=False)], 0.006, 6, closed=True)
    # cords for three paper lanterns, which the game hangs there
    for k, i, drop in ((3, 8, 0.62), (1, 9, 0.85), (4, 7, 0.32)):
        p = low[k][i]; w.tube('rope#3a2c20', [p, p - (0, drop, 0)], 0.005, 6)
        w.tube('rope#3a2c20', [p + np.array((0.06 * np.cos(q), 0.09 * np.sin(q), 0.02 * np.cos(q))) for q in np.linspace(0, 6.28, 16, endpoint=False)], 0.006, 5, closed=True)
    # the rope that says: this one is somebody
    q = np.linspace(0, 2 * np.pi, 120); y = 2.06 + 0.030 * np.sin(q - 0.6)
    ring = np.stack([(trunk(q, y) + 0.055) * np.cos(q) + 0.05 * np.sin(y * 0.9), y, (trunk(q, y) + 0.055) * np.sin(q) + 0.07 * np.sin(y * 0.8 + 0.4) - 0.027], 1)
    rope(w, 'straw', ring, 0.062, 3, 9.0, 8)
    for a in (3.45, 4.10, 4.72, 5.34, 5.95, 0.9, 2.2):
        y0 = 2.02; r = float(trunk(np.array([a]), np.array([y0]))[0]) + 0.118; c = np.array((r * np.cos(a) + 0.05, y0, r * np.sin(a) + 0.04))
        with w.push(move(*c) @ rot_y(-np.degrees(a) - 90)):
            for j in range(4):
                x = -0.045 + 0.030 * (j % 2) + 0.012 * j; w.box('dot#f4f2ec', x, -0.085 * (j + 1), -0.0035 * j, x + 0.062, -0.085 * j + 0.004, -0.0035 * j + 0.0012)
        c = np.array((r * np.cos(a + 0.30) + 0.05, y0, r * np.sin(a + 0.30) + 0.04))  # a tassel of straw between two papers
        with w.push(move(*c)):
            w.lathe('straw', [(0, -0.19), (0.026, -0.20), (0.030, -0.19), (0.013, -0.03), (0.016, 0.0), (0.006, 0.02)], 14, crease=60); w.tube('rope#a8884a', [(0.0155 * np.cos(z), -0.028, 0.0155 * np.sin(z)) for z in np.linspace(0, 6.28, 14, endpoint=False)], 0.003, 5, closed=True)
    # the hollow: a memory somebody left, on a cloth, with a cup of sake
    a, y = HOLLOW; c = np.array((0.300 * np.cos(a) + 0.05, y - 0.235, 0.300 * np.sin(a) + 0.04))
    with w.push(move(*c) @ rot_y(-np.degrees(a) - 90)):
        w.lathe('cloth#8a2a24', [(0.118, -0.05), (0.110, 0.0), (0.085, 0.016), (0, 0.018)], 30, crease=70); w.lathe('dot#2a1e16', [(0.10, -0.06), (0.10, 0.015), (0, 0.015)], 24)
        with w.push(move(0.0, 0.018, 0.01)):
            jar(w, 0.23, 0.052, '#ffa040', True, 6)
        with w.push(move(-0.066, 0.016, -0.045)):
            w.lathe('glaze#e8e6de', m_.soft([(0, 0), (0.010, 0), (0.021, 0.016), (0.019, 0.016), (0.009, 0.006), (0, 0.006)], 2), 22, crease=70)
        for k in range(5):
            with w.push(move(0.050 + 0.012 * k, 0.014 + 0.001 * k, -0.062 + 0.01 * (k % 2)) @ rot_x(8 * (k % 3))):
                w.lathe(('dot#b88a4a', 'bright')[k % 2], [(0, 0), (0.0115, 0), (0.0115, 0.0016), (0, 0.0016)], 16, crease=35)
    me.lamps.append(np.array([0.30 * np.cos(a) + 0.05, y - 0.06, 0.34 * np.sin(a) + 0.04]))
    # the tree doctor was here: a belt with a small screen, three vials, a tag
    q = np.linspace(0, 2 * np.pi, 110); y = np.full_like(q, 0.93); r = trunk(q, y) + 0.008
    for h in (-0.018, 0.018):
        w.tube('dot#3c4046', np.stack([r * np.cos(q) + 0.05 * np.sin(0.84), y + h, r * np.sin(q) + 0.07 * np.sin(1.144) - 0.027], 1), 0.006, 6)
    a = 5.25; r = float(trunk(np.array([a]), np.array([0.93]))[0]) + 0.022
    with w.push(move(r * np.cos(a) + 0.037, 0.93, r * np.sin(a) + 0.037) @ rot_y(-np.degrees(a) - 90)):
        w.box('dot#d8dad6', -0.115, -0.075, -0.045, 0.115, 0.075, 0.03, 0.012); w.box('black', -0.092, -0.048, -0.0475, 0.092, 0.058, -0.044, 0.003)
        me.sign(w, (0, 0.005, -0.0478), 0.178, 0.100, heart(words('#04140e', [('ねむっています', 0.06, 0.27, '#6ae0a0', 800), ('Asleep since 1868', 0.40, 0.17, '#6ae0a0', 700)])), face='-z', glow=1.0, rough=0.1, mat='plate#04140e')
        me.sign(w, (0, -0.062, -0.0455), 0.12, 0.018, words('#d8dad6', [('樹木医 Tree doctor', 0.08, 0.80, '#3a4046', 700)]), face='-z', rough=0.5, mat='plate#d8dad6', thick=0.0004)
    for k, da in enumerate((-0.42, -0.30, 0.34)):
        b = a + da; r = float(trunk(np.array([b]), np.array([0.62]))[0]); p = np.array((r * np.cos(b) + 0.03, 0.62 + 0.03 * k, r * np.sin(b) + 0.03)); o = np.array((np.cos(b), 0, np.sin(b)))
        w.tube('steel', [p - o * 0.03, p + o * 0.05 + (0, 0.02, 0)], 0.004, 8); w.tube('glaze#8ab04a', [p + o * 0.055 + (0, 0.024, 0), p + o * 0.060 + (0, 0.125, 0)], 0.015, 14); w.tube('dot#e8e8e4', [p + o * 0.055 + (0, 0.018, 0), p + o * 0.0555 + (0, 0.036, 0)], 0.0165, 14)


D = Garden(fill, 801)
build, age = D.build, D.age
