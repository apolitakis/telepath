"""New York's traffic signal at a corner: an eight-sided pole, a long mast arm held by guy wires with yellow three-eyed heads back to back, heads on the pole for the cross street, and the black boxes with the hand and the walking figure. The arm reaches 6.6 m toward +x. Origin: middle of the pole, on the ground. See nysignal.md."""
import numpy as np
from kit import circle, move, rot_x, rot_y, rounded
from nyc import around, band, bolt, galvanized, octagon

EYES = [((2.5, 3.2, 13.0), (3.0, 3.9, 0.0), 42), ((1.9, 2.3, 2.4), (0.0, 2.75, 0.0), 40), ((4.6, 5.0, 3.4), (3.4, 5.95, 0.0), 45), ((-2.6, 3.6, 2.2), (0.0, 3.4, 0.0), 40)]
BEVEL = 0.003
NEAR = 0.05
GLOW = 4.0
FAR = 0.45
# How far the light one may stray, as a share of its size: 1 cm here, or the eyes lose their shape.
OFF = 0.0015
SCALE = {'lensron': 3.0, 'lensyon': 1.6, 'lensgon': 3.0, 'sign': 2.5, 'post': 1.0, 'high': 0.5, 'steel': 0.8, 'arm': 0.55, 'wire': 0.15, 'case': 1.0, 'visor': 0.5, 'lensr': 3.0, 'lensy': 1.6, 'lensg': 3.0, 'walk': 2.4, 'halt': 2.4, 'button': 1.6, 'black': 0.35, 'band': 0.6}
# Which eyes burn: on the arm and on the pole, and whether the walking figure shows along the arm's traffic (the hand then shows across it).
ARM_LIT, POLE_LIT, GO = 'g', 'r', True
ARM = 6.0
YELLOW = 'case#e3a70b'


def at(y):
    return 0.16 - 0.06 * y / 7.6


def visor(w, r):
    """A hood of three quarters of a pipe around one eye, cut at a slant."""
    t = np.linspace(np.radians(-40), np.radians(220), 15)
    deep = 0.07 + 0.14 * np.clip(np.sin(t), 0, 1)
    for rr, flip in ((r + 0.012, False), (r + 0.008, True)):
        v = np.array([[(rr * np.cos(q), rr * np.sin(q), d * k) for q, d in zip(t, deep)] for k in (0.0, 1.0)]).reshape(-1, 3)
        n = np.tile(np.stack([np.cos(t), np.sin(t), 0 * t], 1), (2, 1)) * (-1 if flip else 1)
        m = len(t)
        i = np.arange(m - 1)
        f = np.concatenate([np.stack([i, i + 1, i + m + 1], 1), np.stack([i, i + m + 1, i + m], 1)])
        w.add('visor', v, n, np.zeros((len(v), 2)), f[:, ::-1] if flip else f)


def head(w, lit):
    """Three eyes over each other in a yellow case, looking toward +z, its back at z = 0."""
    w.extrude(YELLOW, rounded(0.36, 1.07, 0.05, 4), 0.0, 0.19, 0.012)
    for y in (-0.178, 0.178):
        w.box('black', -0.176, y - 0.004, 0.186, 0.176, y + 0.004, 0.1915)
    for name, y in zip('ryg', (0.355, 0.0, -0.355)):
        with w.push(move(0, y, 0.19)):
            w.extrude('visor', circle(0.153, 20), 0.0, 0.006)
            w.extrude(f'lens{name}' + ('on' if name == lit else ''), circle(0.14, 20), 0.006, 0.014)
            visor(w, 0.14)


def walker(w, mat):
    """The box that tells people to walk or wait, looking toward +z, its back at z = 0."""
    w.box('black', -0.23, -0.23, 0.0, 0.23, 0.23, 0.14, 0.02)
    w.box(mat, -0.175, -0.175, 0.14, 0.175, 0.175, 0.144)
    for s in (-1, 1):
        w.box('visor', s * 0.19 - 0.006, -0.17, 0.138, s * 0.19 + 0.006, 0.2, 0.21)
    w.box('visor', -0.196, 0.19, 0.138, 0.196, 0.202, 0.24)


def build(w):
    w.box('steel', -0.26, 0, -0.26, 0.26, 0.035, 0.26, 0.008)
    for x in (-1, 1):
        for z in (-1, 1):
            with w.push(move(x * 0.205, 0.035, z * 0.205) @ rot_x(-90)):
                bolt(w, 0.021)
    octagon(w, 'post', [(0.23, 0.035), (0.23, 0.08), (0.205, 0.10), (0.19, 0.46), (0.205, 0.48), (0.205, 0.52), (at(0.57), 0.57)])
    octagon(w, 'post', [(at(0.57), 0.57), (at(2.4), 2.4)])
    octagon(w, 'high', [(at(2.4), 2.4), (at(7.55), 7.55), (at(7.55) + 0.016, 7.56), (at(7.55) + 0.016, 7.6), (0.05, 7.66), (0, 7.665)])
    face = 0.19 * np.cos(np.pi / 8)
    with w.push(move(0, 0.30, face + 0.004)):
        w.extrude('post', rounded(0.115, 0.24, 0.02, 5), -0.012, 0.006, 0.002)
    # the mast arm, its clamp on the pole, and two wires that hold it from the top
    w.tube('arm', [(0.05, ARM - 0.06, 0), (2.4, ARM + 0.02, 0), (6.62, ARM + 0.10, 0)], [0.085, 0.072, 0.048], 10)
    for y, h in ((ARM - 0.06, 0.24), (7.43, 0.10)):
        octagon(w, 'steel', [(at(y) + 0.016, y - h / 2), (at(y) + 0.016, y + h / 2)])
    for x in (3.0, 5.8):
        y = ARM + 0.02 + 0.08 * max(0, x - 2.4) / 4.2 + 0.062
        w.tube('wire', [(0.1, 7.43, 0), (x, y, 0)], 0.009, 5)
        w.box('steel', x - 0.03, y - 0.085, -0.075, x + 0.03, y + 0.015, 0.075, 0.004)
    # heads on the arm, back to back, so that both ways of the street see one
    for x in (3.45, 6.3):
        y = ARM + 0.02 + 0.08 * max(0, x - 2.4) / 4.2
        for turn in (0, 180):
            with w.push(move(x, y, 0) @ rot_y(turn) @ move(0, 0, 0.082)):
                head(w, ARM_LIT)
        w.box('steel', x - 0.05, y - 0.09, -0.085, x + 0.05, y + 0.09, 0.085, 0.004)
    # heads on the pole for whoever comes across
    for turn in (90, -90):
        with w.push(move(0, 3.72, 0) @ rot_y(turn) @ move(0, 0, 0.235)):
            head(w, POLE_LIT)
            for y in (-0.4, 0.4):
                w.box('steel', -0.04, y - 0.025, -0.11, 0.04, y + 0.025, 0.0, 0.004)
    # the walking figure and the hand
    for turn in (0, 180):
        with w.push(move(-0.40, 2.70, 0) @ rot_y(turn) @ move(0, 0, 0.002)):
            walker(w, 'walk' if GO else 'halt')
    w.box('steel', -0.19, 2.66, -0.035, -0.08, 2.74, 0.035, 0.004)
    with w.push(move(0, 2.70, 0) @ rot_y(90) @ move(0, 0, 0.18)):
        walker(w, 'halt' if GO else 'walk')
        w.box('steel', -0.04, -0.04, -0.07, 0.04, 0.04, 0.0, 0.004)
    for y in (2.52, 2.88, 3.32, 4.12):
        band(w, y, at(y))
    # the button for those who can't see, and the wire up to it all
    with w.push(move(0, 1.08, at(1.08) * np.cos(np.pi / 8))):
        w.box('black', -0.05, -0.10, 0.0, 0.05, 0.10, 0.06, 0.008)
        w.extrude('button', circle(0.028, 14), 0.06, 0.075, 0.003)
        w.box('sign', -0.045, 0.115, 0.0, 0.045, 0.235, 0.008, 0.001)
    w.tube('black', [(-at(0.2) - 0.012, 0.2, -0.02), (-at(2.3) - 0.012, 2.3, -0.02)], 0.012, 8)


def drawn(a, what):
    """The two pictures made of small lamps."""
    def draw(d, w, h):
        d.rectangle((0, 0, w, h), '#0a0a0c')
        if what == 'walk':
            ink = '#f2f6ff'
            d.ellipse((205, 30, 285, 110), ink)
            d.line((225, 140, 205, 260), ink, 62)
            d.line((222, 140, 140, 190, 122, 250), ink, 32, 'curve')
            d.line((232, 145, 285, 205, 345, 220), ink, 32, 'curve')
            d.line((205, 250, 165, 350, 110, 430), ink, 44, 'curve')
            d.line((212, 250, 275, 330, 290, 440), ink, 44, 'curve')
        else:
            ink = '#ff6a14'
            d.rounded_rectangle((140, 210, 340, 430), 60, ink)
            for x, y in ((140, 95), (192, 55), (244, 62), (296, 105)):
                d.rounded_rectangle((x, y, x + 42, 300), 21, ink)
            d.line((150, 330, 85, 235), ink, 46)
            d.ellipse((62, 212, 108, 258), ink)
        for q in range(0, w, 13):
            d.line((q, 0, q, h), '#0a0a0c', 3)
            d.line((0, q, w, q), '#0a0a0c', 3)
    return a.label(480, 480, draw)


def age(s):
    import wear as a
    from wear import step
    from type import write
    from stuff import linear
    a.basics(s)
    x, y, z = s.P[:, 0], s.P[:, 1], s.P[:, 2]
    metal = s.of('post') + s.of('high') + s.of('arm')
    galvanized(s, metal, 2, (0.40, 0.42, 0.43), 0.44)
    galvanized(s, s.of('band') + s.of('wire'), 9, (0.34, 0.35, 0.36), 0.35)
    a.enamel(s, s.of('case'), 3, 0.34)
    a.plastic(s, s.of('visor'), 6, 0.6)
    s.lay(s.of('visor') + s.of('black'), '#0b0c0d', 0.55, 0.0)
    s.lay(s.of('button'), '#c9ccd0', 0.3, 0.8)
    s.lay(s.of('sign'), '#eceee8', 0.35, 0.0)
    s.lay(s.of('walk') + s.of('halt'), '#08090b', 0.12, 0.0)
    glow = np.zeros((len(s.P), 3), np.float32)
    # every eye is a honeycomb of small lamps, and one of three burns
    u, v = np.where(np.abs(x) < 0.7, z, x) / 0.0125, y / 0.0108
    u = u + 0.5 * (np.round(v) % 2)
    dot = step(0.46, 0.26, np.hypot(u - np.round(u), v - np.round(v)))
    for name, dark, on in (('r', '#2c0806', '#ff2712'), ('y', '#2a1c05', '#ffb41a'), ('g', '#052019', '#2dffc0')):
        off, lit = s.of(f'lens{name}') * (1 - s.of(f'lens{name}on')), s.of(f'lens{name}on')
        s.lay(off + lit, dark, 0.1, 0.0)
        s.lay((off + lit) * dot, (0.10, 0.10, 0.09), 0.1)
        s.lay(lit * (0.5 + 0.5 * dot), on, 0.1)
        glow += (lit * (0.45 + 0.55 * dot))[:, None] * np.array(linear(on[1:]), np.float32)
    # the two pictures, on each face of their boxes
    for what in ('walk', 'halt'):
        pic = drawn(a, what)
        ink = s.of(what)
        for turn in (0, 180, 90):
            t = np.radians(turn)
            n = np.array([np.sin(t), 0, np.cos(t)])
            right = (np.cos(t), 0, -np.sin(t))
            where = n * 0.146 + (-0.40, 2.70, 0) if turn != 90 else np.array((0.18 + 0.146, 2.70, 0))
            s.glow = None
            s.stamp(pic, where, right, (0, 1, 0), 0.34, depth=0.004, rough=0.12, wear=ink, glow=0.8)
            if s.glow is not None:
                glow += s.glow
    s.stamp(a.label(270, 360, lambda d, w, h: (write(d, 'PUSH', w / 2, 20, 80, '#141414', 'overpass', 800, middle=True), write(d, 'BUTTON', w / 2, 100, 66, '#141414', 'overpass', 800, middle=True), write(d, 'WAIT FOR', w / 2, 190, 54, '#141414', 'overpass', 800, middle=True), write(d, 'WALK SIGNAL', w / 2, 260, 40, '#141414', 'overpass', 800, middle=True))), (0, 1.255, at(1.08) * np.cos(np.pi / 8) + 0.009), (1, 0, 0), (0, 1, 0), 0.085, depth=0.004, rough=0.4)
    torn = step(0.28, 0.42, s.noise(0.014, 117))
    post = s.of('post')
    for text, g, ink, yy, turn, wide in (('HELLO', '#c3161c', '#f4f4ee', 1.46, 30, 0.10), ('NYC', '#101010', '#f2e03a', 1.72, -50, 0.08), ('VOTE', '#1d5fa8', '#f4f4ee', 1.30, -110, 0.09), ('GOOD DOG', '#f4f4ee', '#101010', 1.62, 100, 0.10), ('BKLYN', '#f2e03a', '#101010', 0.86, 60, 0.09)):
        around(s, a.label(420, 170, lambda d, w, h: write(d, text, w / 2, 24, 100, ink, 'anton', 400, middle=True), g, 14), yy, turn, at(yy) * 0.93, wide, torn * post)
    paper = step(0.73, 0.78, s.noise(0.03, 51) + 0.1 * s.noise(0.006, 52)) * step(0.9, 1.0, y) * step(1.9, 1.8, y) * post
    s.lay(paper * 0.4, '#b9b3a2', 0.85, 0.0)
    clean = np.clip(s.of('lensr') + s.of('lensy') + s.of('lensg') + s.of('walk') + s.of('halt') + s.of('sign'), 0, 1)
    hole = a.chips(s, s.of('case'), seed=411, much=0.4, size=0.014, thick=0.0002, bare=np.array([0.10, 0.09, 0.08], np.float32))
    a.chips(s, metal, seed=413, much=0.2, size=0.012, thick=0.0002, bare=np.array([0.16, 0.13, 0.11], np.float32))
    rot = step(0.66, 0.76, step(0.7, 0.05, y) * 0.5 + s.noise(0.03, 313) * 0.6) * step(0.8, 0.1, y) * (post + s.of('steel'))
    a.rust(s, rot, 414)
    a.scratches(s, post * (y < 1.4), 120, seed=415, long=0.06)
    a.bleed(s, rot + 0.35 * hole, 0.14, 0.6)
    a.grime(s, 0.5 * (1 - clean))
    s.lay(step(0.5, 0.0, y) * s.noise(0.012, 418) * 0.7, (0.035, 0.030, 0.025), 0.85, 0.0)
    a.dust(s, 0.5 * (1 - clean))
    s.glow = glow
