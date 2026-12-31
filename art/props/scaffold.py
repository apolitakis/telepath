"""One bay of bamboo scaffolding, 2.4 m wide and 2.4 m high, tied with black strips, with planks and a green net. Stacks and joins. See scaffold.md."""
import numpy as np
from kit import circle, move, rot_x, rot_y, rot_z

EYES = [((3.0, 1.9, 4.6), (0, 1.15, 0.3), 42), ((0.75, 1.55, 1.35), (0.05, 1.25, 0.55), 42)]
BEVEL = 0.0015
NEAR = 0.03
SCALE = {'net': 0.45, 'lining': 0.4}
FAR = 0.16
WIDE = HIGH = 2.4
OUT, IN = 0.72, 0.16   # how far the two rows stand from the wall


def cane(w, a, b, r, rng, tone='bamboo'):
    """A pole: joints every 25 to 40 cm, each with a ridge and a dent, never quite straight."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    l = np.linalg.norm(b - a)
    t = (b - a) / l
    at, joints = rng.uniform(0.05, 0.30), []
    while at < l - 0.03:
        joints.append(at)
        at += rng.uniform(0.25, 0.38)
    stops, girth = [0.0], [1.0]
    for j in joints:
        stops += [j - 0.018, j - 0.004, j - 0.001, j + 0.003, j + 0.016]
        girth += [1.0, 1.035, 1.10, 0.985, 1.0]
    stops.append(l)
    girth.append(1.0)
    keep = np.concatenate([[True], np.diff(stops) > 1e-4])
    stops, girth = np.array(stops)[keep], np.array(girth)[keep]
    side = np.cross(t, (0.3, 0.2, 0.9))
    side /= np.linalg.norm(side)
    sway = np.sin(stops / l * np.pi) * rng.uniform(-0.008, 0.008)
    w.tube(tone, a + t * stops[:, None] + side * sway[:, None], r, 11, taper=girth * np.linspace(1.04, 0.96, len(stops)))


def tie(w, at, axis_a, axis_b, r, rng):
    """Where two poles cross: five or six turns of plastic strip, a twist and loose ends."""
    a, b = np.asarray(axis_a, float), np.asarray(axis_b, float)
    n = np.cross(a, b)
    n /= np.linalg.norm(n)
    for s in (-1, 1):
        d = a + s * b
        d /= np.linalg.norm(d)
        e = np.cross(n, d)
        for k in range(3):
            q = np.linspace(0, 2 * np.pi, 13)[:-1]
            loop = np.asarray(at) + np.outer(np.cos(q) * r * 1.62, e) * 0.92 + np.outer(np.sin(q) * r * 2.16, n) + d * ((k - 1) * 0.0075 + rng.uniform(-0.002, 0.002))
            w.tube('strap', loop, 0.0034, 4, closed=True)
    for k in range(2):
        p = np.asarray(at) + n * r * 2.0
        end = p + n * rng.uniform(0.02, 0.05) + (rng.uniform(-0.05, 0.05), -rng.uniform(0.05, 0.13), 0)
        w.tube('strap', [p, (p + end) / 2 + n * 0.02, end], 0.0022, 4)


def build(w):
    rng = np.random.default_rng(23)
    x0 = -WIDE / 2
    up, along = (0, 1, 0), (1, 0, 0)
    r = 0.030
    posts = [x0 + 0.4, x0 + 1.2, x0 + 2.0]
    levels = [0.25, 0.85, 1.45, 2.05]
    for row, z in (('out', OUT), ('in', IN)):
        for x in posts:
            cane(w, (x, 0, z), (x, HIGH, z), r * (1.12 if x == posts[1] else 1), rng)
        for y in levels:
            cane(w, (x0, y, z + 2 * r), (x0 + WIDE, y, z + 2 * r), r * 0.86, rng)
            for x in posts:
                tie(w, (x, y, z + r), up, along, r * 0.95, rng)
    # short poles from row to row, under the planks and halfway
    for y in (levels[0], levels[2]):
        for x in posts:
            cane(w, (x + 0.062, y + 0.055, IN - 0.13), (x + 0.062, y + 0.055, OUT + 0.17), r * 0.8, rng)
            tie(w, (x + 0.05, y + 0.03, OUT + 0.035), along, (0, 0, 1), r * 0.85, rng)
    # one long brace across the front
    cane(w, (x0 + 0.10, 0.05, OUT + 0.115), (x0 + 2.30, 2.36, OUT + 0.115), r * 0.9, rng)
    # two planks to walk on
    for k, z in enumerate((0.262, 0.492)):
        with w.push(move(0, levels[0] + 0.082, z) @ rot_y(rng.uniform(-0.7, 0.7))):
            w.box('wood#a08258', -WIDE / 2, 0, -0.112, WIDE / 2, 0.036, 0.112, 0.003)
    # the net behind the front row, tied to it, hanging in folds
    nu, nv = 48, 32
    u, v = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1))
    pull = np.abs(np.sin(u * np.pi * 3)) * np.abs(np.sin(v * np.pi * 4)) ** 0.7
    fold = 0.012 * np.sin(u * 2 * np.pi * 6 + 1.3 * np.sin(v * 2 * np.pi)) + 0.007 * np.sin(u * 2 * np.pi * 15 + v * 2 * np.pi * 2)
    z = OUT - 0.062 - 0.040 * pull + fold * pull
    P = np.stack([x0 + u * WIDE, v * HIGH, z], -1).reshape(-1, 3)
    i = (np.arange(nv)[:, None] * (nu + 1) + np.arange(nu)).ravel()
    f = np.concatenate([np.stack([i, i + 1, i + nu + 2], 1), np.stack([i, i + nu + 2, i + nu + 1], 1)])
    from kit import smooth
    n = smooth(P, f)
    w.add('net', P, n, P[:, :2], f)
    w.add('lining', P - n * 0.002, -n, P[:, :2], f[:, ::-1])


def age(s):
    import wear as a
    from wear import step
    a.basics(s)
    a.wood(s, s.of('wood'))
    x, y, z = s.P.T
    m = s.of('bamboo')
    g, d = s.noise(0.5, 3), s.noise(0.05, 5)
    fiber = s.noise(0.004, 7, 4)
    straw, gray, green = np.array([0.40, 0.265, 0.105]), np.array([0.215, 0.180, 0.130]), np.array([0.20, 0.205, 0.075])
    c = straw + (gray - straw) * step(0.35, 0.75, g)[:, None] + (green - straw) * (0.55 * step(0.62, 0.85, s.noise(0.7, 9)))[:, None]
    s.lay(m, c * (0.72 + 0.45 * d)[:, None] * (0.88 + 0.24 * fiber)[:, None], 0.42)
    s.high += (fiber - 0.5) * 0.00025 * m
    # the joints are dark, and mold sits in them
    s.lay(m * np.clip(s.hollow * 1.6, 0, 1) * 0.8, (0.045, 0.034, 0.020), 0.75)
    s.lay(m * step(0.60, 0.78, s.noise(0.035, 12)) * 0.45, (0.065, 0.052, 0.034), 0.7)
    s.lay(s.of('strap'), (0.018, 0.018, 0.020), 0.36)
    # the net: a fine weave with holes too small to draw, faded, with dust and tears of rust
    net = s.of('net') + s.of('lining')
    thread = s.noise(0.010, 14, 3, stretch=(1, 7, 1)) * 0.5 + s.noise(0.010, 16, 3, stretch=(7, 1, 1)) * 0.5
    s.lay(net, np.array([0.016, 0.078, 0.047]) * (0.55 + 0.9 * thread)[:, None] * (0.7 + 0.6 * s.noise(0.4, 15))[:, None], 0.78)
    s.high += (thread - 0.5) * 0.0008 * net
    # hems at the top and the bottom, folded over a cord
    hem = np.maximum(step(0.045, 0.040, y), step(2.355, 2.360, y)) * net
    s.lay(hem * 0.75, (0.012, 0.045, 0.030), 0.7)
    s.high += hem * 0.0012
    s.lay(net * step(0.5, 0.9, s.noise(0.25, 17, stretch=(1, 4, 1))) * 0.5, (0.075, 0.085, 0.070), 0.85)
    a.grime(s, 0.9)
    a.dust(s, 1.0)
