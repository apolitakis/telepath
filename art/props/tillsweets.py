"""The sweet shop's counter: a scale with a large dial, glasses of sticks, everything by weight. See till.md."""
import numpy as np
import stall as m_
from carriage import words
from kit import ball, bend, move, rot_x, rot_y, rot_z
from till import BEVEL, FAR, GLOW, NEAR, SCALE, T, W, Till, price

EYES = [((-1.3, 1.75, -3.0), (0, 0.85, 0), 46), ((0.1, 1.55, -1.5), (-0.1, 1.1, 0), 50), ((1.3, 1.5, -1.5), (0.9, 1.1, 0), 46)]
RED, MILK, MINT = '#b8203a', '#e9dcd2', '#9fd0c0'
LOUD = ('#e01c28', '#ffb400', '#20a04a', '#1f6ad6', '#ff6a14', '#8a2ab8', '#ff8ab0', '#f4f0e8')


def gauge(d, w, h):
    from type import write
    d.ellipse((0, 0, w, h), '#f4efe2'); d.ellipse((w * 0.03, h * 0.03, w * 0.97, h * 0.97), outline='#16171a', width=5)
    for k in range(60):
        q = k * np.pi / 30 - np.pi / 2
        a = 0.40 if k % 5 else 0.36
        d.line((w / 2 + w * a * np.cos(q), h / 2 + h * a * np.sin(q), w / 2 + w * 0.45 * np.cos(q), h / 2 + h * 0.45 * np.sin(q)), '#16171a', 3 if k % 5 else 7)
    for k in range(12):
        q = k * np.pi / 6 - np.pi / 2
        write(d, str(k * 50), w / 2 + w * 0.29 * np.cos(q), h / 2 + h * 0.29 * np.sin(q) - h * 0.03, int(h * 0.058), '#16171a', weight=700, middle=True)
    write(d, '量り売り', w / 2, h * 0.34, int(h * 0.066), '#b8203a', weight=800, middle=True); write(d, 'grams of joy', w / 2, h * 0.60, int(h * 0.045), '#16171a', weight=600, middle=True)
    q = 1.9 - np.pi / 2
    d.line((w / 2 - w * 0.08 * np.cos(q), h / 2 - h * 0.08 * np.sin(q), w / 2 + w * 0.38 * np.cos(q), h / 2 + h * 0.38 * np.sin(q)), '#b8203a', 9); d.ellipse((w * 0.47, h * 0.47, w * 0.53, h * 0.53), '#16171a')


def swirl(tone):
    """The face of a lollipop."""
    def draw(d, w, h):
        d.rectangle((0, 0, w, h), '#fff4ec')
        for k in range(6):
            p = []
            for t in np.linspace(0, 1, 26):
                q = k * np.pi / 3 + t * 2.6; p.append((w / 2 + w * 0.52 * t * np.cos(q), h / 2 + h * 0.52 * t * np.sin(q)))
            for t in np.linspace(1, 0, 26):
                q = k * np.pi / 3 + 0.52 + t * 2.6; p.append((w / 2 + w * 0.52 * t * np.cos(q), h / 2 + h * 0.52 * t * np.sin(q)))
            d.polygon(p, tone)
    return draw


def fill(me, w):
    me.body(w, 'lacquer' + MILK, 'lacquer' + RED, 'plaster#d8cfc4')
    for k in range(25):
        if k % 2 == 0:
            w.box('lacquer' + RED, -1.49 + k * 0.1192, 0.11, -0.322, -1.49 + (k + 1) * 0.1192, 0.90, -0.309, 0.003)
    # scallops under the top, like the hem of an awning
    for k in range(20):
        with w.push(move(-1.425 + k * 0.15, 0.935, -0.335)):
            q = np.linspace(np.pi, 2 * np.pi, 14)
            w.extrude('lacquer' + (MINT if k % 2 else MILK), [(0.075 * np.cos(a), 0.075 * np.sin(a)) for a in q] + [(0.075, 0.02), (-0.075, 0.02)], -0.008, 0.008, 0.003)
    me.sign(w, (0, 0.52, -0.326), 1.05, 0.44, words(MILK, [('量り売り', 0.08, 0.44, RED, 800), ('Sweets by weight', 0.56, 0.18, '#16171a', 700), ('一粒から。悩みは別料金 From one piece. Worries cost extra', 0.80, 0.09, '#5a3a3a', 600)], line=RED), face='-z', mat='plate' + MILK, thick=0.010)
    # the scale
    with w.push(move(0.05, T, 0.02)):
        w.lathe('lacquer' + MINT, [(0.16, 0), (0.165, 0.01), (0.13, 0.04), (0.10, 0.06), (0, 0.06)], 44, crease=40)
        with w.push(rot_y(180)):
            w.extrude('lacquer' + MINT, m_.soft([(-0.10, 0.05), (-0.10, 0.10), (-0.155, 0.20), (-0.155, 0.28), (-0.06, 0.375), (0.06, 0.375), (0.155, 0.28), (0.155, 0.20), (0.10, 0.10), (0.10, 0.05)], 2), -0.060, 0.060, 0.008)
        with w.push(move(0, 0.225, -0.060) @ rot_x(-90)):
            w.lathe('brass', [(0.134, 0), (0.134, 0.012), (0.124, 0.012), (0.122, 0.004)], 56, crease=40)
        me.sign(w, (0, 0.225, -0.062), 0.244, 0.244, gauge, face='-z', disc=True, rough=0.15, mat='plate#f4efe2', thick=0.004)
        w.tube('bright', [(0, 0.37, 0), (0, 0.415, 0)], 0.012, 12)
        w.lathe('bright', m_.soft([(0.03, 0.410), (0.10, 0.415), (0.17, 0.455)], 2) + [(0.172, 0.458), (0.166, 0.458), (0.10, 0.421), (0, 0.416)], 48, crease=50)
        for k in range(46):
            q, r = k * 2.4, 0.125 * np.sqrt(k / 46)
            ball(w, 'dot' + LOUD[k % 7], 0.0155, (r * np.cos(q), 0.434 + 0.10 * r + 0.024 * (1 - r / 0.125) * (k % 2), r * np.sin(q)), 10)
    # glasses with lollipops, large and small
    for j, (x, n, r) in enumerate(((-0.42, 9, 0.042), (-0.66, 7, 0.055))):
        with w.push(move(x, T, -0.06)):
            w.lathe('lacquer' + (RED, MINT)[j], [(0.05, 0), (0.055, 0.01), (0.062, 0.14), (0.066, 0.145), (0.058, 0.14), (0.050, 0.02), (0, 0.02)], 34, crease=40)
            w.lathe('dot#f0ece0', [(0.058, 0.128), (0, 0.130)], 26)
            for k in range(n):
                q = k * 2.4 + j; a = 0.045 * np.sqrt((k + 0.5) / n); tall = 0.16 + 0.085 * (k % 3) * 0.8 + 0.02 * j
                top = np.array([2.3 * a * np.cos(q), 0.12 + tall, 2.0 * a * np.sin(q)])
                w.tube('dot#f0ece0', [(a * np.cos(q), 0.10, a * np.sin(q)), tuple(top)], 0.0026, 7)
                tone = LOUD[(k + 2 * j) % 7]
                with w.push(move(*top) @ rot_y(float(me.rng.normal(0, 16)))):
                    with w.push(rot_x(-90)):
                        w.lathe('plate' + tone, [(0, -0.006), (r * 0.9, -0.006), (r, -0.002), (r, 0.002), (r * 0.9, 0.006), (0, 0.006)], 30, crease=40)
                    me.signs.append((w.at @ move(0, 0, -0.006) @ rot_y(180), 2 * r, 2 * r, swirl(tone), 0.0, 0.18, 'plate'))
    # four low glasses with lids, and a scoop beside them
    for k, (kind, name) in enumerate((('#ffe27a', '星 Stars'), ('#e01c28', '大玉 Big ones'), ('#3a2a24', 'もぐら Moles'), ('#a8c8ff', '秘密 Secrets'))):
        with w.push(move(-1.36 + k * 0.155, T, -0.13 + 0.16 * (k % 2))):
            w.lathe('bright', [(0.066, 0), (0.068, 0.01), (0.064, 0.014), (0, 0.014)], 32, crease=40)
            for j in range(64):
                q, y = j * 2.4, 0.026 + 0.0021 * j
                ball(w, 'dot' + (kind if j % 5 else LOUD[(k * 3 + j) % 8]), 0.0165, (0.049 * np.cos(q), y, 0.049 * np.sin(q)), 9, (1, 0.9, 1))
            for j in range(9):
                ball(w, 'dot' + kind, 0.017, (0.026 * np.cos(j * 2.4), 0.163, 0.026 * np.sin(j * 2.4)), 9)
            w.lathe('bright', m_.soft([(0.070, 0.187), (0.070, 0.205), (0.030, 0.222), (0, 0.224)], 2), 32, crease=50); ball(w, 'lacquer' + RED, 0.015, (0, 0.236, 0), 14)
            me.sign(w, (0, 0.070, -0.0675), 0.086, 0.036, words('#f4efe2', [(name, 0.22, 0.56, '#16171a', 800)]), face='-z', mat='plate#f4efe2')
    with w.push(move(-0.30, T + 0.012, -0.27) @ rot_y(-28)):
        q = np.linspace(-0.2, np.pi + 0.2, 12)
        w.extrude('bright', ([(0.030 * np.cos(a), 0.022 - 0.030 * np.sin(a)) for a in q] + [(0.027 * np.cos(a), 0.022 - 0.027 * np.sin(a)) for a in q[::-1]])[::-1], -0.055, 0.055, 0.001); w.tube('lacquer' + RED, [(0, 0.010, 0.055), (0, 0.022, 0.15)], 0.0075, 12)
    # cones of striped paper, one in the other, and one that is full
    for k in range(6):
        with w.push(move(0.42, T + 0.012 + k * 0.017, 0.14)):
            w.lathe('dot' + (RED if k % 2 else MILK), [(0.060, 0), (0.008, 0.15)], 28)
    with w.push(move(0.40, T, -0.18)):
        w.tube('bright', [(0.034 * np.cos(a), 0.085, 0.034 * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 24, endpoint=False)], 0.003, 7, closed=True)
        for a in (0.5, 2.6, 4.7):
            w.tube('bright', [(0.034 * np.cos(a), 0.085, 0.034 * np.sin(a)), (0.058 * np.cos(a), 0.004, 0.058 * np.sin(a))], 0.003, 7)
        w.lathe('dot' + MINT, [(0.004, 0.006), (0.054, 0.150)], 28); w.lathe('dot#f4efe2', [(0.052, 0.150), (0.004, 0.010)], 28)
        for k in range(26):
            r = 0.043 * np.sqrt(k / 26)
            ball(w, 'dot' + LOUD[k % 8], 0.0135, (r * np.cos(k * 2.4), 0.147 + 0.020 * (1 - r / 0.043), r * np.sin(k * 2.4)), 9)
    me.old_register(w, 0.95, '¥450')
    me.coins(w, 0.62, -0.23, RED); me.bell(w, 1.36, -0.22)
    me.stand(w, 1.33, 0.06, words(RED, [('本日の味', 0.08, 0.13, '#fff4e0', 800), ('Flavor of the day', 0.24, 0.07, '#fff4e0', 700), ('初恋', 0.38, 0.24, '#ffd070', 800), ('First love', 0.66, 0.10, '#ffd070', 700), ('すぐ溶けます Melts fast', 0.84, 0.065, '#fff4e0', 600)]), mat='plate' + RED, turn=-8)


D = Till(fill, 502)
build, age = D.build, D.age
