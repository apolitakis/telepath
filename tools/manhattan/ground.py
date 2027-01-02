"""
The ground of Manhattan: convex pieces of road, paving, park, path, water and block floor in tiles of 400 m, the curbs between them,
the streets with their names, the zebra crossings, the shore, and the hills.

    python3 tools/manhattan/ground.py [x0 z0 x1 z1]

Asphalt, sidewalks and parks are the city's own planimetric maps; paths, plazas, crossings and water are Overture's; heights are the laser scan.

A curb is walked with its raised side on the LEFT, seen from above with x to the right and z toward you: heading (dx, dz), left is (dz, -dx).
Pieces are wound so that the shoelace sum over (x, z) is negative.
"""
import collections, json, multiprocessing as mp, os, pickle, sys, time
import numpy as np, shapely
import pyarrow.parquet as pq
from scipy import ndimage as nd
from rasterio import features
from shapely.geometry import box, shape
from shapely.geometry.polygon import orient
from frame import DATA, FEET, HIGH, TILE, WIDE, X0, Z0, meters, scan, shapes, tile, turned

GRID = 0.05
TOPS = {'road': -0.15, 'paving': 0, 'water': -1, 'path': 0, 'leaf': 0, 'floor': 0}
# The centerline's level code for a road that lies on the ground.
AT_GRADE = 13
LAYERS = LAND = None


def city(name):
    return json.load(open(f'{DATA}/nyc/{name}.json'))


def areas(g):
    """The polygons in whatever an overlay gave back."""
    return [p for p in shapely.get_parts(shapely.get_parts(g)).tolist() if p.geom_type == 'Polygon' and p.area > 0]


def solid(g):
    return shapely.MultiPolygon(areas(g))


def game(geoms, simple=0.15):
    """Shapes in degrees to clean shapes in game meters."""
    g = shapes(np.asarray(geoms, object))
    return shapely.make_valid(shapely.simplify(g, simple))


def overture(name, columns=()):
    t = pq.read_table(f'{DATA}/raw/{name}.parquet', columns=['geometry', *columns])
    g = shapely.from_wkb(t['geometry'].to_numpy(zero_copy_only=False))
    return g, {c: t[c].to_pylist() for c in columns}


def shore():
    """Land of the borough, and the ponds and lakes that lie on it."""
    borough = pickle.load(open(f'{DATA}/M.pkl', 'rb'))
    borough = shapely.transform(borough, lambda p: np.column_stack(turned(p[:, 0], p[:, 1])))
    g, f = overture('water', ['class'])
    g = game(g, 0.3)
    flat = np.isin(shapely.get_type_id(g), [3, 6])
    big, inner = [], []
    for s, c in zip(g[flat], np.array(f['class'], object)[flat]):
        if c in ('river', 'ocean', 'strait', 'bay', 'tidal_channel', 'canal') or (c == 'water' and s.area > 5e4): big.append(s)
        elif c in ('lake', 'pond', 'reservoir', 'reflecting_pool', 'water'): inner.append(s)
    hydro = city('hydro')
    for f_, s in zip(hydro, game([shape(x['geometry']) for x in hydro], 0.3)):
        (big if f_['properties']['feat_code'] in ('2620', '2630') else inner).append(s)
    big = [s for s in big if s.intersects(borough)]
    land = borough.difference(shapely.union_all(big, grid_size=GRID), grid_size=GRID)
    # Where the two maps of the water disagree they leave threads of land; an opening of a meter takes them.
    land = land.intersection(land.buffer(-1, join_style='mitre').buffer(1, join_style='mitre'), grid_size=GRID)
    # Liberty and Ellis Island, out in the harbor to the southwest, are the borough's too but are left out.
    parts = [p for p in areas(land) if p.area > 2000 and not (p.bounds[2] < -900 and p.bounds[1] > 6500)]
    # Water that the shore goes all the way around is a pond in the land, not a hole in it.
    inner += [shapely.Polygon(r) for p in parts for r in p.interiors]
    return shapely.MultiPolygon([shapely.Polygon(p.exterior) for p in parts]), inner


def roads():
    """
    The roadbed map draws a viaduct like any street. What tells them apart is the level code of the centerlines that run inside a polygon:
    13 is the ground, more is in the air, and a tunnel is its own kind of way. Gives back (asphalt on the ground, polygons that are not).
    """
    bed, lines = city('roadbed'), city('centerline')
    R = game([shape(f['geometry']) for f in bed])
    C = game([shape(f['geometry']) for f in lines], 0.2)
    p = [f['properties'] for f in lines]
    level = np.array([(int(q['from_level_code'] or 13) + int(q['to_level_code'] or 13)) / 2 for q in p])
    kind = np.array([q['rw_type'] for q in p])
    up = np.where(level > AT_GRADE, 1, np.where(kind == '4', 1, 0))
    # Boardwalks, paths and stairs say nothing about asphalt.
    drives = np.isin(kind, ['1', '2', '3', '4', '9', '10', '13'])
    tree = shapely.STRtree(C)
    i, j = tree.query(R, predicate='intersects')
    i, j = i[drives[j]], j[drives[j]]
    length = shapely.length(shapely.intersection(R[i], C[j]))
    votes = np.zeros((len(R), 2))
    np.add.at(votes, (i, up[j]), length)
    high = votes[:, 1] > votes[:, 0]
    # A street that passes under a viaduct is hidden in the map from above, so its centerline gives it back.
    under = shapely.STRtree(R[high])
    fill = []
    for k in np.flatnonzero(drives & (level == AT_GRADE) & (kind != '4')):
        if p[k]['trafdir'] == 'NV': continue
        hit = under.query(C[k], predicate='intersects')
        if not len(hit): continue
        wide = float(p[k]['streetwidth'] or 30) * FEET
        g = C[k].buffer(wide / 2, cap_style='flat').intersection(shapely.union_all(R[high][hit]).buffer(wide / 2))
        if not g.is_empty: fill.append(g)
    return list(R[~high]) + fill, list(R[high])


def parks_and_paving():
    walk = game([shape(f['geometry']) for f in city('sidewalk')])
    # A little wider, to close the threads between sidewalk and asphalt; the asphalt is cut out of it again.
    walk = list(shapely.buffer(walk, 0.3, join_style='mitre'))
    g, f = overture('land_use', ['class'])
    plazas = game(g[np.array(f['class'], object) == 'pedestrian'])
    walk += [s for s in plazas if s.geom_type.endswith('Polygon')]
    return walk, list(game([shape(f['geometry']) for f in city('parks')]))


def ways():
    """Footpaths (to be cut to the parks later) as areas, and zebra crossings as two ends."""
    g, f = overture('segment', ['class', 'subclass', 'road_flags'])
    paths, zebras = [], []
    for s, c, sub, flags in zip(g, f['class'], f['subclass'], f['road_flags']):
        if c not in ('footway', 'path', 'pedestrian', 'steps', 'bridleway'): continue
        if any(v in ('is_bridge', 'is_tunnel') for x in flags or [] for v in x['values'] or []): continue
        if sub == 'crosswalk': zebras.append(s)
        elif sub != 'sidewalk': paths.append(s)
    zebras = game(zebras, 0)
    ends = np.array([[*z.coords[0], *z.coords[-1]] for z in zebras])
    long = np.hypot(ends[:, 2] - ends[:, 0], ends[:, 3] - ends[:, 1])
    ends = ends[(long > 3) & (long < 60)]
    mid = (ends[:, :2] + ends[:, 2:]) / 2
    ends = ends[shapely.contains_xy(LAND, mid[:, 0], mid[:, 1])]
    return list(shapely.buffer(game(paths), 1.5, quad_segs=2)), ends


def streets():
    out = []
    for f in city('centerline'):
        p = f['properties']
        if p['boroughcode'] != '1': continue
        for line in shapely.get_parts(game([shape(f['geometry'])], 0.2)[0]):
            out.append({'name': p['full_street_name'], 'width': round(float(p['streetwidth'] or 0) * FEET, 1), 'way': p['trafdir'],
                        'lanes': int(p['number_travel_lanes']) if p['number_travel_lanes'] else None, 'kind': int(p['rw_type']),
                        'level': [int(p['from_level_code'] or 13), int(p['to_level_code'] or 13)], 'line': flat(line.coords)})
    return out


def flat(points):
    return np.round(np.asarray(points), 2).ravel().tolist()


def cross(a, b, c):
    return (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])


def convex(polygon):
    """Convex polygons of at most ten corners that cover a polygon: triangles, joined again wherever the joint stays convex (Hertel-Mehlhorn)."""
    parts, edges = {}, {}
    for n, t in enumerate(shapely.get_parts(shapely.constrained_delaunay_triangles(polygon))):
        # Whole steps of the grid, so that "straight" and "convex" are exact.
        r = [tuple(q) for q in np.rint(np.array(t.exterior.coords)[:3] / GRID).astype(int).tolist()]
        turn = cross(*r)
        if turn == 0: continue
        if turn > 0: r.reverse()
        parts[n] = r
        for k in range(3): edges[r[k], r[(k + 1) % 3]] = n
    length = lambda e: (e[0][0] - e[1][0]) ** 2 + (e[0][1] - e[1][1]) ** 2
    for a, b in sorted((e for e in edges if e[0] < e[1]), key=length, reverse=True):
        i, j = edges.get((a, b)), edges.get((b, a))
        if i is None or j is None or i == j: continue
        p, q = parts[i], parts[j]
        k, m = p.index(b), q.index(a)
        ring = p[k:] + p[:k]          # b ... a
        other = q[m:] + q[:m]         # a ... b
        ring += other[1:-1]
        at = len(p) - 1
        if cross(ring[at - 1], ring[at], ring[(at + 1) % len(ring)]) > 0 or cross(ring[-1], ring[0], ring[1]) > 0: continue
        if len(corners(ring)) > 10: continue
        parts[i] = ring
        del parts[j]
        for k in range(len(ring)): edges[ring[k], ring[(k + 1) % len(ring)]] = i
    out = []
    for r in parts.values():
        c = corners(r)
        area = abs(sum(c[k - 1][0] * c[k][1] - c[k][0] * c[k - 1][1] for k in range(len(c)))) / 2 * GRID * GRID
        if area >= 0.05: out.append((flat(np.array(c) * GRID), area))
    return out


def corners(ring):
    return [q for k, q in enumerate(ring) if cross(ring[k - 1], q, ring[(k + 1) % len(ring)]) != 0]


def curbs(road, raised):
    """Stretches of the asphalt's rim that have something higher on the other side."""
    out = []
    for p in areas(road):
        p = orient(p, 1.0)      # the asphalt on the right, so the raised side is on the left
        for ring in [p.exterior, *p.interiors]:
            c = np.array(ring.coords)
            d = np.diff(c, axis=0); l = np.maximum(np.hypot(*d.T), 1e-9)
            probe = (c[:-1] + c[1:]) / 2 + np.column_stack([d[:, 1], -d[:, 0]]) / l[:, None] * 0.08
            keep = np.zeros(len(d), bool)
            for g in raised: keep |= shapely.contains_xy(g, probe[:, 0], probe[:, 1])
            if not keep.any(): continue
            if keep.all(): out.append(flat(c)); continue
            start = int(np.flatnonzero(~keep)[0])
            run = []
            for k in np.r_[start:len(d), 0:start]:
                if keep[k]: run = run or [c[k]]; run.append(c[k + 1])
                elif run: out.append(flat(run)); run = []
            if run: out.append(flat(run))
    return out


def ground(key):
    i, j = key
    cell = box(X0 + i * TILE, Z0 + j * TILE, X0 + (i + 1) * TILE, Z0 + (j + 1) * TILE)
    t = solid(shapely.intersection(LAND, cell, grid_size=GRID))
    if t.area < 1: return key, None, 0, 0

    def here(name):
        tree, g = LAYERS[name]
        near = g[tree.query(cell, predicate='intersects')]
        if not len(near): return shapely.Polygon()
        cut = [solid(c) for c in shapely.intersection(near, cell, grid_size=GRID)]
        return solid(shapely.union_all(cut, grid_size=GRID))

    taken = shapely.Polygon()
    got = {}
    green = here('parks')
    # In this order each one gets only what those before it left.
    for skin in ['road', 'paving', 'water', 'path', 'leaf', 'floor']:
        if skin == 'floor': g = t
        elif skin == 'leaf': g = green
        elif skin == 'path': g = solid(shapely.intersection(here('path'), green, grid_size=GRID))
        else: g = here(skin)
        g = solid(shapely.intersection(g, t, grid_size=GRID))
        got[skin] = solid(shapely.difference(g, taken, grid_size=GRID))
        taken = solid(shapely.union(taken, got[skin], grid_size=GRID))
    pieces, area = [], 0
    for skin, g in got.items():
        for p in areas(g):
            for ring, a in convex(p):
                pieces.append([skin, TOPS[skin], ring]); area += a
    rim = curbs(got['road'], [got[s] for s in ('paving', 'path', 'leaf', 'floor')])
    return key, {'pieces': pieces, 'curbs': rim}, area, t.area


def hills():
    """Ground height on a 10 m grid: the middle of what the laser saw in each cell, the rest from the neighbors, the rivers flat."""
    raw = scan('ground')
    h, w = HIGH // 20, WIDE // 20
    v = np.full((h, w), np.nan, np.float32)
    for r in range(h):
        # Every fourth cell of the scan is plenty for a mean over 10 m.
        a = meters(raw[r * 20:r * 20 + 20:2, ::2]).reshape(10, w, 10)
        n = np.isfinite(a).sum((0, 2))
        v[r] = np.where(n > 0, np.nansum(a, (0, 2)) / np.maximum(n, 1), np.nan)
    dry = features.rasterize([LAND], out_shape=(h, w), transform=(10, 0, X0, 0, 10, Z0)).astype(bool)
    bad = ~np.isfinite(v) | ~dry
    v = v[tuple(nd.distance_transform_edt(bad, return_distances=False, return_indices=True))]
    # Building pits and cuttings that the laser looked into would be holes in the street.
    usual = nd.median_filter(v, 9)
    v = np.where(v < usual - 4, usual, v)
    v = nd.gaussian_filter(v, 1)
    v[~dry] = 0
    np.save(f'{DATA}/hills.npy', v.astype(np.float32))
    import matplotlib; matplotlib.use('Agg')
    from matplotlib import pyplot as plt
    from matplotlib.colors import LightSource
    rgb = LightSource(315, 45).shade(v, plt.cm.terrain, vert_exag=4, dx=10, dy=10, vmin=-15, vmax=80)
    rgb[~dry] = (0.35, 0.5, 0.7, 1)
    plt.imsave(f'{DATA}/hills.png', rgb)
    return v


def main():
    global LAND, LAYERS
    start = time.time()
    want = [float(a) for a in sys.argv[1:5]] if len(sys.argv) > 4 else None
    LAND, ponds = shore()
    shapely.prepare(LAND)
    road, raised = roads()
    walk, green = parks_and_paving()
    paths, zebras = ways()
    LAYERS = {}
    for name, g in [('road', road), ('paving', walk), ('water', ponds), ('path', paths), ('parks', green)]:
        g = np.array([s for s in g if not s.is_empty], object)
        LAYERS[name] = shapely.STRtree(g), g
    print('read', round(time.time() - start), 's; raised polygons', len(raised), flush=True)

    view = box(*want) if want else LAND.envelope
    a, b = tile(*view.bounds[:2]), tile(*view.bounds[2:])
    keys = [(i, j) for i in range(a[0], b[0] + 1) for j in range(a[1], b[1] + 1)]
    with mp.get_context('fork').Pool(2) as pool:
        done = pool.map(ground, keys, chunksize=2)
    tiles, off = {}, []
    for (i, j), made, area, land in done:
        if not made: continue
        tiles[f'{i},{j}'] = made
        if land > 100: off.append((abs(area - land) / land, f'{i},{j}', round(area), round(land)))
    print('tiles', len(tiles), 'worst area off', max(off)[:4], 'over 1%:', sum(o[0] > 0.01 for o in off), flush=True)

    def inside(line):
        p = np.reshape(line, (-1, 2))
        return not want or ((p.min(0) <= want[2:]).all() and (p.max(0) >= want[:2]).all())

    out = {'tiles': tiles, 'streets': [s for s in streets() if inside(s['line'])],
           'crossings': [c for c in np.round(zebras, 2).tolist() if inside(c)],
           'raised': [flat(p.exterior.coords) for g in raised for p in areas(g) if inside(flat(p.exterior.coords))],
           'land': [flat(p.exterior.coords) for p in areas(LAND)]}
    with open(f'{DATA}/ground.json', 'w') as f: json.dump(out, f, separators=(',', ':'))
    v = hills()
    count = collections.Counter(p[0] for t in tiles.values() for p in t['pieces'])
    print('pieces', dict(count), 'curbs', sum(len(t['curbs']) for t in tiles.values()), 'streets', len(out['streets']),
          'crossings', len(out['crossings']), 'raised', len(out['raised']), 'shores', len(out['land']))
    print('land bounds', [round(x) for x in LAND.bounds], 'hills', v.shape, round(float(v.min()), 1), round(float(v.max()), 1),
          'MB', round(os.path.getsize(f'{DATA}/ground.json') / 1e6, 1), 'seconds', round(time.time() - start))


if __name__ == '__main__':
    main()
