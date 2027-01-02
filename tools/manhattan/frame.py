"""
Manhattan's own frame, in meters: avenues run along z, uptown is -z and the East River is +x, as anybody there would say it.
The grid of 1811 leans 29 degrees, so turning the whole island once makes two thirds of its streets run straight for the engine.
"""
import os
import numpy as np, shapely
from pyproj import Transformer

DATA = os.environ.get('MANHATTAN', os.path.expanduser('~/ny'))
# 5th Avenue and 34th Street, and the way the avenues run there.
LEAN = np.radians(61.67)
MIDDLE = (585628.0, 4511322.0)
UP, EAST = np.array([np.cos(LEAN), np.sin(LEAN)]), np.array([np.sin(LEAN), -np.cos(LEAN)])
UTM = Transformer.from_crs(4326, 6347, always_xy=True)
FEET = 0.3048006096

# The laser scan's pictures from above (scan.py): cells of half a meter.
X0, Z0, WIDE, HIGH, CELL = -4200.0, -16400.0, 12800, 48400, 0.5
TILE = 400.0


def turned(e, n):
    dx, dy = np.asarray(e) - MIDDLE[0], np.asarray(n) - MIDDLE[1]
    return dx * EAST[0] + dy * EAST[1], -(dx * UP[0] + dy * UP[1])


def placed(lon, lat):
    return turned(*UTM.transform(lon, lat))


def shapes(g):
    """Shapes in degrees to shapes in the game's meters. z grows toward downtown, so they come out mirrored: outer rings run the other way round."""
    return shapely.transform(g, lambda p: np.column_stack(placed(p[:, 0], p[:, 1])))


def scan(name):
    kind = np.uint8 if name == 'leaf' else np.uint16
    return np.memmap(f'{DATA}/{name}.raw', kind, 'r', shape=(HIGH, WIDE))


def meters(v):
    """What the scan kept: centimeters over -20 m, and 0 for nothing."""
    v = np.asarray(v, np.float32)
    return np.where(v > 0, v / 100 - 20, np.nan)


def tile(x, z):
    return int(np.floor((x - X0) / TILE)), int(np.floor((z - Z0) / TILE))
