"""What a station has on its platform. Written with the train's words. See art/props/platform.md."""
import numpy as np
from carriage import CREAM, ORANGE, STOPS, Car, words
from kit import bend, circle, move, rot_x, rot_y, rot_z

BLUE = '#1d4f6a'


def next_trains(d, w, h):
    from type import write
    d.rectangle((0, 0, w, h), '#060504')
    write(d, '次の電車 Next trains', w * 0.015, h * 0.03, int(h * 0.17), '#ffd9a0', weight=600)
    rows = (('昨日', 'Yesterday', '停車中 Waiting', '#ffa838'), ('港', 'Harbor', '未定 Nobody knows', '#ff6a30'), ('明日', 'Tomorrow', '遅れ Delayed', '#ff6a30'))
    for k, (a, b, c, tone) in enumerate(rows):
        y = h * (0.26 + k * 0.245)
        write(d, a, w * 0.015, y, int(h * 0.20), tone, weight=700); write(d, b, w * 0.20, y + h * 0.035, int(h * 0.145), tone, weight=700); write(d, c, w * 0.56, y + h * 0.035, int(h * 0.145), '#ffd9a0', weight=600)
    for y in range(0, int(h), 5):
        d.line((0, y, w, y), '#060504', 1)
    for x in range(0, int(w), 5):
        d.line((x, 0, x, h), '#060504', 1)


def dial(hour, minute):
    def draw(d, w, h):
        from type import write
        d.ellipse((0, 0, w, h), '#ece8dc')
        for k in range(60):
            q = k * np.pi / 30
            r0 = 0.40 if k % 5 == 0 else 0.44
            d.line((w * (0.5 + r0 * np.sin(q)), h * (0.5 - r0 * np.cos(q)), w * (0.5 + 0.475 * np.sin(q)), h * (0.5 - 0.475 * np.cos(q))), '#16171a', 9 if k % 5 == 0 else 3)
        for q, r, t in ((((hour % 12) + minute / 60) * np.pi / 6, 0.25, 20), (minute * np.pi / 30, 0.38, 13)):
            d.line((w * (0.5 - 0.07 * np.sin(q)), h * (0.5 + 0.07 * np.cos(q)), w * (0.5 + r * np.sin(q)), h * (0.5 - r * np.cos(q))), '#16171a', t)
        d.ellipse((w * 0.47, h * 0.47, w * 0.53, h * 0.53), '#a81a14')
        write(d, '環状線', w / 2, h * 0.64, int(h * 0.075), '#4a4c52', weight=600, middle=True)
    return draw


def station(d, w, h):
    """The name of the place, and what comes before and after."""
    from type import write
    d.rectangle((0, 0, w, h), '#ece8dc'); d.rectangle((0, h * 0.66, w, h * 0.80), ORANGE)
    write(d, '交差点', w / 2, h * 0.05, int(h * 0.36), '#16171a', weight=800, middle=True); write(d, 'The Crossing', w / 2, h * 0.435, int(h * 0.15), '#16171a', weight=700, middle=True)
    d.rectangle((w * 0.46, h * 0.655, w * 0.54, h * 0.805), '#ece8dc'); d.rectangle((w * 0.472, h * 0.675, w * 0.528, h * 0.785), '#a81a14')
    write(d, '記憶登記所 Registry', w * 0.03, h * 0.83, int(h * 0.125), '#16171a', weight=600)
    write(d, '市場 Market', w * 0.775, h * 0.83, int(h * 0.125), '#16171a', weight=600)


def tall_name(d, w, h):
    from type import write
    d.rectangle((0, 0, w, h), BLUE)
    for k, t in enumerate('交差点'):
        write(d, t, w / 2, h * (0.03 + k * 0.235), int(w * 0.66), '#ffffff', weight=800, middle=True)
    write(d, 'The', w / 2, h * 0.765, int(w * 0.24), '#ffffff', weight=700, middle=True); write(d, 'Crossing', w / 2, h * 0.86, int(w * 0.20), '#ffffff', weight=700, middle=True)


def cover(k):
    """A magazine nobody prints any more."""
    titles = (('夜', 'Night', '#14203a', '#e8d8a0'), ('機械と私', 'Machine & I', '#8a2a1c', '#f0e6d0'), ('記憶', 'Memoria', '#d8d2c0', '#1c2a5a'), ('釣り', 'Angler', '#1c5a5a', '#f0f0e0'), ('間取り', 'Small Rooms', '#c89a3a', '#16171a'), ('猫', 'Cats', '#e8e2d0', '#a81a14'), ('雨具', 'Rainwear', '#3a4650', '#c8d8e0'), ('推理', 'Whodunit', '#101012', '#d01c14'))
    jp, en, ground, ink = titles[k % 8]
    def draw(d, w, h):
        from type import write
        d.rectangle((0, 0, w, h), ground)
        size = int(min(h * 0.24, w * 0.86 / len(jp)))
        write(d, jp, w * 0.06, h * 0.03, size, ink, weight=800); write(d, en, w * 0.07, h * 0.285, int(h * 0.085), ink, weight=700)
        rng = np.random.default_rng(k)
        if k % 8 in (0, 6):
            d.ellipse((w * 0.50, h * 0.42, w * 0.88, h * 0.42 + w * 0.38), ink)
            for q in range(9):
                x = rng.uniform(0, w); d.line((x, h * 0.45, x - w * 0.10, h * 0.95), ink, 3)
        elif k % 8 in (1, 7):
            d.ellipse((w * 0.25, h * 0.42, w * 0.75, h * 0.42 + w * 0.50), ink); d.rectangle((w * 0.18, h * 0.80, w * 0.82, h), ink); d.ellipse((w * 0.38, h * 0.55, w * 0.46, h * 0.60), ground); d.ellipse((w * 0.54, h * 0.55, w * 0.62, h * 0.60), ground)
        elif k % 8 == 5:
            d.ellipse((w * 0.2, h * 0.52, w * 0.8, h * 0.95), '#2a2420'); d.polygon([(w * 0.24, h * 0.62), (w * 0.28, h * 0.42), (w * 0.46, h * 0.55)], '#2a2420'); d.polygon([(w * 0.76, h * 0.62), (w * 0.72, h * 0.42), (w * 0.54, h * 0.55)], '#2a2420')
            for q in (0.37, 0.55):
                d.ellipse((w * q, h * 0.64, w * (q + 0.08), h * 0.71), '#d8c040')
        else:
            for q in range(5):
                x0, y0 = rng.uniform(0.08, 0.5) * w, rng.uniform(0.42, 0.75) * h
                d.rectangle((x0, y0, x0 + rng.uniform(0.2, 0.4) * w, y0 + rng.uniform(0.08, 0.2) * h), outline=ink, width=5)
        write(d, '¥480', w * 0.70, h * 0.93, int(h * 0.045), ink, weight=600)
    return draw


class Counter(Car):
    """One of the kiosk's four pieces: 1.80 m wide, 0.90 deep, the top at 1.05. People stand at -z, whoever sells at +z."""
    def body(self, w):
        w.box('black', -0.89, 0, -0.38, 0.89, 0.08, 0.42)
        w.box('skirt', -0.90, 0.08, -0.34, 0.90, 1.00, 0.45, 0.004)
        w.box('bright', -0.90, 1.00, -0.45, 0.90, 1.05, 0.45, 0.006)
        w.box('bright', -0.90, 0.08, -0.45, 0.90, 0.11, -0.33, 0.003)
        for s in (-1, 1):
            w.box('skirt', min(s * 0.90, s * 0.885), 0.08, -0.45, max(s * 0.90, s * 0.885), 1.0, -0.33, 0.003)

    def magazines(self, w, x0, x1, rows=3, seed=0):
        """Leaning in racks over each other, every one a little out of line."""
        n = int((x1 - x0) / 0.222)
        k = seed
        for r in range(rows):
            y = 0.135 + r * 0.285
            z = -0.425 + r * 0.014
            w.box('bright', x0, y - 0.012, z - 0.012, x1, y, z + 0.060, 0.002)
            w.tube('pipe', [(x0, y + 0.065, z - 0.014), (x1, y + 0.065, z - 0.014)], 0.003, 8)
            for i in range(n):
                x = x0 + (i + 0.5) * (x1 - x0) / n
                for q in range(int(self.rng.integers(2, 5))):
                    with w.push(move(x + float(self.rng.normal(0, 0.004)), y + 0.002, z + 0.004 + q * 0.007) @ rot_x(8) @ rot_z(float(self.rng.normal(0, 1.2)))):
                        if q == 0:
                            self.sign(w, (0, 0.139, 0), 0.202, 0.272, cover(k), face='-z', rough=0.22, thick=0.005); k += 1
                        else:
                            w.box('plate#b8b2a0', -0.101, 0.003, -0.005, 0.101, 0.275, 0.0, 0.0005)

    def packs(self, w, x0, x1, z0, z1, y, tall, tones, lean=0, a=0.05):
        """Small boxes in rows, some sold."""
        nx, nz = int((x1 - x0) / (a + 0.004)), max(1, int((z1 - z0) / 0.030))
        for i in range(nx):
            tone = tones[i % len(tones)]
            left = nz - int(self.rng.integers(0, max(1, nz // 2)))
            for j in range(left):
                with w.push(move(x0 + (i + 0.5) * (a + 0.004), y, z1 - 0.015 - j * 0.030) @ rot_x(lean) @ rot_y(float(self.rng.normal(0, 3)))):
                    w.box('dot' + tone, -a / 2, 0, -0.012, a / 2, tall, 0.012, 0.0015)
                    w.box('dot#e8e2d0', -a / 2 - 0.0002, tall * 0.55, -0.0123, a / 2 + 0.0002, tall * 0.78, 0.0123)
