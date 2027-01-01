"""Cans and bottles in their real sizes, and the cold light they stand in. Used by machines, fridges and counters.

  put(w, kind, brand, tag)   one drink at the kit's place, standing on y = 0. Returns what print_all needs to put its label on
"""
import math
import numpy as np
from kit import Kit, circle, move, rot_x, rot_y, rounded, smooth
from brands import drink

# what a drink looks like through the bottle, and the color of its cap
JUICE = dict(tea=('juice', '#b9b84a', '#f4f4f0'), barley=('juice', '#9a4f12', '#f2c14a'), water=('juice', '#f4fbff', '#3c9fd8'), cola=('juice', '#2a0d05', '#c01820'), orange=('milk', '#f08a10', '#ffffff'),
             salt=('milk', '#dfe8e6', '#1560b8'), lemon=('juice', '#f3e36a', '#ffe000'), milktea=('milk', '#b88458', '#5c2a1a'), jasmine=('juice', '#d9c64a', '#157a5e'), grape=('juice', '#4b1060', '#ffe25a'),
             plum=('juice', '#f0b9ae', '#b3204c'), melon=('juice', '#4fe07a', '#ffffff'), pulse=('juice', '#ff8fb0', '#ff1f62'), mute=('juice', '#fafcfc', '#111111'))
SIDES = 44


def ringed(w, mat, rings, sides=None, square=2.0, caps=True):
    """Rings (radius, height) become a skin, bottom to top. square 2 is round, 5 nearly a box."""
    sides = sides or SIDES
    a = np.linspace(0, 2 * np.pi, sides, endpoint=False)
    c, s = np.cos(a), np.sin(a)
    form = (np.abs(c) ** square + np.abs(s) ** square) ** (-1 / square)
    form = form / (form.max() ** 0.55)
    r, y = np.array(rings, float).T
    soft = np.clip((r - 0.016) / 0.008, 0, 1)[:, None]  # necks are always round
    k = r[:, None] * (1 + (form - 1) * soft)
    v = np.stack([k * s, np.broadcast_to(y[:, None], k.shape), k * c], -1).reshape(-1, 3)
    i, j = np.meshgrid(np.arange(len(r) - 1), np.arange(sides), indexing='ij')
    p, q = (i * sides + j).ravel(), (i * sides + (j + 1) % sides).ravel()
    f = np.concatenate([np.stack([p, q, q + sides], 1), np.stack([p, q + sides, p + sides], 1)])
    n = smooth(v, f)
    w.add(mat, v, n, np.zeros((len(v), 2)), f)
    if caps:
        for e, up in ((0, -1.0), (len(r) - 1, 1.0)):
            if r[e] < 1e-5:
                continue
            o = v[e * sides:(e + 1) * sides]
            o = np.concatenate([o, o.mean(0)[None]])
            t = np.stack([np.arange(sides), (np.arange(sides) + 1) % sides, np.full(sides, sides)], 1)
            w.add(mat, o, np.tile([0, up, 0], (sides + 1, 1)), np.zeros((sides + 1, 2)), t if up > 0 else t[:, ::-1])


def tab(w, mat, y):
    """The ring you pull, and the mouth it opens."""
    with w.push(move(0, y, 0) @ rot_x(-90)):
        w.extrude(mat, rounded(0.0155, 0.0250, 0.0075, 5, 0, -0.0020), 0.0006, 0.0016)
        w.extrude(mat, circle(0.0032, 12), 0.0016, 0.0024)
        w.extrude('black', rounded(0.0085, 0.0070, 0.0034, 4, 0, -0.0085), 0.0016, 0.00166)


def can(w, t, r, h, neck=0.0045):
    tin, ink = f'tin{t}', f'label{t}'
    ringed(w, tin, [(r - 0.0070, 0.0016), (r - 0.0060, 0.0), (r - 0.0046, 0.0002), (r - 0.0006, 0.0052), (r, 0.0078)], caps=False)
    y = np.linspace(0.0078, h - 0.0150, 7)
    ringed(w, ink, [(r, q) for q in y] + [(r - 0.0004, h - 0.0132), (r - neck * 0.55, h - 0.0076), (r - neck, h - 0.0044)], caps=False)
    e = r - neck
    ringed(w, tin, [(e, h - 0.0044), (e + 0.0002, h - 0.0036), (e + 0.0014, h - 0.0026), (e + 0.0015, h - 0.0008), (e + 0.0007, h), (e - 0.0004, h - 0.0005), (e - 0.0012, h - 0.0056), (e - 0.0024, h - 0.0062), (e - 0.0034, h - 0.0048), (0.0, h - 0.0044)], caps=False)
    tab(w, tin, h - 0.0044)
    return (0.0078, h - 0.0044, r)


def screwcap(w, mat, r, y0, h):
    k = 60
    a = np.linspace(0, 2 * np.pi, k, endpoint=False)
    w.lathe(mat, [(r - 0.0004, y0 - 0.0034), (r - 0.0001, y0 - 0.0032), (r - 0.0001, y0 - 0.0006)], 30)
    with w.push(move(0, y0, 0) @ rot_x(-90)):
        w.extrude(mat, np.stack([(r + 0.00035 * np.where(np.arange(k) % 2, 1, -1)) * np.cos(a), (r + 0.00035 * np.where(np.arange(k) % 2, 1, -1)) * np.sin(a)], 1), 0, h - 0.0016, caps=False)
    w.lathe(mat, [(r, y0 + h - 0.0016), (r - 0.0006, y0 + h - 0.0003), (r - 0.0016, y0 + h), (0, y0 + h)], 30)


def bottle(w, t, brand, h=0.208, r=0.033, square=2.0, label=(0.060, 0.146), waist=False):
    """Blown plastic, filled up to the neck. One skin stands for the plastic and what's in it."""
    kind, tint, cap = JUICE[brand]
    m = f'{kind}{t}{tint}'
    a, b = label
    low = [(r * 0.80, 0.0), (r * 0.93, 0.0015), (r * 0.99, 0.006), (r, 0.011)]
    y = 0.016
    while y < a - 0.010:
        low += [(r, y), (r - 0.0006, y + 0.0012), (r - 0.0017, y + 0.0028), (r - 0.0006, y + 0.0044), (r, y + 0.0056)]
        y += 0.0105
    low += [(r, a - 0.0016), (r - 0.0011, a), (r - 0.0011, (a + b) / 2), (r - 0.0011, b), (r, b + 0.0016)]
    top = h - 0.0165
    if waist:
        low += [(r, b + 0.004), (r - 0.0030, b + 0.008), (r, b + 0.0125)]
        b += 0.010
    u = np.linspace(0, 1, 9)
    low += [(0.0128 + (r - 0.0128) * (0.5 + 0.5 * math.cos(math.pi * q)) ** 0.8, b + 0.004 + (top - 0.006 - b - 0.004) * q) for q in u]
    low += [(0.0128, top - 0.0035), (0.0162, top - 0.0032), (0.0165, top - 0.0022), (0.0162, top - 0.0014), (0.0126, top - 0.0012), (0.0126, top + 0.004)]
    ringed(w, m, low, square=square)
    ringed(w, f'label{t}', [(r - 0.0007, a + 0.0004), (r - 0.0004, a + 0.0008), (r - 0.0004, a + (b - a) * 0.5 - 0.005 * waist), (r - 0.0004, label[1] - 0.0008), (r - 0.0007, label[1] - 0.0004)], square=square, caps=False)
    screwcap(w, f'cap{t}{cap}', 0.0146, top + 0.0032, h - top - 0.0032)
    return (a, label[1], r)


def flask(w, t, brand, r=0.033, h=0.133, cap='#1a1a1c'):
    """Coffee in an aluminum bottle with a wide cap."""
    ringed(w, f'tin{t}', [(r - 0.006, 0.0), (r - 0.0046, 0.0002), (r - 0.0006, 0.005), (r, 0.0075)], caps=False)
    b = h * 0.66
    u = np.linspace(0, 1, 8)
    ringed(w, f'label{t}', [(r, 0.0075), (r, b * 0.5), (r, b)] + [(0.0178 + (r - 0.0178) * (0.5 + 0.5 * math.cos(math.pi * q)), b + (h * 0.84 - b) * q) for q in u[1:]], caps=False)
    ringed(w, f'tin{t}', [(0.0178, h * 0.84), (0.0190, h * 0.845), (0.0190, h * 0.855), (0.0175, h * 0.86)], caps=False)
    screwcap(w, f'cap{t}{cap}', 0.0190, h * 0.872, h * 0.128)
    return (0.0075, h * 0.84, r)


KINDS = dict(
    pet=lambda w, t, b: bottle(w, t, b), box=lambda w, t, b: bottle(w, t, b, 0.210, 0.0305, 4.2, (0.052, 0.150)), waist=lambda w, t, b: bottle(w, t, b, 0.206, 0.0335, 2.0, (0.070, 0.132), True),
    small=lambda w, t, b: bottle(w, t, b, 0.156, 0.0325, 2.0, (0.036, 0.104)), can=lambda w, t, b: can(w, t, 0.0330, 0.1222), slim=lambda w, t, b: can(w, t, 0.0265, 0.1330), short=lambda w, t, b: can(w, t, 0.0265, 0.1045, 0.0030),
    flask=lambda w, t, b: flask(w, t, b))


def put(w, kind, brand, tag, turn=0.0, crushed=0.0, seed=0):
    """tag: two digits, so that every drink can be told from the others when it's painted. crushed: how much of its height a foot has taken."""
    at = w.at.copy() if w.at is not None else np.eye(4)
    one = Kit()
    y0, y1, r = KINDS[kind](one, f'{tag:02d}', brand)
    if crushed:
        rng = np.random.default_rng(seed)
        a, b = rng.uniform(0, 6.3, 2)
        for mat, chunks in one.parts.items():
            for k, (v, n, uv, f) in enumerate(chunks):
                t = np.arctan2(v[:, 0], v[:, 2])
                u = v[:, 1] / y1
                mid = np.sin(np.pi * np.clip(u, 0, 1))
                v = v.copy()
                # folds: the wall buckles in diamonds while both ends stay round
                fold = mid * crushed * (0.16 * np.cos(3 * t + a + 9 * u) + 0.13 * np.cos(2 * t + b - 16 * u) - 0.16)
                v[:, [0, 2]] *= (1 + fold)[:, None]
                v[:, 1] *= 1 - 0.55 * crushed
                v[:, 0] += 0.25 * r * crushed * u * math.cos(a)
                v[:, 1] += 0.10 * crushed * u * v[:, 2]
                chunks[k] = (v.astype(np.float32), smooth(v, f).astype(np.float32), uv, f)
        y0, y1 = y0 * (1 - 0.55 * crushed), y1 * (1 - 0.55 * crushed)
    w.merge(one)
    return dict(tag=f'{tag:02d}', kind=kind, brand=brand, m=at, y0=y0, y1=y1, r=r, turn=turn)


def behind(w, than=-0.3):
    """Takes what faces away from the front out of a kit. Returns it, since light still has to go through it."""
    back = Kit()
    for mat in list(w.parts):
        v, n, uv, f = w.arrays(mat)
        q = v[f]
        nz = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0])
        away = nz[:, 2] < than * np.maximum(np.linalg.norm(nz, axis=1), 1e-12)
        del w.parts[mat]
        for kit, some in ((w, ~away), (back, away)):
            if some.any():
                used, inv = np.unique(f[some], return_inverse=True)
                kit.parts[mat] = [(v[used], n[used], uv[used], inv.reshape(-1, 3))]
    return back


def print_all(s, goods, zoom=0):
    """Tin, caps, what's in the bottles, and every label."""
    import wear as a
    tint = a.tints(s)
    s.clear = np.zeros(len(s.P), np.float32)
    s.lay(s.of('tin'), (0.66, 0.66, 0.67), 0.20, 1.0)
    s.lay(s.of('cap'), tint, 0.34, 0.0)
    s.lay(s.of('juice') + s.of('milk'), tint, 0.06, 0.0)
    s.clear += s.of('juice')
    for g in goods:
        m = s.of(f"label{g['tag']}")
        metal = g['kind'] in ('can', 'slim', 'short', 'flask')
        s.lay(m, (0.62, 0.62, 0.63), 0.22, 1.0)
        pic = drink(g['brand'], g['r'] * 2000 * math.pi, (g['y1'] - g['y0']) * 1000, zoom or (1.25 if g['r'] < 0.03 else 1.45))
        s.wrap(pic, g['m'], g['y0'], g['y1'], m, g['turn'], 0.24 if metal else 0.34, 0.25 if metal else 0.0)

