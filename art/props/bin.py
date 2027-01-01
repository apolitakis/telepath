"""A public bin: a slatted steel drum with a lid, overfull. 0.5 m wide, 1.0 m high. Front toward +z. See bin.md."""
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z, rounded

EYES = [((0.8, 1.45, 1.5), (0, 0.55, 0), 38), ((0.25, 1.25, 0.85), (0.02, 0.86, 0.1), 46)]
BEVEL = 0.0015
NEAR = 0.03
FAR = 0.3
SCALE = {'case': 0.8, 'liner': 0.5, 'plate': 1.3, 'trash': 1.3, 'black': 0.3}
C = 'case#2c3a36'


def build(w):
    w.lathe(C, [(0.0, 0.0), (0.215, 0.0), (0.222, 0.006), (0.222, 0.050), (0.212, 0.056)], 48)
    w.lathe(C, [(0.212, 0.715), (0.226, 0.720), (0.230, 0.728), (0.230, 0.752), (0.224, 0.760), (0.196, 0.760), (0.194, 0.70)], 48)
    w.lathe(C, [(0.208, 0.38), (0.220, 0.383), (0.220, 0.402), (0.208, 0.405)], 48)
    # slats all round, each a folded strip
    for k in range(26):
        with w.push(rot_y(k * 360 / 26 + 7)):
            w.box(C, -0.0165, 0.045, 0.205, 0.0165, 0.72, 0.2115, 0.002)
    w.lathe('liner#a3adb0', [(0.190, 0.06), (0.192, 0.72)], 40)
    w.lathe('liner#14171a', [(0.190, 0.72), (0.186, 0.62), (0.0, 0.66)][::-1], 40)
    # the bag's edge, folded over the rim
    def edge(p, s, t):
        a = s * 2 * np.pi
        r = 0.241 + 0.006 * np.sin(a * 23) + 0.005 * np.sin(a * 9 + 1) + 0.010 * t
        y = 0.764 - t * (0.085 + 0.022 * np.sin(a * 5) + 0.012 * np.sin(a * 13))
        return np.stack([r * np.cos(a), y, -r * np.sin(a)], 1)
    w.grid('liner#a3adb0', (0, 0, 0), (1.45, 0, 0), (0, -0.09, 0), 220, 8, bend=lambda p, s, t: edge(p, s, 1 - t))
    w.grid('liner#a3adb0', (0, 0, 0), (1.45, 0, 0), (0, -0.09, 0), 220, 3, bend=lambda p, s, t: np.stack([(0.190 + 0.051 * (1 - t) + 0.006 * np.sin(s * 2 * np.pi * 23) * (1 - t)) * np.cos(s * 2 * np.pi), 0.765 + 0.004 * np.sin(np.pi * t) - 0.05 * (t > 0.9), -(0.190 + 0.051 * (1 - t) + 0.006 * np.sin(s * 2 * np.pi * 23) * (1 - t)) * np.sin(s * 2 * np.pi)], 1)[:, :])
    # lid on three posts, with a tray for cigarettes that everybody uses for something else
    for k in range(3):
        a = np.radians(90 + 120 * k)
        w.tube(C, [(0.205 * np.cos(a), 0.74, -0.205 * np.sin(a)), (0.205 * np.cos(a), 0.965, -0.205 * np.sin(a))], 0.011, 12)
    w.lathe(C, [(0.0, 0.955), (0.225, 0.955), (0.238, 0.960), (0.240, 0.972), (0.226, 0.985), (0.130, 1.004), (0.122, 1.004), (0.116, 0.986), (0.0, 0.984)], 48)
    with w.push(move(0, 0.56, 0.218)):
        w.box('plate', -0.075, -0.085, -0.008, 0.075, 0.085, 0.006, 0.002)
    # what wouldn't fit
    from goods import put
    told = []
    for kind, brand, x, y, z, turn, lean in (('can', 'cola', 0.10, 0.765, 0.06, 20, 70), ('pet', 'lemon', -0.09, 0.755, 0.07, -50, 62), ('slim', 'night', 0.03, 0.775, -0.10, 110, 80), ('can', 'grape', -0.05, 0.800, 0.13, 200, 86), ('can', 'mute', 0.07, 1.004 - 0.018, -0.04, 30, 0), ('can', 'melon', 0.36, 0.033, 0.10, 65, 90)):
        try:
            with w.push(move(x, y, z) @ rot_y(turn) @ rot_z(lean)):
                told.append(put(w, kind, brand, len(told) + 1, 20.0 * len(told)))
        except KeyError as e:
            print('no such', e)
    # paper cups with lids, and a crushed bag
    for x, y, z, turn, lean in ((-0.10, 0.775, -0.06, 30, 35), (0.13, 0.770, -0.06, 140, 55), (-0.045, 0.986, 0.03, 0, 0), (0.12, 0.690, 0.10, -60, 62), (-0.15, 0.700, 0.02, 100, 74), (0.02, 0.700, -0.14, 10, 80)):
        with w.push(move(x, y, z) @ rot_y(turn) @ rot_z(lean)):
            w.lathe('trash#e6e1d2', [(0.0, 0.0), (0.029, 0.0), (0.030, 0.003), (0.040, 0.105)], 30)
            w.lathe('trash#2a2522', [(0.042, 0.103), (0.043, 0.108), (0.041, 0.114), (0.036, 0.116), (0.035, 0.122), (0.0, 0.122)], 30)
            w.lathe('trash#8a5a34', [(0.0345, 0.035), (0.0385, 0.080)], 30)
    ball = np.random.default_rng(3)
    for x, y, z, r, c in ((0.0, 0.80, 0.0, 0.062, '#b08a5a'), (-0.33, 0.035, 0.16, 0.036, '#d8d4c8'), (0.01, 0.765, 0.16, 0.040, '#d8d4c8'), (0.13, 0.725, 0.00, 0.045, '#e6dcc0'), (-0.13, 0.715, 0.11, 0.050, '#c9a26a'), (-0.06, 0.720, -0.13, 0.055, '#d8d4c8'), (0.06, 0.700, 0.11, 0.055, '#b08a5a'), (0.11, 0.720, -0.12, 0.045, '#9fb4bc'), (0.27, 0.030, -0.13, 0.030, '#e6dcc0'), (-0.07, 0.700, 0.02, 0.060, '#d8d4c8')):
        pts = []
        u, v = np.meshgrid(np.linspace(0, 2 * np.pi, 25), np.linspace(0, np.pi, 15))
        k = ball.normal(size=(7, 3)) * 2.0
        d = np.stack([np.sin(v) * np.cos(u), np.cos(v), np.sin(v) * np.sin(u)], -1)
        rr = r * (0.84 + 0.34 * np.abs(np.sin(d @ k.T + 0.7)).min(-1) * (1 + 0.2 * np.sin(d @ k[0] * 3)))
        q = (d * rr[..., None]).reshape(-1, 3) + (x, y, z)
        i = (np.arange(14)[:, None] * 25 + np.arange(24)).ravel()
        f = np.concatenate([np.stack([i, i + 1, i + 26], 1), np.stack([i, i + 26, i + 25], 1)])
        t = q[f]
        nn = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
        keep = np.linalg.norm(nn, axis=1) > 1e-10
        t, nn = t[keep], nn[keep] / np.linalg.norm(nn[keep], axis=1)[:, None]
        w.add('trash' + c, t.reshape(-1, 3), np.repeat(nn, 3, 0), t.reshape(-1, 3)[:, :2], np.arange(len(t) * 3).reshape(-1, 3))
    return told


def age(s, told):
    import wear as a
    from wear import step
    from type import write
    from goods import print_all
    a.basics(s)
    print_all(s, told, 0.8)
    y = s.P[:, 1]
    p = s.of('case')
    a.enamel(s, p, 2, 0.34)
    s.lay(s.of('liner'), a.tints(s), 0.28)
    s.high += s.of('liner') * (s.noise(0.012, 5, 4) - 0.5) * 0.004
    s.lay(s.of('trash'), a.tints(s), 0.75)
    s.lay(s.of('plate'), '#e9e6da', 0.35)
    def plate(d, w, h):
        d.rectangle((0, 0, w, h), '#0c6a5a')
        d.ellipse((150, 40, 290, 180), '#ffffff')
        d.ellipse((196, 58, 232, 94), '#0c6a5a')
        d.line((214, 94, 214, 140), '#0c6a5a', 16); d.line((214, 104, 250, 126), '#0c6a5a', 10)
        write(d, 'ゴミ', w / 2, 200, 120, '#ffffff', weight=800, middle=True)
        write(d, '捨てたい記憶は窓口へ', w / 2, 370, 40, '#bfe6dc', weight=700, middle=True)
        write(d, 'SHINGETSU CITY', w / 2, 430, 46, '#ffffff', 'bebas-neue', 400, middle=True)
    s.stamp(a.label(440, 500, plate), (0, 0.56, 0.224), (1, 0, 0), (0, 1, 0), 0.148, depth=0.004, rough=0.35)
    for text, at_, g, ink, f in (('I HEARD THAT', (0.10, 0.44, 0.19), '#f2f2ea', '#c3161c', 'bebas-neue'), ('モグラ通信', (-0.10, 0.28, 0.19), '#7a1f5c', '#f2f2ea', 'reggae-one')):
        n = np.array([at_[0], 0, at_[2]]); n /= np.linalg.norm(n)
        s.stamp(a.label(420, 160, lambda d, w, h: write(d, text, w / 2, 32, 72, ink, f, 400, middle=True), g, 12), at_, (n[2], 0, -n[0]), (0, 1, 0), 0.085, rough=0.5, wear=step(0.28, 0.40, s.noise(0.012, 117)), depth=0.03)
    # thin slats count as all edge, and they aren't
    s.edge *= 0.5
    clean = s.of('liner')[:, None] * 0.8
    was = s.color.copy()
    hole = a.chips(s, p, seed=71, much=0.8, size=0.010, thick=0.0002)
    rot = step(0.56, 0.66, 0.5 * step(0.20, 0.0, y) + 0.3 * s.hollow + 0.45 * s.noise(0.02, 73)) * p
    a.rust(s, rot, 74)
    a.bleed(s, hole + rot, 0.10, 0.8)
    a.grime(s, 1.1)
    # coffee ran down the front once
    s.lay(step(0.5, 0.7, s.noise(0.012, 75, 3, stretch=(1, 0.06, 1))) * step(0.3, 0.72, y) * p * 0.5, (0.05, 0.028, 0.012), 0.3)
    a.dust(s, 0.5)
    # rust doesn't stick to plastic
    s.color = s.color * (1 - clean) + was * clean
