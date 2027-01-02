"""Binoculars on a post that open for a coin. 0.5 x 1.6 x 0.6 m. One looks into them from -z, over the street at +z. See skywalk.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z, rounded

EYES = [((-1.0, 1.7, -1.5), (0, 0.9, 0), 44), ((0.35, 1.55, -0.75), (0, 1.33, 0), 46), ((0.8, 1.6, 1.2), (0, 1.25, 0), 42)]
TEAL = '#2f6f72'


def fill(me, w):
    w.box('tread', -0.26, 0, -0.52, 0.26, 0.15, -0.16, 0.006); w.box('yellow', -0.258, 0.1502, -0.522, 0.258, 0.1512, -0.49)
    w.lathe('lacquer' + TEAL, m_.soft([(0.19, 0), (0.19, 0.025), (0.12, 0.05), (0.075, 0.12), (0.062, 0.30), (0.062, 0.90), (0.085, 0.98), (0.085, 1.02)], 2) + [(0, 1.02)], 48, crease=50)
    for k in range(6):
        q = k * np.pi / 3
        with w.push(move(0.155 * np.cos(q), 0.030, 0.155 * np.sin(q))):
            w.lathe('bright', [(0.014, 0), (0.014, 0.010), (0, 0.012)], 6, crease=20)
    # the box that takes the coin
    w.box('lacquer' + TEAL, -0.085, 1.00, -0.090, 0.085, 1.17, 0.090, 0.014); w.box('bright', -0.055, 1.04, -0.096, 0.055, 1.14, -0.089, 0.003); w.box('black', -0.003, 1.075, -0.0975, 0.003, 1.115, -0.0955)
    me.sign(w, (0, 1.045 + 0.005, -0.0962), 0.09, 0.016, words('#e8e2d0', [('¥100', 0.1, 0.8, '#a81a14', 800)]), face='-z', mat='plate#e8e2d0', thick=0.0008)
    w.lathe('bright', [(0.045, 1.17), (0.045, 1.215), (0, 1.215)], 28, crease=40)
    # the head, with a brow and two cheeks, as all of them have
    with w.push(move(0, 1.34, 0) @ rot_x(7)):
        q = np.linspace(0, 2 * np.pi, 128, endpoint=False)
        shape = [(0.205 * np.sign(np.cos(a)) * abs(np.cos(a)) ** 0.62, 0.115 * np.sign(np.sin(a)) * abs(np.sin(a)) ** 0.75 - 0.022 * (1 - abs(np.cos(a)) ** 0.8) * (np.sin(a) < 0)) for a in q]
        w.extrude('lacquer' + TEAL, shape, -0.13, 0.13, 0.040)
        for s in (-1, 1):
            with w.push(move(s * 0.092, 0.005, 0.10) @ rot_x(90)):
                w.lathe('lacquer' + TEAL, [(0.082, 0), (0.084, 0.02), (0.080, 0.145), (0.086, 0.150), (0.086, 0.165), (0.074, 0.166), (0.072, 0.120)], 44, crease=40); w.lathe('lens#2a3a5a', [(0.073, 0.122), (0.04, 0.132), (0, 0.135)], 36)
            with w.push(move(s * 0.036, 0.018, -0.125) @ rot_x(-90)):
                w.lathe('rubber#101112', m_.soft([(0.030, 0), (0.028, 0.028), (0.034, 0.050), (0.030, 0.058), (0.019, 0.050), (0.018, 0.035)], 1), 30, crease=50); w.lathe('lens#3a4a66', [(0.0185, 0.036), (0, 0.036)], 24)
            w.tube('bright', bend([(s * 0.195, 0.0, 0.02), (s * 0.265, 0.0, 0.0), (s * 0.265, -0.02, -0.10), (s * 0.265, -0.03, -0.16)], 0.03, 5), 0.011, 12); w.tube('rubber#101112', [(s * 0.265, -0.017, -0.085), (s * 0.265, -0.031, -0.165)], 0.016, 14)
        me.sign(w, (0, -0.072, -0.1305), 0.17, 0.045, words('#16171a', [('昨日が 見えます', 0.06, 0.48, '#ffcf80', 800), ('See as far as yesterday', 0.60, 0.28, '#e8e2d0', 600)]), face='-z', mat='plate#16171a')
    me.light(w, (0.066, 1.15, -0.0915), '#30ff70', 0.0045)
    # somebody's chewing gum, and a ticket stuck under the plate
    ball(w, 'dot#e8a0b0', 0.008, (0.050, 0.86, -0.040), 9, (1, 0.8, 0.5))


D = Court(fill, 523)
build, age = D.build, D.age
