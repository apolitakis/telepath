"""The wall between the seats and the driver, its door locked. See train.md."""
import numpy as np
from carriage import SCALE, Car, line_map, poster, words
from kit import bend, move, rot_x

EYES = [((0.8, 1.5, -2.4), (0, 1.25, 0), 40), ((-0.1, 1.5, -1.4), (-0.15, 1.45, 0), 46)]
BEVEL, NEAR, FAR, GLOW = 0.002, 0.04, 0.20, 2.2


def note(d, w, h):
    from type import write
    d.rectangle((0, 0, w, h), '#ece6d2')
    for k, (t, q) in enumerate((('すぐ戻ります', 0.17), ('Back in a minute', 0.13), ('運転士 3月2日', 0.12))):
        write(d, t, w / 2, h * (0.14 + k * 0.27), int(h * q), '#1c2a5a', 'yuji-mai', 400, middle=True)


def fill(me, w):
    # 2.60 wide; the door is 0.72 wide, and everything looks toward -z
    for s in (-1, 1):
        w.box('liner', min(s * 0.38, s * 1.30), 0.10, -0.058, max(s * 0.38, s * 1.30), 2.34, 0.0, 0.0015)
        w.box('bright', min(s * 0.38, s * 1.30), 0.0, -0.062, max(s * 0.38, s * 1.30), 0.10, 0.0, 0.002)
        w.box('bright', s * 0.380 - 0.016, 0.0, -0.070, s * 0.380 + 0.016, 2.03, 0.0, 0.006)
        # a dark window on either side, the blind behind it down
        x0, x1 = min(s * 0.52, s * 1.16), max(s * 0.52, s * 1.16)
        w.box('mask#08090b', x0, 0.98, -0.060, x1, 1.80, -0.0575)
        me.gasket(w, x0, x1, -0.060, 0.98, 1.80, 0.012)
    w.box('liner', -0.38, 2.01, -0.058, 0.38, 2.34, 0.0, 0.0015); w.box('bright', -0.400, 1.995, -0.073, 0.400, 2.032, 0.0, 0.006)
    w.box('inox', -0.362, 0.012, -0.050, 0.362, 1.995, -0.010, 0.004)
    w.box('mask#08090b', -0.22, 1.05, -0.0525, 0.22, 1.82, -0.050); me.gasket(w, -0.22, 0.22, -0.052, 1.05, 1.82, 0.012)
    for k in range(9):
        w.box('black', -0.20, 0.16 + k * 0.026, -0.0510, 0.20, 0.172 + k * 0.026, -0.0495)
    with w.push(move(0.295, 0.98, -0.050) @ rot_x(-90)):
        w.lathe('bright', [(0.030, 0), (0.030, 0.006), (0.012, 0.010), (0.011, 0.045), (0, 0.046)], 24, crease=40)
    w.tube('bright', bend([(0.295, 0.98, -0.092), (0.18, 0.98, -0.094)], 0.01, 2), 0.009, 10)
    with w.push(move(0.295, 0.88, -0.050) @ rot_x(-90)):
        w.lathe('brass', [(0.017, 0), (0.017, 0.007), (0, 0.008)], 20, crease=40); w.box('black', -0.002, 0.0075, -0.008, 0.002, 0.0085, 0.008)
    me.sign(w, (0.0, 1.92, -0.050), 0.42, 0.11, words('#d8d4c8', [('乗務員室', 0.08, 0.44, '#16171a', 800), ('Crew only', 0.60, 0.28, '#a81a14', 700)]), face='-z')
    # a sheet with tape, taped over the glass long ago
    me.sign(w, (-0.03, 1.42, -0.0540), 0.27, 0.20, note, face='-z', rough=0.85, mat='plate#ece6d2')
    for s in (-1, 1):
        with w.push(move(-0.03 + s * 0.125, 1.515, -0.0562) @ rot_z_(s * 38)):
            w.box('dot#b8a878', -0.034, -0.009, 0, 0.034, 0.009, 0.0006)
    me.sign(w, (0.84, 2.07, -0.058), 0.74, 0.20, line_map(1), face='-z', rough=0.25)
    me.sign(w, (-0.84, 2.07, -0.058), 0.56, 0.21, poster(6), face='-z', rough=0.35)
    me.sign(w, (-0.84, 0.72, -0.058), 0.50, 0.36, poster(7), face='-z', rough=0.5)
    # a folding seat for the conductor, folded, and a telephone to the front
    w.box('plush#1f4650', 0.60, 0.44, -0.110, 1.06, 0.84, -0.066, 0.016); w.box('bright', 0.58, 0.42, -0.070, 1.08, 0.46, -0.056, 0.004)
    with w.push(move(-0.455, 1.30, -0.060)):
        w.box('case#8a1c14', -0.035, -0.11, -0.030, 0.035, 0.11, 0.0, 0.008)
        w.box('grip#101113', -0.022, -0.095, -0.062, 0.022, 0.095, -0.030, 0.012)
        # its cord hangs down and comes back up into the box
        out = []
        for q in np.linspace(0, 1, 420):
            a = q * 2 * np.pi * 13
            out.append((-0.012 + 0.040 * q + 0.009 * np.sin(a), -0.10 - 0.24 * np.sin(np.pi * q), -0.046 + 0.030 * q + 0.009 * np.cos(a)))
        w.tube('black', out, 0.0022, 5)
    w.tube('pipe', bend([(1.24, 0.62, -0.060), (1.24, 0.64, -0.12), (1.24, 1.70, -0.12), (1.24, 1.72, -0.060)], 0.03, 4), 0.0125, 12)


def rot_z_(q):
    from kit import rot_z
    return rot_z(q)


D = Car(fill, 210)
build, age = D.build, D.age
