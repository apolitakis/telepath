"""A truck for pallets with a load half unwrapped: cartons, a crate of jars in straw, a clock somebody handed in. 0.95 x 1.75 x 1.9 m. Its handle at -z. See registry.md."""
import numpy as np
import stall as m_
from bank import jar
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z
from registry import INK, PALE, carton, plate

EYES = [((-1.9, 1.7, -2.5), (0, 0.70, 0.1), 48), ((-0.9, 1.65, -1.0), (-0.1, 0.95, 0.1), 50), ((1.7, 1.1, -1.3), (0.1, 0.6, 0.2), 48)]


def dial(d, w, h):
    from type import write
    d.ellipse((2, 2, w - 2, h - 2), fill='#f0e8d4')
    for k in range(12):
        a = k * np.pi / 6; write(d, str(k or 12), w * (0.5 + 0.38 * np.sin(a)), h * (0.5 - 0.38 * np.cos(a)) - h * 0.055, int(h * 0.11), INK, weight=700, middle=True)
    for a, l, t in ((5.1, 0.22, 12), (1.2, 0.33, 8)):
        d.line((w * 0.5, h * 0.5, w * (0.5 + l * np.sin(a)), h * (0.5 - l * np.cos(a))), fill=INK, width=t)
    d.ellipse((w * 0.47, h * 0.47, w * 0.53, h * 0.53), fill=INK)


def fill(me, w):
    r = me.rng
    red = 'paint#b83a1c'
    # the truck: two forks, a pump, wheels, a handle that leans back
    for s in (-1, 1):
        w.box(red, s * 0.19 - 0.075, 0.055, -0.52, s * 0.19 + 0.075, 0.105, 0.72, 0.008)
        with w.push(move(s * 0.19, 0.040, 0.60) @ rot_z(90)):
            w.lathe('rubber#c8a888', m_.soft([(0.034, -0.045), (0.040, -0.040), (0.040, 0.040), (0.034, 0.045)], 1), 26); w.lathe('steel', [(0, -0.05), (0.012, -0.05), (0.012, 0.05), (0, 0.05)], 14, crease=35)
    w.box(red, -0.265, 0.055, -0.62, 0.265, 0.165, -0.50, 0.010); w.extrude(red, [(-0.20, 0.16), (0.20, 0.16), (0.07, 0.40), (-0.07, 0.40)], -0.565, -0.535, 0.005)
    with w.push(move(0, 0.12, -0.70)):
        w.lathe('dot#2a2c32', m_.soft([(0, 0.03), (0.055, 0.03), (0.055, 0.12), (0.038, 0.14), (0.038, 0.24), (0, 0.245)], 1), 28); w.lathe('chrome', [(0.020, 0.24), (0.020, 0.34), (0, 0.342)], 20, crease=35)
    for s in (-1, 1):
        with w.push(move(s * 0.055, 0.090, -0.70) @ rot_z(90)):
            w.lathe('rubber#1c1d20', m_.soft([(0.070, -0.025), (0.090, -0.020), (0.090, 0.020), (0.070, 0.025)], 1), 34); w.lathe('steel', [(0, -0.027), (0.045, -0.027), (0.045, 0.027), (0, 0.027)], 24, crease=35)
    with w.push(move(0, 0.24, -0.73) @ rot_x(-16)):
        w.tube('dot#2a2c32', [(0, 0, 0), (0, 0.86, 0)], 0.019, 16); w.tube('rubber#1c1d20', bend([(0, 0.84, 0), (-0.11, 0.90, 0), (-0.13, 1.05, 0), (0.13, 1.05, 0), (0.11, 0.90, 0), (0, 0.84, 0)], 0.045, 7), 0.016, 14); w.tube(red, [(0, 0.90, -0.005), (0.055, 0.985, -0.015)], 0.006, 10); ball(w, 'dot#1c1e24', 0.013, (0.058, 0.992, -0.016), 14)
        w.box('bright', -0.032, 0.55, -0.0225, 0.032, 0.66, -0.018, 0.001); plate(me, w, (0, 0.605, -0.0228), 0.058, 0.10, [('２トン', 0.14, 0.26, INK, 800), ('of', 0.44, 0.14, INK, 600), ('regret max', 0.62, 0.15, INK, 700)], '#e8c43a')
    # the pallet: nine blocks, boards with gaps, ends gone gray
    for x in (-0.40, 0, 0.40):
        for z in (-0.38, 0.12, 0.62):
            w.box('wood#a07c50', x - 0.05, 0.022, z - 0.07, x + 0.05, 0.112, z + 0.07, 0.003)
        w.box('wood#a88458', x - 0.05, 0, -0.48, x + 0.05, 0.022, 0.72, 0.002)
    for z in (-0.38, 0.12, 0.62):
        w.box('wood#a88458', -0.47, 0.110, z - 0.05, 0.47, 0.130, z + 0.05, 0.002)
    for k in range(7):
        w.box('wood' + ('#b08c5c', '#a07c50', '#b89668')[k % 3], -0.475, 0.130, -0.475 + 0.172 * k, 0.475, 0.150, -0.475 + 0.172 * k + 0.125, 0.002)
    # cartons, the lower ones pressed by the upper ones
    load = [(-0.235, 0.150, -0.22, 0.44, 0.34, 0.46, ('約束', 'Promises'), 0), (0.235, 0.150, -0.24, 0.45, 0.30, 0.44, ('匂い', 'Smells'), 2), (-0.235, 0.150, 0.37, 0.45, 0.30, 0.60, ('夏 82–91', 'Summers'), 0), (0.240, 0.150, 0.36, 0.44, 0.34, 0.60, ('不明', 'Unknown'), -1),
            (-0.225, 0.452, 0.38, 0.42, 0.28, 0.52, ('駅 わすれもの', 'Left on trains'), 3), (0.245, 0.492, 0.42, 0.40, 0.24, 0.44, ('試験前夜', 'Nights before'), -4), (-0.19, 0.734, 0.40, 0.36, 0.22, 0.34, ('嘘', 'Lies'), 7)]
    for k, (x, y, z, a, h, b, name, turn) in enumerate(load):
        with w.push(move(x, y, z) @ rot_y(turn)):
            carton(me, w, a, h, b, name, ('#a8855a', '#b08e62', '#a07c50')[k % 3])
            if k in (0, 3):
                with w.push(move(-a * 0.22, h * 0.50, -b / 2 - 0.0004)):
                    me.sign(w, (0, 0, 0), 0.13, 0.13, words('#c8281c', [('われもの', 0.14, 0.24, '#ffffff', 800), ('FRAGILE', 0.44, 0.18, '#ffffff', 800), ('& sentimental', 0.70, 0.13, '#ffffff', 700)]), face='-z', rough=0.5, mat='plate#c8281c', thick=0.0004)
    # a crate of jars in straw, its lid beside it
    with w.push(move(-0.23, 0.492, -0.22) @ rot_y(-5)):
        for a, b, c, d in ((-0.21, -0.20, 0.21, -0.185), (-0.21, 0.185, 0.21, 0.20), (-0.21, -0.20, -0.195, 0.20), (0.195, -0.20, 0.21, 0.20)):
            for y in (0.004, 0.080):
                w.box('wood#c09a60', a, y, b, c, y + 0.066, d, 0.002)
        w.box('wood#b08c5c', -0.20, 0, -0.19, 0.20, 0.010, 0.19, 0)
        for k in range(150):
            a, q = float(r.uniform(0, 6.28)), 0.05 + 0.05 * float(r.uniform(0, 1)); x, z = float(r.uniform(-0.17, 0.17)), float(r.uniform(-0.16, 0.16)); y = 0.085 + 0.045 * float(r.uniform(0, 1))
            w.tube('wood#d8b868', [(x - q * np.cos(a) * 0.6, y - 0.012, z - q * np.sin(a) * 0.6), (x, y + 0.012, z), (x + q * np.cos(a) * 0.6, y - 0.008, z + q * np.sin(a) * 0.6)], 0.0016, 4)
        for k, (x, z, lit, tone) in enumerate(((0.11, -0.09, 1, '#ffa040'), (-0.10, -0.06, 1, '#ffc070'), (0.02, 0.08, 0, ''), (-0.12, 0.10, 1, '#ff8a50'))):
            with w.push(move(x, 0.065, z) @ rot_z(float(r.uniform(-14, 14))) @ rot_x(float(r.uniform(-14, 14)))):
                jar(w, 0.17, 0.040, tone or '#ffa040', bool(lit))
        plate(me, w, (0, 0.113, -0.2004), 0.28, 0.050, [('生もの · Still warm', 0.18, 0.60, '#a81a14', 800)], '#d8bc88')
    with w.push(move(0.24, 0.452, -0.22) @ rot_y(9)):
        # a wall clock, face up against the box, that stopped when it was handed in
        with w.push(move(0, 0.165, 0.06) @ rot_x(-70)):
            w.lathe('wood#5e381c', m_.soft([(0, -0.03), (0.150, -0.03), (0.170, -0.015), (0.170, 0.020), (0.150, 0.030)], 1), 52); w.lathe('brass', [(0.152, 0.026), (0.146, 0.034), (0.138, 0.028)], 52)
            with w.push(rot_x(-90) @ rot_z(162)):
                me.sign(w, (0, 0, 0.0), 0.28, 0.28, dial, face='+z', rough=0.3, mat='plate#f0e8d4', thick=0.028, disc=True)
        w.box('cloth#6a7a9a', -0.17, 0, -0.17, 0.19, 0.030, 0.13, 0.012); w.box('cloth#5a6a8a', -0.15, 0.026, -0.14, 0.13, 0.050, 0.12, 0.012)
    # film wound around the back half, and a strap with its buckle
    for y in (0.24, 0.57):
        w.tube('dot#1c5a9a', bend([(-0.47, y, 0.05), (-0.47, y, 0.685), (0.475, y, 0.685), (0.475, y, 0.05), (-0.47, y, 0.05)], 0.02, 4), 0.006, 6)
    w.box('steel', 0.462, 0.55, 0.28, 0.486, 0.59, 0.33, 0.003)


D = Court(fill, 773)
build, age = D.build, D.age
