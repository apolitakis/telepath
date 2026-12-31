"""Light for the corner: python tools/scan/bake.py <work folder> <assets folder> [samples] [map size]

Cycles sends light from every sign and lamp round the street. Large faces get it as a picture (light.webp), small
things in their corners. Both hold the square root of light / 2, so that the dark keeps its steps.
"""
import pickle, sys, time
import bpy
import numpy as np
import shapes as S
WORK, OUT = sys.argv[1:3]; SAMPLES = int(sys.argv[3]) if len(sys.argv) > 3 else 96; SIZE = int(sys.argv[4]) if len(sys.argv) > 4 else 2048
MOST = 2.
D = pickle.load(open(f'{WORK}/city.pkl', 'rb')); M = D['meshes']; S.CHARTS[:] = D['charts']; S.EDGES[:] = D['edges']; t0 = time.time()
# Average colors of the surfaces, which is all that bounced light needs.
ALBEDO = {'asphalt': .035, 'paving': (.16, .14, .12), 'slabs': .10, 'plaster': (.24, .23, .20), 'concrete': .14, 'cast': .2, 'paint': (.28, .28, .25), 'stone': .14, 'tiles': .48, 'steel': .25, 'sheet': .3, 'plate': .18, 'rubber': .02, 'plastic': .3,
          'weave': .25, 'canvas': .35, 'marble': .06, 'timber': (.20, .12, .06), 'boards': (.2, .16, .12), 'rust': (.12, .05, .025), 'tactile': (.3, .17, .03), 'bags': .02, 'hung': (.05, .012, .012), 'print': .3, 'pane': .02, 'glass': 1., 'curtain': .03, 'screen': .02, 'lightbox': .4}
HIDDEN = {'glow', 'neon', 'glass'}
def col(m): c = ALBEDO.get(m, .25); return (*c, 1) if isinstance(c, tuple) else (c, c, c, 1)

bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; cy = sc.cycles
cy.samples = SAMPLES; cy.use_adaptive_sampling = False; cy.max_bounces = 5; cy.diffuse_bounces = 5; cy.sample_clamp_indirect = 6; cy.use_light_tree = True; cy.device = 'CPU'
w = bpy.data.worlds.new('sky'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.0135, .0125, .0165, 1)
uv, used, high = S.pack((SIZE, SIZE)); print(f'light map {used:.0%} used, {high:.0%} high', flush=True)
picture = bpy.data.images.new('light', SIZE, SIZE, float_buffer=True, alpha=False)

def material(m, target):
    k = bpy.data.materials.new(m); k.use_nodes = True; n = k.node_tree; n.nodes.clear(); o = n.nodes.new('ShaderNodeOutputMaterial'); b = n.nodes.new('ShaderNodeBsdfDiffuse'); b.inputs[0].default_value = col(m); n.links.new(b.outputs[0], o.inputs[0])
    if target: i = n.nodes.new('ShaderNodeTexImage'); i.image = picture; n.nodes.active = i
    return k
def mesh(name, keys, target):
    """One object from many materials. Returns where each one's corners start."""
    P, N, T, I, U, at, k = [], [], [], [], [], {}, 0; me = bpy.data.meshes.new(name)
    for i, key in enumerate(keys):
        g = M[key]; at[key] = k; P.append(g['p']); N.append(g['n']); T.append(g['t'] + k); I.append(np.full(len(g['t']), i)); k += len(g['p'])
        if target:
            g['uv1'] = np.zeros((len(g['p']), 2), np.float32)
            for first, c in uv.get(key, {}).items(): g['uv1'][first:first + 4] = c
            U.append(g['uv1'])
        me.materials.append(material(key.split('|')[0], target))
    P, N, T, I = map(np.concatenate, (P, N, T, I)); q = P[:, [0, 2, 1]] * [1, -1, 1]; nq = N[:, [0, 2, 1]] * [1, -1, 1]
    me.vertices.add(len(q)); me.vertices.foreach_set('co', q.astype(np.float32).ravel()); me.loops.add(T.size); me.loops.foreach_set('vertex_index', T.astype(np.int32).ravel()); me.polygons.add(len(T)); me.polygons.foreach_set('loop_start', np.arange(0, T.size, 3, dtype=np.int32)); me.polygons.foreach_set('material_index', I.astype(np.int32)); me.update()
    me.polygons.foreach_set('use_smooth', np.ones(len(T), bool)); me.normals_split_custom_set_from_vertices(nq.astype(np.float32).tolist() if len(nq) < 10 else nq.astype(np.float32))
    if target: l = me.uv_layers.new(name='light'); l.uv.foreach_set('vector', np.concatenate(U)[T.ravel()].astype(np.float32).ravel())
    else: a = me.color_attributes.new('light', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = a
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o, at, k

big, _, _ = mesh('big', [k for k in M if k.endswith('|map')], True)
small_keys = [k for k in M if k.endswith('|prop') and k.split('|')[0] not in HIDDEN]
small, at, count = mesh('small', small_keys, False)
other, _, _ = mesh('other', ['pane|room'], False)
P, C = [], {}
for q, c in D['emit']: C.setdefault(tuple(np.round(c, 4)), []).append(q)
for c, qs in C.items():
    me = bpy.data.meshes.new('e'); v = [(x, -z, y) for q in qs for x, y, z in q]; me.from_pydata(v, [], [(i, i + 1, i + 2, i + 3) for i in range(0, len(v), 4)]); k = bpy.data.materials.new('e'); k.use_nodes = True; n = k.node_tree; n.nodes.clear(); o = n.nodes.new('ShaderNodeOutputMaterial'); e = n.nodes.new('ShaderNodeEmission'); n.links.new(e.outputs[0], o.inputs[0]); s = max(c); e.inputs[0].default_value = (*[x / s for x in c], 1); e.inputs[1].default_value = s
    me.materials.append(k); ob = bpy.data.objects.new('e', me); sc.collection.objects.link(ob); ob.visible_diffuse = True
print(f'scene ready after {time.time() - t0:.0f} s', flush=True)

def bake(o, target, samples):
    cy.samples = samples
    for x in bpy.data.objects: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o; sc.render.bake.margin = 3; sc.render.bake.use_clear = True
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, target=target, margin=3, use_clear=True); print(f'{o.name} lit after {time.time() - t0:.0f} s', flush=True)
bake(big, 'IMAGE_TEXTURES', SAMPLES); bake(small, 'VERTEX_COLORS', max(48, SAMPLES))
a = np.empty(SIZE * SIZE * 4, np.float32); picture.pixels.foreach_get(a); a = a.reshape(SIZE, SIZE, 4)[::-1, :, :3].copy(); np.save(f'{WORK}/light_raw.npy', a)
q = np.empty(count * 4, np.float32); small.data.color_attributes['light'].data.foreach_get('color', q); q = np.nan_to_num(q.reshape(-1, 4)[:, :3])
np.savez(f'{WORK}/small_light.npz', light=q, keys=small_keys, at=[at[k] for k in small_keys])
print('brightest', a.max((0, 1)), 'typical', np.median(a[a.sum(2) > 0], 0), 'small typical', np.median(q, 0))
pickle.dump(M, open(f'{WORK}/lit.pkl', 'wb'))
