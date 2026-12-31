"""Two 50 kg gas bottles chained to a wall, with the change-over valve. See gas.md."""
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, sag

EYES = [((0.95, 1.55, 2.3), (0.02, 0.72, 0.22), 40), ((0.55, 1.75, 0.95), (0.02, 1.22, 0.18), 50)]
BEVEL = 0.002


def bottle(w, p):
    r = 0.183
    w.lathe(p, [(0.150, 0.0), (0.165, 0.002), (0.165, 0.055)], 40)
    w.lathe(p, [(0.10, 0.035), (0.150, 0.05), (0.176, 0.085), (r, 0.125), (r, 0.40), (r, 0.655), (r + 0.003, 0.659), (r + 0.003, 0.671), (r, 0.675), (r, 1.02), (r, 1.10), (0.176, 1.145), (0.150, 1.180), (0.105, 1.205), (0.045, 1.217), (0.030, 1.222), (0.030, 1.240), (0.0, 1.240)], 48)
    # collar with two windows
    for a in (20, 200):
        w_arc(w, p, 0.105, 1.195, 1.335, a, 140)
    for a in (160, 340):
        w_arc(w, p, 0.105, 1.300, 1.335, a, 40)
    w.lathe('brass', [(0.017, 1.24), (0.017, 1.262), (0.012, 1.264), (0.012, 1.300)], 16)
    with w.push(move(0, 1.278, 0)):
        w.tube('brass', [(0, 0, 0), (0, 0, 0.05)], 0.011, 14)
        with w.push(move(0, 0, 0.045)):
            w.extrude('brass', circle(0.016, 6), 0, 0.018)
    w.lathe('rubber#2f6b3a', [(0.006, 1.300), (0.030, 1.302), (0.033, 1.308), (0.030, 1.316), (0.0, 1.318)], 18)


def w_arc(w, p, r, y0, y1, start, arc):
    k = 18
    a = np.radians(start + np.linspace(0, arc, k + 1))
    for q, s in ((r, 1), (r - 0.004, -1)):
        for i in range(k):
            c = [(q * np.cos(a[j]), y, -q * np.sin(a[j])) for j, y in ((i, y0), (i + 1, y0), (i + 1, y1), (i, y1))]
            n = np.array([[np.cos(a[j]), 0, -np.sin(a[j])] for j in (i, i + 1, i + 1, i)]) * s
            f = [[0, 1, 2], [0, 2, 3]] if s > 0 else [[0, 2, 1], [0, 3, 2]]
            w.add(p, np.array(c), n, np.zeros((4, 2)), f)
    w.tube(p, [((r - 0.002) * np.cos(b), y1, -(r - 0.002) * np.sin(b)) for b in a], 0.0045, 8)


def build(w):
    for x, turn in ((-0.21, 15), (0.21, -35)):
        with w.push(move(x, 0, 0.21) @ rot_y(turn)):
            bottle(w, 'paint#90979a')
    # chain: a link every 28 mm, hooked to the wall on both sides
    for y in (0.92,):
        path = [(-0.46, y + 0.05, 0.0), (-0.40, y, 0.24), (-0.30, y - 0.03, 0.385), (-0.21, y - 0.035, 0.405), (-0.10, y - 0.045, 0.375), (0.0, y - 0.055, 0.345), (0.10, y - 0.045, 0.375), (0.21, y - 0.035, 0.405), (0.30, y - 0.03, 0.385), (0.40, y, 0.24), (0.46, y + 0.05, 0.0)]
        p = np.array(path)
        d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
        n = int(d[-1] / 0.024)
        q = np.stack([np.interp(np.linspace(0, d[-1], n * 2 + 1), d, p[:, k]) for k in range(3)], 1)
        for i in range(n):
            a, m, b = q[2 * i], q[2 * i + 1], q[2 * i + 2]
            t = (b - a) / np.linalg.norm(b - a)
            u = np.cross(t, (0, 1, 0)) if i % 2 else np.cross(t, np.cross(t, (0, 1, 0)))
            u = u / np.linalg.norm(u)
            ang = np.linspace(0, 2 * np.pi, 10, endpoint=False)
            w.tube('steel', [m + t * (0.011 * np.sign(np.cos(k)) * (abs(np.cos(k)) > 0.3) + 0.006 * np.cos(k)) + u * 0.0075 * np.sin(k) for k in ang], 0.0024, 5, closed=True)
    # change-over valve on the wall
    with w.push(move(0, 1.42, 0)):
        w.box('steel', -0.03, -0.10, 0, 0.03, 0.05, 0.004, 0.001)
        with w.push(move(0, 0, 0.004) @ rot_x(90)):
            w.lathe('paint#c8c9c2', [(0.052, 0.0), (0.056, 0.012), (0.056, 0.028), (0.046, 0.042), (0.018, 0.046), (0.018, 0.062), (0, 0.064)], 28)
        w.box('paint#b3261c', -0.006, -0.03, 0.066, 0.006, 0.03, 0.076, 0.002)
        w.tube('brass', [(-0.10, 0, 0.025), (0.10, 0, 0.025)], 0.009, 12)
        w.tube('steel', bend([(0, 0.05, 0.025), (0, 0.55, 0.025), (0.5, 0.55, 0.025)], 0.05, 6), 0.011, 12)
        for s, x, turn in ((-1, -0.21, 15), (1, 0.21, -35)):
            t = np.radians(turn)
            end = (x + 0.06 * np.sin(t), 1.278 - 1.42, 0.21 + 0.06 * np.cos(t))
            w.tube('rubber#c05a1c', bend([(s * 0.10, 0, 0.025), (s * 0.17, 0.0, 0.03), (s * 0.20, 0.03, 0.20), (end[0], 0.0, end[2] + 0.05), (end[0], end[1], end[2] + 0.06), end], 0.05, 6), 0.0075, 10)


def age(s):
    import wear as a
    from wear import step
    from type import write
    p = a.basics(s, 0.36)
    y = s.P[:, 1]
    s.high += 0.0009 * (s.noise(0.05, 7) - 0.5) * p
    body = p * (y < 1.0) * (y > 0.1)
    def words(d, w, h):
        write(d, 'LPガス', w / 2, 0, 150, '#b3241a', middle=True, weight=800)
        write(d, '燃', w * 0.3, 190, 170, '#b3241a', middle=True, weight=800)
        write(d, '火気厳禁', w * 0.62, 225, 84, '#b3241a', middle=True, weight=700)
    rub = step(0.30, 0.45, s.noise(0.02, 128))
    for x, turn in ((-0.21, 15), (0.21, -35)):
        s.stamp(a.label(560, 380, words), (x, 0.84, 0.39), (1, 0, 0), (0, 1, 0), 0.25, depth=0.10, rough=0.4, wear=rub)
        s.stamp(a.label(330, 60, lambda d, w, h: write(d, 'M 38.2  50kg', w / 2, 2, 46, '#26282a', middle=True)), (x, 0.60, 0.39), (1, 0, 0), (0, 1, 0), 0.16, depth=0.10, rough=0.5, wear=rub)
    a.sun(s, 0.6)
    hole = a.chips(s, p, seed=121, much=0.85, size=0.018, thick=0.0002)
    ring = step(0.55, 0.65, np.maximum(np.exp(-((y - 0.665) / 0.02) ** 2), step(0.10, 0.02, y)) * 0.5 + s.noise(0.02, 123) * 0.55) * p
    a.rust(s, ring, 124)
    a.scratches(s, body, 90, seed=125, long=0.10, depth=0.0001, color=np.array([0.20, 0.19, 0.18]))
    a.rust(s, s.of('steel') * step(0.35, 0.5, s.noise(0.02, 126)), 127)
    a.bleed(s, hole + ring * 0.7, 0.12, 0.6)
    a.grime(s, 1.0)
    a.dust(s, 0.9)
