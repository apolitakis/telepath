"""Eight seats of a metro car under a window, a rack over them, and who sat there. See train.md."""
import numpy as np
from carriage import SCALE, Car, poster, words
from kit import move, rot_x, rot_y

EYES = [((1.5, 1.45, -2.2), (0.0, 1.0, -0.2), 40), ((-0.7, 1.5, -1.5), (-0.6, 0.75, -0.25), 46), ((0.7, 1.55, -1.5), (0.5, 2.0, -0.2), 46)]
BEVEL, NEAR, FAR, GLOW = 0.002, 0.04, 0.20, 2.2


def fill(me, w):
    me.liner(w, 3.8, -1.45, 1.45)
    me.bench(w, -1.84, 8, odd=(5,))
    for x in (-1.865, 1.865):
        me.end_of_bench(w, x)
    me.rack(w, -1.86, 1.86)
    w.tube('pipe', [(0, 0.0, -0.56), (0, 1.965, -0.56), (0, 1.965, -0.375)][:2] + [(0, 1.99, -0.53), (0, 1.965, -0.375)], 0.0155, 14)
    me.blind(w, -1.45, 0.0, 0.34); me.blind(w, 0.0, 1.45, 0.06)
    w.box('bright', -0.014, 0.90, -0.072, 0.014, 1.85, -0.030, 0.003)
    for k, x in enumerate((-1.28, -0.64, 0.0, 0.64, 1.28)):
        w.box('bright', x - 0.290, 2.045, -0.064, x + 0.290, 2.275, -0.056, 0.002)
        me.sign(w, (x, 2.16, -0.063), 0.56, 0.21, poster((1, 4, 0, 7, 2)[k]), face='-z', rough=0.3, glow=0.05)
    me.sign(w, (-1.72, 1.50, -0.056), 0.14, 0.14, words('#a81a14', [('非常', 0.10, 0.38, '#ffffff', 800), ('Help', 0.56, 0.28, '#ffffff', 700)]), face='-z', mat='plate#a81a14')
    with w.push(move(-1.72, 1.36, -0.056) @ rot_x(-90)):
        w.lathe('bright', [(0.036, 0), (0.036, 0.008), (0.028, 0.010)], 24, crease=40); w.lathe('bulb#ff3a1c', [(0.024, 0.006), (0.022, 0.020), (0, 0.022)], 24, crease=40)
    me.sign(w, (1.72, 1.45, -0.056), 0.15, 0.20, words('#e8e4d8', [('足元', 0.07, 0.28, '#16171a', 800), ('注意', 0.34, 0.28, '#16171a', 800), ('Mind the heater', 0.72, 0.105, '#a81a14', 700)]), face='-z')
    # the last ones left these
    me.paper(w, (-1.15, 0.446, -0.30), turn=24, lean=2)
    me.umbrella(w, (0.92, 1.985, -0.24), turn=3, tone='#4a1a1a')
    me.case(w, (-0.95, 1.955, -0.235), turn=6)
    me.bundle(w, (-0.20, 1.952, -0.225), '#3a2452', 0.10)
    with w.push(move(0.90, 0.408, -0.30) @ rot_y(-20)):
        w.lathe('china#d8d4c8', [(0.026, 0), (0.036, 0.088), (0.038, 0.090), (0.034, 0.088), (0.026, 0.01), (0, 0.01)], 28, crease=60); w.lathe('tea', [(0.030, 0.035), (0, 0.035)], 24)


D = Car(fill, 203)
build, age = D.build, D.age
