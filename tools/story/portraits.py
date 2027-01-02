"""The callers' pictures: people of the city against the light, so that you see who it is and never who it is.
Cycles draws each one, and a little glow and grain go on top. What moves in them happens in src/ui/caller.ts.

    python tools/story/portraits.py <folder with plain glb files> [names]     writes public/calls/<name>.webp, half a minute

The glb files are public/people and public/props/pigeon.glb without mesh compression, which Blender can't read: `plain.mjs` beside this."""
import math, os, random, sys
import bpy, numpy as np
from mathutils import Matrix, Vector
from PIL import Image, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '../../public/calls'); PLAIN = sys.argv[1]; SIDE = int(os.environ.get('SIDE', 512)); os.makedirs(OUT, exist_ok=True)


def node(name, build):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); out = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(build(t).outputs[0], out.inputs['Surface']); return m
def dark(rough=.5, color=(.012, .012, .014)):
    def build(t): b = t.nodes.new('ShaderNodeBsdfPrincipled'); b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough; return b
    return node('dark', build)
def glow(color, much):
    def build(t): e = t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*color, 1); e.inputs[1].default_value = much; return e
    return node('glow', build)
def give(o, m): o.data.materials.clear(); o.data.materials.append(m); return o
def box(at, size, m, turn=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at, rotation=(0, 0, turn)); o = bpy.context.object; o.scale = size; return give(o, m)
def ball(at, r, m, squash=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=at, segments=48, ring_count=24); o = bpy.context.object; o.scale = squash; bpy.ops.object.shade_smooth(); return give(o, m)
def tube(points, r, m):
    c = bpy.data.curves.new('tube', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 4; s = c.splines.new('NURBS'); s.points.add(len(points) - 1); s.use_endpoint_u = True
    for p, at in zip(s.points, points): p.co = (*at, 1)
    o = bpy.data.objects.new('tube', c); bpy.context.collection.objects.link(o); return give(o, m)
def lamp(at, to, color, watts, size):
    l = bpy.data.lights.new('lamp', 'AREA'); l.color = color; l.energy = watts; l.size = size; o = bpy.data.objects.new('lamp', l); bpy.context.collection.objects.link(o); o.location = at; o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()


def body(name, yaw, rough=.5, scale=(1, 1, 1)):
    """Stands at the origin, turned. Returns how high the top of the head is."""
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{PLAIN}/{name}.glb'); m, top, far = dark(rough), 0, None
    for o in set(bpy.data.objects) - before:
        if o.type != 'MESH' or o.name.startswith('Icosphere'): o.hide_render = True; continue
        for i, s in enumerate(o.material_slots): s.material = m
        d = bpy.context.evaluated_depsgraph_get(); mesh = bpy.data.meshes.new_from_object(o.evaluated_get(d)); still = bpy.data.objects.new(name, mesh); bpy.context.collection.objects.link(still)
        still.matrix_world = Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Diagonal((*scale, 1)) @ o.matrix_world; o.hide_render = True
        bpy.context.view_layer.update(); top = max(top, max((still.matrix_world @ v.co).z for v in mesh.vertices)); far = still
    return top


def iris():
    """An old receiver at the ear, hair in a bun, a window with blinds behind."""
    top = body('cook', math.radians(52), .42, (.9, .94, 1)); m = dark(.35)
    turn = Matrix.Rotation(math.radians(52), 4, 'Z'); P = lambda x, y, z: turn @ Vector((x, y, top + z))
    ball(P(0, .1, -.07), .047, dark(.6), (1, 1, .9)); ball(P(0, .07, -.07), .058, dark(.6), (1, 1, .8))
    for a, b in (((-.095, -.005, -.13), (-.098, -.06, -.245)),):
        a, b = P(*a), P(*b); mid = (a + b) / 2 + turn.to_3x3() @ Vector((-.035, -.01, 0)); tube([a, a + (mid - a) * .5 + Vector((0, 0, .012)), mid, b + (mid - b) * .5, b], .013, m); ball(a, .027, m); ball(b, .027, m)
        cord = [b + turn.to_3x3() @ Vector((math.cos(i * 1.9) * .009 - i * .0006, math.sin(i * 1.9) * .009, -i * .0034)) for i in range(90)]; tube(cord, .0032, m)
    warm = (1, .46, .14)
    for i in range(15): box((.1, 1.5, top + .33 - i * .062), (1.7, .01, .034), glow(warm, .75 * (1 - abs(i - 5) / 15)))
    lamp((.9, .9, top + .25), (0, 0, top - .12), warm, 26, .3); lamp((-.9, .8, top + .1), (0, 0, top - .15), (1, .6, .3), 9, .25)
    return top, -.16, 105


def mako():
    """The one you meet on the roof, in a padded jacket: a headset with its microphone, in front of a wall of screens."""
    top = body('courier', math.radians(-38), .4); m = dark(.3); turn = Matrix.Rotation(math.radians(-38), 4, 'Z'); P = lambda x, y, z: turn @ Vector((x, y, top + z))
    tube([P(.092, -.01, -.13), P(.095, -.08, -.18), P(.07, -.15, -.2), P(.03, -.172, -.2)], .0045, m); ball(P(.024, -.174, -.2), .014, m)
    rng = random.Random(4); tint = (.16, 1, .62)
    for x in range(-4, 5):
        for z in range(-3, 4):
            if rng.random() < .8: box((x * .26, 1.7, top - .08 + z * .2), (.215, .01, .155), glow(tint if rng.random() < .8 else (1, .55, .16), rng.uniform(.06, .8)))
    lamp((-.8, .9, top + .2), (0, 0, top - .12), tint, 20, .35); lamp((.9, .8, top - .1), (0, 0, top - .15), (.3, 1, .8), 12, .3)
    return top, -.17, 100


def hato():
    """Headphones over a cap, and a friend on the shoulder. The lights of the city from a roof."""
    top = body('cook', math.radians(28), .42); rng = random.Random(9); m = dark(.3); turn = Matrix.Rotation(math.radians(28), 4, 'Z'); P = lambda x, y, z: turn @ Vector((x, y, top + z))
    tube([P(math.cos(a) * .094, .005, -.1 + math.sin(a) * .112) for a in np.linspace(0, math.pi, 14)], .011, m)
    for s in (1, -1): ball(P(s * .092, .005, -.12), .044, m, (.55, 1, 1.15))
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{PLAIN}/pigeon.glb'); m = dark(.42)
    birds = [o for o in set(bpy.data.objects) - before if o.type == 'MESH']; low = min((o.matrix_world @ v.co).z for o in birds for v in o.data.vertices)
    for o in birds:
        for s in o.material_slots: s.material = m
        o.matrix_world = Matrix.Translation((.185, -.01, top - .335)) @ Matrix.Rotation(math.radians(-65), 4, 'Z') @ Matrix.Translation((0, 0, -low)) @ o.matrix_world
    for _ in range(70):
        c = rng.choice([(1, .12, .5), (1, .3, .7), (.35, .3, 1), (1, .6, .3)]); z = top - .5 + rng.random() ** 1.6 * .55; box((rng.uniform(-1.4, 1.4), 3 + rng.random(), z), (rng.uniform(.01, .035), .01, rng.uniform(.01, .05)), glow(c, rng.uniform(2, 11)))
    box((0, 5, top + .1), (6, .01, 3), glow((.3, .05, .22), .16))
    lamp((.9, .8, top + .3), (0, 0, top - .12), (1, .16, .52), 24, .3); lamp((-.9, .8, top), (0, 0, top - .15), (.42, .36, 1), 17, .3)
    return top, -.17, 92


def unknown():
    """You, with nothing inside the outline."""
    top = body('you', math.radians(0), .9); lamp((0, 1.1, top + .5), (0, 0, top - .1), (.72, .8, 1), 9, .5); ball((0, 3, top - .12), .34, glow((.6, .7, 1), .075), (1, .1, 1.25))
    return top, -.17, 100


def hale():
    """Nobody in particular, exactly in the middle."""
    top = body('passer', 0, .6)
    box((0, 3, top), (9, .01, 9), glow((.8, .93, 1), .78)); lamp((0, 1.2, top + .7), (0, 0, top - .1), (.85, .95, 1), 10, .8)
    return top, -.17, 100


WHO = {f.__name__: f for f in (iris, mako, hato, unknown, hale)}
for name in sys.argv[2:] or WHO:
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.world = bpy.data.worlds.new('w'); s.world.use_nodes = True; s.world.node_tree.nodes['Background'].inputs[1].default_value = 0
    s.render.engine = 'CYCLES'; s.cycles.samples = 90; s.cycles.use_denoising = True; s.render.resolution_x = s.render.resolution_y = SIDE; s.view_settings.view_transform = 'AgX'
    top, down, lens = WHO[name](); c = bpy.data.cameras.new('eye'); eye = bpy.data.objects.new('eye', c); bpy.context.collection.objects.link(eye); s.camera = eye; to = Vector((0, 0, top + down)); eye.location = to + Vector((0, -1.55, .0)); eye.rotation_euler = (to - eye.location).to_track_quat('-Z', 'Y').to_euler()
    c.lens = lens; c.dof.use_dof = True; c.dof.focus_distance = 1.5; c.dof.aperture_fstop = .35 if name == 'unknown' else 1.1
    s.render.filepath = f'/tmp/caller-{name}.png'; bpy.ops.render.render(write_still=True)
    a = np.asarray(Image.open(s.render.filepath).convert('RGB'), float) / 255; soft = sum(np.asarray(Image.fromarray((a * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(SIDE * r)), float) / 255 for r in (.012, .045)) / 2
    a = 1 - (1 - a) * (1 - soft * .42); a += np.random.default_rng(3).normal(0, .018, a.shape[:2])[..., None]
    Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')).save(f'{OUT}/{name}.webp', quality=80, method=6); print(name, os.path.getsize(f'{OUT}/{name}.webp'))
