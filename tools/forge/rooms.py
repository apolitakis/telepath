"""Rooms behind windows: eight offices and eight flats, each built and lit in Blender and seen from as far outside as they are deep.

  /opt/bpy/bin/python tools/forge/rooms.py [number ...]     into out/forge/rooms, then `sheet` joins them

The game's glass finds where a line of sight ends inside the box and reads this picture there, so the rooms have depth.
"""
import math
import os
import sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
import corner  # noqa: E402
from kit import move, rot_y  # noqa: E402
from world import World  # noqa: E402

OUT = 'out/forge/rooms'
OFFICE, HOME = (6.4, 3.4, 6.0), (3.0, 2.5, 3.6)


def shell(w, size, wall, floor, ceiling='plaster#e8e8e8', back=None):
    W, H, D = size
    w.quad(floor, (0, 0, 0), (W, 0, 0), (W, 0, -D), (0, 0, -D))
    w.quad(ceiling, (0, H, -D), (W, H, -D), (W, H, 0), (0, H, 0))
    w.quad(back or wall, (0, 0, -D), (W, 0, -D), (W, H, -D), (0, H, -D))
    w.quad(wall, (0, 0, 0), (0, 0, -D), (0, H, -D), (0, H, 0))
    w.quad(wall, (W, 0, -D), (W, 0, 0), (W, H, 0), (W, H, -D))


def panels(w, size, color, power, k=2, rows=2):
    W, H, D = size
    for i in range(k):
        for j in range(rows):
            x, z = W * (i + 0.5) / k, -D * (j + 0.5) / rows
            w.box(f'-glow#{color}*6', x - 0.6, H - 0.012, z - 0.15, x + 0.6, H - 0.008, z + 0.15)
            w.lamp(x, H - 0.03, z, 1.2, 0.3, [((int(color[q:q + 2], 16) / 255) ** 2.2) for q in (0, 2, 4)], power, pitch=90)


def desk(w, x, z, yaw, r, screen='8fb8e8'):
    with w.push(move(x, 0, z) @ rot_y(yaw)):
        w.box('paint#b9b4aa', -0.75, 0.71, -0.38, 0.75, 0.74, 0.38, 0.004)
        for a in (-0.7, 0.7):
            w.box('-dark', a - 0.02, 0, -0.35, a + 0.02, 0.71, 0.35, 0.003)
        for a in ((-0.3, 0.3) if r.random() < 0.5 else (0.0,)):
            w.box('-dark', a - 0.27, 0.86, -0.12, a + 0.27, 1.2, -0.1, 0.004)
            w.box('-dark', a - 0.04, 0.74, -0.13, a + 0.04, 0.9, -0.1)
            if r.random() < 0.6:
                w.quad(f'-glow#{screen}*2.2', (a - 0.255, 0.875, -0.098), (a + 0.255, 0.875, -0.098), (a + 0.255, 1.185, -0.098), (a - 0.255, 1.185, -0.098))
        for _ in range(4):
            a, b, h = r.uniform(-0.65, 0.5), r.uniform(-0.2, 0.25), r.uniform(0.01, 0.12)
            w.box(f"paint#{['e8e6de', 'c9b48a', '8a2f26', '33506e', 'dedbd0'][r.integers(5)]}", a, 0.74, b, a + 0.22, 0.74 + h, b + 0.16, 0.002)
        # chair
        w.box('-rubber', -0.24, 0.42, 0.42, 0.24, 0.5, 0.88, 0.03)
        w.box('-rubber', -0.22, 0.55, 0.84, 0.22, 1.05, 0.9, 0.03)
        w.tube('-steel', [(0, 0.05, 0.65), (0, 0.42, 0.65)], 0.03, 8)


def shelf(w, x, z, yaw, wide, high, r, mats=('8a2f26', '33506e', 'c9b48a', 'dedbd0', '3d5a48', '20242a', 'b06a2a')):
    with w.push(move(x, 0, z) @ rot_y(yaw)):
        w.box('-wood', 0, 0, -0.02, wide, high, 0, 0)
        for a in (0, wide - 0.03):
            w.box('-wood', a, 0, 0, a + 0.03, high, 0.32, 0)
        for k in range(int(high / 0.38) + 1):
            y = min(high - 0.03, k * 0.38)
            w.box('-wood', 0, y, 0, wide, y + 0.025, 0.32, 0)
            a = 0.05
            while a < wide - 0.1 and y < high - 0.3:
                t, h = r.uniform(0.02, 0.07), r.uniform(0.18, 0.32)
                if r.random() < 0.85:
                    w.box(f'paint#{mats[r.integers(len(mats))]}', a, y + 0.025, 0.05, a + t, y + 0.025 + h, 0.28, 0.002)
                a += t + 0.004


def curtain(w, x0, x1, y0, y1, z, color, folds=9):
    def fall(p, s, t):
        p = p.copy()
        p[:, 2] += np.sin(s * folds * 6.28) * 0.035 + np.sin(s * folds * 2.1 + 1) * 0.02 * (1 - t)
        return p
    w.grid(f'-cloth#{color}', (x0, y0, z), (x1, y0, z), (x0, y1, z), folds * 10, 4, bend=fall)
    w.grid(f'-cloth#{color}', (x1, y0, z - 0.01), (x0, y0, z - 0.01), (x1, y1, z - 0.01), folds * 10, 4, bend=lambda p, s, t: fall(p, 1 - s, t))


def office(w, k, r):
    S = OFFICE
    W, H, D = S
    wall = ['d9d9d6', 'c9d0d2', 'd8d0c2', 'bfc4c8', 'e0ded8', '9aa4aa', 'cfc6b8', 'd0d4d4'][k]
    shell(w, S, f'plaster#{wall}', 'rubber#c0c4cc' if k % 2 else 'wood', back='wood' if k in (2, 6) else None)
    if k == 5:  # machines
        panels(w, S, 'bfe0ff', 30, 1, 2)
        for x in np.arange(0.4, W - 0.8, 0.9):
            w.box('-dark', x, 0, -D + 0.2, x + 0.8, 2.3, -D + 1.2, 0.01)
            for q in range(14):
                y, a = r.uniform(0.2, 2.2), x + r.uniform(0.05, 0.5)
                w.box(f"-glow#{['4dffb0', '4da0ff', 'ff9a3c'][r.integers(3)]}*6", a, y, -D + 1.2, a + r.uniform(0.01, 0.2), y + 0.012, -D + 1.205)
        return
    if k == 2:  # a table and someone's plan on the wall
        panels(w, S, 'ffe2b8', 70, 2, 1)
        w.box('wood', 1.3, 0.7, -3.8, 5.1, 0.76, -2.2, 0.01)
        w.box('-dark', 2.8, 0, -3.2, 3.6, 0.7, -2.8)
        for x in np.arange(1.7, 5.0, 0.8):
            for z, s in ((-4.1, 0), (-1.9, 0)):
                w.box('-rubber', x - 0.24, 0.42, z - 0.24, x + 0.24, 0.5, z + 0.24, 0.03)
                w.box('-rubber', x - 0.22, 0.5, z + (0.2 if z > -3 else -0.24), x + 0.22, 1.0, z + (0.24 if z > -3 else -0.2), 0.02)
        w.box('-dark', 1.9, 1.1, -D + 0.02, 4.5, 2.5, -D + 0.06)
        w.quad('-glow#6f9fd8*1.5', (1.95, 1.15, -D + 0.065), (4.45, 1.15, -D + 0.065), (4.45, 2.45, -D + 0.065), (1.95, 2.45, -D + 0.065))
        return
    if k == 7:  # empty, one light left on
        w.lamp(4.8, H - 0.05, -4.2, 1.2, 0.3, (0.9, 0.95, 1), 45, pitch=90)
        w.box('-glow#f0f6ff*6', 4.2, H - 0.012, -4.35, 5.4, H - 0.008, -4.05)
        desk(w, 1.4, -4.6, 20, r)
        return
    panels(w, S, ['f2f6ff', 'fff4e0', '', 'e6f0ff', 'fffaf0', '', 'ffe6c4'][k], [85, 75, 0, 60, 95, 0, 60][k], 2, 2)
    for x in (1.1, 3.2, 5.3):
        for z in (-1.7, -4.0):
            if r.random() < 0.85:
                desk(w, x, z, r.uniform(-4, 4) + (180 if k % 2 and z > -3 else 0), r)
    shelf(w, 0.3, -D + 0.05, 0, 1.6, 2.0, r)
    if k in (1, 4):
        w.box('paint#7a8890', 2.2, 0, -2.9, 6.2, 1.35, -2.85, 0.005)
    if k in (3, 6):  # blinds let halfway down
        for y in np.arange(H - 1.5, H, 0.06):
            w.box('-paint#d8d4c8', 0.05, y, -0.12, W - 0.05, y + 0.004, -0.07)
    for x in (r.uniform(0.3, 1.0), W - 0.5):
        from housing import plant
        with w.push(move(x, 0, -0.8)):
            w.lathe('-paint#d8d8d2', [(0, 0), (0.16, 0), (0.2, 0.4), (0, 0.4)], 14)
            plant(w, 0.4, 0.8)


def home(w, k, r):
    S = HOME
    W, H, D = S
    wall = ['d8c9a8', 'b9c4b8', 'd0b8a0', 'c4c4cc', 'd8d0c0', 'a8b4b8', 'c8a890', 'd4d0c4'][k]
    shell(w, S, f'plaster#{wall}', 'wood' if k % 2 else 'pavers')
    warm, cold = (1, 0.66, 0.36), (0.84, 0.95, 1)
    if k in (0, 4):  # a bare tube on the ceiling, washing, shelves
        w.box('-glow#f0fbff*12', 0.9, H - 0.06, -1.9, 2.1, H - 0.03, -1.86)
        w.lamp(1.5, H - 0.08, -1.88, 1.2, 0.08, cold, 34, pitch=90)
        shelf(w, 0.05, -2.9, 90, 1.6, 2.0, r)
        w.box('paint#b9b4aa', 1.4, 0, -D, 2.9, 0.85, -D + 0.6, 0.01)
        w.box('-brushed', 1.6, 0.85, -D + 0.05, 2.3, 1.0, -D + 0.45, 0.01)
        w.box('paint#d8d8d4', 0.2, 0, -D, 0.85, 1.7, -D + 0.65, 0.02)
    if k in (1, 5):  # a screen nobody looks away from
        w.box('-dark', 0.7, 0.7, -D + 0.1, 2.3, 1.6, -D + 0.14)
        c = '4a86ff' if k == 1 else '58e0c0'
        w.quad(f'-glow#{c}*5', (0.73, 0.73, -D + 0.145), (2.27, 0.73, -D + 0.145), (2.27, 1.57, -D + 0.145), (0.73, 1.57, -D + 0.145))
        w.lamp(1.5, 1.15, -D + 0.2, 1.5, 0.8, (0.15, 0.4, 1) if k == 1 else (0.2, 0.9, 0.6), 24)
        w.box('-cloth#4a4038', 0.5, 0, -1.3, 2.5, 0.45, -0.5, 0.06)
        w.box('-cloth#4a4038', 0.5, 0.45, -0.7, 2.5, 0.85, -0.5, 0.06)
    if k in (2, 6):  # a paper lamp, a bed
        with w.push(move(2.1, 1.75, -2.2)):
            w.lathe('-glow#ffcf96*5', [(0, -0.2), (0.12, -0.16), (0.2, 0), (0.12, 0.16), (0, 0.2)], 20)
        w.lamp(2.1, 1.75, -2.2, 0.4, 0.4, warm, 30, ball=True)
        w.box('-cloth#8a94a8' if k == 2 else '-cloth#a85a4a', 0.1, 0.3, -D + 0.1, 1.5, 0.55, -1.2, 0.08)
        shelf(w, 1.7, -D + 0.02, 0, 1.2, 1.3, r)
    if k == 3:  # curtains drawn, a lamp behind them
        w.lamp(1.5, H - 0.1, -1.4, 0.5, 0.5, warm, 60, pitch=90)
        curtain(w, 0.02, W - 0.02, 0, H, -0.25, 'c8a878', 11)
    if k == 7:
        w.lamp(1.5, H - 0.1, -1.4, 0.5, 0.5, (1, 0.8, 0.55), 60, pitch=90)
        curtain(w, 0.02, 1.3, 0, H, -0.25, '7a94a0', 6)
        curtain(w, 2.0, W - 0.02, 0, H, -0.25, '7a94a0', 4)
        shelf(w, 0.4, -D + 0.02, 0, 2.2, 1.9, r)
    if k in (4, 6):
        curtain(w, 0.02, 0.8, 0, H, -0.22, 'd8d0b8', 4)
    if k in (0, 5):  # things on the sill
        for q in range(6):
            x, h = r.uniform(0.1, 2.8), r.uniform(0.1, 0.35)
            with w.push(move(x, 0, -0.18)):
                w.lathe(f"-glaze#{['2f5b2a', '5b2f16', 'd8d2c4', '30506e'][r.integers(4)]}", [(0, 0), (0.05, 0), (0.05, h * 0.7), (0.02, h), (0, h)], 12)


def render(i, samples=96):
    big = i < 8
    size = OFFICE if big else HOME
    W, H, D = size
    w = World(i + 1)
    (office if big else home)(w, i % 8, np.random.default_rng(i + 30))
    w.parts = {(m if m.startswith('-') else '-' + m): c for m, c in w.parts.items()}
    w.quad('concrete', (0, -9, 0), (0.1, -9, 0), (0.1, -9, -0.1), (0, -9, -0.1))
    corner.scene(w, corner.light_places(w, 256), True)
    sc = bpy.context.scene
    sc.world.node_tree.nodes['Background'].inputs[1].default_value = 0.01
    cam = bpy.data.objects.new('eye', bpy.data.cameras.new('eye'))
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam.data.sensor_fit = 'HORIZONTAL'
    cam.data.angle = 2 * math.atan(W / 2 / D)
    cam.data.clip_start = 0.1
    cam.location = (W / 2, -D, H / 2)
    cam.rotation_euler = (math.radians(90), 0, 0)
    sc.render.resolution_x, sc.render.resolution_y = 512, round(512 * H / W)
    sc.cycles.samples, sc.cycles.use_denoising = samples, True
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.exposure = -0.6
    sc.render.filepath = os.path.abspath(f'{OUT}/{i:02d}.png')
    bpy.ops.render.render(write_still=True)


def sheet():
    from PIL import Image
    a = Image.new('RGB', (2048, 2048))
    for i in range(16):
        a.paste(Image.open(f'{OUT}/{i:02d}.png').convert('RGB').resize((512, 512), Image.Resampling.LANCZOS), (i % 4 * 512, i // 4 * 512))
    a.save(f'{OUT}/rooms.png')
    a.save('src/lab/art/forge/assets/rooms.webp', quality=86)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    if sys.argv[1:] == ['sheet']:
        sheet()
    else:
        for i in [int(q) for q in sys.argv[1:]] or range(16):
            render(i)
