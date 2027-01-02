"""The office's whiteboard, on wheels: this month's forgetting, as a curve. 1.9 x 1.85 x 0.6 m. Front at -z. See memorybank.md."""
import numpy as np
import stall as m_
from bank import INK, TEAL
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z

EYES = [((-1.3, 1.6, -2.7), (0, 1.0, 0), 44), ((-0.35, 1.5, -1.2), (-0.25, 1.3, 0), 48), ((0.9, 1.1, -1.2), (0.45, 0.9, 0), 46)]
WHITE = '#f2f4f2'


def month(d, w, h):
    """Three things on one board, in three hands: a curve, a list and a fight over lunch."""
    from type import write
    d.rectangle((0, 0, w, h), WHITE)
    blue, red, black, green = '#1a3c9a', '#c0281c', '#1c1e22', '#1a7a4a'
    write(d, '今月の忘却', w * 0.03, h * 0.04, int(h * 0.095), black, weight=800); write(d, 'Forgetting this month', w * 0.03, h * 0.155, int(h * 0.050), black, weight=600)
    a, b, c, e = w * 0.06, w * 0.55, h * 0.27, h * 0.80
    d.line((a, c, a, e, b, e), fill=black, width=5)
    rng = np.random.default_rng(4); q = np.linspace(0, 1, 60)
    y = e - (e - c) * (0.15 + 0.35 * q + 0.35 * np.exp(-((q - 0.62) / 0.07) ** 2) + 0.03 * np.sin(q * 23) + 0.012 * rng.normal(size=60))
    d.line([(a + (b - a) * 0.95 * p, v) for p, v in zip(q, y)], fill=red, width=7, joint='curve')
    y2 = e - (e - c) * (0.62 - 0.42 * q + 0.02 * np.sin(q * 17))
    d.line([(a + (b - a) * 0.95 * p, v) for p, v in zip(q, y2)], fill=blue, width=6, joint='curve')
    write(d, '失恋 Heartbreak', w * 0.34, h * 0.225, int(h * 0.048), red, weight=700); d.line((w * 0.375, h * 0.285, w * 0.362, h * 0.325), fill=red, width=4)
    write(d, 'パスワード Passwords', w * 0.075, h * 0.50 - h * 0.02, int(h * 0.040), blue, weight=700)
    for k, m in enumerate(('1週', '2週', '3週', '4週')):
        write(d, m, a + (b - a) * (0.08 + 0.24 * k), h * 0.815, int(h * 0.042), black, weight=600)
    write(d, '↑ なぜ? Why?', w * 0.40, h * 0.88, int(h * 0.050), red, weight=700); write(d, '(年末 · New Year)', w * 0.10, h * 0.90, int(h * 0.040), black, weight=500)
    x = w * 0.62
    d.line((w * 0.595, h * 0.05, w * 0.595, h * 0.95), fill='#8a9094', width=4)
    write(d, 'やること To do', x, h * 0.05, int(h * 0.062), black, weight=800)
    for k, (t, done) in enumerate((('棚 Shelf 42 を数える', 1), ('コピー機 Copier', 0), ('山田さんの誕生日', 1), ("Yamada's birthday (again)", 0), ('何か忘れている', 0), ('Something else?', 0))):
        y0 = h * (0.16 + 0.072 * k); s = int(h * 0.044)
        d.rectangle((x, y0 + 4, x + s * 0.8, y0 + 4 + s * 0.8), outline=black, width=4); write(d, t, x + s * 1.3, y0, s, '#8a8e92' if done else black, weight=600)
        if done:
            d.line((x + 2, y0 + s * 0.45, x + s * 0.35, y0 + s * 0.85, x + s * 1.0, y0 - 2), fill=green, width=7, joint='curve')
    write(d, '昼 Lunch', x, h * 0.64, int(h * 0.055), black, weight=800)
    for k, (t, n) in enumerate((('ラーメン Ramen', 7), ('カレー Curry', 7), ('弁当 Bento', 1))):
        y0 = h * (0.725 + 0.060 * k); write(d, t, x, y0, int(h * 0.040), blue, weight=600)
        for i in range(n):
            X = x + w * 0.185 + (i % 5) * 13 + (i // 5) * 84; y1 = y0 + h * 0.006
            if i % 5 == 4:
                d.line((X - 58, y1 + h * 0.030, X - 4, y1 + 4), fill=red, width=5)
            else:
                d.line((X, y1, X + 1, y1 + h * 0.034), fill=red, width=5)
    write(d, '消さないで! DO NOT ERASE', x, h * 0.925, int(h * 0.042), red, weight=800)
    # what was there before never quite left
    for k in range(5):
        write(d, ('再会', 'Hana?', '03-', 'call', '許す')[k], w * (0.17 + 0.07 * k), h * (0.37 + 0.055 * (k % 3)), int(h * 0.060), '#e2e5e6', weight=700)


def fill(me, w):
    r = me.rng
    # a steel frame, feet with wheels, a tray
    for s in (-1, 1):
        w.tube('pipe', [(s * 0.945, 0.09, 0), (s * 0.945, 1.84, 0)], 0.017, 16); w.tube('pipe', bend([(s * 0.945, 0.055, -0.28), (s * 0.945, 0.095, -0.24), (s * 0.945, 0.095, 0.24), (s * 0.945, 0.055, 0.28)], 0.04, 5), 0.018, 14)
        for z in (-0.28, 0.28):
            with w.push(move(s * 0.945, 0.026, z) @ rot_y(float(r.uniform(-60, 60))) @ rot_z(90)):
                w.lathe('rubber#1c1c1e', m_.soft([(0.021, -0.011), (0.026, -0.007), (0.026, 0.007), (0.021, 0.011)], 1), 22)
            w.box('black', s * 0.945 - 0.016, 0.040, z - 0.014, s * 0.945 + 0.016, 0.062, z + 0.014, 0.003)
        with w.push(move(s * 0.945, 1.25, 0) @ rot_z(-90 * s)):
            w.lathe('black', m_.soft([(0.026, 0.016), (0.030, 0.030), (0.024, 0.046), (0, 0.048)], 1), 22)
    w.tube('pipe', [(-0.945, 0.34, 0), (0.945, 0.34, 0)], 0.014, 14)
    with w.push(move(0, 1.25, 0) @ rot_x(3)):
        w.box('dot' + WHITE, -0.90, -0.56, -0.010, 0.90, 0.56, 0.012, 0.002)
        for y in (-0.57, 0.57):
            w.box('steel', -0.915, y - 0.014, -0.016, 0.915, y + 0.014, 0.018, 0.004)
        for x in (-0.905, 0.905):
            w.box('steel', x - 0.014, -0.57, -0.016, x + 0.014, 0.57, 0.018, 0.004)
        for x in (-0.908, 0.908):
            for y in (-0.572, 0.572):
                w.box('black', x - 0.022, y - 0.022, -0.019, x + 0.022, y + 0.022, 0.020, 0.008)
        me.sign(w, (0, 0, -0.0105), 1.78, 1.105, month, face='-z', rough=0.16, mat='plate' + WHITE, thick=0.0008)
        # magnets and what they hold: a photo with a face scratched out, a receipt, a takeaway menu
        for x, y, tilt, a, b, rows, tone in ((-0.42, 0.33, 5, 0.13, 0.17, [('探しています', 0.06, 0.13, '#a81a14', 800), ('傘 Umbrella', 0.30, 0.16, INK, 700), ('黒 Black', 0.52, 0.14, INK, 600), ('みんなの Like all', 0.74, 0.12, INK, 600)], '#f4f0e0'), (0.60, -0.155, -4, 0.11, 0.15, [('麺', 0.06, 0.44, '#ffffff', 800), ('出前 Delivery', 0.58, 0.14, '#ffe0a0', 700), ('42-0042', 0.78, 0.13, '#ffe0a0', 700)], '#a82018')):
            with w.push(move(x, y, -0.0125) @ rot_z(tilt)):
                me.sign(w, (0, 0, 0), a, b, words(tone, rows), face='-z', rough=0.7, mat='plate' + tone, thick=0.0005)
                with w.push(move(0, b / 2 - 0.014, -0.0006) @ rot_x(-90)):
                    w.lathe('dot#2a70c0', m_.soft([(0.014, 0), (0.014, 0.006), (0.010, 0.009), (0, 0.009)], 1), 20)
        for k in range(5):
            with w.push(move(0.30 - 0.045 * k, 0.515, -0.0125) @ rot_x(-90)):
                w.lathe('dot' + ('#d03a28', '#2a70c0', '#e8c030', '#2aa050', '#1a1c20')[k], m_.soft([(0.014, 0), (0.014, 0.006), (0.010, 0.009), (0, 0.009)], 1), 20)
        # pens, one without its cap, an eraser black with other months
        w.box('steel', -0.55, -0.600, -0.085, 0.55, -0.594, -0.012, 0.002); w.box('steel', -0.55, -0.600, -0.089, 0.55, -0.580, -0.085, 0.001)
        for x, tone, q, cap in ((-0.30, '#1a1c20', 3, 1), (-0.14, '#c0281c', -5, 0), (0.04, '#1a3c9a', 2, 1), (0.30, '#1a7a4a', 9, 1)):
            with w.push(move(x, -0.583, -0.050) @ rot_y(q) @ rot_z(90)):
                w.lathe('dot#eceae2', [(0, -0.055), (0.0085, -0.055), (0.0085, 0.035)][::1], 18, crease=40); w.lathe('dot' + tone, m_.soft([(0.0095, 0.030), (0.0095, 0.072), (0.006, 0.076), (0, 0.076)], 1), 18) if cap else w.lathe('dot' + tone, [(0.0085, 0.035), (0.004, 0.045), (0.003, 0.055), (0, 0.056)], 14)
        with w.push(move(0.45, -0.5935, -0.052) @ rot_y(-7)):
            w.box('cloth#2a2c34', -0.065, 0, -0.024, 0.065, 0.014, 0.024, 0.002); w.box('dot#2a70c0', -0.065, 0.014, -0.024, 0.065, 0.034, 0.024, 0.006)
        # the back: nothing but screws and somebody's tape
        w.box('dot#c8ccc8', -0.89, -0.55, 0.012, 0.89, 0.55, 0.0135)


D = Court(fill, 599)
build, age = D.build, D.age
