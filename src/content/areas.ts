import type { Area, AreaRoom } from './area.ts';
import { DOORS } from './block.ts';
import { CROSSING } from './district-city.ts';
import { MANHATTAN } from './island/area.ts';
import { CANAL, FAR_SIGNS, INDOORS, LANES, MISTS, PROPS, SHINES, TOWERS, VENTS } from './night.ts';
import { PLAZA_LANDED, PLAZA_STOPS } from './plaza-cars.ts';
import { BETWEEN, HIGH, PROBES } from './probes.ts';
import { ALL, ROOF } from './roof.ts';
import { ROOMS } from './rooms.ts';

/** The plaza with its office and noodle bar, and the roof across the canal where telepaths learn. */
export const PLAZA: Area = {
  id: 'plaza', boxes: ALL, doors: DOORS,
  sheet: { density: 4, width: 1024, most: 192, deep: false, between: BETWEEN },
  grids: [PROBES, { ...PROBES, ...HIGH }], between: BETWEEN,
  rooms: ROOMS.map(({ id, lo, hi }): AreaRoom => ({ id, lo, hi, ...INDOORS[id] })),
  // The office and the noodle bar.
  under: [[[-8, -99, -26], [14, 8.1, -8]], [[-28, -99, -8], [-14, 4.1, 10]]],
  mirror: (_, z) => (z > BETWEEN ? { lo: [-13, 14, 64.5], hi: [21, 25, 87.5], eye: [9, 17, 76] } : { lo: [-14, 0, -8], hi: [18, 15, 23], eye: [6.5, 3, 12.5] }),
  wet: (_, z) => (z > BETWEEN ? ROOF : 0),
  shade: { half: 44, x: 0, z: -3 },
  shines: SHINES, props: PROPS, vents: VENTS, mists: MISTS, lanes: LANES, landed: PLAZA_LANDED, stops: PLAZA_STOPS, farSigns: FAR_SIGNS, towers: TOWERS, middle: [0, 10], canal: CANAL,
};

export const AREAS: readonly Area[] = [PLAZA, CROSSING, MANHATTAN];
