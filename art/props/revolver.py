"""A heavy revolver for five, 330 mm long: a flat-sided barrel with a full weight under it, a dark wooden grip. Barrel along -z, origin where the palm closes. An invented one. See revolver.md."""
import importlib.util
import os
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded

_spec = importlib.util.spec_from_file_location('firearms', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'firearms.py'))
G = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(G)
EYES = [((0.34, 0.14, 0.20), (0.0, 0.03, -0.09), 45), ((-0.34, 0.14, -0.20), (0.0, 0.03, -0.09), 45)]
BEVEL = 0.0007
NEAR = 0.005
FAR = 0.3
# The drum: where its middle is, where it begins and ends, and how far from the middle a chamber sits.
AXIS, FRONT, REAR, CHAMBER = 0.0485, -0.0700, -0.0180, 0.0146
BORE = AXIS + CHAMBER
END = -0.250


def build(w):
    steel = 'gun'
    # frame: a strap over the drum, a wall in front of it, a hump behind it, and the part under it
    G.side(w, steel, [(0.0195, 0.0745), (0.0195, 0.0830), (0.0720, 0.0830), (0.0950, 0.0810), (0.0950, 0.0240), (0.0710, 0.0220), (0.0710, 0.0745)], 0.0098, 0.0016)
    G.side(w, steel, [(-0.0340, 0.0560), (-0.0200, 0.0700), (-0.0080, 0.0830), (0.0200, 0.0830), (0.0200, 0.0745), (0.0172, 0.0745), (0.0172, 0.0240), (0.0720, 0.0225), (0.0720, 0.0165), (0.0600, 0.0150), (0.0080, 0.0160), (-0.0300, 0.0300)], 0.0098, 0.0016)
    # round shields behind the drum, and a window for the rims on the right
    with w.push(move(0, AXIS, REAR + 0.0010)):
        w.extrude(steel, circle(0.0228, 40), 0, 0.0085, 0.0022)
    # barrel: a slab with cut corners, a rib on top with vents, a weight below that ends in a slope
    slab = [(0.0094, 0.0400), (0.0118, 0.0440), (0.0118, 0.0700), (0.0070, 0.0768), (-0.0070, 0.0768), (-0.0118, 0.0700), (-0.0118, 0.0440), (-0.0094, 0.0400)]
    with w.push(move(0, 0, END)):
        w.extrude(steel, np.array(slab), 0, -0.0940 - END, 0.0012)
    G.side(w, steel, [(0.0940, 0.0440), (0.0940, 0.0250), (0.2050, 0.0250), (0.2380, 0.0330), (0.2500, 0.0430)], 0.0088, 0.0024)
    w.box(steel, -0.0050, 0.0800, END + 0.004, 0.0050, 0.0846, -0.0900, 0.0007)
    for k in range(7):
        w.box(steel, -0.0034, 0.0760, END + 0.010 + k * 0.0222, 0.0034, 0.0804, END + 0.0205 + k * 0.0222, 0.0005)
    for k in range(38):
        w.box(steel, -0.0049, 0.0845, END + 0.016 + k * 0.0036, 0.0049, 0.0849, END + 0.0178 + k * 0.0036)
    # flutes along the sides
    for s in (-1, 1):
        w.box('black', min(s * 0.01175, s * 0.01185), 0.0520, END + 0.022, max(s * 0.01175, s * 0.01185), 0.0540, -0.115)
        G.both(w, steel, 0.0112, 0.0500, END + 0.018, 0.0126, 0.0518, -0.111, 0.0004)
        G.both(w, steel, 0.0112, 0.0542, END + 0.018, 0.0126, 0.0560, -0.111, 0.0004)
    # muzzle: a crown, a deep bore
    G.rod(w, 'bright', 0, BORE, END - 0.0012, END + 0.004, 0.0096, 36, 0.0007)
    G.rod(w, 'black', 0, BORE, END - 0.0014, END - 0.0012, 0.0062, 28)
    # the forcing cone that looks into the drum
    G.rod(w, 'bright', 0, BORE, -0.0950, FRONT - 0.0004, 0.0080, 28, 0.0004)
    # sights: a tall blade with a red insert, a square notch behind
    G.side(w, steel, [(0.2180, 0.0840), (0.2360, 0.0935), (0.2420, 0.0935), (0.2430, 0.0840)], 0.0017, 0.0004)
    G.side(w, 'sight', [(0.2215, 0.0868), (0.2345, 0.0936), (0.2372, 0.0936), (0.2372, 0.0868)], 0.0018, 0.0002)
    w.box(steel, -0.0072, 0.0826, -0.0240, 0.0072, 0.0862, 0.0020, 0.0006)
    for s in (-1, 1):
        w.box(steel, min(s * 0.0022, s * 0.0082), 0.0856, -0.0060, max(s * 0.0022, s * 0.0082), 0.0922, -0.0020, 0.0005)
    G.pin(w, 'bright', 1, 0.0070, 0.0845, -0.0100, 0.0016, 0.0006, 14, True)
    # trigger guard and a wide, curved trigger
    path = bend([(0, 0.0165, -0.0110), (0, -0.0060, -0.0175), (0, -0.0120, -0.0330), (0, -0.0100, -0.0580), (0, 0.0175, -0.0680)], 0.014, 7)
    for x in (-0.0050, -0.0017, 0.0017, 0.0050):
        w.tube(steel, path, 0.0026, 9)
    G.side(w, 'bright', [(0.0255, 0.0200), (0.0262, 0.0100), (0.0300, 0.0005), (0.0345, -0.0035), (0.0362, -0.0015), (0.0335, 0.0055), (0.0332, 0.0120), (0.0370, 0.0200)], 0.0046, 0.0014, 1)
    # the latch for the drum, and screws
    with w.push(move(-0.0098, 0.0520, 0.0040) @ rot_y(-90)):
        w.box('bright', -0.0050, -0.0052, 0, 0.0090, 0.0052, 0.0034, 0.0012)
        for k in range(5):
            w.box(steel, -0.0030 + k * 0.0022, -0.0046, 0.0033, -0.0020 + k * 0.0022, 0.0046, 0.0038, 0.0002)
    for s in (-1, 1):
        for y, z in ((0.0270, -0.0020), (0.0205, -0.0560), (0.0640, 0.0040)):
            G.pin(w, 'bright', s, 0.0098, y, z, 0.0026, 0.0007, 18, True)
    # the weight's pocket for the rod
    w.box('black', -0.0048, 0.0246, -0.1700, 0.0048, 0.0252, -0.0980)
    # grip: two cheeks of dark wood over a steel strap, fuller at the bottom
    hold = [(-0.0300, 0.0560), (-0.0430, 0.0400), (-0.0480, 0.0240), (-0.0420, 0.0090), (-0.0405, -0.0070), (-0.0460, -0.0310), (-0.0560, -0.0560), (-0.0680, -0.0760), (-0.0640, -0.0850), (-0.0180, -0.0800), (-0.0110, -0.0720), (-0.0060, -0.0520), (-0.0010, -0.0310), (0.0030, -0.0100), (0.0080, 0.0060), (0.0060, 0.0200), (-0.0100, 0.0330)]
    G.side(w, steel, hold, 0.0046, 0.0012, 2)
    for s in (-1, 1):
        cheek = [(f * 0.985 - 0.0004, u) for f, u in hold[2:-1]] + [(-0.0120, 0.0300), (-0.0300, 0.0345)]
        G.side(w, 'wood', cheek, 0.0056, 0.0038, 2, s * 0.0096)
        G.pin(w, 'bright', s, 0.0150, -0.0280, 0.0235, 0.0042, 0.0008, 22, True)
        G.pin(w, 'brass', s, 0.0150, 0.0120, 0.0190, 0.0068, 0.0006, 30)


def age(s):
    from wear import step
    import wear as a
    G.paint(s, 101)
    G.light(s, 'sight', (1.0, 0.16, 0.06), 0.7)
    wood = s.of('wood')
    u, v = s.P[:, 1] + s.P[:, 2] * 0.3, s.P[:, 2] - s.P[:, 1] * 0.3
    grain = np.sin((v + 0.004 * s.noise(0.03, 7)) * 2600 + 5 * s.noise(0.012, 8)) * 0.5 + 0.5
    s.lay(wood, (0.075, 0.026, 0.012), 0.34)
    s.lay(wood * grain * 0.75, (0.022, 0.0085, 0.005), 0.40)
    s.high += wood * (grain - 0.5) * 0.00003
    # a field of cut diamonds where the fingers go
    field = wood * step(-0.064, -0.058, s.P[:, 1]) * step(0.002, -0.004, s.P[:, 1]) * (np.abs(s.G[:, 0]) > 0.6) * (1 - s.near((0.015, -0.028, 0.0235), 0.010)) * (1 - s.near((-0.015, -0.028, 0.0235), 0.010))
    d = np.maximum(np.abs(((u + v) / 0.0021) % 1 - 0.5), np.abs(((u - v) / 0.0021) % 1 - 0.5))
    s.high += field * step(0.47, 0.28, d) * 0.00034
    s.lay(field * step(0.40, 0.49, d) * 0.7, (0.010, 0.005, 0.004), 0.6)
    a.scratches(s, wood, 30, seed=9, long=0.012, depth=0.00002, color=np.array([0.16, 0.07, 0.035]), thin=0.2)
    G.mark(s, 'ORRERY  FIVE', (0.0118, 0.0630, -0.170), 1, 0.062)
    G.mark(s, 'CIVIC ARMS WORKS', (-0.0118, 0.0630, -0.170), -1, 0.062)
    G.mark(s, '0771', (0.0098, 0.0320, -0.0060), 1, 0.014, wide=220)
    G.soot(s, -0.236, END)
    s.lay(s.near((0, BORE, FRONT), 0.016) * 0.7, (0.011, 0.010, 0.009), 0.7, 0.2)
    G.lint(s)
