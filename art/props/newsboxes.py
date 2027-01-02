"""Three newspaper boxes, chained to each other. 1.25 x 1.15 x 0.5 m. Front at -z. See sidewalks.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z, sag

EYES = [((-1.5, 1.4, -2.2), (0, 0.6, 0), 40), ((0.5, 1.1, -1.2), (0.1, 0.78, -0.2), 46), ((1.4, 1.2, 1.3), (0, 0.6, 0), 42)]
BOXES = (('#a81c18', 'THE DAILY HUE', '日刊 色', 'City dreams in gray again', '街は今夜も灰色の夢'), ('#1c4a8a', 'YESTERDAY', '昨日新聞', 'Tomorrow was fine', '明日は晴れだった'), ('#d8a818', 'FREE THOUGHTS', '無料の考え', 'Take one. Leave one', '一つ取って一つ置く'))


def fill(me, w):
    r = me.rng
    for k, (tone, name, ja, head, head_ja) in enumerate(BOXES):
        with w.push(move(-0.42 + 0.42 * k, 0, 0.01 * (k - 1)) @ rot_y((3, -2, 5)[k])):
            # a foot bolted to a plate, a body with a sloped head, a door with a window
            w.box('steel', -0.17, 0, -0.17, 0.17, 0.012, 0.17, 0.003); w.box('paint' + tone, -0.045, 0.012, -0.045, 0.045, 0.42, 0.045, 0.006)
            for x in (-0.14, 0.14):
                for z in (-0.14, 0.14):
                    with w.push(move(x, 0.012, z)):
                        w.lathe('steel', [(0.013, 0), (0.013, 0.010), (0, 0.011)], 6, crease=30)
            w.box('paint' + tone, -0.195, 0.42, -0.20, 0.195, 0.99, 0.20, 0.014)
            with w.push(move(-0.195, 0.99, 0) @ rot_y(90)):
                w.extrude('paint' + tone, [(-0.20, 0.0), (0.20, 0.0), (0.20, 0.03), (0.06, 0.155), (-0.20, 0.155)], 0.0, 0.39, 0.006)
            w.box('paint' + tone, -0.178, 0.445, -0.214, 0.178, 0.965, -0.198, 0.005)
            w.box('black', -0.145, 0.62, -0.2155, 0.145, 0.945, -0.212, 0.003)
            # today's paper, behind a pane that has gone dull
            paper = [(name if k else 'THE DAILY HUE', 0.035, 0.115, '#16171a', 800), (ja, 0.165, 0.075, '#6a1410', 700), (head, 0.270, 0.062, '#16171a', 700), (head_ja, 0.350, 0.058, '#16171a', 600)] + [('~' * 1, 0.1, 0.001, '#16171a', 600)] * 0
            me.sign(w, (0, 0.785, -0.2162), 0.262, 0.300, words('#d8d2c0', paper + [(t, 0.46 + 0.072 * j, 0.040, '#4a4a48', 600) for j, t in enumerate(('The mayor denies having had an', 'idea. 市長は考えを否定した。', 'Witnesses agree to forget.', '目撃者は忘れることに同意。', 'Weather: page 7 天気は七面', 'Crossword: you know the answer'))]), face='-z', rough=0.25, mat='plate#d8d2c0', thick=0.0008)
            for a, b, c, d in ((-0.145, 0.62, 0.145, 0.632), (-0.145, 0.933, 0.145, 0.945), (-0.145, 0.632, -0.133, 0.933), (0.133, 0.632, 0.145, 0.933)):
                w.box('steel', a, b, -0.2195, c, d, -0.2155, 0.0015)
            # the handle, where coins go, where they come back
            w.tube('steel', bend([(-0.07, 0.575, -0.214), (-0.07, 0.575, -0.250), (0.07, 0.575, -0.250), (0.07, 0.575, -0.214)], 0.015, 5), 0.0075, 10)
            w.box('steel', -0.060, 1.010, -0.222, 0.060, 1.110, -0.060, 0.006)
            w.box('black', -0.030, 1.082, -0.2232, 0.004, 1.086, -0.221); w.box('black', 0.018, 1.030, -0.2232, 0.046, 1.060, -0.221, 0.002)
            with w.push(move(0.032, 1.085, -0.222) @ rot_x(-90)):
                w.lathe('bright', [(0.008, 0), (0.008, 0.008), (0, 0.009)], 16, crease=35)
            me.sign(w, (-0.025, 1.045, -0.2224), 0.050, 0.030, words('#e8e4d8', [('無料 FREE' if k == 2 else '¥100', 0.2, 0.55, '#16171a', 800)]), face='-z', rough=0.4, mat='plate#e8e4d8', thick=0.0005)
            me.sign(w, (0, 0.515, -0.2143), 0.30, 0.085, words(tone, [(name, 0.10, 0.42, '#f4f0e4', 800), (ja, 0.58, 0.32, '#f4f0e4', 700)]), face='-z', rough=0.35, mat='plate' + tone, thick=0.0005)
            for s in (-1, 1):
                me.sign(w, (s * 0.1953, 0.74, 0.0), 0.32, 0.34, words(tone, [(ja, 0.12, 0.36, '#f4f0e4', 800), (name, 0.58, 0.16, '#f4f0e4', 800)]), face='-x' if s < 0 else '+x', rough=0.35, mat='plate' + tone, thick=0.0005)
            # stickers, each a little crooked
            for (x, y, text, ground, ink), turn in zip(((-0.09, 0.47, '見えない', '#16171a', '#d8ff4a'), (0.11, 0.985, 'HUM', '#e8e4d8', '#c81c50')), r.uniform(-16, 16, 2)):
                with w.push(move(x, y, -0.2148 if y < 0.9 else -0.2008) @ rot_z(float(turn))):
                    me.sign(w, (0, 0, 0), 0.080, 0.034, words(ground, [(text, 0.16, 0.66, ink, 800)]), face='-z', rough=0.5, mat='plate' + ground, thick=0.0004)
    # the chain through all three feet, and its lock
    path = sag((-0.62, 0.33, 0.07), (0.62, 0.30, 0.07), 0.10, 46)
    for i, (a, b) in enumerate(zip(path[:-1], path[1:])):
        a, b = np.array(a), np.array(b); d = (b - a) / np.linalg.norm(b - a); side = np.array([0, 0, 1.0]) if i % 2 else np.cross(d, [0, 0, 1.0]); c = (a + b) / 2
        w.tube('steel', [tuple(c + d * 0.021 * np.cos(q) + side * 0.011 * np.sin(q)) for q in np.linspace(0, 2 * np.pi, 12, endpoint=False)], 0.0038, 6, closed=True)
    with w.push(move(0.0, 0.185, 0.07)):
        w.box('dot#b8943a', -0.026, -0.030, -0.011, 0.026, 0.016, 0.011, 0.004); w.tube('bright', bend([(-0.016, 0.014, 0), (-0.016, 0.050, 0), (0.016, 0.050, 0), (0.016, 0.014, 0)], 0.014, 6), 0.0042, 10)


D = Court(fill, 551)
build, age = D.build, D.age
