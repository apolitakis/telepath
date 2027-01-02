import type { Spot } from '../sim/paths.ts';
import { SIGNALS } from './district.ts';
import { mile } from './mile/plan.ts';

/** Where the city's tune comes from: four horns on one traffic light of every large crossing, `chimepole` in art/props. */
let all: readonly Spot[] | null = null;
export const poles = (): readonly Spot[] => (all ??= [
  ...SIGNALS.slice(0, 2).map(([x, z]) => ({ x, y: 7.7, z })), ...mile().props.filter((p) => p.file === 'chimepole').map(({ at: [x, , z] }) => ({ x, y: 7.7, z })),
]);

/** Meters at which one is still heard over the street. */
const HEARD = 130;
/** The nearest ones, in order. */
export const polesNear = (x: number, z: number, most = 4): Spot[] => poles().filter((p) => Math.hypot(p.x - x, p.z - z) < HEARD * 1.6).toSorted((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)).slice(0, most);
export function speaker(x: number, z: number): Spot | null {
  let best: Spot | null = null, near = HEARD;
  for (const p of poles()) {
    const far = Math.hypot(p.x - x, p.z - z);
    if (far < near) [best, near] = [p, far];
  }
  return best;
}
