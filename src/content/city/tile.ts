import { AW, CW, ROAD } from '../district.ts';
import type { Tower } from '../night.ts';
import { box, type Box } from '../shape.ts';
import { themeIn } from '../mile/places.ts';
import { newCars, parkAlong } from '../mile/cars.ts';
import { curb, finish, humble, mile, type Draft, type House, type Lamp, type Mile, type Open, type Rect, type Side, type Street } from '../mile/plan.ts';
import { lotBoxes, OUTER } from '../mile/lots.ts';
import { dice, furnish } from '../mile/tower.ts';
import type { Prop } from '../night.ts';
import { CITY_DISTRICTS, CITY_HALF, landAt, TILE, TILES, type District, type DistrictId, type Look } from './districts.ts';

/**
 * One square of the city, 400 meters wide, from its place and nothing else. It comes out the same whenever somebody asks, so a tile can be
 * thrown away behind you and made again when you return. Its plan looks just like that of the square mile, and whatever draws one draws both.
 */
export interface CityTile { i: number; j: number; id: DistrictId; at: Rect; plan: Mile }

/** How wide the walk along the water is. */
const QUAY = 3.4;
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

const between = (rnd: () => number, [a, b]: readonly [number, number]): number => a + (b - a) * rnd();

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

interface Lot { at: Rect; sides: [Side, Side, Side, Side] }
/** Cuts a block into lots, two rows back to back as in both cities, or into one row where it is too thin for that. */
function parcel(at: Rect, d: District, rnd: () => number): Lot[] {
  const [x0, z0, x1, z1] = at;
  const long = x1 - x0 >= z1 - z0 ? 'x' : 'z';
  const [len, thick] = long === 'x' ? [x1 - x0, z1 - z0] : [z1 - z0, x1 - x0];
  const rows = thick > d.lot[1] * 1.45 ? 2 : 1;
  const yard = rows === 2 && thick > d.lot[1] * 2.15 ? Math.min(7, thick - d.lot[1] * 2) : 0;
  const out: Lot[] = [];
  for (let r = 0; r < rows; r++) {
    const [a, b] = rows === 1 ? [0, thick] : r === 0 ? [0, thick / 2 - yard / 2] : [thick / 2 + yard / 2, thick];
    const inside: Side = yard ? 'alley' : 'joined';
    // Fronts of this row, scaled so that they fill it.
    const fronts: number[] = [];
    let sum = 0;
    while (sum < len) { const w = between(rnd, d.lot[0]); fronts.push(w); sum += w; }
    if (fronts.length > 1 && sum - len > fronts[fronts.length - 1] * 0.5) sum -= fronts.pop()!;
    let u = 0, before: Side = 'street';
    fronts.forEach((w, k) => {
      const to = u + (w * len) / sum, last = k === fronts.length - 1;
      const gap = !last && rnd() < d.gap[0] ? between(rnd, d.gap[1]) : 0;
      const after: Side = last ? 'street' : gap ? 'alley' : 'joined';
      const [p, q] = [u, to - gap];
      const near: Side = r === 0 ? 'street' : inside, far: Side = r === rows - 1 ? 'street' : inside;
      if (q - p > 3) out.push(long === 'x' ? { at: [x0 + p, z0 + a, x0 + q, z0 + b], sides: [near, after, far, before] } : { at: [x0 + a, z0 + p, x0 + b, z0 + q], sides: [before, far, after, near] });
      before = after;
      u = to;
    });
  }
  return out;
}

/** How high the towers of a part want to be here, 0 to 1. The old town's are highest in its middle, and lower toward the water. */
function peak(d: District, x: number, z: number): number {
  const hill = (cx: number, cz: number, r: number): number => Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (r * r));
  if (d.id === 'finance') return 0.25 + 0.75 * Math.max(hill(900, 3000, 620), hill(-500, 3350, 480), hill(300, 2500, 500) * 0.8);
  if (d.id === 'mid') return 0.2 + 0.8 * Math.max(hill(0, 0, 1100), hill(-900, -1900, 500) * 0.9, hill(1300, 400, 400) * 0.7);
  return 0.6;
}

function house(lot: Lot, d: District, seed: number, rnd: () => number): House {
  const [x0, z0, x1, z1] = lot.at;
  const [w, l] = [x1 - x0, z1 - z0], small = Math.min(w, l);
  const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const look: Look = d.looks[Math.floor(rnd() * d.looks.length)];
  const high = peak(d, cx, cz);
  const step = { loft: 4.3, brick: 3.3, timber: 2.9, pencil: 3.3, stone: 3.9, shed: 4.6, slab: 2.95, mixed: 3 }[look];
  const floors = Math.round(between(rnd, d.floors) + (d.id === 'mid' ? high * 4 : 0));
  let top = 4.2 + Math.max(look === 'shed' ? 0.6 : 1, look === 'pencil' ? Math.max(3, floors) : floors - 1) * step;
  if (look === 'timber') top = Math.min(top, 4.2 + step * 2);
  const base = { x0, z0, x1, z1, seed, quarter: d.quarter, sides: lot.sides, district: d.id, look };
  if (look === 'timber' && small < 18) return { ...base, top, tower: null, things: [], ridge: { kind: 'gable', high: small * 0.3, way: w > l ? 'x' : 'z' } };
  if (look === 'shed') return { ...base, top, tower: null, things: [], ridge: { kind: rnd() < 0.62 ? 'saw' : 'gable', high: rnd() < 0.5 ? 2.6 : 3.4, way: w > l ? 'z' : 'x' } };
  const roof = (['works', 'garden', 'panels', 'works', 'works', 'garden'] as const)[Math.floor(rnd() * 6)];
  const { tower } = d;
  if (tower && small > 19 && rnd() < tower.often * (d.id === 'mid' ? 0.35 + high : 1)) {
    // A foot of a few floors, and the tower on it a step back from its edge.
    const foot = 4.2 + Math.ceil(1 + rnd() * (d.id === 'finance' ? 5 : 3)) * step;
    const back = d.id === 'finance' ? 0.6 + rnd() * 2.4 : 2 + rnd() * 3;
    const plan = tower.plans[Math.floor(rnd() * tower.plans.length)];
    const [tw, td] = [Math.min(56, w - back * 2), Math.min(56, l - back * 2)];
    const tall = (tower.high[0] + (tower.high[1] - tower.high[0]) * high * (0.25 + 0.75 * rnd())) * (small < 26 ? 0.78 : 1);
    const t: Tower = { x: cx, z: cz, w: tw, d: td, y: foot, h: tall, plan, seed };
    return { ...base, top: foot, tower: t, things: back < 2 ? [] : furnish([x0 + 0.3, z0 + 0.3, x1 - 0.3, z1 - 0.3], foot, seed, roof === 'panels' ? 'garden' : roof, [[cx - tw / 2, cz - td / 2, cx + tw / 2, cz + td / 2]]) };
  }
  return { ...base, top, tower: null, things: small > 6 ? furnish([x0 + 0.3, z0 + 0.3, x1 - 0.3, z1 - 0.3], top, seed, roof) : [] };
}

/** A slab of flats stands free in its own green, with a way to its door. */
function inCourt({ at: [x0, z0, x1, z1], sides }: Lot, rnd: () => number): { lot: Lot; green: Rect[] } {
  const [w, l] = [x1 - x0, z1 - z0], deep = 13 + rnd() * 3;
  const alongX = rnd() < 0.55 ? w > l : w <= l;
  const [hw, hl] = alongX ? [Math.min(w - 9, 66), deep] : [deep, Math.min(l - 9, 66)];
  const [cx, cz] = [(x0 + x1) / 2 + (rnd() - 0.5) * (w - hw - 8) * 0.6, (z0 + z1) / 2 + (rnd() - 0.5) * (l - hl - 8) * 0.6];
  const at: Rect = [cx - hw / 2, cz - hl / 2, cx + hw / 2, cz + hl / 2];
  const green = ([[x0 + 1, z0 + 1, x1 - 1, at[1] - 2.6], [x0 + 1, at[3] + 2.6, x1 - 1, z1 - 1], [x0 + 1, at[1] - 2.6, at[0] - 2.6, at[3] + 2.6], [at[2] + 2.6, at[1] - 2.6, x1 - 1, at[3] + 2.6]] as Rect[]).filter((g) => g[2] - g[0] > 2 && g[3] - g[1] > 2);
  // Its long side with the shops and the doors looks at the nearer street.
  const front = alongX ? (at[1] - z0 < z1 - at[3] ? 0 : 2) : at[0] - x0 < x1 - at[2] ? 3 : 1;
  return { lot: { at, sides: [0, 1, 2, 3].map((k): Side => (k === front && sides[k] === 'street' ? 'street' : 'alley')) as Lot['sides'] }, green };
}

const seedOf = (i: number, j: number): number => 1_000_000 + (j * TILES + i) * 4000;
/** Only the streets of a tile, which costs next to nothing. */
export function streetsIn(i: number, j: number, id: DistrictId): { ns: Street[]; ew: Street[] } {
  const d = CITY_DISTRICTS[id], turn = d.crooked ? seedOf(i, j) : 0, code = id.charCodeAt(0) * 31 + id.charCodeAt(1);
  const [ns, ew] = avenues();
  return { ns: inner(d, ns[i], ns[i + 1], 0, 7001 + i * 97 + code + turn), ew: inner(d, ew[j], ew[j + 1], 1, 9001 + j * 89 + code + turn) };
}

/** What is left of a box around a place that is taken out of it. */
function around(b: Box, [x0, z0, x1, z1]: Rect): Box[] {
  if (b.x1 <= x0 || b.x0 >= x1 || b.z1 <= z0 || b.z0 >= z1) return [b];
  const [n, s] = [Math.max(b.z0, z0), Math.min(b.z1, z1)];
  return [{ ...b, z1: n }, { ...b, z0: s }, { ...b, z0: n, z1: s, x1: x0 }, { ...b, z0: n, z1: s, x0: x1 }].filter((p) => p.x1 - p.x0 > 0.01 && p.z1 - p.z0 > 0.01);
}
/** Gives landmarks their place, and makes the towers around them lower. That happens when the tile is done, so the rest of it is the same with them and without. */
function settle(at: Rect, whole: Draft): Draft {
  const draft = { ...whole, houses: whole.houses.map((h) => humble(h, OUTER)) };
  const lots = OUTER.filter((l) => l.at[0] > at[0] && l.at[0] < at[2] && l.at[1] > at[1] && l.at[1] < at[3]);
  if (!lots.length) return draft;
  const own = lots.map(({ at: [x, z], half: [w, d] }): Rect => [x - w, z - d, x + w, z + d]);
  const on = (r: Rect, more = 0): boolean => own.some((o) => r[2] > o[0] - more && r[0] < o[2] + more && r[3] > o[1] - more && r[1] < o[3] + more);
  const gone = draft.houses.filter((h) => on([h.x0, h.z0, h.x1, h.z1], -0.3)).map((h): Rect => [h.x0, h.z0, h.x1, h.z1]);
  const houses = draft.houses.filter((h) => !on([h.x0, h.z0, h.x1, h.z1], -0.3)).map((h): House => {
    // A wall that looked at one of them looks at the landmark now.
    const near = (a: number, b: number): boolean => Math.abs(a - b) < 0.2;
    const bare = (k: number): boolean => gone.some(([a, b, c, d]) => (k % 2 ? h.z0 < d - 0.2 && h.z1 > b + 0.2 && near(k === 1 ? h.x1 : h.x0, k === 1 ? a : c) : h.x0 < c - 0.2 && h.x1 > a + 0.2 && near(k ? h.z1 : h.z0, k ? b : d)));
    return { ...h, sides: h.sides.map((s, k) => (s === 'joined' && bare(k) ? 'alley' : s)) as [Side, Side, Side, Side] };
  });
  const free = (x: number, z: number): boolean => !on([x, z, x, z], 0.2);
  return {
    ...draft, houses, open: draft.open.filter((o) => !on(o.at, -0.3)), lamps: draft.lamps.filter((l) => free(l.x, l.z)), props: draft.props.filter((p) => free(p.at[0], p.at[2])),
    ground: own.reduce((list, o) => list.flatMap((b) => around(b, o)), draft.ground), walled: lots.flatMap(lotBoxes),
    hulls: lots.flatMap(({ at: [x, z], hulls }) => hulls.map(([a, b, c, d, top]) => [x + a, z + b, x + c, z + d, top] as const)),
  };
}

export function lay(i: number, j: number, id: DistrictId): Mile {
  const d = CITY_DISTRICTS[id];
  const own = seedOf(i, j);
  const [x0, z0, x1, z1] = rectOf(i, j);
  const { ns, ew } = streetsIn(i, j, id);
  const rnd = dice(own + 1);
  const blocks: Rect[] = [], houses: House[] = [], open: Open[] = [], ground: Box[] = [], lamps: Lamp[] = [], props: Prop[] = [];
  let seed = own;
  let claimed = Math.floor(rnd() * 20);
  const claim = (at: Rect, kind: Open['kind']): void => {
    const [w, l] = [at[2] - at[0], at[3] - at[1]];
    open.push({ at, kind, seed: seed++, theme: themeIn(d.places, w, l, claimed++) });
  };
  ground.push(box(x0, -0.5, z0, x1, ROAD, z1, 'road'));
  for (let a = 0; a + 1 < ns.length; a++) for (let b = 0; b + 1 < ew.length; b++) {
    const [n, e, s, w] = [ew[b], ns[a + 1], ew[b + 1], ns[a]];
    const at: Rect = [w.at + w.line, n.at + n.line, e.at - e.line, s.at - s.line];
    blocks.push(at);
    ground.push(box(w.at + w.road, -0.5, n.at + n.road, e.at - e.road, 0, s.at - s.road, 'paving'));
    if (id === 'park') { claim(at, 'park'); continue; }
    // Now and then a whole block was never built on.
    const small = Math.min(at[2] - at[0], at[3] - at[1]);
    if (small < 110 && rnd() < (id === 'finance' ? 0.03 : 0.035)) { claim(at, 'park'); continue; }
    for (const lot of parcel(at, d, rnd)) {
      const tight = Math.min(lot.at[2] - lot.at[0], lot.at[3] - lot.at[1]);
      if (tight > 11 && rnd() * 100 < d.empty * (tight < 17 ? 1 : 1.3)) claim(lot.at, tight > 17 && rnd() < 0.3 ? 'parking' : 'square');
      else if (id === 'heights') {
        const { lot: own_, green } = inCourt(lot, rnd);
        for (const g of green) {
          ground.push(box(g[0], 0, g[1], g[2], 0.1, g[3], 'leaf'));
          for (let k = 0; k < ((g[2] - g[0]) * (g[3] - g[1])) / 130; k++) props.push({ file: 'tree', at: [g[0] + 1.5 + rnd() * (g[2] - g[0] - 3), 0.1, g[1] + 1.5 + rnd() * (g[3] - g[1] - 3)], turn: Math.floor(rnd() * 360), size: 0.9 + rnd() * 0.6 });
        }
        houses.push(house(own_, d, seed++, rnd));
      } else houses.push(house(lot, d, seed++, rnd));
    }
  }
  // Where the land ends: a wall down into the harbor, and a walk along it with trees and lamps.
  const quay = (dx: number, dz: number): void => {
    if (landAt(i + dx, j + dz) !== 'sea') return;
    const long = dx ? z1 - z0 : x1 - x0;
    const strip = (from: number, to: number, a = 0, b = long): Rect => (dx < 0 ? [x0 + from, z0 + a, x0 + to, z0 + b] : dx > 0 ? [x1 - to, z0 + a, x1 - from, z0 + b] : dz < 0 ? [x0 + a, z0 + from, x0 + b, z0 + to] : [x0 + a, z1 - to, x0 + b, z1 - from]);
    const [w, s, e] = [strip(-0.6, 0), strip(0, QUAY), strip(0, 0.34)];
    ground.push(box(w[0], -5, w[1], w[2], 0, w[3], 'plaster'), box(s[0], -0.5, s[1], s[2], 0, s[3], 'paving'), box(e[0], 0, e[1], e[2], 0.82, e[3], 'trim'));
    const look = dx < 0 ? -90 : dx > 0 ? 90 : dz < 0 ? 180 : 0;
    for (let a = 9; a < long - 6; a += 21) {
      const at = (k: number, deep: number): [number, number] => strip(deep, deep, a + k, a + k).slice(0, 2) as [number, number];
      const [lx, lz] = at(0, 0.9), [tx, tz] = at(7, 2.1), [bx, bz] = at(13, 1.5);
      lamps.push({ x: lx, z: lz, turn: look + 180, color: d.lamp });
      if (rnd() < 0.75) props.push({ file: 'tree', at: [tx, 0, tz], turn: Math.floor(rnd() * 360), size: 0.85 + rnd() * 0.4 });
      if (rnd() < 0.6) props.push({ file: 'bench', at: [bx, 0, bz], turn: look });
    }
  };
  for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) quay(dx, dz);
  // Lamps, trees, cars and what stands on the sidewalks. Each tile has the near side of the avenues around it, and the square mile has its own.
  const cars = newCars(true), parks = dice(i * 977 + j * 31 + 5);
  const along = (list: readonly Street[], other: readonly Street[], way: 'ns' | 'ew'): void => list.forEach((s, k) => {
    for (const side of [-1, 1] as const) {
      if ((k === 0 && side < 0) || (k === list.length - 1 && side > 0)) continue;
      const edge = k === 0 || k === list.length - 1;
      if (edge && landAt(way === 'ns' ? i - side : i, way === 'ew' ? j - side : j) === 'mile') continue;
      for (let m = 0; m + 1 < other.length; m++) curb({ lamps, props }, rnd, s, side, way, other[m].at + other[m].line, other[m + 1].at - other[m + 1].line, k * 3 + m + side + 1, d.id, d.lamp, true);
      for (let m = 0; m + 1 < other.length; m++) parkAlong(cars, parks, s, side, way, other[m].at + other[m].line, other[m + 1].at - other[m + 1].line);
    }
  });
  along(ns, ew, 'ns');
  along(ew, ns, 'ew');
  return finish(settle([x0, z0, x1, z1], { ns, ew, blocks, houses, open, ground, lamps, props, cars }));
}

/** The latest ones. Making one takes some 15 ms, and the nine around you are asked for all the time. */
const made = new Map<number, CityTile>();
const KEEP = 90;
/** The plan of a tile if it has been made lately. */
export const lately = (i: number, j: number): CityTile | undefined => made.get(j * TILES + i);
/** The plan of a tile, or nothing where the sea or the square mile is. */
export function tile(i: number, j: number): CityTile | null {
  const id = landAt(i, j);
  if (id === 'sea' || id === 'mile') return null;
  const key = j * TILES + i;
  let t = made.get(key);
  if (t) made.delete(key);
  else t = { i, j, id, at: rectOf(i, j), plan: lay(i, j, id) };
  made.set(key, t);
  if (made.size > KEEP) made.delete(made.keys().next().value!);
  return t;
}
