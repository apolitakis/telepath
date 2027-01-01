"""A fire extinguisher on its stand, with a sign above. 0.24 x 1.3 x 0.22 m. Back on the wall at z = 0, on the floor. See extinguisher.md."""
import numpy as np
from kit import ball, bend, circle, move, rot_x, rot_y, rot_z, rounded

EYES = [((0.45, 0.75, 1.5), (0, 0.55, 0.08), 44), ((0.22, 0.62, 0.62), (0, 0.38, 0.1), 44)]
BEVEL = 0.001
NEAR = 0.015
FAR = 0.3
SCALE = {'paint': 1.1, 'rubber': 0.7, 'steel': 0.9, 'sign': 1.2, 'gauge': 2.0, 'stand': 0.5, 'tag': 1.5}


def build(w):
    red = 'paint#b3120e'
    # the stand, pressed from red sheet
    with w.push(move(0, 0, 0.11) @ rot_x(-90)):
        w.extrude('stand', rounded(0.22, 0.20, 0.03, 5), 0, 0.010, 0.002)
    for s in (-1, 1):
        w.tube('stand', bend([(s * 0.085, 0.006, 0.05), (s * 0.085, 0.40, 0.030), (0, 0.40, 0.022)], 0.03, 6), 0.0045, 9)
    with w.push(move(0, 0.010, 0.115)):
        w.lathe('rubber', [(0.066, 0), (0.072, 0.002), (0.072, 0.022), (0.069, 0.026)], 44)
        w.lathe(red, [(0.0690, 0.004), (0.0695, 0.030), (0.0695, 0.330), (0.0665, 0.356), (0.0560, 0.382), (0.0390, 0.400), (0.0245, 0.408), (0.0205, 0.418)], 56, crease=60)
        w.lathe('steel', [(0.0205, 0.416), (0.0230, 0.418), (0.0230, 0.440), (0.0180, 0.444), (0.0180, 0.470), (0, 0.470)], 28)
        # valve, two levers, the yellow pin with its seal, a gauge
        w.box('steel', -0.011, 0.444, -0.020, 0.011, 0.476, 0.030, 0.003)
        w.box('black', -0.010, 0.468, -0.100, 0.010, 0.474, 0.016, 0.002)
        with w.push(move(0, 0.492, 0.020) @ rot_x(13)):
            w.box('black', -0.0115, -0.003, -0.128, 0.0115, 0.003, 0.010, 0.002)
        w.tube('steel', [(-0.016, 0.484, 0.008), (0.016, 0.484, 0.008)], 0.0035, 10)
        q = np.linspace(0, 2 * np.pi, 25)
        w.tube('pin', [(0.030 + 0.014 * np.cos(u), 0.482, -0.016 + 0.014 * np.sin(u)) for u in q], 0.0022, 8)
        w.tube('pin', [(0.017, 0.482, -0.016), (-0.018, 0.482, -0.016)], 0.0019, 8)
        w.tube('seal', [(0.030, 0.480, -0.004), (0.034, 0.462, 0.008), (0.018, 0.452, 0.014)], 0.0007, 5)
        w.box('seal', 0.024, 0.446, 0.010, 0.036, 0.462, 0.0125, 0.001)
        with w.push(move(0, 0.455, 0.030)):
            w.extrude('steel', circle(0.0165, 32), 0, 0.010, 0.0015)
            w.extrude('gauge', circle(0.0145, 32), 0.010, 0.0104)
        # the hose goes down its side into a clip, with a nozzle
        w.tube('rubber', bend([(-0.010, 0.456, 0.010), (-0.066, 0.452, 0.020), (-0.090, 0.36, 0.030), (-0.088, 0.17, 0.030)], 0.045, 8), 0.0085, 14)
        with w.push(move(-0.088, 0.172, 0.030) @ rot_x(180)):
            w.lathe('black', [(0.0095, 0), (0.0110, 0.004), (0.0110, 0.030), (0.0085, 0.036), (0.0125, 0.092), (0.0105, 0.092), (0.006, 0.040), (0, 0.040)], 22)
        w.tube('steel', bend([(-0.066, 0.215, 0.012), (-0.101, 0.215, 0.022), (-0.101, 0.215, 0.042), (-0.064, 0.215, 0.044)], 0.008, 4), 0.0022, 7)
        # checked every year, until somebody stopped
        w.tube('seal', [(0.014, 0.438, 0.022), (0.030, 0.415, 0.050), (0.034, 0.395, 0.064)], 0.0008, 5)
        with w.push(move(0.034, 0.395, 0.066) @ rot_y(28) @ rot_z(-6)):
            w.box('tag', -0.024, -0.082, 0, 0.024, 0.002, 0.0008, 0.0003)
    # the sign on the wall above it
    w.extrude('sign', rounded(0.10, 0.34, 0.006, 4, 0, 1.13), 0.002, 0.005, 0.0008)
    for y in (0.975, 1.285):
        with w.push(move(0, y, 0.005)):
            w.extrude('steel', circle(0.0045, 14), 0, 0.0018, 0.0006)


def age(s):
    import wear as a
    from wear import step
    from type import write
    from kit import move as mv, rot_y as ry, rot_z as rz
    p = a.basics(s, 0.22)
    x, y, z = s.P.T
    s.lay(s.of('stand'), (0.30, 0.012, 0.010), 0.4)
    s.lay(s.of('rubber') + s.of('black'), (0.022, 0.021, 0.020), 0.5)
    s.lay(s.of('pin'), (0.80, 0.52, 0.02), 0.35)
    s.lay(s.of('seal'), (0.80, 0.78, 0.70), 0.5)
    s.lay(s.of('gauge') + s.of('tag'), '#f2efe2', 0.3)
    m = mv(0, 0.010, 0.115)
    def body(d, w, h):
        d.rectangle((0, 0, w, h), '#b3120e')
        x0 = w * 0.10
        d.rounded_rectangle((x0, 30, w * 0.90, h - 30), 24, '#f2efe2')
        write(d, '粉末消火器', w / 2, 50, 130, '#b3120e', weight=900, middle=True)
        for k, (t1, t2) in enumerate((('1', 'ピンを抜く'), ('2', 'ホースを向ける'), ('3', 'レバーを握る'), ('4', '逃げてもいい'))):
            yy = 230 + k * 118
            d.ellipse((x0 + 40, yy, x0 + 136, yy + 96), '#b3120e')
            write(d, t1, x0 + 88, yy - 8, 92, '#f2efe2', weight=900, middle=True)
            write(d, t2, x0 + 170, yy + 6, 74, '#1a1a1c', weight=800)
        for k, c in enumerate(('#f4f4f4', '#f2c21a', '#2a62c0')):
            d.ellipse((x0 + 60 + k * 190, h - 190, x0 + 200 + k * 190, h - 50), c, '#1a1a1c', 5)
        write(d, '普通 油 電気', x0 + 345, h - 148, 40, '#1a1a1c', weight=800, middle=True)
    half = a.label(900, 940, body)
    from PIL import Image
    full = np.zeros((half.shape[0], half.shape[1] * 2, half.shape[2]), half.dtype)
    full[:, :half.shape[1]] = half
    plain = half[:, :6].mean(1, keepdims=True)
    full[:, half.shape[1]:] = plain.astype(half.dtype)
    s.wrap(full, m, 0.060, 0.315, p, 90, 0.25)
    def dial(d, w, h):
        d.ellipse((0, 0, w, h), '#f2efe2')
        d.arc((40, 40, w - 40, h - 40), 225, 315, '#2a9a3a', 50); d.arc((40, 40, w - 40, h - 40), 150, 225, '#c3161c', 50); d.arc((40, 40, w - 40, h - 40), 315, 390, '#c3161c', 50)
        t = np.radians(232)
        d.line((w / 2, h / 2, w / 2 + 120 * np.cos(t), h / 2 + 120 * np.sin(t)), '#15120f', 12)
    s.stamp(a.label(320, 320, dial), (0, 0.465, 0.1554), (1, 0, 0), (0, 1, 0), 0.029, depth=0.002, rough=0.1, wear=s.of('gauge'))
    t = mv(0, 0.010, 0.115) @ mv(0.034, 0.395, 0.066) @ ry(28) @ rz(-6)
    def tag(d, w, h):
        d.rectangle((0, 0, w, h), '#f2e27a')
        write(d, '点検', w / 2, 20, 96, '#1a1a1c', weight=900, middle=True)
        for k in range(6):
            d.line((30, 160 + k * 72, w - 30, 160 + k * 72), '#1a1a1c', 3)
            if k < 4:
                write(d, f'{81 + k}.{k * 3 % 12 + 1}', 40, 166 + k * 72, 54, '#1a2450', 'yuji-mai', 400)
                d.ellipse((w - 96, 168 + k * 72, w - 44, 220 + k * 72), None, '#c3161c', 7)
    s.stamp(a.label(340, 600, tag), (t @ np.array([0, -0.040, 0.0008, 1]))[:3], t[:3, 0], t[:3, 1], 0.0475, depth=0.003, rough=0.8, wear=s.of('tag'))
    def sign(d, w, h):
        d.rectangle((0, 0, w, h), '#b3120e')
        write(d, '消火器', w / 2, 60, 250, '#f4f0e4', weight=900, vertical=True)
        write(d, 'FIRE', w / 2, h - 160, 120, '#f4f0e4', 'bebas-neue', 400, middle=True)
    s.lay(s.of('sign'), '#b3120e', 0.35)
    s.stamp(a.label(340, 1156, sign), (0, 1.13, 0.005), (1, 0, 0), (0, 1, 0), 0.0995, depth=0.003, rough=0.35, wear=s.of('sign'))
    s.edge *= 0.6
    hole = a.chips(s, p + s.of('stand'), seed=95, much=0.5, size=0.007, thick=0.0002)
    a.scratches(s, p, 70, seed=96, long=0.04)
    a.bleed(s, hole, 0.03, 0.4)
    a.grime(s, 0.5)
    a.dust(s, 1.3)
