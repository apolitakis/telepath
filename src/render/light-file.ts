import { ZSTDDecoder } from 'three/addons/libs/zstddec.module.js';

/**
 * Baked light as KTX2 files, a format for pictures that every browser here leaves alone: a header, and then the numbers, packed.
 * One picture of colors that share an exponent, or a block of half numbers.
 */
const MARK = [0xab, 0x4b, 0x54, 0x58, 0x20, 0x32, 0x30, 0xbb, 0x0d, 0x0a, 0x1a, 0x0a];
/** What a number is: three colors with one exponent (E5B9G9R9), or four half numbers. */
const KINDS = { shared: { format: 123, size: 4, model: 1 }, half: { format: 97, size: 2, model: 1 } } as const;
const HEAD = 104;
const ABOUT = 28;
/** How the numbers are packed. 2 is Zstandard, which packs a tower a tenth smaller, and 3 is zlib. From 0x10000 on a number is free for everybody's own ways, and here it is zlib behind a guess, see `guessed`. */
const ZSTD = 2;
const ZLIB = 3;
const GUESSED = 0x10000;

export async function openLight(file: ArrayBuffer): Promise<ArrayBuffer> {
  const head = new DataView(file);
  if (MARK.some((b, i) => head.getUint8(i) !== b)) throw new Error('This is not a file of light');
  const [at, long] = [Number(head.getBigUint64(80, true)), Number(head.getBigUint64(88, true))];
  if (head.getUint32(44, true) === ZSTD) return unzstd(new Uint8Array(file, at, long), Number(head.getBigUint64(96, true)));
  const raw = await new Response(new Blob([new Uint8Array(file, at, long)]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
  const [format, , width, height, depth, , , , how] = Array.from({ length: 9 }, (_, i) => head.getUint32(12 + i * 4, true));
  if (how === ZLIB) return raw;
  return format === KINDS.shared.format ? unguessColors(new Uint8Array(raw), width, how - GUESSED) : unguessHalves(new Uint8Array(raw), width * height * Math.max(1, depth) * 4, width * height * 4);
}

let zstd: Promise<ZSTDDecoder> | undefined;
/** The decoder fetches its own code from a `data:` address, which a page may forbid. It asks at once, so for that one call it gets the code handed over. */
function decoder(): Promise<ZSTDDecoder> {
  const { fetch } = globalThis, it = new ZSTDDecoder();
  globalThis.fetch = (from) => Promise.resolve(new Response(Uint8Array.from(atob(String(from).split(',')[1]), (c) => c.charCodeAt(0))));
  try { return it.init().then(() => it); } finally { globalThis.fetch = fetch; }
}
async function unzstd(from: Uint8Array, long: number): Promise<ArrayBuffer> {
  const raw = (await (zstd ??= decoder())).decode(from, long);
  if (raw.length !== long) throw new Error('This file of light is broken');
  return raw.buffer as ArrayBuffer;
}

/** What one step is worth at each of the 32 exponents. */
const WORTH = Float64Array.from({ length: 32 }, (_, e) => 2 ** (e - 24));
/** Signed numbers as unsigned ones, small ones staying small: 0, -1, 1, -2. */
const fold = (n: number): number => (n << 1) ^ (n >> 31);
const unfold = (n: number): number => (n >>> 1) ^ -(n & 1);

/**
 * What a channel most likely is, from the one before it, the one above and the one between them, in steps of `worth`. `way` 0 takes the one before.
 * 1 follows a slope and stops at edges, as lossless JPEG does, which suits walls. The list of corners does better with 0.
 */
function guess(before: number, above: number, between: number, way: number, worth: number): number {
  let light = before;
  if (way === 1) {
    const hi = before > above ? before : above;
    const lo = before > above ? above : before;
    light = between >= hi ? lo : between <= lo ? hi : before + above - between;
  }
  const steps = Math.floor(light / worth + 0.5);
  return steps > 511 ? 511 : steps;
}

/** Goes through a picture of light and remembers what lies around the color it's at. `number` gets the guess for a channel and hands back the real number. */
function walk(c: Uint32Array, width: number, way: number, exponent: (i: number) => number, number: (i: number, channel: number, guess: number) => number): void {
  // The row above, one channel after the other. What is overwritten next is still needed once, as the one between.
  const row = new Float64Array(width * 3);
  const last = [0, 0, 0];
  const between = [0, 0, 0];
  for (let i = 0, x = 0; i < c.length; i++, x = x + 1 === width ? 0 : x + 1) {
    const e = exponent(i);
    const worth = WORTH[e];
    let packed = e << 27;
    for (let channel = 0; channel < 3; channel++) {
      const at = channel * width + x;
      const above = row[at];
      // At the left edge there is nothing before, and on the first row nothing above.
      const before = x === 0 ? above : last[channel];
      const m = number(i, channel, guess(before, i < width ? before : above, x === 0 || i < width ? before : between[channel], way, worth));
      packed |= m << ORDER[channel];
      between[channel] = above;
      row[at] = last[channel] = m * worth;
    }
    c[i] = packed;
  }
}
/** Where green, red and blue lie in a color. */
const ORDER = [9, 0, 18];

/** Stores how far off a guess from the neighbors is, which is mostly near nothing and packs to two thirds. Green comes first, and red and blue only say how they differ from it. */
export function guessed(raw: ArrayBuffer, kind: keyof typeof KINDS, width: number, height: number, way: number): Uint8Array<ArrayBuffer> {
  if (kind === 'half') return guessHalves(new Uint16Array(raw), width * height * 4);
  const c = new Uint32Array(raw);
  const n = c.length;
  const out = new Uint8Array(n * 7);
  let green = 0;
  let e = 0;
  walk(c.slice(), width, way, (i) => {
    const was = e;
    e = c[i] >>> 27;
    out[i] = fold(e - was);
    return e;
  }, (i, channel, likely) => {
    const m = (c[i] >>> ORDER[channel]) & 511;
    const off = m - likely;
    // All arithmetic is in rounds of 512, so nine bits hold any difference.
    const z = fold(((off - (channel === 0 ? 0 : green) + 1280) & 511) - 256);
    if (channel === 0) green = off;
    out[n * (1 + channel) + i] = z & 255;
    out[n * (4 + channel) + i] = z >>> 8;
    return m;
  });
  return out;
}

function unguessColors(from: Uint8Array, width: number, way: number): ArrayBuffer {
  const n = from.length / 7;
  const c = new Uint32Array(n);
  let green = 0;
  let e = 0;
  walk(c, width, way, (i) => (e += unfold(from[i])), (i, channel, likely) => {
    const off = unfold(from[n * (1 + channel) + i] | (from[n * (4 + channel) + i] << 8)) + (channel === 0 ? 0 : green);
    if (channel === 0) green = off;
    return (likely + off) & 511;
  });
  return c.buffer;
}

/** A block of air: each layer as its difference from the one under it, one channel after the other, low bytes first. */
function guessHalves(h: Uint16Array, layer: number): Uint8Array<ArrayBuffer> {
  const n = h.length;
  const out = new Uint8Array(n * 2);
  for (let i = 0; i < n; i++) {
    const z = fold(((h[i] - (i < layer ? 0 : h[i - layer])) << 16) >> 16) & 0xffff;
    const to = (i & 3) * (n / 4) + (i >> 2);
    out[to] = z & 255;
    out[n + to] = z >>> 8;
  }
  return out;
}

function unguessHalves(from: Uint8Array, n: number, layer: number): ArrayBuffer {
  const h = new Uint16Array(n);
  for (let i = 0; i < n; i++) {
    const at = (i & 3) * (n / 4) + (i >> 2);
    h[i] = unfold(from[at] | (from[n + at] << 8)) + (i < layer ? 0 : h[i - layer]);
  }
  return h.buffer;
}

/** `packed` is the output of zlib's deflate, `long` how many bytes the light has. `way` is how it was guessed, if it was. */
export function sealLight(packed: Uint8Array, long: number, kind: keyof typeof KINDS, width: number, height: number, depth = 0, way?: number | 'zstd'): Uint8Array {
  const { format, size, model } = KINDS[kind];
  const out = new Uint8Array(HEAD + ABOUT + packed.length);
  const head = new DataView(out.buffer);
  out.set(MARK);
  // Format, size of a number, width, height, depth, layers, faces, levels, and how it is packed.
  [format, size, width, height, depth, 0, 1, 1, way === 'zstd' ? ZSTD : way === undefined ? ZLIB : GUESSED + way, HEAD, ABOUT].forEach((v, i) => head.setUint32(12 + i * 4, v, true));
  [HEAD + ABOUT, packed.length, long].forEach((v, i) => head.setBigUint64(80 + i * 8, BigInt(v), true));
  // The shortest description the format allows.
  [ABOUT, 0, (24 << 16) | 2, model | (1 << 8) | (1 << 16), 0, 0, 0].forEach((v, i) => head.setUint32(HEAD + i * 4, v, true));
  out.set(packed, HEAD + ABOUT);
  return out;
}

/** The list of corners lies in rows too, so that the file is a picture like the others. */
export const ROW = 1024;
/** What fills the last row. No light is this bright. */
const NONE = 0xffffffff;
export function inRows(corners: Uint32Array): Uint32Array<ArrayBuffer> {
  const out = new Uint32Array(Math.max(1, Math.ceil(corners.length / ROW)) * ROW).fill(NONE);
  out.set(corners);
  return out;
}
export function outOfRows(rows: Uint32Array): Uint32Array {
  let end = rows.length;
  while (end > 0 && rows[end - 1] === NONE) end--;
  return rows.subarray(0, end);
}
