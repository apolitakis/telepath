"""Clothes that hang the way cloth hangs: sewn around the body with room to spare, then the body takes its pose and gravity does the folds."""
import math
import os
import sys
import time
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
import human  # noqa: E402
from human import BONES, F, group, joint  # noqa: E402
from kit import smooth, unit  # noqa: E402

bpy.ops.wm.read_factory_settings(use_empty=True)


def to_b(v):
    return np.stack([v[..., 0], -v[..., 2], v[..., 1]], -1)


def from_b(v):
    return np.stack([v[..., 0], v[..., 2], -v[..., 1]], -1)


def compact(v, f):
    """Only the points that the faces use."""
    idx, inv = np.unique(f, return_inverse=True)
    return v[idx], inv.reshape(f.shape), idx


def blender_mesh(name, v, f):
    me = bpy.data.meshes.new(name)
    f = np.asarray(f)
    faces = [tuple(dict.fromkeys(q)) for q in f.tolist()]
    me.from_pydata(to_b(np.asarray(v)).tolist(), [], faces)
    me.update()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    return o


class Rig:
    """Bones of a body, weights for its points, and poses given as where each bone should point."""

    def __init__(self, v):
        self.v = v
        self.names = list(BONES)
        self.head = {b: joint(v, h) for b, (_, h, _) in BONES.items()}
        self.tail = {b: joint(v, t) for b, (_, _, t) in BONES.items()}

    def heat(self, v, f):
        """Weights for a closed skin, by Blender. Returns (points, bones)."""
        bpy.ops.wm.read_factory_settings(use_empty=True)
        o = blender_mesh('skin', v, f)
        arm = bpy.data.objects.new('rig', bpy.data.armatures.new('rig'))
        bpy.context.scene.collection.objects.link(arm)
        bpy.context.view_layer.objects.active = arm
        bpy.ops.object.mode_set(mode='EDIT')
        for b, (parent, _, _) in BONES.items():
            e = arm.data.edit_bones.new(b)
            e.head, e.tail = to_b(self.head[b]).tolist(), to_b(self.tail[b]).tolist()
            if parent:
                e.parent = arm.data.edit_bones[parent]
            e.use_deform = not b.startswith('eye')
        bpy.ops.object.mode_set(mode='OBJECT')
        o.select_set(True)
        arm.select_set(True)
        bpy.ops.object.parent_set(type='ARMATURE_AUTO')
        w = np.zeros((len(v), len(self.names)), F)
        at = {g.index: self.names.index(g.name) for g in o.vertex_groups if g.name in self.names}
        for i, p in enumerate(o.data.vertices):
            for g in p.groups:
                if g.group in at:
                    w[i, at[g.group]] = g.weight
        lost = w.sum(1) < 1e-4
        if lost.any():
            from scipy.spatial import cKDTree
            good = np.flatnonzero(~lost)
            w[lost] = w[good[cKDTree(v[good]).query(v[lost])[1]]]
        return w / w.sum(1, keepdims=True)

    def matrices(self, pose, much=1.0):
        """pose: {bone: (direction, twist in degrees)} or {bone: (axis x, y, z, degrees)}. Bones not named follow their parent."""
        out = {}
        for b in self.names:
            parent = BONES[b][0]
            up = out[parent] if parent else np.eye(4)
            turn = up[:3, :3]
            at = up[:3, :3] @ self.head[b] + up[:3, 3]
            if b == 'hips' and 'lift' in pose:
                at = at + np.array(pose['lift']) * much
            if b in pose:
                p = pose[b]
                old = turn @ unit(self.tail[b] - self.head[b])
                if len(p) == 2:
                    new, twist = unit(np.array(p[0], float)), math.radians(p[1])
                    axis = np.cross(old, new)
                    s, c = np.linalg.norm(axis), old @ new
                    angle = math.atan2(s, c)
                    turn = about(axis / s if s > 1e-6 else np.array([1.0, 0, 0]), angle * much) @ turn
                    turn = about(turn @ unit(self.tail[b] - self.head[b]), twist * much) @ turn
                else:
                    axis, angle = np.array(p[:3], float), math.radians(p[3])
                    turn = about(unit(axis), angle * much) @ turn
            m = np.eye(4)
            m[:3, :3] = turn
            m[:3, 3] = at - turn @ self.head[b]
            out[b] = m
        return out

    def bend(self, v, w, pose, much=1.0):
        ms = self.matrices(pose, much)
        m = np.stack([ms[b] for b in self.names])
        h = np.c_[v, np.ones(len(v))]
        per = np.einsum('nb,bij->nij', w, m)
        return np.einsum('nij,nj->ni', per, h)[:, :3]


def about(axis, a):
    x, y, z = axis
    c, s = math.cos(a), math.sin(a)
    k = 1 - c
    return np.array([[c + x * x * k, x * y * k - z * s, x * z * k + y * s], [y * x * k + z * s, c + y * y * k, y * z * k - x * s], [z * x * k - y * s, z * y * k + x * s, c + z * z * k]])


def relax(v, f, times, keep=None, much=0.5):
    """Smooths a mesh. keep: 0..1 per point, 1 stays."""
    from scipy.sparse import coo_matrix
    e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 3]], f[:, [3, 0]]])
    e = e[e[:, 0] != e[:, 1]]
    e = np.concatenate([e, e[:, ::-1]])
    a = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(v), len(v))).tocsr()
    a.data[:] = 1
    d = np.maximum(np.asarray(a.sum(1)).ravel(), 1)
    k = much * (1 - (keep if keep is not None else 0))
    for _ in range(times):
        v = v + (a @ v / d[:, None] - v) * (k[:, None] if np.ndim(k) else k)
    return v


def normals(v, f):
    t = np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]])
    t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]
    return smooth(np.asarray(v, float), t)


def finer(v, f, w=None, sharp=False):
    """Every quad into four, on a smooth surface. Weights follow."""
    o = blender_mesh('fine', v, f)
    if w is not None:
        n = w.shape[1]
        for k in range(0, n, 3):
            a = o.data.attributes.new(f'w{k}', 'FLOAT_VECTOR', 'POINT')
            q = np.zeros((len(v), 3), F)
            q[:, :min(3, n - k)] = w[:, k:k + 3]
            a.data.foreach_set('vector', q.ravel())
    m = o.modifiers.new('s', 'SUBSURF')
    m.levels = m.render_levels = 1
    m.subdivision_type = 'SIMPLE' if sharp else 'CATMULL_CLARK'
    dg = bpy.context.evaluated_depsgraph_get()
    e = o.evaluated_get(dg).to_mesh()
    vv = np.empty(len(e.vertices) * 3, F)
    e.vertices.foreach_get('co', vv)
    ff = np.array([tuple(p.vertices) for p in e.polygons])
    ww = None
    if w is not None:
        ww = np.zeros((len(e.vertices), (w.shape[1] + 2) // 3 * 3), F)
        for k in range(0, w.shape[1], 3):
            q = np.empty(len(e.vertices) * 3, F)
            e.attributes[f'w{k}'].data.foreach_get('vector', q)
            ww[:, k:k + 3] = q.reshape(-1, 3)
        ww = ww[:, :w.shape[1]]
    out = from_b(vv.reshape(-1, 3)), ff, ww
    bpy.data.objects.remove(o)
    return out


def slit(v, f, w, line, side):
    """Cuts the cloth along some points. line: which points, side: which faces get the new edge, by their middle."""
    pts = np.flatnonzero(line)
    new = np.arange(len(v))
    new[pts] = len(v) + np.arange(len(pts))
    f = f.copy()
    move = side(v[f].mean(1))
    f[move] = new[f[move]]
    return np.concatenate([v, v[pts]]), f, np.concatenate([w, w[pts]])


def edge_loops(f):
    """Open edges in order, as lists of points."""
    e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 3]], f[:, [3, 0]]])
    e = e[e[:, 0] != e[:, 1]]
    seen = set(map(tuple, e.tolist()))
    nxt = {a: b for a, b in e.tolist() if (b, a) not in seen}
    loops = []
    while nxt:
        a, b = nxt.popitem()
        loop = [a, b]
        while loop[-1] in nxt:
            loop.append(nxt.pop(loop[-1]))
        loops.append(loop[:-1] if loop[0] == loop[-1] else loop)
    return loops


def drape(v, f, pinned, body_frames, body_f, frames=70, settle=30, mass=0.35, stiff=12, fold=1.5, gap=0.006, shrink=0.0, wind=0.0, quality=7, sew=None):
    """Runs the cloth. body_frames: the body's points at equal steps from the first pose to the last. pinned: (points, bones' motion as frames) or None."""
    t = time.time()
    sc = bpy.context.scene
    for o in list(sc.collection.objects):
        bpy.data.objects.remove(o)
    b = blender_mesh('body', body_frames[0], body_f)
    b.shape_key_add(name='Basis')
    n = len(body_frames)
    move = frames - settle
    for i, q in enumerate(body_frames[1:], 1):
        k = b.shape_key_add(name=str(i))
        k.data.foreach_set('co', to_b(q).astype(F).ravel())
        at = 1 + move * i / (n - 1)
        step = move / (n - 1)
        for fr, val in ((at - step, 0), (at, 1), (at + step, 0 if i < n - 1 else 1)):
            k.value = val
            k.keyframe_insert('value', frame=fr)
    for act in bpy.data.actions:
        for layer in act.layers:
            for strip in layer.strips:
                for bag in strip.channelbags:
                    for c in bag.fcurves:
                        for p in c.keyframe_points:
                            p.interpolation = 'LINEAR'
    m = b.modifiers.new('hit', 'COLLISION')
    b.collision.thickness_outer = gap
    b.collision.cloth_friction = 12
    b.collision.use_culling = False
    o = blender_mesh('cloth', v, f)
    if pinned is not None:
        g = o.vertex_groups.new(name='pin')
        for i, w in enumerate(pinned[0].tolist()):
            if w > 0:
                g.add([i], w, 'REPLACE')
        o.shape_key_add(name='Basis')
        for i, q in enumerate(pinned[1][1:], 1):
            k = o.shape_key_add(name=str(i))
            k.data.foreach_set('co', to_b(q).astype(F).ravel())
            at, step = 1 + move * i / (n - 1), move / (n - 1)
            for fr, val in ((at - step, 0), (at, 1), (at + step, 0 if i < n - 1 else 1)):
                k.value = val
                k.keyframe_insert('value', frame=fr)
    m = o.modifiers.new('cloth', 'CLOTH')
    s, c = m.settings, m.collision_settings
    s.quality, s.mass = quality, mass
    s.tension_stiffness = s.compression_stiffness = stiff
    s.shear_stiffness = stiff * 0.6
    s.bending_model = 'ANGULAR'
    s.bending_stiffness = fold
    s.tension_damping = s.compression_damping = 8
    s.bending_damping = 0.8
    s.air_damping = 1.5
    s.shrink_min = shrink
    if pinned is not None:
        s.vertex_group_mass = 'pin'
        s.pin_stiffness = 3
    c.use_collision, c.distance_min, c.collision_quality = True, gap * 0.8, 4
    c.use_self_collision, c.self_distance_min, c.self_friction = True, 0.004, 6
    m.point_cache.frame_start, m.point_cache.frame_end = 1, frames
    sc.frame_start, sc.frame_end = 1, frames
    for fr in range(1, frames + 1):
        sc.frame_set(fr)
    dg = bpy.context.evaluated_depsgraph_get()
    e = o.evaluated_get(dg).to_mesh()
    out = np.empty(len(e.vertices) * 3, F)
    e.vertices.foreach_get('co', out)
    out = from_b(out.reshape(-1, 3))
    print(f'cloth of {len(v)} points, {frames} frames: {time.time() - t:.0f} s, moved {np.linalg.norm(out - v, axis=1).mean():.3f} m', flush=True)
    return out


def view(things, path, eye=(0, 1.2, 3.2), at=(0, 1.0, 0), lens=60, size=(500, 800), samples=12):
    """A quick picture. things: [(v, f, color, rough, metal)]"""
    from mathutils import Vector
    sc = bpy.context.scene
    for o in list(sc.collection.objects):
        bpy.data.objects.remove(o)
    import bake
    for v, f, color, rough, metal in things:
        o = blender_mesh('thing', v, f)
        o.data.shade_smooth()
        m = bpy.data.materials.new('m')
        m.use_nodes = True
        p = m.node_tree.nodes['Principled BSDF']
        p.inputs['Base Color'].default_value = (*color, 1)
        p.inputs['Roughness'].default_value, p.inputs['Metallic'].default_value = rough, metal
        bake.one_sided(m)
        o.data.materials.append(m)
    for pos, col, power, big in (((2.5, 3, 2.5), (1, 0.9, 0.8), 160, 1.2), ((-3, 1.5, 1), (0.4, 0.7, 1), 90, 1.0), ((0.5, 2.5, -3), (1, 0.4, 0.5), 160, 0.8)):
        l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'AREA'))
        l.data.energy, l.data.color, l.data.size = power, col, big
        l.location = to_b(np.array(pos, float)).tolist()
        l.rotation_euler = (Vector(to_b(np.array(at, float)).tolist()) - l.location).to_track_quat('-Z', 'Y').to_euler()
        sc.collection.objects.link(l)
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c'))
    cam.data.lens = lens
    cam.location = to_b(np.array(eye, float)).tolist()
    cam.rotation_euler = (Vector(to_b(np.array(at, float)).tolist()) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.collection.objects.link(cam)
    sc.camera = cam
    sc.frame_set(1)
    sc.world = sc.world or bpy.data.worlds.new('w')
    sc.render.engine, sc.cycles.samples, sc.cycles.use_denoising = 'CYCLES', samples, True
    sc.render.resolution_x, sc.render.resolution_y = size
    sc.render.filepath = os.path.abspath(path)
    bpy.ops.render.render(write_still=True)
