import type { Name } from '../mile/names.ts';

/**
 * The rivers and canals of the city. Each is a line through points, smoothed, with half its width at each of them. They were laid out on the map
 * by hand: between two parts of the city where there was a border anyway, past the places worth seeing, and never along an avenue, so that every
 * crossing is a bridge. docs/WORLD.md, Water, says what to mind before moving one.
 */
export interface River extends Name {
  id: string;
  points: readonly (readonly [x: number, z: number, half: number])[];
  /** The color of the lamps on its bridges. */
  lamp: number;
}

export const RIVERS: readonly River[] = [
  {
    // From the northern shore between the Heights and the Lower Town, past the square mile, and into the harbor beside the towers of Old Battery.
    id: 'sumi', en: 'Sumi River', ja: '墨川', lamp: 0xbfe0ff,
    points: [
      [-1010, -5600, 90], [-1000, -4800, 64], [-960, -4280, 46], [-1050, -3800, 44], [-1010, -3380, 44], [-985, -2990, 44], [-800, -2600, 44], [-630, -2310, 43], [-590, -1950, 42], [-620, -1480, 42], [-800, -1010, 42],
      [-965, -690, 42], [-1000, -250, 43], [-975, 200, 43], [-1015, 620, 43], [-985, 1040, 44], [-1030, 1500, 45], [-1000, 2000, 46], [-1040, 2450, 47], [-985, 2950, 48], [-1030, 3260, 50], [-1200, 3440, 52], [-1350, 3620, 55], [-1400, 3850, 62], [-1400, 4100, 84], [-1400, 4700, 120],
    ],
  },
  {
    // Around the Ironworks. Barges needed it, and nobody has made it pretty.
    id: 'iron', en: 'Iron River', ja: '鉄川', lamp: 0xff9d4a,
    points: [
      [3010, -5600, 60], [3000, -4800, 42], [2955, -4300, 31], [3020, -3820, 30], [2800, -3400, 30], [2610, -3000, 30], [2570, -2420, 30], [2400, -1800, 30], [2215, -1400, 30], [2190, -1000, 30], [2400, -600, 30],
      [2615, -200, 31], [2600, 440, 31], [2800, 1000, 31], [2985, 1400, 32], [3000, 1830, 32], [2800, 2200, 33], [2620, 2600, 34], [2590, 3080, 36], [2600, 3600, 50], [2600, 4200, 90],
    ],
  },
  { id: 'kagura', en: 'Kagura Canal', ja: '神楽堀', lamp: 0xff6fb5, points: [[-620, -1410, 11], [-200, -1380, 11], [200, -1430, 11], [600, -1400, 11], [1000, -1370, 11], [1400, -1420, 11], [1800, -1390, 11], [2215, -1400, 11]] },
  { id: 'willow', en: 'Willow Stream', ja: '柳川', lamp: 0xffb870, points: [[-1040, -3830, 6.5], [-600, -3800, 6.5], [-200, -3850, 6.5], [200, -3830, 6.5], [600, -3780, 6.5], [1000, -3800, 6.5], [1400, -3860, 6.5], [1800, -3830, 6.5], [2200, -3790, 6.5], [2600, -3830, 6.5], [3015, -3830, 6.5]] },
  { id: 'brook', en: 'Garden Brook', ja: '庭川', lamp: 0xffc98a, points: [[-2230, -2120, 34], [-2215, -2040, 40], [-2200, -1960, 22], [-2195, -1880, 9], [-2210, -1600, 9], [-2180, -1200, 9], [-2230, -800, 9], [-2190, -350, 9], [-2215, 200, 9], [-2180, 650, 9.5], [-2215, 1100, 10], [-2230, 1480, 10], [-2400, 1800, 11], [-2570, 2100, 12], [-2530, 2450, 13], [-2465, 2800, 16], [-2465, 3300, 40]] },
  { id: 'cotton', en: 'Cotton Canal', ja: '綿堀', lamp: 0xffd2a0, points: [[-1020, 2210, 10], [-1400, 2190, 10], [-1800, 2220, 10], [-2200, 2180, 10], [-2560, 2190, 10]] },
  { id: 'lantern', en: 'Lantern Canal', ja: '灯堀', lamp: 0xffcf96, points: [[2995, 1800, 12], [2600, 1775, 12], [2200, 1820, 12], [1930, 1810, 12], [1800, 1905, 12], [1790, 2200, 12], [1815, 2600, 12], [1785, 3000, 12], [1815, 3400, 13], [1790, 3800, 15], [1800, 4000, 20], [1800, 4400, 50]] },
];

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
