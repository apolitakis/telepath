import type { Name } from '../mile/names.ts';

/**
 * The rivers and canals of the city. Each is a line through points, smoothed, with half its width at each of them. Two rivers run from north to
 * south, and canals between them from west to east, and these are the borders of the districts: none lies on both sides of one. Alex asked for that
 * on 2 January 2027. They run past the middles of tiles and never along an avenue, so that every crossing is a bridge. docs/WORLD.md, Water, says
 * what to mind before moving one.
 */
export interface River extends Name {
  id: 'sumi' | 'iron' | 'brook' | 'cotton' | 'willow' | 'kagura' | 'lantern' | 'anchor';
  points: readonly (readonly [x: number, z: number, half: number])[];
  /** The color of the lamps on its bridges. */
  lamp: number;
}

export const RIVERS: readonly River[] = [
  {
    // From the northern shore, past the Heights and the Commons, and out into the harbor between Canalside and the towers of Old Battery.
    id: 'sumi', en: 'Sumi River', ja: '墨川', lamp: 0xbfe0ff,
    points: [
      [-1010, -5600, 90], [-1000, -4800, 64], [-960, -4320, 46], [-1030, -3850, 44], [-1200, -3400, 44], [-1385, -3020, 44], [-1420, -2590, 44], [-1600, -2200, 44], [-1785, -1800, 43], [-1835, -1380, 43], [-1765, -960, 43], [-1810, -580, 43],
      [-2000, -200, 43], [-2170, 200, 43], [-2210, 620, 43], [-2165, 1010, 44], [-2000, 1400, 45], [-1815, 1790, 46], [-1770, 2200, 47], [-1830, 2600, 48], [-1790, 2900, 52], [-1800, 3200, 66], [-1800, 3700, 130],
    ],
  },
  {
    // Around the Ironworks. Barges needed it, and nobody has made it pretty.
    id: 'iron', en: 'Iron River', ja: '鉄川', lamp: 0xff9d4a,
    points: [
      [3010, -5600, 60], [3000, -4800, 42], [2955, -4300, 31], [3020, -3820, 30], [2800, -3400, 30], [2610, -3000, 30], [2570, -2600, 30], [2400, -2200, 30], [2215, -1800, 30], [2180, -1400, 30], [2210, -1000, 30], [2400, -600, 30],
      [2615, -200, 31], [2570, 300, 31], [2650, 800, 31], [2580, 1300, 32], [2630, 1800, 32], [2560, 2300, 33], [2640, 2750, 34], [2590, 3200, 38], [2600, 3600, 50], [2600, 4200, 90],
    ],
  },
  // West of the Sumi: a brook with a lake under the Commons, and a canal where the cotton went in.
  { id: 'brook', en: 'Garden Brook', ja: '庭川', lamp: 0xffc98a, points: [[-5000, -1800, 40], [-4400, -1800, 16], [-4000, -1830, 9], [-3600, -1770, 9], [-3200, -1810, 9], [-2800, -1830, 9], [-2690, -1820, 18], [-2590, -1800, 40], [-2480, -1790, 18], [-2400, -1800, 9], [-2000, -1820, 9], [-1785, -1800, 9]] },
  { id: 'cotton', en: 'Cotton Canal', ja: '綿堀', lamp: 0xffd2a0, points: [[-4600, 1000, 40], [-4000, 1000, 15], [-3600, 1030, 12], [-3200, 980, 12], [-2800, 1020, 12], [-2400, 990, 12], [-2165, 1010, 12]] },
  // Between the two rivers.
  { id: 'willow', en: 'Willow Stream', ja: '柳川', lamp: 0xffb870, points: [[-1420, -2590, 7.5], [-1000, -2620, 7.5], [-600, -2580, 7.5], [-200, -2630, 7.5], [200, -2610, 7.5], [600, -2570, 7.5], [1000, -2590, 7.5], [1400, -2640, 7.5], [1800, -2610, 7.5], [2200, -2580, 7.5], [2570, -2600, 7.5]] },
  { id: 'kagura', en: 'Kagura Canal', ja: '神楽堀', lamp: 0xff6fb5, points: [[-1835, -1390, 11], [-1400, -1420, 11], [-1000, -1380, 11], [-600, -1410, 11], [-200, -1380, 11], [200, -1430, 11], [600, -1400, 11], [1000, -1370, 11], [1400, -1420, 11], [1800, -1390, 11], [2180, -1400, 11]] },
  { id: 'lantern', en: 'Lantern Canal', ja: '灯堀', lamp: 0xffcf96, points: [[-1815, 1800, 12], [-1400, 1780, 12], [-1000, 1820, 12], [-600, 1790, 12], [-200, 1770, 12], [200, 1810, 12], [600, 1830, 12], [1000, 1800, 12], [1400, 1780, 12], [1800, 1820, 12], [2200, 1790, 12], [2630, 1800, 12]] },
  // Inside Canalside, which got its name from it.
  { id: 'anchor', en: 'Anchor Canal', ja: '錨堀', lamp: 0xffd2a0, points: [[-2590, 1000, 10], [-2610, 1400, 10], [-2580, 1800, 10], [-2615, 2200, 10], [-2500, 2560, 11], [-2465, 2800, 16], [-2465, 3300, 40]] },
];
/** Where the middle of a river is on its way: how far east at a place between north and south, or how far south for one that runs east. */
export function crossing(id: River['id'], at: number): number {
  const line = course(RIVERS.find((r) => r.id === id)!), v: 'x' | 'z' = id === 'sumi' || id === 'iron' || id === 'anchor' ? 'z' : 'x', u = v === 'z' ? 'x' : 'z';
  let [lo, hi] = [0, line.length - 1];
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (line[m][v] <= at) lo = m; else hi = m; }
  const [a, b] = [line[lo], line[hi]], t = Math.max(0, Math.min(1, (at - a[v]) / (b[v] - a[v])));
  return a[u] + (b[u] - a[u]) * t;
}

/** How far apart the corners of a bank are. */
const STEP = 15;
/** The middle of a river, every few meters: where it is, which way it flows, half its width, and where its banks are. */
export interface Sample { x: number; z: number; /** One meter downstream. */ dx: number; dz: number; half: number }
const lines = new Map<River, readonly Sample[]>();
export function course(r: River): readonly Sample[] {
  const had = lines.get(r);
  if (had) return had;
  const p = r.points, raw: [number, number, number][] = [];
  for (let k = 0; k + 1 < p.length; k++) {
    const [a, b, c, d] = [p[Math.max(0, k - 1)], p[k], p[k + 1], p[Math.min(p.length - 1, k + 2)]];
    const many = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / STEP));
    // A curve through all points, whose bends don't overshoot where points lie unevenly.
    const knot = (u: readonly number[], v: readonly number[]): number => Math.max(1e-3, Math.hypot(v[0] - u[0], v[1] - u[1]) ** 0.5);
    const [ab, bc, cd] = [knot(a, b), knot(b, c), knot(c, d)];
    const lean = (n: 0 | 1 | 2): [number, number] => [
      k === 0 ? c[n] - b[n] : bc * ((b[n] - a[n]) / ab - (c[n] - a[n]) / (ab + bc) + (c[n] - b[n]) / bc),
      k + 2 === p.length ? c[n] - b[n] : bc * ((c[n] - b[n]) / bc - (d[n] - b[n]) / (bc + cd) + (d[n] - c[n]) / cd),
    ];
    const ends = [lean(0), lean(1)];
    for (let i = k === 0 ? 0 : 1; i <= many; i++) {
      const t = i / many, [t2, t3] = [t * t, t * t * t];
      const [h0, h1, h2, h3] = [2 * t3 - 3 * t2 + 1, t3 - 2 * t2 + t, -2 * t3 + 3 * t2, t3 - t2];
      raw.push([h0 * b[0] + h1 * ends[0][0] + h2 * c[0] + h3 * ends[0][1], h0 * b[1] + h1 * ends[1][0] + h2 * c[1] + h3 * ends[1][1], b[2] + (c[2] - b[2]) * t * t * (3 - 2 * t)]);
    }
  }
  const out = raw.map(([x, z, half], k): Sample => {
    const [a, b] = [raw[Math.max(0, k - 1)], raw[Math.min(raw.length - 1, k + 1)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return { x, z, dx: (b[0] - a[0]) / l, dz: (b[1] - a[1]) / l, half };
  });
  lines.set(r, out);
  return out;
}

/** Around each river, by squares of this size, which parts of it are there. So nobody has to ask all of them. */
const CELL = 100;
let cells: Map<number, [river: number, k: number][]> | null = null;
const cellOf = (x: number, z: number): number => Math.floor(z / CELL) * 1000 + Math.floor(x / CELL);
/** Nobody asks about banks farther away than this. */
const REACH = 60;
function grid(): NonNullable<typeof cells> {
  if (cells) return cells;
  cells = new Map();
  RIVERS.forEach((r, n) => course(r).forEach((a, k, all) => {
    const b = all[k + 1];
    if (!b) return;
    const out = Math.max(a.half, b.half) + REACH;
    for (let z = Math.floor((Math.min(a.z, b.z) - out) / CELL); z <= Math.floor((Math.max(a.z, b.z) + out) / CELL); z++) for (let x = Math.floor((Math.min(a.x, b.x) - out) / CELL); x <= Math.floor((Math.max(a.x, b.x) + out) / CELL); x++) {
      const key = z * 1000 + x;
      (cells!.get(key) ?? cells!.set(key, []).get(key)!).push([n, k]);
    }
  }));
  return cells;
}

/** How far the nearest bank is, in meters: less than 0 in the water, and never more than 60. */
export function shore(x: number, z: number): number {
  let best = REACH;
  for (const [n, k] of grid().get(cellOf(x, z)) ?? []) {
    const all = course(RIVERS[n]), a = all[k], b = all[k + 1];
    const [ux, uz] = [b.x - a.x, b.z - a.z], t = Math.max(0, Math.min(1, ((x - a.x) * ux + (z - a.z) * uz) / (ux * ux + uz * uz)));
    best = Math.min(best, Math.hypot(x - a.x - ux * t, z - a.z - uz * t) - a.half - (b.half - a.half) * t);
  }
  return best;
}
/** Whether a place lies in a river or a canal. Under a bridge it does too. */
export const wetAt = (x: number, z: number): boolean => shore(x, z) < 0;
/** The river that a place lies in, or that flows within `near` meters of it. */
export function riverAt(x: number, z: number, near = 0): River | null {
  let best: River | null = null, least = near;
  for (const [n, k] of grid().get(cellOf(x, z)) ?? []) {
    const all = course(RIVERS[n]), a = all[k], b = all[k + 1];
    const [ux, uz] = [b.x - a.x, b.z - a.z], t = Math.max(0, Math.min(1, ((x - a.x) * ux + (z - a.z) * uz) / (ux * ux + uz * uz)));
    const l = Math.hypot(x - a.x - ux * t, z - a.z - uz * t) - a.half - (b.half - a.half) * t;
    if (l < least) [best, least] = [RIVERS[n], l];
  }
  return best;
}

/** The outline of a river, `out` meters beyond its banks, down one side and up the other: x, z, x, z and so on. */
export function outline(r: River, out = 0): number[] {
  const all = course(r), one: number[] = [], two: number[] = [];
  for (const { x, z, dx, dz, half } of all) {
    one.push(x - dz * (half + out), z + dx * (half + out));
    two.unshift(x + dz * (half + out), z - dx * (half + out));
  }
  return [...one, ...two];
}

/** How wide the walk along its water is. */
export const walkOf = (r: River): number => (r.id === 'sumi' || r.id === 'iron' ? 7.5 : r.id === 'willow' ? 3.6 : 4.6);
/** How far it is to the nearest walk along the water, in meters: less than 0 on the walk and in the water, and never more than 50. */
export function quayside(x: number, z: number): number {
  let best = 50;
  for (const [n, k] of grid().get(cellOf(x, z)) ?? []) {
    const all = course(RIVERS[n]), a = all[k], b = all[k + 1];
    const [ux, uz] = [b.x - a.x, b.z - a.z], t = Math.max(0, Math.min(1, ((x - a.x) * ux + (z - a.z) * uz) / (ux * ux + uz * uz)));
    best = Math.min(best, Math.hypot(x - a.x - ux * t, z - a.z - uz * t) - a.half - (b.half - a.half) * t - walkOf(RIVERS[n]));
  }
  return best;
}
/** The rivers that come near a rectangle of ground, each with the stretch of its course that does, a little longer on both ends. */
export function riversIn([x0, z0, x1, z1]: readonly [number, number, number, number]): { river: River; line: readonly Sample[] }[] {
  return RIVERS.flatMap((river) => {
    const all = course(river), near = (s: Sample): boolean => { const out = s.half + 14; return s.x > x0 - out && s.x < x1 + out && s.z > z0 - out && s.z < z1 + out; };
    const from = all.findIndex(near), to = all.findLastIndex(near);
    return from < 0 ? [] : [{ river, line: all.slice(Math.max(0, from - 2), to + 3) }];
  });
}
