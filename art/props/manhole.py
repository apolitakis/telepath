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
