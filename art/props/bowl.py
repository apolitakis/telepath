"""A bowl of noodles, just set down: broth, an egg in halves, pork, scallions, a sheet of nori, chopsticks across. 200 mm across. See bowl.md."""
import numpy as np
from kit import move, rot_x, rot_y, rot_z, smooth

EYES = [((0.16, 0.24, 0.30), (0, 0.045, 0), 50), ((0.05, 0.20, 0.14), (0.0, 0.06, 0), 45)]
BEVEL = 0.0006
NEAR = 0.008
SCALE = {'glaze': 0.7}
R, TOP = 0.100, 0.062


def slab(w, mat, outline, y0, thick, bow):
    """A flat piece laid on the soup, a little bent."""
    p = np.array(outline, float)
    c = p.mean(0)
    rows = [np.c_[c + (p - c) * k, np.full(len(p), h)] for k, h in ((1e-3, 0), (0.6, 0), (0.94, 0), (1.0, -0.15), (1.0, -0.85), (0.94, -1), (1e-3, -1))]
    v = np.concatenate(rows)
    v = np.stack([v[:, 0], y0 + v[:, 2] * thick + bow * (1 - ((v[:, 0] - c[0]) ** 2 + (v[:, 1] - c[1]) ** 2) / 0.0012), v[:, 1]], 1)
    k = len(p)
    r, j = np.meshgrid(np.arange(len(rows) - 1), np.arange(k), indexing='ij')
    a, b = (r * k + j).ravel(), (r * k + (j + 1) % k).ravel()
    f = np.concatenate([np.stack([a, b, b + k], 1), np.stack([a, b + k, a + k], 1)])
    n = smooth(v, f)
    if n[:2 * k, 1].mean() < 0:
        f, n = f[:, ::-1], -n
    w.add(mat, v, n, np.zeros((len(v), 2)), f)


def blob(cx, cy, a, b, turn, k=28, rough=0.0, seed=0):
    t = np.linspace(0, 2 * np.pi, k, endpoint=False)
    r = 1 + rough * np.sin(3 * t + seed) + rough * 0.7 * np.sin(5 * t + 2 * seed)
    x, y, c, s = a * r * np.cos(t), b * r * np.sin(t), np.cos(turn), np.sin(turn)
    return np.stack([cx + x * c - y * s, cy + x * s + y * c], 1)


def build(w):
    rng = np.random.default_rng(8)
    # stoneware: foot, belly, a lip that turns out
    w.lathe('glaze#1e2430', [(0.0, 0.004), (0.036, 0.004), (0.038, 0.0), (0.043, 0.0), (0.0445, 0.009), (0.060, 0.016), (0.080, 0.034), (0.093, 0.056), (R - 0.0015, 0.076), (R, 0.0785), (R - 0.0008, 0.0805), (R - 0.003, 0.0805)], 72)
    w.lathe('glaze#d8cdb4', [(R - 0.003, 0.0805), (R - 0.0048, 0.078), (0.089, 0.058), (0.076, 0.038)], 72)
    w.lathe('soup', [(0.0905, TOP + 0.0009), (0.0895, TOP), (0.0, TOP)], 72)
    # noodles: loose skeins that dip in and out of the soup
    for k in range(70):
        a0, l = rng.uniform(0, 2 * np.pi), rng.uniform(1.0, 2.6)
        r0 = rng.uniform(0.012, 0.070)
        t = np.linspace(0, l, 26)
        r = r0 + 0.012 * np.sin(t * rng.uniform(1, 3) + rng.uniform(0, 6))
        c = np.array([rng.normal(0, 0.012), rng.normal(0, 0.012)])
        x, z = c[0] + r * np.cos(a0 + t), c[1] + r * np.sin(a0 + t)
        far = np.hypot(x, z)
        x, z = x * np.minimum(1, 0.082 / far), z * np.minimum(1, 0.082 / far)
        y = TOP - 0.0005 + 0.0050 * np.sin(np.pi * t / l) * rng.uniform(0.2, 1.4) * np.clip((0.086 - np.hypot(x, z)) / 0.03, 0.1, 1) + 0.0012 * np.sin(t * 5 + k)
        w.tube('noodle', np.stack([x, y, z], 1), 0.00135, 7)
    # half eggs
    for x, z, turn, lean in ((0.036, 0.030, 20, 12), (0.057, -0.006, -40, -10)):
        with w.push(move(x, TOP + 0.006, z) @ rot_y(turn) @ rot_x(lean)):
            th, ph = np.meshgrid(np.linspace(0, 2 * np.pi, 33), np.linspace(0, np.pi / 2, 9), indexing='ij')
            v = np.stack([0.0265 * np.cos(th) * np.cos(ph) * (1 + 0.10 * np.cos(th)), -0.019 * np.sin(ph), 0.0205 * np.sin(th) * np.cos(ph)], -1).reshape(-1, 3)
            i, j = np.meshgrid(np.arange(32), np.arange(8), indexing='ij')
            q = (i * 9 + j).ravel()
            f = np.concatenate([np.stack([q, q + 9, q + 10], 1), np.stack([q, q + 10, q + 1], 1)])
            n = smooth(v, f)
            if n[:, 1].mean() > 0:
                f, n = f[:, ::-1], -n
            w.add('white', v, n, np.zeros((len(v), 2)), f)
            rim = v[np.arange(32) * 9]
            v = np.concatenate([rim, rim * 0.55 + (0, 0.0002, 0), [[0, 0.0004, 0]]])
            f = [[(k + 1) % 32, k, 32 + k] for k in range(32)] + [[(k + 1) % 32, 32 + k, 32 + (k + 1) % 32] for k in range(32)] + [[32 + (k + 1) % 32, 32 + k, 64] for k in range(32)]
            w.add('white', v, np.tile([0, 1.0, 0], (65, 1)), np.zeros((65, 2)), f)
            v = [(0.004 + 0.0125 * np.cos(t), 0.0010, 0.0125 * np.sin(t)) for t in np.linspace(0, 2 * np.pi, 24, endpoint=False)] + [(0.004, 0.0016, 0)]
            w.add('yolk', v, np.tile([0, 1.0, 0], (25, 1)), np.zeros((25, 2)), [[(k + 1) % 24, k, 24] for k in range(24)])
    # pork, bamboo shoots, nori, greens
    slab(w, 'pork', blob(-0.028, 0.034, 0.034, 0.027, 0.4, 40, 0.05, 2), TOP + 0.0085, 0.0045, 0.002)
    slab(w, 'pork', blob(-0.048, 0.004, 0.033, 0.026, 1.4, 40, 0.05, 5), TOP + 0.0060, 0.0045, 0.002)
    for k in range(6):
        with w.push(move(-0.002 + 0.007 * k, TOP + 0.0065 + 0.0012 * (k % 2), -0.040 + 0.002 * k) @ rot_y(62 + 9 * k)):
            w.box('shoot', -0.022, -0.002, -0.0035, 0.022, 0.002, 0.0035, 0.0010)
    with w.push(move(-0.046, 0.077, -0.060) @ rot_y(36) @ rot_x(-24)):
        w.box('nori', -0.028, -0.030, -0.0003, 0.028, 0.030, 0.0003)
    for k in range(75):
        a, r = rng.uniform(0, 6.28), 0.030 * rng.random() ** 0.5
        with w.push(move(0.006 + r * np.cos(a), TOP + 0.0075 + 0.004 * rng.random() * (1 - r / 0.030), 0.002 + r * np.sin(a)) @ rot_y(rng.uniform(0, 360)) @ rot_x(rng.uniform(-50, 50))):
            q = rng.uniform(0.0016, 0.0030)
            w.lathe(f"onion#{rng.choice(['4f8a2c', '6fa63c', 'a9c46a', '3c7424'])}", [(q * 0.6, 0), (q, 0.0001), (q, 0.0016), (q * 0.6, 0.0017), (q * 0.6, 0.0)], 10)
    for s in (-1, 1):
        a, b = np.array([-0.128, 0.0835, 0.052 + s * 0.004]), np.array([0.112, 0.0835, 0.066 + s * 0.006])
        w.beam('stick', a, b, 0.0062, 0.0056, 0.0012)


def age(s):
    import wear as a
    from wear import step
    a.basics(s)
    x, y, z = s.P.T
    g = s.of('glaze')
    s.rough[g > 0] = 0.10
    s.lay(g * step(0.62, 0.72, s.noise(0.0025, 1, 2)) * (y < 0.076) * 0.6, (0.075, 0.085, 0.105), 0.12)
    s.high += g * (s.noise(0.02, 2) - 0.5) * 0.0004
    ring = g * np.exp(-((y - 0.0795) / 0.0012) ** 2)
    s.lay(ring, (0.15, 0.075, 0.035), 0.25)
    s.lay(g * step(0.008, 0.003, y), (0.26, 0.20, 0.15), 0.85)
    m = s.of('soup')
    fat = s.noise(0.007, 3, 2)
    s.lay(m, np.array([0.215, 0.088, 0.020]) * (0.75 + 0.5 * s.noise(0.03, 4))[:, None], 0.05)
    spots = step(0.60, 0.64, fat)
    s.lay(m * spots * 0.55, (0.42, 0.19, 0.035), 0.03)
    s.high += m * spots * 0.00015
    s.lay(m * step(0.080, 0.090, np.hypot(x, z)) * 0.5, (0.33, 0.17, 0.05))
    n = s.of('noodle')
    s.lay(n, np.array([0.66, 0.46, 0.17]) * (0.85 + 0.3 * s.noise(0.012, 5))[:, None], 0.24)
    s.lay(s.of('white'), np.array([0.70, 0.60, 0.47]) * (0.92 + 0.12 * s.noise(0.006, 6))[:, None], 0.22)
    s.lay(s.of('yolk'), np.array([0.78, 0.26, 0.018]) * (0.85 + 0.35 * s.noise(0.006, 7))[:, None], 0.12)
    p = s.of('pork')
    fat = step(0.50, 0.58, s.noise(0.010, 8, 3, stretch=(1.6, 1, 0.7)))
    s.lay(p, np.array([0.36, 0.175, 0.105]) * (0.8 + 0.4 * s.noise(0.003, 9, 3))[:, None], 0.34)
    s.lay(p * fat, (0.62, 0.47, 0.35), 0.22)
    s.lay(p * s.edge * 0.8, (0.17, 0.060, 0.022), 0.3)
    s.high += p * (s.noise(0.002, 10, 3) - 0.5) * 0.0005
    b = s.of('shoot')
    s.lay(b, np.array([0.50, 0.29, 0.10]) * (0.75 + 0.5 * s.noise(0.003, 11, 3, stretch=(8, 1, 1)))[:, None], 0.35)
    k = s.of('nori')
    s.lay(k, np.array([0.012, 0.020, 0.012]) * (0.6 + 0.9 * s.noise(0.0025, 12, 3))[:, None], 0.80)
    s.high += k * (s.noise(0.002, 13, 3) - 0.5) * 0.0002
    s.lay(s.of('onion'), a.tints(s), 0.35)
    t = s.of('stick')
    s.lay(t, np.array([0.30, 0.115, 0.045]) * (0.7 + 0.6 * s.noise(0.006, 14, 3, stretch=(14, 1, 1)))[:, None], 0.28)
    s.lay((1 - g - t) * s.hollow * 0.45, (0.10, 0.040, 0.010), 0.2)
