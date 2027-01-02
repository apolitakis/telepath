"""The parking house wants its money: a pay machine on an island, a lamp on top. 1.1 x 2.0 x 0.8 m. Front at -z. See garage.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, circle, move, rot_x, rot_y, rot_z, sag

EYES = [((-1.5, 1.7, -2.5), (0, 0.95, 0), 42), ((-0.35, 1.5, -1.1), (0.02, 1.28, -0.2), 46), ((0.5, 1.2, -1.1), (0.05, 0.85, -0.2), 46)]
RED, GREY = '#b82a20', '#c4c8c4'


def slot(w, x, y, z, a, b, tone='steel'):
    w.box(tone, x - a - 0.014, y - b - 0.012, z - 0.006, x + a + 0.014, y + b + 0.012, z, 0.003); w.box('black', x - a, y - b, z - 0.0075, x + a, y + b, z - 0.004)


def fill(me, w):
    r = me.rng
    with w.push(move(0, 0, 0) @ rot_x(-90)):
        out = [(0.55 * np.sign(np.cos(a)) * abs(np.cos(a)) ** 0.5, 0.40 * np.sign(np.sin(a)) * abs(np.sin(a)) ** 0.5) for a in np.linspace(0, 2 * np.pi, 60, endpoint=False)]
        w.extrude('plaster#8e908c', out, 0, 0.13)
    for s in (-1, 1):
        for k in range(4):
            w.box('paint#e8c020' if k % 2 else 'paint#16171a', -0.30 + 0.15 * k, 0.03, s * 0.4005 - 0.0015, -0.15 + 0.15 * k, 0.11, s * 0.4005 + 0.0015)
    # the cabinet leans back above the hip
    F = -0.22
    w.box('lacquer' + GREY, -0.33, 0.13, F, 0.33, 1.62, 0.20, 0.014); w.box('lacquer' + RED, -0.35, 1.62, F - 0.05, 0.35, 1.84, 0.22, 0.020); w.box('black', -0.31, 0.13, F - 0.004, 0.31, 0.20, F + 0.01)
    w.box('lacquer' + GREY, -0.305, 0.22, F - 0.012, 0.305, 0.66, F + 0.01, 0.006); w.box('lacquer' + GREY, -0.305, 0.675, F - 0.012, 0.305, 1.60, F + 0.01, 0.006)
    for y in (0.30, 0.58, 0.80, 1.48):
        w.tube('steel', [(0.322, y - 0.03, F - 0.004), (0.322, y + 0.03, F - 0.004)], 0.007, 10)
    with w.push(move(-0.25, 0.44, F - 0.012) @ rot_x(-90)):
        w.lathe('bright', [(0.016, 0), (0.015, 0.004), (0, 0.005)], 20, crease=35)
    Z = F - 0.012
    me.sign(w, (0, 1.73, F - 0.050), 0.62, 0.16, words(RED, [('精算機 お支払い', 0.10, 0.50, '#ffffff', 800), ('Pay here before you go', 0.66, 0.22, '#ffe0a0', 700)]), face='-z', glow=0.8, mat='plate' + RED, thick=0.002)
    # a screen, buttons, slots for a ticket, notes, coins and a card, a tray for change
    w.box('black', -0.285, 1.20, Z - 0.012, 0.045, 1.46, Z, 0.008)
    me.sign(w, (-0.12, 1.33, Z - 0.012), 0.30, 0.225, words('#08140e', [('駐車 3年 2か月', 0.05, 0.15, '#9affc0', 700), ('3 years, 2 months', 0.22, 0.095, '#9affc0', 600), ('¥4,160,000', 0.38, 0.24, '#ffe070', 800), ('思い出払い 可', 0.68, 0.12, '#ff9a7a', 700), ('We take memories', 0.83, 0.095, '#ff9a7a', 600)]), face='-z', glow=0.9, mat='plate#08140e', thick=0.002)
    for k, (tone, a, b) in enumerate((('#2a8a4a', '領収書', 'Receipt'), ('#c8a020', '両替', 'Change'), ('#b82a20', '取消', 'Cancel'), ('#2a5a9a', '係員', 'Help'))):
        y = 1.435 - 0.068 * k
        w.box('steel', 0.072, y - 0.026, Z - 0.005, 0.158, y + 0.026, Z, 0.003); w.box('dot' + tone, 0.080, y - 0.019, Z - 0.014, 0.150, y + 0.019, Z - 0.004, 0.004)
        me.sign(w, (0.228, y, Z - 0.0005), 0.120, 0.044, words(GREY, [(a, 0.06, 0.46, '#16171a', 800), (b, 0.58, 0.32, '#16171a', 700)]), face='-z', rough=0.5, mat='plate' + GREY, thick=0.0005)
    slot(w, -0.19, 1.10, Z, 0.050, 0.004); slot(w, -0.19, 0.985, Z, 0.085, 0.006); slot(w, 0.10, 1.10, Z, 0.003, 0.020); slot(w, 0.215, 1.08, Z, 0.045, 0.003)
    for x, y, a, b, wide in ((-0.19, 1.143, '駐車券', 'Ticket', 0.15), (-0.19, 1.030, '紙幣', 'Notes', 0.15), (0.10, 1.150, '硬貨', 'Coins', 0.08), (0.215, 1.135, 'カード', 'Card', 0.11)):
        me.sign(w, (x, y, Z - 0.0005), wide, 0.030, words('#22405a', [(a + ' ' + b, 0.22, 0.52, '#ffffff', 700)]), face='-z', rough=0.5, mat='plate#22405a', thick=0.0005)
    me.light(w, (-0.105, 1.10, Z - 0.008), '#30ff70', 0.006); me.light(w, (-0.075, 0.985, Z - 0.008), '#ff3a20', 0.006); me.light(w, (0.137, 1.10, Z - 0.008), '#30ff70', 0.006)
    w.beam('plate#f0e8d0', (-0.19, 1.0995, Z - 0.002), (-0.19, 1.090, Z - 0.050), 0.055, 0.0008, 0.0, up=(0, 1, 0.1))
    with w.push(move(0.13, 0.985, Z) @ rot_x(-90)):
        w.lathe('bright', [(0.024, 0), (0.024, 0.006), (0.018, 0.010), (0, 0.010)], 24, crease=35)
    # where one thinks at it: a round plate of copper, worn bright in the middle
    with w.push(move(0.215, 0.965, Z) @ rot_x(-90)):
        w.lathe('black', [(0.050, 0), (0.048, 0.005), (0, 0.005)], 36, crease=35); w.lathe('brass', m_.soft([(0.040, 0.005), (0.036, 0.010), (0, 0.006)], 2), 36)
        for q in (0.014, 0.024, 0.033):
            w.tube('brass', [(q * np.cos(a), 0.0095, q * np.sin(a)) for a in np.linspace(0, 6.283, 36, endpoint=False)], 0.0012, 5, closed=True)
    me.sign(w, (0.215, 0.895, Z - 0.0005), 0.14, 0.036, words('#f0c81c', [('額をここへ Forehead here', 0.28, 0.40, '#16171a', 800)]), face='-z', rough=0.5, mat='plate#f0c81c', thick=0.0005)
    w.box('steel', -0.20, 0.73, Z - 0.035, 0.06, 0.87, Z, 0.008); w.box('black', -0.18, 0.755, Z - 0.0365, 0.04, 0.850, Z - 0.030, 0.003); w.beam('steel', (-0.18, 0.752, Z - 0.040), (0.04, 0.752, Z - 0.040), 0.018, 0.010, 0.003)
    for k in range(4):
        with w.push(move(-0.14 + 0.045 * k, 0.762, Z - 0.030) @ rot_z(float(r.uniform(-9, 9)))):
            w.lathe('brass' if k % 2 else 'bright', [(0, 0), (0.012, 0), (0.012, 0.0018), (0, 0.0018)], 20, crease=40)
    me.sign(w, (0.19, 0.78, Z - 0.0005), 0.19, 0.12, words('#e8e4d8', [('30分 ¥200', 0.08, 0.28, '#16171a', 800), ('夜 Night ¥900', 0.44, 0.19, '#16171a', 700), ('昨日まで無料 Free until yesterday', 0.74, 0.115, '#a81a14', 700)]), face='-z', rough=0.5, mat='plate#e8e4d8', thick=0.0006)
    # on top a lamp that turns, a camera, a pigeon's feather. A cable pipe into the floor. A fire bottle's sticker
    with w.push(move(0.20, 1.84, 0.05)):
        w.lathe('black', [(0.050, 0), (0.050, 0.020), (0, 0.020)], 28, crease=35); w.lathe('lens#ff9a20', m_.soft([(0.042, 0.02), (0.042, 0.085), (0.030, 0.110), (0, 0.118)], 2), 28)
    w.box('dot#d8dad4', -0.24, 1.855, -0.24, -0.16, 1.915, -0.04, 0.008); w.box('black', -0.228, 1.866, -0.2425, -0.172, 1.904, -0.238); ball(w, 'glaze#101418', 0.013, (-0.20, 1.885, -0.243), 14, (1, 1, 0.5)); w.tube('steel', [(-0.20, 1.84, -0.08), (-0.20, 1.86, -0.08)], 0.012, 10)
    w.tube('zinc', bend([(0.345, 1.30, 0.10), (0.37, 1.30, 0.10), (0.37, 0.13, 0.10)], 0.03, 5), 0.014, 10)
    with w.push(move(-0.47, 0.13, -0.28)):
        w.lathe('paint#e8c020', [(0.050, 0), (0.050, 0.72), (0.035, 0.745), (0, 0.75)], 30, crease=35)
        for y in (0.42, 0.58):
            w.lathe('paint#16171a', [(0.0508, y), (0.0508, y + 0.08)], 30)
        w.lathe('steel', [(0.075, 0), (0.075, 0.008), (0.05, 0.010)], 30, crease=35)


D = Court(fill, 545)
build, age = D.build, D.age
