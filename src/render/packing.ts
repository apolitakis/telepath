/** How a build stores the numbers of a model so that gzip squeezes them: each as how far it is from a guess. `tools/pack.ts` packs, `files.ts` unpacks. */

/** Pieces of a model that lie in another file, since other models have them too: where they go, where they are and how long each is. */
export interface Same { file: string; pieces: [at: number, from: number, long: number][] }

/**
 * One list of numbers in a model file: where it is, how many, how many to a corner, how many bytes each, and the step of a fraction that was stored as a whole number.
 * `rise`: these are the triangles' corners, and each says how far below the next new one it is. `by`: guessed from the triangles of the list that starts there.
 */
export interface Sorted { at: number; count: number; wide: number; bytes: 1 | 2 | 4; step?: number; rise?: true; by?: number }

/** How many triangles back it looks for the one on the other side of an edge. */
const BACK = 4;

/** For every corner, which earlier ones to guess it from: the two beside it in the triangle that brings it, and the one across from them. -1 is none. */
export function beside(index: Int32Array, many: number): Int32Array {
  const near = new Int32Array(many * 3).fill(-1);
  let next = 0;
  for (let i = 0; i < index.length && next < many; i++) {
    if (index[i] !== next) continue;
    const v = next++, t = i - (i % 3), b = index[t + ((i + 1) % 3)], c = index[t + ((i + 2) % 3)];
    if (b < v && c < v) {
      near[v * 3] = b;
      near[v * 3 + 1] = c;
      for (let q = t - 3; q >= 0 && q >= t - 3 * BACK; q -= 3) {
        const x = index[q], y = index[q + 1], z = index[q + 2];
        if ((x !== b && y !== b && z !== b) || (x !== c && y !== c && z !== c)) continue;
        near[v * 3 + 2] = x !== b && x !== c ? x : y !== b && y !== c ? y : z;
        break;
      }
    } else if (b < v || c < v) near[v * 3] = b < v ? b : c;
  }
  return near;
}

function guess(v: Int32Array, i: number, w: number, wide: number, near: Int32Array | undefined, flat: boolean): number {
  if (near) {
    const b = near[i * 3], c = near[i * 3 + 1], o = near[i * 3 + 2];
    if (b >= 0) {
      const one = v[b * wide + w];
      if (c < 0) return one;
      const two = v[c * wide + w];
      return o < 0 || !flat ? (one + two) >> 1 : one + two - v[o * wide + w];
    }
  }
  return i ? v[(i - 1) * wide + w] : 0;
}

/** Puts one list in order for gzip: first all low bytes, then all high ones. Gives the whole numbers it stood for. */
export function sort(raw: Uint8Array, s: Sorted, near?: Int32Array): Int32Array {
  const { at, count, wide, bytes, step } = s;
  const view = new DataView(raw.buffer, raw.byteOffset + at, count * wide * bytes);
  const v = new Int32Array(count * wide);
  for (let i = 0; i < v.length; i++) v[i] = step ? Math.round(view.getFloat32(i * 4, true) / step) : bytes === 4 ? view.getInt32(i * 4, true) : bytes === 2 ? (s.rise ? view.getUint16(i * 2, true) : view.getInt16(i * 2, true)) : view.getInt8(i);
  const out = new Uint8Array(v.length * bytes);
  const spare = 32 - bytes * 8;
  let next = 0;
  for (let w = 0; w < wide; w++) for (let i = 0; i < count; i++) {
    const now = v[i * wide + w];
    const d = ((s.rise ? next - now : now - guess(v, i, w, wide, near, bytes > 1)) << spare) >> spare;
    if (s.rise && now === next) next++;
    const z = (d << 1) ^ (d >> 31);
    for (let b = 0; b < bytes; b++) out[(b * wide + w) * count + i] = (z >>> (b * 8)) & 255;
  }
  raw.set(out, at);
  return v;
}

/** The way back. */
export function restore(raw: ArrayBuffer, s: Sorted, near?: Int32Array): Int32Array {
  const { at, count, wide, bytes, step } = s;
  const n = count * wide;
  const was = new Uint8Array(raw, at, n * bytes).slice();
  const view = new DataView(raw, at, n * bytes);
  const v = new Int32Array(n);
  const spare = 32 - bytes * 8;
  let next = 0;
  for (let w = 0; w < wide; w++) for (let i = 0; i < count; i++) {
    let z = 0;
    for (let b = 0; b < bytes; b++) z |= was[(b * wide + w) * count + i] << (b * 8);
    const d = (z >>> 1) ^ -(z & 1);
    const k = i * wide + w;
    if (s.rise) {
      v[k] = next - d;
      if (!d) next++;
    } else v[k] = ((d + guess(v, i, w, wide, near, bytes > 1)) << spare) >> spare;
    if (step) view.setFloat32(k * 4, v[k] * step, true);
    else if (bytes === 4) view.setInt32(k * 4, v[k], true);
    else if (bytes === 2) view.setInt16(k * 2, v[k], true);
    else view.setInt8(k, v[k]);
  }
  return v;
}

/** Gives every list back, the triangles before the corners that are guessed from them. */
export function restoreAll(raw: ArrayBuffer, lists: readonly Sorted[]): void {
  const index = new Map<number, Int32Array>();
  const near = new Map<number, Int32Array>();
  for (const s of lists) {
    if (s.by !== undefined && !near.has(s.by)) near.set(s.by, beside(index.get(s.by)!, s.count));
    const v = restore(raw, s, s.by === undefined ? undefined : near.get(s.by));
    if (s.rise) index.set(s.at, v);
  }
}
