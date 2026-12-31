"""A stacking stool of one piece of plastic, 450 mm high. See stool.md."""
from kit import move, rounded, rot_y


def build(w):
    red = 'paint#b3261c'
    for k in range(4):
        with w.push(rot_y(90 * k)):
            # a leg is a corner folded from two flat pieces, wider at the foot
            for s in (-1, 1):
                a = [(-0.118, 0.43, 0.118), (-0.075, 0.43, 0.118), (-0.105, 0.0, 0.158), (-0.158, 0.0, 0.158)]
                if s > 0:
                    a = [(-0.118, 0.43, 0.118), (-0.118, 0.43, 0.075), (-0.158, 0.0, 0.105), (-0.158, 0.0, 0.158)]
                    w.quad(red, a[3], a[0], a[1], a[2])
                    w.quad(red, a[2], a[1], a[0], a[3])
                else:
                    w.quad(red, a[3], a[2], a[1], a[0])
                    w.quad(red, a[0], a[1], a[2], a[3])
            w.box(red, -0.118, 0.36, 0.112, 0.118, 0.43, 0.124, 0.003)
    with w.push(move(0, 0.43, 0)):
        import numpy as np
        from kit import rot_x
        with w.push(rot_x(-90)):
            w.extrude(red, rounded(0.27, 0.27, 0.035, 5), -0.012, 0.012)
            w.extrude(red, rounded(0.25, 0.25, 0.03, 5), 0.012, 0.018)
            w.extrude('black', rounded(0.03, 0.03, 0.0149, 5), 0.0181, 0.0183)
