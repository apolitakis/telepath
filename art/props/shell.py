"""One shell for the shotgun, 62 mm long, along -z around its middle. See shotgun.md."""
import importlib.util
import os
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded

_spec = importlib.util.spec_from_file_location('firearms', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'firearms.py'))
G = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(G)
EYES = [((0.08, 0.05, 0.08), (0, 0, 0), 60)]
BEVEL = 0.0005
NEAR = 0.004
FAR = 0.3


def build(w):
    G.rod(w, 'hull', 0, 0, -0.0300, 0.0190, 0.0102, 36, 0.0014)
    G.rod(w, 'brass', 0, 0, 0.0170, 0.0310, 0.0106, 36, 0.0004)
    G.rod(w, 'brass', 0, 0, 0.0296, 0.0312, 0.0117, 36, 0.0004)
    G.rod(w, 'bright', 0, 0, 0.0312, 0.0313, 0.0036, 20)
    # folded shut like a star
    for k in range(6):
        with w.push(move(0, 0, -0.0302) @ rot_z(k * 60)):
            w.box('hull', 0.0006, -0.0005, -0.0003, 0.0080, 0.0005, 0.0003, 0.0002)


def age(s):
    G.paint(s, 321)
    hull = s.of('hull')
    t = np.arctan2(s.P[:, 1], s.P[:, 0])
    s.high += hull * np.sin(t * 34) * 0.00005 * (np.abs(s.G[:, 2]) < 0.5)
    G.lint(s)
