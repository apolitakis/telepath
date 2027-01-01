"""The guards' post, the half that watches: six screens, a slanted panel of switches, a microphone, two radios. See post.md."""
import numpy as np
import keep as k_
import stall as m_
from kit import ball, bend, move, rot_x, rot_y, rot_z
from post import SCALE, H, Post, camera

EYES = [((0.9, 1.65, 1.5), (0, 1.02, 0), 48), ((0.1, 1.45, 0.95), (0, 1.08, -0.1), 52), ((-1.2, 1.5, 1.2), (0, 0.55, 0), 52)]
BEVEL, NEAR, FAR, GLOW = 0.0015, 0.03, 0.12, 2.2


def fill(me, w):
    rng = me.rng
    # a rack for the screens: two rows of three, the upper one leans down
    for s in (-1, 0, 1):
        w.box('leg', s * 0.66 - 0.015, 0, -0.33, s * 0.66 + 0.015, 0.70, -0.30, 0.003)
    for y in (0.24, 0.56):
        w.box('leg', -0.68, y - 0.015, -0.335, 0.68, y + 0.015, -0.305, 0.003)
    shows = (('hall', '1F 受付', '21:52:07'), ('door', '2F 金庫', '21:52:07'), ('shelf', '1F 記録室', '21:52:07'), ('dark', '2F 通路', '21:52:07'), ('none', '屋上', '--:--:--'), ('hall', '1F 通用口', '21:52:07'))
    for k, q in enumerate(shows):
        i, j = k % 3, k // 3
        with w.push(move(-0.455 + i * 0.455, 0.245 + j * 0.325, -0.245) @ rot_y(-8 * (i - 1)) @ rot_x(2 + 9 * j)):
            a, h = 0.430, 0.300
            w.box('case#1e2022', -a / 2, -h / 2, -0.055, a / 2, h / 2, 0.0, 0.008)
            w.box('case#1e2022', -a / 2 + 0.05, -h / 2 + 0.04, -0.085, a / 2 - 0.05, h / 2 - 0.04, -0.050, 0.008)
            w.box('flat', -a / 2 + 0.014, -h / 2 + 0.024, -0.0010, a / 2 - 0.014, h / 2 - 0.014, 0.0008)
            me.screens.append((w.at @ move(0, 0.005, 0.0008), a - 0.030, h - 0.040, camera(*q), 'flat'))
            me.light(w, (a / 2 - 0.022, -h / 2 + 0.012, 0.0005), '#ff3010' if q[0] == 'none' else '#30ff70', 0.003)
    # the slanted panel
    with w.push(move(0, 0, 0.12)):
        out = [(-0.14, 0), (0.17, 0), (0.17, 0.022), (-0.14, 0.085)]
        with w.push(rot_y(-90)):
            w.extrude('case#3a3e40', [(a, b) for a, b in out], -0.50, 0.50, 0.004)
        turn = float(np.degrees(np.arctan2(0.063, 0.31)))
        with w.push(move(0, 0.085, -0.14) @ rot_x(turn)):
            for g, x0 in enumerate((-0.47, -0.16)):
                for i in range(6):
                    for j in range(4):
                        x, z = x0 + i * 0.042, 0.060 + j * 0.042
                        if g == 0:
                            on = rng.uniform()
                            tone = '#c8c4b4' if on < 0.6 else ('#40a0ff' if on < 0.75 else '#ffae30' if on < 0.92 else '#ff3018')
                            w.box(('bulb' if on >= 0.6 else 'key') + tone, x - 0.014, 0, z - 0.012, x + 0.014, 0.007, z + 0.012, 0.002)
                        else:
                            with w.push(move(x, 0, z)):
                                w.lathe('bright', [(0.008, 0), (0.008, 0.003), (0.005, 0.004)], 12, crease=40)
                                w.tube('bright', [(0, 0.003, 0), (0, 0.016, 0.006 * rng.choice([-1, 1]))], 0.0022, 8)
                            me.light(w, (x, 0.0015, z - 0.014), '#30ff70' if rng.uniform() < 0.7 else '#ff3010', 0.0025)
            # a stick to turn the cameras, a big button under a cover
            with w.push(move(0.20, 0, 0.13)):
                w.lathe('black', m_.soft([(0.036, 0), (0.036, 0.004), (0.022, 0.020), (0.008, 0.028)], 2), 28, crease=60)
                w.tube('bright', [(0, 0.02, 0), (0.006, 0.070, 0.004)], 0.004, 10); ball(w, 'black', 0.013, (0.007, 0.078, 0.005), 18)
            with w.push(move(0.36, 0, 0.13)):
                w.box('tone#c89a18', -0.042, 0, -0.042, 0.042, 0.006, 0.042, 0.002)
                w.lathe('bright', [(0.030, 0.006), (0.030, 0.012), (0.026, 0.013)], 30, crease=40); w.lathe('bulb#d81408', m_.soft([(0.026, 0.010), (0.026, 0.022), (0.018, 0.026), (0, 0.027)], 1), 30, crease=60)
                m_.card(w, 0, 0.0, 0.050, '封鎖', '', ink='#a81a14', wide=0.060, tall=0.026, stem=0.0, lean=-80)
        # the microphone
    with w.push(move(0.49, 0.03, 0.10)):
        w.lathe('black', [(0.030, 0), (0.028, 0.012), (0, 0.014)], 24, crease=40)
        w.tube('black', bend([(0, 0.01, 0), (0, 0.16, -0.01), (-0.02, 0.24, 0.07)], 0.06, 8), 0.004, 8)
        w.tube('grip#141517', [(-0.019, 0.235, 0.066), (-0.024, 0.256, 0.090)], 0.011, 14)
    me.radio(w, 0.60, 0.20, -12); me.radio(w, 0.60, 0.06, -6, '#ffae30')
    me.cup(w, -0.62, 0.24, '#26303a', False, 200)
    me.paper(w, -0.60, 0.05, 6, 'keep')
    me.note(w, move(-0.20, 0.100, -0.205) @ rot_x(6), '上だけ|見るな', '#f0d848')


D = Post(fill, 61, ('door', 'door', 'door'))
build, age = D.build, D.age
