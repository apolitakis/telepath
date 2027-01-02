import type { DistrictId, Look } from '../city/districts.ts';
import { ALONG, AW, CW, placed, ROAD } from '../district.ts';
import { TOWERS } from '../district-city.ts';
import type { Prop, Tower } from '../night.ts';
import { box, type Box } from '../shape.ts';
import { itemOf, type ItemId, stands } from '../city/sidewalks.ts';
import { builds, hullOf, isSite } from './sites.ts';
import { placeOf, solidsOf, themeOf, THEMES, type Glow, type Theme } from './places.ts';
import type { Landed, Stop } from '../traffic.ts';
import { type Cars, newCars, parkAlong, parkCrossing, parkLot, parkRoofs, solidOf } from './cars.ts';
import { lotAt, lotBoxes, LOTS, under, type Lot } from './lots.ts';
import { onRoofs } from './rooftops.ts';
import { HALF, INNER } from './size.ts';
import { railLamps, railOver, railTakes } from '../rail.ts';
import { ropewayTakes } from '../ropeway.ts';
import { built, COAT, dice, furnish, makeOfHouse, thingBoxes, towerBoxes, type Built, type Thing } from './tower.ts';

/**
 * The square mile around the crossing, from one seed. Streets come first, then blocks between them, lots in the blocks, and on each lot
 * a house of some floors with or without a tower on it. The crossing and the houses along its streets keep their place in the middle.
 * North is -z. Nothing in here draws anything: src/render/mile.ts does, and the rules get boxes.
 */

export { HALF, INNER };

/** A street: where its middle is, half its road, and how far from the middle its houses start. */
export interface Street { at: number; road: number; line: number }
export type Rect = readonly [x0: number, z0: number, x1: number, z1: number];

export type Quarter = 'money' | 'homes' | 'old' | 'works';
/** What a front of a house faces. */
export type Side = 'street' | 'alley' | 'joined';
export interface House {
  /** What it covers, from the ground to `top`. */
  x0: number; z0: number; x1: number; z1: number;
  top: number;
  seed: number;
  quarter: Quarter;
  /** North, east, south and west. */
  sides: readonly [n: Side, e: Side, s: Side, w: Side];
  tower: Tower | null;
  /** What stands on the roof of the low part, in the world. */
  things: readonly Thing[];
  /** Which part of the city it belongs to and what it is built of. Houses of the square mile have neither. */
  district?: DistrictId;
  look?: Look;
  /** A roof that isn't flat: how much higher its ridge is, and which way that runs. */
  ridge?: { kind: 'gable' | 'saw'; high: number; way: 'x' | 'z' };
}
/** A lot without a house. */
export interface Open { at: Rect; kind: 'square' | 'park' | 'parking'; seed: number; /** What the city made of it, see places.ts. Nothing on a parking lot. */ theme: Theme }
export interface Lamp {
  x: number; z: number; turn: number; color: number;
  /** For a lamp that isn't the city's: how far along its arm and how high its one light is, in meters. */
  head?: readonly [reach: number, high: number];
  /** More light than its height alone would call for, as where nothing else shines. */
  power?: number;
}
/** Light from a high mast, whose post stands in a plan of its own. */
export interface Flood { x: number; z: number; color: number; power: number; high: number; reach: number }
export interface Mile {
  /** Streets that run north and south, and those that run east and west. */
  ns: readonly Street[];
  ew: readonly Street[];
  blocks: readonly Rect[];
  houses: readonly House[];
  open: readonly Open[];
  lamps: readonly Lamp[];
  /** What gives light without a post: lanterns and lit paper in the parks. */
  glows: readonly Glow[];
  floods?: readonly Flood[];
  props: readonly Prop[];
  /** Flying cars that stand somewhere, and those that come and go. */
  landed: readonly Landed[];
  stops: readonly Stop[];
  /** What is drawn of the ground. */
  ground: readonly Box[];
  /** For the rules: the ground, the houses, the towers and their roofs, and what stands in the street. */
  solids: readonly Box[];
  /** The bridges over its rivers, one box each, for whoever sees them from far off. */
  spans: readonly Box[];
  /** Where two parts of the city share a tile, each with its own streets and its own ground. */
  parts?: readonly Pick<Mile, 'ns' | 'ew' | 'ground'>[];
}

const AVENUE: Street = { at: 0, road: 7, line: AW }, CROSS: Street = { at: 0, road: 5.5, line: CW };

/** Streets from the middle outward, on both sides. */
function streets(middle: Street, seed: number): Street[] {
  const rnd = dice(seed);
  const out: Street[] = [middle];
  for (const side of [-1, 1]) {
    let edge = INNER;
    for (let i = 0; edge < HALF - 30; i++) {
      // The one around the crossing is a wide one, and every third is.
      const wide = i % 3 === 0;
      const road = wide ? 7 : rnd() < 0.35 ? 3.4 : 4.8;
      const line = road + (wide ? 5 : road < 4 ? 2.4 : 3.6);
      out.push({ at: side * (edge + line), road, line });
      edge += line * 2 + 72 + rnd() * 34;
    }
  }
  return out.toSorted((a, b) => a.at - b.at);
}

/** How high the city wants to be somewhere, 0 to 1: most around the crossing, and in two more places. */
function height(x: number, z: number): number {
  const hill = (cx: number, cz: number, r: number, h: number): number => h * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (r * r));
  return Math.min(1, hill(0, 0, 330, 1) + hill(-470, -430, 210, 0.95) + hill(540, 330, 230, 0.85) + hill(420, -560, 170, 0.5) + 0.12);
}
function quarterAt(x: number, z: number, h: number): Quarter {
  if (h > 0.66) return 'money';
  if (x < -180 && z > 250) return 'works';
  if (x > 190 && z < -120) return 'old';
  return h > 0.34 || (x + z) % 7 > 3 ? 'homes' : 'old';
}

/** Cuts a block into lots, along its longer side first, and leaves an alley between some of them. */
function lots(at: Rect, rnd: () => number, most: number): { at: Rect; sides: [Side, Side, Side, Side] }[] {
  const out: { at: Rect; sides: [Side, Side, Side, Side] }[] = [];
  const go = ([x0, z0, x1, z1]: Rect, sides: [Side, Side, Side, Side]): void => {
    const [w, d] = [x1 - x0, z1 - z0];
    const long = Math.max(w, d);
    if (long < most || long < 36) return void out.push({ at: [x0, z0, x1, z1], sides });
    const gap = rnd() < 0.62 ? 3 + rnd() * 1.4 : 0;
    const k = 0.38 + rnd() * 0.24;
    const edge: Side = gap ? 'alley' : 'joined';
    const [n, e, s, o] = sides;
    if (w > d) {
      const c = x0 + w * k;
      go([x0, z0, c - gap / 2, z1], [n, edge, s, o]);
      go([c + gap / 2, z0, x1, z1], [n, e, s, edge]);
    } else {
      const c = z0 + d * k;
      go([x0, z0, x1, c - gap / 2], [n, e, edge, o]);
      go([x0, c + gap / 2, x1, z1], [edge, e, s, o]);
    }
  };
  go(at, ['street', 'street', 'street', 'street']);
  return out;
}

const PLANS: Record<Quarter, readonly NonNullable<Tower['plan']>[]> = {
  money: ['curtain', 'stepped', 'drum', 'twins', 'spire', 'frame', 'curtain', 'stepped'],
  homes: ['homes', 'homes', 'stack', 'stepped', 'curtain'],
  old: ['homes', 'stack', 'homes'],
  works: ['frame', 'stack', 'homes'],
};

/** A house next to a landmark: its tower is lower, or it has none. */
export function humble(h: House, lots: readonly Lot[] = LOTS): House {
  const t = h.tower;
  const high = t ? under(lots, t.x, t.z, t.h) : 0;
  if (!t || high === t.h) return h;
  return { ...h, tower: high < h.top + 8 ? null : { ...t, h: high } };
}

function house(at: Rect, sides: readonly [Side, Side, Side, Side], seed: number, rnd: () => number): House {
  const [x0, z0, x1, z1] = at;
  const [cx, cz, w, d] = [(x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0];
  const h = height(cx, cz);
  const quarter = quarterAt(cx, cz, h);
  const small = Math.min(w, d);
  const high = small > 21 && rnd() < (quarter === 'old' ? 0.16 : quarter === 'works' ? 0.22 : 0.3 + h * 0.75);
  const floors = (n: number): number => 4.2 + n * 3;
  const roof = (['works', 'garden', 'panels', 'works', 'works'] as const)[Math.floor(rnd() * 5)];
  if (!high) {
    const top = floors(quarter === 'works' ? 1 + Math.floor(rnd() * 3) : 2 + Math.floor(rnd() * (quarter === 'old' ? 6 : 9)));
    return { x0, z0, x1, z1, top, seed, quarter, sides, tower: null, things: furnish([x0 + 0.3, z0 + 0.3, x1 - 0.3, z1 - 0.3], top, seed, roof) };
  }
  const top = floors(1 + Math.floor(rnd() * 4));
  const plans = PLANS[quarter];
  const plan = plans[Math.floor(rnd() * plans.length)];
  // Towers stand back from the edge of their house, some to one side.
  const [back, lean] = [2.5 + rnd() * 3, rnd() - 0.5];
  const [tw, td] = [Math.min(46, w - back * 2), Math.min(46, d - back * 2)];
  const tall = (46 + 84 * rnd() + 150 * h * (0.35 + 0.65 * rnd()) + (h > 0.7 ? 120 * rnd() ** 3 : 0)) * (small < 26 ? 0.8 : 1);
  const tower: Tower = { x: cx + (w - back * 2 - tw) * lean, z: cz + (d - back * 2 - td) * lean, w: tw, d: td, y: top, h: Math.min(310, tall), plan, seed };
  const taken: Rect = [tower.x - tw / 2, tower.z - td / 2, tower.x + tw / 2, tower.z + td / 2];
  return { x0, z0, x1, z1, top, seed, quarter, sides, tower, things: furnish([x0 + 0.3, z0 + 0.3, x1 - 0.3, z1 - 0.3], top, seed, roof === 'panels' ? 'garden' : roof, [taken]) };
}

/** The low wall around a house's roof. */
function rimOf({ x0, z0, x1, z1, top }: House): Box[] {
  const [t, h] = [0.3, 0.9];
  return ([[x0, z0, x1, z0 + t], [x0, z1 - t, x1, z1], [x0, z0 + t, x0 + t, z1 - t], [x1 - t, z0 + t, x1, z1 - t]] as const).map(([a, b, c, e]) => box(a, top, b, c, top + h, e, 'trim', { hidden: true }));
}

/** A roof with a slope, as steps one can stand on. */
function ridgeOf({ x0, z0, x1, z1, top, ridge }: House): Box[] {
  const { kind, high, way } = ridge!;
  const [a, b] = way === 'x' ? [z0, z1] : [x0, x1];
  const on = (from: number, to: number, y: number): Box => (way === 'x' ? box(x0, top, from, x1, top + y, to, 'trim', { hidden: true }) : box(from, top, z0, to, top + y, z1, 'trim', { hidden: true }));
  if (kind === 'gable') return [0.14, 0.38, 0.62, 0.86].map((k) => on(a + ((b - a) / 2) * k * 0.96, b - ((b - a) / 2) * k * 0.96, high * (k + 0.06)));
  const n = Math.max(1, Math.round((b - a) / 9)), wide = (b - a) / n;
  return Array.from({ length: n }, (_, i) => [0.1, 0.35, 0.6, 0.85].map((k) => on(a + (i + k) * wide, a + (i + 1) * wide, high * (k + 0.05)))).flat();
}

/** What a thing in the street keeps free, half as wide, how high, and from where to where it goes forward. */
export const FOOT: Record<string, readonly [half: number, high: number, back: number, front: number]> = {
  vending: [0.5, 1.83, 0, 0.75], taxi: [0.86, 1.4, -2.35, 2.35], scooter: [0.32, 1, -0.8, 0.8], dumpster: [1.29, 1.29, 0, 1.37], van: [0.76, 1.98, -1.72, 1.74], kei: [0.7, 1.5, -1.64, 1.66], coupe: [0.87, 1.2, -2.2, 2.2], bags: [0.5, 0.7, 0, 0.9], newsrack: [0.45, 1.25, 0, 0.5],
  hydrant: [0.21, 0.86, -0.18, 0.18], bin: [0.25, 1, -0.25, 0.25], bicycle: [0.28, 1.06, -0.87, 0.87], tree: [0.2, 4, -0.2, 0.2], postbox: [0.24, 1.37, -0.21, 0.24], gas: [0.5, 1.98, 0, 0.41], battery: [0.63, 2.16, 0, 1.16],
  newsboxes: [0.62, 1.15, -0.24, 0.2], parkmeter: [0.2, 1.45, -0.1, 0.1], busstop: [0.6, 2.35, -0.26, 0.34], steamstack: [0.62, 2.36, -0.62, 0.43], charger: [0.42, 1.66, -0.26, 0.26], lockers: [0.75, 1.85, 0, 0.98],
  canbin: [0.37, 1.12, 0, 0.62], tyres: [1.15, 2.07, 0, 0.6], umbrellarack: [0.64, 1.5, -0.26, 0.18], menuboard: [0.45, 1.2, -0.3, 0.28], jizo: [0.36, 0.95, -0.28, 0.28], ashcans: [0.75, 0.72, -0.3, 0.25],
  reel: [0.85, 0.95, -0.45, 0.5], shrine: [0.55, 1.71, -0.48, 0.45], bollard: [0.12, 0.88, -0.12, 0.12],
  pigeonloft: [1.1, 2.1, -0.75, 0.75], roofgarden: [1.3, 0.8, -0.5, 0.5], quiettent: [1.1, 1.4, -0.9, 1], laundry: [1.6, 2, -0.3, 0.3], coolingtower: [1.5, 2.2, -1.2, 1.1], mast: [0.75, 1.1, -0.75, 0.75], beertable: [0.35, 0.94, -0.35, 0.35],
  mealticket: [0.31, 1.62, 0, 0.38], mangashelf: [0.5, 1.7, 0, 0.32], fishtank: [0.75, 1.53, 0, 0.56], sweets: [0.81, 2.34, 0, 0.44], tvwall: [0.81, 2.34, 0, 0.44], records: [0.58, 0.98, 0, 0.74], extinguisher: [0.11, 1.3, 0, 0.21], crane: [0.45, 2.02, -0.45, 0.45], larder: [1.23, 1.9, 0, 0.63],
  fridge: [0.31, 1.64, -0.33, 0.33], toro: [0.3, 1.95, -0.3, 0.3], basin: [0.46, 0.64, -0.46, 0.5], wishes: [1.1, 1.95, -0.3, 0.3], jarcart: [0.42, 0.98, -0.21, 0.21], waiting: [1.4, 0.85, -0.3, 0.3], kadomatsu: [0.26, 1.5, -0.26, 0.26], moleride: [0.38, 1, -0.64, 0.6], pallet: [0.48, 0.95, -0.72, 0.72], stool: [0.17, 0.45, -0.17, 0.17],
  photobooth1: [0.95, 2.1, -0.72, 0.75], photobooth2: [0.75, 2, -0.4, 0.45], massage: [0.42, 1.1, -0.5, 0.5], lottery: [0.97, 0.8, -0.4, 0.4], crepes: [1, 2, -0.5, 0.46], fortune: [0.72, 0.75, -0.35, 0.7], busker: [0.9, 0.9, -0.4, 0.5], amps: [1.25, 0.85, -0.25, 0.3], foodtable1: [0.55, 0.72, -0.55, 0.55], foodtable2: [0.55, 0.72, -0.55, 0.55],
  nyhydrant: [0.2, 0.83, -0.18, 0.2], nybin: [0.3, 0.95, -0.3, 0.3], nysubway: [1.06, 1.15, -1.72, 1.65], nylamp: [0.22, 9, -0.22, 0.22], nyparklamp: [0.2, 4.4, -0.2, 0.2], nybench: [0.95, 0.5, -0.3, 0.3], nysignal: [0.22, 7.6, -0.22, 0.22], nysignalr: [0.22, 7.6, -0.22, 0.22],
  streetlamp: [0.1, 7, -0.1, 0.1], signal: [0.11, 5.9, -0.11, 0.11], barrier: [0.95, 1, -0.3, 0.3], cone: [0.18, 0.7, -0.18, 0.18], capsules: [0.51, 1.44, 0, 0.5], bench: [0.9, 0.48, -0.3, 0.3], booth: [0.48, 2.32, -0.48, 0.48], tub: [0.6, 0.55, -0.3, 0.3], crate: [0.3, 0.3, -0.2, 0.2],
};
export function footOf({ file, at: [x, y, z], turn }: Prop): Box[] {
  const f = FOOT[file];
  if (!f) return [];
  const [w, h, back, front] = f;
  const quarter = Math.round(turn / 90) * 90;
  const [[ax, az], [bx, bz]] = [placed(x, z, quarter, -w, back), placed(x, z, quarter, w, front)];
  return [box(Math.min(ax, bx), y, Math.min(az, bz), Math.max(ax, bx), y + h, Math.max(az, bz), 'metal', { hidden: true, clear: true })];
}

/** Which district's sidewalks the quarters of the mile have. */
const LIKE: Record<Quarter, DistrictId> = { money: 'finance', homes: 'mid', old: 'neon', works: 'works' };
/** How far from the walls people walk, as in walks.ts, and what stands there instead of something they would run into. */
const WAY = 1.24;
const SHALLOW: Record<DistrictId, ItemId> = { mid: 'tub', finance: 'tub', lofts: 'ashcans', garden: 'ashcans', shita: 'jizo', neon: 'menuboard', works: 'tyres', heights: 'vending', park: 'bench', airport: 'bench', docks: 'tyres' };
const LIGHTS = [0xffd2a0, 0xffe6cc, 0xffdab0, 0xdbe8ff];

/** Everything along one side of a street, from one crossing to the next. `ax` goes along the street. */
export function curb(out: { lamps: Lamp[]; props: Prop[] }, rnd: () => number, s: Street, side: -1 | 1, way: 'ns' | 'ew', from: number, to: number, seed: number, kind: DistrictId, color = LIGHTS[seed % 4], lanes = false): void {
  const at = (along: number, off: number): [number, number] => (way === 'ns' ? [s.at + side * off, along] : [along, s.at + side * off]);
  /** The turn of something that looks at the road. */
  const road = way === 'ns' ? (side < 0 ? 90 : -90) : side < 0 ? 0 : 180;
  const put = (file: string, along: number, off: number, turn: number): void => {
    const [x, z] = at(along, off);
    out.props.push({ file, at: [x, 0, z], turn });
  };
  const long = to - from;
  if (long < 16) return;
  const edge = s.road + 0.5;
  const wall = s.line - 0.05;
  const n = Math.max(1, Math.round(long / 27));
  const taken: number[] = [];
  /** So narrow that people squeeze past whatever stands there. */
  const narrow = s.line - s.road < 3;
  for (let i = 0; i < n; i++) {
    const along = from + ((i + (side < 0 ? 0.3 : 0.7)) / n) * long;
    const [x, z] = at(along, edge);
    out.lamps.push({ x, z, turn: road, color });
    taken.push(along);
  }
  const clear = (along: number, r: number): boolean => along > from + r + 3 && along < to - r - 3 && taken.every((t) => Math.abs(t - along) > r + 0.8);
  const take = (along: number, r: number): boolean => clear(along, r) && !!taken.push(along);
  // Trees in the wide streets.
  if (s.road > 6) for (let a = from + 9; a < to - 6; a += 11 + rnd() * 5) if (take(a, 0.9)) put('tree', a, edge + 0.3, Math.floor(rnd() * 360));
  // Small things on the sidewalk: along the curb, and with their backs to the wall.
  for (let a = from + 5; a < to - 4; a += 5 + rnd() * 13) {
    const k = rnd();
    if (k < 0.5) {
      let file = stands(kind, 'curb', rnd());
      if (itemOf(file).house + itemOf(file).road > s.line - WAY - 0.42 - (s.road + 0.4)) file = itemOf(file).wide > 1 ? 'bollard' : 'postbox';
      const { wide, road: front, turned, most = 1 } = itemOf(file);
      // Bollards and cones come in rows, and the place says how many.
      const many = Math.min(most, 1 + (Math.floor(a * 7) % 3));
      if (take(a, 0.3 + (wide * many) / 2)) for (let i = 0; i < many; i++) put(file, a + (i - (many - 1) / 2) * (wide + (most > 1 ? 0.9 : 0)), edge - 0.1 + Math.max(0.2, front), turned ? road + 180 : road);
    } else if (k < 0.72) {
      const many = 2 + Math.floor(rnd() * 4);
      // Side by side with a wheel to the curb, or one behind the other along it.
      if (take(a, many * 0.4)) for (let i = 0; i < many; i++) {
        const [file, lean] = [rnd() < 0.55 ? 'bicycle' : 'scooter', (rnd() - 0.5) * 12];
        if (!narrow) put(file, a + (i - many / 2) * 0.72, edge + 0.62, road + lean);
        else if (i * 1.9 < many * 0.8 + 0.6) put(file, a + (i - 0.5) * 1.9, edge + 0.06, road + 90 + lean / 4);
      }
    } else {
      const three = 1 + Math.floor(rnd() * 3);
      let file = stands(kind, 'wall', rnd());
      // Lanes outside the mile have room, since people walk on their road.
      if (!(lanes && s.road < 4) && itemOf(file).house + itemOf(file).road > WAY - 0.46) file = SHALLOW[kind];
      const { wide, house, turned, most = 1 } = itemOf(file);
      for (let i = 0; i < Math.min(three, most); i++) put(file, a + i * wide, wall - house, turned ? road + 180 : road);
    }
  }
}

function lay(): Mile {
  const ns = streets(AVENUE, 77), ew = streets(CROSS, 131);
  const rnd = dice(20270101);
  const blocks: Rect[] = [];
  const houses: House[] = [];
  const open: Open[] = [];
  const furniture: { lamps: Lamp[]; props: Prop[] } = { lamps: [], props: [] };
  const ground: Box[] = [];
  let seed = 1000;
  /** Land without a house. Each size takes turns with what there is for it, so that no two like places lie side by side. */
  const claimed = [0, 0, 0];
  const claim = (at: Rect, kind: Open['kind'], s: number): void => {
    const [w, d] = [at[2] - at[0], at[3] - at[1]];
    open.push({ at, kind, seed: s, theme: themeOf(w, d, kind === 'parking' ? 0 : claimed[Math.min(w, d) > 60 ? 2 : Math.min(w, d) > 35 ? 1 : 0]++) });
  };
  /** Builds on a piece of land whose four sides are streets, unless they are told otherwise. */
  const build = (at: Rect, sides: readonly [Side, Side, Side, Side] = ['street', 'street', 'street', 'street']): void => {
    const [cx, cz] = [(at[0] + at[2]) / 2, (at[1] + at[3]) / 2];
    const h = height(cx, cz);
    for (const lot of lots(at, rnd, h > 0.6 ? 54 : h > 0.34 ? 44 : 34)) {
      const own = lot.sides.map((s, i): Side => (s === 'street' ? sides[i] : s)) as [Side, Side, Side, Side];
      const s = seed++;
      const small = Math.min(lot.at[2] - lot.at[0], lot.at[3] - lot.at[1]);
      if (small > 17 && rnd() < 0.07) claim(lot.at, rnd() < 0.5 ? 'square' : 'parking', s);
      else houses.push(house(lot.at, own, s, rnd));
    }
  };
  const gaps = (list: readonly Street[]): (readonly [from: number, to: number])[] => list.slice(1).map((b, i) => [list[i].at + list[i].line, b.at - b.line] as const);
  for (const [x0, x1] of gaps(ns)) for (const [z0, z1] of gaps(ew)) {
    if (Math.abs(x0 + x1) < INNER * 2 && Math.abs(z0 + z1) < INNER * 2) continue;
    blocks.push([x0, z0, x1, z1]);
    const k = dice(Math.round(x0 * 7 + z0 * 131))();
    if (k < 0.045) claim([x0, z0, x1, z1], 'park', seed++);
    else build([x0, z0, x1, z1]);
  }
  // Behind the houses of the crossing, four corners that nobody had filled.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const corner = (a: number, b: number, c: number, d: number): Rect => [Math.min(sx * a, sx * c), Math.min(sz * b, sz * d), Math.max(sx * a, sx * c), Math.max(sz * b, sz * d)];
    const sides = (x: boolean, z: boolean): [Side, Side, Side, Side] => [sz < 0 && z ? 'street' : 'alley', sx > 0 && x ? 'street' : 'alley', sz > 0 && z ? 'street' : 'alley', sx < 0 && x ? 'street' : 'alley'];
    build(corner(34, 66, INNER, INNER), sides(true, true));
    build(corner(78, 32, INNER, 62), sides(true, false));
    ground.push(box(...flat(corner(AW, 62, INNER, INNER)), 'paving'), box(...flat(corner(74, CW, INNER, 62)), 'paving'));
  }
  // Along the crossing's own streets, up to the ones around it. Some carry a tower, so their roofs are where they always were.
  const { x0: ax, z0: az, far } = ALONG;
  for (const [x0, z0, x1, z1, top, sides] of [
    [-30, -far, -AW, -az, 17, ['street', 'street', 'joined', 'alley']], [AW, -far, 30, -az, 20, ['street', 'alley', 'joined', 'street']],
    [-30, az, -AW, far, 20, ['joined', 'street', 'street', 'alley']], [AW, az, 30, far, 17, ['joined', 'alley', 'street', 'street']],
    [-far, -28, -ax, -CW, 20, ['alley', 'joined', 'street', 'street']], [-far, CW, -ax, 28, 17, ['street', 'joined', 'alley', 'street']],
    [ax, -28, far, -CW, 17, ['alley', 'street', 'street', 'joined']], [ax, CW, far, 28, 20, ['street', 'street', 'alley', 'joined']],
  ] as const) houses.push({ x0, z0, x1, z1, top, seed: seed++, quarter: 'old', sides, tower: null, things: [] });
  // Landmarks have their block for themselves. It's cleared at the end, so that the rest of the city is the same with them and without.
  const free = <T,>(list: T[], at: (one: T) => readonly [number, number, number, number]): T[] => list.filter((one) => { const [x0, z0, x1, z1] = at(one); return !lotAt((x0 + x1) / 2, (z0 + z1) / 2); });
  houses.splice(0, houses.length, ...free(houses, (h) => [h.x0, h.z0, h.x1, h.z1]).map((h) => humble(h)));
  open.splice(0, open.length, ...free(open, (o) => o.at));
  // A kind of place that lost its only block to a landmark moves to the largest court, since there are many of those.
  for (const theme of Object.keys(THEMES) as Theme[]) {
    if (open.some((o) => o.theme === theme)) continue;
    const room = ({ at: [x0, z0, x1, z1] }: Open): number => (x1 - x0) * (z1 - z0);
    const court = open.filter((o) => o.kind !== 'parking' && o.theme === 'court').toSorted((a, b) => room(b) - room(a))[0];
    if (court) court.theme = theme;
  }
  // The road is one sheet with a hole in the middle, the blocks lie on it a curb higher.
  const [w, e, n, s] = [ns[0].at, ns[ns.length - 1].at, ew[0].at, ew[ew.length - 1].at];
  for (const [x0, z0, x1, z1] of [[w, n, e, -INNER], [w, INNER, e, s], [w, -INNER, -INNER, INNER], [INNER, -INNER, e, INNER]] as Rect[]) ground.push(box(x0, -0.5, z0, x1, ROAD, z1, 'road'));
  const widened = (list: readonly Street[], a: number, b: number): [number, number] => {
    const [p, q] = [list.find((s) => s.at + s.line === a), list.find((s) => s.at - s.line === b)];
    return [p ? p.at + p.road : a, q ? q.at - q.road : b];
  };
  for (const [x0, z0, x1, z1] of blocks) {
    const [a, c] = widened(ns, x0, x1);
    const [b, d] = widened(ew, z0, z1);
    const lot = lotAt((a + c) / 2, (b + d) / 2);
    if (!lot) { ground.push(box(a, -0.5, b, c, 0, d, 'paving')); continue; }
    // Around a landmark there is only the sidewalk. It brings its own ground.
    const [x, z] = lot.at, [w, h] = lot.half;
    ground.push(box(a, -0.5, b, c, 0, z - h, 'paving'), box(a, -0.5, z + h, c, 0, d, 'paving'), box(a, -0.5, z - h, x - w, 0, z + h, 'paving'), box(x + w, -0.5, z - h, c, 0, z + h, 'paving'));
  }
  // The crossing's own corner blocks get their sidewalk toward the street around them.
  const ring = { w: ns.find((s) => s.at < -INNER && s.at > -INNER - 20)!, e: ns.find((s) => s.at > INNER && s.at < INNER + 20)!, n: ew.find((s) => s.at < -INNER && s.at > -INNER - 20)!, s: ew.find((s) => s.at > INNER && s.at < INNER + 20)! };
  const [wx, ex, nz, sz] = [ring.w.at + ring.w.road, ring.e.at - ring.e.road, ring.n.at + ring.n.road, ring.s.at - ring.s.road];
  for (const [x0, z0, x1, z1] of [
    [wx, nz, -AVENUE.road, -INNER], [AVENUE.road, nz, ex, -INNER], [wx, INNER, -AVENUE.road, sz], [AVENUE.road, INNER, ex, sz],
    [wx, -INNER, -INNER, -CROSS.road], [wx, CROSS.road, -INNER, INNER], [INNER, -INNER, ex, -CROSS.road], [INNER, CROSS.road, ex, INNER],
  ] as Rect[]) ground.push(box(x0, -0.5, z0, x1, 0, z1, 'paving'));

  const cars = newCars();
  const parks = dice(77001);
  // Along every street, from crossing to crossing. The crossing's own streets have theirs already, up to where its houses go on without it.
  const along = (list: readonly Street[], other: readonly Street[], way: 'ns' | 'ew'): void => list.forEach((s, i) => {
    for (let k = 0; k + 1 < other.length; k++) {
      let [from, to] = [other[k].at + other[k].line, other[k + 1].at - other[k + 1].line];
      const inner = s.at === 0 && Math.abs(from + to) < INNER * 2;
      if (inner) { if (from > 0) from = way === 'ns' ? 62 : 74; else to = way === 'ns' ? -62 : -74; }
      for (const side of [-1, 1] as const) {
        curb(furniture, rnd, s, side, way, from, to, i * 3 + k + side, LIKE[quarterAt(way === 'ns' ? s.at : (from + to) / 2, way === 'ns' ? (from + to) / 2 : s.at, height(way === 'ns' ? s.at : (from + to) / 2, way === 'ns' ? (from + to) / 2 : s.at))]);
        parkAlong(cars, parks, s, side, way, from, to);
      }
    }
  });
  along(ns, ew, 'ns');
  along(ew, ns, 'ew');
  // Signals where a street with cars meets another one that is no lane, as `lit` in streets.ts says.
  for (const a of ns) for (const b of ew) if (Math.max(a.road, b.road) > 5 && Math.min(a.road, b.road) > 4.5 && (a.at || b.at) && Math.abs(a.at) < HALF && Math.abs(b.at) < HALF) {
    const [u, v] = [a.road + 0.5, b.road + 4.4];
    furniture.props.push({ file: 'signal', at: [a.at - u, 0, b.at + v], turn: 0 }, { file: 'signal', at: [a.at + u, 0, b.at - v], turn: 180 }, { file: 'signal', at: [a.at + a.line - 0.4, 0, b.at + b.road + 0.5], turn: 90 }, { file: 'signal', at: [a.at - a.line + 0.4, 0, b.at - b.road - 0.5], turn: -90 });
  }
  parkCrossing(cars);
  // Over the streets around the crossing goes a railway. Nothing stands in its legs, and no car comes down through it: those stay where they are.
  furniture.props = furniture.props.filter(({ file, at }) => { const r = file === 'tree' ? 0.9 : Math.max(0.3, (FOOT[file]?.[0] ?? 0.4) * 0.9); return !railTakes(at[0], at[2], r) && !ropewayTakes(at[0], at[2], r); });
  // One light at each crossing carries the speakers for the evening tune.
  furniture.props.push(...furniture.props.filter(({ file, turn }) => file === 'signal' && turn === 0).map(({ at }): Prop => ({ file: 'chimepole', at, turn: (Math.round(at[0] * 7 + at[2] * 3) % 4) * 90 })));
  furniture.lamps = furniture.lamps.filter(({ x, z }) => !railTakes(x, z, 0.3) && !ropewayTakes(x, z, 0.3));
  // Nor where others drive: there they have parked, and buses go by on the road.
  const drives = (x: number, z: number): boolean => ns.some((s) => s.road > 5 && Math.abs(x - s.at) < s.road) || ew.some((s) => s.road > 5 && Math.abs(z - s.at) < s.road);
  const over = ({ at, steep }: Stop): boolean => !steep && (railOver(at[0], at[2]) || drives(at[0], at[2]));
  cars.landed.push(...cars.stops.filter((s) => over(s) && s.kind !== 'tram').map(({ kind, coat, at, turn }) => ({ kind, coat, at, turn, lit: 0.05 })));
  cars.stops = cars.stops.filter((s) => !over(s));
  // Cars that come down on roofs keep off the landmarks, and off the towers over the crossing.
  const hulls = [
    ...LOTS.flatMap(({ at: [x, z], hulls: list }) => list.map(([a, b, c, d, top]) => [x + a, z + b, x + c, z + d, top] as const)),
    ...TOWERS.map((t) => [t.x - t.w / 2, t.z - t.d / 2, t.x + t.w / 2, t.z + t.d / 2, (t.y ?? 0) + t.h] as const),
  ];
  const all = finish({ ns, ew, blocks, houses, open, ground, ...furniture, cars, hulls, walled: LOTS.flatMap(lotBoxes) });
  // Its stations hang lamps over the street, which have no posts.
  return { ...all, lamps: [...all.lamps, ...railLamps()] };
}

/** What a plan has before anybody lives there. */
export interface Draft { ns: readonly Street[]; ew: readonly Street[]; blocks: readonly Rect[]; houses: House[]; open: readonly Open[]; ground: Box[]; lamps: Lamp[]; props: Prop[]; cars: Cars; /** What else stands there, for cars to keep off, and its walls. */ hulls?: readonly (readonly [x0: number, z0: number, x1: number, z1: number, top: number])[]; walled?: readonly Box[]; spans?: readonly Box[]; /** Whether a place leaves room for a way that has to stay open. */ free?: (x: number, z: number, room: number) => boolean; floods?: readonly Flood[] }
/** Fills alleys and empty lots, and puts up everything one can bump into. */
export function finish({ ns, ew, blocks, houses, open, ground, cars, hulls = [], walled = [], spans = [], free, floods, ...furniture }: Draft): Mile {
  // Alleys collect what nobody wants to see from the street.
  for (const h of houses) {
    const r = dice(h.seed * 17 + 5);
    h.sides.forEach((side, i) => {
      if (side !== 'alley') return;
      const [x, z, turn, long] = ([[h.x0, h.z0, 180, h.x1 - h.x0], [h.x1, h.z0, 90, h.z1 - h.z0], [h.x0, h.z1, 0, h.x1 - h.x0], [h.x0, h.z0, -90, h.z1 - h.z0]] as const)[i];
      for (let a = 4 + r() * 8; a < long - 3; a += 7 + r() * 16) {
        const file = stands(h.district ?? LIKE[h.quarter], 'alley', r()), { house, turned } = itemOf(file);
        const [ox, oz] = [[0, -1], [1, 0], [0, 1], [-1, 0]][i].map((k) => k * house);
        const at: Prop['at'] = i % 2 ? [x + ox, 0, z + a] : [x + a, 0, z + oz];
        if (!free || free(at[0], at[2], 1)) furniture.props.push({ file, at, turn: turned ? turn + 180 : turn });
      }
    });
  }
  // Lots without a house: what places.ts makes of them, or cars that wait.
  const pieces: Box[] = [], glows: Glow[] = [];
  for (const o of open) {
    const { at: [x0, z0, x1, z1], kind } = o;
    // Some lots are being built on.
    if (kind === 'parking' && isSite(o.seed)) {
      const s = builds(o);
      furniture.props.push(...s.props);
      furniture.lamps.push(...s.lamps);
      ground.push(...s.ground);
      pieces.push(...s.solids);
      continue;
    }
    if (kind === 'parking') {
      parkLot(cars, o);
      const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
      for (const [lx, lz, turn] of [[x0 + 3, cz + 2.6, 180], [x1 - 3, cz - 2.6, 0], [cx - 2.6, z0 + 3, 90], [cx + 2.6, z1 - 3, -90]] as const) furniture.lamps.push({ x: lx, z: lz, turn, color: 0xdbe8ff });
      ground.push(box(x0 + 0.3, 0, z0 + 0.3, x1 - 0.3, 0.02, z1 - 0.3, 'road'));
      continue;
    }
    const place = placeOf(o);
    furniture.props.push(...place.props);
    furniture.lamps.push(...place.lamps);
    glows.push(...place.glows);
    pieces.push(...place.pieces.flatMap(solidsOf));
    for (const [a, b, c, d] of place.lawns) ground.push(box(a, 0, b, c, 0.1, d, 'leaf'));
  }
  // A wall that looked at a neighbor looks at an empty lot now, and somebody broke windows into it.
  for (const { at: [x0, z0, x1, z1] } of open) houses.forEach((h, i) => {
    const near = (a: number, b: number): boolean => Math.abs(a - b) < 0.2;
    const [overX, overZ] = [h.x0 < x1 - 0.2 && h.x1 > x0 + 0.2, h.z0 < z1 - 0.2 && h.z1 > z0 + 0.2];
    const free = [overX && near(h.z0, z1), overZ && near(h.x1, x0), overX && near(h.z1, z0), overZ && near(h.x0, x1)];
    if (free.some((f, k) => f && h.sides[k] === 'joined')) houses[i] = { ...h, sides: h.sides.map((side, k) => (free[k] && side === 'joined' ? 'alley' : side)) as [Side, Side, Side, Side] };
  });
  parkRoofs(cars, houses, builtOf, [...hulls, ...open.filter((o) => isSite(o.seed)).map(hullOf)]);
  furniture.props.push(...onRoofs(houses, cars.landed));
  // Vending machines stand with their backs to a wall, and a landmark has none there.
  const props: Prop[] = [...furniture.props.filter((p) => !lotAt(p.at[0], p.at[2], 0.2)), ...cars.props, ...furniture.lamps.map(({ x, z, turn }): Prop => ({ file: 'streetlamp', at: [x, 0, z], turn }))];
  const walls = houses.flatMap((h): Box[] => [box(h.x0, -0.5, h.z0, h.x1, h.top, h.z1, h.quarter === 'money' ? 'plaster2' : 'plaster', { hidden: true }), ...coatOf(h), ...(h.ridge ? ridgeOf(h) : rimOf(h)), ...thingBoxes(h.things), ...(h.tower ? towerBoxes(h.tower, builtOf(h.tower)) : [])]);
  return { ns, ew, blocks, houses, open, ...(floods ? { floods } : {}), lamps: furniture.lamps, glows, props, landed: cars.landed, stops: cars.stops, ground, spans, solids: [...ground.filter((b) => !b.soft), ...walls, ...pieces, ...props.flatMap(footOf), ...solidOf(cars), ...walled] };
}
/** How far the fronts of the districts stand out: cast iron columns, air conditioners, balconies. Flat ones have nothing. */
const LOOK_COAT: Record<Exclude<Look, 'mixed'>, number> = { loft: 0.35, brick: 0, timber: 0, pencil: 0.5, stone: 0.3, shed: 0, slab: 0.85 };
/** What its fronts carry over the heads of whoever walks below: balconies, ribs and machines, but not where the next house leans on it. */
function coatOf(h: House): Box[] {
  const out = h.look && h.look !== 'mixed' ? LOOK_COAT[h.look] : COAT[makeOfHouse(h.quarter, h.seed)];
  if (out === 0 || h.top < 7) return [];
  const [n, e, s, w] = h.sides.map((side) => (side === 'joined' ? 0 : out));
  return [box(h.x0 - w, 4.6, h.z0 - n, h.x1 + e, h.top - 0.4, h.z1 + s, 'plaster', { hidden: true })];
}
/** A box's corners from a rectangle of ground. */
function flat([x0, z0, x1, z1]: Rect): [number, number, number, number, number, number] { return [x0, -0.5, z0, x1, 0, z1]; }

const known = new Map<number, Built>();
/** What a tower is made of, worked out once. */
export function builtOf(t: Tower): Built {
  let b = known.get(t.seed);
  if (!b) known.set(t.seed, (b = built(t)));
  return b;
}

let whole: Mile | null = null;
/** The mile. It takes a moment to lay out, so only whoever goes there asks for it. */
export const mile = (): Mile => (whole ??= lay());

