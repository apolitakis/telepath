"""Armored things: shapes folded from flat plates, the seams and bolts that hold them, and the fans they fly on. Used by art/props/patrol.py, gunship.py and the tank's."""
import numpy as np
from kit import circle, move, rot_x, rot_y, rot_z, rounded, unit


def loft(w, mat, rings, caps=True):
    """A folded skin over cross sections. rings: (z, half), where half is the outline of the +x side from the bottom up. The other side mirrors it."""
    full = []
    for z, half in rings:
        h = [(x, y) for x, y in half]
        back = [(-x, y) for x, y in reversed(h) if x > 1e-6]
        full.append(np.array([(x, y, z) for x, y in h + back], float))
    k = len(full[0])
    mid = np.mean(np.concatenate(full), 0)
    for a, b in zip(full, full[1:]):
        for i in range(k):
            j = (i + 1) % k
            q = [a[i], a[j], b[j], b[i]]
            out = np.mean(q, 0) - (0, mid[1], 0)
            out[2] = 0
            # two flat halves, so that a twisted face folds
            for t in ((q[0], q[1], q[2]), (q[0], q[2], q[3])):
                n = np.cross(t[1] - t[0], t[2] - t[0])
                if np.linalg.norm(n) < 1e-7:
                    continue
                w.poly(mat, t, n if n @ out > 0 else -n)
    if caps:
        for r, s in ((full[0], np.sign(full[0][0, 2] - full[-1][0, 2])), (full[-1], np.sign(full[-1][0, 2] - full[0][0, 2]))):
            w.poly(mat, r, (0, 0, s))


def prism(w, mat, side, x0, x1, bevel=0.0):
    """An outline seen from the +x side, as (z, y), pulled from x0 to x1."""
    p = np.array(side, float)
    if np.sum(p[:, 0] * np.roll(p[:, 1], -1) - np.roll(p[:, 0], -1) * p[:, 1]) > 0:
        p = p[::-1]
    with w.push(rot_y(90)):
        w.extrude(mat, [(-z, y) for z, y in p], min(x0, x1), max(x0, x1), bevel)


def fan(w, x, y, z, r, h=0.30, lip=0.09, vanes=14, skin='hull'):
    """A ring with a turbine in it that blows down. y is its middle."""
    with w.push(move(x, y, z)):
        o = r + lip
        w.lathe(skin, [(o - 0.05, -h * 0.5), (o - 0.01, -h * 0.42), (o, -h * 0.2), (o, h * 0.25), (o - 0.02, h * 0.42), (o - 0.06, h * 0.5), (r + 0.015, h * 0.46)], 56)
        w.lathe('duct', [(r + 0.015, h * 0.46), (r, h * 0.34), (r, -h * 0.40), (o - 0.05, -h * 0.5)], 56)
        # what stands still: a hub, and vanes that straighten the air
        w.lathe('dark', [(0, -h * 0.55), (r * 0.16, -h * 0.5), (r * 0.24, -h * 0.25), (r * 0.25, h * 0.05), (r * 0.20, h * 0.12), (0, h * 0.13)], 30)
        for k in range(vanes):
            with w.push(rot_y(360 * k / vanes) @ move(0, -h * 0.22, 0) @ rot_x(18)):
                w.box('steel', r * 0.22, -h * 0.15, -0.006, r * 1.0, h * 0.13, 0.006, 0.003)
        for k in range(4):
            with w.push(rot_y(90 * k + 45)):
                w.box('dark', r * 0.1, h * 0.28, -0.014, r * 1.0, h * 0.36, 0.014, 0.004)
        w.lathe('burn', [(r * 0.985, -h * 0.34), (r * 0.985, -h * 0.30)], 56)


def pad(w, x, y, z, a, b):
    """A plate under the floor that pushes at the ground, and glows with it."""
    w.box('dark', x - a, y - 0.03, z - b, x + a, y + 0.05, z + b, 0.012)
    w.box('burn', x - a * 0.82, y - 0.036, z - b * 0.86, x + a * 0.82, y - 0.028, z + b * 0.86)
    for k in np.linspace(-0.7, 0.7, 5):
        w.box('dark', x - a * 0.9, y - 0.055, z + b * k - 0.012, x + a * 0.9, y - 0.03, z + b * k + 0.012, 0.004)


def bolts(w, mat, points, normal, r=0.016, h=0.008):
    """Hexagon heads on a face."""
    n = unit(np.array(normal, float))
    side = unit(np.cross(n, (0.3, 1, 0.2)))
    m = np.eye(4)
    m[:3, 0], m[:3, 1], m[:3, 2] = side, np.cross(n, side), n
    for p in points:
        m[:3, 3] = p
        with w.push(m):
            w.extrude(mat, circle(r, 6), 0, h, r * 0.15)


def handle(w, a, b, out, r=0.012, mat='dark'):
    from kit import bend
    a, b, o = (np.array(q, float) for q in (a, b, out))
    w.tube(mat, bend([a, a + o, b + o, b], 0.03, 4), r, 10)


def smoke(w, mat, at, turn, n=4, tilt=35):
    """A row of tubes for smoke, as tanks carry them."""
    with w.push(move(*at) @ rot_y(turn)):
        for k in range(n):
            with w.push(move((k - (n - 1) / 2) * 0.115, 0, 0) @ rot_y((k - (n - 1) / 2) * 12) @ rot_x(90 - tilt)):
                w.lathe(mat, [(0.040, 0), (0.046, 0.02), (0.046, 0.20), (0.050, 0.21), (0.050, 0.235), (0.040, 0.235)], 18)
                w.lathe('black', [(0.040, 0.228), (0, 0.228)], 18)
        w.box('dark', -0.06 * n, -0.05, -0.05, 0.06 * n, 0.03, 0.03, 0.01)


def plates(s, m, size, seed, groove=0.0030, tone=0.10, bolt=0.0075):
    """Cuts a skin into plates: joints, a slightly other shade for each, bolts along the joints."""
    from wear import step
    g = np.abs(s.G)
    rng = np.random.default_rng(seed)
    jitter = rng.uniform(0, 1, (3, 512))
    for axis in range(3):
        on = m * (g.argmax(1) == axis)
        if not on.any():
            continue
        a, b = [(2, 1), (0, 2), (0, 1)][axis]
        u, v = s.P[:, a] + 20, s.P[:, b] + 20
        row = np.floor(v / size).astype(int)
        shift = jitter[axis][row % 512]
        wide = size * (1.3 + 1.1 * jitter[(axis + 1) % 3][row % 512])
        q = u / wide + shift
        col = np.floor(q).astype(int)
        du = np.minimum(q - col, 1 - (q - col)) * wide
        fv = v / size - row
        dv = np.minimum(fv, 1 - fv) * size
        d = np.minimum(du, dv)
        h = np.modf(np.abs(np.sin(col * 12.9898 + row * 78.233 + axis * 37.7 + seed)) * 43758.5453)[0]
        s.tone(1 - tone + 2 * tone * h, on)
        s.rough += on * (h - 0.5) * 0.08
        line = np.exp(-(d / groove) ** 2)
        s.high -= on * line * 0.0035
        s.lay(on * line * 0.85, (0.010, 0.010, 0.011), 0.8)
        # bolts, a hand's width apart, just inside the joint
        for along, across in ((u, dv), (v, du)):
            t = np.modf(along / 0.17)[0] - 0.5
            r = np.hypot(t * 0.17, across - 0.030)
            head = on * step(bolt + 0.0012, bolt, r) * (np.minimum(du, dv) > 0.018) * (h > 0.35)
            s.high += head * 0.0022
            s.lay(head * 0.5, (0.16, 0.165, 0.17), 0.4, 0.7)


LIGHTS = {'red': (1.0, 0.04, 0.03), 'blue': (0.05, 0.22, 1.0), 'white': (0.95, 0.97, 1.0), 'burn': (0.30, 0.62, 1.0), 'amber': (1.0, 0.42, 0.05)}


def finish(s, hull, deck, seed=1, size=0.62, chip=0.42, dirt=0.7):
    """The stuff each part is made of, and what service has done to it."""
    import wear as a
    from wear import step
    a.basics(s)
    skin = s.of('hull') + s.of('deck')
    for name, color in (('hull', hull), ('deck', deck)):
        s.lay(s.of(name), np.array(color) * (0.93 + 0.14 * s.noise(0.5, seed))[:, None], 0.42)
    s.high += skin * (s.noise(0.003, seed + 1, 2) - 0.5) * 0.00006
    plates(s, skin, size, seed)
    s.lay(s.of('dark'), (0.020, 0.021, 0.023), 0.48, 0.35)
    s.lay(s.of('duct'), (0.055, 0.057, 0.06), 0.34, 0.9)
    s.lay(s.of('black'), (0.006, 0.006, 0.006), 0.8)
    s.lay(s.of('glass'), np.array([0.008, 0.010, 0.013]) * (0.8 + 0.5 * s.noise(0.4, seed + 3))[:, None], 0.045)
    s.lay(s.of('inside'), np.array([0.050, 0.053, 0.052]) * (0.8 + 0.4 * s.noise(0.1, seed + 4))[:, None], 0.65)
    a.chips(s, skin, seed=seed + 10, much=chip, size=0.010, thick=0.00012, bare=np.array([0.22, 0.22, 0.22]))
    a.scratches(s, skin, 260, seed=seed + 20, long=0.5, depth=0.00005, color=np.array([0.24, 0.24, 0.24]), thin=0.8)
    a.grime(s, dirt)
    soot = s.of('duct') + s.of('steel')
    s.lay(soot * (0.3 + 0.5 * s.noise(0.06, seed + 30)), (0.014, 0.013, 0.012), 0.7)
    # dust that the fans throw up, low down
    low = step(0.55, 0.05, s.P[:, 1] - s.P[:, 1].min()) * (0.3 + 0.7 * s.noise(0.12, seed + 31))
    s.lay(low * 0.35 * skin, (0.060, 0.054, 0.046), 0.8)
    for name, color in LIGHTS.items():
        m = s.of(name)
        if not m.any():
            continue
        ribs = 0.75 + 0.25 * np.sin(s.P[:, 0] * 2 * np.pi / 0.012)
        s.lay(m, np.array(color) * 0.5, 0.15)
        if s.glow is None:
            s.glow = np.zeros((len(s.P), 3), np.float32)
        s.glow += (m * ribs)[:, None].astype(np.float32) * np.array(color, np.float32)


def stencil(s, text, at, right, up, wide, color, size=200, pad_=1.15, rough=0.5, worn=True, depth=0.08):
    """Letters sprayed through a mask."""
    import wear as a
    from type import write
    wpx = int(size * len(text) * 0.72 * pad_)
    pic = a.label(wpx, int(size * 1.25), lambda d, w, h: write(d, text, w / 2, 0, size, color, family='russo-one', middle=True))
    keep = np.clip(1.25 - 0.9 * s.noise(0.035, len(text) * 7 + 3), 0, 1) if worn else None
    s.stamp(pic, at, right, up, wide, depth=depth, rough=rough, wear=keep)


def stripes(s, m, u, v, lo, hi, step_=0.16, light=(0.62, 0.60, 0.55), dark=(0.015, 0.016, 0.018)):
    """Two rows of squares, where v lies between lo and hi."""
    half = (hi - lo) / 2
    on = m * (v > lo) * (v < hi)
    odd = (np.floor(u / step_) + np.floor((v - lo) / half)) % 2
    s.lay(on, np.where(odd[:, None] > 0.5, np.array(light), np.array(dark)), 0.4)
