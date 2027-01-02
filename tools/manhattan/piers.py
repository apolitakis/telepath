"""The piers of the Hudson and East River shores of Manhattan and of Brooklyn Bridge Park, as convex pieces in the game's meters."""
import json, os, sys
import pyarrow.parquet as pq, shapely
sys.path.insert(0, os.path.dirname(__file__))
from frame import DATA, shapes

OUT = os.path.join(os.path.dirname(__file__), '../../src/content/island/piers.ts')
r = pq.read_table(f'{DATA}/raw/infrastructure.parquet', columns=['names', 'class', 'geometry']).to_pylist()
found = []
for row in r:
    if row['class'] != 'pier':
        continue
    g = shapes(shapely.from_wkb(row['geometry']))
    if g.geom_type != 'Polygon' or g.area < 700:
        continue
    c = g.centroid
    # Manhattan's own shores, and Brooklyn Bridge Park across the river.
    if not (-2150 < c.x < 2200 and -9000 < c.y < 6300) or (c.x > 1650 and c.y < 4900):
        continue
    found.append(((row['names'] or {}).get('primary') or '', g.simplify(2.5)))

out = []
for name, g in sorted(found, key=lambda f: (f[1].centroid.y, f[1].centroid.x)):
    parts = [t for t in shapely.constrained_delaunay_triangles(g).geoms]
    # Neighbors that stay convex together become one.
    grew = True
    while grew:
        grew = False
        for i in range(len(parts)):
            for j in range(i + 1, len(parts)):
                if parts[i].intersection(parts[j]).length < 0.5:
                    continue
                u = shapely.union(parts[i], parts[j]).simplify(0.05)
                if u.geom_type == 'Polygon' and u.convex_hull.area - u.area < 0.5:
                    parts[i] = u
                    del parts[j]
                    grew = True
                    break
            if grew:
                break
    ring = lambda p: [round(v, 1) for xy in list(p.exterior.coords)[:-1] for v in xy]
    out.append([name, ring(g), [ring(p) for p in parts if p.area > 2]])

with open(OUT, 'w') as f:
    f.write('// Made by tools/manhattan/piers.py from the map data. Do not edit by hand.\n')
    f.write('/** A pier: its name, its outline, and the same as parts without dents. Corners as x, z. */\n')
    f.write('export const PIERS: readonly (readonly [name: string, ring: readonly number[], parts: readonly (readonly number[])[]])[] = [\n')
    for p in out:
        f.write(f'  {json.dumps(p, ensure_ascii=False, separators=(",", ":"))},\n')
    f.write('];\n')
print(len(out), sum(len(p[2]) for p in out), os.path.getsize(OUT))
