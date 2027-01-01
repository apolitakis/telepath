"""A fire post: a cast iron pillar with two mouths. 0.42 x 0.86 x 0.36 m. Front toward +z. See hydrant.md."""
import numpy as np
from kit import circle, move, rot_x, rot_y, rot_z, unit

EYES = [((0.9, 1.1, 1.3), (0, 0.45, 0), 36), ((0.35, 0.95, 0.6), (0.02, 0.68, 0.02), 40)]
BEVEL = 0.002
NEAR = 0.03
FAR = 0.25
SCALE = {'paint': 1.0, 'brass': 1.0, 'chain': 0.6, 'black': 0.4}
R = 'paint#a81a14'


def nut(w, mat, r, h, sides=6):
    w.extrude(mat, circle(r, sides), 0, h, 0.0)


def build(w):
    w.lathe(R, [(0.0, 0.0), (0.175, 0.0), (0.178, 0.004), (0.178, 0.030), (0.172, 0.036), (0.118, 0.040), (0.104, 0.060), (0.098, 0.10), (0.096, 0.50), (0.100, 0.515), (0.122, 0.522), (0.126, 0.528), (0.126, 0.552), (0.120, 0.558), (0.112, 0.562), (0.110, 0.70), (0.114, 0.712), (0.130, 0.718), (0.132, 0.724), (0.132, 0.742), *[(0.030 + 0.099 * np.cos(t) ** 1.15, 0.745 + 0.067 * np.sin(t)) for t in np.linspace(0, np.pi / 2, 16)]], 96, crease=40)
    for k in range(8):
        a = np.radians(22.5 + k * 45)
        with w.push(move(0.150 * np.cos(a), 0.034, 0.150 * np.sin(a)) @ rot_x(-90)):
            nut(w, 'black', 0.014, 0.012)
            w.extrude('black', circle(0.008, 14), 0.012, 0.020)
    for k in range(6):
        a = np.radians(k * 60)
        with w.push(move(0.1265 * np.cos(a), 0.732, 0.1265 * np.sin(a))):
            w.box(R, -0.012, -0.018, -0.012, 0.012, 0.016, 0.012, 0.004)
    # ribs up the pillar, as iron was cast to be proud of
    for k in range(12):
        with w.push(rot_y(k * 30)):
            w.box(R, -0.006, 0.10, 0.092, 0.006, 0.49, 0.101, 0.003)
    # the valve on top: five sides, so that only the brigade's key fits
    w.lathe(R, [(0.040, 0.806), (0.040, 0.822), (0.034, 0.828), (0.0, 0.828)], 30)
    with w.push(move(0, 0.826, 0) @ rot_x(-90)):
        nut(w, 'brass', 0.021, 0.036, 5)
    # two mouths with caps of brass, each on a chain, and the big one in front
    for s in (-1, 1):
        with w.push(move(0, 0.635, 0) @ rot_y(s * 90)):
            mouth(w, 0.050, 0.100, 0.200)
    with w.push(move(0, 0.630, 0)):
        mouth(w, 0.064, 0.100, 0.172)
    for s in (-1, 1):
        a, b = np.array([s * 0.176, 0.580, 0.0]), np.array([s * 0.085, 0.545, 0.085])
        t = np.linspace(0, 1, 400)[:, None]
        p = a + (b - a) * t - np.array([0, 1, 0]) * 0.34 * t * (1 - t) + np.array([0, 0, 1]) * 0.055 * np.sin(np.pi * t)
        run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
        n = int(run[-1] / 0.0102)
        for k in range(n):
            # every link lies along the chain and a quarter turn from the last
            at = np.array([np.interp((k + 0.5) / n * run[-1], run, p[:, c]) for c in range(3)])
            on = np.array([np.interp((k + 0.6) / n * run[-1], run, p[:, c]) for c in range(3)])
            d = unit(on - at)
            u = unit(np.cross(d, [0.3, 0.2, 1.0]))
            v = np.cross(d, u)
            u = u * np.cos(k * np.pi / 2 + 0.4) + v * np.sin(k * np.pi / 2 + 0.4)
            w.tube('chain', [at + d * 0.0073 * np.cos(q) + u * 0.0044 * np.sin(q) for q in np.linspace(0, 2 * np.pi, 14, endpoint=False)], 0.0015, 6, closed=True)
    # a plate with its number
    with w.push(move(0, 0.34, 0.100)):
        w.box('plate', -0.045, -0.060, -0.01, 0.045, 0.060, 0.006, 0.002)
        for x in (-0.037, 0.037):
            for y in (-0.052, 0.052):
                w.extrude('brass', circle(0.0035, 10, x, y), 0.006, 0.0078)


def mouth(w, r, z0, z1):
    """A short neck and its cap, along z."""
    with w.push(rot_x(90)):
        w.lathe(R, [(r + 0.016, z0 - 0.02), (r + 0.010, z0 + 0.004), (r + 0.006, z1 - 0.055), (r + 0.016, z1 - 0.050), (r + 0.016, z1 - 0.040)], 72)
        w.lathe('brass', [(r + 0.016, z1 - 0.040), (r + 0.018, z1 - 0.036), (r + 0.018, z1 - 0.010), (r + 0.012, z1), (r * 0.5, z1 + 0.007), (0.0, z1 + 0.008)], 72)
    for k in range(4):
        with w.push(rot_z(45 + 90 * k)):
            w.box('brass', r + 0.014, -0.008, z1 - 0.034, r + 0.029, 0.008, z1 - 0.012, 0.003)
    with w.push(move(0, 0, z1 + 0.006)):
        nut(w, 'brass', 0.016, 0.020, 5)


def age(s):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    y = s.P[:, 1]
    p = s.of('paint')
    a.enamel(s, p, 2, 0.30, 0.00012)
    # many coats, one over the other, and the old ones show
    s.high += p * (s.noise(0.003, 21, 3) - 0.5) * 0.0005
    coat = p * step(0.70, 0.73, s.noise(0.02, 22, 4))
    s.lay(coat, (0.42, 0.09, 0.03), 0.4)
    s.high -= coat * 0.00025
    b = s.of('brass')
    s.lay(b, np.array([0.42, 0.27, 0.09]) * (0.6 + 0.7 * s.noise(0.02, 23))[:, None], 0.30, 1.0)
    s.lay(b * np.clip(step(0.40, 0.95, s.noise(0.012, 24, 4)) + 0.7 * s.hollow, 0, 1) * 0.55, (0.05, 0.10, 0.075), 0.75, 0.0)
    s.lay(s.of('chain') + s.of('black'), (0.09, 0.08, 0.075), 0.5, 0.8)
    s.lay(s.of('plate'), '#e6e2d4', 0.35)
    def plate(d, w, h):
        d.rectangle((0, 0, w, h), '#e9e6da')
        d.rectangle((0, 0, w, 130), '#c3161c')
        write(d, '消火栓', w / 2, 16, 84, '#ffffff', weight=800, middle=True)
        write(d, '東7-04', w / 2, 160, 96, '#1a1a1c', 'bebas-neue', 400, middle=True)
        write(d, '水圧 低', w / 2, 290, 60, '#c3161c', weight=800, middle=True)
        write(d, '新月市消防', w / 2, 380, 40, '#1a1a1c', weight=700, middle=True)
    s.stamp(a.label(360, 480, plate), (0, 0.34, 0.106), (1, 0, 0), (0, 1, 0), 0.088, depth=0.004, rough=0.35)
    ring = np.exp(-((y - 0.20) / 0.028) ** 2) * p
    s.lay(step(0.3, 0.6, ring) * step(0.25, 0.4, s.noise(0.01, 25)), (0.62, 0.62, 0.60), 0.35)
    hole = a.chips(s, p, seed=26, much=0.62, size=0.010, thick=0.0006)
    rot = step(0.55, 0.66, 0.4 * step(0.16, 0.0, y) + 0.3 * s.hollow + 0.5 * s.noise(0.02, 27)) * (p + s.of('black'))
    a.rust(s, rot, 28)
    a.bleed(s, hole + rot + 0.4 * s.of('chain'), 0.08, 0.9)
    a.grime(s, 1.0)
    dog = step(0.24, 0.10, y + 0.05 * s.noise(0.04, 29)) * step(0.0, 0.08, s.P[:, 0])
    s.lay(dog * 0.35, (0.10, 0.085, 0.04), 0.35)
    a.dust(s, 0.3)
