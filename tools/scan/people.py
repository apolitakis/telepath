"""The people of the city: python tools/scan/people.py <scans> <pictures of surfaces> <out folder> <who ...>"""
import glob, hashlib, importlib.util, os, sys, time
import bpy, cv2
import numpy as np
import hair as H
import shoes as F
import tailor as T
import wear as W
from human import Human, Source
from person import Person, Plates, collapse, far, slim, srgb
SCANS, ART, OUT = sys.argv[1:4]
ARA = f'{SCANS}/np/ara3d-data/package/assets'; MPFB = os.path.dirname(importlib.util.find_spec('anny').origin) + '/data/mpfb2'; FONT = f'{SCANS}/fonts'
unit, V = W.unit, lambda *a: np.array(a, float)
linear = lambda a: np.where(a <= .04045, a / 12.92, np.power((a + .055) / 1.055, 2.4))
def read(p): return cv2.cvtColor(cv2.imread(p, cv2.IMREAD_COLOR), cv2.COLOR_BGR2RGB).astype(np.float32) / 255

CLOTHS = ('poly_wool_herringbone', 'rough_linen', 'denim_fabric_05', 'jogging_melange')
def threads(scan):
    """A cloth of Poly Haven as light and dark round 1, without its blotches, and its bumps."""
    c, n = (read(f'{SCANS}/ph/cloth/{scan}_{x}.jpg') for x in ('Diffuse', 'nor_gl')); g = linear(c) @ np.array([.21, .72, .07], np.float32); return g / cv2.GaussianBlur(g, (0, 0), 160, borderType=cv2.BORDER_REFLECT), n * 2 - 1
def cloth(o, name, scan, size, rough=(1., 0.), tint=(1, 1, 1), bump=1., px=1024):
    """A scanned cloth as a material whose places are meters over size. A cloth of Poly Haven comes in gray, and takes its color from tint and lay."""
    if scan in CLOTHS:
        g, n = threads(scan); s = read(f'{SCANS}/ph/cloth/{scan}_arm.jpg'); c, n, s = (cv2.resize(a, (k, k), interpolation=cv2.INTER_AREA) for a, k in ((srgb(np.clip(g * .5, 0, 1))[..., None].repeat(3, 2), px), (n * .5 + .5, px), (s, px // 2)))
        o.material(name, color=c, normal=n, orm=np.stack([s[..., 0], np.clip(s[..., 1] * rough[0] + rough[1], 0, 1), np.zeros_like(s[..., 0])], -1), tint=tint, bump=bump); o.materials[name]['size'] = size; return
    c, n, s = (cv2.resize(read(f'{ART}/{scan}{x}'), (px, px), interpolation=cv2.INTER_AREA) for x in ('.webp', '_n.jpg', '_s.webp')); o.material(name, color=c, normal=n[..., :], orm=np.stack([s[..., 0], np.clip(s[..., 1] * rough[0] + rough[1], 0, 1), np.zeros((px, px), np.float32)], -1), tint=tint, bump=bump); o.materials[name]['size'] = size
def lay(o, name, p, f, color=(1, 1, 1), most=None, w=None, only=None, fine=None, soft=0):
    """Cloth in place: flattened for its picture, thinned to most triangles, and shaded as the fine cloth was. fine: that cloth, when it was thinned before. soft: flattens a smoother copy, for cloth too lumpy to lie flat in large pieces."""
    full = (fine[0], W.normals(fine[0], W.tris(fine[1]))) if fine else None
    if most:
        t = W.tris(f); full = p, W.normals(p, t); p, f = thin(p, f, most)
    vi, t, uv = W.cloth_uv(W.smooth(p, f, soft) if soft else p, f); q = p[vi]; o.add(name, q, t, uv / o.materials[name]['size'], w, color, only=only)
    if full: n = o.parts[-1]['n']; m = full[1][W.cKDTree(full[0]).query(q)[1]]; k = (m * n).sum(1) > .5; n[k] = m[k]
    return q
def hangs(o): o.parts[-1]['skirt'] = True
def thin(p, f, most):
    t = W.tris(f)
    if len(t) <= most: return p, t
    me = bpy.data.meshes.new('t'); me.from_pydata(p.tolist(), [], t.tolist()); ob = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(ob); m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = most / len(t); e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); q = e.to_mesh(); out = np.array([v.co for v in q.vertices]), np.array([list(x.vertices) for x in q.polygons]); e.to_mesh_clear(); bpy.data.objects.remove(ob, do_unlink=True); return out
def proxy(o, h, wear, material, color=(1, 1, 1), keep=None, puff=0.):
    q = h.wear(wear) if isinstance(wear, str) else wear; a, b, t = [], [], []; at = {}
    for f, g in zip(q['f'], q['ft']):
        if keep is not None and not keep[f].all(): continue
        ids = []
        for x, y in zip(f, g):
            if (x, y) not in at: at[x, y] = len(a); a.append(x); b.append(y)
            ids.append(at[x, y])
        t += [(ids[0], ids[i], ids[i + 1]) for i in range(1, len(ids) - 1) if len({ids[0], ids[i], ids[i + 1]}) == 3]
    uv = q['uv'][b].copy(); uv[:, 1] = 1 - uv[:, 1]; p = q['p'][a]; o.add(material, p, t, uv, q['w'][a], color)
    if puff: o.parts[-1]['p'] = p + o.parts[-1]['n'] * puff

def hung(p, f, b, **k):
    """The same cloth hangs the same way every time, so it's only worked out once."""
    d = hashlib.sha1(open(W.__file__, 'rb').read()[:0] + p.tobytes() + repr(sorted((n, v.tobytes() if isinstance(v, np.ndarray) else v) for n, v in k.items() if n != 'solid')).encode() + (k['solid'][0].tobytes() if k.get('solid') else b'')).hexdigest()[:16]; at = f'/tmp/hung-{d}.npy'
    if not os.path.exists(at): np.save(at, W.hang(p, f, b, **k))
    return np.load(at)
def arms_of(h, s): return [f'hand_{s}'] + [n for n in h.names if n.endswith('_' + s) and n.split('_')[0] in ('thumb', 'index', 'middle', 'ring', 'pinky')]
def crotch(b): q = b.P[np.unique(b.suit)]; return q[(np.abs(q[:, 0]) < .012) & (q[:, 1] > .4), 1].min()
def skirt(o, *names):
    """What hangs below the hips swings with the legs at its sides and with the hips in the middle. Left to the nearest leg, it would tear open along the middle."""
    b = o.body; at = b.names.index; legs_ = [i for i, n in enumerate(b.names) if n.startswith(('thigh', 'calf', 'foot', 'ball'))]; top = crotch(b) + .16
    for q in o.parts:
        if not (q.get('skirt') or q['m'] in names) or np.ptp(q['w'], axis=0).max() < 1e-6: continue
        # Shoes and turn-ups share a picture with the coat's trim, and stay with the leg.
        p = q['p']; on = (p[:, 1] > (-1 if q.get('skirt') or o.name == 'passer' else .24)) & (p[:, 1] < top + .01); w = q['w'].copy(); k = np.clip((top - p[:, 1]) / .16, 0, 1); k = k * k * (3 - 2 * k); a = np.clip(np.abs(p[:, 0]) / .085, 0, 1); a = a * a * (3 - 2 * a); new = np.zeros_like(w); new[:, at('thigh_l')] = a * (p[:, 0] > 0); new[:, at('thigh_r')] = a * (p[:, 0] <= 0); new[:, at('pelvis')] = 1 - a
        old = w.copy(); w = old * (1 - k[:, None]) + new * k[:, None]; q['w'] = np.where(on[:, None], w, old)
def suit(o, ease=.012, along=.13, round_=.08, bend=.25, levels=2, neck=.05, cuff=.93, ankle=.86, hold=None, seed=1):
    b, h = o.body, o.h; nk = b.bone('neck_01'); cuts = [(nk[0] + [0, neck, 0], (0, 1, -.25), ['neck_01', 'head', 'spine_03', 'clavicle_l', 'clavicle_r'])]
    for s in 'lr': f = b.bone('lowerarm_' + s); cuts.append((f[0] + (f[1] - f[0]) * cuff, unit(f[1] - f[0]), ['lowerarm_' + s, *arms_of(h, s)])); c = b.bone('calf_' + s); cuts.append((c[0] + (c[1] - c[0]) * ankle, unit(c[1] - c[0]), ['calf_' + s, 'foot_' + s, 'ball_' + s]))
    p, f = W.shell(b, cuts, ease, levels); pin = np.zeros(len(p)); [pin.__setitem__(r, 1) for r in W.rims(f)]
    # Slack cloth sinks between the legs, and then a web of it opens when they part. So it's held where they meet.
    low = crotch(b); pin = np.maximum(pin, .97 * np.exp(-(p[:, 0] / .030) ** 2) * np.exp(-(np.maximum(np.abs(p[:, 1] - low - .01) - .05, 0) / .02) ** 2))
    if hold: pin = np.maximum(pin, hold(p))
    return hung(p, f, b, along=along, round_=round_, bend=bend, pin=pin, seed=seed), f

# ---------- heads ----------

# Where the skins keep head, hands and neck, and where they go in a person's own picture: left, top, right, bottom, of 1.
SKIN = [((.635, .165, .995, .865), (0., 0., 1., .527), True), ((0., .785, .77, 1.), (0., .53, 1., .815), False), ((0., 0., .76, .19), (0., .82, .76, 1.), False)]
def skin_uv(uv):
    """Moves places from the whole body's picture to the person's own. Gives -1 where the skin isn't kept."""
    v = np.c_[uv[:, 0], 1 - uv[:, 1]]; out = np.full(uv.shape, -1.); 
    for (a, b, c, d), (e, f, g, h), turned in SKIN:
        k = (v[:, 0] >= a) & (v[:, 0] <= c) & (v[:, 1] >= b) & (v[:, 1] <= d); x, y = (v[k, 0] - a) / (c - a), (v[k, 1] - b) / (d - b)
        if turned: x, y = y, 1 - x
        out[k] = np.c_[e + x * (g - e), f + y * (h - f)]
    return out
def skin(o, name, size=2048, tone=(1, 1, 1), rough=.44, makeup=None):
    a = read(f'{ARA}/textures/skin_{name}.jpg'); n = a.shape[0]; full = np.zeros((size, size, 3), np.float32) + a[100, 1000]; r = np.random.default_rng(5)
    for (x0, y0, x1, y1), (e, f, g, h), turned in SKIN:
        c = a[int(y0 * n):int(y1 * n), int(x0 * n):int(x1 * n)]; c = np.rot90(c) if turned else c; w, t = int((g - e) * size), int((h - f) * size); full[int(f * size):int(f * size) + t, int(e * size):int(e * size) + w] = cv2.resize(c, (w, t), interpolation=cv2.INTER_LANCZOS4)
    # Pores: small pits at random, larger where a face has them, over what the photograph already shows.
    lum = full.mean(-1); fine = lum - cv2.GaussianBlur(lum, (0, 0), 5); dots = np.zeros((size, size), np.float32); k = r.integers(0, size, (90000, 2)); dots[k[:, 0], k[:, 1]] = r.uniform(.4, 1, len(k)); pores = cv2.GaussianBlur(dots, (0, 0), 1.3) * 9; cells = cv2.GaussianBlur(r.normal(size=(size, size)).astype(np.float32), (0, 0), 2.2) * 3; high = fine * 5.5 - pores * .55 + cells * .22; gy, gx = np.gradient(high); nn = np.stack([-gx * .9, gy * .9, np.ones_like(gx)], -1); nn /= np.linalg.norm(nn, axis=-1, keepdims=True)
    red = np.clip((full[..., 0] - full[..., 1]) * 3 - .75, 0, 1); hairy = np.clip((.42 - cv2.GaussianBlur(lum, (0, 0), 14)) * 5, 0, 1); ro = np.clip(rough + cells * .05 - red * .10 + hairy * .3 + fine * .6, .2, .9); c = linear(full) * np.array(tone, np.float32) * (1 - np.clip(pores, 0, 1) * .10)[..., None] * (1 + cv2.GaussianBlur(r.normal(size=(size, size)).astype(np.float32), (0, 0), 30)[..., None] * 2.0 * np.array([.5, 1, 1], np.float32))
    o.material('skin', color=srgb(c), normal=nn * .5 + .5, orm=np.stack([np.ones_like(ro), ro, np.zeros_like(ro)], -1), bump=.55)
def gloss(o, h, p, t, uv):
    """Skin shines where a face is oily: forehead, nose, cheekbones, chin and lips. The photograph doesn't say so."""
    e = h.wear('eyes_high-poly')['p']; m = e.mean(0); wide = np.abs(e[:, 0] - m[0]).mean(); orm = o.materials['skin']['orm']; size = orm.shape[0]; w = np.zeros(len(p))
    for x, y, r, k in ((0, .048, .034, 1.), (0, .012, .012, .8), (0, -.030, .011, 1.), (1.15, -.026, .017, 1.), (-1.15, -.026, .017, 1.), (0, -.066, .015, 1.2), (0, -.098, .013, .6), (1., .013, .008, .6), (-1., .013, .008, .6)):
        near = np.exp(-(((p[:, 0] - m[0] - x * wide) ** 2 + (p[:, 1] - m[1] - y) ** 2) / r ** 2)) * (p[:, 2] > m[2] - .03); w = np.maximum(w, near * k)
    spot = np.zeros((size, size), np.float32)
    for q, k in zip(uv[t], w[t].mean(1)):
        if k > .02: cv2.fillConvexPoly(spot, np.round(np.c_[q[:, 0] * size, q[:, 1] * size] * 16).astype(np.int32), float(k), cv2.LINE_8, 4)
    spot = cv2.GaussianBlur(spot, (0, 0), 9); orm[..., 1] = np.clip(orm[..., 1] - spot * .17, .20, .95)
CUTS = {
    'officer': (H.swept, H.FRONT(.058, .052, .026), dict(shades=[((.20, .195, .19), 5), ((.34, .335, .33), 3), ((.05, .047, .045), 3)]), .38),
    'passer': (H.bob, H.FRONT(.062, .052), dict(shades=[((.012, .010, .011), 5), ((.022, .017, .016), 2)]), .30),
    'courier': (lambda s, r, few: H.bob(s, r, few, part=.030, low=-.085, fringe=-.030, sweep=-1.5), H.FRONT(.060, .050), dict(shades=[((.66, .55, .40), 5), ((.80, .72, .58), 3), ((.46, .35, .22), 2)], roots=((.035, .024, .016), .16)), .36),
    'clerk': (H.coiled, H.FRONT(.056, .050), dict(shades=[((.010, .008, .008), 4), ((.020, .016, .014), 1)], coil=.07), .45),
    'agent': (H.swept, H.FRONT(.060, .050, .030), dict(shades=[((.014, .013, .013), 5), ((.030, .028, .027), 2)]), .26),
    'you': (H.ruffled, H.FRONT(.060, .046), dict(shades=[((.012, .010, .010), 5), ((.024, .019, .017), 2)]), .36),
    'cook': (H.cropped, H.FRONT(.066, .040), dict(shades=[((.24, .24, .24), 5), ((.40, .40, .40), 3), ((.03, .03, .03), 3)]), .45)}
def hair(o, h, who, brow):
    """The cut, the brows, and the dark of the roots on the skin below."""
    cut, line, pic, rough = CUTS[who]; r = np.random.default_rng(7); s = H.Scalp(o, h, line); s.press = getattr(o, 'press', None); color, normal = H.picture(**pic); shade = np.array(pic['shades'][-1][0] if 'roots' not in pic else pic['roots'][0], np.float32); o.material('hair', color=color, normal=normal, rough=rough, cut=.40, both=True); o.material('hair brow', color=color, normal=normal, rough=.6, cut=.24, both=True, tint=(.5, .5, .5) if 'roots' not in pic else (.34, .26, .19))
    print(f'{who}: {cut(s, r, False).add(o)} triangles of hair'); o.few = Person.__new__(Person); o.few.parts, o.few.h, o.few.mesh = [], h, o.mesh; print(cut(s, r, True).add(o.few), 'from afar'); H.brows(s, h.wear('eyebrows_' + brow), rgba(f'{ARA}/textures/eyebrows_{brow}.png')[..., 3], r).add(o, 'hair brow')
    k = next(x for x in o.parts if x['m'] == 'skin'); deep = s.over(k['p']); w = np.clip(deep / .007 + .25, 0, 1) * (k['p'][:, 1] > s.eye[1] - .09); a = o.materials['skin']['color']; n = a.shape[0]; m = np.zeros((n, n), np.float32)
    for c, z in zip(k['uv'][k['t']], w[k['t']].mean(1)):
        if z > .02: cv2.fillConvexPoly(m, np.round(c * n * 16).astype(np.int32), float(z), cv2.LINE_8, 4)
    m = cv2.GaussianBlur(m, (0, 0), 6) * (.80 + .20 * np.clip(cv2.GaussianBlur(r.normal(size=(n, n)).astype(np.float32), (0, 0), 1.2) * 4, -1, 1)); o.materials['skin']['color'] = a * (1 - m[..., None] * .9) + srgb(shade * 1.3) * m[..., None] * .9
def rounded(p, f, uv):
    """Rounds a head once more. f: quads, uv: a place per corner of each."""
    me = bpy.data.meshes.new('h'); me.from_pydata(p.tolist(), [], [list(map(int, dict.fromkeys(q))) for q in f]); l = me.uv_layers.new(); l.uv.foreach_set('vector', np.concatenate([[uv[i, q.tolist().index(v)] for v in dict.fromkeys(q.tolist())] for i, q in enumerate(f)]).astype(np.float32).ravel()); ob = bpy.data.objects.new('h', me); bpy.context.scene.collection.objects.link(ob); m = ob.modifiers.new('s', 'SUBSURF'); m.levels = 1; m.uv_smooth = 'PRESERVE_BOUNDARIES'; e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); q = e.to_mesh(); n = len(q.loops); vi = np.empty(n, np.int32); q.loops.foreach_get('vertex_index', vi); w = np.empty(n * 2, np.float32); q.uv_layers[0].uv.foreach_get('vector', w); w = w.reshape(-1, 2).astype(float); P = np.array([v.co for v in q.vertices]); q.calc_loop_triangles(); T = np.array([t.loops for t in q.loop_triangles]); e.to_mesh_clear(); bpy.data.objects.remove(ob, do_unlink=True)
    _, first, back = np.unique(np.c_[vi, (w * 30000).round()], axis=0, return_index=True, return_inverse=True); return P[vi[first]], back.ravel()[T], w[first]
def head(o, h, below, hands=True, fine=True, arm=.72):
    """The head and neck down to a height, and the hands up to the wrist."""
    f, ft = h.part('body'); uv = h.src.UV[ft]; new = skin_uv(uv.reshape(-1, 2)).reshape(uv.shape); ok = (new >= 0).all((1, 2)); y = h.P[f][:, :, 1]; names = np.array(h.names); who = names[o.body.who[f]]; up = ok & (y.min(1) > below) & ((y.min(1) > o.body.bone('neck_01')[0][1] - .10) | (np.abs(h.P[f][:, :, 0]).max(1) < .09)) & np.isin(who, ['head', 'neck_01', 'spine_03', 'clavicle_l', 'clavicle_r', 'upperarm_l', 'upperarm_r']).all(1)
    p, t, q = rounded(h.P, f[up], new[up]) if fine else (None, None, None); e = h.wear('eyes_high-poly')['p'].mean(0)
    if fine: near = np.linalg.norm((p - e - [0, -.03, 0]) * [1, .75, 1], axis=1); p, t, q = collapse(p, t, q, min(1, 17000 / len(t)), .25 + .7 * np.maximum(np.clip((.105 - near) / .03, 0, 1), np.linalg.norm(np.c_[np.abs(p[:, 0]), p[:, 1:]] - [.070, e[1] - .015, e[2] - .070], axis=1) < .045))
    used = np.unique(t); at = np.full(len(p), -1); at[used] = np.arange(len(used)); o.add('skin', p[used], at[t], q[used], only=['head', 'neck_01', 'spine_03', 'clavicle_l', 'clavicle_r']); gloss(o, h, p[used], at[t], q[used])
    if hands:
        k = np.zeros(len(f), bool)
        for s in 'lr': k |= np.isin(who, [f'lowerarm_{s}', *arms_of(h, s)]).all(1)
        k &= ok
        for s in 'lr': a = o.body.bone('lowerarm_' + s); k &= ~(np.isin(who, [f'lowerarm_{s}']).any(1) & (((h.P[f].mean(1) - (a[0] + (a[1] - a[0]) * arm)) @ unit(a[1] - a[0])) < 0))
        key = {}; T, U, I = [], [], []
        for a, b in zip(f[k], new[k]):
            ids = []
            for v, w in zip(a, b):
                c = (int(v), round(float(w[0]), 5), round(float(w[1]), 5))
                if c not in key: key[c] = len(I); I.append(v); U.append(w)
                ids.append(key[c])
            T += [(ids[0], ids[1], ids[2]), (ids[0], ids[2], ids[3])]
        T = np.array(T); T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]; o.add('skin', h.P[I], T, U, h.W[I])
def rgba(path, shade=None, size=None):
    a = cv2.cvtColor(cv2.imread(path, cv2.IMREAD_UNCHANGED), cv2.COLOR_BGRA2RGBA).astype(np.float32) / 255
    if size: a = cv2.resize(a, (size, size), interpolation=cv2.INTER_AREA)
    # The color runs on under the holes, so that edges don't pick up the background.
    m = a[..., 3:] ** 2 + 1e-4; c = cv2.GaussianBlur(a[..., :3] * m, (0, 0), 12) / cv2.GaussianBlur(m, (0, 0), 12)[..., None]; a[..., :3] = a[..., :3] * a[..., 3:] + c * (1 - a[..., 3:])
    if shade is not None:
        l = linear(a[..., :3]).mean(-1); a[..., :3] = srgb((np.clip(l / (np.average(l, weights=a[..., 3]) + 1e-6), 0, 3) ** .7)[..., None] * np.array(shade, np.float32))
    return a
def features(o, h, eyes='darkbrown', brow='eyebrow001', lash='eyelashes02'):
    o.material('eyes', color=np.where(rgba(f'{ARA}/textures/eyes_{eyes}.png')[..., 3:] > .5, rgba(f'{ARA}/textures/eyes_{eyes}.png')[..., :3], .8)[::2, ::2], rough=.06, metal=0.); q = h.wear('eyes_high-poly'); a = rgba(f'{ARA}/textures/eyes_{eyes}.png')[..., 3]; n = a.shape[0]
    solid = [i for i, t in enumerate(q['ft']) if a[np.clip(((1 - q['uv'][t][:, 1]) * n).astype(int), 0, n - 1), np.clip((q['uv'][t][:, 0] * n).astype(int), 0, n - 1)].mean() > .5]; q['f'], q['ft'] = [q['f'][i] for i in solid], [q['ft'][i] for i in solid]; proxy(o, h, q, 'eyes')
    o.material('lash', color=rgba(f'{ARA}/textures/eyelashes_{lash}.png', (.004, .003, .003)), rough=.7, cut=.35, both=True); proxy(o, h, f'eyelashes_{lash}', 'lash'); hair(o, h, o.name, brow)

# ---------- coats ----------

def rain_on(o, name, tint, rough=.32, size=.42, px=1024, scan='plastic', drops=1.3, dim=.10):
    """A coated cloth with rain standing on it, as a picture that repeats every size meters."""
    import relief as R
    s = R.Sheet(size, size, px / size / 1000 + 1e-6, (1, 1, 1), rough=rough); g = read(f'{ART}/{scan}_s.webp')[..., 1]; f = R.finish(s, cv2.resize(g, (512, 512)), rain=drops, wear=0., seed=4, dim=dim); n = min(s.h, px); cut = lambda a: cv2.resize(a[:n, :n], (px, px))
    r = cut(f['orm']); r[..., 2] = 0; o.material(name, color=srgb(np.clip(cut(f['color']), 0, 1) * .9), normal=cut(f['normal']) * .5 + .5, orm=r, tint=tint, both=True, bump=.55); o.materials[name]['size'] = size
def without(p, f, at, gone):
    """Leaves out the faces that `gone` names, from their middles as seen from `at`."""
    k = gone(np.array([p[list(q)].mean(0) for q in f]) - at); return [q for q, x in zip(f, k) if not x]
def coat(o, length=.62, flare=.10, ease=.022, along=.07, round_=.05, hem=.22, bend=.35, collar=(.035, .055), cuff=.97, levels=2, waist=None, seed=2, steps=80, neck=(.030, -.30), spread=1., apart=None, over=None):
    """A coat to the knee or so. length: how far it reaches below the hip. hem: how much wider than it hangs its lower edge is cut."""
    b, h = o.body, o.h; J = b.bone; nk, hip = J('neck_01')[0], J('pelvis')[0][1] + .02; trunk = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r', 'ball_l', 'ball_r']
    cuts = [(nk + [0, neck[0], 0], (0, 1, neck[1]), ['neck_01', 'head', 'spine_03', 'clavicle_l', 'clavicle_r']), (V(0, hip, 0), (0, -1, 0), trunk)]
    for s in 'lr': f = J('lowerarm_' + s); cuts.append((f[0] + (f[1] - f[0]) * cuff, unit(f[1] - f[0]), ['lowerarm_' + s, *arms_of(h, s)]))
    p, f = W.shell(b, cuts, ease, levels); loops = W.rims(f); low = min(loops, key=lambda l: p[l][:, 1].mean()); top = max(loops, key=lambda l: p[l][:, 1].mean()); step = .016; n = int(length / step); mid = p[low].mean(0); wide = unit((p[low] - mid) * [1, 0, 1]); first = len(p)
    ring = p[low]; oval = mid + (ring - mid) * [1, 0, 1]
    p, f, _ = W.grow(p, f, low, [lambda q, i=i: q * [1, 0, 1] + [0, hip - step * i, 0] + wide * (flare * (i / n) ** 1.1 + .012 * min(i / 6, 1)) for i in range(1, n + 1)])
    # The collar stands up, then falls over itself.
    ct = p[top].mean(0); cw = unit((p[top] - ct) * [1, .15, 1]); up, fall = collar; rows = [lambda q, i=i: q + [0, up * i / 3, 0] + cw * .004 * i for i in range(1, 4)] + [lambda q, i=i: q + [0, up - fall * (i / 4) ** 1.3, 0] + cw * (.012 + .020 * np.sin(min(i / 2.2, 1) * np.pi / 2) + .004 * i) * spread for i in range(1, 5)]
    p, f, _ = W.grow(p, f, top, rows if fall else rows[:3]); y = p[:, 1]; r = np.where(np.arange(len(p)) >= first, round_ + hem * np.clip((hip - y) / length, 0, 1) ** .8, round_); al = np.where((np.arange(len(p)) >= first), 0., along); pin = np.zeros(len(p)); pin[top] = 1; pin[np.arange(len(p)) > len(p) - len(top) * len(rows if fall else rows[:3]) - 1] = 1
    for l in loops:
        if l is not low and l is not top: pin[l] = .9
    if waist: k = np.exp(-((y - waist) / .02) ** 2); r = r * (1 - k); pin = np.maximum(pin, (k > .6) * .97)
    if apart: q, f = opened(p, f, *apart); i = W.cKDTree(p).query(q)[1]; p, al, r, pin = q, al[i], r[i], pin[i]
    q = hung(p, f, b, along=al, round_=r, bend=bend, pin=pin, seed=seed, steps=steps, **(dict(solid=(np.concatenate([b.P, over[0]]), np.concatenate([W.tris(b.suit), W.tris(over[1]) + len(b.P)]))) if over else {}))
    # The halves of a slit stay on their own sides, or the wind would tear them where they cross.
    if apart: k = np.sign(p[:, 0]); need = .006 * np.clip((apart[1] - p[:, 1]) / .05, 0, 1) * (p[:, 2] < 0) * (np.abs(q[:, 0]) < .1); q[:, 0] += k * np.maximum(need - q[:, 0] * k, 0) * (need > 0)
    return q, f, top
def opened(p, f, front, slit):
    """Cuts a coat open. front: height and half the gap at the top and at the bottom. slit: how high the one at the back reaches."""
    import bmesh
    me = bpy.data.meshes.new('o'); me.from_pydata(p.tolist(), [], [list(map(int, q)) for q in f]); bm = bmesh.new(); bm.from_mesh(me); (y0, w0), (y1, w1) = front
    def knife(at, n, near): g = [x for x in bm.faces if near(x.calc_center_median())]; bmesh.ops.bisect_plane(bm, geom=list({e for x in g for e in x.edges} | {v for x in g for v in x.verts} | set(g)), plane_co=at, plane_no=n, dist=1e-5)
    for k in (1, -1): d = unit(V(k * (w1 - w0), y1 - y0, 0)); knife((k * w0, y0, 0), (d[1], -d[0], 0), lambda c: c.z > .01 and -.03 < c.x * k < .30)
    bmesh.ops.delete(bm, geom=[x for x in bm.faces if (c := x.calc_center_median()).z > .01 and abs(c.x) < w0 + (w1 - w0) * (y0 - c.y) / (y0 - y1)], context='FACES')
    knife((0, 0, 0), (1, 0, 0), lambda c: c.z < 0 and c.y < slit + .04 and abs(c.x) < .08); cut = [e for e in bm.edges if all(abs(v.co.x) < 2e-5 and v.co.z < 0 and v.co.y < slit for v in e.verts)]; bmesh.ops.split_edges(bm, edges=cut)
    for v in bm.verts:
        if abs(v.co.x) < 2e-5 and v.co.z < 0 and v.co.y < slit and v.link_faces: v.co.x += np.sign(v.link_faces[0].calc_center_median().x) * .003
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bm.verts.index_update(); out = np.array([v.co for v in bm.verts]), [[v.index for v in x.verts] for x in bm.faces]; bm.free(); bpy.data.meshes.remove(me); return out
def like(o, name, color):
    """What a cloth's tint comes to once its picture is under it, for the parts that are drawn."""
    m = o.materials[name]; return tuple(linear(m['color'][::8, ::8]).reshape(-1, 3).mean(0) * np.array(color) * np.array(m.get('tint', (1, 1, 1))))
def trunk(b, low=-.46, r=.16):
    J = b.bone; return T.Pipe((0, J('neck_01')[0][1], J('spine_03')[0][2]), (0, J('pelvis')[0][1] + low, J('spine_03')[0][2]), (0, 0, 1), r)
def pulled(r, arm=.17, waist=.36, high=.0045, wide=.008, back=True):
    """What arms do to the cloth on a trunk: pulls that fan out from the armpit over chest and blade, and slack above the waist."""
    out = []
    for k in (1, -1):
        fan = lambda n, t0, t1, up: [(arm + r.normal(0, .006), k * (t0 + r.normal(0, 3)), arm + up + .052 * i + r.normal(0, .010), k * (t1 + r.normal(0, 9)), high * r.uniform(.6, 1.3), wide * r.uniform(.7, 1.3), r.normal(0, .010)) for i in range(n)]
        out += fan(3, 80, 42, -.060) + (fan(3, 102, 146, -.040) if back else [])
        out += [(waist - .034 + .027 * i + r.normal(0, .006), k * (122 + r.normal(0, 16)), waist - .012 + .018 * i + r.normal(0, .010), k * (56 + r.normal(0, 22)), high * r.uniform(.5, 1.2), wide * r.uniform(.8, 1.3), r.normal(0, .010)) for i in range(3)]
    return out
def parts(o, p, f):
    """The cloth of the trunk and of each limb on its own, so that a seam on one never lands on another."""
    b = o.body; w = b.weights(p); g = [list(map(int, q)) for q in f]; arm = {s: w[:, [b.names.index(n + s) for n in ('upperarm_', 'lowerarm_', 'hand_')]].sum(1) for s in 'lr'}; leg = {s: w[:, [b.names.index(n + s) for n in ('thigh_', 'calf_', 'foot_')]].sum(1) for s in 'lr'}; of = lambda k: surface(p, [q for q in g if k[q].all()]); y = o.body.bone('pelvis')[0][1]; out = {'trunk': of(arm['l'] + arm['r'] < .62)}
    for s, k in (('l', 1), ('r', -1)):
        if (arm[s] > .3).sum() > 50: out['arm_' + s] = of(arm[s] > .25)
        if (leg[s] > .5).sum() > 50: out['leg_' + s] = of((leg[s] > .4) & (p[:, 0] * k > -.005))
    return out
def worn(o, p, f, seed, arms=True, body=None, legs=False, high=.0045, wide=.009, cuff=True, pipe=None, front=False):
    """Puts the folds of wearing on a garment."""
    b = o.body; r = np.random.default_rng(seed); L = []
    for s in 'lr':
        if arms: q, e = T.limb(b, 'arm', s); L.append((q, T.arm_folds(r, e, q.long * .97, high, wide, cuff), T.limb_mask(b, 'arm', s)))
        if legs: q, e = T.limb(b, 'leg', s); L.append((q, T.leg_folds(r, e, q.long * .92, high * 1.1, wide * 1.15, front), T.limb_mask(b, 'leg', s)))
    if body: L.append((pipe or trunk(b), body, T.trunk_mask(b)))
    return T.finer(o, p, f, L)
def ends(o, P, near, kind, at, base, name, tall=.022, off=.0012, draw=None, parts=2, **k):
    """Clean ends for both sleeves or both legs. at: how far down the lower bone the cloth was cut."""
    for s in 'lr':
        q, _ = T.limb(o.body, kind, s); l = o.body.bone(('lowerarm_' if kind == 'arm' else 'calf_') + s); z = (l[0] + (l[1] - l[0]) * at - q.a) @ q.d; T.ring(P, near[f'{kind}_{s}'], q, z - tall, z + .004, base, name, draw, parts, off=off, put=dict(only=[('lowerarm_' if kind == 'arm' else 'calf_') + s]), **k)
def legs(o, name, color, most=9000, top=.98, along=.12, round_=.07, seed=3, ankle=.90):
    """Trousers, of which only what a coat leaves open is kept."""
    p, f = suit(o, along=along, round_=round_, levels=1, ankle=ankle, seed=seed); p, f = worn(o, p, f, seed, arms=False, legs=True, high=.005, wide=.010); y = p[:, 1]; f = [q for q in f if max(y[v] for v in q) < o.h.tall * top and all(abs(p[v][0]) < .30 for v in q)]; used = np.unique(np.concatenate([np.array(q) for q in f])); at = {v: i for i, v in enumerate(used)}; fine = p[used], [[at[v] for v in x] for x in f]; q, g = thin(*fine, most); lay(o, name, q, g, color, fine=fine); return parts(o, q, g)
def surface(p, f): return W.BVHTree.FromPolygons([W.Vector(v) for v in W.B(p)], [list(map(int, t)) for t in W.tris(f)])

DARK, PALE, SIGN = (.030, .032, .036), (.55, .54, .50), (.62, .17, .02)
def guard(S, chief=False):
    h = Human(S, gender=0, age=51, muscle=.60, weight=.50, height=.70, race={'caucasian': .55, 'asian': .45}, seed=52, shape={'head/head-age-incr': .25}) if chief else Human(S, gender=1, age=34, muscle=.72, weight=.58, height=.57, race={'asian': .7, 'caucasian': .3}, seed=3); o = Person(h, 'officer' if chief else 'guard'); b = o.body; J = lambda n: b.bone(n)
    cloth(o, 'cloth', 'denim_fabric_05', .27, (1.0, -.12), (.115, .120, .135), 1., 768); cloth(o, 'rubber', 'rubber', .35, (.8, 0.), (.55, .55, .55), .7, 512)
    p, f = suit(o, along=.13, round_=.07, bend=.22, neck=.02 if chief else .05); more = .010 if chief else 0.
    if chief: rain_on(o, 'coat', (.085, .074, .078), .30, dim=.04); pc, fc, _ = coat(o, .46, .10, .026, .06, .05, hem=.30, collar=(.004, .0), seed=15); t0 = trunk(b, -.13); pc, fc = worn(o, pc, fc, 71, body=pulled(np.random.default_rng(71), high=.0060, wide=.011, waist=.36), high=.0055, wide=.0095, pipe=t0); fc = without(pc, fc, J('neck_01')[0], lambda m: (m[:, 1] > -.03) & (np.hypot(m[:, 0], m[:, 2]) < .13)); p = W.under(p, f, pc, fc, .008)
    P = Plates(o, 'armor', read(f'{ART}/paint_s.webp')[::2, ::2, 1], 2048, rain=.8); P.hard = True; chest = ['spine_01', 'spine_02', 'spine_03', 'clavicle_l', 'clavicle_r', 'pelvis']
    lo, hi = J('spine_01')[0], J('neck_01')[0]; at = lambda t: lo + (hi - lo) * t; c0, c1 = V(0, lo[1], .0), V(0, hi[1], .0); L = c1[1] - c0[1]
    dark, web = dict(color=DARK, rough=.46), dict(color=(.028, .029, .030), rough=.85)
    spine = np.isin(b.names, ['pelvis', 'spine_01', 'spine_02', 'spine_03']); soft = lambda q: (lambda w: w / w.sum(1, keepdims=True))(b.weights(q) * spine + 1e-6 * spine)
    # Vest: webbing over the whole trunk, hard plates on top of it.
    def vest(s): s.weave(12, .7); [s.groove([(x, 0), (x, 1)], 1.2, 1.) for x in np.linspace(.04, .96, 13)]
    if not chief: P.put(W.plate(b, chest, c1, c0, (0, 0, 1), (88, 88), (0.16, 0.90), .030, .012, (34, 22), .04, 2.), 'vest front', vest, base=web, w=soft, rain=0, wear=.2); P.put(W.plate(b, chest, c1, c0, (0, 0, -1), (88, 88), (0.10, 0.90), .030, .012, (34, 22), .04, 2.), 'vest front', w=soft)
    def front(s):
        s.lift(s.box(.07, .05, .93, .60, 22), 2.6, .7).lift(s.box(.30, .66, .70, .95, 14), 2.0, .6); s.groove([(.5, .05), (.5, .60)], 1.6, 1.8).groove([(.07, .34), (.38, .34), (.46, .42), (.54, .42), (.62, .34), (.93, .34)], 1.8, 2.); s.vent(.36, .72, .64, .90, 5)
        s.paint([(.10, .44), (.31, .44), (.31, .54), (.10, .54)], PALE, .5).write('夜警', JP, .205, .49, 31, (.03, .03, .03)); s.write('07', LATIN, .80, .49, 34, PALE); [s.bolt(x, y) for x in (.11, .89) for y in (.10, .56)]; s.paint([(.62, .115), (.88, .115), (.88, .135), (.62, .135)], SIGN)
        [s.paint([(.62 + i * .044, .15), (.64 + i * .044, .15), (.625 + i * .044, .20), (.605 + i * .044, .20)], SIGN) for i in range(6)]
    P.put(W.plate(b, chest, c1, c0, (0, 0, 1), (52, 52), (0.08, 0.64), .045 + more, .016, (34, 30), .13, 2.2, bulge=.010, taper=(.86, 1.), lift=lambda u, v: .010 * np.exp(-(u / .16) ** 2) * (1 - v)), 'chest', front, base=dark, w='spine_03')
    def rear(s): s.lift(s.box(.10, .08, .90, .92, 26), 2.6, .7).lift(s.box(.36, .16, .64, .84, 8), 3., .6); s.vent(.40, .22, .60, .55, 9); s.write('NIGHT WATCH', LATIN, .5, .66, 13, PALE); [s.bolt(x, y) for x in (.16, .84) for y in (.14, .86)]
    P.put(W.plate(b, chest, c1, c0, (0, 0, -1), (50, 50), (0.05, 0.64), .045 + more, .016, (30, 28), .12, 2.2, bulge=.006), 'back', rear, base=dark, w='spine_03')
    def belly(s): [s.groove([(0, y), (1, y)], 2.4, 2.2) for y in (.33, .66)]; [s.lift(s.box(.08, y, .92, y + .22, 8), 1.6, .5) for y in (.055, .39, .72)]
    if not chief: P.put(W.plate(b, chest, c1, c0, (0, 0, 1), (46, 46), (0.63, 0.95), .040, .012, (26, 16), .08, 2.), 'belly', belly, base=dark)
    def groin(s): s.lift(s.box(.14, .10, .86, .80, 14), 2.2, .7).groove([(.14, .42), (.86, .42)], 1.6, 1.6)
    if not chief: P.put(W.plate(b, ['pelvis', 'spine_01', 'thigh_l', 'thigh_r'], V(0, J('pelvis')[0][1] + .06, 0), V(0, J('pelvis')[0][1] - .14, .02), (0, 0, 1), (30, 30), (.0, .98), .034, .010, (18, 18), .16, 2., taper=(1.1, .55)), 'groin', groin, base=dark, w='pelvis')
    for k, s in () if chief else ((1, 'l'), (-1, 'r')): P.put(W.plate(b, ['pelvis', 'spine_01', 'thigh_' + s], V(k * .03, J('pelvis')[0][1] + .04, 0), V(k * .06, J('pelvis')[0][1] - .20, 0), V(k, 0, .15), (46, 46), (0, 1), .034, .010, (20, 20), .16, 2.2, bulge=.008, taper=(1., .9)), 'hip', lambda d: d.lift(d.box(.10, .08, .90, .90, 16), 2.2, .7).groove([(.10, .5), (.90, .5)], 1.6, 1.6).bolt(.2, .2).bolt(.8, .2), base=dark)
    # Belt with pouches.
    hip0, hip1 = V(0, J('pelvis')[0][1] - .02, 0), V(0, J('pelvis')[0][1] + .14, 0); hips = ['pelvis', 'spine_01', 'thigh_l', 'thigh_r']
    def belt(s): s.weave(8, .5); s.lift(s.box(.46, .1, .54, .9, 6), 3., .5, (.10, .10, .105), .35, .8); s.groove([(.5, .1), (.5, .9)], 1.4, 1.5); [s.lift(s.box(x, .15, x + .02, .85, 3), 2.2, .4, (.06, .06, .06), .5, .3) for x in (.2, .3, .7, .8)]
    if chief: hull = parts(o, pc, fc)['trunk']; at = t0.a[1] - hip0[1] - .125; T.ring(P, hull, t0, at, at + .052, web, 'belt', belt, 1, off=.0045, n=73, grow=4, put=dict(w='pelvis', rain=.3, wear=.3))
    else: P.put(W.plate(b, hips, hip1, hip0, (0, 0, 1), (179.5, 179.5), (.0, .28) if chief else (.22, .50), .030 + more * 1.4, .010, (64, 8), 0., 1.6), 'belt', belt, base=web, w='pelvis', rain=.3, wear=.3); hull = b.hull(hips)
    def pouch(s): s.lift(s.box(.03, .02, .97, .46, 10), 2.4, .8).groove([(.03, .47), (.97, .47)], 1.6, 1.6).lift(s.box(.40, .36, .60, .58, 5), 2.2, .5, (.05, .05, .05), .5); s.groove([(.08, .06), (.92, .06), (.92, .94), (.08, .94)], .9, .7, True)
    for i, (deg, w, tall, deep) in enumerate(((-64, .085, .13, .035), (150, .13, .12, .045)) if chief else ((52, .085, .13, .035), (84, .10, .15, .045), (-58, .075, .12, .03), (-92, .11, .16, .05), (150, .13, .12, .045), (-150, .13, .12, .045))):
        d = V(np.sin(np.radians(deg)), 0, np.cos(np.radians(deg))); y = hip0[1] + (.10 if chief else .055); q = hull.ray_cast(W.Vector(W.B(V(0, y, 0))), W.Vector(W.B(d)), .5); r = q[3] if q[0] is not None else .17; P.put(W.block(V(0, y - .03, 0) + d * (r + (.030 if chief else .034)), np.cross([0, 1, 0], d), (0, 1, 0), (w, tall, deep), puff=.006), 'pouch' if tall < .14 else 'pouch wide', pouch, base=web, w='pelvis', rain=.3, wear=.3)
    # Arms and legs. The outside of an arm faces out and up.
    for s, k in (('l', 1), ('r', -1)):
        ua, la, th, ca = (J(n + s) for n in ('upperarm_', 'lowerarm_', 'thigh_', 'calf_')); out = V(k, .55, -.05)
        def pauldron(d): d.lift(d.box(.10, .08, .90, .66, 16), 2.4, .7).lift(d.box(.16, .74, .84, .94, 8), 1.8, .6).groove([(.10, .36), (.9, .36)], 1.6, 1.6); d.paint([(.16, .43), (.84, .43), (.84, .50), (.16, .50)], SIGN if s == 'l' else PALE); d.bolt(.2, .18).bolt(.8, .18)
        P.put(W.plate(b, ['upperarm_' + s, 'clavicle_' + s, 'lowerarm_' + s], ua[0] - (ua[1] - ua[0]) * .10, ua[1], out, (84, 84), (.0, .56), .036 + more, .014, (28, 22), .16, 2.2, bulge=.010, taper=(1.02, .84)), 'pauldron ' + s, pauldron, base=dark, only=['upperarm_' + s])
        def fore(d): d.lift(d.box(.12, .08, .88, .92, 14), 2.2, .6).lift(d.box(.34, .16, .66, .66, 8), 2.4, .5).groove([(.12, .74), (.88, .74)], 1.6, 1.6).bolt(.24, .84).bolt(.76, .84); d.vent(.40, .24, .60, .42, 4)
        P.put(W.plate(b, ['lowerarm_' + s], la[0], la[1], out * V(1, 1, 1) + V(0, 0, .15), (92, 92), (.10, .92), .030 + more, .010, (26, 24), .12, 2., taper=(1.04, .92)), 'forearm', fore, base=dark, only=['lowerarm_' + s])
        def elbow(d): d.lift(d.ring(.5, .5, 26), 2.6, .7).lift(d.ring(.5, .5, 13), 1.6, .5).bolt(.5, .5, 4)
        P.put(W.plate(b, ['lowerarm_' + s, 'upperarm_' + s], ua[0] + (ua[1] - ua[0]) * .86, la[0] + (la[1] - la[0]) * .16, V(k * .35, .1, -1), (62, 62), (0, 1), .030 + more, .010, (18, 16), .2, 2., bulge=.012), 'elbow', elbow, base=dark)
        def thigh(d): d.lift(d.box(.10, .06, .90, .62, 18), 2.4, .7).lift(d.box(.18, .70, .82, .94, 10), 2., .6).groove([(.10, .30), (.45, .30), (.55, .38), (.90, .38)], 1.7, 1.7).bolt(.18, .13).bolt(.82, .13); d.write('N-07', LATIN, .5, .50, 15, PALE)
        if not chief: P.put(W.plate(b, ['thigh_' + s], th[0], th[1], V(k * .55, 0, 1), (66, 66), (.24, .80), .040, .014, (26, 26), .14, 2.2, bulge=.006, taper=(1., .9)), 'thigh', thigh, base=dark, only=['thigh_' + s])
        def knee(d): d.lift(d.box(.16, .14, .84, .86, 24), 3., .9).lift(d.box(.28, .36, .72, .64, 10), 2.2, .6).groove([(.16, .28), (.84, .28)], 1.5, 1.4).groove([(.16, .72), (.84, .72)], 1.5, 1.4)
        P.put(W.plate(b, ['thigh_' + s, 'calf_' + s], th[0] + (th[1] - th[0]) * .84, ca[0] + (ca[1] - ca[0]) * .18, V(k * .08, 0, 1), (64, 64), (0, 1), .038, .014, (24, 22), .22, 2.2, bulge=.018), 'knee', knee, base=dict(color=(.045, .047, .05), rough=.6))
        def shin(d): d.lift(d.box(.14, .05, .86, .95, 16), 2.2, .7).lift([(.40, .10), (.60, .10), (.56, .86), (.44, .86)], 3., .8).groove([(.14, .66), (.86, .66)], 1.6, 1.7).bolt(.24, .14).bolt(.76, .14).bolt(.24, .86).bolt(.76, .86)
        P.put(W.plate(b, ['calf_' + s], ca[0], ca[1], V(k * .10, 0, 1), (84, 84), (.16, .93), .030, .012, (28, 30), .10, 2.2, taper=(.96, .88), lift=lambda u, v: .012 * np.exp(-(u / .2) ** 2) * (1 - v * .5)), 'shin', shin, base=dark, only=['calf_' + s])
        for t0, t1, bone, off in () if chief else ((.52, .60, 'thigh_' + s, .026), (.40, .46, 'calf_' + s, .020), (.62, .70, 'lowerarm_' + s, .018)): x = J(bone); P.put(W.plate(b, [bone], x[0], x[1], V(0, 0, -1) if 'arm' not in bone else -out, (110, 110), (t0, t1), off, .004, (28, 7), 0., 1.4), 'strap', lambda d: d.weave(6, .5), base=web, only=[bone], rain=0, wear=.1)
    # Boots and gloves.
    o.material('boots', color=linearless(f'{ARA}/textures/outfit_shoes03.jpg', 1.5), rough=.38, metal=0.); proxy(o, h, 'shoes_shoes03', 'boots')
    hf, _ = h.part('body'); hand = np.isin(b.who, [h.names.index(n) for s in 'lr' for n in arms_of(h, s)]); near = np.zeros(len(h.P), bool)
    for s in 'lr': a = J('lowerarm_' + s); near |= ((h.P - (a[0] + (a[1] - a[0]) * .80)) @ unit(a[1] - a[0]) > 0) & np.isin(b.who, [h.names.index('lowerarm_' + s), *np.nonzero([n in arms_of(h, s) for n in h.names])[0]])
    gf = hf[near[hf].all(1)]; used, back = np.unique(gf, return_inverse=True); g = h.P[used]; gt = back.reshape(gf.shape); g = g + W.normals(g, W.tris(gt)) * .0028; g = W.smooth(g, gt, 2); vi, t, uv = W.cloth_uv(g, gt); o.add('rubber', g[vi], t, uv / .35, h.W[used][vi], (.42, .42, .44))
    for s, k in (('l', 1), ('r', -1)):
        x = J('hand_' + s); m1 = J('middle_01_' + s)[0]; ax = unit(m1 - x[0]); up = unit(np.cross(ax, V(0, 0, 1)) * -k); up = up if up[1] > 0 or up[0] * k > 0 else -up
        P.put(W.block(x[0] + (m1 - x[0]) * .62 + up * .012, np.cross(up, ax) * 1, ax, (.066, .058, .010), (10, 8), .2, .005), 'hand', lambda d: d.lift(d.box(.12, .12, .88, .88, 8), 1.8, .5).groove([(.12, .5), (.88, .5)], 1.4, 1.2), base=dark, w='hand_' + s)
    # Head: a hood of cloth, a hard collar, and the helmet.
    e = h.wear('eyes_high-poly')['p'].mean(0); c = V(0, e[1] + .012, J('head')[0][2] + .028); size = V(.098, .134, .122)
    hd = 'head'; nk = ['neck_01', 'spine_03', 'head', 'clavicle_l', 'clavicle_r']; n0, n1 = J('neck_01')
    o.mesh = 'helmet' if chief else 'guard'
    hoodf = hf[(np.isin(b.who[hf], [h.names.index(n) for n in ('neck_01', 'head', 'spine_03')]).all(1)) & (h.P[hf][:, :, 1].max(1) < e[1] - .02)]; used, back = np.unique(hoodf, return_inverse=True); g = h.P[used]; gt = back.reshape(hoodf.shape); g = g + W.normals(g, W.tris(gt)) * .006; vi, t, uv = W.cloth_uv(g, gt); o.add('cloth', g[vi], t, uv / .30, h.W[used][vi], (.8, .8, .8))
    o.mesh = o.name; P.put(W.plate(b, nk, V(0, n0[1] + (.05 if chief else .10), n0[2] + .02), V(0, n0[1] - .045, n0[2] + .012), (0, 0, 1), (168, 168), (.26, .88), .030, .010, (44, 10), .04, 2.4, least=.078, lift=lambda u, v: .010 * v), 'collar', lambda d: d.groove([(0, .5), (1, .5)], 1.8, 1.8).lift(d.box(.40, .16, .60, .84, 8), 2.2, .6), base=dark, w='spine_03')
    o.mesh = 'helmet' if chief else 'guard'
    helm = dict(color=(.036, .038, .042), rough=.34); B = lambda *a, **k: W.dome(c, size, *a, **k)
    def crown(d): d.groove([(.36, 0), (.36, 1)], 1.6, 1.8).groove([(.64, 0), (.64, 1)], 1.6, 1.8); d.lift(d.box(.40, .12, .60, .96, 8), 2.4, .7); d.write('07', LATIN, .24, .80, 26, PALE); d.paint([(.70, .72), (.82, .72), (.82, .75), (.70, .75)], SIGN); d.bolt(.10, .92).bolt(.90, .92)
    P.put(B((-100, 100), (22, 84), (44, 22), .004, .008, corner=.02, shape=lambda a, e: .006 * np.exp(-((e - 26) / 6) ** 2) * (np.abs(a) < 80)), 'crown', crown, base=helm, w=hd)
    P.put(B((92, 268), (-34, 84), (36, 30), .001, .008, corner=.03, shape=lambda a, e: .004 * np.cos(np.radians(e * 2))), 'nape', lambda d: d.lift(d.box(.12, .42, .88, .92, 18), 2.4, .7).lift(d.box(.38, .10, .62, .86, 8), 2., .6).vent(.42, .52, .58, .82, 6).write('夜警', JP, .25, .66, 30, PALE), base=helm, w=hd)
    P.put(B((-96, 96), (72, 90), (30, 6), .003, .008, corner=0.), 'cap', None, base=helm, w=hd)
    # The visor is dark glass, with a thin line of light that breathes.
    def visor(d): d.light([(.10, .60), (.90, .60), (.90, .655), (.10, .655)]); d.groove([(.08, .10), (.92, .10), (.92, .90), (.08, .90)], .8, .6, True)
    P.put(B((-84, 84), (-10, 25), (48, 14), -.002, .006, corner=.05, shape=lambda a, e: .012 * np.cos(np.radians(a)) ** 2), 'visor', visor, base=dict(color=(.004, .004, .005), rough=.05), w=hd, wear=.05, rain=1.3)
    def jaw(d): d.groove([(.5, 0), (.5, .3)], 1.5, 1.5).lift([(.32, .16), (.68, .16), (.60, .92), (.40, .92)], 3.2, .8).vent(.42, .34, .58, .80, 5); [d.lift(d.box(x, .20, x + .13, .66, 8), 2., .6).vent(x + .02, .28, x + .11, .58, 4) for x in (.12, .75)]
    P.put(B((-86, 86), (-58, -10), (46, 22), .004, .008, corner=.04, shape=lambda a, e: .016 * np.exp(-(a / 34) ** 2) * np.exp(-((e + 30) / 22) ** 2)), 'jaw', jaw, base=helm, w=hd)
    for k in (1, -1):
        x = c + V(k * (size[0] + .002), -.012, -.004); q, t, uv = W.rod(x, x + V(k * .016, 0, 0), .034, 24, r2=.029); o.add('rubber', q, t, uv, hd, (.5, .5, .5)); P.put(W.block(x + V(k * .012, 0, 0), V(0, 0, -k), (0, 1, 0), (.040, .040, .008), (10, 10), .3), 'ear', lambda d: d.lift(d.ring(.5, .5, 13), 1.8, .5).bolt(.5, .5, 4), base=helm, w=hd)
        P.put(W.block(c + V(k * .055, -.082, .098), unit(V(1, 0, -k * .55)), unit(V(0, 1, -.35)), (.040, .040, .022), (12, 12), .3), 'filter', lambda d: [d.lift(d.ring(.5, .5, r), 1.5, .4) if i % 2 == 0 else d.groove([*d.ring(.5, .5, r)], 1.2, 1.4, True) for i, r in enumerate((17, 14, 11, 8, 5))], base=dict(color=(.02, .02, .021), rough=.6), w=hd)
    q, t, uv = W.rod(c + V(-.100, .02, -.03), c + V(-.106, .17, -.055), .0032, 8, r2=.0016); o.add('rubber', q, t, uv, hd, (.5, .5, .5))
    # Radio on the shoulder, cable to the helmet.
    o.mesh = o.name; lay(o, 'cloth', P.tuck(p, f, skip=('belt', 'pouch', 'pouch wide')), f, most=8000 if chief else 30000)
    if chief:
        p2, f2 = P.tuck(pc, fc, reach=.055, skip=('belt', 'pouch', 'pouch wide', 'shin', 'knee')), fc
        for l in W.rims(fc): p2, f2 = W.hem(p2, f2, l, .02, .003)
        lay(o, 'coat', p2, f2, most=22000, soft=5); hangs(o); skin(o, 'middleage_caucasian_female', tone=(.84, .80, .78), rough=.46); head(o, h, n0[1] - .03, hands=False); features(o, h, 'grey', 'eyebrow002', 'eyelashes01')
        for q in o.parts:
            if q['m'] == 'hair': q['mesh'] = 'hair'
    P.close(); return o

def linearless(path, bright=1.): return srgb(np.clip(linear(read(path)) * bright, 0, 1))
def font(name): return sorted(glob.glob(f'{FONT}/node_modules/@fontsource/{name.split("-*")[0]}/files/{name}-normal*.woff2'))
LATIN, JP, BRUSH = font('noto-sans-jp-*-900'), font('noto-sans-jp-*-700'), font('yuji-boku-*-400')

def passer(S):
    h = Human(S, gender=0, age=26, muscle=.45, weight=.40, height=.52, race={'asian': .9, 'caucasian': .1}, seed=11, shape={'eyes/l-eye-scale-incr': .15, 'eyes/r-eye-scale-incr': .15, 'expression/units/asian/eye-left-closure': .16, 'expression/units/asian/eye-right-closure': .16}); o = Person(h, 'passer'); b = o.body; J = b.bone; e = h.wear('eyes_high-poly')['p'].mean(0)
    skin(o, 'young_asian_female', tone=(.92, .90, .90)); head(o, h, J('neck_01')[0][1] - .05); features(o, h, 'darkbrown', 'eyebrow006', 'eyelashes02')
    rain_on(o, 'coat', (.33, .31, .27), .28, dim=.05); cloth(o, 'cloth', 'denim_fabric_05', .27, (1., 0.), (.10, .10, .115), 1., 512)
    p, f, top = coat(o, .50, .07, .020, collar=(.026, .042)); r = np.random.default_rng(31); t0 = trunk(b); hip = J('neck_01')[0][1] - J('pelvis')[0][1]
    # A coated cloth folds wide and soft. Below the hip it hangs in long flutes.
    flutes = [(hip + r.uniform(-.05, .06), a + r.normal(0, 6), t0.long - .01, a + r.normal(0, 8), .0065 * r.uniform(.6, 1.3), .020 * r.uniform(.8, 1.3), r.normal(0, .01)) for a in np.arange(-165, 180, 30)]
    p, f = worn(o, p, f, 31, body=pulled(r, high=.0055, wide=.012) + flutes, high=.0055, wide=.011); hem = T.edge_of(t0, p[min(W.rims(f), key=lambda l: p[l][:, 1].mean())]); end = hem(0.); p2, f2 = p, f
    for l in W.rims(f): p2, f2 = W.hem(p2, f2, l, .02, .003)
    p, f = thin(p2, f2, 24000); near = surface(p, f); cl = parts(o, p, f); lay(o, 'coat', p, f, fine=(p2, f2), soft=3); hangs(o); legs(o, 'cloth', (1, 1, 1), 6000, .27)
    P = Plates(o, 'trim', read(f'{ART}/plastic_s.webp')[..., 1], 1536, rain=.8, wear=0.); lo, hi = V(0, J('pelvis')[0][1] - .46, 0), V(0, J('neck_01')[0][1] + .022, 0); body = dict(color=(.30, .28, .24), rough=.30); thread = T.stitched(thread=(.55, .52, .45))
    for k in (1, -1): T.sew(P, cl['trunk'], t0, [(.17, 90 * k), (end - .02, 90 * k)], body, .011, draw=thread)
    T.sew(P, cl['trunk'], t0, [(.03, 180), (end - .02, 180)], body, .011, draw=thread); T.sew(P, cl['trunk'], t0, [(.125, 112), (.135, 180), (.125, 248)], body, .012, draw=thread)
    T.ring(P, cl['trunk'], t0, lambda a: hem(a, -.040), lambda a: hem(a, .003), body, 'hem', T.double, 6, off=.0016, n=73); ends(o, P, cl, 'arm', .97, body, 'cuff', .040, draw=T.double, lean=lambda v: .002 * v)
    for s in 'lr':
        q, _ = T.limb(b, 'arm', s); T.sew(P, near, q, [(.012, a) for a in np.linspace(-50, 230, 11)], body, .011, draw=thread, reach=.15); T.sew(P, cl['arm_' + s], q, [(.03, 180), (q.long - .05, 180)], body, .010, draw=thread)
        # A strap with a snap keeps the cuff shut.
        z = q.long * .97 - .030; P.put(T.strip(cl['arm_' + s], q, [(z, 60), (z, 175)], .026, 12, .0045, thick=.002), 'strap', lambda d: d.groove([(.10, .03), (.90, .03), (.90, .97), (.10, .97)], .7, .6, True).lift(d.ring(.5, .80, 5.5), 1.6, .4, (.12, .12, .12), .3, .7), base=body, away=q.a + q.d * z, only=['lowerarm_' + s])
    def placket(d): d.groove([(.12, 0), (.12, 1)], .8, .6).groove([(.88, 0), (.88, 1)], .8, .6); [d.lift(d.ring(.5, y, 6.5), 1.8, .4, (.10, .10, .10), .3, .7) for y in np.linspace(.03, .92, 9)]
    P.put(W.plate(b, [], hi, lo, (0, 0, 1), (11, 11), (.0, .97), .004, .004, (7, 90), 0., 1.0, near=near), 'placket', placket, base=body, away=V(0, (lo[1] + hi[1]) / 2, 0))
    def flap(d): d.groove([(.06, .12), (.94, .12), (.94, .90), (.06, .90)], .8, .6, True).lift(d.ring(.5, .74, 6.5), 1.8, .4, (.10, .10, .10), .3, .7)
    for k in (1, -1): y = J('pelvis')[0][1] - .06; P.put(W.plate(b, [], V(0, y + .05, 0), V(0, y - .05, 0), V(k * .75, 0, 1), (22, 22), (0, .8), .005, .004, (12, 8), .12, 1.0, near=near), 'flap', flap, base=body, w='pelvis')
    face = b.hull(['head', 'neck_01']); chin = J('head')[0][1]
    def mask(d): [d.groove([(.16, y), (.84, y)], 2.2, 1.3) for y in (.32, .47, .62)]; d.groove([(.03, .06), (.97, .06), (.97, .94), (.03, .94)], 1., .7, True); d.write('静', JP, .22, .80, 11, (.30, .30, .30))
    P.put(W.plate(b, ['head'], V(0, e[1] - .012, e[2] - .058), V(0, e[1] - .118, e[2] - .062), (0, 0, 1), (60, 60), (.06, .98), .0035, .002, (30, 24), .10, 1.8, near=face, taper=(.86, .80), lift=lambda u, v: .004 * (1 - u * u) + .016 * np.exp(-(u / .22) ** 2 - ((v - .14) / .30) ** 2)), 'mask', mask, base=dict(color=(.020, .020, .022), rough=.75), w='head', rain=0)
    shoes(o, h, '03', 1.6, .30)
    P.close(); o.materials['trim']['as'] = 'coat'; return o

def shirt(o, name, color, ease=.010, along=.05, round_=.05, neck=.028, cuff=.95, tail=.10, collar=(.030, .034), seed=4, most=16000, levels=2, near=None):
    """A shirt or jacket: a short coat without a flare."""
    p, f, top = coat(o, tail, .0, ease, along, round_, hem=.04, collar=collar, cuff=cuff, seed=seed, levels=levels, steps=60); p2, f2 = p, f
    for l in W.rims(f): p2, f2 = W.hem(p2, f2, l, .012, .002)
    return p2, f2, lambda q: lay(o, name, q, f2, color, most)
def pants(o, name, color=(1, 1, 1), most=16000, top=.03, along=.07, round_=.05, seed=6, ankle=.93, levels=1, over=None, front=False):
    """The lower half of a suit, up to the belt."""
    p, f = suit(o, ease=.010, along=along, round_=round_, ankle=ankle, seed=seed, levels=levels)
    p, f = worn(o, p, f, seed, arms=False, legs=True, high=.005, wide=.010, front=front)
    if over: p = W.under(p, f, *over, gap=.012, reach=.09)
    y = o.body.bone('pelvis')[0][1] + top; f = [q for q in f if max(p[v][1] for v in q) < y and all(abs(p[v][0]) < .30 for v in q)]; used = np.unique(np.concatenate([np.array(q) for q in f])); at = np.full(len(p), -1); at[used] = np.arange(len(used)); fine = p[used], [[at[v] for v in x] for x in f]; q, g = thin(*fine, most); lay(o, name, q, g, color, fine=fine); return parts(o, q, g)
def shoes(o, h, kind, bright=1., rough=.35, much=1.):
    q, lasts = F.dress(o, h, kind, None, photo=read(f'{ARA}/textures/outfit_shoes{kind}.jpg'), bright=bright, rough=rough, much=much); proxy(o, h, q, 'boots'); return q, lasts
def soft_plate(color, rough=.8, **k): return dict(color=color, rough=rough)

def cook(S):
    """The old hand behind the counter: rolled sleeves, a wet apron, a cloth round the head."""
    h = Human(S, gender=1, age=66, muscle=.50, weight=.66, height=.50, race={'asian': 1.}, seed=21, shape={'head/head-age-incr': .35, 'nose/nose-width1-incr': .3, 'cheek/l-cheek-volume-incr': .3, 'cheek/r-cheek-volume-incr': .25}); o = Person(h, 'cook'); b = o.body; J = b.bone; e = h.wear('eyes_high-poly')['p'].mean(0)
    # A cloth tied tight round the head. Hair lies flat under it, and comes out above and below.
    hp = h.P[np.unique(h.part('body')[0])]; hp = hp[(hp[:, 1] > e[1] + .028) | ((hp[:, 1] > e[1] - .05) & (hp[:, 2] < J('head')[0][2] - .015))]; u = H.ConvexHull(hp); knot = T.Pipe((0, e[1] + .090, J('head')[0][2] + .018), (0, e[1] + .038, J('head')[0][2] + .026), (0, 0, 1), .08); skull = surface(hp, u.simplices.tolist())
    down = lambda a: knot.long + .009 * (1 - np.cos(np.radians(a)))
    band = T.band(skull, knot, 0., down, .0062, n=61, rows=9, soft=1.5, thick=.004, lean=lambda v: -.0030 * (2 * v - 1) ** 2 + .0008 * np.sin(v * 15)); _, ba, rb = knot.of(band[band.shape[0] // 2, 3:-3]); i = np.argsort(ba); ba, around = ba[i], rb[i]
    def press(q): s0, th, rad = knot.of(q); most = np.interp(th, ba, around) - .0035 + 3.5 * np.maximum(np.maximum(-s0 - .002, s0 - down(th) - .001), 0); k = np.minimum(1, most / np.maximum(rad, 1e-6)); ax = knot.a + s0[..., None] * knot.d; return ax + (q - ax) * k[..., None]
    o.press = press
    skin(o, 'old_asian_male', tone=(.74, .76, .78), rough=.50); head(o, h, J('neck_01')[0][1] - .18); arms_bare(o, h, .10); features(o, h, 'darkbrown', 'eyebrow011', 'eyelashes01'); cloth(o, 'cloth', 'rough_linen', .27, (1., 0.), (1, 1, 1), 1.); cloth(o, 'canvas', 'denim_fabric_05', .27, (1., 0.), (1, 1, 1), 1., 512)
    p, f, top = coat(o, .10, .0, .012, .09, .08, hem=.04, collar=(.006, 0), cuff=.12, seed=4, steps=60); t0 = trunk(b, -.10); r = np.random.default_rng(51); y1 = J('neck_01')[0][1]; white = (.42, .41, .38)
    p, f = worn(o, p, f, 51, body=pulled(r, high=.0045, wide=.009, waist=.30), high=.0045, wide=.009, cuff=False, pipe=t0); whole = p, f; f = without(p, f, J('neck_01')[0], lambda q: (q[:, 1] > -.125) & (np.abs(q[:, 0]) < .064 * np.clip((q[:, 1] + .125) / .11, 0, 1)) & (q[:, 2] > 0)); p = T.trim(p, f, lambda q: abs(q[:, 0].mean()) < .1 and q[:, 1].mean() > J('spine_03')[0][1]); lip = T.edge_of(t0, p[max(W.rims(f), key=lambda l: p[l][:, 1].max())]); p2, f2 = p, f
    cuffs = [p[l] for l in W.rims(f) if abs(p[l][:, 0].mean()) > .2]
    for l in W.rims(f): p2, f2 = W.hem(p2, f2, l, .012, .002)
    p, f = thin(p2, f2, 13000); near = surface(p, f); cl = parts(o, p, f); lay(o, 'cloth', p, f, white, fine=(p2, f2)); hangs(o); below = pants(o, 'canvas', (.05, .052, .06), 12000, over=whole); foot, lasts = shoes(o, h, '04', 1., .42, 1.3)
    Q = Plates(o, 'shirt trim', read(f'{ART}/weave_s.webp')[..., 1], 1024, threads('rough_linen'), rain=0, wear=0., under=(.1, .1, .1)); linen = dict(color=like(o, 'cloth', white), rough=.85); edge = dict(color=tuple(np.array(like(o, 'cloth', white)) * .80), rough=.85); thread = T.stitched(thread=(.10, .10, .11), strong=.35)
    # One side of the collar crosses over the other, as on a work jacket.
    for k, off in ((1, .0022), (-1, .0052)): T.sew(Q, cl['trunk'], t0, [*((lip(k * a) + .012, k * a) for a in (178, 150, 120, 95, 75, 58, 44, 32, 22)), (.135, k * 6), (.20, -k * 14), (.235, -k * 20)], edge, .034, 'collar', lambda d: d.groove([(.08, 0), (.08, 1)], .6, .5).groove([(.92, 0), (.92, 1)], .6, .5), off=off)
    for k in (1, -1): T.sew(Q, cl['trunk'], t0, [(.17, 88 * k), (t0.long - .01, 88 * k)], linen, .009, draw=thread, off=.0020)
    T.sew(Q, cl['trunk'], t0, [(.035, 180), (t0.long - .01, 180)], linen, .009, draw=thread, off=.0016)
    for s0 in 'lr': q, _ = T.limb(b, 'arm', s0); T.sew(Q, near, q, [(.02, a) for a in np.linspace(-50, 230, 11)], linen, .010, draw=thread, reach=.15)
    # Sleeves rolled up twice.
    for l in cuffs: [Q.put(x, 'roll', T.double, base=linen, away='tube') for tall, off in ((.040, .0035), (.026, .0075)) for x in T.roll(near, l, J('spine_03')[0], tall, off)]
    P = Plates(o, 'trim', read(f'{ART}/canvas_s.webp')[..., 1], 2048, threads('denim_fabric_05'), rain=0, wear=0., under=(.1, .1, .1)); y = J('pelvis')[0][1]; navy = dict(color=(.018, .026, .050), rough=.85)
    def apron(d): d.groove([(.03, .02), (.97, .02), (.97, .98), (.03, .98)], 1., .7, True).groove([(.28, .40), (.72, .40), (.72, .66), (.28, .66)], 1., .8, True); d.write('夜光', BRUSH, .5, .20, 60, (.42, .40, .36)); d.rough *= .8
    skirt = W.plate(b, ['pelvis', 'spine_01', 'spine_02', 'thigh_l', 'thigh_r'], V(0, y + .30, 0), V(0, y - .42, .03), (0, 0, 1), (70, 70), (0, 1), .040, .003, (36, 44), .05, 1.6, taper=(.72, 1.), lift=lambda u, v: .012 * v + .007 * np.sin(u * 6 + .6 * np.sin(v * 4)) * v ** 1.2 + .0035 * np.sin(u * 15 + v * 5) * np.clip(v - .25, 0, 1) + .004 * np.exp(-((v - .28 - .05 * u) / .025) ** 2) - .004 * np.exp(-((v - .36 + .06 * u) / .03) ** 2)); P.put(skirt, 'apron', apron, base=navy)
    i = np.arange(skirt.shape[0] * skirt.shape[1]).reshape(skirt.shape[:2]) + len(p); under = surface(np.concatenate([p, skirt.reshape(-1, 3)]), [list(map(int, q)) for q in f] + np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4).tolist())
    T.ring(P, under, t0, t0.a[1] - y - .13, t0.a[1] - y - .085, navy, 'tie', lambda d: d.groove([(0, .5), (1, .5)], 1, .5), 4, off=.0060, n=73, grow=4)
    for k in (1, -1): T.sew(P, cl['trunk'], t0, [(y1 - y - .29, k * 30), (.06, k * 48), (.0, k * 80), (.012, k * 130), (.016, k * 178)], navy, .016, 'halter', lambda d: d.groove([(.15, 0), (.15, 1)], .5, .4).groove([(.85, 0), (.85, 1)], .5, .4), off=.0085)
    P.put(band, 'band', lambda d: [d.groove([(0, y0), (1, y0 + .1)], 2., 1.) for y0 in (.25, .5, .72)] and d.write('夜', BRUSH, .5, .5, 24, (.35, .02, .02)), base=dict(color=(.40, .39, .36), rough=.9), w='head', away='tube')
    F.laces(o, P, lasts, foot, (.64, .605, .57, .535), .012, .0013, (.02, .02, .02))
    skin_f = h.part('body')[0]
    for s0 in 'lr': q, _ = T.limb(b, 'arm', s0); own = np.isin(b.who[skin_f], [h.names.index('lowerarm_' + s0), h.names.index('hand_' + s0)]).all(1); T.ring(P, surface(h.P, skin_f[own].tolist()), q, q.long * .87, q.long * .955, navy, 'wrist', lambda d: d.weave(2., .5), 2, off=.0030, soft=1., put=dict(only=['lowerarm_' + s0, 'hand_' + s0]))
    P.close(); Q.close(); o.materials['shirt trim']['as'] = 'cloth'; return o

def clerk(S):
    """An office worker on the way home: suit, tie, wet shoulders, glasses."""
    return suited(S, 'clerk', dict(age=39, muscle=.45, weight=.44, height=.60, race={'african': .85, 'caucasian': .15}, seed=33), ('young_african_male', (.80, .78, .80), .38), 'eyebrow009', (.040, .043, .055), (.16, .012, .022), (.25, .20, .12), True)
def agent(S):
    """A man of the Office of Public Calm. Nothing on him has a color: black wool, a tie like ash, glass where his eyes should be, and a wire that runs from his ear into his collar."""
    return suited(S, 'agent', dict(age=47, muscle=.66, weight=.42, height=.66, race={'caucasian': .6, 'asian': .4}, seed=58, shape={'cheek/l-cheek-bones-incr': .5, 'cheek/r-cheek-bones-incr': .5, 'chin/chin-width-incr': .35}), ('middleage_caucasian_male', (.80, .84, .90), .42), 'eyebrow011', (.0105, .0105, .0115), (.115, .118, .125), None, False)
def suited(S, name, shape, looks, brow, color, tie, stripes, pane):
    h = Human(S, gender=1, **shape); o = Person(h, name); b = o.body; J = b.bone; e = h.wear('eyes_high-poly')['p']; e0 = e.mean(0)
    skin(o, looks[0], tone=looks[1], rough=looks[2]); head(o, h, J('neck_01')[0][1] - .09); features(o, h, 'darkbrown', brow, 'eyelashes01'); o.material('frame', tint=(.02, .02, .022), rough=.3, metal=.6); cloth(o, 'cloth', 'poly_wool_herringbone', .27, (1., 0.), (1, 1, 1), 1.); foot, lasts = shoes(o, h, '04', 1.3, .24, .7)
    p, f, top = coat(o, .13, .006, .016, .05, .035, hem=.03, collar=(.002, 0), cuff=.97, seed=8, neck=(-.004, -.50)); t0 = trunk(b, -.13); r = np.random.default_rng(41); y0, y1 = J('pelvis')[0][1], J('neck_01')[0][1]; m = y0 + .20; cut = y1 - m + .03
    # The button holds the front together, so the cloth pulls toward it from both sides.
    drawn = [(cut + .004 * i, k * 6, cut + .030 * i, k * (52 + 6 * abs(i)), .0035, .0075, .004 * i) for k in (1, -1) for i in (-2, -1, 1, 2)]
    p, f = worn(o, p, f, 41, body=pulled(r, high=.0035, wide=.009, waist=.33) + drawn, high=.0042, wide=.0080, pipe=t0); hem = T.edge_of(t0, p[min(W.rims(f), key=lambda l: p[l][:, 1].mean())]); end = hem(0.)
    # Open in front, where the shirt shows.
    whole = p, f; chest = surface(p, f)
    f = without(p, f, J('neck_01')[0], lambda q: (q[:, 1] > -.12) & (np.abs(q[:, 0]) < .050 + .25 * np.clip(q[:, 1] + .04, 0, 1)) & (q[:, 2] > 0)); p2, f2 = p, f
    for l in W.rims(f): p2, f2 = W.hem(p2, f2, l, .015, .003)
    wool, white = dict(color=like(o, 'cloth', color), rough=.85), dict(color=(.50, .50, .52) if pane else (.72, .72, .74), rough=.7); thread = T.stitched(rows=(), ridge=.25)
    o.materials['cloth']['both'] = True; p, f = thin(p2, f2, 15000); near = surface(p, f); cl = parts(o, p, f); lay(o, 'cloth', p, f, color, fine=(p2, f2)); hangs(o); below = pants(o, 'cloth', color, 9000, along=.05, round_=.04, over=whole, front=True)
    Q = Plates(o, 'wool trim', read(f'{ART}/weave_s.webp')[..., 1], 1536, threads('poly_wool_herringbone'), rain=0, wear=0., under=(.1, .1, .1)); P = Plates(o, 'trim', read(f'{ART}/weave_s.webp')[..., 1], 768, rain=0, wear=0., under=(.1, .1, .1))
    for k in (1, -1): T.sew(Q, cl['trunk'], t0, [(.17, 84 * k), (end - .034, 84 * k)], wool, .008, draw=thread)
    T.sew(Q, cl['trunk'], t0, [(.03, 180), (hem(180.) - .15, 180)], wool, .008, draw=thread); P0 = T.strip(cl['trunk'], t0, [(hem(180.) - .15, 180), (hem(180.) - .010, 181)], .016, 20, .0016); Q.put(P0, 'vent', lambda d: d.groove([(.55, 0), (.55, 1)], 2.2, 2.2), base=wool, away=t0.a + t0.d * .3)
    ends(o, Q, cl, 'arm', .97, wool, 'cuff', .030, draw=None); ends(o, Q, below, 'leg', .93, wool, 'turn-up', .030, off=.0008)
    for s in 'lr':
        q, e = T.limb(b, 'arm', s); T.sew(Q, near, q, [(.004 + .012 * np.cos(np.radians(a)), a) for a in np.linspace(-50, 230, 11)], wool, .009, draw=thread, reach=.15); T.sew(Q, cl['arm_' + s], q, [(.03, 170), (q.long - .05, 170)], wool, .008, draw=thread)
        for i in range(3): T.button(o, cl['arm_' + s], q, q.long * .97 - .020 - .016 * i, 158, 'frame', .0058, .0026)
    def flap(d): d.groove([(.03, .0), (.03, .92), (.97, .92), (.97, .0)], .6, .5)
    for k in (1, -1): Q.put(W.plate(b, [], V(0, y0 + .030, 0), V(0, y0 - .035, 0), V(k * .80, 0, 1), (20, 20), (0, .9), .0035, .003, (14, 7), .05, .8, near=near), 'flap', flap, base=wool, w='pelvis')
    Q.put(W.plate(b, [], V(0, y1 - .165, 0), V(0, y1 - .192, 0), V(.92, 0, 1), (15, 15), (0, .9), .0030, .003, (10, 5), .03, .8, near=near), 'welt', flap, base=wool); P.put(W.plate(b, [], V(0, y1 - .150, 0), V(0, y1 - .174, 0), V(.92, 0, 1), (11, 11), (0, .9), .0022, .002, (10, 5), .0, .8, near=near, lift=lambda u, v: .002 * np.sin(u * 5)), 'square', None, base=white)
    # The open front: a white wedge of shirt, a tie, and lapels that lie on it.
    top_y, low_y = y1 + .002, y0 + .20
    def on(points, name, draw, base, off, wide=(12, 24)):
        """A flat piece of cloth laid on the front, between two lines of points."""
        l, r = (np.array(q, float) for q in points); v = np.linspace(0, 1, wide[1]); u = np.linspace(0, 1, wide[0]); q = np.stack([[(1 - a) * np.array([np.interp(t, np.linspace(0, 1, len(l)), l[:, k]) for k in (0, 1)]) + a * np.array([np.interp(t, np.linspace(0, 1, len(r)), r[:, k]) for k in (0, 1)]) for a in u] for t in v]); z = np.zeros(q.shape[:2])
        for i in np.ndindex(z.shape): hit = chest.ray_cast(W.Vector(W.B(V(*q[i], .6))), W.Vector(W.B(V(0, 0, -1))), 1.); z[i] = Y1(hit[0])[2] if hit[0] is not None else 0
        z = W.gaussian_filter(np.where(z == 0, np.median(z[z > 0]), z), 1.2, mode='nearest') + off; (Q if base is wool else P).put(W.rim(np.dstack([q, z]), np.array([0, 0, 1.]), .003), name, draw, base=base)
    m = low_y; on([[(-.052, top_y - .004), (-.045, (top_y + m) / 2), (-.004, m)], [(.052, top_y - .004), (.045, (top_y + m) / 2), (.004, m)]], 'shirt', lambda d: d.groove([(.44, 0), (.44, 1)], .8, .5).groove([(.56, 0), (.56, 1)], .8, .5), white, .003)
    on([[(-.016, top_y - .012), (-.020, top_y - .035), (-.030, m + .06), (-.012, m)], [(.016, top_y - .012), (.020, top_y - .035), (.030, m + .06), (.012, m)]], 'tie', lambda d: [d.paint([(0, t), (1, t + .05), (1, t + .062), (0, t + .012)], stripes) for t in np.linspace(0, .95, 14) if stripes] and None or d.groove([(0, .085), (1, .085)], 2., 1.5), dict(color=tie, rough=.5), .009, (8, 24))
    # The points of the shirt's collar lie over the knot.
    for k in (() if pane else (1, -1)): on([[(k * .005, top_y + .004), (k * .024, top_y - .050)], [(k * .054, top_y + .004), (k * .046, top_y - .040)]][::k], f'point {k}', lambda d: d.groove([(.0, .90), (1., .90)], .8, .6).groove([(.10, 0), (.10, 1)], .8, .6), white, .014, (8, 8))
    for k in (1, -1): on([[(k * .050, top_y), (k * .046, top_y - .10), (k * .004, m - .01)][::1], [(k * .085, top_y - .01), (k * .118, top_y - .12), (k * .008, m - .012)]][::k], f'lapel {k}', lambda d, k=k: (d.groove([(.0, .30), (1., .36)], 1.6, 1.6).groove([(.06, 0), (.06, 1)], .7, .5), pane or k < 0 or d.lift(d.ring(.52, .46, 5.5), 2.2, .4, (.62, .63, .65), .22, 1.)), wool, .010)
    P.put(W.plate(b, ['neck_01', 'head', 'spine_03'], V(0, y1 + .043, J('neck_01')[0][2] + .010), V(0, y1 - .020, J('neck_01')[0][2] + .004), (0, 0, 1), (178, 178), (0, 1), .007, .003, (40, 6), 0., 1.6, least=.055), 'neckband', lambda d: d.groove([(0, .8), (1, .8)], .8, .6), base=white, w='neck_01')
    c = J('neck_01')[0][2]; q = W.plate(b, ['neck_01', 'head', 'spine_03'], V(0, y1 + .050, c - .004), V(0, y1 - .030, c - .010), (0, 0, -1), (150, 150), (0, 1), .016, .004, (52, 10), 0., 1.6, least=.062)
    v = np.linspace(0, 1, q.shape[0])[:, None, None]; q = q + unit((q - V(0, 0, c - .008)) * [1, 0, 1]) * .034 * v ** 1.6; Q.put(q, 'collar', lambda d: d.groove([(0, .90), (1, .90)], .7, .5), base=wool, w='spine_03')
    glasses(o, h, (.02, .02, .022)) if pane else shades(o, h, P)
    for i in range(2): T.button(o, cl['trunk'], t0, y1 - m + .030 + i * .10, 4, 'frame', .0095, .0035)
    F.laces(o, P, lasts, foot, (.64, .605, .57, .535), .012, .0012, (.012, .011, .011)); P.close(); Q.close(); o.materials['wool trim']['as'] = 'cloth'; return o
def shades(o, h, P):
    """One dark pane across both eyes, with a line of light along its upper edge, and the wire behind the ear."""
    b = o.body; J = b.bone; q = h.wear('eyes_high-poly')['p']; e = q.mean(0); o.material('frame', tint=(.02, .02, .022), rough=.3, metal=.6); face = b.hull(['head', 'neck_01'])
    def pane(d): d.light([(.03, .09), (.97, .09), (.97, .135), (.03, .135)]); d.groove([(.012, .05), (.988, .05), (.988, .95), (.012, .95)], .7, .6, True)
    m = W.plate(b, ['head'], V(0, e[1] + .0165, e[2] - .050), V(0, e[1] - .0205, e[2] - .050), (0, 0, 1), (66, 66), (.0, 1.), .0070, .0022, (40, 10), .10, 1.2, near=face, taper=(1., .90)); o.mesh = 'glasses'; P.put(m, 'pane', pane, base=dict(color=(.0035, .0035, .004), rough=.045), w='head', rain=.4)
    for s in (1, -1):
        edge = m.reshape(-1, 3); x = edge[np.argmax(edge[:, 0] * s)]; ear = V(s * (abs(x[0]) + .002), e[1] + .006, J('head')[0][2] + .004); p, t, uv = W.rod(V(x[0], e[1] + .008, x[2] + .004), ear, .0019, 6); o.add('frame', p, t, uv, 'head'); p, t, uv = W.rod(ear, ear + V(0, -.018, -.012), .0019, 6, r2=.0012); o.add('frame', p, t, uv, 'head')
    # The rest stays on when they come off: a coil of wire from the ear into the collar.
    o.mesh = o.name
    s = -1; x0 = V(s * (abs(m[..., 0]).max() + .000), e[1] - .018, J('head')[0][2] + .006); n0 = J('neck_01')[0]; x1 = V(s * .060, n0[1] + .010, n0[2] - .030); t = np.linspace(0, 1, 90); line = x0 + (x1 - x0) * t[:, None] + V(0, 0, -.014) * np.sin(t * np.pi)[:, None]; r = .0032 * np.minimum(1, t * 8)[:, None]; line = line + r * (np.cos(t * 2 * np.pi * 13)[:, None] * V(1, 0, 0) + np.sin(t * 2 * np.pi * 13)[:, None] * V(0, 0, 1))
    for u, v in zip(line, line[1:]): p, k, uv = W.rod(u - (v - u) * .2, v + (v - u) * .2, .0011, 5); o.add('frame', p, k, uv, only=['head', 'neck_01'])
    p, k, uv = W.rod(x0 + V(s * .004, .002, .002), x0 + V(-s * .010, .002, .004), .0062, 10, r2=.004); o.add('frame', p, k, uv, 'head')
Y1 = lambda v: V(v[0], v[2], -v[1])
def glasses(o, h, color, r=.021, tall=.8):
    """Thin frames in front of the eyes."""
    q = h.wear('eyes_high-poly')['p']; o.material('frame', tint=color, rough=.3, metal=.6); l, m = q[q[:, 0] > 0], q[q[:, 0] < 0]; ends = []
    for s, side in ((1, l), (-1, m)):
        c = side.mean(0) * [1, 1, 0] + [s * .002, -.003, side[:, 2].max() + .013]; a = np.linspace(0, 2 * np.pi, 29); ring = np.stack([c[0] + np.cos(a) * r * (1 + .10 * np.cos(2 * a)), c[1] + np.sin(a) * r * tall, c[2] - np.abs(np.cos(a) * r * (np.cos(a) * s > 0)) * .28], -1)
        for u, v in zip(ring, ring[1:]): p, t, uv = W.rod(u - (v - u) * .2, v + (v - u) * .2, .0011, 6); o.add('frame', p, t, uv, 'head')
        ends.append(c - [s * r, 0, 0]); ear = V(s * (abs(c[0]) + r + .024), c[1] + .004, c[2] - .095); p, t, uv = W.rod(c + [s * r * 1.05, .005, -.005], ear, .0012, 6); o.add('frame', p, t, uv, 'head')
    p, t, uv = W.rod(ends[0], ends[1], .0012, 6); o.add('frame', p, t, uv, 'head')
def arms_bare(o, h, start):
    """Forearms from just below the elbow, for rolled sleeves. The skin's picture has no arms, so they take a plain part of the neck."""
    f, ft = h.part('body'); J = o.body.bone; T = []
    for s in 'lr':
        a = J('lowerarm_' + s); d = unit(a[1] - a[0]); who = np.isin(o.body.who[f], [h.names.index(n) for n in ('lowerarm_' + s, 'upperarm_' + s, *arms_of(h, s))]).all(1); t = ((h.P[f] - a[0]) @ d) / np.linalg.norm(a[1] - a[0]); T.append(f[who & (t.max(1) > start - .15) & (t.min(1) < .89)])
    f = np.concatenate(T); used, back = np.unique(f, return_inverse=True); p = h.P[used]; g = back.reshape(f.shape); vi, t, uv = W.cloth_uv(p, g); p = p + W.normals(p, g) * .0007; o.add('skin', p[vi], t, np.c_[.38 + .08 * np.sin(uv[:, 0] * 9), .89 + .03 * np.sin(uv[:, 1] * 9)], h.W[used][vi])

def courier(S):
    """Fast, young, and listening to something: a padded vest with a hood, earphones, cropped hair with one bleached side."""
    h = Human(S, gender=.62, age=21, muscle=.55, weight=.42, height=.56, race={'caucasian': .55, 'asian': .45}, seed=44, shape={'expression/units/asian/mouth-corner-puller': .15}); o = Person(h, 'courier'); b = o.body; J = b.bone; e = h.wear('eyes_high-poly')['p'].mean(0)
    o.press = lambda q: np.where((np.linalg.norm(np.abs(q)[..., 1:] * [1, 1] - [e[1] - .012, J('head')[0][2] + .012], axis=-1) < .046)[..., None], np.stack([np.clip(q[..., 0], -.073, .073), q[..., 1], q[..., 2]], -1), q)
    skin(o, 'young_caucasian_male2', tone=(.92, .88, .86)); head(o, h, J('neck_01')[0][1] - .09); features(o, h, 'grey', 'eyebrow008', 'eyelashes02'); cloth(o, 'cloth', 'jogging_melange', .27, (1., 0.), (1, 1, 1), 1.); rain_on(o, 'shell', (1, 1, 1), .30, .36, 1024, dim=.03); foot, lasts = F.dress(o, h, '05', None, F.sneaker); proxy(o, h, foot, 'boots')
    q, g = suit(o, ease=.012, along=.10, round_=.08, seed=9); p, f, top = coat(o, .13, -.01, .034, .12, .07, hem=-.02, collar=(.050, .070), cuff=.02, bend=.5, seed=12)
    arm = [b.names.index('lowerarm_l'), b.names.index('lowerarm_r'), b.names.index('upperarm_l'), b.names.index('upperarm_r')]; near = surface(p, f)
    q, g = worn(o, q, g, 61, legs=True, high=.0050, wide=.0095); t0 = trunk(b, -.13); low = (np.clip((J('pelvis')[0][1] + .17 - p[:, 1]) / .05, 0, 1) * T.trunk_mask(b)(b.weights(p), p)); p = p + (W.smooth(p, f, 25) - p) * low[:, None]; p = T.even(p, t0, low, low * 0 + 1); p = p + (W.smooth(p, f, 8) - p) * low[:, None]; p, f = W.rounder(p, f)
    # Padded: seams pull it in every 9 cm, and the cloth puckers along them.
    n = W.normals(p, W.tris(f)); w = b.weights(p); loose = 1 - w[:, arm].sum(1); puff = np.abs(np.sin((p[:, 1] - .02 * np.abs(p[:, 0])) / .085 * np.pi)) ** .55; n *= np.sign((n * (p - p.mean(0)) * [1, 0, 1]).sum(1).mean()); p = p + n * ((puff - .75) * .018 * np.clip(loose * 2, 0, 1))[:, None]; row = (p[:, 1] - .02 * np.abs(p[:, 0])) / .085; _, th, _ = t0.of(p); tight = np.exp(-((row - row.round()) / .17) ** 2) * np.clip(loose * 2, 0, 1); p = p + n * (.0016 * tight * np.sin(th * 1.05 + 2.3 * np.sin(row.round() * 5 + th * .11)))[:, None]; hem = T.edge_of(t0, p[min(W.rims(f), key=lambda l: p[l][:, 1].mean())]); p2, f2 = p, f
    for l in W.rims(f): p2, f2 = W.hem(p2, f2, l, .03, .012, snug=.68 if abs(p[l][:, 0].mean()) > .2 else 1.)
    # A ribbed band holds each sleeve above the elbow, and hides where the padding ends.
    for l in W.rims(f):
        c = p[l]; m = c.mean(0)
        if abs(m[0]) < .2: continue
        s = 'l' if m[0] > 0 else 'r'; axis = np.linalg.svd(c - m)[2][2]; axis = axis * np.sign(axis @ (J('upperarm_' + s)[1] - J('upperarm_' + s)[0])); u = unit(np.cross(axis, [0, 0, 1.])); v = np.cross(axis, u); th = np.linspace(0, 2 * np.pi, 97); off = c - m; R = np.median(np.hypot(off @ u, off @ v)) * .90; k = np.linspace(0, 2 * np.pi, 15)
        rad = R + .009 * np.sin(k)[:, None] + .0016 * np.sign(np.sin(th * 48))[None] * (np.sin(k)[:, None] > .1); q0 = m + axis * .010 + axis * (.036 * np.cos(k))[:, None, None] + rad[..., None] * (np.cos(th)[None, :, None] * u + np.sin(th)[None, :, None] * v); i = np.arange(15 * 97).reshape(15, 97); z = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4); t = np.concatenate([z[:, [0, 1, 2]], z[:, [0, 2, 3]]]); fn = W.normals(q0.reshape(-1, 3), t); t = t if (fn[3 * 97 + 5] * (q0[3, 5] - m)).sum() > 0 else t[:, ::-1]
        o.add('cloth', q0.reshape(-1, 3), t, np.stack(np.broadcast_arrays(th[None] * R / .26, k[:, None] * .1), -1).reshape(-1, 2), None, (.028, .029, .032), only=['upperarm_' + s, 'lowerarm_' + s])
    whole = p, f; p, f = thin(p2, f2, 22000); cl = parts(o, p, f); lay(o, 'shell', p, f, (.33, .075, .010), fine=(p2, f2), soft=12); hangs(o); lay(o, 'cloth', W.under(q, g, *whole, .010), g, (.050, .054, .058), 15000); near = surface(p, f)
    P = Plates(o, 'trim', read(f'{ART}/plastic_s.webp')[..., 1], 1024, rain=.5, wear=.5); lo, hi = J('pelvis')[0][1] - .10, J('neck_01')[0][1] + .01; black = dict(color=(.025, .025, .028), rough=.55)
    def zipper(d): d.groove([(.5, 0), (.5, 1)], 1.2, 1.2); [d.lift([(.40, t), (.60, t), (.60, t + .004), (.40, t + .004)], .9, .15, (.35, .35, .36), .35, .9) for t in np.linspace(.01, .985, 110)]
    P.put(W.plate(b, [], V(0, hi, 0), V(0, t0.a[1] - hem(0.) + .006, 0), (0, 0, 1), (6, 6), (.02, .98), .008, .005, (6, 50), 0., 1., near=near), 'zip', zipper, base=black, rain=.2)
    trunk_b = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'clavicle_l', 'clavicle_r', 'upperarm_l', 'upperarm_r']
    P.put(W.plate(b, [], V(0, J('spine_03')[0][1] + .16, 0), V(0, J('spine_03')[0][1] + .06, 0), (0, 0, -1), (42, 42), (0, 1), .004, .003, (20, 8), .06, 1.4, near=near), 'back mark', lambda d: d.write('走', JP, .22, .5, 74, (.02, .02, .02)).write('RUN 24', LATIN, .64, .5, 44, (.02, .02, .02)), base=dict(color=(.55, .54, .50), rough=.35))
    def bag(d): d.lift(d.box(.06, .06, .94, .60, 14), 3., 1.).groove([(.06, .64), (.94, .64)], 2., 2.).lift(d.box(.42, .56, .58, .72, 5), 2.4, .5, (.3, .3, .31), .3, .8).write('RUN', LATIN, .5, .33, 30, (.55, .54, .50))
    y = J('pelvis')[0][1] + .02; hip = near.ray_cast(W.Vector(W.B(V(0, y, 0))), W.Vector(W.B(unit(V(-1, 0, -.15)))), .5)[3] or .2; P.put(W.block(V(-hip - .004, y - .06, -.03), V(.15, 0, 1), (0, 1, 0), (.25, .19, .07), (14, 12), .10, .012), 'bag', bag, base=black, w='pelvis')
    ear = V(.074, e[1] - .012, J('head')[0][2] + .012)
    for k in (1, -1): P.put(W.block(ear * [k, 1, 1], V(0, 0, -k), (0, 1, 0), (.052, .062, .020), (10, 10), .34, .004), 'phone', lambda d: d.lift(d.ring(.5, .5, 17), 1.6, .5).lift(d.ring(.5, .5, 8), 1., .4, (.5, .1, .01)), base=black, w='head')
    T.ring(P, cl['trunk'], t0, lambda a: hem(a, -.018), lambda a: hem(a, .004), black, 'bind', lambda d: [d.groove([(x, 0), (x, 1)], .8, .5) for x in np.linspace(0, 1, 60)], 6, off=.0045, n=73)
    for k in (1, -1): T.sew(P, cl['trunk'], t0, [(.34, 50 * k), (.47, 62 * k)], black, .014, 'pocket zip', zipper, piece=.3, off=.0035)
    # The bag hangs from a strap across the chest, on rays from the middle of the trunk.
    c = V(-.02, (J('neck_01')[0][1] + J('pelvis')[0][1]) / 2 + .02, .01); way = unit(V(.115, J('neck_01')[0][1] + .01, 0) - V(-hip, y, 0)); sash = T.Pipe(c, c + unit(np.cross(way, [0, 0, 1])) * .1, (0, 0, 1), .17); T.sew(P, cl['trunk'], sash, [(0., a) for a in np.linspace(-180, 180, 37)], black, .030, 'sash', lambda d: d.weave(2.2, .25).groove([(.10, 0), (.10, 1)], .6, .5).groove([(.90, 0), (.90, 1)], .6, .5), off=.0080, reach=.42)
    # The phones' own band goes over the crown.
    a = np.linspace(0, np.pi, 25); arc = np.stack([np.cos(a) * .0865, ear[1] + .012 + np.sin(a) ** .8 * (h.tall + .016 - ear[1] - .012), np.full(25, ear[2] + .004)], -1); out = unit(arc - V(0, ear[1] + .02, ear[2])); P.put(W.rim(np.stack([arc + V(0, 0, z) for z in (-.009, -.003, .003, .009)], 1), out[:, None], .005), 'arc', lambda d: d.groove([(.5, .1), (.5, .9)], 2., .6), base=black, w='head', away=V(0, ear[1], ear[2]))
    def edge(d): d.groove([(0, .52), (1, .52)], 1.2, 1.1); d.paint([(0, .60), (1, .60), (1, .86), (0, .86)], (.50, .11, .015)); [d.groove([(x, .86), (x + .002, 1)], 1.6, 1.6) for x in np.linspace(0, 1, 60)]; d.paint([(0, .88), (1, .88), (1, 1), (0, 1)], (.03, .03, .032))
    F.soles(o, P, lasts, .027, .006, .005, draw=edge, q=foot); F.laces(o, P, lasts, foot, (.70, .655, .61, .565, .52, .475), .017)
    P.close(); return o

def officer(S):
    """The one in charge: a long coat over armor, and a helmet that comes off a tired face."""
    return guard(S, chief=True)

TAILS = {'fl': 32, 'l': 92, 'bl': 150, 'br': -150, 'r': -92, 'fr': -32}
def tails(o, slit, parts=('trim',), links=4):
    """Chains of bones in the skirt of a coat, for the wind to move: tail_fl_01 and on, at the front, side and back of each half. What they hold follows no leg."""
    b, h = o.body, o.h; coats = [q for q in o.parts if q.get('skirt')]; P = np.concatenate([q['p'] for q in coats]); top, end = b.bone('pelvis')[0][1] - .01, P[:, 1].min() + .01; P = P[P[:, 1] < top + .05]; deg = lambda p: np.degrees(np.arctan2(p[:, 0], p[:, 2])); at = deg(P); n0 = len(h.names); ys = np.linspace(top, end, links + 1); h.names = list(h.names)
    def place(a, y): i = np.argsort(np.abs((at - a + 180) % 360 - 180) / 20 + np.abs(P[:, 1] - y) / .03)[:30]; c = P[i].mean(0); r = np.hypot(c[0], c[2]); return V(r * np.sin(np.radians(a)), y, r * np.cos(np.radians(a)))
    for n, a in TAILS.items():
        for i in range(links): name = f'tail_{n}_{i + 1:02d}'; h.names.append(name); h.bones[name] = dict(parent='pelvis' if not i else f'tail_{n}_{i:02d}', head=place(a, ys[i]), tail=place(a, ys[i + 1]))
    few = getattr(o, 'few', None)
    for q in o.parts + (few.parts if few else []):
        w = np.c_[q['w'], np.zeros((len(q['w']), len(h.names) - n0))]; q['w'] = w
        if not (q.get('skirt') or q['m'] in parts): continue
        p = q['p']; soft = lambda x: (lambda t: t * t * (3 - 2 * t))(np.clip(x, 0, 1)); k = soft((top + .10 - p[:, 1]) / .10)[:, None]; hips = np.zeros_like(w); hips[:, h.names.index('pelvis')] = 1; w = w * (1 - k) + hips * k; t = (top - p[:, 1]) / (top - end) * links; share = soft(t / .9)[:, None]
        # Round the coat: between two chains. The front is open, and at the back both halves meet only above the slit.
        a = deg(p); m = np.abs(a); left = a > 0; S = np.zeros((len(p), 6)); names = list(TAILS); f = np.clip((m - 32) / 60, 0, 1), np.clip((m - 92) / 58, 0, 1); own = np.stack([1 - f[0], f[0] * (1 - f[1]), f[1]], 1); S[left, :3] = own[left]; S[~left, 3:] = own[~left][:, ::-1]; both = np.clip((m - 150) / 30, 0, 1) * .5 * soft((p[:, 1] - slit) / .10); i, j = names.index('bl'), names.index('br'); x, y = S[:, i].copy(), S[:, j].copy(); S[:, i] = np.where(m > 150, np.where(left, 1 - both, both), x); S[:, j] = np.where(m > 150, np.where(left, both, 1 - both), y)
        # Down the coat: between two links.
        u = np.clip(t - .5, 0, links - 1); z = np.stack([np.clip(1 - np.abs(u - i), 0, 1) for i in range(links)], 1); w = w * (1 - share); w[:, n0:] += (S[:, :, None] * z[:, None]).reshape(len(p), -1) * share; q['w'] = w
def tracks(o, h, size=1024):
    """The fine tracks that run under a telepath's skin, from a ring at the wrist to every finger, as light and as color."""
    k = [q for q in o.parts if q['m'] == 'skin'][-1]; p, t, uv = k['p'], k['t'], k['uv']; tree = W.BVHTree.FromPolygons([W.Vector(x) for x in p], t.tolist()); J = o.body.bone; n = o.materials['skin']['color'].shape[0]; m = np.zeros((n, n), np.float32)
    for s in 'lr':
        wrist, mid = J('hand_' + s)[0], J('middle_01_' + s)[0]; reach = unit(mid - wrist); across = J('index_01_' + s)[0] - J('pinky_01_' + s)[0]; out = unit(np.cross(reach, across)); palm = J('thumb_03_' + s)[0] - J('index_01_' + s)[0]; out = out * (-np.sign(out @ palm) or 1); side = unit(np.cross(out, reach)); up = unit(J('lowerarm_' + s)[0] - wrist); L = []
        for i, f in enumerate(('thumb', 'index', 'middle', 'ring', 'pinky')): a, c, d = J(f'{f}_01_' + s)[0], J(f'{f}_02_' + s)[0], J(f'{f}_03_' + s)[0]; L.append([wrist + up * .012 + side * (.016 - .008 * i) * np.sign(across @ side), *([] if f == 'thumb' else [wrist + (a - wrist) * .45 + side * .003 * np.sin(i * 2.)]), a, c, d])
        L.append([wrist + up * .012 + side * x for x in np.linspace(-.026, .026, 9)])
        for line in L:
            line = np.array(line); z = np.r_[0, np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))]
            for d in np.arange(0, z[-1], .00025):
                c = V(*[np.interp(d, z, line[:, i]) for i in range(3)]); hit = tree.ray_cast(W.Vector(c + out * .05), W.Vector(-out), .08)
                if hit[0] is None: continue
                T = t[hit[2]]; A = np.c_[p[T], np.ones(3) * 1e-3].T; g = np.linalg.lstsq(np.r_[p[T].T, np.ones((1, 3))], np.r_[np.array(hit[0]), 1], rcond=None)[0]; c = (g @ uv[T]) * n; cv2.circle(m, tuple(np.round(c * 16).astype(int)), int(1.1 * 16), 1., -1, cv2.LINE_AA, 4)
    # These hands are the ones that the player sees up close, so they take the color of those (tools/hand.py).
    on = np.zeros((n, n), np.float32); [cv2.fillConvexPoly(on, np.round(x * n * 16).astype(np.int32), 1., cv2.LINE_8, 4) for x in uv[t]]; g = linear(o.materials['skin']['color']); solid = (on > .5)[..., None] * 1.; mean = cv2.GaussianBlur(g * solid, (0, 0), 30) / np.maximum(cv2.GaussianBlur(solid, (0, 0), 30)[..., None], 1e-3); on = cv2.GaussianBlur(cv2.dilate(on, np.ones((9, 9))), (0, 0), 3)[..., None]; o.materials['skin']['color'] = srgb(g * (1 - on + on * np.array((.29, .15, .095), np.float32) / np.maximum(mean, .05)))
    line = cv2.GaussianBlur(m, (0, 0), .8); halo = cv2.GaussianBlur(m, (0, 0), 5); a = o.materials['skin']['color']; k = np.clip(line * .5 + halo * .5, 0, 1)[..., None] * .35; o.materials['skin']['color'] = a * (1 - k) + srgb(np.array((.10, .17, .17), np.float32)) * k; o.materials['skin']['glow'] = cv2.resize(srgb((line[..., None] + halo[..., None] * .5) * np.array((.005, .023, .027), np.float32)), (size, size), interpolation=cv2.INTER_AREA)

LINE = (.03, .34, .39)
def you(S):
    """Whoever plays, as others see them: nobody in particular, in a long dark shell that the wind can take."""
    h = Human(S, gender=.5, age=27, muscle=.58, weight=.42, height=.58, race={'asian': .34, 'caucasian': .33, 'african': .33}, seed=77); o = Person(h, 'you'); b = o.body; J = b.bone; r = np.random.default_rng(77)
    skin(o, 'young_asian_female', tone=(.44, .35, .30)); head(o, h, J('neck_01')[0][1] - .05, arm=.50); tracks(o, h); features(o, h, 'darkbrown', 'eyebrow001', 'eyelashes01')
    rain_on(o, 'coat', (.034, .036, .041), .36, dim=.02); cloth(o, 'cloth', 'denim_fabric_05', .27, (1., 0.), (.045, .047, .054), 1., 768); cloth(o, 'knit', 'jogging_melange', .20, (1., 0.), (.050, .052, .060), 1., 512)
    foot, lasts = shoes(o, h, '03', 1.5, .34); hip, neck = J('pelvis')[0][1], J('neck_01')[0][1]; slit = hip - .10; CUFF = .74
    leg = pants(o, 'cloth', (1, 1, 1), 14000, top=.07, along=.08, round_=.03, ankle=.80); under = o.parts[-1]
    p, f, top = coat(o, .60, .10, .024, .05, .05, over=(under['p'], under['t']), hem=.26, collar=(.072, 0), cuff=CUFF, seed=77, neck=(.020, -.35), apart=(((neck + .09, .040), (hip - .58, .125)), slit)); low = p[:, 1].min(); t0 = T.Pipe((0, neck, J('spine_03')[0][2]), (0, low, J('spine_03')[0][2]), (0, 0, 1), .16); waist = neck - hip - .10
    flutes = [(waist + .14 + r.uniform(-.05, .06), a + r.normal(0, 6), t0.long - .01, a + r.normal(0, 8), .0060 * r.uniform(.6, 1.3), .019 * r.uniform(.8, 1.3), r.normal(0, .01)) for a in np.r_[np.arange(40, 180, 27), -np.arange(40, 180, 27)]]
    p, f = worn(o, p, f, 77, body=pulled(r, high=.0055, wide=.011, waist=waist) + flutes, high=.0060, wide=.0100, pipe=t0); whole = p, f; p2, f2 = p, f
    edge = np.concatenate([p[l] for l in W.rims(f) if len(l) > 300]); hemline = T.edge_of(t0, edge[edge[:, 1] < low + .10])
    for l in W.rims(f): p2, f2 = W.hem(p2, f2, l, .022, .003)
    p, f = thin(p2, f2, 30000); near = surface(p, f); cl = parts(o, p, f); lay(o, 'coat', p, f, fine=(p2, f2), soft=3, only=[n for n in b.names if n not in ('neck_01', 'head')]); hangs(o)   # the collar stays when the head turns
    # Under it: a plain dark jersey with a high neck.
    q, g = suit(o, ease=.007, along=.04, round_=.03, neck=.075, seed=78); q = W.under(q, g, *whole, gap=.010, reach=.06); g = [x for x in g if all(abs(q[v][0]) < .19 and q[v][1] > hip + .03 for v in x)]; used = np.unique(np.concatenate([np.array(x) for x in g])); to = np.full(len(q), -1); to[used] = np.arange(len(used)); lay(o, 'knit', q[used], [[to[v] for v in x] for x in g], most=9000)
    P = Plates(o, 'trim', read(f'{ART}/plastic_s.webp')[..., 1], 2048, rain=.7, wear=0.); body = dict(color=(.033, .035, .040), rough=.36); thread = T.stitched(thread=(.07, .075, .08)); black = dict(color=(.010, .010, .011), rough=.42)
    def lit(d): d.groove([(.5, 0), (.5, 1)], 3.6, .8); d.light([(.30, -.1), (.70, -.1), (.70, 1.1), (.30, 1.1)])
    T.sew(P, cl['trunk'], t0, [(.02, 180), (neck - slit - .01, 180)], body, .012, 'line', lit, piece=.07, off=.0024, glow=LINE)
    for k in (1, -1):
        T.sew(P, cl['trunk'], t0, [(.17, 96 * k), (t0.long - .03, 96 * k)], body, .011, draw=thread)
        e = edge[(edge[:, 2] > 0) & (edge[:, 0] * k > 0) & (edge[:, 1] > low + .02) & (edge[:, 1] < neck - .03)]; s, th, rad = t0.of(e); z = np.linspace(s.min() + .01, s.max() - .01, 14); i = np.argsort(s); path = np.stack([z, np.interp(z, s[i], (th + np.sign(th) * np.degrees(.017 / np.maximum(rad, .05)))[i])], -1); T.sew(P, cl['trunk'], t0, path, body, .012, draw=thread)
        a = np.linspace(42, 172, 12); T.sew(P, cl['trunk'], t0, [(hemline(x * k) - .022, x * k) for x in a], body, .010, draw=thread, piece=.09, off=.0016)
        T.sew(P, cl['trunk'], t0, [(neck - slit + .02, 180 - 5 * k), (t0.long - .03, 180 - 4 * k)], body, .010, draw=thread)
        def flap(d): d.groove([(.05, .14), (.95, .14), (.95, .92), (.05, .92)], .8, .6, True).lift(d.ring(.5, .76, 6.), 1.8, .4, (.05, .05, .052), .3, .7)
        P.put(W.plate(b, [], V(0, hip + .06, 0), V(0, hip - .04, 0), V(k, 0, .35), (24, 24), (0, .75), .005, .004, (14, 8), .12, 1., near=near), 'flap', flap, base=body)
    # A loose yoke over the shoulder blades, for the rain, and half a belt that draws the back in.
    def yoke(d): d.groove([(0, .955), (1, .955)], .7, .6).groove([(.02, 0), (.02, 1)], .7, .6).groove([(.98, 0), (.98, 1)], .7, .6); d.light([(.497, 0), (.503, 0), (.503, 1), (.497, 1)])
    P.put(W.plate(b, [], V(0, neck - .035, -.01), V(0, neck - .215, -.01), (0, 0, -1), (74, 74), (0, 1), .006, .004, (40, 20), .05, 1.2, near=cl['trunk'], lift=lambda u, v: .005 * v * v), 'yoke', yoke, base=body, glow=LINE)
    P.put(T.strip(cl['trunk'], t0, [(waist, 108), (waist + .006, 180), (waist, 252)], .046, 31, .005, thick=.004, across=5), 'belt', lambda d: [d.groove([(x, 0), (x, 1)], .7, .6) for x in (.10, .90)] + [d.lift(d.ring(.5, y, 8.), 2.2, .5, (.05, .05, .052), .3, .8) for y in (.07, .17, .83, .93)], base=body, away=V(0, hip + .10, 0))
    for s in 'lr':
        q, e = T.limb(b, 'arm', s); l = J('lowerarm_' + s); end = ((l[0] + (l[1] - l[0]) * CUFF) - q.a) @ q.d
        T.sew(P, near, q, [(.012, a) for a in np.linspace(-50, 230, 11)], body, .011, draw=thread, reach=.15); T.sew(P, cl['arm_' + s], q, [(.03, 165), (end - .02, 165)], body, .010, 'line', lit, piece=.07, off=.0024, glow=LINE)
    ends(o, P, cl, 'arm', CUFF, black, 'rubber', .015, draw=lambda d: [d.groove([(0, y), (1, y)], .8, .8) for y in np.linspace(.1, .9, 6)], lean=lambda v: .002 * v)
    o.materials['coat']['both'] = True; P.close(glow=(1, 1, 1))
    G = Plates(o, 'gear', read(f'{ART}/plastic_s.webp')[..., 1], 768, rain=.2, wear=.3, under=(.05, .05, .05)); tb = trunk(b, -.13); w = neck - hip - .035
    F.soles(o, G, lasts, .017, .008, .0008, base=dict(color=(.018, .018, .019), rough=.8), q=foot, draw=lambda d: [d.groove([(x, .35), (x + .004, 1)], 2.4, 2.) for x in np.linspace(0, 1, 44)])
    # Boots up to the calf, with the trousers tucked in, a strap round the ankle and another under the edge.
    hide = dict(color=(.016, .015, .0145), rough=.34)
    both = [x for x in o.parts if x['m'] in ('cloth', 'boots')]; both = np.concatenate([x['p'] for x in both]), np.concatenate([x['t'] + k for x, k in zip(both, np.cumsum([0] + [len(x['p']) for x in both]))])
    for s in 'lr':
        q, _ = T.limb(b, 'leg', s); c = J('calf_' + s); y = lambda a: (c[0] + (c[1] - c[0]) * a - q.a) @ q.d; k = 1 if s == 'l' else -1; on = surface(both[0], [t for t in both[1] if (both[0][t][:, 0] * k > 0).all()]); only = ['calf_' + s, 'foot_' + s]
        def shaft(d): [d.groove([(x, 0), (x, 1)], .9, .9) for x in (.25, .75)]; d.groove([(0, .05), (1, .05)], .8, .7)
        for name, a0, a1, off, draw in (('shaft', .60, .985, .004, shaft), ('strap', .635, .69, .0085, lambda d: d.groove([(0, .14), (1, .14)], .6, .5).groove([(0, .86), (1, .86)], .6, .5)), ('strap', .895, .935, .0125, None)):
            for g in T.band(on, q, y(a0), y(a1), off=off, rows=13 if name == 'shaft' else 5, soft=3., grow=5, parts=2): G.put(g, name, draw, base=hide, away='tube', only=only, **(dict(tint=(.6, .6, .6)) if name == 'strap' else {}))
    O, _, far = tb.on(leg['trunk'], np.array([w]), np.array([0.])) if 'trunk' in leg else (None, None, None); [G.put(g, 'strap', None, base=hide, away='tube', w='pelvis') for g in T.band(leg['trunk'], tb, w - .019, w + .019, off=.003, span=(-62, 62), n=25, parts=2)]; G.put(W.block(V(0, neck - w, 0) * [0, 1, 0] + O[0] * [1, 0, 1] + V(0, 0, far[0] + .005), (1, 0, 0), (0, 1, 0), (.046, .034, .005)), 'buckle', lambda d: d.groove([(.2, .22), (.8, .22), (.8, .78), (.2, .78)], 2., 1.6, True), base=dict(color=(.10, .10, .105), rough=.3, metal=.9), w='pelvis')
    G.close(); tails(o, slit); return o

def umbrella(S):
    """Clear vinyl with rain on it. It stands at the hand that holds it."""
    h = Human(S); o = Person(h, 'umbrella'); rain_on(o, 'vinyl', (.80, .88, .92, .20), .10, .40, drops=1.6); o.materials['vinyl'] |= dict(blend=True, both=True); o.material('steel', tint=(.30, .31, .33), rough=.3, metal=1.); o.material('handle', tint=(.02, .02, .022), rough=.35)
    R, deep, top, n = .56, .27, .78, 8; a = np.linspace(0, 2 * np.pi, n * 10 + 1); s = np.linspace(.012, 1, 15); A, K = np.meshgrid(a, s); between = np.abs(np.sin(A * n / 2)); r = R * np.sin(K * 1.32) / np.sin(1.32) * (1 - .055 * between ** 1.5 * K ** 3); y = top - deep * (1 - np.cos(K * 1.32)) / (1 - np.cos(1.32)) - .018 * between * K ** 1.5 * (1 - K * .4)
    p = np.stack([np.cos(A) * r, y, np.sin(A) * r], -1); i = np.arange(A.size).reshape(A.shape); q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4); o.add('vinyl', p.reshape(-1, 3), np.concatenate([q[:, [0, 2, 1]], q[:, [0, 3, 2]]]), np.stack([A * R * .8, K * R * 1.2], -1).reshape(-1, 2) / .40, 'pelvis')
    def rod(m, a, b, r, k=8, **q): p, t, uv = W.rod(a, b, r, k, **q); o.add(m, p, t, uv, 'pelvis')
    for j in range(n):
        t = j / n * 2 * np.pi; d = V(np.cos(t), 0, np.sin(t)); line = [d * (R * np.sin(k * 1.32) / np.sin(1.32)) + V(0, top - .004 - deep * (1 - np.cos(k * 1.32)) / (1 - np.cos(1.32)), 0) for k in np.linspace(.02, 1.0, 9)]
        for a0, b0 in zip(line, line[1:]): rod('steel', a0, b0, .0016, 5)
        rod('steel', V(0, top - .20, 0), line[4], .0014, 5); rod('handle', line[-1], line[-1] + (line[-1] - line[-2]) * .12, .0032, 6)
    rod('steel', V(0, .06, 0), V(0, top + .05, 0), .0048, 10); rod('handle', V(0, top + .04, 0), V(0, top + .075, 0), .006, 8, r2=.004); rod('handle', V(0, top - .215, 0), V(0, top - .185, 0), .011, 12); rod('handle', V(0, -.02, 0), V(0, .07, 0), .012, 14)
    bend = [V(.035 - .035 * np.cos(t), -.02 - .035 * np.sin(t), 0) for t in np.linspace(0, np.pi, 11)]
    for a0, b0 in zip(bend, bend[1:]): rod('handle', a0 - (b0 - a0) * .4, b0 + (b0 - a0) * .4, .0118, 12)
    o.rigid = True; return o

KINDS = {'you': you, 'agent': agent, 'umbrella': umbrella, 'cook': cook, 'clerk': clerk, 'courier': courier, 'officer': officer, 'guard': guard, 'passer': passer}
LEAN = {'armor': .5, 'rubber': .6, 'trim': .7, 'wool trim': .75, 'shirt trim': .75, 'shell': .9, 'frame': .6}
if __name__ == '__main__':
    t0 = time.time(); S = Source(ARA, MPFB); os.makedirs(OUT, exist_ok=True)
    for who in sys.argv[4:]:
        bpy.ops.wm.read_factory_settings(use_empty=True); o = KINDS[who](S); who in ('you', 'umbrella') or skirt(o, *(() if who in ('guard', 'officer') else ('trim', 'wool trim', 'shirt trim'))); print(f'{who} built after {time.time() - t0:.0f} s', flush=True); rigid = getattr(o, 'rigid', False); rigid or (slim(o, LEAN | ({'cloth': .7} if who == 'guard' else {'coat': .85} if who == 'officer' else {'cloth': .85} if who == 'courier' else {})), o.shade()); o.write(f'{OUT}/{who}.glb', rigid); rigid or far(o).write(f'{OUT}/{who}-far.glb'); print(f'{who} written after {time.time() - t0:.0f} s', flush=True)
