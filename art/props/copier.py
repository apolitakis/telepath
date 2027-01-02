"""An office copier that has given up, with a fax's worth of notes on it. 1.25 x 1.25 x 0.75 m. Front at -z. See memorybank.md."""
import numpy as np
import stall as m_
from bank import INK, TEAL
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z

EYES = [((-1.5, 1.7, -2.0), (0, 0.65, 0), 42), ((-0.35, 1.7, -0.95), (0.02, 1.0, 0), 48), ((1.3, 1.1, -1.1), (0.1, 0.55, 0), 46)]
BODY, GREY = '#d6d6d0', '#5a5e64'


def fill(me, w):
    r = me.rng
    F = -0.34
    for x in (-0.38, 0.38):
        for z in (-0.27, 0.27):
            with w.push(move(x, 0.032, z) @ rot_y(float(r.uniform(0, 90))) @ rot_z(90)):
                w.lathe('rubber#1a1a1a', m_.soft([(0.026, -0.011), (0.032, -0.006), (0.032, 0.006), (0.026, 0.011)], 1), 22)
            w.box('steel', x - 0.02, 0.035, z - 0.02, x + 0.02, 0.07, z + 0.02, 0.003)
    w.box('dot' + BODY, -0.44, 0.07, F, 0.44, 0.94, 0.34, 0.014)
    # four drawers of paper, the second one pulled and empty
    for k in range(4):
        y = 0.09 + 0.112 * k; out = 0.16 if k == 2 else 0.0
        if out:
            w.box('black', -0.405, y, F - 0.002, 0.265, y + 0.102, F + 0.004)
            w.box('dot#3a3e44', -0.39, y + 0.010, F - out + 0.01, 0.25, y + 0.018, F + 0.01); [w.box('dot#3a3e44', x - 0.004, y + 0.010, F - out + 0.01, x + 0.004, y + 0.075, F + 0.01) for x in (-0.386, 0.246)]
            w.box('paper#f0eee4', -0.20, y + 0.018, F - out + 0.03, 0.10, y + 0.019, F, 0.0)
        w.box('dot' + BODY, -0.41, y, F - 0.020 - out, 0.27, y + 0.104, F + 0.004 - out if out else F + 0.01, 0.006); w.box('dot' + GREY, -0.17, y + 0.066, F - 0.0215 - out, 0.03, y + 0.094, F - 0.014 - out, 0.004)
        me.sign(w, (-0.355, y + 0.052, F - 0.0205 - out), 0.055, 0.046, words(BODY, [(str(k + 1), 0.05, 0.55, INK, 800), (('A4', 'A3', 'A4', '夢')[k], 0.64, 0.32, INK, 600)]), face='-z', rough=0.5, mat='plate' + BODY, thick=0.0004)
    w.box('dot' + GREY, 0.28, 0.09, F - 0.014, 0.425, 0.55, F + 0.01, 0.006)
    for k in range(10):
        w.box('black', 0.30, 0.12 + 0.016 * k, F - 0.0155, 0.405, 0.128 + 0.016 * k, F - 0.010)
    # the door for paper that got stuck: open, a strip of it torn and hanging
    w.box('black', -0.41, 0.56, F - 0.003, 0.41, 0.80, F + 0.006)
    for x, rr in ((-0.25, 0.030), (0.02, 0.038), (0.27, 0.024)):
        with w.push(move(x, 0.68, F - 0.006) @ rot_x(-90)):
            w.lathe(('dot#2a7ad0', 'dot#2aa050', 'dot#2a7ad0')[int(x > 0) + int(x > 0.2)], m_.soft([(rr, 0), (rr, 0.014), (rr * 0.6, 0.018), (0, 0.018)], 1), 26)
        w.box('dot#e8e4d8', x - 0.005, 0.68 - rr * 0.9, F - 0.026, x + 0.005, 0.68 + rr * 0.9, F - 0.022, 0.002)
    w.tube('steel', [(-0.40, 0.765, F - 0.010), (0.40, 0.765, F - 0.010)], 0.014, 14); w.tube('rubber#3a3c40', [(-0.40, 0.600, F - 0.010), (0.40, 0.600, F - 0.010)], 0.016, 14)
    def jam(p, u, t):
        x = -0.16 + 0.21 * u + 0.05 * t; y = 0.77 - 0.34 * t - 0.03 * np.sin(u * 3) * t; fold = np.abs(((t * 5) % 1) * 2 - 1)
        return np.stack([x, y, F - 0.045 - 0.05 * np.sin(t * 2.6) - 0.030 * fold], 1)
    w.grid('paper#f0eee4', (1, 0, 0), (0, 0, 0), (1, 1, 0), 10, 50, bend=lambda p, u, t: jam(p, 1 - u, t)); w.twin('paper#f0eee4', 0.0007)
    with w.push(move(0, 0.56, F - 0.005) @ rot_x(14)):
        w.box('dot' + BODY, -0.415, -0.245, -0.022, 0.415, 0, -0.004, 0.006); w.box('dot' + GREY, -0.40, -0.235, -0.005, 0.40, -0.010, -0.0025)
    # the tray where copies land, a stack of them, all the same
    w.box('dot' + GREY, 0.44, 0.70, -0.20, 0.47, 0.90, 0.22, 0.004)
    with w.push(move(0.44, 0.72, 0) @ rot_z(14)):
        w.box('dot' + GREY, 0, 0, -0.19, 0.36, 0.014, 0.21, 0.005)
        for k in range(16):
            with w.push(move(0.02 + float(r.uniform(-0.004, 0.02)), 0.015 + 0.0032 * k, float(r.uniform(-0.01, 0.01))) @ rot_y(float(r.normal(0, 1.6)))):
                w.box('paper#f0eee4', 0, 0, -0.105, 0.297, 0.0028, 0.105)
        with w.push(move(0.02, 0.0665, 0) @ rot_y(-3) @ move(0.1485, 0, 0) @ rot_x(90) @ rot_z(90)):
            me.sign(w, (0, 0, 0), 0.205, 0.290, words('#f0eee4', [('故障中', 0.10, 0.20, INK, 800), ('故障中 故障中', 0.36, 0.10, INK, 800), ('Out of order', 0.52, 0.085, INK, 700), ('Out of order', 0.64, 0.085, '#6a6a68', 700), ('Out of order', 0.76, 0.085, '#a8a8a4', 700)]), face='-z', rough=0.8, mat='plate#f0eee4', thick=0.0004)
    # the glass on top, with a face left on it, and the lid up
    w.box('dot' + BODY, -0.45, 0.94, -0.33, 0.45, 1.02, 0.35, 0.014); w.box('black', -0.39, 1.018, -0.22, 0.20, 1.0225, 0.30, 0.002); w.box('glaze#26383a', -0.36, 1.0225, -0.19, 0.17, 1.0240, 0.27, 0.0008)
    w.tube('lens#9affd8', [(-0.03, 1.0250, -0.18), (-0.03, 1.0250, 0.26)], 0.0045, 8)
    with w.push(move(0, 1.03, 0.33) @ rot_x(58)):
        w.box('dot' + BODY, -0.43, 0, -0.56, 0.24, 0.055, 0.0, 0.012); w.box('dot#f4f4f0', -0.40, -0.008, -0.53, 0.21, 0.002, -0.03, 0.004)
        w.box('dot' + GREY, -0.36, 0.054, -0.40, 0.10, 0.085, -0.10, 0.010)
    for x in (-0.33, 0.13):
        w.box('steel', x - 0.03, 1.00, 0.30, x + 0.03, 1.05, 0.355, 0.006)
    # keys and a screen that leans up
    with w.push(move(0.0, 1.022, -0.275)):
        w.box('dot' + GREY, 0.225, 0, -0.045, 0.44, 0.014, 0.28, 0.006)
        for k in range(12):
            w.box('dot#e8e6dc', 0.247 + 0.030 * (k % 3), 0.013, 0.02 - 0.026 * (k // 3) + 0.05, 0.270 + 0.030 * (k % 3), 0.019, 0.039 - 0.026 * (k // 3) + 0.05, 0.003)
        for z, tone, rr in ((0.055, '#2ab060', 0.021), (-0.005, '#d03a28', 0.014)):
            with w.push(move(0.395, 0.013, z)):
                w.lathe('lens' + tone, m_.soft([(rr, 0), (rr, 0.007), (rr * 0.7, 0.010), (0, 0.010)], 1), 24)
        with w.push(move(0.332, 0.012, 0.16) @ rot_x(38)):
            w.box('black', -0.10, 0, -0.012, 0.10, 0.135, 0.006, 0.005)
            me.sign(w, (0, 0.068, -0.0125), 0.180, 0.112, words('#3a0c08', [('紙詰まり Paper jam', 0.06, 0.17, '#ffffff', 800), ('場所 Where: 昨日 Yesterday', 0.32, 0.13, '#ffb0a0', 700), ('開けて、忘れて、閉める', 0.54, 0.13, '#ffffff', 700), ('Open. Forget. Close.', 0.74, 0.13, '#ffffff', 700)]), face='-z', glow=0.9, mat='plate#3a0c08', thick=0.0006)
    # notes that people stuck on it over the months
    for x, y, tilt, a, b, tone in ((-0.28, 0.875, 4, '使用禁止', "Don't use", '#f0d848'), (-0.07, 0.868, -6, '直しました', 'Fixed it. Kaz', '#a8e0b0'), (0.13, 0.880, 3, '直ってない', 'You did not', '#f0a8b8'), (0.325, 0.865, -4, '誰?', 'Who is Kaz?', '#a8c8f0')):
        with w.push(move(x, y, F - 0.0008) @ rot_z(tilt)):
            me.sign(w, (0, 0, 0), 0.105, 0.105, words(tone, [(a, 0.16, 0.24, INK, 800), (b, 0.56, 0.15, INK, 600)]), face='-z', rough=0.8, mat='plate' + tone, thick=0.0005)
    w.tube('rubber#1a1a1a', bend([(-0.36, 0.20, 0.335), (-0.42, 0.20, 0.37), (-0.50, 0.008, 0.36), (-0.62, 0.008, 0.33)], 0.05, 6), 0.005, 8)
    # a potted plant got its place on the far corner. It's plastic, and it still managed to wilt
    with w.push(move(0.33, 1.022, 0.28)):
        w.lathe('dot#a85a3a', m_.soft([(0, 0), (0.030, 0), (0.040, 0.055), (0.043, 0.056), (0.043, 0.066), (0.036, 0.066), (0.034, 0.054), (0, 0.052)], 1), 28, crease=45)
        for k in range(16):
            a = k * 2.4; q = 0.03 + 0.05 * r.uniform(0.4, 1); h = 0.07 + 0.06 * r.uniform()
            pts = bend([(0, 0.05, 0), (q * 0.5 * np.cos(a), 0.05 + h, q * 0.5 * np.sin(a)), (q * 1.5 * np.cos(a), 0.03 + h * 0.6, q * 1.5 * np.sin(a))], 0.03, 5)
            w.tube('rubber#4f7a3c', pts, 0.0035, 5, taper=None); ball(w, 'rubber#5f8a44', 0.014, pts[-1], 8, (1, 0.35, 1))


D = Court(fill, 587)
build, age = D.build, D.age
