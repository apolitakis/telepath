"""
The grown trees of Manhattan's parks: an American elm, a round oak or London plane, and a small cherry or crabapple. Limbs that divide, and
crowns of cards with sprigs of leaves on them, cut out by their own outline. Painted and written here without Blender: there is nothing to bake.

    /opt/bpy/bin/python tools/forge/grove.py [elm oak cherry]     public/props/<name>.glb and <name>-far.glb

Meters, y up, origin at the foot of the trunk. A card has two sides with the same normal, which points out of the crown, so that a crown is lit
as one round thing. The sizes here are what the game scales by the scan: see TREES in src/render/island/trees.ts.
"""
import math, os, sys
import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import glb  # noqa: E402


def unit(v):
    return v / max(np.linalg.norm(v), 1e-9)


# How high and wide each one is, where its trunk divides, and its crown as lumps: x, y, z, radius across, radius up.
KINDS = {
    # The vase of the Mall: a clean trunk, limbs that rise and arch out, and a high crown that hangs down at its rim.
    'elm': dict(high=20.0, wide=16.0, fork=4.2, bark=(52, 45, 36), leaf=((58, 84, 33), (45, 69, 30), (32, 52, 26)), shape='oval', card=(0.9, 1.9), many=(4100, 780),
                limbs=6, rise=1.5, lumps=[(0, 17.2, 0, 4.2, 2.6)] + [(6.0 * math.cos(a), 15.0 + 1.2 * math.sin(3 * a), 6.0 * math.sin(a), 2.8, 2.5) for a in np.linspace(0, 6.28, 8, endpoint=False)]
                + [(3.6 * math.cos(a + 0.4), 12.6 + 0.8 * math.cos(2 * a), 3.6 * math.sin(a + 0.4), 2.6, 2.2) for a in np.linspace(0, 6.28, 5, endpoint=False)]
                + [(5.6 * math.cos(a + 0.2), 11.4 + 0.9 * math.sin(2 * a), 5.6 * math.sin(a + 0.2), 2.1, 1.7) for a in np.linspace(0, 6.28, 7, endpoint=False)]),
    # A plane or an oak: short thick trunk, round and full crown that starts low.
    'oak': dict(high=17.0, wide=14.0, fork=3.4, bark=(76, 70, 56), leaf=((70, 94, 35), (52, 76, 30), (35, 56, 24)), shape='lobed', card=(0.9, 1.9), many=(4100, 780),
                limbs=6, rise=0.7, lumps=[(0, 14.2, 0, 3.6, 2.8)] + [(4.4 * math.cos(a), 10.6 + 1.4 * math.sin(2 * a + 1), 4.4 * math.sin(a), 2.8, 2.4) for a in np.linspace(0, 6.28, 7, endpoint=False)]
                + [(2.8 * math.cos(a), 12.8, 2.8 * math.sin(a), 2.8, 2.3) for a in np.linspace(0.5, 6.78, 4, endpoint=False)] + [(3.4 * math.cos(a), 7.6, 3.4 * math.sin(a), 2.1, 1.7) for a in (0.9, 2.9, 4.9)]),
    # A cherry or crabapple: divides at a man's chest into a low wide dome.
    'cherry': dict(high=7.0, wide=7.0, fork=1.35, bark=(56, 45, 39), leaf=((78, 101, 40), (60, 82, 33), (42, 60, 27)), shape='oval', card=(0.46, 1.0), many=(2600, 520),
                   limbs=5, rise=0.9, lumps=[(0, 5.6, 0, 1.9, 1.4)] + [(2.1 * math.cos(a), 4.1 + 0.4 * math.sin(3 * a), 2.1 * math.sin(a), 1.45, 1.15) for a in np.linspace(0, 6.28, 7, endpoint=False)]),
}

# The atlas: 512 x 512. Three leaf sprigs, from sunlit to shaded, and bark in the fourth quarter.
SIDE = 256
TILES = ((0, 0), (1, 0), (0, 1))


def leaf_outline(shape, long, wide):
    t = np.linspace(0, math.pi * 2, 18, endpoint=False)
    x = np.cos(t) * long / 2
    y = np.sin(t) * wide / 2 * (1 - 0.35 * np.cos(t))
    if shape == 'lobed':
        y *= 1 + 0.28 * np.cos(t * 5)
        x *= 1 + 0.12 * np.cos(t * 5)
    return np.stack([x, y], 1)


def sprig(color, shape, rng):
    """Leaves on a few twigs, seen flat. What is between them is see-through."""
    k = 3
    big = Image.new('RGBA', (SIDE * k, SIDE * k), (*color, 0))
    d = ImageDraw.Draw(big)
    c = SIDE * k / 2
    for a in np.linspace(0, 2 * math.pi, 7, endpoint=False) + rng.uniform(0, 1):
        end = (c + math.cos(a) * c * 0.72, c + math.sin(a) * c * 0.72)
        d.line([(c, c), end], fill=(72, 66, 40, 255), width=2 * k)
    for _ in range(150):
        r, a = math.sqrt(rng.random()) * c * 0.84, rng.uniform(0, 2 * math.pi)
        at = np.array([c + r * math.cos(a), c + r * math.sin(a)])
        turn = a + rng.uniform(-1.1, 1.1)
        long = rng.uniform(0.15, 0.22) * SIDE * k
        q = leaf_outline(shape, long, long * rng.uniform(0.52, 0.68))
        m = np.array([[math.cos(turn), -math.sin(turn)], [math.sin(turn), math.cos(turn)]])
        q = q @ m.T + at
        f = rng.uniform(0.74, 1.24)
        tone = (int(min(255, color[0] * f * rng.uniform(0.9, 1.15))), int(min(255, color[1] * f)), int(min(255, color[2] * f * rng.uniform(0.85, 1.1))), 255)
        d.polygon([tuple(p) for p in q], fill=tone)
        axis = np.array([math.cos(turn), math.sin(turn)]) * long * 0.4
        d.line([tuple(at - axis), tuple(at + axis)], fill=(min(255, tone[0] + 26), min(255, tone[1] + 24), tone[2] + 12, 255), width=k)
    return big.resize((SIDE, SIDE), Image.BOX)


def bark(color, rng):
    yy, xx = np.mgrid[0:SIDE, 0:SIDE]
    n = np.zeros((SIDE, SIDE))
    for cx, cy, w in ((5, 48, 0.55), (11, 90, 0.3), (40, 40, 0.15)):
        g = rng.random((SIDE // cy + 2, SIDE // cx + 2))
        n += w * np.array(Image.fromarray((g * 255).astype(np.uint8)).resize((g.shape[1] * cx, g.shape[0] * cy), Image.BICUBIC))[:SIDE, :SIDE] / 255
    rgb = np.clip(np.array(color)[None, None] * (0.35 + 1.3 * n)[..., None], 0, 255).astype(np.uint8)
    return Image.fromarray(np.dstack([rgb, np.full((SIDE, SIDE), 255, np.uint8)]), 'RGBA')


def relief(color):
    """The bark's furrows as a normal map. Everything else is flat."""
    h = np.array(color.crop((SIDE, SIDE, SIDE * 2, SIDE * 2)).convert('L'), float) / 40
    dx, dy = np.roll(h, -1, 1) - np.roll(h, 1, 1), np.roll(h, -1, 0) - np.roll(h, 1, 0)
    n = np.dstack([-dx, dy, np.ones_like(h)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    out = Image.new('RGB', color.size, (128, 128, 255))
    out.paste(Image.fromarray((n * 127 + 128).clip(0, 255).astype(np.uint8)), (SIDE, SIDE))
    return out


def atlas(kind, rng):
    k = KINDS[kind]
    out = Image.new('RGBA', (SIDE * 2, SIDE * 2))
    for color, (i, j) in zip(k['leaf'], TILES):
        out.paste(sprig(color, k['shape'], rng), (i * SIDE, j * SIDE))
    out.paste(bark(k['bark'], rng), (SIDE, SIDE))
    return out


class Mesh:
    def __init__(self):
        self.p, self.n, self.uv, self.f, self.count = [], [], [], [], 0

    def add(self, p, n, uv, f):
        self.p.append(p)
        self.n.append(n)
        self.uv.append(uv)
        self.f.append(np.asarray(f) + self.count)
        self.count += len(p)

    def tube(self, path, r0, r1, sides):
        """A limb from r0 thick to r1, with bark along it."""
        path = np.array(path, float)
        m = len(path)
        r = np.linspace(r0, r1, m)
        along = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))])
        x = unit(np.cross(unit(path[1] - path[0]), (0.31, 0.12, 0.94)))
        rings, normals = [], []
        for i in range(m):
            ahead = unit(path[min(i + 1, m - 1)] - path[max(i - 1, 0)])
            x = unit(x - ahead * np.dot(x, ahead))
            y = np.cross(ahead, x)
            a = np.linspace(0, 2 * math.pi, sides + 1)[:, None]
            out = x * np.cos(a) + y * np.sin(a)
            # Ridges that run up the trunk, so that its outline isn't a pipe's.
            ridge = 1 + (0.09 if sides > 10 else 0.0) * (np.sin(a * 5 + along[i] * 1.3) + 0.6 * np.sin(a * 9 - along[i] * 2.1))
            ridge[-1] = ridge[0]
            rings.append(path[i] + out * r[i] * ridge)
            normals.append(out)
        p, n = np.concatenate(rings), np.concatenate(normals)
        # The bark's quarter of the atlas, up and down in it so that it never jumps.
        v = np.abs((along / 3.0) % 2 - 1)
        uv = np.array([(0.502 + 0.496 * s / sides, 0.002 + 0.496 * v[i]) for i in range(m) for s in range(sides + 1)])
        row = sides + 1
        f = [t for i in range(m - 1) for s in range(sides) for a in (i * row + s,) for t in ((a, a + 1, a + row + 1), (a, a + row + 1, a + row))]
        self.add(p, n, uv, f)

    def card(self, at, normal, size, tile, spin, lie):
        """A sprig: a square that faces about `lie`, lit as `normal` says, seen from both sides."""
        z = unit(lie)
        x = unit(np.cross(z, (math.cos(spin), 0.3, math.sin(spin))))
        y = np.cross(z, x)
        h = size / 2
        q = np.array([at - x * h - y * h, at + x * h - y * h, at + x * h + y * h, at - x * h + y * h])
        i, j = TILES[tile]
        u0, v0 = i * 0.5 + 0.004, (1 - j) * 0.5 + 0.004
        uv = np.array([(u0, v0), (u0 + 0.492, v0), (u0 + 0.492, v0 + 0.492), (u0, v0 + 0.492)])
        n = np.tile(unit(normal), (4, 1))
        self.add(np.concatenate([q, q]), np.concatenate([n, n]), np.concatenate([uv, uv]), [(0, 1, 2), (0, 2, 3), (4, 6, 5), (4, 7, 6)])

    def done(self):
        p = np.concatenate(self.p).astype(np.float32)
        n = np.round(np.concatenate(self.n) * 127).astype(np.int8)
        return p, n, np.concatenate(self.uv).astype(np.float32), np.concatenate(self.f).astype(np.uint32)


def curve(a, b, c, many, rng, wild):
    t = np.linspace(0, 1, many)[:, None]
    p = (1 - t) ** 2 * a + 2 * t * (1 - t) * b + t ** 2 * c
    p[1:-1] += rng.normal(0, wild, (many - 2, 3))
    return p


def wood(mesh, k, rng, far):
    """Trunk, then a limb to each of the big lumps and boughs from those to the rest."""
    girth = k['high'] * (0.021 if k['fork'] > 3 else 0.027)
    fork = np.array([0.0, k['fork'], 0.0])
    mesh.tube([(0, -0.15, 0), (0, 0.25, 0), (0.04, k['fork'] * 0.55, 0.02), fork + (0, 0.35, 0)], girth * 1.35, girth * 0.82, 7 if far else 14)
    if not far:
        # Roots that hold the ground.
        for a in np.linspace(0, 6.28, 5, endpoint=False) + 0.3:
            d = np.array([math.cos(a), 0, math.sin(a)])
            mesh.tube([d * girth * 0.7 + (0, girth * 1.1, 0), d * girth * 1.35 + (0, girth * 0.2, 0), d * girth * 2.2 + (0, -0.1, 0)], girth * 0.42, girth * 0.14, 8)
    lumps = sorted(k['lumps'], key=lambda q: -q[3])
    ends = []
    for i in range(k['limbs']):
        x, y, z, r, ry = lumps[(i * len(lumps)) // k['limbs']]
        to = np.array([x, y - ry * 0.2, z])
        flat = np.array([x, 0, z]) * 0.3
        mid = fork + flat + (0, (to[1] - fork[1]) * min(0.9, 0.35 + 0.35 * k['rise']), 0)
        path = curve(fork, mid, to, 5 if far else 9, rng, 0.05 if far else 0.14)
        mesh.tube(path, girth * 0.46, girth * 0.1, 4 if far else 8)
        ends.append(path)
    if far:
        return
    for x, y, z, r, ry in lumps:
        to = np.array([x, y, z])
        best = min((p for path in ends for p in path[2:-1]), key=lambda p: np.linalg.norm(p - to) + 2 * max(0, p[1] - to[1]))
        mid = (best + to) / 2 + (0, 0.4, 0)
        path = curve(best, mid, to, 6, rng, 0.12)
        mesh.tube(path, girth * 0.2, girth * 0.06, 6)
        for _ in range(4):
            tip = to + rng.normal(0, 0.5, 3) * (r, ry, r)
            start = path[rng.integers(2, 5)]
            mesh.tube(curve(start, (start + tip) / 2 + (0, 0.3, 0), tip, 4, rng, 0.08), girth * 0.07, girth * 0.02, 3)


def grow(kind, far):
    k = KINDS[kind]
    rng = np.random.default_rng(len(kind) * 97 + 5)
    mesh = Mesh()
    wood(mesh, k, rng, far)
    lumps = np.array(k['lumps'])
    size, many = k['card'][far], k['many'][far]
    share = lumps[:, 3] ** 2
    share /= share.sum()
    low, top = (lumps[:, 1] - lumps[:, 4]).min(), (lumps[:, 1] + lumps[:, 4]).max()
    middle = np.array([0, (low + top) / 2 - 1.0, 0])
    for which, count in enumerate(np.round(share * many).astype(int)):
        x, y, z, r, ry = lumps[which]
        c = np.array([x, y, z])
        placed = 0
        while placed < count:
            d = unit(rng.normal(size=3))
            deep = rng.random() ** 0.35
            at = c + d * (r, ry, r) * deep * (1 + 0.12 * math.sin(7 * d[0] + 5 * d[2]) * math.cos(4 * d[1] + which))
            placed += 1
            # Out of the lump and out of the whole crown, and a bit up: that is how it catches the light.
            whole = unit((at - middle) / (1, 0.8, 1))
            normal = unit(d * 0.5 + whole * 0.65 + (0, 0.6, 0))
            # Shaded inside and underneath.
            bright = deep * 0.5 + 0.5 * (at[1] - low) / (top - low) + 0.22 * d[1] + rng.normal(0, 0.12)
            tile = 0 if bright > 0.78 else 1 if bright > 0.5 else 2
            lie = normal * 0.5 + rng.normal(0, 0.6, 3) + (0, 0.35, 0)
            mesh.card(at, normal, size * rng.uniform(0.75, 1.25), tile, rng.uniform(0, 6.28), lie)
    if kind == 'elm' and not far:
        # Long twigs that hang at the rim, as an elm's do.
        for x, y, z, r, ry in k['lumps'][1:9]:
            out = unit(np.array([x, 0, z]))
            for _ in range(22):
                a = rng.uniform(-1.2, 1.2)
                d = np.array([out[0] * math.cos(a) - out[2] * math.sin(a), 0, out[0] * math.sin(a) + out[2] * math.cos(a)])
                for i in range(4):
                    at = np.array([x, y - ry * 0.45, z]) + d * (r * 0.9 + 0.1 * i) + (0, -0.42 * i + rng.uniform(-0.2, 0.2), 0)
                    mesh.card(at, unit(d + (0, 0.3, 0)), size * 0.55, 1 if i < 2 else 2, rng.uniform(0, 6.28), d + rng.normal(0, 0.4, 3))
    return mesh.done()


def main():
    os.makedirs('public/props', exist_ok=True)
    os.makedirs('out/forge/look', exist_ok=True)
    orm = Image.new('RGB', (8, 8), (255, 225, 0))
    for kind in sys.argv[1:] or KINDS:
        rng = np.random.default_rng(3)
        color = atlas(kind, rng)
        color.save(f'out/forge/look/{kind}-atlas.png')
        for end, far in (('', 0), ('-far', 1)):
            p, n, uv, f = grow(kind, far)
            pics = {'color': color.resize((256, 256), Image.BOX) if far else color, 'normal': relief(color).resize((256, 256) if far else color.size, Image.BOX), 'orm': orm}
            size = glb.write(f'public/props/{kind}{end}.glb', f'{kind}-leaves', [(p, n, uv, f)], pics, cut=0.45)
            print(f'{kind}{end}: {len(f)} triangles, {size / 1e6:.2f} MB, from {p.min(0).round(1)} to {p.max(0).round(1)}')


if __name__ == '__main__':
    main()
