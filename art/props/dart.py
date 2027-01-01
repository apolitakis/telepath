"""A dart gun for animals and worse, 300 mm long: a pale ceramic frame like something from a clinic, a vial of gas under the barrel. Barrel along -z, origin where the palm closes. An invented one. See dart.md."""
import importlib.util
import os
import numpy as np
from kit import ball, bend, circle, move, rot_x, rot_y, rot_z, rounded

_spec = importlib.util.spec_from_file_location('firearms', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'firearms.py'))
G = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(G)
EYES = [((0.36, 0.14, 0.22), (0.0, 0.01, -0.07), 42), ((-0.36, 0.14, -0.20), (0.0, 0.01, -0.07), 42)]
BEVEL = 0.0009
NEAR = 0.005
FAR = 0.3
SCALE = {'lamp': 1.6}
GLOW = 5.0
BORE = 0.0620


def white(s, seed):
    """Glazed ceramic that gloves have yellowed, steel, and a fluid that glows a little."""
    import wear as a
    step = G.paint(s, seed)
    c = s.of('ceramic')
    s.lay(c, (0.50, 0.49, 0.455), 0.30)
    s.rough += (s.noise(0.010, seed + 1) - 0.5) * 0.14 * c
    s.lay(c * np.clip(s.hollow * 1.2, 0, 1) * 0.7, (0.17, 0.145, 0.10), 0.55)
    s.lay(c * np.clip(s.noise(0.024, seed + 2) - 0.52, 0, 1) * 0.8, (0.36, 0.33, 0.27), 0.42)
    a.scratches(s, c, 50, seed=seed + 3, long=0.014, depth=0.000004, color=np.array([0.26, 0.25, 0.23]), thin=0.2)
    worn = np.clip(s.edge * 1.5 * s.noise(0.009, seed + 4) - 0.55, 0, 1)
    s.lay(step(0.0, 0.2, worn) * c, (0.20, 0.19, 0.17), 0.5)
    G.light(s, 'fluid', (0.05, 0.75, 0.62), 0.9)
    return step


def build(w):
    ce, steel = 'ceramic', 'gun'
    # frame: one smooth piece from the hinge to the grip
    G.side(w, ce, [(-0.0440, 0.0360), (-0.0500, 0.0520), (-0.0420, 0.0720), (-0.0250, 0.0810), (0.0080, 0.0810), (0.0120, 0.0560), (0.0140, 0.0440), (0.0960, 0.0400), (0.1060, 0.0320), (0.1000, 0.0200), (0.0700, 0.0180), (0.0100, 0.0200), (-0.0300, 0.0240)], 0.0150, 0.0052, 1)
    hold = [(-0.0380, 0.0420), (-0.0480, 0.0260), (-0.0420, 0.0080), (-0.0410, -0.0060), (-0.0460, -0.0300), (-0.0540, -0.0560), (-0.0610, -0.0760), (-0.0560, -0.0840), (-0.0160, -0.0780), (-0.0090, -0.0700), (-0.0040, -0.0500), (0.0010, -0.0300), (0.0040, -0.0100), (0.0100, 0.0080), (0.0140, 0.0300)]
    G.side(w, ce, hold, 0.0140, 0.0052, 2)
    G.both(w, 'rubber', 0.0132, -0.0600, 0.0000, 0.0156, 0.0040, 0.0400, 0.0024)
    w.box(steel, -0.0140, -0.0860, 0.0180, 0.0140, -0.0790, 0.0560, 0.0024)
    # the hinge in front, and the face the barrel shuts against
    for s in (-1, 1):
        G.hexes(w, 'bright', s, 0.0150, 0.0320, -0.0920, 0.0066, 0.0016)
        G.pin(w, 'bright', s, 0.0150, 0.0300, 0.0040, 0.0026, 0.0008)
        G.both(w, steel, 0.0146, 0.0600, -0.0020, 0.0160, 0.0630, 0.0260, 0.0005)
    with w.push(move(0, BORE, -0.0095)):
        w.extrude('bright', circle(0.0130, 36), 0, 0.0030, 0.0006)
        w.extrude('black', circle(0.0020, 14), -0.0001, 0.0)
    # a lever on the left that opens it
    with w.push(move(-0.0150, 0.0500, 0.0100) @ rot_y(-90)):
        w.extrude('bright', circle(0.0060, 22), 0, 0.0030, 0.0006)
        w.box('accent', -0.0240, -0.0030, 0.0020, 0.0000, 0.0030, 0.0052, 0.0010)
    # gauge behind: a lamp that says ready
    with w.push(move(0, 0.0640, 0.0440) @ rot_x(24)):
        w.extrude(steel, circle(0.0084, 30), 0, 0.0040, 0.0008)
        w.extrude('black', circle(0.0066, 28), 0.0040, 0.0042)
    G.guard(w, ce, -0.0100, -0.0640, 0.0220)
    G.trigger(w, 'bright', 0.0240)
    # back sight
    for s in (-1, 1):
        w.box(steel, min(s * 0.0022, s * 0.0070), 0.0800, 0.0100, max(s * 0.0022, s * 0.0070), 0.0880, 0.0170, 0.0006)
    w.box(steel, -0.0070, 0.0796, 0.0100, 0.0070, 0.0820, 0.0170, 0.0005)


def age(s):
    from wear import step
    white(s, 601)
    y, z = s.P[:, 1], s.P[:, 2]
    r = s.of('rubber')
    d = np.hypot((y / 0.0036) % 1 - 0.5, (z / 0.0036) % 1 - 0.5)
    s.high += r * (np.abs(s.G[:, 0]) > 0.6) * step(0.34, 0.24, d) * 0.0005
    G.mark(s, 'HALCYON', (0.0150, 0.0715, 0.0120), 1, 0.030, color='#2a2c2e', wide=360)
    G.mark(s, 'LARGE ANIMALS ONLY', (-0.0150, 0.0300, -0.0500), -1, 0.050, color='#8c2a18')
    G.lint(s)
