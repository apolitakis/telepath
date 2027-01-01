"""A bay that copies memories onto tape: two reels behind glass, needles, rows of switches. See rack.md."""
import numpy as np
import stall as m_
from clerk import wave
from kit import ball, bend, move, rot_x, rot_z
from machine import F, H, SCALE, Bay

EYES = [((0.75, 1.62, 1.55), (0, 1.25, 0.25), 46), ((-0.25, 1.55, 1.05), (0, 1.45, 0.28), 46), ((0.5, 0.9, 1.3), (0, 0.55, 0.25), 48)]
BEVEL, NEAR, FAR, GLOW = 0.0015, 0.03, 0.12, 2.2


def fill(me, w):
    rng = me.rng
    # the reels, in a bay of their own, set back behind glass
    y0, y1 = 1.27, 1.80
    z = F - 0.085
    w.box('face#3a3f42', -0.288, y0, z - 0.004, 0.288, y1, z, 0.001)
    for s in (-1, 1):
        w.box('hull', min(s * 0.288, s * 0.282), y0, z, max(s * 0.288, s * 0.282), y1, F - 0.030)
    w.box('bright', -0.288, y0 - 0.004, z, 0.288, y0 + 0.004, F - 0.028, 0.001); w.box('bright', -0.288, y1 - 0.004, z, 0.288, y1 + 0.004, F - 0.028, 0.001)
    me.reel(w, -0.140, 1.645, z, 0.128, 0.92); me.reel(w, 0.140, 1.645, z, 0.128, 0.52)
    # the head, and the tape's way from one to the other
    w.box('face#8a8e90', -0.075, 1.330, z, 0.075, 1.400, z + 0.030, 0.004)
    w.box('bright', -0.022, 1.322, z, 0.022, 1.345, z + 0.024, 0.002)
    for x, y in ((-0.20, 1.36), (-0.115, 1.318), (0.115, 1.318), (0.20, 1.36)):
        with w.push(move(x, y, z) @ rot_x(90)):
            w.lathe('bright', [(0.013, 0), (0.013, 0.004), (0.009, 0.005), (0.009, 0.021), (0.013, 0.022), (0.013, 0.026), (0, 0.027)], 24, crease=40)
    way = [(-0.255, 1.60), (-0.212, 1.365), (-0.118, 1.308), (0, 1.316), (0.118, 1.308), (0.212, 1.365), (0.203, 1.62)]
    for a, b in zip(way[:-1], way[1:]):
        w.beam('band', (*a, z + 0.013), (*b, z + 0.013), 0.0012, 0.0125, up=(0, 0, 1))
    me.lamps.append(np.array([0, 1.79, z + 0.03]))
    w.tube('tube', [(-0.25, 1.787, z + 0.014), (0.25, 1.787, z + 0.014)], 0.005, 8)
    m_.card(w, 0.0, 1.355, z + 0.0302, '1968', '', ink='#1a1a1c', wide=0.080, tall=0.030, stem=0.0, lean=0)
    # above: a name plate and lamps
    f = me.face(w, 1.815, 0.19, 'face#24282a')
    me.gauge(w, -0.185, 1.91, f, 0.105, 0.072); me.gauge(w, -0.055, 1.91, f, 0.105, 0.072)
    for j in range(3):
        me.leds(w, 0.060, 1.875 + j * 0.034, f, 16, 0.0135)
    # below: a round eye with the wave, switches
    f = me.face(w, 1.03, 0.225, 'face#2c3032')
    w.box('case#141517', -0.265, 1.050, f, 0.02, 1.235, f + 0.008, 0.003)
    w.box('crt', -0.255, 1.060, f + 0.0075, 0.010, 1.225, f + 0.0086)
    me.screens.append((move(-0.1225, 1.1425, f + 0.0086), 0.262, 0.162, wave('写し 1968 → 2027', ['92 %', '誤り 0'], '#ffb050', '#a05a1c'), 'crt'))
    for j in range(3):
        for i in range(5):
            x, y = 0.062 + i * 0.047, 1.072 + j * 0.060
            with w.push(move(x, y, f) @ rot_x(90)):
                if j == 1:
                    w.lathe('black', [(0.014, 0), (0.013, 0.014), (0, 0.015)], 20, crease=40); w.box('ivory', -0.001, 0.0145, -0.013, 0.001, 0.0156, -0.003)
                else:
                    w.lathe('bright', [(0.0065, 0), (0.0065, 0.003), (0.004, 0.004)], 12, crease=40)
                    w.tube('bright', [(0, 0.003, 0), (0, 0.016, 0.005 * rng.choice([-1, 1]))], 0.002, 8)
            me.light(w, (x, y + 0.020, f), '#ff8a20' if rng.uniform() < 0.7 else '#30ff70', 0.0025)
    # boxes of spare reels with years on them, and one box out
    w.box('hull', -0.288, 0.62, -0.2, 0.288, 0.632, F - 0.04)
    x = -0.275
    for k in range(13):
        b = 0.034
        if k == 8:
            x += 0.052; continue
        tone = ('#6a5a30', '#4a2620', '#26303e', '#2c3a34')[(k * 7) % 4]
        out = 0.030 if k == 4 else float(rng.uniform(0, 0.006))
        w.box('file' + tone, x, 0.633, -0.02 + out, x + b - 0.002, 0.633 + 0.295, F - 0.075 + out, 0.002)
        m_.card(w, x + b / 2 - 0.001, 0.72, F - 0.0748 + out, str(1961 + k * 3), '', ink='#1a1a1c', wide=0.028, tall=0.075, stem=0.0, lean=0)
        x += b + 0.0045
    w.box('hull', -0.288, 0.945, -0.2, 0.288, 1.025, F - 0.042, 0.002)
    # a grille at the foot, where warm air comes out
    f = me.face(w, 0.10, 0.50, 'face#24282a')
    for k in range(20):
        w.box('black', -0.24, 0.135 + k * 0.0215, f - 0.001, 0.24, 0.146 + k * 0.0215, f + 0.0006)
        w.box('face#24282a', -0.24, 0.146 + k * 0.0215, f, 0.24, 0.1485 + k * 0.0215, f + 0.007)


D = Bay(fill, 71)
build, age = D.build, D.age


def panes(w):
    w.box('pane', -0.281, 1.275, F - 0.034, 0.281, 1.795, F - 0.032)
