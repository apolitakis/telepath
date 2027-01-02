"""A drum of cable, a pallet with two oil drums. 1.35 x 1.15 x 1.0 m. Front at -z. See sidewalks.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z, sag

EYES = [((-1.9, 1.6, -2.5), (0, 0.5, 0), 44), ((-0.2, 1.2, -1.6), (-0.3, 0.5, 0), 48), ((1.5, 1.5, -1.3), (0.4, 0.6, 0), 46)]


def drum(me, w, tone, says, ink='#e8e4d8'):
    w.lathe('paint' + tone, m_.soft([(0, 0.02), (0.272, 0.02), (0.284, 0.0), (0.290, 0.010), (0.284, 0.024)], 1), 64, crease=45)
    ys = np.linspace(0.024, 0.850, 54); ring = lambda y: 0.281 + 0.0095 * (np.exp(-((y - 0.30) / 0.012) ** 2) + np.exp(-((y - 0.58) / 0.012) ** 2))
    w.lathe('paint' + tone, [(float(ring(y)), float(y)) for y in ys], 64, crease=70)
    w.lathe('paint' + tone, m_.soft([(0.284, 0.850), (0.290, 0.864), (0.284, 0.876), (0.274, 0.868), (0.270, 0.852), (0, 0.852)], 1), 64, crease=45)
    for x, z, q in ((0.16, 0.10, 0.030), (-0.18, -0.08, 0.018)):
        with w.push(move(x, 0.852, z)):
            w.lathe('steel', [(q + 0.008, 0), (q + 0.008, 0.008), (q, 0.010), (q, 0.006), (0, 0.006)], 28, crease=35); w.box('steel', -q * 0.8, 0.006, -0.004, q * 0.8, 0.013, 0.004, 0.001)
    def round_sign(y, high, wide, rows, ground):
        """A sign that goes around the drum."""
        from type import font
        q = 0.2822; n = 9
        for k in range(1):
            me.sign(w, (0, y, -q - 0.0030), wide, high, words(ground, rows), face='-z', rough=0.4, mat='plate' + ground, thick=0.006)
    round_sign(0.44, 0.17, 0.17, says, tone)


def fill(me, w):
    r = me.rng
    # the reel: two cheeks of planks with bolts, cable wound in layers, its end tied
    with w.push(move(-0.36, 0.46, 0.02) @ rot_y(10) @ rot_x(-90)):
        for z in (-0.25, 0.21):
            q = 0.46
            for k in range(7):
                a, b = -q + k * 2 * q / 7 + 0.003, -q + (k + 1) * 2 * q / 7 - 0.003
                xs = np.linspace(a, b, 9); ys = np.sqrt(np.maximum(q * q - xs ** 2, 0.02))
                # planks are cut to a circle
                with w.push(rot_x(90)):
                    w.extrude('wood' + ('#a88a5c', '#9a7c50', '#b0925f')[k % 3], [(float(x), float(-y)) for x, y in zip(xs, ys)] + [(float(x), float(y)) for x, y in zip(xs[::-1], ys[::-1])], -z - 0.04, -z, 0.002)
            out = z if z < 0 else z + 0.04
            for k in range(8):
                a = np.radians(45 * k + 22)
                with w.push(move(0.17 * np.cos(a), out, 0.17 * np.sin(a)) @ (rot_x(180) if z < 0 else rot_x(0))):
                    w.lathe('steel', [(0.020, 0), (0.020, 0.003), (0.011, 0.003), (0.011, 0.011), (0, 0.012)], 6, crease=30)
            with w.push(move(0, out, 0) @ (rot_x(180) if z < 0 else rot_x(0))):
                w.lathe('steel', [(0.075, 0), (0.075, 0.006), (0.042, 0.006), (0.042, -0.03), (0, -0.03)], 32, crease=35)
        for layer, q in enumerate((0.30, 0.325, 0.35)):
            for k in range(14 if layer < 2 else 9):
                y = -0.195 + 0.0295 * k + 0.0147 * (layer % 2)
                if y < 0.20:
                    w.tube('rubber#16181c' if layer else 'rubber#101114', [(q * np.cos(a), y, q * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 56, endpoint=False)], 0.0150, 10, closed=True)
        me.sign(w, (0.0, -0.2515, 0.305), 0.26, 0.11, words('#a88a5c', [('電脳ケーブル', 0.08, 0.42, '#1a1210', 800), ('THOUGHT LINE 400 m', 0.58, 0.24, '#1a1210', 800)]), face='-z', rough=0.9, mat='plate#a88a5c', thick=0.0006) if False else None
    w.tube('rubber#16181c', bend([(-0.36, 0.115, -0.05), (-0.52, 0.03, -0.20), (-0.42, 0.016, -0.42), (-0.05, 0.016, -0.46), (0.05, 0.016, -0.36)], 0.10, 9), 0.0150, 12); w.tube('dot#d8902a', [(0.05, 0.016, -0.36), (0.066, 0.016, -0.344)], 0.0100, 10)
    with w.push(move(-0.36, 0.46, 0.02) @ rot_y(10)):
        me.sign(w, (0, 0.30, -0.2520), 0.27, 0.105, words('#a88a5c', [('思考ケーブル', 0.08, 0.42, '#1a1210', 800), ('THOUGHT LINE 400 m', 0.58, 0.24, '#1a1210', 800)]), face='-z', rough=0.9, mat='plate#a88a5c', thick=0.0008)
    for s in (-1, 1):
        with w.push(move(-0.36 + s * 0.20, 0, 0.02 + s * -0.03) @ rot_y(10)):
            w.extrude('wood#8a6a44', [(-0.07, 0), (0.07, 0), (-s * 0.07, 0.07)] if s > 0 else [(-0.07, 0), (0.07, 0), (0.07, 0.07)], -0.06, 0.06, 0.002)
    # a pallet with two drums and a wrench for their plugs
    with w.push(move(0.36, 0, 0.06) @ rot_y(-5)):
        for z in (-0.37, 0.0, 0.33):
            w.box('wood#8a7454', -0.31, 0, z, 0.31, 0.022, z + 0.09, 0.002)
            for x in (-0.31, -0.045, 0.22):
                w.box('wood#7a6444', x, 0.022, z, x + 0.09, 0.100, z + 0.09, 0.003)
        for k in range(5):
            w.box('wood' + ('#9a8462', '#8a7454')[k % 2], -0.31 + 0.1375 * k - 0.0 * k, 0.100, -0.40, -0.31 + 0.1375 * k + 0.090 - 0.02 * (k == 4), 0.122, 0.44, 0.003)
    with w.push(move(0.335, 0.122, 0.11) @ rot_y(4)):
        drum(me, w, '#2a5a7a', [('冷却液', 0.06, 0.44, '#e8e4d8', 800), ('COOLANT', 0.56, 0.26, '#e8e4d8', 800)])
        with w.push(move(0.02, 0.882, -0.06) @ rot_y(34)):
            w.tube('steel', [(-0.13, 0, 0), (0.14, 0, 0)], 0.011, 12); w.box('steel', 0.13, -0.010, -0.030, 0.175, 0.010, 0.030, 0.004); w.box('steel', -0.165, -0.010, -0.018, -0.125, 0.010, 0.018, 0.004)
        w.lathe('dot#1c1410', [(0.06, 0.8525), (0, 0.8530)], 20)
    # a rag, a bucket of bolts
    with w.push(move(0.04, 0, 0.36)):
        w.lathe('galv', [(0, 0.008), (0.085, 0.008), (0.088, 0), (0.118, 0.215), (0.124, 0.218), (0.118, 0.222), (0.112, 0.214), (0.084, 0.02)], 36, crease=40); w.tube('steel', sag((-0.12, 0.208, 0), (0.12, 0.208, 0), 0.10, 18), 0.0035, 7)
        for k in range(34):
            a, q = r.uniform(0, 6.28), 0.098 * np.sqrt(r.uniform())
            with w.push(move(q * np.cos(a), 0.150 + 0.012 * (k % 3), q * np.sin(a)) @ rot_x(float(r.uniform(40, 130))) @ rot_y(float(r.uniform(0, 360)))):
                w.lathe('steel', [(0.012, 0), (0.012, 0.009), (0.0065, 0.009), (0.0065, 0.045), (0, 0.046)], 6, crease=30)


D = Court(fill, 558)
build, age = D.build, D.age
