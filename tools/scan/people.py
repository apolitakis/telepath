"""The people of the city: python tools/scan/people.py <scans> <pictures of surfaces> <out folder> <who ...>"""
import glob, hashlib, importlib.util, os, sys, time
import bpy, cv2
import numpy as np
import wear as W
from human import Human, Source
from person import Person, Plates, srgb
SCANS, ART, OUT = sys.argv[1:4]
ARA = f'{SCANS}/np/ara3d-data/package/assets'; MPFB = os.path.dirname(importlib.util.find_spec('anny').origin) + '/data/mpfb2'; FONT = f'{SCANS}/fonts'
unit, V = W.unit, lambda *a: np.array(a, float)
linear = lambda a: np.where(a <= .04045, a / 12.92, np.power((a + .055) / 1.055, 2.4))
def read(p): return cv2.cvtColor(cv2.imread(p, cv2.IMREAD_COLOR), cv2.COLOR_BGR2RGB).astype(np.float32) / 255

def cloth(o, name, scan, size, rough=(1., 0.), tint=(1, 1, 1), bump=1., px=1024):
    """A scanned cloth as a material whose places are meters over size."""
    c, n, s = (cv2.resize(read(f'{ART}/{scan}{x}'), (px, px), interpolation=cv2.INTER_AREA) for x in ('.webp', '_n.jpg', '_s.webp')); o.material(name, color=c, normal=n[..., :], orm=np.stack([s[..., 0], np.clip(s[..., 1] * rough[0] + rough[1], 0, 1), np.zeros((px, px), np.float32)], -1), tint=tint, bump=bump); o.materials[name]['size'] = size
def lay(o, name, p, f, color=(1, 1, 1), most=None, w=None, only=None, turn=False):
    """Cloth in place: flattened for its picture, thinned to most triangles."""
    if most: p, f = thin(p, f, most)
    vi, t, uv = W.cloth_uv(p, f); q = p[vi]; o.add(name, q, t, uv / o.materials[name]['size'], w, color, only=only); return q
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
    d = hashlib.sha1(open(W.__file__, 'rb').read()[:0] + p.tobytes() + repr(sorted((n, v.tobytes() if isinstance(v, np.ndarray) else v) for n, v in k.items() if n != 'solid')).encode()).hexdigest()[:16]; at = f'/tmp/hung-{d}.npy'
    if not os.path.exists(at): np.save(at, W.hang(p, f, b, **k))
    return np.load(at)
def arms_of(h, s): return [f'hand_{s}'] + [n for n in h.names if n.endswith('_' + s) and n.split('_')[0] in ('thumb', 'index', 'middle', 'ring', 'pinky')]
def suit(o, ease=.012, along=.13, round_=.08, bend=.25, levels=2, neck=.05, cuff=.93, ankle=.86, hold=None, seed=1):
    b, h = o.body, o.h; nk = b.bone('neck_01'); cuts = [(nk[0] + [0, neck, 0], (0, 1, -.25), ['neck_01', 'head', 'spine_03', 'clavicle_l', 'clavicle_r'])]
    for s in 'lr': f = b.bone('lowerarm_' + s); cuts.append((f[0] + (f[1] - f[0]) * cuff, unit(f[1] - f[0]), ['lowerarm_' + s, *arms_of(h, s)])); c = b.bone('calf_' + s); cuts.append((c[0] + (c[1] - c[0]) * ankle, unit(c[1] - c[0]), ['calf_' + s, 'foot_' + s, 'ball_' + s]))
    p, f = W.shell(b, cuts, ease, levels); pin = np.zeros(len(p)); [pin.__setitem__(r, 1) for r in W.rims(f)]
    if hold: pin = np.maximum(pin, hold(p))
    return hung(p, f, b, along=along, round_=round_, bend=bend, pin=pin, seed=seed), f

DARK, PALE, SIGN = (.030, .032, .036), (.55, .54, .50), (.62, .17, .02)
def guard(S):
    h = Human(S, gender=1, age=34, muscle=.72, weight=.58, height=.57, race={'asian': .7, 'caucasian': .3}, seed=3); o = Person(h, 'guard'); b = o.body; J = lambda n: b.bone(n)
    cloth(o, 'cloth', 'canvas', .30, (1.0, -.12), (.115, .120, .135), 1.); cloth(o, 'rubber', 'rubber', .35, (.8, 0.), (.55, .55, .55), .7, 512)
    p, f = suit(o, along=.13, round_=.07, bend=.22)
    P = Plates(o, 'armor', read(f'{ART}/paint_s.webp')[::2, ::2, 1], 2048, rain=.8); chest = ['spine_01', 'spine_02', 'spine_03', 'clavicle_l', 'clavicle_r', 'pelvis']
    lo, hi = J('spine_01')[0], J('neck_01')[0]; at = lambda t: lo + (hi - lo) * t; c0, c1 = V(0, lo[1], .0), V(0, hi[1], .0); L = c1[1] - c0[1]
    dark, web = dict(color=DARK, rough=.46), dict(color=(.028, .029, .030), rough=.85)
    # Vest: webbing over the whole trunk, hard plates on top of it.
    def vest(s): s.weave(12, .7); [s.groove([(x, 0), (x, 1)], 1.2, 1.) for x in np.linspace(.04, .96, 13)]
    P.put(W.plate(b, chest, c1, c0, (0, 0, 1), (88, 88), (0.16, 0.90), .030, .012, (34, 22), .04, 2.), 'vest front', vest, base=web, rain=0, wear=.2); P.put(W.plate(b, chest, c1, c0, (0, 0, -1), (88, 88), (0.10, 0.90), .030, .012, (34, 22), .04, 2.), 'vest front')
    def front(s):
        s.lift(s.box(.07, .05, .93, .60, 22), 2.6, .7).lift(s.box(.30, .66, .70, .95, 14), 2.0, .6); s.groove([(.5, .05), (.5, .60)], 1.6, 1.8).groove([(.07, .34), (.38, .34), (.46, .42), (.54, .42), (.62, .34), (.93, .34)], 1.8, 2.); s.vent(.36, .72, .64, .90, 5)
        s.paint([(.10, .44), (.31, .44), (.31, .54), (.10, .54)], PALE, .5).write('夜警', JP, .205, .49, 31, (.03, .03, .03)); s.write('07', LATIN, .80, .49, 34, PALE); [s.bolt(x, y) for x in (.11, .89) for y in (.10, .56)]; s.paint([(.62, .115), (.88, .115), (.88, .135), (.62, .135)], SIGN)
        [s.paint([(.62 + i * .044, .15), (.64 + i * .044, .15), (.625 + i * .044, .20), (.605 + i * .044, .20)], SIGN) for i in range(6)]
    P.put(W.plate(b, chest, c1, c0, (0, 0, 1), (52, 52), (0.08, 0.64), .045, .016, (34, 30), .13, 2.2, bulge=.010, taper=(.86, 1.), lift=lambda u, v: .010 * np.exp(-(u / .16) ** 2) * (1 - v)), 'chest', front, base=dark)
    def rear(s): s.lift(s.box(.10, .08, .90, .92, 26), 2.6, .7).lift(s.box(.36, .16, .64, .84, 8), 3., .6); s.vent(.40, .22, .60, .55, 9); s.write('NIGHT WATCH', LATIN, .5, .66, 13, PALE); [s.bolt(x, y) for x in (.16, .84) for y in (.14, .86)]
    P.put(W.plate(b, chest, c1, c0, (0, 0, -1), (50, 50), (0.05, 0.64), .045, .016, (30, 28), .12, 2.2, bulge=.006), 'back', rear, base=dark)
    def belly(s): [s.groove([(0, y), (1, y)], 2.4, 2.2) for y in (.33, .66)]; [s.lift(s.box(.08, y, .92, y + .22, 8), 1.6, .5) for y in (.055, .39, .72)]
    P.put(W.plate(b, chest, c1, c0, (0, 0, 1), (46, 46), (0.63, 0.95), .040, .012, (26, 16), .08, 2.), 'belly', belly, base=dark)
    def groin(s): s.lift(s.box(.14, .10, .86, .80, 14), 2.2, .7).groove([(.14, .42), (.86, .42)], 1.6, 1.6)
    P.put(W.plate(b, ['pelvis', 'spine_01', 'thigh_l', 'thigh_r'], V(0, J('pelvis')[0][1] + .06, 0), V(0, J('pelvis')[0][1] - .14, .02), (0, 0, 1), (30, 30), (.0, .98), .034, .010, (18, 18), .16, 2., taper=(1.1, .55)), 'groin', groin, base=dark, w='pelvis')
    for k, s in ((1, 'l'), (-1, 'r')): P.put(W.plate(b, ['pelvis', 'spine_01', 'thigh_' + s], V(k * .03, J('pelvis')[0][1] + .04, 0), V(k * .06, J('pelvis')[0][1] - .20, 0), V(k, 0, .15), (46, 46), (0, 1), .034, .010, (20, 20), .16, 2.2, bulge=.008, taper=(1., .9)), 'hip', lambda d: d.lift(d.box(.10, .08, .90, .90, 16), 2.2, .7).groove([(.10, .5), (.90, .5)], 1.6, 1.6).bolt(.2, .2).bolt(.8, .2), base=dark)
    # Belt with pouches.
    hip0, hip1 = V(0, J('pelvis')[0][1] - .02, 0), V(0, J('pelvis')[0][1] + .14, 0); trunk = ['pelvis', 'spine_01', 'thigh_l', 'thigh_r']
    def belt(s): s.weave(8, .5); s.lift(s.box(.46, .1, .54, .9, 6), 3., .5, (.10, .10, .105), .35, .8); s.groove([(.5, .1), (.5, .9)], 1.4, 1.5); [s.lift(s.box(x, .15, x + .02, .85, 3), 2.2, .4, (.06, .06, .06), .5, .3) for x in (.2, .3, .7, .8)]
    P.put(W.plate(b, trunk, hip1, hip0, (0, 0, 1), (179.5, 179.5), (.22, .50), .030, .010, (64, 8), 0., 1.6), 'belt', belt, base=web, w='pelvis', rain=.3, wear=.3); hull = b.hull(trunk)
    def pouch(s): s.lift(s.box(.03, .02, .97, .46, 10), 2.4, .8).groove([(.03, .47), (.97, .47)], 1.6, 1.6).lift(s.box(.40, .36, .60, .58, 5), 2.2, .5, (.05, .05, .05), .5); s.groove([(.08, .06), (.92, .06), (.92, .94), (.08, .94)], .9, .7, True)
    for i, (deg, w, tall, deep) in enumerate(((52, .085, .13, .035), (84, .10, .15, .045), (-58, .075, .12, .03), (-92, .11, .16, .05), (150, .13, .12, .045), (-150, .13, .12, .045))):
        d = V(np.sin(np.radians(deg)), 0, np.cos(np.radians(deg))); y = hip0[1] + .055; q = hull.ray_cast(W.Vector(W.B(V(0, y, 0))), W.Vector(W.B(d)), .5); r = q[3] if q[0] is not None else .17; P.put(W.block(V(0, y - .03, 0) + d * (r + .034), np.cross([0, 1, 0], d), (0, 1, 0), (w, tall, deep), puff=.006), 'pouch' if tall < .14 else 'pouch wide', pouch, base=web, w='pelvis', rain=.3, wear=.3)
    # Arms and legs. The outside of an arm faces out and up.
    for s, k in (('l', 1), ('r', -1)):
        ua, la, th, ca = (J(n + s) for n in ('upperarm_', 'lowerarm_', 'thigh_', 'calf_')); out = V(k, .55, -.05)
        def pauldron(d): d.lift(d.box(.10, .08, .90, .66, 16), 2.4, .7).lift(d.box(.16, .74, .84, .94, 8), 1.8, .6).groove([(.10, .36), (.9, .36)], 1.6, 1.6); d.paint([(.16, .43), (.84, .43), (.84, .50), (.16, .50)], SIGN if s == 'l' else PALE); d.bolt(.2, .18).bolt(.8, .18)
        P.put(W.plate(b, ['upperarm_' + s, 'clavicle_' + s, 'lowerarm_' + s], ua[0] - (ua[1] - ua[0]) * .10, ua[1], out, (84, 84), (.0, .56), .036, .014, (28, 22), .16, 2.2, bulge=.010, taper=(1.02, .84)), 'pauldron ' + s, pauldron, base=dark, only=['upperarm_' + s])
        def fore(d): d.lift(d.box(.12, .08, .88, .92, 14), 2.2, .6).lift(d.box(.34, .16, .66, .66, 8), 2.4, .5).groove([(.12, .74), (.88, .74)], 1.6, 1.6).bolt(.24, .84).bolt(.76, .84); d.vent(.40, .24, .60, .42, 4)
        P.put(W.plate(b, ['lowerarm_' + s], la[0], la[1], out * V(1, 1, 1) + V(0, 0, .15), (92, 92), (.10, .92), .030, .010, (26, 24), .12, 2., taper=(1.04, .92)), 'forearm', fore, base=dark, only=['lowerarm_' + s])
        def elbow(d): d.lift(d.ring(.5, .5, 26), 2.6, .7).lift(d.ring(.5, .5, 13), 1.6, .5).bolt(.5, .5, 4)
        P.put(W.plate(b, ['lowerarm_' + s, 'upperarm_' + s], ua[0] + (ua[1] - ua[0]) * .86, la[0] + (la[1] - la[0]) * .16, V(k * .35, .1, -1), (62, 62), (0, 1), .030, .010, (18, 16), .2, 2., bulge=.012), 'elbow', elbow, base=dark)
        def thigh(d): d.lift(d.box(.10, .06, .90, .62, 18), 2.4, .7).lift(d.box(.18, .70, .82, .94, 10), 2., .6).groove([(.10, .30), (.45, .30), (.55, .38), (.90, .38)], 1.7, 1.7).bolt(.18, .13).bolt(.82, .13); d.write('N-07', LATIN, .5, .50, 15, PALE)
        P.put(W.plate(b, ['thigh_' + s], th[0], th[1], V(k * .55, 0, 1), (66, 66), (.24, .80), .040, .014, (26, 26), .14, 2.2, bulge=.006, taper=(1., .9)), 'thigh', thigh, base=dark, only=['thigh_' + s])
        def knee(d): d.lift(d.box(.16, .14, .84, .86, 24), 3., .9).lift(d.box(.28, .36, .72, .64, 10), 2.2, .6).groove([(.16, .28), (.84, .28)], 1.5, 1.4).groove([(.16, .72), (.84, .72)], 1.5, 1.4)
        P.put(W.plate(b, ['thigh_' + s, 'calf_' + s], th[0] + (th[1] - th[0]) * .84, ca[0] + (ca[1] - ca[0]) * .18, V(k * .08, 0, 1), (64, 64), (0, 1), .038, .014, (24, 22), .22, 2.2, bulge=.018), 'knee', knee, base=dict(color=(.045, .047, .05), rough=.6))
        def shin(d): d.lift(d.box(.14, .05, .86, .95, 16), 2.2, .7).lift([(.40, .10), (.60, .10), (.56, .86), (.44, .86)], 3., .8).groove([(.14, .66), (.86, .66)], 1.6, 1.7).bolt(.24, .14).bolt(.76, .14).bolt(.24, .86).bolt(.76, .86)
        P.put(W.plate(b, ['calf_' + s], ca[0], ca[1], V(k * .10, 0, 1), (84, 84), (.16, .93), .030, .012, (28, 30), .10, 2.2, taper=(.96, .88), lift=lambda u, v: .012 * np.exp(-(u / .2) ** 2) * (1 - v * .5)), 'shin', shin, base=dark, only=['calf_' + s])
        for t0, t1, bone, off in ((.52, .60, 'thigh_' + s, .026), (.40, .46, 'calf_' + s, .020), (.62, .70, 'lowerarm_' + s, .018)): x = J(bone); P.put(W.plate(b, [bone], x[0], x[1], V(0, 0, -1) if 'arm' not in bone else -out, (110, 110), (t0, t1), off, .004, (28, 7), 0., 1.4), 'strap', lambda d: d.weave(6, .5), base=web, only=[bone], rain=0, wear=.1)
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
    hoodf = hf[(np.isin(b.who[hf], [h.names.index(n) for n in ('neck_01', 'head', 'spine_03')]).all(1)) & (h.P[hf][:, :, 1].max(1) < e[1] - .02)]; used, back = np.unique(hoodf, return_inverse=True); g = h.P[used]; gt = back.reshape(hoodf.shape); g = g + W.normals(g, W.tris(gt)) * .006; vi, t, uv = W.cloth_uv(g, gt); o.add('cloth', g[vi], t, uv / .30, h.W[used][vi], (.8, .8, .8))
    P.put(W.plate(b, nk, V(0, n0[1] + .10, n0[2] + .02), V(0, n0[1] - .045, n0[2] + .012), (0, 0, 1), (168, 168), (.26, .88), .030, .010, (44, 10), .04, 2.4, least=.078, lift=lambda u, v: .010 * v), 'collar', lambda d: d.groove([(0, .5), (1, .5)], 1.8, 1.8).lift(d.box(.40, .16, .60, .84, 8), 2.2, .6), base=dark, w='spine_03')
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
    lay(o, 'cloth', P.tuck(p, f, skip=('belt', 'pouch', 'pouch wide')), f, most=34000); P.close(); return o

def linearless(path, bright=1.): return srgb(np.clip(linear(read(path)) * bright, 0, 1))
def font(name): return sorted(glob.glob(f'{FONT}/node_modules/@fontsource/{name.split("-*")[0]}/files/{name}-normal*.woff2'))
LATIN, JP = font('noto-sans-jp-*-900'), font('noto-sans-jp-*-700')

KINDS = {'guard': guard}
if __name__ == '__main__':
    t0 = time.time(); S = Source(ARA, MPFB); os.makedirs(OUT, exist_ok=True)
    for who in sys.argv[4:]:
        bpy.ops.wm.read_factory_settings(use_empty=True); o = KINDS[who](S); print(f'{who} built after {time.time() - t0:.0f} s', flush=True); o.shade(); o.write(f'{OUT}/{who}.glb'); print(f'{who} written after {time.time() - t0:.0f} s', flush=True)
