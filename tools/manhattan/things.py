"""
Everything small that stands on Manhattan's sidewalks and in its parks: what it is, where, which way its front looks and, for trees, how big.

    python3 tools/manhattan/things.py [x0 z0 x1 z1]

The city's own counts come first (trees, bus shelters, LinkNYC, parking meters), then what OpenStreetMap has. Lamps, hydrants and the posts of traffic
lights are hardly mapped, so where the map is silent they are placed the way New York places them, and counted apart.

A thing at turn 0 looks at +z and at 90 at +x. The traffic light's model is the exception: its arm reaches to its own +x, so its turn is the one that
puts the arm over the road, as in `SIGNALS` of src/content/district.ts.
"""
import collections, json, sys, time, zlib
import numpy as np, shapely
import pyarrow.parquet as pq
from rasterio import features
from scipy.spatial import cKDTree
from frame import CELL, DATA, HIGH, WIDE, X0, Z0, placed, shapes, tile

# Which way the front looks at a curb. Everything not listed turns its back to the road.
TOWARD = {'lamp', 'signal', 'parkmeter', 'busstop', 'shelter'}  # they serve the road
ALONG = {'link', 'bicycle'}  # a kiosk's screens and a racked bike follow the street
ROAD, HOUSE = 1, 2
# Rule-placed things give way to anything real.
RULED = {'lamp_rule', 'hydrant_rule'}


def load(name):
    with open(f'{DATA}/nyc/{name}.json') as f: return json.load(f)


def heading(v):
    """Degrees of a way over the ground: 0 is +z, 90 is +x."""
    return float(np.degrees(np.arctan2(v[0], v[1])))


def chance(x, z):
    """A number from 0 to 1 that a place always gets again."""
    return zlib.crc32(f'{x:.1f} {z:.1f}'.encode()) / 2**32


def geometries(rows):
    """GeoJSON of the city's files as shapes in the game's meters."""
    g = shapely.from_geojson([json.dumps(r['geometry']) for r in rows if r.get('geometry')], on_invalid='ignore')
    return shapes(g[~shapely.is_missing(g)])


class Ground:
    """Road and houses as cells of half a meter, and the curb as short straight pieces with the side that is not road."""

    def __init__(self, box):
        self.x0, self.z0, x1, z1 = box
        w, h = int((x1 - self.x0) / CELL), int((z1 - self.z0) / CELL)
        self.cells = np.zeros((h, w), np.uint8)
        here = shapely.box(*box)
        for name, value, file in (('road', ROAD, 'roadbed'), ('house', HOUSE, 'building')):
            g = geometries(load(file))
            g = g[shapely.intersects(g, here)]
            if len(g):
                features.rasterize(((q, value) for q in g), out=self.cells, transform=(CELL, 0, self.x0, 0, CELL, self.z0))
        lines = geometries(load('curb'))
        lines = shapely.get_parts(shapely.simplify(lines[shapely.intersects(lines, here)], 0.25))
        p, which = shapely.get_coordinates(lines, return_index=True)
        same = which[1:] == which[:-1]
        self.a, self.b = p[:-1][same], p[1:][same]
        self.tree = shapely.STRtree(shapely.linestrings(np.stack([self.a, self.b], axis=1)))

    def at(self, p):
        p = np.asarray(p, float)
        i = ((p[..., 0] - self.x0) / CELL).astype(int); j = ((p[..., 1] - self.z0) / CELL).astype(int)
        ok = (i >= 0) & (j >= 0) & (i < self.cells.shape[1]) & (j < self.cells.shape[0])
        out = np.zeros(i.shape, np.uint8)
        out[ok] = self.cells[j[ok], i[ok]]
        return out

    def curbs(self, p):
        """For every point the nearest place on a curb, the way from the road over it, and how far it is."""
        k = self.tree.query_nearest(shapely.points(p), all_matches=False)[1]
        a, d = self.a[k], self.b[k] - self.a[k]
        long = np.maximum((d * d).sum(1), 1e-9)
        t = np.clip(((p - a) * d).sum(1) / long, 0, 1)
        q = a + d * t[:, None]
        n = np.column_stack([-d[:, 1], d[:, 0]]) / np.sqrt(long)[:, None]
        # Look to both sides, farther each time, until one is road and the other is not.
        side = np.zeros(len(p))
        for reach in (0.8, 1.6, 3.0):
            one, other = self.at(q + n * reach) == ROAD, self.at(q - n * reach) == ROAD
            side[(side == 0) & other & ~one] = 1
            side[(side == 0) & one & ~other] = -1
        # A curb with road on neither or both sides: take the side the thing is on.
        lost = side == 0
        side[lost] = np.where(((p - q) * n).sum(1)[lost] >= 0, 1, -1)
        return q, n * side[:, None], np.hypot(*(p - q).T)

    def behind(self, q, away, k):
        """0.5 to 0.9 m behind the curb, closer to it where a house leaves no room. None when even that is taken."""
        for d in (0.5 + 0.4 * k, 0.5, 0.35):
            p = q + away * d
            if not self.at(p) & (ROAD | HOUSE): return p
        return None


def thing(kind, x, z, **more):
    return {'kind': kind, 'x': float(x), 'z': float(z), 'size': 1.0, **more}


def thickness(inches):
    return float(np.interp(inches, [1, 3, 12, 30, 45], [0.45, 0.55, 1.0, 1.6, 1.9]))


def points(rows, lat, lon):
    if not rows: return np.zeros((0, 2))
    return np.column_stack(placed(np.array([float(r[lon]) for r in rows]), np.array([float(r[lat]) for r in rows])))


def counted():
    """The city's own lists."""
    out = []
    trees = [r for r in load('trees') if r.get('status') == 'Alive' and r.get('latitude')]
    for r, (x, z) in zip(trees, points(trees, 'latitude', 'longitude')):
        out.append(thing('tree', x, z, size=thickness(float(r.get('tree_dbh') or 12) or 12), census=True))
    for name, kind, lat, lon in (('shelters', 'shelter', 'latitude', 'longitude'), ('links', 'link', 'latitude', 'longitude'), ('meters', 'parkmeter', 'lat', 'long')):
        rows = [r for r in load(name) if r.get(lat)]
        out += [thing(kind, x, z) for x, z in points(rows, lat, lon)]
    return out


NAMES = {'street_lamp': 'lamp', 'fire_hydrant': 'hydrant', 'traffic_signals': 'signal', 'bench': 'bench', 'waste_basket': 'bin', 'post_box': 'postbox',
         'bicycle_parking': 'bicycle', 'bicycle_rental': 'citibike', 'bollard': 'bollard', 'subway_station': 'subway', 'bus_stop': 'busstop',
         'fountain': 'fountain', 'artwork': 'statue', 'information': 'infoboard', 'vending_machine': 'vending', 'charging_station': 'charger'}


def kind_of(cls, tags):
    """OpenStreetMap's class and tags to the name of a thing, or None for what does not stand outdoors."""
    kind = NAMES.get(cls)
    if cls != 'subway_station':  # stations are mapped deep under the street
        if tags.get('indoor') == 'yes' or tags.get('location') in ('indoor', 'underground') or tags.get('level', '0') != '0': return None
    if cls == 'artwork' and tags.get('artwork_type') in ('mural', 'street_art', 'mosaic', 'relief', 'graffiti'): return None
    if cls == 'information':
        if tags.get('amenity') == 'telephone': return 'booth'
        if tags.get('information') not in ('map', 'board'): return None  # terminals are the LinkNYC kiosks we have already
    if cls == 'vending_machine':
        return {'parking_tickets': 'parkmeter', 'newspapers': 'newsboxes', 'public_transport_tickets': None, 'excrement_bags': None}.get(tags.get('vending'), 'vending')
    return kind


def mapped():
    """OpenStreetMap's points, shapes and trees."""
    t = pq.read_table(f'{DATA}/raw/infrastructure.parquet', columns=['class', 'geometry', 'source_tags'])
    keep = np.isin(t['class'].to_numpy(zero_copy_only=False), list(NAMES))
    t = t.filter(keep)
    c = shapely.centroid(shapely.from_wkb(t['geometry'].to_numpy(zero_copy_only=False)))
    x, z = placed(shapely.get_x(c), shapely.get_y(c))
    out = []
    for cls, tags, a, b in zip(t['class'].to_pylist(), t['source_tags'].to_pylist(), x, z):
        tags = dict(tags or [])
        kind = kind_of(cls, tags)
        if kind: out.append(thing(kind, a, b))
    land = pq.read_table(f'{DATA}/raw/land.parquet', columns=['class', 'geometry'])
    land = land.filter(np.isin(land['class'].to_numpy(zero_copy_only=False), ['tree', 'tree_row']))
    for g in shapes(shapely.from_wkb(land['geometry'].to_numpy(zero_copy_only=False))):
        if g.geom_type == 'Point': out.append(thing('osmtree', g.x, g.y))
        elif g.geom_type == 'LineString':
            for s in np.arange(0, g.length, 8.0):
                p = g.interpolate(s); out.append(thing('osmtree', p.x, p.y))
    return out


def island():
    """The borough's outline: the city's files reach over both rivers."""
    t = pq.read_table(f'{DATA}/raw/division_area.parquet', columns=['names', 'geometry'])
    mine = [g for n, g in zip(t['names'].to_pylist(), t['geometry'].to_pylist()) if n and n.get('primary') == 'Manhattan']
    g = shapes(shapely.from_wkb(mine[0])).buffer(40)
    shapely.prepare(g)
    return g


def trees_once(things):
    """A tree of OpenStreetMap within 4 m of a census tree is the same tree. The others are park trees if a park holds them."""
    census = cKDTree([(t['x'], t['z']) for t in things if t.get('census')] or [(1e9, 1e9)])
    others = [t for t in things if t['kind'] == 'osmtree']
    if not others: return things
    p = np.array([(t['x'], t['z']) for t in others])
    far = census.query(p)[0] > 4
    parks = geometries(load('parks'))
    inside = np.zeros(len(p), bool)
    inside[shapely.STRtree(parks).query(shapely.points(p), predicate='within')[0]] = True
    for t, f, i in zip(others, far, inside): t['kind'] = ('parktree' if i else 'tree') if f else None
    return [t for t in things if t['kind']]


def settle(things, ground):
    """Turns everything to its curb, and takes what stands on the road or in a house to the sidewalk."""
    p = np.array([(t['x'], t['z']) for t in things])
    q, away, far = ground.curbs(p)
    on = ground.at(p)
    out, tally = [], collections.Counter()
    for t, here, q_, n, d, bits in zip(things, p, q, away, far, on):
        t['away'] = n
        # Closer than this behind the curb, or barely over it, counts as on the road.
        edge = d < 0.3 and t['kind'] != 'parktree'
        if bits & (ROAD | HOUSE) or edge:
            # A tree or a bench deep inside a house is in somebody's yard or lobby.
            limit = 10 if t['kind'] in ('parktree', 'bench', 'bicycle', 'vending', 'statue', 'fountain') else 30
            new = ground.behind(q_, n, chance(*here)) if d < limit else None
            if new is None:
                tally['dropped'] += 1
                continue
            if bits & (ROAD | HOUSE): tally['moved'] += 1
            t['x'], t['z'] = new
        face(t, t['away'])
        out.append(t)
    return out, tally


def face(t, away):
    k = t['kind']
    way = -away if k in TOWARD else np.array([-away[1], away[0]]) if k in ALONG else away
    t['turn'] = heading(way) - (90 if k == 'signal' else 0)


def streets():
    """The city's centerlines that carry traffic past sidewalks: (points, width between curbs in meters)."""
    out = []
    for r in load('centerline'):
        if r['properties'].get('rw_type') not in ('1', '3', '10') or not r.get('geometry'): continue
        wide = float(r['properties'].get('streetwidth') or 34) * 0.3048
        for part in r['geometry']['coordinates']:
            c = np.array(part)
            out.append((np.column_stack(placed(c[:, 0], c[:, 1])), wide, r['properties']['rw_type']))
    return out


def walked(line, ground, wide):
    """Along a street every meter: where the curb is on each side, or nothing where a crossing street opens."""
    d = np.diff(line, axis=0); l = np.hypot(*d.T)
    ends = np.concatenate([[0], np.cumsum(l)])
    if ends[-1] < 10: return None
    s = np.arange(0.5, ends[-1], 1.0)
    at = np.column_stack([np.interp(s, ends, line[:, 0]), np.interp(s, ends, line[:, 1])])
    k = np.clip(np.searchsorted(ends, s) - 1, 0, len(l) - 1)
    u = d[k] / np.maximum(l[k], 1e-6)[:, None]
    n = np.column_stack([-u[:, 1], u[:, 0]])
    reach = np.arange(0, wide / 2 + 7, CELL)
    sides = []
    for sign in (1, -1):
        probe = at[:, None, :] + n[:, None, :] * sign * reach[None, :, None]
        off = ground.at(probe) != ROAD
        # The first cell that is not road, provided the middle of the street is.
        first = off.argmax(1)
        ok = off.any(1) & (first > 2)
        sides.append((ok, at + n * sign * (reach[first] + 0.6)[:, None], -n * sign, reach[first]))
    return sides


def runs(ok):
    """Stretches of curb without a break, at least 8 m long."""
    edges = np.flatnonzero(np.diff(np.concatenate([[0], ok.astype(int), [0]])))
    return [(a, b - 1) for a, b in zip(edges[::2], edges[1::2]) if b - a >= 8]


def lamps_and_hydrants(ground, here):
    """Cobra heads every 30 to 38 m, at both ends of each block, staggered on wide streets. A hydrant about every 75 m on one side."""
    lamps, pumps = [], []
    for line, wide, sort in streets():
        if sort != '1' or not shapely.intersects(here, shapely.linestrings(line)): continue
        sides = walked(line, ground, wide)
        if not sides: continue
        (ok_a, _, _, da), (ok_b, _, _, db) = sides
        both = ok_a & ok_b
        between = float(np.median((da + db)[both])) if both.any() else wide
        # The side that looks more to +x or +z takes the lamps of a narrow street, so a street's blocks agree.
        if sides[0][2].sum(1).mean() > 0: sides = sides[::-1]
        for which, (ok, curb, back, _) in enumerate(sides):
            for a, b in runs(ok):
                def put(kind, into, i):
                    i = int(round(i))
                    if not ok[i] or ground.at(curb[i]) & (ROAD | HOUSE): return
                    into.append(thing(kind, *curb[i], away=-back[i], along=np.array([back[i][1], -back[i][0]])))
                long = b - a - 6
                if which == 0 or between > 14:
                    if long < 12: where = [(a + b) / 2]
                    else: where = np.linspace(a + 3, b - 3, max(1, round(long / 34)) + 1)
                    if which == 1: where = (where[1:] + where[:-1]) / 2 if len(where) > 1 else where
                    for i in where: put('lamp_rule', lamps, i)
                if which == 1:
                    for i in np.arange(a + min(14, (b - a) / 2), b - 2, 75): put('hydrant_rule', pumps, i)
    return lamps, pumps


def apart(new, old, gap):
    """Of the new ones, those with nothing of the same sort within the gap, among the old or the new already taken."""
    grid = collections.defaultdict(list)
    for t in old: grid[int(t['x'] // gap), int(t['z'] // gap)].append((t['x'], t['z']))
    out = []
    for t in new:
        i, j = int(t['x'] // gap), int(t['z'] // gap)
        if any((x - t['x'])**2 + (z - t['z'])**2 < gap * gap for a in (-1, 0, 1) for b in (-1, 0, 1) for x, z in grid.get((i + a, j + b), ())): continue
        grid[i, j].append((t['x'], t['z'])); out.append(t)
    return out


def signals(marks, ground):
    """One post at each corner of a crossing that OpenStreetMap gives lights. Its marks come several to a crossing, so they are gathered first."""
    if not len(marks): return []
    crossings = []
    near = cKDTree(marks); taken = np.zeros(len(marks), bool)
    for i in np.argsort(-np.array([len(v) for v in near.query_ball_point(marks, 25)])):
        if taken[i]: continue
        mine = [k for k in near.query_ball_point(marks[i], 25) if not taken[k]]
        taken[mine] = True
        crossings.append(marks[mine].mean(0))
    lines = [l for l, _, _ in streets()]
    ends = np.array([p for l in lines for p in (l[0], l[-1])])
    at_end = cKDTree(ends)
    out = []
    for c in crossings:
        # Ends of segments near by. Where three or more meet within a meter is a node of the street grid.
        close = at_end.query_ball_point(c, 30)
        nodes = [k for k in close if len(at_end.query_ball_point(ends[k], 1.0)) >= 3]
        posts = []
        if nodes:
            middle = ends[nodes].mean(0)
            spread = float(np.hypot(*(ends[nodes] - middle).T).max())
            arms = []
            for k in nodes:
                line = lines[k // 2] if k % 2 == 0 else lines[k // 2][::-1]
                other = line[-1]
                if np.hypot(*(other - middle)) <= spread + 8: continue  # a piece inside the crossing itself
                reach = shapely.linestrings(line).interpolate(15)
                h = heading(np.array([reach.x, reach.y]) - ends[k])
                if all(abs((h - o + 180) % 360 - 180) > 30 for o in arms): arms.append(h % 360)
            arms.sort()
            if len(arms) >= 3:
                for i, a in enumerate(arms):
                    b = arms[(i + 1) % len(arms)]
                    gap = (b - a) % 360
                    if gap < 30 or gap > 200: continue
                    d, u = np.radians(a + gap / 2), np.radians(b)
                    d, u = np.array([np.sin(d), np.cos(d)]), np.array([np.sin(u), np.cos(u)])
                    v = (d @ u) * u - d
                    if np.linalg.norm(v) < 0.2: v = np.array([-d[0], -d[1]])
                    post = corner(ground, middle, d, spread + 28)
                    if post is not None: posts.append((post, v / np.linalg.norm(v)))
        if not posts:
            # Lights between two corners: a post on either curb.
            q, away, far = ground.curbs(c[None])
            if far[0] < 20:
                posts = [(q[0] + away[0] * 0.6, -away[0])]
                over = corner(ground, q[0], -away[0], 30)
                if over is not None and np.hypot(*(over - q[0])) > 5: posts.append((over, away[0]))
        for p, arm in posts:
            if not ground.at(p) & (ROAD | HOUSE):
                out.append(thing('signal', *p, turn=heading(arm) - 90))
    return out


def corner(ground, middle, d, far):
    """Walks out from the middle of a crossing until the road ends for the last time before a house."""
    t = np.arange(0, far, CELL / 2)
    bits = ground.at(middle + d * t[:, None])
    stop = np.flatnonzero(bits == HOUSE)
    if len(stop): bits = bits[:stop[0]]
    road = bits & ROAD > 0
    leaves = np.flatnonzero(road[:-1] & ~road[1:])
    if not len(leaves): return None
    # In a park there is no house to stop at: take the first way out that stays out.
    if not len(stop):
        stays = [i for i in leaves if not road[i + 1:i + 17].any()]
        leaves = stays[:1] or leaves
    return middle + d * (t[leaves[-1]] + 0.7)


def spaced(things, ground):
    """Nothing within 1 m of another: the rarer kind stays. What was placed by rule comes last and moves along the curb before it gives up."""
    many = collections.Counter(t['kind'] for t in things)
    things = sorted(things, key=lambda t: (t['kind'] in RULED, many[t['kind']], not t.get('census'), t['x'], t['z']))
    grid = collections.defaultdict(list)

    def free(x, z):
        return not any((a - x)**2 + (b - z)**2 < 1.0 for i in (-1, 0, 1) for j in (-1, 0, 1) for a, b in grid.get((int(x // 1) + i, int(z // 1) + j), ()))

    out = []
    for t in things:
        for step in ((0, 1.5, -1.5, 3, -3) if t['kind'] in RULED else (0,)):
            x, z = (round(float(v), 2) for v in (np.array([t['x'], t['z']]) + t.get('along', 0) * step))
            if free(x, z) and (not step or not ground.at((x, z)) & (ROAD | HOUSE)):
                grid[int(x // 1), int(z // 1)].append((x, z))
                out.append({**t, 'x': x, 'z': z})
                break
    return out


def check_picture(things, ground, box, path):
    """400 m with curbs, road, houses and every thing with a stroke where its front looks."""
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    x0, z0 = (box[0] + box[2]) / 2 - 100, (box[1] + box[3]) / 2 - 100
    fig, axes = plt.subplots(1, 2, figsize=(24, 12))
    colors = {'lamp': 'orange', 'signal': 'red', 'hydrant': 'magenta', 'tree': 'green', 'parktree': 'darkgreen', 'shelter': 'blue', 'link': 'cyan', 'parkmeter': 'brown', 'bicycle': 'purple', 'bench': 'olive'}
    for ax, size in zip(axes, (400, 100)):
        x, z = (x0 - 100, z0 - 100) if size == 400 else (x0 + 40, z0 + 40)
        gx, gz = np.meshgrid(np.arange(x, x + size, 0.5) + 0.25, np.arange(z, z + size, 0.5) + 0.25)
        bits = ground.at(np.stack([gx, gz], -1))
        img = np.full((*bits.shape, 3), 1.0); img[bits & ROAD > 0] = 0.82; img[bits & HOUSE > 0] = (0.93, 0.85, 0.72)
        ax.imshow(img, extent=(x, x + size, z + size, z), interpolation='nearest')
        here = ground.tree.query(shapely.box(x, z, x + size, z + size))
        from matplotlib.collections import LineCollection
        ax.add_collection(LineCollection(np.stack([ground.a[here], ground.b[here]], 1), colors='black', linewidths=0.5))
        for t in things:
            if not (x < t['x'] < x + size and z < t['z'] < z + size): continue
            c = colors.get(t['kind'], 'black')
            a = np.radians(t['turn'] + (90 if t['kind'] == 'signal' else 0))
            long = 4 if t['kind'] in ('signal', 'lamp') else 2
            ax.plot(t['x'], t['z'], '.', color=c, ms=4 if size == 400 else 9)
            ax.plot([t['x'], t['x'] + np.sin(a) * long], [t['z'], t['z'] + np.cos(a) * long], color=c, lw=0.8)
        ax.set_xlim(x, x + size); ax.set_ylim(z + size, z)
    for k, c in colors.items(): axes[0].plot([], [], 'o', color=c, label=k)
    axes[0].plot([], [], 'ko', label='other'); axes[0].legend(loc='upper right')
    fig.tight_layout(); fig.savefig(path, dpi=110)


def main():
    began = time.time()
    whole = (X0, Z0, X0 + WIDE * CELL, Z0 + HIGH * CELL)
    box = tuple(map(float, sys.argv[1:5])) if len(sys.argv) >= 5 else whole
    # Things near the edge of a box need the ground and streets a little beyond it.
    wider = (max(whole[0], box[0] - 150), max(whole[1], box[1] - 150), min(whole[2], box[2] + 150), min(whole[3], box[3] + 150))
    here, borough = shapely.box(*wider), island()

    def inside(things):
        if not things: return []
        x, z = np.array([t['x'] for t in things]), np.array([t['z'] for t in things])
        ok = (x > wider[0]) & (x < wider[2]) & (z > wider[1]) & (z < wider[3]) & shapely.contains_xy(borough, x, z)
        return [t for t, o in zip(things, ok) if o]

    ground = Ground(wider)
    print('ground', round(time.time() - began), 's', flush=True)
    found = trees_once(inside(counted() + mapped()))
    marks = np.array([(t['x'], t['z']) for t in found if t['kind'] == 'signal']).reshape(-1, 2)
    found = [t for t in found if t['kind'] != 'signal']
    things, tally = settle(found, ground)
    print('real', len(things), dict(tally), round(time.time() - began), 's', flush=True)

    things += inside(signals(marks, ground))
    lamps, pumps = lamps_and_hydrants(ground, here.intersection(borough))
    for rule, real, made, gap in (('lamp_rule', 'lamp', lamps, 18), ('hydrant_rule', 'hydrant', pumps, 60)):
        made = apart(inside(made), [t for t in things if t['kind'] == real], gap)
        for t in made:
            t['kind'] = real; face(t, t['away']); t['kind'] = rule
        things += made
    things = spaced(things, ground)

    things = [t for t in things if box[0] <= t['x'] < box[2] and box[1] <= t['z'] < box[3]]
    counts, tiles = collections.Counter(), collections.defaultdict(list)
    for t in things:
        kind = t['kind'].removesuffix('_rule')
        counts[kind] += 1
        if t['kind'] in RULED: counts[f'{kind} (placed by rule)'] += 1
        t['kind'] = kind
        t['turn'] = int(round(t['turn'])) % 360
        t['size'] = round(t['size'], 2)
        tiles['%d,%d' % tile(t['x'], t['z'])].append([kind, t['x'], t['z'], t['turn'], t['size']])
    with open(f'{DATA}/things.json', 'w') as f:
        json.dump({'tiles': tiles, 'kinds': dict(sorted(counts.items()))}, f, separators=(',', ':'))
    print(json.dumps(dict(sorted(counts.items()))))
    print('signal marks', len(marks), dict(tally), 'tiles', len(tiles), 'things', len(things))

    # The picture is of the box's middle, or of Midtown when everything was made.
    check_picture(things, ground, box if box != whole else (-200, -200, 200, 200), f'{DATA}/things-check.png')
    print('done', round(time.time() - began), 's')


if __name__ == '__main__':
    main()
