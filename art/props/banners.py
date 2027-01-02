"""Three long cloth banners for the Registry's walls, each on a steel rod from two brackets. 3.9 x 3.1 x 0.12 m. Front at -z, back at 0. See registry.md."""
import numpy as np
import wear as a
import stall as m_
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, move, rot_x, rot_y, rot_z

WIDE, TALL, TOP = 1.12, 2.86, 3.02
EYES = [((-1.9, 1.3, -4.4), (0, 1.5, 0), 46), ((0.9, 1.3, -1.7), (1.3, 1.55, 0), 50), ((-0.2, 2.5, -0.9), (-0.75, 2.85, 0), 46)]
THREE = [
    (1.33, '#27358c', '#f2f2f6', '#aab4ff', '憶', '記憶は街の灯り', ['Memory keeps', 'the lights on']),
    (0.0, '#e4e2dc', '#16181e', '#c8401c', '返', '必ずお返しします', ['Every memory', 'comes back']),
    (-1.33, '#b8401c', '#fbf3ea', '#ffd2b0', '忘', '忘れる前に登記を', ['Register before', 'you forget']),
]


def print_(ground, ink, soft, big, down, english, small):
    def draw(d, w, h):
        from type import write
        d.rectangle((0, 0, w, h), ground)
        # a ring drawn with one stroke of a wide brush, its end running dry
        cx, cy, r = w * 0.5, h * 0.205, w * 0.375
        rng = np.random.default_rng(len(down) * 7 + ord(big) % 97)
        for hair in range(46):
            f = hair / 45 - 0.5; start = 118 + rng.uniform(-5, 5); end = start + 332 - 70 * abs(f) * rng.uniform(0.5, 1.6)
            q = np.radians(np.linspace(start, end, 220)); swell = 0.055 * w * (0.45 + 0.55 * np.sin(np.linspace(0.3, 2.9, 220)))
            p = [(cx + (r + f * 2 * s) * np.cos(t), cy + (r + f * 2 * s) * np.sin(t)) for t, s in zip(q, swell)]
            d.line(p, fill=soft, width=max(2, int(w * 0.0042)))
        write(d, big, w / 2, cy - w * 0.245, int(w * 0.43), ink, weight=800, middle=True)
        n = len(down); px = int(min(w * 0.15, h * 0.40 / n * 0.92)); y = h * 0.405
        for k, c in enumerate(down):
            write(d, c, w * 0.5, y + k * h * 0.40 / n, px, ink, weight=700, middle=True)
        for k, line in enumerate(english):
            write(d, line, w / 2, h * (0.828 + 0.036 * k), int(w * 0.088), soft, weight=700, middle=True)
        d.rectangle((w * 0.10, h * 0.912, w * 0.90, h * 0.9135), fill=ink)
        write(d, small, w / 2, h * 0.924, int(w * 0.052), ink, weight=600, middle=True)
    return draw


def fill(me, w):
    me.prints = []
    for i, (x0, ground, ink, soft, big, down, english) in enumerate(THREE):
        rod, foot = (TOP, -0.062), TOP - TALL
        for s in (-1, 1):
            w.box('steel', x0 + s * 0.50 - 0.02, TOP - 0.06, -0.008, x0 + s * 0.50 + 0.02, TOP + 0.05, 0, 0.003); w.box('steel', x0 + s * 0.50 - 0.005, TOP - 0.020, -0.062, x0 + s * 0.50 + 0.005, TOP - 0.008, -0.006, 0.001)
            for y in (-0.045, 0.036):
                with w.push(move(x0 + s * 0.50, TOP + y, -0.008) @ rot_x(-90)):
                    w.lathe('chrome', [(0.006, 0), (0.005, 0.003), (0, 0.0035)], 12)
        for y, r in ((rod[0], 0.011), (foot + 0.014, 0.010)):
            z = rod[1] if y > 1 else -0.050
            w.tube('bright', [(x0 - WIDE / 2 - 0.05, y, z), (x0 + WIDE / 2 + 0.05, y, z)], r, 14)
            for s in (-1, 1):
                ball(w, 'bright', r * 1.5, (x0 + s * (WIDE / 2 + 0.055), y, z), 12)
        # cloth that has hung for a year: soft folds from the middle down, a hem around each rod
        nx, ny = 40, 90
        u, v = np.linspace(0, 1, nx), np.linspace(0, 1, ny)
        U, V = np.meshgrid(u, v); f = i * 1.9
        belly = np.sin(V * np.pi) ** 0.8
        Z = -0.074 + 0.012 * V + belly * (0.012 * np.sin(U * 9.0 + f + V * 2.2) + 0.007 * np.sin(U * 19 + 2 * f - V * 3)) - 0.010 * belly
        for end, yy, r in ((0, 0, 0.0135), (1, 1, 0.0125)):
            near = np.abs(V - yy) * TALL
            Z -= np.where(near < 0.030, np.sqrt(np.clip(0.030 ** 2 - near ** 2, 0, 1)) * 0.25, 0)
        X = x0 + WIDE * (0.5 - U) * (1 - 0.010 * belly); Y = TOP + 0.013 - V * (TALL + 0.013)
        P = np.stack([X, Y, Z], -1); du, dv = np.gradient(P, axis=1), np.gradient(P, axis=0); N = np.cross(dv, du); N /= np.linalg.norm(N, axis=-1, keepdims=True)
        if N[ny // 2, nx // 2, 2] > 0:
            N = -N
        faces = []
        for b in range(ny - 1):
            for c in range(nx - 1):
                p, q, r, s = b * nx + c, b * nx + c + 1, (b + 1) * nx + c, (b + 1) * nx + c + 1
                faces += [(p, q, r), (q, s, r)]
        t = P.reshape(-1, 3); g = np.cross(t[faces[0][1]] - t[faces[0][0]], t[faces[0][2]] - t[faces[0][0]])
        if g[2] > 0:
            faces = [(p, r, q) for p, q, r in faces]
        w.add('cloth' + ground, t.tolist(), N.reshape(-1, 3).tolist(), np.stack([U * WIDE, V * TALL], -1).reshape(-1, 2).tolist(), faces)
        # stitches along both hems
        for y in (TOP - 0.036, foot + 0.042):
            for x in np.arange(-WIDE / 2 + 0.02, WIDE / 2 - 0.01, 0.034):
                z = float(np.interp(0.5 - x / WIDE, u, Z[np.argmin(np.abs(Y[:, 0] - y))])); w.box('cloth' + soft, x0 + x, y - 0.0012, z - 0.0016, x0 + x + 0.018, y + 0.0012, z + 0.0005, 0)
        me.prints.append((w.at @ move(x0, foot + TALL / 2, -0.07) @ rot_y(180), WIDE, TALL, print_(ground, ink, soft, big, down, english, '記憶登記所 · The Registry')))
        # the cord that keeps the lower rod from swinging
        for s in (-1, 1):
            w.tube('cloth#2a2c32', [(x0 + s * 0.585, foot + 0.014, -0.050), (x0 + s * 0.587, foot - 0.02, -0.02), (x0 + s * 0.585, foot - 0.03, -0.003)], 0.0022, 6)
            with w.push(move(x0 + s * 0.585, foot - 0.03, -0.006) @ rot_x(90)):
                w.lathe('steel', [(0.010, 0), (0.010, 0.004), (0, 0.005)], 14)


class Cloth(Court):
    def age(self, s):
        super().age(s)
        cloth = s.of('cloth')
        for m, wide, tall, draw in self.prints:
            s.stamp(a.label(1500, int(1500 * tall / wide), draw), m[:3, 3], m[:3, 0], m[:3, 1], wide, depth=0.06, rough=0.9, wear=cloth)
        # the weave shows through the print, and eleven years of dust lie along the top
        x, y, _ = s.P.T
        s.color *= 1 - cloth[:, None] * (0.30 * s.noise(0.0016, 740, 2) + 0.16 * s.noise(0.30, 741, 3))[:, None]
        s.lay(cloth * np.clip((y - 2.7) / 0.35, 0, 1) * 0.16 * s.noise(0.05, 742, 3), (0.20, 0.19, 0.18), 0.95)


D = Cloth(fill, 733)
build, age = D.build, D.age
