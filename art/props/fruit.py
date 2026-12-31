"""A shallow crate of slats, heaped with mandarins and a price on a card. 420 x 310 mm. See fruit.md."""
import numpy as np
from kit import move, rot_x, rot_y, rot_z

EYES = [((0.30, 0.42, 0.62), (0, 0.09, 0), 45), ((0.12, 0.26, 0.34), (0.0, 0.13, 0.03), 50)]
BEVEL = 0.001
NEAR = 0.02
W, D, H, T = 0.21, 0.155, 0.115, 0.007


def heap(n=64, seed=5):
    """Lets balls fall into the crate until they lie still."""
    rng = np.random.default_rng(seed)
    r = rng.uniform(0.029, 0.0355, n)
    p = np.stack([rng.uniform(-0.15, 0.15, n), np.linspace(0.06, 0.42, n), rng.uniform(-0.1, 0.1, n)], 1)
    for k in range(1600):
        p[:, 1] -= 0.0010 * (1 - k / 1700)
        for _ in range(3):
            d = p[:, None] - p[None]
            l = np.linalg.norm(d, axis=2) + np.eye(n)
            deep = np.maximum(r[:, None] + r[None] - l, 0) * (1 - np.eye(n))
            p += (d / l[:, :, None] * deep[:, :, None]).sum(1) * 0.42
            low = p[:, 1] < H + 0.01
            p[:, 1] = np.maximum(p[:, 1], r + 0.012)
            for a, e in ((0, W - T), (2, D - T)):
                p[low, a] = np.clip(p[low, a], -e + r[low], e - r[low])
    inside = (np.abs(p[:, 0]) < W) & (np.abs(p[:, 2]) < D)
    return p[inside], r[inside]


def mandarin(w, r, rng):
    """Flat at the poles, a dimple with a button where the stalk was."""
    th, ph = np.meshgrid(np.linspace(0, 2 * np.pi, 29), np.linspace(0, np.pi, 19), indexing='ij')
    lobes = 1 + 0.010 * np.cos(th * 9) * np.sin(ph) ** 2
    q = r * lobes * (1 - 0.10 * np.exp(-(ph / 0.22) ** 2) - 0.05 * np.exp(-((np.pi - ph) / 0.2) ** 2))
    v = np.stack([q * np.sin(ph) * np.cos(th), q * np.cos(ph) * 0.86, -q * np.sin(ph) * np.sin(th)], -1).reshape(-1, 3)
    i, j = np.meshgrid(np.arange(28), np.arange(18), indexing='ij')
    a = (i * 19 + j).ravel()
    f = np.concatenate([np.stack([a, a + 1, a + 20], 1), np.stack([a, a + 20, a + 19], 1)])
    c = rng.choice(['d9640f', 'de6d12', 'd35a0c', 'e07a1a', 'cf6410'])
    # a globe's own directions, so that no seam shows
    n = v / np.linalg.norm(v, axis=1)[:, None]
    if (np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]) * n[f[:, 0]]).sum() < 0:
        f = f[:, ::-1]
    w.add(f'peel#{c}', v, n, np.zeros((len(v), 2)), f)
    w.lathe('stalk', [(0.0030, r * 0.76), (0.0026, r * 0.795), (0.0, r * 0.80)], 7)
    if rng.random() < 0.10:
        leaf(w, r, rng)


def leaf(w, r, rng):
    t = np.linspace(0, 1, 9)
    a = rng.uniform(0, 6.28)
    with w.push(rot_y(np.degrees(a))):
        for s in (-1, 1):
            for i in range(8):
                q = []
                for k, out in ((i, 0), (i + 1, 0), (i + 1, 1), (i, 1)):
                    q.append((0.002 + t[k] * 0.048, r * 0.80 + 0.012 * np.sin(t[k] * 2.6) + out * 0.004, s * out * 0.012 * np.sin(np.pi * min(t[k] * 1.02, 1)) ** 0.8))
                w.quad('leaf#3f6b2a', *(q if s > 0 else q[::-1]))
                w.quad('leaf#3f6b2a', *[(x, y - 0.0006, z) for x, y, z in (q[::-1] if s > 0 else q)])


def build(w):
    rng = np.random.default_rng(3)
    # slats on corner posts, with gaps
    for s in (-1, 1):
        for k, y in enumerate((0.012, 0.066)):
            w.box('wood', -W, y, s * D - 0.0035, W, y + 0.046, s * D + 0.0035, 0.0008)
            w.box('wood', s * W - 0.0035, y + 0.001, -D + 0.004, s * W + 0.0035, y + 0.045, D - 0.004, 0.0008)
        for z in (-1, 1):
            w.box('wood', s * (W - 0.016) - 0.012, 0.002, z * (D - 0.016) - 0.012, s * (W - 0.016) + 0.012, H + 0.006, z * (D - 0.016) + 0.012, 0.0008)
            for y in (0.024, 0.046, 0.078, 0.100):
                with w.push(move(s * (W - 0.016), y, z * (D + 0.0035)) @ (rot_y(0) if z > 0 else rot_y(180))):
                    w.box('steel', -0.0016, -0.0016, 0, 0.0016, 0.0016, 0.0007)
    for x in np.linspace(-W + 0.03, W - 0.03, 6):
        w.box('wood', x - 0.026, 0.0, -D + 0.002, x + 0.026, 0.0065, D - 0.002, 0.0008)
    p, r = heap()
    for c, q in zip(p, r):
        with w.push(move(*c) @ rot_y(rng.uniform(0, 360)) @ rot_x(rng.uniform(-70, 70)) @ rot_z(rng.uniform(-70, 70))):
            mandarin(w, q, rng)
    # price on a card, on a wire
    with w.push(move(0.075, 0.20, 0.115) @ rot_y(-8) @ rot_x(-14)):
        w.box('card', -0.055, 0.0, -0.0006, 0.055, 0.075, 0.0006)
        w.tube('steel', [(0, 0.02, -0.0025), (0, -0.09, -0.0025)], 0.0014, 6)


def age(s):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    m = s.of('peel')
    s.lay(m, a.tints(s), 0.40)
    s.lay(s.of('leaf'), a.tints(s), 0.45)
    pore = s.noise(0.0022, 1, 2)
    s.high -= m * step(0.60, 0.80, pore) * 0.00022
    s.color *= (1 + m * (0.35 * (s.noise(0.025, 2) - 0.5) - 0.10 * step(0.60, 0.80, pore)))[:, None]
    s.lay(m * step(0.72, 0.86, s.noise(0.012, 3)) * 0.35, (0.42, 0.24, 0.030), 0.5)
    s.lay(s.of('stalk'), (0.10, 0.115, 0.035), 0.8)
    s.lay(s.of('wood'), np.array([0.40, 0.29, 0.17]) * (0.62 + 0.7 * s.noise(0.010, 4, 4, stretch=(12, 1, 1)))[:, None], 0.78)
    a.rust(s, s.of('steel') * step(0.3, 0.6, s.noise(0.01, 5)), 6)
    s.lay(s.of('card'), (0.72, 0.68, 0.55), 0.7)
    face = a.label(440, 300, lambda d, w, h: (write(d, 'みかん', w / 2, 8, 88, '#1d1d1f', middle=True, weight=800), write(d, '一山 380', w / 2, 138, 92, '#c0231a', middle=True, weight=800)))
    t, c = np.radians(-14), np.radians(-8)
    up = np.array([np.sin(c) * np.sin(-t) * -1, np.cos(t), np.cos(c) * np.sin(t)])
    s.stamp(face, np.array([0.075, 0.20, 0.115]) + up * 0.0375, (np.cos(c), 0, -np.sin(c)), up, 0.104, depth=0.004, rough=0.6)
    s.lay(s.of('wood') * s.hollow * 0.7, (0.05, 0.035, 0.022), 0.9)
    a.grime(s, 0.5)
