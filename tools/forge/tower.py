"""The company's tower: glass from the eighth meter up, stone and steel where people can touch it, a lobby to look into."""
import math
import numpy as np
from kit import bend, move, rot_y
from world import World

FLOOR = 4.2
GLASS = 7.6  # where the curtain wall starts


def build(w: World):
    for origin, yaw, long, hidden in (((9, 0, -34), -90, 40, False), ((9, 0, 6), 0, 32, True), ((41, 0, -34), 180, 32, True)):
        with w.push(move(*origin) @ rot_y(yaw)):
            curtain(w, long, hidden)
    with w.push(move(9, 0, -34) @ rot_y(-90)):
        base(w)
        lobby(w)
        crown(w)
    w.quad('concrete', (9, 210, 6), (41, 210, 6), (41, 210, -34), (9, 210, -34))
    with w.push(move(9, 0, 6)):
        w.wall('stone', 32, GLASS - 0.15, [], 0, 0.15, 0, 0)


def curtain(w: World, long, far):
    n = int((210 - GLASS) / FLOOR)
    bays = round(long / 1.6)
    step = long / bays
    for f in range(n):
        y = GLASS + f * FLOOR
        # A floor is a line of rooms four bays wide.
        for a in range(0, bays, 4):
            b = min(bays, a + 4)
            w.pane('office', a * step, y + 0.75, b * step, y + FLOOR, 0, (a // 4 + (60 if far else 0), f), (b - a) / 4)
        w.face('spandrel', 0, y, long, y + 0.75, 0.0)
        w.box('-dark', 0, y + 0.70, -0.02, long, y + 0.77, 0.07 if f < 14 else 0.05, 0)
        w.box('-dark', 0, y - 0.03, -0.02, long, y + 0.03, 0.09, 0)
    for k in range(bays + 1):
        x = k * step
        deep = 0.24 if k % 4 == 0 else 0.12
        w.box('-dark', x - 0.03, GLASS, -0.02, x + 0.03, 210, deep, 0, 'd')
    # Every twelfth floor the machines breathe: a dark belt of louvers.
    for f in (12, 25, 38):
        y = GLASS + f * FLOOR
        for k in range(26):
            w.box('-dark', 0, y + k * 0.16, 0.02, long, y + k * 0.16 + 0.03, 0.2, 0)


def crown(w: World):
    w.box('-dark', 0, 210, -0.3, 40, 213, 0.0, 0)
    w.box('-glow#bfe6ff*5', 0, 211.2, 0.02, 40, 211.5, 0.06)
    for x, h in ((9, 26), (12, 17), (28, 34)):
        w.tube('-steel', [(x, 210, -9), (x, 210 + h, -9)], 0.35, 6, taper=[1, 0.2])
        w.box('-glow#ff2a1a*30', x - 0.4, 210 + h, -9.4, x + 0.4, 210.8 + h, -8.6)


def base(w: World):
    # local x: 0 at z=-34, 12 at z=-22, 21..31 the lobby, 40 at z=6
    hall = (9.4, 0.15, 14.6, 3.0)
    w.wall('stone', 21, GLASS - 0.15, [hall], 0, 0.15, 0, 0.9, 'concrete')
    w.wall('stone', 9, GLASS - 0.15, [(33, 1.0, 38.5, 3.6)], 31, 0.15, 0, 0.35, 'brushed')
    # joints of a stone facade: thin shadow gaps with steel in them
    for y in (1.35, 2.55, 3.75, 4.95, 6.15):
        for a, b in ((0, 21), (31, 40)):
            if y < 3 and a == 0:
                w.box('-dark', a, y, -0.001, 9.4, y + 0.012, 0.004)
                w.box('-dark', 14.6, y, -0.001, b, y + 0.012, 0.004)
            elif 1 < y < 3.6 and a == 31:
                w.box('-dark', a, y, -0.001, 33, y + 0.012, 0.004)
                w.box('-dark', 38.5, y, -0.001, b, y + 0.012, 0.004)
            else:
                w.box('-dark', a, y, -0.001, b, y + 0.012, 0.004)
    # parking hall: ramp, ribs of light, a barrier
    a, _, b, t = hall
    w.quad('concrete', (a, 0.15, -0.9), (b, 0.15, -0.9), (b, -3.2, -18), (a, -3.2, -18))
    w.quad('concrete', (a, -3.2, -18), (a, 0.15, -0.9), (a, t, -0.9), (a, t, -18))
    w.quad('concrete', (b, 0.15, -0.9), (b, -3.2, -18), (b, t, -18), (b, t, -0.9))
    w.quad('concrete', (a, t, -18), (b, t, -18), (b, t, -0.9), (a, t, -0.9))
    w.quad('concrete', (a, -3.2, -18), (b, -3.2, -18), (b, t, -18), (a, t, -18))
    for k in range(4):
        z = -2.5 - k * 4
        w.box('-glow#fff3c4*8', a + 1, t - 0.06, z, b - 1, t - 0.02, z + 0.08)
        w.lamp((a + b) / 2, t - 0.1, z, b - a - 2, 0.1, (1, 0.92, 0.7), 60, pitch=90)
    for y in (0.35, 0.62):
        for x in (a + 0.02, b - 0.08):
            w.box(f"-paint#{'d8b21c' if y < 0.5 else '1c1c1c'}", x, y, -0.85, x + 0.06, y + 0.27, -0.02, 0.01)
    w.box('-paint#d8b21c', a + 0.5, 0.15, -0.6, a + 0.8, 1.15, -0.3, 0.02)
    w.box('-paint#c23a2a', a + 0.8, 0.98, -0.48, b - 0.4, 1.07, -0.43, 0.004)
    # the window next to the lobby: a lit case with nothing for sale yet
    w.quad('stone', (33, 1.0, -1.6), (38.5, 1.0, -1.6), (38.5, 3.6, -1.6), (33, 3.6, -1.6))
    w.quad('brushed', (33, 1.0, -0.35), (38.5, 1.0, -0.35), (38.5, 1.0, -1.6), (33, 1.0, -1.6))
    w.quad('-lobbyglass', (33, 1.0, -0.12), (38.5, 1.0, -0.12), (38.5, 3.6, -0.12), (33, 3.6, -0.12))
    w.box('-glow#e8f0ff*6', 33.1, 3.55, -0.4, 38.4, 3.59, -0.36)
    w.lamp(35.7, 3.5, -0.5, 5.2, 0.1, (0.85, 0.92, 1), 45, pitch=80)
    # canopy of steel and glass over the doors
    w.box('-dark', 20.4, 4.55, 0, 31.6, 4.85, 1.7, 0.02)
    w.box('-glow#eaf2ff*5', 20.8, 4.545, 1.45, 31.2, 4.55, 1.55)
    w.lamp(26, 4.53, 1.4, 10.4, 0.15, (0.86, 0.93, 1), 130, pitch=90)
    for x in (22, 26, 30):
        w.tube('-steel', [(x, 6.6, 0.02), (x, 4.85, 1.5)], 0.025, 8)


def lobby(w: World):
    """Ten meters of glass. Behind it: a floor like black water, a desk, gates, lifts, light in slots."""
    a, b, h, d = 21.0, 31.0, 6.85, 12.0
    w.quad('stone', (a, 0.151, 0), (b, 0.151, 0), (b, 0.151, -d), (a, 0.151, -d))
    w.quad('stone#c9c4ba', (a, 0.15, -d), (b, 0.15, -d), (b, h, -d), (a, h, -d))
    w.quad('paint#17100b', (a, 0.15, 0), (a, 0.15, -d), (a, h, -d), (a, h, 0))
    w.quad('stone#b9b6b0', (b, 0.15, -d), (b, 0.15, 0), (b, h, 0), (b, h, -d))
    w.quad('plaster#e8e6e0', (a, h, -d), (b, h, -d), (b, h, 0), (a, h, 0))
    w.wall('stone', b - a, GLASS - h, [], a, h, 0, 0)
    for k in range(5):
        z = -1.6 - k * 2.2
        w.box('-glow#f3f6ff*14', a + 0.8, h - 0.02, z - 0.06, b - 0.8, h - 0.012, z + 0.06)
        w.lamp((a + b) / 2, h - 0.05, z, b - a - 1.6, 0.14, (0.92, 0.95, 1), 420, pitch=90)
    # wood battens on the left wall
    for z in np.arange(-0.6, -d, -0.24):
        w.box('paint#6b4a2f', a, 0.15, z - 0.05, a + 0.07, h, z, 0.004, 'dw')
    w.box('-glow#ffc98a*10', a + 0.16, 0.152, -d + 0.3, a + 0.19, 0.16, -0.5)
    w.lamp(a + 0.18, 0.17, -d / 2, 0.05, d - 1.2, (1, 0.74, 0.45), 190, pitch=-90)
    # glass front: posts every two meters, a transom, a pair of doors
    for x in np.linspace(a, b, 6):
        w.box('-dark', x - 0.035, 0.15, -0.14, x + 0.035, h, 0.05, 0.004)
    for y in (0.15, 2.75, h - 0.08):
        w.box('-dark', a, y, -0.1, b, y + 0.08, 0.04, 0.004)
    for x0, x1 in zip(np.linspace(a, b, 6), np.linspace(a, b, 6)[1:]):
        w.quad('-lobbyglass', (x0, 0.23, 0), (x1, 0.23, 0), (x1, h - 0.08, 0), (x0, h - 0.08, 0))
    for x in (25.85, 26.15):
        w.tube('-brushed', [(x, 0.75, 0.09), (x, 2.0, 0.09)], 0.014, 10)
        for y in (0.9, 1.85):
            w.tube('-brushed', [(x, y, 0.09), (x, y, 0)], 0.01, 6)
    # desk
    with w.push(move(28.2, 0.15, -7.2)):
        w.box('stone', -1.9, 0, -0.45, 1.9, 1.08, 0.45, 0.012, 'd')
        w.box('-brushed', -2.0, 1.08, -0.5, 2.0, 1.12, 0.52, 0.006)
        w.box('-glow#ffd9a6*9', -1.9, 0.03, 0.455, 1.9, 0.06, 0.462)
        w.lamp(0, 0.06, 0.56, 3.8, 0.06, (1, 0.8, 0.55), 60, pitch=20)
        for x in (-0.9, 0.5):
            w.box('-dark', x, 1.2, -0.2, x + 0.62, 1.55, -0.17, 0.004)
            w.box('-dark', x + 0.26, 1.12, -0.2, x + 0.36, 1.24, -0.16, 0.002)
            w.quad('-glow#9fc8e8*1.6', (x + 0.61, 1.21, -0.201), (x + 0.01, 1.21, -0.201), (x + 0.01, 1.54, -0.201), (x + 0.61, 1.54, -0.201))
    # gates
    for x in np.arange(21.8, 26.0, 1.0):
        with w.push(move(x, 0.15, -8.6)):
            w.box('-brushed', -0.1, 0, -0.7, 0.1, 0.98, 0.7, 0.02, 'd')
            w.box('-dark', -0.105, 0.98, -0.72, 0.105, 1.0, 0.72, 0.006)
            w.box('-glow#4dffb0*6', -0.03, 1.001, 0.45, 0.03, 1.004, 0.6)
            w.quad('-pane', (0.1, 0.25, 0.1), (0.52, 0.25, 0.1), (0.52, 0.95, 0.1), (0.1, 0.95, 0.1))
    # lifts in the back wall
    for x in (22.6, 24.9):
        w.box('-dark', x - 0.85, 0.15, -d, x + 0.85, 2.75, -d + 0.05, 0.004)
        for s in (-1, 1):
            w.box('-brushed', x + s * 0.36 - 0.34, 0.17, -d + 0.04, x + s * 0.36 + 0.34, 2.6, -d + 0.07, 0.003)
        w.box('-glow#ff9a3c*8', x - 0.16, 2.85, -d + 0.01, x + 0.16, 2.93, -d + 0.03)
    # a hanging thing of brass rods, because every lobby has one
    for k in range(120):
        t = k / 120
        x, z = 25.6 + math.sin(t * 9.4) * 1.9, -4.4 + math.cos(t * 6.3) * 1.5
        y = 3.5 + 0.9 * math.sin(t * 12.5) + 0.5 * t
        w.tube('-brass', [(x, y, z), (x + 0.05, y + 1.2, z)], 0.009, 5)
        w.tube('-dark', [(x + 0.05, y + 1.2, z), (x + 0.05, h, z)], 0.0015, 3, caps=False)
    # a bench and two trees in tubs
    with w.push(move(23.2, 0.15, -3.2)):
        w.box('-wood', -1.0, 0.38, -0.25, 1.0, 0.45, 0.25, 0.01)
        for x in (-0.8, 0.8):
            w.box('-dark', x - 0.03, 0, -0.2, x + 0.03, 0.38, 0.2, 0.002)
