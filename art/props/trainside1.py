"""The steel outside of a metro car between two doors. See train.md."""
from carriage import SCALE, Car, led, line_map, words
import numpy as np
from kit import move, rot_x

EYES = [((-1.3, 0.9, 3.0), (0.1, 1.15, 0), 40), ((0.9, 1.6, 1.6), (0.2, 1.7, 0), 46), ((-0.9, 0.3, 1.5), (-0.5, 0.1, 0), 42)]
BEVEL, NEAR, FAR, GLOW = 0.002, 0.04, 0.25, 2.6


def fill(me, w):
    a, g = me.outside(w, 3.8, 2.9)
    # where it goes: nobody knows who set this
    w.box('rubber#08090a', -0.62, 1.935, 0.055, 0.62, 2.185, 0.074, 0.006)
    me.sign(w, (0, 2.06, 0.0738), 1.18, 0.20, led('昨日', 'for Yesterday'), glow=0.75, rough=0.1, mat='plate#060504')
    me.sign(w, (-1.45, 2.06, 0.060), 0.30, 0.15, words('#d8d4c8', [('2号車', 0.06, 0.50, '#16171a', 800), ('Car 2', 0.62, 0.28, '#16171a', 600)]))
    me.sign(w, (1.40, 2.06, 0.060), 0.36, 0.12, words('#1d4f6a', [('弱冷房', 0.08, 0.46, '#ffffff', 700), ('Mild air', 0.60, 0.30, '#ffffff', 600)]), mat='plate#1d4f6a')
    me.sign(w, (-1.62, 0.79, 0.060), 0.30, 0.07, words('#c8ccce', [('環状 2027', 0.16, 0.62, '#16171a', 700)]), mat='plate#c8ccce')
    me.sign(w, (1.05, 0.79, 0.060), 0.52, 0.065, words('#c8ccce', [('窓から顔を出さないで  Keep your head in', 0.20, 0.52, '#a81a14', 600)]), mat='plate#c8ccce')
    me.sign(w, (-1.40, -0.20, 0.052), 0.26, 0.10, words('#c8a020', [('高電圧', 0.06, 0.48, '#16171a', 800), ('High voltage', 0.60, 0.30, '#16171a', 700)]), mat='plate#c8a020')
    # a socket for a shore cable, and a tap
    with w.push(move(0.62, -0.19, 0.052) @ rot_x(90)):
        w.lathe('bright', [(0.05, 0), (0.05, 0.012), (0.036, 0.014), (0.034, 0.006), (0, 0.006)], 24, crease=40)
    w.tube('pipe', [(1.30, LOW_, 0.07), (1.30, -0.10, 0.07), (1.30, -0.10, 0.045)], 0.009, 10)


LOW_ = -0.33
D = Car(fill, 201)
build, age = D.build, D.age
