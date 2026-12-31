"""What the corner is made of while it is being built: shapes by surface, props by place, lamps for the light baker.

Surface names: `concrete`, `paint#7a2f22` (a tint on top), `-steel` (thin things: lit from the volume of light instead of a light map).
"""
import numpy as np
from kit import Kit, move, rot_y

EAST, WEST = 90, -90


class World(Kit):
    def __init__(self, seed=1):
        super().__init__()
        self.props = {}
        self.lamps = []
        self.rnd = np.random.default_rng(seed)

    def prop(self, name, m=None, tint='ffffff'):
        self.props.setdefault(name, []).append(((self.at if m is None else self.at @ m).copy(), tint))

    def lamp(self, x, y, z, w, h, color, power, yaw=0.0, pitch=0.0, spread=180.0, ball=False):
        """A glowing rectangle that faces `yaw`. Color is linear, power in watts of Blender."""
        from kit import rot_x
        self.lamps.append(dict(m=self.at @ move(x, y, z) @ rot_y(yaw) @ rot_x(pitch), w=w, h=h, color=tuple(color), power=power, spread=spread, ball=ball))

    def chance(self, p):
        return self.rnd.random() < p

    def pick(self, *options):
        return options[int(self.rnd.integers(len(options)))]

    def between(self, a, b):
        return float(self.rnd.uniform(a, b))

    def wall(self, mat, w, h, holes, x0=0.0, y0=0.0, z=0.0, depth=0.18, reveal=None):
        """A wall that faces +z, with rectangular holes (x0, y0, x1, y1) and the sides you see through them."""
        xs = sorted({x0, x0 + w, *(a for q in holes for a in (q[0], q[2]))})
        ys = sorted({y0, y0 + h, *(a for q in holes for a in (q[1], q[3]))})
        for i in range(len(xs) - 1):
            run = None
            for j in range(len(ys) - 1):
                cx, cy = (xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2
                solid = not any(q[0] < cx < q[2] and q[1] < cy < q[3] for q in holes)
                if solid and run is None:
                    run = ys[j]
                if run is not None and (not solid or j == len(ys) - 2):
                    top = ys[j] if not solid else ys[j + 1]
                    self.face(mat, xs[i], run, xs[i + 1], top, z)
                    run = None
        r = reveal or mat
        for a, b, c, d in holes:
            if depth <= 0:
                continue
            k = z - depth
            self.quad(r, (a, b, k), (a, b, z), (a, d, z), (a, d, k), shift=(0, b))
            self.quad(r, (c, b, z), (c, b, k), (c, d, k), (c, d, z), shift=(0, b))
            self.quad(r, (a, b, z), (c, b, z), (c, b, k), (a, b, k), shift=(a, 0))
            self.quad(r, (a, d, k), (c, d, k), (c, d, z), (a, d, z), shift=(a, 0))

    def face(self, mat, x0, y0, x1, y1, z=0.0):
        """A flat piece that faces +z, its surface lined up with its neighbors."""
        self.quad(mat, (x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z), uv=[(x0, y0), (x1, y0), (x1, y1), (x0, y1)])

    def pane(self, mat, x0, y0, x1, y1, z, cell, across=1.0, up=1.0):
        """Glass with a room behind it. One room spans one step of the coordinates, and `cell` says which."""
        a, b = cell
        self.quad(mat, (x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z), uv=[(a, b), (a + across, b), (a + across, b + up), (a, b + up)])
