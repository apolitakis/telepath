"""The Registry's card cabinet: sixty drawers of oak with brass pulls, one left open, a lamp and a reading shelf. 1.7 x 1.75 x 0.75 m. Front at -z. See registry.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z
from registry import INK, PALE, plate

EYES = [((-1.5, 1.6, -2.1), (0, 0.80, 0), 48), ((-0.25, 1.50, -1.05), (-0.18, 1.0, -0.2), 48), ((0.75, 1.35, -1.0), (0.3, 1.0, 0), 46)]
NAMES = [('愛', 'Affection'), ('秋', 'Autumn'), ('朝', 'Breakfasts'), ('犬', 'Dogs'), ('言い訳', 'Excuses'), ('海', 'Sea'), ('駅', 'Stations'), ('音', 'Hums'), ('鍵', 'Keys'), ('風', 'Wind'), ('喧嘩', 'Quarrels'), ('後悔 あ', 'Regret A–F'), ('後悔 か', 'Regret G–M'), ('後悔 さ', 'Regret N–Z'), ('再会', 'Reunions'),
         ('試験', 'Exams'), ('写真', 'Photos'), ('すき', 'Crushes'), ('席', 'Seats'), ('空', 'Skies'), ('台所', 'Kitchens'), ('父', 'Fathers'), ('手', 'Hands'), ('電話', 'Calls'), ('友', 'Friends'), ('夏', 'Summers'), ('匂い', 'Smells'), ('猫', 'Cats'), ('花火', 'Fireworks'), ('母', 'Mothers'),
         ('部屋', 'Rooms'), ('帽子', 'Hats'), ('窓', 'Windows'), ('道', 'Roads'), ('名前', 'Names'), ('約束', 'Promises'), ('雪', 'Snow'), ('夜', 'Nights'), ('嘘', 'Lies'), ('笑い', 'Laughs'), ('？', '?'), ('空', 'Empty'), ('春', 'Spring'), ('冬', 'Winter'), ('傘', 'Umbrellas'), ('指輪', 'Rings'), ('橋', 'Bridges'), ('歌', 'Songs')]


def fill(me, w):
    r = me.rng
    oak, dark = 'wood#9a6434', 'wood#5e381c'
    # legs and a stretcher, the case, a top with a lip
    for s in (-1, 1):
        for z in (-0.17, 0.17):
            w.box(dark, s * 0.74 - 0.030, 0, z - 0.030, s * 0.74 + 0.030, 0.46, z + 0.030, 0.006)
        w.box(dark, s * 0.74 - 0.015, 0.14, -0.15, s * 0.74 + 0.015, 0.18, 0.15, 0.004)
    w.box(dark, -0.72, 0.145, -0.015, 0.72, 0.178, 0.015, 0.004); w.box(oak, -0.80, 0.44, -0.225, 0.80, 0.50, 0.225, 0.008); w.box(oak, -0.785, 0.50, -0.205, 0.785, 1.22, 0.215, 0.004); w.box(oak, -0.82, 1.22, -0.245, 0.82, 1.258, 0.235, 0.010)
    # drawers: eight across, six up, each with its card in a brass frame and a hook for a finger
    a, b = 1.54 / 8, 0.70 / 6
    for i in range(8):
        for j in range(6):
            x, y = 0.77 - a * (i + 0.5), 0.51 + b * (5 - j + 0.5)
            out = 0.30 if (i, j) == (5, 1) else 0.018 * float(r.uniform(0, 1)) ** 6
            z = -0.208 - out
            with w.push(move(x, y, z)):
                w.box(oak, -a * 0.47, -b * 0.455, -0.006, a * 0.47, b * 0.455, 0.014, 0.004)
                ja, en = NAMES[(i + j * 8) % len(NAMES)]
                w.box('brass', -0.052, -0.006, -0.0095, 0.052, 0.046, -0.005, 0.002)
                me.sign(w, (0, 0.021, -0.0096), 0.092, 0.040, words('#f0e4c4' if (i * 5 + j) % 7 else '#e4d4a8', [(ja, 0.06, 0.52, INK, 800), (en, 0.62, 0.30, INK, 600)]), face='-z', rough=0.75, mat='plate#f0e4c4', thick=0.0004)
                w.tube('brass', bend([(-0.020, -0.016, -0.005), (-0.020, -0.026, -0.022), (0.020, -0.026, -0.022), (0.020, -0.016, -0.005)], 0.010, 5), 0.0032, 8)
                if out > 0.1:
                    # the open one: sides, cards by the hundred with tabs, a rod through them
                    for s in (-1, 1):
                        w.box(oak, s * a * 0.43 - 0.004, -b * 0.44, 0.010, s * a * 0.43 + 0.004, b * 0.20, 0.32, 0.001)
                    w.box(oak, -a * 0.43, -b * 0.44, 0.010, a * 0.43, -b * 0.40, 0.32, 0.001)
                    for k in range(46):
                        q = 0.018 + 0.0060 * k; lean = 16 if k < 16 else -7
                        with w.push(move(0, -b * 0.40, q + (0.014 if k >= 16 else 0)) @ rot_x(lean)):
                            w.box('paper#f2ead2' if k % 9 else 'paper' + ('#e0a088', '#a8c0d8', '#c8d8a0')[k // 9 % 3], -0.072, 0, -0.0008, 0.072, 0.078 + (0.011 if k % 9 == 0 else 0.002 * (k % 3)), 0.0008, 0)
                    w.tube('brass', [(0, -b * 0.28, -0.008), (0, -b * 0.28, 0.30)], 0.0022, 8)
    # a shelf pulled out to write on, a card on it, a pencil on a string
    w.box(oak, 0.18, 0.472, -0.47, 0.66, 0.490, -0.20, 0.003); ball(w, 'brass', 0.010, (0.42, 0.481, -0.478), 14)
    with w.push(move(0.40, 0.4905, -0.35) @ rot_y(-9) @ rot_x(90)):
        me.sign(w, (0, 0, 0), 0.22, 0.14, words('#f4ecd4', [('後悔 · 三一七', 0.08, 0.15, INK, 800), ('言わなかったこと', 0.32, 0.13, '#1a3c9a', 700), ('What I didn’t say', 0.52, 0.11, '#1a3c9a', 600), ('貸出中 Out on loan', 0.76, 0.12, '#a81a14', 800)], line='#a81a14'), face='-z', rough=0.8, mat='plate#f4ecd4', thick=0.0004)
    w.tube('dot#d8a828', [(0.55, 0.4945, -0.40), (0.61, 0.4945, -0.27)], 0.0038, 6)
    # above: a lamp with a green shade, a bell, a stack of cards nobody has filed, a plant that likes the lamp, a stamp
    with w.push(move(-0.52, 1.258, 0.02)):
        w.lathe('brass', m_.soft([(0, 0), (0.085, 0), (0.088, 0.010), (0.060, 0.024), (0.016, 0.032), (0.011, 0.06), (0.011, 0.27), (0.016, 0.28), (0, 0.285)], 1), 40)
        w.tube('brass', bend([(0, 0.27, 0), (0, 0.335, 0), (0, 0.345, -0.07)], 0.03, 6), 0.007, 12)
        with w.push(move(0, 0.325, -0.075) @ rot_x(8)):
            shade = [(0.062 * np.cos(q), 0.050 * np.sin(q)) for q in np.linspace(0.05, np.pi - 0.05, 20)]
            with w.push(rot_y(90)):
                w.extrude('glaze#0c5a3a', shade + [(p[0] * 0.94, p[1] * 0.92) for p in shade[::-1]], -0.145, 0.145, 0.002)
            w.tube('lens#ffd8a0', [(-0.10, 0.008, 0), (0.10, 0.008, 0)], 0.012, 12)
            for s in (-1, 1):
                with w.push(move(s * 0.146, 0.018, 0) @ rot_z(90)):
                    w.lathe('brass', [(0, -0.004), (0.016, -0.004), (0.016, 0.004), (0, 0.004)], 18, crease=35)
        t = np.linspace(0, 1, 12)
        for q in t:
            ball(w, 'brass', 0.0024, (0.05, 0.31 - 0.10 * q, -0.10), 6)
    me.lamps.append(np.array([-0.52, 1.50, -0.16]))
    for k in range(4):
        h0 = 1.258 + 0.026 * k
        with w.push(move(-0.10 + 0.012 * (k % 2), h0, -0.02) @ rot_y(-8 + 6 * k)):
            w.box('paper#f0e6cc', -0.064, 0, -0.042, 0.064, 0.0235, 0.042, 0.001); w.box('rubber#b85a30', -0.0655, 0, -0.005, 0.0655, 0.0246, 0.005, 0.001)
    plate(me, w, (0.20, 1.315, 0.0), 0.24, 0.11, [('索引', 0.08, 0.48, INK, 800), ('Index. Please wash your hands', 0.64, 0.20, INK, 600)], '#e8dcc0'); w.box(dark, 0.07, 1.256, -0.008, 0.33, 1.268, 0.045, 0.003); w.box(dark, 0.08, 1.26, 0.0005, 0.32, 1.37, 0.010, 0.003)
    with w.push(move(0.46, 1.258, -0.06)):
        w.lathe('black', [(0.042, 0), (0.042, 0.010), (0.034, 0.014)], 30, crease=35); w.lathe('brass', m_.soft([(0.036, 0.014), (0.036, 0.022), (0.026, 0.038), (0.006, 0.042), (0.005, 0.050), (0, 0.052)], 2), 32)
    with w.push(move(0.66, 1.258, 0.04)):
        w.lathe('paint#a8522c', m_.soft([(0, 0), (0.050, 0), (0.066, 0.095), (0.072, 0.097), (0.072, 0.112), (0.060, 0.112), (0.056, 0.09)], 1), 32); w.lathe('paint#2a1c12', [(0.058, 0.096), (0, 0.100)], 24)
        for k in range(17):
            q, l = k * 2.4, 0.10 + 0.09 * float(r.uniform(0.2, 1)); x, z = l * 0.85 * np.cos(q), l * 0.85 * np.sin(q); y = 0.12 + 0.17 * float(r.uniform(0.3, 1))
            w.tube('rubber#3f6a34', [(0, 0.10, 0), (x * 0.5, y + 0.02, z * 0.5), (x, y, z)], 0.0022, 6)
            with w.push(move(x, y, z) @ rot_y(-np.degrees(q)) @ rot_z(-28)):
                ball(w, 'rubber' + ('#4a7a3c', '#5a8a48', '#3f6a34')[k % 3], 0.027, (0.012, 0, 0), 12, (1.25, 0.10, 0.85))


D = Court(fill, 743)
build, age = D.build, D.age
