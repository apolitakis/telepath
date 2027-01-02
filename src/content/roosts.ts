import type { Roost } from '../sim/birds.ts';
import { mile } from './mile/plan.ts';

/**
 * Where pigeons feed: at trash bags, in squares and parks, at their lofts on the roofs, and at the corners of the crossing, where people eat as they walk.
 */
let known: readonly Roost[] | null = null;
export function roosts(): readonly Roost[] {
  if (known) return known;
  const out: Roost[] = [[16, -18, 18], [-12, 20, 16], [-13.5, -22.5, 22], [25, 20, 17], [-33, 30, 16], [13, 38, 14]].map(([x, z, many]) => ({ x, y: 0, z, many }));
  const { open, props } = mile();
  for (const { at: [x0, z0, x1, z1], kind, seed } of open) if (kind !== 'parking') out.push({ x: (x0 + x1) / 2, y: 0, z: (z0 + z1) / 2, many: 12 + (seed % 12) });
  let n = 0;
  for (const { file, at: [x, y, z] } of props) {
    if (file === 'bags' && ++n % 5 === 0) out.push({ x, y, z, many: 5 + (n % 8) });
    if (file === 'pigeonloft') out.push({ x, y, z, many: 10 });
  }
  return (known = out);
}
