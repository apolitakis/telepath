/** The doors and elevators of the crossing's own houses. Those of the landmarks are in mile/ways-in.ts. */
import { AW, CW, DISTRICT_DOORS, LIFTS, PODIUM, WALK } from './district.ts';
import { doorsOf, panesOf, type Entrance, type Front, type Lift } from './entrances.ts';
import type { Box, DoorDef } from './shape.ts';
import { HOUSE, SKYDECK } from './skydeck.ts';

const STEEL = 0x5a5e62, WARM = 0xffd9a0, COOL = 0xc9dcff;
type Look = Partial<Entrance>;
/** A hole in a wall along x, which looks to +z or, with `turn` 180, to -z. And one in a wall along z. */
const southward = (id: string, x0: number, x1: number, z: number, y: number, high: number, turn: number, look: Look): Entrance => ({ id, x: (x0 + x1) / 2, y, z, turn, wide: x1 - x0, high, metal: STEEL, light: WARM, ...look });
const sideways = (id: string, z0: number, z1: number, x: number, y: number, high: number, turn: number, look: Look): Entrance => ({ id, x, y, z: (z0 + z1) / 2, turn, wide: z1 - z0, high, metal: STEEL, light: WARM, ...look });

const FLOOR = 0.02, T = 0.15;
const CLAIM: Look = { metal: 0x35383c, light: COOL }, SHOPS: Look = { metal: 0x8a8d90, light: WARM }, NOODLES: Look = { metal: 0x5a3a24, light: 0xffb060 }, ARCADE: Look = { metal: 0x2a2c30, light: 0xff6ab0 };
export const DISTRICT_ENTRANCES: readonly Entrance[] = [
  southward('registry-front', -24.4, -19.4, -CW - T, FLOOR, 3.08, 0, CLAIM),
  sideways('registry-side', -24, -21, -AW - T, FLOOR, 3.08, 90, CLAIM),
  southward('registry-sky', -17, -14.2, -CW - T, WALK, 2.8, 0, CLAIM),
  sideways('noodles', -23, -21.4, AW + T, FLOOR, 2.48, -90, NOODLES),
  southward('noodles-front', 20.4, 22, -CW - T, FLOOR, 2.38, 0, NOODLES),
  sideways('arcade-sky', -17, -14.2, AW + T, WALK, 2.8, -90, ARCADE),
  southward('mall-1', 26, 30, 30 + T, FLOOR, 3.18, 180, SHOPS),
  southward('mall-2', 46, 50, 30 + T, FLOOR, 3.18, 180, SHOPS),
  southward('mall-sky', 44.6, 48, 30 + T, WALK, 3.1, 180, SHOPS),
  sideways('mall-west', 36, 39, 14 + T, FLOOR, 3.08, -90, SHOPS),
];
/** The back doors, which were there first: how they are drawn. */
export const DISTRICT_BACKS: readonly Entrance[] = DISTRICT_DOORS.map(({ id, x0, x1, y0, y1, z0, z1, locked }) => {
  const flat = x1 - x0 > z1 - z0;
  return { id, x: (x0 + x1) / 2, y: y0, z: (z0 + z1) / 2, turn: flat ? 0 : 90, wide: flat ? x1 - x0 : z1 - z0, high: y1 - y0, leaves: 1, solid: /noodle/.test(id) ? 0x6a2c20 : /mall/.test(id) ? 0x3c5a5c : 0x4a4e52, locked, metal: STEEL, light: WARM };
});
export const DISTRICT_GLASS: readonly DoorDef[] = doorsOf(DISTRICT_ENTRANCES);
export const DISTRICT_PANES: readonly Box[] = panesOf(DISTRICT_ENTRANCES);

const front = (x: number, y: number, z: number, turn: number, look: Partial<Front> = {}): Front => ({ x, y, z, turn, wide: 1.4, high: 2.3, metal: STEEL, light: COOL, bare: 0.1, ...look });
export const DISTRICT_LIFTS: readonly Lift[] = [
  // Upstairs they open onto the gallery, since there is only air over the hall.
  { id: 'registry', stops: [{ name: 'Ground Floor', fronts: [-23.5, -25.6].map((z) => front(LIFTS[2], FLOOR, z, 90)) }, { name: 'Second Floor', fronts: [front(-31, WALK, LIFTS[1], 180)] }] },
  { id: 'mall', stops: [
    { name: 'Ground Floor', fronts: [43, 41].map((z) => front(52, FLOOR, z, -90, { light: WARM })) },
    { name: 'Food Court', fronts: [43, 41].map((z) => front(52, WALK, z, -90, { light: WARM })) },
    { name: 'Roof', fronts: [front(43.3, PODIUM, 43.6, -90, { light: WARM, bare: undefined, house: 1.15 })] },
  ] },
  { id: 'skydeck', stops: [
    { name: 'Street', fronts: [front(AW, 0, -45.4, -90, { light: 0xff5a36, bare: 0.3, wide: 1.8 })] },
    { name: 'Sky Deck', fronts: [{ x: (HOUSE.x0 + HOUSE.x1) / 2 - 0.5, y: SKYDECK, z: HOUSE.z1 + 0.19, turn: 0, wide: 1.8, high: 2.14, metal: 0x7d8283, light: 0xff5a36 }] },
  ] },
];
