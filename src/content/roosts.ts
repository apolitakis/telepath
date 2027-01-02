import type { Roost } from '../sim/birds.ts';
import { mile } from './mile/plan.ts';

/**
 * Where pigeons feed: at trash bags, in squares and parks, at their lofts on the roofs, and at the corners of the crossing, where people eat as they walk.
 */
let known: readonly Roost[] | null = null;
export function roosts(): readonly Roost[] {
  if (known) return known;
  const out: Roost[] = [[16, -18, 13], [-12, 20, 11], [-13.5, -22.5, 16], [25, 20, 12], [-33, 30, 12], [13, 38, 9]].map(([x, z, many]) => ({ x, y: 0, z, many }));
  const { open, props } = mile();
  for (const { at: [x0, z0, x1, z1], kind, seed } of open) if (kind !== 'parking') out.push({ x: (x0 + x1) / 2, y: 0, z: (z0 + z1) / 2, many: 9 + (seed % 12) });
  let n = 0;
  for (const { file, at: [x, y, z] } of props) {
    if (file === 'bags' && ++n % 5 === 0) out.push({ x, y, z, many: 4 + (n % 7) });
    if (file === 'pigeonloft') out.push({ x, y, z, many: 10 });
  }
  return (known = out);
}
