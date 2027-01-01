"""A police flyer for a squad, 5.8 m long: an armored van on four fans. See patrol.md. Front toward +z, its floor at y = 0."""
import numpy as np
from armor import bolts, fan, finish, handle, loft, pad, prism, stencil, stripes
from kit import circle, move, rot_x, rot_y, rounded

EYES = [((6.2, 3.0, 7.6), (0.0, 0.75, 0.1), 44), ((-6.4, 2.6, -6.6), (0.0, 0.75, -0.2), 44)]
BEVEL = 0.008
NEAR = 0.10
GLOW = 5.0
SCALE = {'duct': 0.6, 'steel': 0.5, 'dark': 0.7, 'black': 0.4}
FAR = 0.16


def build(w):
    # the cabin: low wedge nose, tall box, cut tail
    def ring(half, low, belt, top, roof):
        return [(half * 0.62, low), (half * 0.95, low + 0.16), (half, low + 0.34), (half, belt), (roof, top - 0.05), (roof * 0.86, top)]
    loft(w, 'hull', [
        (2.88, ring(0.66, 0.34, 0.62, 0.74, 0.60)),
        (2.62, ring(0.86, 0.20, 0.72, 0.90, 0.76)),
        (1.72, ring(1.00, 0.10, 0.98, 1.16, 0.88)),
        (0.86, ring(1.04, 0.10, 1.06, 1.70, 0.80)),
        (-1.90, ring(1.04, 0.10, 1.06, 1.70, 0.80)),
        (-2.55, ring(0.98, 0.26, 1.02, 1.48, 0.74)),
        (-2.86, ring(0.84, 0.46, 0.94, 1.18, 0.64)),
    ])
    # windscreen and side windows, each its own pane in a frame
    def pane(a, b, c, d, lift=0.014):
        p = np.array([a, b, c, d], float)
        n = np.cross(p[1] - p[0], p[3] - p[0])
        n /= np.linalg.norm(n)
        mid = p.mean(0)
        w.quad('dark', *(mid + (p - mid) * 1.06 + n * lift * 0.6))
        for i in range(4):
            e = [mid + (q - mid) * k + n * h for k, h in ((1.06, lift * 0.6), (1.0, lift)) for q in (p[i], p[(i + 1) % 4])]
            w.quad('dark', e[0], e[1], e[3], e[2])
        w.quad('glass', *(p + n * lift))
    pane((-0.80, 1.19, 1.69), (0.80, 1.19, 1.69), (0.69, 1.64, 0.97), (-0.69, 1.64, 0.97))
    for s in (1, -1):
        def sides(z0, z1, lo=1.10, hi=1.58):
            f = lambda y: 1.04 - (y - 1.06) / 0.59 * 0.24
            a = [(s * f(lo), lo, z0), (s * f(lo), lo, z1), (s * f(hi), hi, z1 - 0.06), (s * f(hi), hi, z0 + 0.03)]
            pane(*(a if s < 0 else [a[1], a[0], a[3], a[2]]))
        sides(0.16, 0.80)
        sides(-0.74, 0.04)
        # the sliding door: a plate that stands proud, its rail, its handle, a step under it
        x = 1.04
        prism(w, 'hull', [(-0.86, 0.30), (0.12, 0.30), (0.12, 1.04), (-0.86, 1.04)], s * (x - 0.01), s * (x + 0.035), 0.01)
        w.box('dark', *sorted((s * x, s * (x + 0.05)))[:1], 1.05, -2.0, sorted((s * x, s * (x + 0.05)))[1], 1.085, 0.14, 0.008)
        handle(w, (s * (x + 0.03), 0.60, -0.02), (s * (x + 0.03), 0.84, -0.02), (s * 0.05, 0, 0))
        w.box('dark', *sorted((s * 0.80, s * 1.20))[:1], 0.10, -0.85, sorted((s * 0.80, s * 1.20))[1], 0.135, 0.12, 0.012)
        for z in (-0.75, -0.36, 0.02):
            w.beam('dark', (s * 0.86, 0.22, z), (s * 1.15, 0.12, z), 0.04, 0.03, 0.006)
        # arms with the fans in their ends
        for z, r in ((1.72, 0.47), (-1.86, 0.55)):
            prism(w, 'deck', [(z - 0.34, 0.46), (z + 0.34, 0.46), (z + 0.24, 0.74), (z - 0.24, 0.74)], s * 0.90, s * 1.12, 0.02)
            fan(w, s * (1.12 + r * 0.82), 0.60, z, r, 0.32, 0.085, skin='deck')
            w.box('amber' if z > 0 else 'red', *sorted((s * (1.12 + r * 1.82 + 0.088), s * (1.12 + r * 1.82 + 0.108)))[:1], 0.57, z - 0.10, sorted((s * (1.12 + r * 1.82 + 0.088), s * (1.12 + r * 1.82 + 0.108)))[1], 0.62, z + 0.10, 0.004)
        # lamps in the nose
        with w.push(move(s * 0.50, 0.57, 2.868) @ rot_x(6)):
            w.extrude('dark', rounded(0.34, 0.15, 0.02, 4), -0.05, 0.03, 0.006)
            for k in (-0.075, 0.075):
                w.extrude('white', rounded(0.13, 0.10, 0.02, 4, k), 0.03, 0.034)
        # tail lamps, skids
        w.box('red', *sorted((s * 0.50, s * 0.78))[:1], 0.84, -2.90, sorted((s * 0.50, s * 0.78))[1], 0.90, -2.84, 0.004)
        w.tube('dark', [(s * 0.72, -0.20, 1.9), (s * 0.72, -0.30, 1.6), (s * 0.72, -0.30, -1.7), (s * 0.72, -0.24, -1.95)], 0.045, 12)
        for z in (1.25, -1.35):
            w.beam('dark', (s * 0.56, 0.12, z), (s * 0.72, -0.29, z), 0.07, 0.05, 0.01)
        # ram bars
        w.tube('dark', [(s * 0.30, 0.24, 2.80), (s * 0.30, 0.30, 3.02), (s * 0.30, 0.74, 2.98), (s * 0.30, 0.86, 2.72)], 0.028, 12)
    for y, z in ((0.34, 3.02), (0.68, 2.99)):
        w.tube('dark', [(-0.74, y, z - 0.16), (-0.60, y, z), (0.60, y, z), (0.74, y, z - 0.16)], 0.028, 12)
    pad(w, 0, 0.09, 0.9, 0.42, 0.55)
    pad(w, 0, 0.09, -1.0, 0.42, 0.65)
    # the roof: a bar of lights, hatch, aerials, a cooler
    w.box('dark', -0.70, 1.70, 0.32, 0.70, 1.745, 0.60, 0.012)
    for k in range(8):
        x = -0.60 + k * 0.1714
        w.box('red' if k < 3 else 'blue' if k > 4 else 'white', x - 0.072, 1.745, 0.345, x + 0.072, 1.845, 0.575, 0.016)
    w.box('dark', -0.38, 1.69, -0.72, 0.38, 1.74, -0.02, 0.014)
    handle(w, (-0.14, 1.735, -0.10), (0.14, 1.735, -0.10), (0, 0.045, 0))
    w.box('deck', -0.48, 1.66, -1.82, 0.48, 1.80, -0.98, 0.03)
    for k in range(9):
        w.box('black', -0.40, 1.798, -1.74 + k * 0.085, 0.40, 1.803, -1.70 + k * 0.085)
    for x, h in ((-0.62, 0.62), (0.62, 0.40)):
        w.tube('black', [(x, 1.66, -1.5), (x, 1.70 + h, -1.62)], 0.007, 6)
        w.lathe('dark', [(0, 0)], 6) if False else None
    # back doors
    for s in (1, -1):
        w.box('hull', *sorted((s * 0.02, s * 0.60))[:1], 0.56, -2.90, sorted((s * 0.02, s * 0.60))[1], 0.82, -2.855, 0.008)
        handle(w, (s * 0.10, 0.62, -2.90), (s * 0.10, 0.76, -2.90), (0, 0, -0.04))
    bolts(w, 'steel', [(x, 0.47, 2.89) for x in np.linspace(-0.22, 0.22, 5)], (0, 0, 1))


def age(s):
    x, y, z = s.P.T
    finish(s, (0.46, 0.455, 0.44), (0.040, 0.046, 0.054), seed=11, size=0.66, chip=0.34)
    side = s.of('hull') * (np.abs(s.G[:, 0]) > 0.8)
    from wear import step
    lower = s.of('hull') * step(0.47, 0.465, y)
    s.lay(lower, (0.040, 0.046, 0.054), 0.45)
    stripes(s, side, z, y, 0.47, 0.67)
    for sx in (-1, 1):
        stencil(s, 'POLICE', (sx * 1.045, 0.86, -1.42), (0, 0, -sx), (0, 1, 0), 0.92, '#14181d')
        stencil(s, '27', (sx * 1.08, 0.86, -0.42), (0, 0, -sx), (0, 1, 0), 0.34, '#14181d')
    stencil(s, 'POLICE', (0, 1.03, 2.16), (1, 0, 0), (0, 0.95, -0.3), 0.90, '#14181d', depth=0.2)
    stencil(s, '27', (0, 1.803, -1.4), (1, 0, 0), (0, 0, -1), 0.5, '#e8e4d8', depth=0.05)
