/** Rays against the curved things that dress a look, for the light baker. */
import { linear } from '../src/content/looks.ts';
import { GLOWING, MATS, THIN, type Shape } from '../src/render/dress/shape.ts';

export interface MeshHit { t: number; n: [number, number, number]; color: [number, number, number]; thin: boolean; glows: boolean; corners: [number, number, number]; a: number; b: number }

/** Triangles sorted into a tree of boxes. */
export class Mesh {
  readonly shape: Shape;
  private readonly tris: Uint32Array;
  /** Six sides a node, then where its triangles or its second child start, and how many triangles. */
  private readonly bounds: number[] = [];
  private readonly links: number[] = [];
  private readonly p: Float64Array;
  private readonly stack = new Int32Array(128);
  private best = 0;
  private found = -1;
  private a = 0;
  private b = 0;

  constructor(shape: Shape) {
    this.shape = shape;
    this.p = Float64Array.from(shape.position);
    const n = shape.index.length / 3;
    this.tris = Uint32Array.from({ length: n }, (_, i) => i);
    const mid = [0, 1, 2].map((k) => Float64Array.from({ length: n }, (_, i) => (this.at(i, 0, k) + this.at(i, 1, k) + this.at(i, 2, k)) / 3));
    if (n > 0) this.split(0, n, mid);
  }

  private at(tri: number, corner: number, k: number): number {
    return this.p[this.shape.index[tri * 3 + corner] * 3 + k];
  }

  private split(from: number, to: number, mid: Float64Array[]): void {
    const node = this.links.length / 2;
    const lo = [Infinity, Infinity, Infinity];
    const hi = [-Infinity, -Infinity, -Infinity];
    for (let i = from; i < to; i++) for (let c = 0; c < 3; c++) for (let k = 0; k < 3; k++) {
      const v = this.at(this.tris[i], c, k);
      if (v < lo[k]) lo[k] = v;
      if (v > hi[k]) hi[k] = v;
    }
    this.bounds.push(...lo, ...hi);
    this.links.push(from, to - from);
    if (to - from <= 4) return;
    const wide = [0, 1, 2].map((k) => hi[k] - lo[k]);
    const m = mid[wide.indexOf(Math.max(...wide))];
    this.tris.subarray(from, to).sort((a, b) => m[a] - m[b]);
    const half = (from + to) >> 1;
    this.split(from, half, mid);
    this.links[node * 2] = this.links.length / 2;
    this.links[node * 2 + 1] = 0;
    this.split(half, to, mid);
  }

  thin(corner: number): boolean {
    return THIN.has(MATS[this.shape.mat[corner]]);
  }

  private walk(x: number, y: number, z: number, dx: number, dy: number, dz: number, far: number, any: boolean): boolean {
    this.best = far;
    this.found = -1;
    if (this.links.length === 0) return false;
    const { bounds, links, stack, p } = this;
    const { index } = this.shape;
    const [ix, iy, iz] = [1 / (dx || 1e-12), 1 / (dy || 1e-12), 1 / (dz || 1e-12)];
    let top = 0;
    stack[top++] = 0;
    while (top > 0) {
      const node = stack[--top];
      const o = node * 6;
      const x0 = (bounds[o] - x) * ix, x1 = (bounds[o + 3] - x) * ix;
      const y0 = (bounds[o + 1] - y) * iy, y1 = (bounds[o + 4] - y) * iy;
      const z0 = (bounds[o + 2] - z) * iz, z1 = (bounds[o + 5] - z) * iz;
      const near = Math.max(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), 0);
      if (near > Math.min(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1), this.best)) continue;
      const count = links[node * 2 + 1];
      if (count === 0) {
        stack[top++] = links[node * 2];
        stack[top++] = node + 1;
        continue;
      }
      for (let i = links[node * 2]; i < links[node * 2] + count; i++) {
        const t3 = this.tris[i] * 3;
        const [a, b, c] = [index[t3] * 3, index[t3 + 1] * 3, index[t3 + 2] * 3];
        const e1x = p[b] - p[a], e1y = p[b + 1] - p[a + 1], e1z = p[b + 2] - p[a + 2];
        const e2x = p[c] - p[a], e2y = p[c + 1] - p[a + 1], e2z = p[c + 2] - p[a + 2];
        const hx = dy * e2z - dz * e2y, hy = dz * e2x - dx * e2z, hz = dx * e2y - dy * e2x;
        const det = e1x * hx + e1y * hy + e1z * hz;
        if (Math.abs(det) < 1e-12) continue;
        const sx = x - p[a], sy = y - p[a + 1], sz = z - p[a + 2];
        const u = (sx * hx + sy * hy + sz * hz) / det;
        if (u < 0 || u > 1) continue;
        const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x;
        const v = (dx * qx + dy * qy + dz * qz) / det;
        if (v < 0 || u + v > 1) continue;
        const t = (e2x * qx + e2y * qy + e2z * qz) / det;
        if (t < 1e-4 || t >= this.best) continue;
        this.best = t;
        this.found = this.tris[i];
        this.a = u;
        this.b = v;
        if (any) return true;
      }
    }
    return this.found >= 0;
  }

  blocked(x: number, y: number, z: number, dx: number, dy: number, dz: number, far: number): boolean {
    return this.walk(x, y, z, dx, dy, dz, far, true);
  }

  ray(x: number, y: number, z: number, dx: number, dy: number, dz: number, far: number): MeshHit | null {
    if (!this.walk(x, y, z, dx, dy, dz, far, false)) return null;
    const { shape, a, b } = this;
    const corners = [0, 1, 2].map((k) => shape.index[this.found * 3 + k]) as [number, number, number];
    const n = [0, 1, 2].map((k) => shape.normal[corners[0] * 3 + k] * (1 - a - b) + shape.normal[corners[1] * 3 + k] * a + shape.normal[corners[2] * 3 + k] * b) as [number, number, number];
    return { t: this.best, n, color: linear(shape.color[corners[0]]), thin: this.thin(corners[0]), glows: GLOWING.has(MATS[shape.mat[corners[0]]]), corners, a, b };
  }

  /** Evens out the grain between neighbors that face the same way. */
  calm(light: Float32Array): Float32Array {
    const { index, normal, mat } = this.shape;
    const out = Float32Array.from(light);
    const weight = new Float32Array(mat.length).fill(1);
    for (let i = 0; i < index.length; i++) {
      const [a, b] = [index[i], index[i % 3 === 2 ? i - 2 : i + 1]];
      if (normal[a * 3] * normal[b * 3] + normal[a * 3 + 1] * normal[b * 3 + 1] + normal[a * 3 + 2] * normal[b * 3 + 2] < 0.9) continue;
      for (const [p, q] of [[a, b], [b, a]]) {
        for (let k = 0; k < 3; k++) out[p * 3 + k] += light[q * 3 + k] * 0.2;
        weight[p] += 0.2;
      }
    }
    for (let v = 0; v < weight.length; v++) for (let k = 0; k < 3; k++) out[v * 3 + k] /= weight[v];
    return out;
  }
}
