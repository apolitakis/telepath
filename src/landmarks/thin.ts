import { DataUtils } from 'three';
import type { About } from './file.ts';
import type { List } from './pack.ts';

/**
 * The light of a landmark in coarser steps, for the game's page, where room is short. Most of a tower's file is light, and its last digits are
 * noise from the bake. Brightness goes in steps of 4 percent, color of 5 percent and directions of 9 hundredths, so nothing is off by
 * more than half of that, which nobody can see, and it packs to a third. `tools/landmarks/game.ts` makes it thin, and `whole` turns it back while the game loads.
 */
type Lists = Record<string, List>;
const [BRIGHT, HUE, TURN, AIM] = [18, 13, 12, 22];
/** Corners are kept to 2 mm instead of half of one, and pictures on them to 2 mm as well. */
const ROUND: Record<string, number> = { p: 4, uv: 2 };
const roundOf = (name: string): number => (/^(section|part)\d+ /.test(name) ? (ROUND[name.split(' ').at(-1)!] ?? 1) : 1);
/** In the boxes of light, which people, plants and furniture stand in, the steps are larger still: nothing there has a wall beside it to compare. */
const BOX = [15, 12] as const;
/** Added to all light, so that the dark has a step of its own. */
const DARK = 1 / 4096;
const WORTH = Float64Array.from({ length: 32 }, (_, e) => 2 ** (e - 24));

/** Three colors with one exponent, in 32 bits. */
export function shared(r: number, g: number, b: number): number {
  const top = Math.max(r, g, b);
  if (!(top > 2 ** -24)) return 0;
  const e = Math.max(0, Math.min(31, Math.floor(Math.log2(top)) + 16));
  const k = 2 ** (24 - e);
  const q = (c: number): number => Math.min(511, Math.max(0, Math.round(c * k)));
  return ((e << 27) | (q(b) << 18) | (q(g) << 9) | q(r)) >>> 0;
}
/** Three colors as steps: how bright the green is, and how the red and the blue compare. */
function toSteps(out: Int32Array, i: number, r: number, g: number, b: number, [bright, hue]: readonly [number, number] = [BRIGHT, HUE]): void {
  const green = Math.max(g, 0) + DARK;
  out[i * 3] = Math.round(Math.log2(green) * bright);
  out[i * 3 + 1] = Math.round(Math.log2((Math.max(r, 0) + DARK) / green) * hue);
  out[i * 3 + 2] = Math.round(Math.log2((Math.max(b, 0) + DARK) / green) * hue);
}
function fromSteps(from: Int32Array, i: number, out: Float64Array, [bright, hue]: readonly [number, number] = [BRIGHT, HUE]): void {
  const green = 2 ** (from[i * 3] / bright);
  out[0] = Math.max(0, green * 2 ** (from[i * 3 + 1] / hue) - DARK);
  out[1] = Math.max(0, green - DARK);
  out[2] = Math.max(0, green * 2 ** (from[i * 3 + 2] / hue) - DARK);
}
/**
 * How far off a guess may be and still be taken, in steps, for brightness, red and blue, for where light comes from, and the same in the boxes. Most
 * steps between neighbors are noise of the bake, so this makes the light smoother and a fifth smaller. Brightness is what one sees, so it stays exact.
 */
const LAZY = { e: [0, 1, 1], w: [1, 1, 1], a: [0, 1, 1], b: [1, 1, 1] } as const;
type Lazy = readonly [number, number, number];
/** Turns numbers into how far they are from the mean of those that came before beside them, or back where `lazy` is null. `near` lists those of one after the other. */
function foresee(v: Int32Array, near: Near, lazy: Lazy | null): Int32Array {
  const out = new Int32Array(v.length), got = lazy ? new Int32Array(v.length) : out;
  const { from, list } = near;
  for (let i = 0, o = 0; o < v.length; i++) {
    const [a, b] = [from[i], from[i + 1]], many = b - a;
    for (let c = 0; c < 3; c++, o++) {
      let sum = 0;
      for (let k = a; k < b; k++) sum += got[list[k] * 3 + c];
      const guess = many ? Math.round(sum / many) : o > 2 ? got[o - 3] : 0;
      if (!lazy) { out[o] = v[o] + guess; continue; }
      const d = v[o] - guess;
      out[o] = Math.abs(d) <= lazy[c] ? 0 : d;
      got[o] = guess + out[o];
    }
  }
  return out;
}
interface Near { from: Uint32Array; list: Uint32Array }
/** The corners that share a triangle with each and came before it. */
function besideIn(index: List, many: number): Near {
  const from = new Uint32Array(many + 1);
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [index[t], index[t + 1], index[t + 2]];
    from[Math.max(a, b) + 1]++;
    from[Math.max(b, c) + 1]++;
    from[Math.max(a, c) + 1]++;
  }
  for (let i = 0; i < many; i++) from[i + 1] += from[i];
  const list = new Uint32Array(from[many]), at = from.slice();
  const put = (a: number, b: number): void => { list[at[Math.max(a, b)]++] = Math.min(a, b); };
  for (let t = 0; t < index.length; t += 3) { put(index[t], index[t + 1]); put(index[t + 1], index[t + 2]); put(index[t], index[t + 2]); }
  return { from, list };
}
/** The cells before each in the three ways of a box. */
function besideOf([nx, ny, nz]: readonly number[]): Near {
  const many = nx * ny * nz, from = new Uint32Array(many + 1), list = new Uint32Array(many * 3);
  let n = 0;
  for (let i = 0; i < many; i++) {
    if (i % nx) list[n++] = i - 1;
    if (Math.floor(i / nx) % ny) list[n++] = i - nx;
    if (i >= nx * ny) list[n++] = i - nx * ny;
    from[i + 1] = n;
  }
  return { from, list };
}
/** Small numbers below and above zero as small ones above it. */
const folded = (v: Int32Array): Uint16Array => Uint16Array.from(v, (n) => (n << 1) ^ (n >> 31));
const unfolded = (v: List): Int32Array => Int32Array.from(v, (n) => (n >>> 1) ^ -(n & 1));

/** Every list with its stride, light in coarse steps. `strides` is how the others were kept. */
export function thin(about: About, lists: Lists, strides: (name: string) => number): Record<string, readonly [List, number]> {
  return Object.fromEntries(Object.entries(lists).map(([name, list]): [string, readonly [List, number]] => {
    const [kind, box] = [name.split(' ')[1], /^volume(\d) [ab]$/.exec(name)];
    if (/^section\d+ e$/.test(name)) {
      const out = new Int32Array(list.length * 3);
      list.forEach((e, i) => toSteps(out, i, (e & 511) * WORTH[e >>> 27], ((e >>> 9) & 511) * WORTH[e >>> 27], ((e >>> 18) & 511) * WORTH[e >>> 27]));
      return [name, [folded(foresee(out, besideIn(lists[`${name.split(' ')[0]} i`], list.length), LAZY.e)), 3]];
    }
    if (/^section\d+ w$/.test(name)) {
      const out = Int32Array.from({ length: (list.length / 4) * 3 }, (_, i) => Math.round(list[Math.floor(i / 3) * 4 + (i % 3)] / TURN));
      return [name, [folded(foresee(out, besideIn(lists[`${name.split(' ')[0]} i`], list.length / 4), LAZY.w)), 3]];
    }
    const round = roundOf(name);
    if (!box) return [name, [round > 1 ? Int32Array.from(list, (v) => Math.round(v / round)) : list, strides(name)]];
    const out = new Int32Array((list.length / 4) * 3), at = (i: number, c: number): number => DataUtils.fromHalfFloat(list[i * 4 + c]);
    for (let i = 0; i < list.length / 4; i++) {
      if (kind === 'a') toSteps(out, i, at(i, 0), at(i, 1), at(i, 2), BOX);
      else for (let c = 0; c < 3; c++) out[i * 3 + c] = Math.round(at(i, c) * AIM);
    }
    return [name, [folded(foresee(out, besideOf(about.volumes[Number(box[1])].n), LAZY[kind as 'a' | 'b'])), 3]];
  }));
}

/** The light as the materials read it. */
export function whole(about: About, lists: Lists): Lists {
  const rgb = new Float64Array(3);
  // Brightness and direction of a section have the same corners.
  let [last, near]: [string, Near | null] = ['', null];
  const beside = (name: string, many: number): Near => {
    const key = name.split(' ')[0];
    if (key !== last || !near) [last, near] = [key, key.startsWith('volume') ? besideOf(about.volumes[Number(key.slice(6))].n) : besideIn(lists[`${key} i`], many)];
    return near;
  };
  return Object.fromEntries(Object.entries(lists).map(([name, list]): [string, List] => {
    const [kind, box] = [name.split(' ')[1], /^volume(\d) [ab]$/.exec(name)];
    const many = list.length / 3;
    if (/^section\d+ e$/.test(name)) {
      const out = new Uint32Array(many), steps = foresee(unfolded(list), beside(name, many), null);
      for (let i = 0; i < many; i++) {
        fromSteps(steps, i, rgb);
        out[i] = shared(rgb[0], rgb[1], rgb[2]);
      }
      return [name, out];
    }
    if (/^section\d+ w$/.test(name)) {
      const steps = foresee(unfolded(list), beside(name, many), null);
      return [name, Int8Array.from({ length: many * 4 }, (_, i) => (i % 4 === 3 ? 0 : Math.max(-127, Math.min(127, steps[(i >> 2) * 3 + (i % 4)] * TURN))))];
    }
    const round = roundOf(name);
    if (!box) return [name, round > 1 ? Int32Array.from(list, (v) => v * round) : list];
    const steps = foresee(unfolded(list), beside(name, many), null);
    const out = new Uint16Array(many * 4);
    for (let i = 0; i < many; i++) {
      if (kind === 'a') fromSteps(steps, i, rgb, BOX);
      else for (let c = 0; c < 3; c++) rgb[c] = steps[i * 3 + c] / AIM;
      for (let c = 0; c < 3; c++) out[i * 4 + c] = DataUtils.toHalfFloat(rgb[c]);
    }
    return [name, out];
  }));
}
