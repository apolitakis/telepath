"""A mechanic's bench under a board of tools. 1.90 x 2.12 x 0.68 m. Front toward +z, origin: middle of its foot, at its back. See workbench.md."""
import numpy as np
from kit import ball, bend, circle, move, rot_x, rot_y, rot_z, rounded, sag

EYES = [((1.15, 1.75, 2.7), (0, 1.05, 0.25), 42), ((-0.35, 1.50, 1.45), (-0.30, 1.25, 0.2), 42)]
BEVEL = 0.002
NEAR = 0.03
GLOW = 3.0
FAR = 0.14
SCALE = {'board': 0.8, 'hole': 0.3, 'back': 0.2, 'under': 0.3, 'print': 1.6, 'drawer': 0.9, 'led': 0.4}
H = 0.90


def hexagon(r):
    return circle(r, 6, start=np.pi / 6)


def spanner(w, l, r, mat='chrome'):
    """Open at the top, a ring below. Hangs from its ring, in x and y, flat on z = 0."""
    t = 0.0045 + 0.06 * r
    a = np.radians(np.linspace(125, 415, 22))
    jaw = [(r * np.cos(q), r * np.sin(q)) for q in a]
    jaw = [*jaw, (r * 0.52, r * 0.62), (r * 0.52, -r * 0.05), (-r * 0.52, -r * 0.05), (-r * 0.52, r * 0.62)]
    with w.push(move(0, 0, 0)):
        for s in (-1, 1):
            arc = [(s * r * np.cos(q), r * np.sin(q)) for q in np.linspace(-np.pi / 2, 0.95, 10)]
            shape = [*arc, (s * r * 0.50, r * 0.70), (s * r * 0.50, -r * 0.1), (0, -r * 0.1)]
            w.extrude(mat, shape if s > 0 else shape[::-1], 0, t, 0.0008)
    w.box(mat, -r * 0.34, -l, t * 0.25, r * 0.34, -r * 0.8, t * 0.85, 0.001)
    with w.push(move(0, -l - r * 0.55, t / 2)):
        w.tube(mat, [(r * 0.62 * np.cos(q), r * 0.62 * np.sin(q), 0) for q in np.linspace(0, 2 * np.pi, 21)[:-1]], r * 0.26, 8, closed=True)


def driver(w, tone, l, r=0.0032):
    w.lathe(f'tone#{tone}', [(0, 0), (0.010, 0.002), (0.0145, 0.012), (0.0125, 0.030), (0.0155, 0.050), (0.0145, 0.082), (0.008, 0.092), (0.006, 0.094)][::-1] and [(0, -0.094), (0.006, -0.094), (0.008, -0.092), (0.0145, -0.082), (0.0155, -0.050), (0.0125, -0.030), (0.0145, -0.012), (0.010, -0.002), (0, 0)], 18)
    w.tube('chrome', [(0, -0.092, 0), (0, -0.092 - l, 0)], r, 10)
    w.box('chrome', -r * 1.5, -0.102 - l, -0.0008, r * 1.5, -0.090 - l, 0.0008)


def build(w):
    rng = np.random.default_rng(5)
    # a steel frame, a thick wooden top, a rail of drawers, a shelf below
    for x in (-0.90, 0.90):
        for z in (0.06, 0.62):
            w.box('frame', x - 0.025, 0.015, z - 0.025, x + 0.025, H - 0.06, z + 0.025, 0.003)
            w.box('black', x - 0.035, 0, z - 0.035, x + 0.035, 0.015, z + 0.035, 0.002)
        w.box('frame', x - 0.018, 0.16, 0.085, x + 0.018, 0.20, 0.595, 0.002)
    w.box('wood1', -0.95, H - 0.06, 0.0, 0.95, H, 0.34, 0.005)
    w.box('wood2', -0.95, H - 0.06, 0.343, 0.95, H, 0.68, 0.005)
    w.box('under', -0.875, 0.196, 0.05, 0.875, 0.212, 0.63, 0.002)
    for k in range(4):
        y = H - 0.085 - k * 0.118
        w.box('drawer', 0.36, y - 0.106, 0.10, 0.868, y, 0.635, 0.003)
        w.tube('chrome', bend([(0.50, y - 0.040, 0.634), (0.50, y - 0.040, 0.660), (0.73, y - 0.040, 0.660), (0.73, y - 0.040, 0.634)], 0.012, 4), 0.005, 8)
    # the board: holes in rows, a lamp above
    w.box('board', -0.93, 0.90, 0.008, 0.93, 1.98, 0.022, 0.002)
    w.box('frame', -0.95, 0.90, 0.0, -0.91, 2.02, 0.035, 0.003)
    w.box('frame', 0.91, 0.90, 0.0, 0.95, 2.02, 0.035, 0.003)
    w.box('frame', -0.95, 1.98, 0.0, 0.95, 2.02, 0.035, 0.003)
    for s in (-0.7, 0.7):
        w.beam('frame', (s, 2.01, 0.03), (s, 2.08, 0.34), 0.016, 0.012, 0.002)
    w.box('frame', -0.80, 2.075, 0.27, 0.80, 2.115, 0.39, 0.006)
    w.tube('led', [(-0.74, 2.066, 0.33), (0.74, 2.066, 0.33)], 0.013, 12)
    z = 0.022
    # spanners from large to small, each on its hook
    for k in range(10):
        r = 0.032 - 0.0019 * k
        with w.push(move(-0.84 + 0.062 * k - 0.0018 * k * k, 1.90, z + 0.012) @ rot_z(float(rng.normal(0, 1.5)))):
            spanner(w, 0.215 - 0.012 * k, r)
            w.tube('black', [(0, -r * 0.16, -0.014), (0, -r * 0.16, 0.016), (0, r * 0.1, 0.018)], 0.0022, 6)
    # drivers in a rail
    w.box('frame', -0.17, 1.855, z, 0.20, 1.863, z + 0.045, 0.001)
    for k, tone in enumerate(('c8201e', 'c8201e', 'e0a818', 'e0a818', '1c5ab0', '1c5ab0', '1a1a1a', '2a8a4a')):
        with w.push(move(-0.145 + 0.045 * k, 1.945 - 0.004 * (k % 3), z + 0.024)):
            driver(w, tone, 0.07 + 0.016 * ((k * 5) % 6), 0.0026 + 0.0006 * (k % 3))
    # two hammers, a saw, pliers, a big wrench, a caliper, clamps
    for k, (x, tone, hw) in enumerate(((0.30, 'a8743c', 0.115), (0.44, 'c8201e', 0.095))):
        with w.push(move(x, 1.90, z + 0.026)):
            w.tube(f'tone#{tone}', [(0, 0.01, 0), (0, -0.10, 0), (0, -0.20, 0.002), (0, -0.30, 0)], 0.011, 12, taper=[0.9, 0.8, 1.15, 1.25])
            w.box('steel', -hw / 2, -0.016, -0.014, hw / 2 * 0.3, 0.016, 0.014, 0.004)
            with w.push(move(hw / 2 * 0.3, 0, 0) @ rot_z(-90)):
                w.lathe('steel', [(0.011, 0), (0.012, 0.012), (0.018, 0.018), (0.018, 0.032), (0.015, 0.035), (0, 0.035)], 20)
            for s in (-1, 1):
                w.tube('black', [(s * 0.018, -0.022, -0.025), (s * 0.018, -0.022, 0.020), (s * 0.018, -0.012, 0.024)], 0.0024, 6)
    with w.push(move(0.72, 1.88, z + 0.010)):
        w.tube('chrome', bend([(-0.16, -0.085, 0), (-0.16, 0.03, 0), (0.13, 0.03, 0), (0.13, -0.02, 0)], 0.03, 5), 0.0065, 10)
        w.box('steel', -0.165, -0.094, -0.0008, 0.135, -0.082, 0.0008)
        w.extrude('tone#1c5ab0', rounded(0.032, 0.115, 0.012, 5, 0.150, -0.055), -0.010, 0.012, 0.004)
    for k, (x, tone) in enumerate(((-0.82, 'c8201e'), (-0.70, '1c5ab0'), (-0.58, 'e0a818'), (-0.47, '1a1a1a'))):
        with w.push(move(x, 1.47, z + 0.014)):
            for s in (-1, 1):
                w.tube(f'tone#{tone}', [(s * 0.004, -0.035, 0), (s * 0.022, -0.075, 0), (s * 0.026, -0.13, 0), (s * 0.018, -0.175, 0)], 0.0075, 10, taper=[0.7, 1, 1.05, 0.8])
                w.extrude('steel', [(s * 0.001, 0.045), (s * 0.001, -0.005), (s * 0.016, -0.010), (s * 0.016, 0.005), (s * 0.006, 0.045)][:: (1 if s < 0 else -1)], -0.005, 0.005, 0.001)
            with w.push(move(0, -0.022, -0.007) @ rot_x(90)):
                w.lathe('steel', [(0.015, 0), (0.015, 0.013), (0.011, 0.015), (0, 0.015)], 20)
    with w.push(move(-0.28, 1.56, z + 0.014) @ rot_z(3)):
        w.box('tone#c8201e', -0.014, -0.30, -0.007, 0.014, -0.03, 0.007, 0.004)
        w.box('steel', -0.018, -0.03, -0.009, 0.018, 0.045, 0.009, 0.003)
        w.box('steel', -0.045, 0.040, -0.009, 0.010, 0.062, 0.009, 0.003)
        w.box('steel', -0.045, 0.002, -0.008, -0.010, 0.016, 0.008, 0.002)
        with w.push(move(0, -0.012, -0.011) @ rot_x(90)):
            w.lathe('chrome', [(0.014, 0), (0.014, 0.022), (0, 0.022)], 20)
    for k in range(3):
        with w.push(move(0.34 + k * 0.17, 1.50, z + 0.02)):
            w.box('steel', -0.004, -0.26, -0.010, 0.004, 0.02, 0.010, 0.001)
            w.box('tone#c8201e', -0.006, 0.0, -0.012, 0.085, 0.022, 0.012, 0.003)
            y = -0.10 - 0.05 * k
            w.box('tone#c8201e', -0.010, y, -0.013, 0.085, y + 0.020, 0.013, 0.003)
            w.tube('steel', [(0.070, y - 0.075, 0), (0.070, y + 0.045, 0)], 0.005, 8)
            w.tube('wood3', [(0.070, y - 0.175, 0), (0.070, y - 0.12, 0), (0.070, y - 0.075, 0)], 0.014, 12, taper=[0.9, 1.1, 0.8])
    # a fan belt or two, tape, a calendar nobody has turned
    for k, r in enumerate((0.085, 0.066)):
        with w.push(move(0.005 + 0.15 * k, 1.62, z + 0.010 + 0.004 * k)):
            w.tube('belt', [(r * 0.62 * np.cos(q), r * 1.25 * np.sin(q) - 0.08, 0) for q in np.linspace(0, 2 * np.pi, 41)[:-1]], 0.0055, 8, closed=True)
    w.box('print', 0.02, 1.055, z, 0.24, 1.335, z + 0.004, 0.0005)
    # on top: a vise, an engine somebody opened, tins, a radio, a mug, a rag, a lamp on an arm
    with w.push(move(-0.70, H, 0.50)):
        w.lathe('vise', [(0.075, 0), (0.080, 0.012), (0.055, 0.022), (0.045, 0.045), (0, 0.045)], 36)
        w.box('vise', -0.045, 0.040, -0.075, 0.045, 0.085, 0.055, 0.008)
        w.box('vise', -0.065, 0.075, -0.045, 0.065, 0.135, -0.010, 0.006)
        w.box('vise', -0.065, 0.075, 0.035, 0.065, 0.135, 0.075, 0.006)
        w.box('steel', -0.066, 0.112, -0.012, 0.066, 0.137, -0.004, 0.001)
        w.box('steel', -0.066, 0.112, 0.029, 0.066, 0.137, 0.037, 0.001)
        w.tube('chrome', [(0, 0.062, 0.05), (0, 0.062, 0.155)], 0.011, 14)
        w.tube('chrome', [(-0.085, 0.055, 0.143), (0.075, 0.070, 0.143)], 0.0055, 10)
        for x, y in ((-0.085, 0.055), (0.075, 0.070)):
            ball(w, 'chrome', 0.009, (x, y, 0.143), 12)
        w.box('vise', -0.03, 0.045, -0.145, 0.03, 0.075, -0.07, 0.005)
    with w.push(move(-0.08, H, 0.36) @ rot_y(-14)):                         # a small engine: block, fins, a wheel, a tube
        w.box('under', -0.20, 0, -0.15, 0.20, 0.006, 0.17, 0.002)
        w.box('cast', -0.14, 0.03, -0.10, 0.14, 0.12, 0.10, 0.012)
        for sx in (-1, 1):
            with w.push(move(sx * 0.075, 0.118, 0) @ rot_z(-sx * 18)):
                for k in range(8):
                    w.lathe('cast', [(0, 0.014 * k), (0.052, 0.014 * k), (0.053, 0.014 * k + 0.002), (0.052, 0.014 * k + 0.004), (0.036, 0.014 * k + 0.005), (0.036, 0.014 * (k + 1))], 30)
                w.lathe('cast', [(0.045, 0.112), (0.045, 0.130), (0.030, 0.140), (0.012, 0.142), (0.010, 0.155), (0, 0.155)], 26)
                w.tube('wire', bend([(0, 0.155, 0), (0, 0.20, 0.01), (-sx * 0.10, 0.19, 0.06), (-sx * 0.06, 0.02, 0.10)], 0.04, 5), 0.0045, 8)
        with w.push(move(0, 0.085, 0.10) @ rot_x(90)):
            w.lathe('steel', [(0.082, 0), (0.086, 0.004), (0.086, 0.020), (0.078, 0.024), (0.070, 0.012), (0.030, 0.010), (0.026, 0.026), (0, 0.026)], 44)
            for k in range(6):
                with w.push(rot_y(60 * k) @ move(0.050, 0.0105, 0)):
                    w.lathe('black', [(0.010, 0), (0, 0.0006)], 16)
        w.tube('chrome', bend([(0.14, 0.07, 0.02), (0.20, 0.07, 0.02), (0.205, 0.07, -0.10), (0.205, 0.17, -0.12)], 0.03, 5), 0.014, 14)
    for k, (x, zz, tone, h) in enumerate(((0.24, 0.16, '1c5ab0', 0.155), (0.32, 0.20, 'c8201e', 0.120), (0.24, 0.27, 'e0a818', 0.085))):
        with w.push(move(x, H, zz)):
            w.lathe(f'tone#{tone}', [(0, 0), (0.036, 0), (0.036, h), (0.034, h + 0.003), (0, h + 0.003)], 30, crease=40)
            w.lathe('steel', [(0.0372, h - 0.003), (0.0372, h + 0.004), (0.033, h + 0.005), (0.032, h + 0.002)], 30)
    with w.push(move(0.72, H, 0.20) @ rot_y(-16)):                          # a radio with a bent aerial
        w.box('radio', -0.145, 0.006, -0.045, 0.145, 0.165, 0.045, 0.012)
        with w.push(move(-0.065, 0.085, 0.045) @ rot_x(90)):
            w.lathe('grille', [(0.056, 0), (0.054, 0.003), (0, 0.004)], 36)
            w.lathe('chrome', [(0.060, 0), (0.060, 0.005), (0.055, 0.005)], 36)
        w.box('dial', 0.012, 0.100, 0.044, 0.130, 0.140, 0.0475, 0.001)
        for x in (0.040, 0.100):
            with w.push(move(x, 0.058, 0.045) @ rot_x(90)):
                w.lathe('chrome', [(0.017, 0), (0.016, 0.014), (0, 0.015)], 22)
        w.tube('chrome', [(0.13, 0.16, -0.02), (0.15, 0.30, -0.03), (0.19, 0.43, -0.03)], 0.0022, 6)
        w.tube('black', bend([(-0.13, 0.155, 0), (-0.13, 0.19, 0), (0.13, 0.19, 0), (0.13, 0.155, 0)], 0.02, 4), 0.006, 8)
    with w.push(move(0.45, H, 0.52)):
        w.lathe('mug', [(0, 0), (0.036, 0), (0.040, 0.006), (0.041, 0.085), (0.039, 0.088), (0.037, 0.085), (0.036, 0.055), (0, 0.055)], 32)
        w.tube('mug', bend([(0.040, 0.070, 0), (0.066, 0.068, 0), (0.064, 0.025, 0), (0.040, 0.020, 0)], 0.015, 5), 0.005, 8)
    w.grid('rag', (0.52, H + 0.010, 0.655), (0.78, H + 0.010, 0.60), (0.56, H + 0.010, 0.45), 26, 20, bend=lambda p, *_: p + np.stack([0.012 * np.sin(p[:, 2] * 40), 0.010 + 0.010 * np.sin(p[:, 0] * 60 + p[:, 2] * 25) + 0.006 * np.sin(p[:, 2] * 90), 0.01 * np.sin(p[:, 0] * 35)], 1))
    w.tube('frame', [(0.885, H, 0.10), (0.885, H + 0.32, 0.16), (0.80, H + 0.55, 0.36)], 0.007, 8)
    # below: a compressor, a can, a crate of scrap
    with w.push(move(-0.48, 0.212, 0.34)):
        with w.push(move(0, 0.15, 0) @ rot_z(90)):
            w.lathe('tone#c8201e', [(0, -0.28), (0.05, -0.275), (0.10, -0.25), (0.115, -0.21), (0.115, 0.21), (0.10, 0.25), (0.05, 0.275), (0, 0.28)], 36)
        for x in (-0.16, 0.16):
            w.box('black', x - 0.015, 0.0, -0.08, x + 0.015, 0.06, 0.08, 0.004)
        w.box('cast', -0.14, 0.255, -0.055, 0.0, 0.36, 0.055, 0.01)
        with w.push(move(0.08, 0.31, 0) @ rot_z(90)):
            w.lathe('black', [(0, -0.07), (0.055, -0.07), (0.060, -0.06), (0.060, 0.06), (0.055, 0.07), (0, 0.07)], 30)
        with w.push(move(0.20, 0.265, 0.03) @ rot_x(70)):
            w.lathe('chrome', [(0.026, 0), (0.026, 0.014), (0.023, 0.016)], 24)
            w.lathe('grille', [(0.023, 0.014), (0, 0.0142)], 24)
        w.tube('tone#e0a818', bend([(0.24, 0.20, 0.05), (0.29, 0.12, 0.13), (0.27, 0.008, 0.20), (0.10, 0.008, 0.24), (-0.10, 0.008, 0.20), (-0.2, 0.008, 0.25), (-0.30, 0.008, 0.18)], 0.06, 6), 0.0075, 10)
    with w.push(move(0.12, 0.212, 0.34) @ rot_y(12)):
        w.extrude('tone#2a5a38', rounded(0.17, 0.34, 0.03, 6, 0, 0.17), -0.11, 0.11, 0.008)
        w.tube('tone#2a5a38', bend([(0, 0.335, -0.07), (0, 0.375, -0.07), (0, 0.375, 0.05), (0, 0.335, 0.05)], 0.02, 4), 0.008, 10)
        with w.push(move(0, 0.33, 0.085)):
            w.lathe('black', [(0.024, 0), (0.024, 0.026), (0, 0.028)], 20)


def age(s, *_):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    x, y, z = s.P.T
    t = a.tints(s)
    a.boards(s, 'wood', 120, (0.24, 0.155, 0.085), 0.7)
    frame, drawer = s.of('frame'), s.of('drawer')
    s.lay(frame, (0.06, 0.075, 0.085), 0.45)
    s.lay(drawer, (0.34, 0.035, 0.025), 0.30)
    s.lay(s.of('tone'), t, 0.32)
    s.lay(s.of('chrome'), (0.58, 0.585, 0.60), 0.16, 1.0)
    s.lay(s.of('steel'), (0.33, 0.33, 0.34), 0.34, 1.0)
    s.lay(s.of('vise'), (0.045, 0.085, 0.11), 0.42)
    s.lay(s.of('cast'), np.array([0.26, 0.26, 0.255]) * (0.7 + 0.5 * s.noise(0.002, 4, 2))[:, None], 0.5, 0.8)
    s.lay(s.of('belt') + s.of('wire') + s.of('grille'), (0.014, 0.014, 0.015), 0.6)
    mesh = s.of('grille') * (np.sin(x * 2 * np.pi / 0.004) * np.sin(y * 2 * np.pi / 0.004) > 0)
    s.high -= mesh * 0.0006
    s.lay(s.of('radio'), (0.30, 0.27, 0.20), 0.45)
    s.lay(s.of('mug'), (0.66, 0.64, 0.58), 0.12)
    cloth = s.noise(0.0016, 8, 2)
    s.lay(s.of('rag'), np.array([0.30, 0.055, 0.045]) * (0.6 + 0.7 * cloth)[:, None], 0.95)
    s.lay(s.of('under') + s.of('back'), (0.05, 0.052, 0.055), 0.6)
    # the board: pale green, punched every inch, with the outline of what belongs where
    board = s.of('board')
    s.lay(board, np.array([0.21, 0.27, 0.235]) * (0.9 + 0.2 * s.noise(0.05, 5))[:, None], 0.6)
    g = 0.0254
    hole = board * step(0.0034, 0.0028, np.hypot((x / g - np.round(x / g)) * g, (y / g - np.round(y / g)) * g)) * (s.G[:, 2] > 0.5)
    s.lay(hole, (0.006, 0.006, 0.006), 0.9)
    s.high -= hole * 0.002
    def sheet(d, w, h):
        d.rectangle((0, 0, w, h), '#e9e4d2')
        d.rectangle((0, 0, w, h * 0.50), '#1a2030')
        d.ellipse((w * 0.58, 40, w * 0.58 + 170, 210), '#f0dca0')
        d.polygon([(0, h * 0.5), (w * 0.28, h * 0.26), (w * 0.5, h * 0.38), (w * 0.72, h * 0.22), (w, h * 0.42), (w, h * 0.5)], '#3a4660')
        d.polygon([(w * 0.12, h * 0.47), (w * 0.2, h * 0.43), (w * 0.38, h * 0.425), (w * 0.47, h * 0.38), (w * 0.66, h * 0.38), (w * 0.78, h * 0.425), (w * 0.9, h * 0.44), (w * 0.9, h * 0.47)], '#c8201e')
        write(d, '十一月', w / 2, h * 0.515, 74, '#a81a2e', weight=800, middle=True)
        for k in range(30):
            write(d, str(k + 1), 58 + (k % 7) * 76, h * 0.63 + (k // 7) * 66, 42, '#a81a2e' if k % 7 == 0 else '#1a1a1c', weight=600, middle=True)
        d.line((36, h * 0.63 + 150, 250, h * 0.63 + 185), '#1c3a9a', 7)
        d.ellipse((270, h * 0.63 + 126, 350, h * 0.63 + 196), outline='#a81a2e', width=6)
    s.stamp(a.label(580, 740, sheet), (0.13, 1.195, 0.026), (1, 0, 0), (0, 1, 0), 0.22, depth=0.01, rough=0.8, wear=s.of('print'))
    for k, word in enumerate(('工具', '部品', 'ねじ', '秘密')):
        yy = H - 0.085 - k * 0.118 - 0.055
        s.stamp(a.label(260, 110, lambda d, w, h, word=word: (d.rectangle((0, 0, w, h), '#e8e2cc'), write(d, word, w / 2, 8, 82, '#1a1a1c', weight=700, middle=True))), (0.42, yy, 0.635), (1, 0, 0), (0, 1, 0), 0.075, depth=0.01, rough=0.7, wear=drawer)
    s.stamp(a.label(520, 176, lambda d, w, h: (d.rectangle((0, 0, w, h), '#f0d89a'), [d.line((30 + k * 23, 110, 30 + k * 23, 150 if k % 5 else 90), '#3a2a14', 5) for k in range(21)], write(d, 'FM 88 92 96 100', w / 2, 10, 66, '#3a2a14', 'bebas-neue', 400, middle=True), d.line((340, 20, 340, 165), '#c8201e', 8))),
            (0.72 + 0.071 * np.cos(np.radians(-16)) + 0.0475 * np.sin(np.radians(-16)), H + 0.120, 0.20 - 0.071 * np.sin(np.radians(-16)) + 0.0475 * np.cos(np.radians(-16))), (np.cos(np.radians(-16)), 0, -np.sin(np.radians(-16))), (0, 1, 0), 0.118, depth=0.02, rough=0.2, glow=0.35, wear=s.of('dial'))
    led = s.of('led')
    s.lay(led, (0.9, 0.9, 0.9), 0.3)
    s.glow = (s.glow if s.glow is not None else 0) + led[:, None] * np.array([0.85, 0.95, 1.0])
    s.glow = np.clip(s.glow, 0, 1).astype(np.float32)
    glow, s.glow = s.glow, None
    # oil rings, burns and a thousand knocks
    top = s.of('wood') * (s.G[:, 1] > 0.7)
    s.lay(top * step(0.50, 0.72, s.noise(0.10, 51)) * 0.8, (0.018, 0.014, 0.010), 0.35)
    rng = np.random.default_rng(9)
    for _ in range(9):
        cx, cz, r = rng.uniform(-0.85, 0.85), rng.uniform(0.1, 0.62), rng.uniform(0.03, 0.045)
        s.lay(top * np.exp(-((np.hypot(x - cx, z - cz) - r) / 0.0025) ** 2) * 0.7, (0.02, 0.014, 0.010), 0.4)
    a.scratches(s, top, 160, seed=52, long=0.10, depth=0.0003, color=np.array([0.34, 0.25, 0.16]))
    a.chips(s, drawer + frame, 53, 0.35, 0.008, bare=np.array([0.28, 0.28, 0.28]))
    a.chips(s, s.of('tone') + s.of('vise'), 54, 0.45, 0.006, bare=np.array([0.30, 0.30, 0.30]))
    keep = 1 - np.clip(led + s.of('print') * 0.5 + s.of('dial'), 0, 1)
    a.grime(s, 0.8 * keep)
    a.dust(s, 0.35 * keep * (1 - top))
    s.glow = glow
