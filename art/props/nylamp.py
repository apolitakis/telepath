"""New York's street lamp: an eight-sided tapered steel pole, an arm with a stay under it and a flat LED cobra head. 9 m high, the arm reaches toward +z. Origin: middle of the pole, on the ground. See nylamp.md."""
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rounded
from nyc import around, band, bolt, galvanized, octagon

EYES = [((6.5, 3.5, 9.0), (0, 4.6, 0.9), 40), ((0.9, 1.7, 1.5), (0, 1.5, 0), 38), ((1.6, 7.6, 4.2), (0, 8.75, 1.8), 55)]
BEVEL = 0.003
NEAR = 0.05
GLOW = 5.0
FAR = 0.2
SCALE = {'post': 1.2, 'high': 0.45, 'steel': 0.9, 'arm': 0.55, 'head': 0.7, 'lens': 0.9, 'sign': 2.0, 'tag': 2.0, 'black': 0.4, 'band': 1.0}
# Where the light is: this far along the arm, this high. The game's glow sits here (see LAMP_HEAD in src/content/island/index.ts).
REACH, HIGH = 2.35, 8.842


def at(y):
    """How far the corners of the pole are from its middle."""
    return 0.165 - 0.075 * y / 8.6


def build(w):
    # the anchor plate, four bolts, and the cast base with its door
    w.box('steel', -0.27, 0, -0.27, 0.27, 0.035, 0.27, 0.008)
    for x in (-1, 1):
        for z in (-1, 1):
            with w.push(move(x * 0.215, 0.035, z * 0.215) @ rot_x(-90)):
                bolt(w, 0.022)
    octagon(w, 'post', [(0.245, 0.035), (0.245, 0.09), (0.225, 0.11), (0.205, 0.55), (0.222, 0.57), (0.222, 0.61), (at(0.66), 0.66)])
    octagon(w, 'post', [(at(0.66), 0.66), (at(2.9), 2.9)])
    octagon(w, 'high', [(at(2.9), 2.9), (at(8.55), 8.55), (at(8.55) + 0.014, 8.56), (at(8.55) + 0.014, 8.60), (0.045, 8.66), (0, 8.665)])
    face = 0.205 * np.cos(np.pi / 8)
    with w.push(move(0, 0.33, face + 0.004)):
        w.extrude('post', rounded(0.125, 0.30, 0.02, 5), -0.012, 0.006, 0.002)
        for y in (-0.125, 0.125):
            with w.push(move(0, y, 0.006)):
                w.extrude('steel', circle(0.008, 12), 0, 0.004)
    # the arm sweeps up and out, and a thinner stay comes up to it from below
    path = bend([(0, 7.95, 0.06), (0, 8.72, 0.45), (0, 8.94, 1.2), (0, 8.915, 2.06)], 0.55, 8)
    w.tube('arm', path, np.linspace(0.052, 0.036, len(path)), 14)
    w.tube('arm', [(0, 7.45, 0.07), (0, 8.86, 1.08)], 0.019, 10)
    for y in (7.45, 7.95):
        octagon(w, 'steel', [(at(y) + 0.012, y - 0.06), (at(y) + 0.012, y + 0.06)])
    # the head: a flat cast body, widest at the back, the board of lamps under it, a photocell on top
    with w.push(move(0, 8.90, REACH - 0.02)):
        with w.push(rot_x(-90)):
            outline = np.array([(-0.10, -0.36), (0.10, -0.36), (0.175, -0.20), (0.19, 0.24), (0.145, 0.34), (0.06, 0.37), (-0.06, 0.37), (-0.145, 0.34), (-0.19, 0.24), (-0.175, -0.20)])
            # outline's +y is toward -z, so it is turned to have the narrow end at the arm
            outline = (outline * (1, -1))[::-1]
            w.extrude('head', outline, -0.045, 0.028, 0.012)
            w.extrude('head', outline * (0.72, 0.78), 0.028, 0.062, 0.018)
            w.extrude('black', rounded(0.27, 0.34, 0.03, 5, 0, -0.08), -0.052, -0.045, 0.0)
            w.extrude('lens', rounded(0.23, 0.30, 0.02, 5, 0, -0.08), -0.058, -0.050, 0.0)
            for k in range(7):
                w.box('head', -0.115 + k * 0.0383 - 0.004, 0.08, 0.05, -0.115 + k * 0.0383 + 0.004, 0.26, 0.078, 0.002)
        w.lathe('black', [(0.028, 0.06), (0.030, 0.065), (0.030, 0.105), (0.02, 0.122), (0, 0.124)], 16)
        w.tube('head', [(0, -0.005, -0.26), (0, 0.012, -0.44)], 0.048, 14)
    # the parking rules, as on half the poles of the city: a plate that drivers read along the curb
    with w.push(move(0, 2.62, 0)):
        w.box('sign', -0.004, -0.23, 0.14, 0.004, 0.23, 0.45, 0.002)
        for y in (-0.16, 0.16):
            w.box('steel', -0.012, y - 0.016, 0.06, 0.012, y + 0.016, 0.17, 0.003)
    for y in (2.46, 2.78):
        band(w, y, at(y))
    with w.push(move(0, 2.02, at(2.02) * np.cos(np.pi / 8) + 0.002)):
        w.box('tag', -0.04, -0.105, -0.006, 0.04, 0.105, 0.003, 0.001)
    # a conduit that somebody added, and the box it feeds
    face = lambda y: at(y) * np.cos(np.pi / 8)
    w.tube('black', [(0, 3.3, -face(3.3) - 0.014), (0, 7.3, -face(7.3) - 0.012)], 0.011, 8)
    w.box('head', -0.075, 3.05, -face(3.2) - 0.10, 0.075, 3.32, -face(3.2) + 0.004, 0.008)
    for y in (3.9, 5.2, 6.5):
        band(w, y, at(y), 0.012)


def age(s):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    y = s.P[:, 1]
    metal = s.of('post') + s.of('high') + s.of('arm')
    galvanized(s, metal, 2, (0.46, 0.48, 0.49), 0.42)
    galvanized(s, s.of('head'), 7, (0.30, 0.31, 0.32), 0.5)
    galvanized(s, s.of('band'), 9, (0.40, 0.41, 0.42), 0.32)
    s.lay(s.of('lens'), '#fff4e2', 0.15, 0.0)
    s.lay(s.of('sign') + s.of('tag'), '#e9ebe6', 0.35, 0.0)
    glow = np.zeros((len(s.P), 3), np.float32)
    glow += s.of('lens')[:, None] * np.array([1.0, 0.90, 0.74], np.float32)
    def rules(d, w, h):
        d.rectangle((0, 0, w, h), '#f3f4ef')
        d.rectangle((10, 10, w - 11, h - 11), None, '#b3151b', 10)
        write(d, 'NO', w / 2, 24, 150, '#b3151b', 'anton', 400, middle=True)
        write(d, 'PARKING', w / 2, 200, 100, '#b3151b', 'anton', 400, middle=True)
        write(d, '8:30AM-10AM', w / 2, 340, 78, '#b3151b', 'bebas-neue', 400, middle=True)
        write(d, 'MON  THURS', w / 2, 440, 88, '#b3151b', 'bebas-neue', 400, middle=True)
        d.line((110, 590, w - 110, 590), '#b3151b', 22)
        d.polygon([(110, 590), (160, 555), (160, 625)], '#b3151b')
        d.polygon([(w - 110, 590), (w - 160, 555), (w - 160, 625)], '#b3151b')
    pic = a.label(450, 690, rules)
    for side in (1, -1):
        s.stamp(pic, (side * 0.004, 2.62, 0.295), (0, 0, -side), (0, 1, 0), 0.30, depth=0.003, rough=0.35)
    face = at(2.02) * np.cos(np.pi / 8)
    s.stamp(a.label(200, 520, lambda d, w, h: (d.rectangle((0, 0, w, h), '#d9b01c'), write(d, 'M', w / 2, 14, 120, '#141414', 'anton', 400, middle=True), [write(d, c, w / 2, 170 + k * 84, 96, '#141414', 'bebas-neue', 400, middle=True) for k, c in enumerate('4082')])), (0, 2.02, face + 0.006), (1, 0, 0), (0, 1, 0), 0.08, depth=0.004, rough=0.4)
    torn = step(0.28, 0.42, s.noise(0.014, 117))
    def sticker(text, ground, ink, f='anton'):
        return a.label(420, 170, lambda d, w, h: write(d, text, w / 2, 24, 100, ink, f, 400, middle=True), ground, 14)
    def bill(d, w, h):
        d.rectangle((0, 0, w, h), '#ece8da')
        write(d, 'GUITAR', w / 2, 24, 150, '#161616', 'anton', 400, middle=True)
        write(d, 'LESSONS', w / 2, 210, 150, '#161616', 'anton', 400, middle=True)
        write(d, 'ALL LEVELS', w / 2, 420, 80, '#b3151b', 'bebas-neue', 400, middle=True)
        for k in range(8):
            d.line((k * w / 8, h - 170, k * w / 8, h), '#8a877c', 4)
    post = s.of('post')
    around(s, a.label(560, 720, bill), 1.55, 45, at(1.55) * 0.93, 0.15, torn * post)
    for text, g, ink, yy, turn, wide in (('HELLO', '#c3161c', '#f4f4ee', 1.22, -45, 0.10), ('DUMBO', '#101010', '#f2e03a', 1.80, -90, 0.09), ('WE BUY', '#f2e03a', '#101010', 1.08, 90, 0.11), ('SOHO', '#1d5fa8', '#f4f4ee', 1.35, 0, 0.08), ('LOVE', '#f4f4ee', '#c3161c', 1.95, 135, 0.08)):
        around(s, sticker(text, g, ink), yy, turn, at(yy) * 0.93, wide, torn * post)
    # what is left where others were scraped off
    paper = step(0.72, 0.77, s.noise(0.03, 51) + 0.1 * s.noise(0.006, 52)) * step(0.9, 1.0, y) * step(1.9, 1.8, y) * post
    s.lay(paper * 0.4, '#b9b3a2', 0.85, 0.0)
    shut = 1 - np.clip(s.of('lens') + s.of('sign') + s.of('tag'), 0, 1)
    hole = a.chips(s, metal, seed=311, much=0.22, size=0.012, thick=0.0002, bare=np.array([0.16, 0.13, 0.11], np.float32))
    rot = step(0.66, 0.76, step(0.7, 0.05, y) * 0.5 + s.noise(0.03, 313) * 0.6) * step(0.8, 0.1, y) * (post + s.of('steel'))
    a.rust(s, rot, 314)
    a.scratches(s, post * (y < 1.4), 140, seed=315, long=0.07)
    a.bleed(s, rot + 0.5 * s.of('steel') * step(0.1, 0.0, y), 0.16, 0.7)
    a.grime(s, 0.5 * shut)
    s.lay(step(0.55, 0.0, y) * s.noise(0.012, 318) * 0.75, (0.035, 0.030, 0.025), 0.85, 0.0)
    a.dust(s, 0.5 * shut)
    s.glow = glow
