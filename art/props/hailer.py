"""A tall air cab with a lit box on its roof. 1.70 x 1.72 x 4.50 m. Front toward +z, y = 0 is the ground when it stands on its legs. See hailer.md."""
import numpy as np
import car as c
import flyer as f
from car import curve
from flyer import Flyer, band
from kit import ball, bend, move, rot_x, rot_y, rot_z, rounded

EYES = [((3.9, 1.7, 5.0), (0.0, 0.75, 0.1), 42), ((-3.9, 2.0, -5.0), (0.0, 0.75, -0.1), 42), ((3.0, -2.4, 4.2), (0.0, 0.4, 0.0), 42), ((1.9, 1.6, 1.3), (-0.1, 1.05, -0.3), 32)]
BEVEL, NEAR, GLOW, FAR, OFF = 0.004, 0.06, 3.0, 0.09, 0.02
SCALE = f.SCALE
K = Flyer(
    ends=(-2.22, 2.25), axles=(1.44, -1.34), nose=0.060, lean=0.034, roll=0.045,
    half=curve([(-2.22, 0.700), (-2.12, 0.770), (-1.8, 0.820), (-0.8, 0.838), (0.8, 0.838), (1.6, 0.815), (2.0, 0.760), (2.15, 0.690), (2.25, 0.610)]),
    top=curve([(-2.22, 0.860), (-2.12, 0.930), (-1.9, 0.985), (-1.2, 1.010), (0.7, 1.000), (1.1, 0.975), (1.7, 0.910), (2.05, 0.840), (2.25, 0.750)]),
    low=curve([(-2.22, 0.350), (-2.0, 0.250), (-1.6, 0.205), (1.7, 0.200), (2.05, 0.230), (2.25, 0.310)]),
    crease=curve([(-2.22, 0.680), (2.25, 0.680)]),
    belt=0.985, roof=1.620, bulge=0.060,
    front=curve([(0, 0.96), (0.5, 0.76), (1, 0.46)]), rear=curve([(0, -1.86), (0.5, -1.74), (1, -1.48)]), wide=curve([(0, 0.775), (0.5, 0.740), (1, 0.660)]),
    square=(6.5, 6.5), bow=(0.065, 0.040),
    sides=[([(0.74, 1.050), (-0.080, 1.050), (-0.080, 1.565), (0.470, 1.565)], 0.040), ([(-0.170, 1.050), (-1.130, 1.050), (-1.130, 1.565), (-0.170, 1.565)], 0.040), ([(-1.220, 1.055), (-1.560, 1.055), (-1.440, 1.535), (-1.220, 1.560)], 0.030)],
    shield=([(-0.660, 1.045), (0.660, 1.045), (0.575, 1.570), (-0.575, 1.570)], 0.060),
    hatch=([(-0.600, 1.090), (0.600, 1.090), (0.530, 1.530), (-0.530, 1.530)], 0.070))


def build(w, glass=None):
    K.body(w, glass, 0.28, back=-1.60)
    # an upright grille like a radiator, a lamp on each side with a small one under it
    band(w, K, 'black', 0.470, 0.700, 1, 0.250, 0.006)
    for x in np.linspace(-0.235, 0.235, 15):
        w.box('chrome', x - 0.0035, 0.474, float(K.face(x, 0.58)) - 0.01, x + 0.0035, 0.696, float(K.face(x, 0.58)) + 0.018, 0.0015)
    for y in (0.466, 0.700):
        band(w, K, 'chrome', y, y + 0.014, 1, 0.262, 0.020)
    for s in (-1, 1):
        f.eye(w, K, s * 0.430, 0.600, 0.086, turn=12, sink=0.0)
        f.eye(w, K, s * 0.430, 0.465, 0.036, mat='amber', turn=12)
        band(w, K, 'chrome', 0.474, 0.700, 1, 0.266, 0.021, 0.252)
    f.bumper(w, K, 1, 0.312, 0.402, 0.640)
    f.bumper(w, K, -1, 0.350, 0.440, 0.720)
    # tail: tall lamps at the corners, a lid, a lit line
    for s in (-1, 1):
        for y0, y1, m in ((0.500, 0.580, 'amber'), (0.585, 0.740, 'red')):
            band(w, K, m, y0, y1, -1, 0.660, 0.010, 0.560, n=9)
        band(w, K, 'chrome', 0.490, 0.498, -1, 0.668, 0.014, 0.552, n=9)
        band(w, K, 'chrome', 0.742, 0.750, -1, 0.668, 0.014, 0.552, n=9)
    band(w, K, 'strip', 0.775, 0.787, -1, 0.480, 0.006)
    c.plate(w, 0.600, float(K.face(0, 0.60, -1)) - 0.010, -1)
    c.plate(w, 0.357, float(K.face(0, 0.35)) + 0.056, 1)
    for s in (-1, 1):
        f.mirror(w, K, s, 0.965, 0.80, 0.115, 0.075)
        for z in (0.02, -1.00):
            f.grip(w, K, s, 0.880, z)
        f.line(w, K, s, 0.780, -2.02, 1.98)
        f.line(w, K, s, 0.265, -0.90, 0.99, 0.011)
        f.gutter(w, K, s, 1.585, -1.52, 0.47)
        f.gills(w, K, s, 0.50, 0.62, 0.95, 4)
        # a rubber strip where doors of other cabs hit it, a step
        f.line(w, K, s, 0.560, -0.88, 0.72, 0.013, 'rubber#131314')
        x = float(K.half(0))
        w.box('dark', min(s * (x - 0.10), s * (x + 0.10)), 0.190, -0.72, max(s * (x - 0.10), s * (x + 0.10)), 0.212, 0.52, 0.006)
        for z in np.linspace(-0.66, 0.46, 15):
            w.box('steel', min(s * (x + 0.005), s * (x + 0.095)), 0.210, z - 0.006, max(s * (x + 0.005), s * (x + 0.095)), 0.216, z + 0.006, 0.001)
    # the roof: a lit box with the firm on it, two strobes, a rail
    y = K.roof + K.bulge
    w.box('chrome', -0.34, y - 0.012, -0.19, 0.34, y + 0.012, 0.11, 0.006)
    with w.push(move(0, y + 0.098, -0.04)):
        w.extrude('sign', rounded(0.60, 0.170, 0.040, 7), -0.11, 0.11, 0.020)
    for x in (-0.42, 0.42):
        with w.push(move(x, y - 0.010, -0.04)):
            w.lathe('black', [(0.040, -0.02), (0.040, 0.012), (0.032, 0.016)], 24)
            w.lathe('amber', [(0.032, 0.012), (0.028, 0.045), (0.014, 0.058), (0, 0.060)], 24)
    c.wipers(w, K, 0.995)
    w.tube('black', [(0.50, 1.66, -1.30), (0.52, 2.10, -1.48)], 0.0035, 6)
    # inside: a driver behind a clear wall, two folding seats that look back, a wide bench, a meter
    c.dashboard(w, 0.67, 1.035, 0.42, 0.32, -0.36)
    c.cowl(w, K, 0.60, 1.025, 0.72)
    c.steering(w, -0.36, 0.985, 0.27, 0.185, 34)
    c.seat(w, -0.36, -0.36, 0.28, wide=0.54, tall=0.64, lean=10)
    c.bench(w, -1.36, 0.28, wide=1.30, tall=0.58, lean=14)
    w.box('dash', 0.10, 0.28, -0.42, 0.62, 0.62, 0.12, 0.03)
    w.box('tub', 0.13, 0.62, -0.36, 0.58, 0.70, 0.02, 0.02)
    w.tube('chrome', bend([(-0.69, 0.98, -0.52), (-0.62, 1.52, -0.52), (0.62, 1.52, -0.52), (0.69, 0.98, -0.52)], 0.06, 6), 0.008, 10)
    w.tube('chrome', [(-0.69, 0.98, -0.52), (0.69, 0.98, -0.52)], 0.008, 10)
    w.quad('tub', (-0.70, 0.28, -0.51), (0.70, 0.28, -0.51), (0.70, 0.98, -0.51), (-0.70, 0.98, -0.51))
    w.quad('tub', (0.70, 0.28, -0.53), (-0.70, 0.28, -0.53), (-0.70, 0.98, -0.53), (0.70, 0.98, -0.53))
    if glass is not None:
        glass.quad('pane', (-0.66, 0.99, -0.52), (0.66, 0.99, -0.52), (0.60, 1.51, -0.52), (-0.60, 1.51, -0.52))
    with w.push(move(0.10, 1.095, 0.47) @ rot_y(180)):
        w.box('dash', -0.090, -0.065, -0.06, 0.090, 0.052, 0.010, 0.006)
        w.box('meter', -0.080, -0.032, 0.009, 0.080, 0.042, 0.0112, 0.0005)
    with w.push(move(0.0, 1.16, -0.545) @ rot_y(180)):
        w.box('dash', -0.17, -0.10, -0.01, 0.17, 0.10, 0.02, 0.008)
        w.box('screen', -0.155, -0.085, 0.019, 0.155, 0.085, 0.0208, 0.0005)
    w.box('room', -0.22, K.roof - 0.010, -1.10, 0.22, K.roof + 0.006, -0.98, 0.003)
    c.far_mirror(w, K)
    y, z = K.roof - 0.11, float(K.end_z(0, K.roof - 0.065, 1)) - 0.10
    w.tube('strap', [(0, y, z), (0.002, y - 0.06, z)], 0.0016, 5)
    ball(w, 'charm', 0.026, (0.002, y - 0.086, z), 16)


def panes(w):
    from kit import Kit
    build(Kit(), w)


def age(s, *_):
    import wear as a
    from wear import step
    from type import write
    x, y, z = s.P.T
    flank = np.abs(s.G[:, 0]) > 0.6
    lid = s.G[:, 1] > 0.5
    door = flank * (y > 0.265) * (y < 1.58)
    gaps = [(z - 0.84, flank * (y > 0.3) * (y < 1.0)), (z + 0.125, door), (z + 1.175, flank * (y > 0.62) * (y < 1.58)), (np.hypot(z + 1.34, y - 0.08) - 0.50, flank * (z > -1.18) * (z < -0.85) * (y < 0.63)),
            (y - 0.285, flank * (z < 0.84) * (z > -0.92)), (z - 2.02, lid * (np.abs(x) < 0.62)), (np.abs(x) - 0.660 + 0.07 * np.clip(z - 1.4, 0, 1), lid * (z > 0.98) * (z < 2.02)),
            (y - 0.830, (s.G[:, 2] < -0.5) * (np.abs(x) < 0.62)), (np.abs(x) - 0.540, (s.G[:, 2] < -0.4) * (y < 0.83) * (y > 0.46)), (np.hypot(z + 1.72, y - 0.84) - 0.066, flank * (x > 0))]
    shell = f.paint(s, K, gaps, seats=(0.016, 0.030, 0.060), lining=(0.30, 0.29, 0.26), seed=450)
    c.lamps(s)
    # a white roof and a checked band tell it from everybody else's car
    white = s.of('shell') * step(0.990, 0.994, y)
    s.lay(white, (0.52, 0.51, 0.48), 0.16)
    row = flank * shell * (np.abs(y - 0.845) < 0.045) * (np.abs(z) < 2.0)
    odd = (np.floor(z / 0.045) + np.floor((y - 0.800) / 0.045)) % 2
    s.lay(row, np.where(odd[:, None] > 0.5, [0.55, 0.54, 0.50], [0.012, 0.012, 0.014]), 0.2)
    f.shine(s, K=K)
    def box_of_light(d, w, h):
        d.rectangle((0, 0, w, h), fill=(255, 238, 196))
        d.rectangle((0, 0, w, 20), fill=(196, 40, 32))
        d.rectangle((0, h - 20, w, h), fill=(196, 40, 32))
        write(d, '提灯空車', w / 2, 34, 140, '#1c1a22', middle=True, weight=800)
    sign = s.of('sign')
    s.lay(sign, (0.75, 0.66, 0.46), 0.3)
    s.glow += (sign * 0.55)[:, None].astype(np.float32) * np.array([1.0, 0.84, 0.55], np.float32)
    yy = K.roof + K.bulge + 0.098
    for way in (1, -1):
        s.stamp(a.label(760, 212, box_of_light), (0, yy, -0.04 + way * 0.11), (way, 0, 0), (0, 1, 0), 0.585, depth=0.04, rough=0.3, glow=0.9, wear=sign)
    for sx in (-1, 1):
        f.letters(s, '提灯タクシー', (sx * 0.83, 0.670, 0.34), (0, 0, -sx), (0, 1, 0), 0.72, '#14161a', 'm-plus-rounded-1c', wear=shell, weight=800)
        f.letters(s, '0731', (sx * 0.83, 0.670, -0.62), (0, 0, -sx), (0, 1, 0), 0.34, '#14161a', wear=shell)
    f.letters(s, '731', (0, K.roof + K.bulge, -0.85), (1, 0, 0), (0, 0, -1), 0.62, '#14161a', wear=s.of('shell'), depth=0.1)
    c.number(s, 0.600, float(K.face(0, 0.60, -1)) - 0.012, -1, '新月 55', 'ち 07-31')
    c.number(s, 0.357, float(K.face(0, 0.35)) + 0.058, 1, '新月 55', 'ち 07-31')
    f.under_number(s, K, 'ち 07-31')
    s.stamp(a.label(400, 187, lambda d, w, h: (d.rectangle((0, 0, w, h), '#050403'), write(d, '空車', 16, 30, 76, '#ff5a2a', weight=700), write(d, '840', 190, 8, 168, '#ff5a2a', 'bebas-neue', 400))), (0.10, 1.100, 0.46), (-1, 0, 0), (0, 1, 0), 0.16, depth=0.02, rough=0.2, glow=0.9, wear=s.of('meter'))
    def advert(d, w, h):
        d.rectangle((0, 0, w, h), '#0c2436')
        d.ellipse((w * 0.62, 40, w * 0.95, 40 + w * 0.33), '#ffcf7a')
        write(d, '忘れたい夜に', 26, 40, 62, '#ffffff', weight=800)
        write(d, '記憶預かります', 26, 130, 46, '#7fe0ff', weight=700)
    s.stamp(a.label(560, 307, advert), (0.0, 1.16, -0.566), (-1, 0, 0), (0, 1, 0), 0.31, depth=0.02, rough=0.2, glow=0.7, wear=s.of('screen'))
    s.lay(s.of('charm'), (0.45, 0.02, 0.03), 0.5)
    s.lay(s.of('strap'), (0.5, 0.4, 0.1), 0.6)
    c.dials(s, -0.36, 1.035 - 0.055 + 0.016, 0.42 - 0.0255)
    f.worn(s, K, shell, 0.16, 0.55, 0.30, 450)
