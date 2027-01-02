import { mile, under, type House } from '../content/mile/index.ts';
import { LANDMARKS } from './landmarks.ts';

/** Whether a place belongs to a landmark. */
export const taken = (x: number, z: number): boolean => LANDMARKS.some(({ at, half }) => Math.abs(x - at[0]) < half[0] + 1 && Math.abs(z - at[1]) < half[1] + 1);

/** How high a tower may stand at a place, with all six of them in the city. */
export const allowed = (x: number, z: number, high: number): number => under(LANDMARKS, x, z, high);

let all: House[] | null = null;
/** The houses of the city without those that stand where a landmark does. */
export const neighbors = (): readonly House[] => (all ??= mile().houses.filter((h) => !taken((h.x0 + h.x1) / 2, (h.z0 + h.z1) / 2)).map((h) => {
  if (!h.tower) return h;
  const high = allowed(h.tower.x, h.tower.z, h.tower.h);
  return high < h.top + 8 ? { ...h, tower: null } : { ...h, tower: { ...h.tower, h: high } };
}));
