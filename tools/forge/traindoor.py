"""Doorways of a metro car, 1.40 m wide and 2.05 high, the middle of the wall at z = 0, outside +z. One stands open to the platform, one is shut toward the tunnel."""
import numpy as np
from carriage import ORANGE, Car, led, line_map, words
from kit import bend, move, rot_x, rounded


def over(me, w, show):
    """The beam over the door from inside: a display, the map of the line, a speaker."""
    w.box('liner', -0.74, 2.055, -0.150, 0.74, 2.33, -0.004, 0.006)
    w.box('rubber#08090a', -0.66, 2.185, -0.156, 0.30, 2.305, -0.148, 0.004)
    me.sign(w, (-0.18, 2.245, -0.156), 0.93, 0.105, show, glow=0.75, rough=0.1, face='-z', mat='plate#060504')
    me.sign(w, (-0.10, 2.118, -0.150), 1.10, 0.10, line_map(1), face='-z', rough=0.25)
    for j in range(5):
        for i in range(13):
            w.box('perf', 0.385 + i * 0.022, 2.195 + j * 0.022, -0.1508, 0.393 + i * 0.022, 2.203 + j * 0.022, -0.1495)
    me.light(w, (0.68, 2.245, -0.150), '#ff3a1c', 0.010)
    for s in (-1, 1):
        w.tube('pipe', bend([(s * 0.79, 0.62, -0.060), (s * 0.79, 0.64, -0.105), (s * 0.79, 1.70, -0.105), (s * 0.79, 1.72, -0.060)], 0.03, 4), 0.0125, 12)


def leaf(me, w, x0, x1, z, outer=True):
    """One half of a door with its window."""
    c, a = (x0 + x1) / 2, (x1 - x0) / 2 - 0.13
    for z0, z1, mat in ((z, z + 0.018, 'inox'), (z - 0.018, z, 'inox')):
        me.hole(w, mat, x0, x1, 0.012, 2.05, z0, z1, c - a, c + a, 0.92, 1.72)
    me.gasket(w, c - a, c + a, z - 0.018, 0.92, 1.72, 0.010, round_=0.06); me.gasket(w, c - a, c + a, z + 0.018, 0.92, 1.72, 0.010, round_=0.06)


def open_(me, w):
    # the sill people step over
    w.box('bright', -0.70, -0.030, -0.140, 0.70, 0.006, 0.135, 0.003)
    for k in range(9):
        w.box('bright', -0.69, 0.005, -0.120 + k * 0.022, 0.69, 0.0085, -0.110 + k * 0.022, 0.001)
    w.box('paint#c8a020', -0.70, 0.004, 0.095, 0.70, 0.0088, 0.130, 0.001)
    for s in (-1, 1):
        # the frame, and the leaf that waits in the wall with its rubber lip
        w.box('bright', s * 0.725 - 0.030, 0.0, -0.064, s * 0.725 + 0.030, 2.10, 0.068, 0.006)
        w.box('inox', min(s * 0.655, s * 0.700), 0.012, -0.020, max(s * 0.655, s * 0.700), 2.05, 0.020, 0.002)
        w.tube('rubber#101112', [(s * 0.655, 0.014, 0.0), (s * 0.655, 2.045, 0.0)], 0.018, 12)
        me.sign(w, (s * 0.677, 1.30, 0.020), 0.034, 0.22, lambda d, W, H: _tall(d, W, H), face='+z', mat='plate#c8a020')
    w.box('bright', -0.757, 2.035, -0.067, 0.757, 2.102, 0.071, 0.006)
    w.box('black', -0.70, 2.028, -0.012, 0.70, 2.037, 0.012)
    # outside over it: a strip against rain nobody gets down here, a lamp for an open door
    w.box('bright', -0.78, 2.118, 0.058, 0.78, 2.132, 0.100, 0.004)
    w.box('inox', -0.75, 2.10, 0.0, 0.75, 2.50, 0.060, 0.001)
    w.box('paint' + ORANGE, -0.75, 2.235, 0.0595, 0.75, 2.275, 0.0618)
    w.box('rubber#101112', -0.10, 2.155, 0.058, 0.10, 2.215, 0.078, 0.006); w.box('bulb#ffb04a', -0.085, 2.165, 0.076, 0.085, 2.205, 0.084, 0.004)
    w.box('skirt', -0.75, -0.35, 0.0, 0.75, -0.030, 0.045, 0.004)
    w.box('bright', -0.66, -0.20, 0.044, 0.66, -0.185, 0.125, 0.004)
    over(me, w, led('次は 昨日', 'Next: Yesterday'))


def _tall(d, w, h):
    from type import write
    d.rectangle((0, 0, w, h), '#c8a020')
    for k, t in enumerate('指に注意'):
        write(d, t, w / 2, h * (0.05 + k * 0.23), int(w * 0.72), '#16171a', weight=800, middle=True)


def shut(me, w):
    for s in (-1, 1):
        w.box('bright', s * 0.725 - 0.030, 0.0, -0.064, s * 0.725 + 0.030, 2.10, 0.0, 0.006)
        leaf(me, w, min(s * 0.012, s * 0.700), max(s * 0.012, s * 0.700), -0.020)
        w.tube('rubber#101112', [(s * 0.010, 0.014, -0.020), (s * 0.010, 2.045, -0.020)], 0.014, 10)
    w.box('bright', -0.757, 2.035, -0.067, 0.757, 2.102, 0.0, 0.006)
    w.box('bright', -0.70, -0.030, -0.140, 0.70, 0.006, 0.0, 0.003)
    w.box('liner', -0.75, 2.10, -0.056, 0.75, 2.33, -0.004, 0.002)
    W = words
    me.sign(w, (-0.35, 0.78, -0.038), 0.24, 0.16, W('#c8a020', [('指に注意', 0.10, 0.34, '#16171a', 800), ('Mind your fingers', 0.56, 0.19, '#16171a', 700)]), face='-z', mat='plate#c8a020')
    me.sign(w, (0.35, 1.80, -0.038), 0.34, 0.10, W('#d8d4c8', [('この扉は開きません', 0.10, 0.34, '#a81a14', 700), ('This door stays shut', 0.54, 0.28, '#16171a', 600)]), face='-z')
    me.sign(w, (0.36, 0.72, -0.038), 0.17, 0.24, W('#e8e2d0', [('猫', 0.03, 0.34, '#2a2420', 800), ('見ましたか', 0.42, 0.13, '#16171a', 700), ('Seen this cat?', 0.60, 0.10, '#a81a14', 700), ('昨日 Yesterday', 0.78, 0.09, '#4a4c52', 600)]), face='-z')
    over(me, w, led('環状線', 'Loop Line, all stops'))
