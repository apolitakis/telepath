"""A mast for whoever sends and whoever listens: lattice, drums, long panels, old aerials, a red lamp. 2.0 x 6.4 x 2.0 m. See roofs.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, circle, move, rot_x, rot_y, rot_z, sag

EYES = [((-3.4, 2.0, -5.2), (0, 2.9, 0), 58), ((-1.3, 4.2, -2.1), (0, 4.3, 0), 52), ((1.2, 1.5, -1.9), (0.1, 0.7, 0), 50)]
TOP = 5.3


def leg(k, y):
    a = np.radians(90 + 120 * k); q = 0.34 - 0.20 * y / TOP; return np.array([q * np.cos(a), y, q * np.sin(a)])


def drum(w, r, tone):
    """Looks toward -z from a pipe at the origin."""
    with w.push(move(0, 0, -0.16) @ rot_x(-90)):
        w.lathe('paint' + tone, [(0.05, -0.02), (r * 0.7, 0.02), (r, 0.07), (r, 0.24), (r - 0.012, 0.255)], 48, crease=35); w.lathe('cloth#d8dad4', [(r - 0.010, 0.252), (r * 0.6, 0.268), (0, 0.276)], 48)
        for k in range(6):
            a = k * np.pi / 3; w.tube('bright', [((r + 0.006) * np.cos(a), 0.10, (r + 0.006) * np.sin(a)), ((r + 0.006) * np.cos(a), 0.255, (r + 0.006) * np.sin(a))], 0.006, 6)
    w.box('steel', -0.05, -0.07, -0.16, 0.05, 0.07, 0.03, 0.005); w.box('zinc', -0.07, -0.10, -0.03, 0.07, -0.06, 0.05, 0.003); w.box('zinc', -0.07, 0.06, -0.03, 0.07, 0.10, 0.05, 0.003)


def fill(me, w):
    r = me.rng
    w.box('plaster#7c7e7a', -0.75, 0, -0.75, 0.75, 0.16, 0.75, 0.015)
    for k in range(3):
        a = leg(k, 0); w.box('steel', a[0] - 0.09, 0.16, a[2] - 0.09, a[0] + 0.09, 0.18, a[2] + 0.09, 0.003)
        for s in (-1, 1):
            for t in (-1, 1):
                ball(w, 'bright', 0.013, (a[0] + s * 0.065, 0.188, a[2] + t * 0.065), 8)
        w.tube('zinc', [tuple(leg(k, y) + (0, 0.16, 0)) for y in np.linspace(0, TOP, 8)], 0.028, 12)
    n = 15; ys = np.linspace(0.05, TOP - 0.02, n)
    for i, y in enumerate(ys):
        for k in range(3):
            a, b = leg(k, y) + (0, 0.16, 0), leg((k + 1) % 3, y) + (0, 0.16, 0); w.tube('zinc', [tuple(a), tuple(b)], 0.011, 8)
            if i < n - 1:
                c = leg((k + 1) % 3 if i % 2 else k, ys[i + 1]) + (0, 0.16, 0); w.tube('zinc', [tuple(a if i % 2 else b), tuple(c)], 0.009, 7)
    # a pole on top with a lamp, a whip, a rod against lightning
    w.tube('zinc', [(0, TOP - 0.3, 0), (0, TOP + 0.95, 0)], 0.024, 12)
    with w.push(move(0, TOP + 0.95, 0)):
        w.lathe('dark', [(0.06, 0), (0.065, 0.03), (0.05, 0.04), (0, 0.04)], 24, crease=30); w.lathe('lens#ff2a1a', m_.soft([(0.046, 0.04), (0.052, 0.10), (0.040, 0.165), (0, 0.185)], 2), 24)
        for k in range(4):
            a = k * np.pi / 2; w.tube('bright', [(0.06 * np.cos(a), 0.03, 0.06 * np.sin(a)), (0.062 * np.cos(a), 0.13, 0.062 * np.sin(a)), (0, 0.205, 0)], 0.003, 6)
    w.tube('brass', [(0.03, TOP + 0.5, 0.02), (0.05, TOP + 0.6, 0.03), (0.05, TOP + 1.45, 0.03)], 0.006, 8, taper=[1, 1, 0.3])
    # drums at two heights, three long panels, a comb of old aerials
    for y, a, q, rr, tone in ((1.95, 35, 0.36, 0.30, '#c8ccc8'), (2.55, -70, 0.34, 0.22, '#c8ccc8'), (3.15, 160, 0.32, 0.36, '#b8c0c4')):
        with w.push(rot_y(a) @ move(0, y, -q)):
            w.tube('steel', [(0, -0.28, 0.03), (0, 0.28, 0.03)], 0.026, 12); w.beam('zinc', (0, 0.18, 0.03), (0, 0.18, 0.24), 0.05, 0.03, 0.003); w.beam('zinc', (0, -0.18, 0.03), (0, -0.18, 0.24), 0.05, 0.03, 0.003); drum(w, rr, tone)
    for a in (0, 120, 240):
        with w.push(rot_y(a + 20) @ move(0, 4.35, -0.44)):
            w.box('paint#d4d6d0', -0.085, -0.62, -0.065, 0.085, 0.62, 0.045, 0.022); w.tube('steel', [(0, -0.72, 0.10), (0, 0.72, 0.10)], 0.024, 12)
            for y in (-0.45, 0.45):
                w.beam('zinc', (0, y, 0.04), (0, y, 0.34), 0.06, 0.035, 0.003)
            for x in (-0.04, 0.04):
                w.tube('rubber#101112', [(x, -0.60, 0.0), (x, -0.74, 0.01), (x * 0.5, -0.84, 0.12), (x * 0.4, -1.1, 0.29)], 0.012, 9)
    for y, a, l, m in ((5.55, 15, 0.95, 9), (5.95, 100, 0.70, 7)):
        with w.push(rot_y(a) @ move(0, y, 0)):
            w.tube('bright', [(0, 0, 0.15), (0, 0, -l)], 0.010, 8)
            for k in range(m):
                z = 0.12 - (l + 0.08) * k / (m - 1); h = 0.26 - 0.014 * k; bent = 0.05 if k == 4 else 0.0
                w.tube('bright', [(-h, bent, z), (0, 0, z), (h, -bent * 0.3, z)], 0.0045, 6)
    # cables down one leg, in clips, to two cupboards that hum
    for k in range(7):
        x = -0.07 + 0.022 * k
        w.tube('rubber' + ('#101112', '#101112', '#1a2a4a', '#101112', '#3a1414', '#101112', '#101112')[k], [(x * 0.5, TOP - 0.9 + 0.1 * k * 0.3, 0.17)] + [(x + 0.004 * np.sin(y * 9 + k), y, 0.36 - 0.20 * (y - 0.16) / TOP) for y in np.linspace(3.9, 0.45, 12)] + [(x + 0.1, 0.22, 0.42), (x + 0.45, 0.19, 0.44 + 0.01 * k)], 0.0095, 8)
    for y in np.arange(0.7, 3.8, 0.5):
        z = 0.37 - 0.20 * (y - 0.16) / TOP; w.box('bright', -0.10, y, z - 0.005, 0.10, y + 0.022, z + 0.017, 0.002)
    for x, tone, high in ((0.45, '#b8beb8', 0.95), (-0.48, '#9aa49c', 0.72)):
        with w.push(move(x, 0.16, -0.36 if x > 0 else -0.32)):
            w.box('paint' + tone, -0.21, 0.04, -0.17, 0.21, high, 0.17, 0.010); w.box('black', -0.19, 0, -0.15, 0.19, 0.04, 0.15); w.box('paint' + tone, -0.23, high, -0.19, 0.23, high + 0.025, 0.19, 0.006)
            w.box('paint' + tone, -0.19, 0.06, -0.177, 0.19, high - 0.02, -0.169, 0.004)
            for k in range(6):
                w.box('black', -0.13, 0.11 + 0.026 * k, -0.1785, 0.13, 0.122 + 0.026 * k, -0.1765)
            w.box('bright', 0.135, high * 0.55, -0.196, 0.150, high * 0.55 + 0.10, -0.176, 0.002)
    me.sign(w, (0.45, 0.92, -0.537), 0.24, 0.22, words('#e8e2d0', [('盗聴中', 0.08, 0.36, '#a81a14', 800), ('Now listening', 0.52, 0.17, '#16171a', 700), ('小声で Speak softly', 0.76, 0.13, '#16171a', 600)], line='#a81a14'), face='-z', rough=0.5, mat='plate#e8e2d0', thick=0.0012)
    me.sign(w, (-0.48, 0.70, -0.497), 0.20, 0.10, words('#f0c81c', [('電波 Radio waves', 0.28, 0.40, '#16171a', 800)]), face='-z', rough=0.5, mat='plate#f0c81c', thick=0.0012)
    me.light(w, (0.52, 0.72, -0.5385), '#30ff70', 0.007); me.light(w, (0.55, 0.72, -0.5385), '#ffb030', 0.007)


D = Court(fill, 535)
build, age = D.build, D.age
