"""What is left of a city bicycle: no front wheel, no seat, no basket, chained to nothing. See bicycle.py and wreck.md."""
import importlib.util
import os
import numpy as np
from kit import move, rot_x

spec = importlib.util.spec_from_file_location('bicycle_wreck', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bicycle.py'))
whole = importlib.util.module_from_spec(spec)
spec.loader.exec_module(whole)
whole.WRECK = True
whole.BODY = 'paint#3f6f6a'
EYES = [((-1.75, 1.05, 1.35), (0.0, 0.42, 0.0), 45), ((1.3, 0.9, -1.5), (0.0, 0.40, -0.12), 45)]
BEVEL, NEAR, GAP, SCALE = whole.BEVEL, whole.NEAR, whole.GAP, whole.SCALE
# The fork has dropped to the ground, so everything leans forward round the back axle.
LEAN = np.degrees(np.arcsin((whole.R - 0.022) / np.hypot(whole.FRONT - whole.BACK, 0)))


def build(w):
    with w.push(move(0, whole.R, whole.BACK) @ rot_x(LEAN) @ move(0, -whole.R, -whole.BACK)):
        whole.build(w)


def age(s):
    whole.age(s)
