"""New York's yellow taxi: the crossover of nycross with a lit box on its roof. The game gives it its yellow. Front toward +z, wheels on y = 0. Build with 1024. See nycab.md."""
import nycar as n
BEVEL, NEAR, GLOW, FAR, OFF, SCALE = n.BEVEL, n.NEAR, n.GLOW, n.FAR, n.OFF, n.SCALE
EYES = [((4.4, 1.9, 5.6), (0, 0.8, 0), 42), ((-4.4, 2.2, -5.6), (0, 0.8, 0), 42), ((7.0, 1.2, 0), (0, 0.8, 0), 42)]


def build(w):
    n.crossover(w)
    n.topper(w)


def age(s, *_):
    n.cross_paint(s)
    n.sign(s, 1.825, -0.49)
