import type { IslandHouse, Shop } from '../../content/island/index.ts';
import { SHOPS } from '../../lab/art/grow/city.ts';
import { dice } from '../../lab/art/grow/kit.ts';
import { sidesOf, type Side } from './house.ts';

/**
 * Who stands where on a house's street walls, and what each of them looks like. Nothing here draws: the walls and frames (shopfront.ts) and the
 * glass and lettering of a tile (lettering.ts) both read the same plan, so that they always agree.
 */

/** How the ground floor is built. */
export type Look = 'wood' | 'alu' | 'glass' | 'dark' | 'deli' | 'bright' | 'garage' | 'plain' | 'shut' | 'vacant';
/** What stands behind the glass. */
export type Stock = 'shelves' | 'bottles' | 'clothes' | 'tables' | 'counter' | 'salon' | 'gym' | 'art' | 'washers' | 'flowers' | 'bread' | 'cases' | 'none';
export type Band = 'painted' | 'box' | 'channel' | 'plate' | 'none';

export interface Unit {
  /** From here to here along the wall, without its piers, in meters. */
  x0: number; x1: number;
  shop: Shop | null;
  look: Look; stock: Stock; seed: number;
  /** Where the door is: its left edge, and how wide. */
  door: [x: number, wide: number];
  frame: number; tile: number; back: number;
  band: Band; board: number; ink: number; face: number;
  /** The awning's cloth, and its stripe, or null. */
  awning: [cloth: number, stripe: number | null] | null;
  blade: boolean; gold: boolean;
  /** What the sign says, empty for nothing. */
  name: string;
}
export interface Stretch { side: Side; long: number; /** How much of the wall is the ground floor, in meters. */ high: number; units: Unit[]; /** Doors into the house, where no shop is. */ doors: number[] }

/** Faces in lettering.ts: 0 grotesque, 1 condensed, 2 serif, 3 script, 4 sign painter's slab. */
const GROUP: Record<string, string> = {};
for (const [group, trades] of Object.entries({
  food: 'washoku italian chinese grill mexican burger sushi korean curry southeast ramen izakaya',
  deli: 'deli grocer konbini butcher', cafe: 'cafe tea bakery sweets', bar: 'bar cocktails beer club karaoke livehouse',
  clear: 'bank pharmacy phones electronics clinic dentist realtor lawyer acupuncture printer', laundry: 'laundry',
  fashion: 'clothes boutique shoes bags jewelry cosmetics eyewear vintage camera', salon: 'hair nails massage tattoo', gym: 'gym dojo',
  art: 'gallery museum', goods: 'books records hobby instruments gifts crafts fabric furniture hardware florist vet tobacco liquor bikes metalwork',
  garage: 'garage', plain: 'church school office station locker', stay: 'hotel theatre cinema',
})) for (const t of trades.split(' ')) GROUP[t] = group;
/** What a sign says when the name can't be written in our letters. */
const WORD: Record<string, string> = { food: 'RESTAURANT', deli: 'DELI GROCERY', cafe: 'CAFE', bar: 'BAR', clear: 'PHARMACY', laundry: 'LAUNDROMAT', fashion: 'FASHION', salon: 'SALON', gym: 'FITNESS', art: 'GALLERY', goods: 'GENERAL STORE', stay: 'HOTEL', garage: 'GARAGE' };

const LETTERS = /[^A-Za-z0-9 &'.,\-/!+#:()$ÀÁÂÃÄÅÇÈÉÊËÌÍÎÏÑÒÓÔÕÖØÙÚÛÜàáâãäåçèéêëìíîïñòóôõöøùúûüýÿŌōŪū·•]/gu;
/** A name as a sign painter would take it: our letters only, without the branch and the slogan, and no longer than a sign holds. */
export function signName(raw: string, most = 24): string {
  let s = raw.normalize('NFKC').replace(/[’‘`´]/g, "'").replace(/[“”"]/g, '').replace(/[–—|]/g, '-').replace(LETTERS, ' ').replace(/\s+/g, ' ').trim();
  s = s.replace(/\s*\([^)]*\)?/g, '').replace(/\s+-\s.*$/, '').replace(/[,:]\s.*$/, '').replace(/,?\s+(inc|llc|corp|ltd)\.?$/i, '');
  s = s.replace(/^[-.,&/' ]+|[-,&/ ]+$/g, '').trim();
  if (s.length > most) {
    const cut = s.slice(0, most + 1);
    s = cut.slice(0, cut.lastIndexOf(' ') > 5 ? cut.lastIndexOf(' ') : most).replace(/[-,&/ ]+$|\s+(and|of|the|at|in|by)$/i, '');
  }
  return s.replace(/[^A-Za-zÀ-ÿ0-9]/g, '').length < 2 ? '' : s;
}

const WOODS = [0x1f3a2c, 0x5a1f1c, 0x1c2540, 0x151515, 0xd8cfb8, 0x6a4a30, 0x27474a];
const METALS = [0xb9bcbc, 0x8e9294, 0x2a2c2e, 0x4a4036];
const DARKS = [0x18191a, 0x22302a, 0x3a211c, 0x202838];
const TILES = [0x8a8478, 0x3a3c3e, 0xc9c2b2, 0x6a4a3c, 0x2e4a44, 0x7a2f28];
const AWNINGS: [number, number | null][] = [[0x1f4a34, null], [0x8c2a24, null], [0x1f2c52, null], [0x18191b, null], [0x1f4a34, 0xd8d0b8], [0x8c2a24, 0xe0d8c4], [0x5a1f2a, null], [0x22355a, 0xd0d4d8]];
/** Boards and what is written on them. */
const PAINTED: [board: number, ink: number][] = [[0x1e3b2c, 0xe6cf8a], [0x4c1815, 0xf0e2b8], [0x141b33, 0xe8e4d8], [0x121212, 0xd9b45c], [0xe4dcc4, 0x2a1c14], [0x17383c, 0xf2e6c4]];
const BOXES: [board: number, ink: number][] = [[0xf2efe4, 0xb3261c], [0xf2efe4, 0x17437a], [0xeeeade, 0x14623a], [0xc23026, 0xfff4e0], [0x1c4e8c, 0xffffff], [0xf4d23c, 0x201810], [0x14161a, 0xffffff], [0x1c6b45, 0xfffbe8]];
const NEON = [0xfff2d8, 0xffffff, 0xff5040, 0x60d8ff, 0xffc060, 0x7cffa0];

/** The wall of a room: warm, cool or white, by what is sold. */
function backOf(group: string, rnd: () => number): number {
  if (group === 'laundry' || group === 'clear' || group === 'art') return [0xe8ecec, 0xf0f0e8, 0xdfe6ee][Math.floor(rnd() * 3)];
  if (group === 'bar') return [0x6a3a24, 0x4a2a34, 0x2c3a38][Math.floor(rnd() * 3)];
  if (group === 'food') return [0xc08a54, 0x9a5a40, 0xcfa878, 0x7a6a50][Math.floor(rnd() * 4)];
  return [0xe6d4ac, 0xd8c8a8, 0xe8e0cc, 0xc4b49a][Math.floor(rnd() * 4)];
}
const STOCK: Record<string, Stock> = { food: 'tables', deli: 'shelves', cafe: 'counter', bar: 'bottles', clear: 'counter', laundry: 'washers', fashion: 'clothes', salon: 'salon', gym: 'gym', art: 'art', goods: 'shelves', stay: 'counter' };

function dress(u: Unit, h: IslandHouse, k: number): void {
  const shop = u.shop!, rnd = dice(u.seed * 131 + 17), pick = <T>(l: readonly T[]): T => l[Math.floor(rnd() * l.length)];
  const group = GROUP[shop.trade] ?? 'goods', wide = u.x1 - u.x0;
  u.back = backOf(group, rnd);
  u.stock = shop.trade === 'florist' ? 'flowers' : shop.trade === 'bakery' ? 'bread' : shop.trade === 'jewelry' || shop.trade === 'eyewear' ? 'cases' : shop.trade === 'liquor' ? 'bottles' : STOCK[group] ?? 'none';
  u.tile = pick(TILES);
  const vacant = shop.trade === 'vacant';
  if (vacant) u.look = rnd() < 0.55 ? 'vacant' : 'shut';
  else if (!shop.open) u.look = 'shut';
  else if (group === 'garage') u.look = 'garage';
  else if (group === 'plain') u.look = 'plain';
  else if (group === 'deli') u.look = 'deli';
  else if (group === 'laundry' || group === 'clear') u.look = 'bright';
  else if (group === 'bar' || group === 'food') u.look = pick(['dark', 'dark', 'wood', 'wood', 'glass', 'alu']);
  else u.look = pick(h.year > 0 && h.year < 1930 ? ['wood', 'wood', 'alu', 'glass', 'dark'] : ['alu', 'alu', 'glass', 'glass', 'dark']);
  u.frame = u.look === 'wood' ? pick(WOODS) : u.look === 'dark' ? pick(DARKS) : u.look === 'glass' ? pick([0x2a2c2e, 0xb9bcbc]) : pick(METALS);
  const doorWide = Math.min(1.05, wide * 0.4), where = rnd();
  u.door = [where < 0.35 ? u.x0 + 0.06 : where < 0.7 ? u.x1 - 0.06 - doorWide : (u.x0 + u.x1 - doorWide) / 2, doorWide];
  if (u.look === 'plain') return;
  if (u.name === '' && !vacant) u.name = WORD[group] ?? '';
  if (vacant) {
    u.name = '';
    return;
  }
  const r = rnd();
  u.band = group === 'stay' ? 'box' : group === 'food' || group === 'bar' || group === 'cafe' ? (r < 0.45 ? 'painted' : r < 0.6 ? 'box' : r < 0.85 ? 'channel' : 'plate')
    : group === 'deli' ? (r < 0.75 ? 'box' : 'painted') : group === 'clear' ? (r < 0.55 ? 'channel' : 'box') : group === 'laundry' ? 'box'
      : group === 'fashion' || group === 'art' ? (r < 0.45 ? 'channel' : r < 0.7 ? 'painted' : 'plate') : (r < 0.35 ? 'painted' : r < 0.65 ? 'box' : r < 0.8 ? 'channel' : 'plate');
  if (u.look === 'wood' && (u.band === 'box' || u.band === 'channel')) u.band = 'painted';
  const [board, ink] = u.band === 'box' ? pick(BOXES) : u.band === 'painted' ? pick(PAINTED) : u.band === 'plate' ? pick([[0x8f9294, 0x16181a], [0x2a2c30, 0xe8e8e8], [0x5a5148, 0xf0e6d0]] as const) : [pick([0x1c1d20, 0x3a3c40, 0x5a4a3a, 0xc8c4b8]), pick(NEON)];
  u.board = board;
  u.ink = u.band === 'channel' && board === 0xc8c4b8 ? 0x8a2018 : ink;
  // 0 grotesque, 1 condensed, 2 serif, 3 script, 4 sign painter.
  u.face = u.band === 'painted' ? pick(group === 'food' || group === 'bar' || group === 'cafe' ? [2, 2, 3, 4] : [2, 2, 4, 1]) : u.band === 'box' ? pick([0, 0, 1, 1, 4]) : u.band === 'plate' ? pick([0, 1, 2]) : pick(group === 'fashion' ? [0, 2, 2, 3] : [0, 1, 1, 3, 2]);
  const often = group === 'deli' ? 0.7 : group === 'food' || group === 'cafe' ? 0.5 : group === 'bar' || group === 'goods' || group === 'salon' || group === 'fashion' ? 0.22 : u.shop!.trade === 'hotel' ? 0.6 : 0;
  if (rnd() < often && u.look !== 'shut' && u.look !== 'garage') u.awning = AWNINGS[(h.id + k * 3) % AWNINGS.length];
  u.blade = !u.awning && rnd() < 0.2 && wide > 3;
  u.gold = u.look !== 'shut' && u.look !== 'bright' && rnd() < (u.look === 'wood' ? 0.5 : 0.18);
}

/** A wall lower than this holds no shop front. */
const LOW = 3.6;
const plans = new WeakMap<IslandHouse, Map<string, Stretch>>();
export const keyOf = (tier: number, ring: number, i: number): string => `${tier}/${ring}/${i}`;

/** Every street wall of a house that has a shop on it, by tier, ring and wall. */
export function storesOf(h: IslandHouse): Map<string, Stretch> {
  let plan = plans.get(h);
  if (plan) return plan;
  plans.set(h, (plan = new Map()));
  if (!h.fronts.length) return plan;
  interface Bit { s0: number; s1: number; shop: Shop; who: number }
  const walls: { key: string; side: Side; long: number; bits: Bit[] }[] = [];
  h.tiers.forEach((t, n) => {
    if (t.y0 >= 1) return;
    for (const side of sidesOf(h, t)) {
      if (side.joined || side.toward !== 0 || side.y1 - side.y0 < LOW) continue;
      const { a, b } = side, long = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / long, uz = (b[1] - a[1]) / long;
      const bits: Bit[] = [];
      let who = 0;
      for (const f of h.fronts) {
        const l = Math.hypot(f.x1 - f.x0, f.z1 - f.z0) || 1, fx = (f.x1 - f.x0) / l, fz = (f.z1 - f.z0) / l;
        for (const shop of f.shops) {
          who++;
          // The data walks its walls the other way round than a house does.
          if (ux * fx + uz * fz > -0.9) continue;
          const ends = [shop.along, shop.along + shop.wide].map((d) => {
            const px = f.x0 + fx * d - h.x - a[0], pz = f.z0 + fz * d - h.z - a[1];
            return [px * ux + pz * uz, Math.abs(px * uz - pz * ux)];
          });
          if (ends.some(([, off]) => off > 1.5)) continue;
          const s0 = Math.max(0, Math.min(ends[0][0], ends[1][0])), s1 = Math.min(long, Math.max(ends[0][0], ends[1][0]));
          if (s1 - s0 > 1.4) bits.push({ s0, s1, shop, who });
        }
      }
      if (bits.length) walls.push({ key: keyOf(n, side.ring, side.i), side, long, bits: bits.toSorted((p, q) => p.s0 - q.s0) });
    }
  });
  // A shop that turns a corner puts its name on the longer side.
  const main = new Map<number, Bit>();
  for (const w of walls) for (const bit of w.bits) {
    const had = main.get(bit.who);
    if (!had || bit.s1 - bit.s0 > had.s1 - had.s0) main.set(bit.who, bit);
  }
  let k = 0;
  for (const { key, side, long, bits } of walls) {
    const units: Unit[] = [], doors: number[] = [];
    let end = 0;
    for (const bit of bits) {
      const from = Math.max(bit.s0, end);
      if (bit.s1 - from < 1.4) continue;
      // Each keeps a pier's half on both sides.
      const u: Unit = { x0: from + 0.18, x1: bit.s1 - 0.18, shop: bit.shop, look: 'plain', stock: 'none', seed: (h.id + bit.who * 97) % 100003, door: [0, 0], frame: 0, tile: 0, back: 0, band: 'none', board: 0, ink: 0, face: 0, awning: null, blade: false, gold: false, name: main.get(bit.who) === bit && GROUP[bit.shop.trade] !== 'plain' ? signName(bit.shop.name) : '' };
      dress(u, h, k++);
      // Only one side says who it is.
      if (main.get(bit.who) !== bit) Object.assign(u, { name: '', band: u.band === 'none' ? 'none' : 'painted', blade: false, gold: false });
      units.push(u);
      end = bit.s1;
    }
    if (!units.length) continue;
    // The way up to the flats is in the widest gap.
    const gaps = [[0, units[0].x0 - 0.18], ...units.map((u, i) => [u.x1 + 0.18, i + 1 < units.length ? units[i + 1].x0 - 0.18 : long])];
    const [g0, g1] = gaps.toSorted((p, q) => q[1] - q[0] - (p[1] - p[0]))[0];
    if (g1 - g0 >= 1.6) doors.push((g0 + g1) / 2);
    plan.set(key, { side, long, high: Math.min(side.y1 - side.y0, SHOPS), units, doors });
  }
  return plan;
}
