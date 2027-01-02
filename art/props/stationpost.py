"""What is fixed to a pillar 0.60 m square: the station's name on two sides, a button that stops trains, a telephone, a poster. Origin on the floor under the pillar's middle. See platform.md."""
import numpy as np
from carriage import SCALE, Car, ORANGE, poster, words
from kit import bend, move, rot_x, rot_y
from platform_ import BLUE, tall_name

EYES = [((1.7, 1.6, 2.4), (0, 1.25, 0), 30), ((-1.5, 1.6, -2.4), (0, 1.25, 0), 30), ((0.3, 1.5, 1.2), (0.05, 1.3, 0.3), 46)]
BEVEL, NEAR, FAR, GLOW = 0.002, 0.04, 0.20, 2.2
R = 0.302


def fill(me, w):
    # a band of steel around the foot, where suitcases hit
    for k in range(4):
        with w.push(rot_y(k * 90)):
            w.box('inox', -R - 0.006, 0.0, R - 0.002, R + 0.006, 0.52, R + 0.008, 0.002)
            w.box('bright', R - 0.012, 0.0, R - 0.012, R + 0.014, 0.53, R + 0.014, 0.004)
            me.domes(w, [(x, y, R + 0.008) for x in (-0.25, 0.25) for y in (0.05, 0.47)], 0.006, 'bright')
    for k in (1, 3):
        with w.push(rot_y(k * 90)):
            me.sign(w, (0, 1.95, R), 0.30, 0.98, tall_name, mat='plate' + BLUE, rough=0.2, thick=0.006)
    with w.push(rot_y(0)):
        # toward the tracks: the button
        w.box('paint#c8a020', -0.15, 1.28, R, 0.15, 1.66, R + 0.055, 0.008)
        me.sign(w, (0, 1.575, R + 0.055), 0.26, 0.13, words('#c8a020', [('非常停止', 0.08, 0.42, '#16171a', 800), ('Emergency stop', 0.58, 0.25, '#16171a', 700)]), mat='plate#c8a020')
        with w.push(move(0, 1.40, R + 0.055) @ rot_x(90)):
            w.lathe('bright', [(0.062, 0), (0.062, 0.010), (0.050, 0.014)], 32, crease=40); w.lathe('bulb#ff2a18', [(0.046, 0.008), (0.044, 0.032), (0.030, 0.040), (0, 0.042)], 32, crease=60)
        w.tube('pipe', bend([(0.09, 1.66, R + 0.03), (0.09, 2.60, R + 0.03), (0.09, 2.62, R - 0.02)], 0.03, 4), 0.011, 10)
        ball_at = (0, 1.80, R + 0.045)
        with w.push(move(*ball_at)):
            w.lathe('bright', [(0.045, 0), (0.045, 0.012), (0.036, 0.016)], 24, crease=40); w.lathe('bulb#ff3a1c', [(0.036, 0.012), (0.036, 0.055), (0.022, 0.078), (0, 0.082)], 24, crease=60)
        w.box('bright', -0.05, 1.79, R, 0.05, 1.80, R + 0.095, 0.002)
        me.sign(w, (0, 1.04, R), 0.40, 0.19, words('#ece8dc', [('黄色い線の内側へ', 0.14, 0.27, '#16171a', 700), ('Stand behind the yellow line', 0.52, 0.165, '#16171a', 600), ('押す前に考える Think, then push', 0.76, 0.13, '#a81a14', 600)]))
    with w.push(rot_y(180)):
        # away from them: a poster, and a telephone that only knows one number
        w.box('bright', -0.245, 1.42, R, 0.245, 2.08, R + 0.018, 0.003)
        me.sign(w, (0, 1.75, R + 0.018), 0.46, 0.62, tallposter, rough=0.25, glow=0.05)
        w.box('case#1d4f6a', -0.12, 0.98, R, 0.12, 1.32, R + 0.075, 0.010)
        w.box('grip#101113', -0.095, 1.015, R + 0.075, -0.045, 1.285, R + 0.120, 0.016)
        for y in (1.05, 1.25):
            w.box('grip#101113', -0.100, y - 0.03, R + 0.070, -0.040, y + 0.03, R + 0.105, 0.008)
        me.sign(w, (0.045, 1.22, R + 0.075), 0.115, 0.11, words('#1d4f6a', [('駅員', 0.08, 0.40, '#ffffff', 800), ('Staff', 0.56, 0.28, '#ffffff', 700)]), mat='plate#1d4f6a')
        with w.push(move(0.045, 1.09, R + 0.075) @ rot_x(90)):
            w.lathe('bright', [(0.026, 0), (0.026, 0.005), (0.018, 0.008), (0, 0.010)], 22, crease=40)
        out = []
        for q in np.linspace(0, 1, 420):
            a = q * 2 * np.pi * 14
            out.append((-0.07 + 0.10 * q + 0.009 * np.sin(a), 1.02 - 0.20 * np.sin(np.pi * q) - 0.03 * q, R + 0.085 - 0.03 * q + 0.009 * np.cos(a)))
        w.tube('black', out, 0.0024, 5)


def tallposter(d, w, h):
    from type import write
    d.rectangle((0, 0, w, h), '#16202c'); d.ellipse((w * 0.14, h * 0.10, w * 0.86, h * 0.10 + w * 0.72), '#d8a050')
    d.rectangle((w * 0.47, h * 0.24, w * 0.53, h * 0.72), '#16202c'); d.pieslice((w * 0.10, h * 0.20, w * 0.90, h * 0.62), 180, 360, '#16202c')
    write(d, '傘は忘れて', w / 2, h * 0.70, int(h * 0.105), '#f0e6d0', weight=800, middle=True); write(d, 'Forget your umbrella.', w / 2, h * 0.825, int(h * 0.052), '#f0e6d0', weight=700, middle=True); write(d, 'We sell them.  売店', w / 2, h * 0.905, int(h * 0.045), '#8ca0b0', weight=600, middle=True)


D = Car(fill, 223)
build, age = D.build, D.age
