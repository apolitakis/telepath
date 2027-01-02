"""The lit map of the mall's floors. It still shows a third one. See mall.md."""
import numpy as np
from carriage import words
from kit import move, rot_x, rot_y, rounded
from mall import SCALE, Hall, print_rows

EYES = [((-1.5, 1.6, -2.6), (0, 1.05, 0), 40), ((0.3, 1.5, -1.3), (0.1, 1.3, 0), 42)]
BEVEL, NEAR, FAR, GLOW = 0.003, 0.08, 0.30, 2.0


def fill(me, w):
    w.extrude('black', rounded(1.10, 0.02, 0.008, 3, 0, 0.01), -0.26, 0.26, 0.002)
    w.box('panel', -0.54, 0.02, -0.25, 0.54, 0.045, 0.25, 0.008)
    w.box('panel', -0.52, 0.045, -0.075, 0.52, 0.34, 0.075, 0.006)
    w.box('panel', -0.52, 0.34, -0.085, -0.475, 2.06, 0.085, 0.012); w.box('panel', 0.475, 0.34, -0.085, 0.52, 2.06, 0.085, 0.012)
    w.box('panel', -0.52, 2.02, -0.0855, 0.52, 2.10, 0.0855, 0.014)
    w.box('black', -0.48, 0.34, -0.06, 0.48, 2.02, 0.06)
    for s, turn in ((-1, '-z'), (1, '+z')):
        me.sign(w, (0, 1.895, s * 0.072), 0.95, 0.21, words('#1d4f6a', [('館内案内', 0.08, 0.52, '#ffffff', 800, 0.04), ('Floor guide', 0.20, 0.34, '#ffffff', 700, 0.55), ('営業時間 いつでも Open always', 0.68, 0.20, '#ffe0a0', 600, 0.04)]), face=turn, glow=0.45, mat='plate#1d4f6a', rough=0.12)
        me.sign(w, (0, 1.07, s * 0.072), 0.95, 1.40, floors, face=turn, glow=0.42, mat='plate#f0ede2', rough=0.12)
        # a line of screws, and a shelf with leaflets
        me.domes(w, [(x, y, s * 0.086) for x in (-0.498, 0.498) for y in np.arange(0.42, 2.0, 0.39)], 0.006, 'bright', '-z' if s < 0 else 'z')
    for k in range(3):
        x = -0.30 + k * 0.30
        w.box('mask#2a3036', x - 0.065, 0.10, -0.135, x + 0.065, 0.20, -0.131, 0.001)
        for s in (-1, 1):
            w.box('mask#2a3036', x + s * 0.065 - 0.002, 0.10, -0.135, x + s * 0.065 + 0.002, 0.20, -0.075)
        w.box('mask#2a3036', x - 0.065, 0.10, -0.135, x + 0.065, 0.104, -0.075)
        for q in range((5, 2, 7)[k]):
            with w.push(move(x + float(me.rng.normal(0, 0.002)), 0.105, -0.122 + q * 0.005) @ rot_x(7)):
                if q == 0:
                    me.sign(w, (0, 0.105, 0), 0.105, 0.205, words(('#a81a14', '#1d4f6a', '#c8a020')[k], [(('福引', '地図', '求人')[k], 0.08, 0.20, '#ffffff', 800), (('Lucky draw', 'Map', 'We hire')[k], 0.32, 0.10, '#ffffff', 700), (('一等 休日', '3階なし', '誰でも')[k], 0.60, 0.09, '#ffffff', 600), (('Win a day', 'No 3rd floor', 'Anybody')[k], 0.72, 0.075, '#ffffff', 600)]), face='-z', mat='plate#d8d4c8', thick=0.0016)
                else:
                    w.box('plate#d8d4c8', -0.052, 0.003, 0, 0.052, 0.207, 0.0015)


SHOPS = [[('灯', 'Lamps', '#e8c070'), ('思い出飴', 'Sweets', '#e890a8'), ('金魚', 'Fish', '#70b8d0')], [('帽子', 'Hats', '#80b090'), ('夏の記録', 'Records', '#e09858'), ('テレビ', 'Televisions', '#a8b0c0')]]


def floors(d, w, h):
    """Two floors as one sees them from above, and a third that isn't there."""
    d.rectangle((0, 0, w, h), '#f0ede2')
    for f in range(3):
        y0 = h * (0.655 - f * 0.315); tall = h * 0.285
        x0, x1 = w * 0.17, w * 0.96
        gone = f == 2
        line = '#c8c2b2' if gone else '#3a4650'
        print_rows_at(d, 0, y0, w * 0.16, tall, [(f'{f + 1}', 0.14, 0.50, '#c8c2b2' if gone else '#1d4f6a', 800), ('階 F', 0.66, 0.20, '#c8c2b2' if gone else '#1d4f6a', 700)])
        d.rectangle((x0, y0 + tall * 0.05, x1, y0 + tall * 0.95), '#f0ede2' if gone else '#ffffff', outline=line, width=6)
        if gone:
            for k in range(22):
                x = x0 + (x1 - x0) * k / 22
                d.line((x, y0 + tall * 0.95, min(x + tall * 0.9, x1), y0 + tall * 0.95 - min(tall * 0.9, x1 - x)), '#dcd6c6', 4)
            d.rectangle((w * 0.33, y0 + tall * 0.30, w * 0.80, y0 + tall * 0.72), '#f0ede2')
            print_rows_at(d, w * 0.33, y0 + tall * 0.30, w * 0.47, tall * 0.42, [('3階は ありません', 0.06, 0.44, '#a81a14', 800), ('There is no third floor', 0.58, 0.30, '#a81a14', 700)])
            continue
        for k, (jp, en, tone) in enumerate(SHOPS[f]):
            a, b = x0 + (x1 - x0) * (0.02 + k * 0.26), x0 + (x1 - x0) * (0.27 + k * 0.26)
            d.rectangle((a, y0 + tall * 0.55, b, y0 + tall * 0.91), tone, outline=line, width=4)
            print_rows_at(d, a, y0 + tall * 0.55, b - a, tall * 0.36, [(jp, 0.12, 0.40, '#16171a', 800), (en, 0.60, 0.26, '#16171a', 700)])
        # the lifts, the stairs that used to move, the doors
        a, b = x0 + (x1 - x0) * 0.82, x0 + (x1 - x0) * 0.97
        d.rectangle((a, y0 + tall * 0.25, b, y0 + tall * 0.72), '#d8d2c4', outline=line, width=4); print_rows_at(d, a, y0 + tall * 0.30, b - a, tall * 0.36, [('エレベーター', 0.10, 0.36, '#16171a', 700), ('Elevator', 0.55, 0.34, '#16171a', 700)])
        for q in range(7):
            x = x0 + (x1 - x0) * (0.30 + q * 0.028); d.line((x, y0 + tall * 0.25, x, y0 + tall * 0.42), line, 5)
        d.rectangle((x0 + (x1 - x0) * 0.30, y0 + tall * 0.25, x0 + (x1 - x0) * 0.47, y0 + tall * 0.42), outline=line, width=5)
        for q in (0.22, 0.66):
            x = x0 + (x1 - x0) * q
            d.polygon([(x, y0 + tall * 0.02), (x - 14, y0 - tall * 0.03), (x + 14, y0 - tall * 0.03)], '#1a8a4a')
        if f == 1:
            a, b = x0 + (x1 - x0) * 0.56, x0 + (x1 - x0) * 0.80
            d.rectangle((a, y0 + tall * 0.14, b, y0 + tall * 0.49), '#e8a890', outline=line, width=4); print_rows_at(d, a, y0 + tall * 0.14, b - a, tall * 0.35, [('食事処', 0.10, 0.42, '#16171a', 800), ('Food court', 0.60, 0.26, '#16171a', 700)])
        if f == 0:
            x, y = x0 + (x1 - x0) * 0.58, y0 + tall * 0.33
            d.ellipse((x - 20, y - 20, x + 20, y + 20), '#d01c14'); d.ellipse((x - 8, y - 8, x + 8, y + 8), '#ffffff')
            print_rows_at(d, x + 22, y - tall * 0.11, w * 0.17, tall * 0.22, [('現在地?', 0.02, 0.52, '#d01c14', 800), ('You may be here', 0.58, 0.36, '#d01c14', 700)])
    print_rows(d, w, h, [('忘れた店は 受付で  If you forgot the shop, ask', 0.962, 0.024, '#16171a', 600)])


def print_rows_at(d, x, y, w, h, rows):
    """print_rows in a corner of the picture."""
    from type import font, write
    for text, top, size, tone, weight in rows:
        px = int(h * size); long = sum(font(c, px, weight=weight).getlength(c) if c != ' ' else px * 0.3 for c in text)
        if long > w * 0.92:
            px = int(px * w * 0.92 / long)
        write(d, text, x + w / 2, y + h * top, px, tone, weight=weight, middle=True)


D_ = Hall(fill, 413)
build, age = D_.build, D_.age
