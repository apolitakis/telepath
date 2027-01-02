"""
The trees that the city's count leaves out: parks, squares, cemeteries, riverbanks, school yards and back yards, from the laser scan of 2017.

    python3 tools/manhattan/trees.py

A tree is a top in the canopy: 3 to 40 m over the ground, leafy (returns with more than one echo around it), not on a house, not in a road or the
water. Tops are taken from the tallest down, and each one keeps others out as far as its own crown reaches. Street trees of things.json count
first, so that their crowns don't grow second trunks. The same scan gives the street trees their real heights. Writes ~/ny/trees.json:
`tiles` holds per tile [x, z, height, crown width, kind] (0 oak or plane, 1 elm, 2 small), `street` the height of every street tree it could read,
and ~/ny/trees-check.png a corner of Central Park next to the scan.
"""
import collections, json, math, time
import numpy as np, shapely
from rasterio import features
from scipy import ndimage
from scipy.spatial import cKDTree
from frame import CELL, DATA, HIGH, WIDE, X0, Z0, meters, scan, shapes, tile
from things import geometries, island, load

LOW, TALL = 3.0, 40.0
# A top keeps others out this far, in meters: crowns are about 0.35 to 0.5 of the height wide. Set so that Central Park comes to about 18,000 trees.
REACH, LEAST = 0.212, 0.85
STRIP, MARGIN = 2000, 60
# The Mall in Central Park, whose elms arch over the walk.
MALL = (-330, -3100, -130, -2550)


def rounded(h):
    return REACH * h + LEAST


class Masks:
    def __init__(self):
        with open(f'{DATA}/houses.json') as f:
            houses = json.load(f)
        self.houses = np.array([shapely.Polygon(np.reshape(t['r'][0], (-1, 2))) for h in houses for t in h['tiers'] if len(t['r'][0]) >= 6])
        self.roads = geometries(load('roadbed'))
        water = geometries(load('hydro'))
        self.water = water[shapely.is_valid(water)]
        self.borough = island()
        self.parks = geometries(load('parks'))
        self.trees = {n: shapely.STRtree(v) for n, v in (('houses', self.houses), ('roads', self.roads), ('water', self.water), ('parks', self.parks))}

    def strip(self, r0, rows):
        box = shapely.box(X0, Z0 + r0 * CELL, X0 + WIDE * CELL, Z0 + (r0 + rows) * CELL)
        move = (CELL, 0, X0, 0, CELL, Z0 + r0 * CELL)
        out = {}
        for name in ('houses', 'roads', 'water', 'parks'):
            hit = self.trees[name].query(box, predicate='intersects')
            g = getattr(self, name)[hit]
            m = np.zeros((rows, WIDE), np.uint8)
            if len(g):
                features.rasterize(((q, 1) for q in g), out=m, transform=move)
            out[name] = m.astype(bool)
        m = np.zeros((rows, WIDE), np.uint8)
        inside = shapely.intersection(self.borough, box)
        if not inside.is_empty:
            features.rasterize([(inside, 1)], out=m, transform=move)
        # A meter and a half around every house: gutters and walls give two echoes too.
        houses = out.pop('houses')
        out['no'] = ndimage.binary_dilation(houses, iterations=3) | out.pop('water') | (m == 0)
        # Outside the parks a trunk stands 3 m from any wall: closer is a setback's edge or something on a roof that no outline has.
        out['walls'] = ndimage.binary_dilation(houses, iterations=6) & ~out.pop('parks')
        return out


def ground_of(g):
    """The ground under the crowns, where few beams got through: the lowest in every 5 m, and the nearest of those where there is none."""
    k = 10
    h, w = g.shape[0] // k * k, g.shape[1] // k * k
    low = np.where(np.isnan(g[:h, :w]), np.inf, g[:h, :w]).reshape(h // k, k, w // k, k).min((1, 3))
    gone = ~np.isfinite(low)
    if gone.all():
        return np.zeros(g.shape, np.float32)
    i = ndimage.distance_transform_edt(gone, return_distances=False, return_indices=True)
    low = ndimage.median_filter(low[tuple(i)], 3)
    big = ndimage.zoom(low, k, order=1)
    return np.pad(big, ((0, g.shape[0] - big.shape[0]), (0, g.shape[1] - big.shape[1])), 'edge')


def canopy(r0, rows, masks):
    """Height over ground where it is leafy, else 0."""
    top, gr, leaf = scan('top'), scan('ground'), scan('leaf')
    s = slice(r0, r0 + rows)
    t, g = meters(top[s]), meters(gr[s])
    chm = np.nan_to_num(t - ground_of(g), nan=0.0)
    leafy = ndimage.uniform_filter((np.asarray(leaf[s]) > 0).astype(np.float32), 5) >= 0.5
    m = masks.strip(r0, rows)
    crown = leafy & (chm >= LOW) & (chm <= TALL) & ~m['no']
    # Walls and parapets that the outlines miss give two echoes too, but only in thin lines. A crown is solid: 2.5 m each way.
    disk = np.hypot(*np.mgrid[-2:3, -2:3]) <= 2.2
    chm[~ndimage.binary_opening(crown, disk)] = 0
    return chm, m['roads'] | m['walls']


def at(a, x, z, r0):
    i, j = ((x - X0) / CELL).astype(int), ((z - Z0) / CELL).astype(int) - r0
    ok = (i >= 0) & (j >= 0) & (i < a.shape[1]) & (j < a.shape[0])
    out = np.zeros(len(x), a.dtype)
    out[ok] = a[j[ok], i[ok]]
    return out


def main():
    began = time.time()
    masks = Masks()
    with open(f'{DATA}/things.json') as f:
        things = json.load(f)['tiles']
    street = np.array([(x, z) for t in things.values() for kind, x, z, _, _ in t if kind == 'tree']).reshape(-1, 2)
    street_h = np.zeros(len(street), np.float32)
    tops = []
    print('masks', round(time.time() - began), 's', flush=True)
    for r0 in range(0, HIGH, STRIP):
        a, b = max(0, r0 - MARGIN), min(HIGH, r0 + STRIP + MARGIN)
        chm, closed = canopy(a, b - a, masks)
        if not chm.any():
            continue
        # Street trees: the highest leaves within a meter and a half of the trunk.
        mine = (street[:, 1] >= Z0 + r0 * CELL) & (street[:, 1] < Z0 + (r0 + STRIP) * CELL)
        if mine.any():
            wide = ndimage.maximum_filter(chm, 7)
            street_h[mine] = at(wide, street[mine, 0], street[mine, 1], a)
        soft = ndimage.gaussian_filter(chm, 1.2)
        peak = (soft == ndimage.maximum_filter(soft, 5)) & (chm > 0) & ~closed
        j, i = np.nonzero(peak)
        keep = (j + a >= r0) & (j + a < r0 + STRIP)
        j, i = j[keep], i[keep]
        high = ndimage.maximum_filter(chm, 3)[j, i]
        tops.append(np.column_stack([X0 + (i + 0.5) * CELL, Z0 + (j + a + 0.5) * CELL, high, soft[j, i]]))
        print(f'strip {r0} {len(j)} tops, {round(time.time() - began)} s', flush=True)
    tops = np.concatenate(tops)
    # The tallest first, by the smoothed height, so that a stray twig doesn't win over a dome.
    tops = tops[np.lexsort((tops[:, 0], tops[:, 1], -tops[:, 3]))]
    near = cKDTree(tops[:, :2])
    free = np.ones(len(tops), bool)
    if len(street):
        # Nothing within 2 m of a street trunk, or inside a tall one's crown.
        for k, reach in enumerate(np.maximum(2.0, np.where(street_h >= LOW, rounded(street_h), 0))):
            hit = near.query_ball_point(street[k], reach)
            free[[n for n in hit if tops[n, 2] <= max(street_h[k] * 1.15, LOW + 1) or math.dist(tops[n, :2], street[k]) < 2]] = False
    chosen = []
    for n in range(len(tops)):
        if not free[n]:
            continue
        chosen.append(n)
        free[near.query_ball_point(tops[n, :2], rounded(tops[n, 2]))] = False
    xy, high = tops[chosen, :2], tops[chosen, 2]
    print(len(tops), 'tops,', len(chosen), 'trees,', round(time.time() - began), 's', flush=True)

    # Crown width: the canopy is shared out to the nearest trunk, and the share is taken as a circle.
    area = np.zeros(len(xy))
    trunks = cKDTree(xy)
    for r0 in range(0, HIGH, STRIP):
        here = (xy[:, 1] >= Z0 + r0 * CELL - 30) & (xy[:, 1] < Z0 + (r0 + STRIP) * CELL + 30)
        if not here.any():
            continue
        chm, _ = canopy(r0, min(STRIP, HIGH - r0), masks)
        j, i = np.nonzero(chm[::2, ::2])
        if not len(j):
            continue
        p = np.column_stack([X0 + (i * 2 + 1) * CELL, Z0 + (j * 2 + r0 + 1) * CELL])
        d, n = trunks.query(p, distance_upper_bound=14)
        ok = np.isfinite(d)
        ok[ok] = d[ok] <= 0.45 * high[n[ok]] + 1
        area += np.bincount(n[ok], minlength=len(xy)) * (2 * CELL) ** 2
    wide = np.clip(2 * np.sqrt(area / np.pi), 0.3 * high, 0.75 * high)
    wide = np.clip(wide, 2.0, 22.0)

    x, z = xy.T
    mix = np.abs(np.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1
    mall = (x > MALL[0]) & (x < MALL[2]) & (z > MALL[1]) & (z < MALL[3])
    kind = np.where(high < 8.5, 2, np.where((mall & (high > 11)) | ((high > 13) & (wide / high < 0.45) & (mix < 0.6)), 1, 0))

    tiles = collections.defaultdict(list)
    for a, b, h, w, k in zip(x, z, high, wide, kind):
        tiles['%d,%d' % tile(a, b)].append([round(float(a), 2), round(float(b), 2), round(float(h), 1), round(float(w), 1), int(k)])
    read = [[float(a), float(b), round(float(h), 1)] for (a, b), h in zip(street, street_h) if h >= LOW]
    with open(f'{DATA}/trees.json', 'w') as f:
        json.dump({'tiles': tiles, 'street': read}, f, separators=(',', ':'))

    parks = geometries(load('parks'))
    names = [r['properties'].get('park_name') for r in load('parks') if r.get('geometry')]
    central = shapely.union_all([g for g, n in zip(parks, names) if n == 'Central Park'])
    shapely.prepare(central)
    in_central = shapely.contains_xy(central, x, z)
    in_parks = np.zeros(len(x), bool)
    in_parks[shapely.STRtree(parks).query(shapely.points(xy), predicate='within')[0]] = True
    street_in = int(shapely.contains_xy(central, street[:, 0], street[:, 1]).sum())
    print(f'Central Park: {in_central.sum()} trees and {street_in} counted as street trees ({central.area / 1e6:.2f} km2); known: about 18,000')
    print(f'in parks {in_parks.sum()}, elsewhere {(~in_parks).sum()}, street trees with a height {len(read)} of {len(street)}')
    print('kinds', np.bincount(kind).tolist(), 'height quartiles', np.percentile(high, [25, 50, 75]).round(1).tolist(), 'width', np.percentile(wide, [25, 50, 75]).round(1).tolist())
    check_picture(xy, high, wide, kind, masks)
    print('done', round(time.time() - began), 's')


def check_picture(xy, high, wide, kind, masks):
    """200 m of Central Park at the Mall: the scan's heights, and beside it every tree found as a circle as wide as its crown."""
    from PIL import Image, ImageDraw
    x0, z0, size, k = -320, -2800, 200, 4
    r0 = int((z0 - Z0) / CELL) - MARGIN
    chm, _ = canopy(r0, int(size / CELL) + 2 * MARGIN, masks)
    i0, n = int((x0 - X0) / CELL), int(size / CELL)
    part = chm[MARGIN:MARGIN + n, i0:i0 + n]
    gray = Image.fromarray(np.uint8(np.clip(part / 30 * 255, 0, 255))).resize((size * k, size * k), Image.NEAREST).convert('RGB')
    drawn = gray.copy()
    d = ImageDraw.Draw(drawn)
    for (x, z), h, w, q in zip(xy, high, wide, kind):
        if not (x0 <= x < x0 + size and z0 <= z < z0 + size):
            continue
        u, v, r = (x - x0) * k, (z - z0) * k, w / 2 * k
        c = [(255, 140, 40), (60, 220, 90), (90, 160, 255)][q]
        d.ellipse((u - r, v - r, u + r, v + r), outline=c, width=2)
        d.ellipse((u - 3, v - 3, u + 3, v + 3), fill=c)
    both = Image.new('RGB', (size * k * 2 + 10, size * k), 'white')
    both.paste(gray, (0, 0))
    both.paste(drawn, (size * k + 10, 0))
    both.save(f'{DATA}/trees-check.png')


if __name__ == '__main__':
    main()
