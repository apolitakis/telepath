"""New York's fire hydrant: a black barrel with a silver bonnet and silver caps. 0.45 x 0.82 m, the big mouth toward +z. Origin: middle of the barrel, on the ground. See nyhydrant.md."""
import numpy as np
from kit import circle, move, rot_x, rot_y, rot_z

EYES = [((0.9, 1.1, 1.3), (0, 0.42, 0), 36)]
BEVEL = 0.002
NEAR = 0.03
FAR = 0.25
OFF = 0.006
SCALE = {'paint': 1.0, 'silver': 1.0, 'black': 0.4}
B, S = 'paint#141516', 'silver'


def mouth(w, r, out):
    """A short neck and its silver cap, along z."""
    with w.push(rot_x(90)):
        w.lathe(B, [(r + 0.014, 0.08), (r + 0.006, 0.105), (r + 0.006, out - 0.05), (r + 0.014, out - 0.042)], 28)
        w.lathe(S, [(r + 0.014, out - 0.042), (r + 0.018, out - 0.036), (r + 0.018, out - 0.008), (r + 0.008, out), (0.0, out + 0.006)], 28)
    with w.push(move(0, 0, out + 0.004)):
        w.extrude(S, circle(0.020, 5), 0.0, 0.028, 0.002)


def build(w):
    w.lathe(B, [(0.0, 0.0), (0.165, 0.0), (0.168, 0.005), (0.168, 0.038), (0.160, 0.044), (0.118, 0.050), (0.108, 0.075), (0.104, 0.52), (0.112, 0.535), (0.142, 0.542), (0.146, 0.548), (0.146, 0.575), (0.138, 0.582), (0.124, 0.586)], 40)
    w.lathe(S, [(0.124, 0.586), (0.120, 0.66), (0.128, 0.675), (0.142, 0.680), (0.144, 0.706), (0.134, 0.712), *[(0.028 + 0.104 * np.cos(t), 0.712 + 0.075 * np.sin(t)) for t in np.linspace(0.05, np.pi / 2, 9)]], 40)
    w.lathe(S, [(0.032, 0.782), (0.030, 0.800), (0.0, 0.801)], 16)
    with w.push(move(0, 0.800, 0) @ rot_x(-90)):
        w.extrude(S, circle(0.022, 5), 0, 0.032, 0.002)
    for k in range(8):
        a = np.radians(22.5 + k * 45)
        with w.push(move(0.144 * np.cos(a), 0.041, 0.144 * np.sin(a)) @ rot_x(-90)):
            w.extrude('black', circle(0.012, 6), 0, 0.018, 0.001)
    with w.push(move(0, 0.43, 0)):
        mouth(w, 0.068, 0.195)
        for s in (-1, 1):
            with w.push(rot_y(s * 90)):
                mouth(w, 0.046, 0.185)


def age(s):
    import wear as a
    from wear import step
    a.basics(s)
    y = s.P[:, 1]
    p = s.of('paint')
    a.enamel(s, p, 2, 0.30, 0.00012)
    m = s.of('silver')
    s.lay(m, np.array([0.34, 0.36, 0.38], np.float32) * (0.85 + 0.3 * s.noise(0.01, 7))[:, None], 0.34, 0.8)
    s.lay(s.of('black'), '#101011', 0.6, 0.3)
    hole = a.chips(s, p + m, seed=26, much=0.5, size=0.010, thick=0.0005)
    rot = step(0.64, 0.76, 0.4 * step(0.16, 0.0, y) + 0.3 * s.hollow + 0.5 * s.noise(0.02, 27)) * (p + s.of('black'))
    a.rust(s, rot, 28)
    a.bleed(s, hole + rot, 0.08, 0.7)
    a.grime(s, 0.7)
    a.dust(s, 0.4)
