"""The steel outside of a metro car at its end. See train.md."""
from carriage import SCALE, Car, words
from kit import move

EYES = [((-0.9, 1.0, 2.6), (0.0, 1.15, 0), 40), ((0.8, 1.5, 1.4), (0.3, 1.5, 0), 46)]
BEVEL, NEAR, FAR, GLOW = 0.002, 0.04, 0.25, 2.6


def scrawl(d, w, h):
    from type import write
    write(d, 'まだ帰らない', w / 2, h * 0.05, int(h * 0.52), '#c8ccc8', 'yuji-mai', 400, middle=True); write(d, 'not going home yet', w / 2, h * 0.64, int(h * 0.24), '#c8ccc8', 'yuji-mai', 400, middle=True)


def fill(me, w):
    a, g = me.outside(w, 2.6, 1.7, shows=False)
    me.sign(w, (-1.06, 1.60, 0.060), 0.22, 0.22, words('#1d4f6a', [('優先席', 0.16, 0.30, '#ffffff', 700), ('Priority', 0.54, 0.19, '#ffffff', 600), ('seats', 0.72, 0.19, '#ffffff', 600)]), mat='plate#1d4f6a')
    me.sign(w, (1.02, 0.79, 0.060), 0.30, 0.065, words('#c8ccce', [('クハ 27-04', 0.16, 0.62, '#16171a', 700)]), mat='plate#c8ccce')
    # steps for whoever climbs up, and a lamp that says a door is open
    for y in (-0.24, 0.10, 0.44):
        w.tube('pipe', [(1.16, y, 0.055), (1.16, y, 0.105), (0.92, y, 0.105), (0.92, y, 0.055)], 0.009, 10)
    w.box('rubber#101112', 0.98, 2.06, 0.055, 1.10, 2.18, 0.080, 0.006); w.box('bulb#ff5a1c', 1.00, 2.08, 0.078, 1.08, 2.16, 0.086, 0.004)


D = Car(fill, 202)
build = D.build


def age(s):
    import numpy as np
    import wear as a
    D.age(s)
    # marker on steel, half cleaned off
    keep = s.of('inox') * (0.35 + 0.65 * a.step(0.3, 0.6, s.noise(0.10, 77)))
    s.stamp(a.label(900, 420, scrawl), (0.02, 0.250, 0.06), (1, 0.03, 0), (-0.03, 1, 0), 0.80, depth=0.03, rough=0.4, wear=keep)
