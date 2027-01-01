"""Things that were put there later: machines, bottles, crates, dishes, signs that somebody bolted on. All of them props with their own bakes."""
from kit import move, rot_x, rot_y
from world import World

WEST, EAST = rot_y(90), rot_y(-90)


def build(w: World):
    ground = 0.152
    # drinks machines: one across the road past the lobby, one beside the noodle bar's back door
    for x, z, turn in ((8.98, -14.4, EAST), (-8.98, -15.3, WEST)):
        with w.push(move(x, ground, z) @ turn):
            w.prop('vending')
            w.quad('-pane', (-0.43, 0.95, 0.722), (0.43, 0.95, 0.722), (0.43, 1.70, 0.722), (-0.43, 1.70, 0.722))
            w.lamp(0, 1.32, 0.76, 0.8, 0.7, (0.82, 0.94, 1.0), 26, pitch=8)
    w.prop('gas', move(-8.995, ground, -13.05) @ WEST)
    w.prop('hood', move(-9, 3.42, -11.95) @ WEST)
    for x, y, z, turn in ((-8.62, 0, -2.62, 88), (-8.62, 0.315, -2.62, 93), (-8.60, 0.63, -2.63, 84), (-8.55, 0, -13.85, 95), (-8.55, 0.315, -13.85, 90), (-8.1, 0, -13.75, 20)):
        w.prop('crate', move(x, ground + y, z) @ rot_y(turn))
    for x, z, turn in ((-8.98, -3.75, 90), (-8.98, -14.75, 90), (8.98, -13.2, -90)):
        w.prop('bags', move(x, ground, z) @ rot_y(turn))
    # scooters, nose to the road, none quite straight
    for x, z, turn in ((-6.05, 1.55, 84), (-6.0, 0.72, 92), (-5.92, -0.14, 87), (-6.1, -12.3, 100), (-6.0, -13.2, 88)):
        w.prop('scooter', move(x, ground, z) @ rot_y(turn))
    # the one yellow thing in the street, waiting at the curb with its light on
    with w.push(move(3.72, 0.0, -9.6) @ rot_y(-2)):
        w.prop('taxi')
        for s in (0, 180):
            w.lamp(0, 1.56, -0.12 + (0.075 if s == 0 else -0.075), 0.3, 0.1, (1, 0.84, 0.58), 3, yaw=s)
    for z in (2.4, 0.2, -2.0, -4.2, -6.4, -8.6, -10.8):
        w.prop('bollard', move(4.95, ground, z) @ rot_y(z * 50))
    for z in (-3.6, -5.8, -8.0, -10.2):
        w.prop('bollard', move(-4.95, ground, z) @ rot_y(z * 70))
    # boxes of light over the shops
    for x, y, z, turn, c, p in ((-9, 5.15, 4.4, WEST, (1, 0.93, 0.8), 40), (-9, 4.9, -17.6, WEST, (1, 0.93, 0.8), 40), (-9, 5.6, -20.6, WEST, (1, 0.93, 0.8), 40)):
        with w.push(move(x, y, z) @ turn):
            w.prop('lightbox')
            for s in (-1, 1):
                w.lamp(s * 0.10, 0, 0.44, 0.6, 0.86, c, p * 0.5, yaw=90 * s)
    for y in (6.55, 10.6):
        w.prop('transformer', move(-9, y, -13.88) @ WEST)
    w.prop('transformer', move(-9, 13.6, -19.88) @ WEST)
    for x, y, z, tilt in ((-9.0, 8.6, 3.35, 0), (-9.0, 11.7, -4.2, 0), (-9.0, 14.7, -9.6, 0), (-9.0, 17.6, 1.2, 0)):
        w.prop('dish', move(x, y, z) @ WEST)
    # the old house is being mended at its far end: bamboo, tied, standing on arms over the shops
    for k, z in enumerate((-22.4, -24.8, -27.2)):
        for f in range(6):
            w.prop('scaffold', move(-7.98, 4.45 + 2.4 * f, z) @ WEST)
        for dz in (-0.8, 0.0, 0.8):
            w.beam('-steel', (-9.0, 4.40, z + dz), (-7.15, 4.40, z + dz), 0.06, 0.06)
            w.beam('-steel', (-9.0, 3.55, z + dz), (-7.35, 4.36, z + dz), 0.05, 0.05)
    # a work lamp somebody left on, under the lowest planks
    w.box('-glow#ffe9c8*9', -7.62, 4.22, -24.35, -7.42, 4.30, -23.95)
    w.lamp(-7.52, 4.20, -24.15, 0.2, 0.4, (1, 0.86, 0.66), 60, pitch=90)
    for x, y, z, turn in ((-9.0, 3.55, 3.6, WEST), (9.0, 4.3, -5.6, EAST), (9.0, 4.3, -16.2, EAST)):
        w.prop('cctv', move(x, y, z) @ turn)
    # the wall at arm's length
    w.prop('cables', move(-9, 2.86, 1.62) @ WEST)
    for z in (-14.6, -17.6, -20.6):
        w.prop('cables', move(-9, 3.72, z) @ WEST)
