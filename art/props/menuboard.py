"""A folding board with chalk in front of a bar, a lamp clipped to it, a pot of flowers. 0.95 x 1.2 x 0.6 m. Front at -z. See sidewalks.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z, sag

EYES = [((-1.1, 1.3, -1.9), (0, 0.55, 0), 42), ((0.1, 1.0, -1.15), (0, 0.72, -0.1), 46), ((1.0, 0.8, -1.0), (0.34, 0.30, 0), 46)]
CHALK, PINK, GOLD = '#e8e6dc', '#f09ab0', '#f0cc60'


def leaf(w, at, way, long, wide, tone='#2a6a30', droop=0.5, folds=0.0):
    """One blade from `at`, `way` in degrees around y."""
    def lie(p, u, t):
        x = (u - 0.5) * wide * np.sin(np.pi * np.clip(t * 0.94 + 0.03, 0, 1)) ** 0.7 * (1 + folds * np.abs(np.sin(t * 15)))
        return np.stack([x, long * (0.55 * t - droop * t * t) + 0.25 * np.abs(x), long * t * 0.9], 1)
    with w.push(move(*at) @ rot_y(way)):
        w.grid('green' + tone, (0, 0, 0), (0, 0, 1), (1, 0, 0), 6, 2, bend=lambda p, u, t: lie(p, t, u))


def fill(me, w):
    r = me.rng
    board = [('本日のおすすめ', 0.035, 0.088, GOLD, 800), ("Today's pour", 0.130, 0.048, GOLD, 700), ('——————', 0.180, 0.036, CHALK, 600), ('月光サワー 640', 0.225, 0.066, CHALK, 700), ('Moonlight sour', 0.292, 0.040, CHALK, 600), ('後悔 水割り 480', 0.355, 0.066, CHALK, 700), ('Regret, with water', 0.422, 0.040, CHALK, 600), ('冷やしトマト 380', 0.485, 0.066, CHALK, 700), ('Cold tomato', 0.552, 0.040, CHALK, 600), ('昨夜の残り物 200', 0.615, 0.066, CHALK, 700), ("Last night's leftovers", 0.682, 0.040, CHALK, 600), ('一杯目は忘れます', 0.775, 0.062, PINK, 800), ('You forget the first one', 0.845, 0.040, PINK, 700), ('18:00 — 記憶の限り', 0.915, 0.044, CHALK, 600)]
    for s in (-1, 1):
        with w.push(move(0, 1.10, 0) @ rot_y(0 if s < 0 else 180) @ rot_x(13)):
            for x in (-0.28, 0.25):
                w.box('wood#4a2e1e', x, -1.118, -0.012, x + 0.030, 0.0, 0.016, 0.003)
            for y in (-0.03, -0.96):
                w.box('wood#4a2e1e', -0.25, y, -0.012, 0.25, y + 0.030, 0.016, 0.003)
            w.box('dot#1c2422', -0.25, -0.93, -0.002, 0.25, -0.03, 0.008, 0.001)
            me.sign(w, (0, -0.48, -0.0026), 0.49, 0.89, words('#1c2422', board if s < 0 else [('やってます', 0.18, 0.13, GOLD, 800), ('We are open', 0.33, 0.07, GOLD, 700), ('たぶん', 0.52, 0.12, CHALK, 800), ('Probably', 0.66, 0.07, CHALK, 700)]), face='-z', rough=0.95, mat='plate#1c2422', thick=0.0006)
            # a shelf for chalk
            w.box('wood#4a2e1e', -0.20, -0.975, -0.050, 0.20, -0.962, -0.010, 0.002)
            if s < 0:
                for x, tone in ((-0.15, CHALK), (-0.07, PINK), (0.02, GOLD)):
                    w.tube('dot' + tone, [(x, -0.955, -0.032), (x + 0.052, -0.955, -0.026 - 0.01 * (x > 0))], 0.0055, 10)
                w.box('cloth#5a6a72', 0.10, -0.962, -0.046, 0.17, -0.930, -0.014, 0.006)
    for x in (-0.20, 0.20):
        w.tube('bright', [(x - 0.02, 1.098, 0), (x + 0.02, 1.098, 0)], 0.008, 10)
    for x in (-0.265, 0.265):
        w.tube('steel', sag((x, 0.42, -0.155), (x, 0.42, 0.155), 0.05, 20), 0.0028, 6)
    # the lamp: a clip, a neck, a shade of tin with a warm bulb in it
    w.box('black', -0.245, 1.075, -0.026, -0.205, 1.125, 0.026, 0.004); w.tube('black', bend([(-0.225, 1.12, 0), (-0.225, 1.25, 0.0), (-0.20, 1.27, -0.24)], 0.08, 9), 0.0065, 10)
    with w.push(move(-0.198, 1.262, -0.255) @ rot_x(20)):
        w.lathe('lacquer#2a3a34', m_.soft([(0.070, -0.065), (0.060, -0.030), (0.022, 0.0), (0.014, 0.022), (0, 0.024)], 2), 36, crease=70); w.lathe('dot#f0e6d0', m_.soft([(0.018, -0.004), (0.057, -0.032), (0.068, -0.065)], 2), 36, crease=70)
    with w.push(move(-0.198, 1.262, -0.255) @ rot_x(20)):
        me.light(w, (0, -0.038, 0), '#ffd8a0', 0.026)
    me.lamps.append(np.array([-0.198, 1.20, -0.27]))
    # the flowers: a pot in a tin, leaves, blooms in two tones, a name on a stick
    with w.push(move(0.36, 0, -0.06)):
        w.lathe('galv', m_.soft([(0, 0.0), (0.085, 0), (0.088, 0.004), (0.112, 0.185), (0.118, 0.190), (0.116, 0.196), (0.106, 0.190)], 1), 40, crease=60); w.lathe('dot#2c2018', [(0.107, 0.172), (0, 0.178)], 30)
        for k in range(58):
            a = k * 137.5; q = np.radians(a); d = 0.085 * np.sqrt((k + 0.5) / 58); leaf(w, (d * np.sin(q), 0.172, d * np.cos(q)), a, 0.13 + 0.05 * (k % 3), 0.042, ('#2a6a30', '#3a7a3a', '#22562a')[k % 3], 0.25)
        for k in range(17):
            a = np.radians(k * 137.5 + 20); d = 0.125 * np.sqrt((k + 0.5) / 17); top = (d * np.sin(a), 0.335 - 0.7 * d + float(r.uniform(-0.02, 0.02)), d * np.cos(a))
            w.tube('green#4a7a34', [(d * 0.5 * np.sin(a), 0.175, d * 0.5 * np.cos(a)), (d * 0.9 * np.sin(a), 0.26, d * 0.9 * np.cos(a)), top], 0.0022, 5)
            with w.push(move(*top) @ rot_y(float(np.degrees(a))) @ rot_x(float(260 * d))):
                tone = ('#e8a0c0', '#f4e8ec', '#c84a80')[k % 3]
                for j in range(6):
                    with w.push(rot_y(60 * j) @ rot_x(-16)):
                        ball(w, 'cloth' + tone, 0.019, (0, 0.002, 0.018), 9, (0.62, 0.16, 1.0))
                ball(w, 'dot#e8b020', 0.0072, (0, 0.006, 0), 8)
        w.tube('wood#c8a878', [(0.06, 0.17, -0.07), (0.064, 0.30, -0.085)], 0.0035, 6)
        with w.push(move(0.064, 0.30, -0.087) @ rot_y(10)):
            me.sign(w, (0, 0, -0.002), 0.085, 0.045, words('#e8e0cc', [('水を下さい', 0.10, 0.40, '#16171a', 700), ('Water me', 0.56, 0.28, '#16171a', 700)]), face='-z', rough=0.7, mat='plate#e8e0cc', thick=0.002)


D = Court(fill, 555)
build, age = D.build, D.age
