"""The board over the shop for lamps in the mall, in neon. 5.0 x 0.72 x 0.16 m. Front toward +z, origin: middle of its back. See name.md."""
import nameboard
from nameboard import EYES, SCALE  # noqa: F401

BEVEL = 0.0015
NEAR = 0.025
FAR = 0.3
GLOW = 3.0


def build(w):
    nameboard.build(w, 'あかりの店', edge='bulbs')


def age(s, *_):
    nameboard.age(s, 'EVERY LAMP REMEMBERS A ROOM', '#1c120c', '#f4dcb0', '#ff9a34', '#ffe2b0', (0.45, 0.30, 0.10), 1.0)
