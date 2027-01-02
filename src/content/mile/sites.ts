import { placed } from '../district.ts';
import type { Prop } from '../night.ts';
import { box, type Box } from '../shape.ts';
import type { Lamp, Open } from './plan.ts';
import { dice } from './tower.ts';

/**
 * Towers that aren't finished: on some empty lots the city builds. Each has a yard at the street, a frame of slabs and columns with stairs in its core,
 * cloth around the lower floors, and a crane that lifts one thing after another from the yard to the top floor. Whoever stands on the load goes along.
 *
 * In a site's own space the yard looks south, +z, and x = 0, z = 0 is the middle of the lot. `side` says on which side of the yard the load lies.
 */
export const FLOOR = 3.6;
type Rect = readonly [x0: number, z0: number, x1: number, z1: number];
type Part = readonly [x0: number, y0: number, z0: number, x1: number, y1: number, z1: number];

/** Which lots, how many floors, and which way the yard looks: 0 south, 90 east, 180 north, 270 west. */
const LOTS: Readonly<Record<number, { floors: number; turn: number; side: 1 | -1 }>> = {
  2483: { floors: 22, turn: 270, side: 1 }, 2502: { floors: 30, turn: 90, side: -1 }, 1525: { floors: 18, turn: 180, side: 1 }, 2587: { floors: 25, turn: 270, side: -1 },
  2259: { floors: 16, turn: 270, side: 1 }, 2620: { floors: 20, turn: 90, side: 1 }, 1602: { floors: 13, turn: 0, side: -1 },
};
/** Its lot up to the top of its crane, for whatever flies. */
export const hullOf = ({ at: [x0, z0, x1, z1], seed }: Open): readonly [x0: number, z0: number, x1: number, z1: number, top: number] => [x0, z0, x1, z1, LOTS[seed].floors * FLOOR + ARM + 8];
export const isSite = (seed: number): boolean => seed in LOTS;

export interface Site {
  seed: number;
  x: number; z: number; turn: number; side: 1 | -1;
  /** Half of the lot, as the site looks at it. */
  w: number; d: number;
  /** The frame in its own space, how many floors stand, how high the last is, and up to where cloth hangs around it. */
  frame: Rect; floors: number; top: number; wrap: number;
  /** The middle of the stairs, and where columns stand. */
  core: readonly [x: number, z: number];
  columns: readonly (readonly [x: number, z: number])[];
  crane: Crane;
}
export interface Crane {
  /** Where its mast stands in the world, and how high the underside of its arm is. */
  x: number; z: number; y: number;
  /** How long its arm is. */
  long: number;
  /** Where loads lie, below and above: the angle around the mast (0 is +x, a quarter turn is +z), how far from it, and how high. */
  from: Spot; to: Spot;
  seed: number;
}
interface Spot { angle: number; far: number; y: number }

const YARD = 10.4, EDGE = 1.3;
/** Half of the stairs, and of the platform that hangs on the hook. */
export const CORE = { w: 1.62, d: 3.3 } as const, LOAD = { w: 2.3, d: 1.2, rail: 1.05, sling: 4.3 } as const;
/** How high the load is carried over the top floor, and how much higher the arm is. */
export const OVER = 6;
const ARM = 14.5;

const known = new Map<number, Site>();
export function siteOf({ seed, at: [x0, z0, x1, z1] }: Open): Site {
  const old = known.get(seed);
  if (old) return old;
  const { floors, turn, side } = LOTS[seed], sideways = turn % 180 !== 0;
  const [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2], [w, d] = sideways ? [(z1 - z0) / 2, (x1 - x0) / 2] : [(x1 - x0) / 2, (z1 - z0) / 2];
  const frame: Rect = [-w + EDGE, Math.max(-d + EDGE, d - YARD - 26), w - EDGE, d - YARD], top = floors * FLOOR;
  const core = [side * (frame[2] - CORE.w - 0.5), frame[1] + CORE.d + 0.5] as const;
  const along = (a: number, b: number): number[] => { const n = Math.max(2, Math.round((b - a) / 6.6)); return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n); };
  const columns = along(frame[0] + 0.5, frame[2] - 0.5).flatMap((cx) => along(frame[1] + 0.5, frame[3] - 0.5).map((cz) => [cx, cz] as const))
    .filter(([cx, cz]) => Math.abs(cx - core[0]) > CORE.w + 0.55 || Math.abs(cz - core[1]) > CORE.d + 0.55);
  // The mast stands in the yard at one end, and what it lifts lies at the other.
  const mast = [-side * (w - 4.2), frame[3] + 2.3] as const, [mx, mz] = placed(x, z, turn, ...mast);
  const spot = (u: number, v: number, y: number): Spot => { const [a, b] = placed(x, z, turn, u, v); return { angle: Math.atan2(b - mz, a - mx), far: Math.hypot(a - mx, b - mz), y }; };
  const from = spot(side * (w - 4.4), frame[3] + 4.9, 0.3), to = spot(-side * (w - 6.2), Math.max(frame[1] + 3.2, frame[3] - 13), top + 0.3);
  // The short way around.
  while (to.angle - from.angle > Math.PI) to.angle -= Math.PI * 2;
  while (to.angle - from.angle < -Math.PI) to.angle += Math.PI * 2;
  const crane: Crane = { x: mx, z: mz, y: top + ARM, long: Math.max(from.far, to.far) + 6.5, from, to, seed };
  const site: Site = { seed, x, z, turn, side, w, d, frame, floors, top, wrap: Math.round(floors * 0.42) * FLOOR + 1.1, core, columns, crane };
  known.set(seed, site);
  return site;
}

/** Its boxes, in its own space: what is see-through comes with a true. */
function parts(s: Site): (readonly [Part, clear?: boolean])[] {
  const [x0, z0, x1, z1] = s.frame, [cx, cz] = s.core, { w: cw, d: cd } = CORE, out: (readonly [Part, clear?: boolean])[] = [];
  // Slabs with a hole for the stairs. The floor of the landing at their front belongs to the slab.
  const [ha, hb, hc, hd] = [cx - cw, cz - cd, cx + cw, cz + cd - 1.4];
  for (let k = 1; k <= s.floors; k++) {
    const y = k * FLOOR;
    for (const r of [[x0, hd, x1, z1], [x0, z0, x1, hb], [x0, hb, ha, hd], [hc, hb, x1, hd]] as const) if (r[2] - r[0] > 0.01 && r[3] - r[1] > 0.01) out.push([[r[0], y - 0.28, r[1], r[2], y, r[3]]]);
    stairsOf(s, k - 1).forEach((p) => out.push([p]));
    // A mesh along the edge where no cloth hangs.
    if (y < s.wrap - 1) continue;
    for (const r of [[x0, z0, x1, z0 + 0.06], [x0, z0, x0 + 0.06, z1], [x1 - 0.06, z0, x1, z1], [x0, z1 - 0.06, x1, z1]] as const) out.push([[r[0], y, r[1], r[2], y + 1.1, r[3]], true]);
  }
  for (const [x, z] of s.columns) out.push([[x - 0.31, 0, z - 0.31, x + 0.31, s.top + (holds(s, x) ? FLOOR - 0.3 : 0.0), z + 0.31]]);
  // Walls around the stairs on three sides, two floors ahead of everything else.
  const high = s.top + FLOOR + 1.9;
  out.push([[ha - 0.26, 0, hb - 0.26, ha, high, cz + cd]], [[hc, 0, hb - 0.26, hc + 0.26, high, cz + cd]], [[ha, 0, hb - 0.26, hc, high, hb]]);
  // The next floor's forms on their props, over the half where the stairs are.
  const [fa, fb] = formsOf(s);
  for (const r of [[fa, hd, fb, z1], [fa, z0, fb, hb], ...(s.side > 0 ? [[fa, hb, ha - 0.26, hd]] : [[hc + 0.26, hb, fb, hd]])] as const) if (r[2] - r[0] > 0.3 && r[3] - r[1] > 0.3) out.push([[r[0], s.top + FLOOR - 0.3, r[1], r[2], s.top + FLOOR, r[3]]]);
  // Cloth on a scaffold, and the fence around the lot with its gate.
  const o = 0.95;
  for (const r of [[x0 - o, z0 - o, x1 + o, z0 - o + 0.1], [x0 - o, z0 - o, x0 - o + 0.1, z1 + o], [x1 + o - 0.1, z0 - o, x1 + o, z1 + o], [x0 - o, z1 + o - 0.1, x1 + o, z1 + o]] as const) out.push([[r[0], FLOOR - 0.2, r[1], r[2], s.wrap, r[3]]]);
  for (const [a, b] of fenceOf(s)) out.push([[Math.min(a[0], b[0]) - 0.05, 0, Math.min(a[1], b[1]) - 0.05, Math.max(a[0], b[0]) + 0.05, 2.9, Math.max(a[1], b[1]) + 0.05]]);
  // The offices, and what waits behind them.
  const ox = -s.side * (s.w - 9.4), oz = s.d - 1.75;
  out.push([[ox - 3, 0, oz - 1.2, ox + 3, 5.2, oz + 1.2]], [[ox - 2.7, 0, z1 + 1.4, ox + 2.7, 0.8, z1 + 2.8]]);
  // The mast and its foot.
  const [mx, mz] = [-s.side * (s.w - 4.2), z1 + 2.3];
  out.push([[mx - 1.9, 0, mz - 1.9, mx + 1.9, 0.5, mz + 1.9]], [[mx - 0.95, 0.5, mz - 0.95, mx + 0.95, s.crane.y, mz + 0.95], true]);
  return out;
}
/** Whether a column on the top floor already carries the forms of the next. */
export const holds = (s: Site, x: number): boolean => { const [a, b] = formsOf(s); return x > a && x < b; };
export const formsOf = ({ frame: [x0, , x1], side }: Site): readonly [from: number, to: number] => { const wide = (x1 - x0) * 0.42; return side > 0 ? [x1 - wide, x1] : [x0, x0 + wide]; };

const STEPS = 8;
/** Two flights and the landing between them, from a floor to the next. */
export function stairsOf({ core: [cx, cz] }: Site, floor: number): Part[] {
  const y = floor * FLOOR, { w, d } = CORE, run = (2 * d - 2.8) / STEPS, rise = FLOOR / 2 / STEPS, near = cz + d - 1.4, far = cz - d + 1.4;
  return [
    ...Array.from({ length: STEPS }, (_, i): Part => [cx - w, Math.max(y, y + (i + 1) * rise - 0.36), near - (i + 1) * run, cx - 0.08, y + (i + 1) * rise, near - i * run]),
    [cx - w, y + FLOOR / 2 - 0.22, cz - d, cx + w, y + FLOOR / 2, far],
    ...Array.from({ length: STEPS }, (_, i): Part => [cx + 0.08, y + FLOOR / 2 + (i + 1) * rise - 0.36, far + i * run, cx + w, y + FLOOR / 2 + (i + 1) * rise, far + (i + 1) * run]),
  ];
}
/** The fence, from post to post. The gate in the front stands open where trucks bring things. */
export function fenceOf({ w, d, side }: Site): (readonly [readonly [number, number], readonly [number, number]])[] {
  const [a, b] = [w - 0.35, d - 0.35], gate = [side * (w - 7.6), side * (w - 1.6)];
  const [l, r] = [Math.min(...gate), Math.max(...gate)];
  return [[[-a, -b], [a, -b]], [[-a, -b], [-a, b]], [[a, -b], [a, b]], [[-a, b], [l, b]], [[r, b], [a, b]]];
}

/** What stands in the yard and on the top floor. */
function propsOf(s: Site): Prop[] {
  const rnd = dice(s.seed * 61 + 7), [x0, , , z1] = s.frame, out: Prop[] = [];
  const put = (file: string, x: number, z: number, y = 0, turn = 0): void => { const [a, b] = placed(s.x, s.z, s.turn, x, z); out.push({ file, at: [a, y, b], turn: s.turn + turn }); };
  const gate = s.side * (s.w - 7.6);
  put('cone', gate - s.side * 0.2, s.d + 0.6); put('cone', s.side * (s.w - 1.3), s.d + 0.6);
  for (const k of [4, 7, 10, 13]) if (k <= s.floors) { put('pallet', x0 + 3 + rnd() * 3, z1 - 2.6 - rnd() * 3, k * FLOOR, rnd() * 90); put('cables', x0 + 8 + rnd() * 2, z1 - 3, k * FLOOR, rnd() * 360); }
  return out;
}

/** A site as the rest of the city needs it. */
export function builds(open: Open): { site: Site; solids: Box[]; ground: Box[]; props: Prop[]; lamps: Lamp[] } {
  const site = siteOf(open), { x, z, turn, w, d, side } = site;
  const put = ([x0, y0, z0, x1, y1, z1]: Part, clear?: boolean): Box => {
    const [a, b] = [placed(x, z, turn, x0, z0), placed(x, z, turn, x1, z1)];
    return box(Math.min(a[0], b[0]), y0, Math.min(a[1], b[1]), Math.max(a[0], b[0]), y1, Math.max(a[1], b[1]), clear ? 'metal' : 'plaster', { hidden: true, ...(clear ? { clear } : {}) });
  };
  const [lx, lz] = placed(x, z, turn, side * (w - 8.6), d - 1.1), [x0, z0, x1, z1] = open.at;
  return {
    site, solids: parts(site).map(([p, clear]) => put(p, clear)), props: propsOf(site),
    ground: [box(x0 + 0.3, 0, z0 + 0.3, x1 - 0.3, 0.02, z1 - 0.3, 'road')],
    lamps: [{ x: lx, z: lz, turn: turn + 180, color: 0xfff0dc }, ...(w > 11 ? [{ x: placed(x, z, turn, side * (w - 1.1), d - 5)[0], z: placed(x, z, turn, side * (w - 1.1), d - 5)[1], turn: turn - side * 90, color: 0xfff0dc }] : [])],
  };
}
