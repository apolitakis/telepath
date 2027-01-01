"""Plush moles, for whoever sells or gives them away."""
from kit import ball, circle, move, rot_x, scale


def mole(w, t, k, big=1.0):
    """A mole of plush: a pear of fur, a pink nose, two hands like spades, eyes shut or very round."""
    fur, belly = f'fur{t}#{("4a3a34", "6a4a34", "3a3a44", "8a7a6c", "d8a8b8")[k % 5]}', f'fur{t}b#d8c4a8'
    with w.push(scale(big)):
        w.lathe(fur, [(0, 0), (0.046, 0.002), (0.060, 0.018), (0.062, 0.045), (0.055, 0.075), (0.045, 0.100), (0.030, 0.118), (0.012, 0.126), (0, 0.127)], 26, crease=80)
        ball(w, belly, 0.040, (0, 0.042, 0.028), 20, (1.0, 1.05, 0.92))
        ball(w, f'fur{t}c#e8d8c0', 0.022, (0, 0.090, 0.040), 16, (1.15, 0.85, 1.0))
        ball(w, 'nose#ff6a8a', 0.0095, (0, 0.094, 0.062), 14, (1.15, 0.9, 0.9))
        for s in (-1, 1):
            ball(w, 'eye#0c0a0a', 0.0052, (s * 0.021, 0.107, 0.033), 12)
            ball(w, 'eye#ffffff', 0.0017, (s * 0.021 + 0.0015, 0.109, 0.0375), 8)
            ball(w, 'nose#ffb0bc', 0.016, (s * 0.058, 0.060, 0.026), 14, (0.75, 1.15, 0.55))
            ball(w, 'nose#ffb0bc', 0.015, (s * 0.026, 0.006, 0.050), 12, (1.0, 0.55, 1.3))
        if k % 4 == 0:      # some wear a helmet with a lamp, as they dig
            w.lathe('prize#f2c21a', [(0.041, 0.106), (0.043, 0.108), (0.036, 0.126), (0.022, 0.137), (0, 0.140)], 24, crease=70)
            with w.push(move(0, 0.124, 0.034) @ rot_x(-20)):
                w.extrude('prize#fff4c0', circle(0.0085, 16), 0, 0.006, 0.001)
