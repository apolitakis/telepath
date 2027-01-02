import { mile, placeOf } from '../mile/index.ts';
import type { Mile } from '../mile/plan.ts';
import { landAt, TILES } from './districts.ts';
import { tileAt } from './streets.ts';
import { lately } from './tile.ts';

/** The plans of the tiles around a place. Only tiles that are there already are asked, since this runs on every frame. */
function plansNear(x: number, z: number, r: number): Mile[] {
  const [i0, j0] = tileAt(x - r, z - r), [i1, j1] = tileAt(x + r, z + r), out: Mile[] = [];
  let center = false;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    if (i < 0 || j < 0 || i >= TILES || j >= TILES) continue;
    const plan = landAt(i, j) === 'mile' ? (center ? undefined : mile()) : lately(i, j)?.plan;
    if (landAt(i, j) === 'mile') center = true;
    if (plan) out.push(plan);
  }
  return out;
}

/** A rack of wooden tablets at a shrine, each with somebody's wish on it. */
export interface Rack { x: number; z: number; own: number }
const known = new WeakMap<Mile, readonly Rack[]>();
const racks = (plan: Mile): readonly Rack[] => {
  let r = known.get(plan);
  if (!r) known.set(plan, (r = plan.props.filter((p) => p.file === 'wishes').map((p, i) => ({ x: p.at[0], z: p.at[2], own: i * 7 + Math.abs(Math.round(p.at[0])) }))));
  return r;
};
export const racksNear = (x: number, z: number, r: number): Rack[] => plansNear(x, z, r).flatMap((plan) => racks(plan).filter((k) => Math.hypot(k.x - x, k.z - z) < r));

/** Something in a garden that one hears: a cane that fills with water until it tips and knocks on a stone, or wind in bamboo. */
export interface Rustle { id: number; x: number; y: number; z: number; kind: 'spout' | 'bamboo' }
interface Garden { spouts: readonly Rustle[]; groves: readonly { id: number; at: [x0: number, z0: number, x1: number, z1: number] }[] }
const gardens = new WeakMap<Mile, Garden>();
const garden = (plan: Mile): Garden => {
  let g = gardens.get(plan);
  if (g) return g;
  const spouts: Rustle[] = [], groves: { id: number; at: [number, number, number, number] }[] = [];
  for (const o of plan.open) {
    const { pieces } = placeOf(o);
    for (const p of pieces) if (p.kind === 'spout') spouts.push({ id: spoutId(p.x, p.z), x: p.x, y: 0.4, z: p.z, kind: 'spout' });
    const canes = pieces.filter((p) => p.kind === 'bamboo'), [xs, zs] = [canes.map((p) => p.x), canes.map((p) => p.z)];
    if (canes.length > 8) groves.push({ id: -spoutId(xs[0], zs[0]), at: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] });
  }
  gardens.set(plan, (g = { spouts, groves }));
  return g;
};
/** Wind is heard from the edge of a grove that is next to you, and from above inside of it. */
export const rustlesNear = (x: number, z: number, r = 60): Rustle[] => plansNear(x, z, r).flatMap((plan) => {
  const { spouts, groves } = garden(plan), near = (o: Rustle): boolean => Math.hypot(o.x - x, o.z - z) < r;
  return [...spouts, ...groves.map(({ id, at }): Rustle => ({ id, x: Math.max(at[0], Math.min(at[2], x)), y: 6.5, z: Math.max(at[1], Math.min(at[3], z)), kind: 'bamboo' }))].filter(near);
});

/** One number for each cane, also for whoever draws it, since both have to agree on when it knocks. */
export const spoutId = (x: number, z: number): number => Math.abs(Math.round(x * 3) + Math.round(z * 5)) % 997 + 1;
/** Seconds until a cane is full again, and when in that time it tips, is empty, and knocks. */
const FILL = 14, TIPS = 12.3, EMPTY = 13.1, KNOCKS = 13.45;
/** Where a cane is at a time: how far down its open end is, 0 to 1, how much water leaves it, and how many times it has knocked so far. */
export function spoutAt(id: number, time: number): { tip: number; pours: number; knocks: number } {
  const all = time + id * 1.7, t = ((all % FILL) + FILL) % FILL, go = Math.max(0, Math.min(1, (t - TIPS) / 0.55)), back = Math.max(0, Math.min(1, (t - EMPTY) / (KNOCKS - EMPTY)));
  // It trembles before it goes, falls back faster and faster, and bounces once off its stone.
  const late = t - KNOCKS, bounce = late > 0 && late < 0.22 ? 0.07 * (1 - ((late - 0.11) / 0.11) ** 2) : 0, full = 0.05 * Math.max(0, (t - TIPS + 2) / 2) * (t < TIPS ? 1 : 0);
  return { tip: Math.max(go * go * (3 - 2 * go) * (1 - back * back), bounce, full), pours: t > TIPS + 0.3 && t < EMPTY + 0.15 ? 1 : 0, knocks: Math.floor((all + FILL - KNOCKS) / FILL) };
}
