"""The turret of the hover tank. Its origin lies on the axis it turns around, at the height of the hull's belly, so it stands at y = 1.1 to 2. An open hatch for the commander at the back right. See hovertank.md. The cannon goes along +z."""
import numpy as np
from armor import bolts, finish, handle, prism, smoke, stencil
from kit import ball, circle, move, rot_x, rot_y, rounded

EYES = [((3.6, 3.6, 4.2), (0.0, 1.5, 0.0), 46), ((-3.4, 3.7, -4.0), (0.0, 1.5, -0.1), 46)]
BEVEL = 0.009
NEAR = 0.10
GLOW = 6.0
SCALE = {'dark': 0.8, 'black': 0.4}
FAR = 0.18
HATCH = (-0.42, -0.60)


def build(w):
    w.lathe('dark', [(0.90, 1.12), (0.96, 1.16), (0.96, 1.22)], 64)
    # two cheeks with a notch between them for the cannon, a flat box behind
    def shell(y0, y1, out, mat='hull'):
        """Outline from above, as (x, z): front point, cheek, flank, bustle."""
        low = np.array([(0.30, 1.38), (1.16, 0.62), (1.30, -0.30), (1.08, -1.42), (0.30, -1.50)]) * out
        up = np.array([(0.30, 0.86), (0.84, 0.34), (0.96, -0.30), (0.84, -1.30), (0.30, -1.36)]) * out
        for s in (1, -1):
            for i in range(4):
                a, b, c, d = low[i], low[i + 1], up[i + 1], up[i]
                q = [(s * a[0], y0, a[1]), (s * b[0], y0, b[1]), (s * c[0], y1, c[1]), (s * d[0], y1, d[1])]
                n = np.cross(np.subtract(q[1], q[0]), np.subtract(q[3], q[0]))
                o = np.mean(q, 0) - (0, 1.5, 0)
                w.quad(mat, *(q if n @ o > 0 else q[::-1]))
            for y, pts, ny in ((y0, low, -1), (y1, up, 1)):
                w.poly(mat, [(s * x, y, z) for x, z in pts] + [(0, y, pts[-1][1]), (0, y, pts[0][1])], (0, ny, 0))
            # the notch's inside
            q = [(s * 0.30, y0, 1.38 * out), (s * 0.30, y1, 0.86 * out), (s * 0.30, y1, 0.30), (s * 0.30, y0, 0.30)]
            n = np.cross(np.subtract(q[1], q[0]), np.subtract(q[3], q[0]))
            w.quad('dark', *(q if n[0] * s < 0 else q[::-1]))
        q = [(-0.30, y0, -1.50 * out), (0.30, y0, -1.50 * out), (0.30, y1, -1.36 * out), (-0.30, y1, -1.36 * out)]
        w.quad(mat, *q[::-1])
    shell(1.20, 1.98, 1.0)
    for s in (1, -1):
        # wedge bricks on the cheeks and the flanks
        for k in range(3):
            t = (k + 0.5) / 3
            a, b = np.array([0.36, 1.28]), np.array([1.10, 0.62])
            c, d = np.array([0.40, 0.92]), np.array([0.84, 0.40])
            lo, hi = a + (b - a) * t, c + (d - c) * t
            p0, p1 = np.array([s * lo[0], 1.30, lo[1]]), np.array([s * hi[0], 1.88, hi[1]])
            along = np.array([s * (b - a)[0], 0, (b - a)[1]])
            along /= np.linalg.norm(along)
            up = (p1 - p0) / np.linalg.norm(p1 - p0)
            n = np.cross(along, up) * s
            n *= np.sign(n[1])
            m = np.eye(4)
            m[:3, 0], m[:3, 1], m[:3, 2] = along, np.cross(n, along), n
            m[:3, 3] = (p0 + p1) / 2
            with w.push(m):
                w.box('deck', -0.145, -0.32, -0.02, 0.145, 0.32, 0.085, 0.022)
                for bx in (-0.10, 0.10):
                    for by in (-0.25, 0.25):
                        with w.push(move(bx, by, 0.085)):
                            w.extrude('steel', circle(0.016, 6), 0, 0.010, 0.002)
        smoke(w, 'dark', (s * 1.18, 1.56, 0.02), s * 62, 4, 30)
        # baskets along the bustle
        for y in (1.30, 1.52, 1.74):
            w.tube('dark', [(s * 1.05, y, -1.00), (s * 1.12, y, -1.72), (s * 0.60, y, -1.86), (0, y, -1.86)], 0.016, 8)
        for x, z in ((1.12, -1.72), (0.60, -1.86), (0.20, -1.86)):
            w.tube('dark', [(s * x, 1.28, z), (s * x, 1.76, z)], 0.016, 8)
    w.box('rubber#2a2c22', -0.95, 1.30, -1.80, -0.10, 1.62, -1.50, 0.07)
    w.tube('rubber#33341f', [(0.14, 1.50, -1.66), (0.98, 1.50, -1.64)], 0.13, 18)
    w.box('paint#3a3a2c', 0.20, 1.24, -1.80, 0.72, 1.36, -1.52, 0.02)
    # the commander's hatch: a ring with blocks of glass, a lid thrown open behind, dark below
    hx, hz = HATCH
    with w.push(move(hx, 1.98, hz)):
        w.lathe('deck', [(0.40, 0), (0.40, 0.085), (0.375, 0.11), (0.315, 0.11), (0.305, 0.095), (0.305, 0.02)], 48)
        w.lathe('black', [(0.306, 0.012), (0, 0.012)], 40)
        for k in range(7):
            with w.push(rot_y(-90 + 40 * k) @ move(0, 0.04, 0.395)):
                w.box('dark', -0.080, -0.03, -0.02, 0.080, 0.07, 0.045, 0.008)
                w.box('glass', -0.062, -0.005, 0.0452, 0.062, 0.052, 0.046)
        with w.push(move(0, 0.10, -0.40) @ rot_x(-82) @ rot_x(90)):
            with w.push(rot_x(-90)):
                w.extrude('deck', circle(0.33, 40, 0, 0.33), 0, 0.05, 0.012)
                w.extrude('rubber#161616', circle(0.27, 40, 0, 0.33), 0.05, 0.075, 0.012)
    # the other side: a closed hatch, a sight that turns, aerials
    with w.push(move(0.45, 1.98, -0.55)):
        w.lathe('deck', [(0.34, 0), (0.34, 0.04), (0.30, 0.065), (0, 0.065)], 44)
        handle(w, (-0.09, 0.062, 0.05), (0.09, 0.062, 0.05), (0, 0.045, 0))
    with w.push(move(0.52, 1.98, 0.16)):
        w.lathe('dark', [(0.15, 0), (0.15, 0.10), (0.13, 0.12), (0, 0.12)], 32)
        with w.push(rot_y(8)):
            w.box('hull', -0.15, 0.12, -0.16, 0.15, 0.42, 0.16, 0.028)
            w.box('black', -0.115, 0.17, 0.16, 0.115, 0.37, 0.163)
            w.box('glass', -0.10, 0.19, 0.163, 0.02, 0.35, 0.166)
            w.box('red', 0.040, 0.23, 0.163, 0.095, 0.30, 0.168)
    for x, h in ((-0.86, 1.3), (0.86, 0.9)):
        w.lathe('dark', [(0, 0)], 6) if False else None
        w.tube('black', [(x, 1.92, -1.18), (x, 2.00, -1.19), (x * 1.02, 2.0 + h, -1.42)], [0.022, 0.016, 0.005], 8)
    for s in (1, -1):
        bolts(w, 'steel', [(s * 0.62, 1.98, z) for z in (-1.10, 0.38)], (0, 1, 0), 0.03, 0.014)
        handle(w, (s * 0.70, 1.975, -1.02), (s * 0.70, 1.975, -0.82), (0, 0.05, 0))


def age(s):
    finish(s, (0.082, 0.088, 0.066), (0.052, 0.057, 0.046), seed=51, size=0.62, chip=0.52, dirt=0.9)
    for sx in (-1, 1):
        stencil(s, '07', (sx * 1.10, 1.60, -0.72), (0, 0, -sx), (0, 1, 0), 0.62, '#d9d3c2', depth=0.3)
