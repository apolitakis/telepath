"""The Registry's number machine: a post with a printer, a strip of paper that nobody tore off, and above it the number being served. 0.7 x 2.3 x 0.5 m. Front at -z. See registry.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z
from registry import BLUE, INK, PALE, plate

EYES = [((-1.3, 1.7, -2.3), (0, 1.15, 0), 50), ((-0.25, 1.60, -0.95), (0, 1.15, 0), 46), ((0.3, 1.95, -1.25), (0, 1.98, 0), 46)]


def fill(me, w):
    with w.push(move(0, 0, 0.04)):
        w.lathe('black', m_.soft([(0, 0), (0.235, 0), (0.235, 0.014), (0.215, 0.022), (0.06, 0.030)], 1), 56, crease=35)
    w.box('dot#3a3d44', -0.13, 0.025, -0.055, 0.13, 1.02, 0.135, 0.012); w.box('lens' + BLUE, -0.004, 0.10, -0.0565, 0.004, 0.94, -0.054, 0)
    w.box('steel', 0.055, 0.30, -0.060, 0.100, 0.345, -0.053, 0.003)
    # the head: a slope with three keys as large as a hand
    shape = [(-0.215, 0.99), (-0.225, 1.03), (-0.10, 1.34), (0.13, 1.34), (0.155, 1.30), (0.155, 0.99)]
    with w.push(rot_y(90)):
        w.extrude('dot' + PALE, [(-z, y) for z, y in shape], -0.215, 0.215, 0.010)
    with w.push(move(0, 1.19, -0.1635) @ rot_x(22)):
        me.sign(w, (0, 0.110, -0.001), 0.38, 0.072, words('#12183a', [('番号をお取りください', 0.08, 0.46, '#ffffff', 800), ('Please take a number', 0.60, 0.30, '#b8c0ff', 700)]), face='-z', rough=0.4, mat='plate#12183a', thick=0.0008)
        for k, (a, b, tone) in enumerate((('思い出す', 'Remember', '#2a5ab8'), ('忘れる', 'Forget', '#b83a20'), ('わからない', 'Not sure', '#8a8e98'))):
            x = 0.125 - 0.125 * k; w.box('bright', x - 0.057, -0.062, -0.004, x + 0.057, 0.052, 0.002, 0.003); w.box('dot' + tone, x - 0.052, -0.057, -0.013, x + 0.052, 0.047, 0, 0.005)
            plate(me, w, (x, -0.005, -0.0132), 0.092, 0.075, [(a, 0.12, 0.36, '#ffffff', 800), (b, 0.62, 0.24, '#ffffff', 700)], tone, glow=0.4)
        w.box('black', -0.060, -0.118, -0.005, 0.060, -0.098, 0.004, 0.002); w.box('bright', -0.066, -0.098, -0.008, 0.066, -0.092, 0.002, 0.001)
    # paper that hangs to the floor, number after number, and lies there in loops
    y0, z0 = 1.085, -0.208
    path = [(y0, z0)] + [(y0 - 0.085 * k, -0.262 - 0.012 * np.sin(k * 0.9)) for k in range(1, 12)] + [(0.075, -0.275), (0.012, -0.30), (0.006, -0.36), (0.012, -0.42), (0.050, -0.43), (0.055, -0.38), (0.024, -0.33), (0.022, -0.27), (0.060, -0.25), (0.085, -0.31), (0.040, -0.37), (0.030, -0.45)]
    p = np.array(m_.soft(path, 2)); t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); n = np.stack([t[:, 1], -t[:, 0]], 1)
    for side in (1, -1):
        v, nn, uv = [], [], []
        for (y, z), (ny, nz), s in zip(p + n * 0.0004 * side, n * side, np.linspace(0, 1.6, len(p))):
            for x in (-0.040, 0.040):
                v.append((x, y, z)); nn.append((0, ny, nz)); uv.append((x, s))
        f = []
        for i in range(len(p) - 1):
            a, b, c, d = 2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 3; q = np.cross(np.subtract(v[b], v[a]), np.subtract(v[c], v[a])); ok = q @ np.array(nn[a]) > 0
            f += [(a, b, c), (b, d, c)] if ok else [(a, c, b), (b, c, d)]
        w.add('paper#f4f2ea', v, nn, uv, f)
    for k in range(9):
        y = y0 - 0.085 * (k + 1) - 0.040; z = float(np.interp(-y, -p[:40, 0], p[:40, 1])) - 0.0012
        me.sign(w, (0, y, z), 0.070, 0.060, words('#f4f2ea', [(f'{4218 + k}', 0.06, 0.55, INK, 800), ('待ち Wait 11年 years', 0.70, 0.20, '#a81a14', 600)]), face='-z', rough=0.8, mat='plate#f4f2ea', thick=0.0003)
    # the display on its own two pipes
    for s in (-1, 1):
        w.tube('bright', bend([(s * 0.10, 1.32, 0.09), (s * 0.10, 1.78, 0.09)], 0.03, 4), 0.012, 12)
    w.box('dot#1c1e24', -0.34, 1.76, 0.03, 0.34, 2.24, 0.13, 0.014); w.box('bright', -0.345, 1.755, 0.022, 0.345, 1.772, 0.135, 0.003)
    me.sign(w, (0, 2.00, 0.0295), 0.64, 0.44, words('#060504', [('ただいま Now remembering', 0.05, 0.110, '#b8c0ff', 700), ('0042', 0.20, 0.50, '#ff8a30', 800), ('窓口 Desk 3  ·  4,175人待ち waiting', 0.80, 0.095, '#ffb060', 700)]), face='-z', glow=1.0, rough=0.25, mat='plate#060504', thick=0.001)
    me.lamps.append(np.array([0, 1.9, -0.35]))
    # a pen on a chain of beads, used once, numbers trodden flat on the foot
    w.box('steel', 0.215, 1.10, -0.03, 0.235, 1.16, 0.03, 0.003); t = np.linspace(0, 1, 34)
    for q in t:
        ball(w, 'bright', 0.0030, (0.236 + 0.012 * np.sin(q * 3.14), 1.11 - 0.34 * np.sin(q * 3.14) ** 0.7 * (1 if q < 0.5 else 1) + 0.02 * q, -0.02 + 0.045 * q), 6)
    w.tube('dot#1a3c9a', [(0.240, 1.13, 0.024), (0.242, 1.00, 0.030)], 0.0045, 10)
    for k in range(5):
        with w.push(move(float(me.rng.uniform(-0.26, 0.26)), 0.001 + 0.0006 * k, float(me.rng.uniform(-0.42, -0.26)) - 0.1) @ rot_y(float(me.rng.uniform(0, 180)))):
            w.box('paper#eceae0', -0.035, 0, -0.030, 0.035, 0.0008, 0.030, 0)


D = Court(fill, 727)
build, age = D.build, D.age
