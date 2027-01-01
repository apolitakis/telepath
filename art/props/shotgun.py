"""A pump shotgun cut short, 640 mm long: a steel box, a barrel under a shield full of holes, a tube for five below it, a pistol grip. Barrel along -z, origin where the palm closes. An invented one. See shotgun.md."""
import importlib.util
import os
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded

_spec = importlib.util.spec_from_file_location('firearms', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'firearms.py'))
G = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(G)
EYES = [((0.62, 0.24, 0.16), (0.0, 0.03, -0.17), 42), ((-0.60, 0.22, -0.46), (0.0, 0.03, -0.17), 42)]
BEVEL = 0.0009
NEAR = 0.006
FAR = 0.3
BORE, TUBE, END = 0.0720, 0.0400, -0.4900


def build(w):
    steel, poly = 'gun', 'poly'
    # receiver: a milled block, rounded above, a slope behind
    with w.push(move(0, 0.0560, -0.1500)):
        w.extrude(steel, rounded(0.0380, 0.0620, 0.0110, 6), 0, 0.2050, 0.0014)
    G.side(w, steel, [(-0.0540, 0.0250), (-0.0540, 0.0870), (-0.0640, 0.0840), (-0.0820, 0.0620), (-0.0860, 0.0440), (-0.0800, 0.0300)], 0.0180, 0.0042, 1)
    for s in (-1, 1):
        G.both(w, steel, 0.0184, 0.0440, -0.1420, 0.0198, 0.0470, 0.0480, 0.0005)
        for z, y in ((-0.0260, 0.0330), (0.0320, 0.0330), (0.0420, 0.0640)):
            G.hexes(w, 'bright', s, 0.0188, y, z, 0.0036, 0.0010)
    # the port, with its dark inside. The bolt belongs to the pump
    w.box('black', 0.0180, 0.0560, -0.1180, 0.0186, 0.0760, -0.0440)
    for y in (0.0546, 0.0774):
        w.box(steel, 0.0184, y - 0.0014, -0.1210, 0.0206, y + 0.0014, -0.0410, 0.0005)
    for z in (-0.1200, -0.0420):
        w.box(steel, 0.0184, 0.0546, z - 0.0014, 0.0206, 0.0774, z + 0.0014, 0.0005)
    # under it, the way in for shells
    w.box('black', -0.0110, 0.0244, -0.1400, 0.0110, 0.0250, -0.0700)
    for s in (-1, 1):
        w.box(steel, min(s * 0.0108, s * 0.0130), 0.0234, -0.1420, max(s * 0.0108, s * 0.0130), 0.0262, -0.0680, 0.0006)
    w.box('bright', -0.0100, 0.0250, -0.1380, 0.0100, 0.0262, -0.0760, 0.0004)
    # rail with a ring sight behind and a bead in front
    G.rail(w, steel, 0.0868, -0.1440, 0.0440)
    G.side(w, steel, [(-0.0380, 0.0930), (-0.0200, 0.0930), (-0.0240, 0.1000), (-0.0340, 0.1000)], 0.0090, 0.0010)
    with w.push(move(0, 0.1070, 0.0270)):
        a = np.linspace(0, 2 * np.pi, 30, endpoint=False)
        w.tube(steel, [(0.0078 * np.cos(t), 0.0078 * np.sin(t), 0) for t in a], 0.0017, 9, closed=True)
    for s in (-1, 1):
        w.tube(steel, bend([(s * 0.0085, 0.0980, 0.0270), (s * 0.0135, 0.1060, 0.0270), (s * 0.0110, 0.1180, 0.0270)], 0.006, 5), 0.0018, 8)
    # barrel, tube, the clamp that holds both
    G.rod(w, steel, 0, BORE, END, -0.1480, 0.0116, 40, 0.0008)
    G.rod(w, 'bright', 0, BORE, END - 0.0004, END + 0.0010, 0.0108, 36, 0.0003)
    G.rod(w, 'black', 0, BORE, END - 0.0007, END - 0.0004, 0.0092, 36)
    G.rod(w, steel, 0, TUBE, -0.4500, -0.1480, 0.0126, 40, 0.0006)
    G.rod(w, steel, 0, TUBE, -0.4720, -0.4480, 0.0140, 36, 0.0024)
    for k in range(16):
        t = k * np.pi / 8
        G.rod(w, steel, 0.0139 * np.cos(t), TUBE + 0.0139 * np.sin(t), -0.4670, -0.4520, 0.0009, 6)
    G.side(w, steel, [(0.4260, 0.0270), (0.4400, 0.0270), (0.4400, 0.0850), (0.4260, 0.0850)], 0.0080, 0.0018)
    with w.push(move(0, 0, -0.4390)):
        w.extrude(steel, circle(0.0158, 36, 0, BORE), 0, 0.0120, 0.0010)
        w.extrude(steel, circle(0.0166, 36, 0, TUBE), 0, 0.0120, 0.0010)
    G.hexes(w, 'bright', 1, 0.0080, 0.0560, -0.4330, 0.0040, 0.0060)
    # the shield: half a pipe above the barrel, with rows of holes
    a = np.radians(np.linspace(-28, 208, 30))
    outer = np.stack([0.0182 * np.cos(a), BORE + 0.0182 * np.sin(a)], 1)
    inner = np.stack([0.0168 * np.cos(a), BORE + 0.0168 * np.sin(a)], 1)[::-1]
    with w.push(move(0, 0, -0.4100)):
        w.extrude(steel, np.concatenate([outer, inner]), 0, 0.2560, 0.0)
    for k in range(13):
        for t in (12, 51, 90, 129, 168):
            q = np.radians(t)
            z = -0.3970 + k * 0.0190 + (0.0095 if t in (51, 129) else 0)
            if z > -0.1620:
                continue
            with w.push(move(0.0182 * np.cos(q), BORE + 0.0182 * np.sin(q), z) @ rot_z(t) @ rot_y(90)):
                w.extrude('black', circle(0.0052, 20), -0.0002, 0.0002)
                w.tube(steel, [(0.0052 * np.cos(b), 0.0052 * np.sin(b), 0.0001) for b in np.linspace(0, 2 * np.pi, 20, endpoint=False)], 0.0005, 5, closed=True)
    # bead
    G.side(w, steel, [(0.4740, 0.0820), (0.4860, 0.0820), (0.4840, 0.0920), (0.4780, 0.0920)], 0.0026, 0.0006)
    G.rod(w, 'sight', 0, 0.0905, -0.4780, -0.4774, 0.0019, 16)
    # five more shells on the left side
    G.side(w, poly, [(-0.0200, 0.0360), (-0.0200, 0.0760), (0.1380, 0.0760), (0.1380, 0.0360)], 0.0022, 0.0008, 0, -0.0212)
    for k in range(5):
        z = -0.1230 + k * 0.0290
        w.tube('hull', [(-0.0330, 0.0360, z), (-0.0330, 0.0810, z)], 0.0102, 24)
        w.tube('brass', [(-0.0330, 0.0250, z), (-0.0330, 0.0370, z)], 0.0106, 24)
        w.tube('brass', [(-0.0330, 0.0250, z), (-0.0330, 0.0266, z)], 0.0116, 24)
        # an elastic loop round each
        with w.push(move(-0.0330, 0.0500, z) @ rot_x(-90)):
            b = np.radians(np.linspace(75, 285, 18))
            w.extrude('rubber', np.concatenate([np.stack([0.0122 * np.cos(b), 0.0122 * np.sin(b)], 1), np.stack([0.0103 * np.cos(b), 0.0103 * np.sin(b)], 1)[::-1]]), 0, 0.0170, 0.0)
    # below: trigger group, guard, grip
    G.side(w, poly, [(-0.0560, 0.0200), (-0.0560, 0.0300), (0.0660, 0.0300), (0.0660, 0.0230), (0.0560, 0.0190), (-0.0300, 0.0170)], 0.0160, 0.0022)
    G.grip(w)
    G.guard(w)
    G.trigger(w)
    G.pin(w, 'accent', -1, 0.0160, 0.0240, -0.0060, 0.0036, 0.0030, 18)
    w.tube('bright', [(0.0075 * np.cos(t), 0.0330 + 0.0090 * np.sin(t), 0.0860) for t in np.linspace(0, 2 * np.pi, 16, endpoint=False)], 0.0015, 7, closed=True)


def age(s):
    import wear as a
    from wear import step
    G.paint(s, 301)
    G.light(s, 'sight', (1.0, 0.5, 0.12), 0.8)
    hull = s.of('hull')
    s.high += hull * np.sin(np.arctan2(s.P[:, 0] + 0.033, s.P[:, 2]) * 30) * 0.00004
    y, z = s.P[:, 1], s.P[:, 2]
    r = s.of('rubber') * (y < 0.01)
    d = np.maximum(np.abs(((y + z) / 0.0026) % 1 - 0.5), np.abs(((y - z) / 0.0026) % 1 - 0.5))
    s.high += r * (np.abs(s.G[:, 0]) > 0.6) * step(0.46, 0.30, d) * 0.00035
    G.mark(s, 'BOLLARD  12 / 5', (0.0190, 0.0385, -0.0950), 1, 0.060)
    G.mark(s, 'HARBOR PATROL', (-0.0190, 0.0830, -0.0300), -1, 0.050)
    # the tube is rubbed bright where the pump slides
    s.lay(step(0.0128, 0.0124, np.hypot(s.P[:, 0], y - TUBE)) * s.of('gun') * step(-0.44, -0.42, z) * step(-0.15, -0.17, z) * 0.45 * s.noise(0.02, 4), (0.26, 0.255, 0.25), 0.3, 1.0)
    G.soot(s, -0.460, END)
    s.lay(s.near((0.019, 0.066, -0.080), 0.034) * 0.5 * s.noise(0.01, 9), (0.011, 0.010, 0.009), 0.62)
    G.lint(s)
