"""Road works, held by two plastic owls. 1.90 x 0.98 x 0.42 m. Front toward +z, on the ground at y = 0. See barrier.md."""
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded, scale

EYES = [((1.2, 1.15, 2.6), (0, 0.48, 0), 42), ((-0.35, 0.90, 0.95), (-0.70, 0.66, 0.05), 42)]
BEVEL = 0.002
NEAR = 0.05
GLOW = 1.5
FAR = 0.3
SCALE = {'owl': 0.9, 'belly': 0.9, 'eye': 1.3, 'beak': 1.0, 'pipe': 0.8, 'lamp': 1.3, 'black': 0.5, 'sack': 0.7, 'sheet': 1.5, 'rope': 0.6, 'steel': 0.8}
X = 0.70


def owl(w, s):
    """Blown from one bag of plastic: a body like a bottle, with everything else pressed into it."""
    o = 'owl#c8ccca'
    with w.push(scale(1.0, 1.0, 0.72)):
        from scipy.interpolate import PchipInterpolator
        keys = np.array([(0.110, 0.130), (0.170, 0.138), (0.270, 0.158), (0.360, 0.165), (0.450, 0.158), (0.530, 0.140), (0.565, 0.1335), (0.600, 0.136), (0.650, 0.151), (0.710, 0.158), (0.765, 0.149)])
        y = np.linspace(0.110, 0.765, 46)
        top = [(0.149 * np.cos(t), 0.765 + 0.083 * np.sin(t)) for t in np.linspace(0, np.pi / 2, 14)[1:]]
        w.lathe(o, [(0.150, 0.010), (0.162, 0.014), (0.168, 0.030), (0.168, 0.075), (0.164, 0.086), (0.154, 0.095), (0.134, 0.102), *zip(PchipInterpolator(*keys.T)(y), y), *top], 72, crease=50)
        w.lathe(o, [(0.0, 0.006), (0.150, 0.010)], 56)
    # two tufts, two wings that end in a hand round each pipe, a beak, feet
    for q in (-1, 1):
        with w.push(move(q * 0.088, 0.800, 0.0) @ rot_z(-q * 24)):
            w.lathe(o, [(0.040, -0.030), (0.036, 0.010), (0.022, 0.060), (0.008, 0.092), (0.0, 0.096)], 20)
        with w.push(move(q * 0.140, 0.40, 0.012) @ rot_z(q * 7) @ scale(0.040, 0.165, 0.085)):
            w.lathe('owl#8f9694', [(np.sin(t), -np.cos(t)) for t in np.linspace(0.02, np.pi - 0.02, 18)], 26)
        with w.push(move(q * 0.058, 0.118, 0.085) @ scale(0.040, 0.022, 0.055)):
            w.lathe('beak#d8921a', [(np.sin(t), -np.cos(t)) for t in np.linspace(0.02, np.pi - 0.02, 12)], 20)
        # eyes: a ring, a reflector, a pupil
        with w.push(move(q * 0.062, 0.690, 0.104) @ rot_y(q * 20) @ rot_x(-4)):
            w.extrude('black', circle(0.058, 36), -0.03, 0.008)
            w.extrude('eye#e8a020', circle(0.050, 36), 0.008, 0.0125)
            w.extrude('black', circle(0.021, 26, -q * 0.006, -0.002), 0.0125, 0.015)
            w.extrude('owl#f4f4f0', circle(0.006, 14, -q * 0.006 + 0.008, 0.008), 0.015, 0.0158)
    with w.push(move(0, 0.650, 0.112) @ rot_x(118)):
        w.lathe('beak#d8921a', [(0.024, 0.0), (0.022, 0.020), (0.012, 0.045), (0.0, 0.056)], 18)
    with w.push(move(0, 0.355, 0.040) @ scale(0.118, 0.185, 0.090)):
        w.lathe('belly#e9e7dc', [(np.sin(t), -np.cos(t)) for t in np.linspace(0.02, np.pi - 0.02, 26)], 40)
    # a cap on the back for the water that makes it heavy, and brackets for the pipes
    with w.push(move(0, 0.700, -0.108) @ rot_x(-96)):
        w.lathe('black', [(0.026, -0.008), (0.026, 0.010), (0.022, 0.014), (0.0, 0.014)], 24)
    for y in (0.30, 0.555):
        w.beam('black', (0, y, 0.10), (0, y, 0.158), 0.060, 0.020, 0.003)
        with w.push(move(0, y, 0.158) @ rot_y(90)):
            w.extrude('black', circle(0.032, 26), -0.022, 0.022, 0.003)


def build(w):
    for s in (-1, 1):
        with w.push(move(s * X, 0, 0) @ rot_y(-5 * s)):
            owl(w, s)
    for y, off in ((0.30, -0.02), (0.555, 0.015)):
        z = 0.158
        w.tube('pipe', [(-0.93 + off, y, z), (-0.3, y, z + 0.002), (0.3, y, z + 0.002), (0.95 + off, y, z)], 0.0245, 28, caps=False)
        for x in (-0.93 + off, 0.95 + off):
            with w.push(move(x, y, z) @ rot_y(90 if x > 0 else -90)):
                w.extrude('black', circle(0.0255, 24), -0.012, 0.004, 0.0)
    # a sheet tied to the pipes that says sorry
    w.box('sheet#f2f0e6', -0.300, 0.265, 0.1865, 0.300, 0.595, 0.1895, 0.001)
    for x in (-0.28, 0.28):
        for y in (0.300, 0.555):
            w.tube('rope', bend([(x, y + 0.031, 0.190), (x, y + 0.031, 0.130), (x, y - 0.030, 0.130), (x, y - 0.030, 0.192), (x, y + 0.030, 0.192)], 0.012, 4), 0.0016, 6)
    # two lamps that take turns, each with its battery
    for x in (-0.42, 0.42):
        w.box('black', x - 0.038, 0.580, 0.128, x + 0.038, 0.660, 0.190, 0.006)
        with w.push(move(x, 0.660, 0.158)):
            w.lathe('black', [(0.040, 0.0), (0.040, 0.010), (0.0, 0.010)], 28)
            w.lathe('lamp', [(0.036, 0.010), (0.037, 0.045), (0.034, 0.068), (0.024, 0.082), (0.0, 0.087)], 32)
        with w.push(move(x, 0.660, 0.158) @ rot_x(0)):
            for k in range(3):
                w.lathe('lamp', [(0.0385, 0.018 + k * 0.016), (0.0395, 0.022 + k * 0.016), (0.0385, 0.026 + k * 0.016)], 32)
    # sacks of sand over the feet of one
    from scipy.interpolate import PchipInterpolator
    for k, (x, y, z, turn, long) in enumerate(((X + 0.01, 0.052, 0.155, 8, 0.21), (-X - 0.03, 0.050, -0.17, -14, 0.20))):
        t = np.linspace(-1, 1, 40)
        g = PchipInterpolator([-1, -0.86, -0.72, -0.3, 0.1, 0.6, 0.9, 1], [[0.045, 0.006], [0.030, 0.014], [0.060, 0.032], [0.108, 0.052], [0.112, 0.050], [0.100, 0.044], [0.080, 0.022], [0.072, 0.004]])(t)
        a = np.linspace(0, 2 * np.pi, 48, endpoint=False)
        rnd = np.random.default_rng(k)
        bump = sum(rnd.uniform(0.01, 0.03) * np.sin(a[None] * n + t[:, None] * m + rnd.uniform(0, 6)) for n, m in ((3, 4), (5, 9), (7, 14), (2, 21)))
        r = 1 + bump
        sag = 0.030 * t ** 2
        v = np.stack([t[:, None] * long + 0 * a[None], g[:, 1:] * np.maximum(np.sin(a), -0.9)[None] * r - sag[:, None], g[:, :1] * np.cos(a)[None] * r], -1)
        from kit import smooth
        m_, n_ = v.shape[:2]
        v = v.reshape(-1, 3)
        i, j = np.meshgrid(np.arange(m_ - 1), np.arange(n_), indexing='ij')
        p, q = (i * n_ + j).ravel(), (i * n_ + (j + 1) % n_).ravel()
        f = np.concatenate([np.stack([p, q, q + n_], 1), np.stack([p, q + n_, p + n_], 1)])
        fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
        if (fn * (v[f].mean(1) - np.array([0, 0, 0]) * 1) * [0, 1, 1]).sum() < 0:
            f = f[:, ::-1]
        with w.push(move(x, y, z) @ rot_y(turn)):
            w.add('sack#8d8a78', v, smooth(v, f), np.zeros((len(v), 2)), f)
            w.tube('rope', [(-long * 0.86 + 0.0, 0.016 * np.sin(c) - 0.022, 0.031 * np.cos(c)) for c in np.linspace(0, 2 * np.pi, 20, endpoint=False)], 0.0030, 7, closed=True)


def age(s):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    x, y, z = s.P.T
    tint = a.tints(s)
    o = s.of('owl') + s.of('belly') + s.of('beak')
    a.plastic(s, o, 3, 0.42, 0.00004)
    # feathers pressed into the belly
    side = np.where(x > 0, x - X, x + X)
    row = y * 46
    f = np.abs(((side * 30 + 0.5 * (np.floor(row) % 2)) % 1) - 0.5) * 2
    s.high += s.of('belly') * np.maximum(0, (row % 1) - f ** 2 * 0.6) * 0.0016
    s.high += s.of('owl') * (tint[:, 0] < 0.40) * 0.0012 * np.sin(y * 260 + np.abs(z) * 40)
    s.lay(s.of('eye'), (0.72, 0.36, 0.03), 0.12)
    s.high += s.of('eye') * 0.0004 * np.sin(x * 2200) * np.sin(y * 2200)
    s.lay(s.of('pipe'), (0.62, 0.42, 0.03), 0.38)
    s.lay(s.of('pipe') * step(0.49, 0.51, np.abs(((x + 0.02 * y) / 0.20 % 1) - 0.5) * 2), '#121214', 0.42)
    s.lay(s.of('rope'), (0.42, 0.40, 0.36), 0.7)
    cloth = s.of('sack')
    s.lay(cloth + s.of('sheet'), tint, 0.85)
    s.high += cloth * 0.0005 * (np.sin(x * 2100) + np.sin(z * 2100 + y * 900))
    s.lay(cloth * s.noise(0.05, 5) * 0.7, (0.12, 0.105, 0.075), 0.85)
    s.rough = np.where(cloth > 0, 0.85, s.rough)
    def sorry(d, w, h):
        d.rectangle((0, 0, w, h), '#f2f0e6')
        d.rectangle((0, 0, w, 120), '#1c4f8a')
        write(d, 'ご迷惑をおかけします', w / 2, 20, 80, '#ffffff', weight=800, middle=True)
        write(d, '道路を思い出しています', w / 2, 158, 84, '#1a1c1e', 'dela-gothic-one', 400, middle=True)
        write(d, '工事期間  12/31 — 12/31', w / 2, 292, 62, '#1a1c1e', weight=700, middle=True)
        d.rectangle((60, 392, w - 61, 396), '#1a1c1e')
        write(d, '新月市 道路課   夜間 22:00 - 5:00', w / 2, 414, 48, '#1a1c1e', weight=700, middle=True)
        # somebody bows, as on every such sheet
        d.ellipse((w - 236, 470, w - 176, 530), '#f2c81c')
        d.rectangle((w - 250, 498, w - 166, 508), '#1a1c1e')
        write(d, '安全第一', 90, 500, 74, '#1c7a3a', 'dela-gothic-one', 400)
    s.stamp(a.label(1200, 660, sorry), (0, 0.430, 0.1895), (1, 0, 0), (0, 1, 0), 0.598, depth=0.003, rough=0.4)
    for q in (-1, 1):
        s.stamp(a.label(420, 130, lambda d, w, h: write(d, '新月市', w / 2, 6, 100, '#22282a', weight=800, middle=True)), (q * X, 0.055, 0.121), (1, 0, 0), (0, 1, 0), 0.10, depth=0.03, rough=0.45, wear=step(0.25, 0.42, s.noise(0.01, 31)))
    lamp = s.of('lamp')
    s.lay(lamp, (0.65, 0.05, 0.02), 0.14)
    a.scratches(s, o + s.of('pipe'), 260, seed=505, long=0.07, depth=0.00008)
    # stains where hands carry them, a burn on one beak
    a.sun(s, 0.25)
    a.grime(s, 0.9)
    s.lay(o * step(0.55, 0.75, s.noise(0.04, 506)) * 0.45, (0.075, 0.068, 0.055), 0.65)
    s.lay(step(0.26, 0.02, y) * s.noise(0.012, 507) * 0.85, (0.045, 0.040, 0.032), 0.88)
    a.dust(s, 0.5)
    lit = lamp * (x < 0)
    s.glow = (lit[:, None] * np.array([1.0, 0.16, 0.05]) * (0.55 + 0.45 * np.sin(y * 1400))[:, None] + (lamp - lit)[:, None] * np.array([0.10, 0.006, 0.003])).astype(np.float32)
    near = np.exp(-np.linalg.norm(s.P - np.array([-0.42, 0.71, 0.158]), axis=1) / 0.07) * (1 - lamp)
    s.glow += (s.color * near[:, None] * np.array([1.6, 0.25, 0.08])).astype(np.float32)
