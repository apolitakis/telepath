import { FIRM_TURN, FLAT_TURN, TV_OWNERS } from '../../lab/art/grow/glass.ts';
import { dice } from '../../lab/art/grow/kit.ts';
import { likeOf, mannerOfKind } from '../../lab/art/grow/newyork/index.ts';

/**
 * What is in a room behind a tower's window. The glass draws every room of the city flat, from a few numbers out of its seed. This takes the
 * same numbers, so the real room has the same lamp, the same color on its walls and the same curtains, and then furnishes it.
 */
type P3 = readonly [x: number, y: number, z: number];

/** What people do in rooms. How each looks is in tenants.ts. */
export const CLIPS = ['type', 'think', 'call', 'talk', 'present', 'window', 'waves', 'scroll', 'watch', 'plays', 'cook', 'eat', 'kneel', 'naps', 'dance', 'paces'] as const;
export type Clip = (typeof CLIPS)[number];
/** Somebody in a room: which of the four who were scanned, and what they are doing. */
export interface Tenant { who: number; at: P3; turn: number; clip: Clip; /** Seconds they are ahead of the clock. */ from: number; coat: number }

/** One thing in a room: what it is, where it stands (right, up, in from the window), its turn in degrees with 0 facing the window, its size and its paint. */
export interface Piece { what: string; at: P3; turn: number; size: P3; tint: number; /** Which of the boxes is its own, so that it throws no shade on itself. */ box: number }
/** Something large enough to keep light off the floor: its middle and half its size. */
export interface Block { mid: P3; half: P3 }
export interface Room {
  wide: number; high: number; deep: number;
  office: boolean;
  /** Its lamp: how bright, and 0 to 1 from warm to cold. */
  lamp: number; tone: number;
  light: P3;
  /** What the glass's own drawing knows it by. */
  own: P3;
  walls: P3;
  /** 0 carpet, 1 boards, 2 concrete, 3 tiles. */
  floor: number; floorTint: P3;
  /** Kind of ceiling: 0 panels, 1 lines, 2 spots, 3 tubes under pipes, 4 a lamp of its own. */
  ceiling: number;
  bulb: P3;
  pieces: Piece[];
  blocks: Block[];
  tenants: Tenant[];
  /** The television, if there is one and it's on: where its picture is, and how strong. */
  tv: readonly [...P3, number] | null;
}
/** Blocks that fit into one row of the picture that the shaders read. */
export const MOST_BLOCKS = 10;

/** The same numbers as `h3` in the shaders. */
export function h3(x: number, y: number, z: number): [number, number, number] {
  const m = (v: number): number => (Math.imul(v + 32768, 1664525) + 1013904223) >>> 0;
  let [a, b, c] = [m(x), m(y), m(z)];
  a = (a + Math.imul(b, c)) >>> 0;
  b = (b + Math.imul(c, a)) >>> 0;
  c = (c + Math.imul(a, b)) >>> 0;
  a = (a ^ (a >>> 16)) >>> 0;
  b = (b ^ (b >>> 16)) >>> 0;
  c = (c ^ (c >>> 16)) >>> 0;
  a = (a + Math.imul(b, c)) >>> 0;
  b = (b + Math.imul(c, a)) >>> 0;
  c = (c + Math.imul(a, b)) >>> 0;
  return [(a >>> 8) / 16777216, (b >>> 8) / 16777216, (c >>> 8) / 16777216];
}
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const mix3 = (a: P3, b: P3, t: number): P3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const fract = (x: number): number => x - Math.floor(x);
const warmth = (t: number): P3 => mix3(mix3([1, 0.6, 0.27], [1, 0.82, 0.62], smooth(0, 0.5, t)), [0.8, 0.92, 1], smooth(0.5, 1, t));
const mood = (a: number, b: number): P3 => (a > 0.033 ? [1, 1, 1] : b < 0.3 ? [1.3, 0.25, 0.75] : b < 0.55 ? [0.25, 0.8, 1.2] : b < 0.8 ? [1.4, 0.3, 0.2] : [0.4, 1.1, 0.6]);

/** Everybody thinks again about their lamp now and then, at a moment of their own. */
const again = (was: number, moment: number, turn: number, seconds: number): number => fract(was + 0.618034 * Math.floor(seconds / turn + fract(moment * 7.31)));

/** Which bays of a floor belong to one room, and its lamp. `kind` 0 is an office. The same as `roomLight` in glass.ts. */
export function lampOf(kind: number, i: number, j: number, seed: number, awake: number, seconds = 0): { first: number; span: number; lamp: number; tone: number; own: P3 } {
  const level = h3(j, 13, seed);
  if (kind === 0) {
    const span = 3 + Math.floor(level[0] * 6);
    const shift = Math.floor(level[1] * 40);
    const firm = Math.floor((i + shift) / span);
    const own = h3(firm, j, seed + 3);
    const on = level[2] <= awake * 0.45 || again(own[0], own[1], FIRM_TURN, seconds) <= awake * 0.75;
    const lamp = Math.max(on ? mix(0.35, 1, own[1]) : 0, own[2] >= 0.5 ? 0.018 : 0);
    return { first: firm * span - shift, span, lamp, tone: mix(0.72, own[2], 0.75), own };
  }
  const pane = h3(i, j, seed);
  const own = h3(i, j, seed + 7);
  return { first: i, span: 1, lamp: kind !== 2 && again(pane[0], pane[2], FLAT_TURN, seconds) <= awake ? mix(0.18, 1, pane[1] * pane[1]) : 0, tone: pane[2] < 0.62 ? pane[2] * 0.62 : 0.55 + 0.45 * own[2], own };
}

const FABRICS = [0x6f5a48, 0x3f4f5f, 0x7a3a34, 0x4d5b45, 0x8a7a5c, 0x36343c, 0x9a8f82, 0x5a4a66, 0xa06a3a, 0x2f5a5c];
const WOODS = [0xb08a5e, 0x8a6442, 0x5f432d, 0xc9ab80, 0x3b2c22, 0xd8d2c6];

const BACKED = new Set(['records', 'keepshelf', 'mangashelf', 'fishtank']);

class Furnisher {
  readonly pieces: Piece[] = [];
  readonly blocks: Block[] = [];
  readonly rnd: () => number;
  constructor(seed: number) {
    this.rnd = dice(seed);
  }
  pick<T>(list: readonly T[]): T {
    return list[Math.floor(this.rnd() * list.length)];
  }
  /** Gives back the block's place in the list. */
  block(mid: P3, half: P3): number {
    if (this.blocks.length >= MOST_BLOCKS) return -1;
    return this.blocks.push({ mid, half }) - 1;
  }
  put(what: string, x: number, y: number, z: number, turn = 0, tint = 0xffffff, size: P3 | number = 1, box = -1): void {
    this.pieces.push({ what, at: [x, y, z], turn, tint, size: typeof size === 'number' ? [size, size, size] : size, box });
  }
  /** Puts something down with a block of its own around it: `w` wide, `h` high and `d` deep before it is turned by 0, 90, 180 or 270. */
  stand(what: string, x: number, z: number, turn: number, [w, h, d]: P3, tint = 0xffffff, size: P3 | number = 1, low = 0): void {
    const quarter = ((Math.round(turn / 90) % 4) + 4) % 4;
    const side = quarter % 2 === 1;
    // Some are measured from their back, which stands against a wall.
    const off = BACKED.has(what) ? d / 2 : 0;
    this.put(what, x, 0, z, turn, tint, size, this.block([x + [0, off, 0, -off][quarter], (low + h) / 2, z + [-off, 0, off, 0][quarter]], [(side ? d : w) / 2, (h - low) / 2, (side ? w : d) / 2]));
  }
  plant(x: number, z: number): void {
    const s = 0.85 + this.rnd() * 0.5;
    this.put(this.rnd() < 0.5 ? 'plant-tall' : 'plant-low', x, 0, z, this.rnd() * 360, 0xffffff, s, this.block([x, 0.2, z], [0.18 * s, 0.2, 0.18 * s]));
  }
}

/** Rows of desks, people's things on them, shelves along the back wall. */
function openPlan(f: Furnisher, w: number, d: number): void {
  const rows = d > 7 ? [1.9, 5.1] : [Math.min(1.9, d * 0.45)];
  const many = Math.max(1, Math.floor((w - 1.2) / 1.72));
  const from = (w - many * 1.72) / 2 + 0.86;
  const dark = f.rnd() < 0.3;
  for (const z of rows) {
    // Two rows of desks with a low wall between them, one facing the window and one away from it.
    const twin = z + 1.06 < d - 1;
    const box = f.block([w / 2, 0.71, twin ? z + 0.53 : z], [(many * 1.72) / 2 - 0.05, 0.04, twin ? 0.95 : 0.42]);
    for (let i = 0; i < many; i++) {
      const x = from + i * 1.72;
      for (const back of twin ? [0, 1] : [0]) {
        if (f.rnd() < 0.08) continue;
        const at = z + back * 1.06;
        f.put(f.rnd() < 0.62 ? 'clerk2' : 'clerk1', x, 0, at, back ? 180 : 0, 0xffffff, 1, box);
        if (f.rnd() < 0.9) f.put('chair', x + (f.rnd() - 0.5) * 0.3, 0, at + (back ? 1 : -1) * (0.62 + f.rnd() * 0.25), (back ? 0 : 180) + (f.rnd() - 0.5) * 90, 0xffffff, 1);
        if (twin && !back && !dark) f.put('screenwall', x, 0.72, z + 0.53, 0, f.pick([0x5f6f78, 0x6a6a64, 0x7a5a4a]), 1, box);
      }
    }
  }
  const back = d - 0.42;
  for (let x = 0.9; x < w - 0.7; x += 1.34) {
    const r = f.rnd();
    if (r < 0.45) f.stand(f.rnd() < 0.5 ? 'archive1' : 'archive2', x, back, 0, [1.24, 2.1, 0.6]);
    else if (r < 0.6) f.plant(x, back);
    else if (r < 0.75) f.put('board', x, 1.5, d - 0.03, 0);
  }
  if (f.rnd() < 0.7) f.plant(0.5, 0.6);
  if (f.rnd() < 0.5) f.plant(w - 0.5, 0.7);
}

/** A long table with chairs around it and a screen on the wall. */
function meeting(f: Furnisher, w: number, d: number): void {
  const along = w > 5.5;
  const many = Math.max(2, Math.min(5, Math.floor((along ? w - 2.4 : d - 3.4) / 0.85)));
  const long = many * 0.85 + 0.5;
  const [x, z] = [w / 2, Math.min(d / 2, 3.2)];
  const box = f.block([x, 0.72, z], along ? [long / 2, 0.03, 0.62] : [0.62, 0.03, long / 2]);
  f.put('longtable', x, 0, z, along ? 0 : 90, f.pick(WOODS), [long, 1, 1.24], box);
  for (let i = 0; i < many; i++) for (const side of [-1, 1]) {
    const s = (i - (many - 1) / 2) * 0.85;
    const turn = (along ? (side < 0 ? 180 : 0) : side < 0 ? 270 : 90) + (f.rnd() - 0.5) * 40;
    const off = side * (0.95 + f.rnd() * 0.2);
    f.put('chair', along ? x + s : x - off, 0, along ? z + off : z + s, turn);
  }
  if (f.rnd() < 0.8) f.put('bigscreen', w / 2, 1.55, d - 0.05, 0, 0xffffff, 1);
  else f.put('board', w / 2, 1.5, d - 0.03, 0);
  f.put('papers', x - 0.4, 0.745, z, f.rnd() * 30);
  f.plant(0.55, d - 0.6);
  f.plant(w - 0.55, d - 0.6);
  if (w > 7) f.stand('lowcase', w - 1.3, d - 0.3, 0, [1.8, 0.75, 0.42], f.pick(WOODS), [1.8, 1, 1]);
}

/** Shelves of boxes, one aisle after the other. */
function archive(f: Furnisher, w: number, d: number): void {
  const many = Math.max(1, Math.floor((d - 1) / 1.3));
  for (let x = 1.1; x < w - 0.6; x += 2.1) {
    f.block([x, 1.05, 0.9 + (many * 1.28) / 2], [0.32, 1.05, (many * 1.28) / 2]);
    for (let i = 0; i < many; i++) f.put(f.rnd() < 0.5 ? 'archive1' : 'archive2', x, 0, 1.5 + i * 1.28, f.rnd() < 0.5 ? 90 : 270, 0xffffff, 1, f.blocks.length - 1);
  }
  f.stand('sorting', w - 1.2 < 1.2 ? w / 2 : 1.9, Math.max(d - 1.2, 1.4), 180, [1.8, 0.9, 1.3], 0xffffff, 1, 0.3);
}

/** Cold racks with an aisle between them. */
function machines(f: Furnisher, w: number, d: number): void {
  for (const z of d > 7 ? [1.6, 3.6, 5.6] : [1.4, 3.2]) {
    const many = Math.floor((w - 1) / 0.64);
    const box = f.block([0.5 + (many * 0.64) / 2, 1.02, z], [(many * 0.64) / 2, 1.02, 0.32]);
    for (let i = 0; i < many; i++) if (f.rnd() < 0.93) f.put(f.rnd() < 0.45 ? 'rack1' : 'rack2', 0.82 + i * 0.64, 0, z, 0, 0xffffff, 1, box);
  }
  f.put('cabletray', w / 2, 2.35, Math.min(2.6, d / 2), 0, 0xffffff, [w - 0.3, 1, 1]);
}

/** Somewhere to wait: a counter, benches and green. */
function lobby(f: Furnisher, w: number, d: number): void {
  const z = Math.min(d - 1.7, 5.4);
  f.stand('desk', w / 2, z, 0, [3, 1.05, 0.75]);
  f.put('frontdesk', w / 2 + 0.2, 1.06, z, 0, 0xffffff, 1, f.blocks.length - 1);
  f.put('chair', w / 2 - 0.5, 0, z + 0.9, 0);
  f.stand('bench', Math.max(1.2, w * 0.25), 1.5, 180, [1.8, 0.42, 0.5]);
  if (w > 5) f.stand('bench', w * 0.75, 1.5, 180, [1.8, 0.42, 0.5]);
  f.put('rug', w / 2, 0.004, 2.1, 0, f.pick(FABRICS), [Math.min(w - 1, 4.5), 1, 2.2]);
  f.put('wallpics', w / 2, 1.75, d - 0.02, 0);
  f.plant(0.5, 0.7);
  f.plant(w - 0.5, 0.7);
  f.plant(0.55, d - 0.6);
  for (let x = 1; x < w - 0.5; x += 1.9) f.put('lampshade', x, 2.1, 2.1, 0, 0xffffff, 1);
}

/** How the small rooms are lived in. Each is about three by four and a half meters. */
function bedroom(f: Furnisher, w: number, d: number, hang: number): void {
  const side = f.rnd() < 0.5;
  const flip = (x: number): number => (side ? x : w - x);
  f.put('rug', w / 2, 0.004, 2, 0, f.pick(FABRICS), [1.7, 1, 2.2]);
  f.stand('bed', flip(0.62), d - 1.25, 0, [1.1, 0.5, 2.1], f.pick(FABRICS));
  f.stand('nightstand', flip(1.45), d - 0.28, 0, [0.42, 0.5, 0.4], f.pick(WOODS));
  f.put('tablelamp', flip(1.45), 0.5, d - 0.28, 0, 0xffffff);
  f.stand('wardrobe', flip(w - 0.55), d - 0.34, 0, [1, 2, 0.6], f.pick(WOODS));
  if (f.rnd() < 0.5) f.stand('clerk1', flip(w - 0.48), 1.55, side ? 270 : 90, [1.6, 0.74, 0.8], 0xffffff, 1, 0.68);
  else f.stand('mangashelf', flip(w - 0.14), 1.6, side ? 270 : 90, [0.92, 1.65, 0.25]);
  f.put('wallpics', flip(0.03), 1.55, d - 1.5, side ? 90 : 270, 0xffffff, 0.8);
  f.put('ceilinglamp', w / 2, hang, d / 2, 0);
  if (f.rnd() < 0.6) f.plant(flip(0.35), 0.45);
}
function living(f: Furnisher, w: number, d: number, hang: number): void {
  const side = f.rnd() < 0.5;
  const flip = (x: number): number => (side ? x : w - x);
  const face = side ? 90 : 270;
  f.put('rug', w / 2, 0.004, 2.1, 0, f.pick(FABRICS), [1.8, 1, 2.3]);
  f.stand('sofa', flip(0.5), 2.2, face, [1.9, 0.5, 0.85], f.pick(FABRICS));
  f.stand('lowtable', flip(1.5), 2.2, 90, [1, 0.38, 0.55], f.pick(WOODS), [1, 1, 0.55], 0.33);
  f.put('papers', flip(1.5), 0.385, 2.2, f.rnd() * 90);
  f.stand('lowcase', flip(w - 0.24), 2.2, face + 180, [1.5, 0.45, 0.42], f.pick(WOODS), [1.5, 0.6, 1]);
  if (f.rnd() < 0.5) f.put('tv', flip(w - 0.26), 0.46, 2.1, face + 180, 0xffffff, 1.15);
  else f.put('bigscreen', flip(w - 0.2), 0.86, 2.2, face + 180, 0xffffff, 0.62);
  if (f.rnd() < 0.5) f.stand('keepshelf', w / 2 + (f.rnd() - 0.5) * 0.6, d - 0.02, 0, [1.5, 1.2, 0.3]);
  else f.stand('mangashelf', w / 2 + (f.rnd() - 0.5), d - 0.02, 0, [0.92, 1.65, 0.3]);
  f.put('wallpics', flip(0.03), 1.6, 2.2, face, 0xffffff, 0.9);
  f.plant(flip(0.35), d - 0.4);
  if (f.rnd() < 0.5) f.plant(flip(w - 0.35), 0.5);
  f.put('pendant', w / 2, hang + 0.05, 2.2, 0);
}
function kitchen(f: Furnisher, w: number, d: number, hang: number): void {
  f.stand('counter', w / 2, d - 0.32, 0, [2.6, 0.92, 0.62], f.pick([0xd8d2c6, 0x8fa39a, 0xb0a890, 0x6b7c8a, 0x9a4c3c]));
  f.stand('table', w / 2, 2, f.rnd() < 0.5 ? 0 : 90, [1.3, 0.74, 0.8], f.pick(WOODS), [1.3, 1, 0.8], 0.7);
  for (const [x, z] of [[-0.85, 0.1], [0.85, -0.1], [0.3, 0.8]]) if (f.rnd() < 0.85) f.put('stool', w / 2 + x, 0, 2 + z, f.rnd() * 90);
  f.put('bottles', w / 2 + 0.2, 0.745, 2.1, f.rnd() * 360, 0xffffff, 0.8);
  f.put('bowl', w / 2 - 0.25, 0.745, 1.9, f.rnd() * 360);
  if (f.rnd() < 0.6) f.stand('beerfridge', w - 0.36, d - 1.1, 270, [0.62, 2, 0.65]);
  f.put('wallpics', 0.03, 1.6, 2, 90, 0xffffff, 0.8);
  f.put('pendant', w / 2, hang + 0.05, 2, 0);
  f.plant(0.35, 0.45);
}
function studio(f: Furnisher, w: number, d: number, hang: number): void {
  const side = f.rnd() < 0.5;
  const flip = (x: number): number => (side ? x : w - x);
  const face = side ? 90 : 270;
  f.stand('clerk2', flip(0.5), 1.7, face, [1.6, 0.74, 0.8], 0xffffff, 1, 0.68);
  f.put('chair', flip(1.25), 0, 1.7 + (f.rnd() - 0.5) * 0.3, face + 180 + (f.rnd() - 0.5) * 60);
  f.stand('records', flip(w - 0.02), 1.7, face + 180, [1.16, 0.95, 0.74]);
  f.stand('archive1', flip(0.75), d - 0.4, 0, [1.24, 2.1, 0.6]);
  f.stand('fishtank', flip(w - 0.85), d - 0.6, 0, [1.5, 1.5, 0.55]);
  f.put('rug', w / 2, 0.004, 2.3, 0, f.pick(FABRICS), [1.5, 1, 2]);
  f.put('wallpics', flip(w - 0.03), 1.7, 1.7, face + 180, 0xffffff, 0.9);
  f.put('ceilinglamp', w / 2, hang, d / 2, 0);
  f.plant(flip(w - 0.35), 0.4);
}
/** A low table with cushions around it on straw mats. */
function mats(f: Furnisher, w: number, d: number, hang: number): void {
  f.stand('lowtable', w / 2, 2.1, 0, [1, 0.38, 0.8], f.pick(WOODS), [1, 1, 0.8], 0.33);
  const tint = f.pick(FABRICS);
  for (const [x, z] of [[-0.85, 0], [0.85, 0], [0, 0.75], [0, -0.75]]) f.put('cushion', w / 2 + x, 0.01, 2.1 + z, (f.rnd() - 0.5) * 30, tint);
  f.put('bowl', w / 2 + 0.2, 0.385, 2.05, 0);
  f.put('papers', w / 2 - 0.25, 0.385, 2.15, 20);
  f.stand('wardrobe', 0.56, d - 0.34, 0, [1, 2, 0.6], f.pick(WOODS));
  f.stand('lowcase', w - 0.95, d - 0.26, 0, [1.4, 0.45, 0.42], f.pick(WOODS), [1.4, 0.6, 1]);
  f.put('tv', w - 0.95, 0.46, d - 0.28, 0, 0xffffff, 1.1);
  f.put('wallpics', w - 0.9, 1.75, d - 0.02, 0, 0xffffff, 0.75);
  f.put('ceilinglamp', w / 2, hang, 2.1, 0);
  f.plant(w - 0.35, 0.45);
}

/** What they wear at home and at work, as colors. */
const HOMELY = [0xb9ab94, 0x7a4438, 0x4c6a7a, 0x6f7a58, 0xc8c4ba, 0x9a7a3c, 0x574a66, 0x2f4a48, 0xb07a68, 0x39424f], SOBER = [0xc9ccd0, 0x9fb2c4, 0x3a4048, 0x2c2e33, 0x6a6e74, 0x5a4a3e, 0xb8a98e, 0x44584f];

/**
 * Who is in, and what they are up to, from what stands in the room. It rolls dice of its own, so a room keeps its furniture. Chairs and
 * screens that are in use get turned and switched on.
 */
function moveIn(f: Furnisher, w: number, d: number, office: boolean, lit: boolean, tvOn: boolean, seed: number): { tenants: Tenant[]; tv: Room['tv'] } {
  const roll = dice(seed);
  const any = <T>(list: readonly T[]): T => list[Math.floor(roll() * list.length)];
  const tenants: Tenant[] = [];
  const last = { who: -1 };
  const add = (clip: Clip, x: number, y: number, z: number, turn = 0): void => {
    // Nobody sits beside their double. The apron stays at home.
    const cast = (office ? [0, 1, 1, 2] : clip === 'cook' ? [3, 3, 1, 2] : [0, 1, 1, 2, 2, 3, 3]).filter((n) => n !== last.who);
    last.who = any(cast);
    tenants.push({ who: last.who, at: [x, y, z], turn, clip, from: roll() * 400, coat: any(office ? SOBER : HOMELY) });
  };
  const all = (what: string): Piece[] => f.pieces.filter((p) => p.what === what);
  /** Puts somebody on a seat, `off` meters further forward than its middle. */
  const sit = (p: Piece, clip: Clip, off = 0, aside = 0, up = 0): void => {
    const a = (p.turn * Math.PI) / 180;
    add(clip, p.at[0] + Math.sin(a) * off + Math.cos(a) * aside, up, p.at[2] - Math.cos(a) * off + Math.sin(a) * aside, p.turn);
  };
  const stand = (clip: Clip, x: number, z: number, turn: number): void => {
    add(clip, x, 0, z, turn);
    f.block([x, 0.8, z], [0.17, 0.8, 0.13]);
  };
  const pick = (...list: Clip[]): Clip => any(list);
  let tv: Room['tv'] = null;
  const set = f.pieces.find((p) => p.what === 'tv' || p.what === 'bigscreen');
  if (office) {
    const late = lit ? 0.4 : 0.03;
    const table = all('longtable')[0];
    if (table) {
      if (roll() < late * 1.2) {
        for (const c of all('chair')) if (roll() < 0.7) {
          // They turn to the table, whichever side of it they sit on.
          const side = table.turn ? (c.at[0] < w / 2 ? 90 : 270) : c.at[2] < table.at[2] ? 180 : 0;
          Object.assign(c, { turn: side + (roll() - 0.5) * 30 });
          sit(c, pick('talk', 'think', 'think', 'talk', 'type'), 0.02);
        }
        if (roll() < 0.7) stand('present', Math.max(0.7, w / 2 - 1.25), d - 0.75, 0);
      }
    } else if (all('frontdesk').length) {
      for (const c of all('chair')) if (roll() < (lit ? 0.8 : 0.1)) sit(c, pick('type', 'call'));
      for (const b of all('bench')) if (roll() < late) sit(b, pick('scroll', 'call', 'think'), 0.05, (roll() - 0.5) * 0.9);
    } else {
      for (const c of all('chair')) if (roll() < late) {
        // Whoever works pulls their chair up to the desk.
        const desk = f.pieces.find((p) => p.what.startsWith('clerk') && Math.abs(p.at[0] - c.at[0]) < 0.3 && Math.abs(p.at[2] - c.at[2]) < 1);
        if (!desk) continue;
        const a = (desk.turn * Math.PI) / 180;
        Object.assign(c, { turn: desk.turn + 180, at: [desk.at[0], 0, desk.at[2] - Math.cos(a) * 0.72] });
        sit(c, pick('type', 'type', 'type', 'think', 'call'));
      }
      // Between two rows of machines there's room to walk.
      if (lit && w > 3.4 && all('cabletray').length && roll() < 0.3) add('paces', w * (0.35 + 0.3 * roll()), 0, d > 7 ? 2.6 : 2.3);
    }
    if (roll() < (lit ? 0.2 : 0.05)) stand('window', 0.5 + roll() * (w - 1), 0.5, (roll() - 0.5) * 50);
    return { tenants, tv };
  }
  const home = roll() < (tvOn ? 0.92 : lit ? 0.72 : 0.1);
  const [sofa, bed, stove] = [all('sofa')[0], all('bed')[0], all('counter')[0]];
  if (set) {
    const a = (set.turn * Math.PI) / 180;
    const on = tvOn || (home && lit && roll() < 0.35);
    // Red says how bright, and no green that it flickers.
    Object.assign(set, { tint: on ? 0xff00ff : 0x0c00ff });
    if (on) tv = [set.at[0] + Math.sin(a) * 0.25, set.at[1] + 0.15, set.at[2] - Math.cos(a) * 0.25, set.what === 'tv' ? 0.55 : 0.9];
  }
  if (!home) return { tenants, tv };
  const two = roll() < 0.3;
  if (sofa) {
    const side = roll() < 0.5 ? -0.42 : 0.42;
    sit(sofa, tv ? pick('watch', 'watch', 'plays') : pick('scroll', 'call', 'scroll'), 0.02, side);
    if (two) sit(sofa, tv ? pick('watch', 'scroll') : pick('talk', 'scroll'), 0.02, -side);
    else if (!tv && roll() < 0.25) {
      tenants.length = 0;
      stand('dance', w / 2, 0.95, roll() * 360);
    }
  } else if (bed) {
    if (roll() < 0.55) sit(bed, 'naps', -0.16);
    else add('scroll', bed.at[0] + (bed.at[0] < w / 2 ? 0.34 : -0.34), -0.02, bed.at[2] - 0.3, bed.at[0] < w / 2 ? 90 : 270);
    if (two) stand(pick('window', 'dance'), w / 2, 0.62, (roll() - 0.5) * 60);
  } else if (stove) {
    const eats = all('stool').slice(0, 2).filter(() => roll() < 0.5);
    for (const c of eats) {
      const turn = (Math.atan2(w / 2 - c.at[0], c.at[2] - 2) * 180) / Math.PI;
      Object.assign(c, { turn });
      sit(c, pick('eat', 'eat', 'talk'));
    }
    if (!eats.length || two) stand('cook', w / 2 + (w > 2.8 && roll() < 0.5 ? 0.52 : -0.1), d - 0.98, 180);
  } else if (all('cushion').length) {
    for (const c of all('cushion').filter((_, i) => i < (two ? 2 : 1))) add('kneel', c.at[0], 0.03, c.at[2], c.at[0] < w / 2 ? 90 : 270);
  } else for (const c of all('chair')) {
    const desk = f.pieces.find((p) => p.what.startsWith('clerk'));
    if (!desk) continue;
    Object.assign(c, { turn: desk.turn + 180, at: [desk.at[0] + (desk.turn === 90 ? 0.72 : -0.72), 0, desk.at[2]] });
    sit(c, pick('type', 'plays', 'think'));
  }
  // One in six comes to the window, and one in nine walks up and down with the phone.
  const more = roll();
  if (more < 0.17) {
    tenants.length = 0;
    stand('window', w / 2 + (roll() - 0.5) * 0.3, 0.46, (roll() - 0.5) * 40);
  } else if (more < 0.28 && w > 2.5) {
    tenants.length = 0;
    add('paces', w / 2, 0, 0.72);
  }
  return { tenants, tv };
}

/** The pane in front of it, as parts of a bay and of a floor. The same as `opening` in glass.ts. */
export const openingOf = (kind: number): readonly [x0: number, y0: number, x1: number, y1: number] => mannerOfKind(kind)?.glass ?? (kind === 0 ? [0.018, 0.2, 0.982, 0.985] : kind === 1 ? [0.18, 0.3, 0.82, 0.86] : kind === 4 ? [0.13, 0.17, 0.87, 0.88] : kind === 5 ? [0.24, 0.2, 0.76, 0.8] : kind === 6 ? [0.14, 0.3, 0.86, 0.78] : [0.07, 0.03, 0.93, 0.84]);

/** A lamp's color, with the mood that one room in thirty has. */
export function lightOf(lamp: number, tone: number, own: P3): P3 {
  const hue = mood(fract(own[0] * 53.7 + own[2] * 91.3), own[1]);
  const warm = warmth(tone);
  return [warm[0] * hue[0] * lamp, warm[1] * hue[1] * lamp, warm[2] * hue[2] * lamp];
}

/** Furnishes the room behind bays `from` to `to` of floor `j`. `x0` is how far its left wall is from the first bay's left side, in meters. */
export function roomOf(kind: number, i: number, j: number, seed: number, awake: number, bay: number, floor: number, deep: number, from: number, to: number, x0 = 0, seconds = 0): Room {
  const { lamp, tone, own } = lampOf(likeOf(kind), i, j, seed, awake, seconds);
  const office = likeOf(kind) === 0;
  const low = office ? 0.55 : 0.25;
  const [wide, high] = [(to - from) * bay - x0 * 2, floor - (office ? 0.75 : 0.3)];
  const f = new Furnisher(Math.floor(own[0] * 1e9) ^ Math.floor(own[2] * 1e6));
  const light = lightOf(lamp, tone, own);
  const walls = mix3([0.62, 0.6, 0.56], office ? [0.4, 0.44, 0.5] : own[2] >= 0.6 ? [0.34, 0.45, 0.42] : [0.62, 0.44, 0.3], own[0]);
  let bulb: P3 = [wide * (0.2 + 0.6 * own[1]), high - 0.3, deep * (0.25 + 0.5 * own[2])];
  let [what, floorTint]: [number, P3] = [0, [0.1, 0.1, 0.105]];
  const ceiling = office ? Math.floor(own[0] * 97) % 4 : 4;
  let r = f.rnd();
  if (office) {
    if (r < 0.5 || wide < 3.4) openPlan(f, wide, deep);
    else if (r < 0.7) meeting(f, wide, deep);
    else if (r < 0.8) archive(f, wide, deep);
    else if (r < 0.88) machines(f, wide, deep);
    else lobby(f, wide, deep);
    what = r < 0.5 ? (f.rnd() < 0.7 ? 0 : 2) : r < 0.7 ? 0 : r < 0.88 ? 2 : f.rnd() < 0.5 ? 1 : 3;
    floorTint = what === 0 ? f.pick<P3>([[0.085, 0.09, 0.1], [0.12, 0.1, 0.085], [0.06, 0.08, 0.085], [0.14, 0.13, 0.12]]) : what === 1 ? [0.24, 0.15, 0.085] : what === 2 ? [0.2, 0.2, 0.195] : [0.3, 0.29, 0.27];
    if (ceiling === 3) for (let x = 0.75; x < wide - 0.4; x += 1.5) for (let z = 1; z < deep - 0.8; z += 2.1) f.put('tube', x, high - 0.35, z, 90, 0xffffff);
    if (ceiling === 3) for (let x = 0.4 + f.rnd(); x < wide - 0.3; x += 1.7) f.put('duct', x, high - 0.16, deep / 2, 0, f.pick([0x8a8d90, 0x6a6c6e, 0x9a5a3a]), [1, 1, deep]);
  } else {
    // From afar the glass shows a television here, so there has to be one.
    if (own[0] > TV_OWNERS) r = 0.1;
    [living, bedroom, kitchen, studio, mats][Math.min(4, Math.floor(r * 5))](f, wide, deep, high);
    const mid = f.pieces.findLast((p) => p.what === 'pendant' || p.what === 'ceilinglamp')!;
    bulb = [mid.at[0], mid.what === 'pendant' ? mid.at[1] - 1.66 : mid.at[1] - 0.22, mid.at[2]];
    what = r >= 0.8 ? 4 : r >= 0.4 && r < 0.6 ? 3 : 1;
    floorTint = what === 1 ? f.pick<P3>([[0.24, 0.15, 0.085], [0.15, 0.09, 0.05], [0.32, 0.23, 0.14]]) : what === 4 ? [0.36, 0.33, 0.18] : [0.32, 0.3, 0.27];
  }
  f.put('door', office ? wide - 0.9 : wide * (r < 0.4 ? 0.5 : 0.85), 0, deep - 0.01, 0, f.pick([0x8a7a66, 0xb9b4a8, 0x4f4338, 0x5f6a6c]));
  const { tenants, tv } = moveIn(f, wide, deep, office, lamp > 0.05, !office && own[0] > TV_OWNERS, Math.floor(own[1] * 1e9) ^ Math.floor(own[2] * 1e5));
  // What hangs at the window, bay by bay, as the glass draws it from afar.
  for (let k = from; k < to; k++) {
    const more = h3(k, j, seed + 7);
    const [a, b, c, e] = openingOf(kind);
    const left = (k - from) * bay - x0;
    if (office) {
      if (more[0] <= 0.62) continue;
      const drop = more[1] * 0.85 * 0.78 * floor;
      const top = floor * e - low;
      for (let y = 0; y < drop; y += 0.5) f.put('blind', left + bay / 2, top - y, 0.1, 0, 0xffffff, [(c - a) * bay, Math.min(0.5, drop - y) / 0.5, 1]);
    } else if (more[1] < 0.6) {
      const dye = h3(j, k, seed + 9);
      const tint = [0.62, 0.5, 0.36].map((x, n) => Math.round(Math.sqrt(mix(x, 0.35 + 0.5 * dye[n], 0.45) * 0.55) * 255));
      const part = (0.5 - more[2] * 0.45) * (c - a) * bay + 0.08;
      const [y0, y1] = [Math.max(0.02, b * floor - low - 0.18), e * floor - low + 0.08];
      for (const end of [0, 1]) f.put('curtain', left + (end ? c * bay + 0.08 - part / 2 : a * bay - 0.08 + part / 2), y0, 0.13, 0, (tint[0] << 16) | (tint[1] << 8) | tint[2], [part, y1 - y0, 1]);
      f.put('rod', left + ((a + c) / 2) * bay, y1 + 0.02, 0.13, 0, 0x8a8478, [(c - a) * bay + 0.3, 1, 1]);
    }
  }
  return { wide, high, deep, office, lamp, tone, light, own, walls, floor: what, floorTint, ceiling, bulb, pieces: f.pieces, blocks: f.blocks, tenants, tv };
}
