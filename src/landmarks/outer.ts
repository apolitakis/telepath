import { landAt, rectOf, tile, tileAt, type CityTile } from '../content/city/index.ts';
import type { House, Mile } from '../content/mile/index.ts';
import type { Landmark } from './catalog.ts';

/** What stands around a landmark outside of the square mile: its own tile and the eight next to it. */
export interface Outer { tiles: readonly CityTile[]; sea: readonly (readonly [x0: number, z0: number, x1: number, z1: number])[]; houses: readonly House[]; plans: readonly Mile[]; own: (x: number, z: number, more?: number) => boolean }

/** How high the harbor stands. */
export const TIDE = -1.5;
export const outside = ({ at }: Landmark): boolean => Math.max(Math.abs(at[0]), Math.abs(at[1])) > 800;

export function outer({ at, half }: Landmark): Outer {
  const [ci, cj] = tileAt(at[0], at[1]);
  const tiles: CityTile[] = [], sea: [number, number, number, number][] = [];
  for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) {
    const t = landAt(i, j) === 'sea' ? null : tile(i, j);
    if (t) tiles.push(t);
    else if (i >= 0 && j >= 0 && i < 24 && j < 24) sea.push([...rectOf(i, j)]);
  }
  const own = (x: number, z: number, more = 1): boolean => Math.abs(x - at[0]) < half[0] + more && Math.abs(z - at[1]) < half[1] + more;
  const free = (h: House): boolean => h.x1 < at[0] - half[0] || h.x0 > at[0] + half[0] || h.z1 < at[1] - half[1] || h.z0 > at[1] + half[1];
  return { tiles, sea, houses: tiles.flatMap((t) => t.plan.houses.filter(free)), plans: tiles.map((t) => t.plan), own };
}
