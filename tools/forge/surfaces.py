"""Surfaces that repeat: asphalt, concrete, tiles, steel. Each is laid down in the order it happens to the real thing.

  /opt/bpy/bin/python tools/forge/surfaces.py [name ...]      into out/forge/tiles, with a lit preview of each

A picture is a square of real size. Colors are as a camera would write them (sRGB), heights are in meters.
"""
import os
import sys
import time
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from noise import F, blur, cells, drip, fbm, hexes, hollow, mix, normal, rng, step  # noqa: E402

OUT = 'out/forge/tiles'
S = 2048
ALL = {}


def surface(meters, size=S):
    def wrap(fn):
        ALL[fn.__name__] = (fn, meters, size)
        return fn
    return wrap


def flat(c, size=S):
    return np.broadcast_to(np.asarray(c, F), (size, size, 3)).copy()


@surface(1.6)
def asphalt(s, m):
    """Dense road asphalt after ten years: stones worn flat on top, tar sunken between them, rubber and oil over it."""
    d1, d2, who, pts = cells(s, 42000, 1)
    e1, e2, who2, _ = cells(s, 150000, 2)
    r = rng(3)
    k = r.random(42000).astype(F)
    size = np.median(d1) * 2.2
    dome = np.clip(1 - (d1 / size) ** 2, 0, 1)
    edge = step(0.0, 0.0028, d2 - d1)
    lift = 0.35 + 0.65 * k[who]
    tilt = ((r.random((42000, 2)) - 0.5)[who] * 1).astype(F)
    yy, xx = np.mgrid[0:s, 0:s].astype(F) / s
    off = np.stack([(yy - pts[who][..., 0] + 0.5) % 1 - 0.5, (xx - pts[who][..., 1] + 0.5) % 1 - 0.5], -1)
    big = np.minimum(dome * 1.5, 1) * edge * lift + (tilt * off).sum(-1) * 60
    small = np.clip(1 - (e1 / (np.median(e1) * 2.1)) ** 2, 0, 1) * step(0, 0.0016, e2 - e1)
    worn = step(-0.6, 1.2, fbm(s, 5, 1, 12, 1.4))
    h = np.maximum(big * 0.0026, small * 0.0013) * (1.05 - 0.45 * worn)
    h += fbm(s, 6, 40, 700, 0.9) * 0.00012 + fbm(s, 7, 1, 8) * 0.0009
    stone = mix(hexes('4a4b4c'), hexes('8d8a84'), k[who] ** 1.6)
    stone = mix(stone, hexes('6e5f55'), (r.random(42000)[who] > 0.9).astype(F) * 0.6)
    stone *= (1 + 0.09 * fbm(s, 8, 60, 900, 0.7))[..., None]
    tar = flat(hexes('232426')) * (1 + 0.1 * fbm(s, 9, 20, 500, 0.8))[..., None]
    top = step(0.0009, 0.0021, h - fbm(s, 7, 1, 8) * 0.0009)
    c = mix(tar, stone, top * (0.35 + 0.4 * worn))
    c *= (1 - 0.22 * step(0.2, 1.8, fbm(s, 11, 1, 6)))[..., None]
    rough = 0.93 - 0.2 * top * worn - 0.05 * fbm(s, 12, 30, 300, 1).clip(-1, 1)
    return c, h, rough, 0.0


@surface(2.0)
def concrete(s, m):
    """Cast concrete: air holes, a skin of cement, and the rain of thirty years."""
    base = fbm(s, 21, 1, 30, 1.5)
    fine = fbm(s, 22, 30, 1000, 0.9)
    h = base * 0.0005 + fine * 0.00013
    d1, d2, who, _ = cells(s, 2600, 23)
    rad = rng(24).pareto(3.0, 2600).clip(0, 4)[who].astype(F) * 0.00075 + 0.0004
    hole = 1 - step(rad * 0.7, rad, d1)
    h -= hole * 0.0025
    # hairline cracks along the edges of large warped cells
    w = np.stack([fbm(s, 25, 2, 40, 1.4), fbm(s, 26, 2, 40, 1.4)], -1) * 0.012
    p = rng(27).random((9, 2))
    y, x = np.mgrid[0:s, 0:s].astype(F) / s
    from scipy.spatial import cKDTree
    q = (np.stack([y, x], -1) + w) % 1.0
    d, _ = cKDTree(p, boxsize=1.0).query(q.reshape(-1, 2), k=2, workers=-1)
    crack = (1 - step(0.0004, 0.0016, (d[:, 1] - d[:, 0]).reshape(s, s).astype(F))) * step(0.1, 0.9, fbm(s, 28, 1, 6))
    h -= crack * 0.0016
    c = mix(hexes('7c7a75'), hexes('97938b'), step(-1.6, 1.6, base + 0.4 * fine))
    c *= (1 + 0.035 * fine)[..., None]
    soot = step(-0.2, 1.8, fbm(s, 29, 1, 60, 1.3, (1.5, 0.3)))
    c = mix(c, c * hexes('6f6a63') * 1.5, soot * 0.55)
    c = mix(c, hexes('2e2c2a'), np.clip(hole * 0.75 + crack * 0.85, 0, 1))
    rough = 0.86 + 0.05 * fine.clip(-1, 1) - 0.08 * soot
    return c, h, rough, 0.0


@surface(2.0)
def plaster(s, m):
    """Painted render in coats: an old green, then cream, bubbling and coming off where water gets behind it."""
    base = fbm(s, 31, 1, 40, 1.5)
    roll = fbm(s, 32, 60, 500, 0.4)
    lost = step(1.25, 1.29, fbm(s, 33, 2, 300, 1.9) + 0.09 * fbm(s, 34, 20, 700, 1.2))
    under = step(1.02, 1.06, fbm(s, 33, 2, 300, 1.9) + 0.09 * fbm(s, 34, 20, 700, 1.2)) * (1 - lost)
    blister = np.exp(-((fbm(s, 33, 2, 300, 1.9) - 0.9) / 0.1) ** 2) * (1 - lost)
    h = base * 0.0006 + roll * 0.00011 + blister * 0.0007 - under * 0.0004 - lost * 0.0014
    h += lost * fbm(s, 35, 30, 900, 0.8) * 0.0003
    cream = mix(hexes('a39d8d'), hexes('8f8a7e'), step(-1.5, 1.5, base))
    cream *= (1 + 0.02 * roll)[..., None]
    green = mix(hexes('6d8379'), hexes('5a7067'), step(-1, 1, fbm(s, 36, 4, 80)))
    raw = mix(hexes('7d776e'), hexes('5f5a54'), step(-1.5, 1.5, fbm(s, 37, 8, 400, 1)))
    c = mix(mix(cream, green, under), raw, lost)
    edge = np.clip(hollow(h, 3) / 0.0004, 0, 1)
    c = mix(c, c * 0.45, edge)
    grime = step(-0.4, 2.0, fbm(s, 38, 1, 50, 1.3, (1.6, 0.25)))
    c = mix(c, c * hexes('8a8170') * 1.15, grime * 0.7)
    rough = 0.72 + 0.16 * lost + 0.08 * grime + 0.03 * roll.clip(-1, 1)
    return c, h, rough, 0.0


def tiles(s, m, nx, ny, gap, seed, half=False, corner=0.12):
    """Edges, middles and numbers of a tiled wall. gap in meters."""
    y, x = np.mgrid[0:s, 0:s].astype(F) / s
    gy = y * ny
    row = np.floor(gy).astype(int)
    gx = x * nx + (0.5 * (row % 2) if half else 0)
    col = np.floor(gx).astype(int) % nx
    fx, fy = gx - np.floor(gx), gy - row
    dx, dy = np.minimum(fx, 1 - fx) * m / nx, np.minimum(fy, 1 - fy) * m / ny
    who = row * nx + col
    r = min(m / nx, m / ny) * corner
    # distance to a round-cornered edge
    ax, ay = gap / 2 + r - dx, gap / 2 + r - dy
    inside = r - np.sqrt(np.maximum(ax, 0) ** 2 + np.maximum(ay, 0) ** 2)
    inside = np.where((ax <= 0) | (ay <= 0), np.minimum(dx, dy) - gap / 2, inside)
    return inside.astype(F), who, fx - 0.5, fy - 0.5


@surface(1.44)
def mosaic(s, m):
    """The small glazed tiles on every Hong Kong block of the sixties: 45 mm, soot in the joints, some gone, some patched."""
    n = 30
    inside, who, fx, fy = tiles(s, m, n, n, 0.0032, 41)
    r = rng(42)
    k = r.random(n * n).astype(F)
    # Whole patches come off together, where water got behind them.
    patch = fbm(256, 43, 2, 40, 1.4)
    cy, cx = (np.arange(n * n) // n * 256 // n + 4) % 256, (np.arange(n * n) % n * 256 // n + 4) % 256
    gone = (patch[cy, cx] + 0.35 * r.standard_normal(n * n) > 2.35)[who]
    body = step(0, 0.0016, inside) * ~gone
    lean = (r.random((n * n, 2)) - 0.5).astype(F)[who]
    h = body * (0.0022 + 0.00035 * k[who]) + body * (lean[..., 0] * fy + lean[..., 1] * fx) * 0.0011
    h += body * fbm(s, 44, 8, 60, 1) * 0.00004 + (1 - body) * fbm(s, 45, 40, 900, 0.7) * 0.00025
    tint = mix(hexes('8e9490'), hexes('a9aca4'), k[who])
    tint = mix(tint, hexes('6f7f80'), (r.random(n * n)[who] > 0.86).astype(F) * 0.7)
    tint = mix(tint, hexes('b0a893'), (r.random(n * n)[who] > 0.95).astype(F) * 0.8)
    grout = mix(hexes('3a3835'), hexes('5a5650'), step(-1, 1, fbm(s, 46, 3, 200, 1)))
    bed = mix(hexes('77726a'), hexes('5e5a54'), step(-1, 1, fbm(s, 47, 6, 400, 1)))
    c = mix(np.where(gone[..., None], bed, grout), tint, body)
    rim = body * (1 - step(0.0008, 0.0075, inside))
    c = mix(c, c * hexes('5b544a') * 1.25, rim * 0.75)
    crackle = (np.abs(fbm(s, 48, 20, 500, 1.0)) < 0.03) & (r.random(n * n)[who] > 0.8)
    c = mix(c, c * 0.6, crackle * body * 0.6)
    grime = step(-0.5, 1.9, fbm(s, 49, 1, 40, 1.3, (1.6, 0.25)))
    c = mix(c, c * hexes('7d7464') * 1.1, grime * 0.75)
    rough = mix(0.9, 0.24 + 0.1 * k[who], body) + 0.32 * grime * body + 0.2 * rim
    return c, h, rough, 0.0


@surface(1.8)
def pavers(s, m):
    """Concrete sidewalk slabs, 300 mm: rounded edges, sand in the joints, gum trodden flat, and hollows that hold water."""
    n = 6
    inside, who, fx, fy = tiles(s, m, n, n, 0.005, 51, corner=0.018)
    r = rng(52)
    k = r.random(n * n).astype(F)
    lean = (r.random((n * n, 2)) - 0.5).astype(F)[who]
    body = step(0, 0.005, inside)
    d1, d2, w2, _ = cells(s, 52000, 53)
    grit = np.clip(1 - (d1 / (np.median(d1) * 2)) ** 2, 0, 1)
    h = body * 0.004 + body * ((lean[..., 0] * fy + lean[..., 1] * fx) * 0.0034 + (k[who] - 0.5) * 0.0014)
    h += body * grit * 0.0005 + fbm(s, 54, 30, 900, 0.8) * 0.0001 + (1 - body) * fbm(s, 55, 60, 900, 0.6) * 0.0005
    chip = step(1.6, 1.75, fbm(s, 56, 12, 300, 1.2)) * (1 - step(0.004, 0.02, inside))
    h -= chip * 0.0025
    g = rng(57).random(52000).astype(F)[w2]
    c = mix(hexes('6d6b67'), hexes('85827b'), k[who]) * (0.9 + 0.2 * g * grit)[..., None]
    c = mix(hexes('35332f'), c, body)
    gd, _, gw, _ = cells(s, 46, 58)
    gum = 1 - step(0.006, 0.0075, gd + 0.0009 * fbm(s, 59, 20, 200) + (rng(60).random(46)[gw] > 0.65) * 0.02)
    c = mix(c, hexes('34332f'), gum * 0.8)
    h += gum * 0.0006
    grime = step(-0.8, 1.7, fbm(s, 61, 1, 60, 1.3))
    c = mix(c, c * 0.62, grime * 0.8)
    rough = 0.85 - 0.1 * grime - 0.25 * gum
    return c, h, rough, 0.0


@surface(1.2)
def paint(s, m):
    """Painted sheet steel, pale so that it can be tinted: orange peel, scratches to the primer, rust at the worst of them."""
    peel = fbm(s, 71, 100, 400, 0.3)
    wave = fbm(s, 72, 1, 8, 1.6)
    n = fbm(s, 73, 3, 700, 1.25)
    chip = step(2.05, 2.12, n + 0.2 * fbm(s, 74, 60, 900, 0.6))
    rust = step(2.3, 2.6, n)
    scratch = np.zeros((s, s), F)
    r = rng(75)
    from PIL import ImageDraw
    pic = Image.new('L', (s, s))
    d = ImageDraw.Draw(pic)
    for _ in range(170):
        x, y, a, l = r.random() * s, r.random() * s, r.normal(0.2, 0.7), r.pareto(1.6) * 60 + 20
        for ox in (-s, 0, s):
            for oy in (-s, 0, s):
                d.line([(x + ox, y + oy), (x + ox + l * np.cos(a), y + oy + l * np.sin(a))], fill=int(r.integers(60, 230)), width=1)
    scratch = blur(np.asarray(pic, F) / 255, 0.6)
    h = wave * 0.0004 + peel * 0.000012 - chip * 0.00016 - scratch * 0.00005 + rust * fbm(s, 76, 100, 900, 0.5) * 0.00008
    c = flat(hexes('c9c9c6')) * (1 + 0.02 * wave)[..., None]
    c = mix(c, hexes('6d6a66'), np.clip(chip + scratch * 0.55, 0, 1))
    orange = mix(hexes('6b3a20'), hexes('3d2418'), step(-1, 1, fbm(s, 77, 30, 500, 1)))
    c = mix(c, orange, rust)
    bleed = drip(rust, 90) * 2.2
    c = mix(c, c * hexes('a0673f') * 1.2, np.clip(bleed, 0, 0.75))
    grime = step(-0.3, 1.9, fbm(s, 78, 1, 80, 1.3, (1.5, 0.35)))
    c = mix(c, c * hexes('77716a'), grime * 0.6)
    rough = 0.38 + 0.03 * peel.clip(-1, 1) + 0.3 * grime + 0.4 * rust + 0.2 * chip + 0.15 * scratch
    return c, h, rough, 0.0


@surface(1.2)
def steel(s, m):
    """Rolled steel that hung outside: zinc flowers gone dull, white bloom, water marks."""
    d1, d2, who, pts = cells(s, 1500, 81)
    r = rng(82)
    k = r.random(1500).astype(F)
    wave = fbm(s, 83, 1, 10, 1.6)
    h = wave * 0.0003 + k[who] * 0.00001 + fbm(s, 84, 100, 900, 0.5) * 0.000008
    c = mix(hexes('7f8385'), hexes('a3a7a8'), k[who] * 0.6 + 0.2 + 0.1 * wave.clip(-1, 1))
    bloom = step(0.6, 2.0, fbm(s, 85, 2, 300, 1.2))
    c = mix(c, hexes('b3b4b0'), bloom * 0.4)
    grime = step(-0.2, 1.9, fbm(s, 86, 1, 80, 1.3, (1.6, 0.25)))
    c = mix(c, c * hexes('6b655c'), grime * 0.65)
    rough = 0.34 + 0.14 * k[who] + 0.3 * bloom + 0.25 * grime
    return c, h, rough, 1.0


@surface(1.0)
def brushed(s, m):
    """Kitchen steel, wiped a thousand times in one direction, with grease and finger marks."""
    grain = fbm(s, 91, 2, 1000, 0.35, (18, 0.25))
    wave = fbm(s, 92, 1, 6, 1.6)
    h = grain * 0.000009 + wave * 0.00025
    c = flat(hexes('a9a7a2')) * (1 + 0.045 * grain)[..., None]
    grease = step(0.1, 1.9, fbm(s, 93, 2, 300, 1.4))
    c = mix(c, c * hexes('9a8a70') * 1.15, grease * 0.4)
    rough = 0.27 + 0.05 * grain.clip(-1.5, 1.5) + 0.22 * grease
    return c, h, rough, 1.0


@surface(1.2)
def wood(s, m):
    """A counter of dark boards under old lacquer, dull where elbows rest."""
    n = 6
    y, x = np.mgrid[0:s, 0:s].astype(F) / s
    row = np.floor(y * n).astype(int)
    fy = y * n - row
    ring = np.zeros((s, s), F)
    long = fbm(s, 101, 1, 200, 1.2, (0.22, 3.5))
    fiber = fbm(s, 102, 20, 1000, 0.5, (0.12, 4))
    ring = np.sin((long * 1.6 + fy * 5 + row * 1.7) * 7.0)
    k = rng(103).random(n).astype(F)[row]
    gap = 1 - step(0.004, 0.012, np.minimum(fy, 1 - fy))
    h = ring * 0.00004 + fiber * 0.00003 - gap * 0.0012 + fbm(s, 104, 1, 10) * 0.0002
    c = mix(hexes('30231a'), hexes('5a4231'), 0.45 + 0.25 * ring + 0.35 * (k - 0.5)) * (1 + 0.09 * fiber)[..., None]
    c = mix(c, hexes('140d09'), gap * 0.9)
    worn = step(0.2, 1.8, fbm(s, 105, 1, 60, 1.4))
    c = mix(c, c * 1.35, worn * 0.4)
    rough = 0.24 + 0.33 * worn + 0.06 * fiber.clip(-1, 1) + gap * 0.4
    return c, h, rough, 0.0


@surface(2.4)
def stone(s, m):
    """Honed dark granite in large slabs, for the lobby."""
    inside, who, fx, fy = tiles(s, m, 2, 4, 0.002, 111)
    d1, d2, w1, _ = cells(s, 90000, 112)
    k = rng(113).random(90000).astype(F)[w1]
    k2 = rng(114).random(8).astype(F)[who]
    joint = 1 - step(0, 0.0012, inside)
    c = mix(hexes('1c1d20'), hexes('4b4c50'), k ** 2.4)
    c = mix(c, hexes('8a8a8c'), (k > 0.985).astype(F))
    c *= (0.9 + 0.16 * k2)[..., None]
    c = mix(c, hexes('0d0d0e'), joint)
    h = -joint * 0.001 + (k2 - 0.5) * 0.0002
    rough = 0.09 + 0.05 * k + 0.05 * step(0, 2, fbm(s, 115, 1, 40)) + joint * 0.6
    return c, h, rough, 0.0


@surface(1.2)
def rubber(s, m):
    """Black plastic and rubber: grain, dust, a dull shine."""
    g = fbm(s, 121, 120, 700, 0.3)
    h = g * 0.00003 + fbm(s, 122, 1, 10) * 0.0002
    dust = step(-0.2, 1.8, fbm(s, 123, 1, 200, 1.2))
    c = mix(hexes('1d1d1f'), hexes('3d3a37'), dust * 0.5)
    rough = 0.52 + 0.06 * g.clip(-1, 1) + 0.25 * dust
    return c, h, rough, 0.0


@surface(0.4, 1024)
def cloth(s, m):
    """Woven cotton, pale to take a dye: threads over and under, slubs, a little fluff."""
    n = 256
    y, x = np.mgrid[0:s, 0:s].astype(F) / s
    wob = 0.18 * fbm(s, 131, 4, 60, 1.0)
    a, b = np.sin(np.pi * (x * n + wob)) ** 2, np.sin(np.pi * (y * n + wob)) ** 2
    over = (np.floor(x * n) + np.floor(y * n)) % 2
    h = np.where(over > 0, a * 0.75 + 0.25 * b, b * 0.75 + 0.25 * a) * 0.00035
    slub = fbm(s, 132, 10, 400, 0.7, (0.2, 3)) + fbm(s, 133, 10, 400, 0.7, (3, 0.2))
    c = flat(hexes('d2d0cc'), s) * (0.72 + 0.28 * h / 0.00035 + 0.035 * slub)[..., None]
    return c, h + fbm(s, 134, 2, 30) * 0.0003, 0.86 + 0.02 * slub.clip(-2, 2), 0.0


@surface(0.6, 1024)
def tactile(s, m):
    """Yellow warning slabs with round studs, worn to concrete where everyone steps."""
    inside, who, fx, fy = tiles(s, m, 2, 2, 0.005, 141, corner=0.02)
    y, x = np.mgrid[0:s, 0:s].astype(F) / s
    gx, gy = (x * 10) % 1 - 0.5, (y * 10) % 1 - 0.5
    r = np.sqrt(gx ** 2 + gy ** 2) * m / 10
    stud = 1 - step(0.0125, 0.0175, r)
    body = step(0, 0.004, inside)
    h = body * 0.004 + stud * 0.005 + fbm(s, 142, 30, 500, 0.8) * 0.00012
    worn = np.clip(stud * 0.75 + 0.1, 0, 1) * step(-0.4, 1.2, fbm(s, 143, 1, 100, 1.2)) + step(1.2, 1.5, fbm(s, 144, 4, 400, 1.2))
    c = mix(hexes('a8842a'), hexes('8d8678'), np.clip(worn, 0, 1))
    c = mix(hexes('302e2a'), c, body)
    c = mix(c, c * 0.45, step(-0.5, 1.6, fbm(s, 145, 1, 80, 1.3)) * 0.8 * (1 - 0.5 * stud))
    return c, h, 0.8 - 0.2 * stud * worn.clip(0, 1), 0.0


def preview(c, n, rough, metal, path):
    """Lit from the side and once more by a low colored lamp, repeated twice to show the seams."""
    s = 1024
    c, n, rough = (np.tile(a[::len(a) // 1024, ::len(a) // 1024], (2, 2) + (1,) * (a.ndim - 2))[:s, :s] for a in (c, n, rough))
    lin = c ** 2.2
    out = np.zeros_like(lin)
    y, x = np.mgrid[0:s, 0:s] / s - 0.5
    for pos, col, power in (((-0.7, 0.6, 0.7), (1, 0.95, 0.88), 1.3), ((0.6, -0.5, 0.25), (1, 0.25, 0.4), 0.5)):
        l = np.stack([pos[0] - x, pos[1] + y, np.full_like(x, pos[2])], -1)
        d = np.linalg.norm(l, axis=-1, keepdims=True)
        l = l / d
        hv = l + [0, 0, 1]
        hv /= np.linalg.norm(hv, axis=-1, keepdims=True)
        nl, nh = np.clip((n * l).sum(-1), 0, 1), np.clip((n * hv).sum(-1), 0, 1)
        a2 = np.maximum(rough, 0.05) ** 4
        spec = a2 / (np.pi * (nh ** 2 * (a2 - 1) + 1) ** 2) * 0.25
        f0 = lin if metal else 0.04
        out += (lin * (1 - metal) / np.pi * nl[..., None] + (spec * nl)[..., None] * f0) * np.array(col) * power * 3 / d ** 2
    Image.fromarray((np.clip(out, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)).save(path, quality=90)


def make(name):
    t = time.time()
    fn, meters, size = ALL[name]
    c, h, rough, metal = fn(size, meters)
    n = normal(h, meters)
    # Small hollows see less of the sky.
    shade = np.clip(1 - np.clip(hollow(h, 5), 0, None) / (0.0011 if h.std() > 1e-4 else 1), 0.35, 1)
    c = np.clip(c, 0, 1) * (0.55 + 0.45 * shade[..., None])
    rough = np.clip(rough, 0.04, 1)
    os.makedirs(OUT, exist_ok=True)
    np.savez_compressed(f'{OUT}/{name}.npz', h=h.astype(np.float16), meters=meters)
    Image.fromarray((c * 255 + 0.5).astype(np.uint8)).save(f'{OUT}/{name}-color.png')
    pack = np.stack([n[..., 0] * 0.5 + 0.5, n[..., 1] * 0.5 + 0.5, rough], -1)
    Image.fromarray((np.clip(pack, 0, 1) * 255 + 0.5).astype(np.uint8)).save(f'{OUT}/{name}-relief.png')
    lo, hi = np.percentile(h, (0.5, 99.5))
    Image.fromarray((np.clip((h - lo) / (hi - lo), 0, 1) * 255).astype(np.uint8)).save(f'{OUT}/{name}-height.png')
    preview(c, n, rough, metal, f'{OUT}/{name}.jpg')
    print(f'{name}: {meters} m, slopes {np.degrees(np.arccos(n[..., 2])).mean():.1f} deg, {time.time() - t:.0f} s', flush=True)


if __name__ == '__main__':
    for name in sys.argv[1:] or ALL:
        make(name)
