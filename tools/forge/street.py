"""Road, curbs, sidewalks, drains, and what stands along them. The rail line that closes the view."""
import math
import numpy as np
from kit import bend, move, rot_x, rot_y, sag
from world import World


def build(w: World):
    w.grid('asphalt', (-4.5, 0, 24), (4.5, 0, 24), (-4.5, 0, -130), 6, 60)
    for side in (-1, 1):
        x0, x1 = (4.62, 9) if side > 0 else (-9, -4.62)
        w.quad('pavers', (x0, 0.15, 24), (x1, 0.15, 24), (x1, 0.15, -130), (x0, 0.15, -130), uv=[(x0, -24), (x1, -24), (x1, 130), (x0, 130)])
        # curb stones a meter long, each settled in its own way
        for k in range(90):
            z = 24 - k * 1.0 - 0.0
            tip = w.between(-0.006, 0.006)
            a, b = (4.47, 4.63) if side > 0 else (-4.63, -4.47)
            w.box('concrete', a, -0.1, z - 0.994, b, 0.152 + tip, z, 0.014, 'd', shift=(k * 0.37, k * 0.71))
        # tactile strip, yellow once
        xs = side * 5.35
        w.quad('tactile', (xs - 0.3, 0.1515, 24), (xs + 0.3, 0.1515, 24), (xs + 0.3, 0.1515, -45), (xs - 0.3, 0.1515, -45), uv=[(0, -24), (0.6, -24), (0.6, 45), (0, 45)])
    for z in (7.2, -1.4, -14.5, -27):
        drain(w, -4.22, z)
        drain(w, 4.22, z - 3)
    for x, z in ((0.55, 0.35), (-1.6, -9.5), (1.9, -20)):
        w.prop('manhole', move(x, 0.0, z))
    for k in range(9):
        railing(w, -4.85, -12.5 - k * 2.0)
        railing(w, 4.85, 4.0 + k * 2.0 if k < 5 else -26 - (k - 5) * 2.0)
    for x, z, yaw in ((-4.95, 1.3, 90), (5.0, -15.5, -90), (-4.95, -31, 90), (5, -52, -90)):
        lamp_post(w, x, z, yaw)
    rail(w)
    cables(w)


def drain(w, x, z):
    """A cast grate in its frame, set a finger below the road."""
    for a, b in ((-0.235, -0.205), (0.205, 0.235)):
        w.box('-steel#7a6a5c', x + a, -0.03, z - 0.3, x + b, 0.006, z + 0.3, 0.003)
    for a, b in ((-0.3, -0.27), (0.27, 0.3)):
        w.box('-steel#7a6a5c', x - 0.205, -0.03, z + a, x + 0.205, 0.006, z + b, 0.003)
    for k in range(13):
        zz = z - 0.27 + 0.54 * (k + 0.5) / 13
        w.box('-steel#7a6a5c', x - 0.205, -0.03, zz - 0.0105, x + 0.205, 0.004, zz + 0.0105, 0.003)
    w.quad('-black', (x - 0.21, 0.0012, z + 0.28), (x + 0.21, 0.0012, z + 0.28), (x + 0.21, 0.0012, z - 0.28), (x - 0.21, 0.0012, z - 0.28))


def railing(w, x, z):
    """Pedestrian railing: two rails, a row of bars, posts with a cap."""
    c = '-paint#6e7a76'
    for y in (0.32, 1.05):
        w.box(c, x - 0.018, y, z - 1.97, x + 0.018, y + 0.04, z - 0.03, 0.005)
    for k in range(1, 15):
        zz = z - 2.0 * k / 15
        w.tube(c, [(x, 0.36, zz), (x, 1.05, zz)], 0.0085, 6, caps=False)
    w.box(c, x - 0.03, 0.15, z - 0.03, x + 0.03, 1.13, z + 0.03, 0.006, 'd')
    w.box(c, x - 0.06, 0.15, z - 0.06, x + 0.06, 0.165, z + 0.06, 0.004)


def lamp_post(w, x, z, yaw):
    with w.push(move(x, 0.15, z) @ rot_y(yaw)):
        m = '-paint#5c625f'
        w.lathe(m, [(0.17, 0), (0.17, 0.03), (0.11, 0.05), (0.105, 1.1), (0.075, 1.16), (0.055, 8.2), (0, 8.2)], 16)
        w.box(m, -0.06, 0.45, 0.095, 0.06, 0.85, 0.112, 0.004)
        w.tube(m, bend([(0, 8.0, 0), (0, 8.7, 0), (0, 8.8, 2.2)], 0.5, 6), 0.035, 10)
        w.box('-dark', -0.13, 8.74, 2.0, 0.13, 8.84, 2.75, 0.03)
        w.box('-glow#fff1dc*26', -0.09, 8.732, 2.1, 0.09, 8.738, 2.65)
        w.lamp(0, 8.7, 2.38, 0.2, 0.55, (1, 0.86, 0.68), 210, pitch=90, spread=150)


def rail(w):
    """The line on pillars: a box girder, noise walls, a train that waits."""
    w.box('concrete', -60, 8.6, -45.2, 60, 8.75, -39.8, 0)
    w.box('concrete', -60, 8.75, -46, 60, 10.05, -39, 0.05)
    for x in (-52, -36, -14, 14, 36, 52):
        w.box('concrete', x - 1, 0, -43.6, x + 1, 7.4, -41.4, 0.12, 'd')
        w.poly('concrete', [(x - 1, 7.4, -41.4), (x + 1, 7.4, -41.4), (x + 2.6, 8.6, -40.6), (x - 2.6, 8.6, -40.6)], (0, -0.3, 1))
        w.poly('concrete', [(x - 1, 7.4, -43.6), (x + 1, 7.4, -43.6), (x + 2.6, 8.6, -44.4), (x - 2.6, 8.6, -44.4)], (0, -0.3, -1))
        w.poly('concrete', [(x + 1, 7.4, -41.4), (x + 1, 7.4, -43.6), (x + 2.6, 8.6, -44.4), (x + 2.6, 8.6, -40.6)], (1, -0.6, 0))
        w.poly('concrete', [(x - 1, 7.4, -41.4), (x - 1, 7.4, -43.6), (x - 2.6, 8.6, -44.4), (x - 2.6, 8.6, -40.6)], (-1, -0.6, 0))
    for x in np.arange(-60, 60, 2.0):
        w.box('-steel', x - 0.04, 10.05, -39.12, x + 0.04, 11.3, -39.04, 0)
    w.box('-paint#6b7473', -60, 10.1, -39.1, 60, 11.2, -39.08, 0)
    w.tube('-paint#8b8d88', [(-60, 9.0, -38.93), (60, 9.0, -38.93)], 0.07, 8, caps=False)
    for x in np.arange(-56, 60, 8.0):
        w.box('-steel', x - 0.08, 10.05, -42.7, x + 0.08, 16.2, -42.5, 0.01)
        w.beam('-steel', (x, 15.8, -42.6), (x, 15.8, -40.2), 0.06, 0.06)
        w.beam('-steel', (x, 16.1, -42.6), (x, 15.85, -40.4), 0.03, 0.03)
    for z in (-40.6, -44.4):
        w.tube('-rubber', [(-60, 15.4, z), (60, 15.4, z)], 0.012, 4, caps=False)


def cables(w):
    """Lines across the street, from the old block to anything that would hold them."""
    r = w.rnd
    for k in range(13):
        z = 7 - k * 2.9 + r.uniform(-1, 1)
        y0, y1 = r.uniform(7, 19), r.uniform(8, 17)
        for j in range(int(r.integers(1, 4))):
            w.tube('-rubber', sag((-8.8, y0 + j * 0.12, z), (8.95, y1 + j * 0.07, z + r.uniform(-5, 5)), r.uniform(0.5, 1.8), 18), r.choice([0.008, 0.012, 0.018]), 5, caps=False)
    for z0, z1, y in ((9, -29, 6.3), (9, -29, 6.55), (5, -29, 9.7)):
        for a in np.arange(z1, z0, 6.0):
            w.tube('-rubber', sag((-8.3, y, a), (-8.3, y, a + 6), 0.35, 8), 0.014, 5, caps=False)
