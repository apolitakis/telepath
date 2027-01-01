"""The charging handle of the carbine, on its left side, forward. It comes back 62 mm. See carbine.md."""
import importlib.util
import os
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded

_spec = importlib.util.spec_from_file_location('firearms', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'firearms.py'))
G = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(G)
EYES = [((-0.16, 0.14, 0.02), (-0.02, 0.078, -0.12), 60)]
BEVEL = 0.0006
NEAR = 0.004
FAR = 0.4


def build(w):
    w.box('bright', -0.0200, 0.0745, -0.1330, -0.0174, 0.0815, -0.1130, 0.0006)
    with w.push(move(-0.0196, 0.0780, -0.1240) @ rot_y(-78)):
        w.extrude('gun', circle(0.0038, 20), 0, 0.0120, 0.0004)
        w.extrude('poly', rounded(0.0130, 0.0110, 0.0040, 4), 0.0110, 0.0290, 0.0016)
        for k in range(4):
            w.box('poly', -0.0068, -0.0050, 0.0140 + k * 0.0034, 0.0068, 0.0050, 0.0156 + k * 0.0034, 0.0005)


def age(s):
    G.paint(s, 421)
    G.lint(s)
