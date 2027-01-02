"""The break room's fridge, older than the company, with everything that people never said to each other on its door. 0.62 x 1.65 x 0.68 m. Front at -z. See memorybank.md."""
import numpy as np
import stall as m_
from bank import INK, TEAL
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z

EYES = [((-1.3, 1.6, -2.0), (0, 0.8, 0), 42), ((-0.3, 1.5, -1.05), (0.0, 1.28, 0), 48), ((0.7, 1.0, -1.1), (0.05, 0.75, 0), 48)]
SKIN = '#9ab8a0'


def door(w, y0, y1, z, hinge=1):
    """A door with a belly: round corners, higher in the middle."""
    def at(p, u, t):
        a, b = (u - 0.5) * 2, (t - 0.5) * 2
        q = np.clip(1 - np.abs(a) ** 9, 0, 1) ** 0.5 * np.clip(1 - np.abs(b) ** 16, 0, 1) ** 0.5
        return np.stack([a * 0.305, (y0 + y1) / 2 + b * (y1 - y0) / 2, z - 0.058 * q - 0.012 * q * np.clip(1 - a * a, 0, 1)], 1)
    w.grid('lacquer' + SKIN, (1, 0, 0), (0, 0, 0), (1, 1, 0), 56, 44, bend=lambda p, u, t: at(p, 1 - u, t))


def fill(me, w):
    r = me.rng
    w.box('black', -0.27, 0, -0.20, 0.27, 0.07, 0.30); w.box('lacquer' + SKIN, -0.305, 0.05, -0.24, 0.305, 1.62, 0.33, 0.035); w.box('rubber#d8d8d0', -0.290, 0.085, -0.252, 0.290, 1.600, -0.238, 0.004)
    door(w, 0.085, 1.115, -0.252); door(w, 1.130, 1.600, -0.252)
    for s, y0, y1 in ((-1, 0.86, 1.08), (-1, 1.165, 1.33)):
        x = s * 0.235; w.tube('chrome', bend([(x, y0, -0.305), (x, y0, -0.350), (x, y1, -0.350), (x, y1, -0.305)], 0.022, 6), 0.010, 14)
        for y in (y0, y1):
            w.box('chrome', x - 0.018, y - 0.018, -0.318, x + 0.018, y + 0.018, -0.300, 0.005)
    w.box('chrome', 0.05, 1.545, -0.328, 0.24, 1.570, -0.318, 0.003); me.sign(w, (0.145, 1.5575, -0.3285), 0.170, 0.020, words('#c8ccc8', [('ふゆの友 Winterfriend', 0.10, 0.80, '#1a3a5a', 800)]), face='-z', rough=0.25, mat='plate#c8ccc8', thick=0.0004)
    # the notes, a quarrel over a pudding from top to bottom
    def note(x, y, tilt, a, b, tone, rows, mag='#c8281c', z=-0.3235):
        with w.push(move(x, y, z) @ rot_z(tilt)):
            me.sign(w, (0, 0, 0), a, b, words(tone, rows), face='-z', rough=0.75, mat='plate' + tone, thick=0.0005)
            if mag:
                with w.push(move(0, b / 2 - 0.016, -0.0006) @ rot_x(-90)):
                    w.lathe('dot' + mag, m_.soft([(0.013, 0), (0.013, 0.006), (0.009, 0.009), (0, 0.009)], 1), 20)
    note(0.075, 1.40, 3, 0.16, 0.16, '#f0d848', [('私のプリン', 0.20, 0.17, INK, 800), ('食べた人?', 0.40, 0.17, INK, 800), ('Who ate my', 0.64, 0.12, INK, 600), ('pudding? Sato', 0.78, 0.12, INK, 600)])
    note(-0.085, 1.255, -4, 0.135, 0.135, '#a8d8b0', [('誰も覚えて', 0.18, 0.16, INK, 700), ('いません', 0.36, 0.16, INK, 700), ('Nobody here', 0.60, 0.12, INK, 600), ('remembers', 0.75, 0.12, INK, 600)], '#1a3c9a')
    note(0.115, 0.985, 5, 0.17, 0.15, '#f0a8b8', [('だれかが', 0.16, 0.16, INK, 800), ('消したんでしょ!', 0.35, 0.16, INK, 800), ('Because one of you', 0.60, 0.11, INK, 600), ('had it removed!', 0.75, 0.11, INK, 600)], '#1a7a4a')
    note(-0.06, 0.80, -3, 0.15, 0.18, '#f4f0e4', [('総務より', 0.15, 0.12, INK, 700), ('社員の記憶を', 0.31, 0.11, INK, 700), ('プリンのために', 0.44, 0.11, INK, 700), ('使わないこと', 0.57, 0.11, '#a81a14', 800), ('No company erasing', 0.75, 0.075, INK, 600), ('over pudding.', 0.85, 0.075, INK, 600)], '#1a1c20')
    note(0.14, 0.72, 8, 0.10, 0.10, '#f0d848', [('ごちそうさま', 0.25, 0.16, INK, 700), ('It was good', 0.55, 0.15, INK, 600)], None)
    # magnets: fruit, letters that once spelled something, a fish, a plumber's card
    for k, (c, tone) in enumerate((('わ', '#c8281c'), ('す', '#1a5ab0'), ('れ', '#e8b020'), ('る', '#2a8a4a'), ('な', '#c8281c'))):
        x, y = 0.19 - 0.052 * k, 0.47 + 0.018 * np.sin(k * 2.1); z = -0.3235 + 0.0005 * k
        with w.push(move(x, y, z + 0.002) @ rot_z(float(r.normal(0, 9)))):
            me.sign(w, (0, 0, 0), 0.044, 0.044, words(SKIN, [(c, 0.04, 0.92, tone, 800)]), face='-z', rough=0.35, mat='plate' + SKIN, thick=0.003)
    note(-0.01, 0.60, 2, 0.15, 0.085, '#e8f0f8', [('水漏れ? Leaks?', 0.14, 0.24, '#1a5ab0', 800), ('夢漏れも Dreams too', 0.48, 0.19, INK, 700), ('0120-42-42', 0.74, 0.18, '#1a5ab0', 700)], None)
    for x, y, tone in ((0.235, 1.28, '#e87a20'), (0.215, 0.86, '#c8281c')):
        ball(w, 'glaze' + tone, 0.021, (x, y, -0.318), 18, (1, 1, 0.5)); w.box('leaf', x - 0.004, y + 0.016, -0.328, x + 0.014, y + 0.024, -0.322, 0.002)
    # a child's drawing of the whole office, smiling. One of them has no face
    def crayons(d, W, H):
        from type import write
        d.rectangle((0, 0, W, H), '#faf6ea'); d.rectangle((0, H * 0.80, W, H), '#9ac070'); d.ellipse((W * 0.76, H * 0.05, W * 0.94, H * 0.30), fill='#f0b020')
        for k, (tone, s) in enumerate((('#d04030', 1.0), ('#3060b0', 1.25), ('#b0b0a8', 1.1), ('#30904a', 0.7))):
            x = W * (0.14 + 0.19 * k); t = H * (0.80 - 0.42 * s); q = W * 0.055
            d.rectangle((x - q * 0.8, t + q * 2, x + q * 0.8, H * 0.74), fill=tone); d.line((x - q * 0.4, H * 0.74, x - q * 0.4, H * 0.84), fill=INK, width=6); d.line((x + q * 0.4, H * 0.74, x + q * 0.4, H * 0.84), fill=INK, width=6); d.ellipse((x - q, t, x + q, t + q * 2), fill='#f4d0a8', outline=INK, width=4)
            if k != 2:
                d.ellipse((x - q * 0.45, t + q * 0.7, x - q * 0.25, t + q * 0.95), fill=INK); d.ellipse((x + q * 0.25, t + q * 0.7, x + q * 0.45, t + q * 0.95), fill=INK); d.arc((x - q * 0.5, t + q * 0.8, x + q * 0.5, t + q * 1.6), 20, 160, fill='#c02020', width=4)
        write(d, 'パパのかいしゃ', W * 0.06, H * 0.86, int(H * 0.10), '#c02020', weight=700)
    with w.push(move(0.02, 0.30, -0.3235) @ rot_z(-2)):
        me.sign(w, (0, 0, 0), 0.30, 0.21, crayons, face='-z', rough=0.75, mat='plate#faf6ea', thick=0.0005)
        for x in (-0.13, 0.13):
            w.box('paper#d8d0a0', x - 0.020, 0.092, -0.0012, x + 0.020, 0.112, -0.0006)
    # on top: a box of oranges, a dead plant, a first-aid tin, dust
    with w.push(move(-0.10, 1.62, 0.03) @ rot_y(5)):
        m_.tray(w, 'paper#b08a5a', -0.15, 0.15, -0.12, 0.12, high=0.10, thick=0.006)
        for i in range(4):
            for j in range(3):
                if (i, j) != (0, 0):
                    ball(w, 'glaze#e8841c', 0.034, (-0.105 + 0.070 * i, 0.050 + 0.012 * ((i + j) % 2), -0.076 + 0.076 * j), 18, (1, 0.86, 1)); ball(w, 'leaf', 0.005, (-0.105 + 0.070 * i, 0.081 + 0.012 * ((i + j) % 2), -0.076 + 0.076 * j), 7, (1, 0.5, 1))
        me.sign(w, (0, 0.050, -0.1265), 0.20, 0.056, words('#b08a5a', [('みかん Oranges 10kg', 0.24, 0.50, '#a83a14', 800)]), face='-z', rough=0.8, mat='plate#b08a5a', thick=0.0004)
    with w.push(move(0.19, 1.62, -0.02) @ rot_y(-12)):
        w.box('lacquer#f0ece4', -0.085, 0, -0.065, 0.085, 0.085, 0.065, 0.010); w.box('dot#c8281c', -0.008, 0.022, -0.0665, 0.008, 0.066, -0.064, 0.001); w.box('dot#c8281c', -0.022, 0.036, -0.0668, 0.022, 0.052, -0.064, 0.001); w.box('chrome', -0.016, 0.058, 0.0, 0.016, 0.088, 0.0)
    w.tube('rubber#1a1a1a', bend([(0.25, 0.20, 0.32), (0.34, 0.20, 0.33), (0.40, 0.008, 0.30), (0.52, 0.008, 0.26)], 0.05, 6), 0.004, 8)


D = Court(fill, 617)
build, age = D.build, D.age
