"""Hangs over the platform: the next trains on both sides, and a clock. See platform.md."""
import numpy as np
from carriage import SCALE, Car
from kit import bend, move, rot_x
from platform_ import dial, next_trains

EYES = [((-0.9, -0.5, 2.4), (0, 0, 0), 42), ((1.0, -0.3, 1.3), (1.1, 0.0, 0), 46)]
BEVEL, NEAR, FAR, GLOW = 0.002, 0.04, 0.20, 3.0


def fill(me, w):
    w.box('rubber#0c0d0e', -1.25, -0.24, -0.085, 0.85, 0.24, 0.085, 0.014)
    w.box('bright', -1.262, 0.222, -0.092, 0.862, 0.246, 0.092, 0.005); w.box('bright', -1.262, -0.246, -0.092, 0.862, -0.222, 0.092, 0.005)
    for f, s in (('+z', 1), ('-z', -1)):
        me.sign(w, (-0.20, 0, s * 0.085), 2.02, 0.42, next_trains, glow=0.8, rough=0.12, face=f, mat='plate#060504')
        me.sign(w, (1.10, 0, s * 0.090), 0.43, 0.43, dial(1, 7), glow=0.42, rough=0.1, face=f, mat='plate#ece8dc', disc=True)
    with w.push(move(1.10, 0, 0) @ rot_x(90)):
        w.lathe('bright', [(0.205, -0.098), (0.222, -0.098), (0.222, 0.098), (0.205, 0.098), (0.205, 0.088)], 56, crease=40)
    w.box('bright', 0.84, -0.03, -0.03, 0.90, 0.03, 0.03)
    for x in (-1.0, 0.6, 1.10):
        w.tube('pipe', [(x, 0.20, 0), (x, 0.70, 0)], 0.017, 14)
        with w.push(move(x, 0.70, 0) @ rot_x(180)):
            w.lathe('bright', [(0.050, 0), (0.050, 0.008), (0.026, 0.014)], 24, crease=40)
    w.tube('black', bend([(-0.96, 0.70, 0.02), (-0.95, 0.50, 0.03), (-0.97, 0.24, 0.02)], 0.1, 5), 0.006, 8)
    for s in (-1, 1):
        for x in (-1.20, 0.80):
            me.domes(w, [(x, y, s * 0.0855) for y in (-0.19, 0.19)], 0.006, 'bright', 'z' if s > 0 else '-z')


D = Car(fill, 221)
build, age = D.build, D.age
