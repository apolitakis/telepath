"""A police gunship, 8.4 m long, on two large and two small fans. The left door is open, for a gunner who stands in it. See gunship.md. Front toward +z, its belly at y = 0."""
import numpy as np
from armor import bolts, fan, finish, handle, loft, pad, prism, stencil
from kit import ball, circle, move, rot_x, rot_y, rot_z, rounded

EYES = [((8.6, 3.0, 8.6), (0.0, 1.1, -0.2), 46), ((-8.4, -2.4, -7.2), (0.0, 1.1, -0.4), 46), ((4.6, 2.0, 1.6), (0.6, 1.2, 0.1), 40)]
BEVEL = 0.009
NEAR = 0.12
GLOW = 5.0
SCALE = {'duct': 0.5, 'steel': 0.45, 'dark': 0.7, 'black': 0.4, 'inside': 0.7}
FAR = 0.16


def build(w):
    def ring(half, low, belt, top, roof):
        return [(half * 0.45, low), (half * 0.90, low + (belt - low) * 0.38), (half, belt), (half * 0.96, belt + (top - belt) * 0.35), (roof, top - 0.07), (roof * 0.80, top)]
    # nose and cockpit
    loft(w, 'hull', [
        (4.20, ring(0.30, 0.72, 0.92, 1.06, 0.20)),
        (3.95, ring(0.50, 0.46, 0.86, 1.12, 0.36)),
        (3.30, ring(0.78, 0.22, 0.88, 1.30, 0.54)),
        (2.30, ring(1.04, 0.08, 0.98, 2.02, 0.70)),
        (1.10, ring(1.14, 0.02, 1.04, 2.24, 0.82)),
    ])
    # behind the cabin it runs out into a tail
    loft(w, 'hull', [
        (-0.80, ring(1.14, 0.02, 1.04, 2.24, 0.82)),
        (-1.90, ring(1.06, 0.14, 1.10, 2.16, 0.74)),
        (-2.90, ring(0.66, 0.62, 1.26, 1.88, 0.46)),
        (-4.10, ring(0.30, 1.02, 1.36, 1.70, 0.20)),
    ])
    # the cabin in the middle: floor, roof, and only the right wall
    prism(w, 'hull', [(-0.81, 0.02), (1.11, 0.02), (1.11, 0.40), (-0.81, 0.40)], -1.13, 1.16, 0.02)
    prism(w, 'hull', [(-0.81, 2.06), (1.11, 2.06), (1.11, 2.24), (-0.81, 2.24)], -0.86, 0.92, 0.03)
    w.quad('hull', (-1.14, 0.40, -0.81), (-1.14, 0.40, 1.11), (-1.14, 1.04, 1.11), (-1.14, 1.04, -0.81))
    w.quad('hull', (-1.14, 1.04, -0.81), (-1.14, 1.04, 1.11), (-0.84, 2.14, 1.11), (-0.84, 2.14, -0.81))
    w.quad('inside', (-1.10, 0.40, 1.10), (-1.10, 0.40, -0.80), (-0.82, 2.06, -0.80), (-0.82, 2.06, 1.10))
    w.quad('inside', (-1.12, 0.405, 1.10), (1.14, 0.405, 1.10), (1.14, 0.405, -0.80), (-1.12, 0.405, -0.80))
    w.quad('inside', (-0.86, 2.055, -0.80), (0.9, 2.055, -0.80), (0.9, 2.055, 1.10), (-0.86, 2.055, 1.10))
    for z, way in ((1.095, -1), (-0.795, 1)):
        p = [(-1.10, 0.41, z), (1.13, 0.41, z), (1.12, 1.04, z), (0.84, 2.05, z), (-0.84, 2.05, z), (-1.12, 1.04, z)]
        w.poly('inside', p, (0, 0, way))
    # what hangs in there: seats, a net, boxes, a red lamp for the eyes at night
    for z in (-0.52, 0.02, 0.56):
        w.box('rubber#1a1d1c', -0.96, 0.82, z - 0.21, -0.52, 0.90, z + 0.21, 0.02)
        w.box('rubber#1a1d1c', -0.92, 0.92, z - 0.21, -0.84, 1.46, z + 0.21, 0.02)
        for k in (-0.1, 0.1):
            w.beam('rubber#6a4a14', (-0.82, 1.46, z + k), (-0.60, 0.91, z + k), 0.045, 0.006)
    w.box('paint#3a4032', -0.30, 0.41, -0.76, 0.22, 0.72, -0.40, 0.012)
    w.box('paint#3a4032', -0.24, 0.72, -0.74, 0.12, 0.90, -0.46, 0.012)
    w.box('red', -0.40, 2.035, -0.30, 0.20, 2.052, 0.60, 0.004)
    w.tube('dark', [(0.72, 2.02, -0.74), (0.72, 2.02, 1.04)], 0.02, 10)
    # the frame around the door and a step
    for z in (-0.80, 1.10):
        w.beam('dark', (1.15, 0.40, z), (1.165, 1.06, z), 0.05, 0.06, 0.01)
        w.beam('dark', (1.165, 1.06, z), (0.90, 2.10, z), 0.05, 0.06, 0.01)
    w.box('steel', 0.98, 0.40, -0.78, 1.20, 0.425, 1.08, 0.006)
    w.box('dark', 1.14, 0.06, -0.50, 1.44, 0.10, 0.70, 0.014)
    for z in (-0.4, 0.1, 0.6):
        w.beam('dark', (1.08, 0.24, z), (1.40, 0.09, z), 0.05, 0.03, 0.008)
    # cockpit glass: four panes that follow the folds, in frames
    def pane(pts, lift=0.016):
        p = np.array(pts, float)
        n = np.cross(p[1] - p[0], p[-1] - p[0])
        n /= np.linalg.norm(n)
        mid = p.mean(0)
        big = mid + (p - mid) * 1.07 + n * lift * 0.5
        w.poly('dark', big, n)
        for i in range(len(p)):
            j = (i + 1) % len(p)
            w.quad('dark', big[i], big[j], p[j] + n * lift, p[i] + n * lift)
        w.poly('glass', p + n * lift, n)
    a, b = ring(0.78, 0.22, 0.88, 1.30, 0.54), ring(1.04, 0.08, 0.98, 2.02, 0.70)
    at = lambda r, i, z: np.array([r[i][0], r[i][1], z])
    def between(p, q, t):
        return p + (q - p) * t
    for s in (1, -1):
        m = np.array([s, 1, 1])
        # top: from the nose up to the roof, left and right of a post
        lo, hi = at(a, 5, 3.30), at(b, 5, 2.30)
        q = [between(lo, hi, 0.06) * (0.06, 1, 1), between(lo, hi, 0.06), between(lo, hi, 0.94), between(lo, hi, 0.94) * (0.06, 1, 1)]
        q = [v * m for v in q]
        pane(q if s > 0 else q[::-1])
        # flank
        p0, p1, p2, p3 = at(a, 3, 3.30), at(b, 3, 2.30), at(b, 4, 2.30), at(a, 4, 3.30)
        mid = (p0 + p1 + p2 + p3) / 4
        q = [(mid + (v - mid) * 0.84) * m for v in (p0, p1, p2)] + [(mid + (p3 - mid) * 0.84) * m]
        # two flat halves, as the skin folds
        pane([q[0], q[1], q[2]] if s > 0 else [q[2], q[1], q[0]])
        pane([q[0], q[2], q[3]] if s > 0 else [q[3], q[2], q[0]])
    # wings with the fans
    for s in (1, -1):
        prism(w, 'deck', [(-1.50, 1.30), (-2.70, 1.30), (-2.55, 1.56), (-1.62, 1.56)], s * 0.70, s * 1.40, 0.03)
        fan(w, s * 2.36, 1.42, -2.06, 1.00, 0.46, 0.13, 20, 'deck')
        prism(w, 'deck', [(2.10, 0.74), (2.90, 0.74), (2.78, 0.96), (2.20, 0.96)], s * 0.86, s * 1.10, 0.025)
        fan(w, s * 1.55, 0.85, 2.52, 0.55, 0.34, 0.09, 14, 'deck')
        w.box('red' if s > 0 else 'blue', *sorted((s * 3.49, s * 3.52))[:1], 1.38, -2.20, sorted((s * 3.49, s * 3.52))[1], 1.46, -1.92, 0.004)
        # skids
        w.tube('dark', [(s * 0.95, -0.28, 2.3), (s * 0.95, -0.40, 1.95), (s * 0.95, -0.40, -1.5), (s * 0.95, -0.32, -1.8)], 0.05, 12)
        for z in (1.3, -1.0):
            w.beam('dark', (s * 0.62, 0.10, z), (s * 0.95, -0.39, z), 0.09, 0.06, 0.012)
        # tail planes, leaning out
        with w.push(move(s * 0.22, 1.62, -3.72) @ rot_z(-s * 28)):
            prism(w, 'deck', [(0.45, 0), (-0.42, 0), (-0.62, 0.95), (-0.18, 0.95)], -0.028, 0.028, 0.012)
            w.box('red', -0.02, 0.95, -0.60, 0.02, 0.975, -0.22, 0.004)
        # intakes over the cabin
        prism(w, 'deck', [(0.55, 2.20), (-1.55, 2.12), (-1.55, 2.40), (-0.10, 2.52), (0.55, 2.46)], s * 0.16, s * 0.62, 0.03)
        w.box('black', *sorted((s * 0.21, s * 0.57))[:1], 2.25, 0.545, sorted((s * 0.21, s * 0.57))[1], 2.43, 0.556)
        for k in range(5):
            w.box('dark', *sorted((s * 0.21, s * 0.57))[:1], 2.265 + k * 0.034, 0.55, sorted((s * 0.21, s * 0.57))[1], 2.277 + k * 0.034, 0.566, 0.002)
        with w.push(move(s * 0.39, 2.25, -1.56) @ rot_x(-90)):
            w.lathe('duct', [(0.11, 0.0), (0.13, 0.0), (0.145, 0.12), (0.125, 0.12), (0.10, -0.02)], 26)
            w.lathe('burn', [(0.10, 0.01), (0, 0.01)], 26)
    # chin: the lamp's gimbal, and eyes
    with w.push(move(0, 0.28, 3.28)):
        w.lathe('dark', [(0.0, -0.20), (0.14, -0.18), (0.19, -0.05), (0.19, 0.12), (0.0, 0.14)], 28)
        with w.push(rot_x(118)):
            w.lathe('steel', [(0.12, 0.10), (0.155, 0.10), (0.155, 0.27), (0.14, 0.27), (0.13, 0.22)], 30)
            w.lathe('white', [(0.132, 0.235), (0, 0.235)], 30)
    with w.push(move(0, 0.94, 4.19)):
        w.extrude('dark', rounded(0.40, 0.16, 0.03, 4), -0.02, 0.05, 0.008)
        for k in (-0.11, 0.0, 0.11):
            w.extrude('glass' if k else 'red', circle(0.040, 18, k), 0.05, 0.056)
    w.tube('dark', [(0.16, 1.02, 4.1), (0.16, 1.02, 4.72)], 0.012, 8)
    # roof: a dome, aerials
    ball(w, 'dark', 0.20, (0, 2.27, 0.84), 20, (1, 0.55, 1))
    w.tube('black', [(0, 2.20, -1.6), (0, 2.72, -1.9)], 0.009, 6)
    for z in (1.5, -1.4):
        pad(w, 0, 0.03 if z > 0 else 0.10, z, 0.34, 0.42)
    for s in (1, -1):
        bolts(w, 'steel', [(s * 1.145, 0.30, z) for z in np.linspace(-0.7, 1.0, 9)], (s, 0, 0), 0.014)


def age(s):
    x, y, z = s.P.T
    finish(s, (0.050, 0.058, 0.068), (0.40, 0.39, 0.37), seed=23, size=0.72, chip=0.36)
    for sx in (-1, 1):
        stencil(s, 'POLICE', (sx * 0.90, 1.14, -2.28), (0, 0, -sx), (0, 1, 0), 1.10, '#dedace', depth=0.4)
        stencil(s, '09', (sx * 1.03, 0.66, 1.72), (0, 0, -sx), (0, 1, 0), 0.60, '#dedace', depth=0.2)
    stencil(s, 'POLICE', (0, 0.05, 0.15), (-1, 0, 0), (0, 0, 1), 1.5, '#dedace', depth=0.15)
