"""The Registry's detector: an arch to walk through, lamps by height, and a mat with feet on it. 1.1 x 2.3 x 0.7 m. Front at -z. See registry.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z
from registry import BLUE, INK, PALE, plate

EYES = [((-1.5, 1.7, -2.6), (0, 1.15, 0), 46), ((-0.35, 1.9, -1.2), (0, 2.0, 0), 46), ((1.25, 1.2, -1.3), (0.45, 1.0, 0), 46)]


def fill(me, w):
    for s in (-1, 1):
        # a post like a slab, a strip of lamps up its front edge, rubber at the foot
        w.box('black', s * 0.47 - 0.060, 0, -0.33, s * 0.47 + 0.060, 0.10, 0.33, 0.006); w.box('dot' + PALE, s * 0.47 - 0.052, 0.10, -0.31, s * 0.47 + 0.052, 2.02, 0.31, 0.014)
        w.box('dot#2c2f36', s * 0.47 - 0.054, 0.16, -0.20, s * 0.47 + 0.054, 1.96, 0.20, 0.004)
        for z in (-0.318, 0.318):
            w.box('black', s * 0.47 - 0.020, 0.14, z - 0.006, s * 0.47 + 0.020, 1.98, z + 0.006, 0.003)
            for k in range(12):
                hot = z < 0 and s > 0 and k == 7
                y = 0.22 + 0.148 * k; w.box('lens' + ('#ff4028' if hot else BLUE), s * 0.47 - 0.010, y, z - 0.0085, s * 0.47 + 0.010, y + 0.110, z + 0.0085, 0.002)
        # numbers of the zones, so that a guard can say where
        for k in range(6):
            plate(me, w, (s * 0.506, 0.35 + 0.28 * k, -0.3105), 0.022, 0.030, [(str(k + 1), 0.05, 0.85, INK, 800)], PALE)
        for z in (-0.25, 0.25):
            for y in (0.13, 1.99):
                with w.push(move(s * (0.47 + 0.052), y, z) @ rot_z(-90 * s)):
                    w.lathe('bright', [(0.010, 0), (0.008, 0.003), (0, 0.004)], 12, crease=60)
    # the beam with its brain: a sign, a counter, a lamp, an aerial nobody can explain
    w.box('dot' + PALE, -0.53, 2.02, -0.32, 0.53, 2.28, 0.32, 0.018); w.box('dot#2c2f36', -0.50, 2.045, -0.326, 0.50, 2.255, -0.318, 0.004)
    me.sign(w, (0.10, 2.15, -0.3265), 0.76, 0.185, words('#0c1030', [('思い出をお出しください', 0.08, 0.42, '#ffffff', 800), ('Please remove all memories', 0.60, 0.28, '#b8c0ff', 700)]), face='-z', glow=0.9, rough=0.3, mat='plate#0c1030', thick=0.001)
    me.sign(w, (-0.385, 2.15, -0.3265), 0.18, 0.185, words('#060504', [('本日 Today', 0.10, 0.17, '#ffb060', 700), ('4217', 0.36, 0.42, '#ff8a30', 800), ('忘 0', 0.80, 0.14, '#ffb060', 700)]), face='-z', glow=0.9, rough=0.3, mat='plate#060504', thick=0.001)
    me.sign(w, (0, 2.15, 0.3205), 0.90, 0.17, words(PALE, [('ありがとうございました', 0.10, 0.42, INK, 800), ('You may have them back on your way out', 0.62, 0.26, INK, 700)]), face='+z', rough=0.45, mat='plate' + PALE, thick=0.001)
    me.lamps.append(np.array([0, 2.0, -0.55]))
    with w.push(move(0.36, 2.28, 0.05)):
        w.lathe('black', [(0.038, 0), (0.038, 0.018), (0.032, 0.022)], 26, crease=35); w.lathe('lens' + BLUE, m_.soft([(0.030, 0.020), (0.030, 0.060), (0.022, 0.074), (0, 0.077)], 2), 26)
    w.box('dot#2c2f36', -0.40, 2.28, -0.14, 0.02, 2.345, 0.16, 0.010)
    for k in range(8):
        w.box('black', -0.37 + 0.040 * k, 2.343, -0.10, -0.352 + 0.040 * k, 2.3465, 0.12)
    for x in (-0.34, -0.06):
        w.tube('brass', [(x, 2.345, 0.10), (x, 2.53, 0.10)], 0.0035, 8); ball(w, 'brass', 0.011, (x, 2.535, 0.10), 14)
    t = np.linspace(0, 1, 50)
    w.tube('brass', [(-0.34 + 0.28 * q, 2.47 + 0.012 * np.sin(q * 50), 0.10 + 0.012 * np.cos(q * 50)) for q in t], 0.0022, 6)
    # wires that go up inside a hose, a mat with two soles
    w.tube('rubber#26282c', bend([(0.47, 0.10, 0.325), (0.47, 0.05, 0.36), (0.56, 0.018, 0.42), (0.86, 0.016, 0.46)], 0.05, 7), 0.011, 10)
    w.box('rubber#33363c', -0.40, 0, -0.34, 0.40, 0.007, 0.34, 0.003)
    for k in range(13):
        w.box('rubber#26282c', -0.385, 0.0065, -0.325 + 0.0515 * k, 0.385, 0.0095, -0.300 + 0.0515 * k, 0.001)
    for s in (-1, 1):
        with w.push(move(0.085 * s, 0.0098, 0.0) @ rot_y(7 * s)):
            sole = [(0.048 * np.cos(a) * (1 if np.sin(a) > 0 else 0.84), 0.078 + 0.066 * np.sin(a)) for a in np.linspace(-0.35, 3.49, 18)] + [(0.034 * np.cos(a), -0.092 + 0.036 * np.sin(a)) for a in np.linspace(3.14, 6.28, 12)]
            with w.push(rot_x(-90)):
                w.extrude('dot#e8c020', sole, 0, 0.0012, 0)
    # a paper that somebody taped to the post: what has been handed in this week
    with w.push(move(-0.4185, 1.28, 0.02) @ rot_z(-2)):
        me.sign(w, (0, 0, 0), 0.20, 0.28, words('#f2eee0', [('お忘れ物 Left here', 0.05, 0.085, INK, 800), ('・母の番号', 0.22, 0.070, INK, 600), ("Mother's number", 0.30, 0.055, INK, 600), ('・約束 二件', 0.42, 0.070, INK, 600), ('Two promises', 0.50, 0.055, INK, 600), ('・名前', 0.62, 0.070, '#a81a14', 700), ('Somebody’s name', 0.70, 0.055, '#a81a14', 600), ('窓口3 Desk 3', 0.86, 0.065, INK, 700)]), face='+x', rough=0.8, mat='plate#f2eee0', thick=0.0006)


D = Court(fill, 709)
build, age = D.build, D.age
