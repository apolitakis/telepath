"""A cast iron cover, 650 mm, in its frame. See manhole.md."""
import math
import numpy as np
from kit import circle, move, rot_x


def build(w):
    iron = 'steel#6e655c'
    w.lathe(iron, [(0.325, -0.02), (0.325, 0.003), (0.328, 0.005), (0.375, 0.005), (0.378, 0.002), (0.378, -0.02)], 64)
    w.lathe(iron, [(0.321, -0.02), (0.321, 0.002), (0.318, 0.004), (0.30, 0.004), (0.298, 0.0), (0, 0.0)], 64)
    # raised studs in rings, a plate in the middle, two holes for the hook
    for ring, n in ((0.10, 12), (0.145, 18), (0.19, 24), (0.235, 30), (0.277, 36)):
        for k in range(n):
            a = 2 * math.pi * (k + 0.5 * (n % 4 == 2)) / n
            with w.push(move(ring * math.cos(a), 0, ring * math.sin(a))):
                w.lathe(iron, [(0.0135, 0), (0.0115, 0.0045), (0.0, 0.005)], 10)
    w.lathe(iron, [(0.066, 0.0), (0.064, 0.005), (0.0, 0.005)], 32)
    for s in (-1, 1):
        with w.push(move(s * 0.255, 0.0052, 0) @ rot_x(-90)):
            w.extrude('black', circle(0.012, 12), 0, 0.0005)


EYES = [((0.35, 0.75, 0.85), (0, 0, 0), 45)]
BEVEL = 0.0015
NEAR = 0.012


def age(s):
    import wear as a
    from wear import step
    a.basics(s)
    n = s.noise(0.02, 201)
    top = step(0.0025, 0.0045, s.P[:, 1])
    s.lay(1.0, (0.075, 0.062, 0.052), 0.62, 0.55)
    s.high += (s.noise(0.003, 202) - 0.5) * 0.0006
    a.rust(s, step(0.45, 0.65, n) * (1 - top), 203)
    s.lay(top * (0.5 + 0.5 * s.noise(0.2, 204)), (0.30, 0.28, 0.26), 0.30, 1.0)
    s.lay(s.hollow * 0.9 + (1 - top) * 0.25 * s.noise(0.008, 205), (0.030, 0.026, 0.021), 0.9, 0.0)
