import { STATS, type Extra, type Stat } from '../sim/growth.ts';
import type { Keepsake } from '../sim/keepsakes.ts';
import type { Ride } from '../sim/world.ts';
import FOUND from './keepsakes.json' with { type: 'json' };
import { LOTS, type Lot } from './mile/lots.ts';
import { CAR, carAt, FLOOR, trainAt } from './rail.ts';

/**
 * Where the keepsakes are: some 1,300 of them. `node tools/keepsakes.ts` looks for the places and writes them into
 * keepsakes.json, part by part of the city. Here is what was put somewhere by hand: a lantern in every landmark, which
 * teaches an extra, and a watch on the roof of a train.
 */

type P3 = readonly number[];
interface Rare { at: P3; on?: readonly P3[] }
type Parts = Record<string, Record<Stat, { plain: readonly number[]; rare: readonly Rare[] }>>;

/** What a landmark teaches, and where in it: seen from the middle of its lot, at the feet of whoever stands there. Not all of them teach something. */
export const LANTERNS: Readonly<Partial<Record<Lot['id'], { teaches: Extra; at: readonly [x: number, y: number, z: number] }>>> = {
  loop: { teaches: 'walls', at: [-6, 150.05, -14] },
  crown: { teaches: 'hammer', at: [-2.75, 222.05, 8] },
  halo: { teaches: 'hold', at: [-9, 168.05, 18.5] },
  twist: { teaches: 'skim', at: [1, 98, 0] },
  hung: { teaches: 'siphon', at: [5, 13.55, -12] },
  rooms: { teaches: 'clarity', at: [13, 90.85, 25] },
  ship: { teaches: 'glide', at: [46.5, 186, 5.6] },
  moon: { teaches: 'pull', at: [-1.4, 70, 6.2] },
  toll: { teaches: 'ricochet', at: [-11.5, 25.3, 5.2] },
  sail: { teaches: 'ram', at: [2, 178, 14] },
};

const point = ([x, y, z]: P3): { x: number; y: number; z: number } => ({ x, y, z });
let all: readonly Keepsake[] | null = null;
/** Every one of them. A number in an id is its place in the file, which is why nothing in there ever moves up. */
export function keepsakes(): readonly Keepsake[] {
  return (all ??= [
    ...Object.entries(FOUND as unknown as Parts).flatMap(([part, kinds]) => STATS.flatMap((s): Keepsake[] => [
      ...Array.from({ length: kinds[s].plain.length / 3 }, (_, i) => ({ id: `${s}-${part}-${i}`, ...point(kinds[s].plain.slice(i * 3, i * 3 + 3)) })),
      ...kinds[s].rare.map(({ at, on }, i): Keepsake => ({ id: `${s}-${part}-r${i}`, ...point(at), ...(s === 'reach' ? { way: on?.map(point) } : s === 'tempo' ? { spots: on?.map(point) } : {}) })),
    ])),
    ...LOTS.flatMap(({ id, at }): Keepsake[] => {
      const l = LANTERNS[id];
      return l ? [{ id: `extra-${l.teaches}`, x: at[0] + l.at[0], y: l.at[1] + 1, z: at[1] + l.at[2] }] : [];
    }),
    { id: 'tempo-mile-rtrain', x: 0, y: FLOOR + CAR.high + 1.1, z: 0, on: { train: 0, car: 1 } },
  ]);
}
/** Where a car of a train is at a time, for what lies on its roof. */
export function rides({ train, car }: Ride, time: number): { x: number; z: number; turn: number } {
  return carAt(trainAt(train, time).s, car);
}
/** Which landmark teaches it. */
export const taughtIn = (e: Extra): Lot => LOTS.find((l) => LANTERNS[l.id]?.teaches === e)!;
/** The part of the city in an id. */
export const partOf = (id: string): string => id.split('-')[1];
