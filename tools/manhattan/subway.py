"""
The subway stations of Manhattan with their names, in the game's meters, as JSON on stdout. Real entrances are not in the open files that could be
fetched, so tools/manhattan/subway.ts puts two at street corners next to each station.

    python3 tools/manhattan/subway.py > out/stations.json
"""
import json
import numpy as np, shapely
import pyarrow.parquet as pq
from frame import DATA, placed

t = pq.read_table(f'{DATA}/raw/infrastructure.parquet', columns=['class', 'names', 'geometry'])
t = t.filter(np.array([c == 'subway_station' for c in t['class'].to_pylist()]))
c = shapely.centroid(shapely.from_wkb(t['geometry'].to_numpy(zero_copy_only=False)))
x, z = placed(shapely.get_x(c), shapely.get_y(c))
out = []
for names, a, b in zip(t['names'].to_pylist(), x, z):
    name = names and names.get('primary')
    # One stop for each line is mapped: gathered when they share a name and a place.
    if name and not any(s[0] == name and np.hypot(s[1] - a, s[2] - b) < 300 for s in out):
        out.append([name, round(float(a), 1), round(float(b), 1)])
print(json.dumps(out))
