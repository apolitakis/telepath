"""Puts a person together: skin, cloth and hard parts become one shape with one set of pictures, hung on bones."""
import hashlib
import json
import os
import sys
import time
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bake  # noqa: E402
import glb  # noqa: E402
from bake import F  # noqa: E402
from human import BONES  # noqa: E402
from kit import smooth  # noqa: E402
from prop import TMP, fewer, picture  # noqa: E402


def triangles(f):
    t = np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]]) if f.shape[1] == 4 else f
    return t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]


class Person:
    def __init__(self, rig, pose):
        self.rig, self.ms = rig, rig.matrices(pose)
        self.parts = []

    def cloth(self, mat, v, f, w, rest=None, keep=None, share=1.0):
        """A sheet in its final pose. rest: the same sheet before it was worn, which unwraps cleanly. keep: which faces. share: how many triangles stay."""
        t = triangles(f if keep is None else f[keep])
        used, inv = np.unique(t, return_inverse=True)
        t = inv.reshape(-1, 3)
        v, rest, w = np.asarray(v, float)[used], None if rest is None else np.asarray(rest, float)[used], w[used]
        if share < 1:
            k, t = fewer(v, np.round(smooth(v, t) * 127), (v if rest is None else rest)[:, :2] * 0.2, t, share, 0.004)
            v, rest, w = v[k], None if rest is None else rest[k], w[k]
        self.parts.append((mat, v, smooth(v, t)[t], t, w, v if rest is None else rest))
        return self

    def hard(self, kit, bone, posed=False):
        """Things that don't bend, built around the body as it was before the pose, carried by one bone."""
        m = self.ms[bone]
        for mat in kit.parts:
            a, n, _, f = kit.arrays(mat)
            v, nc, f, _ = bake.weld(np.asarray(a, float), n[f], f, np.zeros(len(f)))
            w = np.zeros((len(v), len(self.rig.names)), F)
            w[:, self.rig.names.index(bone)] = 1
            self.parts.append((mat, v if posed else v @ m[:3, :3].T + m[:3, 3], nc if posed else nc @ m[:3, :3].T, f, w, v))

    def finish(self, name, age, size, eyes, scale=None, near=0.02, bevel=0.0012, shift=True):
        t0 = time.time()
        names = list(dict.fromkeys(p[0] for p in self.parts))
        V, N, T, M, W, R, at = [], [], [], [], [], [], 0
        for k, (mat, v, nc, f, w, rest) in enumerate(self.parts):
            V.append(v), N.append(nc), T.append(f + at), M.append(np.full(len(f), names.index(mat))), W.append(w), R.append(rest)
            at += len(v)
        V, N, T, M, W, R = (np.concatenate(x) for x in (V, N, T, M, W, R))
        big = np.array([(scale or {}).get(n, 1.0) for n in names])[M]
        kept = f"{TMP}/{name}-uv-{hashlib.sha1(R.round(4).tobytes() + big.tobytes() + str(size).encode()).hexdigest()[:12]}.npy"
        os.makedirs(TMP, exist_ok=True)
        if os.path.exists(kept):
            uv = np.load(kept)
        else:
            uv = bake.unwrap(R, T, size, angle=70, big=big)
            np.save(kept, uv)
        print(f'{name}: {len(T)} triangles, {len(V)} points, unwrapped after {time.time() - t0:.0f} s', flush=True)
        s = bake.Skin(V, N, T, M, names, uv, size, bevel=bevel, near=near, wide=0.25, samples=8)
        s.R = (R[T[s.tri]] * s.w[:, :, None]).sum(1).astype(F)
        s.W = (W[T[s.tri]] * s.w[:, :, None]).sum(1).astype(F)
        s.bones = self.rig.names
        age(s)
        pics = s.pictures()
        # the four strongest bones of each point
        top = np.argsort(-W, 1)[:, :4]
        k = np.take_along_axis(W, top, 1)
        k = k / k.sum(1, keepdims=True)
        q = np.round(k * 255).astype(int)
        q[:, 0] += 255 - q.sum(1)
        p, n, u, g, j, q = glb.corners(V, N, T, uv, (top, q))
        heads = np.array([self.ms[b][:3, :3] @ self.rig.head[b] + self.ms[b][:3, 3] for b in self.rig.names])
        bones = (self.rig.names, [self.rig.names.index(BONES[b][0]) if BONES[b][0] else -1 for b in self.rig.names], heads)
        os.makedirs('src/lab/art/forge/people', exist_ok=True)
        whole = glb.write(f'src/lab/art/forge/people/{name}.glb', name, [(p, n, u, g, j, q)], pics, {'color': 84, 'normal': 84, 'orm': 78}, bones)
        used, h = fewer(p, n, u, g, 0.12, 0.05)
        small = {a: x.resize((size // 4, size // 4)) for a, x in pics.items()}
        far = glb.write(f'src/lab/art/forge/people/{name}-far.glb', name, [(p[used], n[used], u[used], h, j[used], q[used])], small, None, bones)
        print(f'{len(g)} triangles, {whole / 1e6:.2f} MB; far {len(h)}, {far / 1e6:.2f} MB; {time.time() - t0:.0f} s', flush=True)
        np.savez(f'out/forge/people/{name}.npz', v=p[used], n=n[used] / 127.0, f=h)  # its shadow, for the corner's light
        json.dump({'triangles': len(g), 'bytes': whole}, open(f'{TMP}/{name}.json', 'w'))
        for i, (eye, look, lens) in enumerate(eyes):
            picture(f'out/forge/look/{name}-{i}.png', [(V, N, T, uv, pics, 4.0)], eye, look, lens, (900, 1000), 16)
        print(f'done after {time.time() - t0:.0f} s')
        return s
