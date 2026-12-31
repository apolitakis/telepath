"""A measured human body in numbers: the MakeHuman base, its targets, clothes and hair, all CC0.

Everything here is in meters, y up, facing +z, feet at 0, arms held a little away from the body.
"""
import gzip, itertools, json, struct
import numpy as np

class Pack:
    def __init__(self, path):
        b = gzip.open(path).read(); n = struct.unpack('<I', b[4:8])[0]; j = json.loads(b[8:8 + n]); self.meta = j['meta']; at = 8 + n + (-(8 + n) % 4); kinds = {'Uint32Array': '<u4', 'Uint16Array': '<u2', 'Uint8Array': 'u1', 'Float32Array': '<f4'}
        # The first array may start on the next multiple of 4 or right away: the total length says which.
        end = max(a['offset'] + a['length'] * np.dtype(kinds[a['type']]).itemsize for a in j['arrays']); at = len(b) - end if 0 <= len(b) - end - (8 + n) < 8 else at
        for a in j['arrays']: setattr(self, a['name'], np.frombuffer(b, kinds[a['type']], a['length'], at + a['offset']))

class Source:
    def __init__(self, ara, mpfb):
        self.ara, self.mpfb = ara, mpfb; self.base = Pack(f'{ara}/base.pack')
        self.catalog = json.load(open(f'{ara}/catalog.json')); self.P = self.base.positions.reshape(-1, 3).astype(np.float64); self.F = self.base.faceVerts.reshape(-1, 4); self.FT = self.base.faceUVs.reshape(-1, 4); self.UV = self.base.uvs.reshape(-1, 2)
        import glob, os; root = f'{mpfb}/targets/'; self.files = {os.path.relpath(f, root)[:-10]: f for f in glob.glob(root + '**/*.target.gz', recursive=True)}; self.kept = {}
        self.groups = json.load(open(f'{mpfb}/mesh_metadata/basemesh_vertex_groups.json'))
        self.around = [[int(c.split('/')[0]) - 1 for c in l.split()[1:]] for l in open(f'{mpfb}/3dobjs/base.obj') if l.startswith('f ')]
        self.rig = json.load(open(f'{mpfb}/rigs/standard/rig.game_engine.json')); self.rig_weights = json.load(open(f'{mpfb}/rigs/standard/weights.game_engine.json'))['weights']
    def target(self, name, much=1.):
        if name not in self.kept: a = np.array([l.split() for l in gzip.open(self.files[name], 'rt') if l.strip() and l[0] != '#'], np.float64).reshape(-1, 4); self.kept[name] = a[:, 0].astype(int), a[:, 1:]
        i, d = self.kept[name]; return i, d * much
    def group(self, name):
        g = self.groups[name]; out = []
        for a in g: out += range(a[0], a[1] + 1) if isinstance(a, (list, tuple)) else [a]
        return np.array(out)

def mix(value, names, stops):
    """How much of each named stop a number between them takes."""
    out = {}
    for (a, x), (b, y) in itertools.pairwise(zip(names, stops)):
        if x <= value <= y: k = (value - x) / (y - x); out = {a: 1 - k, b: k}; break
    return {k: v for k, v in out.items() if v > 1e-4}

class Human:
    """gender 0 woman to 1 man, age in years, the rest 0 to 1 with .5 in the middle. race: shares of asian, caucasian, african."""
    def __init__(self, src, gender=1., age=30., muscle=.5, weight=.5, height=.5, proportions=.6, race=None, shape=None, seed=1, uneven=1.):
        self.src = src; P = src.P.copy(); race = race or {'asian': 1.}
        g = {k: v for k, v in (('female', 1 - gender), ('male', gender)) if v > 1e-4}; a = mix(age, ('child', 'young', 'old'), (12, 25, 90)); three = lambda n, v: mix(v, (f'min{n}', f'average{n}', f'max{n}'), (0, .5, 1))
        m, w = three('muscle', muscle), three('weight', weight); h = {'maxheight': max(0, height * 2 - 1), 'minheight': max(0, 1 - height * 2)}; p = {'idealproportions': max(0, proportions * 2 - 1), 'uncommonproportions': max(0, 1 - proportions * 2)}
        use = {}
        for (gn, gv), (an, av) in itertools.product(g.items(), a.items()):
            for rn, rv in race.items(): use[f'macrodetails/{rn}-{gn}-{an}'] = rv * gv * av
            for (mn, mv), (wn, wv) in itertools.product(m.items(), w.items()):
                k = gv * av * mv * wv; use[f'macrodetails/universal-{gn}-{an}-{mn}-{wn}'] = k
                for hn, hv in h.items(): use[f'macrodetails/height/{gn}-{an}-{mn}-{wn}-{hn}'] = k * hv
                for pn, pv in p.items(): use[f'macrodetails/proportions/{gn}-{an}-{mn}-{wn}-{pn}'] = k * pv
        use |= shape or {}
        # Nobody's two halves are the same.
        r = np.random.default_rng(seed)
        for n in src.files:
            if n.split('/')[0] in ('eyes', 'cheek', 'ears') and '/l-' in n and n.endswith(('-incr', '-up', '-in', '-down')): use[n] = use.get(n, 0) + max(0, r.normal() * .10 * uneven); use[n.replace('/l-', '/r-')] = use.get(n.replace('/l-', '/r-'), 0) + max(0, r.normal() * .10 * uneven)
        for n in ('nose/nose-trans-in', 'nose/nose-trans-out', 'mouth/mouth-trans-in', 'mouth/mouth-trans-out', 'head/head-trans-in'): use[n] = use.get(n, 0) + max(0, r.normal() * .08 * uneven)
        self.missing = [n for n, v in use.items() if v > 1e-4 and n not in src.files]
        for n, v in use.items():
            if v > 1e-4 and n in src.files: i, d = src.target(n, v); np.add.at(P, i, d)
        self.raw = P; body = src.group('body'); self.floor = P[body, 1].min(); self.P = (P - [0, self.floor, 0]) * .1
        self.tall = self.P[body, 1].max()
        self.bones = {n: dict(parent=b['parent'] or None, head=self.joint(b['head']), tail=self.joint(b['tail'])) for n, b in src.rig.items()}
        n = len(P); names = list(src.rig); W = np.zeros((n, len(names)), np.float32)
        for k, name in enumerate(names):
            for i, v in src.rig_weights[name]: W[i, k] = v
        W[:, names.index('Root')] = 0; s = W.sum(1); W[s == 0, names.index('pelvis')] = 1; self.W = W / W.sum(1, keepdims=True); self.names = names
    def joint(self, e):
        i = e['vertex_indices'] if e['strategy'] == 'MEAN' else self.src.group(e['cube_name']); return self.P[i].mean(0)
    def part(self, group):
        """Faces of one part of the base: corner positions by vertex number, quads, and where each lies in its picture."""
        inside = np.zeros(len(self.P), bool); inside[self.src.group(group)] = True
        if group.startswith('helper'): f = [x + x[:1] if len(x) == 3 else x for x in self.src.around]; f = np.array(f); return f[inside[f].all(1)], None
        keep = inside[self.src.F].all(1); return self.src.F[keep], self.src.FT[keep]
    def wear(self, name):
        """Clothes, hair and eyes follow the body by the three points that each of their own hangs from."""
        p = Pack(f'{self.src.ara}/proxies/{name}.pack'); scale = np.ones(3)
        for k, (a, b, d) in enumerate(p.meta['scale']): scale[k] = abs(self.raw[a, k] - self.raw[b, k]) / d
        refs, w = p.refs.reshape(-1, 3), p.weights.reshape(-1, 3); q = (self.raw[refs] * w[..., None]).sum(1) + p.offsets.reshape(-1, 3) * scale
        weights = (self.W[refs] * np.abs(w)[..., None]).sum(1); weights /= np.maximum(weights.sum(1, keepdims=True), 1e-6)
        F = [f[:s] for f, s in zip(p.faceVerts.reshape(-1, 4), p.faceSizes)]; T = [f[:s] for f, s in zip(p.faceUVs.reshape(-1, 4), p.faceSizes)]
        return dict(p=(q - [0, self.floor, 0]) * .1, f=F, ft=T, uv=p.uvs.reshape(-1, 2), w=weights, hide=getattr(p, 'deleteVerts', np.zeros(0, int)), look=p.meta.get('material', {}))
