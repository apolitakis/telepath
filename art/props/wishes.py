"""A rack of wooden plaques under a little roof. At other shrines people wish for things. Here they ask for things back. 2.1 x 2.05 x 0.7 m. Front at -z. See garden.md."""
import numpy as np
import stall as m_
from carriage import words
from garden import BEVEL, FAR, GLOW, NEAR, SCALE, Garden, rope
from kit import ball, bend, move, rot_x, rot_y, rot_z

EYES = [((-1.9, 1.55, -2.6), (0, 1.05, 0), 46), ((-0.25, 1.45, -1.05), (-0.1, 1.12, 0), 50)]
WISHES = [('返して', 'My first kiss'), ('祖母の声', "Grandma's voice"), ('1997年の夏', 'Summer of 1997'), ('眠り', 'Sleep, please'), ('名前', 'My name'), ('彼の顔', 'His face'), ('あの歌', 'How the song goes'),
          ('鍵', 'Where I put the keys'), ('笑い方', 'How to laugh'), ('自転車', 'Riding a bike'), ('約束', 'What I promised'), ('味', 'How rice tasted'), ('猫', 'The cat'), ('忘れたい', 'Take it back'), ('勇気', 'Nerve'),
          ('九九', 'Times tables'), ('昨日', 'Yesterday'), ('初雪', 'First snow'), ('母国語', 'My language'), ('暗証番号', 'My PIN'), ('合格祈願', 'Let me pass'), ('海', 'The sea')]
PICTURES = ['mole', 'jar', 'moon', 'sun', 'eye', 'wave']


def plaque(k, back):
    jp, en = WISHES[k % len(WISHES)]
    def draw(d, w, h):
        from type import write
        rng = np.random.default_rng(k + 50); d.rectangle((0, 0, w, h), '#c9a06a')
        for i in range(26):
            y = rng.uniform(0, h); d.line([(x, y + 6 * np.sin(x / w * 5 + i)) for x in range(0, w + 20, 20)], fill='#b98e58' if i % 2 else '#d4ae7a', width=int(rng.integers(1, 4)))
        if back:
            ink = ['#1c1a1c', '#22306a', '#7a1c18', '#1c1a1c'][k % 4]
            write(d, jp, w / 2, h * 0.26, int(min(h * 0.27, w * 0.80 / len(jp))), ink, weight=700, middle=True); size = int(min(h * 0.145, w * 0.90 / (len(en) * 0.55)))
            write(d, en, w / 2, h * 0.58, size, ink, weight=600, middle=True); write(d, ['七階 佐藤', 'M. Aoki', '匿名', 'K. & R.', '四回目 4th try'][k % 5], w * 0.62, h * 0.80, int(h * 0.095), ink, weight=600, middle=True)
            return
        red, kind = '#b0281c', PICTURES[k % 6]; cx, cy = w * 0.40, h * 0.58; r = h * 0.24
        if kind == 'mole':
            d.ellipse((cx - r, cy - r * 0.9, cx + r, cy + r), fill='#3a2c28'); d.ellipse((cx - r * 0.25, cy - r * 0.25, cx + r * 0.25, cy + r * 0.15), fill='#e89a90')
            for s in (-1, 1):
                d.ellipse((cx + s * r * 0.45 - 5, cy - r * 0.45, cx + s * r * 0.45 + 5, cy - r * 0.45 + 10), fill='#f4ecd8')
        elif kind == 'jar':
            d.rectangle((cx - r * 0.5, cy - r, cx + r * 0.5, cy + r), outline='#8a5a1c', width=5)
            d.line([(cx + r * 0.32 * np.sin(q * 2.4), cy + r * (q / 7 - 0.8)) for q in np.linspace(0, 11, 60)], fill=red, width=5)
        elif kind == 'moon':
            d.ellipse((cx - r, cy - r, cx + r, cy + r), fill='#e8d8a8'); d.ellipse((cx - r * 0.55, cy - r * 1.05, cx + r * 1.35, cy + r * 0.85), fill='#c9a06a')
        elif kind == 'sun':
            d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=red)
        elif kind == 'eye':
            d.ellipse((cx - r * 1.2, cy - r * 0.6, cx + r * 1.2, cy + r * 0.6), fill='#f4ecd8', outline='#1c1a1c', width=5); d.ellipse((cx - r * 0.45, cy - r * 0.45, cx + r * 0.45, cy + r * 0.45), fill='#22306a')
        else:
            for i in range(4):
                d.line([(x, cy - r * 0.6 + i * r * 0.42 + 9 * np.sin(x / 15 + i)) for x in range(int(cx - r * 1.3), int(cx + r * 1.3), 4)], fill='#22406a', width=6)
        write(d, '祈', w * 0.84, h * 0.34, int(h * 0.22), red, weight=800, middle=True); write(d, '願', w * 0.84, h * 0.60, int(h * 0.22), red, weight=800, middle=True)
    return draw


def fill(me, w):
    r = me.rng
    for s in (-1, 1):
        w.box('wood#6a4428', s * 0.92 - 0.05, 0.06, -0.05, s * 0.92 + 0.05, 1.80, 0.05, 0.008); w.box('mossy#8d8f88', s * 0.92 - 0.12, -0.01, -0.12, s * 0.92 + 0.12, 0.10, 0.12, 0.018)
        for z in (-1, 1):
            w.beam('wood#6a4428', (s * 0.92, 0.44, z * 0.04), (s * 0.92, 0.07, z * 0.28), 0.055, 0.045, 0.005)
    w.box('wood#6a4428', -1.02, 1.70, -0.040, 1.02, 1.80, 0.040, 0.008); w.box('wood#6a4428', -0.90, 0.42, -0.030, 0.90, 0.50, 0.030, 0.006)
    rows = (1.50, 1.17, 0.84)
    for y in rows:
        w.box('wood#7a5230', -0.90, y - 0.020, -0.022, 0.90, y + 0.020, 0.022, 0.004)
        for x in np.arange(-0.84, 0.85, 0.105):
            for z in (-1, 1):
                w.tube('steel', bend([(x, y, z * 0.018), (x, y, z * 0.050), (x, y + 0.016, z * 0.058)], 0.008, 3), 0.0026, 6)
    # a roof of boards with a cap of copper gone green
    for s in (-1, 1):
        with w.push(move(0, 1.93, 0) @ rot_x(s * 27)):
            for k in range(3):
                w.box('wood#5a3c26', -1.10, -0.020 - 0.010 * k, min(s * 0.13 * k, s * (0.13 * k + 0.15)), 1.10, 0.002 - 0.010 * k, max(s * 0.13 * k, s * (0.13 * k + 0.15)), 0.004)
    w.box('dot#4a7a68', -1.13, 1.915, -0.045, 1.13, 1.950, 0.045, 0.012)
    for x in (-0.92, -0.3, 0.3, 0.92):
        for s in (-1, 1):
            w.beam('wood#6a4428', (x, 1.862, 0), (x, 1.694, s * 0.34), 0.035, 0.030, 0.003)
    # the plaques, three and four deep, each on its loop of red cord
    k = 0
    for j, y in enumerate(rows):
        for x in np.arange(-0.84, 0.85, 0.105):
            for side in (-1, 1):
                many = int(r.integers(0, 4)) if side < 0 else int(r.integers(0, 2))
                for n in range(many):
                    k += 1; tilt = float(r.normal(0, 5)); dz = side * (0.040 + 0.0115 * n)
                    with w.push(move(x + float(r.normal(0, 0.010)), y + 0.004, dz) @ rot_z(tilt) @ rot_x(-side * float(r.uniform(1, 4)))):
                        a, h = 0.072, 0.100; top = -0.058
                        with w.push(move(0, 0, -0.004)):
                            w.extrude('wood#c9a06a', [(-a, top - h), (a, top - h), (a, top - 0.028), (0, top), (-a, top - 0.028)], 0, 0.0075, 0.001)
                        face = side < 0 and n == many - 1
                        if face or (side > 0 and n == many - 1):
                            me.sign(w, (0, top - 0.028 - (h - 0.028) / 2, (-0.0041 if side < 0 else 0.0036)), 0.138, 0.070, plaque(k, bool(r.random() < 0.72)), face='-z' if side < 0 else '+z', rough=0.8, mat='plate#c9a06a', thick=0.0003)
                        w.tube('rope#a8281c', [(0.004, top - 0.012, -0.006), (0.011, -0.03, -0.002), (0.002, 0.004, 0.0), (-0.011, -0.03, -0.002), (-0.004, top - 0.012, -0.006)], 0.0016, 5)
                        ball(w, 'rope#a8281c', 0.0038, (0, top - 0.014, -0.006), 7)
    # a board with the price, a box for coins, a pen on a string, and a ledge to write on
    w.box('wood#5a3c26', -0.45, 1.612, -0.046, 0.45, 1.702, -0.034, 0.003); me.sign(w, (0, 1.657, -0.0455), 0.86, 0.076, words('#5a3c26', [('返却祈願 · Prayers for return', 0.12, 0.62, '#f0e0c0', 800)]), face='-z', rough=0.7, mat='plate#5a3c26', thick=0.0012)
    w.box('wood#7a5230', -0.55, 0.560, -0.26, 0.30, 0.580, -0.03, 0.004)
    for x in (-0.48, 0.23):
        w.beam('wood#6a4428', (x, 0.562, -0.22), (x, 0.45, -0.03), 0.030, 0.026, 0.003)
    with w.push(move(-0.40, 0.580, -0.15)):
        w.box('wood#5a3c26', -0.085, 0, -0.065, 0.085, 0.115, 0.065, 0.005); w.box('black', -0.055, 0.1145, -0.008, 0.055, 0.1158, 0.008, 0)
        me.sign(w, (0, 0.058, -0.0652), 0.140, 0.085, words('#f2ecdc', [('絵馬 ¥500', 0.08, 0.42, '#1c1a1c', 800), ('Plaque', 0.56, 0.28, '#a8281c', 700)]), face='-z', rough=0.7, mat='plate#f2ecdc', thick=0.0004)
    for n in range(6):
        with w.push(move(-0.19 + 0.003 * n, 0.5805 + 0.0078 * n, -0.15) @ rot_y(4 * n - 8) @ rot_x(-90)):
            w.extrude('wood#c9a06a', [(-0.072, -0.05), (0.072, -0.05), (0.072, 0.022), (0, 0.05), (-0.072, 0.022)], 0, 0.0074, 0.001)
    for n, tone in enumerate(('#1c1a1c', '#22306a', '#a8281c')):
        with w.push(move(0.06 + 0.035 * n, 0.586, -0.14 - 0.02 * n) @ rot_y(28 + 20 * n)):
            w.tube('dot#e8e6e0', [(-0.055, 0, 0), (0.040, 0, 0)], 0.0052, 12); w.tube('dot' + tone, [(0.040, 0, 0), (0.066, 0, 0)], 0.0055, 12)
    with w.push(move(0.235, 0.58, -0.10)):
        w.lathe('glaze#3a5a4a', m_.soft([(0, 0), (0.024, 0), (0.032, 0.012), (0.034, 0.070), (0.031, 0.070), (0.028, 0.012), (0, 0.010)], 2), 30, crease=70)
        for n in range(4):
            a = n * 1.7; w.tube('dot' + ['#1c1a1c', '#a8281c', '#22306a', '#e8e6e0'][n], [(0.012 * np.cos(a), 0.012, 0.012 * np.sin(a)), (0.030 * np.cos(a), 0.125 + 0.012 * n, 0.030 * np.sin(a))], 0.0042, 8)


D = Garden(fill, 803)
build, age = D.build, D.age
