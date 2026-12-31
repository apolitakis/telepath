"""The night corner in real sizes. python tools/scan/city.py <work folder> builds it, tools/scan/bake.py lights it.

Sizes come from things that exist: a Hong Kong walk-up from the sixties, split coolers from the nineties, cast iron
downpipes of 100 mm, 300 mm paving, 1.5 m curtain wall panels. See docs/NIGHT.md.
"""
import json, sys
import numpy as np
import shapes as S
from shapes import V, box, quad, tube, disc, lathe, wall, turn, bag, unit, TINTS
WORK = sys.argv[1]
r = np.random.default_rng(41)
SIGNS = json.load(open(f'{WORK}/signs.json')); RECT = SIGNS['rects']
EMIT = []  # only for the light bake: four corners and a color in linear light
LIGHTS = []  # for the game: middle, right half, up half, color, how one-sided
pick = lambda *a: a[int(r.integers(len(a)))]

def emit(a, b, c, d, color): EMIT.append(([list(map(float, q)) for q in (a, b, c, d)], [float(x) for x in color]))
def picture(name, a, b, c, d, mat='print', glow=0., back=False):
    """A printed or lit face with a piece of the signs picture. a is the lower left."""
    u0, v0, u1, v1 = RECT[name]; n = unit(np.cross(np.subtract(b, a), np.subtract(d, a)))
    bag(f'{mat}|prop').add([a, b, c, d], np.tile(n, (4, 1)), [(u0, v0), (u1, v0), (u1, v1), (u0, v1)], [[0, 1, 2], [0, 2, 3]], uv1=(glow, 0))
ROOM = [0]
def pane(a, b, c, d, kind, u0=0., v0=0., seed=None):
    """Glass with a room behind it. Texture coordinates are meters from the room's lower left corner."""
    ROOM[0] += 1; w, h = np.linalg.norm(np.subtract(b, a)), np.linalg.norm(np.subtract(d, a)); n = unit(np.cross(np.subtract(b, a), np.subtract(d, a)))
    bag('pane|room').add([a, b, c, d], np.tile(n, (4, 1)), [(u0, v0), (u0 + w, v0), (u0 + w, v0 + h), (u0, v0 + h)], [[0, 1, 2], [0, 2, 3]], uv1=(seed if seed is not None else ROOM[0] % 997, kind))
def scan(name, at, yaw=0., scale=1., pitch=0., roll=0.):
    d = np.load(f'{WORK}/prop_{name}.npz', allow_pickle=True); m = turn(at, yaw, pitch, roll, scale)
    for k in d['names']:
        a, t = d[f'a_{k}'], d[f't_{k}']; R = np.array([m(e, True) for e in np.eye(3)]).T
        bag(f'p_{k}|prop').add(a[:, :3] @ R.T * scale + np.asarray(at), a[:, 3:6] @ R.T, a[:, 6:8], t)

X = -9.  # the housing's front
F = lambda z, y, d=0.: V(X + d, y, z)  # a point on it, d meters out
def facebox(mat, z0, y0, z1, y1, d0, d1, bevel=.006, **k): box(mat, X + d0, y0, z0, X + d1, y1, z1, bevel, **k)

# ---------------------------------------------------------------- small parts

def lit_as(hue, parts=1, beat=0):
    """Says which kind of light the last parts are. The colors are in lights.ts."""
    for u in S.BAGS['glow|prop'].uv1[-parts:]: u[:] = (hue, beat)

def cooler(m, w=.8, h=.55, d=.29, tint='cream'):
    """The outside half of a split cooler: a pressed steel case, a round grille with wire rings, fan blades, slats at the side."""
    b = lambda mat, *a, **k: box(mat, *a, m=m, **k)
    b('sheet', -w / 2, 0, -d / 2, w / 2, h, d / 2, bevel=.018, tint=tint, cut=.3)
    c = V(-w * .13, h * .5, d / 2 + .002); R = h * .43
    p = m(c); n = m(V(0, 0, 1), True); disc('rubber', p, n, R, 28, 'black')
    for k in range(7):
        rr = R * (k + 1) / 7; tube('sheet', [c + V(np.cos(t) * rr, np.sin(t) * rr, .012 + .010 * (1 - k / 7)) for t in np.linspace(0, 2 * np.pi, 25)], .0022, 4, tint, m=m, step=9)
    for t in np.arange(8) * np.pi / 4: tube('sheet', [c + V(np.cos(t) * .03, np.sin(t) * .03, .024), c + V(np.cos(t) * R, np.sin(t) * R, .012)], .0025, 4, tint, m=m, step=9)
    disc('sheet', m(c + V(0, 0, .026)), n, .035, 14, tint)
    b('sheet', w * .33, h * .1, d / 2 - .002, w * .47, h * .9, d / 2 + .006, bevel=.004, tint=tint)
    for k in range(9): b('sheet', w / 2 - .001, h * .15 + k * h * .078, -d * .35, w / 2 + .006, h * .15 + k * h * .078 + .012, d * .3, tint=tint)
    b('plate', w / 2, h * .08, -d * .2, w / 2 + .05, h * .3, d * .12, bevel=.01, tint='grey')
    for x in (-w * .38, w * .38): b('rubber', x - .03, -.03, -d * .42, x + .03, 0, d * .42, tint='black')

def bracket(z0, z1, y, d=.46):
    for z in (z0, z1):
        facebox('rust', z - .02, y - .04, z + .02, y, 0, d, 0, tint='none'); tube('rust', [F(z, y - .36, .02), F(z, y - .03, d - .04)], .014, 5)
        facebox('rust', z - .025, y - .42, z + .025, y, 0, .012, 0)

def downpipe(z, y0, y1, d=.09, rad=.055, mat='sheet', tint='grey', step=2.9, shoe=True):
    p = [F(z, y1, d), F(z, y0 + (.35 if shoe else 0), d)] + ([F(z, y0 + .12, d + .16)] if shoe else [])
    tube(mat, p, rad, 12, tint, round_corners=.12)
    y = y0 + 1.2
    while y < y1:
        tube(mat, [F(z, y - .045, d), F(z, y + .045, d)], rad * 1.22, 12, tint, cap=True); facebox('rust', z - rad * 1.5, y - .1, z + rad * 1.5, y - .075, 0, d, 0); y += step

def cable(a, b, sag, rad=.008, seg=4, n=14, tint='black'):
    a, b = np.asarray(a, float), np.asarray(b, float); t = np.linspace(0, 1, n)[:, None]; p = a + (b - a) * t; p[:, 1] -= sag * 4 * (t * (1 - t))[:, 0]
    tube('rubber', p, rad, seg, tint, step=9)

def rail_bars(z0, z1, y, h, d, tint='green', gap=.11):
    for yy in (y + .06, y + h): facebox('sheet', z0, yy - .02, z1, yy + .02, d - .02, d + .02, 0, tint=tint)
    for z in np.arange(z0 + gap / 2, z1, gap): facebox('sheet', z - .007, y + .06, z + .007, y + h, d - .007, d + .007, 0, tint=tint, cut=2)
def side_bars(z, y, h, d0, d1, tint):
    for yy in (y + .06, y + h): facebox('sheet', z - .015, yy - .02, z + .015, yy + .02, d0, d1, 0, tint=tint)
    for d in np.arange(d0 + .06, d1, .11): facebox('sheet', z - .007, y + .06, z + .007, y + h, d - .007, d + .007, 0, tint=tint, cut=2)

def cloth(mat, z, y, w, h, d, tint, sway=.03):
    """Washing on a pole: hangs in soft folds."""
    nu, nv = 9, 9; i, j = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv)); ph = r.random() * 6
    dd = d + np.sin(i * 9 + ph) * sway * (.35 + j) + np.sin(i * 17 + ph * 2) * sway * .35 * j; zz = z + (i - .5) * w * (1 - .06 * j); yy = y - j * h - np.abs(np.sin(i * 7 + ph)) * .02
    p = np.stack([X + dd, yy, zz], -1); du = np.gradient(p, axis=1); dv = np.gradient(p, axis=0); n = np.cross(dv, du); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    if n[..., 0].mean() < 0: n = -n
    k = np.arange(nu * nv).reshape(nv, nu); t = np.stack([k[:-1, :-1], k[:-1, 1:], k[1:, 1:], k[:-1, :-1], k[1:, 1:], k[1:, :-1]], -1).reshape(-1, 3)
    bag(f'{mat}|prop').add(p.reshape(-1, 3), n.reshape(-1, 3), np.stack([i * w, -j * h], -1).reshape(-1, 2), t, uv1=(TINTS[tint], 1))

def window(z0, y0, z1, y1, d, kind, u0=.6, v0=.9, tint='alu', split=2, seed=None):
    """Aluminium sliding window, d meters out from the wall (inside it when below zero)."""
    f = .045; kw = dict(tint=tint, cut=.9)
    for a in ((z0, y0, z1, y0 + f), (z0, y1 - f, z1, y1), (z0, y0, z0 + f, y1), (z1 - f, y0, z1, y1)): facebox('sheet', *a, d - .05, d + .02, .004, **kw)
    s = seed if seed is not None else int(r.integers(900))
    for i in range(split):
        a, b = z0 + (z1 - z0) * i / split, z0 + (z1 - z0) * (i + 1) / split; o = .012 * (i % 2)
        for q in ((a, y0 + f, a + .035, y1 - f), (b - .035, y0 + f, b, y1 - f)): facebox('sheet', *q, d - .03 - o, d - o, .003, **kw)
        # seen from the street (east), left is south
        pane(F(b, y0, d - .02 - o), F(a, y0, d - .02 - o), F(a, y1, d - .02 - o), F(b, y1, d - .02 - o), kind, u0 + (z1 - b), v0, s)

def cage(z0, y0, z1, y1, d, tint):
    for y in np.arange(y0, y1 + .01, (y1 - y0) / 7): tube('rust' if tint == 'none' else 'sheet', [F(z0, y, 0), F(z0, y, d), F(z1, y, d), F(z1, y, 0)], .007, 4, tint, step=.8)
    for z in np.arange(z0, z1 + .01, .16): tube('rust' if tint == 'none' else 'sheet', [F(z, y0, d), F(z, y1, d)], .006, 4, tint, step=.8)

def kind_of_window():
    """0 dark, 1 a lit home, 2 a lit home behind curtains, 3 the blue of a screen, 4 an office."""
    return int(r.choice([0, 1, 2, 3], p=[.52, .20, .22, .06]))

# ---------------------------------------------------------------- old housing

GROUND, STOREY, FLOORS, BAY = 3.9, 3.24, 13, 40 / 12
PAINTS = ['plaster', 'paint', 'plaster', 'paint', 'plaster']
def housing():
    zs = [10 - BAY * i for i in range(13)]
    # Ledges and columns carry the whole front.
    for f in range(FLOORS + 1):
        y = GROUND + f * STOREY; facebox('concrete', -30, y - .2, 10, y + .02, -.1, .30, .012, grp='map', dens=22 if f == 0 else None)
        if f < FLOORS:
            for z in zs: facebox('concrete', z - .17, y + .02, z + .17, y + STOREY - .2, -.1, .13, .012, grp='map', skip='')
    for f in range(FLOORS):
        y = GROUND + .02 + f * STOREY; top = GROUND + (f + 1) * STOREY - .2
        for b in range(12):
            z1, z0 = zs[b] - .17, zs[b + 1] + .17; mid = (z0 + z1) / 2; mat = PAINTS[(b * 7 + f * 3) % 5]; what = r.choice(['pair', 'balcony', 'boxed', 'small'], p=[.36, .30, .20, .14])
            sign_here = f < 5 and -9.5 > mid > -25
            if f == 0 and -11 < mid < -2: what = 'pair'
            kind = kind_of_window()
            if what == 'pair':
                w0, w1, h0, h1 = mid - .95, mid + .95, y + .95, y + 2.3
                wall(mat, 'x', X, 1, z0, y, z1, top, [(w0, h0, w1, h1)], .16)
                window(w0, h0, w1, h1, -.10, kind, .6, .95); facebox('stone', w0 - .08, h0 - .07, w1 + .08, h0, -.02, .09, .008); facebox('concrete', w0 - .15, h1 + .02, w1 + .15, h1 + .09, 0, .34, .01)
                if r.random() < .55 and f > 0: cage(w0 - .06, h0 - .02, w1 + .06, h1 + .02, .34, pick('none', 'grey', 'green', 'none'))
                if r.random() < .8:
                    cz = pick(w0 + .35, w1 - .35); bracket(cz - .3, cz + .3, y + .22); cooler(turn(F(cz, y + .25, .27), 90 + r.normal(0, 1.5)), tint=pick('cream', 'white', 'grey', 'cream'))
                    tube('canvas', [F(cz - .36, y + .4, .2), F(cz - .5, y + .42, .06), F(cz - .5, y + .85, .04), F(cz - .44, y + .92, -.02)], .022, 6, 'cream', round_corners=.08); tube('rubber', [F(cz - .3, y + .26, .2), F(cz - .42, y + .05, .32), F(cz - .43, y - 1.6 - r.random(), .33)], .008, 4, 'grey')
            elif what == 'balcony':
                D = 1.15; ry = 1.02
                wall(mat, 'x', X - D, 1, z0, y, z1, top, [(mid - 1.1, y + .06, mid + .2, y + 2.3), (mid + .45, y + .95, mid + 1.15, y + 1.95)], .06)
                quad(mat, F(z1, y), F(z1, y, -D), F(z1, top, -D), F(z1, top)); quad(mat, F(z0, y, -D), F(z0, y), F(z0, top), F(z0, top, -D))
                quad('cast', F(z1, y + .01), F(z0, y + .01), F(z0, y + .01, -D), F(z1, y + .01, -D)); quad('plaster', F(z1, top, -D), F(z0, top, -D), F(z0, top), F(z1, top))
                s = int(r.integers(900)); window(mid - 1.1, y + .06, mid + .2, y + 2.3, -D - .02, kind, .4, .06, seed=s); window(mid + .45, y + .95, mid + 1.15, y + 1.95, -D - .02, kind, 2.2, .95, split=1, seed=s)
                if kind: EMIT_window(mid - 1.1, y + .3, mid + .2, y + 2.2, -D + .03, kind)
                if r.random() < .5: rail_bars(z0, z1, y, ry, .06, pick('green', 'grey', 'blue', 'iron'))
                else: facebox(mat, z0, y, z1, y + .86, .02, .14, .01, grp='map'); facebox('sheet', z0, y + .98, z1, y + 1.02, .06, .10, 0, tint='alu')
                if r.random() < .75:
                    py = top - .45; tube('sheet', [F(z0, py, -.25), F(z1, py, -.25)], .013, 6, 'alu'); zz = z0 + .3
                    while zz < z1 - .4:
                        w = r.uniform(.35, .7); cloth(pick('canvas', 'weave'), zz + w / 2, py, w, r.uniform(.5, .95), -.25, pick('white', 'grey', 'cream', 'dark', 'teal', 'red', 'white', 'blue', 'black')); zz += w + r.uniform(.05, .3)
                if r.random() < .5: cooler(turn(F(z1 - .55, y + .03, -.75), 90), tint='cream')
                if r.random() < .3: scan('fern', F(z0 + .4, y + .02, -.35), r.random() * 360, .8)
            elif what == 'boxed':
                d = .55; tn = pick('grey', 'cream', 'green', 'white'); a, bb = z0 + .12, z1 - .12
                wall(mat, 'x', X, 1, z0, y, z1, top, [(a, y + .05, bb, y + 2.45)], 0)
                facebox('sheet', a, y + .05, bb, y + 1.0, 0, d, .01, tint=tn, cut=.6); facebox('sheet', a - .05, y + 2.4, bb + .05, y + 2.46, 0, d + .12, .005, tint=tn)
                for q in np.arange(a + .1, bb, .16): facebox('sheet', q, y + .1, q + .02, y + .96, d, d + .012, 0, tint=tn, cut=2)
                window(a, y + 1.0, bb, y + 2.4, d - .02, kind, .1, 1.0, tn if tn != 'cream' else 'alu', 4)
                for q in (a, bb): facebox('sheet', q - .02, y + 1., q + .02, y + 2.4, 0, d, 0, tint=tn)
                tube('rust', [F(a + .1, y - .02, .02), F(a + .1, y + .04, d - .05)], .02, 5); tube('rust', [F(bb - .1, y - .02, .02), F(bb - .1, y + .04, d - .05)], .02, 5)
            else:
                w0, h0 = mid - .3, y + 1.35; wall(mat, 'x', X, 1, z0, y, z1, top, [(w0, h0, w0 + .7, h0 + .75), (z0 + .35, y + 1.4, z0 + .85, y + 1.9)], .14)
                window(w0, h0, w0 + .7, h0 + .75, -.09, kind, 1.2, 1.35, split=1); window(z0 + .35, y + 1.4, z0 + .85, y + 1.9, -.09, 0, 1.2, 1.35, split=1)
                bracket(mid + .55, mid + 1.1, y + .3); cooler(turn(F(mid + .82, y + .33, .27), 90), tint=pick('white', 'cream'))
                tube('sheet', [F(z1 - .3, y, .06), F(z1 - .3, y + 1.9, .06), F(z1 - .3, y + 2., -.02)], .035, 8, 'grey', round_corners=.1); lathe('sheet', [(.09, 0), (.1, .05), (.02, .12)], F(z1 - .75, y + 2.2, .1), 12, 'alu')
    for b in (1, 3, 5, 7, 9, 11): downpipe(zs[b] + .30, .15 if b not in (4, 5) else GROUND, 46, .13 + .16, .05, 'sheet', pick('grey', 'green', 'cream', 'iron'), 3.24, b not in (4, 5))
    for b in (2, 6, 8, 10):
        for k in range(3): tube('rubber', [F(zs[b] - .06 + k * .05, 4.2 + k * .3, .15), F(zs[b] - .06 + k * .05 + r.normal(0, .02), 20, .15), F(zs[b] - .06 + k * .05, 44, .15)], .009 + .004 * k, 5, 'black', step=1.6)
    for f in range(0, 12):
        for k in range(3):  # cables slung along the front, floor by floor
            z = 9.5 - r.random() * 3; y = GROUND + f * STOREY - .28 - k * .04
            while z > -29: n = z - r.uniform(2.6, 3.6); cable(F(z, y, .32), F(max(n, -30), y, .32), r.uniform(.03, .14), .007 + .004 * r.random(), 4, 8); z = n
    box('concrete', -23, 0, -30, X - 1.3, 46, 10, 0, grp='map', skip='ed', dens=3); quad('cast', V(-23, 46, 10), V(X + .3, 46, 10), V(X + .3, 46, -30), V(-23, 46, -30), dens=3)
    wall('concrete', 'z', 10, 1, X - 1.31, 0, X + .13, 46, dens=5); wall('concrete', 'z', -30, -1, X - 1.31, 0, X + .13, 46, dens=5)
    # The roof: tanks, dishes, masts.
    for z in (6, -4, -15, -24): lathe('sheet', [(0, 0), (.9, 0), (.92, 1.7), (.6, 1.95), (0, 2.0)], V(-10.6, 46.6, z), 18, 'cream'); box('concrete', -11.6, 46, z - 1, -9.6, 46.6, z + 1, .02)
    for k in range(9): z = r.uniform(-29, 9); h = r.uniform(2, 5); tube('sheet', [V(-9.6, 46, z), V(-9.6, 46 + h, z)], .02, 5, 'grey'); [tube('sheet', [V(-9.6, 46 + h - j * .22, z - .5 + j * .05), V(-9.6, 46 + h - j * .22, z + .5 - j * .05)], .006, 4, 'alu') for j in range(5)]

def EMIT_window(z0, y0, z1, y1, d, kind):
    c = {1: (.42, .27, .13), 2: (.38, .22, .10), 3: (.05, .10, .22)}.get(kind)
    if c: emit(F(z1, y0, d), F(z0, y0, d), F(z0, y1, d), F(z1, y1, d), np.array(c) * .8)

def shutter(z0, z1, y1, tint, d=-.12, y0=.15, open_=0.):
    """A rolling shutter of steel slats, as on every closed shop."""
    y = y0 + open_; k = 0
    while y < y1 - .3:
        facebox('sheet', z0, y, z1, y + .062, d - .012, d + .006, .008, tint=tint, cut=.5); quad('rubber', F(z1, y + .062, d - .008), F(z0, y + .062, d - .008), F(z0, y + .075, d - .008), F(z1, y + .075, d - .008), grp='prop', tint='black'); y += .075
    facebox('sheet', z0 - .02, y1 - .34, z1 + .02, y1, d - .05, .16, .02, tint='grey'); facebox('steel', z0, y0 + open_, z1, y0 + open_ + .09, d - .02, d + .03, .01, tint='alu')
    for z in (z0, z1): facebox('steel', z - .035, y0, z + .035, y1 - .3, d - .04, d + .05, .005, tint='alu')
    facebox('steel', (z0 + z1) / 2 - .06, y0 + open_ + .02, (z0 + z1) / 2 + .06, y0 + open_ + .06, d + .02, d + .06, .008, tint='grey')

def ground_floor():
    zs = [10 - BAY * i for i in range(13)]; T = GROUND - .2
    for i, z in enumerate(zs):
        if -11.2 < z < -2.8 and z not in (zs[4], zs[6]) and not (abs(z + 3.33) < .1): continue
        facebox('stone', z - .22, .15, z + .22, T, -.1, .1, .015, grp='map', dens=40)
    def bay(i): return zs[i + 1] + .22, zs[i] - .22
    # Two closed shops.
    for i, tn in ((0, 'green'), (1, 'blue')):
        z0, z1 = bay(i); wall('paint', 'x', X, 1, z0, .15, z1, T, [(z0 + .1, .15, z1 - .1, 3.0)], .2, dens=30); shutter(z0 + .12, z1 - .12, 3.0, tn)
    # The wall you can put your nose on: tiles below, plaster above, everything a landlord screws on.
    z0, z1 = bay(2); wall('plaster', 'x', X, 1, z0, 1.38, z1, T, [(z0 + .3, 2.72, z0 + .9, 3.2)], .15, dens=64); wall('tiles', 'x', X + .015, 1, z0, .3, z1, 1.38, dens=64)
    facebox('stone', z0, .15, z1, .3, 0, .035, .008, grp='map', dens=64); facebox('timber', z0, 1.375, z1, 1.41, 0, .032, .006, tint='dark')
    closeup(z0, z1)
    # The way up to the flats: a steel gate, a tube light, letter boxes.
    z0, z1 = bay(3); wall('plaster', 'x', X, 1, z0, .15, z1, T, [(z0 + .15, .15, z1 - .5, 2.75)], 0, dens=40); stairs(z0 + .15, z1 - .5)
    # Beyond the bar: medicine, a hotel, shutters.
    z0, z1 = bay(6)[0] , bay(6)[1]
    pharmacy(-14.8, -11.4); hotel(-18.1, -15.2)
    for i, tn in ((9, 'grey'), (10, 'green'), (11, 'grey')):
        z0, z1 = bay(i); wall('paint', 'x', X, 1, z0, .15, z1, T, [(z0 + .1, .15, z1 - .1, 2.9)], .2, dens=16); shutter(z0 + .12, z1 - .12, 2.9, tn)

def closeup(z0, z1):
    # Meter box with a glass front, conduits, a junction, a valve, an intercom, posters, a tap, an old lamp.
    mz = 1.15
    facebox('sheet', mz, 1.62, mz + .42, 2.28, 0, .17, .012, tint='grey', cut=.15); facebox('sheet', mz + .02, 1.64, mz + .40, 2.26, .17, .182, .006, tint='grey', cut=.15)
    lathe('glass', [(.0, 0), (.085, 0), (.085, .03), (.07, .05), (0, .055)], V(0, 0, 0), 24, m=lambda q, d=False: (V(q[1], q[0], q[2]) if d else V(X + .18 + q[1], 2.08 + q[0], mz + .21 + q[2]))); disc('plastic', F(mz + .21, 2.08, .186), V(1, 0, 0), .078, 24, 'white')
    for zz in (mz + .05, mz + .37): [disc('steel', F(zz, yy, .184), V(1, 0, 0), .009, 8, 'alu') for yy in (1.67, 2.23)]
    picture('volt', F(mz + .37, 1.68, .184), F(mz + .05, 1.68, .184), F(mz + .05, 1.89, .184), F(mz + .37, 1.89, .184))
    tube('sheet', [F(mz + .1, 1.62, .05), F(mz + .1, .34, .05)], .014, 8, 'grey'); tube('sheet', [F(mz + .16, 1.62, .05), F(mz + .16, 1.2, .05), F(z1 - .02, 1.2, .05)], .012, 8, 'grey', round_corners=.07)
    for k, dz in enumerate((.12, .2, .28)): tube('sheet', [F(mz + dz, 2.28, .06), F(mz + dz, 3.0 + k * .1, .06), F(z0 + .02, 3.0 + k * .1, .06)], .013, 8, pick('grey', 'cream'), round_corners=.1)
    for zz in np.arange(z0 + .2, mz, .55): facebox('steel', zz, 2.96, zz + .02, 3.24, .0, .08, .003, tint='alu')
    for yy in (.6, 1.0): facebox('steel', mz + .08, yy, mz + .12, yy + .02, 0, .068, .002, tint='alu')
    # A thick water pipe with a wheel.
    tube('rust', [F(2.72, .3, .09), F(2.72, 3.7, .09)], .034, 14); [tube('rust', [F(2.72, y, .09), F(2.72, y + .07, .09)], .046, 14, cap=True) for y in (.62, 1.72, 2.9)]
    tube('rust', [F(2.72, 1.12, .09), F(2.72, 1.12, .2)], .022, 10); tube('sheet', [F(2.72 + np.cos(t) * .062, 1.12 + np.sin(t) * .062, .205) for t in np.linspace(0, 2 * np.pi, 25)], .008, 6, 'red', step=9)
    for t in np.arange(5) * 2 * np.pi / 5: tube('sheet', [F(2.72, 1.12, .205), F(2.72 + np.cos(t) * .06, 1.12 + np.sin(t) * .06, .205)], .005, 5, 'red')
    # Intercom, 6 by 2 buttons.
    iz = .42; facebox('steel', iz, 1.28, iz + .2, 1.72, 0, .028, .006, tint='alu', cut=.1); facebox('plastic', iz + .03, 1.6, iz + .17, 1.69, .028, .03, 0, tint='black')
    for i in range(6): [facebox('plastic', iz + .035 + j * .075, 1.32 + i * .043, iz + .09 + j * .075, 1.347 + i * .043, .028, .034, .003, tint='cream') for j in (0, 1)]
    picture('address', F(iz + .36, 2.02, .012), F(iz - .16, 2.02, .012), F(iz - .16, 2.13, .012), F(iz + .36, 2.13, .012), 'enamel'); facebox('steel', iz - .165, 2.015, iz + .365, 2.135, 0, .011, .003, tint='alu')
    for n, zz, yy, w, tilt in (('quiet', 2.52, 1.52, .3, .8), ('missing', 2.16, 1.60, .21, -2.2), ('room', 1.94, 1.98, .24, 1.6), ('festival', 2.55, 2.02, .32, -1), ('missing', .27, 2.35, .21, 3)):
        h = w * 1.4; c, s = np.cos(np.radians(tilt)), np.sin(np.radians(tilt)); q = lambda a, b, d=.004: F(zz - (a * c - b * s), yy + a * s + b * c, d)
        if zz == 2.52 or zz == 2.55: zz -= .22
        k = .009 if n == 'missing' else .004; picture(n, q(0, 0, k), q(w, 0, k), q(w, h, k), q(0, h, k))
    facebox('sheet', z0 + .28, 2.7, z0 + .92, 3.22, -.02, .03, .005, tint='grey'); [facebox('sheet', z0 + .32, 2.75 + k * .055, z0 + .88, 2.785 + k * .055, .01, .045, .004, tint='grey') for k in range(8)]
    # A bulkhead lamp in a cage throws the warm patch you read the wall by.
    lz = 1.75; lathe('sheet', [(0, 0), (.1, 0), (.105, .05), (.09, .06)], V(0, 0, 0), 20, 'grey', m=lambda q, d=False: (V(q[1], q[0], q[2]) if d else V(X + q[1], 2.72 + q[0], lz + q[2])))
    lathe('glow', [(.082, .05), (.08, .09), (.055, .125), (0, .14)], V(0, 0, 0), 20, m=lambda q, d=False: (V(q[1], q[0], q[2]) if d else V(X + q[1], 2.72 + q[0], lz + q[2]))); lit_as(4)
    for a in (0, np.pi / 3, 2 * np.pi / 3): tube('sheet', [F(lz + np.cos(a) * s * .1, 2.72 + np.sin(a) * s * .1, .055 + .1 * np.sqrt(max(0, 1 - s * s))) for s in np.linspace(-1, 1, 11)], .004, 5, 'grey', step=9)
    emit(F(lz + .07, 2.64, .15), F(lz - .07, 2.64, .15), F(lz - .07, 2.80, .15), F(lz + .07, 2.80, .15), (17, 10, 4.6)); emit(F(lz - .06, 2.62, .14), F(lz + .06, 2.62, .14), F(lz + .06, 2.62, .03), F(lz - .06, 2.62, .03), (17, 10, 4.6))
    LIGHTS.append([[X + .17, 2.7, lz], [0, 0, .07], [0, .07, 0], [17, 10, 4.6], 0])

def stairs(z0, z1):
    D = 2.6
    for a, b in ((z1, z1), (z0, z0)):
        quad('tiles' , *( (F(z1, .15), F(z1, .15, -D), F(z1, 2.75, -D), F(z1, 2.75)) if a == z1 else (F(z0, .15, -D), F(z0, .15), F(z0, 2.75), F(z0, 2.75, -D))), dens=22)
    quad('slabs', F(z1, .155), F(z0, .155), F(z0, .155, -D), F(z1, .155, -D), dens=22); quad('plaster', F(z1, 2.75, -D), F(z0, 2.75, -D), F(z0, 2.75), F(z1, 2.75), dens=22); quad('plaster', F(z1, .15, -D), F(z0, .15, -D), F(z0, 2.75, -D), F(z1, 2.75, -D), dens=22)
    for i in range(9): facebox('cast', z0, .15 + i * .17, z1, .32 + i * .17, -D, -D + .26 * (9 - i) - .0, .01, grp='map', skip='wnsd', dens=20)
    facebox('sheet', z0 + .3, 2.66, z1 - .3, 2.72, -1.2, -1.08, .008, tint='white'); tube('glow', [F(z0 + .36, 2.635, -1.14), F(z1 - .36, 2.635, -1.14)], .017, 8, uv1=(5, 0))
    emit(F(z0 + .36, 2.62, -1.2), F(z1 - .36, 2.62, -1.2), F(z1 - .36, 2.62, -1.08), F(z0 + .36, 2.62, -1.08), (6, 7.4, 6.6))
    # Folding gate, half open.
    for k in range(9): z = z0 + .04 + k * .11; tube('sheet', [F(z, .16, -.06), F(z, 2.7, -.06)], .009, 6, 'green'); [tube('sheet', [F(z, y, -.055), F(z + .11, y + .22, -.055)], .005, 4, 'green') or tube('sheet', [F(z, y + .22, -.065), F(z + .11, y, -.065)], .005, 4, 'green') for y in np.arange(.3, 2.4, .44) if k < 8]
    for y in (.17, 2.7): facebox('steel', z0, y - .02, z1, y + .02, -.09, -.03, 0, tint='grey')
    for i in range(4):
        for j in range(3): facebox('sheet', z1 + .06 + j * .13, 1.05 + i * .24, z1 + .18 + j * .13, 1.27 + i * .24, 0, .09, .006, tint=pick('grey', 'cream', 'green')) ; facebox('rubber', z1 + .08, 1.22 + i * .24, z1 + .42, 1.232 + i * .24, .088, .092, 0, tint='black')

def pharmacy(z0, z1):
    T = GROUND - .2; D = 3.2; wall('tiles', 'x', X, 1, z0 - .2, .15, z1 + .4, T, [(z0, .5, z1, 2.9)], .12, dens=22)
    for a in (z0, z1): facebox('steel', a - .03, .5, a + .03, 2.9, -.1, .02, .004, tint='alu')
    for a in (z0 + 1.15, z0 + 2.3): facebox('steel', a - .02, .5, a + .02, 2.9, -.08, 0, .004, tint='alu')
    facebox('steel', z0, 2.86, z1, 2.92, -.1, .02, .004, tint='alu'); facebox('stone', z0 - .05, .44, z1 + .05, .5, -.1, .08, .008)
    quad('tiles', F(z1, .5, -D), F(z0, .5, -D), F(z0, 2.9, -D), F(z1, 2.9, -D), dens=14); quad('tiles', F(z1, .5), F(z1, .5, -D), F(z1, 2.9, -D), F(z1, 2.9), dens=14); quad('tiles', F(z0, .5, -D), F(z0, .5), F(z0, 2.9), F(z0, 2.9, -D), dens=14)
    quad('tiles', F(z1, .5), F(z0, .5), F(z0, .5, -D), F(z1, .5, -D), dens=14); quad('plaster', F(z1, 2.9, -D), F(z0, 2.9, -D), F(z0, 2.9), F(z1, 2.9), dens=14)
    picture('shelves', F(z1 - .1, .7, -D + .3), F(z0 + .1, .7, -D + .3), F(z0 + .1, 2.6, -D + .3), F(z1 - .1, 2.6, -D + .3), 'print'); picture('shelves', F(z1 - .02, .7, -.4), F(z1 - .02, .7, -D + .3), F(z1 - .02, 2.5, -D + .3), F(z1 - .02, 2.5, -.4), 'print')
    facebox('sheet', z0 + .5, .5, z1 - .5, 1.4, -2.2, -1.6, .02, tint='white')
    for d in (-.8, -2): tube('glow', [F(z0 + .3, 2.84, d), F(z1 - .3, 2.84, d)], .02, 6, uv1=(6, 0)); emit(F(z0 + .3, 2.82, d - .1), F(z1 - .3, 2.82, d - .1), F(z1 - .3, 2.82, d + .1), F(z0 + .3, 2.82, d + .1), (7, 8.6, 8.8))
    glassy(z0, .5, z1, 2.9, -.05)

def glassy(z0, y0, z1, y1, d): bag('glass|prop').add([F(z1, y0, d), F(z0, y0, d), F(z0, y1, d), F(z1, y1, d)], np.tile([1., 0, 0], (4, 1)), [(0, 0), (z1 - z0, 0), (z1 - z0, y1 - y0), (0, y1 - y0)], [[0, 1, 2], [0, 2, 3]])

def hotel(z0, z1):
    T = GROUND - .2; D = 2.4; wall('stone', 'x', X, 1, z0 - .2, .15, z1 + .2, T, [(z0 + .7, .15, z1 - .7, 2.6)], 0, dens=22); a, b = z0 + .7, z1 - .7
    quad('marble', F(b, .16), F(a, .16), F(a, .16, -D), F(b, .16, -D), dens=20); quad('timber', F(b, .15), F(b, .15, -D), F(b, 2.6, -D), F(b, 2.6), dens=20); quad('timber', F(a, .15, -D), F(a, .15), F(a, 2.6), F(a, 2.6, -D), dens=20)
    quad('timber', F(b, .15, -D), F(a, .15, -D), F(a, 2.6, -D), F(b, 2.6, -D), dens=20); quad('timber', F(b, 2.6, -D), F(a, 2.6, -D), F(a, 2.6), F(b, 2.6), dens=20)
    for d in (-.3, -1.2, -2.1): facebox('glow', a, 2.56, b, 2.585, d - .03, d + .03, 0); lit_as(7, 6); emit(F(a, 2.55, d - .04), F(b, 2.55, d - .04), F(b, 2.55, d + .04), F(a, 2.55, d + .04), (22, 7, 3))
    picture('rest', F(z0 + .62, 1.2, .06), F(z0 + .08, 1.2, .06), F(z0 + .08, 1.74, .06), F(z0 + .62, 1.74, .06), 'lightbox', 1.2); facebox('sheet', z0 + .06, 1.18, z0 + .64, 1.76, 0, .055, .006, tint='dark')
    scan('plant', F(b + .35, .15, .32), 40, .9)

# ---------------------------------------------------------------- the noodle bar

def bar():
    z0, z1, x0, x1, y0, y1 = -11., -3., -14.5, -9., .15, 3.6
    M = dict(dens=30)
    quad('slabs', V(x0, y0 + .005, z1), V(x1, y0 + .005, z1), V(x1, y0 + .005, z0), V(x0, y0 + .005, z0), **M); quad('plaster', V(x0, y1, z0), V(x1, y1, z0), V(x1, y1, z1), V(x0, y1, z1), dens=20)
    quad('tiles', V(x0, y0, z1), V(x0, y0, z0), V(x0, y1, z0), V(x0, y1, z1), **M); quad('tiles', V(x1, y0, z1), V(x0, y0, z1), V(x0, y1, z1), V(x1, y1, z1), dens=26); quad('tiles', V(x0, y0, z0), V(x1, y0, z0), V(x1, y1, z0), V(x0, y1, z0), dens=26)
    for z in (z0, -7, z1): facebox('timber', z - .09, y0, z + .09, 3.2, -.09, .09, .012, grp='map', dens=40, tint='dark')
    facebox('timber', z0, 3.05, z1, 3.27, -.1, .1, .012, grp='map', dens=30); facebox('paint', z0 - .1, 3.27, z1 + .1, GROUND - .2, -.1, .06, .01, grp='map', dens=30)
    # Counter: a slab of old timber on tiles, with a low shelf for elbows.
    facebox('tiles', z0 + 1.3, y0, z1 - .1, 1.0, -.62, -.42, .008, grp='map', dens=44); facebox('timber', z0 + 1.25, 1.0, z1 - .05, 1.07, -.72, -.02, .014, grp='map', dens=50); facebox('timber', z0 + 1.25, 1.22, z1 - .05, 1.26, -.98, -.68, .01, grp='map', dens=40); facebox('boards', z0 + 1.3, 1.07, z1 - .1, 1.22, -.74, -.70, .004)
    facebox('sheet', z0 + 1.3, y0, z1 - .2, .95, -1.02, -.98, .004, tint='alu')
    # Kitchen along the back: steel table, stoves with pots, hood, shelves.
    bx = x0 + .02
    box('steel', bx, .95, z0 + 1.2, bx + .75, 1.0, z1 - .6, .008, tint='alu', cut=.25); box('steel', bx, .3, z0 + 1.25, bx + .7, .34, z1 - .65, .006, tint='alu')
    for z in np.arange(z0 + 1.3, z1 - .5, 1.05): [tube('steel', [V(xx, .15, z), V(xx, .95, z)], .02, 8, 'alu') for xx in (bx + .06, bx + .68)]
    for i, z in enumerate((-9., -8.2, -7.35)):
        R = (.27, .24, .29)[i]; H = (.42, .36, .46)[i]; lathe('steel', [(0, 0), (R, 0), (R + .004, .02), (R + .004, H - .02), (R + .014, H), (R, H + .006), (R - .008, H - .01), (R - .01, H * .86), (0, H * .85)], V(bx + .38, 1.05, z), 32, 'alu')
        [tube('steel', [V(bx + .38 + np.sin(s) * (R + .0), 1.05 + H * .75, z + np.cos(s) * R), V(bx + .38 + np.sin(s) * (R + .06), 1.05 + H * .78, z + np.cos(s) * (R + .06)), V(bx + .38 + np.sin(s + .22) * (R + .0), 1.05 + H * .75, z + np.cos(s + .22) * R)], .008, 6, 'alu') for s in (.4, 3.5)]
        lathe('rust', [(.17, 0), (.2, .05), (.17, .05)], V(bx + .38, 1.0, z), 16)
    box('steel', bx, 2.05, -9.6, bx + .95, 2.5, -6.8, .01, tint='alu', cut=.4); quad('steel', V(bx + .95, 2.5, -6.8), V(bx + .95, 2.5, -9.6), V(bx + .3, 3.1, -9.3), V(bx + .3, 3.1, -7.1), grp='prop', tint='alu'); tube('sheet', [V(bx + .3, 3.0, -8.2), V(bx + .3, 3.6, -8.2)], .2, 20, 'alu')
    for y in (1.75, 2.15): box('timber', bx, y, -6.3, bx + .3, y + .03, z1 - .3, .004)
    for y in (1.78, 2.18):
        z = -6.2
        while z < z1 - .5:
            if r.random() < .55: n = int(r.integers(3, 9)); [lathe('plastic', [(.03, 0), (.045, .008), (.07, .045), (.078, .06), (.072, .058), (.05, .02), (0, .015)], V(bx + .15, y + k * .02, z), 18, 'white') for k in range(n)]; z += .19
            else: bottle(V(bx + .14, y, z), pick('green', 'brown', 'dark', 'red')); z += .1
    # The menu hangs in strips over the kitchen and on the side wall.
    for k in range(14): z = -10.4 + k * .27; picture(f'menu{k % 10}', V(-10.4, 2.52, z + .2), V(-10.4, 2.52, z), V(-10.4, 3.2, z), V(-10.4, 3.2, z + .2))
    for k in range(9): x = -13.6 + k * .33; picture(f'menu{(k * 3) % 10}', V(x, 1.9, z0 + .012), V(x + .22, 1.9, z0 + .012), V(x + .22, 2.75, z0 + .012), V(x, 2.75, z0 + .012))
    box('timber', -10.42, 3.2, -10.6, -10.38, 3.24, -6.5, .004)
    # On the counter: chopsticks, sauce, bowls being eaten from, a till, a cat that waves.
    for z in (-9.2, -7.6, -6., -4.4):
        lathe('plastic', [(0, 0), (.035, 0), (.04, .1), (.036, .1), (.03, .01)], V(-9.60, 1.26, z), 16, 'dark'); [tube('timber', [V(-9.60 + r.normal(0, .01), 1.27, z + r.normal(0, .01)), V(-9.60 + r.normal(0, .025), 1.47, z + r.normal(0, .025))], .003, 4) for _ in range(12)]
        bottle(V(-9.82, 1.26, z + .12), 'dark', .8); bottle(V(-9.80, 1.26, z + .21), 'red', .7); lathe('plastic', [(0, 0), (.03, 0), (.03, .06), (.012, .075), (0, .075)], V(-9.7, 1.26, z - .1), 14, 'red')
    for z in (-8.3, -5.35, -4.75): bowl(V(-9.35, 1.07, z))
    # Lamps over the counter: old factory pendants, photographed ones.
    for z in (-9.4, -7.8, -6.2, -4.6):
        scan('lamp', V(-9.75, 2.02, z), z * 77 % 360, .85); lathe('glow', [(0, 0), (.05, .02), (.06, .06), (.03, .12), (0, .13)], V(-9.75, 2.07, z), 14); lit_as(8)
        emit(V(-9.87, 2.04, z - .12), V(-9.63, 2.04, z - .12), V(-9.63, 2.04, z + .12), V(-9.87, 2.04, z + .12), (52, 29, 11.5)); LIGHTS.append([[-9.75, 2.06, z], [.09, 0, 0], [0, 0, .09], [40, 22, 9], 0])
    box('sheet', bx + .5, 2.03, -9.3, bx + .62, 2.05, -7.1, 0, tint='white'); tube('glow', [V(bx + .56, 2.02, -9.2), V(bx + .56, 2.02, -7.2)], .015, 6, uv1=(9, 0)); emit(V(bx + .4, 2.0, -9.2), V(bx + .7, 2.0, -9.2), V(bx + .7, 2.0, -7.2), V(bx + .4, 2.0, -7.2), (11, 9.4, 6.4))
    # Short curtains across the front, and stools.
    for k in range(6): noren(-10.75 + k * 1.28, 1.2, 3.03, .62)
    for k, z in enumerate((-9.3, -8.45, -7.55, -6.55, -5.7, -4.7, -3.9)): scan('stool', V(-8.55 + r.normal(0, .06), .15, z + r.normal(0, .05)), 90 + r.normal(0, 22) + (150 if k == 4 else 0), .94)
    # An awning of ribbed steel on rusty arms, under the big sign.
    awning(z0 - .2, z1 + .2, 3.42, 1.35)
    scan('fan', V(-13.9, 2.62, -3.6), 130, .9); box('timber', -14.5, 2.58, -4., -13.6, 2.62, -3.02, .005)
    box('sheet', -14.4, .15, -4.3, -13.75, 1.95, -3.2, .02, tint='white', cut=.3); box('steel', -13.75, .9, -4.25, -13.72, 1.3, -4.2, .006, tint='alu')

def bottle(at, tint, s=1.): lathe('gloss', [(0, 0), (.03 * s, 0), (.032 * s, .01), (.032 * s, .13 * s), (.013 * s, .18 * s), (.012 * s, .22 * s), (.015 * s, .225 * s), (.015 * s, .24 * s), (0, .24 * s)], at, 14, tint)
def bowl(at):
    lathe('gloss', [(0, 0), (.045, 0), (.05, .012), (.1, .055), (.112, .085), (.108, .087), (.095, .062), (0, .06)], at, 28, 'red'); disc('gloss', at + V(0, .066, 0), V(0, 1, 0), .096, 24, 'brown')
    for _ in range(26): a, b = r.random(2) * 2 * np.pi; tube('plastic', [at + V(np.cos(a) * .08, .066, np.sin(a) * .08), at + V(r.normal(0, .03), .078, r.normal(0, .03)), at + V(np.cos(b) * .07, .066, np.sin(b) * .07)], .0022, 4, 'cream', round_corners=.03)
    disc('plastic', at + V(.03, .08, .02), V(.1, 1, .1), .025, 14, 'white'); disc('plastic', at + V(.03, .082, .02), V(.1, 1, .1), .013, 12, 'orange'); [tube('timber', [at + V(-.13, .09, .02 + k * .012), at + V(.12, .088, .05 + k * .02)], .0032, 4) for k in (0, 1)]

def noren(z, w, y, h):
    """One cloth of the shop's curtain, with half of its name."""
    nu, nv = 13, 9; i, j = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv)); ph = z * 3
    p = np.stack([X + .16 + np.sin(i * 8 + ph) * .022 * (.2 + j) + .02 * j, y - j * h, z + w * i], -1); n = np.cross(np.gradient(p, axis=0), np.gradient(p, axis=1)); n /= np.linalg.norm(n, axis=-1, keepdims=True); n *= np.sign(n[..., :1].mean())
    u0, v0, u1, v1 = RECT['noren']; uv = np.stack([u1 + (u0 - u1) * i, v1 + (v0 - v1) * (.08 + j * .84)], -1); k = np.arange(nu * nv).reshape(nv, nu); t = np.stack([k[:-1, :-1], k[:-1, 1:], k[1:, 1:], k[:-1, :-1], k[1:, 1:], k[1:, :-1]], -1).reshape(-1, 3)
    bag('hung|prop').add(p.reshape(-1, 3), n.reshape(-1, 3), uv.reshape(-1, 2), t, uv1=(0, 1))

def awning(z0, z1, y, d):
    nz = int((z1 - z0) / .038); z = np.linspace(z0, z1, nz); h = np.sin(np.arange(nz) * np.pi / 2) * .012; ps, ns, uv = [], [], []
    for dd, yy in ((0, y + .3), (d * .5, y + .15), (d, y)): ps.append(np.stack([np.full(nz, X + dd), yy + h, z], 1)); ns.append(np.stack([np.full(nz, .28), np.ones(nz), -np.gradient(h, z)], 1)); uv.append(np.stack([z, np.full(nz, dd)], 1))
    p, n = np.concatenate(ps), np.concatenate(ns); n /= np.linalg.norm(n, axis=1, keepdims=True); k = np.arange(3 * nz).reshape(3, nz); t = np.stack([k[:-1, :-1], k[:-1, 1:], k[1:, 1:], k[:-1, :-1], k[1:, 1:], k[1:, :-1]], -1).reshape(-1, 3)
    f = np.cross(p[t[0][1]] - p[t[0][0]], p[t[0][2]] - p[t[0][0]]); t = t if f[1] > 0 else t[:, ::-1]
    bag('sheet|prop').add(p, n, np.concatenate(uv), t, uv1=(TINTS['iron'], .6)); bag('sheet|prop').add(p - [0, .006, 0], -n, np.concatenate(uv), t[:, ::-1], uv1=(TINTS['iron'], .6))
    for q in np.arange(z0 + .2, z1, 1.6): tube('rust', [V(X, y - .28, q), V(X + d - .04, y - .03, q)], .013, 6); tube('rust', [V(X, y + .27, q), V(X + d, y - .02, q)], .013, 6)
    facebox('sheet', z0, y - .09, z1, y + .015, d - .012, d + .012, .004, tint='iron')

# ---------------------------------------------------------------- street

def street():
    quad('asphalt', V(-4.5, 0, 14), V(4.5, 0, 14), V(4.5, 0, -90), V(-4.5, 0, -90), dens=18)
    quad('asphalt', V(-60, 0, -90), V(60, 0, -90), V(60, 0, -240), V(-60, 0, -240), dens=1); quad('cast', V(9, 0, 14), V(60, 0, 14), V(60, 0, 6), V(9, 0, 6), dens=3); quad('cast', V(-60, 0, -30), V(-9, 0, -30), V(-9, 0, -90), V(-60, 0, -90), dens=2); quad('cast', V(9, 0, -34), V(60, 0, -34), V(60, 0, -90), V(9, 0, -90), dens=2)
    for s in (-1, 1):
        a, b = sorted((s * 4.8, s * 9.)); tz = s * 5.75
        lo, hi = min(tz - .15, tz + .15), max(tz - .15, tz + .15)
        for q0, q1, m in ((a, lo, 'paving' if s < 0 else 'slabs'), (lo, hi, 'tactile'), (hi, b, 'paving' if s < 0 else 'slabs')): quad(m, V(q0, .15, 14), V(q1, .15, 14), V(q1, .15, -90), V(q0, .15, -90), uv=[(q0 - lo, -14), (q1 - lo, -14), (q1 - lo, 90), (q0 - lo, 90)] if m == 'tactile' else None, dens=20)
        z = 14.
        while z > -60:  # curb stones, a meter each, none quite in line
            n = z - 1; e = r.normal(0, .004, 3); x0, x1 = sorted((s * 4.5 + e[0], s * 4.8)); box('stone', x0, -.02, n + .005, x1, .152 + e[1], z - .005, .018, grp='map' if z > -20 else 'prop', skip='d', dens=26); z = n
        # Gutter: two rows of setts and drains.
        for z in (3.2, -8.4, -19): drain(s * 4.28, z)
    for x, z in ((-1.1, 1.0), (1.9, -6.8), (-2.3, -13), (-6.9, 1.7)): manhole(x, z, .152 if x < -5 else .004)
    # Bollards and a rail along the curb.
    for z in np.arange(-1.6, -12, -1.5): bollard(-5.05, z)
    for z in (-14.5, -16.5, -18.5, -20.5): guard_rail(-4.98, z, 1.9)
    for z in np.arange(4.4, -12, -2.05): bollard(5.05, z)
    pole(-5.25, -15.2); pole(-5.25, 9.2); pole(-5.25, -36)
    for a, b in ((9.2, -15.2), (-15.2, -36), (-36, -62)):
        for k, (dx, y) in enumerate(((-.7, 8.9), (0, 9.0), (.7, 8.9), (0, 7.4), (.12, 7.1), (-.1, 6.9))): cable(V(-5.25 + dx, y, a), V(-5.25 + dx, y, b), r.uniform(.35, .7), .011 if k < 3 else .017, 5, 20)
    for z, zz, y in ((-15.2, -13, 8.3), (-15.2, -18, 7.2), (9.2, 6.5, 7.6), (9.2, 3.1, 6.9), (-15.2, -10.5, 7.4), (9.2, 8.8, 8.1)): cable(V(-5.25, 7.3 + r.random(), z), F(zz, y, .2), .25, .009, 4)
    for z, y0, y1 in ((-1.5, 12.5, 10.2), (-11.5, 15.8, 12.2), (-24, 11, 9), (5, 19, 15), (-17, 22, 19)): cable(F(z, y0, .3), V(8.9, y1, z - r.uniform(-2, 4)), r.uniform(.6, 1.3), .012, 5, 22)
    vending(4.9); trash(-2.35); crates(-11.35)
    scan('bin', V(-8.7, .15, -1.55), 90); scan('steps', V(-8.6, .15, 6.4), 60); scan('plant', V(-8.45, .15, -11.9), 200, .9); scan('fern', V(-8.55, .15, -.25), 10, .95); scan('cart', V(-8.45, .15, 7.6), 95)
    scan('planter', V(7.9, .15, -1.9), 90, 1.2); scan('planter', V(7.9, .15, -14.4), 90, 1.2); scan('fern', V(7.9, .52, -1.9), 90, 1.1); scan('plant', V(7.9, .5, -14.4), 20, 1.1)

def drain(x, z):
    box('rubber', x - .2, -.06, z - .3, x + .2, .002, z + .3, 0, tint='black', skip='d')
    for k in range(9): box('rust', x - .18, -.02, z - .27 + k * .065, x + .18, .008, z - .235 + k * .065, .004)
    for a in ((x - .21, z - .31, x + .21, z - .28), (x - .21, z + .28, x + .21, z + .31), (x - .21, z - .31, x - .18, z + .31), (x + .18, z - .31, x + .21, z + .31)): box('rust', a[0], -.02, a[1], a[2], .009, a[3], .004)
def manhole(x, z, y):
    lathe('rust', [(.39, -.004), (.39, .008), (.345, .008), (.345, 0)][::-1], V(x, y, z), 40, 'iron'); disc('plate', V(x, y + .002, z), V(0, 1, 0), .345, 40, 'iron')
def bollard(x, z):
    lathe('sheet', [(.062, 0), (.062, .02), (.048, .03), (.048, .8), (.052, .82), (.052, .86), (.03, .885), (0, .89)], V(x, .15, z), 20, 'iron'); lathe('reflect', [(.0492, .64), (.0492, .72)], V(x, .15, z), 20, 'white')
def guard_rail(x, z, w):
    tube('sheet', [V(x, .15, z), V(x, .93, z), V(x, .93, z - w), V(x, .15, z - w)], .03, 10, 'white', round_corners=.12); tube('sheet', [V(x, .55, z), V(x, .55, z - w)], .02, 8, 'white'); [tube('sheet', [V(x, .55, zz), V(x, .92, zz)], .01, 6, 'white') for zz in np.arange(z - .2, z - w, -.2)]

def pole(x, z):
    """A concrete utility pole with its transformer, arms and a hundred years of cable."""
    lathe('concrete', [(.17, 0), (.165, 1), (.12, 11), (0, 11.02)], V(x, .15, z), 20)
    for y, w in ((9.0, 1.1), (8.2, .8), (7.35, .5)): box('sheet', x - w, y - .05, z - .16, x + w, y + .04, z - .09, .005, tint='grey')
    for dx in (-.95, -.45, .45, .95): lathe('gloss', [(.0, 0), (.04, 0), (.055, .02), (.035, .035), (.05, .055), (.03, .07), (.02, .12), (0, .12)], V(x + dx, 9.04, z - .125), 14, 'white')
    for dx, y in ((-.42, 7.5), (.42, 7.5)):
        lathe('sheet', [(0, 0), (.2, 0), (.225, .03), (.225, .72), (.235, .74), (.2, .8), (0, .83)], V(x + dx, y, z + .3), 24, 'grey'); [tube('sheet', [V(x + dx + np.cos(a) * .25, y + .08, z + .3 + np.sin(a) * .25), V(x + dx + np.cos(a) * .25, y + .66, z + .3 + np.sin(a) * .25)], .012, 4, 'grey') for a in np.arange(0, 6.28, .42)]; lathe('gloss', [(.03, 0), (.045, .02), (.03, .04), (.045, .06), (.02, .1), (0, .12)], V(x + dx, y + .82, z + .3), 12, 'brown')
    box('sheet', x - .16, 5.2, z + .12, x + .16, 5.75, z + .34, .01, tint='grey'); box('sheet', x + .1, 3.3, z - .12, x + .3, 3.8, z + .12, .01, tint='grey')
    for k in range(7): a = k * .9; tube('rubber', [V(x + np.cos(a) * .17, .3 + (k % 3), z + np.sin(a) * .17), V(x + np.cos(a) * .14, 7 + (k % 4) * .4, z + np.sin(a) * .14)], .008 + .003 * (k % 3), 5, 'black', step=1.5)
    for k in range(4): tube('rubber', [V(x + np.cos(t) * (.32 + .02 * k), 6.45 + np.sin(t) * (.32 + .02 * k), z + .2 + .012 * k) for t in np.linspace(0, 6.28, 25)], .008, 4, 'black', step=9)
    for k in range(9): tube('rust', [V(x - .12, 2.6 + k * .55, z), V(x - .27, 2.6 + k * .55, z)] if k % 2 else [V(x + .12, 2.6 + k * .55, z), V(x + .27, 2.6 + k * .55, z)], .008, 5)
    picture('address', V(x - .13, 2.0, z + .171), V(x + .13, 2.0, z + .171), V(x + .13, 2.06, z + .168), V(x - .13, 2.06, z + .168), 'enamel')

def vending(z):
    """The one red thing on the street."""
    w, h, d = 1.0, 1.83, .72; a, b = z - w / 2, z + w / 2; y = .19; k = dict(tint='red', cut=.2)
    facebox('gloss', a, y, b, y + h, .12, .12 + d, .022, **k); f = .12 + d
    facebox('sheet', a + .05, y + .82, b - .05, y + h - .1, f, f + .02, .008, tint='alu', cut=.3); picture('drinks', F(b - .08, y + .85, f + .021), F(a + .08, y + .85, f + .021), F(a + .08, y + h - .13, f + .021), F(b - .08, y + h - .13, f + .021), 'lightbox', 1.35)
    emit(F(b - .08, y + .85, f + .03), F(a + .08, y + .85, f + .03), F(a + .08, y + h - .13, f + .03), F(b - .08, y + h - .13, f + .03), (1.0, 1.05, 1.05)); LIGHTS.append([[X + f + .05, y + 1.27, z], [0, 0, -.42], [0, .42, 0], [1.0, 1.05, 1.05], 1])
    facebox('plastic', a + .1, y + .16, b - .3, y + .42, f, f + .012, .01, tint='black'); facebox('sheet', a + .14, y + .19, b - .34, y + .39, f + .012, f + .02, .006, tint='dark'); facebox('steel', b - .24, y + .3, b - .08, y + .78, f, f + .015, .006, tint='alu'); facebox('plastic', b - .2, y + .6, b - .12, y + .62, f + .015, f + .02, 0, tint='black'); facebox('plastic', b - .21, y + .66, b - .11, y + .73, f + .015, f + .02, .002, tint='black')
    facebox('rubber', a + .03, .15, b - .03, y, .16, .12 + d - .04, 0, tint='black'); tube('rubber', [F(a - .02, .5, .1), F(a - .1, .2, .1), F(a - .5, .17, .06), F(a - .8, .17, .03)], .01, 5, 'black', round_corners=.1)

def trash(z):
    """Bags out for the morning, tied, slumped against the wall."""
    for k, (dz, d, s) in enumerate(((0, .35, .30), (.48, .30, .26), (-.42, .42, .25), (.18, .82, .23), (.1, .32, .22))):
        y = .15 + (0 if k < 4 else .42); n = 26; th, ph = np.meshgrid(np.linspace(0, np.pi, 16), np.linspace(0, 2 * np.pi, n)); q = r.random(6) * 6
        rr = s * (1 + .07 * np.sin(ph * 5 + q[0] + th * 3) + .05 * np.sin(ph * 9 + q[1] - th * 5) + .035 * np.sin(ph * 14 + th * 9 + q[2]) * np.sin(th) + .25 * np.exp(-(th / .22) ** 2)); yy = np.cos(th) * rr * .85; yy = np.maximum(yy, -s * .62)
        p = np.stack([X + d + np.sin(th) * np.cos(ph) * rr, y + s * .62 + yy, z + dz + np.sin(th) * np.sin(ph) * rr], -1); nn = np.cross(np.gradient(p, axis=0), np.gradient(p, axis=1)); nn /= np.linalg.norm(nn, axis=-1, keepdims=True) + 1e-9; c = p - [X + d, y + s * .62, z + dz]
        nn *= np.sign((nn * c).sum(-1, keepdims=True) + 1e-9); i = np.arange(p.shape[0] * p.shape[1]).reshape(p.shape[:2]); t = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[:-1, :-1], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 3); P = p.reshape(-1, 3)
        f = np.cross(P[t[200][1]] - P[t[200][0]], P[t[200][2]] - P[t[200][0]]); t = t if np.dot(f, nn.reshape(-1, 3)[t[200][0]]) > 0 else t[:, ::-1]
        bag('bags|prop').add(P, nn.reshape(-1, 3), np.stack([ph * s, th * s], -1).reshape(-1, 2), t, uv1=(TINTS['black'], 0))
def crates(z):
    for k, (x, zz, y, yaw, tn) in enumerate(((-8.6, z, 0, 3, 'yellow'), (-8.62, z + .01, .29, -2, 'yellow'), (-8.58, z, .58, 5, 'blue'), (-8.55, z - .55, 0, 12, 'blue'), (-8.57, z - .55, .29, 8, 'grey'))):
        m = turn(V(x, .15 + y, zz), yaw); b = lambda *a, **q: box('plastic', *a, m=m, tint=tn, **q)
        for (a, c) in ((-.24, -.18), (.225, -.18)): b(a, 0, c, a + .015, .28, .18, bevel=.004)
        for c in (-.18, .165):
            for yy, h in ((0, .05), (.09, .03), (.15, .03), (.22, .06)): b(-.24, yy, c, .24, yy + h, c + .015, bevel=.003)
        for q in np.arange(-.22, .2, .055): b(q, .01, -.17, q + .02, .025, .17)
        if k in (2, 4): [bottle(m(V(-.17 + i * .085, .02, -.12 + j * .08)), pick('brown', 'green')) for i in range(5) for j in range(4) if r.random() < .8]

# ---------------------------------------------------------------- the tower and its lobby

TX, FL, PANEL = 9., 3.9, 1.5
def tower():
    y0 = 9.4; top = 210.; T = lambda z, y, d=0.: V(TX - d, y, z)
    # The base: honed stone, a gap between plates, the lobby's glass, the way down to the cars.
    holes = [(-13, .15, -3, 7.), (-24.4, .15, -19.6, 3.0)]
    zs = np.r_[np.arange(-34, 6.01, 2.0)]; ys = [.15, 1.9, 3.65, 5.4, 7.15, 8.6]
    for a, b in zip(zs, zs[1:]):
        for c, d in zip(ys, ys[1:]):
            cuts = [(max(a, h[0]), max(c, h[1]), min(b, h[2]), min(d, h[3])) for h in holes]; cuts = [q for q in cuts if q[2] > q[0] + .01 and q[3] > q[1] + .01]
            if any(q[2] - q[0] > b - a - .02 and q[3] - q[1] > d - c - .02 for q in cuts): continue
            wall('marble', 'x', TX, -1, a + .006, c + .006, b - .006, d - .006, cuts, .0 if not cuts else .25, dens=18)
    wall('rubber', 'x', TX + .015, -1, -34, .15, 6, 8.6, holes, 0, dens=2)
    box('steel', TX - .5, 8.6, -34, TX + .3, y0, 6, .02, grp='map', dens=10, tint='dark')
    # Curtain wall: glass per floor, fins every panel, bands every floor.
    n = int((top - y0) / FL)
    for i in range(n):
        y = y0 + i * FL; g = bag('curtain|tower')
        for (p, q, nn, w) in ((T(-34, y), T(6, y), (-1, 0, 0), 40.), (V(TX, y, 6), V(41, y, 6), (0, 0, 1), 32.), (V(41, y, -34), V(TX, y, -34), (0, 0, -1), 32.)):
            g.add([p, q, q + V(0, FL, 0), p + V(0, FL, 0)], np.tile(nn, (4, 1)).astype(float), [(0, i * FL), (w, i * FL), (w, i * FL + FL), (0, i * FL + FL)], [[0, 1, 2], [0, 2, 3]], uv1=(7, 0))
        if i < 14: box('steel', TX - .10, y - .12, -34, TX, y + .12, 6, .01, tint='dark', cut=2.5)
    for k in range(int(40 / PANEL) + 1): z = 6 - k * PANEL; box('steel', TX - .22, y0, z - .03, TX, y0 + 14 * FL, z + .03, .008, tint='dark', cut=2.5)
    for z in (-34, -24, -14, -4, 6): box('steel', TX - .3, y0, z - .16, TX, top, z + .16, .02, tint='dark', cut=6)
    for z in (-34, 6): box('steel', 41, y0, z - .2, 41.3, top, z + .2, .02, tint='dark', cut=9)
    box('concrete', TX + .5, top, -33.5, 40.5, top + 4, 5.5, .05, tint='dark', cut=9)
    lobby(); garage()

def lobby():
    z0, z1, x0, x1, y0, y1 = -13., -3., 9., 21., .15, 7.; D = dict(dens=22)
    quad('marble', V(x0, y0 + .004, z1), V(x1, y0 + .004, z1), V(x1, y0 + .004, z0), V(x0, y0 + .004, z0), dens=26); quad('plaster', V(x0, y1, z0), V(x1, y1, z0), V(x1, y1, z1), V(x0, y1, z1), dens=14)
    quad('stone', V(x0, y0, z0), V(x1, y0, z0), V(x1, y1, z0), V(x0, y1, z0), **D); quad('stone', V(x1, y0, z1), V(x0, y0, z1), V(x0, y1, z1), V(x1, y1, z1), **D)
    # The back: timber fins with light behind, two lifts.
    quad('timber', V(x1, y0, z0), V(x1, y0, z1), V(x1, y1, z1), V(x1, y1, z0), **D)
    for z in np.arange(z0 + .1, z1, .17):
        if -10.9 < z < -8.4 or -7.6 < z < -5.1: box('timber', x1 - .16, 2.75, z, x1, y1, z + .05, .004, cut=1.2); continue
        box('timber', x1 - .16, y0, z, x1, y1, z + .05, .004, cut=1.2)
    for c in (-9.65, -6.35):
        box('steel', x1 - .2, y0, c - .75, x1 - .02, 2.6, c + .75, .01, tint='alu', cut=.4, skip='e'); box('steel', x1 - .22, y0, c - .55, x1 - .2, 2.35, c - .004, .003, tint='alu', cut=.4); box('steel', x1 - .22, y0, c + .004, x1 - .2, 2.35, c + .55, .003, tint='alu', cut=.4)
        box('glow', x1 - .23, 2.42, c - .12, x1 - .2, 2.52, c + .12); lit_as(10, 6)
    for z in (z0 + 1.2, -8., z1 - 1.2): box('marble', 14.2, y0, z - .35, 14.9, y1, z + .35, .015, grp='map', dens=18, skip='ud')
    # Light in lines across the ceiling, and a slot that washes the back wall.
    def line(a, b, w, c, hue, down=True):
        mid, half = (np.add(a, b)) / 2, (np.subtract(b, a)) / 2; side = V(0, 0, w / 2) if abs(half[0]) > abs(half[2]) else V(w / 2, 0, 0); lo, hi = np.minimum(np.subtract(a, side), np.subtract(b, side)), np.maximum(np.add(a, side), np.add(b, side))
        box('glow', lo[0], a[1], lo[2], hi[0], a[1] + .02, hi[2]); lit_as(hue, 6)
        emit(V(lo[0], a[1] - .01, lo[2]), V(hi[0], a[1] - .01, lo[2]), V(hi[0], a[1] - .01, hi[2]), V(lo[0], a[1] - .01, hi[2]), c)
    for z in (-11.4, -9.7, -8., -6.3, -4.6): line(V(9.8, 6.96, z), V(20.2, 6.96, z), .07, (13, 11.6, 9.4), 11)
    line(V(20.7, 6.9, -12.8), V(20.7, 6.9, -3.2), .1, (26, 17, 8.5), 12)
    # The desk: a block of dark stone with a lit seam, a screen, a plant, benches.
    box('marble', 17.2, y0 + .06, -10.3, 17.9, 1.2, -5.7, .02, grp='map', dens=30); box('glow', 17.17, y0 + .02, -10.3, 17.9, y0 + .05, -5.7); lit_as(12, 6); emit(V(17.15, y0 + .02, -10.3), V(17.15, y0 + .02, -5.7), V(17.15, y0 + .06, -5.7), V(17.15, y0 + .06, -10.3), (30, 19, 9))
    box('plastic', 17.5, 1.2, -8.6, 17.55, 1.62, -7.9, .01, tint='black'); box('sheet', 17.45, 1.2, -8.3, 17.6, 1.215, -8.2, 0, tint='black')
    for z in (-12.1, -3.9): scan('plant', V(12.2, y0, z), z * 60, 1.5); scan('fern', V(19.9, y0, z), z * 33, 1.6)
    for z in (-11.2, -4.8): box('timber', 11.2, .5, z - .25, 13.2, .56, z + .25, .015, grp='map', dens=30); [box('steel', x, y0, z - .2, x + .03, .5, z + .2, .005, tint='dark') for x in (11.4, 12.95)]
    # Gates that read your card.
    for z in (-9.6, -8.6, -7.6, -6.6): box('steel', 15.6, y0, z - .1, 16.9, 1.02, z + .1, .02, tint='alu', cut=.25); box('glow', 15.63, .9, z - .012, 15.66, .96, z + .012); lit_as(10, 6)
    # Glass, 7 meters high, on fins of glass, with a door.
    for z in np.arange(z0, z1 + .01, 2.): box('steel', x0 - .05, y0, z - .03, x0 + .09, y1, z + .03, .006, tint='dark', cut=1.5)
    box('steel', x0 - .05, 2.6, z0, x0 + .09, 2.68, z1, .006, tint='dark', cut=1.); box('steel', x0 - .06, y0, z0, x0 + .1, y0 + .08, z1, .006, tint='dark', cut=1.); box('steel', x0 - .06, y1 - .06, z0, x0 + .1, y1 + .02, z1, .006, tint='dark', cut=1.)
    bag('glass|prop').add([V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z1), V(x0, y1, z0)], np.tile([-1., 0, 0], (4, 1)), [(0, 0), (10, 0), (10, 7), (0, 7)], [[0, 1, 2], [0, 2, 3]], uv1=(1, 0))
    for z in (-8.12, -7.88): tube('steel', [V(x0 - .06, .9, z), V(x0 - .11, .95, z), V(x0 - .11, 1.75, z), V(x0 - .06, 1.8, z)], .012, 8, 'alu')
    box('steel', 6.9, 3.05, -10, 9, 3.2, -6, .02, grp='map', dens=24, tint='dark'); [tube('steel', [V(7.1, 3.2, z), V(8.98, 4.6, z)], .015, 8, 'dark') for z in (-9.7, -6.3)]
    for z in (-9.2, -8., -6.8): disc('glow', V(7.9, 3.045, z), V(0, -1, 0), .07, 16, uv1=(11, 0)); emit(V(7.83, 3.04, z - .07), V(7.97, 3.04, z - .07), V(7.97, 3.04, z + .07), V(7.83, 3.04, z + .07), (60, 50, 38)); LIGHTS.append([[7.9, 3.04, z], [.06, 0, 0], [0, 0, .06], [60, 50, 38], 0])

def garage():
    a, b, D, h = -24.4, -19.6, 9., 3.
    for p in ((V(TX, .15, b), V(TX + D, -1.5, b), V(TX + D, h, b), V(TX, h, b)), (V(TX + D, -1.5, a), V(TX, .15, a), V(TX, h, a), V(TX + D, h, a))): quad('cast', *p, dens=10)
    quad('asphalt', V(TX, .15, b), V(TX + D, -1.5, b), V(TX + D, -1.5, a), V(TX, .15, a), dens=10); quad('cast', V(TX, h, a), V(TX + D, h, a), V(TX + D, h, b), V(TX, h, b), dens=10); quad('cast', V(TX + D, -1.5, a), V(TX + D, -1.5, b), V(TX + D, h, b), V(TX + D, h, a), dens=10)
    for x in (10.5, 14, 17): tube('glow', [V(x, h - .06, a + .6), V(x, h - .06, b - .6)], .02, 6, uv1=(5, 0)); emit(V(x - .06, h - .08, a + .6), V(x + .06, h - .08, a + .6), V(x + .06, h - .08, b - .6), V(x - .06, h - .08, b - .6), (6, 7, 5.6))
    for k in range(5): z = a + (b - a) * k / 5; quad('sheet', V(8.96, 2.62, z), V(8.96, 2.62, z + .48), V(8.96, 2.98, z + .96), V(8.96, 2.98, z + .48), grp='prop', tint='yellow')

# ---------------------------------------------------------------- the rail line, the signs

def rail():
    z0, z1, y0, y1 = -46., -39., 8.6, 10.4
    for x in (-24, -6.8, 6.8, 24): box('concrete', x - .75, 0, -43.6, x + .75, 7.6, -41.4, .08, grp='map', dens=8); box('concrete', x - 1.1, 7.6, -45.4, x + 1.1, y0, -39.6, .06, grp='map', dens=8)
    box('concrete', -60, y0, z0, 60, 9.2, z1, .05, grp='map', dens=8); box('concrete', -60, 9.2, z1 - .25, 60, y1, z1, .03, grp='map', dens=8); box('concrete', -60, 9.2, z0, 60, y1, z0 + .25, .03, grp='map', dens=5)
    for x in np.arange(-59, 60, 2.): box('sheet', x - .04, 9.0, z1, x + .04, 11.7, z1 + .06, .005, tint='grey', cut=1.5); 
    for y in (10.6, 11.6): box('sheet', -60, y, z1 + .0, 60, y + .06, z1 + .05, 0, tint='grey', cut=4)
    for x in np.arange(-56, 60, 14): tube('sheet', [V(x, 9.2, -45.6), V(x, 16.2, -45.6), V(x, 16.6, -42.5), V(x, 16.4, -39.4)], .08, 8, 'grey', round_corners=.3)
    for z, y in ((-43.6, 15.4), (-41.2, 15.4), (-43.6, 14.4), (-41.2, 14.4)): cable(V(-60, y, z), V(60, y, z), .1, .012, 4, 30)
    for x in np.arange(-58, 60, 4.): tube('glow', [V(x, 9.14, z1 + .06), V(x + 1.2, 9.14, z1 + .06)], .015, 5, uv1=(13, 0))

HUES = [(1.0, .055, .16), (1., .62, .30), (1., .36, .04), (1., .72, .42)]  # neon colors by number
def neon_sign(name, at, right, up, out, back):
    """Glass tubes on standoffs in front of a dark board."""
    at, right, up, out = map(np.asarray, (at, right, up, out))
    for t in SIGNS['neon'][name]:
        p = np.array(t['p']); P = at + p[:, :1] * right + p[:, 1:] * up + out * .07; tube('neon', P, .0125 if name != 'open' else .005, 7, step=9, uv1=(t['hue'], 0))
        for q in (0, len(P) // 2): tube('gloss', [P[q] - out * .07, P[q] - out * .008], .006, 5, 'white', step=9)
        for q in (0, -1): tube('rubber', [P[q], P[q] - out * .07], .011, 6, 'black', step=9)

def signs():
    # The bar's: enamel board, 6.4 by 1.3, tubes in rose and warm white.
    X0 = -8.2; box('sheet', X0 - .22, 3.95, -10.2, X0, 5.25, -3.8, .02, tint='dark', cut=.35); [tube('rust', [V(X, y, z), V(X0 - .2, y, z)], .025, 6) for y in (4.1, 5.1) for z in (-9.6, -7, -4.4)]
    for q in ((X0, 3.95, -10.2, X0 + .03, 4.0, -3.8), (X0, 5.2, -10.2, X0 + .03, 5.25, -3.8), (X0, 3.95, -10.2, X0 + .03, 5.25, -10.15), (X0, 3.95, -3.85, X0 + .03, 5.25, -3.8)): box('steel', *q, .004, tint='alu', cut=.5)
    neon_sign('noodle', V(X0, 4.6, -7), V(0, 0, -1), V(0, 1, 0), V(1, 0, 0), None)
    emit(V(X0 + .1, 4.05, -4.1), V(X0 + .1, 4.05, -8.1 - .1), V(X0 + .1, 5.15, -8.2), V(X0 + .1, 5.15, -4.1), (3.6, .28, .62)); emit(V(X0 + .1, 4.05, -8.2), V(X0 + .1, 4.05, -9.9), V(X0 + .1, 5.15, -9.9), V(X0 + .1, 5.15, -8.2), (2.4, 1.4, .7))
    LIGHTS.append([[X0 + .1, 4.6, -6.1], [0, 0, -2.1], [0, .55, 0], [3.6, .28, .62], 1]); LIGHTS.append([[X0 + .1, 4.6, -9.05], [0, 0, -.85], [0, .55, 0], [2.4, 1.4, .7], 1])
    upright('pharmacy', -7.4, 9.5, -14, 1.4, 7, (.24, 1.9, 2.2), 2.3)
    # The hotel's: letters on a dark spine, a line of bulbs round the edge.
    cx, cy, cz, w, h = -7.6, 17., -20., 1.6, 9.; box('sheet', cx - w / 2, cy - h / 2, cz - .28, cx + w / 2, cy + h / 2, cz, .02, tint='dark', cut=.5); arms(cx - w / 2, cy, cz - .14, h)
    neon_sign('hotel', V(cx, cy, cz), V(1, 0, 0), V(0, 1, 0), V(0, 0, 1), None); emit(V(cx - .7, cy - 4.3, cz + .1), V(cx + .7, cy - 4.3, cz + .1), V(cx + .7, cy + 4.3, cz + .1), V(cx - .7, cy + 4.3, cz + .1), (2.6, 1.0, .14)); LIGHTS.append([[cx, cy, cz + .1], [.7, 0, 0], [0, 4.3, 0], [2.6, 1.0, .14], 1])
    for t in np.arange(0, 2 * (w + h), .28): q = t % (2 * (w + h)); x, y = (q, 0) if q < w else (w, q - w) if q < w + h else (2 * w + h - q, h) if q < 2 * w + h else (0, 2 * (w + h) - q); lathe('glow', [(0, 0), (.02, .008), (.028, .028), (.018, .048), (0, .055)], V(0, 0, 0), 8, m=lambda v, d=False, x=x, y=y: (V(v[0], v[2], v[1]) if d else V(cx - w / 2 + x, cy - h / 2 + y, cz + v[1]) + V(v[0], v[2], 0))); lit_as(14, 1, (int(t / .28) % 3))
    # The screen: a grid of cabinets, 12 by 7.
    box('steel', 8.72, 9.4, -14.1, 9., 16.6, -1.9, .03, tint='dark', cut=1.); bag('screen|prop').add([V(8.7, 9.5, -14), V(8.7, 9.5, -2), V(8.7, 16.5, -2), V(8.7, 16.5, -14)], np.tile([-1., 0, 0], (4, 1)), [(0, 0), (1, 0), (1, 1), (0, 1)], [[0, 1, 2], [0, 2, 3]])
    emit(V(8.66, 9.5, -14), V(8.66, 9.5, -2), V(8.66, 16.5, -2), V(8.66, 16.5, -14), (.34, .26, 1.0)); LIGHTS.append([[8.66, 13, -8], [0, 0, 5.6], [0, 3.3, 0], [.34, .26, 1.0], 1])
    # The rail line's and the car park's.
    z = -38.6; box('sheet', -4.55, 7.05, z - .3, 4.55, 8.15, z, .02, tint='dark', cut=1.); picture('rail', V(-4.5, 7.1, z + .004), V(4.5, 7.1, z + .004), V(4.5, 8.1, z + .004), V(-4.5, 8.1, z + .004), 'lightbox', 1.7); emit(V(-4.5, 7.1, z + .03), V(4.5, 7.1, z + .03), V(4.5, 8.1, z + .03), V(-4.5, 8.1, z + .03), (.35, 1.8, .85)); LIGHTS.append([[0, 7.6, z + .03], [4.2, 0, 0], [0, .5, 0], [.35, 1.8, .85], 1]); [tube('sheet', [V(x, 8.1, z - .15), V(x, 8.7, z - .3)], .04, 6, 'grey') for x in (-3.5, 3.5)]
    box('sheet', 8.6, 2.78, -23.22, 8.96, 3.62, -20.78, .02, tint='dark', cut=.6); picture('parking', V(8.596, 2.8, -23.2), V(8.596, 2.8, -20.8), V(8.596, 3.6, -20.8), V(8.596, 3.6, -23.2), 'lightbox', 2.); emit(V(8.57, 2.8, -23.2), V(8.57, 2.8, -20.8), V(8.57, 3.6, -20.8), V(8.57, 3.6, -23.2), (1.8, 1.25, .2)); LIGHTS.append([[8.57, 3.2, -22], [0, 0, 1.2], [0, .4, 0], [1.8, 1.25, .2], 1])
    # Small ones further on.
    for n, y, z, w, s in (('bar3', 6.4, -16.6, .8, 1.), ('mahjong', 11.6, -24.5, 1., .9), ('dentist', 7.6, -23.2, .8, .9), ('pawn', 5.4, -26.2, .9, 1.2), ('clock', 10.2, -28.6, .7, .7), ('fortune', 5.2, -28.4, .7, 1.3), ('keys', 5., -21.4, .55, 1.1), ('bath', 14.6, -27.6, 1.1, 1.3)): upright(n, X + .42 + w / 2, y, z, w, None, None, s)
    b = 8.2; box('sheet', 5.4, 8.06, -38.9, 8.8, 8.3, -38.72, .01, tint='black'); picture('dots', V(5.45, 8.08, -38.71), V(8.75, 8.08, -38.71), V(8.75, 8.28, -38.71), V(5.45, 8.28, -38.71), 'lightbox', 3.)

def arms(x, y, z, h): [tube('rust', [V(X, yy, z), V(x, yy, z)], .03, 6) for yy in (y - h * .36, y, y + h * .36)]; tube('rust', [V(X, y + h * .5 + .7, z), V(x + .3, y + h * .5, z)], .012, 5)
def upright(name, cx, cy, cz, w, h, color, glow):
    u0, v0, u1, v1 = RECT[name]; h = h or w * (v1 - v0) / (u1 - u0); D = .3
    box('sheet', cx - w / 2 - .02, cy - h / 2 - .02, cz - D, cx + w / 2 + .02, cy + h / 2 + .02, cz - .012, .02, tint=pick('dark', 'grey', 'iron'), cut=.5); arms(cx - w / 2, cy, cz - D / 2, h)
    picture(name, V(cx - w / 2, cy - h / 2, cz), V(cx + w / 2, cy - h / 2, cz), V(cx + w / 2, cy + h / 2, cz), V(cx - w / 2, cy + h / 2, cz), 'lightbox', glow); picture(name, V(cx + w / 2, cy - h / 2, cz - D - .001), V(cx - w / 2, cy - h / 2, cz - D - .001), V(cx - w / 2, cy + h / 2, cz - D - .001), V(cx + w / 2, cy + h / 2, cz - D - .001), 'lightbox', glow)
    c = color or np.array(AVERAGE[name]) * glow
    emit(V(cx - w / 2, cy - h / 2, cz + .02), V(cx + w / 2, cy - h / 2, cz + .02), V(cx + w / 2, cy + h / 2, cz + .02), V(cx - w / 2, cy + h / 2, cz + .02), c); emit(V(cx + w / 2, cy - h / 2, cz - D - .02), V(cx - w / 2, cy - h / 2, cz - D - .02), V(cx - w / 2, cy + h / 2, cz - D - .02), V(cx + w / 2, cy + h / 2, cz - D - .02), c)
    if color: LIGHTS.append([[cx, cy, cz + .02], [w / 2, 0, 0], [0, h / 2, 0], list(map(float, c)), 1])
AVERAGE = {'bar3': (.6, .16, .2), 'mahjong': (.12, .34, .17), 'dentist': (.55, .62, .62), 'pawn': (.7, .2, .08), 'clock': (.55, .52, .44), 'fortune': (.36, .12, .5), 'keys': (.65, .54, .08), 'bath': (.13, .2, .5)}

# ---------------------------------------------------------------- the skyline: boxes with a real rhythm, drawn by the shader

FAR = [(-34, -78, 24, 150), (30, -84, 30, 240), (-28, -120, 28, 310), (36, -132, 26, 180), (-46, -170, 40, 220), (22, -190, 34, 360), (-14, -250, 40, 280), (58, -230, 44, 260), (-80, -110, 36, 190), (80, -120, 40, 300), (-70, -30, 30, 130), (70, -40, 30, 170)]
def block(style, x, z, w, d, y0, y1, seed):
    """One volume of a tower. style picks the shader's facade."""
    g = bag('curtain|tower'); h = y1 - y0
    for a, b, n, l in ((V(x - w / 2, y0, z + d / 2), V(x + w / 2, y0, z + d / 2), (0, 0, 1), w), (V(x + w / 2, y0, z + d / 2), V(x + w / 2, y0, z - d / 2), (1, 0, 0), d), (V(x + w / 2, y0, z - d / 2), V(x - w / 2, y0, z - d / 2), (0, 0, -1), w), (V(x - w / 2, y0, z - d / 2), V(x - w / 2, y0, z + d / 2), (-1, 0, 0), d)):
        g.add([a, b, b + V(0, h, 0), a + V(0, h, 0)], np.tile(n, (4, 1)).astype(float), [(0, y0), (l, y0), (l, y1), (0, y1)], [[0, 1, 2], [0, 2, 3]], uv1=(seed, style))
    quad('cast', V(x - w / 2, y1, z + d / 2), V(x + w / 2, y1, z + d / 2), V(x + w / 2, y1, z - d / 2), V(x - w / 2, y1, z - d / 2), grp='far')
def solid(x0, y0, z0, x1, y1, z1, tint='dark'): box('steel', x0, y0, z0, x1, y1, z1, 0, grp='far', tint=tint)
def beacon(x, y, z, hue=15): lathe('glow', [(0, 0), (.35, .1), (.4, .5), (.2, .9), (0, 1)], V(x, y, z), 8); lit_as(hue, 1, r.random())
def mast(x, z, y, h, w=1.2):
    for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)): solid(x + a * w / 2 - .08, y, z + b * w / 2 - .08, x + a * w / 2 + .08, y + h * .6, z + b * w / 2 + .08)
    for k in range(int(h * .6 / w)): yy = y + k * w; solid(x - w / 2, yy, z + w / 2 - .05, x + w / 2, yy + .12, z + w / 2 + .05); solid(x - w / 2, yy, z - w / 2 - .05, x + w / 2, yy + .12, z - w / 2 + .05)
    solid(x - .14, y + h * .6, z - .14, x + .14, y + h, z + .14); beacon(x, y + h, z)
def skyline():
    for i, (x, z, w, h) in enumerate(FAR):
        s = 20 + i * 3; st = [1, 2, 3, 1, 4, 2, 3, 1, 4, 2, 4, 3][i]
        if i in (1, 5, 9):  # steps back twice, spire
            block(st, x, z, w, w, 0, h * .55, s); block(st, x, z, w * .78, w * .78, h * .55, h * .82, s + 1); block(st, x, z, w * .54, w * .54, h * .82, h * .95, s + 2); mast(x, z, h * .95, h * .16, 3); [solid(x + a * w * .39 - .4, h * .55, z + b * w * .39 - .4, x + a * w * .39 + .4, h * .84, z + b * w * .39 + .4) for a in (-1, 1) for b in (-1, 1)]
        elif i in (2, 6):  # two slabs with a slot, bridged
            block(st, x - w * .28, z, w * .44, w, 0, h, s); block(st, x + w * .28, z + 2, w * .44, w * .9, 0, h * .88, s + 1); solid(x - w * .08, 0, z - w * .3, x + w * .08, h * .84, z + w * .3); [solid(x - w * .1, yy, z - w * .4, x + w * .1, yy + 4, z + w * .47) for yy in np.arange(60, h * .8, 70)]; mast(x - w * .28, z, h, 26, 2)
        elif i in (0, 4, 8, 10):  # housing towers in a cross
            block(st, x, z, w, w * .46, 0, h, s); block(st, x, z, w * .46, w, 0, h, s + 1); [solid(x + a - 1.5, h, z + b - 1.5, x + a + 1.5, h + 5, z + b + 1.5) for a, b in ((-3, 2), (4, -3))]; beacon(x, h + 5, z)
        else:  # a shaft with a crown
            block(st, x, z, w, w, 0, h, s); [solid(x + a * w / 2 - .5, 0, z + b * w / 2 - .5, x + a * w / 2 + .5, h + 9, z + b * w / 2 + .5) for a in (-1, 1) for b in (-1, 1)]; [solid(x - w / 2, h + k * 3, z + w / 2 - .3, x + w / 2, h + k * 3 + .5, z + w / 2) for k in range(4)]; [solid(x - w / 2, h + k * 3, z - w / 2, x - w / 2 + .3, h + k * 3 + .5, z + w / 2) or solid(x + w / 2 - .3, h + k * 3, z - w / 2, x + w / 2, h + k * 3 + .5, z + w / 2) for k in range(4)]; beacon(x - w / 2, h + 10, z + w / 2); beacon(x + w / 2, h + 10, z + w / 2)
            box('glow', x - w / 2, h - .5, z + w / 2, x + w / 2, h, z + w / 2 + .3); lit_as(16 + i % 3, 6)
        if i in (1, 3, 7): solid(x + w * .1, h * (1 if i != 1 else .95), z - .4, x + w * .1 + .8, h * (1 if i != 1 else .95) + 9, z + .4); solid(x + w * .1 - 4, h + 8, z - .3, x + w * .1 + 14, h + 8.8, z + .3)
    # Low city between the feet of the towers, so that nothing stands on nothing.
    q = np.random.default_rng(5)
    for k in range(70):
        x, z = q.uniform(-120, 120), q.uniform(-300, -62); w, d, h = q.uniform(12, 26), q.uniform(12, 26), q.uniform(12, 55)
        if abs(x) < w / 2 + 6 or any(abs(x - a) < (w + c) / 2 and abs(z - b) < (d + c) / 2 for a, b, c, _ in FAR): continue
        block(int(q.choice([3, 4])), x, z, w, d, 0, h, 70 + k)
    for k in range(16):
        s = -1 if k % 2 else 1; z = -50 - k * 6.5; h = q.uniform(18, 48); block(4 if s < 0 else 3, s * (9 + 7), z, 14, 12.6, 0, h, 150 + k)

if __name__ == '__main__':
    for f in (street, housing, ground_floor, bar, tower, rail, signs, skyline): f(); print(f.__name__, sum(sum(len(t) for t in b.t) for b in S.BAGS.values()), 'triangles', flush=True)
    import pickle
    meshes = {k: b.done() for k, b in S.BAGS.items()}
    pickle.dump({'meshes': meshes, 'charts': S.CHARTS, 'edges': S.EDGES, 'emit': EMIT, 'lights': LIGHTS}, open(f'{WORK}/city.pkl', 'wb'))
    for k, g in sorted(meshes.items(), key=lambda q: -len(q[1]['t'])): print(f"{k:18} {len(g['t']):8} triangles {len(g['p']):8} corners")
    print(len(S.CHARTS), 'charts', len(EMIT), 'lights for the bake', len(LIGHTS), 'for the game')
