"""Somebody played here: an amplifier, a guitar on its stand, a microphone, a case with coins. 1.9 x 1.55 x 1.2 m. See skywalk.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z, rounded

EYES = [((-1.5, 1.5, -2.2), (0, 0.5, 0), 46), ((0.2, 1.2, -1.5), (-0.1, 0.35, -0.2), 50), ((1.3, 1.1, -1.5), (0.5, 0.5, 0), 44)]


def guitar(me, w):
    """Lies in the plane of x and y, its strings toward -z, its neck up. The lower bout's middle is at the origin."""
    q = np.linspace(0, 2 * np.pi, 72, endpoint=False)
    def side(a):
        u = (np.sin(a) + 1) / 2; r = 0.168 - 0.10 * u + 0.055 * np.exp(-((u - 0.90) / 0.15) ** 2) - 0.018 * np.exp(-((u - 0.58) / 0.12) ** 2)
        horn = 0.055 * np.exp(-((a - 1.05) / 0.20) ** 2) + 0.075 * np.exp(-((a - 2.10) / 0.18) ** 2)
        return (np.cos(a) * r * 1.02, 0.10 + 0.19 * np.sin(a) + horn)
    body = [side(a) for a in q]
    w.extrude('lacquer#8a1c14', body, -0.020, 0.020, 0.007)
    plate = [(x * 0.72 - 0.012, 0.095 + (y - 0.10) * 0.74) for x, y in body]
    w.extrude('lacquer#f0e8d8', plate, -0.0225, -0.0195, 0.001)
    w.box('wood#c89a5a', -0.026, 0.16, -0.036, 0.026, 0.80, -0.012, 0.007); w.box('wood#3a1c10', -0.027, 0.16, -0.040, 0.027, 0.80, -0.035, 0.001)
    for k in range(20):
        y = 0.80 - 0.62 * (1 - 2 ** (-(k + 1) / 12)) * 1.05
        w.box('bright', -0.0265, y - 0.0008, -0.0412, 0.0265, y + 0.0008, -0.0398)
        if k + 1 in (3, 5, 7, 9, 12, 15):
            ball(w, 'dot#f0ece0', 0.0035, (0, y + 0.012, -0.0400), 8, (1, 1, 0.3))
    w.extrude('wood#c89a5a', [(-0.027, 0.795), (0.027, 0.795), (0.046, 0.86), (0.036, 0.955), (-0.010, 0.975), (-0.040, 0.93), (-0.036, 0.85)], -0.030, -0.014, 0.003)
    for k in range(6):
        x0, x1 = -0.020 + k * 0.008, -0.025 + k * 0.010
        w.tube('bright', [(x1, 0.030, -0.040), (x0, 0.798, -0.0445), (x0 * 0.9, 0.845 + 0.018 * k, -0.034)], 0.0006, 4, caps=False)
        with w.push(move(x0 * 0.9, 0.845 + 0.018 * k, -0.030) @ rot_x(-90)):
            w.lathe('bright', [(0.004, 0), (0.0035, 0.010), (0, 0.010)], 10, crease=40)
        w.tube('bright', [(-0.034 - 0.001 * k, 0.840 + 0.018 * k, -0.022), (-0.056, 0.840 + 0.018 * k, -0.022)], 0.0024, 6); ball(w, 'dot#f0ece0', 0.006, (-0.061, 0.840 + 0.018 * k, -0.022), 10, (1, 0.7, 0.5))
    for k, y in enumerate((0.085, 0.120, 0.160)):
        w.box('black' if k != 1 else 'dot#f0ece0', -0.036, y - 0.008, -0.034, 0.036, y + 0.008, -0.022, 0.003)
    w.box('bright', -0.034, 0.020, -0.038, 0.034, 0.045, -0.022, 0.002)
    for k in range(3):
        with w.push(move(0.060 + 0.015 * k, 0.060 - 0.032 * k, -0.0225) @ rot_x(-90)):
            w.lathe('dot#f0ece0', [(0.012, 0), (0.009, 0.014), (0, 0.014)], 18, crease=40)


def fill(me, w):
    r = me.rng
    # the amplifier: cloth over a speaker, knobs in a row, a red eye
    with w.push(move(0.52, 0, 0.22) @ rot_y(10)):
        w.box('hide#16171a', -0.25, 0.015, -0.13, 0.25, 0.50, 0.13, 0.012); w.box('cloth#6a5a3a', -0.225, 0.045, -0.136, 0.225, 0.375, -0.128, 0.003); w.box('bright', -0.235, 0.385, -0.137, 0.235, 0.475, -0.128, 0.002)
        for k in range(7):
            with w.push(move(-0.19 + k * 0.052, 0.428, -0.137) @ rot_x(-90)):
                w.lathe('black', [(0.015, 0), (0.012, 0.014), (0, 0.015)], 18, crease=40); w.box('dot#f0ece0', -0.001, 0.0150, -0.011, 0.001, 0.0156, 0)
        me.light(w, (0.205, 0.430, -0.138), '#ff3020', 0.008); me.sign(w, (-0.14, 0.34, -0.1365), 0.13, 0.034, words('#16171a', [('雷 Kaminari', 0.14, 0.70, '#e8e2d0', 800)]), face='-z', mat='plate#16171a')
        w.tube('hide#16171a', bend([(-0.10, 0.50, 0), (-0.09, 0.535, 0), (0.09, 0.535, 0), (0.10, 0.50, 0)], 0.02, 4), 0.010, 10)
        for s in (-1, 1):
            for y in (0.03, 0.485):
                for z in (-0.12, 0.12):
                    ball(w, 'bright', 0.020, (s * 0.240, y, z), 12)
    # the guitar on its stand
    with w.push(move(-0.02, 0.0, 0.16) @ rot_y(-8)):
        for a in (-0.16, 0.16):
            w.tube('black', [(0, 0.34, 0.09), (a, 0.01, -0.06)], 0.009, 10)
        w.tube('black', [(0, 0.34, 0.09), (0, 0.01, 0.22)], 0.009, 10); w.tube('black', [(0, 0.34, 0.09), (0, 0.62, 0.10)], 0.008, 10)
        w.tube('black', bend([(-0.10, 0.20, -0.06), (-0.10, 0.19, 0.03), (0.10, 0.19, 0.03), (0.10, 0.20, -0.06)], 0.02, 4), 0.008, 10)
        with w.push(move(0, 0.265, 0.0) @ rot_x(9)):
            guitar(me, w)
    q = np.linspace(0, 1, 60)
    w.tube('rubber#101112', [(0.10 + 0.28 * u + 0.10 * np.sin(u * 9), 0.006 + 0.24 * np.clip(1 - u * 9, 0, 1) + 0.40 * np.clip((u - 0.93) / 0.07, 0, 1), 0.10 - 0.34 * np.sin(u * np.pi) + 0.06 * np.cos(u * 11) * np.sin(u * np.pi)) for u in q], 0.0035, 8)
    # the microphone
    with w.push(move(-0.34, 0, -0.02)):
        w.lathe('black', [(0.13, 0), (0.13, 0.012), (0.03, 0.024), (0.014, 0.05), (0, 0.05)], 36, crease=40); w.tube('bright', [(0, 0.03, 0), (0, 0.86, 0)], 0.010, 12); w.tube('black', [(0, 0.84, 0), (0, 0.90, 0)], 0.014, 12); w.tube('bright', [(0, 0.88, 0), (0, 1.43, 0)], 0.007, 12)
        with w.push(move(0, 1.44, 0) @ rot_x(-118)):
            w.lathe('black', [(0, -0.06), (0.012, -0.058), (0.017, 0.07), (0.020, 0.085)], 20, crease=50); ball(w, 'perf', 0.030, (0, 0.108, 0), 22); w.tube('bright', [(0.0305 * np.cos(a), 0.108, 0.0305 * np.sin(a)) for a in np.linspace(0, 6.28, 24, endpoint=False)], 0.002, 6, closed=True)
        w.tube('rubber#101112', [(0, 1.40, 0.03), (0.02, 1.0, 0.03), (-0.015, 0.6, 0.025), (0.02, 0.2, 0.03), (0.06, 0.006, 0.08), (0.30, 0.006, 0.20), (0.62, 0.006, 0.38), (0.80, 0.10, 0.37)], 0.003, 7)
    # the case, open in front, lined with plush, and what the evening brought in
    with w.push(move(0.02, 0, -0.38) @ rot_y(4)):
        shape = [(-0.52, -0.17), (-0.36, -0.20), (-0.22, -0.17), (-0.08, -0.165), (0.02, -0.10), (0.48, -0.085), (0.52, -0.06), (0.52, 0.06), (0.48, 0.085), (0.02, 0.10), (-0.08, 0.165), (-0.22, 0.17), (-0.36, 0.20), (-0.52, 0.17)]
        shape = m_.soft(shape + shape[:1], 1)[:-1]
        with w.push(rot_x(-90)):
            w.extrude('cloth#7a1c30', [(x * 0.97, y * 0.95) for x, y in shape], 0.012, 0.018)
        n = len(shape)
        for k in range(n):
            (xa, ya), (xb, yb) = shape[k], shape[(k + 1) % n]
            w.quad('hide#1a1b1e', (xa, 0.0, -ya), (xb, 0.0, -yb), (xb, 0.085, -yb), (xa, 0.085, -ya))
            w.quad('cloth#7a1c30', (xb * 0.97, 0.015, -yb * 0.95), (xa * 0.97, 0.015, -ya * 0.95), (xa * 0.985, 0.085, -ya * 0.975), (xb * 0.985, 0.085, -yb * 0.975))
        w.tube('bright', [(x * 0.993, 0.086, -y * 0.988) for x, y in shape], 0.005, 7, closed=True)
        with w.push(move(0, 0.082, 0.178) @ rot_x(14)):
            w.extrude('cloth#7a1c30', [(x, y + 0.205) for x, y in shape], -0.004, 0.004); w.extrude('hide#1a1b1e', [(x * 1.005, y * 1.01 + 0.205) for x, y in shape], 0.0045, 0.030, 0.006)
            me.sign(w, (-0.30, 0.205, -0.0045), 0.24, 0.17, words('#b89a6a', [('歌詞 忘れました', 0.08, 0.26, '#16171a', 800), ('Forgot the words.', 0.42, 0.19, '#16171a', 700), ('Please hum along', 0.66, 0.19, '#16171a', 700)]), face='-z', rough=0.9, mat='plate#b89a6a')
        for k in range(34):
            x, z = float(r.normal(-0.22, 0.13)), float(r.normal(0, 0.06))
            with w.push(move(np.clip(x, -0.46, 0.35), 0.0185 + 0.0012 * (k % 3), np.clip(z, -0.075, 0.075)) @ rot_x(float(r.normal(0, 3)))):
                w.lathe(('bright', 'brass', 'dot#a86a3a')[k % 3], [(0.0125, 0), (0.0125, 0.0018), (0.0105, 0.0016), (0, 0.0016)], 18, crease=40)
        for k in range(3):
            with w.push(move(-0.12 + 0.13 * k, 0.024, -0.02 + 0.03 * (k % 2)) @ rot_y(35 - 40 * k)):
                w.grid('dot#a8b8a0', (-0.075, 0, 0.036), (0.075, 0, 0.036), (-0.075, 0, -0.036), 14, 5, bend=lambda p, s, t, k=k: p + np.stack([0 * s, 0.014 * np.sin(s * 5 + k) ** 2, 0 * s], 1)); w.twin('dot#a8b8a0', 0.0005)
        for k in range(3):
            with w.push(move(0.28 + 0.035 * k, 0.0185 + 0.006 * k, -0.01 * k) @ rot_y(8 * k)):
                w.box('dot' + ('#c8281c', '#1c3a5a', '#e8c81c')[k], -0.060, 0, -0.060, 0.060, 0.006, 0.060, 0.001)
    # a tin of tea, still half full
    with w.push(move(0.24, 0, 0.02)):
        w.lathe('dot#2a6a4a', [(0.026, 0), (0.0325, 0.006), (0.0325, 0.108), (0.027, 0.118)], 22, crease=40); w.lathe('bright', [(0.027, 0.118), (0, 0.116)], 20, crease=40)


D = Court(fill, 522)
build, age = D.build, D.age
