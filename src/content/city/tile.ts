import { ROAD } from '../district.ts';
import type { Tower } from '../night.ts';
import { box, type Box } from '../shape.ts';
import { themeIn } from '../mile/places.ts';
import { newCars, parkAlong } from '../mile/cars.ts';
import { curb, finish, humble, type Draft as Whole, type House, type Lamp, type Mile, type Open, type Rect, type Side, type Street } from '../mile/plan.ts';
import { lotBoxes, OUTER } from '../mile/lots.ts';
import { dice, furnish } from '../mile/tower.ts';
import type { Prop } from '../night.ts';
import { outlined } from './banks.ts';
import { banks, beside, cutGround, ladder, riverside, stretches, type Riverside } from './bridges.ts';
import { CITY_DISTRICTS, districtAt, gridAt, gridsOn, landAt, TILES, type District, type DistrictId, type Look } from './districts.ts';
import { clear, shuts } from './paths.ts';
import { quayside, shore } from './rivers.ts';
import { between, bridged, rectOf, seedOf, streetsIn } from './streets.ts';
import { yard } from './yards.ts';

/**
 * One square of the city, 400 meters wide, from its place and nothing else. It comes out the same whenever somebody asks, so a tile can be
 * thrown away behind you and made again when you return. Its plan looks just like that of the square mile, and whatever draws one draws both.
 */
export interface CityTile { i: number; j: number; id: DistrictId; at: Rect; plan: Mile }

/** How wide the walk along the water is. */
const QUAY = 3.4;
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

/** What is left of a box around a place that is taken out of it. */
function around(b: Box, [x0, z0, x1, z1]: Rect): Box[] {
  if (b.x1 <= x0 || b.x0 >= x1 || b.z1 <= z0 || b.z0 >= z1) return [b];
  const [n, s] = [Math.max(b.z0, z0), Math.min(b.z1, z1)];
  return [{ ...b, z1: n }, { ...b, z0: s }, { ...b, z0: n, z1: s, x1: x0 }, { ...b, z0: n, z1: s, x0: x1 }].filter((p) => p.x1 - p.x0 > 0.01 && p.z1 - p.z0 > 0.01);
}
/** Where something under the ground comes out of it: the mouth of the old river in the quay's wall, and the well behind it. */
const HOLES: readonly { at: Rect; y0: number; y1: number }[] = [{ at: [2556, 3122.5, 2560, 3127.5], y0: -3.7, y1: -0.7 }, { at: [2537, 3120, 2547, 3130], y0: -5.4, y1: -4.2 }];
/** A box with a hole through it from side to side, as the pieces around the hole. Its outline may be slanted, as those along a river are. */
function holed(b: Box, { at: [x0, z0, x1, z1], y0, y1 }: (typeof HOLES)[number]): Box[] {
  if (b.soft || b.x1 <= x0 || b.x0 >= x1 || b.z1 <= z0 || b.z0 >= z1 || b.y1 <= y0 || b.y0 >= y1) return [b];
  if (!b.plan && b.y0 >= y0 && b.y1 <= y1) return around(b, [x0, z0, x1, z1]);
  const plan = b.plan ?? [b.x0, b.z0, b.x1, b.z0, b.x1, b.z1, b.x0, b.z1];
  /** The part of its outline between two lines across. */
  const part = (from: number, to: number): number[] => [[from, 1], [to, -1]].reduce((line, [v, s]) => line.flatMap((_, k) => {
    if (k % 2) return [];
    const n = line.length, [px, pz, qx, qz] = [line[k], line[k + 1], line[(k + 2) % n], line[(k + 3) % n]], [p, q] = [(pz - v) * s, (qz - v) * s];
    const cross = p * q < 0 ? [px + ((qx - px) * p) / (p - q), v] : [];
    return p >= 0 ? [px, pz, ...cross] : cross;
  }), [...plan]);
  const { x0: _a, x1: _b, z0: _c, z1: _d, y0: low, y1: high, skin, plan: _e, ...more } = b;
  return ([[-1e9, z0, low, high], [z1, 1e9, low, high], [z0, z1, low, y0], [z0, z1, y1, high]] as const).flatMap(([from, to, a, c]) => { const line = part(from, to); return c - a > 0.01 && line.length > 5 ? [outlined(line, a, c, skin, more)] : []; });
}
const lotsIn = (at: Rect): typeof OUTER => OUTER.filter((l) => l.at[0] > at[0] && l.at[0] < at[2] && l.at[1] > at[1] && l.at[1] < at[3]);
const rectOfLot = ({ at: [x, z], half: [w, d] }: (typeof OUTER)[number]): Rect => [x - w, z - d, x + w, z + d];
/** The ground of a tile without the lots of its landmarks. */
const carve = (at: Rect, ground: readonly Box[]): Box[] => lotsIn(at).map(rectOfLot).reduce((list, o) => list.flatMap((b) => around(b, o)), [...ground]);
/** Gives landmarks their place, and makes the towers around them lower. That happens when the tile is done, so the rest of it is the same with them and without. */
function settle(at: Rect, whole: Whole): Whole {
  const draft = { ...whole, houses: whole.houses.map((h) => humble(h, OUTER)), ground: HOLES.reduce((list, h) => list.flatMap((b) => holed(b, h)), [...whole.ground]) };
  const lots = lotsIn(at);
  if (!lots.length) return draft;
  const own = lots.map(rectOfLot);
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
    ground: carve(at, draft.ground), walled: lots.flatMap(lotBoxes),
    hulls: lots.flatMap(({ at: [x, z], hulls }) => hulls.map(([a, b, c, d, top]) => [x + a, z + b, x + c, z + d, top] as const)),
  };
}

interface Part { id: DistrictId; ns: Street[]; ew: Street[]; ground: Box[] }
interface Draft { blocks: Rect[]; houses: House[]; open: Open[]; lamps: Lamp[]; props: Prop[]; cars: ReturnType<typeof newCars> }
/** What one part of the city builds on its share of a tile: the `n`th part there, as if all of it were its own, and then only what is on its side of the river. */
function share(out: Draft, i: number, j: number, { id, ns, ew, ground }: Part, n: number, river: Riverside | null): void {
  const own = seedOf(i, j);
  const [x0, z0, x1, z1] = rectOf(i, j);
  const rnd = dice(own + 1 + n);
  const { blocks, houses, open, lamps, props, cars } = out;
  const mine = (x: number, z: number): boolean => gridAt(x, z) === id;
  /** Whose block it is that is being built. Parts that meet without water share their streets. */
  let d = CITY_DISTRICTS[id];
  let seed = own + n * 1300;
  let claimed = Math.floor(rnd() * 20);
  const claim = (at: Rect, kind: Open['kind']): void => {
    const [w, l] = [at[2] - at[0], at[3] - at[1]];
    open.push({ at, kind, seed: seed++, theme: themeIn(d.places, w, l, claimed++) });
  };
  // A river cuts the ground, and what would stand in it or on its walks moves aside or goes.
  const lie = (at: Rect, y0: number, y1: number, skin: Box['skin']): void => { ground.push(...(river ? cutGround(river, mine, at, y0, y1, skin) : [box(at[0], y0, at[1], at[2], y1, at[3], skin)])); };
  /** A lot beside the water, and grass with trees where the rest of it was. */
  const closes = river ? shuts(i, j) : () => false, taken = (r: Rect): boolean => closes(r) || river!.crossings.some((c) => c.at[0] - 0.4 < r[2] && c.at[2] + 0.4 > r[0] && c.at[1] - 0.4 < r[3] && c.at[3] + 0.4 > r[1]);
  const aside = (lot: Lot, least: number): Lot | null => {
    if (!river) return lot;
    const b = beside(lot.at, least, mine, taken), [a0, b0, a1, b1] = lot.at;
    if (b?.side === -1) return lot;
    const left: Rect = !b ? lot.at : b.side === 0 ? [a0, b0, a1, b.at[1]] : b.side === 1 ? [b.at[2], b0, a1, b1] : b.side === 2 ? [a0, b.at[3], a1, b1] : [a0, b0, b.at[0], b1];
    const [g0, h0, g1, h1]: Rect = [left[0] + 0.7, left[1] + 0.7, left[2] - 0.7, left[3] - 0.7];
    if (id !== 'works' && g1 - g0 > 3 && h1 - h0 > 3) {
      lie([g0, h0, g1, h1], 0, 0.1, 'leaf');
      for (let k = 0; k < ((g1 - g0) * (h1 - h0)) / 70; k++) {
        const [x, z] = [g0 + 1 + rnd() * (g1 - g0 - 2), h0 + 1 + rnd() * (h1 - h0 - 2)], turn = Math.floor(rnd() * 360), size = 0.8 + rnd() * 0.6;
        if (quayside(x, z) > 1 && mine(x, z)) props.push({ file: 'tree', at: [x, 0.1, z], turn, size });
      }
    }
    // Its new front looks at the water.
    return b ? { at: b.at, sides: lot.sides.map((side, k) => (k === b.side ? 'street' : side)) as Lot['sides'] } : null;
  };
  lie([x0, z0, x1, z1], -0.5, ROAD, 'road');
  for (let a = 0; a + 1 < ns.length; a++) for (let b = 0; b + 1 < ew.length; b++) {
    const [n, e, s, w] = [ew[b], ns[a + 1], ew[b + 1], ns[a]];
    const at: Rect = [w.at + w.line, n.at + n.line, e.at - e.line, s.at - s.line];
    if (mine((at[0] + at[2]) / 2, (at[1] + at[3]) / 2)) blocks.push(at);
    lie([w.at + w.road, n.at + n.road, e.at - e.road, s.at - s.road], -0.5, 0, 'paving');
    const all: Lot['sides'] = ['street', 'street', 'street', 'street'];
    const middle = [(at[0] + at[2]) / 2, (at[1] + at[3]) / 2] as const;
    d = CITY_DISTRICTS[mine(...middle) ? districtAt(...middle) : id];
    if (id === 'park') { const own = aside({ at, sides: all }, 40); if (own) claim(own.at, 'park'); continue; }
    // Now and then a whole block was never built on.
    const small = Math.min(at[2] - at[0], at[3] - at[1]);
    if (small < 110 && rnd() < (d.id === 'finance' ? 0.03 : 0.035)) { const own = aside({ at, sides: all }, 20); if (own) claim(own.at, 'park'); continue; }
    for (const cut of parcel(at, d, rnd)) {
      const lot = aside(cut, id === 'heights' ? 30 : d.id === 'finance' || id === 'works' ? 14 : 6);
      if (!lot) continue;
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
  // Lamps, trees, cars and what stands on the sidewalks. Each tile has the near side of the avenues around it, and the square mile has its own.
  const parks = dice(i * 977 + j * 31 + 5 + n * 7);
  const along = (list: readonly Street[], other: readonly Street[], way: 'ns' | 'ew'): void => list.forEach((s, k) => {
    for (const side of [-1, 1] as const) {
      if ((k === 0 && side < 0) || (k === list.length - 1 && side > 0)) continue;
      const edge = k === 0 || k === list.length - 1;
      if (edge && landAt(way === 'ns' ? i - side : i, way === 'ew' ? j - side : j) === 'mile') continue;
      const dry = (m: number): readonly (readonly [number, number])[] => {
        const ends = [other[m].at + other[m].line, other[m + 1].at - other[m + 1].line] as const;
        return river ? stretches(...ends, (a) => (way === 'ns' ? [s.at + side * s.line, a] : [a, s.at + side * s.line]), false, true).filter(([a, b]) => { const v = (a + b) / 2, e = s.at + side * s.line; return way === 'ns' ? mine(e, v) : mine(v, e); }) : [ends];
      };
      const here = (a: number, b: number): District => { const e = s.at + side * s.line; return CITY_DISTRICTS[way === 'ns' ? districtAt(e, (a + b) / 2) : districtAt((a + b) / 2, e)]; };
      // Where a street ends at the water, its last meters stay free, since people cross there.
      const free = (m: number, [a, b]: readonly [number, number], room: number): [number, number] => [a > other[m].at + other[m].line + 0.1 ? a + room : a, b < other[m + 1].at - other[m + 1].line - 0.1 ? b - room : b];
      for (let m = 0; m + 1 < other.length; m++) for (const ends of dry(m)) { const [a, b] = free(m, ends, 3); if (b - a > 4) curb({ lamps, props }, rnd, s, side, way, a, b, k * 3 + m + side + 1, here(a, b).id, here(a, b).lamp, true); }
      for (let m = 0; m + 1 < other.length; m++) for (const ends of dry(m)) { const [a, b] = free(m, ends, 5); if (b - a > 6) parkAlong(cars, parks, s, side, way, a, b); }
    }
  });
  along(ns, ew, 'ns');
  along(ew, ns, 'ew');
}

const SIDES = [[-1, 0], [1, 0], [0, -1], [0, 1]] as const;
/** A bare wall down into the harbor, where no one strolls. */
function wall(ground: Box[], [x0, z0, x1, z1]: Rect, dx: number, dz: number): void {
  ground.push(dx ? box(dx < 0 ? x0 - 0.6 : x1, -5, z0, dx < 0 ? x0 : x1 + 0.6, 0.3, z1, 'plaster') : box(x0, -5, dz < 0 ? z0 - 0.6 : z1, x1, 0.3, dz < 0 ? z0 : z1 + 0.6, 'plaster'));
  for (let a = 15; a < (dx ? z1 - z0 : x1 - x0); a += 34) {
    if (dx) ladder(ground, dx < 0 ? x0 - 0.6 : x1 + 0.6, z0 + a, -dx, 0, 0.3);
    else ladder(ground, x0 + a, dz < 0 ? z0 - 0.6 : z1 + 0.6, 0, -dz, 0.3);
  }
}

/** The whole plan of a tile. Each part of the city that has a share of it builds its own, and the water between them comes last. */
export function lay(i: number, j: number): Mile {
  const at = rectOf(i, j), [x0, z0, x1, z1] = at, own = seedOf(i, j), rnd = dice(own + 17), land = landAt(i, j);
  if (land === 'airport' || land === 'docks') return yard(i, j, land, (ground) => { for (const [dx, dz] of SIDES) if (landAt(i + dx, j + dz) === 'sea') wall(ground, at, dx, dz); });
  const parts = gridsOn(i, j).map((id): Part => ({ id, ...streetsIn(i, j, id), ground: [] }));
  const river = riverside(at, ...bridged(i, j));
  const out: Draft = { blocks: [], houses: [], open: [], lamps: [], props: [], cars: newCars(true) };
  parts.forEach((p, n) => share(out, i, j, p, n, river));
  const { lamps, props } = out, { ns, ew, ground } = parts[0], spans: Box[] = [];
  // Where the land ends: a wall down into the harbor, and a walk along it with trees and lamps.
  const quay = (dx: number, dz: number): void => {
    if (landAt(i + dx, j + dz) !== 'sea') return;
    const long = dx ? z1 - z0 : x1 - x0;
    const strip = (from: number, to: number, a = 0, b = long): Rect => (dx < 0 ? [x0 + from, z0 + a, x0 + to, z0 + b] : dx > 0 ? [x1 - to, z0 + a, x1 - from, z0 + b] : dz < 0 ? [x0 + a, z0 + from, x0 + b, z0 + to] : [x0 + a, z1 - to, x0 + b, z1 - from]);
    const [s, e] = [strip(0, QUAY), strip(0, 0.34)];
    ground.push(box(s[0], -0.5, s[1], s[2], 0, s[3], 'paving'), box(e[0], 0, e[1], e[2], 0.82, e[3], 'trim'));
    // Where a river comes out, the wall is open under its bridge.
    const mouths = river ? stretches(0, long, (a) => { const p = strip(0, 0, a, a); return [p[0], p[1]]; }, true) : [];
    let from = 0;
    for (const [a, b] of [...mouths, [long, long]]) {
      const [p, q] = [strip(-0.6, 0, from, a), strip(-0.3, 0, a, b)];
      if (a - from > 0.01) ground.push(box(p[0], -5, p[1], p[2], 0, p[3], 'plaster'));
      if (b > a) ground.push(box(q[0], -1.1, q[1], q[2], 0, q[3], 'trim'));
      from = b;
    }
    const look = dx < 0 ? -90 : dx > 0 ? 90 : dz < 0 ? 180 : 0;
    for (let a = 9; a < long - 6; a += 21) {
      const at = (k: number, deep: number): [number, number] => strip(deep, deep, a + k, a + k).slice(0, 2) as [number, number];
      const [lx, lz] = at(0, 0.9), [tx, tz] = at(7, 2.1), [bx, bz] = at(13, 1.5);
      lamps.push({ x: lx, z: lz, turn: look + 180, color: CITY_DISTRICTS[districtAt(lx, lz)].lamp });
      // Beside every lamp there are rungs, unless a river comes out there.
      if (!river || shore(lx, lz) > 2) ladder(ground, lx + dx * 1.5 + dz * 1.3, lz + dz * 1.5 + dx * 1.3, -dx, -dz, 0.82);
      if (rnd() < 0.75) props.push({ file: 'tree', at: [tx, 0, tz], turn: Math.floor(rnd() * 360), size: 0.85 + rnd() * 0.4 });
      if (rnd() < 0.6) props.push({ file: 'bench', at: [bx, 0, bz], turn: look });
    }
  };
  for (const [dx, dz] of SIDES) quay(dx, dz);
  if (river) {
    banks({ ground, spans, lamps, props }, river, at, dice(own + 3), districtAt);
    // Nothing stands where people come onto a bridge or down to the water.
    const free = clear(i, j), { cars } = out, all = (o: { at: readonly number[] }, room: number): boolean => free(o.at[0], o.at[2], room);
    out.lamps = lamps.filter((l) => free(l.x, l.z, 0.5));
    out.props = props.filter((p) => all(p, p.file === 'tree' ? 0.6 : 1.3));
    out.cars = { ...cars, props: cars.props.filter((p) => all(p, 2.2)), landed: cars.landed.filter((p) => all(p, 2.4)), stops: cars.stops.filter((p) => all(p, 2.4)) };
  }
  const all = parts.length > 1 ? parts.flatMap((p) => p.ground) : ground;
  if (parts.length > 1) for (const p of parts) p.ground = carve(at, p.ground);
  return { ...finish(settle(at, { ns, ew, ...out, ground: all, spans, ...(river ? { free: clear(i, j) } : {}) })), ...(parts.length > 1 ? { parts } : {}) };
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
  else t = { i, j, id, at: rectOf(i, j), plan: lay(i, j) };
  made.set(key, t);
  if (made.size > KEEP) made.delete(made.keys().next().value!);
  return t;
}
