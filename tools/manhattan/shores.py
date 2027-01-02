"""
What stands across the water: Brooklyn, Queens, the Bronx, New Jersey with its cliff, and the islands of the harbor, as seen from Manhattan.
Land as convex pieces in the cells of the island's tiles, its edges as walls, parks, main streets, trees, and every house as one box.

    python3 tools/manhattan/shores.py

New Jersey's shore lies west of what pull.py fetches, so that strip comes on its own (raw/west_*.parquet, fetched here when it is missing),
and the height of the ground comes from the open elevation tiles on Amazon (Mapzen's terrarium set).
"""
import io, json, math, os, time, urllib.request
import numpy as np, shapely
import pyarrow.parquet as pq
from PIL import Image
from rasterio import features
from scipy import ndimage as nd
from shapely.geometry.polygon import orient
from frame import DATA, TILE, X0, Z0, placed, shapes
from ground import areas, convex, shore, solid

LON, LAT = (-74.10, -73.90), (40.675, 40.885)
# Heights of the ground in New Jersey above which it is a shelf of its own, and how high each shelf is drawn.
SHELVES = ((18, 27), (38, 48), (68, 78))
NEAR, FAR, TALL = 3000, 7000, 35
BANDS = (1000, 2000, NEAR, FAR)
BIG_WATER = {'river', 'ocean', 'strait', 'bay', 'tidal_channel', 'canal', 'dock'}
GREEN = {'park', 'cemetery', 'garden', 'grass', 'golf_course', 'fairway', 'recreation_ground', 'nature_reserve', 'forest', 'wood', 'village_green'}


def fetch():
    import pyarrow.compute as pc, pyarrow.dataset as ds, pyarrow.fs as fs
    s3 = fs.S3FileSystem(anonymous=True, region='us-west-2', proxy_options=os.environ.get('HTTPS_PROXY'), tls_ca_file_path=os.path.expanduser('~/.ccr/ca-bundle.crt'))
    for theme, kind, columns in [('buildings', 'building', ['height', 'num_floors', 'class', 'subtype', 'geometry']), ('base', 'water', ['class', 'geometry']),
                                 ('base', 'land_use', ['class', 'geometry']), ('transportation', 'segment', ['class', 'subtype', 'geometry'])]:
        if os.path.exists(f'{DATA}/raw/west_{kind}.parquet'): continue
        d = ds.dataset(f'overturemaps-us-west-2/release/2026-12-16.0/theme={theme}/type={kind}/', filesystem=s3, format='parquet')
        q = (pc.field('bbox', 'xmin') < LON[0] + 0.05) & (pc.field('bbox', 'xmax') > LON[0]) & (pc.field('bbox', 'ymin') < LAT[1]) & (pc.field('bbox', 'ymax') > LAT[0])
        pq.write_table(d.to_table(columns=columns, filter=q), f'{DATA}/raw/west_{kind}.parquet')


def read(name, columns):
    """Both strips of one kind of thing, in the game's meters."""
    geometry, got = [], {c: [] for c in columns}
    for file in (name, f'west_{name}'):
        t = pq.read_table(f'{DATA}/raw/{file}.parquet', columns=['geometry', *columns])
        g = shapely.from_wkb(t['geometry'].to_numpy(zero_copy_only=False))
        if file != name:
            # What reaches into both strips is in the first already.
            keep = shapely.get_x(shapely.centroid(g)) < LON[0] + 0.05
            g, t = g[keep], t.filter(keep)
        geometry.append(shapes(g))
        for c in columns: got[c] += t[c].to_pylist()
    return np.concatenate(geometry), got


def elevation(bounds, cell):
    """The ground's height in meters on a raster of the game's frame."""
    zoom, many = 13, 2 ** 13
    column = lambda lon: (lon + 180) / 360 * many
    row = lambda lat: (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * many
    i0, i1, j0, j1 = int(column(LON[0])), int(column(LON[1])), int(row(LAT[1])), int(row(LAT[0]))
    mosaic = np.zeros(((j1 - j0 + 1) * 256, (i1 - i0 + 1) * 256), np.float32)
    os.makedirs(f'{DATA}/elevation', exist_ok=True)
    for i in range(i0, i1 + 1):
        for j in range(j0, j1 + 1):
            path = f'{DATA}/elevation/{zoom}_{i}_{j}.png'
            if not os.path.exists(path):
                with urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{zoom}/{i}/{j}.png', timeout=60) as r: data = r.read()
                open(path, 'wb').write(data)
            c = np.asarray(Image.open(path).convert('RGB'), np.float32)
            mosaic[(j - j0) * 256:(j - j0 + 1) * 256, (i - i0) * 256:(i - i0 + 1) * 256] = c[..., 0] * 256 + c[..., 1] + c[..., 2] / 256 - 32768
    # The game's frame is the world turned, so each place of the raster is looked up by where it lies on the globe. Both are straight enough here for one fit.
    lons, lats = np.meshgrid(np.linspace(*LON, 12), np.linspace(*LAT, 12))
    x, z = placed(lons.ravel(), lats.ravel())
    plan = np.column_stack([x, z, np.ones_like(x)])
    to_lon, to_lat = np.linalg.lstsq(plan, lons.ravel(), rcond=None)[0], np.linalg.lstsq(plan, lats.ravel(), rcond=None)[0]
    ax, az, bx, bz = bounds
    gx, gz = np.meshgrid(ax + (np.arange(int((bx - ax) / cell)) + 0.5) * cell, az + (np.arange(int((bz - az) / cell)) + 0.5) * cell)
    lon = gx * to_lon[0] + gz * to_lon[1] + to_lon[2]
    lat = gx * to_lat[0] + gz * to_lat[1] + to_lat[2]
    px = (column(lon) - i0) * 256
    py = ((1 - np.arcsinh(np.tan(np.radians(lat))) / np.pi) / 2 * many - j0) * 256
    return nd.map_coordinates(mosaic, [py, px], order=1, mode='nearest')


def lands():
    """Land of everybody else, and the island's own for measuring how far things are."""
    island = shore()[0]
    ring = [(LON[0] + (LON[1] - LON[0]) * k / 20, LAT[0]) for k in range(20)] + [(LON[1], LAT[0] + (LAT[1] - LAT[0]) * k / 20) for k in range(20)] \
        + [(LON[1] - (LON[1] - LON[0]) * k / 20, LAT[1]) for k in range(20)] + [(LON[0], LAT[1] - (LAT[1] - LAT[0]) * k / 20) for k in range(20)]
    whole = shapes(shapely.Polygon(ring))
    g, f = read('water', ['class'])
    flat = np.isin(shapely.get_type_id(g), [3, 6])
    wet = [s for s, c in zip(g[flat], np.array(f['class'], object)[flat]) if c in BIG_WATER or (c in ('water', 'lake', 'reservoir', 'basin') and s.area > 4e4)]
    water = shapely.union_all(shapely.make_valid(shapely.simplify(np.array(wet), 4)), grid_size=0.1)
    land = whole.difference(water, grid_size=0.1).difference(island.buffer(2), grid_size=0.1)
    # Where two maps of the water disagree there are threads of land; an opening takes them.
    land = solid(land.intersection(land.buffer(-9, join_style='mitre').buffer(9, join_style='mitre'), grid_size=0.1))
    parts = [shapely.Polygon(p.exterior, [r for r in p.interiors if shapely.Polygon(r).area > 2e4]) for p in areas(shapely.simplify(land, 9)) if p.area > 4000]
    return shapely.MultiPolygon(parts), island


def shelves(land):
    """New Jersey's ground behind the cliff, one outline over the next."""
    # The land that holds Hoboken and Fort Lee.
    nj = shapely.union_all([p for p in areas(land) if any(p.distance(shapely.Point(*placed(lon, lat))) < 300 for lon, lat in [(-74.032, 40.745), (-73.975, 40.855), (-74.045, 40.716)])])
    ax, az, bx, bz = nj.bounds
    cell = 20
    high = nd.gaussian_filter(elevation((ax, az, bx, bz), cell), 1.5)
    out, under = [], nj
    for over, drawn in SHELVES:
        m = nd.binary_opening(high > over, np.ones((3, 3)))
        got = [shapely.geometry.shape(q) for q, one in features.shapes(m.astype(np.uint8), m, transform=(cell, 0, ax, 0, cell, az)) if one]
        up = solid(shapely.make_valid(shapely.simplify(shapely.union_all(got), 22)).intersection(under, grid_size=0.1))
        up = shapely.MultiPolygon([p for p in areas(up) if p.area > 3e4])
        if up.is_empty: break
        out.append((drawn, up))
        under = up
    return out


def cells(region):
    """A region cut along the island's tiles."""
    ax, az, bx, bz = region.bounds
    shapely.prepare(region)
    for j in range(int((az - Z0) // TILE), int((bz - Z0) // TILE) + 1):
        for i in range(int((ax - X0) // TILE), int((bx - X0) // TILE) + 1):
            c = shapely.box(X0 + i * TILE, Z0 + j * TILE, X0 + (i + 1) * TILE, Z0 + (j + 1) * TILE)
            if not region.intersects(c): continue
            yield from areas(c if region.contains(c) else solid(shapely.intersection(region, c, grid_size=0.05)))


def greens(land):
    g, f = read('land_use', ['class'])
    keep = np.isin(shapely.get_type_id(g), [3, 6]) & np.isin(np.array(f['class'], object), list(GREEN))
    t = pq.read_table(f'{DATA}/raw/land.parquet', columns=['class', 'geometry'])
    w = shapely.from_wkb(t['geometry'].to_numpy(zero_copy_only=False))
    wood = shapes(w[np.isin(np.array(t['class'].to_pylist(), object), ['wood', 'forest', 'grassland', 'scrub'])])
    wood = wood[np.isin(shapely.get_type_id(wood), [3, 6])]
    all_ = shapely.union_all(shapely.make_valid(shapely.simplify(np.concatenate([g[keep], wood]), 5)), grid_size=0.1)
    return solid(shapely.MultiPolygon([p for p in areas(all_) if p.area > 2500]).intersection(land, grid_size=0.1))


def boxes(island, level):
    """Every house as its smallest turned rectangle: x, z, width, depth, turn, base, height, kind, how far from the island."""
    g, f = read('building', ['height', 'num_floors', 'class', 'subtype'])
    g = shapely.make_valid(g)
    area, c = shapely.area(g), shapely.centroid(g)
    high = np.array([h if h else (n * 3.3 if n else 7.5) for h, n in zip(f['height'], f['num_floors'])], float)
    own = shapely.union_all(shapely.simplify(island, 12))
    shapely.prepare(own)
    away = shapely.distance(c, own)
    keep = (away > 25) & (area >= 30) & (high > 2.2) & ((away < NEAR) | ((away < FAR) & (high > TALL)))
    idx = np.flatnonzero(keep)
    print(len(g), 'houses,', len(idx), 'in reach', flush=True)
    rects = [np.array(shapely.minimum_rotated_rectangle(g[k]).exterior.coords)[:4] for k in idx]
    use = [f['class'][k] or f['subtype'][k] or '' for k in idx]

    def box_of(p):
        a, b = p[1] - p[0], p[2] - p[1]
        w, d = math.hypot(*a), math.hypot(*b)
        if w < d: a, w, d = b, d, w
        return w, d, math.degrees(math.atan2(a[1], a[0])) % 180

    made = [box_of(p) for p in rects]
    # Row houses of one block become one longer box. The farther off, the more is joined.
    gone, out = np.zeros(len(idx), bool), []
    small = np.array([high[k] < 24 and area[k] < 600 for k in idx])
    tree = shapely.STRtree(g[idx])
    for n, k in enumerate(idx):
        if gone[n]: continue
        gone[n] = True
        pts, filled, (w, d, turn) = rects[n], area[k], made[n]
        tall, weight = high[k] * area[k], area[k]
        far = away[k]
        gap, slack, waste = (2.5, 2.0, 1.3) if far < 900 else (5, 3.0, 1.55) if far < 2000 else (8, 4.0, 1.8)
        if small[n]:
            queue = [n]
            while queue:
                at = queue.pop()
                for m in tree.query(g[idx[at]], predicate='dwithin', distance=gap):
                    o = idx[m]
                    if gone[m] or not small[m] or abs(high[o] - tall / weight) > slack: continue
                    both = np.concatenate([pts, rects[m]])
                    r = np.array(shapely.minimum_rotated_rectangle(shapely.MultiPoint(both)).exterior.coords)[:4]
                    nw, nd_, nt = box_of(r)
                    if nw > 90 or nw * nd_ > waste * (filled + area[o]): continue
                    gone[m] = True
                    pts, filled, w, d, turn = r, filled + area[o], nw, nd_, nt
                    tall, weight = tall + high[o] * area[o], weight + area[o]
                    queue.append(m)
        h = tall / weight
        x, z = pts.mean(0)
        # 0 row houses of brick, 1 flats of brick, 2 warehouse, 3 slab of a housing project, 4 tower, 5 wooden house, 6 church and hall.
        what = use[n]
        if h > 55: kind = 4
        elif what in ('industrial', 'warehouse', 'hangar', 'transportation') or (filled > 1400 and h < 22): kind = 2
        elif what in ('church', 'religious', 'cathedral', 'synagogue', 'school', 'civic', 'education'): kind = 6
        elif 30 < h and 400 < filled and what in ('', 'apartments', 'residential') and w > 1.6 * d: kind = 3
        elif h < 10.5 and filled < 170 and what in ('', 'house', 'detached', 'residential', 'semidetached_house'): kind = 5
        elif h < 17 and d < 24: kind = 0
        else: kind = 1
        # Anything long is cut, so that its size fits in a byte.
        out.append((x, z, min(w, 250), min(d, 250), turn, level(x, z), h, kind, shapely.distance(shapely.Point(x, z), own)))
    return out


def streets(land):
    g, f = read('segment', ['class', 'subtype'])
    wide = {'motorway': 22, 'trunk': 20, 'primary': 15, 'secondary': 12}
    own = np.array([c in wide and s == 'road' for c, s in zip(f['class'], f['subtype'])])
    shapely.prepare(land)
    out = []
    for line, c in zip(g[own], np.array(f['class'], object)[own]):
        for part in shapely.get_parts(shapely.intersection(line, land)):
            if part.geom_type == 'LineString' and part.length > 25: out.append((wide[c], np.array(part.simplify(6).coords)))
    return out


def main():
    began = time.time()
    fetch()
    land, island = lands()
    print('land', len(areas(land)), 'parts,', shapely.get_num_coordinates(land), 'corners', round(time.time() - began), 's', flush=True)
    up = shelves(land)
    print('shelves', [(h, shapely.get_num_coordinates(s)) for h, s in up], flush=True)

    def level(x, z):
        p = shapely.Point(x, z)
        return max([h for h, s in up if s.contains(p)], default=0)

    for _, s in up: shapely.prepare(s)
    green = greens(land)
    pieces, walls = [], []
    # Each shelf is what lies on it and not on the next, so that no two flats lie on each other.
    flats = [(0, land), *up]
    for k, (h, region) in enumerate(flats):
        own = solid(region.difference(flats[k + 1][1], grid_size=0.05)) if k + 1 < len(flats) else region
        below = flats[k - 1][0] if k else -4
        for p in areas(region):
            p = orient(p, 1.0)
            # Outer rings run one way and holes the other, so the game knows which side of an edge drops.
            for r in [p.exterior, *p.interiors]: walls.append((below, h, np.array(r.coords)[:-1]))
        parks = solid(own.intersection(green, grid_size=0.05))
        for kind, part in ((0, solid(own.difference(green, grid_size=0.05))), (1, parks)):
            for c in cells(part):
                pieces += [(kind, h, q) for q, _ in convex(c)]
    print('pieces', len(pieces), 'walls', sum(len(w[2]) for w in walls), round(time.time() - began), 's', flush=True)
    # Crowns in the parks, the nearest to the island first.
    r = np.random.default_rng(7)
    own = shapely.union_all(shapely.simplify(island, 12))
    shapely.prepare(own)
    ax, az, bx, bz = green.bounds
    gx, gz = np.meshgrid(np.arange(ax, bx, 17.0), np.arange(az, bz, 17.0))
    gx, gz = gx.ravel() + r.uniform(-6, 6, gx.size), gz.ravel() + r.uniform(-6, 6, gz.size)
    shapely.prepare(green)
    inside = shapely.contains_xy(green, gx, gz)
    gx, gz = gx[inside], gz[inside]
    away = shapely.distance(shapely.points(gx, gz), own)
    # Open lawns here and there.
    kept = [i for i in np.argsort(away) if away[i] < 3500 and math.sin(gx[i] / 61) + math.sin(gz[i] / 47) + math.sin((gx[i] + gz[i]) / 103) > -0.7][:8000]
    trees = [(gx[i], gz[i], float(r.uniform(8, 15)), level(gx[i], gz[i])) for i in kept]
    houses = boxes(island, level)
    # The nearest first, and inside a band in rows, so that each is a short step from the one before.
    band = lambda q: next((k for k, b in enumerate(BANDS) if q[8] < b), len(BANDS))
    houses.sort(key=lambda q: (band(q), int(q[0] // 300), q[1] if int(q[0] // 300) % 2 else -q[1]))
    lines = streets(land)
    flat = lambda a: np.round(np.asarray(a), 2).ravel().tolist()
    json.dump({'pieces': [(k, h, q) for k, h, q in pieces], 'walls': [(a, b, flat(c)) for a, b, c in walls], 'streets': [(w, flat(c)) for w, c in lines],
               'trees': [[round(float(v), 1) for v in t] for t in trees], 'boxes': [[round(float(v), 2) for v in q[:8]] for q in houses]},
              open(f'{DATA}/shores.json', 'w'), separators=(',', ':'))
    print(len(houses), 'boxes', [sum(band(q) == k for q in houses) for k in range(4)], 'by kind', np.bincount([q[7] for q in houses]).tolist(), len(trees), 'trees', len(lines), 'streets', round(time.time() - began), 's')


if __name__ == '__main__':
    main()
