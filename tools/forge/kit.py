"""Shapes from numbers. Everything is in meters and in the game's axes: x east, y up, z south.

A Kit collects faces by material. Boxes have real chamfers with normals that round them, tubes are smooth, and every face
carries places for a surface that repeats: texture coordinates are meters along the face, so a brick is a brick everywhere.
"""
import math
import numpy as np

F = np.float32


def rot_y(deg):
    a = math.radians(deg)
    c, s = math.cos(a), math.sin(a)
    m = np.eye(4)
    m[0, 0], m[0, 2], m[2, 0], m[2, 2] = c, s, -s, c
    return m


def rot_x(deg):
    a = math.radians(deg)
    c, s = math.cos(a), math.sin(a)
    m = np.eye(4)
    m[1, 1], m[1, 2], m[2, 1], m[2, 2] = c, -s, s, c
    return m


def rot_z(deg):
    a = math.radians(deg)
    c, s = math.cos(a), math.sin(a)
    m = np.eye(4)
    m[0, 0], m[0, 1], m[1, 0], m[1, 1] = c, -s, s, c
    return m


def move(x, y, z):
    m = np.eye(4)
    m[:3, 3] = x, y, z
    return m


def scale(x, y=None, z=None):
    y = x if y is None else y
    z = x if z is None else z
    return np.diag([x, y, z, 1.0])


def unit(v):
    v = np.asarray(v, float)
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


class Kit:
    def __init__(self):
        self.parts = {}
        self.at = np.eye(4)  # where the next shapes go
        self.stack = []

    # --- placing
    def push(self, m):
        self.stack.append(self.at)
        self.at = self.at @ m
        return self

    def pop(self):
        self.at = self.stack.pop()

    def __enter__(self):
        return self

    def __exit__(self, *_):
        self.pop()

    def add(self, mat, v, n, uv, f):
        """v, n: (k,3), uv: (k,2), f: (t,3) counter-clockwise from outside."""
        v, n = np.asarray(v, float), np.asarray(n, float)
        f = np.asarray(f, np.int64)
        m = self.at
        if m is not None and not np.allclose(m, np.eye(4)):
            v = v @ m[:3, :3].T + m[:3, 3]
            n = unit(n @ np.linalg.inv(m[:3, :3]))
            if np.linalg.det(m[:3, :3]) < 0:
                f = f[:, ::-1]
        self.parts.setdefault(mat, []).append((v.astype(F), n.astype(F), np.asarray(uv, F), f))

    def merge(self, other, m=None, rename=None):
        if m is not None:
            self.push(m)
        for mat, chunks in other.parts.items():
            for v, n, uv, f in chunks:
                self.add((rename or {}).get(mat, mat), v, n, uv, f)
        if m is not None:
            self.pop()

    def arrays(self, mat):
        chunks = self.parts[mat]
        base, faces = 0, []
        for v, _, _, f in chunks:
            faces.append(f + base)
            base += len(v)
        return (np.concatenate([c[0] for c in chunks]), np.concatenate([c[1] for c in chunks]), np.concatenate([c[2] for c in chunks]), np.concatenate(faces))

    def triangles(self):
        return sum(len(c[3]) for chunks in self.parts.values() for c in chunks)

    # --- flat things
    def quad(self, mat, a, b, c, d, uv=None, shift=(0, 0)):
        """Corners counter-clockwise from outside. Without uv, meters from the first corner: u along a-b, v along a-d."""
        p = np.array([a, b, c, d], float)
        n = unit(np.cross(p[1] - p[0], p[3] - p[0]))
        if uv is None:
            u = unit(p[1] - p[0])
            w = np.cross(n, u)
            uv = np.stack([(p - p[0]) @ u + shift[0], (p - p[0]) @ w + shift[1]], 1)
        self.add(mat, p, np.repeat(n[None], 4, 0), uv, [[0, 1, 2], [0, 2, 3]])

    def grid(self, mat, a, b, d, nu, nv, uv=None, bend=None):
        """A sheet of many faces from corner a toward b and d, bent by bend(points) if given."""
        a, b, d = (np.asarray(q, float) for q in (a, b, d))
        s, t = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1))
        s, t = s.ravel(), t.ravel()
        p = a + s[:, None] * (b - a) + t[:, None] * (d - a)
        if uv is None:
            uv = np.stack([s * np.linalg.norm(b - a), t * np.linalg.norm(d - a)], 1)
        else:
            uv = np.array(uv[0]) + np.stack([s, t], 1) * (np.array(uv[1]) - np.array(uv[0]))
        if bend is not None:
            p = bend(p, s, t)
        i = (np.arange(nv)[:, None] * (nu + 1) + np.arange(nu)).ravel()
        f = np.concatenate([np.stack([i, i + 1, i + nu + 2], 1), np.stack([i, i + nu + 2, i + nu + 1], 1)])
        self.add(mat, p, smooth(p, f), uv, f)

    def twin(self, mat, thick=0.0008):
        """The other side of thin sheets, with the same picture."""
        both = []
        for v, n, uv, f in self.parts[mat]:
            back, f = v - n * thick, np.asarray(f)
            # slivers are dropped here on both sides, or the later cleaning could drop them on one
            ok = np.min([np.linalg.norm(np.cross(q[f[:, 1]] - q[f[:, 0]], q[f[:, 2]] - q[f[:, 0]]), axis=1) for q in (v, back)], 0) > 1e-7
            ok &= np.min([np.linalg.norm(q[f[:, i]] - q[f[:, i - 1]], axis=1) for q in (v, back) for i in range(3)], 0) > 3e-5
            both.append(((v, n, uv, f[ok]), (back, -n, uv, f[ok][:, ::-1])))
        self.parts[mat], self.parts['twin-' + mat] = [q for q, _ in both], [q for _, q in both]

    def poly(self, mat, points, normal, uv=None):
        """A flat convex outline."""
        p = np.asarray(points, float)
        n = unit(normal)
        if uv is None:
            t = unit(np.cross([0, 1, 0], n)) if abs(n[1]) < 0.9 else np.array([1.0, 0, 0])
            uv = np.stack([p @ t, p @ np.cross(n, t)], 1)
        f = [[0, i, i + 1] for i in range(1, len(p) - 1)]
        if np.cross(p[1] - p[0], p[2] - p[0]) @ n < 0:
            f = [[a, c, b] for a, b, c in f]
        self.add(mat, p, np.repeat(n[None], len(p), 0), uv, f)

    # --- solids
    def box(self, mat, x0, y0, z0, x1, y1, z1, bevel=0.0, skip='', shift=None):
        """skip leaves faces out, by letter: e w u d s n. Texture coordinates follow the world, so neighbors line up."""
        lo, hi = np.array([min(x0, x1), min(y0, y1), min(z0, z1)], float), np.array([max(x0, x1), max(y0, y1), max(z0, z1)], float)
        c, h = (lo + hi) / 2, (hi - lo) / 2
        bevel = min(bevel, *(h * 0.98))
        sh = np.array(shift if shift is not None else (0, 0), float)
        V, N, U, T = [], [], [], []
        k = 0
        for axis, sign, name in ((0, 1, 'e'), (0, -1, 'w'), (1, 1, 'u'), (1, -1, 'd'), (2, 1, 's'), (2, -1, 'n')):
            if name in skip:
                continue
            n = np.zeros(3)
            n[axis] = sign
            if axis == 1:
                u, w = np.array([1.0, 0, 0]), np.array([0, 0, -1.0 * sign])
            else:
                w = np.array([0, 1.0, 0])
                u = np.cross(w, n)
            hu, hw = abs(u) @ h, abs(w) @ h
            mid = c + n * h[axis]
            if bevel <= 0:
                p = [mid + u * a * hu + w * b * hw for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
                V += p
                N += [n] * 4
                U += [(q @ abs(u) * np.sign(u.sum()) + sh[0], q @ abs(w) * np.sign(w.sum()) + sh[1]) for q in p]
                T += [[k, k + 1, k + 2], [k, k + 2, k + 3]]
                k += 4
            else:
                iu, iw = hu - bevel, hw - bevel
                # the flat middle, and half of each chamfer around it, whose outer edge leans 45 degrees
                ring = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
                inner = [mid + u * a * iu + w * b * iw for a, b in ring]
                half = bevel * 0.2929
                outer = [mid - n * half + u * a * (hu - half) + w * b * (hw - half) for a, b in ring]
                on = [unit(n + u * a * 0.8 + w * b * 0.8) for a, b in ring]
                # one corner per side as well, so long edges keep a clean normal
                p = inner + outer
                V += p
                N += [n] * 4 + on
                U += [(q @ abs(u) * np.sign(u.sum()) + sh[0], q @ abs(w) * np.sign(w.sum()) + sh[1]) for q in p]
                T += [[k, k + 1, k + 2], [k, k + 2, k + 3]]
                for i in range(4):
                    j = (i + 1) % 4
                    T += [[k + i, k + 4 + i, k + 4 + j], [k + i, k + 4 + j, k + j]]
                k += 8
        self.add(mat, V, N, U, T)

    def beam(self, mat, a, b, w, h, bevel=0.0, up=(0, 1, 0)):
        """A box from a to b, w wide and h high."""
        a, b = np.asarray(a, float), np.asarray(b, float)
        d = unit(b - a)
        side = np.cross(d, up)
        if np.linalg.norm(side) < 1e-3:
            side = np.cross(d, (1, 0, 0))
        side = unit(side)
        top = np.cross(side, d)
        m = np.eye(4)
        m[:3, 0], m[:3, 1], m[:3, 2], m[:3, 3] = side, top, -d, (a + b) / 2
        with self.push(m):
            l = np.linalg.norm(b - a)
            self.box(mat, -w / 2, -h / 2, -l / 2, w / 2, h / 2, l / 2, bevel)

    def tube(self, mat, path, r, sides=8, closed=False, caps=True, taper=None):
        """A pipe along points, kept from twisting."""
        p = np.asarray(path, float)
        k = len(p)
        if closed:
            t = unit(np.roll(p, -1, 0) - np.roll(p, 1, 0))
        else:
            t = np.zeros_like(p)
            t[1:-1] = unit(unit(p[2:] - p[1:-1]) + unit(p[1:-1] - p[:-2])) if k > 2 else 0
            t[0], t[-1] = unit(p[1] - p[0]), unit(p[-1] - p[-2])
        a = np.array([0.0, 1, 0]) if abs(t[0][1]) < 0.9 else np.array([1.0, 0, 0])
        x = unit(np.cross(a, t[0]))
        frames = []
        for i in range(k):
            x = unit(x - t[i] * (x @ t[i]))
            frames.append((x, np.cross(t[i], x)))
        ang = np.linspace(0, 2 * math.pi, sides + 1)
        ring = np.stack([np.cos(ang), np.sin(ang)], 1)
        r = np.broadcast_to(np.asarray(r, float), (k,)) if taper is None else r * np.asarray(taper, float)
        X = np.array([f[0] for f in frames])
        Y = np.array([f[1] for f in frames])
        n = ring[None, :, :1] * X[:, None] + ring[None, :, 1:] * Y[:, None]
        # miter: widen at bends
        v = p[:, None] + n * r[:, None, None]
        along = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
        uv = np.stack(np.broadcast_arrays(ang[None, :] * r[:, None], along[:, None]), -1)
        if closed:
            v = np.concatenate([v, v[:1]])
            n = np.concatenate([n, n[:1]])
            uv = np.concatenate([uv, uv[:1] + [0, along[-1] + 0.1]])
            k += 1
        s = sides + 1
        i = (np.arange(k - 1)[:, None] * s + np.arange(sides)).ravel()
        f = np.concatenate([np.stack([i, i + 1, i + s + 1], 1), np.stack([i, i + s + 1, i + s], 1)])
        self.add(mat, v.reshape(-1, 3), n.reshape(-1, 3), uv.reshape(-1, 2), f)
        if caps and not closed:
            for e, sign in ((0, -1), (-1, 1)):
                m = np.repeat(t[e][None] * sign, sides, 0)
                fan = [[0, j, j + 1] if sign > 0 else [0, j + 1, j] for j in range(1, sides - 1)]
                self.add(mat, v[e][:sides], m, ring[:sides] * r[e], fan)

    def lathe(self, mat, profile, sides=24, crease=35.0, arc=360.0):
        """Turns (radius, height) points around the y axis. Bottom to top gives an outer skin."""
        p = np.asarray(profile, float)
        d = unit(np.diff(p, axis=0))
        ln = np.stack([d[:, 1], -d[:, 0]], 1)
        pts, nor = [], []
        for i in range(len(p) - 1):
            for e in (0, 1):
                j = i + (1 if e else -1)
                m = ln[i]
                if 0 <= j < len(ln) and ln[i] @ ln[j] > math.cos(math.radians(crease)):
                    m = unit(ln[i] + ln[j])
                pts.append(p[i + e])
                nor.append(m)
        pts, nor = np.array(pts), np.array(nor)
        ang = np.linspace(0, math.radians(arc), sides + 1)
        c, s = np.cos(ang), np.sin(ang)
        v = np.stack([pts[:, None, 0] * c, np.broadcast_to(pts[:, None, 1], (len(pts), len(c))), -pts[:, None, 0] * s], -1)
        n = np.stack([nor[:, None, 0] * c, np.broadcast_to(nor[:, None, 1], (len(pts), len(c))), -nor[:, None, 0] * s], -1)
        along = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
        along = np.repeat(along, 2)[1:-1]
        uv = np.stack(np.broadcast_arrays(ang[None] * max(p[:, 0].max(), 1e-3), along[:, None]), -1)
        w = sides + 1
        f = []
        for i in range(0, len(pts), 2):
            j = i * w + np.arange(sides)
            if pts[i][0] > 1e-6:
                f.append(np.stack([j, j + 1, j + w + 1], 1))
            if pts[i + 1][0] > 1e-6:
                f.append(np.stack([j, j + w + 1, j + w], 1))
        self.add(mat, v.reshape(-1, 3), n.reshape(-1, 3), uv.reshape(-1, 2), np.concatenate(f))

    def extrude(self, mat, outline, z0, z1, bevel=0.0, caps=True):
        """A flat outline in x and y, counter-clockwise, pulled from z0 to z1. Corners sharper than 40 degrees stay sharp."""
        p = np.asarray(outline, float)
        k = len(p)
        e = np.roll(p, -1, 0) - p
        en = unit(np.stack([e[:, 1], -e[:, 0]], 1))
        run = np.concatenate([[0], np.cumsum(np.linalg.norm(e, axis=1))])
        V, N, U, T = [], [], [], []
        for i in range(k):
            j = (i + 1) % k
            na = unit(en[i] + en[i - 1]) if en[i] @ en[i - 1] > 0.76 else en[i]
            nb = unit(en[i] + en[j]) if en[i] @ en[j] > 0.76 else en[i]
            b = len(V)
            V += [(*p[i], z0), (*p[j], z0), (*p[j], z1), (*p[i], z1)]
            N += [(*na, 0), (*nb, 0), (*nb, 0), (*na, 0)]
            U += [(run[i], z0), (run[i + 1], z0), (run[i + 1], z1), (run[i], z1)]
            T += [[b, b + 1, b + 2], [b, b + 2, b + 3]]
        self.add(mat, V, N, U, T)
        if caps:
            from mathutils.geometry import tessellate_polygon
            tri = np.array(tessellate_polygon([[(*q, 0) for q in p]]))
            a = p[tri]
            area = (a[:, 1, 0] - a[:, 0, 0]) * (a[:, 2, 1] - a[:, 0, 1]) - (a[:, 1, 1] - a[:, 0, 1]) * (a[:, 2, 0] - a[:, 0, 0])
            tri[area < 0] = tri[area < 0][:, ::-1]
            self.add(mat, np.c_[p, np.full(k, z1)], np.tile([0, 0, 1.0], (k, 1)), p, tri)
            self.add(mat, np.c_[p, np.full(k, z0)], np.tile([0, 0, -1.0], (k, 1)), p, tri[:, ::-1])


def ball(w, mat, r, at=(0, 0, 0), sides=16, squash=(1, 1, 1)):
    t, u = np.meshgrid(np.linspace(0, np.pi, sides // 2 + 2), np.linspace(0, 2 * np.pi, sides + 1))
    v = np.stack([np.sin(t) * np.cos(u), np.cos(t), np.sin(t) * np.sin(u)], -1)
    n = unit(v.reshape(-1, 3) / np.array(squash, float))
    v = v.reshape(-1, 3) * r * np.array(squash) + np.array(at)
    a, b = sides + 1, sides // 2 + 2
    i, j = np.meshgrid(np.arange(a - 1), np.arange(b - 1), indexing='ij')
    q = (i * b + j).ravel()
    f = np.concatenate([np.stack([q, q + 1, q + b + 1], 1), np.stack([q, q + b + 1, q + b], 1)])
    t = v[f]
    if np.einsum('ij,ij->i', np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), t.mean(1) - v.mean(0)).sum() < 0:
        f = f[:, ::-1]
    w.add(mat, v, n, np.zeros((len(v), 2)), f)


def smooth(p, f):
    n = np.zeros_like(p)
    fn = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]])
    for i in range(3):
        np.add.at(n, f[:, i], fn)
    return unit(n)


def bend(points, r, steps=5):
    """Rounds the corners of a path, the way pipes and conduits turn."""
    p = [np.asarray(q, float) for q in points]
    out = [p[0]]
    for a, b, c in zip(p, p[1:], p[2:]):
        u, v = unit(a - b), unit(c - b)
        cos = np.clip(u @ v, -1, 1)
        if cos < -0.999:
            out.append(b)
            continue
        half = math.acos(cos) / 2
        d = min(r / math.tan(half), np.linalg.norm(a - b) * 0.49, np.linalg.norm(c - b) * 0.49)
        rr = d * math.tan(half)
        mid = b + unit(u + v) * (rr / math.sin(half))
        s, e = b + u * d - mid, b + v * d - mid
        ang = math.acos(np.clip(unit(s) @ unit(e), -1, 1))
        for t in np.linspace(0, 1, steps + 1):
            out.append(mid + (s * math.sin((1 - t) * ang) + e * math.sin(t * ang)) / math.sin(ang))
    out.append(p[-1])
    return out


def sag(a, b, drop, steps=14):
    """A cable hanging between two points."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    t = np.linspace(0, 1, steps + 1)[:, None]
    p = a + (b - a) * t
    p[:, 1] -= (4 * t * (1 - t))[:, 0] * drop
    return p


def circle(r, k, cx=0.0, cy=0.0, start=0.0):
    a = np.linspace(0, 2 * math.pi, k, endpoint=False) + start
    return np.stack([cx + r * np.cos(a), cy + r * np.sin(a)], 1)


def rounded(w, h, r, k=4, cx=0.0, cy=0.0):
    """A rectangle with round corners, counter-clockwise."""
    out = []
    for sx, sy, s in ((1, -1, -90), (1, 1, 0), (-1, 1, 90), (-1, -1, 180)):
        for a in np.linspace(0, 90, k + 1):
            t = math.radians(s + a)
            out.append((cx + sx * (w / 2 - r) + r * math.cos(t), cy + sy * (h / 2 - r) + r * math.sin(t)))
    return np.array(out)
