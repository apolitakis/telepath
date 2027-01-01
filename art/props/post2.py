"""The guards' post, the half for waiting: a coffee machine, a box of buns, keys on hooks, batons and a helmet. See post.md."""
import numpy as np
import keep as k_
import stall as m_
from kit import ball, bend, move, rot_x, rot_y, rot_z
from post import SCALE, H, Post

EYES = [((0.9, 1.65, 1.5), (0, 1.02, 0), 48), ((-0.1, 1.42, 0.85), (-0.30, 1.05, -0.05), 52), ((-1.0, 1.5, 1.3), (0.2, 0.98, 0), 50)]
BEVEL, NEAR, FAR, GLOW = 0.0015, 0.03, 0.12, 2.2


def fill(me, w):
    rng = me.rng
    # coffee that has been warm since noon
    with w.push(move(-0.50, 0, -0.10) @ rot_y(10)):
        w.box('case#1a1b1d', -0.11, 0, -0.14, 0.11, 0.035, 0.13, 0.010)
        w.box('case#1a1b1d', -0.11, 0.03, -0.14, 0.11, 0.34, -0.045, 0.010); w.box('case#1a1b1d', -0.11, 0.235, -0.14, 0.11, 0.345, 0.11, 0.014)
        with w.push(move(0, 0, 0.040)):
            w.lathe('bright', [(0.072, 0.034), (0.072, 0.039), (0, 0.040)], 34, crease=40)
            w.lathe('coffee', m_.soft([(0, 0.046), (0.058, 0.046), (0.066, 0.070), (0.063, 0.105)], 2) + [(0, 0.105)], 34, crease=60)
            w.lathe('black', [(0.050, 0.172), (0.052, 0.186), (0.030, 0.196), (0, 0.197)], 30, crease=40)
            w.tube('black', bend([(0.045, 0.180, 0.030), (0.085, 0.178, 0.060), (0.088, 0.090, 0.062), (0.060, 0.076, 0.042)], 0.02, 5), 0.0075, 10)
            me.pot = w.at.copy()
        me.light(w, (0.075, 0.018, 0.129), '#ff5010', 0.005)
        with w.push(move(-0.05, 0.29, 0.110) @ rot_x(90)):
            w.lathe('bright', [(0.020, 0), (0.018, 0.006), (0, 0.007)], 24, crease=40)
    for k in range(4):
        with w.push(move(-0.31, k * 0.014, -0.16)):
            w.lathe('tone#dcd8cc', [(0.025, 0), (0.036, 0.085), (0.038, 0.086), (0.038, 0.089), (0.034, 0.088), (0.024, 0.004), (0, 0.004)], 28, crease=40)
    me.cup(w, -0.33, 0.06, '#7a2a20', False, 40)
    # steamed buns, two of six left
    with w.push(move(-0.10, 0, 0.13) @ rot_y(-14)):
        q = 0.003
        w.box('tone#d8cfae', -0.15, 0, -0.105, 0.15, q, 0.105)
        for x0, z0, x1, z1 in ((-0.15, -0.105, 0.15, -0.102), (-0.15, 0.102, 0.15, 0.105), (-0.15, -0.105, -0.147, 0.105), (0.147, -0.105, 0.15, 0.105)):
            w.box('tone#a82a1c', x0, 0, z0, x1, 0.055, z1)
        with w.push(move(0, 0.055, -0.105) @ rot_x(-18)):
            w.box('tone#a82a1c', -0.15, 0, -0.003, 0.15, 0.205, 0)
            m_.card(w, 0, 0.060, 0.0004, '肉まん', '夜勤用', ink='#a82a1c', wide=0.17, tall=0.085, stem=0.0, lean=0)
        for x, z in ((-0.09, -0.045), (0.0, 0.050)):
            with w.push(move(x, 0.004, z)):
                w.lathe('sheet', [(0.044, 0), (0.044, 0.001), (0, 0.001)], 24)
                w.lathe('tone#efe6d2', m_.soft([(0, 0.001), (0.036, 0.001), (0.046, 0.018), (0.034, 0.042), (0.010, 0.050), (0, 0.047)], 3), 32, crease=70)
                for i in range(9):
                    c = np.radians(i * 40)
                    w.tube('tone#efe6d2', [(0.006 * np.cos(c), 0.050, 0.006 * np.sin(c)), (0.022 * np.cos(c + 0.5), 0.046, 0.022 * np.sin(c + 0.5)), (0.034 * np.cos(c + 0.8), 0.036, 0.034 * np.sin(c + 0.8))], 0.0026, 6)
        for x, z in ((0.09, -0.045), (0.0, -0.045), (-0.09, 0.050)):
            with w.push(move(x, 0.004, z)):
                w.lathe('sheet', [(0.044, 0), (0.044, 0.001), (0, 0.001)], 24)
    # keys on a board at the back
    with w.push(move(0.0, 0, -0.325)):
        w.box('wood1', -0.24, 0.12, 0, 0.24, 0.58, 0.016, 0.003)
        for s in (-1, 1):
            w.box('leg', s * 0.20 - 0.012, 0, -0.012, s * 0.20 + 0.012, 0.56, 0.0, 0.002)
        for j in range(3):
            for i in range(6):
                x, y = -0.19 + i * 0.076, 0.53 - j * 0.135
                w.tube('brass', bend([(x, y, 0.014), (x, y, 0.028), (x, y + 0.008, 0.032)], 0.004, 3), 0.0022, 6)
                m_.card(w, x, y + 0.010, 0.0165, f'{101 + j * 100 + i}', '', ink='#1a1a1c', wide=0.034, tall=0.016, stem=0.0, lean=0)
                if rng.uniform() < 0.72:
                    for k in range(int(rng.integers(1, 4))):
                        lean = float(rng.normal(0, 9)) + (k - 1) * 11
                        with w.push(move(x, y - 0.002, 0.024 + k * 0.0024) @ rot_z(lean)):
                            t = np.linspace(0, 2 * np.pi, 11)[:-1]
                            m = ('bright', 'brass')[k % 2]
                            w.tube(m, [(0.0095 * np.cos(q), -0.0095 + 0.0095 * np.sin(q), 0) for q in t], 0.0017, 5, closed=True)
                            w.box(m, -0.0022, -0.056, -0.001, 0.0022, -0.018, 0.001); w.box(m, 0.0, -0.055, -0.001, 0.0085, -0.045, 0.001); w.box(m, 0.0, -0.041, -0.001, 0.0065, -0.035, 0.001)
    # a helmet, and two batons in a stand
    with w.push(move(0.42, 0, 0.10) @ rot_y(-24)):
        w.lathe('grip#15181c', m_.soft([(0.126, 0.050), (0.136, 0.110), (0.118, 0.190), (0.070, 0.236), (0, 0.250)], 3), 44, crease=70)
        w.lathe('black', [(0.128, 0.052), (0.122, 0.040), (0.112, 0.052)], 40)
        t = np.radians(np.linspace(20, 160, 19))
        for q0, q1 in zip(t[:-1], t[1:]):
            p = lambda q, y, r: (r * np.cos(q), y, r * np.sin(q))
            w.quad('crt', p(q1, 0.060, 0.146), p(q0, 0.060, 0.146), p(q0, 0.160, 0.143), p(q1, 0.160, 0.143))
        w.tube('black', [(0.1445 * np.cos(q), 0.162, 0.1445 * np.sin(q)) for q in np.radians(np.linspace(5, 175, 25))], 0.005, 8)
        for s in (-1, 1):
            with w.push(move(s * 0.135, 0.130, 0.01) @ rot_z(-90 * s)):
                w.lathe('bright', [(0.022, 0), (0.020, 0.008), (0, 0.009)], 22, crease=40)
        m_.card(w, 0, 0.192, 0.121, '警備', '', ink='#e8e4d8', wide=0.070, tall=0.030, stem=0.0, lean=-38, ground='#15181c')
    with w.push(move(0.60, 0, -0.18)):
        w.box('leg', -0.065, 0, -0.085, 0.065, 0.16, 0.085, 0.006)
        for z in (-0.045, 0.045):
            with w.push(move(0, 0.08, z) @ rot_z(float(rng.normal(0, 2)))):
                w.lathe('grip#101113', [(0.017, 0), (0.017, 0.30), (0.021, 0.305), (0.021, 0.318), (0.015, 0.322), (0.015, 0.44), (0.018, 0.445), (0.018, 0.455), (0, 0.458)], 20, crease=36)
                for k in range(8):
                    w.lathe('black', [(0.0152, 0.335 + k * 0.012), (0.0170, 0.338 + k * 0.012), (0.0152, 0.341 + k * 0.012)], 18)
                t = np.linspace(0, 1, 12)
                w.tube('strap#3a3c30', [(0.018 + 0.03 * np.sin(q * np.pi), 0.44 - 0.16 * np.sin(q * np.pi / 2), 0.014 - 0.02 * q) for q in t], 0.0025, 6)
    me.radio(w, 0.26, -0.20, 8)
    # the book, open, with a pen
    with w.push(move(0.20, 0, 0.19) @ rot_y(8)):
        me.pile(w, 0, 0, 3, 0, 0.20, 0.15, top=None)
        me.paper(w, -0.055, 0, 0, 'blank', 0.102, 0.145, 0.0132); me.paper(w, 0.055, 0, 0, 'keep', 0.102, 0.145, 0.0132)
        w.tube('tone#1c3050', [(0.03, 0.0175, 0.05), (0.10, 0.0175, -0.03)], 0.0036, 8)


D = Post(fill, 64, ('drawers', 'door', 'door'))
build, age = D.build, D.age


def panes(w):
    D.panes(w)
    with w.push(D.pot):
        w.lathe('pane', [(0.059, 0.044), (0.069, 0.070), (0.064, 0.120), (0.052, 0.150), (0.050, 0.172)], 30)
