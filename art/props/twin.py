"""One of a pair of machine pistols, 240 mm long: a square steel box, a long magazine through the grip. Barrel along -z, origin where the palm closes. An invented one. See twin.md."""
import importlib.util
import os
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded

_spec = importlib.util.spec_from_file_location('firearms', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'firearms.py'))
G = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(G)
EYES = [((0.30, 0.10, 0.22), (0.0, -0.01, -0.03), 42), ((-0.32, 0.10, -0.18), (0.0, -0.01, -0.03), 42)]
BEVEL = 0.0007
NEAR = 0.005
FAR = 0.3
BORE = 0.0560


def build(w):
    steel, poly = 'gun', 'poly'
    # the box, folded from sheet, with a seam along the top and pressed panels
    with w.push(move(0, 0.0570, -0.1300)):
        w.extrude(steel, rounded(0.0340, 0.0430, 0.0050, 4), 0, 0.2000, 0.0012)
    for s in (-1, 1):
        G.both(w, steel, 0.0168, 0.0420, -0.1240, 0.0180, 0.0450, 0.0640, 0.0005)
        G.both(w, steel, 0.0168, 0.0700, -0.1240, 0.0180, 0.0720, 0.0640, 0.0005)
        for k in range(6):
            with w.push(move(s * 0.0172, 0.0575, 0.0220 + k * 0.0068) @ rot_x(20)):
                w.box(steel, -0.0010, -0.0100, -0.0014, 0.0010, 0.0100, 0.0014, 0.0005)
        for z in (-0.1180, 0.0100, 0.0620):
            G.pin(w, 'bright', s, 0.0170, 0.0385, z, 0.0022, 0.0008)
    # back plate, with the window that counts
    with w.push(move(0, 0.0570, 0.0695)):
        w.extrude(steel, rounded(0.0360, 0.0450, 0.0060, 4), 0, 0.0060, 0.0016)
    w.box('black', -0.0110, 0.0500, 0.0752, 0.0110, 0.0550, 0.0758)
    for s in (-1, 1):
        G.rod(w, 'bright', s * 0.0125, 0.0700, 0.0753, 0.0762, 0.0022, 16, 0.0003)
    # slot for the knob on top, and the port on the right
    w.box('black', -0.0044, 0.0782, -0.1020, 0.0044, 0.0788, 0.0420)
    for s in (-1, 1):
        w.box(steel, min(s * 0.0042, s * 0.0062), 0.0780, -0.1040, max(s * 0.0042, s * 0.0062), 0.0802, 0.0440, 0.0005)
    w.box('black', 0.0160, 0.0560, -0.0520, 0.0171, 0.0690, -0.0080)
    for y in (0.0550, 0.0696):
        w.box(steel, 0.0168, y - 0.0010, -0.0540, 0.0186, y + 0.0010, -0.0060, 0.0004)
    # barrel, and a square brake on its end
    G.rod(w, steel, 0, BORE, -0.1500, -0.1290, 0.0100, 30, 0.0006)
    with w.push(move(0, BORE, -0.1760)):
        w.extrude(steel, rounded(0.0270, 0.0270, 0.0045, 4), 0, 0.0300, 0.0014)
    for k in range(3):
        for s in (-1, 1):
            w.box('black', min(s * 0.0134, s * 0.01365), BORE - 0.0070, -0.1720 + k * 0.0085, max(s * 0.0134, s * 0.01365), BORE + 0.0070, -0.1680 + k * 0.0085)
        w.box('black', -0.0070, BORE + 0.0134, -0.1720 + k * 0.0085, 0.0070, BORE + 0.01365, -0.1680 + k * 0.0085)
    G.rod(w, 'black', 0, BORE, -0.1763, -0.1760, 0.0060, 24)
    # sights
    for s in (-1, 1):
        w.box(steel, min(s * 0.0060, s * 0.0085), 0.0780, -0.1260, max(s * 0.0060, s * 0.0085), 0.0880, -0.1160, 0.0006)
        w.box(steel, min(s * 0.0032, s * 0.0090), 0.0780, 0.0540, max(s * 0.0032, s * 0.0090), 0.0870, 0.0610, 0.0006)
    w.box(steel, -0.0011, 0.0780, -0.1240, 0.0011, 0.0862, -0.1180, 0.0003)
    G.rod(w, 'sight', 0, 0.0850, -0.1180, -0.1177, 0.0011, 12)
    # frame under the box, grip with a magazine through it
    G.side(w, poly, [(-0.0700, 0.0300), (-0.0700, 0.0370), (0.1260, 0.0370), (0.1260, 0.0300), (0.1180, 0.0240), (0.0580, 0.0220), (0.0100, 0.0240), (-0.0440, 0.0260)], 0.0150, 0.0018)
    hold = [(-0.0400, 0.0340), (-0.0460, 0.0220), (-0.0410, 0.0080), (-0.0410, -0.0060), (-0.0450, -0.0300), (-0.0510, -0.0560), (-0.0560, -0.0760), (-0.0500, -0.0820), (-0.0110, -0.0760), (-0.0060, -0.0680), (-0.0030, -0.0480), (0.0010, -0.0280), (0.0040, -0.0080), (0.0100, 0.0080), (0.0130, 0.0300)]
    G.side(w, poly, hold, 0.0140, 0.0044, 2)
    G.both(w, 'rubber', 0.0134, -0.0600, -0.0020, 0.0156, 0.0060, 0.0380, 0.0022)
    # the magazine: twenty rounds, far out of the grip
    with w.push(move(0, 0, 0.0175) @ rot_x(-11)):
        w.box(steel, -0.0100, -0.1640, -0.0165, 0.0100, -0.0600, 0.0165, 0.0018)
        for s in (-1, 1):
            G.both(w, steel, 0.0094, -0.1560, -0.0060, 0.0110, -0.0800, -0.0030, 0.0004)
        for k in range(6):
            with w.push(move(0, -0.1480 + k * 0.0115, 0.01655)):
                w.extrude('brass', circle(0.0018, 12), 0, 0.0002)
        w.box(poly, -0.0130, -0.1720, -0.0200, 0.0130, -0.1620, 0.0200, 0.0022)
        w.box('accent', -0.0131, -0.1680, -0.0050, 0.0131, -0.1660, 0.0050, 0.0003)
    G.guard(w, poly, -0.0090, -0.0640, 0.0240)
    G.trigger(w, 'bright', 0.0260)
    # a selector, and a ring for a cord
    for s in (-1, 1):
        with w.push(move(s * 0.0150, 0.0310, 0.0100) @ rot_y(90 * s)):
            w.extrude('bright', circle(0.0044, 18), 0, 0.0022, 0.0004)
            w.box('bright', -0.0020, -0.0016, 0.0018, 0.0120, 0.0016, 0.0036, 0.0005)
    w.tube('bright', [(0.0055 * np.cos(a), 0.0330 + 0.0060 * np.sin(a), 0.0740) for a in np.linspace(0, 2 * np.pi, 14, endpoint=False)], 0.0011, 6, closed=True)


def age(s):
    import wear as a
    from wear import step
    G.paint(s, 201, steel=(0.022, 0.0225, 0.025))
    G.light(s, 'sight', (1.0, 0.45, 0.10), 0.7)
    y, z = s.P[:, 1], s.P[:, 2]
    r = s.of('rubber')
    d = np.maximum(np.abs((y / 0.0032) % 1 - 0.5), np.abs((z / 0.0032) % 1 - 0.5))
    s.high += r * (np.abs(s.G[:, 0]) > 0.6) * step(0.48, 0.30, d) * 0.0004
    G.mark(s, 'MOTH  20', (0.0170, 0.0480, 0.0420), 1, 0.030)
    G.mark(s, 'NOT FOR RESALE', (-0.0170, 0.0575, -0.0560), -1, 0.060)
    G.soot(s, -0.140, -0.176, 0.8)
    s.lay(s.near((0.017, 0.062, -0.030), 0.024) * 0.55 * s.noise(0.006, 9), (0.011, 0.010, 0.009), 0.62)
    G.lint(s)
