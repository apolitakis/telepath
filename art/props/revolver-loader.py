"""What holds five cartridges by their rims, until they are in the drum. Around the drum's middle, behind it. See revolver.md."""
import importlib.util
import os
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded

_spec = importlib.util.spec_from_file_location('firearms', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'firearms.py'))
G = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(G)
EYES = [((0.07, 0.06, 0.10), (0, 0, 0.035), 60)]
BEVEL = 0.0006
NEAR = 0.004
FAR = 0.3


def build(w):
    a = np.linspace(0, 2 * np.pi, 120, endpoint=False)
    lobes = 0.0195 + 0.0030 * np.cos(5 * (a - np.pi / 2))
    with w.push(move(0, 0, 0.0268)):
        w.extrude('poly', np.stack([lobes * np.cos(a), lobes * np.sin(a)], 1), 0, 0.0095, 0.0016)
        w.extrude('accent', circle(0.0125, 36), 0.0095, 0.0115, 0.0005)
        w.extrude('gun', circle(0.0098, 32), 0.0115, 0.0250, 0.0012)
        for k in range(20):
            t = k * np.pi / 10
            G.rod(w, 'gun', 0.0098 * np.cos(t), 0.0098 * np.sin(t), 0.0128, 0.0238, 0.0008, 6)
        w.extrude('bright', circle(0.0030, 20), 0.0250, 0.0256, 0.0002)


def age(s):
    G.paint(s, 151)
    G.lint(s)
