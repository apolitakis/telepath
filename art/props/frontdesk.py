"""What stands on the Registry's front desk: a bell, a machine for numbers, lilies, a book for visitors, badges, and a sign that says today's forgetting is over. 1.70 x 0.50 m, origin on the desk. Visitors stand at +z. See clerk.md."""
import numpy as np
import keep as k_
import stall as m_
from clerk import SCALE as OTHERS, Desk
from kit import Kit, ball, bend, move, rot_x, rot_y, rot_z

EYES = [((0.75, 0.62, 1.15), (0, 0.13, 0), 50), ((-0.35, 0.42, 0.70), (-0.38, 0.12, 0), 50), ((0.5, 0.5, 0.75), (0.45, 0.12, 0), 50)]
BEVEL, NEAR, FAR, GLOW = 0.0012, 0.03, 0.10, 2.2
SCALE = OTHERS | {'stem': 0.6, 'petal': 1.1, 'vase': 0.8, 'badge': 1.6, 'digit': 1.4, 'acryl': 0.8, 'slip': 1.2}


def lily(w, rng, x, z, h, lean, turn, closed):
    with w.push(move(x, 0, z)):
        c, s = np.cos(np.radians(turn)), np.sin(np.radians(turn))
        tip = np.array([lean * c, h, lean * s])
        path = [(0, 0.03, 0), (lean * 0.25 * c, h * 0.5, lean * 0.25 * s), tuple(tip)]
        t = np.linspace(0, 1, 12)[:, None]
        line = (1 - t) ** 2 * np.array(path[0]) + 2 * t * (1 - t) * np.array(path[1]) + t ** 2 * np.array(path[2])
        w.tube('stem#2a5a2c', line, 0.0030, 8)
        for k in range(5):      # leaves go up the stem
            q = 3 + k * 1.5
            at, a = line[int(q)], rng.uniform(0, 2 * np.pi)
            out, side = np.array([np.cos(a), 0, np.sin(a)]), np.array([-np.sin(a), 0, np.cos(a)])
            r = np.linspace(0, 1, 8)[:, None]
            mid = at + out * 0.085 * r + np.array([0, 0.05, 0]) * np.sin(r * 2.2)
            b = side * 0.0095 * np.sin(np.clip(r * np.pi, 0.15, np.pi))
            for i in range(7):
                w.quad('leaf#2c6430', mid[i] - b[i], mid[i] + b[i], mid[i + 1] + b[i + 1], mid[i + 1] - b[i + 1])
                e = np.array([0, 0.0006, 0])
                w.quad('leaf#234e28', mid[i + 1] - b[i + 1] - e, mid[i + 1] + b[i + 1] - e, mid[i] + b[i] - e, mid[i] - b[i] - e)
        with w.push(move(*tip) @ rot_y(-turn) @ rot_z(-52 if not closed else -24)):
            if closed:
                w.lathe('petal#dfe6c8', m_.soft([(0.004, 0), (0.012, 0.03), (0.011, 0.065), (0, 0.088)], 2), 18, crease=70)
                return
            for k in range(6):
                with w.push(rot_y(60 * k)):
                    wide = 0.019 if k % 2 else 0.014
                    r = np.linspace(0, 1, 11)
                    rad = 0.006 + 0.075 * r ** 1.7
                    up = 0.095 * np.sin(r * 1.85)
                    half = wide * np.sin(np.clip(0.28 + r * 2.86, 0, np.pi)) + 0.0005
                    for i in range(10):
                        for s0, s1 in ((-1, 0), (0, 1)):
                            p = lambda j, v: (rad[j], up[j] - 0.005 * (1 - abs(v)) , half[j] * v)
                            w.quad('petal#f2eee2', p(i, s0), p(i + 1, s0), p(i + 1, s1), p(i, s1))
                            d = lambda j, v: (rad[j] + 0.0004, up[j] - 0.005 * (1 - abs(v)) - 0.0007, half[j] * v)
                            w.quad('petal#e4e6cc', d(i, s1), d(i + 1, s1), d(i + 1, s0), d(i, s0))
            for k in range(6):
                a = np.radians(60 * k + 20)
                e = (0.022 * np.cos(a), 0.085, 0.022 * np.sin(a))
                w.tube('stem#a8b870', bend([(0.002 * np.cos(a), 0.02, 0.002 * np.sin(a)), (0.010 * np.cos(a), 0.06, 0.010 * np.sin(a)), e], 0.02, 3), 0.0009, 5)
                ball(w, 'tone#8a3a0c', 0.0032, e, 8, (1, 0.6, 2.2))


def fill(me, w):
    rng = me.rng
    # the sign: a folded strip of acryl
    with w.push(move(-0.02, 0, 0.13)):
        w.box('black', -0.17, 0, -0.035, 0.17, 0.014, 0.035, 0.003)
        w.box('acryl', -0.160, 0.012, -0.004, 0.160, 0.170, 0.004, 0.002)
        me.sign = w.at @ move(0, 0.091, 0.004)
    # numbers: a machine with a paper tongue, and the number that is being served
    with w.push(move(0.34, 0, 0.06) @ rot_y(-10)):
        w.box('case#a82a1c', -0.065, 0, -0.065, 0.065, 0.20, 0.065, 0.014)
        w.box('case#1c1d1f', -0.050, 0.118, 0.060, 0.050, 0.178, 0.067, 0.003)
        w.box('crt', -0.044, 0.123, 0.0665, 0.044, 0.173, 0.0678)
        me.screens.append((w.at @ move(0, 0.148, 0.0678), 0.086, 0.048, number, 'crt'))
        w.box('black', -0.036, 0.074, 0.0645, 0.036, 0.082, 0.0662)
        w.grid('slip', (-0.030, 0.0, 0.0), (0.030, 0, 0), (-0.030, 0.06, 0), 2, 14, bend=lambda p, *_: np.stack([p[:, 0], 0.078 - 0.9 * p[:, 1] ** 1.0 * np.sin(p[:, 1] * 18), 0.066 + 0.030 * np.sin(p[:, 1] * 24)], 1))
        w.twin('slip')
    # the bell
    with w.push(move(0.17, 0, 0.17)):
        w.lathe('black', [(0.040, 0), (0.040, 0.006), (0.030, 0.012), (0, 0.012)], 34, crease=40)
        w.lathe('brass', m_.soft([(0.041, 0.014), (0.038, 0.030), (0.022, 0.044), (0.006, 0.048)], 2) + [(0.006, 0.054)], 44, crease=70)
        w.lathe('brass', m_.soft([(0.003, 0.048), (0.003, 0.058), (0.009, 0.061), (0.006, 0.067), (0, 0.068)], 1), 20, crease=60)
    # lilies, in a tall vase
    with w.push(move(-0.66, 0, -0.06)):
        w.lathe('vase', m_.soft([(0, 0), (0.046, 0), (0.060, 0.050), (0.050, 0.130), (0.030, 0.185), (0.036, 0.215)], 3) + [(0.033, 0.215), (0.028, 0.18), (0, 0.17)], 44, crease=70)
        with w.push(move(0, 0.15, 0)):
            for k, (h, lean, turn) in enumerate(((0.34, 0.10, 20), (0.40, 0.05, 130), (0.30, 0.13, 95), (0.33, 0.12, 215), (0.27, 0.12, 320), (0.43, 0.03, 260), (0.36, 0.10, 60))):
                lily(w, rng, 0.010 * np.cos(k * 2), 0.010 * np.sin(k * 2), h, lean, turn, k in (1, 5))
    for k in range(4):      # one has begun to fall
        with w.push(move(-0.52 + 0.05 * k, 0.0012, 0.08 + 0.03 * (k % 2)) @ rot_y(70 * k)):
            w.grid('petal#efe6d0', (-0.024, 0, 0.010), (0.024, 0, 0.010), (-0.024, 0, -0.010), 8, 4, bend=lambda p, *_: np.stack([p[:, 0], 0.005 * (p[:, 0] / 0.024) ** 2, p[:, 2] * (1 - (p[:, 0] / 0.0245) ** 2) ** 0.5], 1)); w.twin('petal#efe6d0')
            break
    # the visitors' book, a pen on a chain
    with w.push(move(-0.36, 0, 0.10) @ rot_y(6)):
        for s in (-1, 1):
            w.box('leather', s * 0.002, 0, -0.105, s * 0.152, 0.004, 0.105, 0.001)
            w.box('sheet', s * 0.003, 0.004, -0.100, s * 0.146, 0.016 if s < 0 else 0.011, 0.100, 0.001)
        me.book = [(w.at @ move(-0.0745, 0.0162, 0), 0.138), (w.at @ move(0.0745, 0.0112, 0), 0.138)]
        w.tube('tone#101014', [(0.03, 0.0155, 0.06), (0.125, 0.0155, -0.03)], 0.0042, 10)
    with w.push(move(-0.20, 0, -0.10)):
        w.lathe('brass', [(0.018, 0), (0.016, 0.010), (0.005, 0.014), (0, 0.014)], 24, crease=50)
        t = np.linspace(0, 1, 60)
        for q in t:
            ball(w, 'brass', 0.0016, (-0.005 - 0.035 * q + 0.014 * np.sin(q * 9), 0.0016 + 0.014 * (1 - q) ** 6 + 0.0125 * float(np.clip((q - 0.38) / 0.12, 0, 1)) + 0.003 * q ** 4, 0.012 + 0.155 * q), 6)
    # badges for those who go in, in a tray
    with w.push(move(0.58, 0, 0.08) @ rot_y(-6)):
        m_.tray(w, 'wood2', -0.125, 0.125, -0.085, 0.085, 0.026, 0.006)
        me.badges = []
        for k in range(7):
            x, z = -0.080 + (k % 4) * 0.054, -0.038 + (k // 4) * 0.072
            with w.push(move(x + float(rng.normal(0, 0.003)), 0.0065 + 0.0022 * (k % 2), z) @ rot_y(float(rng.normal(0, 9)))):
                w.box('badge', -0.0245, 0, -0.0335, 0.0245, 0.0018, 0.0335, 0.0005)
                w.box('bright', -0.006, 0.0018, -0.036, 0.006, 0.0050, -0.027, 0.001)
                me.badges.append((w.at @ move(0, 0.0019, 0.002), k + 1))
    me.cup(w, 0.76, -0.10, '#dcd8cc', True, 120)


def number(d, w, h):
    from type import write
    d.rectangle((0, 0, w, h), '#140604'); write(d, '312', w / 2, -h * 0.03, int(h * 0.92), '#ff5a30', weight=800, middle=True)


class Front(Desk):
    def build(self, w):
        for q in (self.screens, self.forms, self.jars, self.lamps, self.notes, self.keys, m_.CARDS):
            q.clear()
        self.rng = np.random.default_rng(self.seed)
        k_.COUNT[0] = self.seed
        self.fill(self, w)

    def age(self, s):
        import wear as a
        from type import write
        super().age(s)
        t = a.tints(s)
        s.lay(s.of('stem'), t, 0.5)
        p = s.of('petal')
        s.lay(p, t * (0.92 + 0.12 * s.noise(0.004, 5, 2))[:, None], 0.55)
        s.lay(s.of('vase'), np.array([0.035, 0.065, 0.085]) * (0.5 + 1.0 * s.noise(0.02, 6, 3))[:, None], 0.10)
        s.lay(s.of('slip'), (0.78, 0.76, 0.70), 0.85)
        s.lay(s.of('acryl'), (0.72, 0.72, 0.70), 0.12)
        def sign(d, w, h):
            d.rectangle((0, 0, w, h), '#f2efe6'); d.rectangle((0, 0, w, h * 0.17), '#1c2a5a')
            write(d, '記憶登記所  MEMORY REGISTRY', w / 2, h * 0.015, int(h * 0.12), '#f2efe6', weight=700, middle=True)
            write(d, '本日の忘却は', w / 2, h * 0.21, int(h * 0.20), '#16171a', weight=800, middle=True); write(d, '終了しました', w / 2, h * 0.42, int(h * 0.20), '#16171a', weight=800, middle=True)
            write(d, 'FORGETTING HAS ENDED FOR TODAY', w / 2, h * 0.685, int(h * 0.10), '#16171a', weight=700, middle=True)
            write(d, '思い出す方はお待ちください  To remember, please wait', w / 2, h * 0.845, int(h * 0.07), '#5a5c62', weight=500, middle=True)
        s.stamp(a.label(1100, 540, sign), self.sign[:3, 3], self.sign[:3, 0], self.sign[:3, 1], 0.312, depth=0.003, rough=0.15, wear=s.of('acryl'))
        for i, (m, wide) in enumerate(self.book):
            def page(d, w, h, i=i):
                d.rectangle((0, 0, w, h), '#ece6d4')
                for k, head in enumerate(('お名前', '何をお忘れですか')):
                    write(d, head, 30 + k * w * 0.36, 16, 34, '#3a3c42', weight=600)
                for k in range(13):
                    y = 78 + k * 62
                    d.line((20, y, w - 20, y), '#9a968a', 3)
                    if i == 0 or k < 4:
                        for x0, n in ((30, 9), (w * 0.38, 12 + (k * 5) % 14)):
                            d.line([(x0 + q * 15, y + 34 + 12 * np.sin(q * 1.9 + k * 2.3 + i) * np.cos(q * 0.7 + k)) for q in range(n)], '#1c2a5a', 5)
                d.line((w * 0.36, 10, w * 0.36, h - 20), '#9a968a', 3)
            s.stamp(a.label(620, 890, page), m[:3, 3], m[:3, 0], -m[:3, 2], wide, depth=0.0012, rough=0.85, wear=s.of('sheet'))
        s.lay(s.of('badge'), (0.75, 0.75, 0.72), 0.25)
        for m, n in self.badges:
            def badge(d, w, h, n=n):
                d.rectangle((0, 0, w, h), '#f0eee6'); d.rectangle((0, 0, w, h * 0.24), '#a81a14')
                write(d, '来訪者', w / 2, h * 0.03, int(h * 0.15), '#f0eee6', weight=700, middle=True); write(d, str(n), w / 2, h * 0.26, int(h * 0.52), '#16171a', weight=800, middle=True)
            s.stamp(a.label(300, 400, badge), m[:3, 3], m[:3, 0], -m[:3, 2], 0.047, depth=0.0015, rough=0.25, wear=s.of('badge'))


D = Front(fill, 95)
build, age = D.build, D.age
