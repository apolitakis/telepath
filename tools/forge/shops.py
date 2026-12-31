"""The block's ground floor: shutters, a stair door, the wall you can put your nose to, and the noodle bar."""
import math
import numpy as np
from kit import Kit, bend, move, rot_x, rot_y, sag
from housing import BASE, BAY, casement, pipe_run, wiring
from signs import PRINTS, sheet
from world import World

TOP = BASE - 0.4


def shutter(w: World, x0, x1, y1, z, color, open_to=0.15):
    """A roller shutter: pressed slats, a bottom bar with a lock, rails at the sides, the drum's box above."""
    pitch = 0.076
    prof = [(0.0, 0.0), (0.006, 0.010), (0.013, 0.022), (0.016, 0.036), (0.013, 0.05), (0.006, 0.062), (0.0, 0.068), (-0.004, 0.072), (0.0, 0.076)]
    y = open_to + 0.07
    m = f'paint#{color}'
    v, n, uv, f = [], [], [], []
    rows = []
    while y < y1:
        for d, h in prof[:-1]:
            if y + h < y1:
                rows.append((y + h, z + d))
        y += pitch
    rows = np.array(rows)
    d = np.gradient(rows, axis=0)
    nn = np.stack([np.zeros(len(rows)), -d[:, 1], d[:, 0]], 1)
    nn /= np.linalg.norm(nn, axis=1, keepdims=True)
    for k, ((yy, zz), q) in enumerate(zip(rows, nn)):
        v += [(x0, yy, zz), (x1, yy, zz)]
        n += [q, q]
        uv += [(x0, yy), (x1, yy)]
        if k:
            b = 2 * k
            f += [[b - 2, b - 1, b + 1], [b - 2, b + 1, b]]
    w.add(m, v, n, uv, f)
    w.box(m, x0, open_to, z - 0.015, x1, open_to + 0.075, z + 0.03, 0.004)
    for x in ((x0 + x1) / 2 - 0.35, (x0 + x1) / 2 + 0.35):
        w.tube('-steel', bend([(x - 0.05, open_to + 0.04, z + 0.03), (x - 0.05, open_to + 0.04, z + 0.06), (x + 0.05, open_to + 0.04, z + 0.06), (x + 0.05, open_to + 0.04, z + 0.03)], 0.015, 3), 0.006, 6)
    for a, b in ((x0 - 0.05, x0 + 0.02), (x1 - 0.02, x1 + 0.05)):
        w.box('-steel', a, 0.15, z - 0.03, b, y1, z + 0.05, 0.004)
    w.box(m, x0 - 0.06, y1, z - 0.05, x1 + 0.06, y1 + 0.42, z + 0.26, 0.012)


def build(w: World):
    with w.push(move(-9, 0, 10) @ rot_y(90)):
        # piers of tile between the shops, on a plinth of terrazzo that shoes have blackened
        for i in range(13):
            if i in (4, 5, 6):
                continue
            x = i * BAY
            a, b = max(0, x - 0.24), min(40, x + 0.24)
            w.box('mosaic', a, 0.42, -0.3, b, TOP, 0.05, 0.004, 'ud')
            w.box('concrete', a - 0.01, 0.15, -0.3, b + 0.01, 0.42, 0.065, 0.006, 'd')
        w.box('concrete', 0, TOP, -0.3, 40, BASE - 0.1, 0.06, 0.01)
        lights = ['5f6e66', '6b6f73', '7c3b30', '8a857a', '51605c', '6f6a60', '49565f', '7f7668']
        for i in (0, 1, 7, 8, 9, 10, 11):
            a, b = i * BAY + 0.3, (i + 1) * BAY - 0.3
            up = {8: 1.15, 10: 0.15}.get(i, 0.15)
            shutter(w, a, b, 3.05, -0.2, lights[i % 8], up)
            w.wall('plaster', b - a + 0.1, TOP - 3.4, [], a - 0.05, 3.4, -0.1, 0)
            if up > 1:
                w.box('plaster', a, 0.15, -2.5, b, 0.16, -0.2)
                w.quad('plaster', (a, 0.15, -2.5), (b, 0.15, -2.5), (b, 3.0, -2.5), (a, 3.0, -2.5))
                w.quad('plaster', (a, 0.15, -0.2), (a, 0.15, -2.5), (a, 3.0, -2.5), (a, 3.0, -0.2))
                w.quad('plaster', (b, 0.15, -2.5), (b, 0.15, -0.2), (b, 3.0, -0.2), (b, 3.0, -2.5))
                w.box('-glow#d8f4ff*7', a + 0.4, 2.6, -1.4, b - 0.4, 2.64, -1.36)
                w.lamp((a + b) / 2, 2.5, -1.3, b - a - 0.8, 0.1, (0.75, 0.93, 1), 60, pitch=60)
        stair(w)
        near_wall(w)
        # past the bar: a steel door nobody has opened in years
        w.wall('mosaic', 2.1, TOP - 0.15, [(21.5, 0.15, 22.45, 2.3)], 21.0, 0.15, 0, 0.1)
        w.box('paint#4d5a58', 21.5, 0.15, -0.14, 22.45, 2.3, -0.09, 0.004)
        w.box('-steel', 21.56, 1.05, -0.09, 21.6, 1.25, -0.03, 0.006)
        # A canopy of poured concrete runs over the sidewalk, as deep as a person is tall.
        w.box('concrete', 0, BASE - 0.22, 0, 11.4, BASE - 0.02, 1.25, 0.012)
        w.box('concrete', 21.4, BASE - 0.22, 0, 40, BASE - 0.02, 1.25, 0.012)
        for x in (3.4, 9.9, 24.5, 31.2, 37.9):
            w.tube('-paint#8b8d88', bend([(x, BASE - 0.5, 0.06), (x, BASE - 0.5, 0.3), (x, BASE - 0.24, 0.3)], 0.06, 3), 0.02, 6)
        wiring(w, 3.92, 0.06, 0.2, 13.0, 4)
        wiring(w, 3.88, 0.06, 21.2, 39.8, 4)
    bar(w)


def near_wall(w: World):
    """Bay 2, looked at from arm's length: meters behind glass, conduits, a tap, a drain, bills pasted over bills."""
    a, b = 2 * BAY + 0.24, 3 * BAY - 0.24
    w.wall('mosaic', b - a, TOP - 0.42, [], a, 0.42, 0, 0)
    w.box('concrete', a, 0.15, -0.1, b, 0.42, 0.02, 0.006, 'd')
    pipe_run(w, a + 0.32, 0.085, 0.0525, 3.32, TOP, '7b8078', [])
    w.prop('downpipe', move(a + 0.32, 0.32, 0))
    pipe_run(w, a + 0.52, 0.06, 0.03, 0.2, TOP, '8f8f8a', [0.9, 2.1, 3.3])
    with w.push(move(a + 0.32, 0.15, 0.085)):
        w.tube('-paint#7b8078', bend([(0, 0.2, 0), (0, 0.09, 0), (0, 0.03, 0.09)], 0.05, 4), 0.055, 12, caps=False)
    # the row of electricity meters on a board
    x = a + 0.95
    w.box('-paint#6d6f6a', x - 0.05, 1.28, 0, x + 1.33, 2.02, 0.03, 0.004)
    for k in range(4):
        w.prop('meter', move(x + 0.13 + k * 0.32, 1.62, 0.03))
        px = x + 0.13 + k * 0.32
        w.tube('-steel', bend([(px - 0.05, 1.45, 0.06), (px - 0.05, 1.18 - k * 0.03, 0.06), (px + 0.3, 1.18 - k * 0.03, 0.05), (px + 0.3, 0.95, 0.03)], 0.03, 3), 0.0105, 7)
        w.tube('-steel', [(px + 0.05, 1.8, 0.05), (px + 0.05, 2.2, 0.05)], 0.0125, 7)
    w.box('-paint#6d6f6a', x - 0.05, 2.2, 0, x + 1.33, 2.36, 0.11, 0.004)
    for xx in np.linspace(x + 0.05, x + 1.2, 5):
        w.tube('-steel', [(xx, 2.36, 0.05), (xx, TOP, 0.05)], w.pick(0.0105, 0.0125, 0.016), 7)
    w.tube('-steel', bend([(x + 1.45, 0.42, 0.03), (x + 1.45, 0.8, 0.03), (x + 1.45, 0.8, 0.12)], 0.02, 3), 0.011, 7)
    with w.push(move(x + 1.45, 0.8, 0.13)):
        w.box('-steel', -0.016, -0.03, -0.02, 0.016, 0.02, 0.05, 0.006)
        w.box('-paint#2c4c7a', -0.035, 0.03, -0.004, 0.035, 0.038, 0.01, 0.003)


def stair(w: World):
    """Bay 3: the way up to the flats. A folding gate, letter boxes, one bad tube."""
    a, b = 3 * BAY + 0.24, 13.0
    d0, d1 = a + 0.5, a + 1.75
    w.wall('mosaic', b - a, TOP - 0.15, [(d0, 0.15, d1, 2.75)], a, 0.15, 0, 0.12)
    # the lobby behind the gate
    q = -3.2
    w.quad('pavers', (d0 - 0.3, 0.15, 0), (d1 + 0.3, 0.15, 0), (d1 + 0.3, 0.15, q), (d0 - 0.3, 0.15, q))
    w.quad('plaster', (d0 - 0.3, 0.15, q), (d1 + 0.3, 0.15, q), (d1 + 0.3, 2.9, q), (d0 - 0.3, 2.9, q))
    w.quad('mosaic', (d0 - 0.3, 0.15, 0), (d0 - 0.3, 0.15, q), (d0 - 0.3, 2.9, q), (d0 - 0.3, 2.9, 0))
    w.quad('mosaic', (d1 + 0.3, 0.15, q), (d1 + 0.3, 0.15, 0), (d1 + 0.3, 2.9, 0), (d1 + 0.3, 2.9, q))
    w.quad('plaster', (d0 - 0.3, 2.9, q), (d1 + 0.3, 2.9, q), (d1 + 0.3, 2.9, 0), (d0 - 0.3, 2.9, 0))
    for k in range(8):
        w.box('concrete', d0 + 0.1, 0.15 + 0.17 * k, q, d1 + 0.3, 0.32 + 0.17 * k, q + 0.26 * (8 - k), 0.004, 'dn')
    w.box('-glow#dcffe6*9', (d0 + d1) / 2 - 0.3, 2.84, -1.5, (d0 + d1) / 2 + 0.3, 2.87, -1.46)
    w.lamp((d0 + d1) / 2, 2.8, -1.48, 0.6, 0.06, (0.8, 1, 0.86), 38, pitch=90)
    # folded gate
    for k in range(9):
        x = d0 + 0.02 + k * 0.045
        w.box('-paint#5b6a64', x, 0.17, -0.06, x + 0.02, 2.7, -0.03, 0.002)
        for y in np.arange(0.3, 2.6, 0.3):
            w.beam('-steel', (x + 0.01, y, -0.028), (x + 0.055, y + (0.15 if k % 2 else -0.15), -0.028), 0.016, 0.004)
    w.box('-paint#5b6a64', d0, 2.68, -0.09, d1, 2.74, -0.02, 0.004)
    # letter boxes and bells
    x = d1 + 0.18
    for r in range(5):
        for c in range(3):
            w.box('-paint#7c8583', x + c * 0.2, 1.0 + r * 0.17, 0, x + c * 0.2 + 0.19, 1.16 + r * 0.17, 0.09, 0.004)
            w.box('-rubber', x + c * 0.2 + 0.03, 1.115 + r * 0.17, 0.09, x + c * 0.2 + 0.16, 1.13 + r * 0.17, 0.092)
    w.box('-steel', x + 0.1, 1.95, 0, x + 0.32, 2.3, 0.025, 0.004)
    for r in range(6):
        w.box('-rubber', x + 0.14, 2.0 + r * 0.045, 0.025, x + 0.16, 2.02 + r * 0.045, 0.03)


def bar(w: World):
    """Eleven steps of warm light. The kitchen faces the street over a counter; the guests sit with their backs to the rain."""
    # local: x from z=-3 northward, z out of the wall
    with w.push(move(-9, 0, -3) @ rot_y(90)):
        L, D, H = 8.0, 5.5, 3.45
        w.quad('pavers', (0, 0.152, 0), (L, 0.152, 0), (L, 0.152, -D), (0, 0.152, -D))
        w.quad('plaster#d8c9a8', (0, 0.15, -D), (L, 0.15, -D), (L, H, -D), (0, H, -D))
        w.quad('mosaic', (0.02, 0.15, -D + 0.02), (L, 0.15, -D + 0.02), (L, 1.9, -D + 0.02), (0.02, 1.9, -D + 0.02))
        w.quad('plaster#d8c9a8', (0, 0.15, 0), (0, 0.15, -D), (0, H, -D), (0, H, 0))
        w.quad('plaster#d8c9a8', (L, 0.15, -D), (L, 0.15, 0), (L, H, 0), (L, H, -D))
        w.quad('plaster#b9ab90', (0, H, -D), (L, H, -D), (L, H, 0), (0, H, 0))
        # end piers and the beam over the opening
        w.box('wood', 0.0, 0.15, -0.35, 0.22, H + 0.3, 0.06, 0.008)
        w.box('wood', L - 0.22, 0.15, -0.35, L, H + 0.3, 0.06, 0.008)
        w.box('wood', 0.2, 2.95, -0.2, L - 0.2, 3.25, 0.04, 0.008)
        w.box('mosaic', 0, 3.25, -0.2, L, TOP + 0.05, 0.05, 0.004)
        # counter: front of boards, a foot rail, a thick top, and a glass shelf over it
        z = -0.75
        w.box('wood', 1.7, 0.15, z - 0.45, L - 0.3, 1.0, z, 0.006, 'd')
        w.box('wood', 1.6, 1.0, z - 0.6, L - 0.25, 1.06, z + 0.16, 0.01)
        for x in np.arange(1.75, L - 0.35, 0.42):
            w.box('wood', x, 0.2, z, x + 0.05, 0.98, z + 0.02, 0.004)
        w.tube('-brushed', [(1.8, 0.36, z + 0.17), (L - 0.35, 0.36, z + 0.17)], 0.019, 10)
        for x in np.arange(2.0, L - 0.3, 1.1):
            w.tube('-brushed', [(x, 0.36, z + 0.17), (x, 0.36, z)], 0.012, 6)
        w.box('-brushed', 1.7, 1.06, z - 0.6, L - 0.3, 1.24, z - 0.56, 0.004)
        for x in np.arange(2.0, L - 0.4, 0.9):
            w.tube('-brushed', [(x, 1.24, z - 0.5), (x, 1.62, z - 0.5)], 0.008, 6)
        w.box('-pane', 1.8, 1.62, z - 0.66, L - 0.4, 1.63, z - 0.36, 0.002)
        for x in np.arange(2.05, L - 0.6, 0.72):
            w.prop('stool', move(x, 0.15, z + 0.52) @ rot_y(w.between(-12, 12)))
            with w.push(move(x + w.between(-0.1, 0.1), 1.06, z - w.between(0.02, 0.2))):
                k = w.rnd.random()
                if k < 0.55:
                    w.prop('bowl', rot_y(w.between(-70, 70)))
                if k > 0.4:
                    with w.push(move(0.24, 0, -0.1)):
                        caddy(w)
        kitchen(w, L, D, H)
        for x, z0 in ((2.55, z - 0.42), (2.90, z - 0.40), (5.75, z - 0.42)):
            w.prop('steamer', move(x, 1.06, z0))
        w.prop('fruit', move(7.15, 1.06, z - 0.32) @ rot_y(4))
        w.prop('bottles', move(1.12, 0.152, z - 0.30) @ rot_y(6))
        w.prop('crate', move(1.10, 0.152, z - 0.72) @ rot_y(-4))
        w.prop('bottles', move(1.10, 0.467, z - 0.72) @ rot_y(2))
        # the set that nobody watches, on a board in the corner
        w.box('wood', 6.95, 2.02, -1.45, 7.75, 2.05, -1.02, 0.003)
        w.prop('tv', move(7.35, 2.05, -1.24) @ rot_y(-28))
        w.lamp(7.31, 2.20, -1.03, 0.22, 0.18, (0.45, 0.80, 1), 5, yaw=-28)
        # half curtains over the opening
        for k in range(6):
            x = 0.32 + k * 1.24
            noren(w, x, 2.93, -0.05, 1.18, 0.62)
        w.tube('-wood', [(0.2, 2.93, -0.05), (L - 0.2, 2.93, -0.05)], 0.016, 8)
        for k, x in enumerate((0.55, 7.45)):
            with w.push(move(x, 2.55, 0.42)):
                lantern(w)
        # light: three tubes over the pass and a warm lamp over each guest
        for x in (2.4, 4.4, 6.4):
            w.box('-steel', x - 0.62, H - 0.42, -2.35, x + 0.62, H - 0.38, -2.2, 0.004)
            w.tube('-glow#fff0d2*14', [(x - 0.6, H - 0.46, -2.28), (x + 0.6, H - 0.46, -2.28)], 0.014, 8)
            w.lamp(x, H - 0.5, -2.28, 1.2, 0.12, (1, 0.83, 0.58), 330, pitch=90)
        for x in np.arange(2.3, L - 0.4, 1.44):
            w.tube('-rubber', [(x, H, -0.85), (x, 2.32, -0.85)], 0.004, 4, caps=False)
            with w.push(move(x, 2.1, -0.85)):
                w.lathe('-paint#2c3a36', [(0.0, 0.215), (0.03, 0.215), (0.035, 0.18), (0.07, 0.14), (0.17, 0.02), (0.175, 0.0)], 24)
                w.lathe('-paint#cfcabd', [(0.172, 0.0), (0.166, 0.02), (0.066, 0.138), (0.0, 0.14)], 24)
                w.lathe('-glow#ffd9a0*20', [(0, 0.0), (0.03, 0.012), (0.036, 0.04), (0.02, 0.09), (0.0, 0.1)], 12)
            w.lamp(x, 2.08, -0.85, 0.25, 0.25, (1, 0.72, 0.42), 62, pitch=90, spread=150)


def caddy(w):
    w.lathe('-brushed', [(0, 0), (0.035, 0), (0.035, 0.11), (0.032, 0.11), (0.032, 0.02), (0, 0.02)], 18)
    for k in range(9):
        a = k * 0.7
        w.tube('-wood', [(0.018 * math.cos(a), 0.02, 0.018 * math.sin(a)), (0.028 * math.cos(a), 0.2, 0.028 * math.sin(a))], 0.0028, 4)
    for k, (c, h) in enumerate((('7a1f14', 0.15), ('1a1310', 0.17), ('c9a23a', 0.13))):
        with w.push(move(0.075 + k * 0.055, 0, 0.01 * k)):
            w.lathe(f'-glaze#{c}', [(0, 0), (0.024, 0), (0.024, h * 0.6), (0.011, h * 0.8), (0.011, h)], 14)
            w.lathe('-paint#a83228', [(0.013, h * 0.92), (0.013, h * 1.05), (0, h * 1.06)], 12)


def noren(w, x, y, z, wide, long):
    phase = w.between(0, 6)

    def fall(p, s, t):
        d = 1 - t
        p = p.copy()
        p[:, 2] += np.sin(s * 15 + phase) * 0.02 * (0.2 + d) + np.sin(s * 5 + phase * 2 + d) * 0.03 * d
        return p
    for k in range(2):
        a, b = x + k * wide / 2, x + (k + 1) * wide / 2 - 0.02
        p0, q0, p1, q1 = PRINTS['noren']
        u0, u1 = p0 + (p1 - p0) * k / 2, p0 + (p1 - p0) * (k + 1) / 2
        w.grid('-print', (a, y - long, z), (b, y - long, z), (a, y, z), 12, 10, uv=((u0, q0), (u1, q1)), bend=fall)
        w.grid('-print', (b, y - long, z), (a, y - long, z), (b, y, z), 12, 10, uv=((u1, q0), (u0, q1)), bend=lambda p, s, t: fall(p, 1 - s, t) - (0, 0, 0.003))


def lantern(w):
    """A paper lantern: ribs of bamboo wire push through the paper."""
    k = 26
    prof = []
    for i in range(k * 2 + 1):
        t = i / (k * 2)
        r = 0.105 + 0.075 * math.sin(math.pi * min(1, max(0, t))) ** 0.6
        prof.append((r + (0.004 if i % 2 else 0), t * 0.52))
    paper = Kit()
    paper.lathe('p', prof, 28, 60)
    v, n, uv, f = paper.arrays('p')
    a, b, c, d = PRINTS['lantern']
    ang = np.arctan2(-v[:, 2], v[:, 0]) / (2 * math.pi) % 1
    ang[np.arange(len(v)) % 29 == 28] = 1
    w.add('-lit*3.4', v, n, np.stack([a + (c - a) * ang, b + (d - b) * v[:, 1] / 0.52], 1), f)
    w.lathe('-wood', [(0, -0.03), (0.1, -0.03), (0.105, 0.0), (0.1, 0.01)], 24)
    w.lathe('-wood', [(0.1, 0.51), (0.105, 0.52), (0.1, 0.55), (0, 0.55)], 24)
    w.tube('-rubber', [(0, 0.55, 0), (0, 0.85, -0.02), (0, 0.9, -0.42)], 0.005, 5)
    w.lamp(0, 0.26, 0, 0.2, 0.4, (1, 0.2, 0.07), 7, ball=True)


def kitchen(w: World, L, D, H):
    """Behind the pass: steel tables, burners, pots that boil all night, a hood, shelves to the ceiling."""
    z = -2.0
    w.box('-brushed', 1.9, 0.95, z - 0.75, L - 0.3, 0.99, z, 0.006)
    w.box('-brushed', 1.9, 0.3, z - 0.72, L - 0.3, 0.33, z - 0.03, 0.004)
    for x in np.linspace(1.95, L - 0.35, 6):
        for zz in (z - 0.05, z - 0.7):
            w.tube('-brushed', [(x, 0.15, zz), (x, 0.95, zz)], 0.019, 8)
    pot = [(0, 0), (0.235, 0), (0.24, 0.01), (0.24, 0.4), (0.252, 0.405), (0.252, 0.415), (0.235, 0.415), (0.235, 0.36), (0, 0.36)]
    for x, s in ((2.5, 1.0), (3.15, 1.0), (3.75, 0.8)):
        with w.push(move(x, 1.04, z - 0.36) @ np.diag([s, s, s, 1])):
            w.lathe('-brushed', pot, 32)
            for a in (0, 180):
                with w.push(rot_y(a)):
                    w.tube('-brushed', bend([(0.24, 0.31, -0.06), (0.3, 0.31, -0.06), (0.3, 0.31, 0.06), (0.24, 0.31, 0.06)], 0.02, 3), 0.007, 6)
        for a in range(4):
            c, q = math.cos(a * 1.571), math.sin(a * 1.571)
            w.box('-rubber', x + c * 0.16 - 0.02, 0.99, z - 0.36 + q * 0.16 - 0.02, x + c * 0.16 + 0.02, 1.04, z - 0.36 + q * 0.16 + 0.02)
    # basket ladles hanging from the hood's rail, stacks of bowls
    w.tube('-brushed', [(2.0, 1.95, z + 0.05), (L - 0.4, 1.95, z + 0.05)], 0.01, 6)
    for x in np.arange(2.2, L - 0.5, 0.27):
        l = w.between(0.25, 0.42)
        w.tube('-brushed', [(x, 1.95, z + 0.05), (x, 1.95 - l, z + 0.06)], 0.004, 5)
        if w.chance(0.5):
            with w.push(move(x, 1.95 - l - 0.06, z + 0.06)):
                w.lathe('-brushed', [(0, 0), (0.04, 0.01), (0.055, 0.05), (0.057, 0.07)], 14)
        else:
            w.box('-brushed', x - 0.035, 1.95 - l - 0.11, z + 0.055, x + 0.035, 1.95 - l, z + 0.06, 0.002)
    for x in np.arange(4.4, L - 0.6, 0.27):
        for k in range(int(w.rnd.integers(3, 8))):
            with w.push(move(x, 0.99 + k * 0.032, z - 0.25)):
                w.lathe(f"-glaze#{w.pick('d6d0c2', '22262c', 'b8b2a4')}", [(0, 0.0), (0.045, 0), (0.045, 0.012), (0.075, 0.03), (0.098, 0.075), (0.092, 0.076), (0.07, 0.04), (0, 0.03)], 22)
    # the hood
    y0, y1 = 2.0, 2.75
    a, b = 1.95, L - 0.3
    w.quad('-brushed', (a, y0, z + 0.1), (b, y0, z + 0.1), (b, y1, z - 0.35), (a, y1, z - 0.35))
    w.quad('-brushed', (a, y0, z - 0.9), (a, y0, z + 0.1), (a, y1, z - 0.35), (a, y1, z - 0.9))
    w.quad('-brushed', (b, y0, z + 0.1), (b, y0, z - 0.9), (b, y1, z - 0.9), (b, y1, z - 0.35))
    w.box('-brushed', a, y0 - 0.06, z + 0.09, b, y0 + 0.02, z + 0.12, 0.004)
    w.box('-steel', 4.0, 2.7, z - 0.85, 4.5, H, z - 0.4, 0.005)
    # shelves along the back wall
    for y in (1.35, 1.75, 2.15, 2.55):
        w.box('-wood', 0.4, y, -D + 0.02, L - 0.3, y + 0.025, -D + 0.32, 0.003)
        x = 0.5
        while x < L - 0.5:
            k = w.rnd.random()
            r, h = w.between(0.035, 0.05), w.between(0.18, 0.31)
            c = w.pick('24331f', '3a1d12', '55702f', '9a7a3c', '1d2430', 'b9b2a2', '7a1f14')
            with w.push(move(x, y + 0.025, -D + 0.17)):
                if k < 0.6:
                    w.lathe(f'-glaze#{c}', [(0, 0), (r, 0), (r, h * 0.6), (r * 0.42, h * 0.78), (r * 0.4, h), (0, h)], 14)
                    w.lathe(f"-paint#{w.pick('d9d2be', 'c23a2a', 'e0c26a')}", [(r + 0.0006, h * 0.16), (r + 0.0006, h * 0.5)], 14)
                else:
                    s = w.between(0.06, 0.11)
                    w.box(f"-paint#{w.pick('b8a888', '8a3326', '3d5a52', 'c9b05a')}", -s, 0, -0.09, s, h * 0.8, 0.09, 0.003)
                    r = s
            x += r * 2 + w.between(0.015, 0.08)
    # the menu: wooden strips above, each with a dish on it
    for k in range(11):
        x = 0.7 + k * 0.62
        w.box('-wood', x, 2.72, -D + 0.02, x + 0.2, 3.32, -D + 0.035, 0.003)
        sheet(w, '-print', 'menu', x + 0.012, 2.735, x + 0.188, 3.305, -D + 0.036, (k / 11, 0, (k + 1) / 11, 1))
    # a tall fridge with a lit door at the left end
    w.box('-paint#c9ccca', 0.3, 0.15, -3.6, 1.1, 2.1, -2.95, 0.012)
    sheet(w, '-lit*2.2', 'fridge', 0.36, 0.5, 1.04, 2.0, -2.946)
    w.lamp(0.7, 1.3, -2.9, 0.6, 1.3, (0.75, 0.9, 1), 16)
