"""A fortune teller's table under a lantern, and nobody behind it. 1.5 x 1.9 x 1.7 m. See skywalk.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z

EYES = [((-1.5, 1.5, -2.0), (0, 0.65, 0), 46), ((0.3, 1.45, -0.95), (0.02, 0.75, 0), 50), ((1.5, 1.4, -1.2), (0.1, 0.8, 0), 46)]
WINE, GOLD, PAPER, Y = '#4a1830', '#d8b060', '#f0e4c8', 0.72


def palm(d, w, h):
    """A hand with its lines, as large as the sheet, and what each of them knows."""
    from type import write
    d.rectangle((0, 0, w, h), PAPER); d.rectangle((w * 0.03, h * 0.02, w * 0.97, h * 0.98), outline='#a81a14', width=6)
    skin = '#e8c0a0'
    d.rounded_rectangle((w * 0.26, h * 0.42, w * 0.74, h * 0.84), w * 0.12, skin)
    for k, (x, top) in enumerate(((0.30, 0.27), (0.415, 0.20), (0.53, 0.18), (0.645, 0.23))):
        d.rounded_rectangle((w * x, h * top, w * (x + 0.095), h * 0.60), w * 0.045, skin)
    d.polygon([(w * 0.70, h * 0.66), (w * 0.86, h * 0.46), (w * 0.92, h * 0.50), (w * 0.76, h * 0.80)], skin); d.ellipse((w * 0.845, h * 0.445, w * 0.935, h * 0.515), skin)
    for (x0, y0, x1, y1, a, b), c in zip(((0.24, 0.44, 0.78, 0.66, 20, 150), (0.22, 0.52, 0.76, 0.74, 200, 330), (0.52, 0.50, 0.90, 0.92, 120, 235)), ('#a81a14', '#1c3a8a', '#2a6a3a')):
        d.arc((w * x0, h * y0, w * x1, h * y1), a, b, c, 9)
    write(d, '手相', w * 0.06, h * 0.045, int(h * 0.10), '#a81a14', weight=800); write(d, 'Palms', w * 0.33, h * 0.065, int(h * 0.06), '#16171a', weight=700)
    for jp, en, x, y, c in (('心', 'Heart', 0.06, 0.44, '#a81a14'), ('頭', 'Head', 0.06, 0.56, '#1c3a8a'), ('昨日', 'Past', 0.78, 0.72, '#2a6a3a')):
        write(d, jp, w * x, h * y, int(h * 0.055), c, weight=800); write(d, en, w * x, h * (y + 0.06), int(h * 0.032), c, weight=600)
    write(d, '考えは 顔に出ます', w / 2, h * 0.865, int(h * 0.045), '#16171a', weight=700, middle=True); write(d, 'Thoughts show in the face', w / 2, h * 0.92, int(h * 0.032), '#16171a', weight=600, middle=True)


def tarot(k):
    jp, en, tone = (('月', 'The Moon', '#1c2a5a'), ('塔', 'The Tower', '#8a2a1c'), ('土竜', 'The Mole', '#5a4030'), ('駅', 'The Station', '#1d5a5a'), ('昨日', 'Yesterday', '#4a1830'))[k % 5]
    def draw(d, w, h):
        from type import write
        d.rectangle((0, 0, w, h), PAPER); d.rectangle((w * 0.06, h * 0.04, w * 0.94, h * 0.96), tone); d.rectangle((w * 0.11, h * 0.07, w * 0.89, h * 0.93), outline=GOLD, width=4)
        if k % 5 in (0, 4):
            d.ellipse((w * 0.24, h * 0.20, w * 0.76, h * 0.20 + w * 0.52), GOLD); d.ellipse((w * 0.36, h * 0.16, w * 0.88, h * 0.16 + w * 0.52), tone)
        elif k % 5 in (1, 3):
            d.rectangle((w * 0.38, h * 0.20, w * 0.62, h * 0.62), GOLD); d.polygon([(w * 0.32, h * 0.22), (w * 0.5, h * 0.11), (w * 0.68, h * 0.22)], GOLD)
            for q in range(4):
                d.rectangle((w * 0.45, h * (0.27 + q * 0.08), w * 0.55, h * (0.31 + q * 0.08)), tone)
        else:
            d.ellipse((w * 0.22, h * 0.24, w * 0.78, h * 0.62), GOLD); d.ellipse((w * 0.43, h * 0.46, w * 0.57, h * 0.53), '#e86a88'); d.ellipse((w * 0.36, h * 0.36, w * 0.41, h * 0.40), tone); d.ellipse((w * 0.59, h * 0.36, w * 0.64, h * 0.40), tone)
        write(d, jp, w / 2, h * 0.68, int(h * 0.13), GOLD, weight=800, middle=True); write(d, en, w / 2, h * 0.84, int(h * 0.055), GOLD, weight=600, middle=True)
    return draw


def chair(w, tone):
    """A folding stool, its cloth hanging through."""
    for s in (-1, 1):
        for a, b in ((-0.17, 0.17), (0.17, -0.17)):
            w.tube('bright', [(a, 0.012, s * 0.16), (b, 0.40, s * 0.16)], 0.009, 10)
    for a in (-0.17, 0.17):
        for y in (0.012, 0.40):
            w.tube('bright', [(a, y, -0.17), (a, y, 0.17)], 0.009, 10)
    w.grid('cloth' + tone, (-0.18, 0, 0.16), (0.18, 0, 0.16), (-0.18, 0, -0.16), 22, 14, bend=lambda p, s, t: np.stack([p[:, 0], 0.412 - 0.045 * np.sin(s * np.pi) + 0.002 * np.sin(t * 20), p[:, 2]], 1)); w.twin('cloth' + tone, 0.003)


def fill(me, w):
    r = me.rng
    # the table under its cloth: top flat, sides in folds down to the ground, longer at the corners
    hx, hz = 0.46, 0.33
    def drape(p, s, t):
        x, z = (s - 0.5) * 2.02, (t - 0.5) * 1.76
        ox, oz = np.clip(np.abs(x) - hx, 0, None), np.clip(np.abs(z) - hz, 0, None); o = np.maximum(ox, oz) + 0.25 * np.minimum(ox, oz)
        q = np.arctan2(z / hz, x / hx); fold = np.clip(o / 0.30, 0, 1) * 0.022 * np.sin(q * 15 + 2 * np.sin(q * 2))
        cx, cz = np.clip(x, -hx, hx), np.clip(z, -hz, hz); d = np.stack([np.sign(x) * ox, np.sign(z) * oz], 1); n = d / np.maximum(np.linalg.norm(d, axis=1), 1e-6)[:, None]
        away = 0.010 * np.clip(o / 0.02, 0, 1) + 0.055 * o + fold
        return np.stack([cx + n[:, 0] * away, np.maximum(Y - o * 1.28, 0.012 + 0.004 * np.sin(q * 21)), cz + n[:, 1] * away], 1)
    w.grid('cloth' + WINE, (0, 0, 1), (1, 0, 1), (0, 0, 0), 120, 110, bend=lambda p, s, t: drape(p, s, 1 - t)); w.twin('cloth' + WINE, 0.003)
    me.flat(w, (0, Y + 0.0005, -0.01), 0.60, 0.40, words('#2a0c1c', [('占', 0.10, 0.62, '#6a3048', 800), ('fortune', 0.76, 0.14, '#6a3048', 700)], line=GOLD), rough=0.9, mat='plate#2a0c1c')
    # cards in a cross, one of them not turned
    for k, (x, z, a) in enumerate(((0.0, -0.02, 0), (-0.11, -0.02, 2), (0.11, -0.02, -3), (0.0, -0.155, 90), (0.0, 0.115, 4))):
        with w.push(move(x, Y + 0.003 + 0.0006 * k, z) @ rot_y(a + float(r.normal(0, 2)))):
            me.flat(w, (0, 0, 0), 0.072, 0.118, tarot(k) if k != 4 else words('#4a1830', [('?', 0.2, 0.6, GOLD, 800)], line=GOLD), rough=0.35, mat='plate' + PAPER)
    for k in range(9):
        with w.push(move(0.22, Y + 0.002 + k * 0.0016, 0.12) @ rot_y(12 + float(r.normal(0, 3)))):
            w.box('plate' + WINE if k % 2 else 'plate' + PAPER, -0.036, 0, -0.059, 0.036, 0.0014, 0.059)
    # a ball of glass on brass, sticks in a tube, a dish with coins, a lamp of oil
    with w.push(move(-0.30, Y, 0.12)):
        w.lathe('brass', m_.soft([(0.055, 0), (0.058, 0.008), (0.030, 0.018), (0.040, 0.034)], 2), 32, crease=50); ball(w, 'lens#6a8ac8', 0.066, (0, 0.092, 0), 40); ball(w, 'lens#e8f0ff', 0.016, (-0.022, 0.126, -0.046), 16, (1, 1.4, 0.35))
    with w.push(move(0.36, Y, -0.02)):
        w.lathe('wood#6a3a1a', [(0.036, 0), (0.038, 0.17), (0.034, 0.17), (0.032, 0.01), (0, 0.01)], 26, crease=40)
        for k in range(22):
            a, b = 2.4 * k, 0.024 * np.sqrt(k / 22); tip = 0.235 + 0.012 * r.uniform() + (0.05 if k == 9 else 0)
            w.beam('wood#c8a060', (b * np.cos(a), 0.02, b * np.sin(a)), (b * 1.35 * np.cos(a), tip, b * 1.35 * np.sin(a)), 0.0055, 0.003); ball(w, 'dot#a81a14', 0.0036, (b * 1.35 * np.cos(a), tip, b * 1.35 * np.sin(a)), 6)
        me.sign(w, (0, 0.085, -0.0385), 0.040, 0.10, words(PAPER, [('運', 0.06, 0.34, '#a81a14', 800), ('Luck', 0.50, 0.18, '#16171a', 700), ('¥100', 0.74, 0.18, '#16171a', 700)]), face='-z', mat='plate' + PAPER)
    with w.push(move(-0.33, Y, -0.20)):
        w.lathe('glaze#2a4a6a', m_.soft([(0.025, 0), (0.058, 0.018)], 1) + [(0.055, 0.019), (0.022, 0.004), (0, 0.004)], 32, crease=70)
        for k in range(8):
            with w.push(move(0.03 * np.cos(k * 2.4) * (k / 8), 0.006 + 0.0016 * k, 0.03 * np.sin(k * 2.4) * (k / 8)) @ rot_x(float(r.normal(0, 8)))):
                w.lathe(('bright', 'brass')[k % 2], [(0.012, 0), (0.012, 0.0018), (0, 0.0018)], 18, crease=40)
    # a lantern of paper on a bamboo post behind, a chart of the palm beside it
    w.tube('green#8a8a3a', bend([(-0.56, 0, 0.40), (-0.56, 1.78, 0.40), (-0.24, 1.86, 0.28)], 0.12, 6), 0.016, 14)
    for y in (0.45, 0.92, 1.38):
        w.tube('green#6a6a2a', [(-0.56 + 0.0165 * np.cos(q), y, 0.40 + 0.0165 * np.sin(q)) for q in np.linspace(0, 6.28, 16, endpoint=False)], 0.0035, 6, closed=True)
    with w.push(move(-0.27, 1.53, 0.28)):
        t = np.linspace(-1, 1, 41)
        w.lathe('lens#ff9a50', [(0.135 * np.sqrt(np.clip(1 - (0.80 * u) ** 2, 0, 1)) + 0.0035 * np.cos(u * 9 * np.pi), 0.19 * u) for u in t], 44, crease=80)
        for s in (-1, 1):
            w.lathe('black', [(0.085, s * 0.186), (0.088, s * 0.200), (0.078, s * 0.214), (0.070, s * 0.200)][::s], 32, crease=40)
        w.tube('black', [(0, 0.21, 0), (0, 0.315, 0)], 0.0025, 6)
        me.sign(w, (0, 0, -0.1385), 0.11, 0.17, words('#ff9a50', [('占', 0.04, 0.58, '#16171a', 800), ('Fortunes', 0.72, 0.18, '#16171a', 800)]), face='-z', glow=0.8, mat='plate#ff9a50', thick=0.0015)
        me.lamps.append(np.array([-0.27, 1.53, 0.28]))
    with w.push(move(0.50, 0, 0.40) @ rot_y(-10)):
        for s in (-1, 1):
            w.tube('wood#4a2a18', [(s * 0.20, 0, 0.0), (s * 0.05, 1.62, 0.02)], 0.012, 10)
        w.tube('wood#4a2a18', [(0, 0, 0.34), (0, 1.60, 0.03)], 0.012, 10)
        with w.push(move(0, 0, -0.012)):
            w.box('wood#6a4a2c', -0.27, 0.82, -0.045, 0.27, 1.56, -0.020, 0.003); me.sign(w, (0, 1.19, -0.045), 0.50, 0.70, palm, face='-z', rough=0.8, mat='plate' + PAPER)
    me.sign(w, (0, 0.42, -0.386), 0.56, 0.30, words(PAPER, [('考え 当てます', 0.07, 0.34, '#a81a14', 800), ('I guess your thoughts', 0.46, 0.17, '#16171a', 700), ('外れたら 返金 Wrong? Money back', 0.72, 0.13, '#16171a', 600)], line='#a81a14'), face='-z', rough=0.8, mat='plate' + PAPER, thick=0.004)
    for z, tone, a in ((-0.70, '#7a2a20', 12), (0.62, '#2a3a4a', -6)):
        with w.push(move(0.05 if z < 0 else -0.06, 0, z) @ rot_y(a)):
            chair(w, tone)
    with w.push(move(-0.06, 0.40, 0.62)):
        ball(w, 'cloth#a8402a', 0.16, (0, 0.0, 0), 28, (1, 0.20, 0.95))


D = Court(fill, 521)
build, age = D.build, D.age
