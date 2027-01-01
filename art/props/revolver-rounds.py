"""Five heavy cartridges the way they sit in the drum of the revolver, around its middle, rims toward the back. See revolver.md."""
import importlib.util
import os
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded

_spec = importlib.util.spec_from_file_location('firearms', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'firearms.py'))
G = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(G)
EYES = [((0.08, 0.05, -0.10), (0, 0, 0), 60)]
BEVEL = 0.0004
NEAR = 0.003
FAR = 0.3


def build(w):
    for k in range(5):
        t = np.pi / 2 + k * 2 * np.pi / 5
        G.round_(w, 0.0146 * np.cos(t), 0.0146 * np.sin(t), 0.0266, 0.0064, 0.0320, 0.0125)


def age(s):
    import wear as a
    G.paint(s, 141)
    s.lay(s.of('brass') * np.clip(s.noise(0.006, 3) - 0.45, 0, 1), (0.30, 0.16, 0.06), 0.45, 0.9)
    a.scratches(s, s.of('brass'), 50, seed=5, long=0.008, depth=0.000003, color=np.array([0.75, 0.55, 0.24]), thin=0.15)
    G.lint(s)
