"""A photo booth for papers, which nobody has ever liked. See mall.md."""
import numpy as np
from carriage import words
from kit import move, rot_x, rot_y, rot_z
from mall import SCALE, Hall, curtain, face, print_rows, strip, SKIN, HAIR

EYES = [((-1.7, 1.6, -3.0), (0, 1.0, 0), 40), ((0.7, 1.5, -1.7), (0.45, 1.25, -0.4), 42), ((-0.5, 1.2, -1.6), (-0.35, 0.8, 0), 40)]
BEVEL, NEAR, FAR, GLOW = 0.003, 0.05, 0.25, 2.4
MILK, BLUE = '#d4d2c4', '#1c4a7a'


def fill(me, w):
    w.box('black', -0.73, 0, -0.38, 0.73, 0.04, 0.43)
    w.box('lacquer' + MILK, -0.75, 0.04, -0.40, 0.75, 0.10, 0.45, 0.008)
    w.box('lacquer' + MILK, -0.75, 0.10, 0.41, 0.75, 2.00, 0.45, 0.006)
    w.box('lacquer' + MILK, -0.75, 0.10, -0.38, -0.71, 1.80, 0.41, 0.006)
    w.box('lacquer' + BLUE, -0.75, 1.80, -0.40, 0.75, 2.00, 0.41, 0.012)
    w.box('lacquer' + MILK, 0.16, 0.10, -0.40, 0.75, 1.80, 0.41, 0.008)
    # inside: pale blue behind the head, a stool that screws up and down, the glass one looks into
    w.box('plaster#8aa8c0', -0.71, 0.10, 0.38, 0.16, 1.80, 0.41)
    w.box('fold', -0.71, 0.10, -0.36, 0.16, 0.112, 0.38)
    w.box('mask#08090c', 0.146, 0.98, -0.18, 0.161, 1.46, 0.22, 0.003)
    w.box('lens#f0f4ff', 0.148, 1.52, -0.22, 0.161, 1.72, 0.28, 0.003)
    with w.push(move(-0.32, 0.112, 0.06)):
        w.lathe('bright', [(0.15, 0), (0.15, 0.008), (0.03, 0.022), (0.022, 0.03), (0.022, 0.36)], 36, crease=40)
        for k in range(16):
            with w.push(move(0, 0.20 + k * 0.010, 0)):
                w.lathe('bright', [(0.022, 0), (0.025, 0.005), (0.022, 0.010)], 20)
        w.lathe('leather', [(0.02, 0.36), (0.155, 0.36), (0.165, 0.375), (0.160, 0.405), (0.13, 0.415), (0, 0.418)], 40, crease=40)
    # a short curtain: shoes stay in the picture
    w.tube('bright', [(-0.71, 1.74, -0.365), (0.16, 1.74, -0.365)], 0.010, 10)
    curtain(w, 'cloth#22303c', -0.50, 0.15, 0.72, 1.725, -0.365, 7, 0.024)
    w.twin('cloth#22303c')
    for x in np.linspace(-0.49, 0.14, 8):
        with w.push(move(x, 1.737, -0.365) @ rot_z(90)):
            w.lathe('bright', [(0.016, -0.002), (0.016, 0.002), (0.0125, 0.002), (0.0125, -0.002)], 14)
    me.sign(w, (0, 1.90, -0.400), 1.44, 0.17, words(BLUE, [('証明写真', 0.06, 0.84, '#ffffff', 800, 0.03), ('ID PHOTOS', 0.12, 0.42, '#ffffff', 800, 0.50), ('3分で本人に  Yourself in 3 minutes', 0.60, 0.28, '#ffe680', 700, 0.50)]), face='-z', glow=0.55, mat='plate' + BLUE, rough=0.2)
    # the machine: a mirror, rules, prices, strips of strangers
    w.box('bright', 0.215, 1.395, -0.404, 0.465, 1.735, -0.398, 0.003); w.box('mask#9aa4aa', 0.225, 1.405, -0.4055, 0.455, 1.725, -0.403)
    me.sign(w, (0.34, 1.37, -0.400), 0.25, 0.035, words('#d4d2c4', [('身だしなみ Check yourself', 0.14, 0.66, '#16171a', 600)]), face='-z')
    for k in range(4):
        me.sign(w, (0.530 + (k % 2) * 0.095, 1.64 - (k // 2) * 0.255, -0.400), 0.072, 0.235, strip(k), face='-z', rough=0.2, mat='plate#f4f2ea', thick=0.0012)
    me.sign(w, (0.455, 1.175, -0.400), 0.50, 0.26, rules, face='-z', rough=0.3)
    w.box('skirt', 0.22, 0.60, -0.416, 0.69, 1.00, -0.398, 0.006)
    me.sign(w, (0.34, 0.915, -0.4165), 0.20, 0.12, words('#060504', [('¥900', 0.06, 0.52, '#8affc0', 700), ('おつりは出ません No change', 0.68, 0.22, '#ffffff', 600)]), face='-z', glow=0.6, mat='plate#060504')
    for k in range(6):
        w.box('lacquer' + ('#c8c4b4' if k else '#a81a14'), 0.475 + (k % 3) * 0.066, 0.890 - (k // 3) * 0.050, -0.424, 0.530 + (k % 3) * 0.066, 0.928 - (k // 3) * 0.050, -0.415, 0.004)
    w.box('bright', 0.265, 0.745, -0.418, 0.325, 0.825, -0.4155, 0.001); w.box('black', 0.292, 0.765, -0.4188, 0.298, 0.805, -0.4175)
    w.box('black', 0.37, 0.765, -0.4185, 0.52, 0.785, -0.4155); w.box('lens#40c870', 0.37, 0.795, -0.4185, 0.52, 0.800, -0.4155)
    w.box('black', 0.28, 0.630, -0.4185, 0.62, 0.720, -0.4155); w.box('bright', 0.27, 0.620, -0.434, 0.63, 0.644, -0.415, 0.003)
    me.sign(w, (0.545, 0.675, -0.4187), 0.10, 0.05, words('#c8a020', [('ここから Here', 0.20, 0.56, '#16171a', 700)]), face='-z', mat='plate#c8a020')
    w.box('skirt', 0.20, 0.11, -0.406, 0.71, 0.52, -0.398, 0.004)
    for y in np.arange(0.17, 0.44, 0.022):
        w.box('black', 0.32, y, -0.4072, 0.59, y + 0.010, -0.4055)
    for s in (-1, 1):
        me.sign(w, (s * 0.75, 1.06, 0.02), 0.66, 1.36, tall, face='-x' if s < 0 else '+x', rough=0.3)


def rules(d, w, h):
    d.rectangle((0, 0, w, h), '#f0ede2')
    for k in range(3):
        x = w * (0.17 + k * 0.33)
        d.rectangle((x - w * 0.12, h * 0.06, x + w * 0.12, h * 0.60), '#8fb0c8')
        part = d._image.crop((int(x - w * 0.12), int(h * 0.06), int(x + w * 0.12), int(h * 0.60)))
        from PIL import ImageDraw
        face(ImageDraw.Draw(part), part.width / 2, part.height * (0.5 if k == 0 else 0.56), part.height * (0.25 if k < 2 else 0.36), SKIN[k], HAIR[k], k, k == 0)
        d._image.paste(part, (int(x - w * 0.12), int(h * 0.06)))
        if k:
            for a, b in (((x - w * 0.10, h * 0.10), (x + w * 0.10, h * 0.56)), ((x + w * 0.10, h * 0.10), (x - w * 0.10, h * 0.56))):
                d.line((*a, *b), '#c01c14', max(4, int(h * 0.03)))
        else:
            d.ellipse((x - w * 0.11, h * 0.08, x + w * 0.11, h * 0.58), outline='#1a8a4a', width=max(4, int(h * 0.025)))
    print_rows(d, w, h, [('笑わないでください', 0.63, 0.17, '#a81a14', 800), ('Please do not smile', 0.82, 0.12, '#16171a', 700)])


def tall(d, w, h):
    d.rectangle((0, 0, w, h), '#8fb0c8'); d.rectangle((0, h * 0.74, w, h), BLUE)
    face(d, w * 0.5, h * 0.42, h * 0.165, SKIN[0], HAIR[0], 2, True)
    d.rectangle((0, h * 0.74, w, h), BLUE)
    print_rows(d, w, h, [('本人です', 0.755, 0.115, '#ffffff', 800), ('This is you', 0.875, 0.055, '#ffe680', 700), ('役所で使えます Accepted by the Registry', 0.945, 0.032, '#ffffff', 600)])


D_ = Hall(fill, 412)
build, age = D_.build, D_.age
