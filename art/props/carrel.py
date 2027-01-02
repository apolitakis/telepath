"""Where somebody listens to what they once were: a desk between walls of felt, a jar in a cradle, a headset, and the chair of whoever is next. 1.3 x 1.55 x 1.35 m. Front (the side you sit on) at -z. See registry.md."""
import numpy as np
import stall as m_
from bank import jar
from carriage import words
from court import BEVEL, FAR, GLOW, NEAR, SCALE, Court
from kit import ball, bend, move, rot_x, rot_y, rot_z
from registry import BLUE, INK, PALE, plate

EYES = [((-1.6, 1.65, -2.3), (0, 0.80, 0), 48), ((0.20, 1.50, -1.0), (0, 0.92, 0.1), 50), ((-0.7, 1.35, -1.9), (0.02, 0.62, -0.6), 40)]


def wave(d, w, h):
    from type import write
    d.rectangle((0, 0, w, h), '#0a0e1c'); write(d, '再生中 Playing', w * 0.05, h * 0.05, int(h * 0.10), '#b8c0ff', weight=700); write(d, '1998年 夏 · 祖母の庭', w * 0.05, h * 0.20, int(h * 0.11), '#ffffff', weight=700); write(d, "Grandmother's garden", w * 0.05, h * 0.335, int(h * 0.085), '#a8acb8', weight=600)
    for k in range(70):
        q = k / 69; a = h * (0.02 + 0.12 * abs(np.sin(k * 0.61)) * abs(np.sin(k * 0.17 + 0.4)) + 0.03 * ((k * 7) % 5) / 5)
        d.line((w * (0.05 + 0.9 * q), h * 0.64 - a, w * (0.05 + 0.9 * q), h * 0.64 + a), fill='#ffa040' if q < 0.62 else '#4a4e60', width=max(2, int(w * 0.006)))
    write(d, '9:12 / 15:00', w * 0.05, h * 0.83, int(h * 0.10), '#ffffff', weight=700); write(d, '延長不可 No extensions', w * 0.55, h * 0.855, int(h * 0.062), '#ff7a50', weight=700)


def fill(me, w):
    r = me.rng
    felt = 'cloth#3c4474'
    # three walls with rounded corners of wood, the desk, a shelf, feet
    for s in (-1, 1):
        w.box(felt, s * 0.615 - 0.020, 0.10, -0.34, s * 0.615 + 0.020, 1.36, 0.34, 0.006); w.box('wood#7a4c28', s * 0.615 - 0.026, 1.355, -0.345, s * 0.615 + 0.026, 1.380, 0.345, 0.005); w.box('wood#7a4c28', s * 0.615 - 0.026, 0.05, -0.358, s * 0.615 + 0.026, 1.380, -0.338, 0.005)
        for z in (-0.27, 0.27):
            w.box('black', s * 0.615 - 0.030, 0, z - 0.05, s * 0.615 + 0.030, 0.10, z + 0.05, 0.005)
    w.box(felt, -0.60, 0.10, 0.305, 0.60, 1.36, 0.345, 0.006); w.box('wood#7a4c28', -0.63, 1.355, 0.298, 0.63, 1.380, 0.352, 0.005)
    w.box('wood#9a6a3c', -0.595, 0.70, -0.30, 0.595, 0.732, 0.305, 0.006); w.box('wood#9a6a3c', -0.595, 1.10, 0.13, 0.595, 1.122, 0.305, 0.004); w.box('wood#7a4c28', -0.595, 0.58, 0.28, 0.595, 0.70, 0.302, 0.004)
    w.tube('lens#ffe0b0', [(-0.50, 1.094, 0.16), (0.50, 1.094, 0.16)], 0.006, 8); me.lamps.append(np.array([0, 1.05, 0.05])); me.lamps.append(np.array([0.3, 1.05, 0.05]))
    # the player: a cradle of brass and black, the jar lying in it, two arms that read, dials, a slot for a token
    with w.push(move(0.22, 0.732, 0.10)):
        w.box('dot#1c1e24', -0.21, 0, -0.13, 0.21, 0.085, 0.13, 0.012); w.box('brass', -0.212, 0.018, -0.1325, 0.212, 0.024, -0.1285, 0.001)
        for x in (-0.075, 0.075):
            w.extrude('brass', [(x - 0.008, 0.085), (x + 0.008, 0.085), (x + 0.008, 0.120), (x - 0.008, 0.120)], 0.02, 0.09, 0.002)
        with w.push(move(-0.10, 0.158, 0.055) @ rot_z(-90)):
            jar(w, 0.20, 0.044, '#ffb060')
        for x in (-0.03, 0.04):
            w.tube('bright', bend([(x, 0.085, 0.112), (x, 0.235, 0.112), (x, 0.235, 0.055), (x, 0.207, 0.055)], 0.03, 6), 0.0048, 10); ball(w, 'brass', 0.007, (x, 0.206, 0.055), 12)
        for k in range(3):
            with w.push(move(0.15 - 0.055 * k, 0.045, -0.131) @ rot_x(-90)):
                w.lathe('brass', [(0.018, 0), (0.018, 0.012), (0.015, 0.015), (0, 0.015)], 24, crease=35); w.box('black', -0.0012, 0.0148, -0.016, 0.0012, 0.0158, 0)
        w.box('bright', -0.165, 0.030, -0.1325, -0.075, 0.062, -0.1285, 0.002); w.box('black', -0.150, 0.044, -0.1335, -0.090, 0.050, -0.131); me.light(w, (-0.035, 0.045, -0.1315), '#ffa040', 0.005)
    # its screen leans on the back wall
    with w.push(move(-0.27, 0.90, 0.255) @ rot_x(-12)):
        w.box('dot#1c1e24', -0.19, -0.135, -0.010, 0.19, 0.135, 0.016, 0.006); me.sign(w, (0, 0, -0.0105), 0.36, 0.25, wave, face='-z', glow=0.85, rough=0.2, mat='plate#0a0e1c', thick=0.0008)
    # a headset laid down in a hurry, its cord; tissues, and the ones that were needed; a little clock of sand
    with w.push(move(-0.20, 0.737, -0.10) @ rot_y(28)):
        t = np.linspace(0, np.pi, 22)
        w.tube('rubber#1a1b20', [(0.082 * np.cos(q), 0.026 + 0.004 * np.sin(q), 0.105 * np.sin(q)) for q in t], 0.0075, 10); w.tube('brass', [(0.088 * np.cos(q), 0.030, 0.112 * np.sin(q)) for q in t[3:-3]], 0.0026, 8)
        for s in (-1, 1):
            with w.push(move(s * 0.084, 0.034, -0.012) @ rot_z(s * 62)):
                w.lathe('rubber#26282e', m_.soft([(0, -0.016), (0.030, -0.018), (0.040, -0.008), (0.038, 0.006), (0.030, 0.016), (0, 0.018)], 2), 30); w.lathe('brass', m_.soft([(0.024, 0.016), (0.020, 0.021), (0, 0.022)], 1), 26)
    t = np.linspace(0, 1, 60)
    w.tube('black', [(-0.27 + 0.36 * q, 0.7365, -0.12 + 0.05 * np.sin(q * 11) + 0.10 * q) for q in t], 0.0028, 6)
    with w.push(move(0.46, 0.732, -0.16) @ rot_y(-12)):
        w.box('paper#c8b8e0', -0.060, 0, -0.115, 0.060, 0.075, 0.115, 0.004); w.box('black', -0.016, 0.0745, -0.060, 0.016, 0.0757, 0.060)
        for k in range(3):
            w.extrude('paper#f6f4f0', [(-0.030 + 0.010 * k, 0.070), (0.026, 0.070), (0.040 - 0.014 * k, 0.118 + 0.012 * k), (0.004, 0.100), (-0.036, 0.124)], -0.010 + 0.008 * k, -0.0085 + 0.008 * k, 0)
        plate(me, w, (0, 0.038, -0.1152), 0.10, 0.050, [('涙用', 0.10, 0.50, '#ffffff', 800), ('For tears', 0.66, 0.26, '#ffffff', 700)], '#5a4a9a')
    for k, (x, z) in enumerate(((0.30, -0.19), (0.05, -0.20), (0.36, -0.10), (0.12, -0.24))):
        with w.push(move(x, 0.747, z) @ rot_y(47 * k) @ rot_z(20 * k)):
            ball(w, 'paper#f4f2ee', 0.019, (0, 0, 0), 7, (1.2, 0.85, 1.0)); ball(w, 'paper#f4f2ee', 0.013, (0.012, 0.006, 0.006), 6, (1.1, 1.0, 0.8))
    with w.push(move(0.50, 1.122, 0.22)):
        for y in (0, 0.105):
            w.lathe('wood#7a4c28', m_.soft([(0, y), (0.028, y), (0.030, y + 0.005), (0.028, y + 0.010), (0, y + 0.010)], 1), 24)
        w.lathe('glaze#e8d0a0', m_.soft([(0.022, 0.011), (0.021, 0.034), (0.004, 0.056), (0.021, 0.080), (0.022, 0.104)], 2), 24)
        for k in range(3):
            w.tube('wood#7a4c28', [(0.027 * np.cos(k * 2.09), 0.008, 0.027 * np.sin(k * 2.09)), (0.027 * np.cos(k * 2.09), 0.107, 0.027 * np.sin(k * 2.09))], 0.0024, 7)
    # what the walls say, and what people wrote on them
    plate(me, w, (0, 1.235, 0.3045), 0.66, 0.16, [('お一人十五分まで · お静かに', 0.12, 0.38, INK, 800), ('15 minutes each. Please cry quietly.', 0.60, 0.26, INK, 700)], '#e8dcc0')
    for k, (x, y, tilt, rows, tone) in enumerate(((-0.45, 1.20, 6, [('また来ます', 0.2, 0.28, INK, 700), ('See you', 0.56, 0.22, INK, 600)], '#f0d848'), (0.47, 1.21, -5, [('ここで泣いた', 0.2, 0.24, INK, 700), ('I cried here', 0.52, 0.20, INK, 600), ('正正', 0.74, 0.18, '#a81a14', 700)], '#f0b8c8'))):
        with w.push(move(x, y, 0.304 - 0.0005) @ rot_z(tilt)):
            me.sign(w, (0, 0, 0), 0.076, 0.076, words(tone, rows), face='-z', rough=0.8, mat='plate' + tone, thick=0.0005)
    me.sign(w, (0, 0.86, 0.3455), 0.62, 0.62, words('#3c4474', [('閲覧席', 0.16, 0.24, '#ffffff', 800), ('Listening desk', 0.46, 0.10, '#ffffff', 700), ('12', 0.60, 0.28, '#ffc060', 800)]), face='+z', rough=0.8, mat='plate#3c4474', thick=0.0006)
    # the chair, pushed back; a coat over it; a bag on the floor
    with w.push(move(0.02, 0, -0.52) @ rot_y(180 + 16)):
        for s in (-1, 1):
            w.tube('bright', bend([(s * 0.19, 0.008, -0.20), (s * 0.19, 0.44, -0.17), (s * 0.19, 0.44, 0.17), (s * 0.19, 0.008, 0.20)], 0.05, 6), 0.011, 12); w.tube('bright', bend([(s * 0.19, 0.44, 0.10), (s * 0.19, 0.50, 0.19), (s * 0.19, 0.86, 0.25)], 0.04, 6), 0.010, 12)
        w.box('wood#b07a44', -0.205, 0.445, -0.20, 0.205, 0.462, 0.185, 0.007)
        with w.push(move(0, 0.77, 0.222) @ rot_x(9)):
            w.box('wood#b07a44', -0.21, -0.10, -0.008, 0.21, 0.10, 0.008, 0.006)
            # the lining's seam lies on the edge of the wood, the hem hangs behind it in folds
            line = np.array(m_.soft([(-0.16, -0.030), (-0.02, -0.026), (0.085, -0.024), (0.116, -0.012), (0.120, 0.006), (0.108, 0.022), (0.04, 0.032), (-0.12, 0.040), (-0.30, 0.052), (-0.44, 0.060)], 3))
            far = np.r_[0, np.cumsum(np.hypot(*np.diff(line, axis=0).T))]
            def coat(p, s, t):
                d = t * far[-1]; y, z = np.interp(d, far, line[:, 0]), np.interp(d, far, line[:, 1]); low = np.clip((d - 0.33) / 0.45, 0, 1); x = (s - 0.5) * 2
                wide = 0.205 + 0.055 * np.exp(-((d - 0.36) / 0.10) ** 2) - 0.02 * low
                fold = np.sin(x * 8.5 + 1.2 * np.sin(d * 7)) * 0.5 + np.sin(x * 15 + 2) * 0.22
                return np.stack([x * wide + 0.008 * np.sin(d * 16), y - 0.030 * low * np.abs(x) ** 1.5 - 0.012 * low * fold, z + low * (0.016 + 0.024 * fold) + 0.004 * fold * (d > 0.30) + 0.0015 * np.sin(x * 21 + d * 33)], 1)
            w.grid('cloth#5a463c', (0, 0, 1), (1, 0, 1), (0, 0, 0), 46, 60, bend=coat); w.twin('cloth#5a463c', 0.005)
            for s in (-1, 1):
                arm = bend([(s * 0.222, 0.050, 0.030), (s * 0.245, -0.05, 0.046), (s * 0.238, -0.20, 0.060), (s * 0.226, -0.36, 0.050 + 0.02 * s), (s * 0.222, -0.43, 0.052 + 0.02 * s)], 0.07, 4)
                w.tube('cloth#564238', arm, 0.050, 16, taper=[1 - 0.32 * k / (len(arm) - 1) + 0.07 * np.sin(k * 2.3) for k in range(len(arm))])
            w.box('felt#3c4474', -0.05, 0.088, 0.0305, 0.05, 0.104, 0.0325, 0.001)


D = Court(fill, 751)
build, age = D.build, D.age
