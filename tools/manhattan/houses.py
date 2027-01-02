"""
Every building of Manhattan as what the engine builds with: outlines on top of each other, each from one height to the next, how its walls are made,
what each wall faces, and what stands on its roof.

    python3 tools/manhattan/houses.py [x0 z0 x1 z1]

Outlines are the city's own footprints, steps and roofs come from the laser scan of 2017, and from OpenStreetMap's parts where somebody drew them
or where the house is younger than the scan. Year, use, material and style are the city's tax lots and its landmark files.
"""
import json, multiprocessing as mp, sys, time, zlib
import numpy as np, shapely
import pyarrow.parquet as pq
from scipy import ndimage as nd
from rasterio import features
from shapely import affinity
from frame import CELL, DATA, EAST, FEET, UP, X0, Z0, meters, scan, shapes

NEAR = 1.6
TOP = GROUND = None


def one(v, of=float):
    try: return of(float(v))
    except (TypeError, ValueError): return None


def rings(p, least=0.25):
    """Corners of a polygon and its holes, centimeters as integers, without the ones on straight lines."""
    out = []
    for r in [p.exterior, *p.interiors]:
        c = np.array(r.simplify(least).coords)[:-1]
        if len(c) >= 3: out.append(c)
    return out


def leaning(g):
    """The way its longest walls run, 0 to 90 degrees."""
    c = np.array(g.exterior.coords); d = np.diff(c, axis=0); l = np.hypot(*d.T)
    a = np.degrees(np.arctan2(d[:, 1], d[:, 0])) % 90
    best = max(range(len(a)), key=lambda i: l[np.minimum(abs(a - a[i]), 90 - abs(a - a[i])) < 2].sum())
    near = np.minimum(abs(a - a[best]), 90 - abs(a - a[best])) < 2
    off = (a[near] - a[best] + 45) % 90 - 45
    return (a[best] + np.average(off, weights=l[near])) % 90


def polygons(g):
    return [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' and p.area > 4]


def measured(g, ground):
    """Steps of a house from the scan: cells turned the way its walls run, sorted into flat levels. Gives back (tiers, things on the roof) or None."""
    turn = leaning(g)
    o = (g.centroid.x, g.centroid.y)
    s = affinity.rotate(g, -turn, origin=o)
    a0, b0, a1, b1 = s.bounds
    w, h = int((a1 - a0) / CELL) + 1, int((b1 - b0) / CELL) + 1
    if w * h > 900_000 or w < 4 or h < 4: return None
    cx, cz = np.meshgrid(a0 + (np.arange(w) + 0.5) * CELL, b0 + (np.arange(h) + 0.5) * CELL)
    t = np.radians(turn); dx, dz = cx - o[0], cz - o[1]
    x, z = o[0] + dx * np.cos(t) - dz * np.sin(t), o[1] + dx * np.sin(t) + dz * np.cos(t)
    i, j = ((x - X0) / CELL).astype(int), ((z - Z0) / CELL).astype(int)
    ok = (i >= 0) & (j >= 0) & (i < TOP.shape[1]) & (j < TOP.shape[0])
    v = np.full(x.shape, np.nan, np.float32); v[ok] = meters(TOP[j[ok], i[ok]]) - ground
    into = features.rasterize([s], out_shape=(h, w), transform=(CELL, 0, a0, 0, CELL, b0)).astype(bool)
    inner = nd.binary_erosion(into, iterations=2)
    if inner.sum() < 30 or np.isnan(v[inner]).mean() > 0.5: return None
    # Empty cells take the nearest one that knows something, and single points go.
    bad = np.isnan(v) | ~inner
    v = v[tuple(nd.distance_transform_edt(bad, return_distances=False, return_indices=True))]
    v = nd.median_filter(v, 5)
    size = into.sum()
    least = max(70, size * 0.035)
    # Flat levels are peaks among the heights.
    bins = np.arange(0, max(4, v[into].max()) + 2, 0.5)
    many, _ = np.histogram(v[into], bins)
    many = np.convolve(many, [1, 1, 1], 'same').astype(float)
    levels = []
    while True:
        k = int(many.argmax())
        if many[k] < least: break
        near = abs(v - (bins[k] + 0.25)) < 1.0
        levels.append(float(np.median(v[into & near])) if (into & near).any() else bins[k])
        many[max(0, k - 4):k + 5] = 0
        if len(levels) > 14: break
    levels = sorted(l for l in levels if l > 2.2)
    if not levels: return None
    step = np.zeros(v.shape, np.int8)
    for k in range(1, len(levels)): step[v > (levels[k - 1] + levels[k]) / 2] = k
    tiers = [(s, 0.0, levels[0])]
    under = s
    for k in range(1, len(levels)):
        m = into & (step >= k)
        m = nd.binary_closing(nd.binary_opening(m, np.ones((5, 5))), np.ones((5, 5))) & into
        lab, n = nd.label(m)
        if n:
            big = np.bincount(lab.ravel(), minlength=n + 1) * CELL * CELL >= 14
            big[0] = False; m = big[lab]
        if not m.any(): continue
        m = nd.binary_fill_holes(m) if (nd.binary_fill_holes(m) & ~m).sum() * CELL * CELL < 12 else m
        got = [shapely.geometry.shape(q) for q, one_ in features.shapes(m.astype(np.uint8), m, transform=(CELL, 0, a0, 0, CELL, b0)) if one_]
        own = []
        for q in got:
            q = square(q)
            # Close to the wall below is on the wall below.
            snug = q.buffer(1.1, join_style='mitre').intersection(under)
            whole = under.difference(q.buffer(0.01)).area < 0.06 * under.area
            q = under if whole else snug.intersection(q.buffer(1.1, join_style='mitre')) if under.boundary.distance(q.boundary) < 1.2 and hugs(q, under) else q.intersection(under)
            own += polygons(q.buffer(0))
        if not own: continue
        up = shapely.union_all(own)
        tiers += [(q, tiers_top(tiers, q), levels[k]) for q in own]
        under = up if up.geom_type == 'Polygon' else shapely.union_all(own)
    # What sticks out of its own level: stair heads, tanks, machines.
    roof = np.array([0.0, *levels])[step + 1]
    over = into & (v - roof > 1.5)
    things = []
    lab, n = nd.label(nd.binary_opening(over, np.ones((3, 3))))
    for k, where in enumerate(nd.find_objects(lab)):
        mine = lab[where] == k + 1
        area = mine.sum() * CELL * CELL
        if area < 2.5: continue
        zs, xs = where
        high = float(np.percentile((v - roof)[where][mine], 85))
        wide, deep = (xs.stop - xs.start) * CELL, (zs.stop - zs.start) * CELL
        if max(wide, deep) > 30: continue
        c = affinity.rotate(shapely.Point(a0 + (xs.start + xs.stop) / 2 * CELL, b0 + (zs.start + zs.stop) / 2 * CELL), turn, origin=o)
        full = area / (wide * deep)
        things.append((c.x, c.y, wide, deep, float(np.median(roof[where][mine])), min(high, 14.0), full))
    things.sort(key=lambda q: -q[2] * q[3] * q[5])
    return [(affinity.rotate(q, turn, origin=o), lo, hi) for q, lo, hi in tiers], things[:14], turn


def tiers_top(tiers, q):
    """What a step stands on: the highest one below it that holds its middle."""
    p = q.representative_point()
    return max((hi for g, _, hi in tiers if g.buffer(0.3).contains(p)), default=0.0)


def hugs(q, under):
    return q.boundary.intersection(under.boundary.buffer(1.3)).length > 0.25 * q.length


def square(q):
    """Corners out of cells: jags along a slanted wall become one line, right angles stay."""
    s = q.simplify(0.8)
    return s if s.is_valid and s.area > 0 else q


BRICKS = {'red': [0x85584a, 0x754c40, 0x8c5a48, 0x7a4a3e], 'tan': [0xa08a6c, 0xab977a, 0x9a8468, 0xb09c80], 'white': [0xb9b5a8, 0xaaa79c], 'dark': [0x5f463d, 0x55423a]}
STONES = [0xb5ab96, 0xa89d88, 0xbab3a4, 0x9a9484]


def manner(h, high, seed):
    """How its walls are made, and their color. Made from year, tax class, material and height: the same rules for 45,000 houses."""
    r = np.random.default_rng(seed)
    pick = lambda l: int(l[r.integers(len(l))])
    k, year, mat, style = h['class'], h['year'] or 1910, (h['mat'] or '').lower(), (h['style'] or '').lower()
    c = k[:1]
    floors = h['floors'] or high / 3.4
    if 'brownstone' in mat or (c in 'AB' and year < 1905 and not mat and r.random() < 0.55): return 'brown', pick([0x6b4c3e, 0x74543f, 0x5f463a, 0x7c5d4a])
    if 'cast iron' in mat or (c == 'L' and 1855 < year < 1893 and high < 30): return 'iron', pick([0xb7ae98, 0xa8a294, 0x8f8b80, 0x6d7570, 0xc2baa6])
    if 'glass' in mat or 'curtain' in mat: return 'fine', 0x2a3034
    stone = any(s in mat for s in ('limestone', 'marble', 'granite', 'sandstone', 'stone', 'terra'))
    brick = 'brick' in mat
    # The parks are full of brick, except for the museum.
    if c == 'Q' and high < 24: return 'brick', pick(BRICKS['red'])
    tone = 'white' if 'white' in mat else 'tan' if any(s in mat for s in ('tan', 'buff', 'yellow', 'roman')) else 'red' if 'red' in mat else None
    if year >= 1988 and high > 45 and c in 'ORDHKW' and not brick: return ('fine', pick([0x2a3034, 0x24343c, 0x303a40])) if r.random() < 0.72 or c == 'O' else ('bands', 0x3a3530)
    if c == 'O' and year >= 1946 and high > 24: return [('black', 0x14191d), ('bands', 0x3a3530), ('heavy', 0x6c665c), ('fine', 0x2a3034)][min(3, int(r.random() * 4))]
    if c in 'D' and year >= 1946 and high > 18: return ('estate', pick(BRICKS['red'])) if h['public'] else ('slabs', pick(BRICKS['white'] + BRICKS['red'])) if r.random() < 0.4 else ('flats', pick(BRICKS['white'] + BRICKS['tan'] + BRICKS['red']))
    if c == 'R' and year >= 1946 and high > 18: return ('fine', 0x2a3034) if year > 2003 and r.random() < 0.6 else ('flats', pick(BRICKS['tan'] + BRICKS['red']))
    if c in 'OHK' and year < 1946 and high > 30 or (stone and high > 12): return ('deco' if high > 60 else 'stone'), pick(STONES)
    if c in 'LFEM' and year < 1946 and not stone and c != 'M': return 'mill', pick([0x866050, 0x755247, 0x94705c, 0x8b8479])
    if c == 'G' or c == 'E' and high < 16: return 'shed', pick([0x8a7f6e, 0x6e5a4c, 0x8f9088])
    if c in 'MIWYPQ' and not brick and r.random() < 0.5: return 'stone', pick(STONES)
    if c == 'D' or floors > 7: return 'apartment', pick(BRICKS[tone or ('tan' if r.random() < 0.55 else 'red')])
    return 'brick', pick(BRICKS[tone or ('red' if r.random() < 0.72 else 'tan' if r.random() < 0.7 else 'dark')])


def house(a):
    h, g, near, parts, yard = a
    ground, high = h['ground'], h['high']
    got = None
    if parts:
        tiers, things = [], []
        for q, lo, hi, shape, up in parts: tiers.append((q, lo, hi, shape, up))
        turn, src = leaning(g), 'parts'
    else:
        got = measured(g, ground) if (h['year'] or 0) < 2016 or high < 12 else None
        # The scan is of another house when it's far from what the city says now.
        if got and abs(max(t[2] for t in got[0]) - high) > max(2.5 if high < 12 else 6, high * 0.3): got = None
        # In a park the scan sees the crowns over a low roof and takes them for storeys.
        if got and h['class'].startswith('Q') and high < 20 and len(got[0]) > 1: got = None
        if got: tiers, things, turn = got; src = 'scan'
        else: tiers, things, turn, src = [(g, 0.0, max(3.2, high))], [], leaning(g), 'box'
        tiers = [(*t, 'flat', 0.0) for t in tiers]
        # Pavilions have a roof that slopes to the middle, where they are about square.
        x0, z0, x1, z1 = g.minimum_rotated_rectangle.bounds if g.area < 9 else affinity.rotate(g, -leaning(g), origin='centroid').bounds
        if h['class'].startswith('Q') and len(tiers) == 1 and high < 12 and g.area > 0.86 * g.convex_hull.area and max(x1 - x0, z1 - z0) < 2.6 * min(x1 - x0, z1 - z0):
            up = min(4.0, 0.24 * min(x1 - x0, z1 - z0)); q, lo, hi, *_ = tiers[0]; tiers = [(q, lo, max(2.6, hi - up * 0.6), 'pyramidal', up)]; things = []
    high = max(t[2] for t in tiers)
    make, wall = manner(h, high, h['bin'])
    out = []
    # What each wall of the lowest outline faces: a street, a yard, or the neighbor and up to where.
    tree = shapely.STRtree([q for q, _ in near]) if near else None
    for q, lo, hi, shape, up in tiers:
        for p in polygons(q):
            rs = rings(shapely.geometry.polygon.orient(p, -1))
            if not rs: continue
            sides = []
            for c in rs:
                for k in range(len(c)):
                    (ax, az), (bx, bz) = c[k], c[(k + 1) % len(c)]
                    l = np.hypot(bx - ax, bz - az) or 1
                    n = ((-(bz - az)) / l, (bx - ax) / l)
                    mid = [((ax + (bx - ax) * f) + n[0] * 0.9, (az + (bz - az) * f) + n[1] * 0.9) for f in (0.2, 0.5, 0.8)]
                    tops = []
                    if tree is not None:
                        for m in mid:
                            t = [near[i][1] for i in tree.query(shapely.Point(m), 'within')]
                            tops.append(max(t, default=-99) - ground)
                    joined = min(tops) if tops else -99
                    if joined > 2: sides.append(round(float(joined), 1))
                    else: sides.append(0 if yard is not None and lo < 1 and yard.distance(shapely.Point(mid[1][0] + n[0] * 3, mid[1][1] + n[1] * 3)) < 4.5 else -1)
            out.append({'r': [[round(float(v), 2) for v in c.ravel()] for c in rs], 'y': [round(lo, 2), round(hi, 2)], 's': sides, **({'roof': shape.split()[0], 'up': round(up, 1)} if shape != 'flat' else {}), **({'lean': float(shape.split()[1])} if shape.startswith('lean') else {})})
    tank = h['tank']
    extra = []
    for x, z, w, d, y, up, full in things:
        kind = 'house'
        if tank and 2.4 < w < 6.6 and 2.4 < d < 6.6 and abs(w - d) < 1.8 and up > 3: kind, tank = 'tank', tank - 1
        elif w * d < 9 or up < 2.4: kind = 'unit'
        extra.append([kind, *(round(float(v), 2) for v in (x, z, w, d, y, up))])
    return {'id': h['bin'], 'at': [round(g.centroid.x, 1), round(g.centroid.y, 1)], 'g': round(ground, 2), 'h': round(high, 1), 'make': make, 'wall': wall, 'turn': round(float(turn), 2), 'year': h['year'], 'class': h['class'], 'floors': h['floors'], 'src': src,
            'tiers': out, 'roof': extra, **{k: h[k] for k in ('name', 'address') if h[k]}}


def read(where):
    day = time.time()
    load = lambda n: json.load(open(f'{DATA}/nyc/{n}.json'))
    lots = {str(int(float(p['bbl']))): p for p in load('pluto')}
    marks = {str(p.get('bin')): p for p in load('lpc')}
    tanks = {}
    for t in load('tanks'):
        k = str(t.get('bin')); tanks[k] = max(tanks.get(k, 0), min(4, one(t.get('tank_num'), int) or 1))
    raw = load('building')
    g = shapes(np.array([shapely.geometry.shape(b['geometry']) for b in raw]))
    g = np.array([max(polygons(q.buffer(0)) or [shapely.Polygon()], key=lambda p: p.area) for q in g])
    ok = shapely.area(g) > 9
    props = [b['properties'] for b in raw]
    high = np.array([(one(p['height_roof']) or 0) * FEET for p in props]); ground = np.array([(one(p['ground_elevation']) or 0) * FEET for p in props])
    c = shapely.centroid(g); cx, cz = shapely.get_x(c), shapely.get_y(c)
    want = ok & (high > 2.4)
    inside = want & (cx >= where[0]) & (cx < where[2]) & (cz >= where[1]) & (cz < where[3]) if where else want
    tree = shapely.STRtree(g)
    # Parts that somebody drew, by the building they stand in.
    t = pq.read_table(f'{DATA}/raw/building_part.parquet', columns=['height', 'min_height', 'num_floors', 'roof_shape', 'roof_height', 'roof_direction', 'geometry']).to_pydict()
    pg = shapes(shapely.from_wkb(t['geometry'])); pc = shapely.point_on_surface(pg)
    parts = {}
    for b, k in zip(*tree.query(pc, 'within')):
        hi = t['height'][b] or ((t['num_floors'][b] or 0) * 3.6) or None
        if hi and want[k]: parts.setdefault(k, []).append((pg[b], float(t['min_height'][b] or 0), float(hi), leans(t['roof_shape'][b] or 'flat', t['roof_direction'][b]), float(t['roof_height'][b] or 0)))
    road = shapes(np.array([shapely.geometry.shape(b['geometry']) for b in load('sidewalk')]))
    road = shapely.make_valid(road); rtree = shapely.STRtree(road)
    print('read', round(time.time() - day), 's,', int(inside.sum()), 'houses', flush=True)
    for k in np.where(inside)[0]:
        p = props[k]; lot = lots.get(str(p['base_bbl'])) or lots.get(str(p['mappluto_bbl'])) or {}; m = marks.get(str(p['bin'])) or {}
        mine = []
        for q, lo, hi, shape, up in parts.get(k, []):
            lid = hi
            base = hi - up if shape not in ('flat',) else hi
            mine += [(r, lo, base, shape, up) for r in polygons(shapely.make_valid(q))]
        # Parts that leave out much of the house were never finished.
        if mine and sum(q.area for q, lo, *_ in mine if lo < 1) < 0.7 * g[k].area: mine = [] if len(mine) < 3 else [(g[k], 0.0, min(min(q[2] for q in mine), high[k]), 'flat', 0.0), *mine]
        near = [(g[i], ground[i] + high[i]) for i in tree.query(g[k].buffer(NEAR)) if i != k and want[i]]
        r = rtree.query(g[k].buffer(8))
        h = {'bin': int(one(p['bin']) or 0), 'ground': float(ground[k]), 'high': float(high[k]), 'year': one(p['construction_year'], int) or one(lot.get('yearbuilt'), int) or None, 'class': lot.get('bldgclass') or '', 'floors': one(lot.get('numfloors')), 'public': 'HOUSING AUTH' in (lot.get('ownername') or ''),
             'mat': m.get('mat_prim'), 'style': m.get('style_prim'), 'tank': tanks.get(str(p['bin']), 0), 'name': p['name'] or None, 'address': lot.get('address')}
        yield h, g[k], near, mine, shapely.union_all(shapely.clip_by_rect(road[r], *(np.array(g[k].bounds) + [-9, -9, 9, 9]))) if len(r) else None


def leans(shape, way):
    """A roof of one slope with the way it falls, as an angle in the game: 0 along +x, 90 along +z. Others keep their name."""
    if shape != 'skillion' or way is None: return shape
    e, n = np.sin(np.radians(way)), np.cos(np.radians(way))
    return f"lean {np.degrees(np.arctan2(-(e * UP[0] + n * UP[1]), e * EAST[0] + n * EAST[1])) % 360:.1f}"


def begin():
    global TOP, GROUND
    TOP, GROUND = scan('top'), scan('ground')


def safe(a):
    try: return house(a)
    except Exception as e: return {'id': a[0]['bin'], 'error': repr(e)[:160]}


if __name__ == '__main__':
    where = [float(v) for v in sys.argv[1:5]] if len(sys.argv) > 4 else None
    day = time.time(); begin()
    jobs = list(read(where))
    print('sorted', round(time.time() - day), 's', flush=True)
    with mp.Pool(4, begin) as pool: out = list(pool.imap(safe, jobs, 32))
    bad = [h for h in out if 'error' in h]
    out = [h for h in out if 'error' not in h]
    json.dump(out, open(f'{DATA}/houses.json', 'w'), separators=(',', ':'))
    from collections import Counter
    print(len(out), 'houses', len(bad), 'failed', bad[:3], Counter(h['src'] for h in out), Counter(h['make'] for h in out).most_common(), 'outlines', sum(len(h['tiers']) for h in out), 'corners', sum(len(r) // 2 for h in out for t in h['tiers'] for r in t['r']), round(time.time() - day), 's')
