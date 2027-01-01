"""A fan that turns its head on the wall. 0.42 x 0.56 x 0.40 m. Origin: middle of its plate, on the wall, looks toward +z. See wallfan.md."""
import numpy as np
from kit import ball, bend, circle, move, rot_x, rot_y, rot_z, rounded

EYES = [((0.45, 0.05, 1.3), (0, 0.06, 0.2), 40), ((-0.9, 0.25, 0.75), (0, 0.05, 0.16), 40)]
BEVEL = 0.001
NEAR = 0.015
FAR = 0.3
SCALE = {'plastic': 1.0, 'blade': 1.0, 'wire': 0.45, 'cord': 0.4, 'logo': 1.6, 'black': 0.5}


def build(w):
    cream = 'plastic#cfc7ae'
    w.extrude(cream, rounded(0.105, 0.17, 0.014, 5, 0, -0.10), 0, 0.022, 0.003)
    for k, c in enumerate(('a81a14', 'e8e2d0', 'e8e2d0', 'e8e2d0')):
        w.extrude(f'plastic#{c}', rounded(0.015, 0.010, 0.002, 3, -0.030 + k * 0.020, -0.155), 0.022, 0.029, 0.001)
    w.tube(cream, bend([(0, -0.09, 0.015), (0, -0.09, 0.070), (0, 0.00, 0.100)], 0.03, 6), 0.017, 18)
    for x in (-0.028, 0.028):
        pts = [(x, -0.18, 0.016)] + [(x + 0.003 * np.sin(q * 0.7 + x * 90), -0.18 - q * 0.014, 0.016 + 0.002 * q) for q in range(1, 11)]
        w.tube('cord', pts, 0.0008, 5)
        ball(w, 'plastic#a81a14' if x < 0 else 'plastic#2c5a8a', 0.0065, pts[-1], 12, (1, 1.3, 1))
    w.tube('cord', [(0.045, -0.13, 0.010), (0.075, -0.16, 0.006), (0.080, -0.22, 0.005), (0.080, -0.34, 0.005)], 0.0032, 8)
    with w.push(move(0, 0.06, 0.10) @ rot_y(-16) @ rot_x(9)):
        with w.push(rot_x(90)):
            w.lathe(cream, [(0, -0.060), (0.034, -0.060), (0.050, -0.045), (0.056, -0.010), (0.056, 0.040), (0.050, 0.055), (0, 0.055)], 36)
        for k in range(9):
            a = np.radians(k * 40)
            with w.push(rot_z(k * 40) @ move(0, 0.038, -0.0605)):
                w.box('black', -0.002, -0.010, 0, 0.002, 0.008, 0.0004)
        # three blades with a twist, like old ones have
        for k in range(3):
            def blade(p, s, t):
                # s: across the blade, t: from hub to tip
                r = 0.026 + t * 0.132
                half = np.radians(46) * (0.55 + 0.75 * np.sin(np.pi * np.clip(t * 0.72 + 0.16, 0, 1))) * np.sqrt(np.clip(1.03 - t ** 6, 0, 1))
                a = (s - 0.5) * 2 * half * 0.72 + 0.35 * t
                return np.stack([r * np.sin(a), r * np.cos(a), 0.092 - (s - 0.5) * 0.050 * (1 - 0.35 * t)], 1)
            with w.push(rot_z(k * 120 + 12)):
                w.grid(f'blade{k}', (0, 0, 0), (1, 0, 0), (0, 1, 0), 16, 16, bend=blade)
        with w.push(rot_x(90)):
            w.lathe('plastic#3a5a78', [(0.030, 0.066), (0.031, 0.104), (0.026, 0.114), (0, 0.118)], 28)
            w.tube('steel', [(0, 0.05, 0), (0, 0.13, 0)], 0.004, 8)
        # the cage
        R = 0.172
        def ring(r, z, thick, n=64):
            q = np.linspace(0, 2 * np.pi, n + 1)
            w.tube('wire', [(r * np.cos(u), r * np.sin(u), z) for u in q], thick, 6)
        ring(R, 0.088, 0.0035); ring(R, 0.094, 0.0035)
        ring(0.112, 0.1365, 0.0015, 48); ring(0.052, 0.1455, 0.0018, 36); ring(0.052, 0.048, 0.0018, 36)
        for k in range(60):
            a = k * np.pi / 30
            arc = lambda z0, z1: [(r * np.cos(a + tw), r * np.sin(a + tw), z) for r, z, tw in z0 + z1]
            w.tube('wire', [((0.050 + (R - 0.050) * u) * np.cos(a), (0.050 + (R - 0.050) * u) * np.sin(a), 0.094 + 0.052 * np.sqrt(max(0, 1 - u ** 3.2))) for u in np.linspace(0, 1, 11)], 0.00105, 5)
            if k % 2 == 0:
                w.tube('wire', [((0.050 + (R - 0.050) * u) * np.cos(a), (0.050 + (R - 0.050) * u) * np.sin(a), 0.088 - 0.040 * np.sqrt(max(0, 1 - u ** 3.2))) for u in np.linspace(0, 1, 9)], 0.00105, 5)
        with w.push(move(0, 0, 0.144)):
            w.extrude('logo', circle(0.050, 40), 0, 0.005, 0.0015)
        # a ribbon that shows the wind
        for k, c in enumerate(('c3161c', 'e8e2d0')):
            with w.push(move(-0.03 + 0.055 * k, -0.118, 0.140)):
                w.grid(f'ribbon{k}#{c}', (-0.004, -0.13, 0), (0.004, -0.13, 0), (-0.004, 0, 0), 2, 18, bend=lambda p, s, t, k=k: p + np.stack([0.006 * np.sin(5 * t + k), 0.045 * (1 - t) ** 2, 0.10 * (1 - t) ** 1.2 + 0.008 * np.sin(11 * (1 - t) + k)], 1))
    for k in range(3):
        w.twin(f'blade{k}', 0.0018)
    for k, c in enumerate(('c3161c', 'e8e2d0')):
        w.twin(f'ribbon{k}#{c}', 0.0004)


def age(s):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    x, y, z = s.P.T
    t = a.tints(s)
    a.plastic(s, s.of('plastic'), 91, 0.45)
    s.lay(s.of('blade'), (0.10, 0.20, 0.30), 0.3)
    s.lay(s.of('ribbon'), t, 0.5)
    s.lay(s.of('wire'), (0.50, 0.50, 0.48), 0.32, 0.9)
    s.lay(s.of('cord'), (0.42, 0.38, 0.30), 0.7)
    s.lay(s.of('logo'), '#3a5a78', 0.3)
    m = np.eye(4)
    from kit import move as mv, rot_x as rx, rot_y as ry
    m = mv(0, 0.06, 0.10) @ ry(-16) @ rx(9)
    def badge(d, w, h):
        d.ellipse((8, 8, w - 8, h - 8), '#2c4a68', '#d8d2be', 14)
        write(d, 'そよ風', w / 2, 120, 130, '#f2ecd8', 'mochiy-pop-one', 400, middle=True)
        write(d, 'ELECTRIC FAN', w / 2, 300, 50, '#f2ecd8', 'bebas-neue', 400, middle=True)
    s.stamp(a.label(500, 500, badge), (m @ np.array([0, 0, 0.149, 1]))[:3], m[:3, 0], m[:3, 1], 0.096, depth=0.004, rough=0.3, wear=s.of('logo'))
    # forty summers of frying: dust that sticks, thickest at the front edge of every blade and on top of the wires
    fur = s.of('wire') * step(-0.2, 0.9, s.G[:, 1]) * 0.75 + s.of('blade') * (0.30 + 0.6 * step(0.35, 0.95, s.edge))
    s.lay(fur * (0.45 + 0.6 * s.noise(0.008, 92, 4)), (0.095, 0.075, 0.050), 0.92)
    s.lay(s.of('plastic') * step(0.3, 0.95, s.noise(0.05, 93, 4)) * 0.28, (0.34, 0.24, 0.10), 0.5)
    a.grime(s, 0.7)
    a.dust(s, 1.3)
