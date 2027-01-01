"""A marksman's rifle, 1080 mm long: a skeleton of aluminium, a heavy fluted barrel, a telescope, two folded legs. Barrel along -z, origin where the palm closes. An invented one. See rifle.md."""
import importlib.util
import os
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded

_spec = importlib.util.spec_from_file_location('firearms', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'firearms.py'))
G = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(G)
EYES = [((0.95, 0.34, 0.30), (0.0, 0.03, -0.20), 38), ((-0.95, 0.32, -0.60), (0.0, 0.03, -0.20), 38)]
BEVEL = 0.0010
NEAR = 0.008
FAR = 0.3
BORE, END, SCOPE = 0.0640, -0.7900, 0.1260


def build(w):
    al, steel, poly = 'alu', 'gun', 'poly'
    # receiver: a round bar with a flat belly, cut open on the right where the bolt goes
    G.rod(w, steel, 0, BORE, -0.1900, -0.1100, 0.0180, 44, 0.0010)
    G.rod(w, steel, 0, BORE, -0.0260, 0.0500, 0.0180, 44, 0.0014)
    a = np.radians(np.linspace(65, 318, 40))
    shell = np.concatenate([np.stack([0.0180 * np.cos(a), 0.0180 * np.sin(a)], 1), np.stack([0.0124 * np.cos(a), 0.0124 * np.sin(a)], 1)[::-1]])
    with w.push(move(0, BORE, -0.1110)):
        w.extrude(steel, shell, 0, 0.0860, 0.0)
    G.rail(w, steel, 0.0800, -0.1860, 0.0460)
    # the notch the handle turns into
    w.box('black', 0.0100, 0.0500, -0.0100, 0.0183, 0.0580, 0.0030)
    # chassis: a deep channel from the grip to the front
    G.side(w, al, [(-0.0640, 0.0240), (-0.0640, 0.0560), (0.3600, 0.0560), (0.3700, 0.0500), (0.3640, 0.0280), (0.3440, 0.0200), (0.1560, 0.0180), (0.1480, 0.0020), (0.0700, 0.0040), (0.0660, 0.0230), (0.0500, 0.0250)], 0.0200, 0.0034)
    for s in (-1, 1):
        for k in range(5):
            z = -0.3300 + k * 0.0360
            G.side(w, 'black', [(-z - 0.0130, 0.0320), (-z - 0.0100, 0.0420), (-z + 0.0130, 0.0420), (-z + 0.0100, 0.0320)], 0.0002, 0.0, 1, s * 0.0200)
            G.side(w, al, [(-z - 0.0165, 0.0295), (-z - 0.0125, 0.0445), (-z - 0.0100, 0.0445), (-z - 0.0140, 0.0295)], 0.0008, 0.0004, 0, s * 0.0200)
        for z, y in ((0.0200, 0.0400), (-0.0240, 0.0330), (-0.0560, 0.0330), (-0.1640, 0.0380), (-0.3520, 0.0380)):
            G.hexes(w, 'bright', s, 0.0199, y, z, 0.0040, 0.0012)
    # barrel: thick at the back, fluted, with a brake
    G.rod(w, steel, 0, BORE, -0.2700, -0.1880, 0.0150, 44, 0.0012)
    b = np.linspace(0, 2 * np.pi, 144, endpoint=False)
    r = 0.0118 - 0.0026 * np.clip(np.cos(6 * b) * 1.6 - 0.5, 0, 1)
    with w.push(move(0, BORE, -0.6700)):
        w.extrude(steel, np.stack([r * np.cos(b), r * np.sin(b)], 1), 0, 0.3800, 0.0)
    G.rod(w, steel, 0, BORE, -0.2960, -0.2680, 0.0132, 44, 0.0014)
    G.rod(w, steel, 0, BORE, -0.7200, -0.6680, 0.0118, 40, 0.0010)
    with w.push(move(0, BORE, END)):
        w.extrude(steel, rounded(0.0420, 0.0260, 0.0060, 4), 0, 0.0720, 0.0022)
    for k in range(3):
        for s in (-1, 1):
            w.box('black', min(s * 0.0208, s * 0.0212), BORE - 0.0085, END + 0.0080 + k * 0.0200, max(s * 0.0208, s * 0.0212), BORE + 0.0085, END + 0.0200 + k * 0.0200)
    G.rod(w, 'black', 0, BORE, END - 0.0003, END, 0.0072, 28)
    # telescope: two rings on the rail, a tube, bells at both ends, three turrets
    for z in (-0.1400, -0.0100):
        w.box(al, -0.0150, 0.0860, z - 0.0100, 0.0150, 0.1040, z + 0.0100, 0.0016)
        G.rod(w, al, 0, SCOPE, z - 0.0090, z + 0.0090, 0.0210, 40, 0.0012)
        w.box(al, -0.0070, 0.1010, z - 0.0086, 0.0070, 0.1120, z + 0.0086, 0.0010)
        for s in (-1, 1):
            w.box(al, min(s * 0.0190, s * 0.0250), SCOPE - 0.0050, z - 0.0080, max(s * 0.0190, s * 0.0250), SCOPE + 0.0050, z + 0.0080, 0.0012)
            G.hexes(w, 'bright', s, 0.0250, SCOPE, z, 0.0026, 0.0008)
    with w.push(move(0, SCOPE, 0) @ rot_x(-90)):
        # height runs toward the front
        w.lathe(steel, [(0.0, -0.1020), (0.0160, -0.1020), (0.0160, -0.1040), (0.0215, -0.1040), (0.0222, -0.1020), (0.0222, -0.0560), (0.0200, -0.0500), (0.0170, -0.0420), (0.0170, 0.1900), (0.0200, 0.2050), (0.0270, 0.2400), (0.0282, 0.2480), (0.0282, 0.2960), (0.0276, 0.2980), (0.0240, 0.2980), (0.0240, 0.2860), (0.0, 0.2860)], 48)
        w.lathe('glass', [(0.0, -0.1030), (0.0100, -0.1036), (0.0160, -0.1030)][::-1], 40)
        w.lathe('glass', [(0.0240, 0.2870), (0.0150, 0.2905), (0.0, 0.2920)], 40)
    for k in range(34):
        t = k * 2 * np.pi / 34
        G.rod(w, 'rubber', 0.0222 * np.cos(t), SCOPE + 0.0222 * np.sin(t), 0.0620, 0.0820, 0.0011, 6)
    for turn in (0, 90, -90):
        with w.push(move(0, SCOPE, -0.0780) @ rot_z(turn) @ rot_x(-90)):
            w.extrude(steel, circle(0.0125, 32), 0.0140, 0.0230, 0.0008)
            w.extrude(steel, circle(0.0110, 32), 0.0230, 0.0350, 0.0012)
            for k in range(20):
                t = k * np.pi / 10
                w.extrude(steel, circle(0.0008, 6, 0.0110 * np.cos(t), 0.0110 * np.sin(t)), 0.0250, 0.0335)
    # legs, folded forward under the barrel
    w.box(steel, -0.0180, 0.0080, -0.3480, 0.0180, 0.0210, -0.3160, 0.0022)
    for s in (-1, 1):
        w.tube(steel, [(s * 0.0190, 0.0130, -0.3300), (s * 0.0190, 0.0130, -0.4700)], 0.0070, 22)
        w.tube('bright', [(s * 0.0190, 0.0130, -0.4680), (s * 0.0190, 0.0130, -0.5300)], 0.0050, 20)
        w.tube('rubber', [(s * 0.0190, 0.0130, -0.5280), (s * 0.0190, 0.0130, -0.5480)], 0.0080, 20, taper=[0.9, 1.1])
        G.pin(w, 'bright', s, 0.0250, 0.0130, -0.3320, 0.0050, 0.0020, 20, True)
    # stock: a spine, a cheek rest, a hook below, rubber behind
    G.side(w, al, [(-0.0600, 0.0330), (-0.0600, 0.0540), (-0.2500, 0.0540), (-0.2500, 0.0330)], 0.0130, 0.0024)
    G.side(w, poly, [(-0.1000, 0.0680), (-0.1000, 0.0860), (-0.1120, 0.0930), (-0.2100, 0.0930), (-0.2200, 0.0860), (-0.2200, 0.0680)], 0.0190, 0.0070, 1)
    for z in (0.1300, 0.1900):
        with w.push(move(0, 0.0520, z) @ rot_x(-90)):
            w.extrude('bright', circle(0.0050, 18), 0, 0.0200)
    G.side(w, al, [(-0.2360, 0.0820), (-0.2520, 0.0820), (-0.2520, -0.0500), (-0.2360, -0.0500)], 0.0150, 0.0024)
    G.side(w, al, [(-0.2400, -0.0200), (-0.1900, -0.0200), (-0.1820, -0.0260), (-0.1900, -0.0340), (-0.2400, -0.0420)], 0.0110, 0.0020, 1)
    G.side(w, 'rubber', [(-0.2520, 0.0860), (-0.2700, 0.0820), (-0.2660, 0.0160), (-0.2720, -0.0480), (-0.2520, -0.0540)], 0.0170, 0.0040, 1)
    G.grip(w)
    G.guard(w, al)
    G.trigger(w, 'accent')
    for s in (-1, 1):
        G.pin(w, 'bright', s, 0.0200, 0.0500, -0.0440, 0.0026, 0.0010)


def age(s):
    import wear as a
    from wear import step
    G.paint(s, 501)
    y, z = s.P[:, 1], s.P[:, 2]
    r = s.of('rubber') * (z < 0.05) * (z > -0.02) * (y < 0.02)
    d = np.maximum(np.abs(((y + z) / 0.0026) % 1 - 0.5), np.abs(((y - z) / 0.0026) % 1 - 0.5))
    s.high += r * (np.abs(s.G[:, 0]) > 0.6) * step(0.46, 0.30, d) * 0.00035
    # the chassis is painted, sand over grey, and the paint is going
    al = s.of('alu') * (y < 0.084)
    left = al * (1 - np.clip(s.edge * 1.9 * (0.3 + s.noise(0.010, 21)), 0, 1)) * step(0.18, 0.30, s.noise(0.016, 22) + 0.15)
    s.lay(left, (0.098, 0.088, 0.066), 0.66, 0.0)
    a.scratches(s, left, 80, seed=23, long=0.03, depth=0.00001, color=np.array([0.20, 0.20, 0.20]), thin=0.3)
    G.mark(s, 'HERON  LONG', (0.0200, 0.0480, -0.0950), 1, 0.060)
    G.mark(s, 'LOOK TWICE', (-0.0200, 0.0480, -0.0950), -1, 0.060)
    G.soot(s, -0.740, END)
    G.lint(s)
