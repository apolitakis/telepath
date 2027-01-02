"""Vegetables in fish boxes on a roof, and what waters them. 2.6 x 1.75 x 1.0 m. Front at -z. See roofs.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z, sag

EYES = [((-1.9, 1.7, -2.2), (0, 0.6, 0), 46), ((-0.35, 1.3, -1.35), (-0.45, 0.75, 0), 50), ((1.3, 1.3, -1.5), (0.75, 0.35, 0), 46)]
CANE, EARTH = '#a8884a', '#3a2a1e'


def leaf(w, at, way, long, wide, tone='#2a6a30', droop=0.5, folds=0.0):
    """One blade from `at`, `way` in degrees around y."""
    def lie(p, u, t):
        x = (u - 0.5) * wide * np.sin(np.pi * np.clip(t * 0.94 + 0.03, 0, 1)) ** 0.7 * (1 + folds * np.abs(np.sin(t * 15)))
        return np.stack([x, long * (0.55 * t - droop * t * t) + 0.25 * np.abs(x), long * t * 0.9], 1)
    with w.push(move(*at) @ rot_y(way)):
        w.grid('green' + tone, (0, 0, 0), (0, 0, 1), (1, 0, 0), 6, 2, bend=lambda p, u, t: lie(p, t, u))


def tomato(w, rng, high):
    """A plant tied to a cane, fruit from green to red."""
    w.tube('wood' + CANE, [(0, 0, 0), (0.004, high + 0.25, 0.002)], 0.0065, 8)
    for y in np.arange(0.22, high, 0.24):
        w.tube('rope#4a8ac8', [(0.010 * np.cos(a), y, 0.010 * np.sin(a)) for a in np.linspace(0, 6.28, 10, endpoint=False)], 0.0018, 5, closed=True)
    stem = [(0.012 * np.sin(y * 9), y, 0.012 * np.cos(y * 7)) for y in np.linspace(0, high, 16)]
    w.tube('green#4a7a34', stem, 0.0055, 8, taper=list(np.linspace(1.2, 0.5, 16)))
    for k, y in enumerate(np.arange(0.12, high, 0.060)):
        a = k * 137.5 + float(rng.normal(0, 14)); far = 0.15 * (1 - 0.35 * y / high)
        q = np.radians(a); end = (far * np.sin(q), y + 0.045, far * np.cos(q))
        w.tube('green#4a7a34', [(0, y, 0), (end[0] * 0.5, y + 0.045, end[2] * 0.5), end], 0.0022, 5)
        for t, side in ((0.45, 62), (0.45, -62), (0.75, 50), (0.75, -50), (1.0, 0)):
            leaf(w, (end[0] * t, y + 0.045 * min(1, 1.4 * t), end[2] * t), a + side, 0.105 if side else 0.135, 0.065, ('#2a6a30', '#357a34', '#245a2c')[k % 3], 0.75, 0.25)
        if k % 2 and k > 1:
            tone = ('#c8281c', '#d8481c', '#d8902a', '#7a9a3a')[min(3, int(4 * y / high))]
            for j in range(4):
                ball(w, 'glaze' + tone, 0.017 + 0.004 * (j == 0), (0.060 * np.sin(q + 1.1) + 0.018 * (j % 2), y - 0.030 - 0.026 * j, 0.060 * np.cos(q + 1.1) + 0.012 * (j % 3)), 14)
            w.tube('green#4a7a34', [(0, y, 0), (0.060 * np.sin(q + 1.1), y - 0.005, 0.060 * np.cos(q + 1.1)), (0.065 * np.sin(q + 1.1), y - 0.10, 0.065 * np.cos(q + 1.1))], 0.0020, 5)


def foam(me, w, wide, deep, high, says=None, tone='#e4e6e2'):
    """A box that fish came in, full of earth."""
    t = 0.030
    for a, b, c, d in ((-wide / 2, -deep / 2, wide / 2, -deep / 2 + t), (-wide / 2, deep / 2 - t, wide / 2, deep / 2), (-wide / 2, -deep / 2 + t, -wide / 2 + t, deep / 2 - t), (wide / 2 - t, -deep / 2 + t, wide / 2, deep / 2 - t)):
        w.box('foam' + tone, a, 0, b, c, high, d, 0.006)
    w.grid('dot' + EARTH, (-wide / 2 + t, high - 0.045, deep / 2 - t), (wide / 2 - t, high - 0.045, deep / 2 - t), (-wide / 2 + t, high - 0.045, -deep / 2 + t), 40, 20, bend=lambda p, u, v: p + np.stack([0 * u, 0.008 * np.sin(u * 47) * np.cos(v * 31) + 0.006 * np.sin(u * 19 + v * 23), 0 * u], 1))
    if says:
        me.sign(w, (0, high * 0.5, -deep / 2), wide * 0.6, high * 0.5, words(tone, says), face='-z', rough=0.9, mat='plate' + tone, thick=0.0004)


def fill(me, w):
    r = me.rng
    # a bench of pallets, higher at the back
    for z0, y in ((-0.42, 0.14), (0.04, 0.42)):
        for k in range(4):
            w.box('wood#8a7454', -1.20, y - 0.02, z0 + 0.105 * k, 1.20, y, z0 + 0.105 * k + 0.090, 0.003)
        for x in (-1.15, 0, 1.11):
            w.box('wood#7a6444', x, 0, z0 + 0.01, x + 0.05, y - 0.02, z0 + 0.06, 0.003); w.box('wood#7a6444', x, 0, z0 + 0.34, x + 0.05, y - 0.02, z0 + 0.39, 0.003)
    # the row behind: tomatoes
    for x, says in ((-0.82, [('北浜 鮮魚', 0.10, 0.50, '#1c4a9a', 800, 0.06), ('Fresh fish', 0.66, 0.26, '#1c4a9a', 700, 0.06)]), (0.0, [('活', 0.06, 0.88, '#c8281c', 800)]), (0.80, [('割れもの Fragile', 0.3, 0.4, '#c8281c', 800)])):
        with w.push(move(x, 0.42, 0.24) @ rot_y(float(r.normal(0, 2)))):
            foam(me, w, 0.74, 0.38, 0.20, says)
            for k in (-0.22, 0.02, 0.24):
                with w.push(move(k, 0.155, 0.03 * np.sin(k * 30)) @ rot_y(float(r.uniform(0, 360)))):
                    tomato(w, r, float(r.uniform(0.66, 0.86)))
    w.tube('wood' + CANE, [(-1.12, 1.36, 0.25), (1.12, 1.33, 0.24)], 0.0075, 8)
    # the row in front: leeks, lettuce, radishes, an empty one where something was dug up
    with w.push(move(-0.86, 0.14, -0.23)):
        foam(me, w, 0.62, 0.34, 0.18, [('ねぎ Leeks', 0.2, 0.6, '#2a6a30', 800)])
        for k in range(20):
            x, z = -0.24 + 0.053 * (k % 10), -0.055 + 0.11 * (k // 10)
            w.tube('dot#e8ecd8', [(x, 0.12, z), (x, 0.20, z)], 0.008, 8)
            for j in range(3):
                q = float(r.uniform(0, 6.28)); h = float(r.uniform(0.20, 0.32)); w.tube('green#3a7a4a', [(x, 0.195, z), (x + 0.012 * np.cos(q), 0.20 + h * 0.6, z + 0.012 * np.sin(q)), (x + 0.06 * np.cos(q), 0.20 + h, z + 0.06 * np.sin(q))], 0.0048, 7, taper=[1, 0.9, 0.25])
    with w.push(move(-0.20, 0.14, -0.22)):
        foam(me, w, 0.60, 0.34, 0.18, [('レタス Lettuce', 0.2, 0.55, '#2a6a30', 800)], '#dcdfe0')
        for x in (-0.17, 0.02, 0.19):
            for k in range(22):
                leaf(w, (x + 0.01 * np.sin(k), 0.135 + 0.0030 * k, 0.01 * np.cos(k)), k * 137.5, 0.125 - 0.0035 * k, 0.11 - 0.003 * k, ('#6a9a3a', '#7aaa44', '#8ab84e')[k // 8], 0.62 - 0.045 * k, 0.5)
    with w.push(move(0.44, 0.14, -0.23)):
        foam(me, w, 0.58, 0.34, 0.18, [('大根 Radish', 0.2, 0.55, '#2a6a30', 800)])
        for x in (-0.18, 0.0, 0.18):
            ball(w, 'dot#f0eee4', 0.032, (x, 0.150, 0), 18, (1, 0.9, 1))
            for k in range(11):
                leaf(w, (x, 0.172, 0), k * 137.5, 0.20 + 0.03 * (k % 3), 0.055, '#2f6f34', 0.25 + 0.05 * (k % 4), 0.7)
    with w.push(move(1.00, 0.14, -0.20) @ rot_y(-7)):
        foam(me, w, 0.44, 0.34, 0.18, None, '#d4d8da')
        ball(w, 'dot#241810', 0.075, (0, 0.128, 0), 22, (1.3, 0.28, 1)); ball(w, 'dot' + EARTH, 0.05, (0.11, 0.145, -0.05), 14, (1.3, 0.6, 1)); ball(w, 'dot' + EARTH, 0.04, (-0.12, 0.145, 0.04), 12, (1.2, 0.6, 1))
        with w.push(move(0.02, 0.15, 0.12) @ rot_x(-8)):
            w.box('wood#b89868', -0.008, -0.03, -0.003, 0.008, 0.16, 0.003, 0.001); me.sign(w, (0, 0.135, -0.003), 0.15, 0.085, words('#e8dcc0', [('モグラ?', 0.10, 0.46, '#8a1a14', 800), ('Mole?', 0.58, 0.32, '#16171a', 700)]), face='-z', rough=0.8, mat='plate#e8dcc0', thick=0.004)
    for k in [m for m in w.parts if m.startswith('green') and m not in ('green#4a7a34', 'green#3a7a4a')]:
        w.twin(k, 0.0008)
    # a can, a hose, gloves, a trowel
    with w.push(move(-0.52, 0, -0.68) @ rot_y(-24)):
        w.lathe('zinc', [(0.095, 0), (0.10, 0.006), (0.095, 0.19), (0.100, 0.195), (0.093, 0.19), (0.090, 0.010), (0, 0.010)], 32, crease=40); w.tube('zinc', bend([(0.09, 0.03, 0), (0.17, 0.10, 0), (0.27, 0.25, 0)], 0.04, 5), 0.013, 12)
        with w.push(move(0.275, 0.257, 0) @ rot_z(-42)):
            w.lathe('zinc', [(0.014, 0), (0.038, 0.035), (0.038, 0.040), (0, 0.044)], 22, crease=40)
        w.tube('zinc', [(-0.094, 0.05, 0), (-0.16, 0.12, 0), (-0.13, 0.25, 0), (0.0, 0.27, 0), (0.085, 0.19, 0)], 0.007, 9)
    q = np.linspace(0, 7 * 2 * np.pi, 220)
    w.tube('rubber#2a7a4a', [((0.15 + 0.006 * np.sin(a * 0.37)) * np.cos(a), 0.012 + 0.0125 * (a / 6.28), -0.66 + (0.15 + 0.006 * np.cos(a * 0.41)) * np.sin(a)) for a in q] + [(0.24, 0.05, -0.72), (0.38, 0.013, -0.80), (0.60, 0.013, -0.66)], 0.0105, 9)
    w.tube('brass', [(0.60, 0.013, -0.66), (0.66, 0.013, -0.625)], 0.013, 12)
    for k, x in enumerate((0.78, 0.86)):
        with w.push(move(x, 0.012, -0.62) @ rot_y(20 - 50 * k)):
            ball(w, 'cloth#c8c0a8', 0.048, (0, 0.004, 0), 16, (0.9, 0.30, 1.2))
            for j in range(4):
                w.tube('cloth#d86a3a', [((j - 1.5) * 0.021, 0.004, -0.045), ((j - 1.5) * 0.026, 0.006, -0.105 + 0.008 * abs(j - 1.5))], 0.0098, 9)
            w.tube('cloth#d86a3a', [(0.035, 0.004, -0.005), (0.068, 0.006, -0.040)], 0.0098, 9)


D = Court(fill, 531)
build, age = D.build, D.age
