import { BufferAttribute, BufferGeometry } from 'three';

/** One lump of clay: a line that is thick at both ends, or a rounded block. Meters, in the pose the bones rest in. */
export interface Lump {
  a: readonly [number, number, number];
  /** The other end. Left out, it is a ball. */
  b?: readonly [number, number, number];
  /** Thickness at a and at b. */
  r: number;
  rb?: number;
  /** Half the size of a block around a, instead of a line. */
  block?: readonly [number, number, number];
  /** Flattens it: thickness along x, y and z times this. */
  flat?: readonly [number, number, number];
  bone: number;
  /** Which paint it gets. */
  paint: number;
  /** How softly it melts into its neighbors, in meters. */
  melt?: number;
  /** Cuts away instead of adding. */
  cut?: boolean;
}

function far(l: Lump, x: number, y: number, z: number): number {
  const [fx, fy, fz] = l.flat ?? [1, 1, 1];
  const px = (x - l.a[0]) / fx;
  const py = (y - l.a[1]) / fy;
  const pz = (z - l.a[2]) / fz;
  const least = Math.min(fx, fy, fz);
  if (l.block) {
    const qx = Math.abs(px) - l.block[0];
    const qy = Math.abs(py) - l.block[1];
    const qz = Math.abs(pz) - l.block[2];
    const o = Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0));
    return (o + Math.min(Math.max(qx, qy, qz), 0) - l.r) * least;
  }
  if (!l.b) return (Math.hypot(px, py, pz) - l.r) * least;
  const bx = (l.b[0] - l.a[0]) / fx;
  const by = (l.b[1] - l.a[1]) / fy;
  const bz = (l.b[2] - l.a[2]) / fz;
  const t = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)));
  return (Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (l.r + ((l.rb ?? l.r) - l.r) * t)) * least;
}

/** The same, but lumps in different parts don't melt together: arms would grow webs to the coat when they go up. */
export function sculptParts(lumps: readonly Lump[], cell: number, partOf: (bone: number) => number): BufferGeometry {
  const parts = [...new Set(lumps.map((l) => partOf(l.bone)))].map((k) => sculpt(lumps.filter((l) => partOf(l.bone) === k), cell));
  const whole = new BufferGeometry();
  for (const name of ['position', 'normal', 'skinIndex', 'skinWeight', 'paint']) {
    const all = parts.map((g) => g.getAttribute(name) as BufferAttribute);
    const size = all[0].itemSize;
    const into = name === 'skinIndex' ? new Uint8Array(all.reduce((s, a) => s + a.count * size, 0)) : new Float32Array(all.reduce((s, a) => s + a.count * size, 0));
    let o = 0;
    for (const a of all) {
      into.set(a.array, o);
      o += a.count * size;
    }
    whole.setAttribute(name, new BufferAttribute(into, size));
  }
  const index: number[] = [];
  let before = 0;
  for (const g of parts) {
    for (const i of g.index!.array) index.push(i + before);
    before += g.getAttribute('position').count;
  }
  whole.setIndex(index);
  return whole;
}

/**
 * Melts lumps into one smooth skin and hangs it on bones. It samples a grid and puts one corner in every cell that the
 * surface crosses, so there are no seams, and joints bend without gaps.
 */
export function sculpt(lumps: readonly Lump[], cell: number): BufferGeometry {
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (const l of lumps) {
    if (l.cut) continue;
    for (const e of [l.a, l.b ?? l.a]) for (const k of [0, 1, 2]) {
      const r = (Math.max(l.r, l.rb ?? 0) + (l.block?.[k] ?? 0)) * (l.flat?.[k] ?? 1) + cell * 2.5;
      lo[k] = Math.min(lo[k], e[k] - r);
      hi[k] = Math.max(hi[k], e[k] + r);
    }
  }
  const n = [0, 1, 2].map((k) => Math.ceil((hi[k] - lo[k]) / cell) + 1);
  const field = new Float32Array(n[0] * n[1] * n[2]);
  const value = (x: number, y: number, z: number): number => {
    let d = 1e3;
    for (const l of lumps) {
      const e = far(l, x, y, z);
      const k = l.melt ?? cell;
      if (l.cut) {
        const h = Math.max(k - Math.abs(-e - d), 0) / k;
        d = Math.max(d, -e) + h * h * k * 0.25;
      } else {
        const h = Math.max(k - Math.abs(e - d), 0) / k;
        d = Math.min(d, e) - h * h * k * 0.25;
      }
    }
    return d;
  };
  for (let k = 0, i = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let h = 0; h < n[0]; h++, i++) field[i] = value(lo[0] + h * cell, lo[1] + j * cell, lo[2] + k * cell);

  const step = [1, n[0], n[0] * n[1]];
  const at = new Int32Array(field.length).fill(-1);
  const position: number[] = [];
  const index: number[] = [];
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let h = 0; h < n[0] - 1; h++) {
    const i = h + j * step[1] + k * step[2];
    let [x, y, z, hits] = [0, 0, 0, 0];
    for (let e = 0; e < 12; e++) {
      const axis = e >> 2;
      const u = (axis + 1) % 3;
      const v = (axis + 2) % 3;
      const [ou, ov] = [e & 1, (e >> 1) & 1];
      const p = i + ou * step[u] + ov * step[v];
      const [f, g] = [field[p], field[p + step[axis]]];
      if (f < 0 === g < 0) continue;
      const c = [0, 0, 0];
      c[axis] = f / (f - g);
      c[u] = ou;
      c[v] = ov;
      x += c[0];
      y += c[1];
      z += c[2];
      hits++;
    }
    if (hits === 0) continue;
    at[i] = position.length / 3;
    position.push(lo[0] + (h + x / hits) * cell, lo[1] + (j + y / hits) * cell, lo[2] + (k + z / hits) * cell);
  }
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let h = 1; h < n[0] - 1; h++) {
    const i = h + j * step[1] + k * step[2];
    for (const axis of [0, 1, 2]) {
      const inside = field[i] < 0;
      if (inside === field[i + step[axis]] < 0) continue;
      const [u, v] = [step[(axis + 1) % 3], step[(axis + 2) % 3]];
      const [a, b, c, d] = [at[i], at[i - u], at[i - u - v], at[i - v]];
      if (inside) index.push(a, b, c, a, c, d);
      else index.push(a, c, b, a, d, c);
    }
  }

  const count = position.length / 3;
  const normal = new Float32Array(count * 3);
  const skinIndex = new Uint8Array(count * 4);
  const skinWeight = new Float32Array(count * 4);
  const solid = lumps.filter((l) => !l.cut);
  const paints = 1 + Math.max(...solid.map((l) => l.paint));
  /** How far each corner is from the nearest clay of each paint. */
  const reach = new Float32Array(count * paints).fill(Infinity);
  for (let v = 0; v < count; v++) {
    const [x, y, z] = [position[v * 3], position[v * 3 + 1], position[v * 3 + 2]];
    const e = cell * 0.6;
    const g = [value(x + e, y, z) - value(x - e, y, z), value(x, y + e, z) - value(x, y - e, z), value(x, y, z + e) - value(x, y, z - e)];
    const l = Math.hypot(...g) || 1;
    normal.set([g[0] / l, g[1] / l, g[2] / l], v * 3);
    // Bones pull by how near their clay is.
    const pull = new Map<number, number>();
    for (const s of solid) {
      const d = far(s, x, y, z);
      const o = v * paints + s.paint;
      if (d < reach[o]) reach[o] = d;
      const w = 1 / (0.25 + Math.max(0, d) / (s.melt ?? cell)) ** 4;
      pull.set(s.bone, Math.max(pull.get(s.bone) ?? 0, w));
    }
    const top = [...pull].toSorted((p, q) => q[1] - p[1]).slice(0, 4);
    const sum = top.reduce((s, [, w]) => s + w, 0);
    top.forEach(([bone, w], j) => {
      skinIndex[v * 4 + j] = bone;
      skinWeight[v * 4 + j] = w / sum;
    });
  }
  return edges(index, { position, normal, skinIndex, skinWeight }, reach, paints);
}

/**
 * Where two paints meet, the triangles between them get both and a number that crosses 0 exactly on the border, so
 * the edge is as sharp as the screen and not as coarse as the clay.
 */
function edges(index: readonly number[], from: { position: number[]; normal: Float32Array; skinIndex: Uint8Array; skinWeight: Float32Array }, reach: Float32Array, paints: number): BufferGeometry {
  const count = from.position.length / 3;
  const nearest = new Uint8Array(count);
  for (let i = 0; i < count; i++) for (let k = 1; k < paints; k++) if (reach[i * paints + k] < reach[i * paints + nearest[i]]) nearest[i] = k;
  const source: number[] = Array.from({ length: count }, (_, i) => i);
  const paint: number[] = Array.from({ length: count }, (_, i) => [nearest[i], nearest[i], -1]).flat();
  const out: number[] = [];
  for (let t = 0; t < index.length; t += 3) {
    const three = [index[t], index[t + 1], index[t + 2]];
    const [a, b, c] = three.map((i) => nearest[i]);
    if (a === b && b === c) {
      out.push(...three);
      continue;
    }
    const other = b === a ? c : b;
    for (const i of three) {
      out.push(source.length);
      source.push(i);
      paint.push(a, other, reach[i * paints + a] - reach[i * paints + other]);
    }
  }
  const pick = <T extends Float32Array | Uint8Array>(into: T, values: ArrayLike<number>, size: number): BufferAttribute => {
    source.forEach((i, j) => {
      for (let k = 0; k < size; k++) into[j * size + k] = values[i * size + k];
    });
    return new BufferAttribute(into, size);
  };
  const n = source.length;
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', pick(new Float32Array(n * 3), from.position, 3));
  geometry.setAttribute('normal', pick(new Float32Array(n * 3), from.normal, 3));
  geometry.setAttribute('skinIndex', pick(new Uint8Array(n * 4), from.skinIndex, 4));
  geometry.setAttribute('skinWeight', pick(new Float32Array(n * 4), from.skinWeight, 4));
  geometry.setAttribute('paint', new BufferAttribute(new Float32Array(paint), 3));
  geometry.setIndex(out);
  return geometry;
}
