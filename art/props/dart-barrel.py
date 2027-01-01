"""The barrel of the dart gun with its vial of gas, shut. It drops 48 degrees around (0, 0.032, -0.092). See dart.md."""
import importlib.util
import os
import numpy as np
from kit import ball, bend, circle, move, rot_x, rot_y, rot_z, rounded

_spec = importlib.util.spec_from_file_location('firearms', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'firearms.py'))
G = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(G)
EYES = [((0.30, 0.12, 0.05), (0, 0.06, -0.11), 50)]
BEVEL = 0.0008
NEAR = 0.005
FAR = 0.3
BORE, END = 0.0620, -0.2450

_spec2 = importlib.util.spec_from_file_location('dart', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'dart.py'))
D = importlib.util.module_from_spec(_spec2)
_spec2.loader.exec_module(D)


def build(w):
    ce, steel = 'ceramic', 'gun'
    G.rod(w, 'bright', 0, BORE, END, -0.0100, 0.0092, 40, 0.0006)
    G.rod(w, 'black', 0, BORE, END - 0.0003, END, 0.0066, 30)
    G.rod(w, 'black', 0, BORE, -0.0100, -0.0097, 0.0070, 30)
    # a jacket round the back half, with long windows
    with w.push(move(0, BORE, -0.1500)):
        w.extrude(ce, rounded(0.0290, 0.0330, 0.0110, 7), 0, 0.1390, 0.0030)
    for s in (-1, 1):
        for k in range(4):
            w.box('black', min(s * 0.0143, s * 0.01455), BORE + 0.0010, -0.1400 + k * 0.0300, max(s * 0.0143, s * 0.01455), BORE + 0.0060, -0.1180 + k * 0.0300)
    G.rod(w, steel, 0, BORE, END, END + 0.0300, 0.0120, 36, 0.0014)
    for k in range(4):
        G.rod(w, 'rubber', 0, BORE, END + 0.0045 + k * 0.0062, END + 0.0075 + k * 0.0062, 0.0126, 36, 0.0008)
    # lug of the hinge
    G.side(w, steel, [(0.0800, 0.0240), (0.0800, 0.0500), (0.1060, 0.0500), (0.1060, 0.0260), (0.0960, 0.0220)], 0.0088, 0.0016, 1)
    # the vial: glass with something in it, between two caps
    G.rod(w, steel, 0, 0.0380, -0.1260, -0.1120, 0.0100, 32, 0.0010)
    G.rod(w, 'fluid', 0, 0.0380, -0.1960, -0.1250, 0.0086, 32, 0.0004)
    for k in range(3):
        q = np.radians(210 + k * 60)
        G.rod(w, steel, 0.0102 * np.cos(q), 0.0380 + 0.0102 * np.sin(q), -0.2000, -0.1200, 0.0013, 8)
    G.rod(w, steel, 0, 0.0380, -0.2060, -0.1950, 0.0112, 32, 0.0026)
    w.box(steel, -0.0040, 0.0440, -0.2040, 0.0040, 0.0540, -0.1970, 0.0008)
    # front sight
    G.side(w, steel, [(0.2200, 0.0730), (0.2360, 0.0820), (0.2410, 0.0820), (0.2420, 0.0730)], 0.0016, 0.0004)
    G.rod(w, 'fluid', 0, 0.0802, -0.2358, -0.2354, 0.0014, 14)


def age(s):
    D.white(s, 611)
    G.mark(s, '11 MM', (0.0145, BORE - 0.0060, -0.0460), 1, 0.022, color='#2a2c2e', wide=260)
    G.soot(s, -0.236, END, 0.3)
    G.lint(s)
