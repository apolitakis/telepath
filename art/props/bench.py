"""A lobby bench: a pad of brown leather in channels on a steel frame, 1800 x 520 x 440 mm. See bench.md."""
import numpy as np
from kit import circle, move, rot_x, rot_y, smooth

EYES = [((1.35, 1.05, 1.75), (0, 0.27, 0), 45), ((0.75, 0.75, 0.75), (0.35, 0.42, 0.05), 50)]
BEVEL = 0.002
NEAR = 0.03
W, D, Y0, Y1 = 0.90, 0.26, 0.335, 0.435
CH = 12


def pad(w):
    """One skin over top and sides. Channels bulge between their seams, the middle has been sat in."""
    nx, k = 12 * 14 + 1, 64
    x = np.linspace(-1, 1, nx)
    a = np.linspace(0, 2 * np.pi, k, endpoint=False)
    p = 2 / 7.0
    cz, cy = np.sign(np.cos(a)) * np.abs(np.cos(a)) ** p, np.sign(np.sin(a)) * np.abs(np.sin(a)) ** p
    rows = []
    rng = np.random.default_rng(4)
    soft = rng.uniform(0.7, 1.25, CH + 1)
    for u in x:
        c = (u + 1) / 2 * CH
        i = min(int(c), CH - 1)
        puff = np.abs(np.sin(np.pi * (c - i))) ** 0.45 * soft[i]
        end = np.clip((1 - abs(u)) * W / 0.022, 0, 1) ** 0.5
        sat = 0.012 * np.exp(-((u + 0.42) / 0.20) ** 2) + 0.009 * np.exp(-((u - 0.45) / 0.22) ** 2)
        half = (Y1 - Y0) / 2
        up = np.where(cy > 0, 1.0, 0.0)
        z = cz * (D - 0.012 + 0.012 * puff) * (0.93 + 0.07 * end)
        y = (Y0 + Y1) / 2 + cy * half * (0.80 + 0.20 * end) + up * (0.014 * (puff - 1) - sat * (1 - (cz * 0.9) ** 4)) * np.abs(cy) ** 3
        rows.append(np.stack([np.full(k, u * W), y, z], 1))
    v = np.concatenate(rows)
    r, j = np.meshgrid(np.arange(nx - 1), np.arange(k), indexing='ij')
    q, b = (r * k + j).ravel(), (r * k + (j + 1) % k).ravel()
    f = np.concatenate([np.stack([q, b, b + k], 1), np.stack([q, b + k, q + k], 1)])
    for e in (0, nx - 1):
        c = len(v)
        v = np.concatenate([v, v[e * k:(e + 1) * k].mean(0)[None]])
        t = np.stack([np.arange(k) + e * k, (np.arange(k) + 1) % k + e * k, np.full(k, c)], 1)
        f = np.concatenate([f, t if e else t[:, ::-1]])
    n = smooth(v, f)
    if ((v - (0, 0.385, 0)) * n).sum() < 0:
        f, n = f[:, ::-1], -n
    w.add('leather', v, n, np.zeros((len(v), 2)), f)


def build(w):
    pad(w)
    for s in (-1, 1):
        w.box('black', -W + 0.02, Y0 - 0.032, s * (D - 0.045) - 0.018, W - 0.02, Y0 + 0.004, s * (D - 0.045) + 0.018, 0.002)
    for x in (-0.66, 0.66):
        # a flat steel hoop as a leg
        a, b = -D + 0.03, D - 0.03
        w.box('steel', x - 0.030, 0.0, a, x + 0.030, 0.010, b, 0.002)
        for z0, z1 in ((a, a + 0.010), (b - 0.010, b)):
            w.box('steel', x - 0.030, 0.0095, z0, x + 0.030, Y0 - 0.030, z1, 0.002)
        w.box('steel', x - 0.030, Y0 - 0.040, a + 0.009, x + 0.030, Y0 - 0.0305, b - 0.009, 0.002)
        for z in (-0.2, 0.2):
            with w.push(move(x, 0.010, z) @ rot_x(-90)):
                w.extrude('steel', circle(0.006, 16), 0, 0.0022, 0.0006)


def age(s):
    import wear as a
    from wear import step
    a.basics(s)
    x, y, z = s.P.T
    m = s.of('leather')
    grain = s.noise(0.0026, 1, 3)
    s.lay(m, np.array([0.130, 0.056, 0.026]) * (0.75 + 0.5 * s.noise(0.09, 2))[:, None], 0.36)
    s.high += m * (np.abs(grain - 0.5) * 0.00055 + (s.noise(0.0011, 3, 2) - 0.5) * 0.00010)
    s.lay(m * step(0.10, 0.02, np.abs(grain - 0.5)) * 0.35, (0.050, 0.021, 0.010), 0.55)
    # seams between the channels, with stitches
    c = (x / W + 1) / 2 * CH
    d = (c - np.round(c)) * 2 * W / CH
    inner = m * (np.abs(x) < W - 0.05)
    s.high -= inner * np.exp(-(d / 0.0013) ** 2) * 0.0016
    s.lay(inner * np.exp(-(d / 0.0016) ** 2) * 0.8, (0.020, 0.009, 0.005), 0.8)
    run = np.where(np.abs(s.G[:, 1]) > 0.5, z, y)
    for o in (-0.0042, 0.0042):
        t = np.exp(-((d - o) / 0.0006) ** 2) * (np.abs((run / 0.0042) % 1 - 0.5) < 0.33)
        s.high += inner * t * 0.00035
        s.lay(inner * t, (0.30, 0.19, 0.10), 0.7)
    # creases across the places where people sit, polish on top, cracks at the front edge
    seat = m * step(0.7, 0.95, s.G[:, 1]) * (np.exp(-((x + 0.38) / 0.22) ** 2) + np.exp(-((x - 0.40) / 0.22) ** 2))
    crease = np.abs(s.noise(0.035, 5, 3, stretch=(0.45, 1, 1.6)) - 0.5)
    s.high -= seat * np.exp(-(crease / 0.030) ** 2) * 0.0005
    s.lay(seat * np.exp(-(crease / 0.022) ** 2) * 0.4, (0.055, 0.024, 0.012), 0.5)
    s.rough -= seat * 0.12
    worn = m * step(0.35, 0.85, s.edge) * step(0.35, 0.7, s.noise(0.03, 6))
    s.lay(worn * 0.55, (0.27, 0.145, 0.075), 0.6)
    q = s.of('steel')
    s.lay(q, np.array([0.40, 0.40, 0.41]) * (0.85 + 0.3 * s.noise(0.0018, 7, 2, stretch=(20, 1, 1)))[:, None], 0.30, 1.0)
    s.lay(s.of('black'), (0.018, 0.018, 0.019), 0.6)
    a.dust(s, 0.35)
