"""An air bus, lit from inside, with benches along its walls. 2.50 x 3.05 x 10.6 m. Front toward +z, y = 0 is the ground when it stands on its legs. See tram.md."""
import numpy as np
import car as c
import flyer as f
from car import curve
from flyer import Flyer, band
from kit import ball, bend, move, rot_x, rot_y, rot_z, rounded

EYES = [((8.6, 2.6, 10.6), (0.0, 1.35, 0.1), 42), ((-8.6, 3.2, -10.6), (0.0, 1.35, -0.1), 42), ((5.6, -3.6, 8.0), (0.0, 1.0, 0.0), 42), ((3.9, 2.0, 1.5), (0.0, 1.65, -0.9), 40)]
BEVEL, NEAR, GLOW, FAR, OFF = 0.004, 0.06, 3.0, 0.08, 0.02
SCALE = f.SCALE | {'poster': 1.0, 'case': 0.5}
K = Flyer(
    ends=(-5.24, 5.24), axles=(4.22, -4.20), r=0.440, arch=0.650, nose=0.070, fan=0.500, lie=0.640, off=0.200, tilt=6, sag=0.03, well=0.90,
    half=curve([(-5.24, 1.060), (-5.12, 1.150), (-4.8, 1.215), (-3.0, 1.240), (3.0, 1.240), (4.8, 1.210), (5.12, 1.130), (5.24, 1.030)]),
    top=curve([(-5.24, 1.190), (-5.05, 1.265), (5.0, 1.265), (5.24, 1.170)]),
    low=curve([(-5.24, 0.480), (-4.7, 0.380), (-4.0, 0.360), (4.0, 0.360), (4.7, 0.390), (5.24, 0.500)]),
    crease=curve([(-5.24, 1.110), (5.24, 1.110)]),
    lean=0.016, roll=0.022, crown=0.010, fine=(1100, 40),
    belt=1.255, roof=2.700, bulge=0.150,
    front=curve([(0, 5.160), (0.5, 5.060), (1, 4.720)]), rear=curve([(0, -5.120), (0.5, -5.060), (1, -4.880)]), wide=curve([(0, 1.215), (0.5, 1.190), (1, 1.080)]),
    square=(13.0, 15.0), bow=(0.090, 0.040),
    sides=[([(a, 1.370), (b, 1.370), (b, 2.330), (a, 2.330)], 0.070) for a, b in ((4.640, 3.860), (3.740, 2.070), (1.950, 0.280), (0.160, -1.510), (-1.630, -3.300), (-3.420, -4.740))],
    shield=([(-1.040, 1.380), (1.040, 1.380), (0.960, 2.300), (-0.960, 2.300)], 0.120),
    hatch=([(-0.800, 1.500), (0.800, 1.500), (0.760, 2.250), (-0.760, 2.250)], 0.100),
    legs=((0.70, 2.10), (0.70, -2.20)))
FLOOR = 0.64


def build(w, glass=None):
    K.body(w, glass, FLOOR, back=-4.95, fore=4.98)
    for x, z in K.legs:
        for s in (-1, 1):
            w.box('dark', s * x - 0.11, 0.175, z - 0.17, s * x + 0.11, 0.42, z + 0.17, 0.016)
            w.box('amber', s * x - 0.112, 0.215, z - 0.06, s * x + 0.112, 0.240, z + 0.06, 0.003)
    # ---- the face: four lamps in two frames, a bumper, a lit sign over the glass
    for s in (-1, 1):
        band(w, K, 'chrome', 0.755, 0.985, 1, 0.985, 0.006, 0.560, n=17)
        band(w, K, 'black', 0.768, 0.972, 1, 0.972, 0.009, 0.573, n=17)
        for x in (0.665, 0.860):
            f.eye(w, K, s * x, 0.870, 0.078, turn=5, sink=0.0)
        band(w, K, 'amber', 1.010, 1.060, 1, 0.980, 0.010, 0.660, n=13)
    band(w, K, 'chrome', 0.868, 0.880, 1, 0.545, 0.010)
    with w.push(move(0, 0.874, float(K.face(0, 0.874)) + 0.008)):  # a wheel with wings
        w.extrude('chrome', rounded(0.20, 0.20, 0.099, 10), -0.01, 0.010, 0.004)
        for s in (-1, 1):
            for k in range(3):
                w.beam('chrome', (s * 0.10, 0.045 - 0.045 * k, 0.004), (s * (0.36 - 0.06 * k), 0.060 - 0.045 * k, 0.0), 0.022, 0.012, 0.003)
    f.bumper(w, K, 1, 0.500, 0.660, 1.020, 'dark', out=0.085)
    f.bumper(w, K, -1, 0.500, 0.640, 1.030, 'dark', out=0.085)
    c.plate(w, 0.585, float(K.face(0, 0.58)) + 0.092, 1)
    c.plate(w, 0.575, float(K.face(0, 0.58, -1)) - 0.092, -1)
    for way, wide in ((1, 1.50), (-1, 1.10)):
        y = 2.440
        xs = np.linspace(-wide / 2, wide / 2, 21)
        v = np.array([[(x, y + b, float(K.end_z(x, y + b, way)) + way * o) for b, o in ((-0.115, -0.02), (-0.115, 0.022), (-0.105, 0.028), (0.105, 0.028), (0.115, 0.022), (0.115, -0.02))] for x in xs])
        keep = np.zeros((20, 5), bool)
        keep[:, 2] = True
        c.sheet(w, 'sign', v, lambda p, way=way: np.tile([0, 0.1, way], (len(p), 1)), {'sign': keep, 'black': ~keep})
        for i, s in ((0, -1), (-1, 1)):
            w.poly('black', [tuple(q) for q in v[i]], (s, 0, 0))
    # ---- the tail: lamps one over the other, a red line, a grille for the machine
    for s in (-1, 1):
        for i, m in enumerate(('amber', 'red', 'red')):
            y = 0.800 + 0.135 * i
            f.eye(w, K, s * 0.900, y, 0.052, -1, m, 4, sink=0.0)
        band(w, K, 'black', 0.735, 1.135, -1, 0.968, 0.002, 0.832, n=7)
    band(w, K, 'strip', 1.150, 1.164, -1, 0.980, 0.008)
    band(w, K, 'black', 0.740, 1.100, -1, 0.660, 0.003)
    for k in range(9):
        y = 0.765 + 0.037 * k
        w.tube('steel', [(x, y, float(K.face(x, y, -1)) - 0.010) for x in np.linspace(-0.64, 0.64, 21)], 0.006, 6)
    # ---- the flanks: a lit route sign on each side, lines, grips, mirrors, a row of small lamps
    for s in (-1, 1):
        y = 2.470
        zz = np.linspace(0.28, 1.95, 15)
        v = np.array([[(s * (float(K.side_x(z, y + b)) + o), y + b, z) for b, o in ((-0.085, -0.01), (-0.085, 0.018), (-0.078, 0.024), (0.078, 0.024), (0.085, 0.018), (0.085, -0.01))] for z in zz])
        keep = np.zeros((14, 5), bool)
        keep[:, 2] = True
        c.sheet(w, 'sign', v, lambda p, s=s: np.tile([s, 0.1, 0], (len(p), 1)), {'sign': keep, 'black': ~keep})
        for i, t in ((0, -1), (-1, 1)):
            w.poly('black', [tuple(q) for q in v[i]], (0, 0, t))
        f.line(w, K, s, 1.205, -5.0, 5.0, 0.010, n=120)
        for a, b in ((-2.85, 2.80),):
            f.line(w, K, s, 0.470, a, b, 0.020, 'rubber#131314', n=80)
        f.gutter(w, K, s, 2.615, -4.80, 4.60)
        for z in np.linspace(-4.7, 4.6, 8):
            x = float(K.side_x(z, 2.665))
            w.box('amber' if z > -4 else 'red', *sorted((s * (x - 0.01), s * (x + 0.020)))[:1], 2.645, z - 0.045, sorted((s * (x - 0.01), s * (x + 0.020)))[1], 2.680, z + 0.045, 0.005)
        for z in (3.46, 2.19):  # rails beside the doors
            x = float(K.flank(z, 1.0))
            w.tube('chrome', bend([(s * (x - 0.01), 0.72, z), (s * (x + 0.050), 0.72, z), (s * (x + 0.050), 1.17, z), (s * (x - 0.01), 1.17, z)], 0.03, 5), 0.012, 8)
        w.box('steel', *sorted((s * 1.10, s * 1.36))[:1], 0.385, 2.24, sorted((s * 1.10, s * 1.36))[1], 0.405, 3.42, 0.004)
        x = float(K.side_x(4.5, 1.9))
        w.tube('black', bend([(s * (x - 0.02), 2.42, 4.70), (s * (x + 0.20), 2.42, 4.98), (s * (x + 0.20), 2.12, 5.02)], 0.08, 6), 0.015, 10)
        with w.push(move(s * (x + 0.20), 1.93, 5.02) @ rot_y(180 + s * 10)):
            w.extrude('black', rounded(0.200, 0.420, 0.040, 6), -0.060, 0.012, 0.014)
            w.extrude('mirror', rounded(0.175, 0.390, 0.030, 6), 0.011, 0.0130, 0.0003)
    c.wipers(w, K, 1.300)
    # ---- the roof: two coolers, hatches, a rail of lamps
    y = K.roof + K.bulge
    for z in (2.9, -2.9):
        w.box('case', -0.68, y - 0.06, z - 0.72, 0.68, y + 0.135, z + 0.72, 0.035)
        for dz in (-0.34, 0.34):
            with w.push(move(0, y + 0.132, z + dz)):
                w.lathe('black', [(0.255, 0), (0.255, 0.006), (0, 0.006)], 40)
                w.lathe('steel', [(0.262, 0), (0.262, 0.014), (0.250, 0.014), (0.250, 0)], 40)
                for k in range(7):
                    with w.push(rot_y(360 / 7 * k) @ move(0, 0.008, 0) @ rot_x(16)):
                        w.box('dark', 0.05, -0.001, -0.035, 0.235, 0.002, 0.035, 0.001)
                for r in (0.08, 0.14, 0.20):
                    w.tube('steel', [(r * np.cos(t), 0.020, r * np.sin(t)) for t in np.linspace(0, 2 * np.pi, 33)[:-1]], 0.003, 5, closed=True)
    for z in (1.0, -1.0):
        w.box('case', -0.36, y - 0.03, z - 0.36, 0.36, y + 0.030, z + 0.36, 0.018)
    w.tube('black', [(0.3, y - 0.02, 4.2), (0.3, y + 0.65, 4.0)], 0.005, 6)
    for z, m in ((4.45, 'amber'), (-4.6, 'red')):
        with w.push(move(0, K.roof + K.bulge * 0.72, z)):
            w.lathe('black', [(0.060, -0.05), (0.060, 0.030), (0.050, 0.035)], 24)
            w.lathe(m, [(0.048, 0.030), (0.044, 0.085), (0.022, 0.110), (0, 0.112)], 24)
    # ---- inside: a driver behind a low wall, benches along the walls, poles, straps, lit ceilings, pictures that sell things
    c.dashboard(w, 1.06, 1.330, 4.72, 0.36, -0.56)
    c.cowl(w, K, 1.00, 1.320, 5.00)
    c.steering(w, -0.56, 1.330, 4.50, 0.235, 46)
    c.seat(w, -0.56, 3.90, FLOOR, wide=0.56, tall=0.66, lean=8)
    w.box('case', -1.16, FLOOR, 3.60, -0.16, 1.72, 3.64, 0.008)
    w.tube('chrome', bend([(-1.14, 1.74, 3.62), (-0.16, 1.74, 3.62), (-0.16, 0.66, 3.62)], 0.06, 5), 0.016, 10)
    for s in (-1, 1):
        for a, b in ((1.95, 0.28), (0.16, -1.51), (-1.63, -3.30), (-3.42, -4.74)):
            with w.push(move(s * 1.06, 0, (a + b) / 2) @ rot_y(-90 * s)):
                c.bench(w, 0.0, FLOOR, wide=abs(a - b) - 0.06, tall=0.44, lean=6)
        # posters over the windows, rails with straps, a line of light
        for a, b in ((3.70, 2.10), (0.16, -1.51), (-1.63, -3.30), (-3.42, -4.60)):
            x = float(K.side_x((a + b) / 2, 2.50)) - 0.050
            q = [(s * x, 2.385, a), (s * x, 2.385, b), (s * (x - 0.055), 2.610, b), (s * (x - 0.055), 2.610, a)]
            w.quad('poster', *(q[::-1] if s < 0 else q))
        w.box('room', s * 0.52 - 0.055, K.roof + 0.052, -4.40, s * 0.52 + 0.055, K.roof + 0.070, 3.30, 0.005)
        w.tube('chrome', [(s * 0.52, 2.46, 3.40), (s * 0.52, 2.46, -4.55)], 0.015, 8)
        for z in np.arange(-4.3, 3.2, 0.42):
            w.tube('strap', [(s * 0.52, 2.45, z), (s * 0.52, 2.26, z)], 0.008, 5)
            w.tube('strap', [(s * 0.52, 2.20 + 0.055 * np.cos(t), z + 0.055 * np.sin(t)) for t in np.linspace(0, 2 * np.pi, 17)[:-1]], 0.008, 6, closed=True)
        for z in (2.02, 0.22, -1.57, -3.36):
            w.tube('chrome', [(s * 0.62, FLOOR, z), (s * 0.62, 2.72, z)], 0.017, 10)
    for z in np.arange(-4.4, 3.4, 0.45):
        w.box('steel', -0.30, FLOOR, z - 0.006, 0.30, FLOOR + 0.004, z + 0.006, 0.001)
    w.box('case', -0.50, FLOOR, -4.93, 0.50, 1.20, -4.80, 0.01)


def panes(w):
    from kit import Kit
    build(Kit(), w)


def age(s, *_):
    import wear as a
    from wear import step
    from type import write
    x, y, z = s.P.T
    flank = np.abs(s.G[:, 0]) > 0.6
    door = flank * (y > 0.46) * (y < 2.38)
    gaps = [(z - 3.560, door), (z - 2.785, door * (y < 1.37)), (z - 2.010, door), (y - 0.480, flank * (z < 3.56) * (z > 2.01)), (y - 0.520, flank * (np.abs(z) < 1.9)), (np.abs(z) - 1.0, flank * (y > 0.52) * (y < 1.15)),
            (y - 1.140, (s.G[:, 2] < -0.5) * (np.abs(x) < 0.70)), (np.abs(x) - 0.700, (s.G[:, 2] < -0.5) * (y < 1.140) * (y > 0.68)), (y - 1.130, (s.G[:, 2] > 0.5) * (np.abs(x) < 0.54))]
    shell = f.paint(s, K, gaps, seats=(0.020, 0.075, 0.060), lining=(0.34, 0.34, 0.30), seed=510, rough=0.18)
    cream = shell * step(1.214, 1.218, y)
    s.lay(cream, (0.44, 0.42, 0.37), 0.20)
    s.lay(shell * step(0.018, 0.015, np.abs(y - 0.985)) * flank, (0.44, 0.42, 0.37), 0.2)
    s.lay(shell * step(0.008, 0.005, np.abs(y - 0.945)) * flank, (0.44, 0.42, 0.37), 0.2)
    c.lamps(s)
    s.lay(s.of('case'), np.array([0.30, 0.30, 0.28]) * (0.85 + 0.3 * s.noise(0.2, 511))[:, None], 0.45)
    s.lay(s.of('strap'), (0.55, 0.53, 0.48), 0.45)
    f.shine(s, {'room': 1.1}, K)
    sign, poster = s.of('sign'), s.of('poster')
    s.lay(sign, (0.02, 0.018, 0.014), 0.2)
    def board(text, far):
        def draw(d, w, h):
            d.rectangle((0, 0, w, h), '#0a0805')
            write(d, '88', 30, h * 0.06, int(h * 0.80), '#ffb030', 'bebas-neue', 400)
            write(d, text, h * 1.15, h * 0.16, int(h * 0.58), '#ffb030', weight=700)
            if far:
                write(d, far, w - 40, h * 0.34, int(h * 0.30), '#ffb030', weight=600, right=True)
        return draw
    if sign.any():
        s.stamp(a.label(1100, 168, board('環状・空の橋', '')), (0, 2.440, float(K.end_z(0, 2.44, 1)) + 0.028), (1, 0, 0), (0, 1, 0), 1.46, depth=0.14, rough=0.2, glow=0.95, wear=sign)
        s.stamp(a.label(800, 160, board('空の橋', '')), (0, 2.440, float(K.end_z(0, 2.44, -1)) - 0.028), (-1, 0, 0), (0, 1, 0), 1.06, depth=0.10, rough=0.2, glow=0.95, wear=sign)
        for sx in (-1, 1):
            s.stamp(a.label(1500, 140, board('新月駅・月見坂・空の橋', '')), (sx * 1.18, 2.470, 1.115), (0, 0, -sx), (0, 1, 0), 1.64, depth=0.08, rough=0.2, glow=0.95, wear=sign)
    ads = (('#2a0d3a', '#ff6ad0', '夢は録画できます', '月額 980'), ('#06302c', '#6affd0', '頭の中、片付けます', '記憶整理センター'), ('#3a1206', '#ffc24a', '熱々 うどん', '空の橋 改札前'), ('#08183a', '#8ad0ff', '眠れない人へ', '静かな部屋 一泊 2400'))
    for sx in (-1, 1):
        for i, (lo, hi) in enumerate(((2.10, 3.70), (-1.51, 0.16), (-3.30, -1.63), (-4.60, -3.42))):
            back, ink, big, small = ads[(i + (sx > 0) * 2) % 4]
            def draw(d, w, h, back=back, ink=ink, big=big, small=small):
                d.rectangle((0, 0, w, h), back)
                d.ellipse((w * 0.80, -h * 0.3, w * 1.06, h * 1.3), ink)
                write(d, big, 30, h * 0.10, int(h * 0.46), '#ffffff', weight=800)
                write(d, small, 34, h * 0.66, int(h * 0.20), ink, weight=700)
            s.stamp(a.label(1200, 168, draw), (sx * (float(K.side_x((lo + hi) / 2, 2.50)) - 0.078), 2.497, (lo + hi) / 2), (0, 0, sx), (-sx * 0.23, 0.97, 0), hi - lo, depth=0.10, rough=0.3, glow=0.5, wear=poster)
    for sx in (-1, 1):
        f.letters(s, '市営エアバス', (sx * 1.24, 0.760, -0.10), (0, 0, -sx), (0, 1, 0), 1.60, '#e6e0d0', 'm-plus-rounded-1c', wear=shell, weight=800, size=220)
        f.letters(s, '88-214', (sx * 1.24, 0.800, -2.35), (0, 0, -sx), (0, 1, 0), 0.62, '#e6e0d0', wear=shell)
        f.letters(s, '入口', (sx * 1.24, 0.880, 3.12), (0, 0, -sx), (0, 1, 0), 0.24, '#e6e0d0', wear=shell, weight=700)
    f.letters(s, '88', (0, K.roof + K.bulge, 0.0), (1, 0, 0), (0, 0, 1), 1.15, '#b03020', 'bebas-neue', wear=shell, depth=0.14, size=300, weight=400)
    c.number(s, 0.585, float(K.face(0, 0.58)) + 0.094, 1, '新月 200', 'か 88-14')
    c.number(s, 0.575, float(K.face(0, 0.58, -1)) - 0.094, -1, '新月 200', 'か 88-14')
    f.under_number(s, K, 'か 88-14', 0.0, 1.1)
    c.dials(s, -0.56, 1.330 - 0.055 + 0.016, 4.72 - 0.0255)
    f.worn(s, K, shell, 0.16, 0.55, 0.24, 510)
