"""A rooftop cooling unit: two big fans on top, fins on all sides, pipes in silver lagging. 2.6 x 1.3 x 2.4 m. Origin: middle, on the ground. Panel side toward +z. See chiller.md."""
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded

EYES = [((2.9, 2.5, 3.6), (0, 0.6, 0), 40), ((-0.4, 2.3, 1.7), (-0.65, 1.2, 0.1), 46)]
BEVEL = 0.003
NEAR = 0.06
GLOW = 1.5
FAR = 0.25
SCALE = {'paint': 0.8, 'fin': 0.45, 'black': 0.4, 'blade': 0.7, 'steel': 0.8, 'lag': 0.7, 'foot': 0.5, 'plate': 1.6, 'led': 0.6}
P = 'paint#a8aaa2'


def build(w):
    for x in (-1.0, 0.0, 1.0):
        w.box('foot', x - 0.09, 0, -1.15, x + 0.09, 0.10, 1.15, 0.006)
    for z in (-0.95, 0.95):
        w.box('steel', -1.25, 0.10, z - 0.04, 1.25, 0.16, z + 0.04, 0.003)
    w.box(P, -1.28, 0.16, -1.14, 1.28, 0.24, 1.14, 0.004)
    w.box('black', -1.22, 0.24, -1.08, 1.22, 1.06, 1.08)
    for x in (-1.25, 1.25):
        for z in (-1.11, 1.11):
            w.box(P, x - 0.035, 0.24, z - 0.035, x + 0.035, 1.08, z + 0.035, 0.005)
    # fins: hundreds of thin sheets, some of them bent by hail and ladders
    rng = np.random.default_rng(5)
    for s in (-1, 1):
        for z in np.linspace(-1.065, 1.065, 190):
            w.box('fin', s * 1.222, 0.25, z - 0.0007 + 0.002 * rng.normal(0, 0.6), s * 1.248, 1.05, z + 0.0007 + 0.002 * rng.normal(0, 0.6), 0.0)
        for x in np.linspace(-1.20, 1.20, 212):
            if s > 0 and -1.2 < x < 0.1:
                continue
            w.box('fin', x - 0.0007 + rng.normal(0, 0.0012), 0.25, s * 1.082, x + 0.0007 + rng.normal(0, 0.0012), 1.05, s * 1.108, 0.0)
        # a wire guard over them
        for y in np.linspace(0.30, 1.02, 10):
            w.tube('steel', [(s * 1.262, y, -1.10), (s * 1.262, y, 1.10)], 0.0026, 5)
        for z in np.linspace(-1.05, 1.05, 12):
            w.tube('steel', [(s * 1.265, 0.25, z), (s * 1.265, 1.06, z)], 0.0026, 5)
    for a, b in ((-1.22, -0.58), (-0.57, 0.08)):
        w.box(P, a, 0.25, 1.08, b, 1.055, 1.118, 0.005)
        for x in (a + 0.03, b - 0.03):
            for y in (0.29, 1.02):
                with w.push(move(x, y, 1.118)):
                    w.extrude('steel', circle(0.009, 6), 0, 0.005)
        w.box('black', (a + b) / 2 + 0.18, 0.60, 1.117, (a + b) / 2 + 0.25, 0.72, 1.1185); w.box('steel', (a + b) / 2 + 0.195, 0.62, 1.118, (a + b) / 2 + 0.235, 0.70, 1.130, 0.003)
    for k in range(11):
        with w.push(move(-0.90, 0.36 + k * 0.022, 1.118) @ rot_x(28)):
            w.box(P, -0.20, 0, 0, 0.20, 0.016, 0.012, 0.002)
    w.box('plate', -0.50, 0.80, 1.118, -0.18, 1.00, 1.121, 0.001)
    with w.push(move(-0.08, 0.90, 1.118)):
        w.extrude('led', circle(0.007, 14), 0, 0.006); w.extrude('led', circle(0.007, 14, 0, -0.03), 0, 0.006)
    # the lid with two wells, a fan in each
    w.grid(P, (-1.29, 1.10, 1.15), (1.29, 1.10, 1.15), (-1.29, 1.10, -1.15), 2, 2)
    w.box(P, -1.29, 1.05, -1.15, 1.29, 1.0995, 1.15, 0.004, 'u')
    for i, x in enumerate((-0.63, 0.63)):
        with w.push(move(x, 0, 0)):
            w.lathe(P, [(0.60, 1.10), (0.575, 1.125), (0.560, 1.20), (0.565, 1.285), (0.560, 1.295), (0.545, 1.295), (0.540, 1.20), (0.545, 1.101)], 72)
            w.lathe('black', [(0.545, 1.102), (0.0, 1.102)], 60)
            w.lathe('blade', [(0.0, 1.245), (0.080, 1.240), (0.095, 1.225), (0.095, 1.150), (0.0, 1.150)][::-1], 36)
            for k in range(5):
                a0 = k * 2 * np.pi / 5 + i * 0.5
                def blade(p, s, t, side=0.0):
                    r = 0.09 + 0.435 * s
                    a = a0 + (t - 0.5) * (0.62 + 0.25 * s) + 0.35 * s
                    return np.stack([r * np.cos(a), 1.195 + (t - 0.5) * (0.085 - 0.03 * s) + 0.012 * np.sin(np.pi * t) - side, r * np.sin(a)], 1)
                w.grid('blade', (0, 0, 0), (0.43, 0, 0), (0, 0, 0.3), 12, 8, bend=lambda p, s, t: blade(p, 1 - s, t))
                w.grid('blade', (0, 0, 0), (0.43, 0, 0), (0, 0, 0.3), 12, 8, bend=lambda p, s, t: blade(p, s, t, 0.003))
            for r in np.linspace(0.06, 0.55, 15):
                w.tube('steel', [(r * np.cos(q), 1.296 + 0.018 * (1 - (r / 0.55) ** 2), r * np.sin(q)) for q in np.linspace(0, 2 * np.pi, 60, endpoint=False)], 0.0021, 4, closed=True)
            for k in range(10):
                q = k * np.pi / 10 * 2
                w.tube('steel', [(r * np.cos(q), 1.293 + 0.018 * (1 - (r / 0.55) ** 2), r * np.sin(q)) for r in (0.05, 0.2, 0.35, 0.56)], 0.0034, 6)
    # pipes in silver bags, a valve, a cable in a hose
    for k, z in enumerate((0.45, 0.72)):
        path = bend([(1.22, 0.55 - k * 0.12, z * -1), (1.44, 0.55 - k * 0.12, z * -1), (1.44, 0.075, z * -1), (1.44, 0.075, -1.25)], 0.09, 8)
        n = 90
        run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(np.array(path), axis=0), axis=1))])
        t = np.linspace(0, run[-1], n)
        q = np.stack([np.interp(t, run, np.array(path)[:, j]) for j in range(3)], 1)
        w.tube('lag', q, 0.052 + 0.0045 * np.sin(np.arange(n) * 1.9) + 0.003 * rng.normal(size=n), 20)
        for j in range(6, n, 15):
            w.tube('black', [q[j], q[j] + (q[min(j + 1, n - 1)] - q[j]) * 0.7], 0.0585, 20)
    w.tube('black', bend([(-0.9, 0.30, 1.11), (-0.9, 0.30, 1.20), (-0.9, 0.03, 1.22), (-1.25, 0.03, 1.25), (-1.45, 0.03, 1.0)], 0.07, 7), 0.016, 10)


def age(s):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    x, y, z = s.P.T
    p = s.of('paint')
    a.enamel(s, p, 2, 0.45)
    s.lay(s.of('fin'), np.array([0.30, 0.30, 0.30]) * (0.5 + 0.7 * s.noise(0.03, 3, 3))[:, None], 0.4, 0.9)
    s.lay(s.of('black'), (0.012, 0.012, 0.013), 0.6)
    s.lay(s.of('blade'), (0.045, 0.047, 0.050), 0.45)
    s.lay(s.of('blade') * step(0.35, 0.56, np.minimum(np.hypot(x - 0.63, z), np.hypot(x + 0.63, z))) * 0.6, (0.12, 0.11, 0.095), 0.9)
    a.zinc(s, s.of('steel'))
    lag = s.of('lag')
    s.lay(lag, np.array([0.62, 0.62, 0.62]) * (0.7 + 0.5 * s.noise(0.01, 4, 3))[:, None], 0.25, 1.0)
    s.high += lag * (s.noise(0.008, 5, 4) - 0.5) * 0.004
    s.lay(s.of('foot'), np.array([0.28, 0.27, 0.25]) * (0.6 + 0.6 * s.noise(0.006, 6, 3))[:, None], 0.9)
    def plate(d, w, h):
        d.rectangle((0, 0, w, h), '#d8dad6')
        d.rectangle((0, 0, w, 90), '#16507a')
        write(d, '新月空調', 24, 6, 70, '#ffffff', 'dela-gothic-one', 400)
        for k, t in enumerate(('型式  NR-26K', '冷媒  0.0 kg', '電源  三相 200V', '製造  2061')):
            write(d, t, 24, 112 + k * 66, 48, '#1a1a1c', weight=700)
    s.stamp(a.label(640, 400, plate), (-0.34, 0.90, 1.121), (1, 0, 0), (0, 1, 0), 0.315, depth=0.004, rough=0.35)
    s.stamp(a.label(520, 420, lambda d, w, h: (d.polygon([(w / 2, 10), (w - 20, 300), (20, 300)], '#f0c020'), d.polygon([(w / 2 + 20, 70), (w / 2 - 60, 200), (w / 2 - 5, 200), (w / 2 - 30, 285), (w / 2 + 60, 160), (w / 2 + 5, 160)], '#151515'), write(d, '高電圧', w / 2, 310, 80, '#c3161c', weight=800, middle=True))), (-0.90, 0.80, 1.118), (1, 0, 0), (0, 1, 0), 0.17, depth=0.004, rough=0.4)
    torn = step(0.28, 0.40, s.noise(0.012, 117))
    s.stamp(a.label(700, 200, lambda d, w, h: write(d, 'モグラ参上', w / 2, 20, 130, '#1a1a1c', 'reggae-one', 400, middle=True)), (-0.55, 0.45, 1.118), (0.99, 0.1, 0), (-0.1, 0.99, 0), 0.55, depth=0.01, rough=0.5, wear=torn)
    # a sheet on top of a box counts as all edge
    s.edge[s.G[:, 1] > 0.9] *= 0.15
    hole = a.chips(s, p, seed=131, much=0.9, size=0.02, thick=0.0003)
    rot = step(0.56, 0.68, 0.45 * step(0.45, 0.18, y) + 0.35 * s.hollow + 0.45 * s.noise(0.05, 132)) * (p + s.of('steel'))
    a.rust(s, rot, 133)
    a.bleed(s, hole + rot, 0.20, 0.8)
    a.sun(s, 0.8)
    a.grime(s, 1.0)
    top = (s.G[:, 1] > 0.9) * p
    s.lay(top * step(0.45, 0.70, s.noise(0.30, 134, 4)) * 0.45, (0.035, 0.034, 0.03), 0.10)
    # pigeons sit on the fans
    rng = np.random.default_rng(135)
    birds = np.zeros(len(x), np.float32)
    ragged = 0.7 + 0.6 * s.noise(0.006, 136, 3)
    for _ in range(26):
        d = np.hypot(x - rng.uniform(-1.2, 1.2), z - rng.uniform(-1.0, 1.0)) * ragged
        birds = np.maximum(birds, step(1.15, 0.85, d / (0.004 + 0.011 * rng.random() ** 2)))
    s.lay(top * birds * 0.85, (0.55, 0.55, 0.50), 0.7)
    a.dust(s, 1.0)
    led = s.of('led')
    s.glow = led[:, None] * np.where(y[:, None] > 0.885, np.array([0.1, 1.0, 0.3]), np.array([1.0, 0.25, 0.05])).astype(np.float32)
