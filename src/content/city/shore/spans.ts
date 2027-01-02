import { CITY_HALF, TILES } from '../districts.ts';
import { avenues } from '../streets.ts';
import type { Flood } from '../../mile/plan.ts';
import { crossing, RIVERS, shore, type River } from '../rivers.ts';
import type { Kit, V3 } from './kit.ts';

/**
 * What the large bridges carry over the street: arches, frames of steel, and cables from a mast. An avenue crosses each of the two rivers every
 * 400 meters, and no two bridges next to each other are alike. Some stay bare. What one may fly through is open.
 */
const LINE = 12.75;
type Kind = 'arch' | 'frame' | 'stays';
function each(r: River, make: (n: number, z: number, x: number, kind: Kind) => void): void {
  for (let n = 1; n < TILES; n++) {
    const z = avenues()[1][n].at, x = crossing(r.id, z);
    if (Math.abs(x) > CITY_HALF || (r.id === 'sumi' && z > 3000) || (r.id === 'iron' && z > 3700)) continue;
    // Where the river runs along the street, its quay begins in the middle of the bridge, and people walk off it there.
    if ((r.id === 'sumi' && (z === -3600 || z === -2400)) || (r.id === 'iron' && z === -3200)) continue;
    const kind = (r.id === 'sumi' ? ['arch', 'bare', 'stays', 'frame', 'arch', 'stays'] : ['frame', 'bare', 'frame', 'arch'])[n % (r.id === 'sumi' ? 6 : 4)];
    if (kind !== 'bare') make(n, z, x, kind as Kind);
  }
}
export function spansOver(m: Kit, r: River): void {
  each(r, (n, z, x, kind) => {
    // From bank to bank on each side of the street.
    const ends = [-1, 1].map((s) => { let [a, b] = [x, x]; while (shore(a, z + s * LINE) < 0.2 && x - a < 140) a--; while (shore(b, z + s * LINE) < 0.2 && b - x < 140) b++; return [a, b] as const; });
    const color = r.id === 'iron' ? [0x6e3a28, 0x4a5458, 0x5c5a50][n % 3] : [0x8f9a9e, 0x5a7a80, 0x9a4a34, 0xa4a6a0][n % 4];
    if (kind === 'arch') arches(m, z, ends, color);
    else if (kind === 'frame') frames(m, z, ends, color);
    else stays(m, z, ends, color, n);
  });
}
/** Lamps on the bridges that light what they carry. */
export function bridgeFloods(): Flood[] {
  const out: Flood[] = [];
  for (const r of RIVERS) if (r.id === 'sumi' || r.id === 'iron') each(r, (n, z, x, kind) => { for (const u of kind === 'stays' ? [-34, 34] : [-26, 0, 26]) for (const s of [-1, 1]) out.push({ x: x + u, z: z + s * 11, color: kind === 'frame' ? 0xffb070 : n % 2 ? 0xbfe0ff : 0xffe0b0, power: 26, high: 4, reach: 30 }); });
  return out;
}
type Ends = readonly (readonly [a: number, b: number])[];
const range = (n: number): number[] => Array.from({ length: n }, (_, k) => k);

/** Two arches over the street, tied to it by rods, with bars between them high up. A thread of light follows each. */
function arches(m: Kit, z: number, ends: Ends, color: number): void {
  const many = 18, high = 17.5, p = (s: 0 | 1, k: number, more = 0): V3 => { const [a, b] = ends[s], t = k / many; return [a + (b - a) * t, 0.2 + (high + more) * 4 * t * (1 - t), z + (s ? 1 : -1) * LINE]; };
  for (const s of [0, 1] as const) for (const k of range(many)) {
    const [q, r] = [p(s, k), p(s, k + 1)];
    m.use('steel', color).beam(q, r, 0.9, 1.3).use('lamp', 0xffd6a0).beam([q[0], q[1] - 0.72, q[2]], [r[0], r[1] - 0.72, r[2]], 0.12, 0.05);
    m.solid(q[0] - 0.1, Math.min(q[1], r[1]) - 0.6, q[2] - 0.5, r[0] + 0.1, Math.max(q[1], r[1]) + 0.6, q[2] + 0.5);
    if (k > 0) m.use('steel', 0x9a9c98).tube([q[0], 0.2, q[2]], q, 0.07, 6);
    if (k > 0 && k % 3 === 0) m.glow([q[0], q[1] - 0.7, q[2]], 0xffcf96, 1.6);
  }
  for (const k of range(5)) { const t = many / 2 - 4 + k * 2, [q, r] = [p(0, t), p(1, t)]; m.use('steel', color).beam(q, r, 0.5, 0.7).solid(Math.min(q[0], r[0]) - 0.3, q[1] - 0.4, z - LINE, Math.max(q[0], r[0]) + 0.3, q[1] + 0.4, z + LINE); if (k < 4) m.beam(q, p(1, t + 2), 0.22).beam(r, p(0, t + 2), 0.22); }
}
/** Frames of bars with rivets, as railways built them. */
function frames(m: Kit, z: number, ends: Ends, color: number): void {
  const high = 8.2;
  for (const s of [0, 1] as const) {
    const [a, b] = ends[s], many = Math.max(6, Math.round((b - a) / 7.5)), v = z + (s ? 1 : -1) * LINE, at = (k: number, y: number): V3 => [a + ((b - a) * k) / many, y, v];
    m.use('steel', color).beam(at(0, 0.5), at(many, 0.5), 0.6, 0.7).beam(at(1, high), at(many - 1, high), 0.6, 0.7).beam(at(0, 0.5), at(1, high), 0.55).beam(at(many, 0.5), at(many - 1, high), 0.55);
    for (const k of range(many - 1)) { m.beam(at(k + 1, 0.5), at(k + 1, high), 0.36); if (k + 2 < many) m.beam(at(k + 1, k % 2 ? 0.5 : high), at(k + 2, k % 2 ? high : 0.5), 0.3); m.box(at(k + 1, 0)[0] - 0.5, high - 0.7, v - 0.36, at(k + 1, 0)[0] + 0.5, high + 0.4, v + 0.36); }
    m.solid(a, 0, v - 0.3, b, 0.9, v + 0.3).solid(at(1, 0)[0], high - 0.35, v - 0.3, at(many - 1, 0)[0], high + 0.35, v + 0.3);
    for (const k of range(many - 1)) m.solid(at(k + 1, 0)[0] - 0.2, 0, v - 0.2, at(k + 1, 0)[0] + 0.2, high, v + 0.2);
    for (const k of [1, many - 1]) m.glow([at(k, 0)[0], high + 0.8, v], 0xff8a3a, 2.2);
  }
  const many = Math.max(6, Math.round((ends[0][1] - ends[0][0]) / 7.5));
  for (let k = 1; k < many; k += 1) {
    const [q, r] = ends.map(([a, b], s): V3 => [a + ((b - a) * k) / many, high, z + (s ? 1 : -1) * LINE]);
    m.use('steel', color).beam(q, r, 0.36, 0.5).solid(Math.min(q[0], r[0]) - 0.2, high - 0.3, z - LINE, Math.max(q[0], r[0]) + 0.2, high + 0.3, z + LINE);
    if (k + 1 < many) { const [o, p] = ends.map(([a, b], s): V3 => [a + ((b - a) * (k + 1)) / many, high, z + (s ? 1 : -1) * LINE]); m.beam(q, p, 0.16).beam(r, o, 0.16); }
  }
}
/** One mast of two legs on one bank, and a fan of cables that holds the street up. */
function stays(m: Kit, z: number, ends: Ends, color: number, n: number): void {
  const west = n % 2 === 0, top = 46, foot = (s: 0 | 1): number => ends[s][west ? 0 : 1] + (west ? 3 : -3), mid = (foot(0) + foot(1)) / 2, away = west ? 1 : -1;
  const peak: V3 = [mid, top, z];
  for (const s of [0, 1] as const) {
    const v = z + (s ? 1 : -1) * (LINE + 0.8), base: V3 = [foot(s), -1, v];
    m.use('concrete', 0x9b9c96).beam(base, [mid, top - 7, z + (s ? 1 : -1) * 1.3], 2, 2.6);
    for (const k of range(8)) { const at = (t: number): V3 => [base[0] + (mid - base[0]) * t, base[1] + (top - 6) * t, v + (z - v) * t * 0.9], [q, r] = [at(k / 8), at((k + 1) / 8)]; m.solid(Math.min(q[0], r[0]) - 1, q[1], Math.min(q[2], r[2]) - 1, Math.max(q[0], r[0]) + 1, r[1], Math.max(q[2], r[2]) + 1); }
    const long = Math.abs(ends[s][1] - ends[s][0]) - 8;
    for (const k of range(10)) m.use('steel', color).tube([mid, top - 1 - k * 0.8, z + (s ? 0.6 : -0.6)], [foot(s) + away * (12 + ((long - 12) * (9 - k)) / 9), 0.4, z + (s ? 1 : -1) * LINE], 0.1, 5);
  }
  m.use('concrete', 0x9b9c96).box(mid - 1.5, top - 9, z - 2, mid + 1.5, top, z + 2).solid(mid - 1.5, top - 9, z - 2, mid + 1.5, top, z + 2).use('blink', 0xff2a14).box(mid - 0.25, top, z - 0.25, mid + 0.25, top + 0.6, z + 0.25).glow([peak[0], top + 0.7, z], 0xff2a14, 4, 2.2);
  for (const s of [-1, 1]) m.use('lamp', 0xbfe0ff).box(mid - 0.3, top - 8.6, z + s * 2, mid + 0.3, top - 0.6, z + s * 2.12);
  m.glow([mid, top - 4, z], 0xbfe0ff, 4);
}
