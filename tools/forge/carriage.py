"""Parts of a metro car. Along x runs the car, y = 0 is its floor, and a wall's middle is at z = 0: outside is +z, inside -z. See art/props/train.md."""
import numpy as np
import keep as k_
import stall as m_
from kit import ball, bend, move, rot_x, rot_y, rot_z, rounded
from post import SCALE as OTHERS, Post

SCALE = OTHERS | {'inox': 0.62, 'liner': 0.62, 'paint': 0.8, 'plush': 0.85, 'pipe': 0.5, 'plate': 1.7, 'dot': 1.3, 'skirt': 0.45, 'perf': 0.5, 'mask': 0.9, 'cloth': 0.7, 'lens': 0.9, 'fold': 0.35, 'rubber': 0.5, 'black': 0.3, 'straw': 0.8}
HIGH, LOW, SILL, LINTEL = 2.50, -0.35, 0.90, 1.85
ORANGE, CREAM = '#b04a14', '#c8bfa8'


class Car(Post):
    def __init__(self, fill, seed):
        super().__init__(fill, seed)
        self.signs = []

    def build(self, w):
        for q in (self.screens, self.forms, self.jars, self.lamps, self.notes, self.keys, self.lights, self.signs, m_.CARDS):
            q.clear()
        self.rng = np.random.default_rng(self.seed)
        k_.COUNT[0] = self.seed
        self.fill(self, w)

    def sign(self, w, at, wide, tall, draw, glow=0.0, rough=0.35, face='+z', mat='plate#d8d4c8', thick=0.0016, disc=False):
        """A printed thing flat on something. at: its middle. face: where it looks."""
        turn = {'+z': np.eye(4), '-z': rot_y(180), '+x': rot_y(90), '-x': rot_y(-90), '-y': rot_x(90)}[face]
        with w.push(move(*at) @ turn):
            if disc:
                with w.push(rot_x(90)):
                    w.lathe(mat, [(wide / 2, 0), (wide / 2, thick), (0, thick)], 56, crease=40)
            else:
                w.box(mat, -wide / 2, -tall / 2, 0, wide / 2, tall / 2, thick, min(thick * 0.3, 0.001))
            self.signs.append((w.at @ move(0, 0, thick), wide, tall, draw, glow, rough, mat.split('#')[0]))

    def hole(self, w, mat, x0, x1, y0, y1, z0, z1, a0, a1, b0=SILL, b1=LINTEL, bevel=0.001):
        """A plate with a window in it, from four pieces."""
        w.box(mat, x0, y0, z0, x1, b0, z1, bevel); w.box(mat, x0, b1, z0, x1, y1, z1, bevel)
        w.box(mat, x0, b0, z0, a0, b1, z1, bevel); w.box(mat, a1, b0, z0, x1, b1, z1, bevel)

    def gasket(self, w, a0, a1, z, b0=SILL, b1=LINTEL, r=0.013, mat='rubber#101112', round_=0.035):
        p = rounded(a1 - a0, b1 - b0, round_, 5, (a0 + a1) / 2, (b0 + b1) / 2)
        w.tube(mat, [(x, y, z) for x, y in p], r, 8, closed=True)

    def domes(self, w, points, r=0.0045, mat='inox', axis='z'):
        for p in points:
            with w.push(move(*p) @ (rot_x(90) if axis == 'z' else rot_x(-90) if axis == '-z' else np.eye(4))):
                w.lathe(mat, [(r, 0), (r * 0.8, r * 0.35), (0, r * 0.5)], 10, crease=60)

    def outside(self, w, long, glass, number='2', shows=True):
        """The steel skin of one piece of the side."""
        a, g = long / 2, glass / 2
        self.hole(w, 'inox', -a, a, 0.0, 2.30, 0.0, 0.060, -g, g)
        # the roof's round edge
        t = np.linspace(0, np.pi / 2, 9)
        edge = [(0.0, 2.30), (0.060, 2.30)] + [(-0.10 + 0.16 * np.cos(q), 2.44 + 0.18 * np.sin(q)) for q in t] + [(-0.10, 2.56)]
        with w.push(rot_y(-90)):
            # x of the outline becomes z
            w.extrude('inox', [(x, y) for x, y in edge], -a, a)
        self.gasket(w, -g, g, 0.058)
        w.box('bright', -g - 0.03, SILL - 0.030, 0.058, g + 0.03, SILL - 0.018, 0.070, 0.003)
        # beads that keep the thin steel stiff
        for k in range(7):
            w.tube('inox', [(-a + 0.02, 0.055 + k * 0.062, 0.0575), (a - 0.02, 0.055 + k * 0.062, 0.0575)], 0.0085, 8)
        for y in (1.96, 2.02) if not shows else ():
            w.tube('inox', [(-a + 0.02, y, 0.0575), (a - 0.02, y, 0.0575)], 0.0085, 8)
        w.box('paint' + ORANGE, -a, 0.520, 0.0595, a, 0.660, 0.0615); w.box('paint' + CREAM, -a, 0.690, 0.0595, a, 0.712, 0.0615)
        w.box('paint' + ORANGE, -a, 2.235, 0.0595, a, 2.275, 0.0615)
        for s in (-1, 1):
            w.box('black', s * (a - 0.0015) - 0.0015, 0.0, 0.0585, s * (a - 0.0015) + 0.0015, 2.30, 0.0606)
            self.domes(w, [(s * (a - 0.018), 0.03 + k * 0.095, 0.060) for k in range(24)], 0.004)
        self.domes(w, [(x, 2.205, 0.060) for x in np.arange(-a + 0.08, a - 0.05, 0.12)], 0.004)
        # under the floor: a skirt with hatches
        w.box('skirt', -a, LOW, 0.0, a, -0.012, 0.045, 0.004)
        w.box('black', -a, -0.012, 0.0, a, 0.0, 0.030)
        n = int(long / 0.85)
        for k in range(n):
            x0, x1 = -a + k * long / n + 0.02, -a + (k + 1) * long / n - 0.02
            w.box('skirt', x0, LOW + 0.03, 0.044, x1, -0.045, 0.052, 0.003)
            if k % 2:
                for q in range(9):
                    w.box('black', x0 + 0.06, LOW + 0.055 + q * 0.024, 0.0515, x1 - 0.06, LOW + 0.064 + q * 0.024, 0.0525)
            else:
                for x in (x0 + 0.07, x1 - 0.07):
                    w.box('bright', x - 0.016, -0.085, 0.051, x + 0.016, -0.060, 0.060, 0.003)
        return a, g

    def frame(self, w, a0, a1):
        """The window from inside: a frame, a sill where cups have stood, and a blind rolled up at the top."""
        self.hole(w, 'bright', a0 - 0.035, a1 + 0.035, SILL - 0.035, LINTEL + 0.030, -0.066, -0.056, a0, a1, bevel=0.003)
        self.gasket(w, a0 + 0.004, a1 - 0.004, -0.050, r=0.010)
        w.box('bright', a0 - 0.035, SILL - 0.020, -0.098, a1 + 0.035, SILL - 0.004, -0.060, 0.005)

    def blind(self, w, a0, a1, down):
        w.tube('bright', [(a0 + 0.01, LINTEL - 0.020, -0.080), (a1 - 0.01, LINTEL - 0.020, -0.080)], 0.019, 14)
        y = LINTEL - 0.03 - down
        w.grid('cloth#6a7468', (a1 - 0.015, y, -0.074), (a0 + 0.015, y, -0.074), (a1 - 0.015, LINTEL - 0.02, -0.074), 30, 6, bend=lambda p, s, t: p + np.stack([0 * s, 0 * s, 0.002 * np.sin(s * 20) * (1 - t)], 1))
        w.box('bright', a0 + 0.012, y - 0.012, -0.080, a1 - 0.012, y + 0.004, -0.070, 0.003)
        w.tube('black', [((a0 + a1) / 2 + 0.012 * np.cos(q), y - 0.028 + 0.016 * np.sin(q), -0.077) for q in np.linspace(0, 2 * np.pi, 13)], 0.002, 6)

    def liner(self, w, long, a0, a1):
        a = long / 2
        self.hole(w, 'liner', -a, a, 0.10, 2.32, -0.056, -0.004, a0, a1, bevel=0.0015)
        w.box('bright', -a, 0.0, -0.060, a, 0.10, -0.004, 0.002)
        for s in (-1, 1):
            w.box('bright', s * (a - 0.008) - 0.008, 0.10, -0.060, s * (a - 0.008) + 0.008, 2.32, -0.050, 0.002)
        self.domes(w, [(x, y, -0.0562) for y in (0.14, 2.27) for x in np.arange(-a + 0.10, a - 0.05, 0.42)], 0.0045, 'bright', '-z')
        self.frame(w, a0, a1)

    def bench(self, w, x0, n, tone='#1f4650', odd=(), wide=0.46):
        """Seats side by side against the wall, over a heater."""
        x1 = x0 + n * wide
        w.box('liner', x0, 0.335, -0.50, x1, 0.375, -0.058, 0.006)
        w.box('bright', x0, 0.06, -0.400, x1, 0.335, -0.384, 0.002)
        w.box('black', x0, 0.0, -0.385, x1, 0.335, -0.060)
        for y in np.arange(0.10, 0.31, 0.017):
            w.box('black', x0 + 0.05, y, -0.4010, x1 - 0.05, y + 0.008, -0.3995)
        for k in range(n):
            c = x0 + (k + 0.5) * wide
            mat = 'plush#8a3a18' if k in odd else 'plush' + tone
            def cushion(p, s, t):
                e = np.clip(np.minimum(s, 1 - s) * wide / 0.05, 0, 1)
                f = np.clip(np.minimum(t, 1 - t) * 0.45 / 0.06, 0, 1)
                e, f = np.sqrt(1 - (1 - e) ** 2), np.sqrt(1 - (1 - f) ** 2)
                dip = np.exp(-(((s - 0.5) / 0.30) ** 2 + ((t - 0.45) / 0.34) ** 2))
                return p + np.stack([0 * s, 0.070 * e * f - 0.022 * dip, 0 * s], 1)
            w.grid(mat, (c - wide / 2 + 0.003, 0.375, -0.075), (c - wide / 2 + 0.003, 0.375, -0.535), (c + wide / 2 - 0.003, 0.375, -0.075), 26, 26, bend=lambda p, s, t: cushion(p, t, s))
            def back(p, s, t):
                e = np.clip(np.minimum(s, 1 - s) * wide / 0.05, 0, 1)
                f = np.clip(np.minimum(t, 1 - t) * 0.42 / 0.05, 0, 1)
                e, f = np.sqrt(1 - (1 - e) ** 2), np.sqrt(1 - (1 - f) ** 2)
                dip = np.exp(-(((s - 0.5) / 0.32) ** 2 + ((t - 0.4) / 0.40) ** 2))
                return p - np.stack([0 * s, 0 * s, 0.060 * e * f - 0.016 * dip - 0.03 * t], 1)
            w.grid(mat, (c + wide / 2 - 0.003, 0.440, -0.090), (c - wide / 2 + 0.003, 0.440, -0.090), (c + wide / 2 - 0.003, 0.845, -0.090), 26, 22, bend=back)
        w.box('bright', x0, 0.845, -0.100, x1, 0.858, -0.056, 0.004)
        w.box('bright', x0, 0.362, -0.512, x1, 0.380, -0.498, 0.004)
        return x1

    def end_of_bench(self, w, x, turn=1, ceiling=2.33):
        """The screen and the pole where a row of seats ends."""
        p = [(x, 0.30, -0.10), (x, 0.30, -0.535), (x, 1.20, -0.535), (x, 1.36, -0.40), (x, 1.36, -0.10)]
        w.tube('pipe', bend(p, 0.06, 6), 0.0125, 12)
        out = [(0.11, 0.32), (0.52, 0.32), (0.52, 1.19), (0.40, 1.335), (0.11, 1.335)]
        with w.push(move(x, 0, 0) @ rot_y(90)):
            w.extrude('liner', out, -0.006, 0.006, 0.002)
        w.tube('pipe', [(x, 0.0, -0.56), (x, ceiling, -0.56)], 0.0155, 16)
        for y in (0.0, ceiling - 0.012):
            with w.push(move(x, y, -0.56)):
                w.lathe('bright', [(0.034, 0), (0.034, 0.008), (0.018, 0.012)], 20, crease=40)
        for y in (0.60, 1.10):
            w.tube('pipe', [(x, y, -0.535), (x, y, -0.56)], 0.011, 8)

    def rack(self, w, x0, x1, y=1.945):
        """Pipes over the heads, for what people then forget."""
        for z in (-0.12, -0.185, -0.25, -0.315):
            w.tube('pipe', [(x0, y, z), (x1, y, z)], 0.0075, 10)
        w.tube('pipe', [(x0, y + 0.020, -0.375), (x1, y + 0.020, -0.375)], 0.014, 12)
        for x in np.linspace(x0 + 0.06, x1 - 0.06, max(2, int((x1 - x0) / 0.95) + 1)):
            w.tube('pipe', bend([(x, y - 0.11, -0.058), (x, y - 0.045, -0.12), (x, y - 0.014, -0.32), (x, y + 0.020, -0.375)], 0.03, 4), 0.0095, 10)
            with w.push(move(x, y - 0.11, -0.056) @ rot_x(-90)):
                w.lathe('bright', [(0.026, 0), (0.026, 0.006), (0.012, 0.009)], 16, crease=40)

    # --- what people forget ---

    def umbrella(self, w, at, turn=0, tone='#141a2a', long=0.84):
        """Rolled up. Lies along x from its tip."""
        with w.push(move(*at) @ rot_y(turn) @ rot_z(-90)):
            w.lathe('cloth' + tone, [(0.004, 0), (0.006, 0.05), (0.020, 0.16), (0.026, 0.36), (0.021, 0.52), (0.010, 0.60), (0.006, 0.61)], 14, crease=70)
            w.tube('bright', [(0, -0.05, 0), (0, 0.66, 0)], 0.0035, 8)
            w.tube('wood2', bend([(0, 0.64, 0), (0, long - 0.04, 0), (0.035, long, 0), (0.07, long - 0.04, 0), (0.07, long - 0.09, 0)], 0.03, 5), 0.0085, 10)
            w.box('cloth' + tone, 0.019, 0.28, -0.008, 0.030, 0.32, 0.008, 0.002)

    def hat(self, w, at, tone='#3a3026'):
        with w.push(move(*at)):
            w.lathe('cloth' + tone, m_.soft([(0.085, 0.002), (0.150, 0.004), (0.158, 0.012), (0.148, 0.012), (0.092, 0.010), (0.088, 0.060), (0.078, 0.105), (0.040, 0.100), (0, 0.092)], 2), 40, crease=70)
            w.lathe('cloth#101010', [(0.0935, 0.012), (0.0915, 0.038)], 40)

    def bundle(self, w, at, tone='#5a2848', r=0.13):
        """Something wrapped in a cloth, knotted on top."""
        with w.push(move(*at)):
            t = np.linspace(-np.pi / 2, np.pi / 2, 20)
            w.lathe('cloth' + tone, [(max(0.0, r * np.cos(q) ** 0.6), r * 0.68 + r * 0.68 * np.sin(q)) for q in t], 36, crease=80)
            for s in (-1, 1):
                with w.push(move(0, r * 1.36, 0) @ rot_y(s * 25) @ rot_z(s * 62)):
                    w.lathe('cloth' + tone, [(0.010, 0), (0.026, 0.035), (0.030, 0.07), (0.008, 0.115), (0, 0.118)], 14, crease=80)
            ball(w, 'cloth' + tone, 0.026, (0, r * 1.36, 0), 14)

    def case(self, w, at, turn=0, mat='leather'):
        with w.push(move(*at) @ rot_y(turn)):
            w.box(mat, -0.20, 0, -0.135, 0.20, 0.105, 0.135, 0.016)
            w.box('black', -0.2005, 0.051, -0.1355, 0.2005, 0.054, 0.1355)
            for x in (-0.12, 0.12):
                w.box('brass', x - 0.014, 0.040, -0.140, x + 0.014, 0.066, -0.134, 0.002)
            w.tube(mat, bend([(-0.05, 0.053, -0.137), (-0.045, 0.053, -0.175), (0.045, 0.053, -0.175), (0.05, 0.053, -0.137)], 0.02, 4), 0.007, 8)

    def paper(self, w, at, turn=0, lean=0, kind='news', a=0.27, b=0.20):
        """A folded newspaper that lies there."""
        with w.push(move(*at) @ rot_y(turn) @ rot_x(lean)):
            for k in range(4):
                w.box('plate#b8b2a0', -a / 2 + k * 0.002, k * 0.0022, -b / 2 - k * 0.001, a / 2 - k * 0.001, 0.002 + k * 0.0022, b / 2 - k * 0.003, 0.0006)
            self.signs.append((w.at @ move(0.0025, 0.0088, -0.002) @ rot_x(-90), a - 0.008, b - 0.012, news, 0.0, 0.9, 'plate'))

    def age(self, s):
        import wear as a
        from wear import step
        super().age(s)
        t, seed = a.tints(s), self.seed + 120
        x, y, z = s.P.T
        q = s.of('inox')
        grain = s.noise(0.0015, seed, 2, stretch=(60, 1, 1))
        s.lay(q, np.array([0.50, 0.505, 0.51]) * (0.84 + 0.14 * grain + 0.14 * s.noise(0.5, seed + 1, 2))[:, None], 0.30, 1.0)
        s.rough += q * (0.16 * (s.noise(0.12, seed + 2) - 0.5) + 0.06 * (grain - 0.5))
        s.high += q * (s.noise(0.22, seed + 3, 2) - 0.5) * 0.0012
        q = s.of('liner')
        s.lay(q, np.array([0.47, 0.455, 0.40]) * (0.90 + 0.16 * s.noise(0.25, seed + 4))[:, None], 0.36)
        s.high += q * (s.noise(0.003, seed + 5, 2) - 0.5) * 0.00006
        # where shoulders and heads have leaned
        s.lay(q * np.exp(-((y - 1.05) / 0.28) ** 2) * step(0.45, 0.8, s.noise(0.20, seed + 6)) * 0.35, (0.16, 0.13, 0.09), 0.5)
        a.scratches(s, q, 120, seed=seed + 7, long=0.12)
        q = s.of('paint')
        a.enamel(s, q, seed + 8, 0.28)
        a.chips(s, q, seed=seed + 9, much=0.16, size=0.007, thick=0.0001, bare=(0.34, 0.34, 0.34))
        q = s.of('plush')
        dots = step(0.55, 0.9, np.sin(x * 2 * np.pi / 0.046) * np.sin((y - z) * 2 * np.pi / 0.046))
        dash = step(0.75, 0.95, np.sin((x + y - z) * 2 * np.pi / 0.065 + 1.0) * np.cos((x - y + z) * 2 * np.pi / 0.13))
        pile = s.noise(0.0014, seed + 10, 2)
        s.lay(q, t * (0.65 + 0.55 * pile)[:, None], 0.92)
        s.lay(q * dots * 0.55, np.array([0.30, 0.34, 0.30]) * (0.7 + 0.5 * pile)[:, None], 0.92)
        s.lay(q * dash * 0.55, np.array([0.36, 0.13, 0.05]) * (0.7 + 0.5 * pile)[:, None], 0.92)
        s.high += q * (pile - 0.5) * 0.0006
        s.lay(q * step(0.50, 0.78, s.noise(0.16, seed + 11)) * 0.45, t * 0.45, 0.75)
        s.lay(s.of('pipe'), np.array([0.58, 0.585, 0.59]) * (0.88 + 0.2 * s.noise(0.03, seed + 12))[:, None], 0.18, 1.0)
        s.lay(s.of('rubber'), t, 0.62)
        s.lay(s.of('fold'), np.array([0.030, 0.032, 0.034]) * (0.7 + 0.6 * s.noise(0.05, seed + 13))[:, None], 0.62)
        q = s.of('skirt')
        s.lay(q, np.array([0.050, 0.052, 0.056]) * (0.75 + 0.5 * s.noise(0.08, seed + 14))[:, None], 0.5, 0.4)
        a.chips(s, q, seed=seed + 15, much=0.24, size=0.014, thick=0.0001)
        weave = s.noise(0.0012, seed + 16, 2)
        q = s.of('cloth')
        s.lay(q, t * (0.65 + 0.6 * weave)[:, None], 0.9)
        s.high += q * ((weave - 0.5) * 0.0003 + (s.noise(0.04, seed + 17, 3, stretch=(0.4, 2, 1)) - 0.5) * 0.004)
        s.lay(s.of('dot'), t, 0.55)
        s.lay(s.of('perf'), (0.010, 0.010, 0.011), 0.7)
        s.lay(s.of('brass'), (0.55, 0.36, 0.12), 0.3, 1.0)
        s.lay(s.of('lens'), t, 0.06)
        s.lay(s.of('mask'), t, 0.08)
        s.lay(s.of('plate'), t, 0.45)
        # dirt from the tunnel: low outside, and under every window's corners
        out = s.of('inox', 'paint', 'skirt', 'mask') * step(0.0, 0.03, z)
        s.lay(out * np.clip(0.75 - (y - LOW) * 0.55, 0, 1) * step(0.25, 0.75, s.noise(0.30, seed + 18, 3)) * 0.75, (0.035, 0.028, 0.022), 0.85)
        s.lay(out * step(0.56, 0.80, s.noise(0.018, seed + 19, 3, stretch=(1, 22, 1))) * 0.20, (0.055, 0.046, 0.038), 0.75)
        a.scratches(s, s.of('inox', 'paint'), 150, seed=seed + 20, long=0.25)
        for m, wide, tall, draw, glow, rough, mat in self.signs:
            px = int(np.clip(wide * 1500, 260, 1500))
            s.stamp(a.label(px, int(px * tall / wide), draw), m[:3, 3], m[:3, 0], m[:3, 1], wide, depth=0.004, rough=rough, wear=s.of(mat), glow=glow)
        s.glow = np.maximum(s.glow, (s.of('lens')[:, None] * t * 0.9).astype(np.float32))


# --- What is printed. Two countries have become one here, so both languages stand on everything ---

def words(ground, rows, line=None):
    """rows: text, height of its top, its size (both as parts of the height), color, weight, and where: a part of the width, or none for the middle."""
    def draw(d, w, h):
        from type import font, write
        d.rectangle((0, 0, w, h), ground)
        if line:
            d.rectangle((w * 0.012, w * 0.012, w * 0.988, h - w * 0.012), outline=line, width=max(2, int(w * 0.008)))
        for text, y, size, tone, weight, *at in rows:
            px = int(h * size)
            # smaller when it wouldn't fit
            long = sum(font(c, px, weight=weight).getlength(c) if c != ' ' else px * 0.3 for c in text)
            room = w * (1 - at[0] - 0.04 if at else 0.92)
            if long > room:
                y, px = y + size * (1 - room / long) / 2, int(px * room / long)
            if at:
                write(d, text, w * at[0], h * y, px, tone, weight=weight)
            else:
                write(d, text, w / 2, h * y, px, tone, weight=weight, middle=True)
    return draw


def led(big, small, tone='#ffa838', wide=True):
    """A display of points of light."""
    def draw(d, w, h):
        from type import write
        d.rectangle((0, 0, w, h), '#060504')
        if wide:
            write(d, big, w * 0.04, h * 0.10, int(h * 0.62), tone, weight=700)
            write(d, small, w * 0.43, h * 0.26, int(h * 0.38), '#ffd9a0', weight=700)
        else:
            write(d, big, w / 2, h * 0.06, int(h * 0.50), tone, weight=700, middle=True); write(d, small, w / 2, h * 0.62, int(h * 0.26), '#ffd9a0', weight=700, middle=True)
        q = max(3, int(h / 34))
        for y in range(0, int(h), q):
            d.line((0, y, w, y), '#060504', 1)
        for x in range(0, int(w), q):
            d.line((x, 0, x, h), '#060504', 1)
    return draw


STOPS = [('記憶登記所', 'Registry'), ('交差点', 'The Crossing'), ('市場', 'Market'), ('港', 'Harbor'), ('工場', 'Works'), ('昨日', 'Yesterday')]


def line_map(here=1):
    def draw(d, w, h):
        from type import write
        u = min(h, w * 0.155)   # letters keep clear of the next stop's on a short strip
        d.rectangle((0, 0, w, h), '#ece8dc'); d.rectangle((0, 0, w * 0.13, h), ORANGE)
        write(d, '環状線', w * 0.065, h * 0.5 - u * 0.36, int(u * 0.24), '#ffffff', weight=800, middle=True); write(d, 'Loop Line', w * 0.065, h * 0.5 + u * 0.02, int(u * 0.155), '#ffffff', weight=700, middle=True)
        y = h * 0.50
        d.line((w * 0.17, y, w * 0.97, y), ORANGE, int(u * 0.10))
        for k, (jp, en) in enumerate(STOPS):
            x = w * (0.215 + k * 0.142)
            r = u * (0.13 if k == here else 0.085)
            d.ellipse((x - r, y - r, x + r, y + r), '#d01c14' if k == here else '#ffffff', outline='#1a1a1c', width=max(2, int(u * 0.025)))
            write(d, jp, x, y - u * 0.43, int(u * 0.20), '#1a1a1c', weight=700, middle=True); write(d, en, x, y + u * 0.22, int(u * 0.155), '#1a1a1c', weight=600, middle=True)
    return draw


def news(d, w, h):
    from type import write
    d.rectangle((0, 0, w, h), '#c9c3b0')
    write(d, '夕刊 EVENING', 20, 10, int(h * 0.11), '#16161a', weight=800)
    d.line((14, h * 0.17, w - 14, h * 0.17), '#16161a', 4)
    write(d, '昨日が足りない', 20, h * 0.19, int(h * 0.15), '#16161a', weight=800); write(d, 'City runs out of yesterdays', 20, h * 0.37, int(h * 0.075), '#16161a', weight=700)
    d.rectangle((w * 0.60, h * 0.48, w - 18, h * 0.92), '#5a5850'); d.polygon([(w * 0.62, h * 0.90), (w * 0.72, h * 0.60), (w * 0.80, h * 0.78), (w * 0.88, h * 0.56), (w * 0.96, h * 0.90)], '#8a877a')
    for c in range(2):
        for k in range(14):
            d.line((20 + c * w * 0.29, h * 0.50 + k * h * 0.032, 20 + c * w * 0.29 + w * (0.26 if k % 5 != 4 else 0.15), h * 0.50 + k * h * 0.032), '#55534a', 3)


def poster(k):
    """Advertising for a country that thinks in two languages."""
    def draw(d, w, h):
        from type import font, write
        def big(text, x, y, size, tone, weight=800, **more):
            # beside the picture, never over it
            px = int(h * size)
            long = sum(font(c, px, weight=weight).getlength(c) if c != ' ' else px * 0.3 for c in text)
            room = w * (0.95 - x if k == 4 or y > 0.79 and k == 1 else 0.57)
            write(d, text, w * x, h * y, int(px * min(1, room / long)), tone, weight=weight, **more)
        if k == 0:
            d.rectangle((0, 0, w, h), '#12203a'); d.ellipse((w * 0.66, h * 0.12, w * 0.94, h * 0.12 + w * 0.28), '#e8dcb0'); d.ellipse((w * 0.72, h * 0.08, w * 1.00, h * 0.08 + w * 0.28), '#12203a')
            big('眠', 0.05, 0.10, 0.44, '#e8dcb0'); big('Sleep by the hour', 0.05, 0.62, 0.13, '#e8dcb0', 700); big('一時間 ¥90 から', 0.05, 0.78, 0.11, '#8ca0c0', 600)
        elif k == 1:
            d.rectangle((0, 0, w, h), '#e6dfcc'); d.rectangle((0, h * 0.80, w, h), '#1c2a5a')
            big('お忘れ物は?', 0.05, 0.08, 0.25, '#1b1c20'); big('Forgot something?', 0.05, 0.38, 0.145, '#a81a14', 700); big('So did everyone.', 0.05, 0.56, 0.11, '#4a4c52', 600)
            big('記憶登記所 Memory Registry', 0.05, 0.835, 0.10, '#e6dfcc', 600)
        elif k == 2:
            d.rectangle((0, 0, w, h), '#123626'); d.polygon([(w * 0.70, h * 0.90), (w * 0.64, h * 0.34), (w * 0.94, h * 0.34), (w * 0.88, h * 0.90)], '#d89a34'); d.ellipse((w * 0.62, h * 0.20, w * 0.96, h * 0.46), '#f0e8d4')
            big('屋上', 0.05, 0.10, 0.34, '#d8f0e0'); big('Rooftop Bar', 0.05, 0.50, 0.155, '#d8f0e0', 700); big('もうすぐ Opening soon', 0.05, 0.74, 0.10, '#8ab8a0', 600)
        elif k == 3:
            d.rectangle((0, 0, w, h), '#c8c4b8'); d.ellipse((w * 0.56, h * 0.14, w * 0.96, h * 0.86), '#f4f2ea'); d.ellipse((w * 0.67, h * 0.28, w * 0.85, h * 0.72), '#2a6a78'); d.ellipse((w * 0.725, h * 0.40, w * 0.795, h * 0.60), '#08090a')
            big('新しい目', 0.04, 0.12, 0.24, '#16171a'); big('New eyes', 0.04, 0.44, 0.17, '#16171a', 700); big('while you wait', 0.04, 0.66, 0.11, '#4a4c52', 600)
        elif k == 4:
            d.rectangle((0, 0, w, h), '#b8862a'); d.rectangle((w * 0.5, 0, w, h), '#ece4d0')
            big('英語?', 0.05, 0.12, 0.27, '#1a1a1c'); big('Nihongo?', 0.54, 0.16, 0.19, '#1a1a1c', 800); big('両方 Both.', 0.27, 0.50, 0.19, '#a81a14', 800); big('夜間教室 Night school', 0.05, 0.80, 0.10, '#1a1a1c', 600)
        elif k == 5:
            d.rectangle((0, 0, w, h), '#8a1c14'); d.pieslice((w * 0.58, h * 0.20, w * 0.97, h * 1.00), 0, 180, '#f0e6d0'); d.rectangle((w * 0.56, h * 0.56, w * 0.99, h * 0.62), '#f0e6d0')
            for q in range(3):
                d.line([(w * (0.68 + q * 0.09) + w * 0.012 * np.sin(j * 0.8), h * (0.50 - j * 0.035)) for j in range(10)], '#f0e6d0', max(3, int(h * 0.02)))
            big('麺', 0.05, 0.08, 0.44, '#f0e6d0'); big('Noodles', 0.05, 0.60, 0.14, '#f0e6d0', 700); big('24時間 All night', 0.05, 0.79, 0.10, '#e0a890', 600)
        elif k == 6:
            d.rectangle((0, 0, w, h), '#dcdcd4'); d.ellipse((w * 0.68, h * 0.24, w * 0.94, h * 0.24 + w * 0.26), outline='#1d4f6a', width=int(w * 0.022)); d.line((w * 0.72, h * 0.24 + w * 0.22, w * 0.90, h * 0.24 + w * 0.04), '#1d4f6a', int(w * 0.022))
            big('心も静かに', 0.05, 0.14, 0.20, '#1d4f6a'); big('Please think quietly', 0.05, 0.44, 0.125, '#16171a', 700); big('環状線からのお願い', 0.05, 0.74, 0.09, '#4a4c52', 500)
        else:
            d.rectangle((0, 0, w, h), '#f0ead8'); d.ellipse((w * 0.64, h * 0.34, w * 0.94, h * 0.34 + w * 0.26), '#2a2420')
            for q in (0.66, 0.84):
                d.polygon([(w * q, h * 0.46), (w * (q + 0.02), h * 0.20), (w * (q + 0.08), h * 0.40)], '#2a2420')
            for q in (0.74, 0.84):
                d.ellipse((w * (q - 0.018), h * 0.50, w * (q + 0.018), h * 0.62), '#d8c040')
            big('猫、迷子', 0.05, 0.10, 0.23, '#16171a'); big('Lost cat', 0.05, 0.42, 0.16, '#a81a14', 700); big('「昨日」と呼ぶと来ます', 0.05, 0.66, 0.082, '#16171a', 600); big('Answers to Yesterday', 0.05, 0.79, 0.085, '#4a4c52', 600)
    return draw
