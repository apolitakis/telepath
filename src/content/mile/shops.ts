import { beside, COMMON } from './affinity.ts';
import { frontsOf, onSide } from './fronts.ts';
import { CITY_DISTRICTS } from '../city/districts.ts';
import { LEANING } from '../city/sidewalks.ts';
import { mile, type House, type Mile, type Quarter } from './plan.ts';
import { whole } from './steps.ts';
import { dice } from './tower.ts';
import { CALLED, TRADE_IDS, TRADES, type Trade } from './trades.ts';

/** One shop: a front on the street, or a name on the sign of whoever is up the stairs. */
export interface Shop {
  trade: Trade;
  en: string;
  ja: string;
  /** The house and its side, and the middle of the front along that side. */
  house: number;
  side: number;
  along: number;
  wide: number;
  /** In the world, on the line of the wall. */
  x: number;
  z: number;
  turn: number;
  /** 0 is the street. */
  floor: number;
  open: boolean;
  seed: number;
}

/** How wide a shop is. Tokyo's are 8 meters for a whole house, and most houses here hold several. */
const UNIT = 3.5;
/** How many fronts a house of this length has. */
export const units = (long: number): number => Math.max(1, Math.floor(long / UNIT));
/** Which of them are doors to the stairs: every fourth. The names over them are those of the floors above. */
export const stairsOf = (h: House, long: number): number[] => Array.from({ length: units(long) }, (_, i) => i).filter((i) => units(long) > 1 && i % 4 === h.seed % 4);
/** What a part of the city has more or less of than the two cities together. See docs/CITY-DATA.md. */
type Taste = Partial<Record<Trade, number>>;
const TASTE: Record<Quarter, Taste> = {
  money: { bank: 4, lawyer: 4, cafe: 1.6, deli: 1.8, jewelry: 2, bags: 2, hotel: 2, gym: 1.5, sweets: 1.5, garage: 0, metalwork: 0, tattoo: 0.2, vintage: 0.2, hobby: 0.4, butcher: 0.2, bikes: 0.3, laundry: 0.4 },
  homes: { laundry: 2.5, grocer: 2, pharmacy: 1.6, vet: 2.5, bakery: 1.6, hair: 1.4, dentist: 1.5, florist: 2, hardware: 1.5, konbini: 1.5, liquor: 1.6, club: 0.3, garage: 0.4, metalwork: 0.1, bank: 0.7 },
  old: { ramen: 2.4, izakaya: 2, bar: 1.5, curry: 2, books: 2, records: 2.5, tattoo: 2.5, vintage: 2, karaoke: 2, hobby: 1.8, electronics: 1.8, tea: 1.8, butcher: 2, grocer: 1.3, bank: 0.3, lawyer: 0.3, realtor: 0.5, garage: 0.5 },
  works: { garage: 9, metalwork: 12, hardware: 4, bikes: 3, gallery: 4, livehouse: 3, club: 2.5, beer: 3, printer: 4, furniture: 3, washoku: 0.5, boutique: 0.2, jewelry: 0.1, bank: 0.2, lawyer: 0.2, hotel: 0.3, cosmetics: 0.2 },
};
/** How many of ten fronts are a shop that is open, and how many keep their shutters down. The rest are doors and bare walls. */
const LIT: Record<Quarter, number> = { money: 0.5, homes: 0.6, old: 0.74, works: 0.3 };

/** The same for a house anywhere in the city. */
const tasteOf = (h: House): Taste => (h.district ? CITY_DISTRICTS[h.district].taste : TASTE[h.quarter]);
const litOf = (h: House): number => (h.district ? CITY_DISTRICTS[h.district].shops : LIT[h.quarter]);

const NEAR = 40;
/** How far a street of one trade goes from its middle. At 300 meters, nothing is left of a cluster in either city. */
const REACH = 52;

/** The middles of streets that are known for something, by the cells they reach into. Only trades that gather have any: the book street, the guitar street. */
function nuclei(houses: readonly House[]): Map<string, { k: number; x: number; z: number; much: number }[]> {
  const out = new Map<string, { k: number; x: number; z: number; much: number }[]>();
  const rnd = dice(4711 + houses.length);
  const some = houses.filter((h) => h.sides.includes('street') && !lobbyAt(h));
  if (some.length === 0) return out;
  const whole = some.length * 7;
  TRADE_IDS.forEach((id, k) => {
    const own = beside(id)[k];
    if (own < 2.6) return;
    const wanted = (COMMON[id] / 1000) * whole / 9;
    for (let n = 0, tries = 0; n < wanted && tries < wanted * 12; tries++) {
      const h = some[Math.floor(rnd() * some.length)];
      if (rnd() * 3 > (tasteOf(h)[id] ?? 1) || rnd() > wanted - n) continue;
      n++;
      const [x, z] = [(h.x0 + h.x1) / 2, (h.z0 + h.z1) / 2];
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
        const key = `${Math.floor(x / NEAR) + i} ${Math.floor(z / NEAR) + j}`;
        if (!out.has(key)) out.set(key, []);
        out.get(key)!.push({ k, x, z, much: Math.min(60, own * 4.5) });
      }
    }
  });
  return out;
}

/**
 * Gives every front a shop, one after the other down each street. What stands within 40 meters already makes some kinds likelier, by as much
 * as it does in Manhattan and Tokyo, and so book shops find each other, and karaoke finds the bars.
 */
export function* fill({ houses, props }: Pick<Mile, 'houses' | 'props'>): Generator<void, Map<number, Shop[]>> {
  const out = new Map<number, Shop[]>();
  const grid = new Map<string, Shop[]>();
  const cell = (x: number, z: number): string => `${Math.floor(x / NEAR)} ${Math.floor(z / NEAR)}`;
  const streets = nuclei(houses);
  const blocked = atWalls(props);
  const chance = new Float32Array(TRADE_IDS.length);
  const pull = new Float32Array(TRADE_IDS.length);
  const choose = (x: number, z: number, taste: Taste, floor: number, rnd: () => number): Trade => {
    pull.fill(0);
    const near: { s: Shop; far: number }[] = [];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of grid.get(cell(x + i * NEAR, z + j * NEAR)) ?? []) {
      const far = Math.hypot(s.x - x, s.z - z);
      if (far < NEAR) near.push({ s, far });
    }
    near.sort((a, b) => a.far - b.far);
    for (const { s, far } of near.slice(0, 7)) {
      const row = beside(s.trade);
      const much = 0.3 * (1 - far / (NEAR * 1.6));
      for (let k = 0; k < pull.length; k++) pull[k] += Math.log(row[k]) * much;
    }
    for (const s of streets.get(cell(x, z)) ?? []) {
      const far = Math.hypot(s.x - x, s.z - z);
      if (far < REACH) pull[s.k] = Math.max(pull[s.k], 0) + Math.log(s.much) * (1 - 0.5 * (far / REACH) ** 2);
    }
    let sum = 0;
    TRADE_IDS.forEach((id, k) => {
      const { up } = TRADES[id];
      chance[k] = COMMON[id] ** 0.72 * (taste[id] ?? 1) * (floor > 0 ? up : 1 - up) * Math.exp(Math.min(4.6, pull[k]));
      sum += chance[k];
    });
    let at = rnd() * sum;
    for (let k = 0; k < chance.length; k++) if ((at -= chance[k]) <= 0) return TRADE_IDS[k];
    return 'konbini';
  };
  // Down the streets, so that a cluster grows along one.
  const order = houses.toSorted((a, b) => Math.floor(a.x0 / 120) - Math.floor(b.x0 / 120) || a.z0 - b.z0);
  let n = 0;
  for (const h of order) {
    if (++n % 12 === 0) yield;
    const mine: Shop[] = [];
    const rnd = dice(h.seed * 53 + 29);
    frontsOf(h).forEach((f, side) => {
      if (h.sides[side] !== 'street' || lobbyAt(h)) return;
      const n = units(f[3]), doors = stairsOf(h, f[3]);
      const wide = f[3] / n;
      for (let i = 0; i < n; i++) {
        const stairs = doors.includes(i);
        const floors = Math.min(5, Math.floor((h.top - 4.2) / 3));
        for (const floor of stairs ? Array.from({ length: floors }, (_, k) => k + 1) : [0]) {
          if (rnd() > (floor ? 0.55 : litOf(h))) continue;
          const along = (i + 0.5) * wide;
          const [x, z] = onSide(f, along, 0);
          if (floor === 0 && blocked(x, z)) continue;
          const trade = choose(x, z, tasteOf(h), floor, rnd);
          const card = TRADES[trade];
          const [en, ja] = CALLED[Math.floor(rnd() * CALLED.length)];
          const [a, b] = card.names[Math.floor(rnd() * card.names.length)];
          const shop: Shop = { trade, en: a.replace('*', en), ja: b.replace('*', ja), house: h.seed, side, along, wide, x, z, turn: f[2], floor, open: rnd() < card.late * 0.75 + (litOf(h) > 0.9 ? 0.6 : 0.25), seed: h.seed * 64 + side * 16 + i };
          mine.push(shop);
          const key = cell(x, z);
          if (!grid.has(key)) grid.set(key, []);
          grid.get(key)!.push(shop);
        }
      }
    });
    out.set(h.seed, mine);
  }
  return out;
}

/** What leans on the walls and came first: nobody opens a shop behind a row of vending machines. */
function atWalls(props: Mile['props']): (x: number, z: number) => boolean {
  const at = new Map<string, [number, number, number][]>();
  for (const { file, at: [x, , z] } of props) if (LEANING.has(file)) {
    const key = `${Math.floor(x / 4)} ${Math.floor(z / 4)}`;
    at.set(key, [...(at.get(key) ?? []), [x, z, LEANING.get(file)!]]);
  }
  return (x, z) => [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => (at.get(`${Math.floor(x / 4) + i} ${Math.floor(z / 4) + j}`) ?? []).some(([a, b, far]) => Math.hypot(a - x, b - z) < far)));
}

/** Three of five towers in the money quarter have a hall of glass instead of shops. */
export const lobbyAt = (h: House): boolean => h.quarter === 'money' && h.seed % 5 < 3;

const all = new WeakMap<Mile, Map<number, Shop[]>>();
/** Every shop of the mile, or of another tile, by the seed of its house. */
export function shopsOf(plan: Mile = mile()): Map<number, Shop[]> {
  return all.get(plan) ?? whole(shopsIn(plan));
}
/** Those of a plan if somebody has asked for them before. */
export const shopsKnown = (plan: Mile): Map<number, Shop[]> | undefined => all.get(plan);
/** The same in small steps, for a city that is built while you move through it. */
export function* shopsIn(plan: Mile): Generator<void, Map<number, Shop[]>> {
  const map = all.get(plan) ?? (yield* fill(plan));
  all.set(plan, map);
  return map;
}

