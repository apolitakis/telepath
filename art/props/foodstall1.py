"""The noodle counter of the food court: wax food under a lamp, trays, pagers. See court.md."""
import numpy as np
import stall as m_
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court, bowl, curry, omelet, ramen, spaghetti
from kit import ball, bend, move, rot_x, rot_y, rot_z
from till import T, W

EYES = [((-1.3, 1.75, -3.0), (0, 0.95, 0), 46), ((-0.3, 1.65, -1.25), (-0.6, 1.20, -0.1), 50), ((1.2, 1.6, -1.6), (0.8, 1.05, 0), 48)]
RED, MILK = '#8a1c14', '#e8dcc4'


def fill(me, w):
    r = me.rng
    me.body(w, 'wood#4a2416', 'lacquer' + RED, 'plaster#3a3634')
    # round slats, and a lantern-red board
    for k in range(60):
        x = -1.475 + k * 0.05
        if abs(x) > 0.56:
            w.tube('wood#8a5a34', [(x, 0.11, -0.318), (x, 0.94, -0.318)], 0.017, 9)
    me.sign(w, (0, 0.52, -0.312), 1.10, 0.80, words(RED, [('麺', 0.03, 0.44, '#f4dca8', 800), ('NOODLES', 0.50, 0.14, '#f4dca8', 800), ('熱いのは スープだけ', 0.70, 0.10, '#e8dcc4', 700), ('Only the soup is hot', 0.83, 0.075, '#e8dcc4', 600)], line='#f4dca8'), face='-z', mat='plate' + RED, thick=0.012)
    wax = lambda f, *a: (lambda w_: f(w_, r, *a))
    me.case(w, -1.46, 0.02, 0.50, [
        [(wax(ramen, '#a81a14'), '醤油 Soy', '¥680'), (wax(curry), 'カレー Curry', '¥720'), (wax(ramen, '#1c3a5a'), '塩 Salt', '¥680'), (wax(spaghetti), '洋麺 Spaghetti', '¥750'), (wax(ramen, '#2a2420'), '昨日の Yesterday', '¥400')],
        [(lambda w_: omelet(w_), 'オムライス Omelet', '¥780'), (wax(spaghetti), 'ナポリ Napoli', '¥750'), (wax(ramen, '#a81a14'), '辛 Hot', '¥700'), (wax(curry), '大盛 Large', '¥820')]])
    me.sign(w, (-0.72, T + 0.545, -0.30), 1.05, 0.085, words('#16171a', [('見本です 食べないで Models. Please do not eat', 0.24, 0.46, '#ffcf80', 700)]), face='-z', glow=0.55, mat='plate#16171a', thick=0.010)
    me.trays(w, 0.28, -0.14, 11, '#6a2018'); me.pagers(w, 0.62, 0.20); me.register(w, 0.86, '¥680', '#c8c4b8'); me.coins(w, 0.58, -0.25, RED); me.reader(w, 1.16, -0.20); me.bell(w, 1.40, -0.24)
    # chopsticks in a box, a tin of spoons
    with w.push(move(1.36, T, 0.06)):
        w.box('wood#3a1c10', -0.05, 0, -0.05, 0.05, 0.13, 0.05, 0.004)
        for k in range(26):
            a, b = r.uniform(-0.036, 0.036, 2)
            w.beam('wood#c89a60', (a, 0.02, b), (a * 1.35, 0.235 + 0.01 * r.uniform(), b * 1.35), 0.005, 0.005)
    with w.push(move(1.22, T, 0.14)):
        w.lathe('bright', [(0.045, 0), (0.045, 0.12), (0.042, 0.12), (0.042, 0.006), (0, 0.006)], 30, crease=40)
        for k in range(12):
            q = k * 2.4; a = 0.026 * np.sqrt(k / 12)
            with w.push(move(a * np.cos(q) * 1.6, 0.03, a * np.sin(q) * 1.6) @ rot_y(k * 40) @ rot_x(5)):
                w.beam('bright', (0, 0, 0), (0, 0.13, 0), 0.006, 0.0018); ball(w, 'bright', 0.016, (0, 0.148, 0), 12, (0.85, 1.25, 0.25))
    


D = Court(fill, 511)
build, age = D.build, D.age


def panes(w):
    w.box('pane', -1.44, T + 0.03, -0.329, 0.0, T + 0.465, -0.325)
    for x in (-1.457, 0.013):
        w.box('pane', x, T + 0.03, -0.31, x + 0.004, T + 0.465, 0.0)
