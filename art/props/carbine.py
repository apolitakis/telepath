"""A short carbine, 700 mm long: two halves of milled aluminium, a long slotted tube to hold it by, a red dot on top. Barrel along -z, origin where the palm closes. An invented one. See carbine.md."""
import importlib.util
import os
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded

_spec = importlib.util.spec_from_file_location('firearms', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'firearms.py'))
G = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(G)
EYES = [((0.66, 0.24, 0.20), (0.0, 0.03, -0.10), 40), ((-0.64, 0.22, -0.40), (0.0, 0.03, -0.10), 40)]
BEVEL = 0.0009
NEAR = 0.006
FAR = 0.3
SCALE = {'dot': 2.0}
GLOW = 5.0
BORE, END = 0.0700, -0.4700


def build(w):
    al, steel, poly = 'alu', 'gun', 'poly'
    # upper half: round above, flat sides, a wedge that throws the cases forward
    with w.push(move(0, 0.0700, -0.1500)):
        w.extrude(al, rounded(0.0360, 0.0400, 0.0120, 6), 0, 0.2100, 0.0012)
    G.side(w, al, [(0.0180, 0.0620), (0.0060, 0.0620), (0.0060, 0.0820), (0.0140, 0.0820)], 0.0040, 0.0012, 0, 0.0200)
    w.box('black', 0.0178, 0.0620, -0.0820, 0.0183, 0.0790, -0.0220)
    w.box('bright', 0.0174, 0.0635, -0.0800, 0.0188, 0.0775, -0.0300, 0.0006)
    with w.push(move(0.0196, 0.0600, -0.0520) @ rot_z(-62)):
        w.box(steel, -0.0008, -0.0180, -0.0330, 0.0006, 0.0000, 0.0320, 0.0005)
    with w.push(move(0.0170, 0.0710, 0.0160) @ rot_y(118)):
        w.extrude('bright', circle(0.0052, 24), 0, 0.0180, 0.0008)
    G.rail(w, al, 0.0884, -0.1480, 0.0560)
    # lower half, with the well for the magazine
    G.side(w, al, [(-0.0580, 0.0300), (-0.0580, 0.0520), (0.1500, 0.0520), (0.1500, 0.0440), (0.1420, 0.0400), (0.1330, -0.0020), (0.0700, 0.0030), (0.0660, 0.0230), (0.0500, 0.0250), (-0.0300, 0.0240)], 0.0150, 0.0026)
    for s in (-1, 1):
        G.side(w, al, [(0.0760, 0.0080), (0.0790, 0.0430), (0.1370, 0.0430), (0.1290, 0.0030)], 0.0016, 0.0008, 0, s * 0.0150)
        for k in range(4):
            w.box(al, min(s * 0.0164, s * 0.0176), 0.0090 + k * 0.0070, -0.1270, max(s * 0.0164, s * 0.0176), 0.0120 + k * 0.0070, -0.0830, 0.0005)
        for z, y in ((0.0380, 0.0460), (-0.1440, 0.0470), (-0.0240, 0.0330), (-0.0560, 0.0330)):
            G.pin(w, 'bright', s, 0.0149, y, z, 0.0030, 0.0012)
        with w.push(move(s * 0.0150, 0.0330, 0.0120) @ rot_y(90 * s)):
            w.extrude('bright', circle(0.0046, 18), 0, 0.0022, 0.0004)
            w.box(steel, -0.0024, -0.0022, 0.0020, 0.0170, 0.0022, 0.0042, 0.0006)
    G.pin(w, steel, 1, 0.0150, 0.0300, -0.0680, 0.0052, 0.0040, 22)
    w.box(steel, -0.0200, 0.0300, -0.0720, -0.0146, 0.0480, -0.0610, 0.0012)
    # round what the hand holds: eight flats, slots on each, screws by the receiver
    a = np.arange(8) * np.pi / 4 + np.pi / 8
    out = 0.0228 / np.cos(np.pi / 8)
    tube = np.stack([out * np.cos(a), out * np.sin(a)], 1)
    with w.push(move(0, 0.0690, -0.3880)):
        w.extrude(al, tube, 0, 0.2380, 0.0016)
        w.extrude('black', tube * 0.86, -0.0004, 0.0)
    for k in range(6):
        for t in (0, 45, 135, 180, 225, 270, 315):
            z = -0.3640 + k * 0.0340
            with w.push(move(0, 0.0690, z) @ rot_z(t)):
                w.box('black', 0.0226, -0.0036, -0.0110, 0.0229, 0.0036, 0.0110)
                for e in (-0.0044, 0.0044):
                    w.box(al, 0.0224, e - 0.0008, -0.0118, 0.0236, e + 0.0008, 0.0118, 0.0004)
    G.rail(w, al, 0.0904, -0.3860, -0.1500, 0.0100)
    for s in (-1, 1):
        for y in (0.0620, 0.0760):
            G.hexes(w, 'bright', s, 0.0228, y, -0.1580, 0.0030, 0.0010)
    # barrel and a brake with three chambers
    G.rod(w, steel, 0, BORE, -0.4200, -0.3860, 0.0092, 32, 0.0004)
    G.rod(w, steel, 0, BORE, END, -0.4180, 0.0122, 36, 0.0012)
    G.rod(w, 'black', 0, BORE, END - 0.0003, END, 0.0056, 24)
    for k in range(3):
        for t in (0, 60, 120, 180):
            with w.push(move(0, BORE, -0.4610 + k * 0.0130) @ rot_z(t)):
                w.box('black', 0.0118, -0.0034, -0.0034, 0.0123, 0.0034, 0.0034)
    # a hand stop below
    G.side(w, poly, [(0.2300, 0.0460), (0.2340, 0.0300), (0.2440, 0.0210), (0.2560, 0.0200), (0.2640, 0.0280), (0.2780, 0.0460)], 0.0100, 0.0040, 2)
    # the sight: a frame, a glass, a dot
    w.box(al, -0.0150, 0.0952, -0.0560, 0.0150, 0.1020, -0.0080, 0.0014)
    frame = np.concatenate([rounded(0.0380, 0.0330, 0.0080, 5), [rounded(0.0380, 0.0330, 0.0080, 5)[0]], [rounded(0.0320, 0.0270, 0.0060, 5)[0]], rounded(0.0320, 0.0270, 0.0060, 5)[::-1]])
    for s in (-1, 1):
        w.box(al, min(s * 0.0160, s * 0.0190), 0.1000, -0.0520, max(s * 0.0160, s * 0.0190), 0.1280, -0.0400, 0.0012)
        w.box(al, min(s * 0.0130, s * 0.0180), 0.1000, -0.0400, max(s * 0.0130, s * 0.0180), 0.1080, -0.0100, 0.0012)
        G.pin(w, 'bright', s, 0.0178, 0.1040, -0.0200, 0.0042, 0.0016, 22, True)
    w.box(al, -0.0190, 0.1260, -0.0520, 0.0190, 0.1290, -0.0400, 0.0012)
    w.box(al, -0.0130, 0.1000, -0.0240, 0.0130, 0.1070, -0.0100, 0.0016)
    w.box('dot', -0.0016, 0.1072, -0.0200, 0.0016, 0.1076, -0.0140)
    # stock: a tube, a shoulder piece with a hole in it
    G.rod(w, steel, 0, 0.0640, 0.0580, 0.1900, 0.0142, 34, 0.0008)
    G.rod(w, steel, 0, 0.0640, 0.0580, 0.0660, 0.0172, 30, 0.0010)
    G.side(w, poly, [(-0.1180, 0.0480), (-0.1180, 0.0840), (-0.2200, 0.0850), (-0.2260, 0.0760), (-0.2300, -0.0260), (-0.2220, -0.0330), (-0.2080, -0.0320), (-0.1960, -0.0060), (-0.1560, 0.0300)], 0.0180, 0.0044, 1)
    for s in (-1, 1):
        G.side(w, 'black', [(-0.1660, 0.0340), (-0.1980, 0.0340), (-0.1980, 0.0080)], 0.0003, 0.0, 1, s * 0.0180)
    G.side(w, 'rubber', [(-0.2200, 0.0850), (-0.2340, 0.0820), (-0.2370, -0.0300), (-0.2240, -0.0340)], 0.0186, 0.0030)
    G.grip(w)
    G.guard(w, al)
    G.trigger(w)


def age(s):
    import wear as a
    from wear import step
    G.paint(s, 401)
    G.light(s, 'dot', (1.0, 0.06, 0.03), 2.0)
    y, z = s.P[:, 1], s.P[:, 2]
    r = s.of('rubber') * (z < 0.1)
    d = np.maximum(np.abs(((y + z) / 0.0026) % 1 - 0.5), np.abs(((y - z) / 0.0026) % 1 - 0.5))
    s.high += r * (np.abs(s.G[:, 0]) > 0.6) * step(0.46, 0.30, d) * 0.00035
    G.mark(s, 'TERN  MK 3', (-0.0180, 0.0700, -0.0900), -1, 0.050)
    G.mark(s, 'SAFE   3', (-0.0150, 0.0420, 0.0200), -1, 0.022, wide=300)
    G.mark(s, '4.6  24  0190', (0.0180, 0.0560, -0.1180), 1, 0.040)
    G.soot(s, -0.440, END)
    s.lay(s.near((0.019, 0.070, -0.052), 0.034) * 0.45 * s.noise(0.01, 9), (0.011, 0.010, 0.009), 0.62)
    G.lint(s)
