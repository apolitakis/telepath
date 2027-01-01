"""The pump of the shotgun, forward, with the bars and the bolt it moves. It comes back 84 mm. See shotgun.md."""
import importlib.util
import os
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded

_spec = importlib.util.spec_from_file_location('firearms', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'firearms.py'))
G = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(G)
EYES = [((0.28, 0.10, -0.10), (0, 0.045, -0.26), 50)]
BEVEL = 0.0009
NEAR = 0.006
FAR = 0.3
TUBE = 0.0400


def build(w):
    # a sleeve with flats and deep ribs, hollow for the tube
    a = np.linspace(0, 2 * np.pi, 48, endpoint=False)

    def ring(r, flat):
        x, y = r * np.cos(a), r * np.sin(a)
        return np.stack([np.clip(x, -flat, flat), np.minimum(y, 0.0150)], 1)
    for z0, z1, r, flat in ((-0.3950, -0.3860, 0.0212, 0.0200), (-0.3860, -0.2720, 0.0196, 0.0184), (-0.2720, -0.2600, 0.0216, 0.0204)):
        with w.push(move(0, TUBE, z0)):
            w.extrude('poly', ring(r, flat), 0, z1 - z0, 0.0016)
    for k in range(9):
        with w.push(move(0, TUBE, -0.3820 + k * 0.0122)):
            w.extrude('rubber', ring(0.0216, 0.0206), 0, 0.0066, 0.0016)
    G.rod(w, 'black', 0, TUBE, -0.3954, -0.3950, 0.0140, 32)
    # two bars back into the gun, and the bolt
    for s in (-1, 1):
        w.box('bright', min(s * 0.0138, s * 0.0158), TUBE - 0.0040, -0.2620, max(s * 0.0138, s * 0.0158), TUBE + 0.0040, -0.1380, 0.0005)
    w.box('bright', 0.0120, 0.0575, -0.1170, 0.0188, 0.0745, -0.0450, 0.0008)
    w.box('gun', 0.0150, 0.0640, -0.1120, 0.0192, 0.0668, -0.0900, 0.0004)
    for k in range(4):
        w.box('black', 0.0188, 0.0590, -0.0640 + k * 0.0040, 0.01885, 0.0730, -0.0624 + k * 0.0040)


def age(s):
    G.paint(s, 311)
    s.high += (s.noise(0.0008, 5, 2) - 0.5) * 0.00006 * s.of('rubber')
    G.lint(s)
