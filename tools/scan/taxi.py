"""An old city taxi, from the measurements of the boxy sedans that cabs were for thirty years: 4.69 m long, 1.69 wide,
1.51 high, 2.79 between the wheels. Front toward +z. It uses the plates of the people's armor: every panel is a curved
sheet with its gaps, trims and lamps drawn into one picture. taxi.py <sources> <assets> <out folder>"""
import sys; import numpy as np
from people import *
L, B, WHEEL, BELT, SILL, ROOF = 2.345, .845, 1.393, .93, .21, 1.475
YELLOW, BLACK, GLASS, CHROME = (.62, .36, .012), (.012, .012, .013), (.006, .007, .008), (.55, .56, .57)
def smooth01(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)
def edge(z):
    """How high the sides reach: hood, doors, trunk."""
    return BELT - .115 * smooth01((z - .95) / 1.4) - .03 * smooth01((-z - 1.5) / .9)
def ring(t, y, grow=0.):
    """The outline seen from above, a rectangle with round corners, at a height. t runs once round, 0 at the middle of the front."""
    a = t * 2 * np.pi; n = 7.; c, s = np.cos(a), np.sin(a); r = (np.abs(c) ** n + np.abs(s) ** n) ** (-1 / n); x, z = s * r, c * r
    belly = 1 - .035 * ((y - .60) / .35) ** 2; z = z * (L - .05 * np.abs(y - .55) / .4); return x * B * belly * (1 - .055 * np.abs(z / L) ** 4) + np.sign(x) * grow * np.abs(x), z + np.sign(z) * grow * np.abs(np.clip(z / L, -1, 1)) ** 9
def angle(z0, side):
    """Where on the ring a place along the side is."""
    t = np.linspace(.02, .48, 900); z = ring(t, .6)[1]; k = np.interp(-z0, -z, t); return k if side > 0 else 1 - k
def band(t0, t1, y0, y1, n, grow=0.):
    """A strip of the ring, upper edge first. The heights may be functions of z."""
    t = np.linspace(t0, t1, n[0]); v = np.linspace(0, 1, n[1]); q = np.zeros((n[1], n[0], 3))
    z = ring(t, .6)[1]; hi, lo = (f(z) if callable(f) else np.full(len(t), f) for f in (y1, y0))
    for j, k in enumerate(v):
        y = hi + (lo - hi) * k; x, zz = ring(t, y, grow); over = np.clip((y - hi + .03) / .03, 0, 1) if callable(y1) else 0; q[j] = np.stack([x - np.sign(x) * over ** 2 * .014, y, zz], -1)
    return q
def turned(o, m, profile, at, axis=1, seg=40):
    """A wheel: radius and how far out, turned round the car's x axis."""
    pr = np.array(profile); a = np.linspace(0, 2 * np.pi, seg + 1); p = np.stack([np.broadcast_to(at[0] + axis * pr[:, 1:], (len(pr), seg + 1)), at[1] + pr[:, :1] * np.cos(a), at[2] + pr[:, :1] * np.sin(a)], -1); i = np.arange(p.shape[0] * p.shape[1]).reshape(p.shape[:2]); q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4); t = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
    o.add(m, p.reshape(-1, 3), t if axis < 0 else t[:, ::-1], np.stack([np.broadcast_to(a * .3, p.shape[:2]), np.broadcast_to(np.arange(len(pr))[:, None] * .05, p.shape[:2])], -1).reshape(-1, 2), 'pelvis')

def taxi(S):
    o = Person(Human(S), 'taxi'); o.rigid = True; o.shade = lambda: None
    P = Plates(o, 'body', read(f'{ART}/plate_s.webp')[..., 1], 2048, rain=.8, wear=.12, even=.8, under=(.25, .25, .25)); paint, dark, bright = dict(color=YELLOW, rough=.22), dict(color=BLACK, rough=.45), dict(color=CHROME, rough=.18, metal=1.); glass = dict(color=GLASS, rough=.06)
    def seam(d, pts, wide=5.):
        """A gap between two panels: deep, and dark."""
        d.color *= 1 - .92 * d.line(pts, wide)[..., None]; return d.groove(pts, wide, 3.)
    # The atlas keeps three rows round each sheet for edges that turn in. These sheets have none.
    put = lambda q, name, draw, base, **k: P.put(np.pad(q, ((3, 3), (3, 3), (0, 0)), 'edge'), name, draw, base=base, w='pelvis', **k)
    cut = .335; hub = .305
    # Sides: doors, handles, a black stripe and the arches.
    def side(front, name):
        def draw(d):
            Z = lambda z: (front - z) / (2 * front) if name == 'l' else (front + z) / (2 * front); Y = lambda y: (BELT - y) / (BELT - SILL)
            for z in (.86, -.10, -.98): seam(d, [(Z(z), .01), (Z(z + (.02 if z > -.9 else .16)), Y(.55)), (Z(z + (.02 if z > -.9 else .16)), .93)] if z > -.9 else [(Z(z), .01), (Z(z + .02), Y(.68)), (Z(z + .13), Y(.50)), (Z(z + .17), .93)])
            seam(d, [(Z(.88), .93), (Z(-.81), .93)]); d.lift([(Z(2.0), Y(.545)), (Z(-2.1), Y(.545)), (Z(-2.1), Y(.505)), (Z(2.0), Y(.505))], 5., .8, BLACK, .5)
            d.paint([(Z(1.9), Y(.70)), (Z(-2.1), Y(.70)), (Z(-2.1), Y(.665)), (Z(1.9), Y(.665))], (.5, .02, .01))
            for z in (.03, -.83): d.lift([(Z(z), Y(.80)), (Z(z + .17), Y(.80)), (Z(z + .17), Y(.77)), (Z(z), Y(.77))], 9., 1., CHROME, .2, 1.)
            for z in (WHEEL, -WHEEL): d.lift(d.ring(Z(z), Y(hub), 372, 60), 5., 1.2)
            d.write('夜光交通', JP, Z(.38), Y(.61), 62, (.02, .02, .02)); d.write('0719', JP, Z(-.50), Y(.61), 62, (.02, .02, .02))
        return draw
    for s, name in ((1, 'l'), (-1, 'r')):
        front = 2.10; a, b = angle(front, s), angle(-front, s); q = band(a, b, SILL, edge, (240, 34)) if s > 0 else band(b, a, SILL, edge, (240, 34)); put(q, 'side ' + name, side(front, name), paint, hole=[(z, hub, cut) for z in (WHEEL, -WHEEL)])
    # Front and back.
    f0 = angle(2.10, 1); b0 = angle(-2.10, 1)
    def face(d):
        d.lift([(.16, .20), (.84, .20), (.84, .47), (.16, .47)], -5., 1.5, BLACK, .5); [d.lift([(.17, y), (.83, y), (.83, y + .018), (.17, y + .018)], 4., .6, CHROME, .25, 1.) for y in np.linspace(.22, .44, 6)]
        for x in (.18, .82):
            for k in (-.035, .055): c = x + k * (1 if x < .5 else -1); d.lift([(c - .042, .19), (c + .042, .19), (c + .042, .48), (c - .042, .48)], 3., 1.5, (.5, .52, .55), .1, .6); d.light([(c - .034, .225), (c + .034, .225), (c + .034, .445), (c - .034, .445)])
        d.paint([(.0, .62), (1, .62), (1, .70), (0, .70)], BLACK, .5)
    def back(d):
        for x in (.20, .80):
            k = -1 if x < .5 else 1; box_ = lambda a, b: [(x + k * a, .20), (x + k * b, .20), (x + k * b, .46), (x + k * a, .46)]
            d.lift(box_(-.09, .10), 4., 1.5, (.16, .004, .004), .12); d.light([(x + k * .0, .23), (x + k * .09, .23), (x + k * .09, .43), (x + k * .0, .43)]); d.paint([(x - k * .08, .33), (x - k * .02, .33), (x - k * .02, .44), (x - k * .08, .44)], (.35, .33, .30))
        d.lift([(.40, .20), (.60, .20), (.60, .47), (.40, .47)], 1.6, .8, (.04, .10, .05), .5); d.write('夜光 500', JP, .5, .26, 34, (.75, .76, .74)); d.write('07-19', JP, .5, .385, 84, (.75, .76, .74)); seam(d, [(.31, .0), (.31, .53), (.69, .53), (.69, .0)]); d.write('NIGHTGLOW', JP, .5, .10, 40, CHROME)
    put(np.concatenate([band(-f0, 0, SILL, edge, (30, 30)), band(0, f0, SILL, edge, (30, 30))[:, 1:]], 1), 'front', face, paint, glow=(1., .84, .6)); put(band(b0, 1 - b0, SILL, edge, (60, 30)), 'back', back, paint, glow=(1., .03, .02))
    # Bumpers stand off the body and wrap round its corners.
    for a, b, name in ((-angle(1.86, 1), angle(1.86, 1), 'bumper f'), (angle(-1.86, 1), 1 - angle(-1.86, 1), 'bumper b')):
        q = band(a, b, .33, .53, (80, 12), .055); q[0] = q[1] * [.96, 1, .97]; q[-1] = q[-2] * [.96, 1, .97]; put(q, 'bumper', lambda d: d.lift([(0, .30), (1, .30), (1, .48), (0, .48)], 6., 1.5, BLACK, .6), bright)
    # The hood, the trunk and what lies under the glass: sheets between the two sides, a little crowned.
    def deck(z0, z1, name, draw, base=paint, crown=.03, n=(40, 40)):
        z = np.linspace(z0, z1, n[1]); u = np.linspace(-1, 1, n[0]); q = np.zeros((n[1], n[0], 3))
        for j, zz in enumerate(z): h = edge(np.array([zz]))[0]; t = np.linspace(.001, .499, 2000); rx, rz = ring(t, h); w = np.interp(-zz, -rz, rx) - .013; q[j] = np.stack([u * w, h + crown * (1 - u ** 2) * smooth01((L - abs(zz)) / .5 + .25) - .004, np.full(n[0], zz) ], -1)
        put(q, name, draw, base)
    deck(-1.6, 1.1, 'roof', None, crown=0., n=(12, 30)); deck(1.08, 2.285, 'hood', lambda d: seam(d, [(.03, .0), (.04, .97), (.96, .97), (.97, .0)]).groove([(.30, .02), (.34, .96)], 5., -2.).groove([(.70, .02), (.66, .96)], 5., -2.)); deck(-2.285, -1.50, 'trunk', lambda d: seam(d, [(.05, 0), (.06, .94), (.94, .94), (.95, 0)]))
    # The cabin: glass all round, drawn on one leaning band, and a roof.
    def cabin(t0, t1, n):
        """From the roof's edge down to the belt."""
        t = np.linspace(t0, t1, n) * 2 * np.pi; c, s = np.cos(t), np.sin(t); m = 6.; r = (np.abs(c) ** m + np.abs(s) ** m) ** (-1 / m); v = np.linspace(0, 1, 22)[:, None]; hi, lo = ROOF - .045, BELT - .012
        top = np.stack([s * r * .635, np.full(n, hi), np.where(c > 0, c * r * .46, c * r * 1.0)], -1); low = np.stack([s * r * .818, np.full(n, lo), np.where(c > 0, c * r * 1.08, c * r * 1.54)], -1); q = top + (low - top) * v[..., None]; q[..., 0] += np.sign(q[..., 0]) * np.sin(v * np.pi) * .018 * np.abs(s) ** 3; return q
    k = .135
    def screen(d): d.lift([(.055, .07), (.945, .07), (.965, .95), (.035, .95)], -2.5, 1.2, GLASS, .05).groove([(.05, .05), (.95, .05), (.972, .97), (.028, .97)], 5., -1.5, True); d.lift([(.20, .955), (.62, .90), (.62, .915), (.20, .975)], 2., .5, BLACK, .5)
    def flank(name):
        def draw(d):
            x = (lambda a: a) if name == 'l' else (lambda a: 1 - a)
            for pts in ([(.17, .11), (.455, .11), (.455, .93), (.03, .93)], [(.49, .11), (.735, .11), (.80, .93), (.49, .93)], [(.765, .13), (.80, .16), (.905, .90), (.835, .93)]): d.lift([(x(a), b) for a, b in pts], -2.5, 1.2, GLASS, .05); d.groove([(x(a), b) for a, b in pts], 7., -1.5, True)
            seam(d, [(x(.472), .0), (x(.472), 1.)], 3.); d.paint([(x(0), .965), (x(1), .965), (x(1), 1), (x(0), 1)], CHROME, .2)
        return draw
    put(cabin(-k, k, 50), 'windshield', screen, paint, rain=1.6); put(cabin(.5 - .115, .5 + .115, 50), 'rear', screen, paint, rain=1.6); put(cabin(k, .385, 90), 'flank l', flank('l'), paint, rain=1.2); put(cabin(1 - .385, 1 - k, 90), 'flank r', flank('r'), paint, rain=1.2)
    u, v = np.meshgrid(np.linspace(-1, 1, 34), np.linspace(-1, 1, 44)); a = np.arctan2(u, v); m = 6.; r = np.maximum(np.abs(u), np.abs(v)); c, s = np.cos(a), np.sin(a); e = (np.abs(c) ** m + np.abs(s) ** m) ** (-1 / m); x, z = s * e * r * .637, np.where(c > 0, c * e * r * .462, c * e * r * 1.002); put(np.stack([x, ROOF - .043 + .055 * (1 - r ** 4), z], -1), 'roof', None, paint)
    # On the roof a lamp with the company's name. Mirrors on the fenders, as old cabs have them.
    lampion = lambda d: [d.light([(.03, .1), (.97, .1), (.97, .92), (.03, .92)]), d.write('夜光', JP, .5, .52, 120, (.02, .02, .02))]
    for sgn, nm in ((1, 'sign'), (-1, 'sign')):
        u, v = np.meshgrid(np.linspace(-1, 1, 20), np.linspace(0, 1, 12)); q = np.stack([sgn * u * .24 * (.86 + .14 * v), ROOF + .175 - .165 * v, -.12 + sgn * (.055 + .03 * v) * (1 - .8 * np.abs(u) ** 8)], -1); put(q, nm, lampion, dict(color=(.75, .74, .68), rough=.35), glow=(1., .86, .55))
    for s in (1, -1):
        o.material('trim', tint=BLACK, rough=.5); p, t, uv = W.rod(V(s * .74, .86, 1.52), V(s * .80, 1.0, 1.56), .009, 8); o.add('trim', p, t, uv, 'pelvis'); el, az = np.meshgrid(np.linspace(0, np.pi, 10), np.linspace(0, 2 * np.pi, 19), indexing='ij'); q = V(s * .81, 1.03, 1.55) + np.stack([np.sin(el) * np.cos(az) * .085, np.cos(el) * .055, np.sin(el) * np.sin(az) * .045], -1); i = np.arange(190).reshape(10, 19); f = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4); o.add('trim', q.reshape(-1, 3), np.concatenate([f[:, [0, 2, 1]], f[:, [0, 3, 2]]]), np.zeros((190, 2)), 'pelvis')
    P.close(glow=(1, 1, 1))
    # Under the skin: black wells and floor, wheels with steel caps.
    o.material('dark', tint=(.006, .006, .006), rough=.9, both=True); o.material('tire', tint=(.014, .014, .015), rough=.75); o.material('cap', tint=(.62, .63, .64), rough=.38, metal=.25); o.material('slot', tint=(.01, .01, .01), rough=.8)
    for s in (1, -1):
        for z in (WHEEL, -WHEEL):
            at = V(s * .70, .305, z); turned(o, 'tire', [(.19, .085), (.22, .098), (.285, .10), (.300, .085), (.305, .06), (.305, -.09), (.29, -.10)], at, s); turned(o, 'cap', [(0, .088), (.03, .088), (.045, .080), (.10, .072), (.135, .086), (.165, .092), (.190, .096), (.206, .100), (.214, .092), (.216, .070)], at, s)
            # Ten slots round a pressed steel cap, and a hub in the middle.
            for k in range(10):
                b0 = k / 10 * 2 * np.pi; q = np.array([[at[0] + s * x, at[1] + r_ * np.cos(b0 + d), z + r_ * np.sin(b0 + d)] for r_, d, x in ((.112, -.13, .0800), (.112, .13, .0800), (.150, .15, .0915), (.150, -.15, .0915))]); o.add('slot', np.concatenate([q, q]), np.array([(0, 1, 2), (0, 2, 3), (6, 5, 4), (7, 6, 4)]), np.zeros((8, 2)), 'pelvis')
            a = np.linspace(0, np.pi, 25); well = np.stack([np.stack([np.full(25, x), .305 + np.sin(a) * cut * 1.03, z + np.cos(a) * cut * 1.03], -1) for x in (s * .848, s * .45)]); i = np.arange(50).reshape(2, 25); q = np.stack([i[0, :-1], i[1, :-1], i[1, 1:], i[0, 1:]], -1); o.add('dark', well.reshape(-1, 3), np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]), np.zeros((50, 2)), 'pelvis')
    f = np.array([V(-.72, .23, -2.05), V(.72, .23, -2.05), V(.72, .23, 2.05), V(-.72, .23, 2.05), V(-.45, .2, -2), V(.45, .2, -2), V(.45, .75, -2), V(-.45, .75, -2), V(-.45, .75, 2), V(.45, .75, 2), V(.45, .2, 2), V(-.45, .2, 2)]); o.add('dark', f, np.array([(0, 1, 2), (0, 2, 3), (4, 7, 8), (4, 8, 11), (5, 9, 6), (5, 10, 9)]), np.zeros((12, 2)), 'pelvis')
    return o

if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); o = taxi(Source(ARA, MPFB)); o.write(f'{OUT}/taxi.glb', True)
