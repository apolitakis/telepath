"""A market seller's place: parts for machines, by the handful. 1.62 x 1.24 x 0.94 m. Buyers at +z, origin in the middle of the counter's top. See parts.md."""
import numpy as np
import stall as m_
from kit import ball, circle, move, rot_x, rot_y, rot_z, rounded, scale

EYES = [((0.75, 0.95, 1.95), (0, 0.42, 0), 46), ((-0.45, 0.66, 1.05), (-0.25, 0.14, 0.05), 46)]
BEVEL = 0.0012
NEAR = 0.02
FAR = 0.12
SCALE = m_.SCALE | {'board': 1.2, 'chip': 1.2, 'drawer': 0.9, 'paint': 0.7, 'wire': 0.5, 'screen': 1.5, 'gold': 1.0, 'led': 1.0, 'brushed': 0.8, 'label': 2.0, 'bin': 0.5}
BOARDS, LEDS = [], []
HUES = ('#0d4a24', '#0c2f5a', '#5a1014', '#161a1c', '#4a3a08')


def board(w, rng, a, b, k):
    """A circuit board of a by b m, face up, with what somebody soldered on it."""
    c = HUES[k % 5]
    w.box(f'board{k:02d}' + c, -a / 2, 0, -b / 2, a / 2, 0.0016, b / 2, 0.0003)
    BOARDS.append((w.at.copy(), a, b, k))
    for i in range(int(a / 0.0042) - 3):
        x = -a / 2 + 0.006 + i * 0.0042
        if abs(x) < a * 0.36:
            w.box('gold', x - 0.0013, -0.0001, b / 2 - 0.007, x + 0.0013, 0.0018, b / 2 + 0.0002)
    taken = []
    def place(u, v, tries=60):
        for _ in range(tries):
            x, z = rng.uniform(-a / 2 + u / 2 + 0.003, a / 2 - u / 2 - 0.003), rng.uniform(-b / 2 + v / 2 + 0.003, b / 2 - v / 2 - 0.009)
            if all(abs(x - p) > (u + r) / 2 + 0.0015 or abs(z - q) > (v + s) / 2 + 0.0015 for p, q, r, s in taken):
                taken.append((x, z, u, v))
                return float(x), float(z)
        return None
    for u, v in ((0.030, 0.030), (0.034, 0.013), (0.024, 0.011), (0.013, 0.013), (0.020, 0.010)):
        at = place(u + 0.006, v + 0.006)
        if at is None:
            continue
        x, z = at
        w.box('chip', x - u / 2, 0.0022, z - v / 2, x + u / 2, 0.0052, z + v / 2, 0.0004)
        for i in range(int(u / 0.0026)):
            q = x - u / 2 + 0.0015 + i * 0.0026
            w.box('pin', q - 0.0006, 0.0016, z - v / 2 - 0.0026, q + 0.0006, 0.0030, z - v / 2, 0)
            w.box('pin', q - 0.0006, 0.0016, z + v / 2, q + 0.0006, 0.0030, z + v / 2 + 0.0026, 0)
    for i in range(7):
        at = place(0.010, 0.010)
        if at:
            r, h = float(rng.choice([0.0032, 0.0045])), float(rng.uniform(0.008, 0.016))
            with w.push(move(at[0], 0.0016, at[1])):
                w.lathe('can' + ('#15171c', '#1c3a6a', '#3a1a4a')[i % 3], [(r, 0), (r, h), (r * 0.9, h + 0.0005)], 12, crease=40)
                w.lathe('pin', [(r * 0.9, h + 0.0005), (0, h + 0.0005)], 12)
    for i in range(26):
        at = place(0.0036, 0.0022)
        if at:
            w.box(('chip', 'tan', 'pin')[i % 3], at[0] - 0.0016, 0.0016, at[1] - 0.0009, at[0] + 0.0016, 0.0028, at[1] + 0.0009, 0)
    at = place(0.022, 0.012)
    if at:
        w.box('plug', at[0] - 0.010, 0.0016, at[1] - 0.005, at[0] + 0.010, 0.0100, at[1] + 0.005, 0.0006)


def coil(w, mat, r, turns, thick, rng):
    """A cable wound up, hanging from its top, with two ties."""
    e = np.linspace(0, turns * 2 * np.pi, turns * 30)
    wob = rng.uniform(0, 6)
    w.tube(mat, [((r + 0.006 * np.sin(t * 0.37 + wob)) * np.sin(t) * 0.86, -r + (r + 0.006 * np.sin(t * 0.41 + wob)) * np.cos(t) - 0.010 * np.cos(t * 0.13), 0.011 * np.sin(t * 0.61 + wob) + 0.004 * np.sin(t * 2.3)) for t in e], thick, 7)
    for a in (0.0, 2.5):
        x, y = r * np.sin(a) * 0.86, -r + r * np.cos(a)
        with w.push(move(x, y, 0) @ rot_z(-np.degrees(a) )):
            w.tube('black', [(0, 0.015 * np.cos(u), 0.019 * np.sin(u)) for u in np.linspace(0, 2 * np.pi, 15)[:-1]], 0.0022, 6, closed=True)


def fan(w, s, mat='paint#16171a'):
    """A case fan, s wide, facing +y."""
    n, h = s / 2, 0.025
    w.box(mat, -n, 0, -n, n, h, -n + 0.004, 0.001); w.box(mat, -n, 0, n - 0.004, n, h, n, 0.001)
    w.box(mat, -n, 0, -n, -n + 0.004, h, n, 0.001); w.box(mat, n - 0.004, 0, -n, n, h, n, 0.001)
    w.lathe(mat, [(n * 0.98, h), (n * 0.94, h), (n * 0.94, 0.002), (n * 1.0, 0.002)][::-1], 40)
    w.lathe(mat, [(n * 0.36, 0.004), (n * 0.36, h - 0.003), (n * 0.30, h - 0.001), (0, h - 0.001)], 30, crease=40)
    for k in range(7):
        a = 2 * np.pi * k / 7
        pts = []
        for r, q, y in ((n * 0.34, 0.0, 0.020), (n * 0.90, 0.16, 0.021), (n * 0.90, 0.80, 0.006), (n * 0.34, 0.62, 0.005)):
            pts.append((r * np.cos(a + q), y, r * np.sin(a + q)))
        w.quad(mat, *pts[::-1]); w.quad(mat, *[(x, y - 0.0012, z) for x, y, z in pts])


def build(w):
    rng = np.random.default_rng(9)
    m_.CARDS.clear(); BOARDS.clear(); LEDS.clear()
    # a cabinet of small drawers, some left open
    x0, x1, z0, z1 = -0.78, -0.10, -0.37, -0.17
    nx, ny, W, H = 8, 7, 0.085, 0.062
    w.box('paint#2a3038', x0, 0, z0, x1, 0.45, z1 - 0.010, 0.004)
    for i in range(nx + 1):
        w.box('paint#2a3038', x0 + i * W - 0.0025, 0, z1 - 0.012, x0 + i * W + 0.0025, 0.45, z1, 0.0006)
    for j in range(ny + 1):
        w.box('paint#2a3038', x0, 0.008 + j * H - 0.0025, z1 - 0.012, x1, 0.008 + j * H + 0.0025, z1, 0.0006)
    for i in range(nx):
        for j in range(ny):
            out = (0.055 if (i, j) in ((2, 5), (6, 3)) else 0.025 if rng.uniform() < 0.10 else float(rng.uniform(0, 0.004)))
            with w.push(move(x0 + (i + 0.5) * W, 0.008 + j * H, z1 - 0.008 + out)):
                c = ('#a8702a', '#8a8f94', '#3a6a8a')[(i * 3 + j) % 3] if (i + j) % 4 == 0 else '#8a929a'
                w.box('drawer' + c, -0.038, 0.005, -0.002, 0.038, 0.056, 0.002, 0.0015)
                w.box('drawer' + c, -0.016, 0.014, 0.002, 0.016, 0.019, 0.012, 0.0015)
                w.box('label', -0.028, 0.034, 0.0021, 0.028, 0.050, 0.0025)
                if out > 0.05:
                    m_.tray(w, 'drawer' + c, -0.036, 0.036, -0.075, 0.0, 0.040, 0.002, 0.006)
                    for _ in range(40):
                        with w.push(move(float(rng.uniform(-0.03, 0.03)), 0.030 + float(rng.uniform(0, 0.008)), float(rng.uniform(-0.070, -0.008))) @ rot_y(float(rng.uniform(0, 360)))):
                            w.box('tan', -0.005, 0, -0.0016, 0.005, 0.003, 0.0016, 0.0005)
    # on top of it: a scope that shows somebody's sleep, and a reel
    with w.push(move(-0.55, 0.45, -0.275) @ rot_y(6)):
        w.box('paint#b8b6a8', -0.15, 0.010, -0.085, 0.15, 0.185, 0.080, 0.006)
        for q in (-0.12, 0.12):
            w.box('black', q - 0.012, 0, -0.07, q + 0.012, 0.012, 0.07, 0.002)
        w.box('black', -0.135, 0.030, 0.0795, 0.035, 0.172, 0.0845, 0.004)
        w.box('screen', -0.124, 0.040, 0.0845, 0.024, 0.162, 0.0850, 0.0002)
        for k, (x, y, r) in enumerate(((0.066, 0.145, 0.013), (0.112, 0.145, 0.013), (0.066, 0.102, 0.010), (0.112, 0.102, 0.010), (0.066, 0.062, 0.007), (0.090, 0.062, 0.007), (0.114, 0.062, 0.007))):
            with w.push(move(x, y, 0.080) @ rot_x(90)):
                w.lathe('black', [(r, 0), (r * 0.94, 0.012), (r * 0.8, 0.014), (0, 0.014)], 24, crease=40)
                w.box('tan', -0.0008, 0.0141, -r * 0.8, 0.0008, 0.0146, 0)
        for x in (0.066, 0.110):
            with w.push(move(x, 0.032, 0.080) @ rot_x(90)):
                w.lathe('brass', [(0.0055, 0), (0.0055, 0.012), (0.003, 0.012), (0.003, 0.004), (0, 0.004)], 16)
        w.tube('wire#16171a', [(0.066, 0.032, 0.092), (0.070, 0.022, 0.15), (0.12, -0.06, 0.18), (0.17, -0.25, 0.17), (0.20, -0.42, 0.20), (0.25, -0.444, 0.26)], 0.0028, 7)
    for k, c in enumerate(('#b0261a', '#d8b02a', '#2a6ab0', '#1f7a3a')):
        with w.push(move(-0.315 + k * 0.060, 0.45 + 0.040, -0.27) @ rot_z(90)):
            for s in (-1, 1):
                w.lathe('paint#d8d4c8', [(0, s * 0.021 - 0.001), (0.040, s * 0.021 - 0.001), (0.040, s * 0.021 + 0.001), (0, s * 0.021 + 0.001)], 32, crease=40)
            w.lathe('wire' + c, [(0.031 + 0.0009 * (i % 2), -0.019 + i * 0.0019) for i in range(21)], 32, crease=90)
    # bins at the front, each with one sort: boards, fans, sockets, keycaps, old lenses
    spots = [(-0.78, -0.42), (-0.41, -0.05), (-0.04, 0.22), (0.23, 0.49), (0.50, 0.79)]
    for k, (a, b) in enumerate(spots):
        c = ('#3a4a5a', '#8a8f92', '#6a2a1a', '#2a3038', '#8a8f92')[k]
        m_.tray(w, 'bin' + c, a, b, 0.12, 0.45, 0.085, 0.007)
        m, half = (a + b) / 2, (b - a) / 2 - 0.015
        if k == 0:
            for i in range(9):
                long, deep = float(rng.uniform(0.20, 0.31)), float(rng.uniform(0.11, 0.17))
                with w.push(move(m + float(rng.normal(0, 0.008)), 0.012 + deep * 0.48, 0.150 + i * 0.029) @ rot_y(float(rng.normal(0, 3))) @ rot_x(66 + float(rng.uniform(0, 10)))):
                    board(w, rng, long, deep, i)
        elif k == 1:
            for i in range(9):
                lay = i // 4
                with w.push(move(m + (-0.085 if i % 2 else 0.080) + float(rng.normal(0, 0.008)), 0.012 + lay * 0.032, 0.205 + (i // 2 % 2) * 0.135 + float(rng.normal(0, 0.008))) @ rot_y(float(rng.normal(0, 14))) @ rot_x(float(rng.normal(0, 5)))):
                    fan(w, (0.120, 0.080, 0.092)[i % 3], ('paint#16171a', 'paint#16171a', 'paint#7a6a4a')[i % 3])
        elif k == 2:
            for i in range(150):
                with w.push(move(m + float(rng.uniform(-half, half)) * 0.92, 0.020 + 0.0004 * i, float(rng.uniform(0.150, 0.420))) @ rot_y(float(rng.uniform(0, 360))) @ rot_x(float(rng.uniform(-50, 50)))):
                    c = ('chip', 'plug', 'tan', 'can#1c3a6a', 'can#15171c')[int(rng.integers(0, 5))]
                    if c.startswith('can'):
                        w.lathe(c, [(0, 0), (0.008, 0), (0.008, 0.024), (0.007, 0.025), (0, 0.025)], 12, crease=40)
                    else:
                        w.box(c, -0.016, 0, -0.005, 0.016, 0.008, 0.005, 0.0008)
                        for q in range(6):
                            for s in (-1, 1):
                                w.box('pin', -0.0135 + q * 0.0054 - 0.0006, -0.005, s * 0.0052 - 0.0003, -0.0135 + q * 0.0054 + 0.0006, 0.003, s * 0.0052 + 0.0003)
        elif k == 3:
            for i in range(170):
                with w.push(move(m + float(rng.uniform(-half, half)) * 0.90, 0.020 + 0.00035 * i, float(rng.uniform(0.150, 0.420))) @ rot_y(float(rng.uniform(0, 360))) @ rot_x(float(rng.uniform(-70, 70)))):
                    c = ('paint#d8d2c0', 'paint#d8d2c0', 'paint#5a5a5c', 'paint#a8281c', 'paint#2a5a8a')[int(rng.integers(0, 5))]
                    w.extrude(c, rounded(0.017, 0.017, 0.0025, 2), 0, 0.006, 0.0012)
                    w.extrude(c, rounded(0.013, 0.013, 0.002, 2), 0.006, 0.0085, 0.0008)
        else:
            for i, (x, z) in enumerate(m_.heap(rng, 20, a + 0.035, b - 0.035, 0.155, 0.415, 0.052)):
                r = float(rng.uniform(0.018, 0.030))
                with w.push(move(x, 0.012 + float(rng.uniform(0, 0.02)), z) @ rot_x(float(rng.normal(0, 16))) @ rot_z(float(rng.normal(0, 16)))):
                    h = float(rng.uniform(0.02, 0.05))
                    w.lathe('paint#16171a', [(0, 0), (r, 0), (r, h * 0.3), (r * 1.06, h * 0.32), (r * 1.06, h * 0.7), (r, h * 0.72), (r, h), (r * 0.86, h), (r * 0.80, h * 0.86)], 26, crease=30)
                    w.lathe('lens', m_.soft([(r * 0.82, h * 0.84), (r * 0.5, h * 0.95), (0, h * 0.98)], 2), 26, crease=80)
    for (a, b), big, small in zip(spots, ('基板 一枚 400', '風 各 250', '一掴み 100', '言葉の粒', '目の前身'), ('中身は保証外', '音あり', '', '百個 300', '各 1200')):
        m_.card(w, (a + b) / 2, 0.085, 0.452, big, small, wide=min(0.16, (b - a) * 0.62), tall=0.055, stem=0.0, lean=-4)
    # between the cabinet and the bins: a mat with the seller's iron, a board half done, a lens on an arm
    w.box('mat', -0.06, 0, -0.34, 0.50, 0.003, 0.08, 0.001)
    with w.push(move(0.14, 0.004, -0.10) @ rot_y(-12)):
        board(w, rng, 0.20, 0.13, 20)
        for k, c in enumerate(('#b0261a', '#16171a', '#d8b02a', '#1f7a3a')):
            e = np.linspace(0, 1, 9)
            w.tube('wire' + c, [(-0.06 + k * 0.03, 0.006 + 0.05 * np.sin(u * 3.0), -0.05 - 0.10 * u + 0.02 * np.sin(u * 5 + k)) for u in e], 0.0011, 5)
    with w.push(move(0.40, 0.003, -0.22)):
        w.lathe('black', [(0, 0), (0.045, 0), (0.046, 0.004), (0.040, 0.012), (0, 0.014)], 30, crease=40)
        w.tube('steel', [(0.022 * np.cos(t), 0.02 + t * 0.0034, 0.022 * np.sin(t)) for t in np.linspace(0, 10 * np.pi, 110)], 0.0015, 5)
        with w.push(move(0, 0.10, 0) @ rot_x(24)):
            w.lathe('brushed', [(0.0015, -0.075), (0.004, -0.060), (0.005, -0.01), (0.011, 0.0), (0.012, 0.012)], 16)
            w.lathe('paint#c8641c', m_.soft([(0.012, 0.012), (0.013, 0.05), (0.010, 0.09), (0.011, 0.14), (0, 0.145)], 2), 20, crease=60)
        w.tube('wire#16171a', [(0, 0.232, 0.055), (0.02, 0.25, 0.02), (0.08, 0.14, -0.06), (0.10, 0.01, -0.10), (0.18, 0.004, -0.12)], 0.0026, 7)
    with w.push(move(0.64, 0, -0.20)):
        w.box('paint#3a3c40', -0.085, 0, -0.10, 0.085, 0.13, 0.08, 0.006)
        w.box('meterface', -0.060, 0.050, 0.0802, 0.060, 0.115, 0.0815, 0.0004)
        for k in range(4):
            with w.push(move(-0.051 + 0.034 * k, 0.025, 0.080) @ rot_x(90)):
                w.lathe(('paint#a8281c', 'black')[k % 2], [(0.008, 0), (0.008, 0.014), (0.006, 0.016), (0, 0.016)], 16, crease=40)
        # a small lamp that blinks on the sockets nobody uses any more
        for k in range(6):
            with w.push(move(-0.06 + k * 0.024, 0.13, 0.03)):
                w.lathe(f'led{k % 3}', m_.soft([(0.0035, 0), (0.0035, 0.006), (0, 0.0095)], 2), 12, crease=80)
    # on the rail: coils of every color, a string of small lamps
    m_.rail(w, 1.20, -0.40, np.linspace(-0.68, 0.68, 8))
    for k, x in enumerate(np.linspace(-0.68, 0.68, 8)):
        with w.push(move(x, 1.150, -0.385) @ rot_y(float(rng.normal(0, 8)))):
            coil(w, 'wire' + ('#16171a', '#a8281c', '#d8d4c8', '#1c4a8a', '#16171a', '#c8901c', '#1f6a3a', '#6a6c70')[k], (0.115, 0.085, 0.10, 0.125, 0.095, 0.085, 0.11, 0.10)[k], (7, 9, 6, 7, 8, 9, 6, 8)[k], (0.0038, 0.0024, 0.0034, 0.0030, 0.0044, 0.0024, 0.0034, 0.0030)[k], rng)
    e = np.linspace(0, 1, 60)
    line = np.stack([-0.78 + 1.56 * e, 1.215 - 0.030 * np.abs(np.sin(e * np.pi * 5)), -0.372 + 0 * e], 1)
    w.tube('wire#16171a', line, 0.0014, 5)
    for k in range(2, 59, 3):
        with w.push(move(*line[k]) @ rot_x(180)):
            w.lathe('black', [(0.0032, -0.002), (0.0032, 0.006)], 10)
            w.lathe(f'led{k // 3 % 3}', m_.soft([(0.0036, 0.006), (0.0042, 0.012), (0, 0.022)], 2), 12, crease=80)


def age(s):
    import wear as a
    from type import write
    from wear import step
    p = a.basics(s, 0.4)
    t = a.tints(s)
    x, y, z = s.P.T
    for m, al, bl, k in BOARDS:
        on = s.of(f'board{k:02d}')
        if not on.any():
            continue
        q = (s.P - m[:3, 3]) @ m[:3, :3]
        s.lay(on, t * (0.8 + 0.3 * s.noise(0.01, 3))[:, None], 0.22)
        # tracks: runs along one way, then the other, in lanes
        u, v = q[:, 0] / 0.0022, q[:, 2] / 0.0022
        cell = np.floor(u / 9) * 7 + np.floor(v / 9) * 13
        flip = (np.sin(cell * 12.9898 + k) * 43758.5453) % 1 > 0.5
        lane = np.where(flip, u, v)
        track = (np.abs(lane % 1 - 0.5) < 0.22) * (((np.sin(np.floor(lane) * 78.233 + np.floor(np.where(flip, v, u) / 9) * 3.7 + k) * 43758.5453) % 1) > 0.35)
        s.lay(on * track * 0.55, t * 2.1 + 0.02, 0.2)
        via = np.hypot(u / 3 % 1 - 0.5, v / 3 % 1 - 0.5) < 0.16
        s.lay(on * via * (((np.sin(np.floor(u / 3) * 12.98 + np.floor(v / 3) * 78.2) * 43758.5) % 1) > 0.72), (0.55, 0.42, 0.18), 0.25, 1.0)
        def silk(d, w, h, k=k):
            d.rectangle((10, 10, w - 10, h - 10), None, '#d8d8d0', 4)
            write(d, ('新月電子', '港南無線', '夜光計器')[k % 3], w * 0.20, h * 0.84, 42, '#e8e8e0', weight=800, middle=True)
            write(d, f'NG-{k * 37 + 104} REV.{"ABCD"[k % 4]}', w * 0.72, h * 0.86, 34, '#e8e8e0', weight=800, middle=True)
        s.stamp(a.label(1000, int(1000 * bl / al), silk), (m @ np.array([0, 0.0016, 0, 1]))[:3], m[:3, 0], -m[:3, 2], al, depth=0.002, rough=0.5, wear=on)
    s.lay(s.of('chip'), (0.014, 0.014, 0.016), 0.45)
    s.lay(s.of('pin'), (0.62, 0.62, 0.60), 0.25, 1.0)
    s.lay(s.of('gold'), (0.80, 0.50, 0.16), 0.22, 1.0)
    s.lay(s.of('can'), t, 0.3)
    s.lay(s.of('tan'), (0.42, 0.28, 0.14), 0.5)
    s.lay(s.of('plug'), (0.55, 0.53, 0.46), 0.5)
    s.lay(s.of('wire'), t, 0.35)
    a.plastic(s, s.of('bin'), 4, 0.55)
    s.lay(s.of('drawer'), t * 0.75, 0.16)
    s.lay(s.of('label'), (0.72, 0.68, 0.56), 0.8)
    code = (np.sin(np.floor(x * 420) * 12.9898 + np.floor(y * 16) * 78.233) * 43758.5453) % 1 > 0.45
    s.lay(s.of('label') * code * (np.abs((y * 1000 - 8) % 62 - 42) < 3.2), (0.03, 0.03, 0.04), 0.8)
    s.lay(s.of('mat'), (0.03, 0.13, 0.12), 0.75)
    line = (np.abs(x * 100 % 2 - 1) < 0.03) | (np.abs(z * 100 % 2 - 1) < 0.03)
    s.lay(s.of('mat') * line * 0.6, (0.20, 0.36, 0.32), 0.7)
    burn = step(0.82, 0.86, s.noise(0.012, 5, 2))
    s.lay(s.of('mat') * burn, (0.02, 0.015, 0.01), 0.6)
    s.lay(s.of('lens'), (0.012, 0.006, 0.030), 0.03)
    s.lay(s.of('lens') * step(0.3, 0.7, s.noise(0.03, 6)) * 0.5, (0.02, 0.10, 0.07), 0.03)
    # the scope's trace
    scr = s.of('screen')
    b = np.radians(6)
    r = np.array([np.cos(b), 0, -np.sin(b)])
    q = (s.P - np.array([-0.55, 0.45, -0.275])) @ r
    h = s.P[:, 1] - 0.45 - 0.101
    grid = (np.abs((q + 0.05) * 1000 % 14.8 - 7.4) < 0.25) | (np.abs(h * 1000 % 15.2 - 7.6) < 0.25)
    breath = 0.026 * np.sin((q + 0.05) * 95) * (0.7 + 0.3 * np.sin(q * 31)) + 0.006 * np.sin(q * 900) * np.exp(-((q + 0.03) / 0.012) ** 2)
    s.lay(scr, (0.003, 0.025, 0.018), 0.08)
    trace = np.exp(-((h - breath) / 0.0011) ** 2)
    led = [s.of('led0'), s.of('led1'), s.of('led2')]
    for m, c in zip(led, ((0.6, 0.05, 0.03), (0.05, 0.5, 0.12), (0.6, 0.35, 0.05))):
        s.lay(m, c, 0.2)
    face = s.of('meterface')
    s.lay(face, (0.02, 0.006, 0.004), 0.1)
    def digits(d, w, hh):
        write(d, '36.6', w / 2, hh * 0.08, int(hh * 0.80), '#ffffff', 'dotgothic16', 400, middle=True)
    pic = a.label(600, 325, digits)
    u, v = np.clip(((x - 0.58) / 0.12 * 600).astype(int), 0, 599), np.clip(((0.115 - y) / 0.065 * 325).astype(int), 0, 324)
    shine = face * pic[v, u, 3]
    s.glow = np.clip((scr * (0.06 + 0.10 * grid + trace))[:, None] * np.array([0.3, 1.0, 0.75]) + shine[:, None] * np.array([1.0, 0.16, 0.06])
                     + led[0][:, None] * np.array([1.0, 0.10, 0.05]) + led[1][:, None] * np.array([0.1, 1.0, 0.25]) + led[2][:, None] * np.array([1.0, 0.55, 0.10]), 0, 1).astype(np.float32)
    m_.cards(s)
    hole = a.chips(s, p * (1 - s.of('bin')), seed=7, much=0.32, size=0.006, thick=0.0001)
    a.scratches(s, p + s.of('bin', 'mat'), 200, seed=8, long=0.03)
    a.grime(s, 0.6)
    a.dust(s, 0.45)


GLOW = 2.2
