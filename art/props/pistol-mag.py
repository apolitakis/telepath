"""The magazine of the pistol, where it sits in the grip. See pistol.md."""
import importlib.util
import os
import numpy as np
from kit import circle, move, rot_x

_spec = importlib.util.spec_from_file_location('pistol', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pistol.py'))
P = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(P)
EYES, BEVEL, NEAR, FAR = P.EYES, P.BEVEL, P.NEAR, P.FAR


def build(w):
    with w.push(move(0, 0.0, 0.0175) @ rot_x(-12)):
        w.box('gun', -0.0098, -0.078, -0.0165, 0.0098, 0.018, 0.0165, 0.0016)
        for s in (-1, 1):
            w.box('gun', min(s * 0.0094, s * 0.0106), -0.070, -0.0100, max(s * 0.0094, s * 0.0106), 0.004, -0.0070, 0.0004)
        for k in range(8):
            with w.push(move(0, -0.064 + k * 0.0098, 0.01655)):
                w.extrude('black', circle(0.0015, 12), 0, 0.0002)
        # a base to slap with a palm
        w.box('poly', -0.0150, -0.0885, -0.0225, 0.0150, -0.0785, 0.0225, 0.0022)
        w.box('accent', -0.0151, -0.0850, -0.0060, 0.0151, -0.0830, 0.0060, 0.0003)
        # the two rounds one can see
        for k, x in ((0, 0.0022), (1, -0.0022)):
            with w.push(move(x, 0.0205 - k * 0.0068, -0.0125)):
                w.extrude('brass', circle(0.0044, 18), 0.008, 0.0270, 0.0004)
                w.extrude('copper', circle(0.0040, 18), -0.0010, 0.008, 0.0024)


def age(s):
    P.metal(s, 61)
    s.lay(s.of('brass'), (0.62, 0.42, 0.14), 0.26, 1.0)
    s.lay(s.of('copper'), (0.55, 0.24, 0.13), 0.30, 1.0)
    P.lint(s)
