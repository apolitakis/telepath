"""The name of the station in a lit frame, 2.40 x 0.72 m. Its back is at z = 0. See platform.md."""
from carriage import SCALE, Car
from kit import move, rot_x
from platform_ import station

EYES = [((-1.0, 0.3, 2.2), (0, 0, 0), 42)]
BEVEL, NEAR, FAR, GLOW = 0.002, 0.04, 0.20, 2.0


def fill(me, w):
    w.box('bright', -1.20, -0.36, 0.0, 1.20, 0.36, 0.085, 0.008)
    w.box('rubber#101112', -1.175, -0.335, 0.083, 1.175, 0.335, 0.0865)
    me.sign(w, (0, 0, 0.0865), 2.32, 0.64, station, glow=0.50, rough=0.15, mat='plate#ece8dc')
    me.domes(w, [(x, y, 0.0855) for x in (-1.187, 1.187) for y in (-0.33, 0.33)], 0.005, 'bright')
    for x in (-0.9, 0.9):
        w.box('skirt', x - 0.03, 0.36, 0.0, x + 0.03, 0.43, 0.02, 0.003)
    w.tube('pipe', [(1.05, 0.36, 0.03), (1.05, 0.62, 0.03), (1.05, 0.64, 0.0)], 0.010, 10)


D = Car(fill, 222)
build, age = D.build, D.age
