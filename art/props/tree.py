"""A street tree in an iron grate, held by two posts, with a string of little lamps that nobody took down. About 6 m high. Origin: middle of the trunk, on the ground. See tree.md."""
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, unit

EYES = [((4.2, 1.9, 6.6), (0, 3.05, 0), 36), ((1.3, 1.6, 1.7), (0, 0.75, 0), 42), ((0.9, 1.6, 2.2), (0.1, 3.2, 0), 34)]
BEVEL = 0.002
NEAR = 0.05
GLOW = 2.2
FAR = 0.08
LEAVES = (4, 0.09, 3.3)                         # from afar: one leaf in eleven, larger
OFF = 0.05
GAP = 2
SCALE = {'bark': 2.3, 'bough': 0.9, 'twig': 0.25,   # people stand a hand away from the trunk
          'leaf': 0.55, 'grate': 0.8, 'soil': 0.7, 'post': 0.8, 'rope': 0.9, 'wire': 0.4, 'bulb': 0.5, 'tag': 2.0}


def limb(p, d, n, step, rng, wild, up):
    """A branch that looks for light: points one step apart."""
    out = [np.array(p, float)]
    d = unit(np.array(d, float))
    for _ in range(n):
        d = unit(d + rng.normal(0, wild, 3) + (0, up, 0))
        out.append(out[-1] + d * step)
    return np.array(out)


def build(w):
    rng = np.random.default_rng(21)
    tips, boughs = [], []
    trunk = np.array([(0, -0.02, 0), (0.004, 0.25, 0.0), (0.018, 0.7, 0.01), (0.03, 1.2, 0.03), (0.02, 1.7, 0.045), (-0.01, 2.2, 0.04), (-0.03, 2.7, 0.01), (-0.02, 3.2, -0.02), (0.02, 3.8, -0.03), (0.04, 4.4, 0.0), (0.03, 4.9, 0.02)])
    fine = np.stack([np.interp(np.linspace(0, 10, 60), np.arange(11), trunk[:, k]) for k in range(3)], 1)
    r = np.interp(fine[:, 1], [0, 0.10, 0.35, 1.2, 2.4, 3.6, 4.9], [0.135, 0.105, 0.088, 0.080, 0.068, 0.042, 0.014])
    w.tube('bark', fine, r, 26, caps=False)
    # roots that lift the soil
    for k in range(6):
        a = k * 1.05 + rng.uniform(-0.2, 0.2)
        q = np.array([(0.07 * np.cos(a), 0.14, 0.07 * np.sin(a)), (0.13 * np.cos(a), 0.045, 0.13 * np.sin(a)), (0.21 * np.cos(a + 0.1), 0.012, 0.21 * np.sin(a + 0.1)), (0.30 * np.cos(a + 0.2), -0.02, 0.30 * np.sin(a + 0.2))])
        w.tube('bark', bend(q, 0.05, 4), np.linspace(0.045, 0.016, len(bend(q, 0.05, 4))), 12, caps=False)
    def grow(p, d, size, depth):
        n = [13, 9, 6][depth]
        step = size / n
        path = limb(p, d, n, step, rng, [0.10, 0.16, 0.24][depth], [0.045, 0.05, 0.03][depth])
        r0 = [0.034, 0.014, 0.0055][depth]
        w.tube('bough' if depth == 0 else 'twig', path, np.linspace(r0, r0 * 0.30, len(path)), [12, 7, 4][depth], caps=False)
        if depth == 0:
            boughs.append(path)
        if depth == 2:
            tips.append(path)
            return
        for k in range([7, 6][depth]):
            i = int(len(path) * (0.28 + 0.72 * (k + 0.5) / [7, 6][depth]))
            i = min(i, len(path) - 2)
            ahead = unit(path[i + 1] - path[i])
            side = unit(np.cross(ahead, rng.normal(size=3)))
            grow(path[i], ahead * 0.75 + side * 0.85, size * rng.uniform(0.40, 0.58), depth + 1)
    for k in range(17):
        y = 2.15 + 2.55 * (k / 16) ** 0.9
        p = np.array([np.interp(y, trunk[:, 1], trunk[:, j]) for j in range(3)])
        a = k * 2.39996
        long = np.interp(y, [2.1, 3.0, 4.0, 4.8], [1.45, 1.55, 1.15, 0.6])
        grow(p, (np.cos(a), np.interp(y, [2.1, 4.8], [0.45, 1.3]), np.sin(a)), long, 0)
    # leaves: each one a folded blade with two sides, turned half toward the sky
    V, N, F = ([], []), ([], []), ([], [])
    n = 0
    blade = np.array([(0, 0, 0), (-0.37, 0.12, 0.36), (-0.27, 0.06, 0.74), (0, -0.10, 1.06), (0.27, 0.06, 0.74), (0.37, 0.12, 0.36)])
    tri = np.array([(0, 3, 2), (0, 2, 1), (0, 4, 3), (0, 5, 4)])[:, ::-1]
    mid = np.array([0, 3.55, 0])
    for path in tips:
        for j in range(1, len(path)):
            for _ in range(4):
                ahead = unit(path[j] - path[j - 1])
                z = unit(ahead * 0.5 + rng.normal(0, 0.75, 3) + (0, -0.25, 0))
                y = unit(np.array([0, 1.0, 0]) + rng.normal(0, 0.5, 3))
                x = unit(np.cross(y, z))
                y = np.cross(z, x)
                s = rng.uniform(0.050, 0.088)
                v = path[j] + s * (blade[:, :1] * x + blade[:, 1:2] * y + blade[:, 2:] * z)
                soft = unit(0.55 * y + 0.75 * unit((v.mean(0) - mid) * (1, 1.2, 1)))
                for k, side in enumerate((1, -1)):
                    V[k].append(v + y * side * 0.0006)
                    N[k].append(np.tile(soft if side > 0 else unit(soft - 1.1 * y), (6, 1)))
                    F[k].append((tri if side > 0 else tri[:, ::-1]) + n)
                n += 6
    for k, name in enumerate(('leaf', 'twin-leaf')):
        v = np.concatenate(V[k])
        w.add(name, v, np.concatenate(N[k]), v[:, :2], np.concatenate(F[k]))
    print(n // 6, 'leaves', v.min(0).round(2), v.max(0).round(2))
    # the grate: two halves of cast iron, rings and spokes, flush with the pavement
    w.box('soil', -0.58, -0.06, -0.58, 0.58, -0.030, 0.58)
    for a, b, c, d in ((-0.60, -0.60, 0.60, -0.565), (-0.60, 0.565, 0.60, 0.60), (-0.60, -0.565, -0.565, 0.565), (0.565, -0.565, 0.60, 0.565)):
        w.box('grate', a, -0.04, b, c, 0.004, d, 0.002)
    w.box('grate', -0.014, -0.03, -0.60, -0.002, 0.004, -0.2, 0.001)
    w.box('grate', -0.014, -0.03, 0.2, -0.002, 0.004, 0.60, 0.001)
    for rr in (0.20, 0.27, 0.34, 0.41, 0.48, 0.55):
        w.lathe('grate', [(rr - 0.011, -0.024), (rr + 0.011, -0.024), (rr + 0.011, 0.002), (rr + 0.009, 0.004), (rr - 0.009, 0.004), (rr - 0.011, 0.002), (rr - 0.011, -0.024)], 64)
    for k in range(24):
        a = np.radians(7.5 + k * 15)
        end = min(0.58 / max(abs(np.cos(a)), abs(np.sin(a))), 0.80)
        w.beam('grate', (0.20 * np.cos(a), -0.011, 0.20 * np.sin(a)), (end * np.cos(a), -0.011, end * np.sin(a)), 0.016, 0.026, 0.002)
    # two posts and a bar, and a rope that lets it grow
    for s in (-1, 1):
        w.tube('post', [(s * 0.36, -0.03, -0.16), (s * 0.36, 0.95, -0.16)], 0.030, 18)
        for y in (0.9,):
            w.tube('rope', [(s * 0.36 + 0.034 * np.cos(q), 0.80 + 0.0014 * q, -0.16 + 0.05 * np.sin(q)) for q in np.linspace(0, 2 * np.pi * 6, 90)], 0.0042, 6)
    w.tube('post', [(-0.46, 0.83, -0.103), (0.46, 0.83, -0.103)], 0.026, 18)
    w.tube('rope', [((0.100 + 0.001 * np.cos(3 * q)) * np.cos(q) + 0.02, 0.795 + 0.0016 * q, (0.125 + 0.002 * np.sin(5 * q)) * np.sin(q) - 0.025) for q in np.linspace(0, 2 * np.pi * 7, 190)], 0.0050, 6)
    # the string of lamps: round the trunk, then out along the boughs
    at = []
    def string(path, rad, turns, gap):
        t = np.linspace(0, len(path) - 1, max(int(turns * 14), 30))
        q = np.stack([np.interp(t, np.arange(len(path)), path[:, k]) for k in range(3)], 1)
        ahead = unit(np.gradient(q, axis=0))
        x = unit(np.cross(ahead, (0.3, 0.1, 1.0)))
        y = np.cross(ahead, x)
        a = np.linspace(0, 2 * np.pi * turns, len(t))[:, None]
        rr = np.interp(t, [0, len(path) - 1], rad)[:, None] + 0.003
        q = q + rr * (x * np.cos(a) + y * np.sin(a))
        w.tube('wire', q, 0.0017, 4, caps=False)
        run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))])
        for s in np.arange(0.05, run[-1], gap):
            c = np.array([np.interp(s, run, q[:, k]) for k in range(3)])
            m = np.array([np.interp(s, run, (x * np.cos(a) + y * np.sin(a))[:, k]) for k in range(3)])
            at.append((c, unit(m)))
    low = fine[(fine[:, 1] > 0.95) & (fine[:, 1] < 2.9)]
    string(low, (0.083, 0.062), 15, 0.085)
    for path in boughs[:13]:
        string(path, (0.030, 0.010), 7, 0.075)
    for k, (c, m) in enumerate(at):
        w.tube('bulb', [c, c + m * 0.007, c + m * 0.013], [0.0042, 0.0050, 0.0015], 6)
    with w.push(move(0.36, 0.60, -0.128)):
        w.box('tag', -0.045, -0.030, 0, 0.045, 0.030, 0.002)
    return np.array([c for c, _ in at])


def age(s, lamps):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    y = s.P[:, 1]
    trunk, wood = s.of('bark'), s.of('bark') + s.of('bough')
    b = wood + s.of('twig')
    # Bark of an old camphor: furrows that run up and split around long plates, cracks across the plates, and fibers
    wander = (s.noise(0.05, 31, 3) - 0.5)[:, None] * np.array([0.016, 0, 0.016])
    at = (s.P + wander).astype(np.float32)
    lines = np.abs(s.noise(0.021, 3, 3, stretch=(1, 4.5, 1), at=at) - 0.5) * 2
    small = np.abs(s.noise(0.009, 5, 3, stretch=(1, 3.0, 1), at=at) - 0.5) * 2
    across = np.abs(s.noise(0.016, 7, 2, stretch=(1.6, 1, 1.6), at=at) - 0.5) * 2
    plate = step(0.03, 0.26, lines) * (0.72 + 0.28 * step(0.02, 0.2, small)) * (0.84 + 0.16 * step(0.01, 0.1, across))
    fiber, grain = s.noise(0.0026, 8, 3, stretch=(1, 7, 1)), s.noise(0.0016, 9, 2)
    tone = s.noise(0.09, 10, 3)
    s.lay(b, np.array([0.092, 0.070, 0.052]) * ((0.22 + 0.95 * plate) * (0.62 + 0.5 * fiber + 0.25 * grain) * (0.75 + 0.5 * tone))[:, None], 0.88)
    s.high += wood * (trunk * 0.0042 + (1 - trunk) * 0.0016) * (plate - 0.6) + wood * ((fiber - 0.5) * 0.0011 + (grain - 0.5) * 0.0004)
    # Lichen sits on the plates in round patches, moss low down in the furrows
    spots = step(0.57, 0.62, s.noise(0.035, 4, 4)) * step(0.35, 0.8, plate)
    s.lay(wood * spots * 0.75, np.array([0.17, 0.19, 0.15]) * (0.7 + 0.6 * grain)[:, None], 0.95)
    s.lay(trunk * (1 - plate) * step(1.1, 0.1, y) * 0.7, (0.045, 0.060, 0.022), 0.97)
    leaf = s.of('leaf')
    tone = s.noise(0.10, 5, 2)
    s.lay(leaf, np.array([0.030, 0.062, 0.022])[None] * (0.6 + 0.9 * tone)[:, None], 0.38)
    s.lay(leaf * step(0.66, 0.74, s.noise(0.13, 6, 2)), (0.16, 0.10, 0.025), 0.5)
    s.lay(s.of('grate'), (0.055, 0.050, 0.048), 0.5, 0.7)
    s.lay(s.of('soil'), np.array([0.030, 0.024, 0.018]) * (0.5 + s.noise(0.006, 8, 3))[:, None], 0.95)
    s.high += s.of('soil') * s.noise(0.008, 9, 3) * 0.008
    post = s.of('post')
    s.lay(post, np.array([0.20, 0.125, 0.065]) * (0.55 + 0.8 * s.noise(0.004, 10, 3, stretch=(1, 0.05, 1)))[:, None], 0.75)
    s.lay(s.of('rope'), np.array([0.22, 0.17, 0.10]) * (0.6 + 0.8 * s.noise(0.002, 11, 2))[:, None], 0.95)
    s.lay(s.of('wire'), (0.010, 0.016, 0.012), 0.5)
    def tag(d, w, h):
        d.rectangle((0, 0, w, h), '#1f6a3c')
        write(d, 'クスノキ', w / 2, 20, 76, '#ffffff', weight=800, middle=True)
        write(d, '街路樹 7-118', w / 2, 120, 44, '#ffffff', weight=700, middle=True)
        write(d, '話しかけないでください', w / 2, 190, 38, '#ffe48a', weight=700, middle=True)
    s.stamp(a.label(440, 290, tag), (0.36, 0.60, -0.126), (1, 0, 0), (0, 1, 0), 0.088, depth=0.004, rough=0.4)
    rot = step(0.45, 0.62, s.noise(0.02, 12)) * s.of('grate')
    a.rust(s, rot, 13)
    a.grime(s, 0.6)
    a.dust(s, 0.7 * (1 - 0.5 * leaf))
    # every lamp lights what it touches. One in nine has died
    from scipy.spatial import cKDTree
    rng = np.random.default_rng(2)
    on = (rng.random(len(lamps)) > 0.11).astype(np.float32) * rng.uniform(0.7, 1.0, len(lamps))
    d, i = cKDTree(lamps).query(s.P, k=6, workers=-1)
    near = (on[i] * 0.00022 / (d ** 2 + 0.00022)).sum(1)
    warm = np.array([1.0, 0.62, 0.28])
    bulb = s.of('bulb')
    s.glow = ((1 - bulb) * np.clip(near, 0, 1.2))[:, None] * warm * (s.color + 0.01) * 2.2 + (bulb * on[i[:, 0]])[:, None] * np.array([1.0, 0.80, 0.50])
