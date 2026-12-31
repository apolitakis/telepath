"""Three meters of rain pipe, cast iron under many coats of paint. Stacks on itself. See downpipe.md."""
from kit import circle, move, rot_x

EYES = [((0.55, 1.75, 0.95), (0.0, 1.45, 0.06), 45), ((0.30, 1.62, 0.42), (0.02, 1.52, 0.09), 60)]
BEHIND = ([(-2, -1, 0), (2, -1, 0), (2, 4, 0), (-2, 4, 0)], [(0, 1, 2), (0, 2, 3)])


def build(w):
    p, r = 'paint#7b8078', 0.052
    with w.push(move(0, 0, 0.085)):
        w.lathe(p, [(r, 0), (r, 1.50)], 28)
        w.lathe(p, [(r, 1.50), (r + 0.003, 1.502), (r + 0.016, 1.506), (r + 0.018, 1.512), (r + 0.018, 1.522), (r + 0.011, 1.528), (r + 0.010, 1.575), (r + 0.014, 1.582), (r + 0.014, 1.592), (r + 0.004, 1.600), (r, 1.606), (r, 3.0)], 28)
    for y in (0.35, 1.42, 2.55):
        with w.push(move(0, y, 0.085)):
            w.lathe('steel', [(r, -0.018), (r + 0.004, -0.018), (r + 0.004, 0.018), (r, 0.018)], 28)
        for s in (-1, 1):
            w.box('steel', s * (r + 0.018) - 0.017, y - 0.018, 0.070, s * (r + 0.018) + 0.017, y + 0.018, 0.074, 0.001)
            w.box('steel', s * (r + 0.018) - 0.017, y - 0.018, 0.096, s * (r + 0.018) + 0.017, y + 0.018, 0.100, 0.001)
            with w.push(move(s * (r + 0.020), y, 0.100)):
                w.extrude('steel', circle(0.0085, 6), 0, 0.007)
                w.extrude('steel', circle(0.005, 8), 0.007, 0.013)
        w.box('steel', -0.012, y - 0.010, 0.004, 0.012, y + 0.010, 0.035, 0.001)
        w.box('steel', -0.045, y - 0.03, 0, 0.045, y + 0.03, 0.005, 0.001)


def age(s):
    import wear as a
    from wear import step
    p = a.basics(s, 0.42)
    s.high += 0.0012 * s.noise(0.03, 7) * p
    steel = s.of('steel')
    # one older coat, brown, under the gray
    hole = a.chips(s, p, seed=31, much=0.85, size=0.018, thick=0.0004)
    joint = p * s.near((0, 1.50, 0.085), 0.10)
    more = step(0.52, 0.62, joint * 0.5 + s.noise(0.02, 12) * 0.55) * p
    a.rust(s, more, 14, 0.0004)
    a.rust(s, steel * step(0.38, 0.55, s.noise(0.03, 15)), 16)
    a.bleed(s, hole + more + steel * 0.7, 0.22, 0.75)
    a.grime(s, 1.1)
    a.dust(s, 0.8)
