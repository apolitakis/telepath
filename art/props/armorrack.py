"""What the Registry's guards put on: vests and helmets on a rack, two shields, batons that charge, boots, and a lunch box. 1.9 x 2.1 x 0.65 m. Back at +z. Front at -z. See registry.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z
from registry import BLUE, INK, PALE, plate

EYES = [((-1.5, 1.75, -2.7), (0, 1.05, 0), 48), ((-0.6, 1.75, -1.3), (-0.25, 1.45, 0), 50), ((1.3, 1.1, -1.5), (0.55, 0.75, 0), 50)]


def vest(me, w, name):
    """A vest on a hanger, its shoulders at the origin, front toward -z."""
    w.tube('bright', bend([(0, 0.13, 0), (0, 0.06, 0), (-0.17, -0.005, 0)], 0.03, 5), 0.0045, 8); w.tube('bright', [(0, 0.055, 0), (0.17, -0.005, 0)], 0.0045, 8)
    body = [(-0.245, -0.56), (0.245, -0.56), (0.255, -0.30), (0.225, -0.18), (0.185, -0.08), (0.190, 0.005), (0.095, 0.030), (0.070, -0.055), (0.0, -0.085), (-0.070, -0.055), (-0.095, 0.030), (-0.190, 0.005), (-0.185, -0.08), (-0.225, -0.18), (-0.255, -0.30)]
    w.extrude('cloth#262a34', body, -0.085, -0.010, 0.022); w.extrude('cloth#1e222a', body, 0.000, 0.060, 0.022)
    # a plate in front, a belt with pouches, straps, a strip that shines, a radio
    w.extrude('dot#30343e', [(-0.155, -0.36), (0.155, -0.36), (0.175, -0.30), (0.165, -0.145), (0.110, -0.110), (-0.110, -0.110), (-0.165, -0.145), (-0.175, -0.30)], -0.108, -0.082, 0.009)
    w.box('cloth#14161c', -0.262, -0.475, -0.098, 0.262, -0.425, 0.070, 0.008); w.box('dot#3a3e48', -0.030, -0.482, -0.106, 0.030, -0.418, -0.096, 0.004)
    for x, a in ((-0.165, 0.062), (-0.085, 0.040), (0.155, 0.075)):
        w.box('cloth#2e333e', x - a / 2, -0.535, -0.130, x + a / 2, -0.415, -0.092, 0.010); w.box('cloth#22262f', x - a / 2 - 0.002, -0.455, -0.134, x + a / 2 + 0.002, -0.410, -0.094, 0.006); w.box('bright', x - 0.006, -0.452, -0.1355, x + 0.006, -0.440, -0.133, 0.001)
    plate(me, w, (0, -0.185, -0.1088), 0.22, 0.058, [('登記所 REGISTRY', 0.16, 0.66, '#e8eaf4', 800)], '#30343e'); plate(me, w, (0.095, -0.300, -0.1088), 0.085, 0.030, [(name, 0.10, 0.76, '#ffc060', 700)], INK)
    w.box('dot#c8ccd8', -0.16, -0.345, -0.1092, 0.16, -0.330, -0.1070, 0.001)
    with w.push(move(-0.175, -0.095, -0.100) @ rot_z(8)):
        w.box('dot#14161a', -0.022, -0.045, -0.016, 0.022, 0.045, 0.016, 0.005); w.tube('black', [(0.012, 0.04, 0), (0.012, 0.125, 0)], 0.0035, 7); me.light(w, (-0.010, 0.032, -0.017), '#40ff90', 0.003)
        t = np.linspace(0, 1, 50); w.tube('black', [(0.006 * np.cos(q * 80) + 0.03 * np.sin(q * 3.14), -0.045 - 0.16 * q, 0.006 * np.sin(q * 80)) for q in t], 0.0022, 5)


def helmet(me, w, n, lit=False):
    ball(w, 'dot#262a33', 0.130, (0, 0.125, 0.012), 32, (0.90, 0.92, 1.08)); w.box('dot#1a1d24', -0.108, 0.010, -0.06, 0.108, 0.080, 0.125, 0.030)
    t = np.linspace(-1.25, 1.25, 22)
    v, nn, uv, f = [], [], [], []
    for j, (y, q) in enumerate(((0.045, 1.02), (0.085, 1.06), (0.130, 1.06), (0.168, 1.00))):
        for a in t:
            v.append((0.124 * q * np.sin(a), y, 0.012 - 0.146 * q * np.cos(a))); nn.append((np.sin(a), 0.1, -np.cos(a))); uv.append((a * 0.13, y))
    k = len(t)
    for j in range(3):
        for i in range(k - 1):
            a, b, c, d = j * k + i, j * k + i + 1, (j + 1) * k + i, (j + 1) * k + i + 1; f += [(a, c, b), (b, c, d)]
    w.add('glaze#3a4060', v, nn, uv, f)
    for y in (0.045, 0.168):
        q = 1.02 if y < 0.1 else 1.0; w.tube('rubber#101114', [(0.125 * q * np.sin(a), y, 0.012 - 0.147 * q * np.cos(a)) for a in t], 0.0045, 8)
    for s in (-1, 1):
        with w.push(move(s * 0.122, 0.110, 0.022) @ rot_z(-90 * s)):
            w.lathe('steel', [(0.020, 0), (0.020, 0.008), (0.014, 0.012), (0, 0.012)], 20, crease=35)
    w.box('dot#3a3f4c', -0.012, 0.215, -0.10, 0.012, 0.252, 0.12, 0.008)
    plate(me, w, (0, 0.196, -0.1265), 0.045, 0.030, [(n, 0.06, 0.84, '#e8eaf4', 800)], '#262a33')


def fill(me, w):
    # a frame of square pipe, a panel with holes, a bench of slats, a shelf, a rail
    for s in (-1, 1):
        for z in (-0.24, 0.28):
            w.box('dot#4a4e58', s * 0.90 - 0.018, 0, z - 0.018, s * 0.90 + 0.018, 1.86 if z > 0 else 0.44, z + 0.018, 0.003)
        w.box('dot#4a4e58', s * 0.90 - 0.016, 0.10, -0.24, s * 0.90 + 0.016, 0.13, 0.28, 0.003); w.box('dot#4a4e58', s * 0.90 - 0.016, 1.74, -0.10, s * 0.90 + 0.016, 1.775, 0.28, 0.003)
    w.box('dot#353943', -0.89, 0.50, 0.285, 0.89, 1.84, 0.296, 0.003); w.box('dot#4a4e58', -0.92, 1.775, -0.125, 0.92, 1.795, 0.296, 0.004); w.tube('bright', [(-0.89, 1.655, 0.06), (0.89, 1.655, 0.06)], 0.014, 14)
    for k in range(5):
        w.box('wood#a8743c', -0.90, 0.440, -0.250 + 0.108 * k, 0.90, 0.466, -0.155 + 0.108 * k, 0.005)
    w.box('dot#4a4e58', -0.90, 0.12, -0.24, 0.90, 0.135, 0.28, 0.003)
    for i in range(34):
        for j in range(3):
            w.box('black', -0.83 + 0.0503 * i - 0.007, 0.56 + 0.07 * j, 0.2842, -0.83 + 0.0503 * i + 0.007, 0.574 + 0.07 * j, 0.2856)
    for x, n in ((0.60, '山田 Yamada'), (0.02, '鈴木 Suzuki')):
        with w.push(move(x, 1.520, 0.055)):
            vest(me, w, n)
        plate(me, w, (x, 1.785, -0.1258), 0.20, 0.018, [(n, 0.06, 0.86, INK, 700)], PALE)
    plate(me, w, (-0.56, 1.785, -0.1258), 0.20, 0.018, [('空き Vacant', 0.06, 0.86, '#a81a14', 700)], PALE); w.tube('bright', bend([(-0.56, 1.66, 0.06), (-0.56, 1.58, 0.06), (-0.73, 1.515, 0.06), (-0.39, 1.515, 0.06), (-0.56, 1.58, 0.06)], 0.01, 4), 0.0045, 8)
    for k, (x, turn) in enumerate(((0.66, 8), (0.26, -12), (-0.14, 4))):
        with w.push(move(x, 1.796, 0.06) @ rot_y(turn)):
            helmet(me, w, ('04', '07', '11')[k])
    # where the fourth would stand, a cat has: a lunch box
    with w.push(move(-0.60, 1.796, 0.05) @ rot_y(-10)):
        w.box('dot#e8a8b8', -0.10, 0, -0.065, 0.10, 0.075, 0.065, 0.018); w.box('dot#f4f0ea', -0.102, 0.073, -0.067, 0.102, 0.096, 0.067, 0.012); w.tube('dot#f4f0ea', bend([(-0.06, 0.09, 0), (-0.06, 0.13, 0), (0.06, 0.13, 0), (0.06, 0.09, 0)], 0.025, 5), 0.006, 10)
        def cat(d, a, b):
            from type import write
            d.rectangle((0, 0, a, b), '#e8a8b8'); d.ellipse((a * 0.34, b * 0.16, a * 0.66, b * 0.92), fill='#ffffff'); d.polygon([(a * 0.355, b * 0.40), (a * 0.36, b * 0.03), (a * 0.47, b * 0.20)], fill='#ffffff'); d.polygon([(a * 0.645, b * 0.40), (a * 0.64, b * 0.03), (a * 0.53, b * 0.20)], fill='#ffffff')
            for s in (-1, 1):
                d.ellipse((a * (0.5 + s * 0.065) - 7, b * 0.46, a * (0.5 + s * 0.065) + 7, b * 0.58), fill='#1a1a1a')
                for i in range(3):
                    d.line((a * (0.5 + s * 0.09), b * (0.62 + 0.05 * i), a * (0.5 + s * 0.22), b * (0.58 + 0.08 * i)), fill='#1a1a1a', width=3)
            d.ellipse((a * 0.485, b * 0.60, a * 0.515, b * 0.67), fill='#e87890'); write(d, 'たま', a * 0.05, b * 0.60, int(b * 0.28), '#ffffff', weight=800)
        me.sign(w, (0, 0.037, -0.0655), 0.165, 0.060, cat, face='-z', rough=0.4, mat='plate#e8a8b8', thick=0.0004)
    # two shields that lean, clear plastic gone dull, each with a window frame and a word
    for k, (x, lean, tone) in enumerate(((-0.72, -11, '#8fa0b8'), (-0.38, -14, '#9aa8bc'))):
        with w.push(move(x, 0.470, -0.02 - 0.13 * k) @ rot_x(-lean) @ rot_z(2 - 4 * k)):
            t = np.linspace(-1, 1, 11); arc = [(0.25 * q, 0.06 * q * q) for q in t]
            with w.push(rot_x(-90)):
                w.extrude('glaze' + tone, [(x1, -z1) for x1, z1 in arc][::-1] + [(x1, -z1 - 0.005) for x1, z1 in arc], 0, 0.92, 0.0015)
            for y in (0.008, 0.912):
                w.tube('rubber#14161a', [(x1, y, z1) for x1, z1 in arc], 0.008, 8)
            for s in (-1, 1):
                w.tube('rubber#14161a', [(s * 0.25, 0.008, 0.06), (s * 0.25, 0.912, 0.06)], 0.008, 8)
            plate(me, w, (0, 0.48, -0.0045), 0.20, 0.13, [('登記所', 0.08, 0.46, '#ffffff', 800), ('REGISTRY', 0.60, 0.28, '#ffffff', 800)], '#1c2450')
            for s in (-1, 1):
                for y in (0.38, 0.58):
                    with w.push(move(s * 0.13, y, 0.012) @ rot_x(-90)):
                        w.lathe('steel', [(0.010, 0), (0.010, 0.014), (0, 0.016)], 12, crease=35)
    # batons in their charger, a clipboard, boots under the bench, one of them fell
    with w.push(move(0.46, 0.466, 0.14)):
        w.box('dot#1c1e24', -0.20, 0, -0.06, 0.20, 0.10, 0.08, 0.008)
        for k in range(4):
            x = 0.14 - 0.093 * k
            if k != 2:
                with w.push(move(x, 0.08, 0.01)):
                    w.lathe('rubber#16181c', m_.soft([(0.016, 0), (0.017, 0.12), (0.022, 0.13), (0.022, 0.14), (0.013, 0.15), (0.013, 0.40), (0, 0.405)], 1), 20); w.lathe('lens' + BLUE, [(0.0137, 0.30), (0.0145, 0.305), (0.0145, 0.37), (0.0137, 0.375)], 20)
            me.light(w, (x, 0.045, -0.061), '#40ff90' if k < 2 else '#ff4028' if k == 2 else '#ffb040', 0.005)
        plate(me, w, (0, 0.018, -0.0608), 0.30, 0.022, [('返却すること Return after use', 0.10, 0.78, '#b8c0ff', 700)], '#1c1e24')
    for k, (x, z, turn, fell) in enumerate(((0.62, -0.02, 6, 0), (0.48, -0.03, -4, 0), (0.06, 0.0, 12, 0), (-0.14, -0.04, 70, 1))):
        with w.push(move(x, 0.136 if not fell else 0.182, z) @ rot_y(turn) @ (rot_z(84) if fell else np.eye(4))):
            w.box('rubber#101114', -0.046, 0, -0.165, 0.046, 0.024, 0.115, 0.008); ball(w, 'glaze#17191e', 0.052, (0, 0.046, -0.095), 20, (0.88, 0.78, 1.35)); w.box('glaze#17191e', -0.042, 0.018, -0.07, 0.042, 0.10, 0.108, 0.022); w.box('glaze#17191e', -0.045, 0.06, -0.022, 0.045, 0.235, 0.105, 0.024); w.box('black', -0.034, 0.2335, -0.008, 0.034, 0.2365, 0.088, 0.002)
            for i in range(6):
                w.tube('cloth#2a2e38', [(-0.030, 0.085 + 0.024 * i, -0.046 + 0.006 * i * (i < 4) + 0.018 * (i >= 2)), (0.030, 0.092 + 0.024 * i, -0.046 + 0.006 * i * (i < 4) + 0.018 * (i >= 2))], 0.0030, 6)


D = Court(fill, 761)
build, age = D.build, D.age
