"""The record shop's counter: two turntables, one of them playing, headphones, a crate of singles. See till.md."""
import numpy as np
import stall as m_
from carriage import words
from kit import ball, bend, move, rot_x, rot_y, rot_z, rounded
from till import BEVEL, FAR, GLOW, NEAR, SCALE, T, W, Till, price

EYES = [((-1.3, 1.75, -3.0), (0, 0.85, 0), 46), ((-0.3, 1.75, -1.2), (-0.35, 1.0, 0.02), 50), ((1.2, 1.5, -1.6), (0.8, 1.05, 0), 48)]
OAK, AMBER = '#6a3a1a', '#ffb04a'
SLEEVES = (('遠い隣人', 'FAR NEIGHBOR', '#0e2a4a', '#ffb24a'), ('モグラ楽団', 'MOLE ORCHESTRA', '#c8401c', '#ffe9c0'), ('誰かの鼻歌', 'SOMEBODY HUMMING', '#f2c21a', '#6a1a10'),
           ('雨、二時間', 'RAIN, TWO HOURS', '#3a5a5e', '#dff4f0'), ('深夜バスの歌', 'NIGHT BUS SONGS', '#14141c', '#35d0ff'), ('忘れた曲', 'THE ONE I FORGOT', '#d8d2c4', '#a81a2e'))


def sleeve(k):
    jp, en, ground, ink = SLEEVES[k % 6]
    def draw(d, w, h):
        d.rectangle((0, 0, w, h), ground)
        if k % 3 == 0:
            for q in range(7):
                r = w * (0.34 - q * 0.045); d.ellipse((w * 0.5 - r, h * 0.56 - r, w * 0.5 + r, h * 0.56 + r), outline=ink, width=7)
        elif k % 3 == 1:
            for q in range(6):
                d.rectangle((w * (0.10 + q * 0.14), h * (0.80 - 0.07 * ((q * 5) % 6)), w * (0.19 + q * 0.14), h * 0.86), ink)
        else:
            d.chord((w * 0.15, h * 0.35, w * 0.85, h * 1.05), 180, 360, ink); d.ellipse((w * 0.40, h * 0.42, w * 0.48, h * 0.50), ground); d.ellipse((w * 0.56, h * 0.42, w * 0.64, h * 0.50), ground)
        from mall import print_rows
        print_rows(d, w, h, [(jp, 0.04, 0.13, ink, 800, 0.06), (en, 0.185, 0.065, ink, 700, 0.065)])
    return draw


def label(tone, jp):
    def draw(d, w, h):
        from type import write
        d.rectangle((0, 0, w, h), tone); d.ellipse((w * 0.06, h * 0.06, w * 0.94, h * 0.94), outline='#16171a', width=4)
        write(d, jp, w / 2, h * 0.18, int(h * 0.15), '#16171a', weight=800, middle=True); write(d, 'SIDE B', w / 2, h * 0.66, int(h * 0.10), '#16171a', weight=700, middle=True); d.ellipse((w * 0.47, h * 0.47, w * 0.53, h * 0.53), '#16171a')
    return draw


def turntable(me, w, x, z, play, tone):
    with w.push(move(x, T, z)):
        for a in (-0.18, 0.18):
            for b in (-0.13, 0.13):
                with w.push(move(a, 0, b)):
                    w.lathe('black', [(0.026, 0), (0.026, 0.018), (0, 0.018)], 20, crease=40)
        w.box(tone, -0.225, 0.016, -0.175, 0.225, 0.075, 0.175, 0.006); w.box('bright', -0.219, 0.0745, -0.169, 0.219, 0.0775, 0.169, 0.001)
        with w.push(move(0.045, 0.077, 0)):
            w.lathe('bright', [(0.155, 0), (0.157, 0.004), (0.157, 0.018), (0.152, 0.020), (0, 0.020)], 72, crease=40)
            for k in range(72):
                q = k * np.pi / 36
                ball(w, 'black', 0.0016, (0.1572 * np.cos(q), 0.011, 0.1572 * np.sin(q)), 5)
            w.lathe('rubber#14151a', [(0.148, 0.020), (0.147, 0.0235), (0, 0.0235)], 64, crease=40)
            if play:
                w.lathe('vinyl', [(0.150, 0.0235), (0.1505, 0.0250), (0.149, 0.0262), (0.052, 0.0256)], 72, crease=40)
                with w.push(move(0, 0.0256, 0) @ rot_y(28)):
                    w.lathe('plate#e8a020', [(0.052, 0), (0.050, 0.0006), (0, 0.0006)], 44)
                    me.signs.append((w.at @ move(0, 0.0006, 0) @ rot_x(-90), 0.104, 0.104, label('#e8a020', '鼻歌'), 0.0, 0.5, 'plate'))
            w.lathe('bright', [(0.0035, 0.024), (0.0035, 0.036), (0, 0.037)], 12, crease=40)
        # the arm: a weight, a bend, a head; down on the record or on its rest
        with w.push(move(-0.165, 0.077, 0.095) @ rot_y(-24 if play else 2)):
            w.lathe('black', [(0.030, 0), (0.030, 0.010), (0.018, 0.016), (0.016, 0.034), (0, 0.036)], 28, crease=40)
            w.tube('bright', bend([(0, 0.040, 0.05), (0, 0.040, -0.10), (0.022, 0.038, -0.17), (0.030, 0.033, -0.205)], 0.04, 5), 0.0042, 12)
            with w.push(move(0, 0.040, 0.030) @ rot_x(90)):
                w.lathe('black', [(0, 0), (0.014, 0.001), (0.015, 0.004), (0.015, 0.030), (0, 0.032)], 22, crease=40)
            w.box('black', 0.021, 0.0285, -0.238, 0.040, 0.036, -0.202, 0.002); me.light(w, (0.031, 0.031, -0.240), '#ffb04a', 0.002)
        for k in range(2):
            with w.push(move(-0.19 + 0.032 * k, 0.077, -0.140)):
                w.lathe('black', [(0.011, 0), (0.010, 0.010), (0, 0.010)], 18, crease=40)
        me.light(w, (-0.115, 0.080, -0.140), '#ff4030' if play else '#3a1210', 0.0035)
        w.box('black', -0.205, 0.0772, -0.06, -0.195, 0.079, 0.02); w.box('bright', -0.212, 0.079, -0.028, -0.188, 0.087, -0.018, 0.001)
        for s in (-1, 1):
            w.box('black', s * 0.15 - 0.02, 0.05, 0.172, s * 0.15 + 0.02, 0.095, 0.185, 0.003)


def phones(w, tone):
    """Headphones over a hook. The band runs over the origin, the cups hang below."""
    q = np.linspace(0, np.pi, 18)
    w.tube('black', [(0.078 * np.cos(a), -0.075 + 0.078 * np.sin(a), 0) for a in q], 0.0065, 10); w.tube('hide#1a1b1e', [(0.070 * np.cos(a), -0.075 + 0.074 * np.sin(a), 0) for a in q[4:-4]], 0.010, 10)
    for s in (-1, 1):
        w.tube('bright', [(s * 0.078, -0.072, 0), (s * 0.080, -0.125, 0)], 0.0035, 8)
        with w.push(move(s * 0.078, -0.135, 0) @ rot_z(-s * 90 + s * 6)):
            w.lathe('lacquer' + tone, m_.soft([(0, 0.022), (0.028, 0.020), (0.036, 0.010), (0.037, 0.0)], 2)[::-1], 28, crease=60); w.lathe('hide#1a1b1e', m_.soft([(0.037, 0.001), (0.041, -0.008), (0.036, -0.020), (0.020, -0.018), (0, -0.012)], 2)[::-1], 28, crease=70)


def fill(me, w):
    me.body(w, 'wood' + OAK, 'black', 'wood#7a4622')
    # boards on the front with a gap between them, covered in what bands leave behind
    for k in range(6):
        w.box('wood#7a4622', -1.495, 0.115 + k * 0.137, -0.326, 1.495, 0.245 + k * 0.137, -0.309, 0.005)
    r = me.rng
    TAGS = (('昨日', '#f2c21a', '#16171a'), ('静かに', '#16171a', '#e8e2d0'), ('LOUD', '#c8281c', '#ffffff'), ('B面', '#1c5aa8', '#ffffff'), ('モグラ', '#e8e2d0', '#a81a14'), ('♪ 無料', '#2a8a4a', '#ffffff'), ('SOLD', '#e0287a', '#ffffff'), ('再生中 ON', '#0e2a4a', '#ffb24a'))
    for k in range(26):
        t, g, i = TAGS[k % 8]
        x, y, a = float(r.uniform(0.60, 1.40)) * (1 if k % 2 else -1), float(r.uniform(0.20, 0.84)), float(r.uniform(0.09, 0.17))
        if abs(x) < 0.66 and y > 0.24:
            continue
        with w.push(move(x, y, -0.3262 - 0.0006 * (k % 5)) @ rot_z(float(r.normal(0, 11)))):
            me.sign(w, (0, 0, 0), a, a * (0.5 if k % 3 else 1.0), words(g, [(t, 0.24, 0.52 if k % 3 else 0.34, i, 800)], line=i), face='-z', mat='plate' + g, disc=False, thick=0.0008)
    for j in range(4):
        with w.push(move(-0.50 + j * 0.333, 0.535, -0.329) @ rot_z(float(r.normal(0, 1.5)))):
            me.sign(w, (0, 0, 0), 0.315, 0.315, sleeve(j + (j > 1)), face='-z', rough=0.28, mat='plate' + SLEEVES[(j + (j > 1)) % 6][2], thick=0.004)
            for s in (-1, 1):
                w.box('dot#d8cfae', s * 0.135 - 0.022, 0.146, -0.0052, s * 0.135 + 0.022, 0.166, -0.0040)
    me.disc = (-0.68 + 0.045, 0.0)
    turntable(me, w, -0.68, 0.0, True, 'wood#3a2012'); turntable(me, w, -0.14, 0.0, False, 'lacquer#c8c4b8')
    # a mixer between them, cables that go down behind
    with w.push(move(-0.41, T, 0.02)):
        w.box('black', -0.040, 0, -0.14, 0.040, 0.060, 0.14, 0.004)
        for k in range(4):
            with w.push(move(0, 0.060, -0.10 + k * 0.045)):
                w.lathe('bright', [(0.012, 0), (0.011, 0.014), (0, 0.014)], 20, crease=40)
        for k in range(8):
            me.light(w, (0.026, 0.061, -0.115 + k * 0.014), '#30ff70' if k < 5 else '#ffb020' if k < 7 else '#ff3020', 0.0028)
        w.box('bright', -0.015, 0.060, 0.09, 0.015, 0.070, 0.102, 0.002)
        w.tube('rubber#101112', bend([(0, 0.03, 0.14), (0.01, 0.03, 0.22), (0.03, 0.006, 0.28), (0.05, 0.004, 0.34)], 0.03, 4), 0.005, 8)
    # the sleeve of what plays, in a stand, so that nobody has to ask
    with w.push(move(-1.12, T, 0.02) @ rot_y(-10)):
        w.box('wood#3a2012', -0.13, 0, -0.05, 0.13, 0.022, 0.07, 0.003)
        with w.push(move(0, 0.018, 0) @ rot_x(11)):
            me.sign(w, (0, 0.158, 0), 0.315, 0.315, sleeve(2), face='-z', rough=0.28, mat='plate' + SLEEVES[2][2], thick=0.004)
        me.sign(w, (0, 0.011, -0.050), 0.24, 0.018, words('#16171a', [('再生中 Now playing', 0.06, 0.86, AMBER, 700)]), face='-z', glow=0.7, mat='plate#16171a')
    # headphones on a tree of pipe
    with w.push(move(1.32, T, 0.06)):
        w.lathe('black', [(0.085, 0), (0.085, 0.012), (0.015, 0.020), (0.010, 0.03), (0.010, 0.47), (0, 0.475)], 30, crease=40)
        for k, (q, y, tone) in enumerate(((200, 0.44, '#c8281c'), (330, 0.40, '#d8d2c0'), (80, 0.36, '#1c5aa8'))):
            with w.push(rot_y(q)):
                w.tube('bright', [(0, y, 0), (0, y, 0.085), (0, y + 0.018, 0.092)], 0.005, 8)
                with w.push(move(0, y + 0.002, 0.065)):
                    phones(w, tone)
        w.tube('rubber#101112', [(0.05, 0.25, -0.05), (0.07, 0.15, -0.08), (0.09, 0.03, -0.11), (0.05, 0.005, -0.16), (-0.02, 0.005, -0.18)], 0.0028, 7)
    # singles in a small crate, with dividers
    with w.push(move(0.40, T, -0.02)):
        for a, b, c, d in ((-0.11, -0.19, 0.11, -0.178), (-0.11, 0.178, 0.11, 0.19), (-0.11, -0.19, -0.098, 0.19), (0.098, -0.19, 0.11, 0.19)):
            w.box('wood#a07848', a, 0, b, c, 0.10, d, 0.002)
        for k in range(30):
            z, tone = 0.160 - k * 0.0108, ('#e8e2d0', '#c8401c', '#1c3a5a', '#d8a860', '#2a4a34', '#f0ece0')[(k * 5) % 6]
            with w.push(move(0, 0.006, z) @ rot_x(-10 + (9 if k > 20 else 0)) @ rot_z(float(r.normal(0, 0.8)))):
                w.box('dot' + tone, -0.090, 0, -0.0035, 0.090, 0.180 + (0.022 if k % 9 == 4 else 0), 0.0035, 0.0008)
                if k == 29:
                    me.sign(w, (0, 0.092, -0.0036), 0.176, 0.172, sleeve(4), face='-z', mat='plate' + SLEEVES[4][2], thick=0.0008)
        me.sign(w, (0, 0.050, -0.190), 0.19, 0.072, words('#f2c21a', [('七インチ ¥200', 0.10, 0.44, '#16171a', 800), ('Three minutes each', 0.62, 0.26, '#16171a', 700)]), face='-z', mat='plate#f2c21a')
    me.register(w, 0.84, '¥2,400', '#3a3d44'); me.coins(w, 0.62, -0.25, '#3a1810')
    me.flat(w, (1.16, T, -0.20), 0.20, 0.14, words('#e8e2d0', [('探しています', 0.06, 0.18, '#a81a14', 800), ('Looking for this tune:', 0.28, 0.11, '#16171a', 700), ('ふん ふふん ふん', 0.46, 0.17, '#1c3a8a', 700), ('"hm hmm hm"', 0.68, 0.14, '#1c3a8a', 600)]), turn=170)


D = Till(fill, 505)
build, age = D.build, D.age
