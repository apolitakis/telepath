"""The post that says where the skywalk's arms lead. 1.3 x 3.05 x 1.3 m. See skywalk.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, move, rot_x, rot_y, rot_z

EYES = [((-1.9, 1.7, -3.2), (0, 1.75, 0), 50), ((0.5, 1.75, -1.5), (0, 2.05, 0), 50), ((-0.4, 1.6, -1.0), (0, 1.35, 0), 46)]
INK, NIGHT, AMBER = '#f0ece0', '#1c2228', '#ffcf80'
# In the map: north is -z. Where each arm points, in degrees from -z toward -x.
ARMS = [('駅前広場 · モール', 'Station Square & Mall', '120 m', -118, AMBER), ('登記所', 'The Registry', '30 m', 62, INK), ('屋台 · 麺', 'Market & Noodles', '40 m', -52, INK), ('駐車場', 'Parking', '60 m', 128, INK), ('昨日', 'Yesterday', '1 日', 8, '#ff9a8a')]


def plan(d, w, h):
    """The ring over the crossing from above."""
    from type import write
    d.rectangle((0, 0, w, h), '#e8e2d0'); d.rectangle((0, 0, w, h * 0.13), '#1d4f6a')
    write(d, '歩道橋 案内', w * 0.05, h * 0.022, int(h * 0.060), '#ffffff', weight=800); write(d, 'Skywalk', w * 0.62, h * 0.035, int(h * 0.045), '#ffffff', weight=700)
    for x0, y0, x1, y1, tone, jp, en in ((0.05, 0.17, 0.37, 0.41, '#d8b0b8', '登記所', 'Registry'), (0.63, 0.17, 0.95, 0.41, '#e8c890', '市場', 'Market'), (0.05, 0.63, 0.37, 0.87, '#b8c8d0', '駐車場', 'Parking'), (0.63, 0.63, 0.95, 0.87, '#b8d0a8', 'モール', 'Mall')):
        d.rectangle((w * x0, h * y0, w * x1, h * y1), tone); write(d, jp, w * (x0 + x1) / 2, h * (y0 + 0.055), int(h * 0.055), '#16171a', weight=700, middle=True); write(d, en, w * (x0 + x1) / 2, h * (y0 + 0.135), int(h * 0.038), '#16171a', weight=600, middle=True)
    d.rectangle((w * 0.42, h * 0.15, w * 0.58, h * 0.89), '#8a8c90'); d.rectangle((w * 0.03, h * 0.46, w * 0.97, h * 0.58), '#8a8c90')
    d.line([(w * 0.38, h * 0.43), (w * 0.62, h * 0.43), (w * 0.62, h * 0.61), (w * 0.38, h * 0.61), (w * 0.38, h * 0.43)], '#c8281c', 16, joint='curve')
    for a in (((0.38, 0.43), (0.33, 0.38)), ((0.62, 0.43), (0.67, 0.38)), ((0.38, 0.61), (0.33, 0.66)), ((0.62, 0.61), (0.67, 0.66))):
        d.line([(w * x, h * y) for x, y in a], '#c8281c', 16)
    d.ellipse((w * 0.50 - 15, h * 0.43 - 15, w * 0.50 + 15, h * 0.43 + 15), '#ffffff', outline='#c8281c', width=7)
    write(d, '現在地 多分', w / 2, h * 0.905, int(h * 0.042), '#c8281c', weight=800, middle=True); write(d, 'You are here, probably', w / 2, h * 0.952, int(h * 0.030), '#c8281c', weight=600, middle=True)


def fill(me, w):
    w.lathe('inox', [(0.17, 0), (0.17, 0.014), (0.07, 0.022), (0.05, 0.05), (0.05, 2.70), (0, 2.70)], 40, crease=40)
    for k in range(4):
        q = k * np.pi / 2 + 0.78
        with w.push(move(0.13 * np.cos(q), 0.015, 0.13 * np.sin(q))):
            w.lathe('bright', [(0.014, 0), (0.014, 0.012), (0, 0.013)], 6, crease=20)
    # a lit box on top, read from all sides
    w.box('black', -0.17, 2.70, -0.17, 0.17, 2.725, 0.17, 0.004); w.box('black', -0.17, 3.02, -0.17, 0.17, 3.045, 0.17, 0.004)
    for f, (x, z) in {'-z': (0, -0.160), '+z': (0, 0.160), '-x': (-0.160, 0), '+x': (0.160, 0)}.items():
        me.sign(w, (x, 2.872, z), 0.32, 0.295, words('#1d4f6a', [('歩道橋', 0.12, 0.34, '#ffffff', 800), ('Skywalk', 0.52, 0.20, '#ffffff', 700), ('↑ ↓', 0.74, 0.20, AMBER, 700)]), face=f, glow=0.6, mat='plate#1d4f6a', rough=0.15)
    me.lamps.append(np.array([0, 2.87, 0]))
    for k, (jp, en, far, a, tone) in enumerate(ARMS):
        y = 2.52 - k * 0.165
        with w.push(move(0, y, 0) @ rot_y(a + 90)):
            # an arm along +x with a point at its end
            w.lathe('black', [(0.058, -0.075), (0.058, 0.075), (0.050, 0.076), (0.050, -0.076), (0.058, -0.075)], 30, crease=40)
            out = [(0.05, -0.070), (0.64, -0.070), (0.71, 0.0), (0.64, 0.070), (0.05, 0.070)]
            w.extrude('lacquer' + NIGHT, out, -0.011, 0.011, 0.003)
            for f, x in (('+z', 0.345), ('-z', 0.345)):
                me.sign(w, (x, 0, 0.0112 if f == '+z' else -0.0112), 0.57, 0.120, words(NIGHT, [(jp, 0.08, 0.50, tone, 800, 0.03), (en, 0.64, 0.27, tone, 600, 0.03), (far, 0.20, 0.36, tone, 700, 0.77)]), face=f, mat='plate' + NIGHT, rough=0.3)
    # the map, slanted toward whoever reads
    with w.push(move(0, 1.30, -0.145) @ rot_x(14)):
        w.box('black', -0.245, -0.315, -0.012, 0.245, 0.315, 0.012, 0.004); me.sign(w, (0, 0, -0.012), 0.47, 0.61, plan, face='-z', rough=0.5, mat='plate#e8e2d0', thick=0.002)
        for x in (-0.225, 0.225):
            for y in (-0.295, 0.295):
                ball(w, 'bright', 0.007, (x, y, -0.015), 10, (1, 1, 0.5))
    for y, z in ((1.12, -0.175), (1.46, -0.095)):
        w.box('black', -0.05, y, z, 0.05, y + 0.03, -0.03, 0.003)
    # what others have left on it
    for k, (t, g, i) in enumerate((('猫?', '#f2d84a', '#16171a'), ('B面', '#1c5aa8', '#ffffff'), ('もぐら', '#e86a88', '#ffffff'), ('WHO?', '#16171a', '#e8e2d0'))):
        with w.push(rot_y((20, -35, 160, 100)[k]) @ move(0, 0.88 + 0.07 * k, -0.0505) @ rot_z((6, -9, 4, -5)[k])):
            me.sign(w, (0, 0, 0), 0.062, 0.042, words(g, [(t, 0.2, 0.6, i, 800)]), face='-z', mat='plate' + g, thick=0.0006)


D = Court(fill, 524)
build, age = D.build, D.age
