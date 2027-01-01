"""A street lamp on a city sidewalk, with everything that has been hung on it since. 7.0 m high, its arm reaches 2.2 m toward +z. Origin: middle of the post, on the ground. See streetlamp.md."""
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded, sag

EYES = [((3.2, 1.7, 5.4), (0, 3.3, 0.7), 26), ((0.75, 1.55, 1.15), (0, 1.25, 0.0), 42), ((1.2, 5.2, 3.4), (0, 6.75, 1.5), 46), ((-0.7, 0.9, -1.1), (0, 0.45, 0), 42)]
BEVEL = 0.002
NEAR = 0.05
GLOW = 5.0
FAR = 0.25
SCALE = {'post': 1.15, 'high': 0.42, 'steel': 0.9, 'arm': 0.5, 'head': 0.6, 'lens': 0.9, 'box': 1.2, 'rubber': 0.5, 'plate': 1.7, 'black': 0.3, 'dark': 0.5, 'band': 1.2}
GREEN = '39443f'


def at(y):
    """How thick the post is, from foot to top."""
    return 0.092 - 0.040 * y / 6.6


def bolt(w, r=0.014):
    w.extrude('steel', circle(r * 1.5, 16), 0, r * 0.2)
    w.extrude('steel', circle(r, 6), r * 0.2, r * 0.95)
    w.extrude('steel', circle(r * 0.55, 12), r * 0.95, r * 1.7)


def strap(w, y, wide=0.019, mat='band'):
    """A steel band around the post with its buckle."""
    r = at(y) + 0.0015
    w.lathe(f'{mat}#9a9c9c', [(r - 0.001, y - wide / 2), (r + 0.0012, y - wide / 2), (r + 0.0012, y + wide / 2), (r - 0.001, y + wide / 2)], 32)


def build(w):
    # a flange on a concrete foot, four bolts that someone has greased, and ribs
    w.box('foot#6a6a66', -0.24, 0, -0.24, 0.24, 0.035, 0.24, 0.006)
    w.box('steel', -0.17, 0.035, -0.17, 0.17, 0.055, 0.17, 0.004)
    for x in (-1, 1):
        for z in (-1, 1):
            with w.push(move(x * 0.135, 0.055, z * 0.135) @ rot_x(-90)):
                bolt(w)
    for k in range(4):
        with w.push(rot_y(45 + k * 90)):
            w.extrude('post#' + GREEN, np.array([(0.085, 0.055), (0.165, 0.055), (0.165, 0.075), (0.098, 0.20), (0.085, 0.20)]), -0.005, 0.005, 0.001)
    w.lathe('post#' + GREEN, [(at(0.055) + 0.012, 0.055), (at(0.1) + 0.012, 0.12), (at(0.14), 0.15)] + [(at(y), y) for y in np.linspace(0.2, 2.6, 14)], 40)
    w.lathe('high#' + GREEN, [(at(2.6), 2.6)] + [(at(y), y) for y in np.linspace(2.7, 6.45, 9)] + [(at(6.45) + 0.006, 6.452), (at(6.5) + 0.006, 6.56), (0.03, 6.60), (0, 6.605)], 32)
    # the door to its wires: a lid in a raised frame, two screws of which one is missing
    with w.push(move(0, 0.62, 0)):
        for z, m, a, b in ((at(0.62) - 0.008, 'post#' + GREEN, 0.118, 0.318), (at(0.62) + 0.001, 'post#414d47', 0.098, 0.298)):
            w.extrude(m, rounded(a, b, 0.020, 6), z - 0.02, z + 0.006, 0.0015)
        with w.push(move(0, 0.125, at(0.62) + 0.007)):
            w.extrude('steel', circle(0.007, 16), 0, 0.0025)
            w.box('black', -0.0055, -0.0008, 0.0025, 0.0055, 0.0008, 0.0027)
        with w.push(move(0, -0.125, at(0.62) + 0.007)):
            w.extrude('black', circle(0.0055, 16), 0, 0.0003)
    # the arm: a pipe that sweeps out, held by a collar and a thin stay
    path = bend([(0, 6.30, 0.02), (0, 6.66, 0.16), (0, 6.90, 0.85), (0, 6.945, 1.72)], 0.35, 7)
    w.tube('arm#' + GREEN, path, np.linspace(0.042, 0.029, len(path)), 20)
    for y in (6.27, 6.42):
        w.lathe('steel', [(at(y) - 0.002, y - 0.035), (at(y) + 0.009, y - 0.033), (at(y) + 0.009, y + 0.033), (at(y) - 0.002, y + 0.035)], 32)
    w.tube('steel', [(0, 6.56, 0.05), (0, 6.90, 1.18)], 0.007, 8)
    # the head: a flat cast body with fins on its back, glass below, a photocell, and spikes against pigeons
    with w.push(move(0, 6.945, 1.94) @ rot_x(4)):
        c = 'head#54585a'
        out = np.concatenate([rounded(0.27, 0.62, 0.07, 8)])
        with w.push(rot_x(-90)):
            w.extrude(c, out, -0.028, 0.022, 0.008)
            w.extrude('lens#f2f4f6', rounded(0.215, 0.46, 0.03, 6, 0, -0.05), -0.0315, -0.0275, 0.0)
            for k in range(13):
                w.box(c, -0.105 + k * 0.0175 - 0.0022, -0.22, 0.02, -0.105 + k * 0.0175 + 0.0022, 0.16, 0.052, 0.0012)
            w.box(c, -0.06, 0.20, 0.02, 0.06, 0.31, 0.045, 0.008)
        # lamps in rows, seen through the glass
        for r in range(9):
            for q in range(4):
                with w.push(move(-0.072 + q * 0.048, -0.0318, -0.145 + r * 0.050 + 0.0) @ rot_x(90)):
                    w.extrude('led#fff3e0', circle(0.016, 14), 0, 0.0010)
        w.lathe('dark', [(0.022, 0.05), (0.024, 0.053), (0.024, 0.085), (0.014, 0.097), (0, 0.098)], 20)
        w.tube(c, [(0, 0.0, -0.20), (0, 0.0, -0.36)], 0.041, 20)
    for k in range(16):
        z = 0.95 + k * 0.045
        y = 6.905 + 0.048 * (z - 0.85)
        for s in (-1, 1):
            w.tube('steel', [(0, y + 0.028, z), (s * 0.035, y + 0.115, z + 0.012)], 0.0011, 4)
    # a second, smaller lamp for the sidewalk, on the other side
    w.tube('arm#' + GREEN, bend([(0, 4.30, -0.04), (0, 4.42, -0.30), (0, 4.42, -0.58)], 0.12, 6), 0.020, 14)
    strap(w, 4.26, 0.05)
    with w.push(move(0, 4.415, -0.66)):
        w.lathe('head#54585a', [(0.0, 0.055), (0.03, 0.055), (0.05, 0.045), (0.118, 0.010), (0.122, -0.006), (0.118, -0.014)][::-1], 32)
        with w.push(rot_x(90)):
            w.extrude('led#ffdcae', circle(0.108, 32), 0.006, 0.010)
    # what the city and everybody else has added: a control box, a camera, a small antenna, a sign for the street, a number
    with w.push(move(0, 2.95, 0) @ rot_y(20)):
        r = at(2.95)
        w.box('box#8f9492', -0.11, -0.17, r + 0.012, 0.11, 0.17, r + 0.115, 0.006)
        w.box('box#9a9f9d', -0.104, -0.164, r + 0.113, 0.104, 0.164, r + 0.119, 0.003)
        w.box('steel', 0.070, -0.03, r + 0.119, 0.086, 0.03, r + 0.130, 0.002)
        w.box('steel', -0.03, -0.20, r - 0.004, 0.03, 0.20, r + 0.013, 0.002)
        for x in (-0.06, 0, 0.06):
            with w.push(move(x, -0.17, r + 0.06) @ rot_x(90)):
                w.extrude('rubber#1a1a1c', circle(0.014, 14), 0, 0.022)
    for y in (2.80, 3.10):
        strap(w, y)
    w.tube('rubber#161618', [(-0.02, 2.77, 0.16), (-0.03, 2.62, 0.17), (-0.05, 2.50, 0.10), (-0.066, 2.42, 0.045), (-0.070, 2.2, 0.040), (-0.073, 1.4, 0.042), (-0.075, 0.9, 0.045), (-0.05, 0.80, 0.075)], 0.0055, 8)
    for y in (2.3, 1.95, 1.55, 1.15):
        strap(w, y, 0.007)
    with w.push(move(0, 3.55, 0) @ rot_y(-115)):
        r = at(3.55)
        w.box('steel', -0.02, -0.03, r - 0.004, 0.02, 0.03, r + 0.16, 0.003)
        with w.push(move(0, 0.01, r + 0.16) @ rot_x(14)):
            w.box('box#d5d7d4', -0.038, -0.035, -0.07, 0.038, 0.040, 0.13, 0.010)
            w.box('box#d5d7d4', -0.044, 0.040, -0.06, 0.044, 0.045, 0.165, 0.002)
            w.extrude('gloss#08090b', circle(0.027, 24), 0.13, 0.1315)
    strap(w, 3.55, 0.03)
    with w.push(move(0, 5.15, 0) @ rot_y(150)):
        r = at(5.15)
        w.extrude('box#c9ccca', rounded(0.17, 0.52, 0.02, 5), r + 0.05, r + 0.13, 0.008)
        for y in (-0.18, 0.18):
            w.box('steel', -0.025, y - 0.02, r - 0.004, 0.025, y + 0.02, r + 0.055, 0.002)
        for x in (-0.05, -0.017, 0.017, 0.05):
            with w.push(move(x, -0.26, r + 0.09) @ rot_x(90)):
                w.extrude('steel', circle(0.007, 10), 0, 0.02)
    for y in (4.97, 5.33):
        strap(w, y)
    w.tube('rubber#161618', [(0.03, 4.87, -0.13), (0.045, 4.72, -0.12), (0.05, 4.62, -0.065), (0.058, 4.5, -0.03), (0.062, 3.6, -0.03), (0.05, 3.15, 0.02)], 0.009, 8)
    # the street's name, both sides, and a round plate with the post's number
    with w.push(move(0, 2.52, 0) @ rot_y(0)):
        w.box('plate', 0.072, -0.085, -0.004, 0.72, 0.085, 0.004, 0.0015)
        for y in (-0.06, 0.06):
            w.box('steel', -0.02, y - 0.012, -0.007, 0.10, y + 0.012, 0.007, 0.002)
    for y in (2.46, 2.58):
        strap(w, y)
    with w.push(move(0, 1.72, at(1.72) + 0.001)):
        w.extrude('plate', rounded(0.062, 0.145, 0.006, 4), -0.012, 0.0012)


def age(s):
    import wear as a
    from wear import step
    from type import write
    from brands import toy_card, drink
    a.basics(s)
    y, x, z = s.P[:, 1], s.P[:, 0], s.P[:, 2]
    p = s.of('post') + s.of('high') + s.of('arm')
    a.enamel(s, p, 2, 0.36)
    a.enamel(s, s.of('head') + s.of('box'), 3, 0.40)
    a.zinc(s, s.of('band'))
    s.lay(s.of('foot'), a.tints(s) * (0.7 + 0.6 * s.noise(0.01, 9)[:, None]), 0.9)
    s.lay(s.of('gloss') + s.of('lens'), a.tints(s), 0.08)
    s.lay(s.of('plate'), '#f2f3f0', 0.3)
    glow = np.zeros((len(s.P), 3), np.float32)
    for m, c in (('led', a.tints(s)),):
        glow += s.of(m)[:, None] * c * 1.0
    glow += s.of('lens')[:, None] * np.array([1.0, 0.93, 0.84]) * 0.16
    def street(d, w, h):
        d.rounded_rectangle((0, 0, w - 1, h - 1), 26, '#f4f6f4')
        d.rounded_rectangle((12, 12, w - 13, h - 13), 18, '#0c4f8c')
        write(d, '東港七丁目', 50, 26, 150, '#f4f6f4', weight=800)
        write(d, 'HIGASHIMINATO 7', 52, 212, 74, '#f4f6f4', 'bebas-neue', 400)
        write(d, '← 4', w - 130, 205, 74, '#f4f6f4', weight=800, middle=True)
    for side in (1, -1):
        s.stamp(a.label(1160, 304, street), (0.396, 2.52, side * 0.004), (side, 0, 0), (0, 1, 0), 0.648, depth=0.003, rough=0.28)
    s.stamp(a.label(300, 700, lambda d, w, h: (d.rounded_rectangle((8, 8, w - 9, h - 9), 20, '#f0f0ea', '#1a1a1c', 8), write(d, '港', w / 2, 30, 190, '#1a1a1c', weight=800, middle=True), write(d, '07', w / 2, 240, 210, '#1a1a1c', 'bebas-neue', 400, middle=True), write(d, '417', w / 2, 450, 190, '#1a1a1c', 'bebas-neue', 400, middle=True))), (0, 1.72, at(1.72) + 0.002), (1, 0, 0), (0, 1, 0), 0.062, depth=0.004, rough=0.4)
    # bills, tape, and what is left where others were torn off
    torn = step(0.30, 0.42, s.noise(0.014, 117))
    def sticker(text, ground, ink, face='dela-gothic-one'):
        return a.label(420, 160, lambda d, w, h: write(d, text, w / 2, 26, 92, ink, face, 400, middle=True), ground, 12)
    def bill(title, lines, ground, ink):
        def draw(d, w, h):
            d.rectangle((0, 0, w, h), ground)
            write(d, title, w / 2, 30, 120, ink, 'dela-gothic-one', 400, middle=True)
            for k, t in enumerate(lines):
                write(d, t, w / 2, 200 + k * 62, 44, ink, weight=700, middle=True)
            for k in range(7):
                d.rectangle((k * w / 7 + 4, h - 130, (k + 1) * w / 7 - 4, h), '#ffffff' if k not in (2, 3, 5) else ground)
        return a.label(620, 860, draw)
    def around(pic, yy, turn, wide, wear=None, rough=0.7):
        t = np.radians(turn)
        n = np.array([np.sin(t), 0, np.cos(t)])
        s.stamp(pic, n * at(yy) + (0, yy, 0), (np.cos(t), 0, -np.sin(t)), (0, 1, 0), wide, depth=0.035, rough=rough, wear=wear, steep=0.35)
    around(bill('思い出 買います', ('学生時代・初恋・昨日', '秘密厳守', '電話 0120-000-714'), '#ece6d2', '#1a1a1c'), 1.38, 8, 0.145, torn)
    around(bill('部屋あり', ('窓なし・静か', '7F 三畳', '考えごと不可'), '#e8d04a', '#7a1410'), 1.28, 100, 0.135, torn)
    around(bill('迷い猫', ('灰色 右耳が電気', '名前はノイズ'), '#dfe6ea', '#222222'), 1.50, -78, 0.14, torn)
    for text, g, ink, face, yy, turn, wide in (('NO SIGNAL', '#141414', '#e8d23a', 'anton', 1.10, 30, 0.085), ('月', '#151a3a', '#f2e6a0', 'yuji-mai', 1.03, -20, 0.05), ('I HEARD THAT', '#f2f2ea', '#c3161c', 'bebas-neue', 0.98, 130, 0.09), ('モグラ通信', '#7a1f5c', '#f2f2ea', 'reggae-one', 1.14, -130, 0.10), ('東港ラジオ', '#b3341c', '#f2f2ea', 'reggae-one', 2.02, -35, 0.10), ('ねむれない', '#e9e6da', '#3a1a5a', 'mochiy-pop-one', 1.95, 65, 0.09)):
        around(sticker(text, g, ink, face), yy, turn, wide, torn, 0.5)
    paper = step(0.73, 0.78, s.noise(0.03, 51) + 0.1 * s.noise(0.006, 52)) * step(0.85, 0.95, y) * step(1.85, 1.75, y) * s.of('post')
    s.lay(paper * 0.75, '#b9b3a2', 0.85)
    s.stamp(a.label(400, 620, lambda d, w, h: (d.rectangle((0, 0, w, h), '#f0c818'), d.polygon([(w / 2, 40), (w - 60, 330), (60, 330)], '#1a1a1c'), write(d, '⚡' if False else '!', w / 2, 92, 210, '#f0c818', 'anton', 400, middle=True), write(d, '高圧注意', w / 2, 380, 88, '#1a1a1c', weight=800, middle=True), write(d, 'DANGER', w / 2, 490, 90, '#1a1a1c', 'bebas-neue', 400, middle=True))), (np.sin(np.radians(20)) * (at(2.95) + 0.119), 3.01, np.cos(np.radians(20)) * (at(2.95) + 0.119)), (np.cos(np.radians(20)), 0, -np.sin(np.radians(20))), (0, 1, 0), 0.10, depth=0.004, rough=0.4)
    # years: rust from the foot, where dogs and bikes meet it
    hole = a.chips(s, p + s.of('head') + s.of('box'), seed=311, much=0.55, size=0.014, thick=0.0002)
    low = step(0.55, 0.05, y) * p
    rot = step(0.58, 0.68, low * 0.55 + s.noise(0.03, 313) * 0.6) * low
    a.rust(s, rot + step(0.66, 0.74, s.noise(0.02, 315)) * s.of('steel') * step(0.5, 0.1, y), 314)
    a.scratches(s, s.of('post') * (y < 1.2), 160, seed=315, long=0.06)
    a.bleed(s, hole + rot, 0.22, 0.7)
    shut = 1 - 0.8 * np.clip(s.of('led') + s.of('lens'), 0, 1)
    a.grime(s, 0.9 * shut)
    s.lay(step(0.4, 0.0, y) * s.noise(0.012, 318) * 0.8, (0.03, 0.027, 0.024), 0.85)
    a.dust(s, 0.9 * shut)
    # birds sit on the arm
    drop = step(0.70, 0.76, s.noise(0.012, 320)) * step(6.4, 6.6, y) * step(0.1, 0.5, s.G[:, 1]) * shut
    s.lay(drop * 0.8, '#d8d6cc', 0.8)
    s.glow = glow
