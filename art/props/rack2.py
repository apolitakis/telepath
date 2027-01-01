"""A bay that keeps memories awake: trays with lamps, a field of plugs with wires of every color, a drawer with keys. See rack.md."""
import numpy as np
import stall as m_
from clerk import table
from kit import ball, bend, move, rot_x, rot_y
from machine import F, H, SCALE, Bay

EYES = [((0.75, 1.62, 1.55), (0, 1.25, 0.25), 46), ((-0.25, 1.5, 1.0), (0, 1.25, 0.28), 46), ((0.5, 0.9, 1.3), (0, 0.55, 0.25), 48)]
BEVEL, NEAR, FAR, GLOW = 0.0015, 0.03, 0.12, 2.2
WIRES = ('#a81a14', '#c8942a', '#1c3050', '#2c5a34', '#c8c4b4', '#141517', '#b8501a')


def fill(me, w):
    rng = me.rng
    y = 1.60
    for k in range(9):       # thin machines
        h = 0.0445
        f = me.face(w, y, h, ('face#2c3032', 'face#24282a', 'face#3a3f42')[int(rng.integers(0, 3))], float(rng.uniform(-0.003, 0.003)))
        kind = k % 3
        if kind == 0:
            for i in range(34):
                w.box('black', -0.262 + i * 0.0088, y + 0.010, f - 0.001, -0.257 + i * 0.0088, y + 0.034, f + 0.0006)
            me.leds(w, 0.085, y + 0.022, f, 12, 0.0145)
        elif kind == 1:
            for i in range(4):
                x0 = -0.264 + i * 0.118
                w.box('face#1a1c1e', x0, y + 0.005, f, x0 + 0.112, y + 0.0395, f + 0.006, 0.001)
                w.box('bright', x0 + 0.090, y + 0.009, f + 0.006, x0 + 0.104, y + 0.035, f + 0.0105, 0.001)
                me.leds(w, x0 + 0.010, y + 0.022, f + 0.006, 4, 0.010)
            with w.push(move(0.235, y + 0.022, f) @ rot_x(90)):
                w.lathe('bright', [(0.010, 0), (0.010, 0.003), (0.007, 0.004), (0, 0.004)], 20, crease=40)
        else:
            me.leds(w, -0.250, y + 0.029, f, 24, 0.0125); me.leds(w, -0.250, y + 0.015, f, 24, 0.0125)
            w.box('crt', 0.085, y + 0.008, f, 0.255, y + 0.037, f + 0.001)
            me.screens.append((move(0.170, y + 0.0225, f + 0.001), 0.166, 0.026, number(('03:14:07 起床中', '温度 36.5', '眠っている 212')[k // 3]), 'flat'))
        y += h
    # plugs, and the wires that somebody knows by heart
    y0 = 1.13
    f = me.face(w, y0, 0.46, 'face#24282a')
    at = []
    for j in range(8):
        for i in range(16):
            x, v = -0.245 + i * 0.0327, y0 + 0.045 + j * 0.0525
            with w.push(move(x, v, f) @ rot_x(90)):
                w.lathe('brass', [(0.0078, 0), (0.0078, 0.003), (0.0045, 0.003), (0.0042, 0.001), (0, 0.001)], 14, crease=40)
            at.append((x, v))
        w.box('ivory', -0.262, y0 + 0.045 + j * 0.0525 + 0.0165, f, 0.262, y0 + 0.045 + j * 0.0525 + 0.0265, f + 0.0006)
    pick = rng.permutation(len(at))
    for k in range(23):
        a, b = at[pick[2 * k]], at[pick[2 * k + 1]]
        if abs(a[0] - b[0]) < 0.05:
            continue
        tone = WIRES[k % len(WIRES)]
        for x, v in (a, b):
            with w.push(move(x, v, f) @ rot_x(90)):
                w.lathe('black', [(0.0062, 0.002), (0.0062, 0.022), (0.0035, 0.030), (0, 0.030)], 12, crease=40)
        out = 0.040 + 0.03 * rng.uniform()
        drop = 0.06 + 0.16 * abs(a[0] - b[0]) + 0.05 * rng.uniform()
        t = np.linspace(0, 1, 22)
        q = lambda c, d: c + (d - c) * t
        bow = 4 * t * (1 - t)
        w.tube('wire1' + tone, np.stack([q(a[0], b[0]), q(a[1], b[1]) - drop * bow, f + 0.026 + out * bow ** 0.5], 1), 0.0030, 7)
    # a drawer that is pulled out, with keys and a screen that folds up
    f = me.face(w, 1.035, 0.09, 'face#3a3f42', 0.002)
    w.box('face#2c3032', -0.255, 1.045, F - 0.05, 0.255, 1.058, F + 0.135, 0.003)
    for s in (-1, 1):
        w.box('bright', min(s * 0.262, s * 0.256), 1.045, F - 0.05, max(s * 0.262, s * 0.256), 1.070, F + 0.10, 0.001)
    with w.push(move(0, 1.0575, F + 0.055)):
        me.keyboard(w, 0, 0, 0, '#26282a', '#3a3d40')
    # big trays with handles
    y = 0.64
    for k in range(3):
        f = me.face(w, y, 0.128, 'face#2c3032')
        for s in (-1, 1):
            w.tube('bright', bend([(s * 0.245, y + 0.030, f), (s * 0.245, y + 0.030, f + 0.028), (s * 0.245, y + 0.098, f + 0.028), (s * 0.245, y + 0.098, f)], 0.008, 3), 0.0045, 10)
        for i in range(6):
            x0 = -0.205 + i * 0.053
            w.box('net', x0, y + 0.020, f, x0 + 0.047, y + 0.108, f + 0.004, 0.001)
            for q in range(6):
                w.box('black', x0 + 0.006, y + 0.030 + q * 0.0095, f + 0.0038, x0 + 0.041, y + 0.0345 + q * 0.0095, f + 0.0046)
            me.leds(w, x0 + 0.012, y + 0.098, f + 0.004, 3, 0.011)
        with w.push(move(0.165, y + 0.064, f) @ rot_x(90)):
            w.lathe('black', [(0.026, 0), (0.026, 0.004), (0.022, 0.006)], 30, crease=40); w.lathe('bulb#ff7a24', [(0.021, 0.0045), (0, 0.0055)], 24)
        y += 0.130
    # fans
    f = me.face(w, 0.10, 0.53, 'face#24282a')
    for i in (-1, 1):
        for v in (0.235, 0.495):
            with w.push(move(i * 0.135, v, f) @ rot_x(90)):
                w.lathe('black', [(0.112, 0), (0.112, 0.001), (0, 0.001)], 48)
                for r in (0.028, 0.050, 0.072, 0.094, 0.112):
                    t = np.linspace(0, 2 * np.pi, 41)[:-1]
                    w.tube('bright', [(r * np.cos(c), 0.008, r * np.sin(c)) for c in t], 0.0014, 5, closed=True)
                for c in np.radians((45, 135, 225, 315)):
                    w.tube('bright', [(0.016 * np.cos(c), 0.008, 0.016 * np.sin(c)), (0.116 * np.cos(c), 0.008, 0.116 * np.sin(c)), (0.118 * np.cos(c), 0, 0.118 * np.sin(c))], 0.0018, 6)
                for c in range(7):
                    c *= 2 * np.pi / 7
                    w.beam('net', (0.026 * np.cos(c), 0.003, 0.026 * np.sin(c)), (0.104 * np.cos(c + 0.35), 0.004, 0.104 * np.sin(c + 0.35)), 0.042, 0.0016)
                w.lathe('net', [(0.028, 0.001), (0.028, 0.006), (0, 0.007)], 26, crease=40)
    m_.card(w, 0, 0.350, f + 0.0006, '電源を切るな', '人が眠っています', ink='#a81a14', wide=0.150, tall=0.046, stem=0.0, lean=0)


def number(text):
    def draw(d, w, h):
        from type import write
        d.rectangle((0, 0, w, h), '#0a0502')
        write(d, text, w / 2, h * 0.06, int(h * 0.74), '#ff9a40', weight=700, middle=True)
    return draw


D = Bay(fill, 74)
build, age = D.build, D.age
