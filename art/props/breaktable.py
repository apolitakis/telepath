"""The table in the staff's break room: a lunch half eaten and a game nobody knows the rules of. 1.8 x 1.0 x 1.9 m with its chairs. Its long sides look at z. See memorybank.md."""
import numpy as np
import stall as m_
from bank import INK, TEAL, jar
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court, soda
from kit import ball, bend, move, rot_x, rot_y, rot_z, rounded

EYES = [((-1.7, 1.7, -2.2), (0, 0.55, 0), 42), ((-0.5, 1.55, -0.95), (-0.15, 0.75, 0), 48), ((0.9, 1.4, -0.9), (0.35, 0.75, 0.0), 48)]
Y = 0.74


def chair(w, x, z, turn, tone, back=True):
    """A folding chair, as every meeting room of the country has."""
    with w.push(move(x, 0, z) @ rot_y(turn)):
        for s in (-1, 1):
            w.tube('pipe', bend([(s * 0.215, 0.012, -0.22), (s * 0.200, 0.45, 0.07), (s * 0.190, 0.80, 0.25)], 0.10, 6), 0.0105, 12); w.tube('pipe', [(s * 0.190, 0.012, 0.24), (s * 0.185, 0.44, -0.17)], 0.0105, 12)
            for q in ((s * 0.215, -0.22), (s * 0.190, 0.24)):
                w.box('rubber#1a1a1a', q[0] - 0.014, 0, q[1] - 0.016, q[0] + 0.014, 0.022, q[1] + 0.016, 0.004)
        w.tube('pipe', [(-0.190, 0.80, 0.25), (0.190, 0.80, 0.25)], 0.0105, 12); w.tube('pipe', [(-0.207, 0.16, -0.12), (0.207, 0.16, -0.12)], 0.007, 10); w.tube('pipe', [(-0.188, 0.16, 0.10), (0.188, 0.16, 0.10)], 0.007, 10)
        with w.push(move(0, 0.455, -0.01) @ rot_x(-2)):
            with w.push(rot_x(-90)):
                w.extrude('rubber' + tone, rounded(0.40, 0.38, 0.05, 6), -0.004, 0.030, 0.012)
            w.box('steel', -0.19, -0.014, -0.18, 0.19, -0.002, 0.18, 0.003)
        if back:
            with w.push(move(0, 0.71, 0.212) @ rot_x(25)):
                w.extrude('rubber' + tone, rounded(0.37, 0.17, 0.03, 6), -0.012, 0.012, 0.009)


def sheet(me, w, x, z, turn, a, b, ground, rows, mat='plate', y=0.0006):
    """Something printed that lies on the table and is read from -z."""
    with w.push(move(x, Y + y, z) @ rot_y(turn) @ rot_x(90)):
        me.sign(w, (0, 0, 0), a, b, words(ground, rows), face='-z', rough=0.6, mat=mat + ground, thick=0.0005)


def fill(me, w):
    r = me.rng
    with w.push(rot_x(-90)):
        w.extrude('plaster#d8dad4', rounded(1.80, 1.00, 0.03, 5), Y - 0.026, Y, 0.003); w.extrude('black', rounded(1.806, 1.006, 0.033, 5), Y - 0.022, Y - 0.005)
    for s in (-1, 1):
        w.tube('pipe', bend([(s * 0.78, 0.012, -0.40), (s * 0.78, Y - 0.04, -0.34), (s * 0.78, Y - 0.04, 0.34), (s * 0.78, 0.012, 0.40)], 0.05, 6), 0.016, 14)
        for z in (-0.40, 0.40):
            w.box('rubber#1a1a1a', s * 0.78 - 0.02, 0, z - 0.02, s * 0.78 + 0.02, 0.03, z + 0.02, 0.006)
        w.tube('pipe', [(s * 0.78, 0.20, -0.385), (s * 0.78, 0.20, 0.385)], 0.009, 10)
    w.box('steel', -0.78, Y - 0.06, -0.012, 0.78, Y - 0.026, 0.012, 0.003)
    chair(w, -0.50, -0.72, 176, '#2a4a7a'); chair(w, 0.34, -0.78, 205, '#2a4a7a'); chair(w, -0.38, 0.74, 8, '#2a4a7a'); chair(w, 0.50, 0.66, -14, '#7a2a24')
    # somebody's cardigan over the red one
    with w.push(move(0.50, 0, 0.66) @ rot_y(-14)):
        def wool(p, u, t):
            s = (t - 0.5) * 2; over = np.clip(1 - np.abs(s) * 3.2, 0, 1); down = np.clip(np.abs(s) - 0.22, 0, 1)
            x = (u - 0.5) * (0.42 + 0.05 * np.abs(s)); drop = 0.50 * down * 0.8
            z = np.where(s > 0, 0.268 + 0.022 * np.abs(s), 0.25 - 0.515 * drop - 0.030 * np.clip(np.abs(s) * 6, 0, 1) - 0.012 * np.abs(s))
            return np.stack([x + 0.006 * np.sin(t * 21), 0.818 + 0.004 * over - 0.50 * down * 0.8, z + 0.010 * np.sin(u * 26 + s) * np.abs(s) * np.where(s > 0, 1, 0.6)], 1)
        w.grid('cloth#b8864a', (1, 0, 0), (0, 0, 0), (1, 1, 0), 40, 50, bend=lambda p, u, t: wool(p, 1 - u, t)); w.twin('cloth#b8864a', 0.004)
    # a lunch box, one corner eaten, chopsticks laid across, tea gone cold
    with w.push(move(-0.50, Y, -0.24) @ rot_y(8)):
        m_.tray(w, 'lacquer#1a1012', -0.115, 0.115, -0.085, 0.085, high=0.045, thick=0.005); w.box('lacquer#8a1a14', -0.110, 0.006, -0.080, 0.110, 0.008, 0.080)
        w.box('lacquer#1a1012', -0.004, 0.006, -0.080, 0.001, 0.040, 0.080); w.box('lacquer#1a1012', 0.001, 0.006, -0.002, 0.110, 0.038, 0.002)
        for k in range(150):
            a, b = r.uniform(-0.107, -0.010), r.uniform(-0.076, 0.076)
            if not (a < -0.05 and b < -0.02):
                ball(w, 'dot#f6f2ea', 0.0052, (a, 0.022 + 0.006 * r.uniform(), b), 6, (1.5, 0.8, 0.8))
        w.box('dot#f0ece0', -0.106, 0.008, -0.018, -0.008, 0.021, 0.077, 0.004); ball(w, 'glaze#b81c2a', 0.012, (-0.055, 0.032, 0.035), 14)
        for k in range(3):
            with w.push(move(0.028 + 0.030 * k, 0.018, 0.040) @ rot_y(20)):
                w.box('dot#f0c840', -0.011, -0.008, -0.026, 0.011, 0.014, 0.026, 0.005)
        ball(w, 'dot#c87a5a', 0.030, (0.040, 0.017, -0.042), 16, (1.2, 0.45, 0.9)); ball(w, 'leaf', 0.019, (0.088, 0.018, -0.040), 12, (0.8, 0.9, 1.1)); ball(w, 'glaze#c8281c', 0.014, (0.088, 0.022, -0.066), 14)
        for s in (-1, 1):
            w.beam('wood#5a2418', (-0.17, 0.049, 0.022 * s * 0.25 - 0.03), (0.07, 0.048, 0.010 * s - 0.045), 0.006, 0.005, 0.001)
    with w.push(move(-0.28, Y, -0.34)):
        w.lathe('glaze#4a6a5a', m_.soft([(0, 0.003), (0.022, 0), (0.030, 0.012), (0.035, 0.082), (0.032, 0.083), (0.027, 0.016), (0, 0.014)], 2), 34, crease=70); w.lathe('glaze#8a7a2a', [(0.031, 0.058), (0, 0.058)], 28)
    # cards on the table, a game in the middle. Each shows a thing, not a number
    FACE = [('傘', 'Umbrella', '#1a3c9a'), ('夏', 'Summer', '#c0281c'), ('母', 'Mother', '#c0281c'), ('鍵', 'Key', INK), ('犬', 'Dog', INK), ('海', 'Sea', '#1a3c9a'), ('嘘', 'Lie', '#c0281c'), ('雪', 'Snow', '#1a3c9a'), ('誰', 'Who', INK)]
    for k, (a, b, tone) in enumerate(FACE):
        x, z, q = (-0.10 + 0.075 * (k % 5), 0.02 + 0.10 * (k // 5), float(r.normal(0, 5))) if k < 8 else (0.40, -0.12, 24)
        sheet(me, w, x, z, q, 0.060, 0.088, '#f4f0e4', [(a, 0.12, 0.50, tone, 800), (b, 0.72, 0.15, tone, 700)], y=0.0008 + 0.0004 * k)
    for cx, cz, q0 in ((-0.05, -0.34, 0), (0.28, 0.36, 180)):
        for k in range(5):
            with w.push(move(cx, Y + 0.001 + 0.0007 * k, cz) @ rot_y(q0 + (k - 2) * 14) @ move(0, 0, 0.055)):
                w.box('dot#8a1a1a', -0.030, 0, -0.044, 0.030, 0.0006, 0.044); w.box('dot#e8d8b0', -0.022, 0.0005, -0.036, 0.022, 0.0009, 0.036)
    with w.push(move(0.10, Y, 0.18) @ rot_y(6)):
        w.box('dot#f0ece0', -0.030, 0, -0.044, 0.030, 0.019, 0.044, 0.001); w.box('dot#8a1a1a', -0.030, 0.019, -0.044, 0.030, 0.0196, 0.044)
    for k in range(11):
        with w.push(move(0.36 + 0.055 * r.normal(), Y + 0.0001, 0.07 + 0.045 * r.normal())):
            w.lathe(('brass', 'copper', 'bright')[k % 3], [(0, 0), (0.0115, 0), (0.0115, 0.0018), (0, 0.0018)], 20, crease=35)
    # one jar that should be upstairs, used as a lamp to play by
    with w.push(move(0.20, Y, -0.06)):
        jar(w, 0.165, 0.038, '#ffa040', True, 5); me.lamps.append(np.array([0.20, Y + 0.10, -0.06]))
    # a magazine, pudding cups, a thermos, an ashtray with one mint in it
    sheet(me, w, 0.62, 0.22, -18, 0.18, 0.25, '#e8c8d0', [('週刊 わすれもの', 0.05, 0.12, '#a81a5a', 800), ('Lost & Found Weekly', 0.20, 0.060, INK, 700), ('あなたの昨日、', 0.36, 0.105, INK, 800), ('売れています', 0.49, 0.105, INK, 800), ('Your yesterday is selling', 0.64, 0.055, '#a81a5a', 700), ('特集 平気なふり', 0.84, 0.070, INK, 700)], y=0.003)
    with w.push(move(0.62, Y, 0.22) @ rot_y(-18)):
        w.box('paper#e8e0d8', -0.090, 0, -0.125, 0.090, 0.0025, 0.125)
    for x, z, h in ((-0.64, 0.14, 1), (-0.56, 0.20, 0)):
        with w.push(move(x, Y, z)):
            w.lathe('glaze#f0ead0', m_.soft([(0, 0), (0.026, 0), (0.036, 0.052), (0.039, 0.054), (0.036, 0.055), (0.025, 0.004), (0, 0.003)], 1), 30, crease=50)
            w.lathe('glaze#6a3010' if h else 'glaze#d8b060', [(0.030, 0.028 if h else 0.012), (0, 0.028 if h else 0.012)], 26); w.tube('bright', [(0.01, 0.02, 0), (0.05, 0.085, 0.02)], 0.0025, 7)
    with w.push(move(0.70, Y, -0.22)):
        w.lathe('lacquer' + TEAL, m_.soft([(0, 0), (0.042, 0), (0.043, 0.19), (0.036, 0.205)], 2), 40, crease=60); w.lathe('bright', m_.soft([(0.037, 0.203), (0.039, 0.215), (0.039, 0.255), (0.034, 0.262), (0, 0.263)], 1), 36)
    with w.push(move(0.52, Y, -0.32)):
        soda(w, '#a8501a', False)


D = Court(fill, 607)
build, age = D.build, D.age
