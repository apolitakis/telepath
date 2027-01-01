import { mile, type House } from '../content/mile/index.ts';
import type { Landmark } from './catalog.ts';
import { LANDMARKS } from './landmarks.ts';

/** Whether a place belongs to a landmark. */
export const taken = (x: number, z: number): boolean => LANDMARKS.some(({ at, half }) => Math.abs(x - at[0]) < half[0] + 1 && Math.abs(z - at[1]) < half[1] + 1);

const room = (l: Landmark, x: number, z: number): number => Math.hypot(Math.max(0, Math.abs(x - l.at[0]) - l.half[0]), Math.max(0, Math.abs(z - l.at[1]) - l.half[1]));
/** How high a tower may stand at a place: low across the street from a landmark, and higher the further off it is, so that each can be seen. */
export function allowed(x: number, z: number, high: number): number {
  return LANDMARKS.reduce((h, l) => {
    const away = room(l, x, z);
    if (away > 260) return h;
    const k = away < 90 ? 0.2 + away * 0.0014 : away < 215 ? 0.326 + (away - 90) * 0.0014 : 0.5 + (away - 215) * 0.011;
    return Math.min(h, l.high * k * (0.86 + 0.24 * Math.abs(Math.sin(x * 1.7 + z))));
  }, high);
}

let all: House[] | null = null;
/** The houses of the city without those that stand where a landmark does. */
export const neighbors = (): readonly House[] => (all ??= mile().houses.filter((h) => !taken((h.x0 + h.x1) / 2, (h.z0 + h.z1) / 2)).map((h) => {
  if (!h.tower) return h;
  const high = allowed(h.tower.x, h.tower.z, h.tower.h);
  return high < h.top + 8 ? { ...h, tower: null } : { ...h, tower: { ...h.tower, h: high } };
}));
