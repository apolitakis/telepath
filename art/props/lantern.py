"""A red paper lantern, as it hangs before every cheap bar. 0.34 x 0.72 m. Origin: the hook it hangs from. See lantern.md."""
import numpy as np
from kit import ball, circle, move, rot_x

EYES = [((0.5, -0.25, 1.1), (0, -0.40, 0), 40), ((0.15, -0.72, 0.55), (0, -0.48, 0), 46)]
BEVEL = 0.001
NEAR = 0.02
FAR = 0.3
GLOW = 2.2
SCALE = {'paper': 1.4, 'black': 0.6, 'cord': 0.6}
TOP, LOW, R = -0.14, -0.66, 0.17
RIBS = 19


def skin(t):
    """Half the paper from top to bottom: a barrel with a wire every 27 mm, and paper that sinks between them."""
    full = 0.105 + (R - 0.105) * np.sin(np.pi * np.clip(t, 0, 1)) ** 0.62
    return full - 0.0045 * np.abs(np.sin(np.pi * RIBS * t)) ** 0.8


def build(w):
    t = np.linspace(0, 1, RIBS * 6 + 1)
    w.lathe('paper', [(skin(1 - q), LOW + q * (TOP - LOW)) for q in t], 64, crease=80)
    for y0, y1 in ((TOP - 0.004, TOP + 0.030), (LOW - 0.030, LOW + 0.004)):
        w.lathe('black', [(0.098, y0), (0.109, y0), (0.111, y0 + 0.003), (0.111, y1 - 0.003), (0.109, y1), (0.098, y1), (0.098, y0)], 48)
    # a bow of wire to hang from, a bulb holder inside, a tassel nobody has combed
    a = np.linspace(0, np.pi, 15)
    w.tube('black', [(0.104 * np.cos(q), TOP + 0.02 + 0.085 * np.sin(q), 0) for q in a], 0.0028, 8)
    w.tube('black', [(0, TOP + 0.105, 0), (0, -0.012, 0.0), (0.008, -0.002, 0), (0, 0.004, 0)], 0.0022, 7)
    w.tube('cord#1a1a1c', [(0.02, 0.0, 0), (0.03, -0.06, 0.01), (0.02, TOP + 0.02, 0.0), (0, TOP - 0.03, 0)], 0.0032, 7)
    w.lathe('bulb', [(0.0, TOP - 0.20), (0.022, TOP - 0.185), (0.030, TOP - 0.155), (0.022, TOP - 0.115), (0.014, TOP - 0.09)], 20)
    rng = np.random.default_rng(2)
    w.tube('cord#a81a14', [(0, LOW - 0.02, 0), (0, LOW - 0.07, 0)], 0.003, 7)
    ball(w, 'cord#a81a14', 0.011, (0, LOW - 0.075, 0), 12)
    for _ in range(46):
        q, r = rng.uniform(0, 6.28), rng.uniform(0.002, 0.010)
        e = rng.uniform(1.0, 1.9)
        w.tube('cord#a81a14', [(r * np.cos(q), LOW - 0.08, r * np.sin(q)), (r * e * np.cos(q), LOW - 0.115, r * e * np.sin(q)), (r * e * 1.1 * np.cos(q), LOW - 0.15 - rng.uniform(0, 0.012), r * e * 1.1 * np.sin(q))], 0.0009, 4)


def age(s):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    x, y, z = s.P.T
    p = s.of('paper')
    s.lay(p, '#b3160f', 0.62)
    s.lay(p * step(0.45, 0.75, s.noise(0.004, 3, 4, stretch=(1, 3, 1))) * 0.25, (0.55, 0.16, 0.10), 0.7)
    def words(d, w, h):
        for k, c in enumerate('らーめん'):
            for o in (0.25, 0.75):
                write(d, c, w * o, 22 + k * 205, 190, '#16100e', 'reggae-one', 400, middle=True)
    words_ = a.label(1360, 860, words)
    turned = np.eye(4)
    s.wrap(words_, turned, LOW + 0.045, TOP - 0.045, p, turn=90, rough=0.5)
    t = (TOP - y) / (TOP - LOW)
    rib = np.abs(np.sin(np.pi * RIBS * t)) < 0.16
    s.lay(s.of('cord'), a.tints(s), 0.8)
    s.lay(s.of('bulb'), (0.9, 0.8, 0.6), 0.2)
    # a patch over a tear, soot and fat at the top, where the heat goes
    s.stamp(a.label(200, 150, lambda d, w, h: d.rounded_rectangle((8, 8, w - 8, h - 8), 10, '#c9553f')), (0.11, -0.52, 0.115), (0.72, 0, -0.69), (0, 1, 0), 0.055, depth=0.03, rough=0.5)
    s.lay(p * step(0.30, 0.0, t) * 0.55 * (0.4 + 0.8 * s.noise(0.05, 5)), (0.05, 0.018, 0.010), 0.5)
    s.lay(p * step(0.60, 0.80, s.noise(0.03, 6, 4, stretch=(1, 2.5, 1))) * 0.35, (0.13, 0.03, 0.012), 0.5)
    a.grime(s, 0.5)
    # light from inside: strongest beside the bulb, wires as thin shadows, ink holds it back
    heart = np.exp(-((y - (TOP - 0.19)) / 0.19) ** 2)
    through = s.color * np.array([1.9, 1.25, 1.0]) * (0.20 + 0.95 * heart)[:, None] * np.where(rib, 0.45, 1.0)[:, None]
    s.glow = (p[:, None] * through + s.of('bulb')[:, None] * np.array([1.0, 0.75, 0.42])).astype(np.float32)
