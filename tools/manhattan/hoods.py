"""
The neighborhoods of Manhattan, in the game's meters, for the name that shows when you walk into one and for the map.

    python3 tools/manhattan/city.py nta blocks; python3 tools/manhattan/pull.py divisions division; python3 tools/manhattan/hoods.py

The city's planners draw 38 areas, and half of them hold several neighborhoods, such as SoHo-Little Italy-Hudson Square. Every block of the
census lies in one area, and goes to the nearest neighborhood in it that OpenStreetMap has a point for. So all borders run along streets.
"""
import json, os, sys
import numpy as np, shapely
import pyarrow.parquet as pq
from shapely.geometry import shape
from frame import DATA, placed, shapes

OUT = os.path.join(os.path.dirname(__file__), '../../src/content/island/hoods.json')
# What people call each part of an area. A name of its own where the area is one neighborhood, or the points to choose from.
AREAS = {
    'Financial District-Battery Park City': ['Financial District', 'Battery Park City', 'Seaport'],
    'Tribeca-Civic Center': ['Tribeca', 'Civic Center'],
    'The Battery-Governors Island-Ellis Island-Liberty Island': ['The Battery', 'Governors Island', 'Ellis Island', 'Liberty Island'],
    'SoHo-Little Italy-Hudson Square': ['SoHo', 'Little Italy', 'Nolita', 'Hudson Square', 'Chinatown'],
    'Greenwich Village': ['Greenwich Village', 'NoHo'],
    'West Village': ['West Village', 'Meatpacking District'],
    'Chinatown-Two Bridges': ['Chinatown', 'Two Bridges'],
    'Lower East Side': 'Lower East Side',
    'East Village': ['East Village', 'Alphabet City'],
    'Chelsea-Hudson Yards': ['Chelsea', 'Hudson Yards'],
    "Hell's Kitchen": 'Hell’s Kitchen',
    'Midtown South-Flatiron-Union Square': ['Flatiron District', 'Koreatown', 'NoMad', 'Union Square', 'Herald Square', 'Chelsea'],
    'Midtown-Times Square': ['Midtown', 'Times Square', 'Garment District'],
    'Stuyvesant Town-Peter Cooper Village': 'Stuyvesant Town',
    'Gramercy': 'Gramercy',
    'Murray Hill-Kips Bay': ['Murray Hill', 'Kips Bay', 'Tudor City'],
    'East Midtown-Turtle Bay': ['Midtown East', 'Turtle Bay', 'Sutton Place'],
    'United Nations': 'Turtle Bay',
    'Upper West Side-Lincoln Square': ['Lincoln Square', 'Upper West Side'],
    'Upper West Side (Central)': 'Upper West Side',
    'Upper West Side-Manhattan Valley': ['Manhattan Valley', 'Upper West Side'],
    'Upper East Side-Lenox Hill-Roosevelt Island': ['Lenox Hill', 'Upper East Side', 'Roosevelt Island'],
    'Upper East Side-Carnegie Hill': ['Carnegie Hill', 'Upper East Side'],
    'Upper East Side-Yorkville': ['Yorkville', 'Upper East Side'],
    'Morningside Heights': 'Morningside Heights',
    'Manhattanville-West Harlem': 'Manhattanville',
    'Hamilton Heights-Sugar Hill': ['Hamilton Heights', 'Sugar Hill'],
    'Harlem (South)': 'Harlem', 'Harlem (North)': 'Harlem',
    'East Harlem (South)': 'East Harlem', 'East Harlem (North)': 'East Harlem',
    "Randall's Island": 'Randall’s Island',
    'Washington Heights (South)': 'Washington Heights',
    'Washington Heights (North)': ['Washington Heights', 'Hudson Heights', 'Fort George'],
    'Inwood': 'Inwood', 'Highbridge Park': 'Highbridge Park', 'Inwood Hill Park': 'Inwood Hill Park', 'Central Park': 'Central Park',
}
# Where OpenStreetMap has another name, no point, or one at the edge, and where one point can't tell a long neighborhood from its neighbor.
POINTS = {
    'Sutton Place': [(1317, -1773)], 'Nolita': [(650, 2900)], 'Chinatown': [(800, 3700), (938, 3530)], 'Midtown': [(-40, -1250)], 'Midtown East': [(430, -1400)],
    'Times Square': [(-504, -937)], 'Herald Square': [(-228, -14)], 'Chelsea': [(-1066, 832), (-356, 426), (-650, 100)], 'Murray Hill': [(526, -261), (1000, -300), (1200, -200)],
    'Financial District': [(0, 4750), (450, 5000), (550, 5250), (450, 4600)], 'Battery Park City': [(-460, 4350), (-460, 4750), (-460, 5200)],
    'The Battery': [(260, 5620)], 'Governors Island': [(600, 7000)], 'Ellis Island': [placed(-74.0396, 40.6995)], 'Liberty Island': [placed(-74.0445, 40.6892)],
    'West Village': [(-704, 2193), (-1000, 2000)], 'Lenox Hill': [(999, -2844), (1350, -2500), (1350, -2900)], 'Upper East Side': [(807, -3885), (1400, -3650)], 'Roosevelt Island': [(1885, -2350), (1900, -3200), (1950, -3900)],
    'Hamilton Heights': [(-1447, -8813), (-1700, -9400)], 'Washington Heights': [(-1586, -10774), (-1600, -11900), (-1550, -12500)],
    'Hudson Heights': [(-2216, -12066), (-2300, -12800), (-2200, -13300)],
}

nta = {f['properties']['ntaname']: shapes(shape(f['geometry'])) for f in json.load(open(f'{DATA}/nyc/nta.json'))}
blocks = [shapes(shape(f['geometry'])) for f in json.load(open(f'{DATA}/nyc/blocks.json'))]
known = dict(POINTS)
t = pq.read_table(f'{DATA}/raw/division.parquet', columns=['names', 'subtype', 'geometry'])
for r in t.to_pylist():
    p, name = shapely.from_wkb(r['geometry']), (r['names'] or {}).get('primary')
    x, z = placed(p.x, p.y)
    if 'hood' in r['subtype'] and name not in known and any(g.contains(shapely.Point(x, z)) for g in nta.values()):
        known[name] = [(x, z)]
if set(AREAS) != set(nta):
    sys.exit(f'The areas changed: {set(AREAS) ^ set(nta)}')

names, own = list(nta), {}
tree = shapely.STRtree([nta[n] for n in names])
for b in blocks:
    c = b.representative_point()
    area = names[tree.nearest(c)]
    far = nta[area].distance(c)
    # Marble Hill is Manhattan on paper, and the Bronx to the planners. Piers of Brooklyn's park are on the same paper.
    if c.x > 1400 and c.y > 4700:
        continue
    if far > 40 and c.y < -14900:
        own.setdefault('Marble Hill', []).append(b)
        continue
    pick = AREAS[area]
    if isinstance(pick, list):
        pick = min(pick, key=lambda n: min(np.hypot(x - c.x, z - c.y) for x, z in known[n]))
    own.setdefault(pick, []).append(b)

LEAST = 4000
order = sorted(own)
whole = [shapely.union_all(own[n], grid_size=0.01) for n in order]
# A block that is cut off from the rest of its neighborhood belongs to whoever surrounds it. Islands and piers stay.
parts = [list(getattr(g, 'geoms', [g])) for g in whole]
for i, own_parts in enumerate(parts):
    most = max(p.area for p in own_parts)
    for p in [p for p in own_parts if p.area < most]:
        touch = [(p.boundary.intersection(whole[k].boundary).length, k) for k in range(len(order)) if k != i]
        best, k = max(touch)
        if best > p.length * 0.35 and p.area < 60000:
            own_parts.remove(p)
            parts[k].append(p)
whole = [shapely.union_all(p, grid_size=0.01) for p in parts]
simple = shapely.coverage_simplify(np.array(whole, object), 9)

out = []
for name, g in zip(order, simple):
    polys = [p for p in getattr(g, 'geoms', [g]) if p.area > LEAST]
    big = max(polys, key=lambda p: p.area)
    at = shapely.maximum_inscribed_circle(big, tolerance=5).coords[0]
    # Outlines only. What they have holes for, such as a park, comes first in the list.
    rings = [[int(v) for xy in np.round(p.exterior.coords[:-1]) for v in xy] for p in sorted(polys, key=lambda p: -p.area)]
    out.append({'name': name, 'at': [int(round(v)) for v in at], 'area': round(g.area), 'rings': rings})
out.sort(key=lambda h: h['area'])
json.dump([{k: h[k] for k in ('name', 'at', 'rings')} for h in out], open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))
open(OUT, 'a').write('\n')
for h in out:
    print(f"{h['name']:22} {h['area'] / 1e4:7.1f} ha {len(h['rings'])} rings {sum(map(len, h['rings'])) // 2:4} corners, name at {h['at']}")
print(os.path.getsize(OUT), 'bytes')
