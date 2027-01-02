"""The Registry's X-ray for bags: a tunnel over a belt, rollers at both ends, trays, a screen on an arm. 2.7 x 1.75 x 0.95 m, the belt runs along x. Front at -z. See registry.md."""
import numpy as np
import stall as m_
from bank import jar
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z
from registry import BLUE, INK, PALE, castor, plate

EYES = [((-1.9, 1.75, -2.4), (0, 0.75, 0), 46), ((-0.85, 1.75, -1.25), (-0.35, 1.25, -0.1), 48), ((1.55, 1.35, -1.25), (0.75, 0.75, 0), 46)]


def xray(d, w, h):
    """What the machine sees: a suitcase in false colors, and in it a summer."""
    from type import write
    d.rectangle((0, 0, w, h), '#f2f4ec')
    for k in range(4):
        d.rounded_rectangle((w * 0.10 + k * 3, h * 0.20 + k * 3, w * 0.72 - k * 3, h * 0.80 - k * 3), radius=int(h * 0.07), outline=('#3a8a5a', '#58a878', '#88c8a0', '#b8e0c8')[k], width=4)
    d.rounded_rectangle((w * 0.32, h * 0.12, w * 0.50, h * 0.21), radius=int(h * 0.03), outline='#2a4a8a', width=8)
    # a shirt, a comb, keys
    d.polygon([(w * 0.14, h * 0.36), (w * 0.22, h * 0.28), (w * 0.34, h * 0.28), (w * 0.42, h * 0.36), (w * 0.38, h * 0.42), (w * 0.35, h * 0.38), (w * 0.35, h * 0.68), (w * 0.21, h * 0.68), (w * 0.21, h * 0.38), (w * 0.18, h * 0.42)], fill='#f0c890', outline='#e0a050')
    for k in range(9):
        d.line((w * (0.16 + 0.012 * k), h * 0.70, w * (0.16 + 0.012 * k), h * 0.76), fill='#e0a050', width=3)
    d.ellipse((w * 0.44, h * 0.66, w * 0.49, h * 0.74), outline='#1a3a8a', width=5); d.line((w * 0.49, h * 0.70, w * 0.56, h * 0.72), fill='#1a3a8a', width=6)
    # the jar, dense as metal, with the sun and the sea in it
    d.rounded_rectangle((w * 0.48, h * 0.28, w * 0.66, h * 0.62), radius=int(h * 0.03), fill='#a8b8e8', outline='#12246a', width=7); d.rectangle((w * 0.47, h * 0.26, w * 0.67, h * 0.31), fill='#12246a'); d.rectangle((w * 0.47, h * 0.59, w * 0.67, h * 0.64), fill='#12246a')
    d.ellipse((w * 0.535, h * 0.35, w * 0.605, h * 0.46), fill='#f07028')
    for k in range(3):
        d.line([(w * (0.495 + 0.0155 * i), h * (0.49 + 0.032 * k) + (h * 0.008 if i % 2 else -h * 0.008)) for i in range(11)], fill='#1a5ab0', width=4)
    d.rectangle((w * 0.45, h * 0.23, w * 0.69, h * 0.67), outline='#d02018', width=6)
    write(d, '夏 Summer?', w * 0.455, h * 0.145, int(h * 0.065), '#d02018', weight=800)
    d.rectangle((w * 0.76, 0, w, h), fill='#12161e')
    for k, (a, t) in enumerate((('検査 Scan', '#ffffff'), ('04217', '#7f8cff'), ('衣類 1', '#f0c890'), ('鍵 1', '#88a8ff'), ('記憶 1', '#ff6050'), ('申告なし', '#ff6050'), ('Undeclared', '#ff6050'))):
        write(d, a, w * 0.775, h * (0.06 + 0.115 * k), int(h * 0.058), t, weight=700)


def rays(d, w, h):
    from type import write
    d.rectangle((0, 0, w, h), '#f0c020'); d.rectangle((w * 0.02, h * 0.02, w * 0.98, h * 0.98), outline=INK, width=max(3, int(w * 0.02)))
    x, y, a = w * 0.5, h * 0.34, h * 0.24
    for k in range(3):
        d.pieslice((x - a, y - a, x + a, y + a), 60 + 120 * k, 120 + 120 * k, fill=INK)
    d.ellipse((x - a * 0.30, y - a * 0.30, x + a * 0.30, y + a * 0.30), fill='#f0c020'); d.ellipse((x - a * 0.18, y - a * 0.18, x + a * 0.18, y + a * 0.18), fill=INK)
    write(d, '思い出線', x, h * 0.64, int(h * 0.15), INK, weight=800, middle=True); write(d, 'Nostalgia rays', x, h * 0.82, int(h * 0.10), INK, weight=700, middle=True)


def rollers(w, x0, x1, y, z=0.30):
    n = int(round((x1 - x0) / 0.055))
    for k in range(n):
        x = x0 + (k + 0.5) * (x1 - x0) / n
        w.tube('bright', [(x, y - 0.022, -z), (x, y - 0.022, z)], 0.020, 14)
    for s in (-1, 1):
        w.box('steel', x0, y - 0.085, s * (z + 0.022) - 0.020, x1, y + 0.012, s * (z + 0.022) + 0.020, 0.004)


def fill(me, w):
    r = me.rng
    Y = 0.62
    # a cabinet under the belt, the tunnel over it with its corners cut, blue light along its foot
    w.box('black', -0.72, 0.06, -0.40, 0.72, 0.10, 0.40); w.box('dot#3a3d44', -0.74, 0.10, -0.43, 0.74, 0.54, 0.43, 0.010)
    for s in (-1, 1):
        for x in (-0.37, 0.37):
            w.box('dot#484c54', x - 0.345, 0.13, s * 0.436 - 0.006, x + 0.345, 0.51, s * 0.436 + 0.006, 0.005); w.box('bright', x + 0.27, 0.30, s * 0.444 - 0.004, x + 0.30, 0.36, s * 0.444 + 0.004, 0.003)
    for k in range(10):
        w.box('black', -0.62 + 0.034 * k, 0.18, -0.4435, -0.602 + 0.034 * k, 0.30, -0.441)
    shape = [(-0.43, 0.54), (-0.43, 1.18), (-0.33, 1.30), (0.33, 1.30), (0.43, 1.18), (0.43, 0.54), (0.315, 0.54), (0.315, 1.10), (-0.315, 1.10), (-0.315, 0.54)]
    with w.push(rot_y(90)):
        w.extrude('dot' + PALE, shape[::-1], -0.70, 0.70, 0.006)
        for s in (-1, 1):
            inner = [(-0.445, 0.54), (-0.445, 1.187), (-0.338, 1.316), (0.338, 1.316), (0.445, 1.187), (0.445, 0.54), (0.30, 0.54), (0.30, 1.085), (-0.30, 1.085), (-0.30, 0.54)]
            w.extrude('dot#2c2f36', inner[::-1], s * 0.72 - 0.03, s * 0.72 + 0.03, 0.006)
    w.tube('lens' + BLUE, [(-0.69, 0.552, -0.436), (0.69, 0.552, -0.436)], 0.0055, 8)
    plate(me, w, (0.20, 0.90, -0.4305), 0.74, 0.30, [('手荷物検査', 0.08, 0.36, INK, 800), ('Bag check', 0.50, 0.24, INK, 700), ('記憶は申告してください · Declare all memories', 0.80, 0.11, '#a01a14', 700)], PALE)
    me.sign(w, (-0.46, 0.92, -0.4305), 0.24, 0.24, rays, face='-z', rough=0.45, mat='plate#f0c020', thick=0.0012)
    # the belt, and curtains of lead and rubber in both mouths
    w.box('rubber#1c1d20', -0.80, Y - 0.020, -0.275, 0.80, Y, 0.275, 0.006); w.box('steel', -0.80, Y - 0.07, -0.30, 0.80, Y - 0.022, 0.30, 0.003)
    for x in (-0.80, 0.80):
        w.tube('rubber#1c1d20', [(x, Y - 0.030, -0.275), (x, Y - 0.030, 0.275)], 0.030, 18)
    for s in (-1, 1):
        for k in range(9):
            z = -0.262 + 0.0655 * k; lean = 0.10 if (s > 0 and 2 <= k <= 6) else 0.012 * ((k * 7) % 3)
            with w.push(move(s * 0.745, 1.085, z) @ rot_z(s * lean * 57)):
                w.box('rubber#2a2d2c', -0.002, -0.445 + (0.05 if lean > 0.05 else 0), -0.031, 0.002, 0, 0.031, 0.001)
    # rollers before and after, on legs
    for s in (-1, 1):
        rollers(w, *(sorted((s * 0.84, s * 1.34))), Y)
        for z in (-0.32, 0.32):
            w.tube('steel', [(s * 1.28, 0.02, z), (s * 1.28, Y - 0.08, z)], 0.016, 12)
            with w.push(move(s * 1.28, 0, z)):
                w.lathe('rubber#26282c', [(0, 0), (0.030, 0), (0.026, 0.020), (0, 0.022)], 20, crease=35)
        w.tube('steel', [(s * 1.28, 0.16, -0.32), (s * 1.28, 0.16, 0.32)], 0.010, 10); w.box('steel', s * 1.345 - 0.008, Y - 0.085, -0.34, s * 1.345 + 0.008, Y + 0.030, 0.34, 0.003)
    # trays: one with shoes, a belt and a jar on its way in, three in a stack that came out
    def tray(tone='#8a8f9a'):
        w.box('rubber' + tone, -0.20, 0, -0.25, 0.20, 0.006, 0.25, 0.002)
        for a, b, c, d in ((-0.215, -0.262, 0.215, -0.250), (-0.215, 0.250, 0.215, 0.262), (-0.215, -0.262, -0.203, 0.262), (0.203, -0.262, 0.215, 0.262)):
            w.box('rubber' + tone, a, 0, b, c, 0.085, d, 0.004)
    with w.push(move(-1.06, Y, 0.0) @ rot_y(4)):
        tray()
        for s in (-1, 1):
            with w.push(move(-0.09 + 0.045 * s, 0.006, -0.10) @ rot_y(6 * s)):
                ball(w, 'glaze#1c1512', 0.040, (0, 0.020, 0.055), 20, (0.85, 0.75, 1.5)); ball(w, 'glaze#1c1512', 0.036, (0, 0.034, -0.040), 20, (0.9, 1.1, 1.1)); w.box('rubber#101010', -0.034, 0, -0.078, 0.034, 0.008, 0.112, 0.003)
        t = np.linspace(0, 1, 60)
        w.tube('glaze#3a2416', [((0.018 + 0.030 * q) * np.cos(q * 15) + 0.10, 0.022, (0.018 + 0.030 * q) * np.sin(q * 15) - 0.13) for q in t], 0.0055, 8); w.box('brass', 0.135, 0.010, -0.158, 0.165, 0.034, -0.150, 0.002)
        with w.push(move(0.09, 0.006, 0.10)):
            jar(w, 0.17, 0.040)
        with w.push(move(-0.09, 0.010, 0.17) @ rot_y(20)):
            w.box('glaze#14161a', -0.036, 0, -0.072, 0.036, 0.008, 0.072, 0.004); w.box('lens#2a3a5a', -0.032, 0.0075, -0.066, 0.032, 0.0084, 0.066)
    for k in range(4):
        with w.push(move(1.07 + 0.008 * (k % 2), Y + 0.022 * k, 0.01 * (k % 3)) @ rot_y(-3 + 2.2 * k)):
            tray(('#8a8f9a', '#8a8f9a', '#6a7488', '#8a8f9a')[k])
    # a lamp that turns when it finds something, an arm with the screen, its keys on a shelf
    with w.push(move(-0.55, 1.30, 0.20)):
        w.lathe('black', [(0.045, 0), (0.045, 0.022), (0.038, 0.026)], 28, crease=35); w.lathe('lens#ff5028', m_.soft([(0.036, 0.024), (0.036, 0.080), (0.028, 0.096), (0, 0.100)], 2), 28)
    w.tube('bright', bend([(0.05, 1.30, 0.10), (0.05, 1.46, 0.10), (0.05, 1.50, 0.02)], 0.04, 6), 0.016, 14)
    with w.push(move(0.05, 1.555, -0.03) @ rot_x(-10)):
        w.box('dot#1c1e22', -0.30, -0.18, -0.020, 0.30, 0.18, 0.020, 0.008); w.box('black', -0.10, -0.08, 0.02, 0.10, 0.08, 0.045, 0.006)
        me.sign(w, (0, 0.006, -0.0205), 0.57, 0.325, xray, face='-z', glow=0.85, rough=0.2, mat='plate#12161e', thick=0.001)
        me.light(w, (0.27, -0.170, -0.021), '#40ff90', 0.004)
    me.lamps.append(np.array([0.05, 1.50, -0.30]))
    with w.push(move(0.05, 1.318, -0.20) @ rot_x(-8)):
        w.box('dot#26282e', -0.22, 0, -0.085, 0.22, 0.016, 0.085, 0.005)
        for i in range(10):
            for j in range(4):
                tone = '#b82a20' if (i, j) == (0, 0) else '#2a8a4a' if (i, j) == (1, 0) else '#7f8cff' if j == 3 else '#d8d8dc'
                w.box('dot' + tone, 0.196 - 0.040 * i - 0.016, 0.0155, 0.062 - 0.040 * j - 0.015, 0.196 - 0.040 * i + 0.016, 0.0235, 0.062 - 0.040 * j + 0.015, 0.002)
    # a mug that left rings, a cable that somebody taped down, a card for whoever works it
    with w.push(move(-0.27, 1.318, -0.12)):
        w.lathe('glaze#f0f0ec', m_.soft([(0, 0), (0.036, 0), (0.040, 0.02), (0.040, 0.088), (0.037, 0.088), (0.036, 0.02), (0, 0.016)], 1), 32); w.lathe('glaze#3a2010', [(0.0365, 0.066), (0, 0.066)], 28); w.tube('glaze#f0f0ec', bend([(0.038, 0.072, 0), (0.066, 0.068, 0), (0.064, 0.028, 0), (0.038, 0.024, 0)], 0.016, 5), 0.005, 9)
    w.tube('black', bend([(0.60, 0.16, 0.43), (0.60, 0.16, 0.50), (0.60, 0.012, 0.52), (0.95, 0.010, 0.56), (1.30, 0.010, 0.50)], 0.06, 7), 0.008, 9)
    for x in (0.80, 1.10):
        w.box('paper#e8c020', x - 0.025, 0.0, 0.47, x + 0.025, 0.0205, 0.62, 0.002)
    for s in (-1, 1):
        for z in (-0.33, 0.33):
            with w.push(move(s * 0.62, 0, z)):
                w.lathe('steel', [(0, 0), (0.040, 0), (0.036, 0.014), (0.014, 0.018), (0.014, 0.07)], 20, crease=35)
    w.box('bright', 0.58, 1.02, -0.4365, 0.64, 1.08, -0.429, 0.003)
    with w.push(move(0.61, 1.05, -0.436) @ rot_x(-90)):
        w.lathe('dot#c8281c', m_.soft([(0.014, 0), (0.014, 0.010), (0.024, 0.012), (0.024, 0.022), (0, 0.026)], 1), 24)


D = Court(fill, 701)
build, age = D.build, D.age
