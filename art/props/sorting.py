"""Where memories come in: parcels get opened, weighed, looked through, and sorted into keep, give back and forget. 1.80 x 1.40 m, the top at 0.74 m. Two people stand at it, at +z and -z. See sorting.md."""
import numpy as np
import keep as k_
import stall as m_
from clerk import SCALE as OTHERS, Desk, table
from kit import ball, bend, move, rot_x, rot_y, rot_z

EYES = [((1.35, 1.75, 1.75), (0, 0.80, 0), 48), ((0.1, 1.45, 1.15), (-0.20, 0.80, 0), 50), ((-1.5, 1.45, -1.5), (0, 0.72, 0), 46)]
BEVEL, NEAR, FAR, GLOW = 0.0015, 0.03, 0.12, 2.2
SCALE = OTHERS | {'zinc': 0.7, 'mat': 0.8, 'craft': 0.9, 'foam': 0.5, 'milk': 0.9, 'under': 0.4, 'bin': 0.6}
T = 0.740


def parcel(me, w, a, h, b, who, opened=False):
    """Brown board, tape, a label that somebody wrote by hand."""
    m = 'craft'
    if not opened:
        w.box(m, -a / 2, 0, -b / 2, a / 2, h, b / 2, 0.003)
        w.box('tape', -0.024, h * 0.72, b / 2 - 0.001, 0.024, h + 0.0006, b / 2 + 0.0006); w.box('tape', -0.024, h - 0.001, -b / 2, 0.024, h + 0.0006, b / 2)
        w.box('tape', -0.024, h * 0.72, -b / 2 - 0.0006, 0.024, h + 0.0006, -b / 2 + 0.001)
    else:
        q = 0.004
        for x0, z0, x1, z1 in ((-a / 2, -b / 2, a / 2, -b / 2 + q), (-a / 2, b / 2 - q, a / 2, b / 2), (-a / 2, -b / 2, -a / 2 + q, b / 2), (a / 2 - q, -b / 2, a / 2, b / 2)):
            w.box(m, x0, 0, z0, x1, h, z1)
        w.box(m, -a / 2, 0, -b / 2, a / 2, q, b / 2)
        for s, lean in ((-1, 128), (1, 112)):
            with w.push(move(s * a / 2, h, 0) @ rot_z(-s * (lean - 90))):
                w.box(m, min(0, s * 0.004), -0.002, -b / 2, max(0, s * 0.004), a * 0.48, b / 2)
        for s, lean in ((-1, 134), (1, 142)):
            with w.push(move(0, h, s * b / 2) @ rot_x(s * (lean - 90))):
                w.box(m, -a / 2, -0.002, min(0, s * 0.004), a / 2, a * 0.40, max(0, s * 0.004))
    m_.card(w, -a * 0.14, h * 0.20, b / 2 + 0.0004, who, k_.name(me.rng), ink='#1c2a5a', wide=min(a * 0.50, 0.13), tall=min(h * 0.55, 0.085), stem=0.0, lean=0)


def foam(w, x0, x1, z0, z1, y, holes, r=0.043):
    """A sheet with round places for jars."""
    w.box('foam', x0, 0, z0, x1, y, z1, 0.004)
    for x, z in holes:
        with w.push(move(x, y + 0.0006, z)):
            w.lathe('black', [(r, 0), (0, 0)], 26)
            w.lathe('foam', [(r + 0.004, -0.002), (r + 0.003, 0.001), (r, 0)], 26)


class Table(Desk):
    def build(self, w):
        for q in (self.screens, self.forms, self.jars, self.lamps, self.notes, self.keys, m_.CARDS):
            q.clear()
        self.rng = rng = np.random.default_rng(self.seed)
        k_.COUNT[0] = self.seed
        w.box('zinc', -0.90, T - 0.040, -0.70, 0.90, T, 0.70, 0.006)
        for s in (-1, 1):
            for t in (-1, 1):
                w.box('leg', s * 0.84 - 0.022, 0.03, t * 0.64 - 0.022, s * 0.84 + 0.022, T - 0.04, t * 0.64 + 0.022, 0.004)
                with w.push(move(s * 0.84, 0, t * 0.64)):
                    w.lathe('black', [(0.026, 0), (0.026, 0.008), (0.010, 0.014), (0.010, 0.032)], 20, crease=40)
            w.box('leg', s * 0.84 - 0.016, 0.16, -0.64, s * 0.84 + 0.016, 0.20, 0.64, 0.004)
        for t in (-1, 1):
            w.box('leg', -0.84, 0.16, t * 0.64 - 0.016, 0.84, 0.20, t * 0.64 + 0.016, 0.004)
        for k in range(12):      # the lower deck, slats
            z = -0.60 + k * 0.109
            w.box('wood1', -0.83, 0.196, z - 0.046, 0.83, 0.212, z + 0.046, 0.002)
        # a rail over the middle, with two lamps and a roll of tape on a string
        for s in (-1, 1):
            w.tube('bright', [(s * 0.86, T, 0), (s * 0.86, T + 0.86, 0)], 0.014, 14)
            with w.push(move(s * 0.86, T, 0)):
                w.lathe('bright', [(0.040, 0), (0.040, 0.006), (0.016, 0.010)], 24, crease=40)
        w.tube('bright', [(-0.89, T + 0.86, 0), (0.89, T + 0.86, 0)], 0.014, 14)
        for x in (-0.45, 0.42):
            with w.push(move(x, T + 0.80, 0)):
                w.tube('bright', [(0, 0.06, 0), (0, 0.02, 0)], 0.004, 8)
                w.lathe('enamel#1c3a30', m_.soft([(0.018, 0.045), (0.034, 0.030), (0.060, 0.010), (0.135, -0.050), (0.137, -0.056)], 2), 40, crease=60)
                w.lathe('inner', [(0.134, -0.0555), (0.057, 0.006), (0.0, 0.016)], 40, crease=60)
                ball(w, 'tube', 0.030, (0, -0.018, 0), 20, (1, 1.15, 1))
                self.lamps.append((w.at @ np.array([0, -0.03, 0, 1]))[:3])
        with w.push(move(0, T + 0.001, 0)):
            self.fill(self, w)

    def age(self, s):
        import wear as a
        from wear import step
        super().age(s)
        seed = self.seed + 40
        q = s.of('zinc')
        s.lay(q, np.array([0.36, 0.37, 0.375]) * (0.72 + 0.5 * s.noise(0.05, seed, 3))[:, None], 0.30 + 0.25 * s.noise(0.03, seed + 1), 0.92)
        a.scratches(s, q, 420, seed=seed + 2, long=0.12)
        s.lay(s.of('mat'), np.array([0.025, 0.075, 0.055]) * (0.85 + 0.3 * s.noise(0.02, seed + 3))[:, None], 0.7)
        x, y, z = s.P.T
        line = np.maximum(np.abs(np.mod(x / 0.02 + 0.5, 1) - 0.5) < 0.014, np.abs(np.mod(z / 0.02 + 0.5, 1) - 0.5) < 0.014)
        s.lay(s.of('mat') * line * 0.6, (0.20, 0.42, 0.34), 0.7)
        c = s.of('craft')
        s.lay(c, np.array([0.34, 0.215, 0.115]) * (0.80 + 0.22 * s.noise(0.05, seed + 4, 3) + 0.14 * s.noise(0.0014, seed + 5, 2, stretch=(1, 14, 14)))[:, None], 0.85)
        s.lay(c * step(0.35, 0.8, s.edge) * 0.5, (0.50, 0.36, 0.22), 0.9)
        f = s.of('foam')
        pore = s.noise(0.0016, seed + 6, 2)
        s.lay(f, np.array([0.055, 0.058, 0.064]) * (0.6 + 0.9 * pore)[:, None], 0.95)
        s.high += f * (pore - 0.5) * 0.0006
        s.lay(s.of('milk'), (0.85, 0.88, 0.90), 0.25)
        s.glow = np.maximum(s.glow, (s.of('milk')[:, None] * np.array([0.52, 0.58, 0.60])).astype(np.float32))


def fill(me, w):
    rng = me.rng
    w.box('mat', -0.34, 0, 0.16, 0.26, 0.003, 0.58, 0.001)
    # the scales: what a memory weighs
    with w.push(move(-0.62, 0, 0.36) @ rot_y(22)):
        w.box('enamel#c4c0b0', -0.15, 0.012, -0.14, 0.15, 0.085, 0.17, 0.012)
        for x in (-0.12, 0.12):
            for z in (-0.11, 0.13):
                with w.push(move(x, 0, z)):
                    w.lathe('black', [(0.014, 0), (0.012, 0.014)], 16)
        w.lathe('bright', [(0.030, 0.084), (0.030, 0.100)], 20)
        w.lathe('bright', m_.soft([(0, 0.100), (0.135, 0.100), (0.145, 0.106), (0.145, 0.110), (0.132, 0.106), (0, 0.106)], 1), 48, crease=50)
        with w.push(move(0, 0.050, 0.171)):
            w.box('crt', -0.070, -0.022, 0, 0.070, 0.022, 0.002)
            me.screens.append((w.at @ move(0, 0, 0.002), 0.136, 0.042, grams, 'flat'))
        with w.push(move(0.010, 0.106, 0.0)):
            k_.jar(w, 0.040, 0.165, True, 20); me.jars.append((w.at.copy(), 0.040, 0.165)); me.lamps.append((w.at @ np.array([0, 0.08, 0, 1]))[:3])
    # the box that is open now, and its jars in foam
    with w.push(move(-0.02, 0.003, 0.36) @ rot_y(-7)):
        parcel(me, w, 0.34, 0.13, 0.25, '登記所 御中', True)
        at = [(x, z) for x in (-0.105, 0, 0.105) for z in (-0.055, 0.055)]
        with w.push(move(0, 0.005, 0)):
            foam(w, -0.165, 0.165, -0.120, 0.120, 0.070, at)
        for k, (x, z) in enumerate(at):
            if k == 3:
                continue
            with w.push(move(x, 0.030, z)):
                lit = k != 4
                k_.jar(w, 0.040, 0.165, lit, k * 50); me.jars.append((w.at.copy(), 0.040, 0.165))
                if lit:
                    me.lamps.append((w.at @ np.array([0, 0.10, 0, 1]))[:3])
    # a table of light to see through them, and a glass on an arm
    with w.push(move(0.56, 0, 0.34) @ rot_y(-10)):
        w.box('case#2c2e30', -0.20, 0, -0.15, 0.20, 0.034, 0.15, 0.005)
        w.box('milk', -0.185, 0.033, -0.135, 0.185, 0.0355, 0.135)
        with w.push(move(-0.03, 0.077, 0.02) @ rot_y(25) @ rot_z(-90) @ move(0, -0.08, 0)):
            k_.jar(w, 0.040, 0.165, False, 10); me.jars.append((w.at.copy(), 0.040, 0.165))
        for k in range(5):
            w.box('tone#3a1c10', -0.15 + k * 0.062, 0.0356, -0.115, -0.15 + k * 0.062 + 0.050, 0.0372, -0.078)
            w.box('tone#a06a34', -0.15 + k * 0.062 + 0.008, 0.0371, -0.110, -0.15 + k * 0.062 + 0.042, 0.0375, -0.083)
        w.tube('bright', bend([(0.17, 0.03, -0.14), (0.17, 0.26, -0.14), (0.02, 0.30, -0.02)], 0.03, 5), 0.006, 10)
        with w.push(move(0.0, 0.295, -0.005) @ rot_x(16)):
            t = np.linspace(0, 2 * np.pi, 37)[:-1]
            w.tube('black', [(0.060 * np.cos(q), 0, 0.060 * np.sin(q)) for q in t], 0.007, 10, closed=True)
            me.lens = w.at.copy()
    # three trays: keep, give back, forget
    for k, (word, tint, n) in enumerate((('残す', '#16506a', 5), ('返す', '#2c5a34', 2), ('忘れる', '#7a1c14', 7))):
        with w.push(move(-0.60 + k * 0.40, 0, -0.42) @ rot_y(180)):
            m_.tray(w, 'enamel' + tint, -0.17, 0.17, -0.19, 0.19, 0.075, 0.004)
            m_.card(w, 0, 0.012, 0.1905, word, '', ink='#1a1a1c', wide=0.12, tall=0.052, stem=0.0, lean=0)
            for i in range(n):
                x, z = -0.115 + (i % 3) * 0.115, -0.11 + (i // 3) * 0.11
                with w.push(move(x + float(rng.normal(0, 0.008)), 0.0042, z + float(rng.normal(0, 0.008)))):
                    lit = k != 2
                    k_.jar(w, 0.038, 0.155, lit, i * 70); me.jars.append((w.at.copy(), 0.038, 0.155))
                    if lit:
                        me.lamps.append((w.at @ np.array([0, 0.08, 0, 1]))[:3])
    # shut parcels wait at the other end
    for x, z, turn, a, h, b, y, who in ((0.66, -0.36, 8, 0.30, 0.20, 0.24, 0, '記憶登記所'), (0.64, -0.37, -14, 0.24, 0.12, 0.20, 0.20, '兄より'), (0.665, -0.35, 20, 0.16, 0.08, 0.12, 0.32, '返送')):
        with w.push(move(x, y, z) @ rot_y(180 + turn)):
            parcel(me, w, a, h, b, who)
    me.stamps(w, 0.29, 0.09)
    me.paper(w, 0.30, 0.52, -12, 'blank'); me.paper(w, 0.315, 0.50, 6, 'forget', y=0.0014)
    me.pens(w, -0.36, 0.06)
    # tape in its holder, a knife, scissors' worth of gloves
    with w.push(move(-0.20, 0, 0.05) @ rot_y(-16)):
        w.box('case#2a2c2e', -0.075, 0, -0.030, 0.085, 0.022, 0.030, 0.006)
        for s in (-1, 1):
            w.box('case#2a2c2e', -0.060, 0.016, min(s * 0.030, s * 0.024), 0.0, 0.062, max(s * 0.030, s * 0.024), 0.005)
        with w.push(move(-0.030, 0.058, 0) @ rot_x(90) @ move(0, -0.022, 0)):
            w.lathe('tape', [(0.026, 0), (0.050, 0), (0.050, 0.044), (0.026, 0.044)], 36, crease=40); w.lathe('page', [(0.026, 0.044), (0.023, 0.044), (0.023, 0), (0.026, 0)], 30, crease=40)
        w.box('bright', 0.078, 0.018, -0.024, 0.088, 0.032, 0.024, 0.001)
    with w.push(move(0.10, 0.0035, 0.53) @ rot_y(28)):
        w.box('tone#d8a020', -0.075, 0, -0.009, 0.030, 0.013, 0.009, 0.004)
        w.box('bright', 0.030, 0.006, -0.006, 0.066, 0.0072, 0.006)
    me.cup(w, -0.84 + 0.05, 0.10, '#8a3a2a', False, 60)
    me.flat(w, 0.05, -0.08, 180, table('受付  本日 312'), 0.36, 0.22)
    # below: boxes, rolls of foam and a wire bin with empty glasses
    with w.push(move(0, 0.212 - T - 0.001, 0)):
        for x, z, a, h, b in ((-0.55, 0.30, 0.42, 0.26, 0.34), (-0.56, -0.28, 0.36, 0.22, 0.30)):
            with w.push(move(x, 0, z) @ rot_y(float(rng.uniform(-6, 6)) + (180 if z < 0 else 0))):
                k_.carton(w, rng, a, h, b)
        for k, (y, z) in enumerate(((0.085, 0.42), (0.085, 0.24), (0.240, 0.33))):
            with w.push(move(0.05, y, z) @ rot_z(90)):
                w.lathe('foam', [(0.022, -0.26), (0.085, -0.26), (0.085, 0.26), (0.022, 0.26)], 34, crease=40)
                w.lathe('page', [(0.022, 0.26), (0.018, 0.26), (0.018, -0.26), (0.022, -0.26)], 20, crease=40)
        with w.push(move(0.58, 0, 0.28)):
            k_.basket(w, 0.40, 0.24, 0.46)
            for k in range(14):
                with w.push(move(float(rng.uniform(-0.13, 0.13)), 0.050 + 0.075 * (k // 6), float(rng.uniform(-0.10, 0.10))) @ rot_y(float(rng.uniform(0, 360))) @ rot_z(90 + float(rng.uniform(-14, 14))) @ move(0, -0.08, 0)):
                    k_.jar(w, 0.038, 0.155, False, 0); me.jars.append((w.at.copy(), 0.038, 0.155))
        for k in range(4):
            with w.push(move(0.30, k * 0.012, -0.30) @ rot_y(float(rng.normal(0, 3)))):
                w.box('craft', -0.30, 0, -0.22, 0.30, 0.0112, 0.22, 0.002)


def grams(d, w, h):
    from type import write
    d.rectangle((0, 0, w, h), '#12180c')
    write(d, '21.0 g', w / 2, h * 0.12, int(h * 0.66), '#b8f060', weight=700, middle=True)


D = Table(fill, 52)
build, age = D.build, D.age


def panes(w):
    D.panes(w)
    with w.push(D.lens):
        w.lathe('pane', [(0.056, 0.0), (0.030, 0.006), (0, 0.008)], 28)
