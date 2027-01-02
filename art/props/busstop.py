"""A bus stop: a round sign on a pole, a timetable, and a chair that somebody left. 1.2 x 2.35 x 0.6 m. Front at -z. See sidewalks.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z, sag

EYES = [((-1.7, 1.7, -2.9), (0, 1.05, 0), 46), ((-0.1, 1.5, -1.3), (-0.2, 1.45, 0), 46), ((1.3, 1.1, -1.2), (0.3, 0.4, 0), 44)]
BLUE = '#1c4a9a'


def fill(me, w):
    r = me.rng
    with w.push(move(-0.28, 0, 0)):
        # a foot of concrete with a grip cast in, an old pole, a collar
        w.lathe('plaster#8c8e8a', m_.soft([(0.235, 0), (0.240, 0.03), (0.215, 0.115), (0.070, 0.135), (0, 0.136)], 2), 48, crease=70); w.tube('steel', bend([(-0.07, 0.12, -0.17), (-0.07, 0.17, -0.18), (0.07, 0.17, -0.18), (0.07, 0.12, -0.17)], 0.02, 5), 0.007, 8)
        w.tube('paint#e8e4d8', [(0, 0.12, 0), (0, 2.02, 0)], 0.024, 24); w.lathe('paint' + BLUE, [(0.0245, 0.90), (0.0250, 0.901), (0.0250, 1.02), (0.0245, 1.021)], 24)
        # the round sign, both sides, with a rim
        with w.push(move(0, 2.14, 0) @ rot_x(-90)):
            w.lathe('paint#e8e4d8', m_.soft([(0, -0.016), (0.205, -0.016), (0.213, -0.008), (0.213, 0.008), (0.205, 0.016), (0, 0.016)], 1), 64, crease=60)
            w.lathe('paint' + BLUE, [(0.162, -0.0168), (0.200, -0.0168)], 64); w.lathe('paint' + BLUE, [(0.200, 0.0168), (0.162, 0.0168)], 64)
        for face, s in (('-z', -1), ('+z', 1)):
            me.sign(w, (0, 2.14, s * 0.0166), 0.285, 0.145, words('#e8e4d8', [('バス BUS', 0.06, 0.48, BLUE, 800), ('考古学館前', 0.62, 0.30, '#16171a', 700)]), face=face, rough=0.35, mat='plate#e8e4d8', thick=0.0008)
        # the name of the stop, the timetable in its case, a map of the line
        w.box('paint#e8e4d8', -0.20, 1.72, -0.032, 0.20, 1.895, -0.024, 0.003)
        me.sign(w, (0, 1.8075, -0.0325), 0.385, 0.160, words('#e8e4d8', [('記憶三丁目', 0.06, 0.42, '#16171a', 800), ('Memory 3-chome', 0.54, 0.22, '#16171a', 700), ('次は 忘却 · Next: Oblivion', 0.80, 0.14, BLUE, 700)]), face='-z', rough=0.4, mat='plate#e8e4d8', thick=0.0008)
        w.box('steel', -0.185, 1.10, -0.050, 0.185, 1.69, -0.024, 0.005)
        rows = [('系統 42 · Line 42', 0.02, 0.055, '#ffffff', 800), ('平日 Weekdays', 0.105, 0.036, BLUE, 700)] + [(f'{h}    ' + '  '.join(f'{int(m):02d}' for m in sorted(r.choice(np.arange(2, 59), 3 if h < 21 else 1, replace=False))), 0.165 + 0.049 * k, 0.030, '#16171a' if h < 23 else '#c81c14', 600) for k, h in enumerate(range(9, 24))] + [('最終は覚えていません · The last one is not remembered', 0.930, 0.022, '#c81c14', 700)]
        rows[0] = ('系統 42 · Line 42', 0.02, 0.055, '#16171a', 800)
        me.sign(w, (0, 1.395, -0.0505), 0.345, 0.560, words('#f0ece0', rows), face='-z', glow=0.12, rough=0.15, mat='plate#f0ece0', thick=0.0008)
        for y in (1.20, 1.60, 1.80):
            w.box('steel', -0.034, y - 0.012, -0.030, 0.034, y + 0.012, 0.030, 0.004)
        # a small lamp of its own, run by the sun
        w.box('black', -0.10, 1.935, -0.11, 0.10, 1.945, 0.02, 0.003); w.tube('tube', [(-0.085, 1.930, -0.095), (0.085, 1.930, -0.095)], 0.006, 8); w.box('black', -0.012, 1.915, -0.03, 0.012, 1.940, 0.03, 0.003)
        # cloth tied on by a party that lost
        w.tube('cloth#c8a8b0', [(0.028 * np.cos(a), 0.62 + 0.006 * np.sin(3 * a), 0.028 * np.sin(a)) for a in np.linspace(0, 6.28, 18, endpoint=False)], 0.009, 8, closed=True)
    # the chair: school wood on steel legs, a cushion, an umbrella forgotten on it
    with w.push(move(0.34, 0, 0.06) @ rot_y(-11)):
        for s in (-1, 1):
            w.tube('pipe', bend([(s * 0.185, 0.012, -0.19), (s * 0.170, 0.42, -0.17), (s * 0.170, 0.42, 0.16), (s * 0.185, 0.012, 0.21)], 0.05, 6), 0.0105, 12); w.tube('pipe', bend([(s * 0.165, 0.42, 0.10), (s * 0.165, 0.50, 0.17), (s * 0.160, 0.80, 0.215)], 0.05, 5), 0.0105, 12)
            for z in (-0.19, 0.21):
                with w.push(move(s * 0.185, 0, z)):
                    w.lathe('rubber#1a1a1a', [(0.016, 0), (0.016, 0.022), (0.011, 0.024)], 16, crease=35)
        w.tube('pipe', [(-0.178, 0.20, -0.18), (0.178, 0.20, -0.18)], 0.008, 10); w.tube('pipe', [(-0.178, 0.16, 0.19), (0.178, 0.16, 0.19)], 0.008, 10)
        def seat(p, u, t):
            return p + np.stack([0 * u, -0.012 * np.cos((u - 0.5) * 2.6) * np.cos((t - 0.5) * 2.6), 0 * u], 1)
        for y, f in ((0.452, 1), ):
            w.grid('wood#a87a44', (-0.20, y, 0.19), (0.20, y, 0.19), (-0.20, y, -0.20), 20, 20, bend=seat)
        w.twin('wood#a87a44', 0.011)
        def back(p, u, t):
            return p + np.stack([0 * u, 0 * u, 0.028 * np.cos((u - 0.5) * 2.8)], 1)
        w.grid('wood#a07040', (0.195, 0.62, 0.175), (-0.195, 0.62, 0.175), (0.195, 0.80, 0.205), 20, 8, bend=back); w.twin('wood#a07040', 0.010)
        ball(w, 'cloth#4a5a7a', 0.19, (0, 0.462, -0.01), 30, (0.98, 0.14, 0.92))
        with w.push(move(0, 0.715, 0.2310) @ rot_x(9.5)):
            me.sign(w, (0, 0, 0), 0.20, 0.060, words('#a07040', [('3年B組 忘田', 0.2, 0.6, '#2a1a10', 700)]), face='+z', rough=0.6, mat='plate#a07040', thick=0.0004)
        with w.push(move(0.05, 0.505, -0.02) @ rot_y(64) @ rot_z(90)):
            w.lathe('cloth#16171a', [(0.004, -0.30), (0.018, -0.24), (0.026, -0.05), (0.022, 0.14), (0.012, 0.20)], 20); w.tube('wood#4a2c1c', bend([(0, 0.20, 0), (0, 0.34, 0), (0.05, 0.34, 0), (0.05, 0.28, 0)], 0.022, 6), 0.009, 10)


D = Court(fill, 553)
build, age = D.build, D.age
