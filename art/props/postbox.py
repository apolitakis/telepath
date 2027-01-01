"""A post box on one leg, two mouths, emptied three times a day by somebody. 0.47 x 1.38 x 0.44 m. Front toward +z. See postbox.md."""
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rounded

EYES = [((0.95, 1.45, 1.75), (0, 0.85, 0), 40), ((0.18, 1.35, 0.85), (0.02, 1.08, 0.15), 40)]
BEVEL = 0.002
NEAR = 0.05
FAR = 0.3
SCALE = {'paint': 1.0, 'sheet': 2.0, 'steel': 0.9, 'black': 0.5, 'dark': 0.3, 'plinth': 0.5, 'card': 1.6, 'rubber': 0.6}
R = 'paint#8f1a14'


def build(w):
    w.box('plinth#77776f', -0.20, 0, -0.18, 0.20, 0.045, 0.18, 0.010)
    w.box(R, -0.075, 0.045, -0.075, 0.075, 0.560, 0.075, 0.012)
    w.box(R, -0.130, 0.045, -0.130, 0.130, 0.058, 0.130, 0.004)
    for x in (-0.108, 0.108):
        for z in (-0.108, 0.108):
            with w.push(move(x, 0.058, z) @ rot_x(-90)):
                w.extrude('steel', circle(0.012, 6), 0, 0.009)
                w.extrude('steel', circle(0.006, 12), 0.009, 0.016)
    # the box: round corners seen from above, a hood that hangs over the mouths
    with w.push(rot_x(-90)):
        w.extrude(R, rounded(0.455, 0.400, 0.045, 8), 0.555, 1.300, 0.008)
        w.extrude(R, rounded(0.475, 0.440, 0.050, 8, 0, -0.010), 1.296, 1.330, 0.008)
        w.extrude(R, rounded(0.430, 0.390, 0.050, 8, 0, -0.005), 1.328, 1.350, 0.010)
    F = 0.200
    # mouths: lips of steel, a flap behind, the dark
    for x, wide, h in ((-0.108, 0.170, 0.028), (0.108, 0.170, 0.055)):
        y = 1.195
        w.extrude('dark', rounded(wide, h, 0.006, 4, x, y), F - 0.01, F + 0.0008)
        o, i = rounded(wide + 0.024, h + 0.024, 0.010, 5, x, y), rounded(wide, h, 0.006, 5, x, y)
        k = len(o)
        for a in range(k):
            b = (a + 1) % k
            w.quad('steel', (*o[a], F + 0.006), (*o[b], F + 0.006), (*i[b], F + 0.006), (*i[a], F + 0.006))
            w.quad('steel', (*o[b], F + 0.006), (*o[a], F + 0.006), (*o[a], F - 0.002), (*o[b], F - 0.002))
            w.quad('steel', (*i[a], F + 0.006), (*i[b], F + 0.006), (*i[b], F - 0.002), (*i[a], F - 0.002))
        with w.push(move(x, y + h / 2, F + 0.002) @ rot_x(-28)):
            w.box('steel', -wide / 2 + 0.004, -h + 0.002, -0.0012, wide / 2 - 0.004, 0, 0.0, 0.0)
    # a letter that didn't go all the way in
    with w.push(move(-0.120, 1.193, F - 0.05) @ rot_y(6) @ rot_x(-5)):
        w.box('sheet#efe7d2', -0.058, -0.001, 0.0, 0.050, 0.0006, 0.118)
    # the door, its hinges, lock and a plate that says when
    w.extrude(R, rounded(0.395, 0.500, 0.018, 6, 0, 0.855), F - 0.02, F + 0.007, 0.0025)
    for y in (0.68, 1.03):
        w.tube('steel', [(-0.203, y - 0.032, F + 0.004), (-0.203, y + 0.032, F + 0.004)], 0.0075, 14)
    with w.push(move(0.165, 0.86, F + 0.007)):
        w.extrude('steel', circle(0.016, 26), 0, 0.004)
        w.extrude('steel', circle(0.010, 20), 0.004, 0.008)
        w.box('dark', -0.0012, -0.005, 0.008, 0.0012, 0.005, 0.0083)
    w.box('steel', -0.110, 0.700, F + 0.006, 0.110, 0.990, F + 0.0095, 0.001)
    w.box('sheet#f2f0e6', -0.103, 0.707, F + 0.0094, 0.103, 0.983, F + 0.0102)
    for x in (-0.1065, 0.1065):
        for y in (0.7035, 0.9865):
            w.extrude('steel', circle(0.0032, 12, x, y), F + 0.0095, F + 0.011)
    # somebody's glove, put where its owner will see it
    with w.push(move(0.05, 1.350, 0.02) @ rot_y(24)):
        t = np.linspace(0, 1, 14)
        palm = [(-0.040, -0.060), (0.036, -0.060), (0.040, -0.010), (0.062, 0.020), (0.072, 0.052), (0.060, 0.060), (0.040, 0.030), (0.042, 0.095), (0.030, 0.102), (0.024, 0.050), (0.018, 0.118), (0.004, 0.120), (0.002, 0.052), (-0.006, 0.112), (-0.020, 0.110), (-0.018, 0.048), (-0.030, 0.088), (-0.043, 0.082), (-0.042, 0.020)]
        with w.push(rot_x(-90)):
            w.extrude('rubber#3a3f52', np.array(palm), 0.0, 0.013, 0.005)
            w.extrude('rubber#2a2e3c', rounded(0.084, 0.022, 0.004, 3, -0.002, -0.066), 0.0, 0.016, 0.004)
        del t
    w.tube('steel', bend([(0.232, 0.70, -0.06), (0.262, 0.70, -0.06), (0.262, 0.84, -0.06), (0.232, 0.84, -0.06)], 0.02, 5), 0.006, 12)


def age(s):
    import wear as a
    from wear import step
    from type import write
    p = a.basics(s, 0.26)
    x, y, z = s.P.T
    a.enamel(s, p, 2, 0.24)
    s.lay(s.of('dark'), (0.006, 0.006, 0.007), 0.9)
    s.lay(s.of('plinth'), np.array([0.19, 0.19, 0.18]) * (0.6 + 0.8 * s.noise(0.004, 4, 3))[:, None], 0.9)
    s.lay(s.of('sheet'), a.tints(s), 0.7)
    wool = s.of('rubber')
    s.high += wool * 0.0009 * np.sin(x * 1500) * np.sin(z * 1200)
    s.rough = np.where(wool > 0, 0.95, s.rough)
    F = 0.200
    s.stamp(a.label(700, 150, lambda d, w, h: write(d, '郵  便', w / 2, 2, 120, '#ece6d6', 'dela-gothic-one', 400, middle=True)), (0, 1.2585, F), (1, 0, 0), (0, 1, 0), 0.20, depth=0.01, rough=0.3, wear=step(0.20, 0.36, s.noise(0.01, 31)))
    for t, e, at in (('手紙・はがき', 'LETTERS', -0.108), ('大きな気持ち', 'LARGE FEELINGS', 0.108)):
        s.stamp(a.label(520, 130, lambda d, w, h: (write(d, t, w / 2, 2, 66, '#ece6d6', weight=800, middle=True), write(d, e, w / 2, 78, 44, '#ece6d6', 'bebas-neue', 400, middle=True))), (at, 1.135, F), (1, 0, 0), (0, 1, 0), 0.160, depth=0.008, rough=0.3, wear=step(0.20, 0.36, s.noise(0.008, 32)))
    def when(d, w, h):
        d.rectangle((0, 0, w, h), '#f2f0e6')
        d.rectangle((0, 0, w, 130), '#a81a14')
        write(d, '取集時刻', w / 2, 14, 90, '#ffffff', weight=800, middle=True)
        write(d, 'COLLECTION', w / 2, 142, 54, '#a81a14', 'bebas-neue', 400, middle=True)
        rows = (('平日', '8:10', '13:40', '18:20'), ('土曜', '9:30', '15:00', ''), ('昨日', '', '', '25:00'))
        for k, r in enumerate(rows):
            yy = 225 + k * 150
            d.line((40, yy - 10, w - 41, yy - 10), '#22282a', 4)
            write(d, r[0], 110, yy + 26, 66, '#22282a', weight=800, middle=True)
            for c, q in enumerate(r[1:]):
                write(d, q or '—', 300 + c * 190, yy + 18, 92, '#22282a' if k < 2 else '#a81a14', 'bebas-neue', 400, middle=True)
        d.line((40, 665, w - 41, 665), '#22282a', 4)
        for k, q in enumerate(('宛名のない手紙は、', 'いちばん近い人に届きます。', '東港郵便局  471-0100')):
            write(d, q, w / 2, 700 + k * 78, 52, '#22282a', weight=700, middle=True)
    s.stamp(a.label(820, 1098, when), (0, 0.845, F + 0.0102), (1, 0, 0), (0, 1, 0), 0.206, depth=0.003, rough=0.35)
    s.stamp(a.label(420, 160, lambda d, w, h: write(d, 'モグラ通信', w / 2, 30, 74, '#f2f2ea', 'reggae-one', 400, middle=True), '#7a1f5c', 12), (0.2275, 0.98, 0.03), (0.05, 0.14, -0.99), (0, 0.99, 0.14), 0.11, depth=0.004, rough=0.5, wear=step(0.25, 0.38, s.noise(0.012, 33)))
    # the door counts as all edge, and it isn't
    s.edge[(z > F + 0.004) & (s.G[:, 2] > 0.9)] *= 0.1
    hole = a.chips(s, p, seed=601, much=0.5, size=0.012, thick=0.0003)
    a.scratches(s, p, 160, seed=602, long=0.10)
    # hands polish the lips
    a.scratches(s, s.of('steel'), 120, seed=603, long=0.03)
    a.sun(s, 0.15)
    a.bleed(s, hole, 0.07, 0.5)
    a.bleed(s, s.of('steel') * (y > 1.0), 0.10, 0.25)
    a.rust(s, p * step(0.16, 0.05, y) * step(0.42, 0.6, s.noise(0.02, 604)), 605)
    a.grime(s, 0.8)
    s.lay(step(0.34, 0.03, y) * s.noise(0.012, 606) * 0.7, (0.040, 0.036, 0.030), 0.88)
    a.dust(s, 0.5)
