"""What the things in the Registry share: its blue, its stone, its sign, its files. See art/props/registry.md."""
import numpy as np
import stall as m_
from carriage import words
from kit import ball, bend, move, rot_x, rot_y, rot_z

BLUE, INK, PALE, STONE = '#7f8cff', '#121418', '#e6e6ea', '#b9b8b2'


def plate(me, w, at, wide, tall, rows, ground=INK, glow=0.0, face='-z', line=None):
    me.sign(w, at, wide, tall, words(ground, rows, line=line), face=face, glow=glow, rough=0.45, mat='plate' + ground, thick=0.0012)


def castor(w, r=0.045):
    """A small wheel on a fork, its axle at the height of its radius."""
    w.box('steel', -0.018, r * 1.0, -0.010, 0.018, r * 2.3, 0.022, 0.004)
    with w.push(move(0, r, 0) @ rot_z(90)):
        w.lathe('rubber#26282c', m_.soft([(r * 0.8, -0.011), (r, -0.007), (r, 0.007), (r * 0.8, 0.011)], 1), 26); w.lathe('steel', [(0, -0.013), (r * 0.4, -0.013), (r * 0.4, 0.013), (0, 0.013)], 18, crease=35)


def folder(w, wide, high, deep, tone):
    """A box file standing up, its spine toward -z, its foot at the origin."""
    w.box('cloth' + tone, -wide / 2, 0, 0, wide / 2, high, deep, 0.003); w.box('paper#e8e2d0', -wide * 0.34, high * 0.42, -0.0012, wide * 0.34, high * 0.84, 0.001, 0)
    with w.push(move(0, high * 0.20, -0.001) @ rot_x(-90)):
        w.lathe('steel', [(wide * 0.16, 0), (wide * 0.25, 0), (wide * 0.25, 0.002), (wide * 0.16, 0.002)], 16)


def carton(me, w, a, h, b, name, tone='#a8855a'):
    """A box of brown card with tape and a label at -z, its foot at the origin."""
    w.box('paper' + tone, -a / 2, 0, -b / 2, a / 2, h, b / 2, 0.004); w.box('paper#c8b48a', -0.025, h - 0.0005, -b / 2 - 0.0008, 0.025, h + 0.0008, b / 2 + 0.0008, 0); w.box('paper#c8b48a', -0.025, h * 0.72, -b / 2 - 0.0009, 0.025, h, -b / 2, 0)
    plate(me, w, (a * 0.22, h * 0.40, -b / 2 - 0.0002), min(a * 0.44, 0.17), min(h * 0.42, 0.10), [(name[0], 0.08, 0.42, INK, 800), (name[1], 0.60, 0.26, INK, 600)], '#eee8d8')
