"""The face on the big screen: a measured head, lit like an advertisement, that turns, blinks and looks down into the street.
Frames go side by side into one picture. face.py <sources> <assets> <out.webp> [--try]"""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy, cv2
from mathutils import Vector, Matrix
from PIL import Image, ImageDraw, ImageFont
argv = list(sys.argv); SRC, OUT, TRY = argv[1], argv[3], '--try' in argv; sys.argv = [argv[0], argv[1], argv[2], '/tmp']
import people as P
from human import Source, Human
from person import Person

W, H, GRID = 512, 299, 5
def build(S, name, extra):
    """One look of the same head. The corners stay in the same order, so looks can be mixed."""
    A = 'expression/units/asian/'; shape = {'eyes/l-eye-scale-incr': .25, 'eyes/r-eye-scale-incr': .25, A + 'eye-left-closure': .06, A + 'eye-right-closure': .06, A + 'mouth-elevation': .15}; shape |= {A + k: v for k, v in extra.items()}
    h = Human(S, gender=0, age=24, muscle=.45, weight=.40, height=.52, race={'asian': .75, 'african': .1, 'caucasian': .15}, seed=61, shape=shape); o = Person(h, name)
    P.skin(o, 'young_asian_female', tone=(.95, .93, .92), rough=.34); P.head(o, h, o.body.bone('neck_01')[0][1] - .10); P.features(o, h, 'grey', 'eyebrow008', 'eyelashes02', 'toigo_blunt_bob_with_bangs', (.03, .026, .03)); o.shade(); o.write(f'/tmp/face-{name}.glb'); return h.wear('eyes_high-poly')['p'], o.body.bone('head')[0]

t0 = time.time(); S = Source(P.ARA, P.MPFB); looks = {}
for name, extra in (('open', {}), ('shut', {'eye-left-closure': 1., 'eye-right-closure': 1.}), ('smile', {'mouth-corner-puller': .55, 'eye-left-closure': .22, 'eye-right-closure': .22})):
    bpy.ops.wm.read_factory_settings(use_empty=True); eyes, neck = build(S, name, extra)
bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene
for name in ('open', 'shut', 'smile'):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'/tmp/face-{name}.glb'); ms = [x for x in bpy.data.objects if x not in before and x.type == 'MESH' and not x.name.startswith('Icosphere')]; o = ms[0]
    looks[name] = np.array([v.co[:] for v in o.data.vertices])
    if name == 'open': body = o; body.modifiers.clear(); body.parent = None; body.matrix_world = Matrix()
    else: [setattr(x, 'hide_render', True) for x in bpy.data.objects if x not in before]
base = looks['open']; me = body.data; eye = np.zeros(len(base), bool)
for p in me.polygons:
    if 'eyes' in me.materials[p.material_index].name: eye[list(p.vertices)] = True
left = eye & (base[:, 0] > 0); right = eye & (base[:, 0] < 0); mids = [(k, base[k].mean(0)) for k in (left, right)]; mid = (mids[0][1] + mids[1][1]) / 2; pivot = np.array([0, mid[1] + .09, mid[2] - .10])
print(f'built after {time.time() - t0:.0f} s', len(base), mid, flush=True)
def turn(yaw, pitch, roll=0.): return np.array(Matrix.Rotation(np.radians(roll), 3, 'Y') @ Matrix.Rotation(np.radians(yaw), 3, 'Z') @ Matrix.Rotation(np.radians(pitch), 3, 'X'))
def pose(yaw, pitch, roll, look, shut, smile):
    p = base + (looks['shut'] - base) * shut + (looks['smile'] - base) * smile
    for k, c in mids: p[k] = (base[k] - c) @ turn(*look).T + c
    # The neck follows less the lower it is.
    f = np.clip((base[:, 2] - (pivot[2] - .10)) / .10, 0, 1)[:, None]; f = f * f * (3 - 2 * f); q = (p - pivot) @ turn(yaw, pitch, roll).T + pivot; p = p + (q - p) * f; me.vertices.foreach_set('co', p.astype(np.float32).ravel()); me.update()

s.render.engine = 'CYCLES'; s.cycles.samples = 24; s.cycles.use_denoising = True; s.render.resolution_x, s.render.resolution_y = W, H; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.render.image_settings.file_format = 'PNG'
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.012, .008, .03, 1)
def lamp(at, power, color, size): l = bpy.data.lights.new('l', 'AREA'); l.energy, l.color, l.size = power, color, size; o = bpy.data.objects.new('l', l); s.collection.objects.link(o); o.location = mid + np.array(at); o.rotation_euler = (Vector(mid) - o.location).to_track_quat('-Z', 'Y').to_euler()
lamp((-.62, -.38, .30), 6.5, (1, .86, .80), .35); lamp((.75, .15, .10), 11, (.35, .62, 1), .30); lamp((-.5, .6, .35), 9, (1, .30, .62), .3); lamp((.25, -.8, -.4), 1.2, (.7, .7, 1), .5)
c = bpy.data.cameras.new('c'); c.lens = 85; c.sensor_width = 36; cam = bpy.data.objects.new('c', c); s.collection.objects.link(cam); s.camera = cam; goal = mid + np.array([.062, 0, -.022]); cam.location = goal + np.array([0, -.66, -.05]); cam.rotation_euler = (Vector(goal) - cam.location).to_track_quat('-Z', 'Y').to_euler()

n = GRID * GRID; WORDS = 'ねむれない夜に'
def letter(ch, size):
    """The font comes in pieces, so find the one that holds this letter."""
    import glob, io; from fontTools.ttLib import TTFont
    for f in sorted(glob.glob(f'{SRC}/fonts/node_modules/@fontsource/zen-maru-gothic/files/*-700-normal*.woff2')):
        t = TTFont(f)
        if ord(ch) in t.getBestCmap(): t.flavor = None; b = io.BytesIO(); t.save(b); b.seek(0); return ImageFont.truetype(b, size)
FONT = [letter(ch, 33) for ch in WORDS]
sheet = Image.new('RGB', (W * GRID, H * GRID)); bump = lambda i, at, wide: max(0., 1 - abs(((i - at + n / 2) % n) - n / 2) / wide)
for i in ([0, 6, 15] if TRY else range(n)):
    a = 2 * np.pi * i / n; smile = .5 - .5 * np.cos(a - .6); yaw = 13 * np.sin(a); pose(yaw, 4 + 4 * np.cos(a), 3 * np.sin(a + 1), (-yaw * .7 + 9 * np.sin(a * 2), 9), max(bump(i, 6, 1.6), bump(i, 18, 1.6)), smile * .9)
    s.render.filepath = f'/tmp/face-{i}.png'; bpy.ops.render.render(write_still=True); im = Image.open(s.render.filepath).convert('RGB'); d = ImageDraw.Draw(im)
    for k, ch in enumerate(WORDS): d.text((458, 24 + k * 36), ch, font=FONT[k], fill=(255, 244, 236), anchor='mt')
    im.save(s.render.filepath); sheet.paste(im, (i % GRID * W, i // GRID * H)); print(i, f'{time.time() - t0:.0f} s', flush=True)
if TRY: sheet = Image.fromarray(np.concatenate([np.array(Image.open(f'/tmp/face-{i}.png').convert('RGB')) for i in (0, 6, 15)], 1))
sheet.save(OUT, quality=80, method=6)
