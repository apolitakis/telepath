"""New York's litter basket of green wire mesh: a flared round basket with a heavy rim, and what people have put in it. 0.62 x 0.95 m. Origin: middle, on the ground. See nybin.md."""
import numpy as np
from kit import ball, circle, move, rot_x, rot_y, rot_z

EYES = [((1.2, 1.5, 1.6), (0, 0.45, 0), 36)]
BEVEL = 0.002
NEAR = 0.03
FAR = 0.5
OFF = 0.008
SCALE = {'paint': 1.0, 'paper': 0.8, 'cup': 0.8, 'black': 0.5}
G = 'paint#1e5b3c'


def radius(y):
    return 0.235 + 0.075 * (y / 0.9) ** 2


def ring(w, y, r, thick, mat=G, sides=28):
    w.tube(mat, [(r * np.sin(t), y, r * np.cos(t)) for t in np.linspace(0, 2 * np.pi, sides, endpoint=False)], thick, 6, closed=True)


def build(w):
    for y, t in ((0.022, 0.022), (0.10, 0.012), (0.62, 0.010), (0.84, 0.014), (0.92, 0.024)):
        ring(w, y, radius(y), t)
    # wires that cross each other, both ways round
    n = 26
    for k in range(n):
        for way in (1, -1):
            w.tube(G, [(radius(y) * np.sin(q), y, radius(y) * np.cos(q)) for y, q in ((y, 2 * np.pi * k / n + way * (y - 0.1) * 1.6) for y in np.linspace(0.10, 0.84, 6))], 0.0055, 4, caps=False)
    for k in range(n):
        q = 2 * np.pi * k / n
        w.tube(G, [(radius(y) * np.sin(q), y, radius(y) * np.cos(q)) for y in (0.02, 0.10)], 0.007, 4, caps=False)
        w.tube(G, [(radius(y) * np.sin(q), y, radius(y) * np.cos(q)) for y in (0.84, 0.92)], 0.007, 4, caps=False)
    w.lathe('black', [(0.0, 0.03), (0.22, 0.03)], 20)
    # the rubbish: crumpled paper, cups and a pizza box
    rng = np.random.default_rng(3)
    for k in range(26):
        q, d = rng.uniform(0, 2 * np.pi), np.sqrt(rng.uniform(0, 1)) * 0.18
        y = 0.38 + rng.uniform(0, 0.30)
        ball(w, f'paper{k % 4}', rng.uniform(0.04, 0.085), (d * np.sin(q), y, d * np.cos(q)), 7, (1, 0.6, rng.uniform(0.7, 1.2)))
    w.lathe('paper0', [(0.0, 0.05), (0.20, 0.05), (0.23, 0.40), (0.0, 0.46)], 14)
    for x, y, z, tilt in ((-0.08, 0.70, 0.07, 35), (0.10, 0.68, -0.06, -60)):
        with w.push(move(x, y, z) @ rot_z(tilt)):
            w.lathe('cup', [(0.0, 0.0), (0.030, 0.0), (0.042, 0.115), (0.046, 0.12), (0.0, 0.122)], 14)
    with w.push(move(0.02, 0.78, -0.02) @ rot_y(20) @ rot_z(28)):
        w.box('paper3', -0.17, -0.018, -0.16, 0.17, 0.018, 0.16, 0.004)


def age(s):
    import wear as a
    from wear import step
    a.basics(s)
    y = s.P[:, 1]
    p = s.of('paint')
    a.enamel(s, p, 2, 0.34)
    for name, color in (('paper0', (0.08, 0.075, 0.07)), ('paper1', (0.55, 0.55, 0.52)), ('paper2', (0.45, 0.05, 0.04)), ('paper3', (0.30, 0.19, 0.09)), ('cup', (0.62, 0.62, 0.60))):
        m = s.of(name)
        s.lay(m, np.array(color, np.float32) * (0.75 + 0.5 * s.noise(0.015, 9))[:, None], 0.75, 0.0)
    s.lay(s.of('black'), '#0c0c0c', 0.8, 0.0)
    hole = a.chips(s, p, seed=41, much=0.45, size=0.010, thick=0.0003)
    rot = step(0.57, 0.68, 0.4 * step(0.2, 0.0, y) + 0.5 * s.noise(0.02, 43)) * p
    a.rust(s, rot, 44)
    a.grime(s, 0.6)
    s.lay(step(0.3, 0.0, y) * s.noise(0.012, 45) * 0.6, (0.03, 0.027, 0.024), 0.85, 0.0)
