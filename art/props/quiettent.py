"""Somebody sleeps on this roof in a tent of foil, so that nobody hears them dream. 2.3 x 1.9 x 2.1 m. Open toward -z. See roofs.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z, sag

EYES = [((-1.5, 1.7, -3.0), (0, 0.75, 0), 46), ((0.15, 1.35, -1.9), (0.0, 0.55, 0), 52), ((1.9, 1.9, -1.9), (0.1, 0.9, 0), 46)]
H, W2, Z0, Z1 = 1.62, 0.98, -0.92, 0.95


def crumple(u, t, k=0.0):
    return 0.012 * np.sin(u * 37 + 3 * np.sin(t * 19 + k)) * np.cos(t * 29 + 2 * np.sin(u * 23)) + 0.006 * np.sin(u * 83 + t * 61 + k) + 0.004 * np.cos(u * 131 - t * 97)


def fill(me, w):
    r = me.rng
    # two walls: canvas outside, foil in squares inside
    for s in (-1, 1):
        def wall(p, u, t, s=s, inner=0.0, k=0.0):
            x = s * (W2 * (1 - t)); y = H * t; dip = 0.05 * np.sin(np.pi * t) * np.sin(np.pi * u)
            n = np.array([s * H, W2]) / np.hypot(H, W2); off = -dip - inner + (crumple(u, t, k) if inner else 0.004 * np.sin(u * 26))
            return np.stack([x + n[0] * off, y + n[1] * off, Z0 + (Z1 - Z0) * u], 1)
        a, b = ((0, 0, 1), (0, 1, 0))
        flip = s > 0
        w.grid('cloth#4a5248', (0, 0, 0), *((b, a) if flip else (a, b)), 30, 30, bend=(lambda p, u, t, f=wall: f(p, t, u)) if flip else (lambda p, u, t, f=wall: f(p, u, t)))
        w.grid('foil', (0, 0, 0), *((a, b) if flip else (b, a)), 90, 80, bend=(lambda p, u, t, f=wall: f(p, u, t, inner=0.036, k=1.0)) if flip else (lambda p, u, t, f=wall: f(p, t, u, inner=0.036, k=2.0)))
        # tape along the seams of the foil
        for t in (0.34, 0.67):
            q = np.linspace(0.02, 0.98, 24); P = wall(None, q, np.full(24, t), inner=0.050); Q = wall(None, q, np.full(24, t + 0.030), inner=0.050)
            for i in range(23):
                o = [tuple(P[i]), tuple(P[i + 1]), tuple(Q[i + 1]), tuple(Q[i])]
                w.quad('dot#8a8e90', *(o if flip else o[::-1]))
        # a flap rolled back at the opening
        w.tube('cloth#4a5248', [(s * (W2 - 0.03), 0.05, Z0 - 0.02), (s * 0.5, H * 0.49, Z0 - 0.035), (s * 0.06, H - 0.10, Z0 - 0.02)], 0.034, 14, taper=[1.2, 0.95, 0.7])
        for t in (0.25, 0.55, 0.82):
            w.tube('rope#d8c8a0', [(s * W2 * (1 - t) + 0.043 * np.cos(a), H * t + 0.043 * np.sin(a), Z0 - 0.028) for a in np.linspace(0, 6.28, 14, endpoint=False)], 0.0045, 6, closed=True)
        # ropes to sandbags
        for z in (Z0 + 0.1, Z1 - 0.1):
            w.tube('rope#d8c8a0', [(s * 0.40, H * 0.60, z), (s * 1.13, 0.10, z + 0.05 * np.sign(z))], 0.005, 7)
            with w.push(move(s * 1.13, 0.055, z + 0.05 * np.sign(z)) @ rot_y(float(r.normal(0, 25)))):
                ball(w, 'cloth#a89468', 0.11, (0, 0, 0), 20, (1.1, 0.52, 0.8)); w.tube('cloth#a89468', [(0.10, 0.02, 0), (0.15, 0.04, 0)], 0.022, 10)
    w.poly('foil', [(-W2 + 0.03, 0.0, Z1 - 0.03), (W2 - 0.03, 0.0, Z1 - 0.03), (0, H - 0.03, Z1 - 0.03)][::-1], (0, 0, -1)); w.poly('cloth#4a5248', [(-W2, 0.0, Z1), (W2, 0.0, Z1), (0, H, Z1)], (0, 0, 1))
    # poles, and a bush of wires on top that listens, or keeps others from it
    for z in (Z0, Z1):
        w.tube('wood#a88a5a', [(0, 0 if z > 0 else H - 0.35, z), (0, H + 0.10, z)], 0.016, 12)
    w.tube('wood#a88a5a', [(0, H + 0.005, Z0 - 0.10), (0, H + 0.005, Z1 + 0.10)], 0.018, 12)
    with w.push(move(0, H + 0.02, Z0 + 0.03)):
        w.tube('bright', [(0, 0, 0), (0, 0.42, 0)], 0.008, 10)
        for k, (a, y, l) in enumerate(((10, 0.40, 0.30), (100, 0.34, 0.24), (55, 0.27, 0.27), (150, 0.20, 0.22))):
            c, q = np.cos(np.radians(a)), np.sin(np.radians(a))
            w.tube(('bright', 'brass')[k % 2], [(-l * c, y + 0.03, -l * q), (0, y, 0), (l * c, y + 0.03, l * q)], 0.003, 7)
            for s in (-1, 1):
                ball(w, 'foil', 0.020, (s * l * c, y + 0.03, s * l * q), 10)
        w.tube('brass', [(0.026 * np.cos(a), 0.05 + 0.0032 * a, 0.026 * np.sin(a)) for a in np.linspace(0, 44, 200)], 0.0022, 6)
    # floor, a bed on legs, a sleeping bag somebody has just left
    w.box('dot#8a7454', -W2 + 0.06, 0, Z0 + 0.04, W2 - 0.06, 0.010, Z1 - 0.04, 0.002)
    with w.push(move(0.26, 0, 0.04)):
        for s in (-1, 1):
            w.tube('bright', [(s * 0.31, 0.30, -0.88), (s * 0.31, 0.30, 0.86)], 0.013, 12)
            for z in (-0.60, 0.60):
                w.tube('bright', [(s * 0.31, 0.30, z - 0.1), (s * 0.29, 0.012, z), (s * 0.31, 0.30, z + 0.1)], 0.010, 9)
        w.grid('cloth#5a6a4a', (-0.31, 0.305, 0.86), (0.31, 0.305, 0.86), (-0.31, 0.305, -0.88), 16, 20, bend=lambda p, u, t: p - np.stack([0 * u, 0.035 * np.sin(np.pi * u) * np.sin(np.pi * t) ** 0.3, 0 * u], 1))
        def bag(p, u, t):
            a = np.pi * u; fat = 0.15 * (0.75 + 0.25 * np.sin(np.pi * np.clip(t * 0.9, 0, 1))) + 0.008 * np.sin(t * 44)
            open_ = np.clip((t - 0.72) / 0.28, 0, 1)
            return np.stack([-0.275 * np.cos(a) * (1 - 0.1 * t) + 0.10 * open_ * (u < 0.5), 0.285 + fat * np.sin(a) * (1 - 0.72 * open_ * (u > 0.25)), 0.80 - 1.25 * t + 0.05 * open_ * np.sin(u * 9)], 1)
        w.grid('cloth#c86a2a', (-0.28, 0.30, 0.80), (0.28, 0.30, 0.80), (-0.28, 0.30, -0.45), 40, 70, bend=bag)
        with w.push(move(0, 0.335, -0.66) @ rot_y(5)):
            ball(w, 'cloth#d8d2c4', 0.14, (0, 0.02, 0), 26, (1.35, 0.42, 0.95))
            # the hat: a sieve lined with foil, wires to nowhere
            with w.push(move(0.02, 0.085, -0.01) @ rot_x(-16)):
                w.lathe('inox', [(0.118, 0.0), (0.122, 0.004), (0.112, 0.060), (0.075, 0.105), (0.030, 0.122), (0, 0.124)], 36, crease=70)
                for k in range(60):
                    a, t = k * 2.39996, 0.15 + 0.8 * k / 60; y = 0.118 * t; q = 0.1185 * np.sqrt(max(0.02, 1 - (y / 0.127) ** 2.3))
                    ball(w, 'black', 0.0036, (q * np.cos(a), y + 0.004, q * np.sin(a)), 6, (1, 1, 1))
                for s in (-1, 1):
                    w.tube('brass', [(s * 0.05, 0.11, 0), (s * 0.09, 0.19, 0.01), (s * 0.13, 0.20, 0.0)], 0.0025, 7); ball(w, 'lens#ff5040', 0.009, (s * 0.13, 0.20, 0.0), 12)
                w.tube('cloth#3a3a40', sag((-0.112, 0.006, 0.02), (0.112, 0.006, 0.02), 0.09, 14), 0.006, 8)
    # beside the bed: a radio with a headset, a lamp on a crate, a flask, notes of who came by
    with w.push(move(-0.50, 0.010, -0.36) @ rot_y(14)):
        w.box('wood#9a7a50', -0.20, 0, -0.15, 0.20, 0.26, 0.15, 0.003)
        for y in (0.085, 0.175):
            w.box('black', -0.196, y - 0.006, -0.1508, 0.196, y + 0.006, -0.1495)
        w.box('leather#5a3a24', -0.17, 0.26, -0.07, 0.07, 0.42, 0.05, 0.008); w.box('dot#d8d0b8', -0.155, 0.345, -0.073, 0.055, 0.405, -0.069, 0.002)
        me.sign(w, (-0.05, 0.375, -0.073), 0.20, 0.050, words('#f0d8a0', [('540 · 800 · 1600', 0.12, 0.34, '#16171a', 700), ('隣の考え Neighbors', 0.55, 0.32, '#8a1a14', 700)]), face='-z', glow=0.7, mat='plate#f0d8a0', thick=0.0006)
        for x in (-0.13, -0.05, 0.03):
            with w.push(move(x, 0.300, -0.070) @ rot_x(-90)):
                w.lathe('brass', [(0.019, 0), (0.017, 0.014), (0, 0.015)], 18, crease=40)
        w.tube('bright', [(0.055, 0.42, 0.03), (0.16, 0.80, 0.06)], 0.003, 7)
        with w.push(move(0.135, 0.26, -0.03)):
            w.lathe('lacquer#8a2a1c', [(0.045, 0), (0.048, 0.012), (0.034, 0.030), (0.034, 0.045), (0, 0.045)], 26, crease=40); w.lathe('lens#ffc070', m_.soft([(0.026, 0.046), (0.040, 0.085), (0.026, 0.125)], 2), 24); w.lathe('lacquer#8a2a1c', [(0.030, 0.124), (0.036, 0.130), (0.018, 0.150), (0, 0.152)], 24, crease=40)
            for k in range(4):
                a = k * np.pi / 2 + 0.4; w.tube('bright', [(0.044 * np.cos(a), 0.03, 0.044 * np.sin(a)), (0.049 * np.cos(a), 0.085, 0.049 * np.sin(a)), (0.033 * np.cos(a), 0.128, 0.033 * np.sin(a))], 0.0016, 5)
    me.lamps.append(np.array([-0.38, 0.40, -0.45]))
    with w.push(move(-0.66, 0.010, -0.74)):
        w.lathe('lacquer#2a5a4a', [(0.042, 0), (0.044, 0.004), (0.044, 0.20), (0.034, 0.225), (0.034, 0.23)], 28, crease=40); w.lathe('bright', [(0.036, 0.23), (0.036, 0.285), (0, 0.287)], 26, crease=40)
    with w.push(move(-0.47, 0.010, -0.79) @ rot_y(30)):
        w.lathe('glaze#e8e2d0', [(0.030, 0), (0.038, 0.07), (0.036, 0.07), (0.028, 0.006), (0, 0.006)], 24, crease=40); w.lathe('dot#3a2010', [(0.035, 0.052), (0, 0.052)], 20)
    me.sign(w, (0, H - 0.30, Z0 - 0.075), 0.62, 0.20, words('#c8a878', [('考えごと 禁止', 0.10, 0.46, '#8a1a14', 800), ('No thinking in here', 0.64, 0.24, '#16171a', 700)]), face='-z', rough=0.95, mat='plate#c8a878', thick=0.006)
    for s in (-1, 1):
        w.tube('rope#d8c8a0', [(s * 0.27, H - 0.21, Z0 - 0.075), (0, H + 0.03, Z0 - 0.04)], 0.003, 6)
    # shoes outside, side by side
    for s in (-1, 1):
        with w.push(move(-0.28 + s * 0.065, 0, Z0 - 0.16) @ rot_y(180 + s * 5)):
            ball(w, 'rubber#e8e4d8', 0.05, (0, 0.016, 0), 20, (0.95, 0.32, 2.7)); ball(w, 'cloth#8a2a2c', 0.047, (0, 0.040, 0.045), 20, (0.9, 0.85, 1.75))
            with w.push(move(0, 0.050, -0.065)):
                w.lathe('cloth#8a2a2c', [(0.046, -0.03), (0.044, 0.030), (0.040, 0.032), (0.038, -0.02), (0, -0.02)], 20, crease=50)


D = Court(fill, 532)
build, age = D.build, D.age
