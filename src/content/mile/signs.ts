import { CITY_DISTRICTS } from '../city/districts.ts';
import { placed } from '../district.ts';
import { frontsOf, onSide } from './fronts.ts';
import { long, type Face } from './letters.ts';
import { openName } from './names.ts';
import { PHRASES } from './phrases.ts';
import { placeOf } from './places.ts';
import { CANOPY, FLOOR, ON, PLATFORM, STATIONS, STEPS } from '../rail.ts';
import { STAND, STATIONS as ROPEWAY, TURN, WAY, WEST } from '../ropeway.ts';
import { mile, type House, type Mile } from './plan.ts';
import { isSite, siteOf } from './sites.ts';
import { shopsOf, type Shop } from './shops.ts';
import { whole } from './steps.ts';
import { dice } from './tower.ts';
import { TRADES, type Group, type Trade } from './trades.ts';

/** One line of words on a sign. Its middle is in meters from the middle of the sign, up is up. */
export interface Line { text: string; face: Face; x: number; y: number; size: number; way: 'across' | 'down' | 'turned'; /** In the color of the board, for words on a band. */ back?: boolean }
/** Glass tubes on a dark board, a lit box, paint that a lamp shines on, or letters of little lamps that run. */
export type SignKind = 'tubes' | 'box' | 'paint' | 'lamps';
/** A sign over the street, in Japanese and English, as everything in this city is written. */
export interface MileSign {
  at: [number, number, number];
  wide: number;
  high: number;
  /** Where it looks, in degrees: 0 is south, 90 is east. */
  yaw: number;
  kind: SignKind;
  /** The board and the words. */
  back: number;
  ink: number;
  /** A blade that stands out from the wall and is read from both ends of the street. */
  both: boolean;
  /** How far from its edge the wall is. */
  wall: number;
  /** How much of its length is a band in the color of the words, from the top or the left. */
  band: number;
  /** 0 for none, 1 for a line around it, 2 for bulbs that run around it. */
  rim: 0 | 1 | 2;
  lines: Line[];
  power: number;
}

/** Ten inks that neon comes in. No street has one of them only. */
export const NEON = [0xff1f3a, 0xffa01c, 0x20d4ff, 0x35ff8e, 0xff4fc4, 0x4f7dff, 0xffe14a, 0xf2f6ff, 0xff5a1c, 0xa57bff];
type Pair = readonly [back: number, ink: number];
/** How each group of shops puts itself on the street. Weights are of ten: tubes, boxes, paint, lamps. */
const MANNER: Record<Group, { kinds: readonly [number, number, number, number]; faces: readonly Face[]; boards: readonly Pair[]; neon: readonly number[] }> = {
  food: { kinds: [2.6, 4.6, 2.6, 0.2], faces: ['brush', 'serif', 'comic', 'heavy', 'gothic'], boards: [[0xf4f1e6, 0xc3262e], [0xd8322a, 0xfff3d8], [0x1b1a1a, 0xffb43a], [0xffcf2e, 0xa01818], [0x1e2c4c, 0xf4ecd8], [0xfff7e2, 0x2a1712], [0x6e1713, 0xffe9c2]], neon: [0, 1, 8, 6, 2] },
  drinks: { kinds: [6.4, 2.6, 0.8, 0.2], faces: ['serif', 'round', 'brush', 'tube'], boards: [[0x191919, 0xffb43a], [0x2a1030, 0xff8ad0], [0xd81f3c, 0xfff1e2], [0x13233f, 0x6fd3ff], [0xfff3dc, 0x3a1410]], neon: [0, 4, 2, 9, 1, 7] },
  night: { kinds: [6.5, 2, 0, 1.5], faces: ['heavy', 'comic', 'round'], boards: [[0xffe14a, 0xd01f2a], [0x2a1030, 0xff8ad0], [0xe0457b, 0xffffff], [0x101318, 0x7ff0ff], [0xff7d26, 0xffffff]], neon: [4, 9, 2, 0, 6, 3] },
  shops: { kinds: [2, 4.4, 2, 1.6], faces: ['gothic', 'heavy', 'round', 'comic'], boards: [[0xf7f7f2, 0x1c4f9a], [0xffdf2e, 0x17181c], [0xe9f6ff, 0x2456b8], [0x17181c, 0xffffff], [0xd8322a, 0xffffff], [0x0c6a63, 0xf4ffe9]], neon: [2, 5, 6, 7, 1] },
  style: { kinds: [2.4, 3.4, 4, 0.2], faces: ['serif', 'tube', 'gothic'], boards: [[0xf4f2ee, 0x17181c], [0x141517, 0xf2efe8], [0xfff0f4, 0xc13a68], [0x2c3a34, 0xf0e6cf], [0x8a7a68, 0xfffaf0]], neon: [7, 4, 9, 2] },
  daily: { kinds: [0.8, 7, 1.9, 0.3], faces: ['round', 'gothic', 'heavy'], boards: [[0xf7f7f2, 0x0c7a3e], [0x0c7a3e, 0xffffff], [0xff7d26, 0xffffff], [0xffffff, 0x1c4f9a], [0xffffff, 0xd01f2a], [0xffcf2e, 0x1c4f9a]], neon: [3, 2, 1, 7] },
  care: { kinds: [2, 6, 1.8, 0.2], faces: ['round', 'gothic', 'serif'], boards: [[0xf7fbf9, 0x0c8a5a], [0xfff0f4, 0xe0457b], [0xe9f6ff, 0x2456b8], [0x123c2b, 0xc6ffd4], [0xfff7e2, 0x6a3a20]], neon: [3, 4, 2, 7] },
  business: { kinds: [0.8, 5, 3.8, 0.4], faces: ['gothic', 'serif'], boards: [[0xffffff, 0x1c4f9a], [0x1c4f9a, 0xffffff], [0xffe04a, 0x14110a], [0x20262c, 0xe8c25a], [0xf0f1f2, 0x8e1512]], neon: [7, 1, 2] },
};

/** Writes a name and a trade on a board of this size. One language leads, and the other follows smaller. */
export function write(s: { en: string; ja: string; trade?: Trade; floor?: number }, wide: number, high: number, face: Face, rnd: () => number): { lines: Line[]; band: number } {
  const lines: Line[] = [];
  const card = s.trade && TRADES[s.trade];
  const upper = (t: string): string => (rnd() < 0.55 ? t.toUpperCase() : t);
  const jaFirst = rnd() < 0.55;
  const ja = s.ja.replaceAll(' ', '');
  /** As large as it fits into this room, but no larger than `most`. */
  const put = (text: string, x: number, y: number, room: number, most: number, back = false, own: Face = face): number => {
    const size = Math.min(most, room / long(text, own));
    if (size > 0.055) lines.push({ text, face: own, x, y, size, way: 'across', back });
    return size;
  };
  const plain: Face = face === 'brush' || face === 'comic' ? 'gothic' : face;
  if (high > wide * 1.25) {
    // A blade: one character under the other, the other language across its foot, and now and then a round mark on top.
    const marked = high > wide * 2.6 && rnd() < 0.5;
    const band = marked ? (wide * 0.92) / high : 0;
    if (marked) lines.push({ text: ja[0], face, x: 0, y: high / 2 - wide * 0.46, size: wide * 0.62, way: 'across', back: true });
    const foot = wide * 0.3;
    const room = high * (1 - band) - foot - wide * 0.2;
    const mid = high / 2 - high * band - wide * 0.1 - room / 2;
    const down = (text: string, step: number): void => {
      const n = [...text].length;
      const size = Math.min(wide * 0.76, room / (n * step));
      lines.push({ text, face, x: 0, y: mid, size, way: 'down' });
    };
    const short = card && [...ja].length > (high / wide) * 1.5 ? card.ja : ja;
    const en = (card?.en ?? s.en).toUpperCase();
    if (jaFirst || en.length > 12) {
      down(short, 1.06);
      put(en, 0, -high / 2 + foot * 0.62, wide * 0.86, foot * 0.72, false, plain === 'tube' ? 'round' : plain);
    } else if (en.length <= 7) {
      down(en, 0.98);
      put(short, 0, -high / 2 + foot * 0.62, wide * 0.86, foot * 0.72);
    } else {
      const size = Math.min(wide * 0.8, room / long(en, face));
      lines.push({ text: en, face, x: 0, y: mid, size, way: 'turned' });
      put(short, 0, -high / 2 + foot * 0.62, wide * 0.86, foot * 0.72);
    }
    return { lines, band };
  }
  if (wide < high * 2.1) {
    // Nearly square: what it is on top, its name below, and the floor if it is up the stairs.
    const top = jaFirst ? ja : upper(s.en), sub = jaFirst ? upper(s.en) : ja;
    const head = card ? (jaFirst ? card.ja : card.en) : '';
    const band = s.floor ? Math.min(0.3, (high * 0.62) / wide) : 0;
    const x = (band * wide) / 2, room = wide * (1 - band) * 0.88;
    if (s.floor) lines.push({ text: `${s.floor + 1}F`, face: 'gothic', x: -wide / 2 + (band * wide) / 2, y: 0, size: Math.min(high * 0.4, band * wide * 0.72), way: 'across', back: true });
    put(head || top, x, high * (head ? 0.2 : 0.14), room, high * 0.44);
    if (head) put(top, x, -high * 0.16, room, high * 0.22, false, plain);
    put(sub, x, -high * (head ? 0.37 : 0.28), room, high * (head ? 0.15 : 0.26), false, plain);
    return { lines, band };
  }
  const [a, b] = jaFirst ? [ja, upper(s.en)] : [upper(s.en), ja];
  if (wide > high * 4.2 && rnd() < 0.72) {
    // A long board: one language on the left, the other on the right.
    const band = rnd() < 0.34 ? (high * 1.05) / wide : 0;
    const from = -wide / 2 + band * wide + high * 0.2;
    const room = wide / 2 - high * 0.2 - from;
    if (band) lines.push({ text: ja[0], face, x: -wide / 2 + (band * wide) / 2, y: 0, size: high * 0.74, way: 'across', back: true });
    const [la, lb] = [long(a, face), long(b, plain) * 0.62];
    const size = Math.min(high * 0.68, (room - high * 0.3) / (la + lb));
    lines.push({ text: a, face, x: from + (size * la) / 2, y: 0, size, way: 'across' });
    if (size * 0.62 > 0.05) lines.push({ text: b, face: plain, x: from + room - (size * lb) / 2, y: -size * 0.1, size: size * 0.62, way: 'across' });
    return { lines, band };
  }
  const size = put(a, 0, high * 0.13, wide * 0.9, high * 0.56);
  put(b, 0, Math.max(-high * 0.33, high * 0.13 - size * 0.9), wide * 0.84, high * 0.24, false, plain);
  return { lines, band: 0 };
}

const BLADES = [[0.9, 3.2], [1.1, 4.6], [1.3, 6]] as const;
const BOARDS = [[2.4, 0.7], [3.4, 0.9], [5, 1.1]] as const;
const LARGE = [[2.6, 11], [3.2, 16], [7, 2.4], [9, 3]] as const;
/** How many of ten shops hang a blade or a board over their front, besides the board on it. */
const MANY: Record<House['quarter'], number> = { money: 3, homes: 4, old: 7, works: 2.5 };
const manyOf = (h: House): number => (h.district ? CITY_DISTRICTS[h.district].signs : MANY[h.quarter]);

/** From this many on, signs cover whole fronts. */
const LOUD = 8;
type Taken = [side: number, from: number, to: number, y0: number, y1: number];

function* hang(plan: Mile): Generator<void, MileSign[]> {
  const out: MileSign[] = [];
  let last = -1;
  const make = (s: Parameters<typeof write>[0], at: [number, number, number], [wide, high]: readonly [number, number], yaw: number, both: boolean, wall: number, rnd: () => number, power = 1, only?: SignKind): void => {
    const m = MANNER[s.trade ? TRADES[s.trade].group : 'night'];
    let k = rnd() * 10;
    const kind = only ?? (['tubes', 'box', 'paint', 'lamps'] as const)[Math.max(0, m.kinds.findIndex((w) => (k -= w) < 0))];
    const face: Face = kind === 'tubes' ? (rnd() < 0.72 ? 'tube' : m.faces[Math.floor(rnd() * m.faces.length)]) : kind === 'lamps' ? 'dots' : m.faces[Math.floor(rnd() * m.faces.length)];
    // Neighbors never have the same color.
    let hue = m.neon[Math.floor(rnd() * m.neon.length)];
    if (hue === last) hue = (hue + 3) % NEON.length;
    const glows = kind === 'tubes' || kind === 'lamps';
    const [back, ink] = glows ? [0x0c0d10, kind === 'lamps' ? [0xff5a1c, 0x35ff8e, 0xff1f3a][Math.floor(rnd() * 3)] : NEON[hue]] : m.boards[Math.floor(rnd() * m.boards.length)];
    if (glows) last = hue;
    const { lines, band } = write(s, wide, high, face, rnd);
    const rim = kind === 'tubes' ? (s.trade && TRADES[s.trade].group === 'night' && rnd() < 0.4 ? 2 : rnd() < 0.5 ? 1 : 0) : kind === 'box' && rnd() < 0.3 ? 1 : 0;
    out.push({ at, wide, high, yaw, kind, back, ink, both, wall, band: glows ? 0 : band, rim, lines: glows && band ? lines.map((l) => ({ ...l, back: false })) : lines, power });
  };
  const shops = shopsOf(plan);
  const over = new Map<number, Taken[]>();
  let n = 0;
  for (const h of plan.houses) {
    if (++n % 24 === 0) yield;
    const rnd = dice(h.seed * 71 + 13);
    const fronts = frontsOf(h);
    /** What hangs over each side already: from where to where, and how high. */
    const taken: Taken[] = [];
    over.set(h.seed, taken);
    const free = (side: number, from: number, to: number, y0: number, y1: number): boolean => taken.every(([s, a, b, c, d]) => s !== side || from > b || to < a || y0 > d || y1 < c) && !!taken.push([side, from, to, y0, y1]);
    for (const s of shops.get(h.seed) ?? []) {
      const f = fronts[s.side];
      const turn = f[2];
      if (s.floor > 0) {
        // One box over the other beside the stairs, a floor each, as at any station in Tokyo.
        const [wide, high] = [1.15, 0.82];
        const y = 4.35 + (s.floor - 1) * (high + 0.06);
        if (y + high > h.top - 0.3) continue;
        const [x, z] = onSide(f, s.along - 0.55, 0.3 + wide / 2);
        free(s.side, s.along - 0.8, s.along - 0.3, y, y + high);
        make(s, [x, y + high / 2, z], [wide, high], turn + 90, true, 0.3, rnd, s.open ? 1 : 0.15, 'box');
        continue;
      }
      // The board over the window.
      const wide = Math.min(s.wide - 0.45, 3.1);
      const [x, z] = onSide(f, s.along, 0.215);
      make(s, [x, 2.89, z], [wide, 0.48], turn, false, 0, rnd, s.open ? 0.8 : 0.1, rnd() < 0.3 ? 'paint' : 'box');
      const lively = TRADES[s.trade].group === 'night' || TRADES[s.trade].group === 'drinks' ? 1.5 : 1;
      if (rnd() * 10 > manyOf(h) * lively) continue;
      const room = h.top - 4.6, k = Math.floor(rnd() * 3);
      const power = s.open ? 1 : 0.15;
      if (rnd() < 0.6) {
        const size = BLADES[room > 7 ? k : 0];
        if (size[1] > room) continue;
        const along = s.along + s.wide * 0.38, y = 4.4 + rnd() * Math.min(4, room - size[1]);
        if (!free(s.side, along - 0.4, along + 0.4, y, y + size[1])) continue;
        const [bx, bz] = onSide(f, along, 0.35 + size[0] / 2);
        make(s, [bx, y + size[1] / 2, bz], size, turn + 90, true, 0.35, rnd, power);
      } else {
        const size = BOARDS[k];
        if (size[1] > room || s.along + size[0] / 2 > f[3] - 0.2 || s.along - size[0] / 2 < 0.2 || !free(s.side, s.along - size[0] / 2, s.along + size[0] / 2, 4.5, 4.7 + size[1])) continue;
        const [bx, bz] = onSide(f, s.along, 0.3);
        make(s, [bx, 4.6 + size[1] / 2, bz], size, turn, false, 0.12, rnd, power);
      }
    }
    // Now and then something that the whole street can read.
    fronts.forEach((f, side) => {
      if (h.sides[side] !== 'street' || f[3] < 16 || rnd() > 0.022 * manyOf(h) + 0.08) return;
      const k = Math.floor(rnd() * 4), size = LARGE[k];
      const room = h.top - 10 - size[1];
      if (room <= 0) return;
      const along = 3 + size[0] / 2 + rnd() * (f[3] - 6 - size[0]), y = 9.6 + rnd() * room;
      if (!free(side, along - size[0] / 2, along + size[0] / 2, y, y + size[1])) return;
      const own: Shop | undefined = (shops.get(h.seed) ?? []).find((s) => s.side === side && s.open);
      const [en, ja] = PHRASES[Math.floor(rnd() * 32)];
      const [x, z] = onSide(f, along, 0.36);
      make(own && rnd() < 0.55 ? own : { en, ja }, [x, y + size[1] / 2, z], size, f[2], false, 0.2, rnd, 1, rnd() < 0.7 ? 'tubes' : 'box');
    });
  }
  // Where the night is the business, signs climb over each other up the whole front: a bar on every floor, and nobody wants to be overlooked.
  for (const h of plan.houses) {
    if (manyOf(h) < LOUD) continue;
    if (++n % 12 === 0) yield;
    const rnd = dice(h.seed * 101 + 7), mine = (shops.get(h.seed) ?? []).filter((s) => s.open), taken = over.get(h.seed)!;
    frontsOf(h).forEach((f, side) => {
      if (h.sides[side] !== 'street' || f[3] < 5) return;
      const many = Math.round((f[3] * Math.min(h.top - 7, 26)) / (19 + rnd() * 14));
      for (let n = 0; n < many; n++) {
        const blade = rnd() < 0.5, size = blade ? BLADES[Math.floor(rnd() * 3)] : [...BOARDS, LARGE[2]][Math.floor(rnd() * 4)];
        if (size[0] > f[3] - 1 || size[1] > h.top - 9) continue;
        // Low ones are read from the sidewalk, so there are more of them.
        const y = 5.6 + rnd() ** 1.5 * (h.top - 7 - size[1]), along = blade ? 0.6 + rnd() * (f[3] - 1.2) : 0.4 + size[0] / 2 + rnd() * (f[3] - 0.8 - size[0]), half = blade ? 0.45 : size[0] / 2 + 0.1;
        if (taken.some(([s, a, b, c, d]) => s === side && along + half > a && along - half < b && y < d + 0.15 && y + size[1] > c - 0.15)) continue;
        taken.push([side, along - half, along + half, y, y + size[1]]);
        const [en, ja] = PHRASES[Math.floor(rnd() * 32)], who = mine.length && rnd() < 0.8 ? { ...mine[Math.floor(rnd() * mine.length)], floor: 0 } : { en, ja };
        const [x, z] = onSide(f, along, blade ? 0.35 + size[0] / 2 : 0.3);
        make(who, [x, y + size[1] / 2, z], size, blade ? f[2] + 90 : f[2], blade, blade ? 0.35 : 0.12, rnd, 1, rnd() < 0.55 ? 'tubes' : rnd() < 0.15 ? 'lamps' : undefined);
      }
    });
  }
  // The railway's stations: over the roof, for the whole avenue, over every stair, and by name along the platform.
  if (plan === mile()) for (const { name, kanji, side, turn } of STATIONS) {
    const rnd = dice(4100 + side), on = ON[side], who = { en: name, ja: kanji };
    const put = (s: { en: string; ja: string }, a: number, o: number, y: number, size: readonly [number, number], yaw: number, kind: SignKind): void => { const [x, z] = on(a, o); make(s, [x, y, z], size, turn + yaw, false, 0.06, rnd, 1, kind); };
    put(who, 0, CANOPY.near + 0.1, CANOPY.y + 1, [9, 1.5], 0, 'tubes');
    put(who, 0, CANOPY.far - 0.1, CANOPY.y + 1, [9, 1.5], 180, 'tubes');
    for (const k of [-1, 1]) {
      put({ en: 'LOOP LINE', ja: '電車のりば' }, k * (STEPS.to + 0.45), (STEPS.near + STEPS.far) / 2, 3.15, [2.3, 0.66], k * 90, 'box');
      put(who, k * 9, PLATFORM.far - 0.02, FLOOR + 1.72, [2.5, 0.5], 0, 'box');
    }
  }
  // The ropeway: over the front of both roofs, and beside the stairs.
  if (plan === mile()) for (const { at, flip } of ROPEWAY) {
    const rnd = dice(4300 + flip), [ux, uz] = [WAY[0] * flip, WAY[1] * flip], yaw = (TURN * 180) / Math.PI + (flip > 0 ? 0 : 180), name = { en: 'SKYLINE ROPEWAY', ja: 'ロープウェイ' };
    const put = (s: { en: string; ja: string }, a: number, b: number, y: number, size: readonly [number, number], turn: number, kind: SignKind): void => make(s, [at.x + ux * a - uz * b, at.floor + y, at.z + uz * a + ux * b], size, yaw + turn, false, 0.06, rnd, 1, kind);
    put(name, STAND.to + 1.0, 0, STAND.roof + 2.2, [8.4, 1.5], 90, 'tubes');
    put(name, STAND.from - 0.3, 0, STAND.roof + 1.6, [8.4, 1.5], -90, 'tubes');
    put({ en: 'ROPEWAY', ja: 'のりば' }, STAND.from - 0.25, (STAND.stair[0] + STAND.stair[1]) / 2, 2.75, [2.0, 0.62], -90, 'box');
    for (const k of [-1, 1]) put(at === WEST ? { en: 'MIDTOWN EAST', ja: '東口' } : { en: 'SPORTS PARK', ja: '運動公園' }, -1, k * (STAND.wide - 0.9), 3.1, [3.0, 0.62], k > 0 ? 180 : 0, 'box');
  }
  // Building sites: what will stand there, on the cloth, and a warning over the offices.
  if (plan === mile()) for (const o of plan.open) {
    if (!isSite(o.seed)) continue;
    const s = siteOf(o), rnd = dice(o.seed * 19 + 3), put = (w: { en: string; ja: string }, u: number, y: number, v: number, size: readonly [number, number], kind: SignKind, yaw = 0): void => { const [x, z] = placed(s.x, s.z, s.turn, u, v); make(w, [x, y, z], size, s.turn + yaw, false, 0.1, rnd, 1, kind); };
    const wide = Math.min(13, s.w * 1.1), building = { en: 'UNDER CONSTRUCTION', ja: '工事中' };
    put(openName(o.seed, o.kind, o.theme), s.side * 1.2, s.wrap - 4.4, s.frame[3] + 1.16, [wide, wide * 0.3], 'tubes');
    put(building, -s.side * (s.w - 9.4), 4.0, s.d - 0.44, [4.6, 1.5], 'box');
    put(building, -s.side * (s.w - 4), 2.1, s.d - 0.24, [3.0, 0.8], 'box');
  }
  // What a place calls itself, where it faces the street.
  for (const o of plan.open) {
    if (o.kind === 'parking') continue;
    const rnd = dice(o.seed * 19 + 3), name = openName(o.seed, o.kind, o.theme);
    for (const p of placeOf(o).pieces) {
      const a = (p.turn * Math.PI) / 180;
      const put = (s: { en: string; ja: string }, off: number, y: number, size: readonly [number, number], kind: SignKind, both = false): void => make(s, [p.x + Math.sin(a) * off, y, p.z + Math.cos(a) * off], size, p.turn + (both ? 90 : 0), both, 0.1, rnd, 1, kind);
      if (p.kind === 'nets') put(name, p.d / 2 + 0.55, 4.2, [Math.min(12, p.w * 0.6), 1.3], 'tubes');
      else if (p.kind === 'bathhouse') { put({ en: 'BATH', ja: 'ゆ' }, p.d / 2 + 1.5, 3.9, [3.4, 1], 'tubes'); out.push({ at: [p.x + p.w * 0.31, p.h * 1.9, p.z - p.d / 2 - 0.45], wide: 1.5, high: 6, yaw: 0, kind: 'tubes', back: 0x0c0d10, ink: NEON[0], both: false, wall: 0.1, band: 0, rim: 0, power: 1, lines: [{ text: '銭湯ゆ', face: 'round', x: 0, y: 0, size: 1.35, way: 'down' }] }); }
      else if (p.kind === 'wheel') put(name, p.d / 2 + 0.1, 3.4, [9, 1.5], 'lamps');
      else if (p.kind === 'carousel') put({ en: 'CAROUSEL', ja: '回転木馬' }, p.w / 2 + 0.3, 5.6, [5, 0.9], 'tubes');
      else if (p.kind === 'shed' && p.h > 1) put(name, p.d / 2 + 0.12, 1.95, [2.4, 0.5], 'paint');
      else if (p.kind === 'stall') { const [en, ja] = STALLS[p.seed % 8]; put({ en, ja }, p.d / 2 + 0.5, 2.62, [Math.min(2.6, p.w * 0.82), 0.42], 'box'); }
      else if (p.kind === 'nobori') {
        // Cloth on a pole, read from both ends of the way. Its colors are those of `nobori` in src/render/dress/shrine.ts.
        const text = PRAYERS[p.seed % PRAYERS.length], [back, ink] = NOBORI[p.seed % 5], wide = p.w - 0.16, high = p.h * 0.5, size = Math.min(wide * 0.84, (high * 0.94) / text.length);
        for (const k of [-1, 1]) out.push({ at: [p.x + p.w / 2 + 0.01, p.h * 0.57, p.z + k * 0.04], wide, high, yaw: k > 0 ? 0 : 180, kind: 'paint', back, ink, both: false, wall: 0, band: 0, rim: 0, power: 1, lines: Array.from(text, (c, i) => ({ text: c, face: 'brush', x: 0, y: ((text.length - 1) / 2 - i) * (high * 0.94) / text.length, size, way: 'across' })) });
      }
      else if (p.kind === 'clock' && p.h > 10) put(name, 0.5, 3.2, [3.6, 0.8], 'paint');
    }
  }
  return out;
}
/** What people ask for, on the banners of a shrine: the fox god's name, luck, fortune, and what there is to drink. */
const PRAYERS = ['稲荷大明神', '開運', '福', '稲荷大明神', '甘酒', '神楽', '夢', '稲荷大明神', '夜市'];
/** Cloth and ink. */
export const NOBORI: readonly (readonly [cloth: number, ink: number])[] = [[0xb02418, 0xe8e2d2], [0xe2dccb, 0xa8281c], [0x24407a, 0xe8e2d2], [0xb02418, 0xe8e2d2], [0x2c5a44, 0xe8e2d2]];
/** What the eight kinds of stalls sell, in the order of `wares` in src/render/dress/places.ts. */
const STALLS: readonly (readonly [string, string])[] = [['Yakitori', '焼き鳥'], ['Goldfish', '金魚'], ['Masks', 'お面'], ['Fruit', '果物'], ['Cotton Candy', '綿菓子'], ['Dumplings', '餃子'], ['Skewers', '串焼き'], ['Pinwheels', '風車']];
const all = new WeakMap<Mile, MileSign[]>();
/** All signs of the square mile, or of another tile. */
export function mileSigns(plan: Mile = mile()): readonly MileSign[] {
  return all.get(plan) ?? whole(signsIn(plan));
}
/** The same in small steps. */
export function* signsIn(plan: Mile): Generator<void, readonly MileSign[]> {
  const list = all.get(plan) ?? (yield* hang(plan));
  all.set(plan, list);
  return list;
}
