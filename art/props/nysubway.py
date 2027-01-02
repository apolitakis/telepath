"""A New York subway entrance: green iron railings on three sides of a stair, two posts with green globes, and the black board for the station's name over the way in, which is toward +z. The ground can't be opened yet, so the stair is three steps drawn on the sidewalk that go dark. 2 x 3.4 m. Origin: middle of the stairwell, on the ground. See nysubway.md."""
import numpy as np
from kit import ball, circle, move, rot_x, rot_y, rounded

EYES = [((3.6, 2.9, 5.6), (0, 1.25, 0.2), 40), ((0.0, 1.7, 4.6), (0, 1.2, 0), 34)]
BEVEL = 0.003
NEAR = 0.05
GLOW = 3.0
FAR = 0.3
OFF = 0.004
SCALE = {'paint': 1.0, 'globe': 0.8, 'board': 0.5, 'step': 0.5, 'hole': 0.25, 'stone': 0.6, 'steel': 0.8}
GREEN = 'paint#1d6a43'
# Half the width, and where the railing ends at the back and at the way in. The board hangs at BOARD high: see signs.ts.
W, BACK, FRONT, BOARD = 0.98, -1.65, 1.55, 2.32


def post(w, x, z, high, r=0.03):
    w.tube(GREEN, [(x, 0.0, z), (x, high, z)], r, 10)
    ball(w, GREEN, r * 1.6, (x, high + r, z), 10)


def railing(w, a, b):
    """Rails and bars from a to b, on the ground plan."""
    a, b = np.array(a, float), np.array(b, float)
    long = np.linalg.norm(b - a)
    for y, r in ((0.13, 0.018), (0.93, 0.018), (1.06, 0.032)):
        w.tube(GREEN, [(a[0], y, a[1]), (b[0], y, b[1])], r, 8)
    n = int(long / 0.135)
    for k in range(1, n):
        p = a + (b - a) * k / n
        w.tube(GREEN, [(p[0], 0.13, p[1]), (p[0], 0.93, p[1])], 0.011, 6, caps=False)
    for k in range(0, 3):
        p = a + (b - a) * k / 2
        post(w, p[0], p[1], 1.12)


def build(w):
    # a granite curb around the stair, under the railing
    for x0, z0, x1, z1 in ((-W - 0.07, BACK - 0.07, -W + 0.07, FRONT), (W - 0.07, BACK - 0.07, W + 0.07, FRONT), (-W + 0.07, BACK - 0.07, W - 0.07, BACK + 0.07)):
        w.box('stone', x0, 0, z0, x1, 0.09, z1, 0.012)
    railing(w, (-W, BACK), (-W, FRONT))
    railing(w, (W, BACK), (W, FRONT))
    railing(w, (-W, BACK), (W, BACK))
    # the stair: a landing plate, three treads each darker than the one before, and black below
    inner = W - 0.07
    w.box('steel', -inner, 0, FRONT - 0.10, inner, 0.012, FRONT + 0.06, 0.003)
    for k in range(3):
        z1 = FRONT - 0.10 - k * 0.36
        w.box(f'step{k}', -inner, 0, z1 - 0.36, inner, 0.008, z1, 0.0)
        w.box(f'nose{k}', -inner, 0, z1 - 0.055, inner, 0.018, z1, 0.004)
    w.box('hole', -inner, 0, BACK + 0.07, inner, 0.006, FRONT - 1.18, 0.0)
    # handrails down both sides
    for x in (-inner + 0.1, inner - 0.1):
        w.tube('steel', [(x, 0.95, FRONT - 0.1), (x, 0.55, FRONT - 1.4), (x, 0.06, BACK + 0.35)], 0.022, 8)
        w.tube('steel', [(x, 0.0, FRONT - 0.1), (x, 0.95, FRONT - 0.1)], 0.02, 8)
    # two tall posts with the globes
    for x in (-W, W):
        with w.push(move(x, 0, FRONT + 0.04)):
            w.lathe(GREEN, [(0.085, 0.0), (0.085, 0.06), (0.062, 0.09), (0.048, 0.5), (0.062, 0.53), (0.048, 0.56), (0.036, 2.56), (0.055, 2.59), (0.036, 2.63), (0.07, 2.68), (0.055, 2.71)], 16)
            ball(w, 'globe', 0.165, (0, 2.86, 0), 20)
            w.lathe(GREEN, [(0.05, 3.015), (0.035, 3.04), (0.0, 3.07)], 12)
    # the board over the way in, thinner than its letters stand off it, in a frame
    z = FRONT + 0.04
    w.box('board', -0.9, BOARD - 0.15, z - 0.004, 0.9, BOARD + 0.15, z + 0.004)
    for y in (BOARD - 0.16, BOARD + 0.16):
        w.box(GREEN, -0.94, y - 0.014, z - 0.018, 0.94, y + 0.014, z + 0.018, 0.004)
    for x in (-0.92, 0.92):
        w.box(GREEN, x - 0.022, BOARD - 0.17, z - 0.018, x + 0.022, BOARD + 0.17, z + 0.018, 0.004)


def age(s):
    import wear as a
    from wear import step
    a.basics(s)
    y, x, z = s.P[:, 1], s.P[:, 0], s.P[:, 2]
    paint = s.of('paint')
    a.enamel(s, paint, 2, 0.28, 0.00008)
    s.lay(s.of('stone'), np.array([0.22, 0.21, 0.20], np.float32) * (0.6 + 0.8 * s.noise(0.008, 5))[:, None], 0.8, 0.0)
    s.lay(s.of('board') + s.of('hole'), '#040405', 0.9, 0.0)
    s.lay(s.of('board'), '#0a0b0c', 0.4)
    for k, (tread, nose) in enumerate(((0.105, 0.34), (0.045, 0.17), (0.014, 0.06))):
        m = s.of(f'step{k}')
        s.lay(m, np.array([tread] * 3, np.float32) * (0.7 + 0.6 * s.noise(0.02, 11 + k))[:, None], 0.75, 0.0)
        s.lay(s.of(f'nose{k}'), np.array([nose, nose, nose * 0.9], np.float32), 0.45, 0.5)
    glow = np.zeros((len(s.P), 3), np.float32)
    g = s.of('globe')
    s.lay(g, '#1f9a55', 0.12, 0.0)
    # brighter toward the top, where the light inside sits
    glow += (g * (0.2 + 0.5 * step(2.74, 2.95, y)))[:, None] * np.array([0.03, 0.75, 0.28], np.float32)
    hole = a.chips(s, paint, seed=311, much=0.5, size=0.012, thick=0.0002)
    rot = step(0.58, 0.70, step(0.4, 0.05, y) * 0.5 + s.noise(0.03, 313) * 0.6) * paint * step(0.5, 0.1, y)
    a.rust(s, rot, 314)
    a.bleed(s, hole + rot, 0.12, 0.6)
    a.grime(s, 0.7 * (1 - g))
    s.lay(step(0.25, 0.0, y) * s.noise(0.012, 318) * 0.5 * (1 - s.of('hole')), (0.03, 0.027, 0.024), 0.85, 0.0)
    a.dust(s, 0.35 * (1 - g - s.of('hole')))
    s.glow = glow
