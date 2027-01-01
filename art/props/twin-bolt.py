"""The bolt of the machine pistol with its knob on top, forward. It moves back 52 mm. See twin.md."""
import importlib.util
import os
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded

_spec = importlib.util.spec_from_file_location('firearms', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'firearms.py'))
G = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(G)
EYES = [((0.14, 0.14, 0.10), (0, 0.065, -0.05), 60)]
BEVEL = 0.0006
NEAR = 0.004
FAR = 0.4


def build(w):
    w.box('bright', 0.0100, 0.0565, -0.0520, 0.0174, 0.0685, 0.0000, 0.0006)
    w.box('gun', 0.0120, 0.0600, -0.0440, 0.0178, 0.0630, -0.0200, 0.0004)
    G.rod(w, 'gun', 0, 0.0600, -0.0960, -0.0940, 0.0030, 12)
    w.box('gun', -0.0036, 0.0760, -0.0980, 0.0036, 0.0810, -0.0820, 0.0006)
    with w.push(move(0, 0.0800, -0.0900) @ rot_x(-90)):
        w.extrude('gun', circle(0.0078, 30), 0, 0.0100, 0.0014)
        for k in range(18):
            a = k * np.pi / 9
            w.extrude('gun', circle(0.0007, 6, 0.0078 * np.cos(a), 0.0078 * np.sin(a)), 0.0016, 0.0084)


def age(s):
    G.paint(s, 211, steel=(0.022, 0.0225, 0.025))
    G.lint(s)
