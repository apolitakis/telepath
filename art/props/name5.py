"""The board over the shop for records in the mall, in neon. 5.0 x 0.72 x 0.16 m. Front toward +z, origin: middle of its back. See name.md."""
import nameboard
from nameboard import EYES, SCALE  # noqa: F401

BEVEL = 0.0015
NEAR = 0.025
FAR = 0.3
GLOW = 3.0


def build(w):
    nameboard.build(w, '耳の記憶', edge='bulbs')


def age(s, *_):
    nameboard.age(s, 'SECOND HAND SOUND', '#2a1008', '#ffe0b0', '#ff8a1c', '#ffe6a8', (0.02, 0.02, 0.02))
