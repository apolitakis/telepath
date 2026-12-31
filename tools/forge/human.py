"""A body: the MakeHuman base mesh (CC0), bent into a person by its shapes. Meters, y up, facing +z, feet on the ground.

Bones are our own: joints sit where the base mesh marks them, weights come from Blender's heat.
"""
import functools
import json
import numpy as np

HOME = 'out/forge/fonts/makehuman'
F = np.float32


@functools.lru_cache(None)
def base():
    d = json.load(open(f'{HOME}/public/data/models/human_full_size.json'))
    v = np.array(d['vertices'], float).reshape(-1, 3)
    uvs = np.array(d['uvs'][0], float).reshape(-1, 2)
    f, i, out, uvf, mat = d['faces'], 0, [], [], []
    while i < len(f):
        t = f[i]
        k = 4 if t & 1 else 3
        i += 1
        face = f[i:i + k]
        i += k
        m = f[i] if t & 2 else 0
        i += 1 if t & 2 else 0
        if t & 4:
            i += 1
        u = f[i:i + k] if t & 8 else [0] * k
        i += k if t & 8 else 0
        if t & 16:
            i += 1
        if t & 32:
            i += k
        if t & 64:
            i += 1
        if t & 128:
            i += k
        out.append(face if k == 4 else face + [face[2]])
        uvf.append(u if k == 4 else u + [u[2]])
        mat.append(m)
    names = [m['DbgName'] for m in d['materials']]
    return v, np.array(out), uvs, np.array(uvf), np.array(mat), names, d['metadata']['joint_pos_idxs']


@functools.lru_cache(None)
def shapes():
    names = sorted(json.load(open(f'{HOME}/src/json/targets/target-list.json'))['targets'])
    a = np.memmap(f'{HOME}/public/data/targets/targets.bin', np.int16, 'r', shape=(len(names), 19158 * 3))
    return {n.replace('data/targets/', '').replace('.target', ''): i for i, n in enumerate(names)}, a


def shape(v, name, much):
    index, a = shapes()
    return v + np.asarray(a[index[name]], float).reshape(-1, 3) * 1e-3 * much


def person(mix):
    """mix: {shape: how much}. Returns points in meters."""
    v = base()[0]
    for k, much in mix.items():
        v = shape(v, k, much)
    v = v * 0.1
    ground = v[base()[1][base()[4] == base()[5].index('body')].ravel()][:, 1].min()
    return v - [0, ground, 0]


def group(*names):
    """Faces (of four corners) of the base mesh's named parts."""
    _, f, _, uvf, mat, all_names, _ = base()
    keep = np.isin(mat, [all_names.index(n) for n in names])
    return f[keep], uvf[keep]


def joint(v, name):
    return v[base()[6][name]].mean(0)


# name: (parent, starts at, ends at)
BONES = {
    'hips': (None, 'pelvis.L____head', 'spine05____tail'), 'spine': ('hips', 'spine04____head', 'spine03____tail'), 'chest': ('spine', 'spine02____head', 'neck01____head'),
    'neck': ('chest', 'neck01____head', 'neck03____tail'), 'head': ('neck', 'head____head', 'head____tail'),
}
for s in 'LR':
    BONES |= {
        f'clavicle.{s}': ('chest', f'clavicle.{s}____head', f'clavicle.{s}____tail'), f'arm.{s}': (f'clavicle.{s}', f'upperarm01.{s}____head', f'lowerarm01.{s}____head'),
        f'fore.{s}': (f'arm.{s}', f'lowerarm01.{s}____head', f'wrist.{s}____head'), f'hand.{s}': (f'fore.{s}', f'wrist.{s}____head', f'metacarpal2.{s}____tail'),
        f'thigh.{s}': ('hips', f'upperleg01.{s}____head', f'lowerleg01.{s}____head'), f'shin.{s}': (f'thigh.{s}', f'lowerleg01.{s}____head', f'foot.{s}____head'),
        f'foot.{s}': (f'shin.{s}', f'foot.{s}____head', f'toe2-1.{s}____head'), f'toes.{s}': (f'foot.{s}', f'toe2-1.{s}____head', f'toe2-3.{s}____tail'),
        f'eye.{s}': ('head', f'eye.{s}____head', f'eye.{s}____tail'),
    }
    for k in range(1, 6):
        for j in range(1, 4):
            BONES[f'finger{k}-{j}.{s}'] = (f'hand.{s}' if j == 1 else f'finger{k}-{j - 1}.{s}', f'finger{k}-{j}.{s}____head', f'finger{k}-{j}.{s}____tail')
