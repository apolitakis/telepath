"""What a small kitchen is made of: pots, bowls, ladles, bottles. Used by the props behind and on the noodle counter."""
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded


def pot(w, r, h, mat='steel', lid=False, full=None, handles=True):
    """A stock pot with a rolled rim. full: how high the soup stands, in meters."""
    w.lathe(mat, [(0.0, 0.0), (r - 0.012, 0.0), (r - 0.002, 0.006), (r, 0.016), (r, h - 0.006), (r + 0.006, h - 0.004), (r + 0.007, h + 0.001), (r + 0.003, h + 0.004), (r - 0.003, h + 0.002)], 56)
    low = full if full is not None else 0.01
    w.lathe(mat, [(r - 0.003, low), (r - 0.003, h + 0.002)][::-1], 56)
    if full is not None:
        w.grid('soup', (-r, full, r), (r, full, r), (-r, full, -r), 26, 26, bend=lambda p, s, t: disc(p, r - 0.003, full))
    elif not lid:
        w.lathe(mat, [(r - 0.003, 0.010), (0.0, 0.010)], 56)
    if handles:
        for s in (-1, 1):
            q = [(s * (r - 0.001), h * 0.80, -0.055), (s * (r + 0.045), h * 0.80, -0.050), (s * (r + 0.045), h * 0.80, 0.050), (s * (r - 0.001), h * 0.80, 0.055)]
            w.tube(mat, bend(q, 0.02, 5), 0.0065, 10)
            for z in (-0.055, 0.055):
                w.box(mat, s * r - 0.004, h * 0.80 - 0.022, z - 0.014, s * r + 0.004, h * 0.80 + 0.022, z + 0.014, 0.002)
    if lid:
        w.lathe(mat, [(r + 0.008, h + 0.003), (r + 0.008, h + 0.008), (r * 0.92, h + 0.014), (r * 0.5, h + 0.030), (0.0, h + 0.034)], 56)
        w.tube(mat, bend([(-0.05, h + 0.030, 0), (-0.045, h + 0.062, 0), (0.045, h + 0.062, 0), (0.05, h + 0.030, 0)], 0.015, 5), 0.006, 10)


def disc(p, r, y):
    """A square sheet pressed into a circle, a little uneven, like soup."""
    a, b = p[:, 0] / max(abs(p[:, 0]).max(), 1e-6), p[:, 2] / max(abs(p[:, 2]).max(), 1e-6)
    x, z = a * np.sqrt(1 - b * b / 2) * r, b * np.sqrt(1 - a * a / 2) * r
    return np.stack([x, y + 0.0018 * np.sin(x * 70 + 1) * np.sin(z * 60) + 0.0012 * np.sin(x * 130) * np.sin(z * 110), z], 1)


def bowl(w, mat='bowl#a81a14', r=0.100, h=0.082):
    """A ramen bowl. Empty ones are stacked, so the inside is real."""
    w.lathe(mat, [(0.0, 0.003), (0.032, 0.003), (0.034, 0.0), (0.038, 0.0), (0.040, 0.008), (0.060, 0.018), (r * 0.84, h * 0.50), (r * 0.965, h * 0.86), (r, h), (r - 0.003, h + 0.001)], 40)
    w.lathe('inner#e9e4d6', [(0.0, 0.012), (0.034, 0.013), (0.058, 0.023), (r * 0.80, h * 0.52), (r * 0.93, h * 0.86), (r - 0.003, h + 0.001)][::-1], 40)


def stack(w, n, mat='bowl#a81a14', rise=0.030, rng=None):
    for k in range(n):
        with w.push(move(0 if rng is None else rng.normal(0, 0.0015), k * rise, 0 if rng is None else rng.normal(0, 0.0015)) @ rot_y(k * 40)):
            bowl(w, mat)


def ladle(w, long=0.34, r=0.042, mat='steel'):
    """Hangs from its hook at the origin."""
    w.tube(mat, bend([(0, -0.006, 0.012), (0, 0.012, 0.010), (0, 0.010, 0.0), (0, -0.02, 0.0), (0, -long, 0.0), (0, -long - 0.012, 0.004)], 0.008, 4), 0.0042, 8)
    with w.push(move(0, -long - 0.024, 0.040) @ rot_x(12)):
        w.lathe(mat, [(0.0, -0.030), (r * 0.5, -0.026), (r * 0.88, -0.010), (r, 0.012), (r - 0.0015, 0.0125)], 28)
        w.lathe(mat, [(0.0, -0.028), (r * 0.5, -0.024), (r * 0.86, -0.009), (r - 0.0015, 0.0125)][::-1], 28)


def skimmer(w, long=0.36, r=0.070):
    w.tube('steel', [(0, 0.0, 0), (0, -long, 0)], 0.0045, 8)
    w.tube('wood#8a5a30', [(0, 0.0, 0), (0, -0.13, 0)], 0.010, 10)
    with w.push(move(0, -long - r * 0.95, 0)):
        w.tube('steel', [(r * np.cos(q), r * np.sin(q), 0) for q in np.linspace(0, 2 * np.pi, 30, endpoint=False)], 0.0030, 6, closed=True)
        for k in np.linspace(-0.85, 0.85, 11):
            e = r * np.sqrt(1 - k * k)
            w.tube('steel', [(k * r, -e, 0), (k * r, 0, 0.016 * (1 - k * k)), (k * r, e, 0)], 0.0009, 4, caps=False)
            w.tube('steel', [(-e, k * r, 0), (0, k * r, 0.016 * (1 - k * k)), (e, k * r, 0)], 0.0009, 4, caps=False)


def basket(w, lift=0.0):
    """A deep sieve for one portion, its handle toward +z and up."""
    r, h = 0.062, 0.14
    for y in (0.0, 0.035, 0.07, 0.105):
        k = 0.72 + 0.28 * min(y / 0.07, 1)
        w.tube('steel', [(r * k * np.cos(q), lift - h + y, r * k * np.sin(q)) for q in np.linspace(0, 2 * np.pi, 24, endpoint=False)], 0.0012, 4, closed=True)
    w.tube('steel', [(r * np.cos(q), lift, r * np.sin(q)) for q in np.linspace(0, 2 * np.pi, 32, endpoint=False)], 0.0034, 8, closed=True)
    for q in np.linspace(0, 2 * np.pi, 28, endpoint=False):
        w.tube('steel', [(r * np.cos(q), lift, r * np.sin(q)), (r * np.cos(q), lift - h + 0.07, r * np.sin(q)), (r * 0.72 * np.cos(q), lift - h, r * 0.72 * np.sin(q)), (0, lift - h - 0.006, 0)], 0.0009, 4, caps=False)
    w.tube('steel', bend([(0, lift, r), (0, lift + 0.025, r + 0.05), (0, lift + 0.085, r + 0.17)], 0.02, 4), 0.0045, 8)
    w.tube('wood#8a5a30', [(0, lift + 0.075, r + 0.15), (0, lift + 0.125, r + 0.255)], 0.0115, 12)


def bottle(w, mat, cap, r=0.034, h=0.24, neck=0.012):
    """Glass or plastic with a label band. Materials: mat for the skin, 'tag' for the paper."""
    w.lathe(mat, [(0, 0), (r - 0.004, 0), (r, 0.004), (r, h * 0.62), (r * 0.9, h * 0.70), (neck, h * 0.82), (neck, h * 0.93)], 28)
    w.lathe('tag', [(r + 0.0004, h * 0.16), (r + 0.0004, h * 0.52)], 28)
    w.lathe(cap, [(neck + 0.002, h * 0.93), (neck + 0.002, h * 0.995), (neck, h), (0, h)], 20)


def tin(w, mat, wide, deep, h, full, food=None):
    """A steel insert with a rim, and food in it."""
    a, b = wide / 2, deep / 2
    for q0, q1 in (((-a, -b), (a, -b)), ((a, -b), (a, b)), ((a, b), (-a, b)), ((-a, b), (-a, -b))):
        w.quad(mat, (q0[0], 0, q0[1]), (q1[0], 0, q1[1]), (q1[0], -h, q1[1]), (q0[0], -h, q0[1]))
        w.beam(mat, (q0[0], 0.0015, q0[1]), (q1[0], 0.0015, q1[1]), 0.007, 0.004, 0.001)
    w.grid(food or mat, (-a, -h + full, b), (a, -h + full, b), (-a, -h + full, -b), 14, 14, bend=lambda p, s, t: p + np.stack([0 * s, 0.006 * np.sin(s * 9 + 1) * np.sin(t * 7), 0 * s], 1))


def heap(w, mat, n, place, shape, rng):
    """Many small things in a heap: shape(k) gives points and faces of one, place(k) where it lies."""
    V, N, F, c = [], [], [], 0
    from kit import smooth
    for k in range(n):
        v, f = shape(k)
        m = place(k)
        v = v @ m[:3, :3].T + m[:3, 3]
        V.append(v); F.append(f + c); N.append(smooth(v, f)); c += len(v)
    V, N, F = np.concatenate(V), np.concatenate(N), np.concatenate(F)
    w.add(mat, V, N, V[:, [0, 2]], F)


def ringlet(r, h, k=10, hole=0.6):
    """A slice of spring onion: a short tube."""
    a = np.linspace(0, 2 * np.pi, k, endpoint=False)
    c, s = np.cos(a), np.sin(a)
    rows = [np.stack([q * r * c, np.full(k, y), q * r * s], 1) for q, y in ((1, 0), (1, h), (hole, h), (hole, 0))]
    v = np.concatenate(rows)
    f = []
    for j in range(4):
        for i in range(k):
            p, q = j * k + i, j * k + (i + 1) % k
            u, t = ((j + 1) % 4) * k + i, ((j + 1) % 4) * k + (i + 1) % k
            f += [(p, t, q), (p, u, t)]
    return v, np.array(f)


def paint(s, seed=7):
    """Steel that is scoured every night, lacquer, wood, and food that looks like food."""
    import wear as a
    from wear import step
    t = a.tints(s)
    steel = s.of('steel')
    rub = s.noise(0.0012, seed, 2, stretch=(30, 1, 30))
    s.lay(steel, np.array([0.52, 0.52, 0.51]) * (0.82 + 0.3 * rub)[:, None], 0.24, 1.0)
    s.rough += steel * (0.14 * s.noise(0.03, seed + 1, 3) + 0.10 * rub)
    s.lay(s.of('bowl') + s.of('inner'), t, 0.14)
    s.lay(s.of('tag'), '#eee9da', 0.45)
    if s.of('wood').any():
        s.lay(s.of('wood'), t * (0.6 + 0.8 * s.noise(0.003, seed + 2, 3, stretch=(1, 0.08, 1)))[:, None], 0.6)
    # soup: brown, with eyes of fat on it
    so = s.of('soup')
    if so.any():
        fat = step(0.60, 0.66, s.noise(0.010, seed + 3, 2))
        s.lay(so, np.array([0.20, 0.095, 0.028]) * (0.7 + 0.5 * s.noise(0.04, seed + 4))[:, None], 0.06)
        s.lay(so * fat, (0.34, 0.19, 0.05), 0.03)
        s.high += so * fat * 0.0004
    for k, c in (('glass', None), ('cap', None), ('plastic', None)):
        s.lay(s.of(k), t, 0.12 if k == 'glass' else 0.4)
    return t


def greasy(s, much=1.0, seed=31):
    """Years of steam and fat: dull films, drips, brown corners."""
    from wear import step
    film = step(0.42, 0.75, s.noise(0.06, seed, 4))
    s.rough += 0.22 * much * film
    s.color *= (1 - 0.25 * much * film)[:, None]
    drip = step(0.58, 0.72, s.noise(0.010, seed + 1, 3, stretch=(1, 0.05, 1)))
    side = np.abs(s.G[:, 1]) < 0.4
    s.lay(drip * side * 0.45 * much, (0.10, 0.055, 0.020), 0.25)
    s.lay(np.clip(s.hollow * 1.3 - 0.35, 0, 1) * 0.7 * much * s.noise(0.02, seed + 2), (0.045, 0.028, 0.014), 0.45)
