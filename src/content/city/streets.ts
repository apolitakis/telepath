import { AW, CW } from '../district.ts';
import { mile, type Rect, type Street } from '../mile/plan.ts';
import { dice } from '../mile/tower.ts';
import { CITY_DISTRICTS, CITY_HALF, gridsOn, TILE, TILES, type District, type DistrictId } from './districts.ts';

/** The grid of the city: its avenues, its tiles between them, and the streets of each tile. */
const WIDE: Street = { at: 0, road: 7, line: 12 };
let lines: readonly [ns: readonly Street[], ew: readonly Street[]] | null = null;
/** The avenues that run through the whole city, one every 400 meters. Those at the square mile are its own outermost streets and its two middle ones. */
export function avenues(): readonly [ns: readonly Street[], ew: readonly Street[]] {
  if (lines) return lines;
  const { ns, ew } = mile();
  const list = (own: readonly Street[], middle: number): Street[] => Array.from({ length: TILES + 1 }, (_, k): Street => {
    const at = k * TILE - CITY_HALF;
    if (at === -2 * TILE) return own[0];
    if (at === 2 * TILE) return own[own.length - 1];
    return at === 0 ? { at: 0, road: middle === AW ? 7 : 5.5, line: middle } : { ...WIDE, at };
  });
  return (lines = [list(ns, AW), list(ew, CW)]);
}
/** Which tile a place is on. */
export function tileAt(x: number, z: number): [i: number, j: number] {
  const [ns, ew] = avenues();
  const find = (list: readonly Street[], v: number): number => {
    let k = Math.max(0, Math.min(TILES - 1, Math.floor((v + CITY_HALF) / TILE)));
    if (v >= list[k + 1].at && k < TILES - 1) k++;
    else if (v < list[k].at && k > 0) k--;
    return k;
  };
  return [find(ns, x), find(ew, z)];
}
export function rectOf(i: number, j: number): Rect {
  const [ns, ew] = avenues();
  return [ns[i].at, ew[j].at, ns[i + 1].at, ew[j + 1].at];
}

export const between = (rnd: () => number, [a, b]: readonly [number, number]): number => a + (b - a) * rnd();

/** The streets inside a tile, between two avenues. Where a part of the city was planned, they run on into its next tile. */
function inner(d: District, from: Street, to: Street, way: 0 | 1, seed: number): Street[] {
  const rnd = dice(seed);
  const out: Street[] = [from];
  const end = to.at - to.line;
  let edge = from.at + from.line;
  for (let k = 0; ; k++) {
    let wide = between(rnd, d.block[way]);
    const [road, walk] = rnd() * 10 < d.many ? d.wide : d.narrow;
    const line = road + walk;
    const left = end - edge;
    // What is left has to hold this block, its street and another block that isn't a sliver.
    if (left < wide + line * 2 + d.block[way][0] * 0.72) break;
    // The last two share what there is.
    if (left < wide + line * 2 + d.block[way][0] * 1.6) wide = (left - line * 2) / 2;
    out.push({ at: edge + wide + line, road, line });
    edge += wide + line * 2;
  }
  out.push(to);
  return out;
}

export const seedOf = (i: number, j: number): number => 1_000_000 + (j * TILES + i) * 4000;
/** Tiles that are one block, because what stands there is as large as that: the biosphere, the steelworks and the army's base. */
const WHOLE = new Set(['5 8', '20 17', '21 2']);
/** Only the streets of a tile, which costs next to nothing. */
export function streetsIn(i: number, j: number, id: DistrictId): { ns: Street[]; ew: Street[] } {
  const d = CITY_DISTRICTS[id], turn = d.crooked ? seedOf(i, j) : 0, code = id.charCodeAt(0) * 31 + id.charCodeAt(1);
  const [ns, ew] = avenues();
  if (WHOLE.has(`${i} ${j}`)) return { ns: [ns[i], ns[i + 1]], ew: [ew[j], ew[j + 1]] };
  return { ns: inner(d, ns[i], ns[i + 1], 0, 7001 + i * 97 + code + turn), ew: inner(d, ew[j], ew[j + 1], 1, 9001 + j * 89 + code + turn) };
}

/** The streets of a tile that may cross its water: those of its largest part, and only the avenues where two rivers meet. */
export function bridged(i: number, j: number): [ns: Street[], ew: Street[]] {
  const ids = gridsOn(i, j), { ns, ew } = streetsIn(i, j, ids[0]);
  return ids.length < 3 ? [ns, ew] : [[ns[0], ns[ns.length - 1]], [ew[0], ew[ew.length - 1]]];
}

