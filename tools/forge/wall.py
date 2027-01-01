"""The Registry's wall of jars, in squares of three by three. Each file in art/props gives a seed and how many of the nine are awake."""
import numpy as np
import keep as k_
import stall as m_
from kit import ball, move, rot_x, rot_y, rot_z, rounded

A = 0.24
SCALE = k_.SCALE | {'steel': 0.6, 'back': 0.4, 'plate': 1.6, 'rib': 0.6}


class Wall:
    def __init__(self, seed, awake, gone=()):
        self.seed, self.awake, self.gone = seed, awake, gone
        self.jars, self.lamps, self.plates = [], [], []

    def build(self, w):
        rng = np.random.default_rng(self.seed)
        for q in (self.jars, self.lamps, self.plates, m_.CARDS):
            q.clear()
        H = 3 * A
        w.box('back', -H / 2, 0, 0.0, H / 2, H, 0.012)
        for k in range(4):
            x, y = -H / 2 + k * A, k * A
            w.box('rib', max(x - 0.010, -H / 2), 0, 0.012, min(x + 0.010, H / 2), H, 0.205, 0.0025)
            w.box('rib', -H / 2, max(y - 0.009, 0), 0.012, H / 2, min(y + 0.009, H), 0.200, 0.0025)
        for j in range(3):
            # the cable that feeds a row runs behind it
            w.tube('rubber', [(-H / 2, j * A + 0.212, 0.024), (H / 2, j * A + 0.212, 0.024)], 0.007, 8)
            for i in range(3):
                n = j * 3 + i
                with w.push(move(-H / 2 + (i + 0.5) * A, j * A + 0.009, 0)):
                    with w.push(move(0, 0, 0.100)):
                        w.lathe('brass', [(0.060, 0), (0.060, 0.007), (0.054, 0.010), (0.046, 0.010), (0.046, 0.004), (0, 0.004)], 30, crease=36)
                    # a lip with a number on it, a switch, a tiny lamp
                    w.box('plate', -0.034, 0.002, 0.1965, 0.034, 0.020, 0.1995, 0.0008)
                    self.plates.append((w.at.copy(), int(rng.integers(100000, 999999))))
                    with w.push(move(0.080, 0.011, 0.191) @ rot_x(90)):
                        w.lathe('brass', [(0.0075, 0), (0.0075, 0.007), (0, 0.007)], 14)
                        w.beam('steel', (0, 0.006, 0), (0, 0.021, -0.006 if n % 2 else 0.006), 0.0036, 0.0036, 0.001)
                    with w.push(move(-0.080, 0.011, 0.191) @ rot_x(90)):
                        w.lathe('brass', [(0.0065, 0), (0.0065, 0.006), (0.0050, 0.006)], 14)
                        ball(w, 'hot' if n in self.awake else 'eye', 0.0048, (0, 0.0062, 0), 10)
                    w.tube('cord', [(0.0, 0.205, 0.030), (0.01, 0.200, 0.060), (0.004, 0.195, 0.090), (0, 0.188, 0.100)], 0.0026, 6)
                    if n in self.gone:
                        # somebody came for it
                        m_.card(w, 0.0, 0.020, 0.150, '返却済', str(int(rng.integers(1, 12))) + '月', wide=0.090, tall=0.050, lean=-16, stem=0.0, turn=float(rng.normal(0, 8)))
                        continue
                    with w.push(move(0, 0.006, 0.100)):
                        k_.jar(w, 0.046, 0.180, n in self.awake, float(rng.uniform(0, 360)), fine=126)
                        self.jars.append(w.at.copy())
                        if n in self.awake:
                            self.lamps.append((w.at @ np.array([0, 0.09, 0, 1]))[:3])

    def panes(self, w):
        from kit import Kit
        self.build(Kit())
        for m in self.jars:
            with w.push(m):
                k_.glasses(w, 0.046, 0.180)

    def age(self, s):
        import wear as a
        from type import write
        k_.paint(s, self.seed)
        s.lay(s.of('back'), np.array([0.030, 0.030, 0.033]) * (0.7 + 0.6 * s.noise(0.05, 1))[:, None], 0.6, 0.3)
        rib = s.of('rib')
        s.lay(rib, np.array([0.050, 0.051, 0.055]) * (0.75 + 0.5 * s.noise(0.06, 2))[:, None], 0.38, 0.7)
        a.chips(s, rib, seed=self.seed + 7, much=0.4, size=0.007, thick=0.00008, bare=(0.30, 0.29, 0.28))
        s.lay(s.of('steel'), (0.5, 0.5, 0.5), 0.3, 1.0)
        s.lay(s.of('plate'), (0.50, 0.33, 0.12), 0.35, 1.0)
        s.lay(s.of('eye'), (0.05, 0.02, 0.015), 0.15)
        for m, n in self.plates:
            s.stamp(a.label(340, 90, lambda d, w, h: write(d, str(n), w / 2, 2, 78, '#1a0e04', weight=800, middle=True)), (m @ np.array([0, 0.011, 0.1995, 1]))[:3], (1, 0, 0), (0, 1, 0), 0.066, depth=0.002, rough=0.6, wear=s.of('plate'))
        m_.cards(s)
        a.grime(s, 0.6)
        a.dust(s, 0.6)
        k_.warm(s, self.lamps, much=0.022)
