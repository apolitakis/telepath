"""
What stands along the paths of Manhattan's parks: Central Park's cast-iron lamp post with its lantern, and the city's wooden park bench with
iron ends. Turned and sawn here without Blender.

    /opt/bpy/bin/python tools/forge/parkthings.py     public/props/nyparklamp.glb and nybench.glb, each with a -far.glb

Meters, y up. The post stands on its origin, and its light is 3.95 m up (see PARK_HEAD in src/content/island/index.ts). The bench is 1.8 m
along x and one sits on it looking toward +z.
"""
import math, os, sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import glb  # noqa: E402


class Mesh:
    def __init__(self):
        self.p, self.n, self.uv, self.f, self.count = [], [], [], [], 0

    def add(self, p, n, uv, f):
        self.p.append(np.asarray(p, float))
        self.n.append(np.asarray(n, float))
        self.uv.append(np.asarray(uv, float))
        self.f.append(np.asarray(f) + self.count)
        self.count += len(p)

    def lathe(self, profile, sides, flutes=0, deep=0.0, flat=False, at=(0, 0, 0)):
        """A turned thing out of (radius, height) pairs, bottom to top. Flutes are grooves that run up it, flat makes facets."""
        a = np.linspace(0, 2 * math.pi, sides + 1)
        groove = 1 - deep * (0.5 + 0.5 * np.cos(a * flutes)) if flutes else np.ones_like(a)
        for (r0, y0), (r1, y1) in zip(profile, profile[1:]):
            slope = np.array([y1 - y0, r0 - r1])
            slope /= max(np.linalg.norm(slope), 1e-9)
            rings = []
            for r, y in ((r0, y0), (r1, y1)):
                rings.append(np.stack([np.cos(a) * r * groove + at[0], np.full(len(a), y + at[1]), np.sin(a) * r * groove + at[2]], 1))
            normal = np.stack([np.cos(a) * slope[0], np.full(len(a), slope[1]), np.sin(a) * slope[0]], 1)
            uv = lambda y: np.stack([a / (2 * math.pi) * 2, np.full(len(a), y)], 1)
            if flat:
                for s in range(sides):
                    mid = (a[s] + a[s + 1]) / 2
                    n = np.tile([math.cos(mid) * slope[0], slope[1], math.sin(mid) * slope[0]], (4, 1))
                    q = [rings[0][s], rings[1][s], rings[1][s + 1], rings[0][s + 1]]
                    self.add(q, n, [(0, y0), (0, y1), (1, y1), (1, y0)], [(0, 1, 2), (0, 2, 3)])
                continue
            m = len(a)
            f = [t for s in range(sides) for t in ((s, s + m, s + m + 1), (s, s + m + 1, s + 1))]
            self.add(np.concatenate(rings), np.concatenate([normal, normal]), np.concatenate([uv(y0), uv(y1)]), f)

    def box(self, lo, hi, turn=0.0, along=0):
        """A beam between two corners, tipped around its length along x. Grain runs the long way."""
        lo, hi = np.array(lo, float), np.array(hi, float)
        mid, half = (lo + hi) / 2, (hi - lo) / 2
        c, s = math.cos(turn), math.sin(turn)
        R = np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
        for axis in range(3):
            for side in (-1, 1):
                u, v = [k for k in range(3) if k != axis]
                if along in (u, v) and v == along:
                    u, v = v, u
                q = []
                for du, dv in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                    p = np.zeros(3)
                    p[axis], p[u], p[v] = side * half[axis], du * half[u], dv * half[v]
                    q.append(p)
                n = np.zeros(3)
                n[axis] = side
                uv = [(q_[u] / 0.9 + mid[1], q_[v] / 0.9 + mid[2] * 3 + mid[1] * 5) for q_ in q]
                f = [(0, 1, 2), (0, 2, 3)]
                # Wound so that it faces out.
                if np.dot(np.cross(q[1] - q[0], q[2] - q[0]), n) < 0:
                    f = [(0, 2, 1), (0, 3, 2)]
                self.add([R @ p + mid for p in q], np.tile(R @ n, (4, 1)), uv, f)

    def done(self):
        p = np.concatenate(self.p).astype(np.float32)
        n = np.round(np.concatenate(self.n) * 127).astype(np.int8)
        return p, n, np.concatenate(self.uv).astype(np.float32), np.concatenate(self.f).astype(np.uint32)


def noise(size, cx, cy, rng):
    g = rng.random((size // cy + 2, size // cx + 2))
    return np.array(Image.fromarray((g * 255).astype(np.uint8)).resize((g.shape[1] * cx, g.shape[0] * cy), Image.BICUBIC), float)[:size, :size] / 255


def pictures(color, rough, metal, n=None, glow=None, size=64):
    rgb = color if isinstance(color, Image.Image) else Image.new('RGB', (size, size), color)
    out = {'color': rgb, 'normal': n or Image.new('RGB', (8, 8), (128, 128, 255)), 'orm': Image.new('RGB', (8, 8), (255, int(rough * 255), int(metal * 255)))}
    if glow:
        out['glow'] = Image.new('RGB', (8, 8), glow)
    return out


def iron(rng):
    n = noise(256, 6, 6, rng) * 0.6 + noise(256, 40, 40, rng) * 0.4
    c = np.array((30, 40, 34))[None, None] * (0.6 + 0.8 * n)[..., None]
    return Image.fromarray(c.clip(0, 255).astype(np.uint8))


def wood(rng):
    """Boards gone brown and gray in the weather, with the grain along u."""
    grain = noise(512, 120, 3, rng) * 0.5 + noise(512, 50, 2, rng) * 0.3 + noise(512, 200, 40, rng) * 0.2
    c = np.array((126, 92, 60))[None, None] * (0.45 + 1.05 * grain)[..., None]
    gray = (noise(512, 90, 60, rng) > 0.55) * 0.45
    c = c * (1 - gray[..., None]) + np.array((112, 104, 92)) * (0.6 + 0.8 * grain)[..., None] * gray[..., None]
    return Image.fromarray(c.clip(0, 255).astype(np.uint8))


def lamp(far):
    post, glass = Mesh(), Mesh()
    s = 8 if far else 24
    # The foot: an eight-sided plinth and a bell that draws in to the shaft.
    post.lathe([(0.23, 0), (0.23, 0.1), (0.19, 0.14)], 8, flat=True)
    post.lathe([(0.19, 0.14), (0.17, 0.2), (0.175, 0.3), (0.13, 0.42), (0.105, 0.6), (0.12, 0.66), (0.095, 0.7), (0.078, 0.78)], s)
    # A fluted shaft that tapers, with a ring on it.
    post.lathe([(0.078, 0.78), (0.062, 2.1), (0.05, 3.25)], s, flutes=0 if far else 8, deep=0.16)
    post.lathe([(0.062, 2.08), (0.08, 2.11), (0.062, 2.15)], s)
    # The collar of leaves under the lantern, and the seat of the glass.
    post.lathe([(0.05, 3.25), (0.075, 3.29), (0.055, 3.34), (0.06, 3.42), (0.12, 3.54), (0.105, 3.56), (0.08, 3.6), (0.15, 3.66), (0.16, 3.7), (0.13, 3.72)], s, flutes=0 if far else 10, deep=0.2)
    # The lantern: glass that swells upward, ribs on it, a hat with a brim and a finial.
    glass.lathe([(0.125, 3.72), (0.175, 3.85), (0.2, 4.02), (0.185, 4.14), (0.16, 4.2)], 8 if far else 16)
    if not far:
        for k in range(6):
            a = k * math.pi / 3
            for (r0, y0), (r1, y1) in (((0.128, 3.72), (0.178, 3.85)), ((0.178, 3.85), (0.203, 4.02)), ((0.203, 4.02), (0.165, 4.2))):
                d = np.array([math.cos(a), 0, math.sin(a)])
                side = np.array([-d[2], 0, d[0]]) * 0.008
                q = [d * r0 - side + (0, y0, 0), d * r0 + side + (0, y0, 0), d * r1 + side + (0, y1, 0), d * r1 - side + (0, y1, 0)]
                q = [p + d * 0.004 for p in q]
                post.add(q, np.tile(d, (4, 1)), [(0, 0), (0.1, 0), (0.1, 0.2), (0, 0.2)], [(0, 2, 1), (0, 3, 2)])
    post.lathe([(0.17, 4.19), (0.235, 4.21), (0.23, 4.235), (0.16, 4.28), (0.09, 4.36), (0.035, 4.39), (0.025, 4.43), (0.05, 4.47), (0.03, 4.52), (0.006, 4.57)], s)
    return [('nyparklamp', post, 'iron'), ('nyparklamp-glass', glass, 'glass')]


def bench(far):
    slats, ends = Mesh(), Mesh()
    long = 0.9
    # Seat: four boards with gaps, the front one rounded down a little.
    for z, y, tip in ((0.19, 0.44, 0.12), (0.08, 0.455, 0.0), (-0.03, 0.455, 0.0), (-0.14, 0.45, -0.04)):
        slats.box((-long, y - 0.016, z - 0.048), (long, y + 0.016, z + 0.048), tip)
    # Back: three boards that lean back.
    for y, z in ((0.6, -0.23), (0.72, -0.265), (0.84, -0.3)):
        slats.box((-long, y - 0.048, z - 0.015), (long, y + 0.048, z + 0.015), -0.27)
    for x in (-0.86, 0.0, 0.86):
        w = 0.022
        arm = abs(x) > 0.5
        ends.box((x - w, 0, 0.14), (x + w, 0.43, 0.19), 0.0, 1)
        ends.box((x - w, 0, -0.25), (x + w, 0.43, -0.19), 0.06, 1)
        ends.box((x - w, 0.39, -0.23), (x + w, 0.43, 0.2), 0.0, 2)
        # The post of the back.
        ends.box((x - w, 0.4, -0.315), (x + w, 0.93, -0.275), -0.27, 1)
        ends.box((x - w, 0.0, -0.29), (x + w, 0.035, 0.23), 0.0, 2)
        if arm:
            ends.box((x - w, 0.43, 0.14), (x + w, 0.62, 0.18), 0.0, 1)
            ends.box((x - w * 1.6, 0.62, -0.27), (x + w * 1.6, 0.655, 0.23), 0.0, 2)
            if not far:
                # The scroll at the end of the arm.
                ends.lathe([(0.0, -0.03), (0.035, -0.028), (0.04, 0.0), (0.035, 0.028), (0.0, 0.03)], 10, at=(x, 0.62, 0.225))
    return [('nybench-wood', slats, 'wood'), ('nybench-iron', ends, 'iron')]


def main():
    os.makedirs('public/props', exist_ok=True)
    rng = np.random.default_rng(7)
    rust, boards = iron(rng), wood(rng)
    made = {'iron': lambda: pictures(rust, 0.45, 0.55), 'glass': lambda: pictures((236, 214, 170), 0.2, 0.0, glow=(255, 196, 120)), 'wood': lambda: pictures(boards, 0.65, 0.0)}
    for name, build in (('nyparklamp', lamp), ('nybench', bench)):
        for end, far in (('', False), ('-far', True)):
            parts = [(called, [m.done()], made[kind](), 3.0) for called, m, kind in build(far)]
            (first, meshes, pics, glow), more = parts[0], parts[1:]
            size = glb.write(f'public/props/{name}{end}.glb', first, meshes, pics, more=more, glow=glow)
            print(f'{name}{end}: {sum(len(m[1][0][3]) for m in parts)} triangles, {size / 1e3:.0f} kB')


if __name__ == '__main__':
    main()
