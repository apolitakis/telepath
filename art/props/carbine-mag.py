"""The magazine of the carbine, in place: twenty-four, bent a little, with a window. See carbine.md."""
import importlib.util
import os
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded

_spec = importlib.util.spec_from_file_location('firearms', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'firearms.py'))
G = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(G)
EYES = [((0.20, 0.02, 0.10), (0, -0.05, -0.11), 50)]
BEVEL = 0.0008
NEAR = 0.005
FAR = 0.3


def build(w):
    # leans forward more and more on the way down
    n = 9
    for k in range(n):
        t = k / (n - 1)
        y, z, lean = 0.0420 - t * 0.1350, -0.1070 - t * t * 0.0230, -t * 13
        with w.push(move(0, y, z) @ rot_x(-lean)):
            w.box('poly', -0.0108, -0.0095, -0.0260, 0.0108, 0.0095, 0.0260, 0.0016)
            if k > 2:
                for s in (-1, 1):
                    w.box('poly', min(s * 0.0104, s * 0.0118), -0.0060, -0.0230, max(s * 0.0104, s * 0.0118), 0.0010, 0.0100, 0.0006)
                    w.box('black', min(s * 0.0105, s * 0.0110), -0.0094, 0.0140, max(s * 0.0105, s * 0.0110), 0.0094, 0.0200)
                    w.box('brass', min(s * 0.0106, s * 0.0112), -0.0050, 0.0148, max(s * 0.0106, s * 0.0112), 0.0040, 0.0192, 0.0003)
    with w.push(move(0, -0.1010, -0.1330) @ rot_x(13)):
        w.box('poly', -0.0136, -0.0080, -0.0300, 0.0136, 0.0040, 0.0300, 0.0026)
        w.box('accent', -0.0137, -0.0040, -0.0060, 0.0137, -0.0016, 0.0060, 0.0003)
    for k, x in ((0, 0.0026), (1, -0.0026)):
        with w.push(move(x, 0.0545 - k * 0.0075, 0)):
            G.round_(w, 0, 0, -0.0870, 0.0042, 0.0280, 0.0110)


def age(s):
    G.paint(s, 411)
    G.lint(s)
