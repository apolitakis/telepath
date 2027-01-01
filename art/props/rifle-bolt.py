"""The bolt of the rifle, shut, its handle down. It turns 62 degrees around (0, 0.064) and comes back 74 mm. See rifle.md."""
import importlib.util
import os
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded

_spec = importlib.util.spec_from_file_location('firearms', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'firearms.py'))
G = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(G)
EYES = [((0.18, 0.13, 0.10), (0.015, 0.06, -0.04), 50)]
BEVEL = 0.0007
NEAR = 0.005
FAR = 0.3
BORE = 0.0640


def build(w):
    G.rod(w, 'bright', 0, BORE, -0.1120, 0.0480, 0.0108, 40, 0.0006)
    # flutes wound around it
    for k in range(5):
        t = np.linspace(0, 1, 24)
        q = k * 2 * np.pi / 5 + t * 1.3
        w.tube('gun', np.stack([0.0104 * np.cos(q), BORE + 0.0104 * np.sin(q), -0.1050 + t * 0.0760], 1), 0.0013, 7)
    G.rod(w, 'gun', 0, BORE, 0.0480, 0.0700, 0.0135, 36, 0.0030)
    G.rod(w, 'accent', 0, BORE, 0.0700, 0.0712, 0.0042, 20, 0.0003)
    # handle: out to the right and down, a knob on it
    a = np.radians(-28)
    out = np.array([np.cos(a), np.sin(a), 0])
    p = [np.array([0, BORE, -0.0035]) + out * d + np.array([0, 0, b]) for d, b in ((0.0080, 0), (0.0240, 0.0010), (0.0400, 0.0060), (0.0500, 0.0100))]
    w.tube('bright', p, 0.0046, 16)
    from kit import ball
    c = np.array([0, BORE, -0.0035]) + out * 0.0580 + np.array([0, 0, 0.0130])
    ball(w, 'gun', 0.0110, tuple(c), 24, (1, 1, 1.15))


def age(s):
    import wear as a
    G.paint(s, 511)
    a.scratches(s, s.of('bright'), 60, seed=5, long=0.02, depth=0.000003, color=np.array([0.22, 0.22, 0.22]), thin=0.18)
    G.lint(s)
