"""What a builder left on the roof for the night: a lamp on three legs that nobody switched off, a ladder, sacks, paint, a drum of cable, a sign that isn't up yet. About 2.6 x 1.3 m, origin on the floor. See roofbar.md."""
import numpy as np
import keep as k_
import stall as m_
from kit import Kit, ball, bend, move, rot_x, rot_y, rot_z
from post import SCALE as OTHERS

SCALE = OTHERS | {'sack': 0.9, 'alu': 0.6, 'drum': 0.6, 'mortar': 0.8, 'bucket': 0.7, 'signface': 1.2, 'paintwet': 0.7, 'cable': 0.4, 'lens': 1.0, 'yellow': 0.8, 'tarp': 0.5}
EYES = [((1.6, 1.55, 2.4), (0, 0.62, 0), 52), ((0.3, 1.25, 1.55), (0.55, 0.45, 0), 50), ((-1.6, 1.4, 1.9), (-0.4, 0.6, 0), 50)]
BEVEL, NEAR, FAR, GLOW = 0.0015, 0.03, 0.14, 2.4
SIGN, SACKS, LAMP = [], [], []


def sack(w, rng, x, y, z, turn, tone):
    """Forty kilos that settled."""
    a, b, h = 0.26, 0.19, 0.115
    with w.push(move(x, y, z) @ rot_y(turn)):
        n, m = 26, 20
        def lid(p, s, t):
            u, v = p[:, 0] / a, p[:, 2] / b
            edge = np.clip(1 - np.abs(u) ** 5, 0, 1) ** 0.5 * np.clip(1 - np.abs(v) ** 5, 0, 1) ** 0.5
            lump = 0.010 * np.sin(u * 5 + turn) * np.cos(v * 4 + x * 9) + 0.004 * np.sin(u * 13 + v * 9)
            return np.stack([p[:, 0] * (1 + 0.02 * np.sin(v * 3)), h * 0.5 + (h * 0.5 + lump) * edge, p[:, 2] * (1 + 0.03 * np.cos(u * 3))], 1)
        def floor(p, s, t):
            u, v = p[:, 0] / a, p[:, 2] / b
            edge = np.clip(1 - np.abs(u) ** 8, 0, 1) ** 0.5 * np.clip(1 - np.abs(v) ** 8, 0, 1) ** 0.5
            return np.stack([p[:, 0] * (1 + 0.02 * np.sin(v * 3)), h * 0.5 * (1 - edge), p[:, 2] * (1 + 0.03 * np.cos(u * 3))], 1)
        w.grid('sack' + tone, (-a, 0, b), (a, 0, b), (-a, 0, -b), n, m, bend=lid)
        w.grid('sack' + tone, (-a, 0, -b), (a, 0, -b), (-a, 0, b), n, m, bend=floor)
        for s in (-1, 1):       # sewn ends
            w.box('sack' + tone, min(s * a, s * (a + 0.022)), h * 0.5 - 0.002, -b * 0.97, max(s * a, s * (a + 0.022)), h * 0.5 + 0.002, b * 0.97)
        SACKS.append(w.at.copy())


def pail(w, x, z, r, h, tone, full, turn=0.0):
    with w.push(move(x, 0, z) @ rot_y(turn)):
        w.lathe('tone#d8d6ce', [(0, 0), (r * 0.9, 0), (r, h), (r * 1.05, h), (r * 1.05, h + 0.014), (r * 0.97, h + 0.014), (r * 0.94, h * 0.7)], 40, crease=40)
        w.lathe('paintwet' + tone, [(r * 0.945, h * full), (0, h * full)], 36)
        w.tube('bright', bend([(-r * 1.04, h * 0.95, 0), (-r * 1.1, h * 0.70, r * 1.0), (r * 1.1, h * 0.70, r * 1.0), (r * 1.04, h * 0.95, 0)], 0.10, 7), 0.0028, 8)
        m_.card(w, 0, h * 0.28, r * 0.955, '外壁用', '緑 14-39', ink='#0c4a34', wide=r * 0.9, tall=h * 0.42, stem=0.0, lean=0)
        for k in range(3):      # runs of paint
            a = np.radians(70 + k * 17)
            p = lambda y, q: (q * np.cos(a), y, q * np.sin(a))
            w.tube('paintwet' + tone, [p(h + 0.012, r * 1.05), p(h * 0.93, r * 1.055), p(h * (0.62 - 0.14 * k), r * 0.985)], 0.006, 8)


def build(w):
    SIGN.clear(); SACKS.clear(); LAMP.clear(); m_.CARDS.clear()
    k_.COUNT[0] = 87
    rng = np.random.default_rng(87)
    # the lamp on three legs
    with w.push(move(-0.95, 0, 0.05)):
        for k in range(3):
            c = np.radians(30 + 120 * k)
            w.tube('yellow', [(0, 0.72, 0), (0.42 * np.cos(c), 0.012, 0.42 * np.sin(c))], 0.013, 12)
            w.tube('black', [(0.415 * np.cos(c), 0.02, 0.415 * np.sin(c)), (0.428 * np.cos(c), 0.0, 0.428 * np.sin(c))], 0.016, 12)
            w.tube('bright', [(0, 0.30, 0), (0.25 * np.cos(c), 0.30, 0.25 * np.sin(c))], 0.006, 8)
        w.tube('bright', [(0, 0.28, 0), (0, 1.38, 0)], 0.012, 14)
        w.lathe('yellow', [(0.022, 0.68), (0.026, 0.70), (0.026, 0.76), (0.020, 0.78)], 20, crease=40)
        w.beam('yellow', (-0.24, 1.38, 0), (0.24, 1.38, 0), 0.028, 0.028, 0.003)
        for s in (-1, 1):
            with w.push(move(s * 0.155, 1.49, 0.02) @ rot_y(28 + s * 6) @ rot_x(16)):
                w.box('yellow', -0.115, -0.085, -0.035, 0.115, 0.085, 0.030, 0.008)
                for q in range(9):
                    w.box('yellow', -0.10 + q * 0.0235, -0.080, -0.062, -0.095 + q * 0.0235, 0.080, -0.034, 0.001)
                w.box('lens', -0.100, -0.070, 0.0295, 0.100, 0.070, 0.0315)
                LAMP.append((w.at @ np.array([0, 0, 0.05, 1]))[:3])
                for q in range(5):
                    w.tube('black', [(-0.108, -0.056 + q * 0.028, 0.040), (0.108, -0.056 + q * 0.028, 0.040)], 0.0018, 6)
                for q in (-1, 1):
                    w.tube('black', bend([(q * 0.118, 0, 0), (q * 0.130, -0.05, 0), (q * 0.05, -0.115, 0)], 0.02, 4), 0.006, 8)
        t = np.linspace(0, 1, 40)
        w.tube('cable', [(0.02 + 0.012 * np.sin(q * 22), 1.36 - 1.355 * q, -0.018 - 0.02 * np.sin(q * 9)) for q in t], 0.0042, 7)
    # the drum its cable comes from
    with w.push(move(-0.52, 0, 0.42) @ rot_y(-34)):
        for s in (-1, 1):
            with w.push(move(s * 0.085, 0.165, 0) @ rot_z(90)):
                w.lathe('drum', [(0.150, -0.005), (0.156, 0), (0.150, 0.005), (0.03, 0.005), (0.03, -0.005), (0.150, -0.005)], 44, crease=40)
        for k in range(9):      # the cable on it
            with w.push(move(-0.072 + k * 0.018, 0.165, 0) @ rot_z(90)):
                a = np.linspace(0, 2 * np.pi, 41)[:-1]
                w.tube('cable', [((0.105 + 0.006 * (k % 2)) * np.cos(q), 0, (0.105 + 0.006 * (k % 2)) * np.sin(q)) for q in a], 0.0085, 8, closed=True)
        for s in (-1, 1):
            w.tube('bright', bend([(s * 0.11, 0.008, -0.15), (s * 0.11, 0.008, 0.15), (s * 0.11, 0.36, 0.02), (s * 0.11, 0.008, -0.15)], 0.03, 4), 0.008, 10)
        w.tube('black', [(-0.11, 0.345, 0.02), (0.11, 0.345, 0.02)], 0.012, 12)
        for q in (-40, 20, 80):
            with w.push(move(0.0905, 0.165, 0) @ rot_x(q) @ move(0, 0.085, 0) @ rot_z(-90)):
                w.lathe('black', [(0.022, 0), (0.021, 0.008), (0.016, 0.008), (0.015, 0.004), (0, 0.004)], 22, crease=40)
    w.tube('cable', bend([(-0.95, 0.006, 0.02), (-0.86, 0.006, 0.34), (-0.64, 0.006, 0.20), (-0.58, 0.02, 0.36), (-0.50, 0.10, 0.42)], 0.07, 7), 0.0042, 7)
    # the sign: rails on the floor, half of the letters wrapped
    with w.push(move(0.42, 0.02, -0.46) @ rot_x(-13)):
        w.box('leg', -0.80, 0, -0.035, 0.80, 0.030, 0.0, 0.002); w.box('leg', -0.80, 0.62, -0.035, 0.80, 0.65, 0.0, 0.002)
        for x in (-0.78, 0.0, 0.78):
            w.box('leg', x - 0.015, 0.03, -0.035, x + 0.015, 0.62, -0.005, 0.002)
        for x, mark in ((-0.40, '屋'), (0.40, '上')):
            w.box('signface', x - 0.33, 0.01, 0.0, x + 0.33, 0.64, 0.085, 0.010)
            SIGN.append((w.at @ move(x, 0.325, 0.085), mark))
        for x in (0.18, 0.44, 0.62):      # tape around the wrapped one
            w.box('tape', x - 0.022, 0.004, -0.002, x + 0.022, 0.646, 0.0875)
        w.tube('cable', bend([(-0.70, 0.02, -0.03), (-0.92, 0.0, 0.05), (-1.00, -0.014, 0.25), (-0.86, -0.014, 0.33)], 0.06, 6), 0.0045, 7)
    # mortar in sacks, one open
    for x, y, z, turn, tone in ((0.98, 0, 0.16, 6, '#8a8a84'), (0.99, 0.112, 0.15, -9, '#948f80'), (0.97, 0.224, 0.17, 14, '#8a8a84'), (0.46, 0, 0.22, 74, '#948f80')):
        sack(w, rng, x, y, z, turn, tone)
    pail(w, 0.14, 0.42, 0.14, 0.30, '#0e5038', 0.62, 20); pail(w, -0.16, 0.20, 0.095, 0.20, '#c8c2b0', 0.5, -40)
    # a roller in its tray
    with w.push(move(0.60, 0, 0.60) @ rot_y(-16)):
        m_.tray(w, 'black', -0.15, 0.15, -0.20, 0.20, 0.055, 0.003)
        w.box('paintwet#0e5038', -0.140, 0.006, -0.192, 0.140, 0.010, 0.04)
        with w.push(move(0, 0.052, 0.03) @ rot_z(90)):
            w.lathe('paintwet#0e5038', [(0, -0.115), (0.034, -0.115), (0.037, -0.105), (0.037, 0.105), (0.034, 0.115), (0, 0.115)], 30, crease=40)
        w.tube('bright', bend([(0.118, 0.052, 0.03), (0.150, 0.056, 0.03), (0.150, 0.065, 0.12), (0, 0.072, 0.15), (0, 0.085, 0.22)], 0.02, 4), 0.004, 8)
        w.tube('tone#a81a14', [(0, 0.085, 0.21), (0, 0.105, 0.34)], 0.014, 14)
    # a ladder that folds, standing a bit open
    with w.push(move(-0.50, 0, -0.30) @ rot_y(12)):
        for s, lean in ((1, -11), (-1, 11)):
            with w.push(move(0, 1.52, 0) @ rot_x(lean)):
                for x in (-1, 1):
                    w.beam('alu', (x * 0.20, 0, 0), (x * 0.25, -1.545, 0), 0.022, 0.056, 0.002, up=(0, 0, 1))
                    w.box('black', x * 0.25 - 0.018, -1.552, -0.034, x * 0.25 + 0.018, -1.52, 0.034, 0.004)
                for k in range(5):
                    y = -0.27 - k * 0.27
                    b = 0.20 + 0.05 * -y / 1.545
                    if s > 0:
                        w.box('alu', -b, y - 0.010, -0.035, b, y + 0.010, 0.045, 0.002)
                        for q in range(5):
                            w.box('black', -b + 0.02, y + 0.0098, -0.028 + q * 0.016, b - 0.02, y + 0.0108, -0.023 + q * 0.016)
                    else:
                        w.beam('alu', (-b, y, 0), (b, y, 0), 0.018, 0.018, 0.001)
        w.box('tone#a82a1c', -0.215, 1.515, -0.085, 0.215, 1.545, 0.085, 0.006)
        for x in (-1, 1):
            w.tube('bright', [(x * 0.235, 0.85, 0.126), (x * 0.235, 0.85, -0.126)], 0.004, 8)
        # a helmet and gloves, hung up for the night
        with w.push(move(0.05, 1.546, 0)):
            w.lathe('yellow', m_.soft([(0.135, 0.0), (0.137, 0.006), (0.118, 0.014), (0.112, 0.070), (0.078, 0.120), (0, 0.138)], 2), 40, crease=70)
            w.beam('yellow', (0, 0.118, -0.085), (0, 0.118, 0.085), 0.022, 0.050, 0.006)


def panes(w):
    """The wrap around the second letter."""
    build(Kit())
    m, _ = SIGN[1]
    with w.push(m):
        w.grid('pane', (-0.34, -0.33, 0.006), (0.34, -0.33, 0.006), (-0.34, 0.33, 0.006), 26, 26, bend=lambda p, *_: p + np.stack([0 * p[:, 0], 0 * p[:, 0], 0.006 * np.abs(np.sin(p[:, 0] * 23 + 5 * np.sin(p[:, 1] * 11)) * np.cos(p[:, 1] * 19))], 1))


def age(s):
    import wear as a
    from type import write
    from wear import step
    k_.paint(s, 87)
    t = a.tints(s)
    x, y, z = s.P.T
    s.lay(s.of('leg'), (0.07, 0.072, 0.076), 0.5, 0.5)
    q = s.of('yellow')
    s.lay(q, np.array([0.72, 0.40, 0.035]) * (0.8 + 0.3 * s.noise(0.05, 88))[:, None], 0.45)
    a.chips(s, q, seed=89, much=0.45, size=0.010, thick=0.0001, bare=(0.28, 0.28, 0.28))
    q = s.of('alu', 'bright')
    s.lay(q, np.array([0.56, 0.57, 0.58]) * (0.75 + 0.4 * s.noise(0.03, 90, 3))[:, None], 0.36, 0.95)
    a.scratches(s, q, 260, seed=91, long=0.05)
    s.lay(s.of('drum'), np.array([0.46, 0.035, 0.022]) * (0.8 + 0.3 * s.noise(0.05, 92))[:, None], 0.42)
    a.scratches(s, s.of('drum'), 90, seed=93, long=0.05)
    s.lay(s.of('cable'), (0.022, 0.022, 0.024), 0.55)
    s.lay(s.of('paintwet'), t, 0.16)
    k = s.of('sack')
    weave = s.noise(0.0012, 94, 2)
    s.lay(k, t * (0.72 + 0.35 * s.noise(0.05, 95, 3) + 0.15 * weave)[:, None], 0.92)
    s.high += k * (s.noise(0.022, 96, 3) - 0.5) * 0.004
    for m in SACKS:
        def label(d, w, h):
            d.rectangle((0, 0, w, h), '#c8c4b4'); d.rectangle((0, 0, w, h * 0.30), '#1c3a6a')
            write(d, '速乾モルタル', w / 2, h * 0.045, int(h * 0.18), '#f4f0e4', weight=800, middle=True)
            write(d, '固まる前に考える', w / 2, h * 0.40, int(h * 0.12), '#1a1a1c', weight=700, middle=True); write(d, '40 kg', w / 2, h * 0.60, int(h * 0.28), '#a81a14', weight=800, middle=True)
        s.stamp(a.label(900, 560, label), (m @ np.array([0, 0.115, 0, 1]))[:3], m[:3, 0], -m[:3, 2], 0.36, depth=0.05, rough=0.9, wear=k, steep=0.5)
    white = np.array([0.80, 0.79, 0.74])
    s.lay(s.of('signface'), white * 0.5, 0.35)
    glow = np.zeros((len(s.P), 3), np.float32)
    for i, (m, mark) in enumerate(SIGN):
        face = s.of('signface') * (np.abs((s.P - m[:3, 3]) @ m[:3, 2]) < 0.004)
        def draw(d, w, h, mark=mark, on=i == 0):
            d.rectangle((0, 0, w, h), '#0c2018' if on else '#16181a')
            write(d, mark, w / 2, -h * 0.06, int(h * 0.84), '#9affc8' if on else '#5a6a62', 'yuji-mai', 400, middle=True)
        s.stamp(a.label(1000, 970, draw), m[:3, 3], m[:3, 0], m[:3, 1], 0.645, depth=0.006, rough=0.25, glow=0.85 if i == 0 else 0.0, wear=face)
    s.lay(s.of('lens'), (0.9, 0.9, 0.85), 0.2)
    m_.cards(s)
    drips = step(0.70, 0.74, s.noise(0.02, 97, 3)) * (y < 0.4) * (x > -0.1) * (x < 0.8)
    s.lay(drips * s.of('sack', 'bucket', 'tone') * 0.8, (0.012, 0.09, 0.05), 0.4)
    a.grime(s, 0.6); a.dust(s, 0.6)
    lamp = np.zeros((len(s.P), 3), np.float32)
    for p in LAMP:       # what the lamp does to its own surroundings
        to = np.asarray(p, np.float32) - s.P
        d2 = (to ** 2).sum(1)
        lamp += (0.020 * np.clip((s.G * to).sum(1) / np.sqrt(d2 + 1e-6), 0, 1) / (d2 + 0.03))[:, None] * np.array([1.0, 0.92, 0.74], np.float32)
    lamp *= np.clip(s.color, 0, 1)
    lamp = lamp * (1 - s.of('lens')[:, None]) + s.of('lens')[:, None] * np.array([1.0, 0.94, 0.78])
    s.glow = np.clip(lamp, 0, 1).astype(np.float32) if s.glow is None else np.maximum(s.glow, np.clip(lamp, 0, 1)).astype(np.float32)
