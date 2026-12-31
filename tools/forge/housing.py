"""The old block: twelve bays, a ground floor of shops and thirteen floors of people who changed their windows themselves."""
import math
import numpy as np
from kit import bend, move, rot_x, rot_y, rot_z, sag
from world import World

BAY = 40 / 12
BASE = 4.35
HIGH = (46 - BASE) / 13
DULL = ['8f8a80', '9a9384', '87908c', '7e7a74', '93877a']
CLOTH = ['c9c4b8', '3b4150', '7d2f2b', '4a5a4c', 'a99d84', '26262b', '6f7c8c', 'b7b0a6', '8a5a3a']


def cage(w: World, x0, y0, x1, y1, deep, color):
    """A window cage of welded bar, bolted to the wall: it holds plants, brooms and burglars."""
    m = f'-paint#{color}'
    r = 0.0055
    lift = 0.10
    y0 -= lift
    for x in np.arange(x0, x1 + 0.01, (x1 - x0) / max(1, round((x1 - x0) / 0.115))):
        w.tube(m, bend([(x, y1, 0), (x, y1, deep), (x, y0, deep), (x, y0, 0)], 0.03, 2), r, 4, caps=False)
    for y in np.linspace(y0, y1, 5):
        w.tube(m, [(x0, y, 0), (x0, y, deep), (x1, y, deep), (x1, y, 0)], r * 1.35, 4, caps=False)
    for x in np.linspace(x0, x1, 3):
        w.box(m, x - 0.013, y0 - 0.004, 0, x + 0.013, y0, deep)
    if w.chance(0.55):
        w.box('-rubber', x0 + 0.05, y0, 0.05, x1 - w.between(0.1, 0.7), y0 + 0.012, deep - 0.04)
        for _ in range(int(w.rnd.integers(1, 4))):
            x, s = w.between(x0 + 0.15, x1 - 0.15), w.between(0.07, 0.12)
            with w.push(move(x, y0 + 0.012, deep * 0.55)):
                w.lathe(f"-{w.pick('paint#8a4a30', 'rubber', 'paint#b9b4a8')}", [(0, 0), (s * 0.7, 0), (s, s * 1.7), (s * 1.06, s * 1.7), (s * 1.06, s * 1.85), (s * 0.9, s * 1.85), (s * 0.8, s * 1.5), (0, s * 1.5)], 10)
                plant(w, s * 1.5, w.between(0.15, 0.4))


def plant(w, y, size):
    for _ in range(16):
        a, l, up = w.between(0, 6.28), w.between(0.5, 1) * size, w.between(0.3, 1.2)
        c, s = math.cos(a), math.sin(a)
        p = [np.array([c * l * t, y + size * (up * t - 0.9 * t * t), s * l * t]) for t in (0, 0.35, 0.7, 1)]
        side = np.array([-s, 0, c]) * size * 0.07
        for i in range(3):
            k0, k1 = (0.5, 1.0, 0.8, 0.0)[i], (0.5, 1.0, 0.8, 0.0)[i + 1]
            w.quad('-leaf', p[i] - side * k0, p[i] + side * k0, p[i + 1] + side * k1 + (0, 1e-4, 0), p[i + 1] - side * k1)
            w.quad('-leaf', p[i] + side * k0, p[i] - side * k0, p[i + 1] - side * k1, p[i + 1] + side * k1 + (0, 1e-4, 0))


def casement(w: World, x0, y0, x1, y1, z, cell, leaves=3, color='a9aaa8', open_one=False):
    """An aluminium window: frame, sashes, rubber, glass set back."""
    m = f'-paint#{color}'
    f, d = 0.045, 0.06
    w.box(m, x0, y0, z, x1, y0 + f, z + d, 0.004)
    w.box(m, x0, y1 - f, z, x1, y1, z + d, 0.004)
    for x in (x0, x1 - f):
        w.box(m, x, y0 + f, z, x + f, y1 - f, z + d, 0.004)
    lw = (x1 - x0 - f * 2) / leaves
    light = y1 - (y1 - y0) * 0.27 if y1 - y0 < 1.9 else y1 - 0.5
    w.box(m, x0 + f, light - 0.02, z, x1 - f, light + 0.02, z + d, 0.003)
    for i in range(leaves):
        a = x0 + f + lw * i
        if i:
            w.box(m, a - 0.02, y0 + f, z + 0.005, a + 0.02, y1 - f, z + d - 0.005, 0.003)
        for b0, b1 in ((y0 + f, light - 0.02), (light + 0.02, y1 - f)):
            e = 0.022
            for q in ((a + 0.02, b0, a + lw - 0.02, b0 + e), (a + 0.02, b1 - e, a + lw - 0.02, b1), (a + 0.02, b0 + e, a + 0.02 + e, b1 - e), (a + lw - 0.02 - e, b0 + e, a + lw - 0.02, b1 - e)):
                w.box(m, q[0], q[1], z + 0.012, q[2], q[3], z + 0.04, 0.002)
    w.pane('home', x0 + f, y0 + f, x1 - f, y1 - f, z + 0.026, cell)
    if open_one:
        a = x0 + f + lw * (leaves - 1)
        with w.push(move(x1 - f, 0, z + 0.05) @ rot_y(-w.between(35, 75))):
            for q in ((-lw, y0 + f, 0, y0 + f + 0.03), (-lw, light - 0.05, 0, light - 0.02), (-lw, y0 + f, -lw + 0.03, light - 0.02), (-0.03, y0 + f, 0, light - 0.02)):
                w.box(m, q[0], q[1], 0, q[2], q[3], 0.03, 0.002)
            w.quad('-pane', (-lw, y0 + f, 0.015), (0, y0 + f, 0.015), (0, light, 0.015), (-lw, light, 0.015))
            w.quad('-pane', (0, y0 + f, 0.014), (-lw, y0 + f, 0.014), (-lw, light, 0.014), (0, light, 0.014))


def awning(w, x0, x1, y, deep, color, drop=0.35):
    """Corrugated sheet on two arms, rust along its low edge."""
    n = int((x1 - x0) / 0.038) * 2
    xs = np.linspace(x0, x1, n + 1)
    b = 0.009
    p = [np.array([x, y + (b if i % 2 else -b), 0.0]) for i, x in enumerate(xs)]
    q = [np.array([x, y - drop + (b if i % 2 else -b), deep]) for i, x in enumerate(xs)]
    for i in range(n):
        w.quad(f'-paint#{color}', q[i], q[i + 1], p[i + 1], p[i])
        w.quad(f'-paint#{color}', p[i] - (0, 0.002, 0), p[i + 1] - (0, 0.002, 0), q[i + 1] - (0, 0.002, 0), q[i] - (0, 0.002, 0))
    for x in (x0 + 0.1, x1 - 0.1):
        w.beam('-steel', (x, y - 0.02, 0), (x, y - drop - 0.015, deep - 0.03), 0.025, 0.025)
        w.beam('-steel', (x, y - 0.75, 0), (x, y - drop - 0.02, deep - 0.08), 0.02, 0.02)


def laundry(w, x0, x1, y, z, reach):
    """Poles out over the street, and what hangs on them."""
    for x in (x0, x1):
        w.beam('-steel', (x, y, z), (x, y + 0.02, z + reach), 0.025, 0.025)
    for k in range(int(w.rnd.integers(1, 3))):
        zz = z + reach * (0.45 + 0.45 * k)
        w.tube('-steel', [(x0 - 0.08, y + 0.03, zz), (x1 + 0.08, y + 0.03, zz)], 0.011, 6)
        x = x0 + 0.08
        while x < x1 - 0.3:
            wide, long = w.between(0.28, 0.62), w.between(0.4, 0.95)
            wide = min(wide, x1 - x)
            cloth(w, x, y + 0.045, zz, wide, long, w.pick(*CLOTH))
            x += wide + w.between(0.03, 0.2)


def cloth(w, x, y, z, wide, long, color):
    a, b, c = w.between(0, 6), w.between(0, 6), w.between(0.010, 0.028)

    def fall(p, s, t):
        p = p.copy()
        d = 1 - t
        p[:, 2] += np.sin(s * 17 + a) * c * (0.25 + d) + np.sin(s * 7 + b + d * 2) * c * 1.4 * d
        p[:, 0] += np.sin(d * 3 + a) * 0.02 * d - (s - 0.5) * 0.12 * d * wide
        p[:, 1] += np.sin(s * 9 + b) * 0.012 * d
        return p
    w.grid(f'-cloth#{color}', (x, y - long, z), (x + wide, y - long, z), (x, y, z), 14, 9, bend=fall)
    w.grid(f'-cloth#{color}', (x + wide, y - long, z), (x, y - long, z), (x + wide, y, z), 14, 9, bend=lambda p, s, t: fall(p, 1 - s, t) - (0, 0, 0.003))


def cooler(w, x, y, z, hose=True):
    w.prop('cooler', move(x, y, z))
    if hose:
        end = y - w.between(0.5, 1.1)
        w.tube('-rubber', bend([(x + 0.3, y + 0.08, z + 0.06), (x + 0.34, y - 0.05, z + 0.04), (x + 0.36, end, z + 0.02)], 0.04, 3), 0.008, 5)


def window_bay(w: World, i, f, y, wide=BAY):
    """A bedroom window in the tiled wall."""
    ww, wh = 1.75, 1.45
    x0, y0 = (wide - ww) / 2 + w.pick(-0.25, 0, 0.0, 0.2), y + 0.95
    x1, y1 = x0 + ww, y0 + wh
    w.wall('mosaic', wide - 0.36, HIGH - 0.22, [(x0, y0, x1, y1)], 0.18, y + 0.11, 0, 0.16, 'plaster')
    w.box('concrete', x0 - 0.08, y0 - 0.07, -0.02, x1 + 0.08, y0, 0.07, 0.008)
    w.box('concrete', x0 - 0.12, y1 + 0.02, 0, x1 + 0.12, y1 + 0.09, 0.38, 0.008)
    casement(w, x0, y0, x1, y1, -0.13, (i, f), 3, w.pick('a9aaa8', '8d9092', '6e5a46', 'b5b3aa'), w.chance(0.25))
    if w.chance(0.55):
        cage(w, x0 - 0.05, y0, x1 + 0.05, y1 - 0.02, w.between(0.28, 0.42), w.pick('8d8f8c', '6d7d74', '9b9a92', '7b6a58'))
    elif w.chance(0.5):
        laundry(w, x0, x1, y1 - 0.15 if w.chance(0.4) else y0 - 0.05, 0.05, w.between(0.7, 1.1))
    if w.chance(0.28):
        awning(w, x0 - 0.15, x1 + 0.15, y1 + 0.35, 0.75, w.pick('6f8576', '8b8a84', '7d5b48', '6a7480'))
    if w.chance(0.85):
        side = w.pick(0, 1)
        cooler(w, x0 + 0.05 if w.chance(0.5) else x1 - 0.9, y0 - 0.80, 0, True)
        if side and w.chance(0.4):
            cooler(w, x0 + 0.95, y0 - 0.80, 0, True)


def balcony_bay(w: World, i, f, y, wide=BAY):
    """A balcony: open, caged, or closed in with whatever glass there was."""
    deep, back = 0.95, -0.55
    lo, hi = 0.18, wide - 0.18
    ph = 0.95
    color = w.pick('mosaic', 'mosaic', 'plaster')
    # room behind it
    dx = w.pick(0.35, 0.7)
    w.wall('plaster', hi - lo, HIGH - 0.2, [(lo + dx, y + 0.12, lo + dx + 1.7, y + 2.35)], lo, y + 0.1, back, 0.1)
    for s, x in ((1, lo), (-1, hi)):
        p = [(x, y + 0.1, back), (x, y + 0.1, 0.0), (x, y + HIGH - 0.1, 0.0), (x, y + HIGH - 0.1, back)]
        w.quad('plaster', *(p if s > 0 else [p[1], p[0], p[3], p[2]]))
    casement(w, lo + dx, y + 0.12, lo + dx + 1.7, y + 2.35, back - 0.08, (i, f), 2, w.pick('8d9092', '6e5a46'))
    # slab and parapet
    w.box('concrete', lo - 0.02, y - 0.1, -0.3, hi + 0.02, y + 0.1, deep, 0.012)
    w.quad('plaster', (lo, y + 0.101, 0), (hi, y + 0.101, 0), (hi, y + 0.101, back), (lo, y + 0.101, back))
    w.box(color, lo, y + 0.1, deep - 0.09, hi, y + ph, deep, 0.006, 'd')
    w.box(color, lo, y + 0.1, 0, lo + 0.09, y + ph, deep - 0.09, 0, 'dns')
    w.box(color, hi - 0.09, y + 0.1, 0, hi, y + ph, deep - 0.09, 0, 'dns')
    w.box('concrete', lo - 0.03, y + ph, deep - 0.13, hi + 0.03, y + ph + 0.05, deep + 0.03, 0.008)
    w.quad('plaster', (lo, y + HIGH - 0.1, back), (hi, y + HIGH - 0.1, back), (hi, y + HIGH - 0.1, 0), (lo, y + HIGH - 0.1, 0))
    top = y + HIGH - 0.1
    how = w.rnd.random()
    if how < 0.38:
        c = w.pick('8d8f8c', '6d7d74', '9b9a92')
        for x in np.linspace(lo + 0.02, hi - 0.02, 27):
            w.tube(f'-paint#{c}', [(x, y + ph + 0.05, deep - 0.05), (x, top, deep - 0.05)], 0.0055, 4, caps=False)
        for yy in np.linspace(y + ph + 0.12, top - 0.05, 5):
            w.box(f'-paint#{c}', lo, yy - 0.012, deep - 0.057, hi, yy + 0.012, deep - 0.05)
        for x in (lo + 0.02, hi - 0.02):
            for z in np.linspace(0.1, deep - 0.05, 7):
                w.tube(f'-paint#{c}', [(x, y + ph + 0.05, z), (x, top, z)], 0.0055, 4, caps=False)
    elif how < 0.72:
        casement(w, lo, y + ph + 0.05, hi, top, deep - 0.09, (i + 40, f), 4, w.pick('a9aaa8', '8d9092', 'b5b3aa'), w.chance(0.3))
        w.box('mosaic', lo, y + ph + 0.05, 0, lo + 0.05, top, deep - 0.09, 0, 'ud')
        w.box('mosaic', hi - 0.05, y + ph + 0.05, 0, hi, top, deep - 0.09, 0, 'ud')
    else:
        laundry(w, lo + 0.25, hi - 0.25, y + HIGH - 0.45, 0.0, deep + 0.15)
        w.tube('-paint#77807c', [(lo + 0.05, y + ph + 0.22, deep - 0.05), (hi - 0.05, y + ph + 0.22, deep - 0.05)], 0.018, 6)
        for x in np.linspace(lo + 0.05, hi - 0.05, 5):
            w.tube('-paint#77807c', [(x, y + ph + 0.04, deep - 0.05), (x, y + ph + 0.22, deep - 0.05)], 0.012, 6)
        if w.chance(0.5):
            w.box('-glow#ffe2b8*2.2', lo + 1.2, top - 0.05, -0.25, lo + 1.5, top - 0.005, -0.05)
    if w.chance(0.75):
        cooler(w, w.between(lo + 0.1, hi - 0.95), y + 0.17, deep, True)


def pipe_run(w: World, x, z, r, y0, y1, color, floors):
    """A drain in cast lengths: a collar at every joint, a clamp under it, and arms from the kitchens."""
    m = f'-paint#{color}'
    w.tube(m, [(x, y0, z), (x, y1, z)], r, 12, caps=False)
    for y in floors:
        if not y0 + 0.1 < y < y1 - 0.1:
            continue
        with w.push(move(x, y, z)):
            w.lathe(m, [(r, 0), (r * 1.28, 0.005), (r * 1.28, 0.09), (r * 1.18, 0.1), (r, 0.1)], 12)
        w.box('-steel', x - r * 1.5, y - 0.35, 0, x + r * 1.5, y - 0.31, z)


def wiring(w: World, y, z, x0, x1, k):
    """Bundles nobody has dared to remove, pinned to the wall and hanging between the pins."""
    pins = np.arange(x0, x1, 1.67)
    for c in range(k):
        r = w.pick(0.006, 0.008, 0.011)
        off, d = c * 0.022, w.between(0.02, 0.09)
        for a, b in zip(pins, pins[1:]):
            w.tube(f"-rubber{w.pick('', '', '#b9b6ae', '#8b8f94')}", sag((a, y - off, z + 0.02 + 0.012 * (c % 2)), (b, y - off, z + 0.02 + 0.012 * (c % 2)), d * w.between(0.5, 1.5), 6), r, 5, caps=False)
    for a in pins:
        w.box('-steel', a - 0.012, y - k * 0.022, z, a + 0.012, y + 0.02, z + 0.045)


def build(w: World):
    lines = [BASE + HIGH * f for f in range(14)]
    with w.push(move(-9, 0, 10) @ rot_y(90)):
        kinds = 'WBBWWBBWWBBW'
        for i in range(12):
            with w.push(move(i * BAY, 0, 0)):
                for f in range(13):
                    # no balcony behind the noodle bar's sign, or its parapet would cut the letters
                    (window_bay if kinds[i] == 'W' or (f == 0 and 4 <= i <= 6) else balcony_bay)(w, i, f, lines[f])
        # the frame: columns, ledges
        for i in range(13):
            x = i * BAY
            w.box('concrete', max(0, x - 0.18), BASE - 0.4, -0.2, min(40, x + 0.18), 46, 0.12, 0.012, 'ud')
        for f, y in enumerate(lines):
            for i in range(12):
                if kinds[i] == 'W' or f == 0 or f == 13:
                    w.box('concrete', i * BAY + 0.17, y - 0.11, -0.2, (i + 1) * BAY - 0.17, y + 0.11, 0.2, 0.012)
        # what climbs up between the bays
        for i in (1, 3, 5, 7, 9, 11):
            x = i * BAY + 0.27 * (1 if kinds[min(i, 11)] == 'W' else -1)
            pipe_run(w, x, 0.13, 0.055, BASE if i not in (1,) else 0.15, 45.5, w.pick('8b8d88', '6f6b66', '7a4a38'), lines)
            if w.chance(0.8):
                pipe_run(w, x + 0.17, 0.09, 0.03, BASE, 45.5, w.pick('8b8d88', '9a9a94'), lines)
        for f, y in enumerate(lines[:-1]):
            if w.chance(0.5):
                a = float(w.rnd.integers(0, 6)) * BAY
                wiring(w, y + 0.2, 0.12, a, a + float(w.rnd.integers(2, 6)) * BAY, int(w.rnd.integers(2, 5)))
        roof(w)
    # the ends and the back
    for z, yaw, x in ((10, 0, -23), (-30, 180, -9)):
        with w.push(move(x, 0, z) @ rot_y(yaw)):
            holes = [(xx, BASE + HIGH * f + 1.0, xx + 1.2, BASE + HIGH * f + 2.2) for f in range(13) for xx in (3.0, 9.4)]
            w.wall('concrete', 14, 45.85, holes, 0, 0.15, 0, 0.15)
            for k, (a, b, c, d) in enumerate(holes):
                casement(w, a, b, c, d, -0.12, (k + 70, 3), 2)
                if w.chance(0.5):
                    cooler(w, a + 0.1, b - 0.8, 0)
            for x in (0.6, 6.9, 13.2):
                pipe_run(w, x, 0.1, 0.055, 0.15, 45, '8b8d88', lines)
    w.quad('concrete', (-23, 46, 10), (-9, 46, 10), (-9, 46, -30), (-23, 46, -30))


def roof(w: World):
    """Parapet, water tanks, dishes, a forest of aerials."""
    w.box('concrete', 0, 46, -0.15, 40, 47.1, 0.14, 0.01, 'd')
    for x in (4.0, 6.2, 17.5, 28, 30.4):
        with w.push(move(x, 46, -2.2)):
            for a in (-0.7, 0.7):
                for b in (-0.7, 0.7):
                    w.beam('-steel', (a, 0, b), (a, 1.6, b), 0.08, 0.08)
            with w.push(move(0, 1.6, 0)):
                w.lathe('-steel', [(0, 0), (0.95, 0), (0.95, 0.5), (0.98, 0.52), (0.98, 0.56), (0.95, 0.58), (0.95, 1.5), (0.6, 1.75), (0, 1.8)], 24)
    for _ in range(26):
        x, h, z = w.between(0.5, 39.5), w.between(1.5, 5.5), w.between(-4, -0.3)
        w.tube('-steel', [(x, 46, z), (x, 47 + h, z)], 0.018, 5)
        n = int(w.rnd.integers(4, 9))
        with w.push(move(x, 47 + h, z) @ rot_y(w.between(0, 180))):
            w.tube('-steel', [(-0.7, -0.1, 0), (0.7, -0.1, 0)], 0.009, 4)
            for k in range(n):
                l = 0.5 - 0.035 * k
                w.tube('-steel', [(-0.6 + k * 0.15, -0.1, -l), (-0.6 + k * 0.15, -0.1, l)], 0.005, 4)
    w.box('plaster', 11, 46, -9, 16, 49, -4, 0.01, 'd')
    w.box('plaster', 34, 46, -9, 38, 49.5, -4, 0.01, 'd')
