"""Behind the sweet counter: waffle irons, tubs of ice, jars of fruit, a clock that is wrong. See court.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court, menu, parfait, soda
from kit import ball, bend, move, rot_x, rot_y, rot_z
from platform_ import dial
from till import W

EYES = [((-1.3, 1.75, -3.6), (0, 1.35, 0), 48), ((-0.5, 1.6, -1.7), (-0.6, 1.25, 0), 50), ((0.9, 1.6, -1.8), (0.8, 1.35, 0), 48)]
PINK, CREAM, MINT = '#d88a9a', '#f0e4d0', '#8ac0ae'


def fill(me, w):
    r = me.rng
    me.frame(w, PINK)
    Y = 0.90
    for k, (a, b, c) in enumerate((('冷', 'Cold', (('ソフト', 'Soft serve', '300'), ('クリームソーダ', 'Cream soda', '420'), ('パフェ', 'Parfait', '640'))),
                                   ('温', 'Warm', (('ホットケーキ', 'Pancakes', '560'), ('五段', 'Five high', '780'), ('ワッフル', 'Waffle', '380'))),
                                   ('懐', 'Dear', (('祖母の味', "Grandma's", '時価'), ('初雪', 'First snow', '時価'), ('夏休み', 'Summer, 1 week', '完売'))))):
        me.sign(w, (-0.70 + k * 0.72, 2.36, -0.352), 0.69, 0.47, menu(a, b, c, ('#dcf0ec', '#fbe8d0', '#f6dce4')[k], '#4a2a30', '#b83a5a'), face='-z', glow=0.20, mat='plate#f4ead2', thick=0.008)
    me.sign(w, (-1.28, 2.36, -0.352), 0.38, 0.47, words('#a83a54', [('甘', 0.06, 0.46, '#ffe8d0', 800), ('Sweet', 0.56, 0.17, '#ffe8d0', 700), ('memories', 0.74, 0.14, '#ffe8d0', 700)], line='#ffe8d0'), face='-z', glow=0.45, mat='plate#a83a54', thick=0.008)
    # tiles on the wall behind it all
    for i in range(24):
        for j in range(8):
            x, y = -1.44 + i * 0.12, 0.92 + j * 0.06
            w.box('tile' + (MINT if (i * 3 + j * 7) % 13 == 0 else CREAM), x + 0.0015 - 0.03 * (j % 2), y + 0.0015, 0.221, x + 0.1185 - 0.03 * (j % 2), y + 0.0585, 0.232, 0.002)
    # two waffle irons, one open with a waffle in it
    for k in range(2):
        with w.push(move(-1.20 + k * 0.36, Y, -0.03)):
            w.box('black', -0.14, 0.0, -0.13, 0.14, 0.055, 0.13, 0.010); w.lathe('bright', [(0.115, 0.055), (0.115, 0.075), (0.108, 0.078), (0, 0.070)], 44, crease=40)
            if k == 0:
                w.lathe('wax#c8862e', [(0.100, 0.070), (0.102, 0.084), (0, 0.086)], 44, crease=50)
                for q in range(7):
                    a = -0.075 + q * 0.025; l = np.sqrt(0.098 ** 2 - a * a)
                    w.box('wax#d89a44', a - 0.005, 0.084, -l, a + 0.005, 0.094, l, 0.002); w.box('wax#d89a44', -l, 0.084, a - 0.005, l, 0.094, a + 0.005, 0.002)
            with w.push(move(0, 0.080, 0.125) @ rot_x(0 if k else -105) @ move(0, 0, -0.125)):
                w.lathe('bright', [(0.108, 0.0), (0.118, 0.003), (0.118, 0.022), (0.09, 0.034), (0, 0.036)], 44, crease=40); w.tube('black', [(0, 0.016, -0.115), (0, 0.016, -0.20)], 0.010, 10)
            me.light(w, (0.105, 0.032, -0.131), '#ff3020' if k else '#30ff70', 0.0045)
    # tubs of ice in a cold well, a scoop in water
    w.box('bright', -0.56, Y, -0.20, 0.34, Y + 0.07, 0.14, 0.005)
    for k, tone in enumerate(('#f4e8c8', '#e890a8', '#6a3a24', '#a8c878', '#c8b0e0', '#f0f0f0')):
        x, z = -0.43 + (k % 3) * 0.285, -0.105 + 0.16 * (k // 3)
        w.box('black', x - 0.130, Y + 0.0705, z - 0.070, x + 0.130, Y + 0.0715, z + 0.070)
        def top(p, s, t, k=k):
            e = np.minimum(np.minimum(s, 1 - s), np.minimum(t, 1 - t)) * 8
            return p + np.stack([0 * s, 0.020 * np.clip(e, 0, 1) * (0.7 + 0.5 * np.sin(s * 9 + k) * np.cos(t * 7 + 2 * k)) + 0.006 * np.sin(s * 40 + 6 * np.sin(t * 5 + k)) * np.clip(e, 0, 1), 0 * s], 1)
        w.grid('wax' + tone, (x - 0.122, Y + 0.074, z + 0.063), (x + 0.122, Y + 0.074, z + 0.063), (x - 0.122, Y + 0.074, z - 0.063), 34, 20, bend=top)
        me.sign(w, (x, Y + 0.035, -0.2005), 0.20, 0.045, words(CREAM, [(('ミルク Milk', '苺 Berry', 'チョコ Choco')[k % 3] if k < 3 else ('抹茶 Matcha', '芋 Yam', '雪 Snow')[k % 3], 0.2, 0.56, '#4a2a30', 700)]), face='-z', mat='plate' + CREAM) if k < 3 else None
    with w.push(move(0.47, Y, -0.06)):
        w.lathe('bright', [(0.055, 0), (0.060, 0.12), (0.063, 0.122), (0.057, 0.12), (0.052, 0.01), (0, 0.01)], 30, crease=40); w.lathe('glaze#8aa0a0', [(0.056, 0.095), (0, 0.095)], 26)
        for s in (0, 1):
            w.tube('bright', [(0.01 * s, 0.03, 0.01), (0.04 + 0.03 * s, 0.24, 0.03 - 0.05 * s)], 0.006, 10)
    # glasses upside down on a cloth, a blender with something pink
    w.box('cloth#c8d8d0', 0.56, Y, -0.18, 0.98, Y + 0.004, 0.14, 0.001)
    for k in range(10):
        with w.push(move(0.61 + (k % 5) * 0.080, Y + 0.004, -0.12 + 0.11 * (k // 5))):
            w.lathe('glaze#7a9094', [(0.033, 0), (0.030, 0.10), (0.022, 0.112), (0.012, 0.114), (0, 0.113)], 24, crease=50)
    with w.push(move(1.13, Y, 0.0)):
        w.box('lacquer' + CREAM, -0.075, 0, -0.085, 0.075, 0.12, 0.085, 0.016); w.lathe('lens#c85a78', [(0.050, 0.125), (0.066, 0.24)], 30); w.lathe('lens#485254', [(0.066, 0.24), (0.073, 0.32)], 30); w.lathe('black', [(0.076, 0.318), (0.076, 0.340), (0.03, 0.346), (0.03, 0.362), (0, 0.363)], 30, crease=40)
        for k in range(4):
            w.box('dot' + ('#c8281c' if k == 0 else '#3a3d44'), -0.05 + k * 0.027, 0.04, -0.088, -0.030 + k * 0.027, 0.062, -0.084, 0.002)
    # a shelf: jars of fruit, syrups with pumps, the two best ones in wax
    w.box('wood#b88a5a', -1.40, 1.50, 0.02, 1.40, 1.525, 0.225, 0.003)
    for k in range(9):
        x, tone = -1.28 + k * 0.155, ('#c82a3a', '#e8a020', '#5a2a6a', '#a8c040', '#e87a50')[k % 5]
        with w.push(move(x, 1.525, 0.125)):
            for j in range(34):
                q, y = j * 2.4, 0.018 + 0.0040 * j
                ball(w, 'wax' + tone, 0.0150, (0.037 * np.cos(q), y, 0.037 * np.sin(q)), 8)
            w.lathe('lens' + tone, [(0.030, 0.004), (0.030, 0.155)], 18); w.lathe('bright', [(0.056, 0.160), (0.056, 0.182), (0.050, 0.186), (0, 0.186)], 30, crease=40); w.lathe('bright', [(0.054, 0), (0.054, 0.005), (0, 0.006)], 30, crease=40)
            me.sign(w, (0, 0.085, -0.0535), 0.062, 0.050, words(CREAM, [(('苺', '桃', '葡萄', '青梅', '杏')[k % 5], 0.06, 0.56, '#4a2a30', 800), (('Berry', 'Peach', 'Grape', 'Plum', 'Apricot')[k % 5], 0.68, 0.22, '#4a2a30', 600)]), face='-z', mat='plate' + CREAM)
    for k in range(5):
        with w.push(move(0.22 + k * 0.10, 1.525, 0.13)):
            w.lathe('lens' + ('#8a4a10', '#c82a3a', '#2a8a4a', '#3a1a0c', '#2a5ac8')[k], m_.soft([(0.032, 0), (0.034, 0.006), (0.034, 0.15), (0.014, 0.19)], 1), 24, crease=60); w.lathe('dot#e8e2d0', [(0.0346, 0.03), (0.0346, 0.10)], 24); w.lathe('black', [(0.018, 0.186), (0.018, 0.205), (0.006, 0.208), (0.006, 0.24), (0, 0.24)], 18, crease=40); w.tube('black', [(0, 0.238, 0), (0, 0.240, -0.035), (0, 0.228, -0.045)], 0.005, 8)
    with w.push(move(0.84, 1.525, 0.13)):
        parfait(w)
    with w.push(move(1.02, 1.525, 0.13)):
        soda(w)
    # the clock, and the apron of whoever is gone
    with w.push(move(1.24, 1.80, 0.222) @ rot_x(-90)):
        w.lathe('lacquer' + PINK, [(0.135, 0), (0.135, 0.030), (0.120, 0.034), (0.118, 0.022)], 52, crease=40)
    me.sign(w, (1.24, 1.80, 0.203), 0.236, 0.236, dial(3, 0), face='-z', disc=True, rough=0.2, mat='plate#f0ece0')
    w.tube('bright', [(1.38, 1.44, 0.222), (1.38, 1.44, 0.19), (1.38, 1.455, 0.185)], 0.005, 8)
    def hang(p, s, t):
        return np.stack([1.38 + (s - 0.5) * (0.03 + 0.17 * np.clip(t * 1.6, 0, 1)), 1.45 - 0.44 * t, 0.195 - 0.020 * np.sin(s * 14 + 2 * t) * t - 0.01], 1)
    w.grid('cloth' + MINT, (1, 0, 0), (0, 0, 0), (1, 1, 0), 30, 16, bend=hang); w.twin('cloth' + MINT, 0.0015)


D = Court(fill, 514)
build, age = D.build, D.age
