"""The chair where a memory is taken: a dentist's, with a crown of sensors instead of the lamp. 0.95 x 1.9 x 1.9 m. The feet lie toward -z. See memorybank.md."""
import numpy as np
import stall as m_
from bank import CREAM, INK, TEAL, jar
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z

EYES = [((-2.1, 1.7, -2.3), (0, 0.85, 0.05), 42), ((-1.0, 1.75, -0.35), (0, 1.15, 0.50), 46), ((1.5, 1.2, -1.0), (0.1, 0.75, 0.1), 46)]
HIDE = '#1c6a62'


def cushion(w, mat, a, b, wide, thick, roll=0.0, seams=3, n=26, tuck=0.16):
    """A pad from a to b (z, y), with side bolsters and seams pressed across."""
    a, b = np.array(a, float), np.array(b, float); long = np.linalg.norm(b - a); d = (b - a) / long; up = np.array([-d[1], d[0]]) if d[0] < 0 else np.array([d[1], -d[0]])
    up = up if up[1] > 0 else -up
    def at(s):
        def f(p, u, t):
            x = (u - 0.5) * 2; e = np.clip(1 - np.abs(x) ** 7, 0, 1) ** 0.5; q = np.clip(1 - np.abs(t * 2 - 1) ** 14, 0, 1) ** 0.5
            high = thick * e * q + (roll * np.exp(-((np.abs(x) - 0.80) / 0.13) ** 2) * q if s > 0 else 0)
            for k in range(1, seams + 1):
                high = high - s * 0.010 * np.exp(-((t - k / (seams + 1)) * long / 0.007) ** 2) * (np.abs(x) < 0.72) if s > 0 else high
            if s > 0:
                high = high - 0.008 * np.exp(-((np.abs(x) - 0.64) * wide / 2 / 0.006) ** 2)
            o = a[None] + d[None] * (t * long)[:, None] + up[None] * (high * s * (1 if s > 0 else 0.25))[:, None]
            return np.stack([x * wide / 2 * (1 - tuck * 0.15 * np.abs(t * 2 - 1) ** 6), o[:, 1], o[:, 0]], 1)
        return f
    w.grid(mat, (1, 0, 0), (0, 0, 0), (1, 1, 0), n * 3, int(n * 2.4), bend=lambda p, u, t: at(1)(p, 1 - u, t)); w.grid(mat, (0, 0, 0), (1, 0, 0), (0, 1, 0), n, n, bend=at(-1))


def fill(me, w):
    r = me.rng
    # a plate on the floor, a column, a hood of cream over the lift
    w.box('lacquer' + CREAM, -0.33, 0, -0.42, 0.33, 0.035, 0.55, 0.014); w.box('black', -0.30, 0.035, -0.39, 0.30, 0.042, 0.52, 0.003)
    w.box('lacquer' + CREAM, -0.20, 0.04, -0.14, 0.20, 0.30, 0.34, 0.035)
    for k in range(5):
        w.box('rubber#20242a', -0.155 + 0.005 * (k % 2), 0.30 + 0.020 * k, -0.095, 0.155 - 0.005 * (k % 2), 0.319 + 0.020 * k, 0.295, 0.006)
    w.box('steel', -0.23, 0.40, -0.34, 0.23, 0.435, 0.40, 0.008)
    # leg, seat and back, each on its steel, with a seam of wear where people get on
    cushion(w, 'leather' + HIDE, (-0.95, 0.335), (-0.36, 0.475), 0.44, 0.060, 0.0, 2); cushion(w, 'leather' + HIDE, (-0.37, 0.470), (0.22, 0.460), 0.54, 0.075, 0.030, 2); cushion(w, 'leather' + HIDE, (0.21, 0.475), (0.66, 1.055), 0.52, 0.070, 0.030, 3)
    w.beam('lacquer' + CREAM, (0, 0.300, -0.90), (0, 0.440, -0.33), 0.36, 0.018, 0.006, up=(0, 1, 0)); w.beam('lacquer' + CREAM, (0, 0.450, 0.235), (0, 1.030, 0.685), 0.44, 0.022, 0.008, up=(0, 0.6, -0.8))
    w.box('rubber#1a1c1e', -0.20, 0.285, -0.965, 0.20, 0.345, -0.935, 0.010)
    # a paper sheet over the seat, as at the doctor's, torn at the end
    def sheet(p, u, t):
        z = 0.10 - 0.92 * t; y = np.interp(z, [-0.95, -0.36, 0.2], [0.335, 0.475, 0.462]) + 0.084 - 0.012 * np.clip(-z - 0.3, 0, 1) + 0.0035 * np.sin(u * 15 + 5 * t) * np.sin(t * 11) + 0.004 * np.sin(t * 37 + u * 4)
        return np.stack([(u - 0.5) * 0.335, y, z + 0.022 * np.sin(u * 31) * (t > 0.97)], 1)
    w.grid('paper#e6e9e6', (0, 0, 0), (1, 0, 0), (0, 1, 0), 30, 60, bend=sheet); w.twin('paper#e6e9e6', 0.0009)
    # armrests, one with a call button on a wire
    for s in (-1, 1):
        w.tube('steel', bend([(s * 0.25, 0.43, 0.12), (s * 0.33, 0.43, 0.12), (s * 0.33, 0.665, 0.12)], 0.04, 6), 0.014, 14); w.box('leather' + HIDE, s * 0.33 - 0.042, 0.665, -0.16, s * 0.33 + 0.042, 0.712, 0.24, 0.018)
        for z in (-0.06, 0.10):
            w.box('leather#14161a', s * 0.33 - 0.046, 0.6655, z - 0.017, s * 0.33 + 0.046, 0.7155, z + 0.017, 0.004); w.box('bright', s * 0.33 - 0.014, 0.7155, z - 0.020, s * 0.33 + 0.014, 0.7185, z + 0.020, 0.001)
    w.tube('rubber#20242a', bend([(0.33, 0.70, -0.14), (0.40, 0.66, -0.16), (0.40, 0.40, -0.10), (0.24, 0.36, 0.0)], 0.06, 6), 0.0035, 6)
    with w.push(move(0.33, 0.722, -0.125) @ rot_y(20)):
        w.lathe('dot#e8e4d8', m_.soft([(0.022, -0.006), (0.024, 0.012), (0.018, 0.018)], 1), 24, crease=50); w.lathe('dot#c8201a', m_.soft([(0.015, 0.016), (0.014, 0.024), (0, 0.026)], 1), 20)
    me.sign(w, (0.33, 0.69, -0.1605), 0.070, 0.028, words('#f4f0e4', [('やめる STOP', 0.2, 0.6, '#a81a14', 800)]), face='-z', rough=0.5, mat='plate#f4f0e4', thick=0.0005)
    # the head lies in a horseshoe, the crown hangs over it on an arm
    H = np.array([0, 1.115, 0.645])
    with w.push(move(*H) @ rot_x(-38)):
        t = np.linspace(-0.5, np.pi + 0.5, 30)
        w.tube('leather' + HIDE, [(0.108 * np.cos(q), 0.022 + 0.118 * np.sin(q) - 0.02, 0.030) for q in t], 0.036, 18); w.box('steel', -0.045, -0.17, 0.045, 0.045, 0.03, 0.062, 0.006)
    w.tube('steel', bend([(0.30, 0.43, 0.34), (0.47, 0.43, 0.42), (0.47, 1.62, 0.66), (0.47, 1.76, 0.60), (0.16, 1.76, 0.42), (0, 1.74, 0.36), (0, 1.56, 0.38)], 0.09, 8), 0.019, 18)
    for p in ((0.47, 1.02, 0.541), (0.47, 1.50, 0.637)):
        with w.push(move(*p) @ rot_x(11)):
            w.lathe('lacquer' + CREAM, m_.soft([(0.030, -0.05), (0.036, -0.045), (0.036, 0.045), (0.030, 0.05)], 1), 24)
    with w.push(move(0, 1.475, 0.395) @ rot_x(24)):
        ball(w, 'bright', 0.030, (0, 0.085, 0), 20); w.lathe('lacquer' + CREAM, m_.soft([(0.172, -0.030), (0.180, -0.010), (0.165, 0.030), (0.10, 0.070), (0.03, 0.082)], 3), 56); w.lathe('black', m_.soft([(0, 0.042), (0.09, 0.028), (0.150, -0.016), (0.172, -0.030)], 2), 56)
        w.lathe('tube', [(0.152, -0.0245), (0.160, -0.0285)], 56); w.lathe('brass', m_.soft([(0.182, -0.012), (0.186, -0.004), (0.182, 0.004)], 1), 56)
        for k in range(10):
            a = k * 0.6283 + 0.2; c, s_ = np.cos(a), np.sin(a)
            w.tube('brass', bend([(0.135 * c, -0.012, 0.135 * s_), (0.128 * c, -0.085, 0.128 * s_), (0.086 * c, -0.118 - 0.012 * (k % 3), 0.086 * s_)], 0.03, 5), 0.0032, 8); ball(w, 'bright', 0.0095, (0.083 * c, -0.121 - 0.012 * (k % 3), 0.083 * s_), 14, (1, 0.7, 1))
            w.tube(('rubber#b82a20', 'rubber#20242a', 'rubber#d8b020')[k % 3], bend([(0.120 * c, 0.058, 0.120 * s_), (0.090 * c, 0.115, 0.090 * s_), (0.022 * c, 0.155 + 0.004 * k, 0.022 * s_)], 0.03, 5), 0.0036, 7)
        me.lamps.append(np.array([0, 1.40, 0.36]))
        for k in range(8):
            a = -1.57 + (k - 3.5) * 0.11
            me.light(w, (0.1835 * np.cos(a), 0.0, 0.1835 * np.sin(a)), '#30ffb0' if k < 5 else '#0a3a2a', 0.0048)
    # the bundle of wires runs down the arm into a recorder with a jar half full
    w.tube('rubber#20242a', bend([(0, 1.66, 0.345), (0.10, 1.83, 0.37), (0.44, 1.82, 0.61), (0.51, 1.55, 0.66), (0.52, 0.90, 0.53), (0.47, 0.72, 0.46)], 0.08, 7), 0.011, 12)
    with w.push(move(0.50, 0.56, 0.42) @ rot_y(28)):
        w.box('lacquer' + CREAM, -0.11, -0.10, -0.12, 0.11, 0.14, 0.12, 0.012); w.box('black', -0.095, 0.0, -0.1225, 0.095, 0.125, -0.118, 0.003)
        me.sign(w, (0, 0.063, -0.1228), 0.165, 0.10, words('#061a16', [('採憶中 REC', 0.06, 0.28, '#ff6a4a', 800), ('夏 1998 Summer', 0.40, 0.20, '#9affd8', 700), ('62%', 0.66, 0.28, '#9affd8', 800)]), face='-z', glow=0.9, mat='plate#061a16', thick=0.0006)
        for k in range(3):
            with w.push(move(-0.06 + 0.06 * k, -0.045, -0.12) @ rot_x(-90)):
                w.lathe('bright', [(0.017, 0), (0.016, 0.014), (0, 0.016)], 20, crease=35)
        with w.push(move(0.0, 0.14, 0.02)):
            w.lathe('black', [(0.060, 0), (0.060, 0.012), (0, 0.012)], 30, crease=35)
            with w.push(move(0, 0.012, 0)):
                jar(w, 0.175, 0.042, '#ffa040', True, 6)
    # a box of tissues on a clip-on tray, for everybody in the end, and a step to climb up
    with w.push(move(-0.44, 0.70, 0.16) @ rot_y(-12)):
        w.box('steel', -0.02, -0.03, -0.04, 0.10, -0.012, 0.04, 0.003); w.box('bright', -0.13, -0.012, -0.15, 0.13, -0.004, 0.15, 0.003); w.box('dot#d8a0b0', -0.060, -0.004, -0.115, 0.060, 0.058, 0.115, 0.004)
        me.sign(w, (0, 0.027, -0.1155), 0.10, 0.040, words('#d8a0b0', [('なみだ Tears', 0.22, 0.56, '#ffffff', 800)]), face='-z', rough=0.5, mat='plate#d8a0b0', thick=0.0004)
        def tissue(p, u, t):
            a = (u - 0.5) * 2.2; return np.stack([0.046 * np.sin(a) * (0.35 + t), 0.056 + 0.085 * t + 0.012 * np.sin(u * 9) * t, 0.030 * np.cos(a * 2.3) * (0.2 + t)], 1)
        w.grid('paper#f4f4f0', (0, 0, 0), (1, 0, 0), (0, 1, 0), 26, 12, bend=tissue); w.twin('paper#f4f4f0', 0.0008)
        with w.push(move(0.07, -0.004, 0.125)):
            w.lathe('dot#e8ecec', [(0.026, 0), (0.031, 0.062), (0.0325, 0.064), (0.030, 0.062), (0.025, 0.004), (0, 0.004)], 26, crease=50)
    w.box('bright', -0.62, 0.155, -0.42, -0.30, 0.175, -0.16, 0.006); w.box('rubber#20242a', -0.605, 0.175, -0.405, -0.315, 0.180, -0.175, 0.002)
    for x in (-0.60, -0.32):
        w.tube('bright', bend([(x, 0.0, -0.40), (x, 0.155, -0.37), (x, 0.155, -0.21), (x, 0.0, -0.18)], 0.02, 5), 0.010, 12)


D = Court(fill, 577)
build, age = D.build, D.age
