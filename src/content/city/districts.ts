import type { Name } from '../mile/names.ts';
import type { Quarter } from '../mile/plan.ts';
import type { Theme } from '../mile/places.ts';
import type { Trade } from '../mile/trades.ts';
import type { Tower } from '../night.ts';

/**
 * The parts of the city. Each is a set of rules for src/content/city/tile.ts: how wide its streets are, how its blocks are cut, how high and in
 * what it is built, and what people do there. The numbers come from docs/CITY-DATA.md, where Manhattan and Tokyo were measured, and
 * docs/WORLD.md says how to add one.
 */
export type DistrictId = 'mid' | 'finance' | 'lofts' | 'garden' | 'shita' | 'neon' | 'works' | 'heights' | 'park';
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
};

/**
 * The city from above, one letter for every 400 meters, north on top. The sea is `~`, and `M` is the square mile with the crossing in its middle,
 * which has a plan of its own.
 */
const CHART = `
~hhhhhhhhsssssssssswww~~
hhhhhhhhhsssssssssssww~~
hhhhhhhhhsssssssssssww~~
hhhhhhhhhhssssssssssww~~
hhhhhhhhhhsssssssssswww~
hhhhhPPhhmmkkksssssswww~
~hhhhPPmmmmkkkksssswwww~
~hhhcPPmmmmkkkkssswwwww~
~cccccmmmmmkkkkssswwwwww
~cccccmmmmmmkkkmsswwwwww
~ccccccmmmMMMMmmmswwwwww
~ccccccmmmMMMMmmmmwwwwww
~~cccccmmmMMMMmmmlllwwww
~~cccccccmMMMMmmllllwwww
~~cccccccmmmmmmlllllwww~
~~~cccclllmmmmlllllllww~
~~~ccllllllmmlllllllwww~
~~~~lllllllfffffllllww~~
~~~~~lllllfffffffllll~~~
~~~~~~lllffffffffflll~~~
~~~~~~~llfffffffffll~~~~
~~~~~~~~ffffffffffl~~~~~
~~~~~~~~~ffffffff~~~~~~~
~~~~~~~~~~fffff~~~~~~~~~`.trim().split('\n');
const LETTERS: Record<string, DistrictId> = { h: 'heights', s: 'shita', w: 'works', m: 'mid', k: 'neon', c: 'garden', l: 'lofts', f: 'finance', P: 'park' };

/** Tiles on each side, and how wide one is. */
export const TILES = 24, TILE = 400;
/** Half of a side of everything. */
export const CITY_HALF = (TILES * TILE) / 2;
/** What lies on a tile: a part of the city, the square mile, or the sea. */
export function landAt(i: number, j: number): DistrictId | 'mile' | 'sea' {
  const c = CHART[j]?.[i] ?? '~';
  return c === '~' ? 'sea' : c === 'M' ? 'mile' : LETTERS[c];
}
/** How many square miles of it are land. */
export const LAND = (CHART.join('').replaceAll('~', '').length * TILE * TILE) / 2_589_988;
