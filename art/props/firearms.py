"""What the guns share: pieces that come back on each of them, and how they age. Not a prop. All of them point along -z, with the palm at the origin and the trigger where the finger of every grip ends up."""
import importlib.util
import os
import numpy as np
from kit import bend, circle, move, rot_x, rot_y, rot_z

_spec = importlib.util.spec_from_file_location('pistol', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pistol.py'))
P = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(P)
both, soften, metal, lint = P.both, P.soften, P.metal, P.lint


def side(w, mat, outline, half, bevel=0.0012, soft=0, x=0.0):
    """A flat part seen from its right side, as (forward, up), either way around."""
    p = np.array(outline, float)
    q = np.roll(p, -1, 0)
    P.side(w, mat, p if (p[:, 0] * q[:, 1] - q[:, 0] * p[:, 1]).sum() > 0 else p[::-1], half, bevel, soft, x)


def rod(w, mat, x, y, z0, z1, r, sides=32, bevel=0.0):
    """Along the barrel."""
    with w.push(move(x, y, z0)):
        w.extrude(mat, circle(r, sides), 0, z1 - z0, bevel)


def pin(w, mat, s, x, y, z, r, high=0.001, sides=16, slot=False):
    """A round head on one side: s is 1 for the right, -1 for the left."""
    with w.push(move(s * x, y, z) @ rot_y(90 * s)):
        w.extrude(mat, circle(r, sides), 0, high, min(0.0004, high * 0.4))
        if slot:
            with w.push(rot_z(35)):
                w.box('black', -r * 0.72, -r * 0.13, high, r * 0.72, r * 0.13, high + 0.0001)


def hexes(w, mat, s, x, y, z, r, high=0.0016):
    """The head of a screw with six sides in it."""
    pin(w, mat, s, x, y, z, r, high, 20)
    with w.push(move(s * (x + high), y, z) @ rot_y(90 * s)):
        w.extrude('black', circle(r * 0.52, 6), 0, 0.0001)


GRIP = [(-0.040, 0.030), (-0.046, 0.010), (-0.040, 0.002), (-0.044, -0.020), (-0.052, -0.050), (-0.058, -0.074), (-0.050, -0.081), (-0.014, -0.074), (-0.010, -0.066), (-0.004, -0.030), (0.004, -0.006), (0.012, 0.012), (0.014, 0.030)]


def grip(w, mat='poly', half=0.0148, panel='rubber'):
    """What the right hand closes around on every long gun."""
    side(w, mat, GRIP, half, 0.0050, 2)
    if panel:
        w.box(panel, -half - 0.001, -0.062, 0.004, half + 0.001, -0.006, 0.040, 0.006)


def guard(w, mat='poly', low=-0.0095, front=-0.064, top=0.024):
    path = bend([(0, 0.014, -0.010), (0, low + 0.0025, -0.022), (0, low, front + 0.012), (0, top, front)], 0.012, 6)
    for x in (-0.0042, 0.0, 0.0042):
        w.tube(mat, path, 0.0026, 8)


def trigger(w, mat='bright', top=0.028):
    side(w, mat, [(0.030, top), (0.026, 0.014), (0.030, 0.003), (0.034, 0.000), (0.035, 0.004), (0.034, 0.014), (0.040, top)], 0.0036, 0.001, 1)


def rail(w, mat, y, z0, z1, half=0.0106):
    """Teeth for whatever one clamps on top."""
    w.box(mat, -half + 0.0006, y, z0, half - 0.0006, y + 0.0040, z1, 0.0008)
    for k in range(int((z1 - z0) / 0.0100)):
        w.box(mat, -half, y + 0.0038, z0 + 0.001 + k * 0.0100, half, y + 0.0072, z0 + 0.0063 + k * 0.0100, 0.0005)


def round_(w, x, y, z, r, case, tip, mat='brass', lead='copper', rim=True):
    """One cartridge that points along -z. z is its back."""
    rod(w, mat, x, y, z - case, z, r, 20, 0.0004)
    if rim:
        rod(w, mat, x, y, z - 0.0013, z, r * 1.09, 20, 0.0003)
        rod(w, 'bright', x, y, z, z + 0.0001, r * 0.44, 12)
    with w.push(move(x, y, z - case) @ rot_x(-90)):
        w.lathe(lead, [(r * 0.93, 0), (r * 0.90, tip * 0.25), (r * 0.72, tip * 0.6), (r * 0.42, tip * 0.88), (0.0, tip)], 20)


def paint(s, seed, steel=(0.030, 0.031, 0.034), poly=(0.0155, 0.016, 0.0175)):
    """Blackened steel, polymer, rubber, brass, and a few that only some guns have."""
    step = metal(s, seed)
    import wear as a
    g, p = s.of('gun'), s.of('poly')
    if steel != (0.030, 0.031, 0.034):
        keep = s.edge * 0
        s.lay(g * (1 - np.clip(s.edge * 2, 0, 1) * (1 - keep)), steel, 0.34, 0.95)
    if poly != (0.0155, 0.016, 0.0175):
        s.lay(p * (1 - np.clip(s.edge * 2.2, 0, 1)), poly, 0.56)
    s.lay(s.of('brass'), (0.62, 0.42, 0.14), 0.26, 1.0)
    s.lay(s.of('copper'), (0.55, 0.24, 0.13), 0.30, 1.0)
    s.lay(s.of('hull'), (0.30, 0.018, 0.014), 0.40)
    s.lay(s.of('glass'), (0.010, 0.016, 0.026), 0.05, 0.0)
    # bead-blasted aluminium, a little cold
    al = s.of('alu')
    s.lay(al, (0.060, 0.062, 0.066), 0.50, 0.9)
    s.high += (s.noise(0.0004, seed + 11, 2) - 0.5) * 0.00002 * al
    worn = np.clip(s.edge * 1.5 * (0.2 + 1.1 * s.noise(0.010, seed + 12)) + 0.35 * s.noise(0.004, seed + 13) - 0.62, 0, 1)
    s.lay(step(0.0, 0.14, worn) * al, (0.44, 0.44, 0.45), 0.32, 1.0)
    a.scratches(s, al, 60, seed=seed + 14, long=0.018, depth=0.000004, color=np.array([0.16, 0.16, 0.165]), thin=0.2)
    return step


def light(s, name, color, much):
    s.lay(s.of(name), color, 0.3)
    s.glow = np.zeros((len(s.P), 3), np.float32) if s.glow is None else s.glow
    s.glow += s.of(name)[:, None] * np.array(color, np.float32) * much


def mark(s, text, at, right, size=0.05, high=70, color='#8a8984', wide=560, big=46, rough=0.4, up=(0, 1, 0)):
    """Words stamped into a side: right is 1 for the right side of the gun, -1 for the left."""
    import wear as a
    from type import write
    s.stamp(a.label(wide, high, lambda d, w, h: write(d, text, w / 2, 4, big, color, middle=True)), at, (0, 0, -right), up, size, depth=0.003, rough=rough)


def soot(s, z0, z1, much=0.72):
    """Darkest at the muzzle."""
    from wear import step
    s.lay(step(z0, z1, s.P[:, 2]) * much, (0.011, 0.010, 0.009), 0.74, 0.2)
