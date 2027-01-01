"""The drum of the revolver, turned around its own middle: five chambers, flutes between them. See revolver.md."""
import importlib.util
import os
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded

_spec = importlib.util.spec_from_file_location('firearms', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'firearms.py'))
G = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(G)
EYES = [((0.10, 0.07, 0.13), (0, 0, 0), 60), ((0.10, 0.07, -0.13), (0, 0, 0), 60)]
BEVEL = 0.0006
NEAR = 0.004
FAR = 0.3
LONG, WIDE, CHAMBER = 0.0510, 0.0250, 0.0146


def outline(cut):
    """A circle with five grooves between the chambers."""
    a = np.linspace(0, 2 * np.pi, 160, endpoint=False)
    r = np.full(160, WIDE)
    for k in range(5):
        mid = np.pi / 2 + np.pi / 5 + k * 2 * np.pi / 5
        off = np.abs((a - mid + np.pi) % (2 * np.pi) - np.pi)
        r -= cut * np.clip(1 - (off / 0.21) ** 2, 0, 1)
    return np.stack([r * np.cos(a), r * np.sin(a)], 1)


def build(w):
    h = LONG / 2
    with w.push(move(0, 0, -h)):
        w.extrude('gun', outline(0.0042), 0.0008, 0.034, 0.0)
        w.extrude('gun', outline(0.0), 0.034, LONG, 0.0009)
        w.extrude('gun', outline(0.0042) * 0.985, 0, 0.0009, 0.0)
    for k in range(5):
        t = np.pi / 2 + k * 2 * np.pi / 5
        x, y = CHAMBER * np.cos(t), CHAMBER * np.sin(t)
        # the chambers are only seen at both ends
        for z, d in ((-h - 0.0001, -1), (h, 1)):
            G.rod(w, 'bright', x, y, z, z + 0.0002, 0.0078, 28)
            G.rod(w, 'black', x, y, z + (0.0002 if d > 0 else -0.0002), z + (0.0003 if d > 0 else 0.0), 0.0070, 28)
        # a notch for each, that the frame catches
        q = t + 0.10
        with w.push(rot_z(np.degrees(q)) @ move(WIDE, 0, 0.0165)):
            w.box('black', -0.0006, -0.0021, -0.0040, 0.0001, 0.0021, 0.0040)
            w.box('bright', -0.0006, -0.0034, -0.0046, -0.0001, -0.0021, 0.0046, 0.0001)
    # the star that lifts the cases, and the middle
    for k in range(5):
        with w.push(rot_z(k * 72 + 54)):
            w.box('bright', 0, -0.0018, h, 0.0112, 0.0018, h + 0.0009, 0.0003)
    G.rod(w, 'bright', 0, 0, h, h + 0.0016, 0.0052, 24, 0.0004)
    G.rod(w, 'bright', 0, 0, -h - 0.0030, -h, 0.0048, 24, 0.0004)


def age(s):
    from wear import step
    G.paint(s, 121)
    r = np.hypot(s.P[:, 0], s.P[:, 1])
    # a bright line worn all around by the catch, and burns in front
    s.lay(step(0.0015, 0.0006, np.abs(s.P[:, 2] - 0.0215)) * (r > 0.0245) * 0.7 * s.of('gun'), (0.30, 0.295, 0.29), 0.3, 1.0)
    s.lay(step(-0.020, -0.0255, s.P[:, 2]) * 0.6, (0.012, 0.011, 0.010), 0.72, 0.2)
    G.lint(s)
