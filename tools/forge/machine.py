"""Cabinets of machines that copy memories from year to year. A bay is 0.62 m wide, 2.05 high, 0.60 deep, its front at z = +0.30, its origin on the floor under the middle."""
import numpy as np
import keep as k_
import stall as m_
from kit import ball, bend, move, rot_x, rot_z
from post import SCALE as OTHERS, Post

SCALE = OTHERS | {'face': 0.9, 'dial': 2.0, 'reel': 1.0, 'band': 0.6, 'net': 0.9, 'hull': 0.3, 'wire1': 0.6}
W, H, D = 0.62, 2.05, 0.60
F = D / 2


class Bay(Post):
    def __init__(self, fill, seed):
        super().__init__(fill, seed)
        self.dials = []

    def build(self, w):
        for q in (self.screens, self.forms, self.jars, self.lamps, self.notes, self.keys, self.lights, self.dials, m_.CARDS):
            q.clear()
        self.rng = np.random.default_rng(self.seed)
        k_.COUNT[0] = self.seed
        a = W / 2
        w.box('hull', -a, 0.05, -F, a, H, -F + 0.02, 0.003)
        for s in (-1, 1):
            w.box('hull', min(s * a, s * (a - 0.022)), 0.05, -F, max(s * a, s * (a - 0.022)), H, F, 0.004)
            w.box('bright', min(s * (a - 0.022), s * (a - 0.040)), 0.09, F - 0.045, max(s * (a - 0.022), s * (a - 0.040)), H - 0.03, F - 0.040)
            for k in range(44):
                w.box('black', s * (a - 0.031) - 0.0035, 0.10 + k * 0.0445, F - 0.0402, s * (a - 0.031) + 0.0035, 0.107 + k * 0.0445, F - 0.0392)
            for z in (-F + 0.06, F - 0.06):
                w.box('black', s * (a - 0.07) - 0.03, 0, z - 0.03, s * (a - 0.07) + 0.03, 0.055, z + 0.03, 0.004)
        w.box('hull', -a, 0.05, -F, a, 0.09, F, 0.004)
        w.box('hull', -a, H - 0.03, -F, a, H, F, 0.004)
        for i in range(9):
            w.box('black', -0.22 + i * 0.05, H - 0.0005, -0.20, -0.19 + i * 0.05, H + 0.0006, 0.16)
        self.fill(self, w)

    def face(self, w, y, h, mat='face#2c3032', deep=0.0, screws=True):
        """A plate between the rails, with a screw in each corner. Returns where its front is."""
        z = F - 0.036 + deep
        w.box(mat, -0.288, y + 0.001, z - 0.006, 0.288, y + h - 0.001, z, 0.0012)
        w.box('hull', -0.27, y + 0.004, -0.20, 0.27, y + h - 0.004, z - 0.006)
        for s in (-1, 1) if screws else ():
            for v in ((0.5,) if h < 0.06 else (0.16, 0.84)):
                with w.push(move(s * 0.279, y + h * v, z) @ rot_x(90)):
                    w.lathe('bright', [(0.0042, 0), (0.0036, 0.0016), (0, 0.0018)], 12, crease=40)
        return z

    def leds(self, w, x, y, z, n, step=0.011, tones=('#ff8a20', '#ff8a20', '#7f8cff', '#30ff70'), off=0.25):
        for k in range(n):
            tone = tones[int(self.rng.integers(0, len(tones)))]
            on = self.rng.uniform() > off
            w.box(('bulb' + tone) if on else 'eye', x + k * step - 0.0022, y - 0.0022, z - 0.001, x + k * step + 0.0022, y + 0.0022, z + 0.0012)

    def gauge(self, w, x, y, z, a=0.075, h=0.050):
        """A needle behind glass."""
        w.box('black', x - a / 2 - 0.004, y - h / 2 - 0.004, z, x + a / 2 + 0.004, y + h / 2 + 0.004, z + 0.006, 0.002)
        w.box('dial', x - a / 2, y - h / 2, z + 0.0055, x + a / 2, y + h / 2, z + 0.0064)
        self.dials.append((move(x, y, z + 0.0064), a, h, float(self.rng.uniform(-38, 30))))

    def reel(self, w, x, y, z, r, full):
        with w.push(move(x, y, z) @ rot_z(float(self.rng.uniform(0, 120))) @ rot_x(90)):
            w.lathe('band', [(0.030, 0.006), (r * full, 0.006), (r * full, 0.020), (0.030, 0.020)], 60, crease=40)
            w.lathe('black', [(0.030, 0.003), (0.030, 0.026), (0.012, 0.028), (0.012, 0.032), (0, 0.033)], 30, crease=40)
            for y0 in (0.002, 0.0215):
                t = np.linspace(0, 2 * np.pi, 61)
                w.lathe('reel', [(r, y0), (r, y0 + 0.0016), (r * 0.84, y0 + 0.0016), (r * 0.84, y0), (r, y0)], 60, crease=30)
                w.lathe('reel', [(r * 0.40, y0), (r * 0.40, y0 + 0.0016), (0.014, y0 + 0.0016)], 48, crease=30)
                for k in range(3):
                    c = 2 * np.pi * k / 3
                    w.beam('reel', (r * 0.36 * np.cos(c), y0 + 0.0008, r * 0.36 * np.sin(c)), (r * 0.88 * np.cos(c), y0 + 0.0008, r * 0.88 * np.sin(c)), r * 0.34, 0.0016)

    def age(self, s):
        import wear as a
        from type import write
        super().age(s)
        t, seed = a.tints(s), self.seed + 90
        q = s.of('hull')
        s.lay(q, np.array([0.030, 0.032, 0.036]) * (0.75 + 0.5 * s.noise(0.08, seed))[:, None], 0.45, 0.4)
        q = s.of('face')
        s.lay(q, t * (0.85 + 0.25 * s.noise(0.04, seed + 1) + 0.12 * s.noise(0.002, seed + 2, 2, stretch=(0.06, 1, 1)))[:, None], 0.38, 0.55)
        a.chips(s, q, seed=seed + 3, much=0.34, size=0.006, thick=0.00006, bare=(0.34, 0.34, 0.34))
        a.scratches(s, q, 90, seed=seed + 4, long=0.05)
        s.lay(s.of('reel'), np.array([0.58, 0.585, 0.59]) * (0.85 + 0.2 * s.noise(0.02, seed + 5))[:, None], 0.24, 1.0)
        x, y, z = s.P.T
        band = s.of('band')
        s.lay(band, np.array([0.060, 0.026, 0.014]) * (0.7 + 0.6 * s.noise(0.0015, seed + 6, 2))[:, None], 0.25)
        s.lay(s.of('net'), np.array([0.05, 0.052, 0.056]), 0.5, 0.6)
        s.lay(s.of('wire1'), t, 0.5)
        s.lay(s.of('eye'), (0.05, 0.02, 0.015), 0.15)
        s.lay(s.of('dial'), (0.86, 0.72, 0.46), 0.2)
        for m, a_, h_, lean in self.dials:
            def draw(d, w, h, lean=lean):
                d.rectangle((0, 0, w, h), '#f2dca8')
                for k in range(21):
                    c = np.radians(-50 + 5 * k)
                    p = lambda r: (w / 2 + r * np.sin(c), h * 1.05 - r * np.cos(c))
                    d.line((*p(h * 0.70), *p(h * (0.84 if k % 5 == 0 else 0.77))), '#a81a14' if k > 14 else '#1a1a1c', 7 if k % 5 == 0 else 4)
                write(d, '記憶', w / 2, h * 0.44, int(h * 0.17), '#1a1a1c', weight=700, middle=True)
                c = np.radians(lean)
                d.line((w / 2, h * 1.05, w / 2 + h * 0.80 * np.sin(c), h * 1.05 - h * 0.80 * np.cos(c)), '#101012', 7)
            s.stamp(a.label(520, int(520 * h_ / a_), draw), m[:3, 3], (1, 0, 0), (0, 1, 0), a_, depth=0.003, rough=0.12, wear=s.of('dial'), glow=0.30)
