"""A paper kite on bamboo with a painted face, patched, with bows on its tail. 0.66 wide, 0.84 m without the tail. Origin: where the sticks cross. See keepsakes.md."""
import numpy as np
from kit import smooth

EYES = [((0.5, 0.1, 1.7), (0, -0.05, 0), 50), ((-0.7, 0.3, -1.3), (0, -0.05, 0), 50)]
BEVEL = 0.0008
NEAR = 0.03
FAR = 0.22
SCALE = {'paper': 1.3}
GLOW = 1.2
TOP, LOW, WIDE = 0.28, -0.52, 0.33


def face(x, y):
    """How the wind fills it: back at the sides, and the paper sags between the sticks."""
    k = np.abs(x) / WIDE
    up = np.where(y > 0, y / TOP, y / LOW)
    return -0.085 * k ** 1.6 - 0.05 * up ** 2 * (y < 0) + 0.030 * np.sin(np.pi * np.clip(k, 0, 1)) * np.sin(np.pi * np.clip(up + k * 0.5, 0, 1)) * -1


def build(w):
    n = 44
    for s in (-1, 1):
        for q in (0, 1):
            u, v = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, n), indexing='ij')
            # a triangle between the spine, a wing tip and an end
            x = s * WIDE * u * (1 - v)
            y = (TOP if q == 0 else LOW) * v
            p = np.stack([x, y, face(x, y)], -1).reshape(-1, 3)
            i, j = np.meshgrid(np.arange(n - 1), np.arange(n - 1), indexing='ij')
            a = (i * n + j).ravel()
            f = np.concatenate([np.stack([a, a + n, a + n + 1], 1), np.stack([a, a + n + 1, a + 1], 1)])
            f = f[np.linalg.norm(np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]), axis=1) > 1e-9]
            nn = smooth(p, f)
            if nn[:, 2].mean() < 0:
                f, nn = f[:, ::-1], -nn
            uv = np.stack([x.ravel(), y.ravel()], 1)
            w.add('paper', p + (0, 0, 0.0005), nn, uv, f)
            w.add('back', p - (0, 0, 0.0005), -nn, uv, f[:, ::-1])
    # two bamboo sticks behind it, tied where they cross, and a string round the edge
    t = np.linspace(LOW - 0.012, TOP + 0.012, 30)
    w.tube('bamboo', np.stack([0 * t, t, face(0 * t, np.clip(t, LOW, TOP)) - 0.006], 1), 0.0042, 9)
    t = np.linspace(-WIDE - 0.010, WIDE + 0.010, 30)
    w.tube('bamboo', np.stack([t, 0 * t, face(np.clip(t, -WIDE, WIDE), 0 * t) - 0.012], 1), 0.0038, 9)
    for k in range(7):
        q = np.linspace(0, 2 * np.pi, 13)[:-1]
        e = (k - 3) * 0.0022
        w.tube('cord#e8ddc0', [(0.010 * np.cos(o) + e, 0.010 * np.sin(o) - e, -0.008 - 0.007 * np.cos(2 * o)) for o in q], 0.0011, 5, closed=True)
    rim = [(0, TOP), (WIDE, 0), (0, LOW), (-WIDE, 0)]
    line = []
    for (a, b), (c, d) in zip(rim, rim[1:] + rim[:1]):
        for o in np.linspace(0, 1, 14, endpoint=False):
            x, y = a + (c - a) * o, b + (d - b) * o
            line.append((x, y, face(np.array(x), np.array(y)) + 0.0002))
    w.tube('tape', line, 0.0036, 7, closed=True)
    # the bridle it flew from, cut
    w.tube('cord#e8ddc0', [(0, 0.13, face(np.array(0.0), np.array(0.13)) + 0.001), (0, 0.06, 0.10), (0.004, 0.02, 0.17)], 0.0012, 5)
    w.tube('cord#e8ddc0', [(0, -0.26, face(np.array(0.0), np.array(-0.26)) + 0.001), (0, -0.10, 0.09), (0.004, 0.02, 0.17)], 0.0012, 5)
    w.tube('cord#e8ddc0', [(0.004, 0.02, 0.17), (0.01, -0.03, 0.20), (0.03, -0.10, 0.19), (0.02, -0.17, 0.20)], 0.0012, 5)


def age(s):
    import wear as a
    from wear import step
    a.basics(s)
    x, y, z = s.P.T
    p, b = s.of('paper'), s.of('back')
    from type import write
    def paint(d, w, h):
        """A warrior's face for the boys' festival, in flat print colors."""
        X = lambda u: w / 2 + u * w / 0.70
        Y = lambda v: (0.30 - v) * h / 0.84
        d.polygon([(X(0), Y(0.285)), (X(0.335), Y(0)), (X(0), Y(-0.53)), (X(-0.335), Y(0))], fill='#0f9c86')
        d.polygon([(X(0), Y(0.285)), (X(0.335), Y(0)), (X(0.12), Y(0.02)), (X(0), Y(0.10)), (X(-0.12), Y(0.02)), (X(-0.335), Y(0))], fill='#e23a2e')
        d.polygon([(X(-0.14), Y(-0.02)), (X(0), Y(0.07)), (X(0.14), Y(-0.02)), (X(0.11), Y(-0.20)), (X(0), Y(-0.30)), (X(-0.11), Y(-0.20))], fill='#f6ead0')
        for k in (-1, 1):
            d.polygon([(X(k * 0.018), Y(-0.045)), (X(k * 0.12), Y(0.022)), (X(k * 0.125), Y(-0.008)), (X(k * 0.03), Y(-0.072))], fill='#101418')
            d.ellipse((X(k * 0.066) - 62, Y(-0.092) - 40, X(k * 0.066) + 62, Y(-0.092) + 40), fill='#ffffff', outline='#101418', width=14)
            d.ellipse((X(k * 0.060) - 27, Y(-0.090) - 27, X(k * 0.060) + 27, Y(-0.090) + 27), fill='#101418')
            d.polygon([(X(k * 0.105), Y(-0.11)), (X(k * 0.118), Y(-0.19)), (X(k * 0.045), Y(-0.17))], fill='#e23a2e')
        d.polygon([(X(-0.014), Y(-0.11)), (X(0.014), Y(-0.11)), (X(0.026), Y(-0.165)), (X(-0.026), Y(-0.165))], fill='#e8c9a0')
        d.polygon([(X(-0.055), Y(-0.20)), (X(0), Y(-0.19)), (X(0.055), Y(-0.20)), (X(0), Y(-0.245))], fill='#e23a2e', outline='#101418')
        for v in (-0.34, -0.39, -0.44):
            q = 0.335 * (1 - v / -0.53) - 0.004
            d.line([(X(-q), Y(v)), (X(0), Y(v - 0.02)), (X(q), Y(v))], fill='#ffd23c', width=26)
        write(d, '風', X(0), Y(0.215), 190, '#ffd23c', 'yuji-mai', 400, middle=True)
    art = a.label(1540, 1848, paint)
    for m, front in ((p, 1), (b, -1)):
        s.stamp(art, (0, -0.12, 0.0), (1, 0, 0), (0, 1, 0), 0.70, depth=0.20, rough=0.72) if front > 0 else None
    # from behind one sees the print through the paper, pale
    s.lay(b, '#d9c9a2', 0.8)
    h, w_ = art.shape[:2]
    u = np.clip(((x / 0.70) + 0.5) * w_, 0, w_ - 1).astype(int)
    v = np.clip((0.30 - y) * h / 0.84, 0, h - 1).astype(int)
    from stuff import linear
    through = art[v, u, :3] ** 2.2
    s.color += (through * 0.55 + 0.10 - s.color) * (b * 0.75)[:, None]
    fiber = s.noise(0.004, 2, 3, stretch=(6, 1, 1)) * 0.5 + s.noise(0.004, 5, 3, stretch=(1, 6, 1)) * 0.5
    s.tone(0.80 + 0.40 * fiber, p + b)
    s.high += (fiber - 0.5) * 0.0005 * (p + b)
    fold = step(0.006, 0.0, np.abs(x - 0.11 - 0.2 * y)) + step(0.005, 0.0, np.abs(y + 0.17 + 0.1 * x))
    s.lay((p + b) * np.clip(fold, 0, 1) * 0.30, '#efe2c4', 0.9)
    s.lay(s.of('bamboo'), '#c99a52', 0.45)
    s.lay(s.of('bamboo') * step(0.35, 0.0, np.abs(((x + y) * 9) % 1 - 0.5)) * 0.35, '#5a3a18', 0.6)
    s.lay(s.of('cord'), a.tints(s), 0.8)
    s.lay(s.of('tape'), '#e23a2e', 0.5)
    # two patches
    for at, size, c, turn in (((0.13, -0.13, 0.0), 0.07, '#f2b632', 0.3), ((-0.07, 0.15, 0.0), 0.055, '#e9e3d3', -0.4)):
        s.stamp(a.label(200, 200, lambda d, w, h: (d.rectangle((6, 6, w - 7, h - 7), fill=c), d.rectangle((20, 20, w - 21, h - 21), outline='#7a5a30', width=3))), at, (np.cos(turn), np.sin(turn), 0), (-np.sin(turn), np.cos(turn), 0), size, depth=0.20, rough=0.8)
    a.grime(s, 0.28)
    # paper lets the light through
    s.glow = (s.color * ((p + b) * 0.16)[:, None]).astype(np.float32)
