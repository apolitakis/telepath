"""A tidy clerk's desk in the Registry: one jar in the cradle, one terminal that shows it, two stamps. See clerk.md."""
from clerk import SCALE, Desk, T, wave
from kit import move, rot_x, rot_y

EYES = [((0.95, 1.55, 1.45), (0, 0.80, 0), 46), ((-0.15, 1.32, 0.85), (-0.05, 0.86, -0.05), 50), ((-1.2, 1.2, -1.5), (0, 0.6, 0), 46)]
BEVEL, NEAR, FAR, GLOW = 0.0015, 0.03, 0.10, 2.2


def fill(me, w):
    me.crt(w, -0.20, -0.17, 8, wave('記憶 04217  再生中', ['夏 1987   祖母の庭', '持ち主：未確認', '鮮度 62%   欠け 3']))
    me.keyboard(w, -0.20, 0.20, 4)
    me.cradle(w, 0.12, -0.20, -10)
    w.tube('rubber', [(0.12, 0.006, -0.28), (0.06, 0.005, -0.36), (-0.08, 0.005, -0.40), (-0.16, 0.030, -0.36)], 0.004, 8)
    me.phones(w, 0.18, 0.10, 30)
    me.lamp(w, -0.62, -0.28, 32)
    me.trays(w, 0.60, -0.20, -4)
    me.paper(w, 0.47, 0.22, -8, 'forget')
    me.stamps(w, 0.66, 0.12)
    me.pens(w, 0.33, -0.33)
    me.cup(w, -0.62, 0.16)
    me.photo(w, -0.46, -0.32, 24)
    me.note(w, move(-0.335, 0.085, 0.032) @ rot_y(8), '起こすな')


D = Desk(fill, 17)
build, panes, age = D.build, D.panes, D.age
