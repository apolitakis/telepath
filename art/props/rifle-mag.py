"""The magazine of the rifle, in place: five, short and wide. See rifle.md."""
import importlib.util
import os
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded

_spec = importlib.util.spec_from_file_location('firearms', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'firearms.py'))
G = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(G)
EYES = [((0.20, 0.06, 0.06), (0, 0.00, -0.11), 50)]
BEVEL = 0.0008
NEAR = 0.005
FAR = 0.3


def build(w):
    w.box('gun', -0.0130, -0.0300, -0.1460, 0.0130, 0.0400, -0.0760, 0.0022)
    for s in (-1, 1):
        for z in (-0.1300, -0.0920):
            G.both(w, 'gun', 0.0126, -0.0240, z - 0.0026, 0.0142, 0.0000, z + 0.0026, 0.0007)
    w.box('poly', -0.0165, -0.0400, -0.1500, 0.0165, -0.0270, -0.0720, 0.0034)
    w.box('accent', -0.0166, -0.0350, -0.1160, 0.0166, -0.0325, -0.1040, 0.0003)
    G.round_(w, 0.0022, 0.0445, -0.0800, 0.0058, 0.0420, 0.0190)


def age(s):
    G.paint(s, 521)
    G.lint(s)
