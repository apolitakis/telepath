"""The guards' post in the Registry: cabinets of steel, 1.40 m wide, 0.70 m deep, the top at 0.92 m. The guard stands at +z. Origin on the floor under the middle."""
import numpy as np
import keep as k_
import stall as m_
from clerk import SCALE as OTHERS, Desk
from kit import ball, move, rot_x, rot_y

SCALE = OTHERS | {'skin': 0.5, 'board': 0.9, 'grip': 0.8, 'vest': 0.7, 'strap': 0.6, 'bulb': 1.0, 'coffee': 0.6}
H = 0.920


class Post(Desk):
    """doors: how many, and which of them are drawers."""
    def __init__(self, fill, seed, doors=('door', 'door', 'drawers')):
        super().__init__(fill, seed)
        self.doors, self.lights = doors, []

    def build(self, w):
        for q in (self.screens, self.forms, self.jars, self.lamps, self.notes, self.keys, self.lights, m_.CARDS):
            q.clear()
        self.rng = np.random.default_rng(self.seed)
        k_.COUNT[0] = self.seed
        w.box('black', -0.68, 0, -0.33, 0.68, 0.080, 0.27)
        w.box('skin', -0.70, 0.080, -0.35, 0.70, H - 0.030, 0.325, 0.003)
        w.box('board', -0.70, H - 0.030, -0.35, 0.70, H, 0.35, 0.005)
        w.box('bright', -0.70, H - 0.027, 0.3495, 0.70, H - 0.003, 0.3515, 0.0005)
        n = len(self.doors)
        for k, kind in enumerate(self.doors):
            x0, x1 = -0.69 + k * 1.38 / n + 0.003, -0.69 + (k + 1) * 1.38 / n - 0.003
            rows = [(0.090, 0.880)] if kind == 'door' else [(0.090, 0.480), (0.486, 0.680), (0.686, 0.880)]
            for y0, y1 in rows:
                w.box('skin', x0, y0, 0.322, x1, y1, 0.342, 0.004)
                if kind == 'door':
                    for q in range(7):
                        w.box('black', (x0 + x1) / 2 - 0.08, y0 + 0.06 + q * 0.016, 0.3415, (x0 + x1) / 2 + 0.08, y0 + 0.065 + q * 0.016, 0.3424)
                    w.tube('bright', [(x1 - 0.035, y1 - 0.20, 0.358), (x1 - 0.035, y1 - 0.06, 0.358)], 0.005, 8)
                    for y in (y1 - 0.20, y1 - 0.06):
                        w.tube('bright', [(x1 - 0.035, y, 0.358), (x1 - 0.035, y, 0.340)], 0.004, 8)
                else:
                    w.box('black', (x0 + x1) / 2 - 0.07, y1 - 0.045, 0.3415, (x0 + x1) / 2 + 0.07, y1 - 0.022, 0.3424)
                    m_.card(w, (x0 + x1) / 2, y1 - 0.095, 0.3420, ('鍵', '無線', '遺失物')[len(rows) - 1 - rows.index((y0, y1))], '', ink='#1a1a1c', wide=0.070, tall=0.032, stem=0.0, lean=0)
        with w.push(move(0, H, 0)):
            self.fill(self, w)

    def light(self, w, at, tone, r=0.004):
        ball(w, 'bulb' + tone, r, at, 10)

    def radio(self, w, x, z, turn, lit='#30ff70'):
        """A hand radio in its charger."""
        with w.push(move(x, 0, z) @ rot_y(turn)):
            w.box('case#1a1b1d', -0.040, 0, -0.045, 0.040, 0.045, 0.050, 0.006)
            self.light(w, (0.022, 0.030, 0.050), lit, 0.0035)
            with w.push(move(0, 0.020, -0.004) @ rot_x(-8)):
                w.box('grip#101113', -0.029, 0, -0.018, 0.029, 0.125, 0.018, 0.006)
                for k in range(6):
                    w.box('black', -0.019, 0.078 + k * 0.006, 0.0176, 0.019, 0.081 + k * 0.006, 0.0186)
                w.box('crt', -0.018, 0.048, 0.0176, 0.018, 0.068, 0.0186)
                w.tube('black', [(0.018, 0.12, 0), (0.018, 0.255, 0)], 0.0048, 10, taper=[1, 0.7])
                with w.push(move(-0.014, 0.125, 0)):
                    w.lathe('black', [(0.009, 0), (0.008, 0.014), (0, 0.014)], 14, crease=40)

    def age(self, s):
        import wear as a
        from wear import step
        super().age(s)
        t, seed = a.tints(s), self.seed + 60
        q = s.of('skin')
        s.lay(q, np.array([0.125, 0.155, 0.165]) * (0.86 + 0.28 * s.noise(0.07, seed))[:, None], 0.42)
        a.chips(s, q, seed=seed + 1, much=0.40, size=0.010, thick=0.0001, bare=(0.3, 0.3, 0.3))
        s.lay(s.of('board'), np.array([0.20, 0.205, 0.20]) * (0.75 + 0.35 * s.noise(0.003, seed + 2, 2) + 0.1 * s.noise(0.1, seed + 3))[:, None], 0.35)
        a.scratches(s, s.of('board'), 160, seed=seed + 4, long=0.08)
        s.lay(s.of('grip'), t, 0.6)
        v = s.of('vest', 'strap')
        weave = s.noise(0.0016, seed + 5, 2)
        s.lay(v, t * (0.65 + 0.6 * weave)[:, None], 0.9)
        s.high += v * (weave - 0.5) * 0.0004
        s.lay(s.of('coffee'), (0.018, 0.007, 0.003), 0.03)
        s.glow = np.maximum(s.glow, (s.of('bulb')[:, None] * t * 0.42).astype(np.float32))


def camera(kind, name, clock):
    """What a camera sees: a corridor, a door, a ramp, nothing."""
    def draw(d, w, h):
        from type import write
        rng = np.random.default_rng(len(name) * 7 + sum(map(ord, kind)))
        d.rectangle((0, 0, w, h), '#0c1614')
        cx, cy = w * 0.52, h * 0.42
        if kind in ('hall', 'shelf', 'dark'):
            q = (0.10, 0.13)
            far = (cx - w * q[0], cy - h * q[1], cx + w * q[0], cy + h * q[1])
            d.polygon([(0, 0), (far[0], far[1]), (far[0], far[3]), (0, h)], '#24403a'); d.polygon([(w, 0), (far[2], far[1]), (far[2], far[3]), (w, h)], '#1c332e')
            d.polygon([(0, h), (far[0], far[3]), (far[2], far[3]), (w, h)], '#35574e'); d.rectangle(far, '#6a9a8a' if kind != 'dark' else '#0c1614')
            for k in range(7):
                f = 0.16 + 0.84 * (k / 7) ** 1.6
                x0, x1 = far[0] * (1 - f) + 0 * f, far[2] * (1 - f) + w * f
                y0, y1 = far[1] * (1 - f), far[3] * (1 - f) + h * f
                d.line((x0, y0, x0, y1), '#0e1f1b', max(2, int(12 * f))); d.line((x1, y0, x1, y1), '#0e1f1b', max(2, int(12 * f)))
                if kind != 'dark':
                    d.polygon([(cx - w * 0.16 * f, y0 + 4), (cx + w * 0.16 * f, y0 + 4), (cx + w * 0.14 * f, y0 + 4 + 12 * f), (cx - w * 0.14 * f, y0 + 4 + 12 * f)], '#c8fff0')
                if kind == 'shelf':
                    for m in range(5):
                        y = y0 + (y1 - y0) * (0.15 + m * 0.17)
                        d.ellipse((x0 - 9 * f + 20 * f, y - 9 * f, x0 + 9 * f + 20 * f, y + 9 * f), '#ffc070'); d.ellipse((x1 - 9 * f - 20 * f, y - 9 * f, x1 + 9 * f - 20 * f, y + 9 * f), '#ffc070')
            if kind != 'dark':
                x, b, g = w * 0.60, h * 0.74, h * 0.30
                d.ellipse((x - g * 0.08, b - g, x + g * 0.08, b - g * 0.80), '#08100e'); d.polygon([(x - g * 0.17, b - g * 0.76), (x + g * 0.17, b - g * 0.76), (x + g * 0.12, b - g * 0.36), (x + g * 0.10, b), (x + g * 0.02, b), (x, b - g * 0.34), (x - g * 0.02, b), (x - g * 0.10, b), (x - g * 0.12, b - g * 0.36)], '#08100e')
        elif kind == 'door':
            d.rectangle((0, h * 0.74, w, h), '#3a5c54'); d.rectangle((0, 0, w, h * 0.74), '#1e3630')
            d.ellipse((w * 0.30, h * 0.06, w * 0.70, h * 0.74), '#4f7a6e'); d.ellipse((w * 0.34, h * 0.12, w * 0.66, h * 0.68), '#2b4a42')
            for k in range(8):
                q = k * np.pi / 4
                d.line((w * 0.5, h * 0.40, w * 0.5 + w * 0.13 * np.cos(q), h * 0.40 + h * 0.22 * np.sin(q)), '#8ac0b0', 12)
            d.ellipse((w * 0.47, h * 0.36, w * 0.53, h * 0.44), '#c8fff0')
        else:
            g = rng.integers(20, 150, (54, 96))
            for j in range(54):
                for i in range(96):
                    c = int(g[j, i])
                    d.rectangle((i * w / 96, j * h / 54, (i + 1) * w / 96, (j + 1) * h / 54), (c, int(c * 1.05), c))
            d.rectangle((w * 0.24, h * 0.42, w * 0.76, h * 0.60), '#000000'); write(d, '信号なし', w / 2, h * 0.43, int(h * 0.13), '#ffffff', weight=700, middle=True)
        for y in range(0, h, 8):
            d.line((0, y, w, y), '#0a1311', 2)
        d.rectangle((0, 0, w, h * 0.12), '#000000'); write(d, name, 24, h * 0.005, int(h * 0.09), '#e8fff8', weight=700); write(d, clock, w * 0.60, h * 0.005, int(h * 0.09), '#e8fff8', weight=500)
    return draw
