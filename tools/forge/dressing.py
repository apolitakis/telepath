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
    for z in (2.4, 0.2, -2.0, -4.2, -6.4, -8.6, -10.8):
        w.prop('bollard', move(4.95, ground, z) @ rot_y(z * 50))
    for z in (-3.6, -5.8, -8.0, -10.2):
        w.prop('bollard', move(-4.95, ground, z) @ rot_y(z * 70))
    # boxes of light over the shops
    for x, y, z, turn, c, p in ((-9, 5.15, 4.4, WEST, (1, 0.93, 0.8), 40), (-9, 4.9, -17.6, WEST, (1, 0.93, 0.8), 40), (-9, 6.1, -23.5, WEST, (1, 0.93, 0.8), 40)):
        with w.push(move(x, y, z) @ turn):
            w.prop('lightbox')
            for s in (-1, 1):
                w.lamp(s * 0.10, 0, 0.44, 0.6, 0.86, c, p * 0.5, yaw=90 * s)
    for y in (6.55, 10.6):
        w.prop('transformer', move(-9, y, -13.88) @ WEST)
    w.prop('transformer', move(-9, 13.6, -19.88) @ WEST)
    for x, y, z, tilt in ((-9.0, 8.6, 3.35, 0), (-9.0, 11.7, -4.2, 0), (-9.0, 14.7, -9.6, 0), (-9.0, 17.6, 1.2, 0)):
        w.prop('dish', move(x, y, z) @ WEST)
    # the wall at arm's length
    w.prop('cables', move(-9, 2.86, 1.62) @ WEST)
    for z in (-14.6, -17.6, -20.6):
        w.prop('cables', move(-9, 3.72, z) @ WEST)
