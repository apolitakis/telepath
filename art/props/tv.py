"""A small old television with a picture tube, two aerials and a dial. 400 x 330 x 340 mm. Its screen glows. See tv.md."""
import numpy as np
from kit import circle, move, rot_x, rot_y, rot_z, rounded, smooth

EYES = [((0.52, 0.42, 0.95), (0.0, 0.17, 0.0), 50), ((-0.6, 0.5, -0.8), (0.0, 0.17, 0.0), 45)]
BEVEL = 0.002
NEAR = 0.02
W, H = 0.200, 0.300


def skin(w, mat, rows):
    v = np.concatenate(rows)
    k, m = len(rows[0]), len(rows)
    i, j = np.meshgrid(np.arange(m - 1), np.arange(k), indexing='ij')
    a, b = (i * k + j).ravel(), (i * k + (j + 1) % k).ravel()
    f = np.concatenate([np.stack([a, b, b + k], 1), np.stack([a, b + k, a + k], 1)])
    n = smooth(v, f)
    mid = np.array([0, 0.165, 0])
    if ((v - mid) * n).sum() < 0:
        f, n = f[:, ::-1], -n
    w.add(mat, v, n, np.zeros((len(v), 2)), f)


def frame(wide, high, r, z, y=0.0):
    return np.array([(x, 0.015 + H / 2 + y + q, z) for x, q in rounded(2 * wide, 2 * high, r, 8)])


def build(w):
    body = 'rubber#8a2f22'
    # front bezel, body, and the back that narrows round the tube
    skin(w, body, [frame(W - 0.012, H / 2 - 0.012, 0.022, 0.150), frame(W - 0.004, H / 2 - 0.004, 0.026, 0.147), frame(W, H / 2, 0.028, 0.140), frame(W, H / 2, 0.028, 0.02), frame(W - 0.001, H / 2 - 0.001, 0.028, 0.018)])
    skin(w, 'rubber#1c1b1c', [frame(W - 0.003, H / 2 - 0.003, 0.026, 0.020), frame(W - 0.004, H / 2 - 0.004, 0.026, -0.030), frame(W - 0.040, H / 2 - 0.036, 0.028, -0.095, -0.008), frame(W - 0.075, H / 2 - 0.070, 0.026, -0.160, -0.016), frame(W - 0.082, H / 2 - 0.077, 0.022, -0.166, -0.016)])
    with w.push(move(0, 0.015 + H / 2 - 0.016, -0.166) @ rot_y(180)):
        w.extrude('rubber#1c1b1c', rounded(2 * (W - 0.082), H - 0.154, 0.022, 8), -0.001, 0.0005)
    # face plate: dark, with the opening for the tube at the left and the controls at the right
    with w.push(move(0, 0.015 + H / 2, 0)):
        w.extrude('rubber#201f20', rounded(2 * W - 0.026, H - 0.026, 0.021, 8), 0.140, 0.1492)
        # rim of the tube, then the glass, bulging
        cx, a, b = -0.048, 0.126, 0.104
        o, i = rounded(2 * a + 0.024, 2 * b + 0.024, 0.044, 10, cx), rounded(2 * a, 2 * b, 0.038, 10, cx)
        o, i = np.array(o), np.array(i)
        rows = [np.c_[o, np.full(len(o), 0.149)], np.c_[o * [1, 1] , np.full(len(o), 0.1545)], np.c_[(o + i) / 2, np.full(len(o), 0.1565)], np.c_[i, np.full(len(i), 0.1490)]]
        v = np.concatenate(rows)
        k = len(o)
        r, c = np.meshgrid(np.arange(3), np.arange(k), indexing='ij')
        p, q = (r * k + c).ravel(), (r * k + (c + 1) % k).ravel()
        f = np.concatenate([np.stack([p, q, q + k], 1), np.stack([p, q + k, p + k], 1)])
        n = smooth(v, f)
        if n[2 * k:3 * k, 2].mean() < 0:
            f, n = f[:, ::-1], -n
        w.add('rubber#2a292a', v, n, np.zeros((len(v), 2)), f)
        g = np.linspace(1, 0, 14)
        rows = np.concatenate([np.c_[(i - (cx, 0)) * s + (cx, 0), 0.1488 + 0.0135 * (1 - s ** 2) + 0 * i[:, 0]] for s in np.maximum(g, 1e-3)])
        r, c = np.meshgrid(np.arange(13), np.arange(k), indexing='ij')
        p, q = (r * k + c).ravel(), (r * k + (c + 1) % k).ravel()
        f = np.concatenate([np.stack([p, q, q + k], 1), np.stack([p, q + k, p + k], 1)])
        n = smooth(rows, f)
        if n[:, 2].mean() < 0:
            f, n = f[:, ::-1], -n
        w.add('tube', rows, n, np.zeros((len(rows), 2)), f)
        # two dials with a bar to grip, three sliders, the speaker's slots
        for y, turn in ((0.092, 25), (0.036, -70)):
            with w.push(move(0.137, y, 0.149)):
                w.extrude('chrome', circle(0.0235, 40), 0, 0.0015, 0.0006)
                w.extrude('rubber#141414', circle(0.0190, 32), 0.0014, 0.011, 0.002)
                with w.push(rot_z(turn)):
                    w.box('chrome', -0.0165, -0.0035, 0.0108, 0.0165, 0.0035, 0.0165, 0.0012)
        for k2 in range(3):
            with w.push(move(0.137, -0.012 - 0.013 * k2, 0.149)):
                w.box('black', -0.022, -0.0018, 0, 0.022, 0.0018, 0.0006)
                w.box('chrome', -0.016 + 0.012 * k2, -0.0042, 0.0005, -0.010 + 0.012 * k2, 0.0042, 0.006, 0.001)
        for k2 in range(9):
            w.box('black', 0.110, -0.118 + 0.0075 * k2, 0.1488, 0.164, -0.1145 + 0.0075 * k2, 0.1497)
        w.box('chrome', -0.075, -0.1275, 0.1488, -0.020, -0.1195, 0.1500, 0.0004)
    # a carrying handle and the aerials
    y = 0.015 + H
    for s in (-1, 1):
        w.box('rubber#1c1b1c', s * 0.085 - 0.010, y - 0.004, 0.035, s * 0.085 + 0.010, y + 0.016, 0.065, 0.004)
    w.box('rubber#1c1b1c', -0.090, y + 0.013, 0.036, 0.090, y + 0.023, 0.064, 0.004)
    w.box('rubber#1c1b1c', -0.030, y - 0.004, -0.024, 0.030, y + 0.012, 0.008, 0.004)
    for s, lean, back in ((-1, 0.62, -0.10), (1, 0.42, 0.03)):
        a = np.array([s * 0.016, y + 0.012, -0.008])
        d = np.array([s * lean, 1, back])
        d = d / np.linalg.norm(d)
        w.tube('chrome', [a - d * 0.006, a + d * 0.012], 0.0048, 12)
        for r, l0, l1 in ((0.0030, 0.01, 0.12), (0.0023, 0.12, 0.23), (0.0016, 0.23, 0.335)):
            w.tube('chrome', [a + d * l0, a + d * l1], r, 10)
        with w.push(move(*(a + d * 0.338))):
            w.lathe('chrome', [(0, -0.004), (0.0034, -0.002), (0.0036, 0.001), (0.002, 0.0035), (0, 0.004)], 12)
    # vents at the back, feet, cord
    for k in range(10):
        w.box('black', -0.09 + k * 0.019, y - 0.0050, -0.028, -0.081 + k * 0.019, y - 0.0028, 0.012) if abs(-0.085 + k * 0.019) > 0.036 else None
    for x in (-0.15, 0.15):
        for z in (0.11, -0.01):
            w.box('rubber#0e0e0e', x - 0.018, 0, z - 0.012, x + 0.018, 0.018, z + 0.012, 0.002)
    w.tube('rubber#141414', [(0.06, 0.09, -0.165), (0.065, 0.075, -0.19), (0.075, 0.02, -0.20), (0.10, 0.0035, -0.19), (0.16, 0.0035, -0.175)], 0.0032, 8)


def age(s):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    body = s.of('rubber')
    a.plastic(s, body, rough=0.40, grain=0.00006)
    s.lay(s.of('chrome'), (0.55, 0.55, 0.56), 0.18, 1.0)
    s.lay(s.of('tube'), (0.012, 0.016, 0.015), 0.06)

    def show(d, w, h):
        for y in range(h):
            t = y / h
            d.line((0, y, w, y), fill=(int(14 + 30 * t), int(70 + 60 * (1 - t)), int(110 + 60 * (1 - t))))
        # a weather map: land, two fronts, a figure of the night's rain
        d.polygon([(330, 60), (420, 40), (470, 110), (430, 190), (450, 260), (380, 330), (300, 410), (210, 470), (170, 450), (250, 370), (300, 280), (310, 180)], fill=(52, 120, 74))
        d.polygon([(120, 480), (180, 490), (170, 560), (110, 560)], fill=(52, 120, 74))
        for k in range(26):
            x, y = 60 + (k * 97) % 470, 80 + (k * 61) % 380
            d.line((x, y, x - 12, y + 34), fill=(190, 225, 255), width=4)
        d.rectangle((0, h - 128, w, h - 40), fill=(150, 24, 28))
        write(d, '今夜も雨', 26, h - 128, 74, '#ffffff', weight=800)
        write(d, '14°', w - 170, 26, 100, '#ffe9a0', weight=800)
    y = 0.015 + H_MID
    s.stamp(a.label(630, 520, show), (-0.048, y, 0.156), (1, 0, 0), (0, 1, 0), 0.252, depth=0.020, rough=0.06, glow=1.0, wear=s.of('tube'))
    line = 0.5 + 0.5 * np.cos(s.P[:, 1] / 0.0021 * 2 * np.pi)
    edge = np.clip(1 - (np.abs((s.P[:, 0] + 0.048) / 0.126) ** 5 + np.abs((s.P[:, 1] - y) / 0.104) ** 5), 0, 1) ** 0.6
    s.glow *= ((0.55 + 0.45 * line) * edge)[:, None] if np.ndim(s.glow) == 2 else (0.55 + 0.45 * line) * edge
    s.stamp(a.label(260, 40, lambda d, w, h: write(d, 'HOSHIMI', w / 2, 0, 34, '#1a1a1a', middle=True, weight=700)), (-0.0475, y - 0.1235, 0.150), (1, 0, 0), (0, 1, 0), 0.050, depth=0.004, rough=0.3)
    s.stamp(a.label(120, 40, lambda d, w, h: write(d, 'VHF', w / 2, 0, 32, '#c9c5b8', middle=True, weight=700)), (0.137, y + 0.121, 0.149), (1, 0, 0), (0, 1, 0), 0.026, depth=0.003, rough=0.5)
    s.stamp(a.label(120, 40, lambda d, w, h: write(d, 'UHF', w / 2, 0, 32, '#c9c5b8', middle=True, weight=700)), (0.137, y + 0.064, 0.149), (1, 0, 0), (0, 1, 0), 0.026, depth=0.003, rough=0.5)
    a.sun(s, 0.9)
    a.scratches(s, body, 90, seed=11, long=0.05, depth=0.00004, color=np.array([0.42, 0.25, 0.21]), thin=0.6)
    s.lay(body * s.edge * 0.25, (0.42, 0.20, 0.16), 0.55)
    a.grime(s, 0.8)
    a.dust(s, 1.0)


H_MID = H / 2
