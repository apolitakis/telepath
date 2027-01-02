"""A parking meter with two heads on one pipe. 0.45 x 1.45 x 0.25 m. Front at -z. See sidewalks.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z, sag

EYES = [((-0.9, 1.5, -1.5), (0, 0.85, 0), 46), ((0.1, 1.4, -0.75), (0, 1.25, 0), 46), ((0.8, 1.5, 0.9), (0, 1.1, 0), 44)]
SKIN = '#5a6268'


def head(me, w, red):
    """A gray egg of cast iron with a window on top."""
    with w.push(move(0, 0.10, 0)):
        w.lathe('lacquer' + SKIN, m_.soft([(0, -0.105), (0.045, -0.100), (0.062, -0.070), (0.078, 0.0), (0.080, 0.060), (0.072, 0.068)], 2), 44, crease=60)
        w.lathe('steel', [(0.074, 0.062), (0.084, 0.064), (0.084, 0.078), (0.074, 0.080)], 44, crease=35)
        # the dome: dark glass with a dial behind it, and the flag that says it is over
        ball(w, 'glaze#12181c', 0.0725, (0, 0.078, 0), 34, (1, 1.05, 1))
    with w.push(move(0, 0.2235, -0.0565) @ rot_x(39)):
        me.sign(w, (0, 0, -0.0022), 0.052, 0.036, words('#e8e4d8', [('時間切れ EXPIRED' if red else '0 15 30 45 60', 0.10, 0.26, '#c81c14' if red else '#16171a', 800), ('考えすぎ Overthinking' if red else '残り 41 min', 0.48, 0.30, '#16171a', 700)]), face='-z', glow=0.25, rough=0.2, mat='plate#e8e4d8', thick=0.001)
    # its face: a slot, a knob to turn, a card, a door for coins with a lock
    w.box('steel', -0.046, 0.055, -0.083, 0.046, 0.150, -0.050, 0.010)
    w.box('black', -0.022, 0.136, -0.0842, 0.008, 0.139, -0.082); w.box('black', -0.030, 0.064, -0.0842, 0.030, 0.0665, -0.082)
    with w.push(move(0.0, 0.103, -0.083) @ rot_x(-90)):
        w.lathe('bright', m_.soft([(0.020, 0), (0.020, 0.006), (0.014, 0.010), (0, 0.011)], 1), 28); w.box('bright', -0.022, 0.006, -0.005, 0.022, 0.021, 0.005, 0.003)
    me.sign(w, (0.030, 0.138, -0.0835), 0.020, 0.014, words('#e8c020', [('¥', 0.1, 0.8, '#16171a', 800)]), face='-z', mat='plate#e8c020', thick=0.0004)
    me.sign(w, (0, 0.022, -0.0715), 0.070, 0.036, words('#16335a', [('駐車 PARK', 0.14, 0.42, '#f4f0e4', 800), ('2 h max', 0.62, 0.26, '#f4f0e4', 700)]), face='-z', rough=0.35, mat='plate#16335a', thick=0.0006)
    with w.push(move(0, 0.075, 0.078) @ rot_x(90)):
        w.lathe('steel', [(0.030, 0), (0.030, 0.006), (0.022, 0.008), (0, 0.008)], 28, crease=35); w.lathe('black', [(0.008, 0.008), (0.008, 0.0095), (0, 0.0095)], 16, crease=35)


def fill(me, w):
    w.lathe('plaster#8a8c88', m_.soft([(0.095, 0), (0.090, 0.012), (0.045, 0.022)], 1), 36, crease=60); w.lathe('steel', [(0.044, 0.018), (0.044, 0.045), (0.032, 0.050)], 32, crease=40)
    w.tube('steel', [(0, 0.02, 0), (0, 0.99, 0)], 0.030, 28)
    # two straps, a flyer on a string, a lock without its bicycle
    for y in (0.32, 0.72):
        w.lathe('bright', [(0.0305, y), (0.033, y + 0.001), (0.033, y + 0.019), (0.0305, y + 0.020)], 28, crease=35); w.box('bright', -0.007, y - 0.002, -0.043, 0.007, y + 0.022, -0.030, 0.002)
    w.tube('dot#2a6a4a', [(0.060 * np.cos(a) + 0.018, 0.060 + 0.030 * np.sin(a * 0.5), 0.075 * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 30, endpoint=False)], 0.0075, 10, closed=True)
    w.box('black', 0.055, 0.045, -0.030, 0.095, 0.080, 0.030, 0.006)
    def curl(p, u, t):
        return p + np.stack([0 * u, 0 * u, -0.016 * (1 - t) ** 2 - 0.9 * (u - 0.5) ** 2 * 0.05], 1)
    w.grid('paper#e0dac8', (0.055, 0.50, -0.036), (-0.055, 0.50, -0.036), (0.055, 0.655, -0.036), 10, 10, bend=curl); w.twin('paper#e0dac8', 0.0006)
    with w.push(move(0, 0.600, -0.0490) @ rot_x(4.5)):
        me.sign(w, (0, 0, 0), 0.094, 0.090, words('#e0dac8', [('迷い猫', 0.05, 0.30, '#16171a', 800), ('LOST CAT', 0.40, 0.22, '#c81c14', 800), ('He knows who you are', 0.72, 0.13, '#16171a', 600)]), face='-z', rough=0.9, mat='plate#e0dac8', thick=0.0004)
    # the yoke, and two heads that look a little apart
    w.lathe('lacquer' + SKIN, m_.soft([(0.034, 0.97), (0.042, 0.985), (0.042, 1.03), (0.030, 1.045), (0, 1.046)], 1), 30)
    w.tube('lacquer' + SKIN, bend([(-0.115, 1.115, 0), (-0.115, 1.03, 0), (0.115, 1.03, 0), (0.115, 1.115, 0)], 0.05, 7), 0.024, 18)
    for s in (-1, 1):
        with w.push(move(s * 0.115, 1.105, 0) @ rot_y(s * 9)):
            head(me, w, s > 0)


D = Court(fill, 552)
build, age = D.build, D.age
