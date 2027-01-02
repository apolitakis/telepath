import { dice } from '../mile/tower.ts';
import type { Name } from '../mile/names.ts';
import type { Quarter } from '../mile/plan.ts';
import type { Theme } from '../mile/places.ts';
import type { Trade } from '../mile/trades.ts';
import type { Tower } from '../night.ts';
import { crossing, shore } from './rivers.ts';
import { streetsIn } from './streets.ts';

/**
 * The parts of the city. Each is a set of rules for src/content/city/tile.ts: how wide its streets are, how its blocks are cut, how high and in
 * what it is built, and what people do there. The numbers come from docs/CITY-DATA.md, where Manhattan and Tokyo were measured, and
 * docs/WORLD.md says how to add one.
 */
export type DistrictId = 'mid' | 'finance' | 'lofts' | 'garden' | 'shita' | 'neon' | 'works' | 'heights' | 'park' | 'airport' | 'docks';
/** What a house is built of, which decides its walls, its windows and its roof. */
export type Look = 'loft' | 'brick' | 'timber' | 'pencil' | 'stone' | 'shed' | 'slab' | 'mixed';
type Span = readonly [from: number, to: number];

export interface District extends Name {
  id: DistrictId;
  /** What it is modeled on, for whoever works on it. */
  after: string;
  /** Between two streets that run north, and between two that run east, in meters. */
  block: readonly [x: Span, z: Span];
  /** Half a road and the sidewalk next to it, of its narrow streets and of its wide ones, and how many of ten are wide. */
  narrow: readonly [road: number, walk: number];
  wide: readonly [road: number, walk: number];
  many: number;
  /** Its streets meet the next ones at an angle of their own, as in a town that nobody planned. */
  crooked?: boolean;
  /** How wide and how deep a lot is. Two rows of them stand back to back. */
  lot: readonly [front: Span, deep: number];
  /** How often two neighbors leave a gap, and how wide it is. */
  gap: readonly [often: number, Span];
  /** How many of a hundred lots have no house on them. */
  empty: number;
  looks: readonly Look[];
  quarter: Quarter;
  floors: Span;
  /** How often a house carries a tower, how high, and how it is built. */
  tower?: { often: number; high: Span; plans: readonly NonNullable<Tower['plan']>[] };
  /** What it has more of than other parts, as a factor. */
  taste: Partial<Record<Trade, number>>;
  /** How many of ten fronts are a shop, and how many of ten of those hang a large sign. */
  shops: number;
  signs: number;
  /** What its open lots are. */
  places: readonly Theme[];
  /** The color of its street lamps. */
  lamp: number;
  /** On the map. */
  ink: string;
}

const TOUR: readonly Theme[] = ['court', 'chess', 'fountain', 'play', 'figure', 'plots'];

export const CITY_DISTRICTS: Record<DistrictId, District> = {
  mid: {
    id: 'mid', en: 'Midtown', ja: '中町', after: 'Midtown Manhattan and Shinjuku, and the square mile in the middle',
    block: [[74, 104], [72, 102]], narrow: [4.8, 3.6], wide: [7, 5], many: 3.3, lot: [[16, 30], 34], gap: [0.35, [2.6, 4]], empty: 5,
    looks: ['mixed', 'stone', 'brick', 'pencil'], quarter: 'homes', floors: [4, 12], tower: { often: 0.3, high: [60, 190], plans: ['curtain', 'stepped', 'homes', 'twins', 'stack', 'drum', 'frame'] },
    taste: { hotel: 1.6, gym: 1.4, deli: 1.5, korean: 1.4 }, shops: 0.6, signs: 4, places: TOUR, lamp: 0xffe6cc, ink: '#2b2f38',
  },
  finance: {
    id: 'finance', en: 'Old Battery', ja: '旧砲台', after: 'the Financial District and Marunouchi: towers that touch the clouds over streets older than any of them',
    block: [[44, 92], [40, 84]], narrow: [3.1, 2.3], wide: [5.5, 4.5], many: 2, crooked: true, lot: [[29, 52], 36], gap: [0.16, [3, 5]], empty: 5,
    looks: ['stone', 'stone', 'mixed'], quarter: 'money', floors: [7, 14], tower: { often: 0.72, high: [130, 360], plans: ['stepped', 'stepped', 'curtain', 'spire', 'stepped', 'drum', 'twins'] },
    taste: { lawyer: 7, bank: 7, deli: 3, sweets: 2, hotel: 2, bags: 1.5, karaoke: 0.1, hobby: 0.1, vintage: 0.1, garage: 0, metalwork: 0, butcher: 0.1, grocer: 0.4, tattoo: 0.1 }, shops: 0.36, signs: 1, places: ['figure', 'clock', 'fountain', 'chess', 'arch'], lamp: 0xffcf96, ink: '#39332b',
  },
  lofts: {
    id: 'lofts', en: 'Canalside', ja: '運河町', after: 'Tribeca: wide cobbled streets and cast iron warehouses of five to eight floors, with galleries where the cotton was',
    block: [[62, 88], [110, 168]], narrow: [5.2, 3.6], wide: [7.5, 5], many: 2.5, lot: [[17, 27], 32], gap: [0.1, [3, 5]], empty: 5,
    looks: ['loft', 'loft', 'loft', 'brick'], quarter: 'works', floors: [5, 8], tower: { often: 0.03, high: [60, 120], plans: ['frame', 'stack'] },
    taste: { gallery: 9, furniture: 6, cinema: 3, cocktails: 2, cafe: 1.5, bakery: 1.5, boutique: 2, gym: 1.5, garage: 0.3, metalwork: 0.6, karaoke: 0.1, club: 0.5 }, shops: 0.42, signs: 1.4, places: ['figure', 'court', 'skate', 'plots', 'chess'], lamp: 0xffd2a0, ink: '#33302a',
  },
  garden: {
    id: 'garden', en: 'High Garden', ja: '高庭', after: 'Chelsea and the High Line: brick row houses with stoops, long blocks, and a railway that became a park',
    block: [[172, 236], [58, 66]], narrow: [4.4, 4.2], wide: [7, 5.5], many: 3, lot: [[7.5, 12.5], 24], gap: [0.04, [2, 3]], empty: 3,
    looks: ['brick', 'brick', 'brick', 'loft'], quarter: 'homes', floors: [3, 6], tower: { often: 0.02, high: [45, 80], plans: ['homes', 'stepped'] },
    taste: { gallery: 7, cafe: 2, bakery: 2.2, florist: 3, vet: 2, bar: 1.5, gym: 2, laundry: 1.6, vintage: 1.6, bank: 0.4, karaoke: 0.2, garage: 0.3 }, shops: 0.34, signs: 1.5, places: ['plots', 'play', 'court', 'chess', 'fountain', 'plots'], lamp: 0xffc98a, ink: '#33272a',
  },
  shita: {
    id: 'shita', en: 'Lower Town', ja: '下町', after: 'Yanaka, Kappabashi and Shin-Okubo: wooden houses of two floors, lanes as wide as a door is high, a shrine on every corner',
    block: [[36, 56], [30, 44]], narrow: [2.1, 1.5], wide: [4.2, 2.6], many: 1.7, crooked: true, lot: [[6.5, 11], 15], gap: [0.42, [0.8, 1.6]], empty: 5,
    looks: ['timber', 'timber', 'timber', 'pencil', 'timber'], quarter: 'old', floors: [1, 3],
    taste: { ramen: 2.6, izakaya: 2.6, washoku: 2.4, tea: 4, sweets: 3, hardware: 3, butcher: 2.4, grocer: 2, liquor: 2, laundry: 1.8, acupuncture: 2, bikes: 2, bank: 0.1, lawyer: 0.1, club: 0.1, deli: 0.2, boutique: 0.4 }, shops: 0.38, signs: 1.6, places: ['fox', 'fox', 'play', 'plots', 'stalls', 'fox', 'bath'], lamp: 0xffb870, ink: '#3a2f22',
  },
  neon: {
    id: 'neon', en: 'Kagura', ja: '神楽町', after: 'Kabukicho, Akihabara and Times Square: narrow houses with a bar on every floor, and signs over signs',
    block: [[58, 82], [48, 66]], narrow: [2.9, 2.4], wide: [6.5, 5], many: 2.6, lot: [[8.5, 15], 24], gap: [0.3, [0.9, 1.8]], empty: 4,
    looks: ['pencil', 'pencil', 'pencil', 'mixed'], quarter: 'old', floors: [6, 12], tower: { often: 0.07, high: [80, 170], plans: ['stack', 'drum', 'curtain'] },
    taste: { karaoke: 7, club: 7, bar: 3.4, cocktails: 3, hobby: 5, electronics: 5, theatre: 5, hotel: 3.4, ramen: 2, korean: 2.4, massage: 2, phones: 2, bank: 0.3, vet: 0.1, laundry: 0.2, hardware: 0.1, garage: 0 }, shops: 0.92, signs: 10, places: ['stalls', 'stalls', 'batting', 'market', 'clock'], lamp: 0xe8ecff, ink: '#3a2438',
  },
  works: {
    id: 'works', en: 'Ironworks', ja: '鉄工町', after: 'the docks of Kawasaki and Red Hook: halls with saw-toothed roofs, tanks, chimneys and cranes, and no one on the street',
    block: [[120, 190], [90, 150]], narrow: [5.5, 2.8], wide: [7.5, 3.5], many: 3, lot: [[34, 62], 48], gap: [0.5, [4, 9]], empty: 9,
    looks: ['shed', 'shed', 'shed', 'loft'], quarter: 'works', floors: [1, 3], tower: { often: 0.03, high: [50, 90], plans: ['frame'] },
    taste: { garage: 12, metalwork: 16, hardware: 5, beer: 4, livehouse: 4, club: 3, boutique: 0, jewelry: 0, cosmetics: 0, lawyer: 0.1, bank: 0.1, hotel: 0.1 }, shops: 0.16, signs: 1.2, places: ['skate', 'court', 'stalls'], lamp: 0xff9d4a, ink: '#2c2a26',
  },
  heights: {
    id: 'heights', en: 'Hikari Heights', ja: '光ヶ丘', after: 'Takashimadaira and the towers of the Lower East Side: long slabs of flats in green courts, all with the same windows',
    block: [[128, 180], [118, 168]], narrow: [4.6, 4], wide: [7, 5.5], many: 3.5, lot: [[48, 76], 46], gap: [1, [12, 22]], empty: 12,
    looks: ['slab', 'slab', 'slab', 'mixed'], quarter: 'homes', floors: [9, 15], tower: { often: 0.2, high: [70, 130], plans: ['homes'] },
    taste: { grocer: 3, laundry: 3, dentist: 2, pharmacy: 2, vet: 2, konbini: 2, hair: 1.6, club: 0, cocktails: 0.3, lawyer: 0.3, gallery: 0.1 }, shops: 0.28, signs: 0.8, places: ['play', 'court', 'play', 'plots', 'fountain', 'sports'], lamp: 0xe2f0ff, ink: '#242e30',
  },
  park: {
    id: 'park', en: 'Commons', ja: '中央公園', after: 'Central Park and Yoyogi',
    block: [[180, 200], [180, 200]], narrow: [3, 2], wide: [3, 2], many: 0, lot: [[40, 50], 40], gap: [0, [0, 0]], empty: 100, looks: ['brick'], quarter: 'homes', floors: [1, 2], taste: {}, shops: 0, signs: 0,
    places: ['garden', 'shrine', 'sports', 'pagoda', 'arch', 'fair'], lamp: 0xffe6cc, ink: '#17352a',
  },
  // These two have a plan of their own, see airport.ts and docks.ts. The rules for streets count for nothing there.
  airport: {
    id: 'airport', en: 'Tsubame Airport', ja: '燕空港', after: 'Haneda and LaGuardia: an island of concrete with a runway as long as it is',
    block: [[180, 200], [180, 200]], narrow: [3, 2], wide: [3, 2], many: 0, lot: [[40, 50], 40], gap: [0, [0, 0]], empty: 100, looks: ['slab'], quarter: 'works', floors: [1, 2], taste: {}, shops: 0, signs: 0,
    places: ['court'], lamp: 0xe8f0ff, ink: '#27313a',
  },
  docks: {
    id: 'docks', en: 'East Docks', ja: '東埠頭', after: 'the container terminals of Oi and Newark',
    block: [[180, 200], [180, 200]], narrow: [3, 2], wide: [3, 2], many: 0, lot: [[40, 50], 40], gap: [0, [0, 0]], empty: 100, looks: ['shed'], quarter: 'works', floors: [1, 2], taste: {}, shops: 0, signs: 0,
    places: ['court'], lamp: 0xffb060, ink: '#3a3024',
  },
};

/**
 * The city from above, one letter for every 400 meters, north on top: `~` is the sea, `#` land, and `M` the square mile with the crossing in its
 * middle, which has a plan of its own. `A` is the airport on its island, and `D` are the docks.
 */
const CHART = `
~#####################~~
######################~~
######################~~
######################~~
#######################~
#######################~
~######################~
~######################~
~#######################
~#######################
~#########MMMM##########
~#########MMMM##########
~~########MMMM##########
~~########MMMM##########
~~#####################~
~~~###################DD
~~~###################DD
~~~~##################DD
~~~~~################~~~
AAAAA~###############~~~
AAAAA~~~############~~~~
AAAAA~~~###########~~~~~
~~~~~~~~~########~~~~~~~
~~~~~~~~~~#####~~~~~~~~~`.trim().split('\n');

/** Tiles on each side, and how wide one is. */
export const TILES = 24, TILE = 400;
/** Half of a side of everything. */
export const CITY_HALF = (TILES * TILE) / 2;
const letter = (i: number, j: number): string => CHART[j]?.[i] ?? '~';
/** Where the Commons begin in the west, by rows of tiles from `north` on. In the south and the east lie the brook and the Sumi River. */
const COMMONS = { north: 5, west: [-2400, -3200, -2800, -2800] };
/** The parts between the two rivers, from north to south. No water parts them: they meet along a border that jumps from block to block. */
const INNER: readonly DistrictId[] = ['shita', 'neon', 'mid', 'finance'];
/** Roughly how far south each of them goes, as a line from the Sumi River in the west to the Iron River in the east. */
const BORDERS: readonly (readonly (readonly [x: number, z: number])[])[] = [
  [[-1500, -2200], [-1150, -2650], [-700, -3000], [-250, -2600], [200, -2800], [700, -2350], [1250, -2450], [1700, -3050], [2200, -2850], [2700, -2500]],
  [[-1850, -1000], [-1450, -1250], [-1050, -1650], [-500, -1300], [-50, -1150], [500, -1450], [1050, -1800], [1600, -1300], [2000, -1150], [2400, -1600]],
  [[-2100, 2250], [-1500, 1950], [-950, 1450], [-350, 1750], [200, 2150], [700, 1750], [1200, 1300], [1700, 1600], [2150, 2250], [2700, 1950]],
];
/** Where such a line runs, moved by up to `jump` meters. */
function borderAt(n: number, x: number): number {
  const p = BORDERS[n], k = Math.max(0, Math.min(p.length - 2, p.findIndex(([a]) => a > x) - 1)), [a, b] = [p[k], p[k + 1]];
  return a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0])));
}
const innerAt = (x: number, z: number, jump = 0): DistrictId => INNER[BORDERS.findLastIndex((_, n) => z >= borderAt(n, x) + jump) + 1];

/** The part of the city at a place, as the rivers and the rough borders have it. */
function roughly(x: number, z: number): DistrictId {
  const [i, j] = [Math.floor((x + CITY_HALF) / TILE), Math.floor((z + CITY_HALF) / TILE)], c = letter(i, j);
  if (c === 'A') return 'airport';
  if (c === 'D') return 'docks';
  if (x < crossing('sumi', z)) {
    if (z < crossing('brook', x)) return j >= COMMONS.north && x > (COMMONS.west[j - COMMONS.north] ?? -2800) ? 'park' : 'heights';
    return z < crossing('cotton', x) ? 'garden' : 'lofts';
  }
  return x > crossing('iron', z) ? 'works' : innerAt(x, z);
}

/** A tile on such a border: its streets, and who has each block. */
interface Mixed { grid: DistrictId; ns: readonly number[]; ew: readonly number[]; own: readonly DistrictId[] }
const mixed = new Map<number, Mixed | null>();
const count = (of: (x: number, z: number) => DistrictId, i: number, j: number): DistrictId[] => {
  const many = new Map<DistrictId, number>();
  for (let a = 0.5; a < 20; a++) for (let b = 0.5; b < 20; b++) {
    const [x, z] = [i * TILE - CITY_HALF + (a * TILE) / 20, j * TILE - CITY_HALF + (b * TILE) / 20], id = of(x, z);
    if (shore(x, z) > 12) many.set(id, (many.get(id) ?? 0) + 1);
  }
  return [...many].filter(([, n]) => n > 3).toSorted((a, b) => b[1] - a[1]).map(([id]) => id);
};
function mixedOn(i: number, j: number): Mixed | null {
  const key = j * TILES + i, had = mixed.get(key);
  if (had !== undefined) return had;
  const c = letter(i, j), inner = c === '#' ? count(roughly, i, j).filter((id) => INNER.includes(id)) : [];
  // Every column of blocks may jump across the border by itself, so a tile close to it can have a share of both.
  const close = inner.length > 0 && [0, 1, 2, 3, 4].some((a) => BORDERS.some((_, n) => Math.abs(borderAt(n, i * TILE - CITY_HALF + a * 100) - (j + 0.5) * TILE + CITY_HALF) < TILE / 2 + JUMP));
  let out: Mixed | null = null;
  if (close) {
    const [grid] = inner, { ns, ew } = streetsIn(i, j, grid), own: DistrictId[] = [];
    for (let b = 0; b + 1 < ew.length; b++) for (let a = 0; a + 1 < ns.length; a++) {
      const rnd = dice(i * 7919 + a * 104_729 + 3)();
      own.push(innerAt((ns[a].at + ns[a + 1].at) / 2, (ew[b].at + ew[b + 1].at) / 2, (rnd - 0.5) * 2 * JUMP));
    }
    out = { grid, ns: ns.map((s) => s.at), ew: ew.map((s) => s.at), own };
  }
  mixed.set(key, out);
  return out;
}
/** How far north or south of its line a border may jump. */
const JUMP = 85;

/**
 * The part of the city at a place on land. Rivers are borders, and no part lies on both sides of one. Between the two large rivers the border runs
 * along streets, block by block. The square mile counts as Midtown.
 */
export function districtAt(x: number, z: number): DistrictId {
  const id = roughly(x, z);
  if (!INNER.includes(id)) return id;
  const m = mixedOn(...tileOf(x, z));
  if (!m) return id;
  const at = (list: readonly number[], v: number): number => { let k = 0; while (k + 2 < list.length && v >= list[k + 1]) k++; return k; };
  return m.own[at(m.ew, z) * (m.ns.length - 1) + at(m.ns, x)];
}
const tileOf = (x: number, z: number): [i: number, j: number] => [x, z].map((v) => Math.max(0, Math.min(TILES - 1, Math.floor((v + CITY_HALF) / TILE)))) as [number, number];
/** Whose streets run at a place. On each side of a river a tile has one grid, and where parts meet without water they share it. */
export function gridAt(x: number, z: number): DistrictId {
  const id = roughly(x, z);
  return INNER.includes(id) ? mixedOn(...tileOf(x, z))?.grid ?? id : id;
}
const [shared, grids] = [new Map<number, readonly DistrictId[]>(), new Map<number, readonly DistrictId[]>()];
/** The parts of the city that have a share of a tile, the one with the largest first. */
export function districtsOn(i: number, j: number): readonly DistrictId[] {
  const key = j * TILES + i;
  let list = shared.get(key);
  if (!list) shared.set(key, (list = count(districtAt, i, j)));
  return list;
}
/** The grids of streets on a tile, the largest first: more than one only where a river runs through. */
export function gridsOn(i: number, j: number): readonly DistrictId[] {
  const key = j * TILES + i;
  let list = grids.get(key);
  if (!list) grids.set(key, (list = count(gridAt, i, j)));
  return list;
}
/** What lies on a tile: a part of the city, the one with the largest share if there are several, the square mile, or the sea. */
export function landAt(i: number, j: number): DistrictId | 'mile' | 'sea' {
  const c = letter(i, j);
  return c === '~' ? 'sea' : c === 'M' ? 'mile' : districtsOn(i, j)[0];
}
/** How many square miles of it are land. */
export const LAND = (CHART.join('').replaceAll('~', '').length * TILE * TILE) / 2_589_988;
