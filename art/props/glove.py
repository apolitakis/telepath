"""A boxing glove that somebody won with once: red leather, cream cuff, laces. 0.30 wide, 0.46 m high, larger than life. Origin: its middle. See keepsakes.md."""
import numpy as np
from kit import circle, smooth

EYES = [((0.55, 0.15, 0.75), (0, 0.0, 0), 50), ((-0.45, 0.1, -0.8), (0, 0.0, 0), 50)]
BEVEL = 0.0012
NEAR = 0.02
FAR = 0.16
CUFF, RIM = -0.095, -0.215


def union(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def ball(P, c, r):
    """Roughly the distance to an egg."""
    q = (P - np.array(c)) / np.array(r)
    return (np.linalg.norm(q, axis=-1) - 1) * min(r)


def stick(P, a, b, ra, rb):
    a, b = np.array(a, float), np.array(b, float)
    d = b - a
    t = np.clip(((P - a) @ d) / (d @ d), 0, 1)
    return np.linalg.norm(P - a - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t)


def cuff(y):
    """Its two half widths at a height: narrow at the wrist and open at the end."""
    t = np.clip((CUFF + 0.03 - y) / 0.15, 0, 1)
    return 0.072 + 0.016 * t ** 1.5, 0.060 + 0.013 * t ** 1.5


def shape(P):
    """The stuffed part: the back of the hand, the roll of the fingers, their tips in the palm, a thumb along the side."""
    y = P[..., 1]
    back = ball(P, (0.002, 0.055, 0.018), (0.104, 0.130, 0.072))
    roll = stick(P, (-0.052, 0.128, 0.018), (0.062, 0.120, 0.018), 0.080, 0.072)
    d = union(back, roll, 0.045)
    tips = stick(P, (-0.050, 0.070, -0.052), (0.056, 0.064, -0.052), 0.058, 0.052)
    d = union(d, tips, 0.012)
    d = union(d, stick(P, (0, -0.10, 0), (0, 0.0, 0.0), 0.062, 0.074), 0.05)
    thumb = union(stick(P, (-0.098, -0.010, -0.004), (-0.110, 0.072, -0.034), 0.037, 0.040), stick(P, (-0.110, 0.072, -0.034), (-0.088, 0.106, -0.060), 0.040, 0.034), 0.01)
    d = union(d, thumb, 0.007)
    # seams pull the padding in
    d += 0.0035 * np.exp(-((P[..., 1] - 0.165) / 0.004) ** 2) * (P[..., 2] > 0.0)
    return np.maximum(d, CUFF - y)


def build(w):
    from skimage.measure import marching_cubes
    h = 0.0036
    g = [np.arange(a, b, h) for a, b in ((-0.17, 0.16), (-0.12, 0.22), (-0.13, 0.12))]
    P = np.stack(np.meshgrid(*g, indexing='ij'), -1)
    v, f, _, _ = marching_cubes(shape(P), 0.0, spacing=(h, h, h))
    v = v + np.array([q[0] for q in g])
    f = f[:, ::-1]
    n = smooth(v, f)
    if (n * (v - v.mean(0))).sum() < 0:
        f, n = f[:, ::-1], -n
    w.add('leather', v, n, np.zeros((len(v), 2)), f)
    # the cuff: an oval sleeve with a folded rim, and the dark one looks into
    k = 72
    a = np.linspace(0, 2 * np.pi, k, endpoint=False)
    def oval(y, more=0.0):
        rx, rz = cuff(y)
        return np.stack([(rx + more) * np.cos(a), np.full(k, y), (rz + more) * np.sin(a)], 1)
    rows = [oval(CUFF + 0.016, -0.004), oval(CUFF + 0.016, 0.003), oval(CUFF + 0.010, 0.006), oval(CUFF - 0.02, 0.005), oval(CUFF - 0.05, 0.006), oval(CUFF - 0.08, 0.005), oval(RIM + 0.012, 0.005)]
    skin(w, 'cream', rows)
    skin(w, 'lining', [oval(RIM + 0.004, -0.004), oval(CUFF - 0.02, -0.010), oval(CUFF, -0.05)], True)
    w.add('lining', *lid(oval(CUFF, -0.05)))
    for y, r, more in ((RIM + 0.007, 0.0085, 0.001), (CUFF + 0.012, 0.0052, 0.005)):
        w.tube('piping', oval(y, more), r, 10, closed=True)
    # laces across the inside of the wrist, through eyelets, and a bow
    def on(x, y):
        rx, rz = cuff(y)
        return (x, y, -(rz + 0.010) * np.sqrt(max(0.0, 1 - (x / (rx + 0.01)) ** 2)))
    ys = np.linspace(CUFF + 0.002, RIM + 0.030, 5)
    for i, y in enumerate(ys):
        for s in (-1, 1):
            x0, _, z0 = on(s * 0.026, y)
            ring = [(x0 + 0.0052 * np.cos(q), y + 0.0052 * np.sin(q), z0 + 0.002) for q in a[::5]]
            w.tube('brass', ring, 0.0016, 6, closed=True)
        if i:
            for s in (-1, 1):
                p = [np.array(on(s * 0.026, ys[i - 1])), np.array(on(s * 0.010, ys[i - 1] * 0.7 + y * 0.3)), np.array(on(-s * 0.010, ys[i - 1] * 0.3 + y * 0.7)), np.array(on(-s * 0.026, y))]
                for q, o in zip(p, (0.001, 0.003 + 0.002 * (s > 0), 0.003 + 0.002 * (s > 0), 0.001)):
                    q[2] -= o
                w.tube('lace', p, 0.0026, 7)
    knot = np.array(on(0, ys[0])) + (0, 0.004, -0.006)
    for s in (-1, 1):
        q = np.linspace(0, 2 * np.pi, 15)[1:-1]
        w.tube('lace', [knot] + [knot + (s * 0.030 * np.sin(t / 2) ** 2 + s * 0.004, 0.012 * np.sin(t) + 0.010 * np.sin(t / 2), -0.004 - 0.006 * np.sin(t / 2)) for t in q] + [knot], 0.0026, 7)
        t = np.linspace(0, 1, 9)
        w.tube('lace', [knot + (s * (0.006 + 0.020 * u), -0.075 * u ** 1.3 - 0.01 * u, -0.006 + 0.004 * np.sin(u * 9 + s)) for u in t], 0.0026, 7)
    # stitches around the thumb and over the knuckles
    for y in (0.165,):
        for x in np.linspace(-0.085, 0.092, 30):
            z = reach(x, y + 0.006)
            if z is not None:
                w.tube('thread', [(x, y - 0.006, z + 0.0002), (x + 0.0012, y, z + 0.0012), (x, y + 0.006, reach(x, y + 0.012) or z)], 0.0009, 5)


def reach(x, y):
    """How far forward the leather is there."""
    z = np.linspace(0.12, 0.0, 400)
    d = shape(np.stack([np.full(400, x), np.full(400, y), z], 1))
    i = np.flatnonzero(d < 0)
    return float(z[i[0]]) if len(i) else None


def skin(w, mat, rows, inside=False):
    v = np.concatenate(rows)
    k = len(rows[0])
    r, j = np.meshgrid(np.arange(len(rows) - 1), np.arange(k), indexing='ij')
    a, b = (r * k + j).ravel(), (r * k + (j + 1) % k).ravel()
    f = np.concatenate([np.stack([a, b, b + k], 1), np.stack([a, b + k, a + k], 1)])
    n = smooth(v, f)
    out = (n * (v * (1, 0, 1))).sum() > 0
    if out == inside:
        f, n = f[:, ::-1], -n
    w.add(mat, v, n, np.zeros((len(v), 2)), f)


def lid(ring):
    v = np.concatenate([ring, ring.mean(0)[None]])
    k = len(ring)
    f = np.array([[i, (i + 1) % k, k] for i in range(k)])
    n = smooth(v, f)
    if n[:, 1].mean() > 0:
        f, n = f[:, ::-1], -n
    return v, n, np.zeros((len(v), 2)), f


def age(s):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    l, c = s.of('leather'), s.of('cream')
    x, y, z = s.P.T
    # leather: pores, creases where it bends, a shine where it has hit
    grain = s.noise(0.0035, 1, 3)
    crease = np.abs(s.noise(0.030, 2, 4, stretch=(1, 2.2, 1)) - 0.5)
    s.lay(l, '#c00d16', 0.34)
    s.tone(0.80 + 0.36 * s.noise(0.09, 3), l)
    s.high += (grain - 0.5) * 0.00045 * l
    fold = step(0.030, 0.0, crease) * l * step(0.45, 0.6, s.noise(0.08, 9))
    s.high -= fold * 0.0009
    s.lay(fold * 0.55, '#4a0508', 0.5)
    worn = l * step(0.55, 0.85, s.noise(0.035, 4, 4) * 0.55 + 0.75 * s.edge + 0.3 * np.exp(-((y - 0.13) / 0.05) ** 2) * (z > 0.03))
    s.lay(worn * 0.55, '#8c3a2c', 0.62)
    s.lay(c, '#e3d3ae', 0.52)
    s.high += (s.noise(0.003, 6, 3) - 0.5) * 0.0004 * c
    s.lay(s.of('piping'), '#1b1a1c', 0.38)
    s.lay(s.of('lining'), '#33261f', 0.9)
    s.lay(s.of('lace') + s.of('thread'), '#efe7d2', 0.8)
    # printed on the cuff and over the back of the hand
    def champ(d, w, h):
        write(d, '勝', w / 2, 0, 215, '#c00d16', 'reggae-one', 400, middle=True)
        write(d, 'GOLDEN BELL', w / 2, 292, 64, '#1b1a1c', 'bebas-neue', 400, middle=True)
    s.stamp(a.label(420, 370, champ), (0, CUFF - 0.056, 0.075), (1, 0, 0), (0, 1, 0), 0.098, depth=0.05, rough=0.5)
    def star(d, w, h):
        p = [(w / 2 + (w * 0.47 if i % 2 == 0 else w * 0.19) * np.sin(i * np.pi / 5), h / 2 - (w * 0.47 if i % 2 == 0 else w * 0.19) * np.cos(i * np.pi / 5)) for i in range(10)]
        d.polygon(p, fill='#e9c46a')
    flaky = step(0.30, 0.45, s.noise(0.008, 12, 4))
    s.stamp(a.label(300, 300, star), (0.0, 0.045, 0.095), (1, 0, 0), (0, 1, -0.1), 0.088, depth=0.06, rough=0.3, metal=0.6, wear=flaky)
    a.scratches(s, l, 70, 8, 0.06, 0.00008, '#5a0a0c')
    a.grime(s, 0.55)
