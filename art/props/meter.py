"""An electricity meter under a glass dome on a cast base. See meter.md."""
import math
from kit import circle, move, rot_x, rounded


def build(w):
    grey = 'paint#8f938f'
    w.extrude(grey, rounded(0.2, 0.3, 0.02, 4), 0, 0.035)
    with w.push(move(0, 0.05, 0.035) @ rot_x(90)):
        w.lathe('black', [(0.0, 0.004), (0.07, 0.004)][::-1], 28)
        w.lathe(grey, [(0.092, 0), (0.092, 0.012), (0.084, 0.016), (0.078, 0.016), (0.078, 0.0)], 36)
    w.box('paint#d9d8cf', -0.055, 0.015, 0.045, 0.055, 0.095, 0.05, 0.002)
    for k in range(5):
        w.box('black', -0.045 + k * 0.019, 0.055, 0.0505, -0.031 + k * 0.019, 0.075, 0.0515)
    w.box('brushed', -0.05, 0.005, 0.045, 0.05, 0.008, 0.075, 0.001)
    w.box(grey, -0.075, -0.14, 0.035, 0.075, -0.065, 0.075, 0.006)
    for x in (-0.055, 0.055):
        with w.push(move(x, -0.102, 0.075)):
            w.extrude('brushed', circle(0.008, 10), 0, 0.004)
            w.box('black', -0.006, -0.001, 0.004, 0.006, 0.001, 0.0045)


EYES = [((0.32, 0.12, 0.62), (0, 0.0, 0.03), 50)]
BEVEL = 0.0015


def age(s):
    import wear as a
    from wear import step
    from type import write
    p = a.basics(s, 0.4)
    s.high += 0.0003 * s.noise(0.004, 3) * p
    s.stamp(a.label(420, 330, lambda d, w, h: (write(d, '電力量計', w / 2, 8, 52, '#1b1b1b', middle=True), write(d, 'No. 7-113  30A  100V', w / 2, 262, 32, '#1b1b1b', middle=True))), (0, 0.055, 0.05), (1, 0, 0), (0, 1, 0), 0.10, rough=0.5)
    for k, digit in enumerate('04827'):
        s.stamp(a.label(60, 84, lambda d, w, h, digit=digit: write(d, digit, w / 2, 0, 74, '#e6e4dc' if digit != '7' else '#e0563a', middle=True, weight=700)), (-0.038 + k * 0.019, 0.065, 0.0515), (1, 0, 0), (0, 1, 0), 0.0125, depth=0.002, rough=0.4)
    hole = a.chips(s, p, seed=191, much=0.8, size=0.008)
    a.bleed(s, hole, 0.05)
    a.grime(s, 1.0)
    a.dust(s, 1.3)
