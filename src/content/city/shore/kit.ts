import type { Box } from '../../shape.ts';

/**
 * Builds the large things along the water from simple shapes: lighthouses, cranes, ships, planes. Everything is worked out here, without files,
 * since the game's page has no room left for them. render/shore.ts draws it.
 */
export type V3 = readonly [x: number, y: number, z: number];
/** What a surface is made of. render/shore.ts has the paint for each. */
export const STUFF = ['paint', 'concrete', 'steel', 'lamp', 'rooms', 'ribbed', 'glass', 'hull', 'blink', 'tint', 'rock', 'marking'] as const;
export type Stuff = (typeof STUFF)[number];
/** A light that one sees through smog, as a glow around it. */
export interface Glow { at: V3; color: number; size: number; /** Seconds from one flash to the next, or 0 for a steady one. */ every: number }

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export class Kit {
  readonly position: number[] = [];
  readonly normal: number[] = [];
  /** Red, green and blue, and what it is made of. */
  readonly color: number[] = [];
  /** Meters along a surface and up, for windows, ribs and seams. */
  readonly uv: number[] = [];
  readonly index: number[] = [];
  readonly glows: Glow[] = [];
  readonly solids: Box[] = [];
  private paint: [r: number, g: number, b: number, stuff: number] = [128, 128, 128, 0];
  private where = { x: 0, y: 0, z: 0, sin: 0, cos: 1 };

  /** Forgets the shape once the card has it. What is solid stays. */
  drop(): void {
    for (const list of [this.position, this.normal, this.color, this.uv, this.index]) list.length = 0;
  }
  use(stuff: Stuff, color: number): this {
    this.paint = [(color >> 16) & 255, (color >> 8) & 255, color & 255, STUFF.indexOf(stuff)];
    return this;
  }
  /** Puts what `make` builds somewhere else, turned by so many degrees to the left. */
  at(x: number, y: number, z: number, turn: number, make: () => void): this {
    const { where } = this, a = (turn * Math.PI) / 180, [sin, cos] = [Math.sin(a), Math.cos(a)];
    const [px, py, pz] = this.place([x, y, z]);
    this.where = { x: px, y: py, z: pz, sin: where.sin * cos + where.cos * sin, cos: where.cos * cos - where.sin * sin };
    make();
    this.where = where;
    return this;
  }
  place([x, y, z]: V3): V3 {
    const { x: a, y: b, z: c, sin, cos } = this.where;
    return [a + x * cos + z * sin, b + y, c - x * sin + z * cos];
  }
  private vertex(p: V3, n: V3, u: number, v: number): number {
    const { sin, cos } = this.where;
    this.position.push(...this.place(p));
    this.normal.push(n[0] * cos + n[2] * sin, n[1], -n[0] * sin + n[2] * cos);
    this.color.push(...this.paint);
    this.uv.push(u, v);
    return this.position.length / 3 - 1;
  }
  /** A flat piece with four corners, seen from the side where they go round to the left. */
  quad(a: V3, b: V3, c: V3, d: V3, u = Math.hypot(...sub(b, a)), v = Math.hypot(...sub(d, a))): this {
    const n = unit(cross(sub(b, a), sub(d, a)));
    const i = this.vertex(a, n, 0, 0);
    this.vertex(b, n, u, 0); this.vertex(c, n, u, v); this.vertex(d, n, 0, v);
    this.index.push(i, i + 1, i + 2, i, i + 2, i + 3);
    return this;
  }
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): this {
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]).quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]).quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
    return this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]).quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
  }
  /** A square bar from one point to another, `w` wide and `h` high. */
  beam(a: V3, b: V3, w: number, h = w): this {
    const d = unit(sub(b, a)), side = Math.abs(d[1]) > 0.98 ? ([1, 0, 0] as V3) : unit(cross([0, 1, 0], d)), up = cross(d, side);
    const c = (p: V3, s: number, t: number): V3 => [0, 1, 2].map((k) => p[k] + (side[k] * s * w) / 2 + (up[k] * t * h) / 2) as unknown as V3;
    for (const [s, t, q, r] of [[1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1], [-1, -1, 1, -1]]) this.quad(c(b, s, t), c(a, s, t), c(a, q, r), c(b, q, r));
    return this;
  }
  /** Rings of points, one after the other, joined by a smooth skin. Every ring has as many points, and goes the same way round. */
  loft(rings: readonly (readonly V3[])[], ends = true, along = 1): this {
    const many = rings[0].length, rows = rings.length, first = this.position.length / 3, n = Array.from({ length: many * rows }, (): [number, number, number] => [0, 0, 0]);
    const faces: number[] = [];
    const at = (k: number): V3 => rings[Math.floor(k / many)][k % many];
    for (let r = 0; r + 1 < rows; r++) for (let k = 0; k < many; k++) {
      const [a, b, c, d] = [r * many + k, r * many + ((k + 1) % many), (r + 1) * many + ((k + 1) % many), (r + 1) * many + k];
      for (const t of [[a, b, c], [a, c, d]]) {
        const f = cross(sub(at(t[1]), at(t[0])), sub(at(t[2]), at(t[0])));
        if (Math.hypot(...f) < 1e-9) continue;
        for (const q of t) for (const x of [0, 1, 2]) n[q][x] += f[x];
        faces.push(...t);
      }
    }
    let v = 0;
    for (let r = 0; r < rows; r++) {
      if (r > 0) v += Math.hypot(...sub(rings[r][0], rings[r - 1][0])) * along;
      let u = 0;
      for (let k = 0; k < many; k++) {
        if (k > 0) u += Math.hypot(...sub(rings[r][k], rings[r][k - 1]));
        this.vertex(rings[r][k], unit(n[r * many + k]), u, v);
      }
    }
    for (const f of faces) this.index.push(first + f);
    if (ends) for (const [ring, back] of [[rings[0], true], [rings[rows - 1], false]] as const) this.lid(back ? ring.toReversed() : ring);
    return this;
  }
  /** A flat shape without dents, seen from where its corners go round to the left. */
  lid(ring: readonly V3[]): this {
    let n: V3 = [0, 0, 0];
    for (let k = 1; k + 1 < ring.length; k++) { const f = cross(sub(ring[k], ring[0]), sub(ring[k + 1], ring[0])); n = [n[0] + f[0], n[1] + f[1], n[2] + f[2]]; }
    if (Math.hypot(...n) < 1e-9) return this;
    const first = this.position.length / 3;
    for (const p of ring) this.vertex(p, unit(n), p[0], p[2]);
    for (let k = 1; k + 1 < ring.length; k++) this.index.push(first, first + k, first + k + 1);
    return this;
  }
  /** Something round that stands upright: how wide it is at which height, from below. */
  turned(rings: readonly (readonly [r: number, y: number])[], many = 20, ends = true, x = 0, z = 0): this {
    return this.loft(rings.map(([r, y]) => Array.from({ length: many }, (_, k): V3 => { const a = (-k / many) * Math.PI * 2; return [x + Math.cos(a) * r, y, z + Math.sin(a) * r]; })), ends);
  }
  /** A round bar between two points. */
  tube(a: V3, b: V3, r: number, many = 8, to = r): this {
    const d = unit(sub(b, a)), side = Math.abs(d[1]) > 0.98 ? ([1, 0, 0] as V3) : unit(cross([0, 1, 0], d)), up = cross(d, side);
    const ring = (p: V3, w: number): V3[] => Array.from({ length: many }, (_, k): V3 => { const t = (k / many) * Math.PI * 2, [s, c] = [Math.sin(t) * w, Math.cos(t) * w]; return [0, 1, 2].map((q) => p[q] + side[q] * c + up[q] * s) as unknown as V3; });
    return this.loft([ring(a, r), ring(b, to)]);
  }
  /** A light that shows from far off. */
  glow(at: V3, color: number, size = 1, every = 0): this {
    this.glows.push({ at: this.place(at), color, size, every });
    return this;
  }
  /** A box that nobody gets through. Turned ones keep their shape. */
  solid(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): this {
    const plan = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].flatMap(([x, z]) => { const p = this.place([x, 0, z]); return [p[0], p[2]]; });
    const xs = plan.filter((_, k) => k % 2 === 0), zs = plan.filter((_, k) => k % 2 === 1), { sin, cos, y } = this.where;
    const square = Math.abs(sin * cos) < 1e-6;
    this.solids.push({ x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), y0: y + y0, y1: y + y1, skin: 'metal', ...(square ? {} : { plan }) });
    return this;
  }
}
