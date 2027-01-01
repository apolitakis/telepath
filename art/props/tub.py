"""A planter of rough concrete with winter flowers, cabbages and what people stubbed out in it. 1.2 x 0.55 x 0.6 m. Origin: middle, on the ground. See tub.md."""
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, unit

EYES = [((0.9, 1.35, 1.5), (0, 0.42, 0), 40), ((0.3, 1.0, 0.85), (0.05, 0.55, 0), 42)]
BEVEL = 0.003
NEAR = 0.04
FAR = 0.45
SCALE = {'stone': 0.7, 'soil': 0.7, 'leaf': 0.8, 'cabbage': 1.0, 'petal': 0.9, 'stem': 0.3, 'butt': 1.2, 'tag': 2.0}


def build(w):
    # a trough with leaning walls and a lip
    prof = [(0.20, 0.0), (0.205, 0.04), (0.265, 0.46), (0.30, 0.465), (0.30, 0.545), (0.295, 0.55), (0.255, 0.55), (0.25, 0.545), (0.245, 0.44)]
    for (a, y), (b, z) in zip(prof, prof[1:]):
        e, g = 0.30 + a, 0.30 + b
        for s in (-1, 1):
            q = [(-e * s, y, a * s), (e * s, y, a * s), (g * s, z, b * s), (-g * s, z, b * s)]
            w.grid('stone', q[0], q[1], q[3], 14, 3, bend=lambda p, s_, t_, q=q: (np.outer((1 - s_) * (1 - t_), q[0]) + np.outer(s_ * (1 - t_), q[1]) + np.outer(s_ * t_, q[2]) + np.outer((1 - s_) * t_, q[3])))
            q = [(e * s, y, a * s), (e * s, y, -a * s), (g * s, z, -b * s), (g * s, z, b * s)]
            w.grid('stone', q[0], q[1], q[3], 7, 3, bend=lambda p, s_, t_, q=q: (np.outer((1 - s_) * (1 - t_), q[0]) + np.outer(s_ * (1 - t_), q[1]) + np.outer(s_ * t_, q[2]) + np.outer((1 - s_) * t_, q[3])))
    for x in (-0.33, 0.33):
        w.box('stone', x - 0.06, -0.001, -0.19, x + 0.06, 0.03, 0.19)
    rng = np.random.default_rng(14)
    lumps = np.random.default_rng(12)
    w.grid('soil', (-0.55, 0.49, 0.248), (0.55, 0.49, 0.248), (-0.55, 0.49, -0.248), 60, 26, bend=lambda p, s, t: p + np.stack([0 * s, 0.007 * np.sin(s * 31 + t * 9) * np.sin(t * 17) + 0.008 * np.sin(s * 11) + lumps.random(len(s)) * 0.010, 0 * s], 1))
    parts = {}
    def sheet(mat, o, out, up, long, wide, curl, frill=0.0, nu=4, nv=5, seed=0):
        """A leaf from o outward, with two sides."""
        x = unit(np.cross(up, out))
        s, t = np.meshgrid(np.linspace(-1, 1, nu + 1), np.linspace(0, 1, nv + 1))
        s, t = s.ravel(), t.ravel()
        wd = wide * np.sin(np.pi * np.clip(t * 0.86 + 0.10, 0, 1)) ** 0.7
        lift = curl * t * t * long + 0.18 * wd * s * s + frill * np.sin(s * 9 + seed) * t * t
        v = o + np.outer(t * long * (1 - 0.25 * abs(curl) * t), out) + np.outer(s * wd, x) + np.outer(lift, up)
        i = (np.arange(nv)[:, None] * (nu + 1) + np.arange(nu)).ravel()
        f = np.concatenate([np.stack([i, i + 1, i + nu + 2], 1), np.stack([i, i + nu + 2, i + nu + 1], 1)])
        from kit import smooth
        n = smooth(v, f)
        if (n @ up).mean() < 0:
            f, n = f[:, ::-1], -n
        for side in (1, -1):
            c = parts.setdefault(mat, [[], [], [], 0])
            c[0].append(v + n * 0.0006 * side); c[1].append(n * side); c[2].append((f if side > 0 else f[:, ::-1]) + c[3]); c[3] += len(v)
    up = np.array([0, 1.0, 0])
    # ornamental cabbages, the flower of a Japanese January
    for x, z, size, m in ((-0.40, 0.03, 1.0, 'cabbage#b04a86'), (-0.13, -0.08, 0.85, 'cabbage#d8d4b4'), (0.16, 0.05, 1.05, 'cabbage#b04a86'), (0.43, -0.03, 0.8, 'cabbage#d8d4b4')):
        k = 0
        for ring, (n, tilt, long) in enumerate(((11, 0.15, 0.125), (10, 0.5, 0.11), (9, 0.95, 0.09), (7, 1.6, 0.065), (5, 3.0, 0.045))):
            for j in range(n):
                a = (j + 0.5 * (ring % 2)) / n * 2 * np.pi + rng.uniform(-0.1, 0.1)
                out = unit(np.array([np.cos(a), tilt, np.sin(a)]))
                u = unit(up - out * (up @ out) - np.array([np.cos(a), 0, np.sin(a)]) * 0.2)
                sheet(m if ring > 0 else 'leaf#3f6a4a', np.array([x, 0.505 + 0.012 * ring, z]), out, u, long * size, 0.052 * size * (1 - 0.10 * ring), 0.25, 0.010 * size, 8, 5, k)
                k += 1
    # pansies between them
    for _ in range(62):
        x, z = rng.uniform(-0.52, 0.52), rng.choice([-1, 1]) * rng.uniform(0.10, 0.225)
        h = rng.uniform(0.055, 0.105)
        o = np.array([x, 0.495, z])
        lean = np.array([rng.normal(0, 0.02), h, rng.normal(0, 0.02) + 0.02 * np.sign(z)])
        for _ in range(7):
            a = rng.uniform(0, 6.28)
            sheet('leaf#2f5a30', o + lean * rng.uniform(0.05, 0.5), unit(np.array([np.cos(a), 0.6, np.sin(a)])), up, 0.038, 0.011, -0.1, 0, 2, 3)
        w.tube('stem#3a6a34', [o, o + lean * 0.6 + (0.003, 0, 0), o + lean], 0.0014, 5)
        c = ['petal#5a2a9a', 'petal#e8b41a', 'petal#7a1f3c', 'petal#e6e2f0'][int(rng.integers(4))]
        face = unit(np.array([rng.normal(0, 0.3), 0.7, np.sign(z) + rng.normal(0, 0.3)]))
        x_ = unit(np.cross(up, face)); y_ = np.cross(face, x_)
        for a in (0.55, 2.59, 1.57, 3.9, 5.5):
            d = x_ * np.cos(a) + y_ * np.sin(a)
            sheet(c, o + lean + face * 0.001 * a, d, face, 0.019, 0.013, 0.12, 0.0015, 4, 3, int(a * 10))
    for m, (V, N, F, _) in parts.items():
        V, N, F = np.concatenate(V), np.concatenate(N), np.concatenate(F)
        w.add(m, V, N, V[:, :2], F)
    for k in range(7):
        x, z, a = rng.uniform(-0.5, 0.5), rng.uniform(-0.2, 0.22), rng.uniform(0, 6.28)
        d = np.array([np.cos(a), rng.uniform(0.1, 1.2), np.sin(a)]); d = unit(d)
        o = np.array([x, 0.505, z])
        w.tube('butt#e8e2d0', [o, o + d * 0.014], 0.0039, 8)
        w.tube('butt#c88a4a', [o + d * 0.014, o + d * 0.036], 0.0039, 8)
    with w.push(move(0.45, 0.50, 0.17) @ rot_x(-12)):
        w.box('stem#d8d4c8', -0.004, 0, -0.001, 0.004, 0.09, 0.001)
        w.box('tag', -0.030, 0.075, 0.001, 0.030, 0.118, 0.0025)


def age(s):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    x, y, z = s.P.T
    st = s.of('stone')
    grit = s.noise(0.0022, 3, 2)
    s.lay(st, np.array([0.30, 0.29, 0.27]) * (0.62 + 0.4 * s.noise(0.05, 4, 4) + 0.35 * grit)[:, None], 0.85)
    for c, k in (((0.12, 0.10, 0.09), 5), ((0.55, 0.52, 0.47), 6)):
        s.lay(st * step(0.66, 0.70, s.noise(0.004, k, 2)), c, 0.7)
    s.high += st * (grit - 0.5) * 0.0012
    holes = st * step(0.74, 0.80, s.noise(0.007, 7, 2))
    s.high -= holes * 0.002
    s.lay(s.of('soil'), np.array([0.035, 0.026, 0.018]) * (0.5 + s.noise(0.005, 8, 3))[:, None], 0.95)
    # crumbs, not waves
    crumb = np.clip(s.noise(0.007, 9, 2) - 0.42, 0, 1) + 0.6 * np.clip(s.noise(0.0028, 10, 2) - 0.45, 0, 1)
    s.high += s.of('soil') * crumb * 0.007
    s.lay(s.of('soil') * np.clip(crumb * 1.6, 0, 0.7), (0.085, 0.064, 0.043), 0.95)
    t = a.tints(s)
    lf = s.of('leaf') + s.of('stem')
    s.lay(lf, t * (0.7 + 0.5 * s.noise(0.01, 10))[:, None], 0.5)
    # cabbage: pale in the heart, green at the rim
    for cx, cz, size in ((-0.40, 0.03, 1.0), (-0.13, -0.08, 0.85), (0.16, 0.05, 1.05), (0.43, -0.03, 0.8)):
        d = np.sqrt((x - cx) ** 2 + (z - cz) ** 2) / size
        m = s.of('cabbage') * (d < 0.16)
        vein = step(0.55, 0.8, s.noise(0.004, 11, 2))
        s.lay(m, t * (0.75 + 0.35 * vein)[:, None], 0.5)
        s.lay(m * step(0.050, 0.095, d + 0.02 * s.noise(0.01, 12)), (0.10, 0.17, 0.10), 0.5)
    s.lay(s.of('petal') + s.of('butt'), t * (0.75 + 0.4 * s.noise(0.006, 13))[:, None], 0.6)
    def tag(d, w, h):
        d.rectangle((0, 0, w, h), '#f4f1e2')
        write(d, '花を 愛でること', w / 2, 30, 46, '#1f6a3c', weight=800, middle=True)
        write(d, '考えを 捨てないこと', w / 2, 110, 42, '#c3161c', weight=800, middle=True)
        write(d, '東港七丁目 花の会', w / 2, 180, 32, '#1a1a1c', weight=700, middle=True)
    an = np.radians(12)
    s.stamp(a.label(420, 300, tag), (0.45, 0.50 + 0.0965 * np.cos(an), 0.17 - 0.0965 * np.sin(an) + 0.0025), (1, 0, 0), (0, np.cos(an), -np.sin(an)), 0.059, depth=0.006, rough=0.5)
    drip = s.noise(0.02, 15, 3, stretch=(1, 0.08, 1))
    s.lay(st * step(0.45, 0.7, drip) * step(0.05, 0.45, y) * 0.6, (0.06, 0.055, 0.045), 0.8)
    s.lay(st * step(0.5, 0.7, s.noise(0.03, 16)) * step(0.20, 0.02, y) * 0.8, (0.035, 0.05, 0.02), 0.85)
    a.grime(s, 0.9)
    a.dust(s, 0.5)
