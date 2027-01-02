"""The Memory Bank's machine: put in an afternoon, take out a summer. 0.9 x 2.0 x 0.95 m. Front at -z. See memorybank.md."""
import numpy as np
import stall as m_
from bank import CREAM, INK, TEAL, jar
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z

EYES = [((-1.5, 1.7, -2.4), (0, 1.0, 0), 42), ((-0.25, 1.65, -1.15), (0.02, 1.20, 0), 48), ((0.75, 1.25, -1.15), (0.05, 0.85, -0.1), 46)]


def fill(me, w):
    r = me.rng
    # a body, a desk that slopes, and side screens so that nobody sees what you think
    w.box('black', -0.42, 0, -0.30, 0.42, 0.09, 0.40); w.box('lacquer' + CREAM, -0.44, 0.09, -0.34, 0.44, 0.80, 0.42, 0.012); w.box('lacquer' + CREAM, -0.44, 0.80, 0.02, 0.44, 1.66, 0.42, 0.012)
    w.box('lacquer' + TEAL, -0.455, 1.66, -0.16, 0.455, 1.96, 0.43, 0.018)
    side = [(-0.345, 0.78), (-0.36, 0.90), (-0.18, 1.64), (0.02, 1.68), (0.02, 0.78)]
    for s in (-1, 1):
        with w.push(move(s * 0.452, 0, 0) @ rot_y(-90)):
            w.extrude('lacquer' + TEAL, [(z, y) for z, y in side], -0.014, 0.014, 0.004)
        w.box('bright', s * 0.452 - 0.016, 0.085, -0.345, s * 0.452 + 0.016, 0.78, 0.40, 0.003)
    w.box('lacquer' + CREAM, -0.40, 0.14, -0.348, 0.40, 0.74, -0.335, 0.006)
    me.sign(w, (-0.20, 0.44, -0.3485), 0.30, 0.34, words(TEAL, [('憶', 0.06, 0.62, '#ffffff', 800), ('Memory Bank', 0.78, 0.11, '#ffffff', 700)]), face='-z', rough=0.35, mat='plate' + TEAL, thick=0.001)
    for k in range(9):
        w.box('black', 0.10 + 0.030 * k, 0.20, -0.3495, 0.116 + 0.030 * k, 0.34, -0.3475)
    w.tube('bright', [(0.37, 0.52, -0.355), (0.37, 0.60, -0.355)], 0.008, 10)
    me.sign(w, (0, 1.81, -0.160), 0.84, 0.22, words(TEAL, [('記憶 お預入れ・お引出し', 0.10, 0.42, '#ffffff', 800), ('Memories in, memories out', 0.60, 0.26, '#d8fff4', 700)]), face='-z', glow=1.0, mat='plate' + TEAL, thick=0.002)
    # the desk: a screen let in, keys, slots
    with w.push(move(0, 0.80, -0.34) @ rot_x(-17)):
        # local: z runs back along the slope, y is up out of it
        w.box('lacquer#cfccbe', -0.425, -0.05, 0, 0.425, 0.012, 0.40, 0.006); w.box('black', -0.24, 0.006, 0.085, 0.12, 0.018, 0.345, 0.006)
        with w.push(move(-0.06, 0.0182, 0.215) @ rot_x(90)):
            me.sign(w, (0, 0, 0), 0.325, 0.232, words('#062a28', [('いらっしゃいませ Welcome', 0.05, 0.105, '#bffff0', 700), ('預ける Deposit', 0.24, 0.135, '#ffffff', 800), ('引き出す Withdraw', 0.43, 0.135, '#ffffff', 800), ('忘れる Forget', 0.62, 0.135, '#ffb050', 800), ('残高 Balance: 31 summers', 0.84, 0.090, '#bffff0', 600)], line='#0f8f80'), face='-z', glow=0.9, mat='plate#062a28', thick=0.001)
        for k in range(12):
            x, z = 0.185 + 0.058 * (k % 3), 0.300 - 0.055 * (k // 3)
            tone = '#c8c4b4' if k < 9 or k == 10 else '#b82a20' if k == 9 else '#2a8a4a'
            w.box('bright', x - 0.026, 0.010, z - 0.023, x + 0.026, 0.0135, z + 0.023, 0.001); w.box('dot' + tone, x - 0.021, 0.0125, z - 0.018, x + 0.021, 0.024, z + 0.018, 0.004)
            with w.push(move(x, 0.0243, z) @ rot_x(90)):
                me.sign(w, (0, 0, 0), 0.026, 0.024, words(tone, [(('1', '2', '3', '4', '5', '6', '7', '8', '9', '×', '0', '○')[k], 0.06, 0.86, INK if k not in (9, 11) else '#ffffff', 800)]), face='-z', rough=0.5, mat='plate' + tone, thick=0.0003)
        w.box('bright', 0.16, 0.011, 0.045, 0.33, 0.016, 0.085, 0.002); w.box('black', 0.175, 0.0125, 0.061, 0.315, 0.0168, 0.068); me.light(w, (0.345, 0.020, 0.065), '#30ffb0', 0.006)
    # the trough where a jar drops, lit, with one in it that nobody took
    F = 0.02
    w.box('bright', -0.36, 1.00, F - 0.016, -0.14, 1.30, F + 0.002, 0.005); w.box('black', -0.345, 1.015, F - 0.018, -0.155, 1.285, F - 0.012)
    w.box('steel', -0.345, 1.012, F - 0.110, -0.155, 1.024, F - 0.012, 0.003); w.box('steel', -0.345, 1.02, F - 0.113, -0.155, 1.060, F - 0.106, 0.002)
    w.tube('tube', [(-0.33, 1.276, F - 0.024), (-0.17, 1.276, F - 0.024)], 0.005, 8); me.lamps.append(np.array([-0.25, 1.24, F - 0.08]))
    with w.push(move(-0.262, 1.024, F - 0.060) @ rot_y(25)):
        jar(w, 0.165, 0.038)
        with w.push(move(0.0, 0.085, -0.041)):
            me.sign(w, (0, 0, 0), 0.046, 0.030, words('#f0e8d0', [('八月', 0.05, 0.50, INK, 800), ('no. 4217', 0.60, 0.32, INK, 600)]), face='-z', rough=0.7, mat='plate#f0e8d0', thick=0.0005)
    me.sign(w, (-0.25, 1.338, F - 0.0005), 0.22, 0.042, words(CREAM, [('取出口 Take your jar', 0.22, 0.56, INK, 700)]), face='-z', rough=0.5, mat='plate' + CREAM, thick=0.0005)
    # the rest for a forehead: a pad of leather in a ring of brass, two cups for the temples, a lamp that says go
    with w.push(move(0.115, 1.235, F)):
        w.box('black', -0.17, -0.115, -0.014, 0.17, 0.125, 0.002, 0.010)
        with w.push(rot_x(-90)):
            w.lathe('brass', m_.soft([(0.086, 0.012), (0.092, 0.024), (0.078, 0.030), (0.070, 0.022)], 2), 44)
        ball(w, 'leather', 0.074, (0, 0, -0.018), 30, (1, 0.94, 0.30))
        for s in (-1, 1):
            w.tube('bright', bend([(s * 0.112, 0, -0.01), (s * 0.118, 0, -0.085), (s * 0.108, 0, -0.115)], 0.03, 5), 0.007, 12); ball(w, 'rubber#1a1a1a', 0.019, (s * 0.102, 0, -0.120), 18, (0.55, 1, 1)); ball(w, 'brass', 0.008, (s * 0.090, 0, -0.120), 12, (0.5, 1, 1))
        for k in range(5):
            me.light(w, (-0.06 + 0.03 * k, 0.108, -0.016), '#30ffb0' if k < 3 else '#0a3a2a', 0.0055)
        me.sign(w, (0, -0.099, -0.0145), 0.30, 0.026, words('#101214', [('額をあてて思い出す · Lean in and remember', 0.16, 0.62, '#d8fff4', 700)]), face='-z', rough=0.4, mat='plate#101214', thick=0.0005)
    # a round mirror to see who stands behind you, a handset, warnings that every bank has
    with w.push(move(-0.25, 1.50, F - 0.004) @ rot_x(-90)):
        w.lathe('black', [(0.070, 0), (0.070, 0.012), (0.062, 0.014)], 40, crease=35); w.lathe('chrome', m_.soft([(0.062, 0.012), (0.040, 0.020), (0, 0.024)], 2), 40)
    me.sign(w, (0.115, 1.50, F - 0.0005), 0.36, 0.20, words('#f4d23c', [('振り込め詐欺に注意', 0.06, 0.20, '#a81a14', 800), ('その思い出、本当にあなたのもの？', 0.34, 0.125, INK, 700), ('Did someone call and ask you', 0.56, 0.120, INK, 700), ('to remember them? Hang up.', 0.74, 0.120, INK, 700)]), face='-z', rough=0.5, mat='plate#f4d23c', thick=0.0006)
    with w.push(move(0.365, 1.14, F - 0.004)):
        w.box('dot#2a2c32', -0.032, -0.12, -0.024, 0.032, 0.13, 0.002, 0.006)
        for y in (-0.085, 0.095):
            ball(w, 'dot#1a1c20', 0.027, (0, y, -0.040), 18, (1, 0.9, 0.8))
        w.tube('dot#1a1c20', bend([(0, -0.085, -0.050), (0, -0.05, -0.066), (0, 0.06, -0.066), (0, 0.095, -0.050)], 0.03, 5), 0.013, 14)
    t = np.linspace(0, 1, 90)
    w.tube('black', [(0.365 + 0.011 * np.cos(q * 90) + 0.045 * np.sin(q * 3.14), 1.02 - 0.16 * np.sin(q * 3.14) + 0.03 * q, F - 0.030 + 0.011 * np.sin(q * 90)) for q in t], 0.0032, 6)
    # an envelope holder on the side, tissues given away, a camera that looks at the next in line
    w.box('steel', 0.466, 0.98, -0.16, 0.50, 1.10, 0.0, 0.003)
    for k in range(7):
        w.box('paper#e8e4f0', 0.469 + 0.004 * k, 1.00, -0.150 + 0.002 * k, 0.471 + 0.004 * k, 1.18 - 0.004 * k, -0.012, 0.0003)
    with w.push(move(0.33, 1.96, -0.05)):
        w.lathe('black', [(0.044, 0), (0.044, 0.014), (0.036, 0.018)], 26, crease=35); ball(w, 'glaze#0a0c10', 0.033, (0, 0.016, 0), 22)


D = Court(fill, 571)
build, age = D.build, D.age
