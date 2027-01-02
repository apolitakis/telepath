import { isSite } from './sites.ts';
import { onSide } from './fronts.ts';
import { HALF, mile, type House, type Quarter, type Street } from './plan.ts';
import { THEMES, type Theme } from './places.ts';
import { CALLED } from './trades.ts';

/** What places are called. Every name is written in both languages, as on the street signs: docs/WORLD.md, Words. */
export interface Name { en: string; ja: string }

const DIGITS = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
/** 1 to 199 the way a Japanese street sign writes them. */
export const kanji = (n: number): string => `${n >= 200 ? DIGITS[Math.floor(n / 100)] : ''}${n >= 100 ? '百' : ''}${n % 100 >= 20 ? DIGITS[Math.floor((n % 100) / 10)] : ''}${n % 100 >= 10 ? '十' : ''}${DIGITS[n % 10]}`;
const nth = (n: number): string => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;

/** Avenues from the middle outward, first to the east, then to the west. */
const AVENUES: readonly (readonly [string, string])[] = [
  ['Crossing', '交差'], ['Lantern', '提灯'], ['Canal', '運河'], ['Plum', '梅'], ['Mercer', 'マーサー'], ['Crane', '鶴'], ['Harbor', '港'], ['Ludlow', 'ラドロー'], ['Willow', '柳'], ['Orchard', '果樹'], ['Dragon', '龍'],
  ['Battery', '砲台'], ['Pine', '松'], ['Liberty', '自由'], ['Bell', '鐘'], ['Ferry', '渡し'], ['Fox', '狐'], ['Garden', '庭'], ['Silver', '銀'], ['Bridge', '橋'], ['Iron', '鉄'],
];

const order = (list: readonly Street[], s: Street): number => list.indexOf(s) - list.findIndex((o) => o.at === 0);
/** Avenues run north and south and have names. Streets run east and west and count up toward the north from the fiftieth, which is the crossing's. */
export function streetName(way: 'ns' | 'ew', s: Street): Name {
  const { ns, ew } = mile();
  if (way === 'ew') {
    const n = 50 - order(ew, s);
    return { en: `${nth(n)} Street`, ja: `${kanji(n)}丁目` };
  }
  const k = order(ns, s);
  const [en, ja] = AVENUES[(k > 0 ? k * 2 - 1 : -k * 2) % AVENUES.length];
  return s.road > 6 ? { en: `${en} Avenue`, ja: `${ja}大通り` } : { en: `${en} ${s.road < 4 ? 'Lane' : 'Street'}`, ja: `${ja}${s.road < 4 ? '小路' : '通り'}` };
}

/** The street that somewhere lies on, or the nearest one. */
export function streetAt(x: number, z: number): { way: 'ns' | 'ew'; street: Street; far: number } {
  const { ns, ew } = mile();
  let best: { way: 'ns' | 'ew'; street: Street; far: number } | null = null;
  for (const [way, list, v] of [['ns', ns, x], ['ew', ew, z]] as const) for (const street of list) {
    const far = Math.abs(street.at - v) - street.line;
    if (!best || far < best.far) best = { way, street, far };
  }
  return best!;
}
/** A house number and a street, as on a letter. Odd ones are on the north and the west side. */
export function address(h: House, side: number, along: number): Name {
  const f = [[h.x1, h.z0, 180], [h.x1, h.z1, 90], [h.x0, h.z1, 0], [h.x0, h.z0, -90]][side] as [number, number, number];
  const [x, z] = onSide([...f, 0], along, 2);
  const { way, street } = streetAt(x, z);
  const n = Math.round(((way === 'ns' ? HALF - z : x + HALF) / 7)) * 2 + ((way === 'ns' ? x < street.at : z < street.at) ? 1 : 2);
  const name = streetName(way, street);
  return { en: `${n} ${name.en}`, ja: `${name.ja}${n}番` };
}

const KINDS: readonly (readonly [string, string])[] = [['Tower', 'タワー'], ['Building', 'ビル'], ['Heights', 'ハイツ'], ['Plaza', 'プラザ'], ['House', '館'], ['Place', 'プレイス']];
/** What a tower is called. */
export function towerName(seed: number, quarter: Quarter): Name {
  const [en, ja] = CALLED[(seed * 37) % CALLED.length];
  const [a, b] = KINDS[quarter === 'money' ? seed % 2 : quarter === 'homes' ? 2 + (seed % 2) : 4 + (seed % 2)];
  return { en: `${en} ${a}`, ja: `${ja}${b}` };
}
/** What a park, a square or a parking lot is called. */
export function openName(seed: number, kind: string, theme: Theme): Name {
  const [en, ja] = CALLED[(seed * 53) % 39];
  const land = THEMES[theme];
  if (isSite(seed)) return { en: `${en} Tower`, ja: `${ja}タワー` };
  return kind === 'parking' ? { en: `${en} Parking`, ja: `${ja}駐車場` } : { en: `${en} ${land.en}`, ja: `${ja}${land.ja}` };
}

/** Parts of the city, by where their name stands on the map. */
export const DISTRICTS: readonly (Name & { x: number; z: number })[] = [
  { en: 'The Crossing', ja: '交差町', x: 0, z: 0 }, { en: 'North Bank', ja: '北銀町', x: -470, z: -430 }, { en: 'Kawabata', ja: '川端', x: 540, z: 330 },
  { en: 'Old Lantern Town', ja: '旧提灯町', x: 480, z: -430 }, { en: 'Foundry Row', ja: '鋳物町', x: -480, z: 520 }, { en: 'Sakura Heights', ja: '桜ヶ丘', x: 60, z: 560 }, { en: 'West Gate', ja: '西門', x: -600, z: 20 },
];
export const districtAt = (x: number, z: number): Name => DISTRICTS.reduce((a, b) => (Math.hypot(a.x - x, a.z - z) <= Math.hypot(b.x - x, b.z - z) ? a : b));

/** Places on the crossing and the towers around it that have a name of their own. */
export const LANDMARKS: readonly (Name & { x: number; z: number; kind: string })[] = [
  { en: 'The Registry', ja: '登記所', kind: 'Records Office', x: -38, z: -22 }, { en: 'Crossing Market Hall', ja: '交差市場', kind: 'Food Hall', x: 47, z: -19 },
  { en: 'Station Square', ja: '駅前広場', kind: 'Square', x: 38, z: 20 }, { en: 'Ludlow Arcade', ja: 'ラドロー商店街', kind: 'Shopping Arcade', x: 38, z: 41 }, { en: 'Crossing Garage', ja: '交差駐車場', kind: 'Parking', x: -38, z: 34 },
  { en: 'Crossing Station', ja: '交差駅', kind: 'Subway Station', x: 0, z: 18 },
];
