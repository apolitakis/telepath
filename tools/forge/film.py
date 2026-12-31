"""What runs on the big screen: a face that turns slowly and blinks. Eight turns with open eyes, the same eight with closed ones, four by four in one picture.

    python tools/forge/film.py [samples]
"""
import math
import os
import sys
import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
import human  # noqa: E402
from dress import blender_mesh, compact, finer, to_b  # noqa: E402
from human import group, joint  # noqa: E402
from type import write  # noqa: E402
from wear import step  # noqa: E402

W, H = 512, 300
MIX = {'macrodetails/asian-female-young': 0.55, 'macrodetails/african-female-young': 0.45, 'macrodetails/universal-female-young-averagemuscle-averageweight': 1.0}


def paint(o, colors):
    a = o.data.attributes.new('c', 'FLOAT_COLOR', 'POINT')
    a.data.foreach_set('color', np.c_[colors, np.ones(len(colors))].astype(np.float32).ravel())
    m = bpy.data.materials.new('m')
    m.use_nodes = True
    t = m.node_tree
    p = t.nodes['Principled BSDF']
    c = t.nodes.new('ShaderNodeVertexColor')
    c.layer_name = 'c'
    t.links.new(c.outputs[0], p.inputs['Base Color'])
    o.data.materials.append(m)
    o.data.shade_smooth()
    return p


def main():
    samples = int(sys.argv[1]) if len(sys.argv) > 1 else 24
    v = human.person(MIX)
    ey = joint(v, 'eye.L____head')
    closed = v
    for side in ('left', 'right'):
        closed = human.shape(closed / 0.1, f'expression/units/asian/eye-{side}-closure', 1.0) * 0.1
    os.makedirs('out/forge/film', exist_ok=True)
    f, _ = group('body')
    sc = bpy.context.scene
    sc.render.engine, sc.cycles.samples, sc.cycles.use_denoising = 'CYCLES', samples, True
    sc.world = bpy.data.worlds.new('w')
    sc.world.use_nodes = True
    sc.world.node_tree.nodes['Background'].inputs[0].default_value = (0.004, 0.003, 0.010, 1)
    turn = bpy.data.objects.new('turn', None)
    turn.location = to_b(np.array([0, ey[1], ey[2] - 0.08])).tolist()
    sc.collection.objects.link(turn)
    kinds = []
    for q in (v, closed):
        a, g, _ = compact(q, f[(q[f][:, :, 1].min(1) > ey[1] - 0.30)])
        for _ in range(2):
            a, g, _ = finer(a, g)
        x, y, z = a.T
        near = lambda at, r: np.exp(-((a - at) ** 2).sum(1) / r ** 2)  # noqa: E731, B023
        col = np.tile([0.46, 0.27, 0.19], (len(a), 1))
        def lay(k, c, col=col):
            col += (np.array(c) - col) * np.clip(k, 0, 1)[:, None]
        lay(0.4 * (near([0.036, ey[1] - 0.03, 0.12], 0.024) + near([-0.036, ey[1] - 0.03, 0.12], 0.024)), (0.50, 0.20, 0.17))
        mouth = joint(v, 'joint-mouth') if 'joint-mouth' in human.base()[6] else np.array([0, ey[1] - 0.068, 0.15])
        my = mouth[1]
        lips = step(1.0, 0.75, np.hypot(x / 0.026, (y - my) / (0.0115 * (1 - 0.45 * np.abs(x) / 0.026)))) * (z > mouth[2] - 0.02)
        lay(lips, (0.42, 0.035, 0.060))
        for s in (-1, 1):
            c0 = ey * [s, 1, 1]
            d = np.linalg.norm(a - c0, axis=1)
            u = (x - c0[0]) * s
            lay(step(0.026, 0.0145, d) * 0.75 * (y > c0[1] - 0.006), (0.10, 0.03, 0.10))
            lay(step(0.0152, 0.0138, d), (0.010, 0.008, 0.010))
            lay(step(0.0022, 0.0008, np.abs(y - c0[1] - 0.004 - 0.30 * (u - 0.012))) * step(0.010, 0.013, u) * step(0.028, 0.022, u), (0.010, 0.008, 0.010))
            arc = c0[1] + 0.022 + 0.004 * np.cos((u - 0.008) / 0.018) - 0.05 * np.maximum(u - 0.012, 0)
            lay(step(0.0040, 0.0022, np.abs(y - arc)) * step(-0.019, -0.012, u) * step(0.028, 0.019, u) * (z > 0.05) * 0.95, (0.016, 0.011, 0.012))
        o = blender_mesh('face', a, g)
        p = paint(o, col)
        p.inputs['Roughness'].default_value = 0.5
        p.inputs['Subsurface Weight'].default_value = 0.25
        p.inputs['Subsurface Radius'].default_value = (0.010, 0.003, 0.0015)
        p.inputs['Subsurface Scale'].default_value = 1.0
        kinds.append(o)
    eyes = []
    for part, s in (('helper-l-eye', 1), ('helper-r-eye', -1)):
        a, g, _ = compact(v, group(part)[0])
        for _ in range(2):
            a, g, _ = finer(a, g)
        d = a - ey * [s, 1, 1]
        far = np.degrees(np.arccos(np.clip(d[:, 2] / np.linalg.norm(d, axis=1), -1, 1)))
        col = np.tile([0.62, 0.60, 0.60], (len(a), 1))
        col[far < 29] = (0.10, 0.045, 0.022)
        col[(far < 29) & (far > 25)] = (0.012, 0.008, 0.007)
        col[far < 11] = 0.001
        o = blender_mesh('eye', a, g)
        paint(o, col).inputs['Roughness'].default_value = 0.04
        eyes.append(o)
    # Hair: a black cap that leaves the face free and takes the light at its rim.
    a, g, _ = compact(v, f[(v[f][:, :, 1].min(1) > ey[1] - 0.02)])
    n = a - np.array([0, ey[1] + 0.01, 0.04])
    lift = 0.022 * step(0.05, 0.10, n[:, 1] + 0.55 * np.maximum(0.055 - a[:, 2], 0) * 2) - 0.004
    hair = blender_mesh('hair', a + n / np.linalg.norm(n, axis=1)[:, None] * lift[:, None], g)
    p = paint(hair, np.full((len(a), 3), 0.004))
    p.inputs['Roughness'].default_value = 0.3
    for o in (*kinds, *eyes, hair):
        o.parent = turn
        o.matrix_parent_inverse = turn.matrix_world.inverted() if False else __import__('mathutils').Matrix.Translation(-turn.location)
    from mathutils import Vector
    at = Vector(to_b(np.array([0, ey[1] - 0.022, ey[2]])).tolist())
    for pos, col, power, big in (((0.6, 0.35, 0.30), (0.40, 0.62, 1.0), 6, 0.30), ((-0.7, 0.10, 0.15), (1.0, 0.36, 0.30), 6, 0.25), ((-0.3, 0.5, -0.45), (0.3, 0.75, 1.0), 14, 0.25), ((0.1, -0.35, 0.6), (1.0, 0.75, 0.6), 1.4, 0.3)):
        l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'AREA'))
        l.data.energy, l.data.color, l.data.size = power, col, big
        l.location = at + Vector(to_b(np.array(pos)).tolist())
        l.rotation_euler = (at - l.location).to_track_quat('-Z', 'Y').to_euler()
        sc.collection.objects.link(l)
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c'))
    cam.data.lens = 150
    cam.location = at + Vector((-0.035, -0.86, 0.0))
    cam.rotation_euler = (at + Vector((-0.035, 0, 0)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.collection.objects.link(cam)
    sc.camera = cam
    sc.view_settings.view_transform = 'Standard'
    sc.render.resolution_x, sc.render.resolution_y = W, H
    sheet = Image.new('RGB', (W * 4, H * 4))
    for k in range(16):
        turn.rotation_euler = (0, 0, math.radians(-13 + 26 * (k % 8) / 7))
        for i, o in enumerate(kinds):
            o.hide_render = i != k // 8
        sc.render.filepath = os.path.abspath(f'out/forge/film/{k:02}.png')
        bpy.ops.render.render(write_still=True)
        im = Image.open(sc.render.filepath).convert('RGB')
        d = ImageDraw.Draw(im)
        write(d, '眠るな', 18, 24, 58, '#f2f4ff', vertical=False, weight=800)
        write(d, 'WAKE  夜明けまで  05:59', 20, 262, 19, '#cfe9ff', weight=700)
        d.rectangle((20, 250, 190, 252), '#ff4d6e')
        sheet.paste(im, ((k % 4) * W, (k // 4) * H))
    sheet.save('src/lab/art/forge/assets/film.webp', quality=88, method=5)
    print('film', os.path.getsize('src/lab/art/forge/assets/film.webp') // 1000, 'KB')


if __name__ == '__main__':
    main()
