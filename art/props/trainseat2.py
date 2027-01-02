"""Priority seats at the end of a metro car, a fire extinguisher, and somebody's hat. See train.md."""
import numpy as np
from carriage import SCALE, Car, poster, words
from kit import bend, move, rot_x

EYES = [((1.1, 1.4, -2.0), (0.0, 1.0, -0.2), 42), ((-0.6, 1.5, -1.3), (-0.7, 0.8, -0.2), 46)]
BEVEL, NEAR, FAR, GLOW = 0.002, 0.04, 0.20, 2.2


def fill(me, w):
    me.liner(w, 2.6, -0.85, 0.85)
    me.bench(w, -0.92, 4, tone='#5a5c62')
    for x in (-0.945, 0.945):
        me.end_of_bench(w, x)
    me.rack(w, -0.94, 0.94)
    me.blind(w, -0.85, 0.85, 0.12)
    for x, k in ((-0.72, 6), (0.0, 3), (0.72, 5)):
        w.box('bright', x - 0.290, 2.045, -0.064, x + 0.290, 2.275, -0.056, 0.002)
        me.sign(w, (x, 2.16, -0.063), 0.56, 0.21, poster(k), face='-z', rough=0.3, glow=0.05)
    for s in (-1, 1):
        me.sign(w, (s * 1.10, 1.60, -0.056), 0.20, 0.26, words('#1d4f6a', [('優先席', 0.10, 0.22, '#ffffff', 800), ('Priority seat', 0.42, 0.115, '#ffffff', 700), ('悲しい人にも', 0.62, 0.115, '#c8dce8', 600), ('also for the sad', 0.79, 0.095, '#c8dce8', 600)]), face='-z', mat='plate#1d4f6a')
    # a red bottle in its bracket
    with w.push(move(1.12, 0.14, -0.135)):
        w.lathe('paint#a01810', [(0.060, 0), (0.064, 0.012), (0.064, 0.36), (0.050, 0.41), (0.022, 0.435), (0.018, 0.46)], 32, crease=50)
        w.lathe('brass', [(0.018, 0.455), (0.022, 0.462), (0.022, 0.492), (0, 0.495)], 18, crease=40)
        w.box('black', -0.012, 0.485, -0.075, 0.012, 0.515, 0.020, 0.004)
        w.tube('black', bend([(0.018, 0.475, 0), (0.075, 0.46, 0), (0.078, 0.30, 0), (0.070, 0.12, -0.01)], 0.04, 6), 0.008, 10)
        w.tube('bright', [(0.066 * np.cos(q), 0.27, 0.066 * np.sin(q)) for q in np.linspace(0, 2 * np.pi, 25)], 0.004, 6)
    me.sign(w, (1.12, 0.74, -0.056), 0.17, 0.12, words('#a01810', [('消火器', 0.10, 0.44, '#ffffff', 800), ('Extinguisher', 0.60, 0.22, '#ffffff', 700)]), face='-z', mat='plate#a01810')
    me.hat(w, (0.28, 1.962, -0.215))
    me.umbrella(w, (-0.62, 1.985, -0.22), turn=-4, tone='#1c3026')


D = Car(fill, 204)
build, age = D.build, D.age
