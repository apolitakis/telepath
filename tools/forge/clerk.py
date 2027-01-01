"""Desks of the Registry's clerks, who listen to other people's memories and decide. 1.60 x 0.90 m, the top at 0.76 m. The clerk sits at +z. Origin on the floor under the middle."""
import numpy as np
import keep as k_
import stall as m_
from kit import ball, bend, circle, move, rot_x, rot_y, rot_z, rounded, scale

T = 0.760
SCALE = k_.SCALE | {'top': 0.7, 'leg': 0.4, 'case': 0.7, 'crt': 1.8, 'flat': 1.8, 'key': 1.4, 'shade': 0.6, 'china': 0.9, 'bright': 0.7, 'form': 1.8, 'sheet': 0.9, 'leather': 0.6, 'photo': 2.0, 'ink': 1.0, 'leaf': 0.5, 'note': 1.6, 'rubber': 0.5}


class Desk:
    """Keeps where the screens, forms and lamps are, since paint comes later."""
    def __init__(self, fill, seed):
        self.fill, self.seed = fill, seed
        self.screens, self.forms, self.jars, self.lamps, self.notes, self.keys = [], [], [], [], [], []

    def build(self, w):
        for q in (self.screens, self.forms, self.jars, self.lamps, self.notes, self.keys, m_.CARDS):
            q.clear()
        k_.COUNT[0] = self.seed
        self.rng = np.random.default_rng(self.seed)
        w.box('top', -0.80, T - 0.034, -0.45, 0.80, T, 0.45, 0.004)
        w.box('trim', -0.802, T - 0.030, -0.452, 0.802, T - 0.004, 0.452, 0.003)
        for s in (-1, 1):
            w.box('leg', s * 0.74 - 0.022, 0.028, -0.030, s * 0.74 + 0.022, T - 0.034, 0.060, 0.004)
            w.box('leg', s * 0.74 - 0.026, 0.006, -0.400, s * 0.74 + 0.026, 0.030, 0.400, 0.006)
            w.box('leg', s * 0.74 - 0.020, T - 0.060, -0.380, s * 0.74 + 0.020, T - 0.034, 0.400, 0.004)
            for z in (-0.37, 0.37):
                with w.push(move(s * 0.74, 0, z)):
                    w.lathe('black', [(0.020, 0), (0.020, 0.007), (0, 0.007)], 18)
        # a panel for decency, with a slot for cables
        w.box('leg', -0.715, 0.34, -0.420, 0.715, T - 0.036, -0.404, 0.002)
        for x in np.arange(-0.60, 0.61, 0.05):
            w.box('black', x - 0.016, 0.66, -0.4215, x + 0.016, 0.668, -0.4195)
        w.tube('rubber', [(-0.35, T - 0.05, -0.38), (-0.20, T - 0.16, -0.38), (0.10, T - 0.18, -0.38), (0.30, T - 0.06, -0.38)], 0.006, 8)
        w.tube('rubber', bend([(-0.60, T - 0.05, -0.385), (-0.60, 0.20, -0.385), (-0.52, 0.006, -0.40), (-0.30, 0.006, -0.47)], 0.05, 5), 0.005, 8)
        # drawers on wheels
        with w.push(move(0.50, 0, 0.03)):
            w.box('case#5c605c', -0.20, 0.050, -0.28, 0.20, 0.600, 0.270, 0.004)
            for y0, y1 in ((0.060, 0.300), (0.310, 0.450), (0.460, 0.590)):
                w.box('case#6a6e69', -0.192, y0, 0.268, 0.192, y1, 0.288, 0.004)
                w.box('black', -0.060, y1 - 0.030, 0.2865, 0.060, y1 - 0.012, 0.2885, 0.0005)
                w.tube('bright', [(-0.060, y1 - 0.030, 0.291), (0.060, y1 - 0.030, 0.291)], 0.004, 8)
            with w.push(move(0.150, 0.555, 0.288) @ rot_x(90)):
                w.lathe('bright', [(0.008, 0), (0.008, 0.002), (0, 0.0024)], 16)
            for x in (-0.16, 0.16):
                for z in (-0.22, 0.20):
                    with w.push(move(x, 0.024, z) @ rot_z(90)):
                        w.lathe('black', [(0, -0.010), (0.023, -0.010), (0.024, 0), (0.023, 0.010), (0, 0.010)], 18, crease=40)
                    w.box('bright', x - 0.014, 0.036, z - 0.014, x + 0.014, 0.052, z + 0.014, 0.002)
        with w.push(move(0, T, 0)):
            self.fill(self, w)

    # ---- things that stand on it
    def crt(self, w, x, z, turn, shows, size=0.36):
        """A deep terminal with a bulging glass."""
        a, h, d = size, size * 0.86, size * 0.92
        with w.push(move(x, 0, z) @ rot_y(turn)):
            w.lathe('case#6e6a5e', m_.soft([(0, 0), (a * 0.36, 0), (a * 0.36, 0.014), (a * 0.18, 0.026), (a * 0.16, 0.040), (0, 0.040)], 1), 30, crease=50)
            with w.push(move(0, 0.038, 0) @ rot_x(-5)):
                m = 'case#8a8474'
                w.box(m, -a / 2, 0, 0.0, a / 2, h, 0.030, 0.010)
                n = 9
                for k in range(n):        # narrower toward the back
                    q0, q1 = k / n, (k + 1) / n
                    f = lambda q: 1 - 0.42 * max(q - 0.25, 0) ** 1.1
                    w.box(m, -a / 2 * f(q0) + 0.004, 0.006 + 0.03 * q0, -d * q1, a / 2 * f(q0) - 0.004, h * (1 - 0.30 * max(q0 - 0.25, 0)) - 0.005, -d * q0 + 0.004, 0.003)
                for k in range(8):
                    w.box('black', -a * 0.30, h * 0.984 - 0.0045, -0.05 - k * 0.011, a * 0.30, h * 0.984 - 0.003, -0.045 - k * 0.011)
                sw, sh = a * 0.78, h * 0.72
                y0 = h * 0.54
                w.tube('black', bend([(-sw / 2, y0 - sh / 2, 0.030), (sw / 2, y0 - sh / 2, 0.030), (sw / 2, y0 + sh / 2, 0.030), (-sw / 2, y0 + sh / 2, 0.030), (-sw / 2, y0 - sh / 2 + 0.001, 0.030)], 0.018, 5), 0.0065, 8)
                w.grid('crt', (-sw / 2, y0 - sh / 2, 0.0305), (sw / 2, y0 - sh / 2, 0.0305), (-sw / 2, y0 + sh / 2, 0.0305), 18, 14, bend=lambda p, *_: p + np.stack([0 * p[:, 0], 0 * p[:, 0], 0.011 * np.clip(1 - (p[:, 0] / (sw / 2)) ** 2 * 0.5 - ((p[:, 1] - y0) / (sh / 2)) ** 2 * 0.5, 0, 1)], 1))
                self.screens.append((w.at @ move(0, y0, 0.034), sw, sh, shows, 'crt'))
                for k in range(3):
                    with w.push(move(a * (0.24 + 0.08 * k), h * 0.085, 0.030) @ rot_x(90)):
                        w.lathe('black', [(0.009, 0), (0.008, 0.010), (0, 0.011)], 16, crease=40)
                with w.push(move(-a * 0.42, h * 0.085, 0.030)):
                    ball(w, 'hot', 0.0035, (0, 0, 0.001), 10)

    def flat(self, w, x, z, turn, shows, a=0.50, h=0.30):
        with w.push(move(x, 0, z) @ rot_y(turn)):
            w.box('case#26282a', -0.12, 0, -0.09, 0.12, 0.010, 0.09, 0.004)
            w.tube('bright', [(0, 0.008, -0.03), (0, 0.25, -0.03)], 0.013, 14)
            with w.push(move(0, 0.13, 0) @ rot_x(-3)):
                w.box('case#1c1d1f', -a / 2, 0, -0.018, a / 2, h, 0.008, 0.005)
                w.box('case#1c1d1f', -a * 0.3, h * 0.2, -0.040, a * 0.3, h * 0.8, -0.016, 0.006)
                w.box('flat', -a / 2 + 0.010, 0.016, 0.0070, a / 2 - 0.010, h - 0.010, 0.0086)
                self.screens.append((w.at @ move(0, (h + 0.006) / 2, 0.0086), a - 0.020, h - 0.026, shows, 'flat'))

    def keyboard(self, w, x, z, turn, tone='#8a8474', caps='#b8b09a'):
        with w.push(move(x, 0, z) @ rot_y(turn) @ rot_x(5)):
            w.box('case' + tone, -0.215, 0.002, -0.080, 0.215, 0.022, 0.080, 0.006)
            for j in range(5):
                n = (14, 14, 13, 12, 7)[j]
                xx = -0.200
                wide = [1.0] * n
                if j == 1: wide[0] = 1.4
                if j == 2: wide[0], wide[-1] = 1.7, 1.9
                if j == 3: wide[0], wide[-1] = 2.2, 2.3
                if j == 4: wide = [1.4, 1.2, 1.4, 5.6, 1.4, 1.2, 1.4]
                u = 0.400 / sum(wide)
                for i, q in enumerate(wide):
                    tint = '#7a2c1e' if (j, i) in ((0, 0), (2, n - 1)) else ('#6c665a' if q > 1 and j < 4 else caps)
                    with w.push(move(xx + q * u / 2, 0.022, -0.058 + j * 0.0285)):
                        b = u * q / 2 - 0.0012
                        w.box('key' + tint, -b, 0, -0.0125, b, 0.0075, 0.0125, 0.0022)
                    xx += q * u

    def lamp(self, w, x, z, turn, shade='#0c3a26'):
        """Brass, with a long shade of green glass."""
        with w.push(move(x, 0, z) @ rot_y(turn)):
            w.lathe('brass', m_.soft([(0, 0), (0.085, 0), (0.085, 0.012), (0.050, 0.022), (0.014, 0.032), (0.009, 0.060)], 2) + [(0.009, 0.315), (0.014, 0.322), (0.014, 0.338), (0, 0.345)], 34, crease=50)
            w.tube('brass', bend([(0, 0.322, 0), (0, 0.345, 0.030), (0, 0.345, 0.055)], 0.02, 4), 0.006, 10)
            with w.push(move(0, 0.325, 0.065) @ rot_x(8)):
                t = np.radians(np.linspace(-6, 186, 21))
                out = [(0.060 * np.cos(q), 0.050 * np.sin(q)) for q in t]
                ins = [(0.0565 * np.cos(q), 0.0465 * np.sin(q)) for q in t[::-1]]
                with w.push(rot_y(90)):
                    for a, b in zip(range(len(t) - 1), range(1, len(t))):
                        o0, o1 = out[a], out[b]
                        w.quad('shade' + shade, (o0[0], o0[1], -0.13), (o1[0], o1[1], -0.13), (o1[0], o1[1], 0.13), (o0[0], o0[1], 0.13))
                        i0, i1 = ins[len(t) - 1 - a], ins[len(t) - 1 - b]
                        w.quad('inner', (i1[0], i1[1], -0.13), (i0[0], i0[1], -0.13), (i0[0], i0[1], 0.13), (i1[0], i1[1], 0.13))
                    for s in (-1, 1):
                        w.tube('brass', [(p[0], p[1], s * 0.13) for p in out], 0.0026, 6)
                w.tube('tube', [(-0.10, 0.020, 0), (0.10, 0.020, 0)], 0.011, 12)
                self.lamps.append((w.at @ np.array([0, 0.005, 0, 1]))[:3])
            w.tube('brass', [(0.045, 0.315, 0.085), (0.046, 0.235, 0.087)], 0.0009, 5)
            ball(w, 'brass', 0.005, (0.046, 0.232, 0.087), 10)

    def cradle(self, w, x, z, turn, lit=True):
        """A jar being listened to: a socket with two clips and a wire that goes to the machine."""
        with w.push(move(x, 0, z) @ rot_y(turn)):
            w.box('case#2a2c2e', -0.065, 0, -0.065, 0.065, 0.034, 0.075, 0.006)
            w.lathe('brass', [(0.056, 0.034), (0.056, 0.042), (0.050, 0.044), (0.048, 0.038), (0, 0.038)], 30, crease=36)
            for s in (-1, 1):
                w.tube('bright', bend([(s * 0.060, 0.034, 0), (s * 0.066, 0.110, 0), (s * 0.050, 0.205, 0), (s * 0.020, 0.222, 0)], 0.03, 4), 0.0028, 8)
            with w.push(move(0, 0.038, 0)):
                k_.jar(w, 0.040, 0.170, lit, 40)
                self.jars.append((w.at.copy(), 0.040, 0.170))
                if lit:
                    self.lamps.append((w.at @ np.array([0, 0.085, 0, 1]))[:3])
            for k in range(3):
                with w.push(move(-0.035 + k * 0.035, 0.018, 0.075) @ rot_x(90)):
                    w.lathe('ivory', [(0.009, 0), (0.008, 0.008), (0, 0.009)], 16, crease=40)

    def phones(self, w, x, z, turn):
        """Headphones, laid down."""
        with w.push(move(x, 0.030, z) @ rot_y(turn) @ rot_x(-82)):
            t = np.linspace(-0.15, np.pi + 0.15, 21)
            w.tube('black', [(0.080 * np.cos(q), 0.085 * np.sin(q) + 0.02, 0) for q in t], 0.0065, 10)
            w.tube('bright', [(0.088 * np.cos(q), 0.094 * np.sin(q) + 0.02, 0) for q in t[3:-3]], 0.002, 6)
            for s in (-1, 1):
                with w.push(move(s * 0.082, 0.0, 0) @ rot_z(-90 * s)):
                    w.lathe('leather', m_.soft([(0, -0.020), (0.032, -0.020), (0.042, -0.008), (0.040, 0.006), (0.030, 0.010)], 2), 28, crease=60)
                    w.lathe('case#2a2c2e', m_.soft([(0.034, 0.006), (0.034, 0.018), (0.022, 0.026), (0, 0.027)], 1), 28, crease=60)
        w.tube('rubber', bend([(x - 0.05, 0.004, z + 0.06), (x - 0.12, 0.004, z + 0.03), (x - 0.16, 0.004, z - 0.06), (x - 0.10, 0.004, z - 0.14)], 0.05, 7), 0.0024, 6)

    def paper(self, w, x, z, turn, kind, a=0.148, b=0.210, y=0.0006):
        """One printed sheet."""
        with w.push(move(x, y, z) @ rot_y(turn)):
            w.box('form', -a / 2, 0, -b / 2, a / 2, 0.0005, b / 2)
            self.forms.append((w.at @ move(0, 0.0005, 0), a, kind))

    def pile(self, w, x, z, n, turn=0.0, a=0.215, b=0.300, top=None):
        """Sheets that nobody has looked at."""
        for k in range(n):
            with w.push(move(x + float(self.rng.normal(0, 0.003)), k * 0.0042, z + float(self.rng.normal(0, 0.003))) @ rot_y(turn + float(self.rng.normal(0, 2.4)))):
                w.box('sheet', -a / 2, 0, -b / 2, a / 2, 0.0040, b / 2)
        if top is not None:
            self.paper(w, x, z, turn + 2, top, a, b, n * 0.0042 + 0.0006)

    def trays(self, w, x, z, turn, n=3):
        with w.push(move(x, 0, z) @ rot_y(turn)):
            for k in range(n):
                with w.push(move(0, 0.006 + k * 0.066, 0)):
                    m_.tray(w, 'wire', -0.125, 0.125, -0.165, 0.165, 0.030, 0.003)
                    for s in (-1, 1):
                        for t in (-1, 1):
                            w.tube('wire', [(s * 0.122, 0.0, t * 0.150), (s * 0.122, 0.066, t * 0.150)], 0.0026, 6)
                    for q in range((5, 2, 7)[k]):
                        with w.push(move(float(self.rng.normal(0, 0.002)), 0.004 + q * 0.0042, float(self.rng.normal(0, 0.003))) @ rot_y(float(self.rng.normal(0, 1.6)))):
                            w.box('sheet', -0.105, 0, -0.148, 0.105, 0.0040, 0.148)
                    m_.card(w, 0, 0.004, 0.1655, ('残す', '保留', '忘れる')[k], '', ink='#1a1a1c', wide=0.070, tall=0.024, stem=0.0, lean=0)

    def stamps(self, w, x, z):
        """Two stamps on a stand, a pad between them: keep, and forget."""
        with w.push(move(x, 0, z)):
            w.box('wood1', -0.075, 0, -0.030, 0.075, 0.012, 0.030, 0.003)
            for s in (-1, 1):
                with w.push(move(s * 0.048, 0.012, 0)):
                    w.box('wood2', -0.016, 0, -0.016, 0.016, 0.020, 0.016, 0.002)
                    w.lathe('wood2', m_.soft([(0.009, 0.020), (0.007, 0.034), (0.013, 0.056), (0.012, 0.070), (0, 0.074)], 2), 20, crease=60)
                    w.lathe('ink#a81a14' if s > 0 else 'ink#16306a', [(0.0135, 0.0685), (0, 0.0745)], 16)
            w.box('bright', -0.026, 0.012, -0.024, 0.026, 0.020, 0.024, 0.002)
            w.box('ink#5a0c0a', -0.022, 0.0198, -0.020, 0.022, 0.0206, 0.020)

    def cup(self, w, x, z, tone='#dcd8cc', saucer=True, turn=30):
        with w.push(move(x, 0, z) @ rot_y(turn)):
            if saucer:
                w.lathe('china' + tone, m_.soft([(0, 0.002), (0.034, 0.002), (0.066, 0.010), (0.070, 0.013), (0.066, 0.0125), (0.034, 0.006), (0, 0.005)], 2), 36, crease=60)
            y = 0.005 if saucer else 0.0
            w.lathe('china' + tone, m_.soft([(0, y), (0.022, y), (0.026, y + 0.004), (0.037, y + 0.030), (0.0405, y + 0.066), (0.0385, y + 0.066), (0.034, y + 0.030), (0.022, y + 0.008), (0, y + 0.007)], 2), 36, crease=60)
            w.lathe('tea', [(0.0365, y + 0.052), (0, y + 0.052)], 30)
            w.tube('china' + tone, bend([(0.036, y + 0.056, 0), (0.062, y + 0.056, 0), (0.060, y + 0.022, 0), (0.034, y + 0.020, 0)], 0.016, 5), 0.0034, 10)

    def pens(self, w, x, z):
        with w.push(move(x, 0, z)):
            w.lathe('leather', [(0, 0), (0.034, 0), (0.036, 0.095), (0.033, 0.095), (0.031, 0.006), (0, 0.006)], 26, crease=40)
            for k in range(8):
                a = self.rng.uniform(0, 2 * np.pi)
                c, s = np.cos(a), np.sin(a)
                m = ('tone#c8942a', 'tone#1c3050', 'tone#8a2018', 'black', 'bright')[k % 5]
                tip = (0.030 * c, float(self.rng.uniform(0.145, 0.175)), 0.030 * s)
                w.tube(m, [(-0.016 * c, 0.008, -0.016 * s), tip], 0.0036, 8)

    def photo(self, w, x, z, turn):
        """Turned to whoever sits here. The face has been cut out."""
        with w.push(move(x, 0, z) @ rot_y(turn) @ rot_x(-14)):
            w.box('wood2', -0.062, 0, -0.010, 0.062, 0.160, 0, 0.003)
            w.box('photo', -0.050, 0.014, 0, 0.050, 0.146, 0.0012)
            self.forms.append((w.at @ move(0, 0.080, 0.0012) @ rot_x(90), 0.100, 'photo'))
            w.beam('wood2', (0, 0.10, -0.010), (0, -0.012, -0.060), 0.022, 0.004, 0.001)

    def note(self, w, at, text, tone='#f0d848'):
        with w.push(at):
            w.grid('note' + tone, (-0.036, -0.036, 0.0008), (0.036, -0.036, 0.0008), (-0.036, 0.036, 0.0008), 6, 6, bend=lambda p, *_: p + np.stack([0 * p[:, 0], 0 * p[:, 0], 0.012 * np.clip((0.012 - p[:, 1]) / 0.048, 0, 1) ** 2], 1))
            self.notes.append((w.at @ move(0, 0, 0.004), text))

    def panes(self, w):
        from kit import Kit
        self.build(Kit())
        for m, r, h in self.jars:
            with w.push(m):
                k_.glasses(w, r, h)

    # ---- paint
    def age(self, s):
        import wear as a
        from wear import step
        from type import write
        k_.paint(s, self.seed)
        t = a.tints(s)
        x, y, z = s.P.T
        a.boards(s, 'top', self.seed + 1, (0.24, 0.135, 0.070), 0.38)
        a.boards(s, 'wood2', self.seed + 2, (0.10, 0.050, 0.028), 0.45)
        # two elbows have taken the varnish off
        for e in (-0.22, 0.20):
            s.lay(s.of('top') * np.exp(-(((x - e) / 0.10) ** 2 + ((z - 0.38) / 0.07) ** 2)) * 0.5, (0.34, 0.22, 0.13), 0.55)
        s.lay(s.of('trim'), (0.10, 0.055, 0.03), 0.4)
        s.lay(s.of('leg'), np.array([0.050, 0.054, 0.056]) * (0.8 + 0.4 * s.noise(0.06, 3))[:, None], 0.45, 0.3)
        case = s.of('case', 'key', 'ivory')
        s.lay(s.of('case', 'key'), t * (0.88 + 0.24 * s.noise(0.05, 4))[:, None], 0.5)
        s.high += case * (s.noise(0.0010, 5, 2) - 0.5) * 0.00004
        s.lay(s.of('ivory'), (0.62, 0.55, 0.40), 0.35)
        s.lay(s.of('bright'), np.array([0.55, 0.55, 0.56]) * (0.8 + 0.3 * s.noise(0.02, 6))[:, None], 0.25, 1.0)
        s.lay(s.of('shade'), t, 0.06)
        s.lay(s.of('inner'), (0.75, 0.72, 0.62), 0.3)
        s.lay(s.of('tube'), (0.9, 0.85, 0.7), 0.3)
        s.lay(s.of('china'), t * (0.95 + 0.1 * s.noise(0.02, 7))[:, None], 0.10)
        s.lay(s.of('tea'), (0.10, 0.035, 0.010), 0.03)
        s.lay(s.of('leather'), np.array([0.040, 0.024, 0.018]) * (0.7 + 0.6 * s.noise(0.01, 8))[:, None], 0.55)
        s.lay(s.of('ink'), t, 0.6)
        s.lay(s.of('sheet'), np.array([0.66, 0.63, 0.55]) * (0.86 + 0.2 * s.noise(0.02, 9))[:, None], 0.9)
        s.lay(s.of('note', 'leaf'), t * (0.9 + 0.2 * s.noise(0.02, 10))[:, None], 0.8)
        s.lay(s.of('crt'), (0.010, 0.013, 0.012), 0.06)
        s.lay(s.of('flat'), (0.008, 0.008, 0.010), 0.18)
        for m, a_, h_, draw, kind in self.screens:
            W = 1100
            H = int(W * h_ / a_)
            pic = a.label(W, H, draw)
            if kind == 'crt':
                pic[..., :3] *= (0.82 + 0.18 * np.sin(np.arange(H) * 2 * np.pi / 7))[:, None, None]
            s.stamp(pic, m[:3, 3], m[:3, 0], m[:3, 1], a_, depth=0.022, rough=0.08 if kind == 'crt' else 0.2, glow=0.62, wear=s.of(kind), steep=0.3)
        s.lay(s.of('form', 'photo'), (0.72, 0.70, 0.63), 0.85)
        for m, a_, kind in self.forms:
            W, H, draw = FORMS[kind]
            s.stamp(a.label(W, H, draw), m[:3, 3], m[:3, 0], -m[:3, 2], a_, depth=0.0012 if kind != 'photo' else 0.004, rough=0.8 if kind != 'photo' else 0.15, wear=s.of('photo' if kind == 'photo' else 'form'))
        for m, text in self.notes:
            s.stamp(a.label(300, 300, lambda d, w, h: [write(d, q, w / 2, 40 + 84 * k, 70, '#1c2a5a', 'yuji-mai', 400, middle=True) for k, q in enumerate(text.split('|'))]), m[:3, 3], m[:3, 0], m[:3, 1], 0.068, depth=0.012, rough=0.8, wear=s.of('note'))
        m_.cards(s)
        # rings of cups on the wood
        for k in range(4):
            cx, cz, r = self.rng.uniform(-0.6, 0.6), self.rng.uniform(-0.1, 0.35), 0.036
            s.lay(s.of('top') * np.exp(-((np.hypot(x - cx, z - cz) - r) / 0.0022) ** 2) * 0.55 * step(0.35, 0.6, s.noise(0.03, 20 + k)), (0.06, 0.028, 0.014), 0.3)
        a.scratches(s, s.of('top'), 160, seed=self.seed + 3, long=0.08)
        a.grime(s, 0.55)
        a.dust(s, 0.25)
        k_.warm(s, self.lamps, much=0.016)
        s.glow = np.maximum(s.glow, (s.of('tube')[:, None] * np.array([1.0, 0.86, 0.58]) + s.of('inner')[:, None] * np.array([0.55, 0.44, 0.26]) + s.of('shade')[:, None] * t * 0.9).astype(np.float32))


def _form(title, mark, tone):
    def draw(d, w, h):
        from type import write
        d.rectangle((0, 0, w, h), '#ebe6d6')
        write(d, title, w / 2, 34, 54, '#1b1c20', weight=800, middle=True)
        write(d, '記憶登記所', w - 230, 110, 30, '#1b1c20', weight=500)
        for k in range(9):
            y = 170 + k * 62
            d.line((40, y, w - 40, y), '#4a4c52', 3)
            write(d, ('氏名', '生年', '日付', '場所', '匂い', '音', '天気', '同席者', '理由')[k], 50, y + 12, 32, '#4a4c52', weight=500)
            if k != 7:
                d.line([(190 + q * 9, y + 36 + 10 * np.sin(q * 1.7 + k * 2) * np.cos(q * 0.6 + k)) for q in range(int(14 + (k * 7) % 22))], '#1c2a5a', 4)
        d.line((170, 170, 170, 728), '#4a4c52', 3)
        d.line((40, 728, w - 40, 728), '#4a4c52', 3)
        if mark:
            d.ellipse((w - 250, h - 230, w - 60, h - 40), outline=tone, width=9)
            write(d, mark, w - 155, h - 205, 118, tone, 'yuji-mai', 400, middle=True)
    return draw


def _photo(d, w, h):
    d.rectangle((0, 0, w, h), '#b8a684')
    d.rectangle((26, 26, w - 27, h - 27), '#8a9a98')
    d.rectangle((26, h * 0.62, w - 27, h - 27), '#5c6a5a')
    d.polygon([(26, h * 0.62), (w * 0.3, h * 0.38), (w * 0.52, h * 0.58), (w * 0.75, h * 0.42), (w - 27, h * 0.6), (w - 27, h * 0.66), (26, h * 0.66)], '#6a7c84')
    for x, r, c in ((0.36, 0.085, '#3a2c28'), (0.62, 0.070, '#7a3a30')):
        d.rounded_rectangle((w * x - w * r * 1.5, h * 0.52, w * x + w * r * 1.5, h * 0.90), 30, c)
        d.ellipse((w * x - w * r, h * 0.52 - w * r * 2.0, w * x + w * r, h * 0.52), '#c8a080' if x > 0.5 else '#0c0c0c')


FORMS = {'keep': (740, 1050, _form('保存願', '残', '#16306a')), 'forget': (740, 1050, _form('忘却願', '忘', '#a81a14')), 'blank': (740, 1050, _form('忘却願', '', '')), 'photo': (500, 660, _photo)}


def wave(head, lines, tone='#ffb050', dim='#a05a1c'):
    """What a terminal shows: one memory as a line that swings, and what is known of it."""
    def draw(d, w, h):
        from type import write
        d.rectangle((0, 0, w, h), '#0a0805')
        write(d, head, 40, 26, 62, tone, weight=700)
        d.line((36, 112, w - 36, 112), dim, 4)
        q = np.linspace(0, 1, 260)
        y = h * 0.40 + h * 0.17 * np.sin(q * 46) * np.exp(-((q - 0.42) / 0.20) ** 2) * np.cos(q * 9) + 7 * np.sin(q * 170)
        for k in range(11):
            d.line((40 + k * (w - 80) / 10, h * 0.20, 40 + k * (w - 80) / 10, h * 0.60), '#2a1a0a', 3)
        d.line([(40 + (w - 80) * a, b) for a, b in zip(q, y)], tone, 6)
        for k, t in enumerate(lines):
            write(d, t, 40, h * 0.64 + k * 62, 46, tone if k == 0 else dim, weight=500)
    return draw


def table(head, tone='#8fd0ff', dim='#3a6a90'):
    """A list of names with a mark for each."""
    def draw(d, w, h):
        from type import write
        d.rectangle((0, 0, w, h), '#060a10')
        d.rectangle((0, 0, w, 84), '#12304a')
        write(d, head, 30, 14, 52, '#e8f4ff', weight=700)
        for k in range(int((h - 110) / 54)):
            y = 104 + k * 54
            if k == 4:
                d.rectangle((14, y - 4, w - 15, y + 48), '#7a3a10')
            write(d, f'{4217 - k * 13:05d}', 30, y, 38, dim if k != 4 else '#ffe0b0', weight=500)
            write(d, k_.WHEN[(k * 5 + 3) % len(k_.WHEN)], 200, y, 38, tone if k != 4 else '#ffe0b0', weight=500)
            d.rectangle((w * 0.56, y + 14, w * 0.56 + (w * 0.24) * ((k * 37) % 100) / 100, y + 28), dim)
            write(d, ('残', '忘', '残', '保', '？')[k % 5], w - 90, y - 2, 42, ('#8fd0ff', '#ff7a5a', '#8fd0ff', '#d8c060', '#ffe0b0')[k % 5], weight=800)
    return draw
