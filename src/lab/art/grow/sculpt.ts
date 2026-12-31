import { BufferAttribute, BufferGeometry, Vector3 } from 'three';
import type { Pen } from './kit.ts';
import { LAYER } from './surfaces.ts';

/**
 * Shapes from distance fields: every part is a function that says how far a point is from it. Parts melt into each other, get folds pressed into
 * them, and the surface where the distance is zero becomes a mesh.
 */
export type Field = (x: number, y: number, z: number) => number;
type P3 = [number, number, number];

export const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
export const ease = (lo: number, hi: number, v: number): number => {
  const t = clamp((v - lo) / (hi - lo), 0, 1);
  return t * t * (3 - 2 * t);
};
/** Smooth union: `k` is how far apart they start to melt. */
export const melt = (a: number, b: number, k: number): number => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * h * k * (1 / 6);
};
export const carve = (a: number, b: number, k: number): number => -melt(-a, b, k);
export const ball = (c: P3, r: P3): Field => (x, y, z) => {
  const [a, b, d] = [(x - c[0]) / r[0], (y - c[1]) / r[1], (z - c[2]) / r[2]];
  const k0 = Math.hypot(a, b, d);
  const k1 = Math.hypot(a / r[0], b / r[1], d / r[2]);
  return k1 < 1e-6 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
};
/** A limb: a rod that is ra thick at a and rb thick at b. */
export const limb = (a: P3, b: P3, ra: number, rb: number, flat = 1): Field => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2;
  return (x, y, z) => {
    const [px, py, pz] = [x - a[0], y - a[1], z - a[2]];
    const t = clamp((px * d[0] + py * d[1] + pz * d[2]) / l2, 0, 1);
    return Math.hypot(px - d[0] * t, py - d[1] * t, (pz - d[2] * t) / flat) * (flat < 1 ? flat : 1) - mix(ra, rb, t);
  };
};
export const block = (c: P3, h: P3, round: number, turnY = 0, tiltX = 0): Field => {
  const [cy, sy, cx, sx] = [Math.cos(turnY), Math.sin(turnY), Math.cos(tiltX), Math.sin(tiltX)];
  return (x, y, z) => {
    const [px, py, pz] = [x - c[0], y - c[1], z - c[2]];
    const [qx, qz] = [cy * px - sy * pz, sy * px + cy * pz];
    const [ry, rz] = [cx * py + sx * qz, -sx * py + cx * qz];
    const [a, b, d] = [Math.abs(qx) - h[0] + round, Math.abs(ry) - h[1] + round, Math.abs(rz) - h[2] + round];
    return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(d, 0)) + Math.min(Math.max(a, b, d), 0) - round;
  };
};
export const both = (f: Field): Field => (x, y, z) => f(Math.abs(x), y, z);

const seedOf = (x: number, y: number, z: number): number => {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** Soft noise in space, -1 to 1. */
export function cloud(x: number, y: number, z: number): number {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const s = (t: number): number => t * t * t * (t * (t * 6 - 15) + 10);
  const [u, v, w] = [s(x - i), s(y - j), s(z - k)];
  const at = (a: number, b: number, c: number): number => seedOf(i + a, j + b, k + c);
  return mix(mix(mix(at(0, 0, 0), at(1, 0, 0), u), mix(at(0, 1, 0), at(1, 1, 0), u), v), mix(mix(at(0, 0, 1), at(1, 0, 1), u), mix(at(0, 1, 1), at(1, 1, 1), u), v), w) * 2 - 1;
}

export interface Part {
  field: Field;
  pen: Partial<Pen> & Pick<Pen, 'skin' | 'tint'>;
}

let coarser = 1;
/** Makes the next shapes out of cells this many times larger, for people seen from afar. */
export const coarsen = (times: number): void => void (coarser = times);

/** Turns parts into a mesh, at `cell` meters. Only cells near the surface are looked at. */
export function cast(parts: Part[], lo: P3, hi: P3, cell: number): BufferGeometry {
  cell *= coarser;
  // Only parts within reach of the block at hand are asked.
  let some = parts;
  const whole: Field = (x, y, z) => {
    let d = 1e9;
    for (const p of some) d = Math.min(d, p.field(x, y, z));
    return d;
  };
  const near = new Map<number, Part[]>();
  const [bx, by] = [0, 1].map((a) => Math.ceil((Math.ceil((hi[a] - lo[a]) / cell) + 1) / 8));
  const blockOf = (i: number, j: number, k: number): number => ((k >> 3) * by + (j >> 3)) * bx + (i >> 3);
  const [nx, ny, nz] = [0, 1, 2].map((a) => Math.ceil((hi[a] - lo[a]) / cell) + 1);
  const B = 8;
  const values = new Float32Array(nx * ny * nz).fill(1e3);
  const live: number[] = [];
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    // A block that is farther from everything than its own size can't hold any surface. Folds bend distances, so leave some room.
    const far = parts.map((p) => p.field(lo[0] + (i + B / 2) * cell, lo[1] + (j + B / 2) * cell, lo[2] + (k + B / 2) * cell));
    const d = Math.min(...far);
    if (Math.abs(d) > B * cell * 1.5) {
      if (d < 0) for (let c = k; c < Math.min(nz, k + B); c++) for (let b = j; b < Math.min(ny, j + B); b++) values.fill(-1e3, (c * ny + b) * nx + i, (c * ny + b) * nx + Math.min(nx, i + B));
      continue;
    }
    live.push(i, j, k);
    some = parts.filter((_, p) => far[p] < B * cell * 2);
    near.set(blockOf(i, j, k), some);
    for (let c = k; c < Math.min(nz, k + B); c++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++) {
      values[(c * ny + b) * nx + a] = whole(lo[0] + a * cell, lo[1] + b * cell, lo[2] + c * cell);
    }
  }
  const ids = new Int32Array(nx * ny * nz).fill(-1);
  const pos: number[] = [];
  const index: number[] = [];
  const steps = [1, nx, nx * ny];
  const corner = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1];
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const visit = (what: (a: number, b: number, c: number, at: number) => void): void => {
    for (let l = 0; l < live.length; l += 3) {
      const [i, j, k] = [live[l], live[l + 1], live[l + 2]];
      for (let c = k; c < Math.min(nz - 1, k + B); c++) for (let b = j; b < Math.min(ny - 1, j + B); b++) for (let a = i; a < Math.min(nx - 1, i + B); a++) what(a, b, c, (c * ny + b) * nx + a);
    }
  };
  visit((a, b, c, at) => {
    let mask = 0;
    for (let q = 0; q < 8; q++) if (values[at + corner[q]] < 0) mask |= 1 << q;
    if (mask === 0 || mask === 255) return;
    const sum = [0, 0, 0];
    let many = 0;
    for (const [p, q] of edges) {
      const [u, v] = [values[at + corner[p]], values[at + corner[q]]];
      if (u < 0 === v < 0) continue;
      const t = u / (u - v);
      for (let x = 0; x < 3; x++) sum[x] += ((p >> x) & 1) + (((q >> x) & 1) - ((p >> x) & 1)) * t;
      many++;
    }
    ids[at] = pos.length / 3;
    pos.push(lo[0] + (a + sum[0] / many) * cell, lo[1] + (b + sum[1] / many) * cell, lo[2] + (c + sum[2] / many) * cell);
  });
  visit((a, b, c, at) => {
    const u = values[at];
    [[a, b, c], [b, c, a], [c, a, b]].forEach(([, q, r], axis) => {
      if (q === 0 || r === 0) return;
      const w = values[at + steps[axis]];
      if (u < 0 === w < 0) return;
      const [s, t] = [steps[(axis + 1) % 3], steps[(axis + 2) % 3]];
      const f = [ids[at - s - t], ids[at - t], ids[at], ids[at - s]];
      if (f.some((v) => v < 0)) return;
      if (u < 0) index.push(f[0], f[1], f[2], f[0], f[2], f[3]);
      else index.push(f[0], f[2], f[1], f[0], f[3], f[2]);
    });
  });
  const many = pos.length / 3;
  const normal = new Int8Array(many * 4);
  const pens = new Float32Array(many * 4);
  const tints = new Uint8Array(many * 4);
  const n = new Vector3();
  const e = cell * 0.5;
  for (let i = 0; i < many; i++) {
    let [x, y, z] = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
    some = near.get(blockOf(...([x, y, z].map((v, a) => Math.floor((v - lo[a]) / cell)) as P3))) ?? parts;
    // Slide each point onto the true surface.
    for (let k = 0; k < 2; k++) {
      n.set(whole(x + e, y, z) - whole(x - e, y, z), whole(x, y + e, z) - whole(x, y - e, z), whole(x, y, z + e) - whole(x, y, z - e)).divideScalar(2 * e);
      const steep = n.length();
      const d = clamp(whole(x, y, z) / Math.max(steep, 0.4), -cell, cell);
      n.divideScalar(steep || 1);
      [x, y, z] = [x - n.x * d, y - n.y * d, z - n.z * d];
    }
    [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]] = [x, y, z];
    normal.set([n.x * 127, n.y * 127, n.z * 127], i * 4);
    let best = some[0];
    let least = 1e9;
    for (const p of some) {
      const d = p.field(x, y, z);
      if (d < least) [least, best] = [d, p];
    }
    const { skin, tint, rough = 1, dirt = 0.2, glow = 0, metal = 0 } = best.pen;
    pens.set([LAYER[skin], rough, dirt, glow], i * 4);
    tints.set([(tint >> 16) & 255, (tint >> 8) & 255, tint & 255, metal * 255], i * 4);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(normal, 4, true));
  g.setAttribute('pen', new BufferAttribute(pens, 4));
  g.setAttribute('tint', new BufferAttribute(tints, 4, true));
  g.setIndex(new BufferAttribute(new Uint32Array(index), 1));
  return g;
}
