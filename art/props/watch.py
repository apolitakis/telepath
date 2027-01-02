"""A railwayman's pocket watch, open: silver case, enamel dial, blued hands, a lid with an engraving, a bit of chain. Dial 0.24 m, larger than life. Origin: its middle. See keepsakes.md."""
import numpy as np
from kit import circle, move, rot_x, rot_y, rot_z

EYES = [((0.30, 0.16, 0.85), (0, 0.02, 0), 50), ((-0.65, 0.2, -0.55), (0, 0.02, 0), 50)]
BEVEL = 0.0010
NEAR = 0.015
FAR = 0.16
SCALE = {'dial': 1.7}
GLOW = 1.5
R = 0.135


def turned(w, mat, profile, sides=72, crease=35):
    """Turned around z: (radius, z) pairs."""
    with w.push(rot_x(90)):
        w.lathe(mat, profile, sides, crease)


def build(w):
    # the case, as a thin bowl, a bezel with a knurl, the dial in it
    turned(w, 'silver', [(0, -0.030), (0.060, -0.029), (0.105, -0.022), (R - 0.006, -0.010), (R, 0.0), (R, 0.006), (R - 0.004, 0.012), (R - 0.010, 0.016), (R - 0.015, 0.016), (R - 0.018, 0.010)], 96, 50)
    turned(w, 'dial', [(0.1185, 0.0085), (0.1185, 0.0095), (0.0, 0.0105)], 96, 60)
    for i in range(120):
        q = i / 120 * 2 * np.pi
        c, s = np.cos(q), np.sin(q)
        w.tube('silver', [(R * c, R * s, -0.002), ((R + 0.0006) * c, (R + 0.0006) * s, 0.003), (R * c, R * s, 0.008)], 0.0013, 5)
    # the small seconds
    with w.push(move(0, -0.062, 0.0100)):
        turned(w, 'sub', [(0.029, 0.0012), (0.028, 0.0002), (0, 0.0002)], 48)
        hand(w, 0.024, 0.0012, 40, 0.0022, tail=0.008)
        turned(w, 'brass', [(0.0026, 0), (0.0026, 0.003), (0, 0.0034)], 16)
    hand(w, 0.066, 0.0062, 300 + 9, 0.0160, spade=True)
    hand(w, 0.100, 0.0048, 110, 0.0182, spade=True)
    turned(w, 'brass', [(0.0072, 0.0105), (0.0072, 0.0195), (0.005, 0.0210), (0, 0.0212)], 24)
    # crown, bow, and some links
    with w.push(move(0, R - 0.002, 0.001)):
        w.lathe('silver', [(0.012, 0), (0.012, 0.010), (0.009, 0.013), (0.009, 0.018)], 28)
        w.lathe('silver', [(0.009, 0.018), (0.0165, 0.019), (0.0175, 0.022), (0.0175, 0.033), (0.015, 0.037), (0, 0.0385)], 40)
        for i in range(30):
            q = i / 30 * 2 * np.pi
            w.tube('silver', [(0.0176 * np.cos(q), 0.022, 0.0176 * np.sin(q)), (0.0176 * np.cos(q), 0.033, 0.0176 * np.sin(q))], 0.0011, 5)
        q = np.linspace(-0.35, np.pi + 0.35, 26)
        w.tube('silver', [(0.033 * np.cos(t), 0.024 + 0.034 * np.sin(t), 0) for t in q], 0.0042, 12)
    at = np.array([0.0, R + 0.066, 0.0])
    for k in range(7):
        lean = k * 0.33
        d = np.array([np.sin(lean) * 0.9, np.cos(lean), 0.0])
        d /= np.linalg.norm(d)
        side = np.array([-d[1], d[0], 0]) if k % 2 else np.array([0, 0, 1.0])
        q = np.linspace(0, 2 * np.pi, 20)[:-1]
        w.tube('silver', [at + d * 0.0125 * np.cos(t) + side * 0.0070 * np.sin(t) for t in q], 0.0022, 7, closed=True)
        at = at + d * 0.0185
    # the lid hangs open on its hinge, on the left
    with w.push(move(-R + 0.002, 0, 0.012) @ rot_y(-112) @ move(R, 0, 0)):
        turned(w, 'silver', [(R - 0.006, -0.004), (R - 0.002, -0.002), (R, 0.001), (R - 0.006, 0.008), (0.100, 0.014), (0.055, 0.018), (0, 0.019)], 96, 50)
        with w.push(rot_y(180)):
            turned(w, 'inner', [(R - 0.006, 0.004), (R - 0.010, 0.0015), (0.100, -0.011), (0.055, -0.015), (0, -0.016)], 96, 50)
    w.tube('silver', [(-R + 0.002, -0.016, 0.012), (-R + 0.002, 0.016, 0.012)], 0.0042, 12)


def hand(w, long, wide, deg, z, spade=False, tail=0.02):
    """Points up at 0 degrees and turns with the clock."""
    with w.push(move(0, 0, z) @ rot_z(-deg)):
        if spade:
            p = [(-wide * 0.5, -tail), (wide * 0.5, -tail), (wide * 0.34, long * 0.62), (wide * 1.0, long * 0.70), (wide * 1.25, long * 0.78), (wide * 0.5, long * 0.86), (0, long), (-wide * 0.5, long * 0.86), (-wide * 1.25, long * 0.78), (-wide * 1.0, long * 0.70), (-wide * 0.34, long * 0.62)]
        else:
            p = [(-wide, -tail), (wide, -tail), (wide * 0.3, long), (-wide * 0.3, long)]
        w.extrude('blued', p, 0.0, 0.0014, 0.0004)


def age(s):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    x, y, z = s.P.T
    m = s.of('silver') + s.of('inner')
    s.lay(m, (0.80, 0.78, 0.74), 0.22, 1.0)
    s.rough += (s.noise(0.02, 3) - 0.4) * 0.20 * m
    # guilloche on the lid and the back: waves around a shield
    r, q = np.hypot(x, y), np.arctan2(y, x)
    back = m * (s.G[:, 2] < -0.6) * step(0.110, 0.100, r)
    s.high += np.sin(r * 2600 + 2.4 * np.sin(q * 24)) * 0.00016 * back
    s.lay(s.of('dial') + s.of('sub'), '#f3ecd8', 0.14)
    def dial(d, w, h):
        c = w / 2
        for i in range(60):
            t = np.radians(i * 6)
            o, n = c * 0.965, c * (0.90 if i % 5 == 0 else 0.93)
            d.line([(c + o * np.sin(t), c - o * np.cos(t)), (c + n * np.sin(t), c - n * np.cos(t))], fill='#14110f', width=12 if i % 5 == 0 else 5)
        d.ellipse((c * 0.035, c * 0.035, w - c * 0.035, h - c * 0.035), outline='#14110f', width=5)
        d.ellipse((c * 0.10, c * 0.10, w - c * 0.10, h - c * 0.10), outline='#14110f', width=4)
        for i, n in enumerate('十二 一 二 三 四 五 六 七 八 九 十 十一'.split()):
            if i == 6:
                continue
            t = np.radians(i * 30)
            px, py = c + c * 0.735 * np.sin(t), c - c * 0.735 * np.cos(t)
            size = 150 if len(n) == 1 else 104
            for k, ch in enumerate(n):
                write(d, ch, px, py - size * 0.62 * len(n) + k * size * 1.0 + size * 0.10, size, '#14110f', 'shippori-mincho-b1', 400, middle=True)
        write(d, 'LOOP LINE', c, c * 0.60, 66, '#14110f', 'bebas-neue', 400, middle=True)
    s.stamp(a.label(1400, 1400, dial), (0, 0, 0.010), (1, 0, 0), (0, 1, 0), 0.237, depth=0.006, rough=0.14)
    s.lay(s.of('sub'), '#efe6cf', 0.16)
    def small(d, w, h):
        c = w / 2
        for i in range(12):
            t = np.radians(i * 30)
            d.line([(c + c * 0.94 * np.sin(t), c - c * 0.94 * np.cos(t)), (c + c * 0.74 * np.sin(t), c - c * 0.74 * np.cos(t))], fill='#14110f', width=10)
        d.ellipse((6, 6, w - 7, h - 7), outline='#14110f', width=6)
    s.stamp(a.label(400, 400, small), (0, -0.062, 0.0105), (1, 0, 0), (0, 1, 0), 0.055, depth=0.004, rough=0.16)
    # hairlines in the enamel, and a chip by the four
    hair = step(0.012, 0.0, np.abs(s.noise(0.07, 11, 3) - 0.52)) * s.of('dial') * step(0.5, 0.7, s.noise(0.09, 12))
    s.lay(hair * 0.55, '#8a7a5c', 0.3)
    s.lay(s.of('blued'), (0.03, 0.06, 0.32), 0.20, 1.0)
    # words inside the lid
    def words(d, w, h):
        for k, t in enumerate(('FOR THIRTY YEARS', 'ON TIME', '定刻')):
            write(d, t, w / 2, 90 + k * 150, 104, '#1a1815', 'pacifico' if k < 2 else 'yuji-syuku', 400, middle=True)
    lid = np.deg2rad(-112)
    n = np.array([-np.sin(lid), 0, -np.cos(lid)]) * 1.0
    right = np.array([np.cos(lid + np.pi), 0, -np.sin(lid + np.pi)])
    c = np.array([-R + 0.002 + R * np.cos(lid), 0.0, 0.012 - R * np.sin(lid)])
    s.stamp(a.label(1000, 560, words), c, right, (0, 1, 0), 0.17, depth=0.03, rough=0.5)
    tarnish = m * step(0.45, 0.8, s.noise(0.015, 8, 4) * 0.7 + s.hollow * 0.8)
    s.lay(tarnish * 0.55, (0.10, 0.08, 0.06), 0.45, 0.7)
    a.scratches(s, m, 90, 8, 0.05, 0.00005, (0.9, 0.9, 0.9))
    a.grime(s, 0.25)
    s.glow = (s.color * (s.of('dial') * 0.10)[:, None]).astype(np.float32)
