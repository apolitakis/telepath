"""The break room's board: shifts, a fire plan, the employee of the month without a face. 1.5 x 1.0 x 0.06 m, its middle at the origin, its back on the wall at z = 0. Front at -z. See memorybank.md."""
import numpy as np
import stall as m_
from bank import CREAM, INK, TEAL
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z

EYES = [((-0.9, 0.2, -1.7), (0, 0, 0), 46), ((-0.30, 0.15, -0.75), (-0.25, 0.08, 0), 48), ((0.55, -0.05, -0.75), (0.35, -0.02, 0), 48)]


def portrait(d, w, h):
    """Somebody in a suit. Where the face was, there is a neat oval of cork."""
    from type import write
    d.rectangle((0, 0, w, h), '#f4ecd2'); d.rectangle((w * 0.05, h * 0.04, w * 0.95, h * 0.20), '#b8902a'); write(d, '今月の社員', w * 0.20, h * 0.060, int(h * 0.10), '#ffffff', weight=800)
    d.rectangle((w * 0.14, h * 0.24, w * 0.86, h * 0.76), '#a8bcc8')
    d.polygon([(w * 0.18, h * 0.76), (w * 0.26, h * 0.60), (w * 0.42, h * 0.55), (w * 0.58, h * 0.55), (w * 0.74, h * 0.60), (w * 0.82, h * 0.76)], fill='#2a3448'); d.polygon([(w * 0.42, h * 0.55), (w * 0.50, h * 0.68), (w * 0.58, h * 0.55)], fill='#f4f4f0'); d.polygon([(w * 0.48, h * 0.575), (w * 0.52, h * 0.575), (w * 0.53, h * 0.70), (w * 0.50, h * 0.74), (w * 0.47, h * 0.70)], fill='#a82a2a')
    d.ellipse((w * 0.345, h * 0.255, w * 0.655, h * 0.57), fill='#1c1410'); d.ellipse((w * 0.365, h * 0.29, w * 0.635, h * 0.575), fill='#9a6a3a')
    write(d, 'Employee of the month', w * 0.13, h * 0.79, int(h * 0.050), INK, weight=700); write(d, '氏名 Name: ＿＿＿＿', w * 0.13, h * 0.88, int(h * 0.060), INK, weight=600)


def shifts(d, w, h):
    from type import write
    d.rectangle((0, 0, w, h), '#f6f6f2'); write(d, '勤務表 1月 Shifts', w * 0.04, h * 0.03, int(h * 0.085), INK, weight=800)
    days, names = '月火水木金土日', ('佐藤', '鈴木', '鈴木', '山田', '部長', '？')
    x0, y0, a, b = w * 0.20, h * 0.16, w * 0.11, h * 0.115
    for k, c in enumerate(days):
        write(d, c, x0 + a * (k + 0.30), y0, int(h * 0.065), '#c0281c' if k > 5 else INK, weight=700)
    tones = ('#9ad0b8', '#f0c870', '#a8c0e8', '#f4f4f0')
    for i, n in enumerate(names):
        y = y0 + b * (i + 0.85); write(d, n, w * 0.04, y + b * 0.15, int(h * 0.070), INK, weight=700)
        for k in range(7):
            q = tones[(i * 3 + k * 5 + i * k) % 4]; d.rectangle((x0 + a * k, y, x0 + a * (k + 1), y + b), fill=q, outline='#8a8e90', width=2)
            if q != '#f4f4f0':
                write(d, '朝昼夜'[(i * 3 + k * 5 + i * k) % 4], x0 + a * (k + 0.28), y + b * 0.14, int(h * 0.060), INK, weight=600)
    d.ellipse((x0 + a * 2.7, y0 + b * 5.6, x0 + a * 5.4, y0 + b * 7.05), outline='#c0281c', width=6); write(d, 'この人だれ? Who is this?', w * 0.30, h * 0.955 - h * 0.045, int(h * 0.055), '#c0281c', weight=700)


def escape(d, w, h):
    from type import write
    d.rectangle((0, 0, w, h), '#f8f4e0'); write(d, '避難経路 Way out', w * 0.05, h * 0.04, int(h * 0.11), '#1a7a4a', weight=800)
    d.rectangle((w * 0.08, h * 0.24, w * 0.92, h * 0.84), outline=INK, width=6)
    for a, b, c, e in ((0.08, 0.54, 0.92, 0.54), (0.38, 0.54, 0.38, 0.84), (0.66, 0.54, 0.66, 0.84)):
        d.line((w * a, h * b, w * c, h * e), fill=INK, width=6)
    for a, b in ((0.20, 0.54), (0.50, 0.54), (0.74, 0.54), (0.47, 0.24)):
        d.line((w * a, h * b, w * (a + 0.09), h * b), fill='#f8f4e0', width=10)
    d.line((w * 0.22, h * 0.70, w * 0.245, h * 0.50, w * 0.50, h * 0.42, w * 0.515, h * 0.17 + h * 0.03), fill='#c0281c', width=8); d.polygon([(w * 0.485, h * 0.235), (w * 0.545, h * 0.235), (w * 0.515, h * 0.185)], fill='#c0281c')
    d.ellipse((w * 0.195, h * 0.68, w * 0.245, h * 0.74), fill='#c0281c'); write(d, '現在地 You', w * 0.10, h * 0.755, int(h * 0.052), '#c0281c', weight=700); write(d, '思い出は置いて逃げる · Leave the jars', w * 0.06, h * 0.885, int(h * 0.048), INK, weight=700)


def fill(me, w):
    r = me.rng
    for a, b, c, d in ((-0.75, 0.47, 0.75, 0.50), (-0.75, -0.50, 0.75, -0.47), (-0.75, -0.50, -0.72, 0.50), (0.72, -0.50, 0.75, 0.50)):
        w.box('wood#8a5a30', a, b, -0.030, c, d, 0, 0.004)
    w.box('cloth#a8743c', -0.725, -0.475, -0.014, 0.725, 0.475, 0)
    w.box('steel', -0.02, 0.50, -0.006, 0.02, 0.53, 0, 0.002); pins = ('#c8281c', '#1a5ab0', '#e8b020', '#2a8a4a', '#f0f0ec')
    def pin(x, y, k=0):
        with w.push(move(x, y, -0.016) @ rot_x(-90 + float(r.uniform(-14, 14))) @ rot_z(float(r.uniform(-14, 14)))):
            w.lathe('dot' + pins[k % 5], m_.soft([(0.002, 0), (0.0065, 0.003), (0.0035, 0.008), (0.0040, 0.013), (0.0070, 0.017), (0, 0.019)], 1), 16)
    def put(x, y, tilt, a, b, draw, ground, k=0, two=False):
        with w.push(move(x, y, -0.0150 - 0.0009 * (k % 4)) @ rot_z(tilt)):
            me.sign(w, (0, 0, 0), a, b, draw, face='-z', rough=0.75, mat='plate' + ground, thick=0.0006)
        for px in ((-a * 0.42, a * 0.42) if two else (0,)):
            q = np.radians(tilt); pin(x + px * np.cos(q) - (b / 2 - 0.014) * np.sin(q), y + px * np.sin(q) + (b / 2 - 0.014) * np.cos(q), k)
    put(0.475, 0.165, 2, 0.36, 0.48, portrait, '#f4ecd2', 0, True); put(-0.03, 0.155, -1, 0.56, 0.50, shifts, '#f6f6f2', 1, True); put(-0.520, 0.235, 1, 0.34, 0.34, escape, '#f8f4e0', 2, True)
    put(-0.57, -0.13, -5, 0.22, 0.28, words('#a81a14', [('忘年会', 0.07, 0.26, '#ffe070', 800), ('Year-forgetting', 0.40, 0.095, '#ffffff', 700), ('party', 0.51, 0.095, '#ffffff', 700), ('去年を忘れました', 0.68, 0.085, '#ffe070', 700), ('Attendance: nobody', 0.80, 0.065, '#ffffff', 600), ('can recall it', 0.88, 0.065, '#ffffff', 600)]), '#a81a14', 3)
    put(-0.31, -0.25, 4, 0.20, 0.26, words('#e8eef4', [('猫あげます', 0.06, 0.15, '#1a3c9a', 800), ('Cat, free', 0.24, 0.11, '#1a3c9a', 700), ('もうあげた気がする', 0.52, 0.080, INK, 700), ('I think I already', 0.66, 0.080, INK, 600), ('gave it away', 0.76, 0.080, INK, 600)]), '#e8eef4', 4)
    put(-0.08, -0.27, -3, 0.18, 0.18, words('#f0d848', [('鍵を返して', 0.16, 0.15, INK, 800), ('ください', 0.34, 0.15, INK, 800), ('The archive key', 0.60, 0.10, INK, 600), ('is still out', 0.73, 0.10, INK, 600)]), '#f0d848', 0)
    put(0.18, -0.28, 2, 0.25, 0.17, words('#f4f4f0', [('健康診断 Checkup', 0.10, 0.18, TEAL, 800), ('20日 · 持ち物: 名前', 0.38, 0.14, INK, 700), ('Jan 20. Bring your name.', 0.60, 0.13, INK, 600)]), '#f4f4f0', 1)
    put(0.57, -0.24, -2, 0.20, 0.28, words('#1a2a4a', [('副業禁止', 0.10, 0.19, '#ffffff', 800), ('No moonlighting', 0.34, 0.085, '#a8c8ff', 700), ('自分の夢を', 0.54, 0.12, '#ffffff', 700), ('売らないこと', 0.67, 0.12, '#ffffff', 700), ('Keep your own dreams', 0.85, 0.066, '#a8c8ff', 600)]), '#1a2a4a', 2)
    # a key tag on a hook where the archive's should hang, a string of spare pins, a postcard
    with w.push(move(0.385, -0.36, -0.018)):
        w.tube('brass', bend([(0, 0.02, 0.004), (0, 0.02, -0.016), (0, 0.006, -0.018), (0, 0.006, -0.026), (0, 0.016, -0.028)], 0.004, 4), 0.0018, 7); me.sign(w, (0, 0.052, 0.002), 0.11, 0.030, words('#f0ece0', [('書庫 Archive', 0.14, 0.70, INK, 700)]), face='-z', rough=0.6, mat='plate#f0ece0', thick=0.0008)
    for k in range(7):
        pin(0.30 + 0.022 * k, -0.445 + 0.004 * (k % 3), k)
    # paper curls at its corners: a few strips with nothing on them, a torn corner under a pin
    for x, y, k in ((0.245, 0.415, 3), (-0.335, 0.425, 0), (0.66, 0.43, 1)):
        with w.push(move(x, y, -0.0152) @ rot_z(float(r.uniform(-30, 30)))):
            w.box('paper#f0ece0', -0.018, -0.014, -0.0004, 0.014, 0.010, 0.0)
        pin(x, y, k)


D = Court(fill, 619)
build, age = D.build, D.age
