"""A ticket machine with a slanted screen. 850 x 1900 x 600 mm. Back against a wall at z = 0. See ticket.md."""
import numpy as np
from kit import circle, move, rot_x, rot_y, rot_z, rounded

EYES = [((0.7, 1.6, 2.2), (0, 1.0, 0.4), 42), ((0.1, 1.55, 1.25), (0.02, 1.15, 0.5), 46)]
BEVEL = 0.002
GLOW = 1.6
FAR = 0.3
SCALE = {'case': 0.6, 'panel': 0.9, 'screen': 2.2, 'brushed': 1.1, 'gloss': 1.5, 'label': 1.6, 'header': 1.5, 'steel': 0.8, 'black': 0.3, 'key': 2.0, 'rubber': 0.4}
W = 0.425
TILT = -24                      # the working face leans back


def deck(y, out=0.0):
    """A point on the slanted face: how far up it, in meters from its lower edge."""
    t = np.radians(-TILT)
    return 0.98 + y * np.cos(t) + out * np.sin(t), 0.565 - y * np.sin(t) + out * np.cos(t)


def slab(w, mat, outline, d):
    w.extrude(mat, outline, 0, d, 0.002)


def build(w):
    # a steel cabinet, seen from the side like a desk with a back
    side = np.array([(0.0, 0.0), (0.50, 0.0), (0.50, 0.10), (0.57, 0.14), (0.57, 0.93), (0.565, 0.98), (deck(0.56)[1], deck(0.56)[0]), (0.33, 1.56), (0.33, 1.88), (0.30, 1.90), (0.0, 1.90)])
    with w.push(rot_y(-90)):
        w.extrude('case#c9ccc9', side, -W, W, 0.006)
    w.box('black', -W + 0.02, 0.0, 0.02, W - 0.02, 0.09, 0.515)
    # the face: a plate with a big screen, and everything around it
    y0, z0 = deck(0.0)
    with w.push(move(0, y0, z0) @ rot_x(TILT)):
        w.extrude('panel#3a4046', rounded(0.79, 0.53, 0.014, 5, 0, 0.275), 0, 0.005, 0.0)
        w.extrude('black', rounded(0.50, 0.395, 0.012, 5, -0.125, 0.315), 0.005, 0.016, 0.0)
        w.box('screen', -0.355, 0.132, 0.016, 0.105, 0.498, 0.0172, 0.0)
        # amounts for children, groups, help: real keys, because fingers trust them more
        for k in range(4):
            w.extrude('key#e8e4d4', rounded(0.085, 0.052, 0.006, 4, -0.318 + k * 0.105, 0.070), 0.005, 0.014, 0.0)
        w.extrude('key#c8281c', rounded(0.070, 0.070, 0.035, 10, 0.300, 0.070), 0.005, 0.017, 0.0)
        # coins by the handful, notes, cards
        w.extrude('brushed', rounded(0.170, 0.110, 0.008, 4, 0.255, 0.445), 0.005, 0.011, 0.0)
        with w.push(move(0.215, 0.445, 0.011)):
            w.extrude('steel', circle(0.027, 30), 0, 0.005)
            w.extrude('black', rounded(0.010, 0.034, 0.004, 4), 0.005, 0.0055)
        w.extrude('steel', circle(0.010, 20, 0.292, 0.445), 0.011, 0.021)
        w.box('steel', 0.268, 0.440, 0.021, 0.300, 0.450, 0.028, 0.002)
        w.extrude('gloss', rounded(0.170, 0.075, 0.010, 4, 0.255, 0.335), 0.005, 0.020, 0.0)
        w.box('black', 0.190, 0.332, 0.020, 0.320, 0.336, 0.0204)
        w.extrude('gloss', rounded(0.170, 0.125, 0.012, 5, 0.255, 0.205), 0.005, 0.012, 0.0)
    # below: a tray for tickets and change, with lips worn bright
    w.box('brushed', -0.33, 0.74, 0.568, 0.33, 0.925, 0.576, 0.002)
    w.box('black', -0.30, 0.765, 0.5745, 0.30, 0.900, 0.5765)
    w.box('steel', -0.30, 0.765, 0.57, 0.30, 0.785, 0.612, 0.004)
    for x in (-0.302, 0.0, 0.302):
        w.box('steel', x - 0.006, 0.765, 0.57, x + 0.006, 0.845, 0.608, 0.002)
    with w.push(move(-0.15, 0.79, 0.592) @ rot_x(-70) @ rot_z(12)):
        w.box('label#f0d8b0', -0.0285, 0, 0, 0.0285, 0.030, 0.0006)
    for k in range(9):
        w.box('black', -0.30, 0.20 + k * 0.022, 0.5695, 0.30, 0.209 + k * 0.022, 0.5706)
    w.box('case#b9bdba', -0.40, 0.155, 0.568, 0.40, 0.72, 0.5745, 0.002)
    with w.push(move(0.34, 0.60, 0.5745)):
        w.extrude('steel', circle(0.013, 24), 0, 0.005)
        w.box('black', -0.0009, -0.005, 0.005, 0.0009, 0.005, 0.0052)
    # above: a header lit from inside, a lens that watches, a speaker
    w.box('header', -0.405, 1.645, 0.329, 0.405, 1.865, 0.3335, 0.001)
    w.box('gloss', -0.055, 1.575, 0.329, 0.055, 1.622, 0.336, 0.002)
    w.extrude('black', circle(0.010, 20, 0, 1.599), 0.336, 0.338)
    for x in (-0.26, 0.26):
        for a in range(7):
            for b in range(3):
                w.extrude('black', circle(0.0035, 8, x - 0.045 + a * 0.015, 1.585 + b * 0.014), 0.329, 0.3306, 0.0)
    w.tube('rubber#151517', [(W - 0.02, 0.05, 0.03), (W + 0.02, 0.02, 0.03), (W + 0.06, 0.006, 0.006)], 0.006, 8)


def age(s):
    import wear as a
    from wear import step
    from type import write
    a.basics(s)
    y, x, z = s.P[:, 1], s.P[:, 0], s.P[:, 2]
    tint = a.tints(s)
    p = s.of('case')
    a.enamel(s, p, 2, 0.36)
    a.plastic(s, s.of('panel') + s.of('key'), 3, 0.38)
    s.lay(s.of('gloss') + s.of('screen'), '#08090b', 0.10)
    s.lay(s.of('header'), '#f4f4ee', 0.16)
    s.lay(s.of('label'), tint, 0.7)
    glow = np.zeros((len(s.P), 3), np.float32)
    t = np.radians(-TILT)
    up = (0, np.cos(t), -np.sin(t))
    def on(xx, yy, out):
        q = deck(yy, out)
        return xx, q[0], q[1]
    def lit(pic, at_, wide, much, up_=(0, 1, 0), depth=0.004):
        s.glow = None
        s.stamp(pic, at_, (1, 0, 0), up_, wide, depth=depth, rough=0.10, glow=1.0)
        if s.glow is not None:
            glow[:] = np.maximum(glow, s.glow * much)
    def head(d, w, h):
        d.rectangle((0, 0, w, h), '#0c6a5a')
        d.rectangle((0, h - 60, w, h), '#f4f4ee')
        d.rounded_rectangle((40, 40, 420, 420), 40, '#f4f4ee')
        d.polygon([(110, 150), (350, 110), (350, 300), (110, 340)], '#0c6a5a')
        d.line((165, 142, 165, 332), '#f4f4ee', 10)
        write(d, 'きっぷ', 480, 30, 210, '#f4f4ee', 'dela-gothic-one', 400)
        write(d, 'Tickets', 490, 280, 130, '#f4f4ee', 'bebas-neue', 400)
        write(d, '乗車券・回数券・片道だけの思い出', 830, 296, 62, '#bfe6dc', weight=700)
    lit(a.label(1840, 500, head), (0, 1.755, 0.3335), 0.81, 0.60)
    def screen(d, w, h):
        d.rectangle((0, 0, w, h), '#0a1f38')
        d.rectangle((0, 0, w, 92), '#12508c')
        write(d, '行き先をえらんでください', 30, 16, 52, '#eaf4ff', weight=700)
        write(d, '00:47', w - 110, 14, 56, '#ffe48a', 'bebas-neue', 400, middle=True)
        fares = (('150', '東港 五'), ('180', '記憶銀行'), ('210', '夜市'), ('240', '新月中央'), ('290', '海底広場'), ('340', '塔の下'), ('410', '昨日'), ('480', '港の外'), ('----', 'まだない駅'))
        for k, (f, n) in enumerate(fares):
            x0, y0 = 30 + (k % 3) * 312, 118 + (k // 3) * 176
            c = '#1c6fc0' if k not in (6, 8) else '#c3481c' if k == 6 else '#33445a'
            d.rounded_rectangle((x0, y0, x0 + 296, y0 + 160), 14, c)
            write(d, f, x0 + 148, y0 + 4, 92, '#ffffff', 'bebas-neue', 400, middle=True)
            write(d, n, x0 + 148, y0 + 106, 40, '#dcecff', weight=700, middle=True)
        d.rounded_rectangle((30, h - 96, 340, h - 22), 12, None, '#7fb6ea', 4)
        write(d, 'もどる', 185, h - 84, 44, '#bfe0ff', weight=700, middle=True)
        write(d, '大人 1  こども 0', w - 250, h - 82, 42, '#ffe48a', weight=700, middle=True)
    lit(a.label(980, 780, screen), on(-0.125, 0.315, 0.0172), 0.46, 0.55, up)
    def touch(d, w, h):
        d.rounded_rectangle((20, 20, w - 21, h - 21), 40, None, '#39d0ff', 10)
        write(d, 'IC', w / 2, 46, 180, '#39d0ff', 'bebas-neue', 400, middle=True)
        write(d, 'タッチ', w / 2, 250, 84, '#dff6ff', weight=800, middle=True)
    lit(a.label(560, 410, touch), on(0.255, 0.205, 0.012), 0.165, 0.5, up)
    lit(a.label(350, 60, lambda d, w, h: [d.polygon([(40 + k * 110, 8), (90 + k * 110, 8), (65 + k * 110, 50)], '#39ff7a') for k in range(3)]), on(0.255, 0.359, 0.020), 0.08, 0.9, up)
    for k, (big, small) in enumerate((('小児', 'CHILD'), ('二人', '2'), ('往復', 'RETURN'), ('取消', 'CANCEL'))):
        s.stamp(a.label(340, 200, lambda d, w, h: (write(d, big, w / 2, 14, 92, '#22262a', weight=800, middle=True), write(d, small, w / 2, 126, 56, '#22262a', 'bebas-neue', 400, middle=True))), on(-0.318 + k * 0.105, 0.070, 0.014), (1, 0, 0), up, 0.080, depth=0.003, rough=0.4)
    s.stamp(a.label(300, 300, lambda d, w, h: (write(d, '係員', w / 2, 60, 84, '#ffffff', weight=800, middle=True), write(d, 'HELP', w / 2, 160, 84, '#ffffff', 'bebas-neue', 400, middle=True))), on(0.300, 0.070, 0.017), (1, 0, 0), up, 0.068, depth=0.003, rough=0.3)
    for text, xx, yy, wide in (('硬貨  10・50・100・500', 0.255, 0.404, 0.15), ('紙幣', 0.255, 0.283, 0.045)):
        s.stamp(a.label(90 * len(text), 100, lambda d, w, h: write(d, text, w / 2, 8, 70, '#e8e8e2', weight=700, middle=True)), on(xx, yy, 0.005), (1, 0, 0), up, wide, depth=0.008, rough=0.4, wear=s.of('panel') + s.of('brushed') * 0)
    s.stamp(a.label(1500, 88, lambda d, w, h: write(d, 'きっぷ・おつり   TICKETS & CHANGE', w / 2, 8, 60, '#d9d9d4', weight=800, middle=True)), (0, 0.9125, 0.576), (1, 0, 0), (0, 1, 0), 0.42, depth=0.003, rough=0.4)
    s.stamp(a.label(570, 300, lambda d, w, h: (d.rectangle((0, 0, w, h), '#f0d8b0'), write(d, '東港七 → 150円区間', w / 2, 30, 52, '#3a2a1a', weight=700, middle=True), write(d, '当日限り', w / 2, 120, 70, '#3a2a1a', weight=800, middle=True), write(d, '-1.-1', w / 2, 215, 56, '#3a2a1a', 'bebas-neue', 400, middle=True))), (-0.15 - 0.003, 0.80, 0.583), (0.978, 0.1, -0.18), (-0.2, 0.34, -0.92), 0.056, depth=0.02, rough=0.6, wear=s.of('label'))
    def note(d, w, h):
        d.rectangle((0, 0, w, h), '#f4f1e2')
        write(d, '「昨日」行きは', w / 2, 30, 74, '#1a1a1c', weight=800, middle=True)
        write(d, '片道のみの販売です', w / 2, 130, 66, '#c3161c', weight=800, middle=True)
        write(d, '新月地下鉄', w / 2, 240, 44, '#1a1a1c', weight=700, middle=True)
    s.stamp(a.label(700, 320, note), (-0.20, 0.60, 0.5745), (0.999, 0.03, 0), (-0.03, 0.999, 0), 0.20, depth=0.004, rough=0.7)
    torn = step(0.28, 0.40, s.noise(0.012, 117))
    for text, g, ink, f, at_, wide, sx in (('NO SIGNAL', '#141414', '#e8d23a', 'anton', (0.20, 0.64, 0.5745), 0.09, 0), ('モグラ通信', '#7a1f5c', '#f2f2ea', 'reggae-one', (0.26, 0.47, 0.5745), 0.11, 0), ('ずっと乗ってる', '#e9e6da', '#3a1a5a', 'mochiy-pop-one', (W, 1.25, 0.25), 0.16, 1)):
        s.stamp(a.label(560, 160, lambda d, w, h: write(d, text, w / 2, 30, 74, ink, f, 400, middle=True), g, 12), at_, (1, 0, 0) if not sx else (0, 0, -1), (0, 1, 0), wide, rough=0.5, wear=torn, depth=0.004)
    hole = a.chips(s, p, seed=611, much=0.5, size=0.012, thick=0.0002)
    a.scratches(s, p + s.of('panel'), 160, seed=612, long=0.06)
    a.scratches(s, s.of('steel') + s.of('brushed'), 260, seed=613, long=0.03)
    rot = step(0.62, 0.72, 0.5 * step(0.35, 0.0, y) + 0.6 * s.noise(0.03, 614)) * p * (y < 0.4)
    a.rust(s, rot, 615)
    clean = np.clip(s.of('header') + s.of('screen') + s.of('gloss'), 0, 1)[:, None]
    was = s.color.copy(), s.rough.copy()
    a.bleed(s, hole + rot, 0.10, 0.4)
    a.grime(s, 0.75)
    for xx, yy, r in ((-0.12, 0.30, 0.13), (0.25, 0.20, 0.06), (0.23, 0.44, 0.05)):
        s.rough += s.near(on(xx, yy, 0.016), r) * 0.30 * s.noise(0.008, 619)
    s.lay(step(0.35, 0.02, y) * s.noise(0.012, 618) * 0.7, (0.03, 0.027, 0.024), 0.85)
    a.dust(s, 0.6)
    s.color = s.color * (1 - 0.85 * clean) + was[0] * 0.85 * clean
    s.rough = s.rough * (1 - 0.5 * clean[:, 0]) + was[1] * 0.5 * clean[:, 0]
    s.glow = glow
