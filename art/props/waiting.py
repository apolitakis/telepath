"""Where the Registry lets people sit: four shells of steel mesh on one beam, a little table between them, and what was left. 2.9 x 0.9 x 0.7 m. Front at -z. See registry.md."""
import numpy as np
import stall as m_
from bank import jar
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z
from registry import BLUE, INK, PALE, plate

EYES = [((-1.9, 1.5, -2.6), (0, 0.45, 0), 48), ((-0.55, 1.05, -1.15), (-0.45, 0.48, 0), 46), ((1.35, 1.0, -1.15), (0.85, 0.50, 0), 46)]


def shell(w, pad):
    """One seat: a sheet of steel bent in an S, a pad on it, its edges rolled."""
    line = np.array(m_.soft([(-0.255, 0.400), (-0.245, 0.432), (-0.18, 0.438), (0.10, 0.412), (0.165, 0.425), (0.205, 0.52), (0.255, 0.80), (0.285, 0.835)], 2))
    t = np.gradient(line, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); n = np.stack([-t[:, 1], t[:, 0]], 1)
    def sheet(mat, wide, lift, thick, a, b, holes=False):
        q, m = line[a:b], n[a:b]; top, low = q + m * (lift + thick), q + m * lift
        outline = [tuple(p) for p in np.vstack([low, top[::-1]])]
        with w.push(rot_y(-90)):
            w.extrude(mat, outline, -wide / 2, wide / 2, 0.003)
    sheet('dot#32353c', 0.53, 0, 0.006, 0, len(line)); k = len(line)
    sheet('rubber' + pad, 0.47, 0.006, 0.030, int(k * 0.16), int(k * 0.52)); sheet('rubber' + pad, 0.47, 0.006, 0.026, int(k * 0.66), int(k * 0.93))
    for s in (-1, 1):
        w.tube('bright', [(s * 0.268, y + 0.002, z) for z, y in line[::2]], 0.0075, 10)


def fill(me, w):
    # the beam, two feet, arms between the seats
    w.box('dot#32353c', -1.36, 0.325, -0.035, 1.36, 0.385, 0.035, 0.006)
    for s in (-1, 1):
        w.tube('bright', [(s * 0.98, 0.07, 0), (s * 0.98, 0.33, 0)], 0.030, 20); w.tube('bright', bend([(s * 0.98, 0.022, -0.30), (s * 0.98, 0.060, -0.05), (s * 0.98, 0.060, 0.05), (s * 0.98, 0.022, 0.30)], 0.08, 7), 0.024, 16)
        for z in (-0.29, 0.29):
            with w.push(move(s * 0.98, 0, z)):
                w.lathe('rubber#1a1b1e', [(0, 0), (0.030, 0), (0.026, 0.014), (0, 0.016)], 20, crease=35)
    places = (-1.07, -0.50, 0.50, 1.07)
    for k, x in enumerate(places):
        with w.push(move(x, 0, 0)):
            shell(w, '#3a4684' if k != 2 else '#3a4684'); w.box('black', -0.10, 0.385, -0.06, 0.10, 0.412, 0.06, 0.003)
    for x in (-1.355, -0.785, -0.215, 0.215, 0.785, 1.355):
        w.tube('bright', bend([(x, 0.385, 0.02), (x, 0.60, 0.02), (x, 0.62, -0.02), (x, 0.62, -0.17)], 0.05, 6), 0.011, 12); w.box('rubber#1c1d20', x - 0.022, 0.626, -0.20, x + 0.022, 0.648, 0.035, 0.008)
    # the table: a round top, old magazines, a jar of someone's turned down low, a cold coffee
    w.tube('bright', [(0, 0.38, 0), (0, 0.44, 0)], 0.022, 16)
    with w.push(move(0, 0.44, 0)):
        w.lathe('dot' + PALE, m_.soft([(0, 0), (0.185, 0), (0.192, 0.010), (0.185, 0.020), (0, 0.020)], 1), 48)
    for k, (tone, t) in enumerate((('#a8443a', 20), ('#2a5a6a', -12), ('#e8c038', 34))):
        with w.push(move(0.045, 0.460 + 0.005 * k, 0.03) @ rot_y(t)):
            w.box('paper#f0ece0', -0.095, 0.0005, -0.125, 0.095, 0.0042, 0.125, 0.0005); w.box('paper' + tone, -0.096, 0.0042, -0.126, 0.096, 0.0049, 0.126, 0)
    with w.push(move(0.045, 0.4752, 0.03) @ rot_y(34) @ rot_x(90)):
        me.sign(w, (0, 0, 0), 0.186, 0.246, words('#e8c038', [('週刊 わすれもの', 0.05, 0.11, '#a81a14', 800), ('LOST & FOUND WEEKLY', 0.18, 0.055, INK, 800), ('特集', 0.36, 0.09, INK, 800), ('昨日', 0.47, 0.20, INK, 800), ('Yesterday: where is it?', 0.72, 0.055, INK, 700), ('2011年 第3号 No. 3', 0.88, 0.045, INK, 600)]), face='-z', rough=0.4, mat='plate#e8c038', thick=0.0003)
    with w.push(move(-0.105, 0.460, -0.07)):
        w.lathe('paper#f4f0e6', m_.soft([(0, 0), (0.028, 0), (0.039, 0.095), (0.041, 0.098), (0.038, 0.098), (0.036, 0.08)], 0), 32, crease=35); w.lathe('glaze#2a170c', [(0.0355, 0.076), (0, 0.076)], 26)
        w.lathe('paper#8a5a34', [(0.0325, 0.030), (0.0385, 0.070), (0.0375, 0.070)], 32, crease=35)
    # a doll that has a number too, and has been waiting longest
    with w.push(move(1.07, 0.455, 0.02) @ rot_y(8)):
        ball(w, 'cloth#c8a070', 0.070, (0, 0.075, 0.03), 22, (1, 1.15, 0.85)); ball(w, 'cloth#c8a070', 0.056, (0, 0.190, 0.02), 24, (1.06, 0.96, 0.95)); ball(w, 'cloth#e8d0a8', 0.024, (0, 0.178, -0.028), 16, (1.1, 0.8, 0.8)); ball(w, 'dot#1a1410', 0.0075, (0, 0.186, -0.048), 12)
        for s in (-1, 1):
            ball(w, 'cloth#c8a070', 0.021, (s * 0.043, 0.236, 0.022), 16, (1, 1, 0.6)); ball(w, 'dot#14100c', 0.0062, (s * 0.021, 0.202, -0.029), 12); ball(w, 'cloth#c8a070', 0.027, (s * 0.045, 0.030, -0.065), 18, (0.9, 0.9, 1.9)); ball(w, 'cloth#c8a070', 0.022, (s * 0.073, 0.098, -0.018), 16, (0.8, 1.6, 0.9)); ball(w, 'cloth#e8d0a8', 0.019, (s * 0.045, 0.032, -0.114), 14, (1, 1, 0.35))
        w.box('cloth#b82a30', -0.052, 0.128, -0.022, 0.052, 0.148, 0.075, 0.008)
        with w.push(move(0.0, 0.088, -0.046) @ rot_x(8)):
            me.sign(w, (0, 0, 0), 0.056, 0.048, words('#f4f2ea', [('0041', 0.08, 0.56, INK, 800), ('次 Next', 0.68, 0.22, '#a81a14', 700)]), face='-z', rough=0.8, mat='plate#f4f2ea', thick=0.0004)
    # lunch in a cloth, knotted; an umbrella hooked over an arm
    with w.push(move(-0.50, 0.448, -0.03) @ rot_y(-14)):
        w.box('cloth#2a4a8a', -0.095, 0, -0.070, 0.095, 0.078, 0.070, 0.022)
        for s in (-1, 1):
            ball(w, 'cloth#2a4a8a', 0.022, (s * 0.030, 0.092, 0), 16, (1.5, 0.75, 0.8)); w.extrude('cloth#2a4a8a', [(s * 0.02, 0.085), (s * 0.095, 0.072), (s * 0.085, 0.118)][::s], -0.006, 0.006, 0.002)
        ball(w, 'cloth#22407a', 0.016, (0, 0.092, 0), 14); w.tube('wood#c89a5a', [(-0.10, 0.083, -0.035), (0.09, 0.084, -0.045)], 0.0035, 8)
    with w.push(move(-1.405, 0, -0.10) @ rot_z(3) @ rot_x(-4)):
        w.tube('wood#6a3a1c', bend([(0.085, 0.640, 0), (0.085, 0.690, 0), (0.040, 0.730, 0), (0.0, 0.690, 0), (0, 0.56, 0)], 0.045, 8), 0.0085, 12)
        ang = np.linspace(0, 1, 7)
        w.lathe('cloth#14161c', m_.soft([(0.007, 0.085), (0.020, 0.14), (0.034, 0.44), (0.022, 0.555), (0.009, 0.570)], 2), 16, crease=10); w.tube('steel', [(0, 0.012, 0), (0, 0.09, 0)], 0.0035, 8); w.tube('cloth#2a2e38', [(0.036 * np.cos(a), 0.40, 0.036 * np.sin(a)) for a in np.linspace(0, 6.283, 20)], 0.0035, 6)
    # numbers on the backs, a rule on the beam
    for k, x in enumerate(places):
        plate(me, w, (x, 0.355, -0.0358), 0.10, 0.034, [(('一 1', '二 2', '三 3', '四 4')[3 - k], 0.14, 0.70, '#ffffff', 700)], '#3a4684')
    plate(me, w, (0, 0.355, -0.0358), 0.36, 0.040, [('一人一席 · 思い出はお膝に  One seat each, memories on your lap', 0.30, 0.40, '#ffffff', 700)], INK)


D = Court(fill, 733)
build, age = D.build, D.age
