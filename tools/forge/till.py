"""The six counters in the mall's shops: 3.00 m wide, 0.70 deep, the top at 1.00. Who buys stands at -z, who sells at +z. See art/props/till.md."""
import numpy as np
import stall as m_
from carriage import words
from kit import ball, bend, circle, move, rot_x, rot_y, rot_z, rounded
from mall import SCALE as OTHERS, Hall, print_rows

SCALE = OTHERS | {'leaf': 0.8, 'vinyl': 1.1, 'tile': 0.7, 'foil': 0.9, 'print': 0.9}
BEVEL, NEAR, FAR, GLOW = 0.002, 0.04, 0.20, 2.2
T, W = 1.00, 1.50


class Till(Hall):
    def body(self, w, wood, trim, top='wood#4a3220', stuff=True):
        """A chest with a front, and open shelves for whoever works there."""
        w.box('black', -W + 0.05, 0, -0.28, W - 0.05, 0.09, 0.30)
        w.box(wood, -W, 0.09, -0.31, W, T - 0.045, -0.02, 0.003)
        for x in (-W, -0.52, 0.50, W - 0.022):
            w.box(wood, x, 0.09, -0.02, x + 0.022, T - 0.045, 0.335, 0.002)
        for y in (0.09, 0.50):
            w.box(wood, -W + 0.022, y, -0.02, W - 0.022, y + 0.020, 0.325, 0.002)
        w.box(top, -W - 0.02, T - 0.045, -0.355, W + 0.02, T, 0.350, 0.005)
        w.box(trim, -W - 0.022, T - 0.034, -0.3575, W + 0.022, T - 0.012, -0.354, 0.001)
        if stuff:
            self.behind(w)

    def behind(self, w):
        """Bags, boxes, a bin, last year's papers."""
        r = self.rng
        for x0, x1, y in ((-1.47, -0.54, 0.52), (-0.49, 0.49, 0.52), (0.53, 1.46, 0.52), (-1.47, -0.54, 0.11), (0.53, 1.46, 0.11)):
            x = x0 + 0.03
            while x < x1 - 0.12:
                kind, a = int(r.integers(4)), float(r.uniform(0.10, 0.24))
                if x + a > x1 - 0.01:
                    break
                if kind == 0:
                    for k in range(int(r.integers(5, 16))):
                        w.box('dot#a8845a', x, y + k * 0.008, 0.03, x + a - 0.01, y + k * 0.008 + 0.007, 0.27 + float(r.normal(0, 0.004)), 0.001)
                elif kind == 1:
                    h = float(r.uniform(0.12, 0.30))
                    w.box('dot' + ('#8a6a44', '#c8c0ae', '#3a4a5a', '#6a2a22')[int(r.integers(4))], x, y, 0.04, x + a - 0.01, y + h, 0.28, 0.003); w.box('dot#d8cfae', x + a * 0.4, y + 0.001, 0.0395, x + a * 0.56, y + h + 0.0006, 0.2806)
                elif kind == 2:
                    for k in range(int(a / 0.032)):
                        w.box('dot' + ('#1c3a5a', '#7a1c1c', '#c8b890', '#2a4a34')[int(r.integers(4))], x + k * 0.032, y, 0.06, x + k * 0.032 + 0.028, y + float(r.uniform(0.22, 0.30)), 0.27, 0.002)
                else:
                    a = 0.13
                    with w.push(move(x + 0.06, y, 0.17)):
                        w.lathe('dot' + ('#e0d8c4', '#5a7a6a', '#a89048')[int(r.integers(3))], [(0.052, 0), (0.056, 0.004), (0.056, 0.19), (0.050, 0.196), (0.050, 0.010), (0, 0.010)], 26, crease=40)
                x += a + 0.02
        with w.push(move(0.0, 0.11, 0.16)):
            w.lathe('black', [(0.10, 0), (0.125, 0.30), (0.130, 0.302), (0.122, 0.296), (0.098, 0.008), (0, 0.008)], 32, crease=40)
            for k in range(9):
                ball(w, 'dot' + ('#e8e2d0', '#d8d2c0', '#b8a888')[k % 3], 0.045, (0.06 * np.cos(k * 2.4), 0.21 + 0.012 * (k % 4), 0.06 * np.sin(k * 2.4)), 7, (1, 0.8, 1.1))

    def register(self, w, x, price, tone='#d8d2c0', z=0.03):
        """One with keys in rows. Its back shows the price."""
        with w.push(move(x, T, z)):
            w.box('paint' + tone, -0.20, 0, -0.20, 0.20, 0.100, 0.21, 0.006); w.box('black', -0.185, 0.014, 0.2095, 0.185, 0.088, 0.2105); w.box('paint' + tone, -0.182, 0.017, 0.209, 0.182, 0.085, 0.216, 0.003)
            with w.push(move(0, 0.058, 0.216) @ rot_x(90)):
                w.lathe('bright', [(0.011, 0), (0.011, 0.005), (0, 0.006)], 18, crease=40)
            with w.push(rot_y(-90)):
                w.extrude('paint' + tone, [(-0.17, 0.10), (0.17, 0.10), (0.17, 0.125), (0.02, 0.185), (-0.02, 0.235), (-0.17, 0.235)], -0.19, 0.19, 0.005)
            slope = move(0, 0.1215, 0.168) @ rot_x(21.8)
            with w.push(slope):
                for r in range(4):
                    for c in range(8):
                        tone2 = '#a81a14' if (r, c) == (0, 7) else '#3a6a4a' if c == 7 else '#e8e2d0' if c < 3 else '#8a8c90' if c < 5 else '#3a3d44'
                        w.box('dot' + tone2, -0.165 + c * 0.040, 0.004, -0.030 - r * 0.032, -0.133 + c * 0.040, 0.016, -0.004 - r * 0.032, 0.003)
            # paper that came out and was not torn off
            w.box('black', 0.075, 0.2352, -0.10, 0.145, 0.2375, -0.05)
            def curl(p, s, t):
                q = t * 2.6
                return np.stack([p[:, 0], 0.236 + 0.055 * np.sin(q), -0.075 + 0.055 * (1 - np.cos(q)) * 0.9], 1)
            w.grid('dot#f0ece0', (0.082, 0, 0), (0.138, 0, 0), (0.082, 0, 1), 2, 16, bend=curl); w.twin('dot#f0ece0', 0.0004)
            w.box('black', -0.16, 0.235, -0.13, 0.03, 0.255, -0.09, 0.002)
            w.box('black', -0.175, 0.250, -0.150, 0.045, 0.330, -0.085, 0.006)
            self.sign(w, (-0.065, 0.290, -0.150), 0.19, 0.060, words('#0a0c0a', [(price, 0.16, 0.68, '#8dff9a', 700)]), face='-z', glow=1.0, rough=0.1, mat='plate#0a0c0a')

    def old_register(self, w, x, price, z=0.02):
        """Of brass, with a crank, and a window where the sum jumps up."""
        with w.push(move(x, T, z)):
            w.box('wood#3a2010', -0.24, 0, -0.22, 0.24, 0.110, 0.22, 0.005); w.box('brass', -0.19, 0.020, 0.2195, 0.19, 0.092, 0.2215, 0.0005)
            with w.push(rot_y(-90)):
                side = m_.soft([(-0.19, 0.110), (-0.19, 0.33), (-0.16, 0.42), (-0.07, 0.43), (-0.03, 0.33), (0.07, 0.27), (0.16, 0.20), (0.19, 0.110)], 2)[::-1]
                w.extrude('brass', side, -0.215, 0.215, 0.006)
                for s in (-1, 1):
                    w.extrude('wood#2a1810', side, s * 0.2155 if s > 0 else -0.2235, 0.2235 if s > 0 else -0.2155, 0.002)
            for k in range(3):
                w.box('brass', -0.205, 0.145 + k * 0.05, -0.1955, 0.205, 0.150 + k * 0.05, -0.189, 0.001)
            for k in range(5):
                with w.push(move(-0.15 + k * 0.075, 0.222, -0.190) @ rot_x(-90)):
                    w.lathe('brass', [(0.030, 0), (0.027, 0.006), (0.016, 0.004), (0.010, 0.010), (0, 0.011)], 20, crease=40)
            for r in range(3):
                for c in range(7):
                    y, zz = 0.235 + 0.035 * (2 - r) * 1.0, 0.150 - 0.040 * (2 - r)
                    with w.push(move(-0.165 + c * 0.055, y, zz) @ rot_x(35)):
                        w.lathe('bright', [(0.0035, -0.03), (0.0035, 0.020)], 8); w.lathe('brass', [(0.015, 0.018), (0.016, 0.021), (0.016, 0.026), (0.014, 0.027)], 18, crease=40); w.lathe('dot' + ('#f0ead8' if c < 5 else '#a81a14'), [(0.014, 0.0265), (0, 0.0265)], 18)
            w.box('brass', -0.20, 0.425, -0.165, 0.20, 0.535, -0.085, 0.010); w.box('black', -0.175, 0.440, -0.1665, 0.175, 0.520, -0.1640)
            for k, c in enumerate(price):
                self.sign(w, (0.125 - k * 0.083, 0.480, -0.1665), 0.064, 0.072, words('#f0ead8', [(c, 0.06, 0.84, '#16171a', 800)]), face='-z', rough=0.3, mat='plate#f0ead8')
            for s in (-1, 1):
                ball(w, 'brass', 0.014, (s * 0.185, 0.548, -0.125), 14)
            w.tube('bright', bend([(-0.222, 0.27, 0.05), (-0.262, 0.27, 0.05), (-0.262, 0.16, 0.12)], 0.015, 4), 0.007, 10)
            with w.push(move(-0.262, 0.16, 0.12) @ rot_z(90)):
                w.lathe('wood#1a100a', [(0.009, -0.01), (0.015, 0.01), (0.013, 0.055), (0, 0.060)], 18, crease=50)

    def coins(self, w, x, z, tone='#16302a'):
        """The little tray in which money changes hands."""
        with w.push(move(x, T, z)):
            m_.tray(w, 'lacquer' + tone, -0.10, 0.10, -0.075, 0.075, high=0.016, thick=0.005)
            w.box('rubber#101112', -0.092, 0.006, -0.067, 0.092, 0.009, 0.067)
            for k in range(6):
                with w.push(move(float(self.rng.uniform(-0.07, 0.07)), 0.009 + 0.0004 * k, float(self.rng.uniform(-0.05, 0.05)))):
                    w.lathe(('bright', 'brass', 'brass')[k % 3], [(0.0125, 0), (0.0125, 0.0018), (0.0105, 0.0016), (0, 0.0016)], 22, crease=40)

    def reader(self, w, x, z):
        with w.push(move(x, T, z) @ rot_x(18)):
            w.box('black', -0.045, 0.0, -0.085, 0.045, 0.035, 0.085, 0.008)
            self.flat(w, (0, 0.035, -0.030), 0.070, 0.085, words('#0c1a24', [('触れる', 0.16, 0.26, '#7fd0ff', 800), ('Touch to pay', 0.52, 0.13, '#7fd0ff', 700)]), glow=0.8, mat='plate#0c1a24')
            for r in range(4):
                for c in range(3):
                    w.box('dot#c8c6c0', -0.030 + c * 0.021, 0.0345, 0.026 + r * 0.014, -0.012 + c * 0.021, 0.038, 0.036 + r * 0.014, 0.001)

    def bell(self, w, x, z):
        with w.push(move(x, T, z)):
            w.lathe('black', [(0.046, 0), (0.046, 0.010), (0, 0.010)], 28, crease=40); w.lathe('brass', m_.soft([(0.042, 0.013), (0.040, 0.030), (0.022, 0.046), (0, 0.048)], 2), 32, crease=60); w.lathe('bright', [(0.005, 0.046), (0.005, 0.056), (0, 0.058)], 12, crease=40)

    def flat(self, w, at, wide, tall, draw, turn=180, glow=0.0, rough=0.6, mat='plate#e8e2d0', thick=0.0012):
        """A print that lies there and is read from above. With 180 it is read by those who buy."""
        with w.push(move(*at) @ rot_y(turn)):
            w.box(mat, -wide / 2, 0, -tall / 2, wide / 2, thick, tall / 2, 0.0003)
            self.signs.append((w.at @ move(0, thick, 0) @ rot_x(-90), wide, tall, draw, glow, rough, mat.split('#')[0]))

    def stand(self, w, x, z, draw, wide=0.21, tall=0.28, lean=12, mat='plate#e8e2d0', turn=0):
        """A card in a foot of clear plastic."""
        with w.push(move(x, T, z) @ rot_y(turn)):
            w.box('bright', -wide / 2, 0, -0.03, wide / 2, 0.006, 0.05, 0.002)
            with w.push(rot_x(lean)):
                self.sign(w, (0, tall / 2 + 0.006, 0), wide, tall, draw, face='-z', mat=mat, thick=0.003)

    def tape(self, w, at, r, tone, turn=0, wide=0.02, stand=True):
        """A roll of something."""
        with w.push(move(*at) @ rot_y(turn) @ (rot_x(90) if stand else np.eye(4))):
            w.lathe(tone, [(r * 0.55, 0), (r, 0), (r, wide), (r * 0.55, wide), (r * 0.55, 0)], 30, crease=30)

    def age(self, s):
        from wear import step
        import wear as a
        super().age(s)
        t, seed = a.tints(s), self.seed + 700
        x, y, z = s.P.T
        q = s.of('vinyl')
        r = np.hypot(x - self.disc[0], z - self.disc[1]) if getattr(self, 'disc', None) else x
        s.lay(q, np.array([0.012, 0.012, 0.013]) * (0.9 + 0.5 * step(0.2, 0.8, np.sin(r * 2 * np.pi / 0.0045) * 0.5 + 0.5))[:, None], 0.28)
        s.lay(s.of('foil'), np.array([0.62, 0.63, 0.65]) * (0.7 + 0.4 * s.noise(0.02, seed, 3))[:, None], 0.24, 1.0)
        s.high += s.of('foil') * (s.noise(0.014, seed + 1, 3) - 0.5) * 0.004
        s.lay(s.of('glaze'), t * (0.92 + 0.1 * s.noise(0.05, seed + 5))[:, None], 0.10)
        # food of wax shines a little everywhere, also where food would not
        s.lay(s.of('wax'), t * (0.80 + 0.35 * s.noise(0.006, seed + 6))[:, None], 0.24)
        s.lay(s.of('tile'), t * (0.85 + 0.2 * s.noise(0.06, seed + 2))[:, None], 0.16)
        # where elbows lie, every day, the top is pale and smooth
        up = s.of('wood') * step(T - 0.004, T - 0.001, y) * step(T + 0.004, T + 0.001, y)
        s.lay(up * np.exp(-((z + 0.22) / 0.12) ** 2) * step(0.35, 0.75, s.noise(0.25, seed + 3)) * 0.30, t * 1.5 + 0.02, 0.35)
        ring = up * step(0.70, 0.85, s.noise(0.05, seed + 4, 2))
        s.lay(ring * 0.35, t * 0.5, 0.4)


def price(big, small, ground='#e4dccb', ink='#16171a', hot=None):
    return words(ground, [(big, 0.14, 0.44, hot or ink, 800), (small, 0.64, 0.24, ink, 700)])
