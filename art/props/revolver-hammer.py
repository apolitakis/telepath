"""The hammer of the revolver, down. It turns around (0, 0.046, 0.016). See revolver.md."""
import importlib.util
import os
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded

_spec = importlib.util.spec_from_file_location('firearms', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'firearms.py'))
G = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(G)
EYES = [((0.11, 0.09, 0.10), (0, 0.065, 0.014), 60)]
BEVEL = 0.0006
NEAR = 0.004
FAR = 0.4


def build(w):
    G.side(w, 'bright', [(-0.0100, 0.0420), (-0.0210, 0.0440), (-0.0230, 0.0560), (-0.0200, 0.0680), (-0.0240, 0.0780), (-0.0360, 0.0840), (-0.0380, 0.0880), (-0.0330, 0.0900), (-0.0200, 0.0870), (-0.0110, 0.0790), (-0.0060, 0.0720), (-0.0060, 0.0600)], 0.0040, 0.0010, 1)
    for k in range(6):
        with w.push(move(0, 0.0893 - k * 0.0006, 0.0325 - k * 0.0020) @ rot_x(18)):
            w.box('gun', -0.0052, -0.0016, -0.0006, 0.0052, 0.0010, 0.0006, 0.0003)


def age(s):
    G.paint(s, 161)
    G.lint(s)
