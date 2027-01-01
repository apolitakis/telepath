"""A bay of steel shelves in the Registry: files, film in cans, jars that still glow. 1.24 x 2.20 x 0.60 m, reached from both sides. Origin in the middle of its foot. See archive.md."""
import numpy as np
import keep as k_
import stall as m_
from keep import JARS, LAMPS, Y, jars, sides
from kit import ball, bend, move, rot_x, rot_y, rot_z, rounded

EYES = [((1.15, 1.55, 2.3), (0, 1.08, 0), 46), ((0.35, 1.40, 1.15), (0.0, 1.22, 0), 46), ((-1.0, 1.5, -2.2), (0, 1.08, 0), 46)]
BEVEL = 0.0015
NEAR = 0.03
FAR = 0.10
GLOW = 2.4
SCALE = k_.SCALE


def build(w):
    rng = np.random.default_rng(41)
    for q in (LAMPS, JARS, m_.CARDS):
        q.clear()
    k_.COUNT[0] = 0
    k_.frame(w)
    for turn in sides(w):
        back = turn > 0
        # the floor: boxes too heavy for anything else
        for k, x in enumerate((-0.40, 0.0, 0.40)):
            if back and k == 1:
                with w.push(move(x, Y[0], -0.13)):
                    k_.cans(w, rng, 7, 0.125)
                continue
            with w.push(move(x + float(rng.normal(0, 0.008)), Y[0], -0.135) @ rot_y(float(rng.normal(0, 1.5)))):
                k_.carton(w, rng, 0.35, 0.29 if k != 2 else 0.24, 0.25, ('#8a8474', '#6c7468', '#9a8a68')[(k + back) % 3])
        # files, the last one tired
        with w.push(move(0, Y[1], 0)):
            if not back:
                k_.files(w, rng, -0.565, 0.30)
                with w.push(move(0.44, 0, -0.13)):
                    k_.cans(w, rng, 6, 0.118)
            else:
                k_.files(w, rng, -0.565, 0.565)
        with w.push(move(0, Y[2], 0)):
            if not back:
                # a crate of wire with jars in it, and the ones that are waiting
                with w.push(move(-0.33, 0, -0.125)):
                    k_.basket(w, 0.42, 0.10, 0.23)
                jars(w, [(-0.33 - 0.15 + i * 0.100, 0.006, -0.125 - 0.050 + j * 0.100) for i in range(4) for j in range(2)], rng)
                jars(w, [(-0.02, 0, -0.09), (0.09, 0, -0.07), (0.05, 0, -0.18)], rng, 0.044, 0.19)
                k_.files(w, rng, 0.17, 0.565)
            else:
                k_.files(w, rng, -0.565, -0.12)
                with w.push(move(0.10, 0, -0.13)):
                    k_.carton(w, rng, 0.33, 0.20, 0.25, '#7a5a3c')
                with w.push(move(0.42, 0, -0.135)):
                    k_.basket(w, 0.24, 0.10, 0.23)
                jars(w, [(0.42 - 0.050 + i * 0.100, 0.006, -0.185 + j * 0.100) for i in range(2) for j in range(2)], rng)
        with w.push(move(0, Y[3], 0)):
            if not back:
                with w.push(move(-0.565, 0, -0.005)):
                    k_.drawers(w, rng, 4, 2, out=((2, 0),))
                with w.push(move(-0.36, 0.272, -0.13) @ rot_y(14)):
                    k_.can(w, rng, 0.095)
                with w.push(move(0.19, 0, -0.10) @ rot_y(-16)):
                    k_.bear(w)
                    k_.tag(w, 0.066, 0.145, 0.030, '第 7 号', '夜ごと')
                jars(w, [(0.33, 0, -0.07)], rng, 0.044, 0.19, 0.0)
                with w.push(move(0.47, 0, -0.14)):
                    k_.cans(w, rng, 5, 0.092)
            else:
                k_.files(w, rng, -0.565, 0.10)
                jars(w, [(0.20 + i * 0.105, 0, -0.07 - 0.11 * (i % 2)) for i in range(4)], rng)
        with w.push(move(0, Y[4], 0)):
            for k, x in enumerate((-0.38, 0.05, 0.42)):
                with w.push(move(x, 0, -0.14) @ rot_y(float(rng.normal(0, 3)))):
                    k_.carton(w, rng, (0.38, 0.34, 0.28)[k], (0.20, 0.26, 0.17)[k], 0.25, ('#6c7468', '#8a8474', '#7a5a3c')[(k + 2 * back) % 3])


def panes(w):
    from kit import Kit
    build(Kit())
    for m, r, h in JARS:
        with w.push(m):
            k_.glasses(w, r, h)


def age(s):
    import wear as a
    k_.paint(s)
    m_.cards(s)
    a.grime(s, 0.7)
    a.dust(s, 0.9)
    k_.warm(s, LAMPS)
