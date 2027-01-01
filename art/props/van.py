"""A small delivery van, parked by somebody who will be right back. 1.48 x 1.95 x 3.4 m. A cab and a hold full of parcels behind real glass. Front toward +z, wheels on y = 0, origin in the middle. See van.md."""
import numpy as np
import car as c
from kit import ball, bend, circle, move, rot_x, rot_y, rot_z, rounded, smooth

EYES = [((2.9, 1.65, 4.1), (0.0, 0.85, 0.1), 42), ((-3.0, 1.8, -3.9), (0.0, 0.85, -0.1), 42), ((1.75, 1.62, -0.35), (0.0, 1.22, -0.45), 58), ((0.55, 1.75, 2.75), (-0.05, 1.10, 0.9), 44)]
BEVEL = 0.003
NEAR = 0.06
GLOW = 2.0
FAR = 0.12
SCALE = c.SCALE | {'roof': 0.5, 'plate': 1.8, 'lamp': 1.6, 'shell': 1.0, 'parcel': 0.8, 'tape': 0.5, 'label': 3.0, 'floor': 0.4, 'shelf': 0.5, 'note': 1.6, 'phone': 2.5, 'tarp': 0.6}
AXLES, R, ARCH = (0.985, -1.115), 0.272, 0.330
CY = R + 0.016
TOP = 1.845


def line(y, keys):
    from scipy.interpolate import PchipInterpolator
    k = np.array(keys, float)
    return PchipInterpolator(k[:, 0], k[:, 1])(y)


def front(y):
    return line(y, [(0.18, 1.58), (0.26, 1.655), (0.40, 1.690), (0.56, 1.692), (0.80, 1.672), (0.96, 1.630), (1.03, 1.580), (1.12, 1.518), (1.50, 1.245), (1.74, 1.060), (1.82, 0.965), (1.845, 0.90)])


def rear(y):
    return line(y, [(0.18, -1.62), (0.26, -1.675), (0.45, -1.695), (0.95, -1.692), (1.2, -1.675), (1.72, -1.615), (1.82, -1.575), (1.845, -1.54)])


def half(y):
    return line(y, [(0.18, 0.690), (0.24, 0.716), (0.34, 0.730), (0.66, 0.7375), (1.02, 0.732), (1.14, 0.722), (1.72, 0.640), (1.82, 0.606), (1.845, 0.575)])


def ring(y, n):
    """Around the van at one height, from the middle of its back."""
    h, zf, zr = half(y), front(y), rear(y)
    rf, rb = 0.17 - 0.03 * np.clip((y - 1.0) / 0.3, 0, 1), 0.075
    pts = []
    def arc(cx, cz, r, a0, a1, k):
        return [(cx + r * np.cos(a), cz + r * np.sin(a)) for a in np.linspace(a0, a1, k)]
    a = np.pi / 2
    path = [(0, zr), *arc(h - rb, zr + rb, rb, -a, 0, 9), *arc(h - rf, zf - rf, rf, 0, a, 13), *[(-x, z) for x, z in reversed([*arc(h - rb, zr + rb, rb, -a, 0, 9), *arc(h - rf, zf - rf, rf, 0, a, 13)])], (0, zr)]
    p = np.array(path)
    # every ring is cut at the same shares, so that upright lines stay upright
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
    q = np.linspace(0, s[-1], n + 1)
    x, z = np.interp(q, s, p[:, 0]), np.interp(q, s, p[:, 1])
    e = np.clip(1 - (x / h) ** 2, 0, 1)
    z = z + np.where(z > 0.3, 0.050 * e * np.clip((z - 0.3) / 0.5, 0, 1), 0) - np.where(z < -1.3, 0.022 * e, 0)
    return np.stack([x, np.full(n + 1, y), z], 1)


SIDES = [([(0.52, 1.12), (1.20, 1.12), (1.20, 1.25), (0.91, 1.665), (0.52, 1.665)], 0.045), ([(-0.52, 1.12), (0.40, 1.12), (0.40, 1.665), (-0.52, 1.665)], 0.045), ([(-1.50, 1.12), (-0.64, 1.12), (-0.64, 1.665), (-1.50, 1.665)], 0.045)]
SHIELD = ([(-0.661, 1.075), (0.661, 1.075), (0.569, 1.755), (-0.569, 1.755)], 0.07)
HATCH = ([(-0.638, 1.13), (0.638, 1.13), (0.562, 1.665), (-0.562, 1.665)], 0.06)


def skin(x, y, way=1):
    """Where the front or the back is, for what sits on it."""
    h = half(y)
    r = 0.17 - 0.03 * np.clip((y - 1.0) / 0.3, 0, 1) if way > 0 else 0.075
    q = np.clip(np.abs(x) - (h - r), 0, r)
    e = np.clip(1 - (x / h) ** 2, 0, 1)
    in_ = r - np.sqrt(np.maximum(r * r - q * q, 0))
    return front(y) + 0.050 * e - in_ if way > 0 else rear(y) - 0.022 * e + in_


def deep(p, n):
    """How far inside a window each point of the skin lies, and which window: three at the sides, then front and back."""
    out, which = np.full(len(p), -1.0), np.full(len(p), -1)
    flank = np.abs(n[:, 0]) > 0.72
    looks = [(flank, [2, 1], w) for w in SIDES] + [(n[:, 2] > 0.35, [0, 1], SHIELD), (n[:, 2] < -0.5, [0, 1], HATCH)]
    for k, (on, ax, (o, r)) in enumerate(looks):
        d = np.where(on, c.inside(p[:, ax], o, r), -1.0)
        which = np.where(d > out, k, which)
        out = np.maximum(out, d)
    return out, which


def cloth_of(w, v, way, cross, parts):
    """A grid as triangles. cross: which cells are cut along the other diagonal. parts: for each material, which of the two triangles of each cell."""
    from kit import smooth
    m, k = v.shape[:2]
    i, j = np.meshgrid(np.arange(m - 1), np.arange(k - 1), indexing='ij')
    a = (i * k + j).ravel()
    q = np.stack([a, a + k, a + k + 1, a + 1], 1)
    x = cross.ravel()[:, None]
    f = [np.where(x, q[:, [0, 1, 3]], q[:, [0, 1, 2]]), np.where(x, q[:, [1, 2, 3]], q[:, [0, 2, 3]])]
    p = v.reshape(-1, 3)
    n = smooth(p, np.concatenate(f))
    if (n * way(p)).sum() < 0:
        f, n = [g[:, ::-1] for g in f], -n
    for mat, on in parts.items():
        w.add(mat, p, n, np.zeros((len(p), 2)), np.concatenate([g[o.ravel()] for g, o in zip(f, on)]))


def body(w, glass):
    n = 560
    ys = np.concatenate([np.linspace(0.18, 0.70, 38), np.linspace(0.70, 1.80, 72)[1:], np.linspace(1.80, TOP, 7)[1:]])
    v = np.stack([ring(y, n) for y in ys])
    for az in AXLES:
        d = np.stack([v[..., 2] - az, v[..., 1] - CY], -1)
        l = np.linalg.norm(d, axis=-1)
        near = (np.abs(v[..., 0]) > 0.55) & (np.abs(l - ARCH) < 0.0100)
        new = d / np.maximum(l, 1e-6)[..., None] * ARCH
        v[..., 2] = np.where(near, az + new[..., 0], v[..., 2])
        v[..., 1] = np.where(near, CY + new[..., 1], v[..., 1])
    # the points nearest to a window's edge move onto it
    nn = np.cross(np.gradient(v, axis=0), np.gradient(v, axis=1))
    nn /= np.linalg.norm(nn, axis=-1, keepdims=True)
    nn *= np.sign((nn * (v - (0, 1.0, 0))).sum(-1, keepdims=True))
    flat, nn = v.reshape(-1, 3), nn.reshape(-1, 3)
    for _ in range(3):
        d, k = deep(flat, nn)
        side, e = (k < 3)[:, None], 0.0005
        a = np.where(side, [0, 0, 1.0], [1.0, 0, 0])
        ga, gy = (deep(flat + a * e, nn)[0] - d) / e, (deep(flat + np.array([0, e, 0]), nn)[0] - d) / e
        near = np.abs(d) < 0.0095
        q = flat + (-d * near)[:, None] * (np.clip(ga, -1, 1)[:, None] * a + np.clip(gy, -1, 1)[:, None] * np.array([0, 1.0, 0]))
        x = np.where(side[:, 0], half(q[:, 1]) * np.sign(q[:, 0]), q[:, 0])
        z = np.where(side[:, 0], q[:, 2], np.where(k == 3, skin(q[:, 0], q[:, 1]), skin(q[:, 0], q[:, 1], -1)))
        flat = np.where(near[:, None], np.stack([x, q[:, 1], z], 1), flat)
    v = flat.reshape(v.shape)
    mid = (v[:-1, :-1] + v[1:, :-1] + v[1:, 1:] + v[:-1, 1:]) / 4
    # a cell that the edge crosses from corner to corner is cut there, so that no edge has teeth
    d = deep(flat, nn)[0].reshape(v.shape[:2])
    zero = np.abs(d) < 0.0012
    a, b, e, g = zero[:-1, :-1], zero[1:, :-1], zero[1:, 1:], zero[:-1, 1:]
    cross = b & g & ~(a & e)
    side = nn.reshape(v.shape)
    def third(*ids):
        sets = [v[:-1, :-1], v[1:, :-1], v[1:, 1:], v[:-1, 1:]]
        return sum(sets[i] for i in ids) / 3
    def inner(ids, other):
        p = np.where(cross[..., None], third(*other), third(*ids))
        return (deep(p.reshape(-1, 3), side[:-1, :-1].reshape(-1, 3))[0] > 0).reshape(cross.shape)
    hole = [inner((0, 1, 2), (0, 1, 3)), inner((0, 2, 3), (1, 2, 3))]
    rows, last = [v], v[-1]
    m = np.array([0, 0, (front(TOP) + rear(TOP)) / 2])
    for q in np.linspace(0, 1, 18)[1:]:
        p = m + (last - m) * [1, 0, 1] * max(1 - q ** 1.5, 1e-3)
        p[:, 1] = TOP + 0.052 * np.sin(q * np.pi / 2) ** 0.85
        rows.append(p[None])
    v = np.concatenate(rows)
    way = lambda p: p - (0, 1.0, 0)
    mid = (v[:-1, :-1] + v[1:, :-1] + v[1:, 1:] + v[:-1, 1:]) / 4
    keep = np.ones(mid.shape[:2], bool)
    for az in AXLES:
        keep &= ~((np.hypot(mid[..., 2] - az, mid[..., 1] - CY) < ARCH) & (np.abs(mid[..., 0]) > 0.5))
    roof = mid[..., 1] > 1.80
    pad = lambda m: np.concatenate([m, np.zeros((len(mid) - len(m), n), bool)])
    cross, hole = pad(cross), [pad(h) for h in hole]
    cloth_of(w, v, way, cross, {'shell': [keep & ~roof & ~h for h in hole], 'roof': [keep & roof] * 2})
    # the same skin from inside, a finger deeper
    low = int(np.argmin(np.abs(ys - 1.03)))
    top = len(ys)
    inner = v - np.concatenate([side * [1, 0, 1], np.repeat(side[-1:] * [1, 0, 1], len(v) - top, 0)]) * 0.022 - np.array([0, 0.020, 0]) * np.clip((v[..., 1:2] - TOP + 0.05) / 0.05, 0, 1)
    pick = [*range(low, top), *range(top + 1, len(v), 4)]
    part = lambda m: np.concatenate([m[low:top - 1], np.zeros((len(pick) - top + low, n), bool)])
    cloth_of(w, inner[pick], lambda p: -way(p), part(cross), {'lining': [~part(h) for h in hole]})
    if glass is not None:
        cloth_of(glass, v[:top] - side * 0.005, way, cross[:top - 1], {'pane': [h[:top - 1] for h in hole]})
    for o, r in SIDES:
        for s in (-1, 1):
            w.tube('rubber#0b0b0c', [(s * (float(half(y)) + 0.001), y, z) for z, y in c.outline(o, r)], 0.0105, 8, closed=True)
    for (o, r), e in ((SHIELD, 1), (HATCH, -1)):
        w.tube('rubber#0b0b0c', [(x, y, float(skin(x, y, e)) + 0.001 * e) for x, y in c.outline(o, r)], 0.0115, 8, closed=True)


PARCELS = []
BROWN = ('#8a6238', '#9a7146', '#7c5730', '#a5804f', '#c9b79a', '#8f6a42')


def parcel(w, x, y, z, a, h, b, turn=0.0, tone=BROWN[0], words=None):
    """A box with tape over it. x, z: its middle, y: what it stands on. Its label looks along both of its x faces."""
    with w.push(move(x, y, z) @ rot_y(turn)):
        w.box(f'parcel{tone}', -a / 2, 0, -b / 2, a / 2, h, b / 2, 0.004)
        w.box('tape#b08a50', -a / 2 - 0.0007, 0.004, -0.024, a / 2 + 0.0007, h + 0.0007, 0.024, 0.0005)
        for e in (-1, 1):
            wide = min(b * 0.42, h * 0.95, 0.17)
            for zz, yy, ww, hh in ((-e * b * 0.26, h * 0.52, wide, wide * 260 / 440), *([(e * b * 0.26, h * 0.60, min(b * 0.44, 0.15), min(b * 0.44, 0.15) * 150 / 360)] if words else [])):
                w.box('label', e * (a / 2 - 0.001), yy - hh / 2, zz - ww / 2, e * (a / 2 + 0.0006), yy + hh / 2, zz + ww / 2)
        PARCELS.append((w.at.copy(), a, h, b, words))


def hold(w):
    """Shelves on both sides with an aisle between them, and what has to be somewhere by tonight."""
    rng = np.random.default_rng(12)
    PARCELS.clear()
    Z0, Z1 = -1.54, 0.20
    w.box('floor', -0.69, 0.624, -1.63, 0.69, 0.630, 0.30)
    for s in (-1, 1):
        for z in (Z0 - 0.02, -0.67, Z1 + 0.02):
            w.box('shelf', *sorted((s * 0.285, s * 0.310))[:1], 0.63, z - 0.0125, sorted((s * 0.285, s * 0.310))[1], 1.775, z + 0.0125, 0.002)
            for y in (0.985, 1.335):
                w.box('shelf', min(s * 0.31, s * 0.655), y - 0.030, z - 0.010, max(s * 0.31, s * 0.655), y - 0.004, z + 0.010, 0.001)
        for y in (0.985, 1.335):
            w.box('shelf', min(s * 0.29, s * 0.665), y - 0.004, Z0 - 0.03, max(s * 0.29, s * 0.665), y, Z1 + 0.03, 0.001)
            w.box('shelf', min(s * 0.285, s * 0.290), y - 0.022, Z0 - 0.03, max(s * 0.285, s * 0.290), y + 0.022, Z1 + 0.03, 0.001)
            # a rubber cord so that nothing jumps in a bend
            w.tube('strap#c8481c', [(s * (0.283 - 0.006 * np.sin(np.pi * q)), y + 0.085 - 0.018 * np.sin(np.pi * q), Z0 + (Z1 - Z0) * q) for q in np.linspace(0, 1, 24)], 0.0042, 6)
        for level, (y, room) in enumerate(((0.630, 0.31), (0.985, 0.30), (1.335, 0.32))):
            z = Z0
            while z < Z1 - 0.10:
                b = min(rng.uniform(0.15, 0.36), Z1 - z)
                h = rng.uniform(0.45, 0.98) * room
                back = float(half(y + h)) - 0.045
                a = rng.uniform(0.62, 0.98) * (back - 0.30)
                word = {(1, 1): '記憶', (-1, 2): '割れもの'}.get((s, level)) if z < -0.75 < z + 0.5 else None
                x = back - a / 2
                if rng.uniform() < 0.86 or word:
                    t = rng.uniform(-3, 3)
                    parcel(w, s * x, y, z + b / 2, a - 0.01, h, b - 0.022, t, BROWN[rng.integers(6)], word)
                    left = room - h
                    if left > 0.09 and rng.uniform() < 0.8:
                        hh = rng.uniform(0.05, left - 0.015)
                        parcel(w, s * (x - 0.01), y + h + 0.001, z + b / 2 + rng.uniform(-0.01, 0.01), a * 0.75, hh, b * 0.72, rng.uniform(-9, 9), BROWN[rng.integers(6)])
                elif level:
                    # not everything comes in a box
                    with w.push(move(s * (back - 0.11), y, z + b / 2)):
                        w.lathe('pot#9a4a2c', [(0.0, 0.002), (0.046, 0.002), (0.064, 0.100), (0.070, 0.100), (0.070, 0.116), (0.062, 0.116), (0.056, 0.100), (0, 0.098)], 30)
                        for q in range(26):
                            t, r = rng.uniform(0, 2 * np.pi), rng.uniform(0.03, 0.09)
                            tip = np.array([r * np.cos(t), rng.uniform(0.16, 0.27), r * np.sin(t)])
                            w.tube('leaf#2c5a24', [(0, 0.10, 0), tuple(tip * [0.4, 0.75, 0.4]), tuple(tip)], 0.009, 5, taper=[0.25, 1.0, 0.1])
                z += b
    # the aisle: a cart, a blanket, a tall tube that fits nowhere
    parcel(w, 0.03, 0.631, -1.34, 0.42, 0.30, 0.34, 4, BROWN[1])
    parcel(w, 0.0, 0.932, -1.33, 0.30, 0.17, 0.25, -11, BROWN[4], '急がない')
    parcel(w, -0.02, 0.631, -0.86, 0.38, 0.24, 0.42, -3, BROWN[3])
    w.tube('parcel#a98a5c', [(0.13, 0.64, -0.05), (0.20, 1.76, -0.28)], 0.042, 24)
    for k in range(4):
        w.box('fur#3c4a5c', -0.19 + 0.008 * k, 0.632 + 0.034 * k, -0.52 + 0.01 * k, 0.07 - 0.006 * k, 0.664 + 0.034 * k, -0.14, 0.014)
    # a grid behind the seats, a lamp under the roof
    for x in np.linspace(-0.60, 0.60, 13):
        w.tube('shelf', [(x, 1.00, 0.265), (x * 0.97, 1.775, 0.265)], 0.0035, 6)
    for y in np.linspace(1.00, 1.76, 9):
        q = min(0.66, float(half(y)) - 0.03)
        w.tube('shelf', [(-q, y, 0.265), (q, y, 0.265)], 0.0035, 6)
    w.box('shelf', -0.685, 0.42, 0.270, 0.685, 1.00, 0.300, 0.004)
    w.box('black', -0.055, 1.822, -1.12, 0.055, 1.852, -0.08, 0.006)
    w.box('tube', -0.040, 1.806, -1.09, 0.040, 1.824, -0.11, 0.010)


def cab(w):
    w.box('floor', -0.445, 0.40, 0.29, 0.445, 0.42, 1.50)
    for s in (-1, 1):
        w.box('floor', min(s * 0.445, s * 0.69), 0.624, 0.30, max(s * 0.445, s * 0.69), 0.630, 1.45)
        q = [(s * 0.445, 0.42, 0.30), (s * 0.445, 0.42, 1.45), (s * 0.445, 0.63, 1.45), (s * 0.445, 0.63, 0.30)]
        w.quad('tub', *(q if s < 0 else q[::-1]))
    w.quad('tub', (0.66, 0.42, 1.48), (-0.66, 0.42, 1.48), (-0.66, 1.03, 1.48), (0.66, 1.03, 1.48))
    for s in (-1, 1):
        q = [(s * 0.692, 0.625, -1.62), (s * 0.692, 0.625, 1.45), (s * 0.692, 1.06, 1.45), (s * 0.692, 1.06, -1.62)]
        w.quad('tub', *(q if s < 0 else q[::-1]))
        # the doors: a shelf to lean on, a winder, a pocket with papers
        a, b = sorted((s * 0.692, s * 0.632))
        w.box('dash', a, 0.860, 0.60, b, 0.905, 1.10, 0.012)
        w.box('dash', a, 0.66, 0.62, b, 0.76, 1.05, 0.008)
        w.box('paper', min(s * 0.680, s * 0.645), 0.68, 0.70, max(s * 0.680, s * 0.645), 0.81, 0.93, 0.002)
        with w.push(move(s * 0.690, 0.96, 0.78) @ rot_z(s * 90)):
            w.lathe('chrome', [(0.020, 0), (0.018, 0.014), (0, 0.016)], 20)
            w.tube('chrome', [(0, 0.014, 0), (0, 0.020, 0.075)], 0.006, 8)
            ball(w, 'black', 0.012, (0, 0.034, 0.075), 12)
        c.seat(w, s * 0.345, 0.44, 0.42, wide=0.50, tall=0.60, lean=10)
        # the belt, hanging from the pillar
        w.box('chrome', *sorted((s * 0.640, s * 0.618))[:1], 1.50, 0.425, sorted((s * 0.640, s * 0.618))[1], 1.55, 0.465, 0.004)
        for p, q in (((0.627, 1.51, 0.445), (0.640, 1.15, 0.450)), ((0.640, 1.15, 0.450), (0.655, 0.66, 0.440))):
            w.beam('dash', (s * p[0], *p[1:]), (s * q[0], *q[1:]), 0.046, 0.003, 0.0005, up=(s, 0, 0))
        w.box('chrome', *sorted((s * 0.650, s * 0.636))[:1], 0.98, 0.425, sorted((s * 0.650, s * 0.636))[1], 1.04, 0.475, 0.002)
        with w.push(move(s * 0.35, 1.735, 1.005) @ rot_x(-62)):               # blinds, folded up
            w.box('lining', -0.16, -0.065, -0.006, 0.16, 0.065, 0.006, 0.005)
    w.quad('tub', (-0.69, 0.62, -1.628), (0.69, 0.62, -1.628), (0.69, 1.10, -1.628), (-0.69, 1.10, -1.628))
    c.dashboard(w, 0.625, 1.035, 1.13, 0.30, -0.345)
    xs = np.linspace(-0.625, 0.625, 31)
    v = np.array([[(q, 1.030 + 0.016 * k, 1.40 + (float(skin(q, 1.046)) - 0.030 - 1.40) * k) for k in np.linspace(0, 1, 7)] for q in xs])
    c.sheet(w, 'dash', v, lambda p: np.tile([0, 1.0, 0], (len(p), 1)))
    c.steering(w, -0.345, 1.010, 0.990, 0.190, 42, (0, 180, 270))
    w.tube('steel', [(-0.06, 0.94, 1.10), (-0.07, 1.01, 0.98)], 0.006, 8)
    ball(w, 'black', 0.021, (-0.071, 1.022, 0.965), 14)
    # a phone in a clamp that shows the next door, a can, a gull of plaster, gloves, a list on the other seat
    with w.push(move(0.075, 1.055, 1.17) @ rot_y(180 + 10) @ rot_x(-12)):
        w.tube('black', [(0, -0.03, -0.02), (0, 0.05, -0.008)], 0.007, 8)
        w.box('black', -0.042, 0.010, -0.009, 0.042, 0.160, 0.0, 0.006)
        w.box('phone', -0.037, 0.016, 0.0, 0.037, 0.154, 0.0009, 0.0003)
    with w.push(move(0.20, 1.036, 1.24)):
        w.lathe('tone#7a1a1c', [(0, 0), (0.024, 0), (0.0265, 0.006), (0.0265, 0.092), (0.023, 0.102), (0, 0.101)], 30)
        w.lathe('chrome', [(0.024, 0.101), (0.0235, 0.104), (0.021, 0.1015), (0, 0.1012)], 30)
    with w.push(move(0.40, 1.036, 1.30) @ rot_y(-20)):
        w.lathe('tone#6a5038', [(0, 0), (0.035, 0), (0.032, 0.030), (0, 0.034)], 20)
        ball(w, 'tone#e6e4dc', 0.040, (0, 0.075, 0), 22, (0.72, 0.78, 1.35))
        ball(w, 'tone#e6e4dc', 0.023, (0, 0.118, 0.040), 18)
        for s in (-1, 1):
            ball(w, 'tone#70757c', 0.034, (s * 0.022, 0.080, -0.014), 16, (0.30, 0.55, 1.50))
            ball(w, 'black', 0.0035, (s * 0.018, 0.124, 0.052), 8)
            w.tube('tone#d8902c', [(s * 0.010, 0.030, 0.004), (s * 0.010, 0.056, 0.0)], 0.003, 6)
        w.tube('tone#d8902c', [(0, 0.116, 0.058), (0, 0.110, 0.086)], 0.007, 8, taper=[1.0, 0.2])
    for x, t in ((-0.52, 20), (-0.47, -14)):
        with w.push(move(x + 0.02, 1.040, 1.34) @ rot_y(t)):
            w.box('tone#c8c4b4', -0.040, 0, -0.055, 0.040, 0.014, 0.030, 0.007)
            for k in range(4):
                w.tube('tone#c8c4b4', [(-0.030 + 0.020 * k, 0.007, 0.02), (-0.032 + 0.021 * k, 0.008, 0.085 - 0.006 * abs(k - 1.5))], 0.0085, 8)
    with w.push(move(0.345, 0.715, 0.72) @ rot_y(168) @ rot_x(4)):
        w.box('tone#4c3420', -0.115, 0, -0.16, 0.115, 0.006, 0.16, 0.002)
        w.box('paper', -0.105, 0.006, -0.150, 0.105, 0.010, 0.135, 0.0005)
        w.box('chrome', -0.045, 0.008, 0.128, 0.045, 0.020, 0.152, 0.003)
    with w.push(move(0.02, 1.665, 1.045) @ rot_y(180)):
        w.extrude('black', rounded(0.23, 0.065, 0.02, 6), -0.014, 0.004, 0.005)
        w.extrude('mirror', rounded(0.215, 0.052, 0.016, 6), 0.004, 0.0050, 0.0003)
    w.tube('black', [(0.02, 1.68, 1.05), (0.02, 1.785, 1.01)], 0.006, 8)
    with w.push(move(0.46, 1.185, float(skin(0.46, 1.185, -1)) + 0.016) @ rot_y(180)):
        w.box('note', -0.085, -0.045, -0.0004, 0.085, 0.045, 0.0008, 0.0002)


def wheel(w, x, z, s, turn=0.0):
    with w.push(move(x, R, z) @ rot_y(turn) @ rot_z(-90 * s)):
        w.lathe('rubber#0f0f10', [(0.158, -0.070), (0.176, -0.074), (0.225, -0.073), (0.252, -0.064), (0.266, -0.050), (0.272, -0.034), (0.272, 0.034), (0.266, 0.050), (0.252, 0.064), (0.225, 0.073), (0.176, 0.074), (0.158, 0.070)], 72)
        for y in (-0.030, -0.010, 0.010, 0.030):
            w.lathe('black', [(0.2724, y - 0.0025), (0.2727, y), (0.2724, y + 0.0025)], 72)
        w.lathe('disc', [(0.0, 0.040), (0.040, 0.041), (0.060, 0.030), (0.110, 0.028), (0.138, 0.036), (0.146, 0.052), (0.156, 0.070), (0.164, 0.074), (0.168, 0.070)][::-1], 60)
        w.lathe('chrome', [(0.033, 0.040), (0.031, 0.056), (0.024, 0.062), (0.0, 0.064)], 30)
        for k in range(8):
            with w.push(rot_y(45 * k) @ move(0.122, 0.0312, 0)):
                w.lathe('black', [(0.013, 0.0), (0.0125, 0.0012), (0, 0.0014)], 16)
        for k in range(4):
            with w.push(rot_y(90 * k + 20) @ move(0.060, 0.030, 0)):
                w.lathe('steel', [(0.0095, 0.0), (0.0095, 0.012), (0.006, 0.015), (0, 0.0155)], 6)


def build(w, glass=None):
    body(w, glass)
    hold(w)
    cab(w)
    w.box('under', -0.62, 0.17, -1.60, 0.62, 0.24, 1.55)
    w.box('under', -0.45, 0.24, -1.55, 0.45, 0.59, 0.28)
    w.box('under', -0.45, 0.24, 0.28, 0.45, 0.395, 1.45)
    for i, z in enumerate(AXLES):
        for s in (-1, 1):
            wheel(w, s * 0.645, z, s, 9 if i == 0 else 0)
            a = np.linspace(-0.28, np.pi + 0.28, 40)
            for j in range(39):
                q = [(s * x, CY + ARCH * np.sin(b), z + ARCH * np.cos(b)) for b, x in ((a[j], 0.728), (a[j + 1], 0.728), (a[j + 1], 0.46), (a[j], 0.46))]
                w.quad('well', *(q if s < 0 else q[::-1]))
            w.tube('trim', [(s * (float(half(max(CY + ARCH * np.sin(b), 0.19))) - 0.001), CY + ARCH * np.sin(b), z + ARCH * np.cos(b)) for b in np.linspace(-0.25, np.pi + 0.25, 48)], 0.0065, 8)
    # face: two tall lamps that look worried, a slot between them, a black chin
    for s in (-1, 1):
        tall = np.array([(0.335, 0.590), (0.655, 0.610), (0.668, 0.805), (0.615, 0.850), (0.368, 0.778)]) * [s, 1]
        patch(w, 'trim', round_off(tall, 0.035), 0.008)
        c = tall.mean(0)
        patch(w, 'lamp', round_off(c + (tall - c) * 0.93, 0.03), 0.016, 0.006)
        fog = np.array([(0.41, 0.315), (0.60, 0.315), (0.60, 0.405), (0.41, 0.405)]) * [s, 1]
        patch(w, 'black', round_off(fog, 0.02), 0.022)
        patch(w, 'amber', round_off(np.array([(0.52, 0.333), (0.585, 0.333), (0.585, 0.387), (0.52, 0.387)]) * [s, 1], 0.012), 0.030, 0.004)
        patch(w, 'lamp', round_off(np.array([(0.425, 0.330), (0.505, 0.330), (0.505, 0.390), (0.425, 0.390)]) * [s, 1], 0.025), 0.030, 0.004)
        # tail lamps, low and small, as on everything that has a big door behind
        with w.push(move(s * 0.655, 0.52, float(rear(0.5)) + 0.010) @ rot_y(180 - s * 12)):
            w.extrude('trim', rounded(0.105, 0.285, 0.02, 5), -0.05, 0.010, 0.004)
            for y, h, m in ((0.072, 0.125, 'red'), (-0.032, 0.070, 'amber'), (-0.100, 0.055, 'lamp')):
                w.extrude(m, rounded(0.088, h, 0.012, 5, 0, y), 0.008, 0.020, 0.004)
        # mirrors on two arms
        for y in (1.10, 1.17):
            w.tube('black', bend([(s * 0.722, y - 0.02, 1.28), (s * 0.78, y, 1.33), (s * 0.84, y + 0.03, 1.34)], 0.03, 4), 0.0085, 10)
        with w.push(move(s * 0.855, 1.185, 1.345) @ rot_y(180 - s * 14)):
            w.extrude('black', rounded(0.135, 0.235, 0.035, 8), -0.050, 0.0, 0.014)
            w.extrude('mirror', rounded(0.118, 0.215, 0.028, 8), -0.0005, 0.0012, 0.0003)
        # handles, the rail the side door runs on, flaps behind the wheels
        for zz in (0.53, 0.385):
            x = float(half(0.98))
            a, b = sorted((s * (x - 0.004), s * (x + 0.020)))
            w.box('black', a, 0.955, zz - 0.055, b, 0.985, zz + 0.055, 0.006)
        x = float(half(1.06))
        a, b = sorted((s * (x - 0.004), s * (x + 0.006)))
        w.box('trim', a, 1.052, -1.50, b, 1.072, -0.62, 0.002)
        a, b = sorted((s * 0.560, s * 0.725))
        for zz in AXLES:
            w.box('rubber#121213', a, 0.085, zz - ARCH - 0.035, b, 0.30, zz - ARCH - 0.028, 0.002)
        # gutters along the roof, with four feet of a rack
        w.tube('trim', [(s * (float(half(1.79)) + 0.003), 1.79, z) for z in np.linspace(-1.50, 0.92, 24)], 0.0055, 6)
        for z in (-1.30, -0.45, 0.45):
            w.box('steel', *sorted((s * 0.60, s * 0.635))[:1], 1.79, z - 0.025, sorted((s * 0.60, s * 0.635))[1], 1.955, z + 0.025, 0.003)
        w.tube('steel', bend([(s * 0.615, 1.955, -1.42), (s * 0.615, 1.955, 0.60), (s * 0.57, 1.955, 0.66)], 0.03, 4), 0.014, 12)
    for z in (-1.30, -0.87, -0.45, 0.0, 0.45):
        w.tube('steel', [(-0.615, 1.955, z), (0.615, 1.955, z)], 0.011, 10)
    # what rides up there: a folded hand truck and a tarpaulin roll under two belts
    w.tube('tarp#2b4a63', [(0.18, 2.045, z) for z in np.linspace(-1.25, 0.35, 30)], 0.078 + 0.006 * np.sin(np.linspace(0, 40, 30)), 18)
    for z in (-0.95, -0.05):
        w.tube('strap', [(0.18 + 0.086 * np.cos(t), 2.045 + 0.086 * np.sin(t), z) for t in np.linspace(-0.6, np.pi + 0.6, 20)], 0.006, 6)
    for x in (-0.42, -0.12):
        w.tube('cart', bend([(x, 1.985, -1.15), (x, 1.985, 0.05), (x + 0.15 * (1 if x < -0.2 else -1), 1.985, 0.10)], 0.06, 5), 0.013, 10)
    for z in (-0.95, -0.55, -0.15):
        w.tube('cart', [(-0.42, 1.985, z), (-0.12, 1.985, z)], 0.009, 8)
    w.box('cart', -0.46, 1.978, -1.24, -0.08, 1.984, -1.13, 0.001)
    for x in (-0.46, -0.08):
        with w.push(move(x, 2.02, -1.10) @ rot_z(90)):
            w.lathe('rubber#151516', [(0.02, -0.018), (0.066, -0.020), (0.074, -0.012), (0.074, 0.012), (0.066, 0.020), (0.02, 0.018)], 30)
    # chin and heel
    for way, f in ((1, front), (-1, rear)):
        for y0, y1, out, mat in ((0.215, 0.455, 0.012, 'trim'),):
            xs = np.linspace(-0.66, 0.66, 45)
            def edge(x, y, o):
                z = float(f(y))
                e = 1 - (x / float(half(y))) ** 2
                r = 0.17 if way > 0 else 0.075
                c = max(abs(x) - (float(half(y)) - r), 0)
                return (x, y, z + way * ((0.050 if way > 0 else 0.022) * e + o) - way * (r - np.sqrt(max(r * r - c * c, 0))))
            rows = [[edge(x, y, o) for x in xs] for y, o in ((y0, 0), (y0 + 0.02, out), ((y0 + y1) / 2, out + 0.006), (y1 - 0.02, out), (y1, 0))]
            v = np.array(rows)
            r, c = v.shape[:2]
            i, j = np.meshgrid(np.arange(r - 1), np.arange(c - 1), indexing='ij')
            a = (i * c + j).ravel()
            g = np.concatenate([np.stack([a, a + 1, a + c + 1], 1), np.stack([a, a + c + 1, a + c], 1)])
            p = v.reshape(-1, 3)
            n = smooth(p, g)
            if n[:, 2].sum() * way < 0:
                g, n = g[:, ::-1], -n
            w.add(mat, p, n, np.zeros((len(p), 2)), g)
    w.box('black', -0.30, 0.255, 1.70, 0.30, 0.345, 1.762, 0.004)
    for k in range(5):
        w.box('trim', -0.295, 0.262 + k * 0.018, 1.755, 0.295, 0.268 + k * 0.018, 1.768, 0.002)
    patch(w, 'black', round_off(np.array([(-0.31, 0.650), (0.31, 0.650), (0.33, 0.725), (-0.33, 0.725)]), 0.02), 0.006)
    for y in (0.668, 0.686, 0.704):
        w.tube('chrome', [(x, y, skin(x, y) + 0.011) for x in np.linspace(-0.30, 0.30, 15)], 0.0032, 6)
    for zz, turn, y in ((1.768, 0, 0.415), (float(rear(0.62)) - 0.026, 180, 0.66)):
        with w.push(move(0, y, zz) @ rot_y(turn)):
            w.box('plate', -0.165, -0.0825, 0, 0.165, 0.0825, 0.0020, 0.0005)
            for x in (-0.105, 0.105):
                with w.push(move(x, 0.060, 0.002)):
                    w.extrude('steel', circle(0.007, 6), 0, 0.004, 0.0008)
    w.box('black', -0.20, 0.755, float(rear(0.77)) - 0.045, 0.20, 0.790, float(rear(0.77)) - 0.018, 0.005)
    # wipers, aerial, a lamp on the tailgate, the exhaust
    for x0, x1 in ((-0.56, -0.06), (0.02, 0.52)):
        xm = (x0 + x1) / 2 + 0.03
        w.tube('black', [(x1 - 0.06, 1.035, skin(x1 - 0.06, 1.035) + 0.012), (xm + 0.08, 1.07, skin(xm, 1.07) + 0.020), (xm, 1.098, skin(xm, 1.098) + 0.014)], 0.0050, 8)
        w.tube('black', [(x, 1.112 - 0.022 * (x - x0) / (x1 - x0), skin(x, 1.112 - 0.022 * (x - x0) / (x1 - x0)) + 0.008) for x in np.linspace(x0, x1, 14)], 0.0055, 6)
    w.tube('black', [(-0.52, 1.86, 0.86), (-0.56, 2.28, 0.55)], 0.0025, 6)
    w.tube('steel', bend([(-0.40, 0.27, -1.3), (-0.40, 0.215, -1.6), (-0.40, 0.205, -1.74)], 0.04, 4), 0.020, 16)


def patch(w, mat, o, out, belly=0.0):
    """An outline laid on the front and pulled out of it, with a rim around."""
    o = np.asarray(o, float)
    area = (o[:, 0] * np.roll(o[:, 1], -1) - np.roll(o[:, 0], -1) * o[:, 1]).sum()
    o = o if area > 0 else o[::-1]
    c, k = o.mean(0), len(o)
    rows = []
    for share, up in ((1.0, -0.03), (1.0, out * 0.6), (0.985, out), (0.85, out + belly * 0.5), (0.6, out + belly), (0.3, out + belly * 1.1), (0.002, out + belly * 1.1)):
        q = c + (o - c) * share
        rows.append([(a, b, skin(a, b) + up) for a, b in q])
    v = np.array(rows).reshape(-1, 3)
    i, j = np.meshgrid(np.arange(len(rows) - 1), np.arange(k), indexing='ij')
    a, b = (i * k + j).ravel(), (i * k + (j + 1) % k).ravel()
    f = np.concatenate([np.stack([a, b, b + k], 1), np.stack([a, b + k, a + k], 1)])
    w.add(mat, v, smooth(v, f), np.zeros((len(v), 2)), f)


def round_off(o, r, k=5):
    """Cuts the corners of an outline round."""
    out = []
    n = len(o)
    for i in range(n):
        a, b, c = o[i - 1], o[i], o[(i + 1) % n]
        u, v = (a - b) / np.linalg.norm(a - b), (c - b) / np.linalg.norm(c - b)
        for t in np.linspace(0, 1, k):
            out.append(b + u * r * (1 - t) ** 2 + v * r * t ** 2)
    return np.array(out)


def panes(w):
    from kit import Kit
    build(Kit(), w)


TEAL, CREAM, ORANGE = (0.010, 0.16, 0.17), (0.56, 0.53, 0.45), (0.72, 0.19, 0.02)


INSIDE = ('label', 'lining', 'tub', 'cloth', 'dash', 'dial', 'dial2', 'parcel', 'tape', 'shelf', 'floor', 'note', 'phone', 'pot', 'leaf', 'fur', 'tone', 'paper', 'tube')


def indoors(s, within):
    """What lies behind the glass, and the lamp over it."""
    import wear as a
    from wear import step
    from type import write
    x, y, z = s.P.T
    t = a.tints(s)
    weave = 0.5 + 0.5 * np.sin(x * 2 * np.pi / 0.004) * np.sin((y + z) * 2 * np.pi / 0.004)
    s.lay(s.of('cloth'), np.array([0.055, 0.060, 0.070]) * (0.75 + 0.35 * weave + 0.25 * (s.noise(0.08, 41) - 0.5))[:, None], 0.85)
    s.high += s.of('cloth') * weave * 0.0002
    s.lay(s.of('dash'), np.array([0.034, 0.034, 0.036]) * (0.85 + 0.3 * s.noise(0.002, 42, 2))[:, None], 0.55)
    # the walls are the same cream sheet as outside, scratched by ten thousand boxes
    s.lay(s.of('tub') + s.of('lining'), np.array([0.36, 0.345, 0.30]) * (0.80 + 0.35 * s.noise(0.06, 43, 3))[:, None], 0.6)
    s.lay(s.of('tub') * step(0.62, 0.72, s.noise(0.02, 44, 3, stretch=(1, 1, 6))) * 0.7, (0.10, 0.09, 0.08), 0.6)
    s.lay(s.of('floor'), np.array([0.13, 0.085, 0.05]) * (0.6 + 0.8 * s.noise(0.01, 45, 3, stretch=(1, 1, 8)))[:, None], 0.8)
    s.lay(s.of('shelf'), np.array([0.30, 0.31, 0.32]) * (0.85 + 0.3 * s.noise(0.05, 46))[:, None], 0.45, 0.4)
    board = s.of('parcel')
    s.lay(s.of('label'), (0.8, 0.78, 0.7), 0.5)
    s.lay(board, t * (0.86 + 0.28 * s.noise(0.05, 47))[:, None], 0.88)
    s.color += (board * (s.noise(0.0012, 48, 2, stretch=(1, 6, 1)) - 0.5) * 0.05)[:, None]
    s.high += board * np.sin((x + z) * 2 * np.pi / 0.007) * 0.00006
    s.lay(s.of('tape'), np.array([0.34, 0.21, 0.085]) * (0.9 + 0.3 * s.noise(0.02, 49))[:, None], 0.22)
    leaf = s.of('leaf')
    s.lay(leaf + s.of('pot') + s.of('tone') + s.of('fur'), t * (0.85 + 0.3 * s.noise(0.02, 50))[:, None], 0.65)
    s.lay(s.of('fur'), None, 0.95)
    s.high += s.of('fur') * (s.noise(0.0025, 51, 2) - 0.5) * 0.0010
    s.lay(s.of('paper'), (0.70, 0.68, 0.62), 0.85)
    # every box says where it goes
    rng = np.random.default_rng(31)
    names = ('港区 三ノ十二 7F', '新月坂 41', '雨宿り横丁 8', '東塔 112階', '北橋 下 2', '夜市 奥 16', '水門町 9', '西駅前 30F')
    for k, (m, pa, ph, pb, words) in enumerate(PARCELS):
        code = rng.integers(0, 2, 44)
        def draw(d, w, h, k=k, words=words, code=code):
            d.rectangle((0, 0, w, h), '#efece2')
            d.rectangle((0, 0, w, 54), '#0d6d70')
            write(d, 'カモメ運送', 16, 4, 38, '#f0ead8', 'dela-gothic-one', 400)
            write(d, names[k % 8], 18, 66, 46, '#1b1c20', weight=700)
            write(d, ('さま' if k % 3 else '御中'), w - 100, 122, 40, '#1b1c20', weight=500)
            for q, on in enumerate(code):
                if on:
                    d.rectangle((18 + q * 6, 132, 23 + q * 6, h - 20), '#15161a')
        label = a.label(440, 260, draw)
        wide = min(pb * 0.42, ph * 0.95, 0.17)
        for e in (-1, 1):
            at = m @ np.array([e * pa / 2, ph * 0.52, -e * pb * 0.26, 1])
            r, u = m[:3, :3] @ np.array([0, 0, -e]), np.array([0, 1.0, 0])
            s.stamp(label, at[:3], r, u, wide, depth=0.004, rough=0.45, wear=s.of('label'))
            if words:
                red = a.label(360, 150, lambda d, w, h: (d.rectangle((0, 0, w, h), '#b81c18'), write(d, words, w / 2, 24, min(92, int(330 / len(words))), '#fff6ea', 'dela-gothic-one', 400, middle=True)))
                s.stamp(red, (m @ np.array([e * pa / 2, ph * 0.60, e * pb * 0.26, 1]))[:3], r, u, min(pb * 0.44, 0.15), depth=0.004, rough=0.4, wear=s.of('label'))
    s.stamp(a.label(680, 360, lambda d, w, h: (d.rectangle((0, 0, w, h), '#f2c21a'), d.rectangle((14, 14, w - 15, h - 15), outline='#1a1a1c', width=8), write(d, '猫は', w / 2, 34, 130, '#1a1a1c', 'dela-gothic-one', 400, middle=True), write(d, '運びません', w / 2, 196, 112, '#1a1a1c', 'dela-gothic-one', 400, middle=True))),
            (0.46, 1.185, float(skin(0.46, 1.185, -1)) + 0.0155), (-1, 0, 0), (0, 1, 0), 0.17, depth=0.02, rough=0.4, wear=s.of('note'))
    # light from the tube under the roof: it lies on whatever faces it, and the boxes below get little
    lz = np.clip(z, -1.05, -0.15)
    to = np.stack([-x, 1.79 - y, lz - z], 1)
    d = np.linalg.norm(to, axis=1)
    face = np.clip((s.G * to).sum(1) / np.maximum(d, 1e-4), 0, 1)
    fall = 0.085 / (d ** 2 + 0.06) * (0.14 + 0.86 * face)
    fall = fall * np.where(z > 0.32, 0.30, 1.0) * (y > 0.45)
    warm = np.array([1.0, 0.86, 0.62])
    own = within * (1 - s.of('tube'))
    g = np.clip(s.color, 0, 1) * (own * fall)[:, None] * warm + s.of('tube')[:, None] * warm
    s.glow = g.astype(np.float32) if s.glow is None else np.maximum(s.glow, g).astype(np.float32)
    s.stamp(a.label(300, 560, lambda d, w, h: (d.rectangle((0, 0, w, h), '#0e1a22'), d.rectangle((0, 90, w, 370), '#16323a'), d.line((40, 350, 130, 250, 120, 180, 250, 120), '#ff5a2a', 16), d.ellipse((232, 102, 268, 138), '#f4f0e4'), write(d, '次 7F', w / 2, 400, 100, '#f4f0e4', weight=800, middle=True))),
            (0.075 - 0.003, 1.055 + 0.083, 1.17 - 0.02), (-1, 0, 0.17), (0, 1, 0), 0.075, depth=0.03, rough=0.1, glow=0.6, wear=s.of('phone'))
    c.dials(s, -0.345, 1.035 - 0.055 + 0.016, 1.13 - 0.0255)


def age(s):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    x, y, z = s.P.T
    within = sum(s.of(k) for k in INSIDE)
    paint = s.of('shell') + s.of('roof')
    s.lay(paint, np.array(CREAM) * (0.94 + 0.12 * s.noise(0.4, 1))[:, None], 0.24)
    s.high += paint * (s.noise(0.0020, 2, 2) - 0.5) * 0.00002
    fwd, back, flank = s.G[:, 2] > 0.42, s.G[:, 2] < -0.55, np.abs(s.G[:, 0]) > 0.72
    def box(d, e, lo, hi, a0, a1, r):
        qx, qy = np.abs(d - (lo + hi) / 2) - (hi - lo) / 2 + r, np.abs(e - (a0 + a1) / 2) - (a1 - a0) / 2 + r
        return r - np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) - np.minimum(np.maximum(qx, qy), 0)
    # ---- the firm: a teal belly, an orange line that climbs toward the back, a gull
    climb = 0.72 + 0.16 * step(0.9, -1.6, z)
    side = np.where(fwd | back, 0.0, 1.0)
    s.lay(s.of('shell') * step(0.0015, -0.0015, y - climb), TEAL, 0.22)
    s.lay(s.of('shell') * step(0.0015, -0.0015, np.abs(y - climb - 0.032) - 0.016), ORANGE, 0.22)
    h, slope = half(np.clip(y, 0.2, 1.84)), 1.245 + (1.50 - y) * 0.70
    # ---- joints
    shut = s.of('shell')
    def gap(d, on):
        k = s.of('shell') * on * shut
        s.high -= k * np.exp(-(d / 0.0024) ** 2) * 0.0035
        s.lay(k * np.exp(-(d / 0.0026) ** 2) * 0.95, (0.010, 0.009, 0.008), 0.8)
    low = y > 0.285
    for zz in (0.455, -0.565):
        gap(z - zz, flank * low * (y < 1.745))
    gap(z - np.minimum(1.285, slope - 0.10), flank * (y > 0.70) * (y < 1.745))
    gap(np.hypot(z - AXLES[0], y - CY) - 0.395, flank * (z < 1.28) * (z > 0.455) * (y < 0.73))
    gap(y - 0.285, flank * (z < 0.455) * (z > -0.565))
    gap(y - 1.745, flank * (z < 1.05) * (z > -0.565))
    gap(y - 0.60, back * (np.abs(x) < h - 0.10))
    gap(np.abs(x) - (h - 0.045), back * (y > 0.60))
    gap(y - 0.985, fwd * (np.abs(x) < 0.60))
    gap(np.abs(x) - 0.60, fwd * (y > 0.86) * (y < 0.985))
    gap(box(z, y, -1.30, -1.13, 0.80, 0.97, 0.02), flank * (x > 0))
    # pressed fields in the sides, so that the sheet doesn't drum
    for lo, hi in ((-0.50, 0.39), (-1.46, -0.68)):
        f = box(z, y, lo, hi, 0.63, 0.93, 0.05) * flank
        s.high -= s.of('shell') * step(0.0, 0.012, f) * flank * (z < hi) * (z > lo) * 0.0025
    for k in range(7):
        s.high += s.of('roof') * np.exp(-((x - (k - 3) * 0.15) / 0.014) ** 2) * 0.005 * (np.abs(z) < 1.35)
    # ---- names
    def gull(d, x0, y0, r, ink):
        d.line([(x0 - r, y0 - r * 0.25), (x0 - r * 0.55, y0 - r * 0.50), (x0 - r * 0.12, y0 - r * 0.02), (x0, y0 + r * 0.10), (x0 + r * 0.12, y0 - r * 0.02), (x0 + r * 0.55, y0 - r * 0.50), (x0 + r, y0 - r * 0.25)], ink, int(r * 0.20), joint='curve')
        d.polygon([(x0 - r * 0.20, y0 - r * 0.02), (x0 + r * 0.20, y0 - r * 0.02), (x0, y0 + r * 0.42)], ink)
    def name(d, w, h):
        gull(d, 150, 130, 130, '#0d6d70')
        write(d, 'カモメ運送', 320, 20, 190, '#0d6d70', 'dela-gothic-one', 400)
    def small(d, w, h):
        write(d, 'すぐ届く。すぐ忘れる。', w / 2, 0, 84, '#f0ead8', 'mochiy-pop-one', 400, middle=True)
        write(d, '0120-000-714', w / 2, 112, 116, '#f0ead8', 'bebas-neue', 400, middle=True, gap=1.05)
    for sx in (-1, 1):
        s.stamp(a.label(1320, 260, name), (sx * 0.735, 0.985, -0.06 if sx > 0 else -0.06), (0, 0, -sx), (0, 1, 0), 0.72, depth=0.07, rough=0.22, wear=shut)
        s.stamp(a.label(960, 240, small), (sx * 0.735, 0.545, -0.06), (0, 0, -sx), (0, 1, 0), 0.60, depth=0.07, rough=0.22)
        s.stamp(a.label(300, 120, lambda d, w, h: write(d, '港 417', w / 2, 0, 100, '#20242c', weight=800, middle=True)), (sx * 0.735, 1.02, 0.76), (0, 0, -sx), (0, 1, 0), 0.14, depth=0.07, rough=0.3)
    s.stamp(a.label(1320, 260, name), (0, 0.895, 1.66), (1, 0, 0), (0, 1, 0), 0.50, depth=0.12, rough=0.22)
    s.stamp(a.label(1320, 260, name), (0, 1.0, -1.70), (-1, 0, 0), (0, 1, 0), 0.62, depth=0.07, rough=0.22, wear=shut)
    s.stamp(a.label(620, 130, lambda d, w, h: write(d, '急いでいません', w / 2, 10, 84, '#ffffff', 'mochiy-pop-one', 400, middle=True), '#c3481c', 14), (0.36, 0.515, -1.70), (-1, 0, 0), (0, 1, 0), 0.24, depth=0.07, rough=0.4)
    # ---- parts
    s.lay(s.of('chrome'), (0.56, 0.565, 0.58), 0.12, 1.0)
    s.lay(s.of('disc'), (0.40, 0.40, 0.41), 0.34, 0.6)
    s.lay(s.of('black') + s.of('under') + s.of('well'), (0.010, 0.010, 0.0105), 0.7)
    trim = s.of('trim')
    s.lay(trim, (0.020, 0.021, 0.022), 0.62)
    s.high += trim * (s.noise(0.0012, 8, 2) - 0.5) * 0.00008
    s.lay(s.of('mirror'), (0.62, 0.64, 0.66), 0.03, 1.0)
    s.lay(s.of('cart'), (0.45, 0.10, 0.02), 0.4)
    s.lay(s.of('strap'), np.where((y < 1.9)[:, None], a.tints(s), (0.55, 0.30, 0.02)), 0.8)
    tarp = s.of('tarp')
    s.lay(tarp, a.tints(s), 0.55)
    s.high += tarp * (s.noise(0.05, 12, 3, stretch=(1, 1, 4)) - 0.5) * 0.010
    s.lay(s.of('plate'), (0.012, 0.012, 0.013), 0.32)
    for zz, way, yy in ((1.770, 1, 0.415), (float(rear(0.62)) - 0.028, -1, 0.66)):
        s.stamp(a.label(660, 330, lambda d, w, h: (write(d, '新月 480', w / 2, 14, 84, '#f2c21a', middle=True, weight=700), write(d, 'か 41-70', w / 2, 128, 138, '#f2c21a', middle=True, weight=800))), (0, yy, zz), (way, 0, 0), (0, 1, 0), 0.325, depth=0.01, rough=0.3)
    indoors(s, np.clip(within, 0, 1))
    lamp = s.of('lamp')
    u, v = np.abs(x) - 0.515, y - 0.715
    bowl = np.hypot(u, v)
    s.lay(lamp, np.array([0.40, 0.42, 0.44]) * (0.35 + 0.5 * step(0.085, 0.080, bowl) + 0.25 * np.cos(bowl * 260) * (bowl < 0.08) + 0.2 * np.sin(x * 2 * np.pi / 0.010))[:, None], 0.05)
    s.lay(lamp * np.exp(-((bowl - 0.085) / 0.004) ** 2), (0.02, 0.02, 0.02), 0.2)
    s.lay(s.of('red'), (0.30, 0.006, 0.010), 0.09)
    s.lay(s.of('amber'), (0.50, 0.14, 0.008), 0.09)
    s.high += (s.of('red') + s.of('amber')) * 0.0005 * np.sin(x * 2 * np.pi / 0.006) * np.sin(y * 2 * np.pi / 0.006)
    # ---- years of parcels: dents, chips, rust over the wheels, road film, rain
    for px, py, pz, r_, d_ in ((0.73, 0.52, -0.92 + 0.3, 0.09, 0.006), (-0.73, 0.60, 0.10, 0.12, 0.007), (0.45, 0.50, -1.70, 0.10, 0.006), (-0.73, 0.86, -1.35, 0.07, 0.004)):
        s.high -= s.near((px, py, pz), r_) * d_ * s.of('shell')
    body_ = paint * shut
    hole = a.chips(s, body_, seed=301, much=0.34, size=0.010, thick=0.00012)
    arch = np.minimum(np.hypot(z - AXLES[0], y - CY), np.hypot(z - AXLES[1], y - CY))
    rot = step(0.60, 0.70, 0.5 * step(ARCH + 0.05, ARCH + 0.005, arch) + 0.35 * step(0.40, 0.24, y) + 0.6 * s.noise(0.03, 313)) * body_
    a.rust(s, rot, 314)
    a.bleed(s, hole + rot, 0.10, 0.6)
    a.scratches(s, s.of('shell') * shut, 200, seed=305, long=0.30, depth=0.00003, color=np.array([0.5, 0.48, 0.44]), thin=0.6)
    a.grime(s, 0.6 * (1 - within))
    a.dust(s, 0.5)
    film = step(0.75, 0.20, y) * (0.35 + 0.65 * s.noise(0.09, 306)) + 0.8 * step(0.60, 0.34, arch) * step(0.33, 0.36, arch) + 0.55 * back * step(1.5, 0.5, y)
    s.lay(np.clip(film, 0, 1) * (paint + s.of('rubber') + s.of('disc') + trim) * 0.60, (0.050, 0.043, 0.036), 0.62, 0.0)
    s.stamp(a.label(700, 220, lambda d, w, h: write(d, 'あらって', w / 2, 20, 150, '#2a9a9c', 'yuji-mai', 400, middle=True)), (0.43, 0.70, -1.70), (-0.99, 0.10, 0), (0.10, 0.99, 0), 0.34, depth=0.09, rough=0.25, wear=paint * 0.9)
    cell = 0.0085
    q = s.P / cell
    i = np.floor(q)
    j = np.stack([np.modf(np.abs(np.sin((i * g).sum(1)) * 9187.3))[0] for g in ([12.9, 78.2, 37.7], [93.9, 67.3, 11.1], [45.3, 21.7, 88.8], [127.1, 311.7, 74.7])], 1)
    size = 0.12 + 0.20 * j[:, 0]
    d = np.linalg.norm(q - i - (0.3 + 0.4 * j[:, :3]), axis=1)
    bead = np.sqrt(np.clip(1 - (d / size) ** 2, 0, 1)) * (j[:, 3] < 0.34) * np.clip(paint + s.of('chrome'), 0, 1) * step(0.35, 0.5, y)
    s.high += bead * size * cell * 0.55
    s.lay(step(0.05, 0.3, bead), None, 0.03)
