"""The arm the drum of the revolver swings out on, with the rod that empties it. Where it is when it's shut. See revolver.md."""
import importlib.util
import os
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded

_spec = importlib.util.spec_from_file_location('firearms', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'firearms.py'))
G = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(G)
EYES = [((-0.14, 0.05, 0.13), (0, 0.04, -0.08), 60)]
BEVEL = 0.0006
NEAR = 0.004
FAR = 0.3
AXIS, FRONT = 0.0485, -0.0700


def build(w):
    steel = 'gun'
    # hinge below, a curved arm up to the middle of the drum
    G.rod(w, steel, -0.0040, 0.0265, -0.0935, -0.0715, 0.0048, 24, 0.0006)
    G.side(w, steel, [(0.0722, 0.0270), (0.0722, 0.0520), (0.0790, 0.0520), (0.0800, 0.0270)], 0.0058, 0.0016, 1)
    G.rod(w, 'bright', 0, AXIS, FRONT - 0.0040, FRONT + 0.0400, 0.0042, 24, 0.0003)
    # the rod, its knurled end
    G.rod(w, 'bright', 0, AXIS, -0.1500, FRONT, 0.0024, 18, 0.0003)
    G.rod(w, steel, 0, AXIS, -0.1500, -0.1340, 0.0042, 20, 0.0005)
    for k in range(14):
        a = k * 2 * np.pi / 14
        G.rod(w, steel, 0.0042 * np.cos(a), AXIS + 0.0042 * np.sin(a), -0.1485, -0.1355, 0.0005, 5)


def age(s):
    G.paint(s, 131)
    G.lint(s)
