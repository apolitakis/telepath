import { mile } from '../mile/index.ts';
import type { Mile } from '../mile/plan.ts';
import { landAt, TILES } from './districts.ts';
import { lately, tileAt } from './tile.ts';

/** A rack of wooden tablets at a shrine, each with somebody's wish on it. */
export interface Rack { x: number; z: number; own: number }
const known = new WeakMap<Mile, readonly Rack[]>();
const racks = (plan: Mile): readonly Rack[] => {
  let r = known.get(plan);
  if (!r) known.set(plan, (r = plan.props.filter((p) => p.file === 'wishes').map((p, i) => ({ x: p.at[0], z: p.at[2], own: i * 7 + Math.abs(Math.round(p.at[0])) }))));
  return r;
};
/** Those near a place. Only tiles that are there already are asked, since this runs on every frame. */
export function racksNear(x: number, z: number, r: number): Rack[] {
  const [i0, j0] = tileAt(x - r, z - r), [i1, j1] = tileAt(x + r, z + r), out: Rack[] = [];
  let center = false;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    if (i < 0 || j < 0 || i >= TILES || j >= TILES) continue;
    const plan = landAt(i, j) === 'mile' ? (center ? undefined : mile()) : lately(i, j)?.plan;
    if (landAt(i, j) === 'mile') center = true;
    for (const k of plan ? racks(plan) : []) if (Math.hypot(k.x - x, k.z - z) < r) out.push(k);
  }
  return out;
}
