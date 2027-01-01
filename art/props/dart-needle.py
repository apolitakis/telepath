"""One dart, 64 mm long, along -z around its middle: a needle, a glass body, a tuft of orange. See dart.md."""
import importlib.util
import os
import numpy as np
from kit import ball, bend, circle, move, rot_x, rot_y, rot_z, rounded

_spec = importlib.util.spec_from_file_location('firearms', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'firearms.py'))
G = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(G)
EYES = [((0.08, 0.05, 0.07), (0, 0, 0), 60)]
BEVEL = 0.0004
NEAR = 0.003
FAR = 0.3

_spec2 = importlib.util.spec_from_file_location('dart', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'dart.py'))
D = importlib.util.module_from_spec(_spec2)
_spec2.loader.exec_module(D)


def build(w):
    w.tube('bright', [(0, 0, -0.0480), (0, 0, -0.0240)], 0.0009, 10, taper=[0.25, 1.0])
    with w.push(move(0, 0, -0.0250) @ rot_x(90)):
        w.lathe('bright', [(0.0009, 0), (0.0030, 0.0030), (0.0056, 0.0060), (0.0056, 0.0090)], 24)
    G.rod(w, 'fluid', 0, 0, -0.0165, 0.0060, 0.0052, 26, 0.0003)
    G.rod(w, 'gun', 0, 0, 0.0050, 0.0110, 0.0057, 26, 0.0006)
    # the tuft: two rows of bent strips
    for row, n in ((0, 16), (1, 11)):
        for k in range(n):
            q = k * 2 * np.pi / n + row * 0.2
            r0, r1 = 0.0042 - row * 0.0015, 0.0098 - row * 0.0040
            p = [(r0 * np.cos(q), r0 * np.sin(q), 0.0105), ((r0 + 0.0012) * np.cos(q + 0.05), (r0 + 0.0012) * np.sin(q + 0.05), 0.0190), (r1 * np.cos(q + 0.16), r1 * np.sin(q + 0.16), 0.0300)]
            w.tube('tuft', p, 0.0011, 6, taper=[0.8, 1.0, 0.5])


def age(s):
    D.white(s, 621)
    t = s.of('tuft')
    s.lay(t, (0.75, 0.16, 0.02), 0.75)
    s.lay(t * (s.noise(0.0016, 4) - 0.3), (0.95, 0.34, 0.06), 0.8)
    s.glow += t[:, None] * np.array([0.9, 0.2, 0.02], np.float32) * 0.05
