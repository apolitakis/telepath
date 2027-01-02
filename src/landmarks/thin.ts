import { DataUtils } from 'three';
import type { About } from './file.ts';
import type { List } from './pack.ts';

/**
 * The light of a landmark in coarser steps, for the game's page, where room is short. Most of a tower's file is light, and its last digits are
 * noise from the bake. Brightness goes in steps of 3.5 percent, color of 4 percent and directions of 9 hundredths, so nothing is off by
 * more than half of that, which nobody can see, and it packs to a third. `tools/landmarks/game.ts` makes it thin, and `whole` turns it back while the game loads.
 */
type Lists = Record<string, List>;
const [BRIGHT, HUE, TURN, AIM] = [20, 16, 12, 28];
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
function toSteps(out: Int32Array, i: number, r: number, g: number, b: number): void {
  const green = Math.max(g, 0) + DARK;
  out[i * 3] = Math.round(Math.log2(green) * BRIGHT);
  out[i * 3 + 1] = Math.round(Math.log2((Math.max(r, 0) + DARK) / green) * HUE);
  out[i * 3 + 2] = Math.round(Math.log2((Math.max(b, 0) + DARK) / green) * HUE);
}
function fromSteps(from: Int32Array, i: number, out: Float64Array): void {
  const green = 2 ** (from[i * 3] / BRIGHT);
  out[0] = Math.max(0, green * 2 ** (from[i * 3 + 1] / HUE) - DARK);
  out[1] = Math.max(0, green - DARK);
  out[2] = Math.max(0, green * 2 ** (from[i * 3 + 2] / HUE) - DARK);
}
/** What a cell of a box most likely holds: the mean of the three before it. Goes through `v` in place, `undo` or not. */
function foresee(v: Int32Array, [nx, ny]: readonly number[], undo: boolean): void {
  const many = v.length / 3, [row, sheet] = [nx * 3, nx * ny * 3];
  for (let q = 0; q < many; q++) {
    // To pack, from the end, so that what comes before is still there.
    const i = undo ? q : many - 1 - q, x = i % nx, y = Math.floor(i / nx) % ny, z = Math.floor(i / nx / ny);
    const near = (x ? 1 : 0) + (y ? 1 : 0) + (z ? 1 : 0);
    if (!near) continue;
    for (let c = 0; c < 3; c++) {
      const at = i * 3 + c, guess = Math.round(((x ? v[at - 3] : 0) + (y ? v[at - row] : 0) + (z ? v[at - sheet] : 0)) / near);
      v[at] += undo ? guess : -guess;
    }
  }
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
      return [name, [out, 3]];
    }
    if (/^section\d+ w$/.test(name)) return [name, [Int32Array.from({ length: (list.length / 4) * 3 }, (_, i) => Math.round(list[Math.floor(i / 3) * 4 + (i % 3)] / TURN)), 3]];
    if (!box) return [name, [list, strides(name)]];
    const out = new Int32Array((list.length / 4) * 3), at = (i: number, c: number): number => DataUtils.fromHalfFloat(list[i * 4 + c]);
    for (let i = 0; i < list.length / 4; i++) {
      if (kind === 'a') toSteps(out, i, at(i, 0), at(i, 1), at(i, 2));
      else for (let c = 0; c < 3; c++) out[i * 3 + c] = Math.round(at(i, c) * AIM);
    }
    foresee(out, about.volumes[Number(box[1])].n, false);
    return [name, [folded(out), 3]];
  }));
}

/** The light as the materials read it. */
export function whole(about: About, lists: Lists): Lists {
  const rgb = new Float64Array(3);
  return Object.fromEntries(Object.entries(lists).map(([name, list]): [string, List] => {
    const [kind, box] = [name.split(' ')[1], /^volume(\d) [ab]$/.exec(name)];
    const many = list.length / 3;
    if (/^section\d+ e$/.test(name)) {
      const out = new Uint32Array(many);
      for (let i = 0; i < many; i++) {
        fromSteps(list as Int32Array, i, rgb);
        out[i] = shared(rgb[0], rgb[1], rgb[2]);
      }
      return [name, out];
    }
    if (/^section\d+ w$/.test(name)) return [name, Int8Array.from({ length: many * 4 }, (_, i) => (i % 4 === 3 ? 0 : Math.max(-127, Math.min(127, list[(i >> 2) * 3 + (i % 4)] * TURN))))];
    if (!box) return [name, list];
    const steps = unfolded(list);
    foresee(steps, about.volumes[Number(box[1])].n, true);
    const out = new Uint16Array(many * 4);
    for (let i = 0; i < many; i++) {
      if (kind === 'a') fromSteps(steps, i, rgb);
      else for (let c = 0; c < 3; c++) rgb[c] = steps[i * 3 + c] / AIM;
      for (let c = 0; c < 3; c++) out[i * 4 + c] = DataUtils.toHalfFloat(rgb[c]);
    }
    return [name, out];
  }));
}
