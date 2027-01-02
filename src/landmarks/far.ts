import { BufferAttribute, BufferGeometry, InstancedBufferAttribute, InstancedBufferGeometry } from 'three';
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';

/**
 * A landmark from afar: everything that is large, as one mesh with the light in its corners, and the copies of its parts as another. So a tower
 * on the skyline takes three draws with its windows, whatever it is made of.
 */

/** Meters from which on a landmark is drawn like this. */
export const FAR = 350;
/** How many meters its shapes may stray, which is under two pixels at `FAR`, and how many of these one step of the light and a turned surface count for. */
const OFF = 0.7, LIGHT = 0.1, TURN = 0.07;
/** Parts whose radius is smaller than this can't be seen from there, unless they shine. */
const LEAST = 0.6;
/** Triangles for all copies of one part. */
const SHARE = 3000;
/** Smoldering is no light: from this on a corner shines, as the pen has it. */
const SHINES = 0.16;

interface Made { index: Uint32Array; from: BufferGeometry }
/** What is left of a mesh, with only the corners it still uses. */
function gather(list: readonly Made[], names: readonly string[]): BufferGeometry {
  const many = list.map(({ index, from }) => { const to = new Int32Array(from.getAttribute('position').count).fill(-1); let n = 0; for (const v of index) if (to[v] < 0) to[v] = n++; return { to, n }; });
  const count = many.reduce((a, m) => a + m.n, 0), out = new BufferGeometry();
  for (const name of names) {
    const like = list[0].from.getAttribute(name) as BufferAttribute, k = like.itemSize;
    const all = new (like.array.constructor as new (n: number) => Float32Array)(count * k);
    let base = 0;
    list.forEach(({ from }, q) => { const a = from.getAttribute(name).array, { to, n } = many[q]; for (let v = 0; v < to.length; v++) if (to[v] >= 0) for (let c = 0; c < k; c++) all[(base + to[v]) * k + c] = a[v * k + c]; base += n; });
    out.setAttribute(name, new BufferAttribute(all, k, like.normalized));
  }
  const index = new Uint32Array(list.reduce((a, l) => a + l.index.length, 0));
  let at = 0, base = 0;
  list.forEach((l, q) => { for (const v of l.index) index[at++] = base + many[q].to[v]; base += many[q].n; });
  return out.setIndex(new BufferAttribute(index, 1));
}

/** The large shapes as one. They come in the lighter form they have from nearer by. */
export function shapes(list: readonly BufferGeometry[]): BufferGeometry {
  const from = gather(list.map((g) => ({ from: g, index: g.index!.array as Uint32Array })), Object.keys(list[0].attributes));
  const n = from.getAttribute('norm').array, shine = from.getAttribute('shine').array, more = new Float32Array(shine.length * 6);
  for (let i = 0; i < shine.length; i++) for (let c = 0; c < 3; c++) {
    more[i * 6 + c] = Math.log2(((shine[i] >>> (9 * c)) & 511) * 2 ** ((shine[i] >>> 27) - 24) + 0.02);
    more[i * 6 + 3 + c] = n[i * 4 + c] / 127;
  }
  const [index] = MeshoptSimplifier.simplifyWithAttributes(from.index!.array as Uint32Array, from.getAttribute('position').array as Float32Array, 3, more, 6, [LIGHT, LIGHT, LIGHT, TURN, TURN, TURN], null, 0, OFF, ['ErrorAbsolute', 'Permissive']);
  return gather([{ from, index }], Object.keys(from.attributes));
}

export interface Copies { from: BufferGeometry; size: number; many: number; first: number }
/** All copies of all parts as one, which the material for copies draws as a single one. */
export function copies(list: readonly Copies[], rows: readonly Float32Array[], paint: Uint8Array): InstancedBufferGeometry | null {
  const some: { from: BufferGeometry; first: number; many: number }[] = [];
  for (const { from, size, many, first } of list) {
    const pen = from.getAttribute('pen').array;
    let bright = false;
    for (let i = 2; i < pen.length && !bright; i += 4) bright = pen[i] / 255 > SHINES;
    if (!many || (size < LEAST && !bright)) continue;
    const place = from.getAttribute('position').array as Float32Array, all = Uint32Array.from(from.index!.array);
    let [index] = (MeshoptSimplifier.simplify as (i: Uint32Array, p: Float32Array, k: number, to: number, off: number, how: string[]) => [Uint32Array, number])(all, place, 3, 0, OFF, ['ErrorAbsolute', 'Permissive', ...(bright ? [] : ['Prune'])]);
    if ((index.length / 3) * many > SHARE) [index] = MeshoptSimplifier.simplifySloppy(all, place, 3, null, Math.max(4, Math.floor(SHARE / many)) * 3, 1);
    if (index.length) some.push({ from: gather([{ from, index }], ['position', 'uv', 'norm', 'pen', 'tint']), first, many });
  }
  const corners = some.reduce((a, s) => a + s.from.getAttribute('position').count * s.many, 0), sides = some.reduce((a, s) => a + s.from.index!.count * s.many, 0);
  if (!sides) return null;
  const [p, uv, norm, pen, tint, index] = [new Float32Array(corners * 3), new Float32Array(corners * 2), new Int8Array(corners * 4), new Uint8Array(corners * 4), new Uint8Array(corners * 4), new Uint32Array(sides)];
  let [at, to] = [0, 0];
  for (const { from, first, many } of some) {
    const a = ['position', 'uv', 'norm', 'pen', 'tint'].map((k) => from.getAttribute(k).array), n = from.getAttribute('position').count, i = from.index!.array;
    for (let k = first; k < first + many; k++) {
      for (const v of i) index[to++] = at + v;
      for (let v = 0; v < n; v++, at++) {
        const turned = [0, 0, 0];
        for (let r = 0; r < 3; r++) {
          const [x, y, z, w] = [rows[r][k * 4], rows[r][k * 4 + 1], rows[r][k * 4 + 2], rows[r][k * 4 + 3]];
          p[at * 3 + r] = x * a[0][v * 3] + y * a[0][v * 3 + 1] + z * a[0][v * 3 + 2] + w;
          turned[r] = x * a[2][v * 4] + y * a[2][v * 4 + 1] + z * a[2][v * 4 + 2];
        }
        const long = Math.hypot(...turned) || 1;
        for (let r = 0; r < 3; r++) norm[at * 4 + r] = Math.round((turned[r] / long) * 127);
        norm[at * 4 + 3] = a[2][v * 4 + 3];
        for (let c = 0; c < 2; c++) uv[at * 2 + c] = a[1][v * 2 + c];
        for (let c = 0; c < 4; c++) pen[at * 4 + c] = a[3][v * 4 + c];
        // White takes the color of the copy, as in the material.
        const own = a[4][v * 4] + a[4][v * 4 + 1] + a[4][v * 4 + 2] > 762 ? paint : null;
        for (let c = 0; c < 3; c++) tint[at * 4 + c] = own ? own[k * 4 + c] : a[4][v * 4 + c];
        tint[at * 4 + 3] = a[4][v * 4 + 3];
      }
    }
  }
  const g = new InstancedBufferGeometry();
  for (const [name, values, k, whole] of [['position', p, 3, false], ['uv', uv, 2, false], ['norm', norm, 4, true], ['pen', pen, 4, true], ['tint', tint, 4, true]] as const) g.setAttribute(name, new BufferAttribute(values, k, whole));
  for (let r = 0; r < 3; r++) g.setAttribute(`row${r}`, new InstancedBufferAttribute(Float32Array.from([0, 1, 2, 3].map((c) => Number(c === r))), 4));
  g.setAttribute('paint', new InstancedBufferAttribute(new Uint8Array([255, 255, 255, 128]), 4, true));
  g.setIndex(new BufferAttribute(index, 1));
  g.instanceCount = 1;
  g.computeBoundingSphere();
  return g;
}
