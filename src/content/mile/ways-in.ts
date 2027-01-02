/**
 * The ways into the landmark towers: glass doors in the holes their fronts have, and elevators to every floor one can stand on. Meters from the
 * middle of the lot. No tower is baked again for these, since src/render/entrances.ts builds them when the game starts.
 */
import type { Entrance, Front, Lift } from '../entrances.ts';
import type { Lot } from './lots.ts';

interface Ways { metal: number; light: number; doors: Entrance[]; lifts: Lift[]; /** Its walls lean over its elevators, so nothing may stand before those. */ free?: boolean }
type Row = readonly [x: number, y: number, z: number, turn: number, extra?: Partial<Front>];
type Hole = readonly [x0: number, z0: number, x1: number, z1: number, high: number, extra?: Partial<Entrance>];

/** Doors stand in a hole from left to right, as seen from outside. Elevators are a list of floors, from the street up. */
function ways(lot: Lot['id'], metal: number, light: number, holes: readonly Hole[], lifts: readonly (readonly (readonly [name: string, ...Row[]])[])[] = [], more: Pick<Ways, 'free'> = {}): Ways {
  return {
    metal, light, ...more,
    doors: holes.map(([x0, z0, x1, z1, high, extra], i) => ({
      id: `${lot}-${i}`, lot, x: (x0 + x1) / 2, y: 0.03, z: (z0 + z1) / 2, turn: Math.round((Math.atan2(-(z1 - z0), x1 - x0) * 180000) / Math.PI) / 1000,
      wide: Math.hypot(x1 - x0, z1 - z0), high, metal, light, ...extra,
    })),
    lifts: lifts.map((stops, i) => ({ id: `${lot}-lift-${i}`, stops: stops.map(([name, ...rows]) => ({ name, fronts: rows.map(([x, y, z, turn, extra]): Front => ({ lot, x, y, z, turn, wide: 2.2, high: 2.4, metal, light, ...extra })) })) })),
  };
}
/** The same things again on the other side of the tower, which is often built by turning one half. */
const both = (holes: readonly Hole[]): Hole[] => [...holes, ...holes.map(([x0, z0, x1, z1, high, extra]): Hole => [-x0, -z0, -x1, -z1, high, extra])];
const rows = (xs: readonly number[], y: number, z: number, turn: number, extra?: Partial<Front>): Row[] => xs.map((x) => [x, y, z, turn, extra]);
const aside = (x: number, y: number, zs: readonly number[], turn: number, extra?: Partial<Front>): Row[] => zs.map((z) => [x, y, z, turn, extra]);

const WARM = 0xffd9a0, COOL = 0xd4e6ff;
/** Half of Floating Garden, whose two bodies stand 29 m to each side. */
const halo = (s: 1 | -1): Hole[] => [-4.329, -1.443, 1.443].flatMap((a): Hole[] => [[s * 29 + a, 19.1, s * 29 + a + 2.886, 19.1, 2.8, { fixed: a === -1.443 }], [s * 29 + a + 2.886, -19.1, s * 29 + a, -19.1, 2.8, { fixed: a === -1.443 }]]);
const TWIST = -0.228, twist = (s: 1 | -1, a: number, out: number): readonly [number, number, number] => {
  const turn = TWIST - (s * Math.PI) / 2, [x, z] = [Math.cos(TWIST) * 17 * s, -Math.sin(TWIST) * 17 * s];
  return [x + a * Math.cos(turn) + out * Math.sin(turn), 0.03, z - a * Math.sin(turn) + out * Math.cos(turn)];
};
const twistLifts = (s: 1 | -1): Row[] => [-6, -2, 2, 6].map((a) => [...twist(s, a, 4.15), (TWIST * 180) / Math.PI - s * 90, { wide: 1.6 }]);

/** Which way the elevator of The Well stands from its middle. */
const [WELL, WELL_Z] = [Math.sin(0.589), Math.cos(0.589)];

export const WAYS: Record<Lot['id'], Ways> = {
  loop: ways('loop', 0x3a3c40, COOL, [], [[
    ['Street', [0, 0, 16.3, 180, { bare: 0.1 }]],
    ['Hall', ...aside(-15.35, 150.03, [-26, -22, -18, -30], 90, { wide: 1.7, high: 2.5, proud: 0.05 })],
  ]]),
  crown: ways('crown', 0x8a6c3c, WARM, [[-2.1, 44.8, 0, 44.8, 2.6], [0, 44.8, 2.1, 44.8, 2.6], [-4.1, 16.3, -1.4, 16.3, 2.5, { y: 222.03 }], [16.3, 4.1, 16.3, 1.4, 2.5, { y: 222.03 }]], [[
    ['Lobby', ...rows([2.6, -2.6, 7.6, -7.6], 0.03, 21, 0, { wide: 2.1, high: 3, proud: 0.05 })],
    ['Club', [-12.7, 222.03, -13.3, 0, { house: 2 }]],
  ]]),
  halo: ways('halo', 0xa88a5c, WARM, [...halo(1), ...halo(-1)], [1, -1].map((s) => [
    ['Lobby', ...aside(s * 33.55, 0.02, [-3.6, 3.6, -7.5, 7.5], s * 90), ...aside(s * 24.45, 0.02, [-3.6, 3.6, -7.5, 7.5], -s * 90)],
    ['Roof Garden', [s * 33.3, 168.06, 0, -s * 90]],
  ])),
  twist: ways('twist', 0x6c757b, COOL, [...both([[-2.584, 29.532, 0, 29.543, 3.2], [0, 29.543, 2.584, 29.532, 3.2]]), [2.584, 29.532, 5.194, 29.457, 3.2], [-2.584, -29.532, -5.194, -29.457, 3.2, { fixed: true }]], ([1, -1] as const).map((s) => [
    ['Lobby', ...twistLifts(s)],
    ['Roof', [s * 12, 190.5, s * -16, 0, { house: 1.6 }]],
  ])),
  hung: ways('hung', 0x4c5056, WARM, [], [[
    ['Plaza', [-12, 0.02, 21, 0, { house: 1.8 }]],
    ['Banking Hall', [-25.9, 16.02, -21.5, 90, { house: 1.6 }]],
    ['Roof', [-23, 176.02, -6.5, 0, { house: 1.6 }]],
  ]]),
  rooms: ways('rooms', 0xc8c0ac, 0xffb870, [[-14.5, 26.8, -11.65, 26.8, 3.1]], [[
    ['Front Desk', ...rows([-12, -9.5], 0.03, 20.5, 0, { wide: 1.36, high: 2.14 })],
    ['Your Room', [15.7, 85.58, 23.27, 0, { wide: 0.9, high: 1.9, bare: 0.04 }]],
    ['Roof', [-19, 153, -17.5, 0, { house: 1.5 }]],
  ]]),
  ship: ways('ship', 0xb09a70, WARM, [18, -25].flatMap((z) => [-20.5, -17.5, 14.5, 17.5].map((x): Hole => (z > 0 ? [x, z, x + 3, z, 3.35] : [x + 3, z, x, z, 3.35]))), ([[-37, -41, -33, -29], [-2, -6, 2, 6], [33, 29, 37, 41]] as const).map((xs, i) => [
    ['Lobby', ...rows(xs, 0.03, -16.98, 0)],
    ['Pool Deck', [[-19, 16, 51][i], 186, -3.98, 0]],
  ])),
  moon: ways('moon', 0x8a8c90, COOL, [[-37, 14, -34.6, 14, 3.3], [37, 12, 39.5, 12, 3.3], [15.7, 2.6, 15.7, -2.6, 3.4, { y: 70.02 }], [-7.7, -2.6, -7.7, 2.6, 3.4, { y: 70.02 }]], [[
    ['Lobby', ...rows([37, 34.6, 39.4, -37, -39.4, -34.6], 0.03, 3.02, 0)],
    ['Moon Bar', [26.95, 70.02, 0, -90, { bare: 0.06 }]],
  ]]),
  toll: ways('toll', 0x8c8478, WARM, both([[-1.2, 14.338, 1.2, 14.338, 3.3]]), [[
    ['Lobby', ...rows([-1.4, 1.4, -4.2, 4.2], 0.03, 4.56, 0, { wide: 1.8, high: 2.5 }), ...rows([-1.4, 1.4, -4.2, 4.2], 0.03, -4.56, 180, { wide: 1.8, high: 2.5 })],
    ['Toll Hall', [-2.5, 25.2, -1, 180, { bare: 0.1 }]],
    ['Roof', [4, 128.9, -2, 0, { house: 1.6 }]],
  ]]),
  // The elevators it was drawn with stand behind columns, so three more on each side stand between those.
  sail: ways('sail', 0xc8a050, WARM, [[-5.327, 29.044, -2.663, 29.387, 3.35], [-2.663, 29.387, 0, 29.501, 3.35], [0, 29.501, 2.663, 29.387, 3.35], [2.663, 29.387, 5.327, 29.044, 3.35]], [[
    ['Lobby', ...[[11.51, 3.53], [14.97, 8.48], [18.12, 12.97]].flatMap(([x, z]) => [-1, 1].map((s): Row => [s * x, 0.03, z, -s * 55, { bare: 0.08 }])), ...[[6.89, -3.07], [13.36, 6.17], [19.84, 15.41]].flatMap(([x, z]) => [-1, 1].map((s): Row => [s * x, 0.03, z, -s * 55]))],
    ['Dining Room', [3.7, 190.03, -29, 90, { house: 1.2 }]],
  ]], { free: true }),
  stack: ways('stack', 0x8a8c8e, WARM, [[-2.75, 11, 0, 11, 3.35], [0, 11, 2.75, 11, 3.35]], [[
    ['Lobby', ...aside(4.62, 0.03, [0, 2.4, -2.4], 90), ...aside(-4.62, 0.03, [0, 2.4, -2.4], -90)],
    ['Home', [4.72, 175.23, -1.5, 90, { bare: 0.06 }]],
  ]]),
  forest: ways('forest', 0x6c6a60, WARM, [[-24.17, 8.8, -21.83, 8.8, 3.25], [23.87, 14.3, 26.13, 14.3, 3.25]], [
    [['Lobby', ...rows([-23, -26, -20], 0.03, -0.48, 0)], ['Roof', [-17.4, 151.64, -10.98, 0]]],
    [['Lobby', ...rows([25, 22, 28], 0.03, 6.52, 0)], ['Roof', [25, 104.58, -2.98, 0]]],
  ]),
  eight: ways('eight', 0xb89a58, WARM, both([[-4.615, 25, -1.538, 25, 3.35], [-1.538, 25, 1.538, 25, 3.35], [1.538, 25, 4.615, 25, 3.35]]), [[
    ['Lobby', ...aside(8.64, 0.03, [0, 2.6, -2.6], 90), ...aside(-8.64, 0.03, [0, 2.6, -2.6], -90)],
    ['Weight Hall', [-11.5, 186.02, 0, -90, { house: 1.6 }]],
  ]]),
  cocoon: ways('cocoon', 0x9a8c74, WARM, [[-4.183, 15.612, -2.815, 15.965, 3.35, { fixed: true }], [-2.815, 15.965, 0, 16.25, 3.35], [0, 16.25, 2.815, 15.965, 3.35], [2.815, 15.965, 4.183, 15.612, 3.35, { fixed: true }]], [[
    ['Lobby', [0, 0.03, 5.42, 0], [5.42, 0.03, 0, 90], [-5.42, 0.03, 0, -90], [0, 0.03, -5.42, 180]],
    ['Top Floor', [0, 168.02, 1.52, 0]],
  ]]),
  pair: ways('pair', 0xc0a468, WARM, [
    ...[-25.5, 25.5].flatMap((x): Hole[] => [[x - 1.064, 15.601, x, 15.845, 3.3, { fixed: true }], [x, 15.845, x + 1.065, 15.601, 3.3, { leaves: 1 }]]),
    ...both([[-4.333, 19, -1.444, 19, 3.3], [1.444, 19, 4.333, 19, 3.3]]),
  ], [-1, 1].map((s) => [
    ['Lobby', ...([[0, 4.62, 0], [-s * 4.62, 0, -s * 90], [s * 4.62, 0, s * 90], [0, -4.62, 180]] as const).map(([x, z, turn]): Row => [s * 25.5 + x, 0.03, z, turn, { proud: 0.05 }])],
    ['Bridge', [s * 8.45, 104.02, 0, -s * 90, { house: 1.5 }]],
  ])),
  vault: ways('vault', 0x8c9298, COOL, [[-1.5, 20.75, 1.5, 20.75, 3.18, { y: 1.29 }]], [[
    ['Lobby', ...rows([-4.6, 4.6, -7.4, 7.4], 1.29, 7.73, 0)],
    ...([['Intake', 37.25], ['Archive', 71.25], ['Recent', 105.25], ['Roof Works', 159.25]] as const).map(([name, y]) => [name, [-12, y, 0, 90, { bare: 0.08 }]] as const),
  ]]),
  willow: ways('willow', 0xa8b0ac, 0xd8ffc0, [[-3.91, 25.586, 0, 25.8, 3.35], [0, 25.8, 3.91, 25.586, 3.35]], [[
    ['Lobby', [0, 0.03, 5.9, 0, { house: 1.1 }]],
    ['Roof Garden', [0, 108.14, 5.47, 0, { bare: 0.06 }]],
    ['Crown', [0, 242.56, 5.47, 0, { bare: 0.06 }]],
  ]]),
  // Trains leave from the doors on the far side. The elevator stands in the hall's east wall, beside the stairs, and ends beside the dome.
  central: ways('central', 0xa8824c, WARM, both([-24, -16, -4, 4, 16, 24].map((x): Hole => [x - 1.5, 25.4, x + 1.5, 25.4, 3.15, { y: 0.1 }])), [[
    ['Main Hall', [33, 0.1, 12, -90, { bare: 0.1 }]],
    ['Roof', [39.5, 20.2, 15, 0, { house: 1.6 }]],
  ]]),
  // Cloths hang in the doors to the street, and nothing stands behind those. The glass is between the lobby and the baths, and up on the balcony.
  bath: ways('bath', 0x5a3826, WARM, [
    [-12.4, 5.7, -9.8, 5.7, 3, { y: 0.8 }], [-3.6, 5.7, -1, 5.7, 3, { y: 0.8 }],
    ...([[-2, 7.95, 0, 7.95], [13.25, -2.5, 13.25, -4.5], [0, -15, -2, -15], [-15.25, -4.5, -15.25, -2.5]] as const).map(([a, b, c, d]): Hole => [a, b, c, d, 2.6, { y: 6.6 }]),
  ]),
  // From the back of the store up to the noodles.
  wheel: ways('wheel', 0x9aa0a6, COOL, [], [[
    ['Store', [0, 0.06, -41, 0, { bare: 0.06 }]],
    ['Roof', [6, 46.6, -6, 0, { bare: 0.06 }]],
  ]]),
  // Stairs only: half of an ironworks is its climb.
  furnace: ways('furnace', 0x6c6a66, WARM, []),
  well: ways('well', 0x8a8c8e, WARM, [], [[
    ['Foot', [WELL * 27, 0.06, WELL_Z * 27, 33.75, { bare: 0.06 }]],
    ...([['First Garden', 56.6, 2], ['Second Garden', 100, 22], ['Third Garden', 140.3, 38]] as const).map(([name, y, i]) => [name, [Math.sin((i * Math.PI) / 24) * 24.5, y, Math.cos((i * Math.PI) / 24) * 24.5, i * 7.5 + 90, { bare: 0.1 }]] as const),
  ]]),
  gates: ways('gates', 0x6c6a66, WARM, []),
  // The gates stand open, and everything in there is a hall without a door.
  fort: ways('fort', 0x59604a, COOL, []),
  foundry: ways('foundry', 0x6c6a66, WARM, []),
  raindrop: ways('raindrop', 0xb8bab4, 0x58e8d8, [], [[
    ['Cave', [-1.6, 0.06, -16, -90, { bare: 0.08 }]],
    ['Tree Walk', [-12, 16, -39.5, 180, { bare: 0.08 }]],
    ['High Walk', [-12, 30, -39.5, 180, { bare: 0.08 }]],
    ['Summit', [-12, 52.96, -24, 0, { bare: 0.08 }]],
  ]]),
  // The elevators in the hall go to the players only. Whoever wants the gold takes the shaft.
  carp: ways('carp', 0xe2a63c, WARM, [], [[
    ['Great Hall', ...rows([-2, 2, -6, 6], 0.06, -30.98, 0, { bare: 0.1 })],
    ['Card Room', [-11, 216.3, -13.4, 0, { house: 1 }]],
  ]]),
  under: ways('under', 0x8c8478, WARM, [], [
    // Out of an alley two blocks east of the bank down to the market, and from behind the bank to its tubes.
    [['Alley', [175.3, 0.03, -60, 90, { house: 1.7 }]], ['Night Market', [172, -24, -28.02, 180, { bare: 0.08 }]]],
    [['Back Door', [-30, 0.03, -36.4, 180, { house: 1.2, lot: 'carp' }]], ['Mail Tubes', [123.8, -22.95, 42.32, 0, { bare: 0.08 }]]],
    // What the bank buys from the Office comes up here.
    [['The Vault', [-714.1, 1.29, -142, 90, { bare: 0.08, lot: 'vault' }]], ['Gold Line', [-718, -22.95, -146.02, 180, { bare: 0.08 }]]],
  ]),
};
