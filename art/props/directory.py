"""What is where in the Registry: floors cut into a slab of steel, a map of the hall, a pole with arrows. 1.0 x 2.5 x 0.45 m. Front at -z, a second face at +z. See registry.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z
from registry import BLUE, INK, PALE, plate

EYES = [((-1.5, 1.7, -2.7), (0, 1.25, 0), 48), ((-0.25, 1.75, -1.25), (0, 1.65, 0), 46), ((0.7, 1.15, -1.2), (0.05, 0.85, 0), 46)]
FLOORS = [('28', '館長室', 'Director', 'どなたか不明 Unknown'), ('21', '国の記憶', 'The nation', '要許可 By permit'), ('14', '約束', 'Promises', '時効あり They expire'), ('9', '夢', 'Dreams', '夜間のみ Nights only'), ('7', '', '', ''), ('5', '初恋', 'First loves', '行列 Expect a queue'), ('3', '母の味', "Mothers' cooking", '試食可 With samples'), ('2', '個人の部', 'Your own', '閲覧席 Listening desks'), ('1', '受付・届出', 'Reception', '現在地 You are here'), ('B1', '忘れ物', 'Lost things', ''), ('B4', '忘却', 'Oblivion', '下りのみ Down only')]


def floors(d, w, h):
    from type import write
    d.rectangle((0, 0, w, h), INK); write(d, '記憶登記所', w * 0.07, h * 0.022, int(h * 0.052), '#ffffff', weight=800); write(d, 'The Registry', w * 0.07, h * 0.082, int(h * 0.028), '#b8c0ff', weight=700)
    y0, a = h * 0.135, h * 0.0765
    for k, (n, ja, en, note) in enumerate(FLOORS):
        y = y0 + a * k; here = n == '1'
        if here:
            d.rectangle((w * 0.045, y + 3, w * 0.955, y + a - 3), fill='#7f8cff')
        tone = INK if here else '#ffffff'
        d.line((w * 0.06, y, w * 0.94, y), fill='#4a4e58', width=2); write(d, n, w * 0.075, y + a * 0.20, int(a * 0.56), tone if n != '7' else '#4a4e58', weight=800)
        if ja:
            write(d, ja, w * 0.27, y + a * 0.13, int(a * 0.42), tone, weight=700); write(d, en, w * 0.27, y + a * 0.60, int(a * 0.25), tone if here else '#a8acb8', weight=600); write(d, note, w * 0.585, y + a * 0.39, int(a * 0.205), INK if here else '#ffb050' if n == 'B4' else '#8a90a8', weight=600)
        else:
            # somebody scratched out what this floor was
            for i in range(26):
                q = (i * 37) % 23 / 23; d.line((w * (0.27 + 0.022 * i), y + a * (0.30 + 0.4 * q), w * (0.30 + 0.022 * i), y + a * (0.70 - 0.4 * q)), fill='#6a6e78', width=3)


def hall(d, w, h):
    from type import write
    d.rectangle((0, 0, w, h), '#e8e8ec'); d.rectangle((w * 0.05, h * 0.16, w * 0.95, h * 0.90), outline=INK, width=6); write(d, '案内図 Map', w * 0.05, h * 0.03, int(h * 0.085), INK, weight=800)
    d.rectangle((w * 0.34, h * 0.30, w * 0.60, h * 0.56), fill='#a8acb8'); write(d, '昇降機 Lifts', w * 0.365, h * 0.39, int(h * 0.055), INK, weight=700)
    d.line((w * 0.30, h * 0.16, w * 0.30, h * 0.90), fill=INK, width=5); write(d, '書庫 Records', w * 0.07, h * 0.66, int(h * 0.05), INK, weight=700); write(d, '職員 Staff', w * 0.07, h * 0.30, int(h * 0.05), INK, weight=700)
    d.rectangle((w * 0.66, h * 0.60, w * 0.80, h * 0.66), fill='#7f8cff'); write(d, '受付 Desk', w * 0.655, h * 0.68, int(h * 0.05), INK, weight=700)
    for k in range(8):
        d.line((w * (0.64 + 0.016 * k), h * 0.30, w * (0.64 + 0.016 * k), h * 0.56), fill='#6a6e78', width=3)
    d.ellipse((w * 0.50, h * 0.72, w * 0.55, h * 0.80), fill='#c0281c'); write(d, '現在地 You', w * 0.44, h * 0.82, int(h * 0.05), '#c0281c', weight=800)


def fill(me, w):
    # the slab on a foot of stone, edges of bright steel, a seam of blue light in both sides
    w.box('plaster#9a9a96', -0.50, 0, -0.22, 0.50, 0.11, 0.22, 0.008)
    w.box('dot#1a1c22', -0.40, 0.11, -0.060, 0.40, 2.18, 0.060, 0.004)
    for s in (-1, 1):
        w.box('bright', s * 0.414 - 0.014, 0.11, -0.075, s * 0.414 + 0.014, 2.20, 0.075, 0.003); w.box('lens' + BLUE, s * 0.4285 - 0.001, 0.20, -0.008, s * 0.4285 + 0.001, 2.10, 0.008, 0)
    w.box('bright', -0.428, 2.18, -0.075, 0.428, 2.205, 0.075, 0.003)
    me.sign(w, (0, 1.37, -0.0605), 0.76, 1.56, floors, face='-z', glow=0.55, rough=0.3, mat='plate' + INK, thick=0.001)
    me.sign(w, (0, 0.38, -0.0605), 0.72, 0.36, hall, face='-z', rough=0.4, mat='plate#e8e8ec', thick=0.001)
    me.sign(w, (0, 1.30, 0.0605), 0.70, 1.10, words('#12183a', [('記憶は', 0.05, 0.155, '#ffffff', 800), ('みんなのもの', 0.21, 0.125, '#ffffff', 800), ('Memory belongs to everyone.', 0.38, 0.052, '#b8c0ff', 700), ('手数料', 0.53, 0.085, '#ffb050', 800), ('Fees', 0.62, 0.050, '#ffb050', 700), ('預ける Keep  ¥300', 0.72, 0.050, '#ffffff', 600), ('返す Return  ¥3,000', 0.79, 0.050, '#ffffff', 600), ('消す Erase  応相談 Ask us', 0.86, 0.050, '#ffffff', 600)], line=BLUE), face='+z', glow=0.5, rough=0.3, mat='plate#12183a', thick=0.001)
    me.lamps.append(np.array([0, 1.5, -0.45]))
    # a pole beside it, and boards with arrows that lean a little
    w.tube('bright', [(0, 2.20, 0), (0, 2.50, 0)], 0.016, 14); ball(w, 'bright', 0.024, (0, 2.505, 0), 18)
    for y, turn, s, rows, tone in ((2.43, 14, 1, [('← 窓口 Desks', 0.20, 0.60, '#ffffff', 800)], '#2a3478'), (2.315, -10, -1, [('検査 Scanner →', 0.20, 0.60, '#ffffff', 800)], '#a8341c')):
        with w.push(move(0, y, 0) @ rot_y(turn)):
            tip = [(-s * 0.16, -0.048), (s * 0.30, -0.048), (s * 0.355, 0), (s * 0.30, 0.048), (-s * 0.16, 0.048)]
            w.extrude('dot' + tone, tip if s > 0 else tip[::-1], -0.030, -0.022, 0.002); me.sign(w, (s * 0.075, 0, -0.0305), 0.42, 0.080, words(tone, rows), face='-z', rough=0.4, mat='plate' + tone, thick=0.0005)
    # leaflets in a tray, half gone; a sticker; gum somebody was proud of
    with w.push(move(0, -0.10, 0) @ rot_y(180)):
        w.box('steel', -0.16, 0.615, -0.120, 0.16, 0.622, -0.062, 0.002); w.box('steel', -0.16, 0.615, -0.122, 0.16, 0.665, -0.118, 0.001)
        for k in range(3):
            for i in range((7, 3, 5)[k]):
                with w.push(move(0.105 - 0.105 * k, 0.622, -0.066 - 0.006 * i) @ rot_x(5)):
                    w.box('paper' + ('#d8c8f0', '#f0e0a8', '#c8e0d0')[k], -0.045, 0, -0.0012, 0.045, 0.125 - 0.003 * (i % 3), 0.0012, 0)
    with w.push(move(0.29, 0.27, -0.0618) @ rot_z(12)):
        me.sign(w, (0, 0, 0), 0.085, 0.085, words('#e83a5a', [('忘', 0.08, 0.80, '#ffffff', 800)]), face='-z', rough=0.5, mat='plate#e83a5a', thick=0.0004, disc=False)


D = Court(fill, 719)
build, age = D.build, D.age
