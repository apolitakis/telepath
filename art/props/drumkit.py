"""A band's drums in a parking bay, with towels on them so that nobody hears. 2.0 x 1.5 x 1.8 m. The drummer looks toward -z. See garage.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, circle, move, rot_x, rot_y, rot_z

EYES = [((-1.9, 1.5, -2.2), (0, 0.55, 0), 42), ((0.9, 1.5, 1.3), (-0.05, 0.6, -0.1), 46), ((-0.35, 0.85, -1.5), (0, 0.40, -0.4), 50)]
SHELL = '#8a1c2a'


def drum(w, q, h, lugs=8, skin='#e2ded2', shell=SHELL):
    """Stands on y 0, with a hoop and a skin at both ends."""
    w.lathe('lacquer' + shell, [(q, 0.01), (q, h - 0.01)], 56)
    for y, s in ((0, 1), (h, -1)):
        a, b = (y - 0.006, y + 0.028) if s > 0 else (y - 0.028, y + 0.006)
        w.lathe('bright', [(q + 0.002, a), (q + 0.016, a), (q + 0.016, b), (q + 0.002, b)], 56, crease=30)
    w.lathe('paint' + skin, [(q + 0.003, h - 0.002), (0, h - 0.002)], 56); w.lathe('paint' + skin, [(0, 0.002), (q + 0.003, 0.002)], 56)
    for k in range(lugs):
        a = (k + 0.5) * 2 * np.pi / lugs; c, s = np.cos(a), np.sin(a)
        w.tube('bright', [((q + 0.020) * c, 0.004, (q + 0.020) * s), ((q + 0.020) * c, h - 0.004, (q + 0.020) * s)], 0.0032, 7)
        with w.push(move((q + 0.010) * c, h / 2, (q + 0.010) * s) @ rot_y(-np.degrees(a))):
            w.box('bright', -0.010, -min(0.045, h * 0.25), -0.010, 0.014, min(0.045, h * 0.25), 0.010, 0.004)


def cymbal(w, q, tone='brass'):
    w.lathe(tone, [(0, 0.018), (0.052, 0.005), (q * 0.6, -0.002), (q, -0.016), (q, -0.014), (q * 0.6, 0.0), (0.052, 0.008), (0.040, 0.020), (0.016, 0.030), (0, 0.030)], 64, crease=60)
    for k in range(5):
        w.tube(tone, [(t * np.cos(a), 0.0055 - 0.020 * (t / q) ** 1.5, t * np.sin(a)) for t in [q * (0.35 + 0.14 * k)] for a in np.linspace(0, 6.283, 64, endpoint=False)], 0.0012, 5, closed=True)
    w.tube('bright', [(0, -0.03, 0), (0, 0.055, 0)], 0.004, 8); w.lathe('cloth#3a3a3a', [(0.018, 0.030), (0.018, 0.040), (0, 0.040)], 16)


def legs(w, y, spread=0.26, high=0.30, turn=0.0):
    for k in range(3):
        a = np.radians(turn + 120 * k); c, s = np.cos(a), np.sin(a)
        w.beam('bright', (0.014 * c, high, 0.014 * s), (spread * c, 0.018, spread * s), 0.014, 0.005, 0.001); w.beam('bright', (0.014 * c, high * 0.42, 0.014 * s), (spread * 0.55 * c, high * 0.47, spread * 0.55 * s), 0.012, 0.004, 0.001)
        ball(w, 'rubber#141414', 0.016, (spread * c, 0.014, spread * s), 10, (1.3, 0.9, 1.3))
    w.tube('bright', [(0, high * 0.35, 0), (0, y * 0.55, 0)], 0.0125, 12); w.tube('bright', [(0, y * 0.52, 0), (0, y, 0)], 0.0095, 12)
    w.lathe('bright', [(0.018, y * 0.53), (0.018, y * 0.56), (0, y * 0.56)], 14, crease=40)


def towel(w, tone, q, at, turn=0.0, hang=0.12, size=(0.30, 0.22)):
    """Lies over a drum's skin of radius q at height 0 and hangs past its edge."""
    def lay(p, u, t):
        x, z = (u - 0.5) * 2 * size[0], (t - 0.5) * 2 * size[1]; d = np.hypot(x, z); over = np.clip(d - q - 0.014, 0, None)
        k = np.where(d > 1e-6, np.minimum(d, q + 0.018 + 0.10 * over) / np.maximum(d, 1e-6), 1)
        y = 0.012 - over * 0.95 + 0.004 * np.sin(x * 31 + 1) * np.cos(z * 27) + 0.003 * np.sin((x + z) * 47)
        return np.stack([x * k + 0.01 * over * 6 * np.sin(np.arctan2(z, x) * 7), y, z * k], 1)
    with w.push(move(*at) @ rot_y(turn)):
        w.grid('cloth' + tone, (0, 0, 0), (0, 0, 1), (1, 0, 0), 44, 44, bend=lay)


def fill(me, w):
    r = me.rng
    # a rug with a border, taped at the corners
    w.box('cloth#5a2a26', -1.0, 0, -0.95, 1.0, 0.009, 0.95, 0.002)
    for a, tone in ((0.06, '#c8a468'), (0.13, '#22324a'), (0.17, '#c8a468')):
        for s in (-1, 1):
            w.box('cloth' + tone, -1.0 + a, 0.009, s * (0.95 - a) - 0.012, 1.0 - a, 0.0105, s * (0.95 - a) + 0.012); w.box('cloth' + tone, s * (1.0 - a) - 0.012, 0.009, -0.95 + a, s * (1.0 - a) + 0.012, 0.0105, 0.95 - a)
    for x in (-0.55, 0.0, 0.55):
        for z in (-0.55, 0.0, 0.55):
            with w.push(move(x, 0.0095, z) @ rot_y(45)):
                w.box('cloth#c8a468', -0.13, 0, -0.13, 0.13, 0.001, 0.13); w.box('cloth#22324a', -0.10, 0.001, -0.10, 0.10, 0.002, 0.10); w.box('cloth#8a3a2e', -0.05, 0.002, -0.05, 0.05, 0.003, 0.05)
    # the kick lies on its side, a pillow in it, its front says who they are
    with w.push(move(0, 0.30, -0.56) @ rot_x(90)):
        drum(w, 0.28, 0.40, 10)
    for s in (-1, 1):
        w.tube('bright', [(s * 0.25, 0.22, -0.42), (s * 0.40, 0.02, -0.50)], 0.007, 8); ball(w, 'rubber#141414', 0.013, (s * 0.40, 0.020, -0.50), 10)
    me.sign(w, (0, 0.30, -0.5582), 0.40, 0.30, words('#e2ded2', [('無音', 0.06, 0.50, '#16171a', 800), ('THE QUIET LOUD', 0.64, 0.16, SHELL, 800), ('昨日 7時 · Yesterday at 7', 0.84, 0.10, '#16171a', 600)]), face='-z', rough=0.5, mat='plate#e2ded2', thick=0.0008)
    # toms on the kick, snare on a stand, floor tom on its legs
    for s, q in ((-1, 0.135), (1, 0.15)):
        w.tube('bright', bend([(0.03 * s, 0.56, -0.34), (0.03 * s, 0.68, -0.34), (0.14 * s, 0.72, -0.32)], 0.04, 5), 0.010, 10)
        with w.push(move(0.19 * s, 0.66, -0.32) @ rot_x(20) @ rot_z(-7 * s)):
            drum(w, q, 0.20, 6)
            towel(w, '#3a6a8a' if s > 0 else '#d8c8a0', q, (0, 0.202, 0), 20 * s, size=(0.21, 0.18))
    with w.push(move(-0.30, 0, 0.12)):
        legs(w, 0.50, 0.22, 0.24, 20)
        for k in range(3):
            a = np.radians(50 + 120 * k); w.tube('bright', bend([(0, 0.48, 0), (0.17 * np.cos(a), 0.55, 0.17 * np.sin(a)), (0.185 * np.cos(a), 0.60, 0.185 * np.sin(a))], 0.03, 4), 0.006, 8)
        with w.push(move(0, 0.575, 0) @ rot_x(-4)):
            drum(w, 0.178, 0.13, 8, shell='#b8bcbe'); towel(w, '#c8c4b8', 0.178, (0.02, 0.132, 0), 12, size=(0.25, 0.19))
    with w.push(move(0.46, 0, 0.10)):
        for k in range(3):
            a = np.radians(30 + 120 * k); c, s = np.cos(a), np.sin(a); w.tube('bright', bend([(0.222 * c, 0.44, 0.222 * s), (0.222 * c, 0.05, 0.222 * s), (0.25 * c, 0.02, 0.25 * s)], 0.03, 4), 0.006, 8); ball(w, 'rubber#141414', 0.014, (0.25 * c, 0.022, 0.25 * s), 10)
        with w.push(move(0, 0.21, 0)):
            drum(w, 0.20, 0.38, 8); towel(w, '#a84a3a', 0.20, (0, 0.382, 0), -18, size=(0.29, 0.22))
    # hats, a crash, a ride with a crack
    with w.push(move(-0.66, 0, -0.06)):
        legs(w, 0.86, 0.24, 0.28, 70); w.box('bright', -0.045, 0.012, 0.03, 0.045, 0.024, 0.30, 0.004); w.beam('bright', (0, 0.03, 0.28), (0, 0.10, 0.04), 0.07, 0.008, 0.002)
        with w.push(move(0, 0.83, 0)):
            cymbal(w, 0.178)
            with w.push(move(0, -0.026, 0) @ rot_x(180)):
                cymbal(w, 0.178)
    for x, z, y, q, lean, turn in ((-0.52, -0.62, 1.22, 0.205, 16, 30), (0.62, -0.46, 1.10, 0.255, 14, -28)):
        with w.push(move(x, 0, z)):
            legs(w, y, 0.28, 0.32, 15 + turn)
            with w.push(move(0, y, 0) @ rot_y(turn) @ rot_x(lean)):
                cymbal(w, q)
    with w.push(move(0.62, 1.10, -0.46) @ rot_y(-28) @ rot_x(14)):
        w.box('black', 0.13, -0.0100, -0.003, 0.256, -0.0060, 0.002)
    # the pedal, a stool, sticks, a bucket for more sticks, a set list, slippers
    w.box('bright', -0.055, 0.012, -0.13, 0.055, 0.022, 0.12, 0.003); w.beam('bright', (0, 0.030, 0.11), (0, 0.085, -0.10), 0.075, 0.009, 0.002)
    for s in (-1, 1):
        w.tube('bright', [(s * 0.055, 0.02, -0.12), (s * 0.055, 0.24, -0.12)], 0.007, 8)
    w.tube('bright', [(-0.06, 0.24, -0.12), (0.06, 0.24, -0.12)], 0.006, 8); w.tube('bright', [(0, 0.24, -0.12), (0, 0.40, -0.10)], 0.004, 8); ball(w, 'cloth#e8e2d4', 0.030, (0, 0.41, -0.105), 16, (0.8, 1, 0.9))
    with w.push(move(0.02, 0, 0.58)):
        legs(w, 0.46, 0.25, 0.28, 40); w.lathe('leather#1a1a1c', m_.soft([(0.10, 0.455), (0.165, 0.46), (0.175, 0.50), (0.155, 0.525), (0, 0.53)], 2), 40); w.tube('leather#1a1a1c', [(0.172 * np.cos(a), 0.475, 0.172 * np.sin(a)) for a in np.linspace(0, 6.283, 50, endpoint=False)], 0.005, 6, closed=True)
    for a, b in (((-0.02, 0.545, 0.56), (0.14, 0.545, 0.90)), ((0.05, 0.545, 0.55), (-0.03, 0.548, 0.93))):
        a, b = np.array(a), np.array(b); w.tube('wood#c8a070', [tuple(a + (b - a) * t) for t in (0, 0.85, 0.96)], 0.0072, 9, taper=[1, 1, 0.55]); ball(w, 'wood#c8a070', 0.0062, tuple(b), 8, (1, 1, 1.4))
    with w.push(move(0.52, 0.009, 0.62)):
        w.lathe('dot#2a6a9a', [(0.10, 0), (0.125, 0.22), (0.132, 0.222), (0.120, 0.214), (0.096, 0.008), (0, 0.008)], 32, crease=40)
        for k in range(9):
            a = k * 2.4; q = 0.03 + 0.05 * (k % 3) / 2; x, z = q * np.cos(a), q * np.sin(a); w.tube('wood' + ('#c8a070', '#a87a48', '#d8b888')[k % 3], [(x * 0.6, 0.012, z * 0.6), (x * 1.5, 0.36 + 0.02 * (k % 4), z * 1.5)], 0.007, 8)
    with w.push(move(-0.60, 0.011, 0.55) @ rot_y(24) @ rot_x(-90)):
        me.sign(w, (0, 0, 0.0012), 0.21, 0.29, words('#f0ece0', [('今夜の曲 Tonight', 0.05, 0.085, '#16171a', 800), ('1 静かな雨', 0.20, 0.08, '#1c2a6a', 600), ('2 Nobody heard', 0.32, 0.08, '#1c2a6a', 600), ('3 壁の中', 0.44, 0.08, '#1c2a6a', 600), ('4 Hum', 0.56, 0.08, '#1c2a6a', 600), ('5 (think of one)', 0.68, 0.08, '#a81a14', 600)]), face='+z', rough=0.7, mat='plate#f0ece0', thick=0.0006)
    for tone in ('#3a6a8a', '#d8c8a0', '#c8c4b8', '#a84a3a'):
        w.twin('cloth' + tone, 0.0025)


D = Court(fill, 541)
build, age = D.build, D.age
