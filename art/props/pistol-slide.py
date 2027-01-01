"""The slide of the pistol, where it rests when it's shut. See pistol.md."""
import importlib.util
import os
import numpy as np
from kit import circle, move, rot_x, rot_y

_spec = importlib.util.spec_from_file_location('pistol', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pistol.py'))
P = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(P)
EYES, BEVEL, NEAR, FAR = P.EYES, P.BEVEL, P.NEAR, P.FAR
SCALE = {'lamp': 1.6}
GLOW = 5.0
BORE, BACK, FRONT = P.BORE, P.BACK, P.FRONT


def build(w):
    steel = 'gun'
    # Walls, and a roof that is open over the barrel on the right. Sections along z, with cut corners above.
    wall = [(0.0128, 0.0385), (0.0134, 0.0410), (0.0134, 0.0570), (0.0098, 0.0640), (0.0060, 0.0640), (0.0060, 0.0600), (0.0092, 0.0560), (0.0094, 0.0385)]
    left = [(-x, y) for x, y in reversed(wall)]
    with w.push(move(0, 0, FRONT)):
        w.extrude(steel, np.array(left, float), 0, BACK - FRONT, 0.0006)
        # front of the port, and behind it
        w.extrude(steel, np.array(wall, float), 0, 0.094, 0.0006)
        w.extrude(steel, np.array(wall, float), 0.128, BACK - FRONT, 0.0006)
        w.extrude(steel, np.array([(0.0128, 0.0385), (0.0134, 0.0410), (0.0134, 0.0470), (0.0094, 0.0470), (0.0094, 0.0385)], float), 0.092, 0.130, 0.0004)
        # roof: a flat rib with fine lines against glare
        w.box(steel, -0.0062, 0.0600, 0.0, 0.0062, 0.0650, 0.094, 0.0005)
        w.box(steel, -0.0062, 0.0600, 0.128, 0.0062, 0.0650, BACK - FRONT, 0.0005)
        for k in range(5):
            x = -0.0040 + k * 0.0020
            w.box(steel, x - 0.0004, 0.0650, 0.014, x + 0.0004, 0.0654, 0.090)
            w.box(steel, x - 0.0004, 0.0650, 0.130, x + 0.0004, 0.0654, 0.166)
        # nose: a ring round the barrel and the spring under it
        for x0, y0, x1, y1 in ((-0.0098, 0.0385, 0.0098, 0.0392), (-0.0098, 0.0592, 0.0098, 0.0605)):
            w.box(steel, x0, y0, 0.0, x1, y1, 0.010, 0.0003)
        for s in (-1, 1):
            w.box(steel, min(s * 0.0076, s * 0.0098), 0.0385, 0.0, max(s * 0.0076, s * 0.0098), 0.0605, 0.010, 0.0003)
        # back plate
        w.box(steel, -0.0122, 0.0395, BACK - FRONT - 0.004, 0.0122, 0.0630, BACK - FRONT, 0.0010)
        # the extractor
        w.box('bright', 0.0132, 0.0490, 0.124, 0.0140, 0.0525, 0.146, 0.0004)
    # grooves to pull it by, leaning, at the back and a few in front
    for s in (-1, 1):
        for z, n in ((0.012, 8), (-0.124, 5)):
            for k in range(n):
                with w.push(move(s * 0.01335, 0.0505, z + k * 0.0042) @ rot_x(14)):
                    w.box(steel, -0.0007, -0.0085, -0.0011, 0.0007, 0.0065, 0.0011, 0.0005)
    # sights, and a dot of light in each
    w.box(steel, -0.0018, 0.0648, FRONT + 0.006, 0.0018, 0.0705, FRONT + 0.013, 0.0005)
    with w.push(move(0, 0.0684, FRONT + 0.0130)):
        w.extrude('sight', circle(0.0011, 14), 0, 0.0004)
    for s in (-1, 1):
        w.box(steel, min(s * 0.0022, s * 0.0078), 0.0648, BACK - 0.013, max(s * 0.0022, s * 0.0078), 0.0708, BACK - 0.005, 0.0006)
        with w.push(move(s * 0.0048, 0.0684, BACK - 0.005)):
            w.extrude('sight', circle(0.0010, 14), 0, 0.0004)
    w.box(steel, -0.0078, 0.0648, BACK - 0.013, 0.0078, 0.0668, BACK - 0.005, 0.0005)
    # the strip that counts: a dark window in the back plate. The game lights it.
    w.box('black', -0.0095, 0.0425, BACK - 0.0002, 0.0095, 0.0475, BACK + 0.0003)


def age(s):
    import wear as a
    from type import write
    step = P.metal(s, 31)
    z = s.P[:, 2]
    s.lay(s.of('sight'), (0.35, 0.9, 0.55), 0.3)
    s.glow = np.zeros((len(s.P), 3), np.float32) if s.glow is None else s.glow
    s.glow += s.of('sight')[:, None] * np.array([0.25, 1.0, 0.5], np.float32) * 0.8
    s.stamp(a.label(700, 90, lambda d, w, h: write(d, 'MUNICIPAL PROPERTY', w / 2, 6, 56, '#8a8984', middle=True)), (-0.0134, 0.0490, -0.060), (0, 0, 1), (0, 1, 0), 0.056, depth=0.003, rough=0.42)
    s.stamp(a.label(420, 80, lambda d, w, h: write(d, 'K9  004417', w / 2, 6, 54, '#8a8984', middle=True)), (0.0134, 0.0490, -0.084), (0, 0, -1), (0, 1, 0), 0.036, depth=0.003, rough=0.42)
    # soot from the muzzle and around the port
    s.lay(step(-0.112, -0.137, z) * 0.7, (0.011, 0.010, 0.009), 0.72, 0.2)
    s.lay(s.near((0.012, 0.060, -0.024), 0.020) * 0.55 * s.noise(0.006, 9), (0.011, 0.010, 0.009), 0.62)
    P.lint(s)
