import type { DistrictId } from './districts.ts';

/**
 * What stands on a sidewalk anywhere in the city. `deep` is how far it reaches from its origin toward the houses and toward the road, in meters,
 * `wide` is the room it takes along the street, `most` how many stand side by side. Older models look at +z and newer ones at -z: those are turned.
 */
export interface Item { wide: number; house: number; road: number; turned?: true; most?: number }

const ITEMS = {
  hydrant: { wide: 0.5, house: 0.18, road: 0.18 }, bin: { wide: 0.5, house: 0.25, road: 0.25 }, postbox: { wide: 0.5, house: 0.24, road: 0.24 }, booth: { wide: 1, house: 0.5, road: 0.5, turned: true },
  cone: { wide: 0.45, house: 0.19, road: 0.19, most: 3 }, bollard: { wide: 0.3, house: 0.12, road: 0.12, most: 3 }, barrier: { wide: 2, house: 0.3, road: 0.3 },
  newsboxes: { wide: 1.3, house: 0.24, road: 0.26, turned: true }, parkmeter: { wide: 0.4, house: 0.12, road: 0.12, turned: true }, busstop: { wide: 1.3, house: 0.34, road: 0.26, turned: true },
  steamstack: { wide: 1.3, house: 0.43, road: 0.65, turned: true }, crate: { wide: 0.7, house: 0.2, road: 0.2 }, charger: { wide: 0.9, house: 0.26, road: 0.34, turned: true },
  vending: { wide: 1.06, house: 0, road: 0.75, most: 3 }, capsules: { wide: 1.06, house: 0, road: 0.5, most: 3 }, newsrack: { wide: 1.06, house: 0, road: 0.5, most: 2 }, tub: { wide: 1.3, house: 0.3, road: 0.3, most: 3 },
  bags: { wide: 1.15, house: 0, road: 0.93, most: 2 }, dumpster: { wide: 2.7, house: 0, road: 1.37 }, gas: { wide: 1.05, house: 0, road: 0.41, most: 2 }, battery: { wide: 1.35, house: 0, road: 1.16 },
  lockers: { wide: 1.6, house: 0, road: 0.98 }, canbin: { wide: 0.8, house: 0, road: 0.62, most: 2 }, tyres: { wide: 2.4, house: 0, road: 0.63 }, umbrellarack: { wide: 1.4, house: 0.18, road: 0.26, turned: true },
  menuboard: { wide: 1.1, house: 0.28, road: 0.3, turned: true }, jizo: { wide: 0.9, house: 0.28, road: 0.3, turned: true }, ashcans: { wide: 1.7, house: 0.28, road: 0.45, turned: true },
  mealticket: { wide: 1, house: 0, road: 0.43 }, mangashelf: { wide: 1.2, house: 0, road: 0.32 }, fishtank: { wide: 1.9, house: 0, road: 0.57 }, sweets: { wide: 1.9, house: 0, road: 0.44 }, tvwall: { wide: 1.9, house: 0, road: 0.44 },
  records: { wide: 1.5, house: 0, road: 0.74, most: 2 }, extinguisher: { wide: 0.5, house: 0, road: 0.21 }, crane: { wide: 1.15, house: 0.46, road: 0.58, most: 2 }, larder: { wide: 2.8, house: 0, road: 0.63 },
  fridge: { wide: 1.2, house: 0.34, road: 0.37, turned: true }, toro: { wide: 1, house: 0.37, road: 0.37 }, jarcart: { wide: 1.2, house: 0.24, road: 0.24, turned: true }, waiting: { wide: 3.2, house: 0.33, road: 0.33, turned: true },
  kadomatsu: { wide: 1, house: 0.3, road: 0.34 }, moleride: { wide: 1.2, house: 0.65, road: 0.72, turned: true }, pallet: { wide: 1.3, house: 1.05, road: 0.74 }, quiettent: { wide: 2.8, house: 1.1, road: 1.2, turned: true }, stool: { wide: 0.6, house: 0.2, road: 0.2, most: 3 },
  photobooth2: { wide: 1.8, house: 0.44, road: 0.46, turned: true }, massage: { wide: 1.2, house: 0.6, road: 0.6, turned: true },
  reel: { wide: 1.6, house: 0.5, road: 0.5, turned: true }, shrine: { wide: 1.3, house: 0.45, road: 0.48, turned: true }, bench: { wide: 2, house: 0.26, road: 0.26 },
} satisfies Record<string, Item>;
export type ItemId = keyof typeof ITEMS;
/** All of them, since a district's own things are wanted long after the map has loaded. */
export const ON_SIDEWALKS = Object.keys(ITEMS) as ItemId[];
export const itemOf = (id: ItemId): Item => ITEMS[id];

type Often = Partial<Record<ItemId, number>>;
/** Along the curb. The numbers say how often, compared with each other. */
const CURB: Record<DistrictId, Often> = {
  mid: { hydrant: 3, bin: 4, postbox: 2, booth: 1, newsboxes: 3, parkmeter: 4, busstop: 2, steamstack: 1, charger: 1, bollard: 1 },
  finance: { hydrant: 3, bin: 4, postbox: 2, booth: 1, newsboxes: 5, steamstack: 3, parkmeter: 2, bollard: 4, charger: 1, bench: 1 },
  lofts: { hydrant: 3, bin: 3, postbox: 2, parkmeter: 5, newsboxes: 2, bollard: 2, barrier: 1, cone: 1, charger: 1 },
  garden: { hydrant: 3, bin: 2, postbox: 2, parkmeter: 5, newsboxes: 2, busstop: 2, charger: 1, booth: 1, bench: 1 },
  shita: { hydrant: 1, bin: 2, postbox: 4, busstop: 3, bollard: 2, cone: 2, booth: 2, toro: 2 },
  neon: { hydrant: 2, bin: 5, postbox: 1, booth: 3, steamstack: 3, newsboxes: 1, cone: 3, bollard: 2, barrier: 1 },
  works: { hydrant: 3, bin: 1, cone: 5, barrier: 5, bollard: 3, reel: 3 },
  heights: { hydrant: 2, bin: 4, postbox: 3, busstop: 5, booth: 2, parkmeter: 1, charger: 2 },
  park: { bin: 3, hydrant: 1, busstop: 1, toro: 1 },
  airport: { bin: 3, bollard: 4, cone: 3, barrier: 2 },
  docks: { cone: 4, barrier: 4, bollard: 2, hydrant: 1 },
};
/** With their backs to a wall. */
const WALL: Record<DistrictId, Often> = {
  mid: { vending: 4, capsules: 1, newsrack: 2, tub: 2, ashcans: 2, menuboard: 2, umbrellarack: 1, bags: 1, battery: 1, lockers: 1, records: 1, tvwall: 1, mealticket: 1, mangashelf: 1, waiting: 1 },
  finance: { vending: 2, newsrack: 2, tub: 4, menuboard: 1, battery: 1, lockers: 1, umbrellarack: 1, jarcart: 2, waiting: 1, tvwall: 1 },
  lofts: { tub: 4, ashcans: 3, menuboard: 3, bench: 2, vending: 1, dumpster: 1, canbin: 1, records: 2, mangashelf: 1, larder: 1, stool: 1 },
  garden: { tub: 4, ashcans: 5, menuboard: 2, bench: 2, newsrack: 1, canbin: 1, mangashelf: 2, fridge: 2, records: 1, stool: 1 },
  shita: { jizo: 4, vending: 3, tub: 3, gas: 3, shrine: 1, capsules: 1, menuboard: 2, umbrellarack: 1, canbin: 1, bench: 1, toro: 2, kadomatsu: 2, fishtank: 2, sweets: 2, mealticket: 1, mangashelf: 2, extinguisher: 2, stool: 1 },
  neon: { vending: 5, capsules: 3, menuboard: 5, bags: 3, gas: 1, umbrellarack: 2, lockers: 2, canbin: 1, battery: 1, mealticket: 3, tvwall: 2, crane: 4, fishtank: 2, sweets: 1, photobooth2: 2, moleride: 1, jarcart: 1 },
  works: { dumpster: 4, tyres: 3, reel: 4, gas: 3, vending: 2, battery: 1, extinguisher: 2, larder: 2, fridge: 1, stool: 1 },
  heights: { vending: 3, bench: 3, tub: 3, canbin: 3, newsrack: 1, gas: 1, lockers: 1, waiting: 2, mangashelf: 1, fridge: 1, moleride: 1, extinguisher: 1 },
  park: { bench: 4, vending: 1, jizo: 1 },
  airport: { bench: 2, vending: 3, waiting: 2 },
  docks: { tyres: 3, reel: 3, dumpster: 2 },
};
/** In alleys between houses, where nobody looks. */
const ALLEY: Record<DistrictId, Often> = {
  mid: { dumpster: 3, bags: 5, gas: 2, battery: 2, crate: 2, vending: 1, ashcans: 2, canbin: 1, fridge: 1, pallet: 1, larder: 1 },
  finance: { dumpster: 4, bags: 4, battery: 4, gas: 2, crate: 1, barrier: 1, jarcart: 1, quiettent: 1 },
  lofts: { dumpster: 4, bags: 3, ashcans: 4, crate: 3, gas: 1, reel: 1, tyres: 1, pallet: 2, larder: 2 },
  garden: { ashcans: 6, bags: 4, dumpster: 2, crate: 2, gas: 1, tub: 2, bench: 1, mangashelf: 1, fridge: 1, stool: 1 },
  shita: { gas: 5, bags: 3, crate: 4, jizo: 2, tub: 3, vending: 1, battery: 1, canbin: 1, stool: 2, extinguisher: 2 },
  neon: { bags: 7, dumpster: 3, crate: 4, gas: 4, vending: 2, battery: 1, menuboard: 1, umbrellarack: 1, larder: 2, stool: 2, fridge: 1 },
  works: { reel: 4, tyres: 4, dumpster: 4, gas: 3, battery: 2, barrier: 2, crate: 2, pallet: 3, larder: 1, quiettent: 1 },
  heights: { dumpster: 4, bags: 4, gas: 2, canbin: 2, battery: 2, tub: 2, fridge: 1, moleride: 1, massage: 1, pallet: 1, quiettent: 1 },
  park: { dumpster: 1, bags: 1 },
  airport: { dumpster: 1, battery: 2 },
  docks: { pallet: 3, reel: 2, tyres: 2, dumpster: 1 },
};

const list = (of: Often): readonly (readonly [ItemId, number])[] => {
  const all = Object.entries(of) as [ItemId, number][];
  const whole = all.reduce((a, [, n]) => a + n, 0);
  let sum = 0;
  return all.map(([id, n]) => [id, (sum += n) / whole] as const);
};
const TABLES = new Map((Object.keys(CURB) as DistrictId[]).map((d) => [d, { curb: list(CURB[d]), wall: list(WALL[d]), alley: list(ALLEY[d]) }]));
/** Picks by a number from 0 to 1. */
export const stands = (district: DistrictId, where: 'curb' | 'wall' | 'alley', k: number): ItemId => TABLES.get(district)![where].find(([, to]) => k < to)![0];
/** Everything that ever stands at a wall, and how far from its middle no shop may have its own. */
export const LEANING: ReadonlyMap<string, number> = new Map(Object.values(WALL).flatMap((w) => Object.keys(w) as ItemId[]).map((id) => [id, itemOf(id).wide / 2 + 1.37]));
