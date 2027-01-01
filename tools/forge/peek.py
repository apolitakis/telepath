"""A quick look at a prop's shape, before any baking: python tools/forge/peek.py scooter [inside] [front]"""
import os
import sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dress import view  # noqa: E402
from kit import Kit  # noqa: E402
from prop import load  # noqa: E402
from world import World  # noqa: E402

name = sys.argv[1]
m = load(name)
w = World() if 'kit' not in sys.argv else Kit()
if 'inside' not in sys.argv:
    m.build(w)
if hasattr(m, 'inside'):
    m.inside(w)
if 'front' in sys.argv:  # as the painting sees it: whatever faces away is gone
    from goods import behind
    behind(w)
    for k in [k for k in w.parts if k.startswith(getattr(m, 'HIDE', ()))]:
        del w.parts[k]
things = []
for mat in list(w.parts):
    a = w.arrays(mat)
    base = mat.lstrip('-').split('#')
    color = [int(base[1][i:i + 2], 16) / 255 for i in (0, 2, 4)] if len(base) > 1 else {'black': (0.03,) * 3, 'chrome': (0.7,) * 3, 'zinc': (0.5,) * 3, 'red': (0.4, 0, 0), 'amber': (0.6, 0.2, 0)}.get(base[0], (0.4, 0.4, 0.4))
    things.append((a[0], a[-1], tuple(c ** 2.2 if len(base) > 1 else c for c in color), 0.35, 1.0 if base[0] in ('chrome', 'zinc', 'mirror') else 0.0))
print(name, sum(len(t[1]) for t in things), 'triangles')
for i, (eye, at, lens) in enumerate(m.EYES):
    view(things, f'out/forge/look/{name}-peek{i}.png', eye=eye, at=at, lens=lens, size=(1000, 800), samples=10)
