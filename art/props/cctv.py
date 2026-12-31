"""A bullet camera on a wall arm, with its box, its cable and a sun shield. See cctv.md."""
import math
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rounded

EYES = [((0.46, -0.16, 0.86), (0.02, -0.02, 0.24), 55)]
BEVEL = 0.001


def screw(w, x, y, z, r=0.005):
    with w.push(move(x, y, z)):
        w.extrude('steel', circle(r, 10), 0, 0.003)
        w.box('black', -r * 0.7, -0.0007, 0.003, r * 0.7, 0.0007, 0.0033)


def build(w):
    shell, dark = 'paint#c9cbc6', 'plastic#24262a'
    # the joint box on the wall, with a lid and four screws
    w.extrude(shell, rounded(0.13, 0.13, 0.012, 4), 0, 0.050)
    w.extrude(shell, rounded(0.134, 0.134, 0.014, 4), 0.051, 0.059)
    for x in (-0.054, 0.054):
        for y in (-0.054, 0.054):
            screw(w, x, y, 0.059)
    # the arm: a foot, a bent tube and a knuckle
    with w.push(move(0, 0, 0.059)):
        w.extrude(shell, circle(0.036, 28), 0, 0.007)
        for a in (30, 150, 270):
            screw(w, 0.027 * math.cos(math.radians(a)), 0.027 * math.sin(math.radians(a)), 0.007, 0.0035)
    w.tube(shell, bend([(0, 0, 0.062), (0, 0, 0.150), (0, 0.075, 0.190)], 0.05, 8), 0.0125, 18)
    with w.push(move(0, 0.078, 0.192)):
        w.tube(shell, [(-0.019, 0, 0), (0.019, 0, 0)], 0.018, 22)
        w.tube('steel', [(-0.024, 0, 0), (0.024, 0, 0)], 0.007, 6)
    # the camera hangs over the arm and looks down and to the side
    with w.push(move(0, 0.112, 0.205) @ rot_y(24) @ rot_x(20)):
        w.box(shell, -0.014, -0.036, -0.030, 0.014, -0.018, 0.020, 0.003)
        w.tube(shell, [(0, 0.012, -0.095), (0, 0.012, -0.088), (0, 0.012, 0.098), (0, 0.012, 0.104)], [0.030, 0.034, 0.034, 0.033], 40)
        # the shield: a longer sleeve, open below
        for r, turn in ((0.0408, 1), (0.0374, -1)):
            a = np.radians(np.linspace(-22, 202, 30))
            ring = np.stack([r * np.cos(a), 0.012 + r * np.sin(a)], 1)
            v = np.concatenate([np.c_[ring, np.full(30, -0.080)], np.c_[ring, np.full(30, 0.138)]])
            n = np.concatenate([np.c_[np.cos(a), np.sin(a), 0 * a]] * 2) * turn
            i = np.arange(29)
            f = np.concatenate([np.stack([i, i + 1, i + 31], 1), np.stack([i, i + 31, i + 30], 1)])
            w.add(shell, v, n, np.c_[v[:, 0], v[:, 2]], f if turn > 0 else f[:, ::-1])
        a = np.radians(np.linspace(-22, 202, 30))
        for z, s in ((0.138, 1), (-0.080, -1)):
            v = np.concatenate([np.c_[r * np.cos(a), 0.012 + r * np.sin(a), 0 * a + z] for r in (0.0374, 0.0408)])
            i = np.arange(29)
            f = np.concatenate([np.stack([i, i + 30, i + 31], 1), np.stack([i, i + 31, i + 1], 1)])
            w.add(shell, v, np.tile([0, 0, float(s)], (60, 1)), v[:, :2], f if s > 0 else f[:, ::-1])
        for z in (-0.045, 0.050):
            with w.push(move(0, 0.0526, z) @ rot_x(-90)):
                w.extrude('steel', circle(0.0045, 10), 0, 0.003)
        # its face: a ring, a black pane, the lens and infrared lamps around it
        with w.push(move(0, 0.012, 0.104)):
            w.extrude(shell, circle(0.0335, 40), 0, 0.002)
            w.extrude('window', circle(0.0285, 40), 0.002, 0.0026)
            with w.push(rot_x(90)):
                w.lathe(dark, [(0.0165, 0.0026), (0.0165, 0.0040), (0.0125, 0.0040), (0.0105, 0.0030)], 36)
                w.lathe('lens', [(0.0108, 0.0030), (0.008, 0.0042), (0.004, 0.0049), (0.0, 0.0051)], 28)
            for k in range(14):
                t = 2 * math.pi * k / 14
                with w.push(move(0.0228 * math.cos(t), 0.0228 * math.sin(t), 0.0026)):
                    w.extrude('diode', circle(0.0024, 10), 0, 0.0006)
        # the cable: out of the back, a loop so that rain drips off, into the box from below
    tail = np.array([-0.036, 0.130, 0.122])
    w.tube(dark, bend([tail + (0.012, 0.004, 0.014), tail, (-0.052, 0.03, 0.098), (-0.046, -0.150, 0.100), (-0.012, -0.156, 0.060), (-0.010, -0.066, 0.034)], 0.045, 8), 0.0038, 10)
    with w.push(move(-0.010, -0.080, 0.034) @ rot_x(-90)):
        w.extrude(dark, circle(0.0095, 6), -0.0, 0.014)
    # two cable ties on the arm
    w.tube(dark, [(0.0135 * math.cos(t), 0.0135 * math.sin(t), 0.112) for t in np.linspace(0, 6.1, 20)], 0.0014, 6)


def age(s):
    import wear as a
    from type import write
    p = a.basics(s, 0.32)
    s.lay(s.of('window'), (0.006, 0.006, 0.007), 0.06, 0.0)
    s.lay(s.of('lens'), (0.010, 0.006, 0.020), 0.03, 0.0)
    s.lay(s.of('diode'), (0.10, 0.012, 0.010), 0.15, 0.0)
    s.glow = s.of('diode')[:, None] * np.array([0.30, 0.008, 0.004], np.float32)
    s.stamp(a.label(520, 150, lambda d, w, h: (write(d, '録画中', w / 2, 0, 92, '#26282c', middle=True, weight=700), write(d, 'REC 24H   NVC-2', w / 2, 98, 36, '#26282c', middle=True))), (0, -0.0475, 0.0592), (1, 0, 0), (0, 1, 0), 0.052, rough=0.4)
    hole = a.chips(s, p, seed=33, much=0.62, size=0.006)
    a.bleed(s, np.clip(hole + s.of('steel') * 0.5, 0, 1), 0.05, 0.8)
    s.lay(s.of('plastic'), (0.016, 0.017, 0.019), 0.5)
    a.grime(s, 1.0)
    a.dust(s, 1.2)
