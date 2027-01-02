import { Matrix4, Quaternion, ShapeUtils, Vector2, Vector3 } from 'three';
import { Windows, type Front } from '../../src/lab/art/grow/glass.ts';
import { layerOf, type Surface } from '../../src/landmarks/surfaces.ts';
import signs from '../../src/landmarks/signs.json' with { type: 'json' };

/**
 * Builds a landmark out of solid things, in meters. It runs on the computer that makes the files, and in the page for doors (src/render/entrances.ts): what it draws is lit by
 * tools/landmarks/bake.cpp, corner by corner, so large faces are cut into pieces as small as `grain` for the light to have something to hold on to.
 */
export type P3 = readonly [x: number, y: number, z: number];
export type P2 = readonly [x: number, z: number];

/** What the next things are made of. */
export interface Pen {
  surface: Surface;
  /** Paint, as you'd pick it on a screen. */
  tint: number;
  /** Times the surface's own roughness. */
  rough: number;
  /** How much weather it has seen, 0 to 1. */
  dirt: number;
  metal: number;
  /** How bright it looks by itself. Colored light keeps its color up to about 3. */
  glow: number;
  /** How much more light it throws on others than it looks like. Lamps are small and strong. */
  power: number;
  /** What its light does: burn, blink like an air light, or stutter like a tube with a bad contact. */
  does: 'burn' | 'blink' | 'stutter';
}
/** Numbers for the last byte of a corner: how it glows, whether it's water, a polished floor, a leaf that light comes through, ground that rain falls on, or a sign. */
export const KIND = { plain: 0, burn: 1, blink: 2, stutter: 3, water: 4, polished: 5, leaf: 6, wet: 7, sign: 8 } as const;
const STEP = 1 / 2048;
/** Glow from 0 to 40 in a byte, finer where it's dim. */
export const packGlow = (glow: number): number => Math.min(255, Math.round(Math.sqrt(glow / 40) * 255));

const v = new Vector3();
const n = new Vector3();

/** A mesh as it grows: 11 numbers for each corner. */
export class Shape {
  position: number[] = [];
  normal: number[] = [];
  uv: number[] = [];
  /** Surface, roughness, glow, dirt. */
  pen: number[] = [];
  /** Color and metal. */
  tint: number[] = [];
  kind: number[] = [];
  /** How much light a corner's surface sends into the bake, times how bright it looks. */
  power: number[] = [];
  index: number[] = [];
  get count(): number { return this.position.length / 3; }
}

export interface Part { name: string; near: Shape; far: Shape | null; /** Meters to where the outline takes over. */ reach: number }
export interface Copy { part: string; at: Matrix4; tint: number; seed: number }
export interface Section { name: string; shape: Shape; /** How close the eye has to be to see it. */ reach: number }
/** Something that goes up and down or along, all day. */
export interface Mover { part: string; path: P3[]; seconds: number; phase: number; turn: number; /** Follows a closed path at one speed and looks where it goes, along +z. */ round?: boolean; /** Goes round without turning, like the cars of a big wheel. */ still?: boolean; tint?: number }

export class Mason {
  readonly sections: Section[] = [];
  readonly parts = new Map<string, Part>();
  readonly copies: Copy[] = [];
  readonly movers: Mover[] = [];
  /** Who stands there, out of public/people and public/props. */
  readonly people: { who: string; at: P3; turn: number }[] = [];
  /** Clear panes. Light goes through them in the bake. */
  readonly panes = new Shape();
  /** Walls of windows with rooms drawn behind them. */
  readonly windows = new Windows();
  /** The same as plain corners, for the bake. */
  readonly rooms: { at: number[]; awake: number }[] = [];
  shape: Shape;
  grain = 1;
  at = new Matrix4();
  private readonly stack: Matrix4[] = [];
  pen: Pen = { surface: 'concrete', tint: 0xffffff, rough: 1, dirt: 0.3, metal: 0, glow: 0, power: 1, does: 'burn' };
  private kind: number = KIND.plain;

  constructor() {
    this.sections.push({ name: 'body', shape: (this.shape = new Shape()), reach: 1e9 });
  }

  /** What `what` draws shows only to eyes within `reach` meters, and is cut into pieces of `grain`. */
  section(name: string, reach: number, grain: number, what: () => void): void {
    const [shape, was] = [this.shape, this.grain];
    let s = this.sections.find((q) => q.name === name);
    if (!s) this.sections.push((s = { name, shape: new Shape(), reach }));
    [this.shape, this.grain] = [s.shape, grain];
    what();
    [this.shape, this.grain] = [shape, was];
  }
  fine(grain: number, what: () => void): void {
    const was = this.grain;
    this.grain = grain;
    what();
    this.grain = was;
  }

  /** What a body can't go through, for structures too large to be measured cube by cube: tools/landmarks/hard.ts. A box, and how much its top climbs along x and z. */
  readonly hard: number[][] = [];
  private firm = 0;
  /** An upright block that is solid, whatever is drawn there. Turns by right angles are fine. */
  stop(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, up: readonly [x: number, z: number] = [0, 0]): this {
    const [a, b] = [new Vector3(x0, y0, z0), new Vector3(x1, y1, z1)].map((p) => p.applyMatrix4(this.at)), lean = new Vector3(up[0], 0, up[1]).transformDirection(this.at).multiplyScalar(Math.hypot(...up));
    this.hard.push([Math.min(a.x, b.x), Math.min(a.y, b.y), Math.min(a.z, b.z), Math.max(a.x, b.x), Math.max(a.y, b.y), Math.max(a.z, b.z), ...(up[0] || up[1] ? [lean.x, lean.z] : [])]);
    return this;
  }
  /** A round thing that stands upright, as a few blocks. */
  pillar(r: number, x: number, z: number, y0: number, y1: number): this {
    const n = r < 1.5 ? 1 : r < 5 ? 2 : r < 14 ? 4 : 7;
    for (let k = 0; k < n; k++) { const a = ((k + 0.5) / n) * (Math.PI / 2), [w, d] = [r * Math.cos(a), r * Math.sin(a)]; this.stop(x - w, y0, z - d, x + w, y1, z + d); }
    return this;
  }
  /** A way up or down along an axis from height ya at a to yb at b, solid `thick` under its lower end. Stairs count as one. */
  slant(axis: 'x' | 'z', a: number, b: number, from: number, to: number, ya: number, yb: number, thick = 0.4): this {
    const [p, q, low, k] = [Math.min(a, b), Math.max(a, b), Math.min(ya, yb) - thick, (yb - ya) / (b - a)];
    return axis === 'x' ? this.stop(p, low, from, q, Math.max(ya, yb), to, [k, 0]) : this.stop(from, low, p, to, Math.max(ya, yb), q, [0, k]);
  }
  /** Something without straight walls as blocks of `cell` meters in layers of `dy`: solid where `inside` says so. Rows that are alike become one block. */
  field([x0, z0, x1, z1]: readonly [number, number, number, number], cell: number, y0: number, dy: number, layers: number, inside: (x: number, y: number, z: number) => boolean): this {
    const [nx, nz] = [Math.ceil((x1 - x0) / cell), Math.ceil((z1 - z0) / cell)];
    for (let l = 0; l < layers; l++) {
      const y = y0 + l * dy, open = new Map<string, number>();
      for (let j = 0; j <= nz; j++) {
        const now = new Set<string>();
        if (j < nz) for (let i = 0, from = -1; i <= nx; i++) { const on = i < nx && inside(x0 + (i + 0.5) * cell, y + dy / 2, z0 + (j + 0.5) * cell); if (on && from < 0) from = i; else if (!on && from >= 0) { now.add(`${from} ${i}`); from = -1; } }
        for (const [k, from] of open) if (!now.has(k)) { const [a, b] = k.split(' ').map(Number); this.stop(x0 + a * cell, y, z0 + from * cell, x0 + b * cell, y + dy, z0 + j * cell); open.delete(k); }
        for (const k of now) if (!open.has(k)) open.set(k, j);
      }
    }
    return this;
  }
  /** Every box that `what` draws is solid as well. */
  solid(what: () => void): void { this.firm++; what(); this.firm--; }

  /** Something that stands there many times. Draw it around 0. `far` is its outline, and without one it's gone beyond `reach`. */
  part(name: string, reach: number, near: () => void, far: (() => void) | 'same' | null = null): void {
    const [shape, at, pen] = [this.shape, this.at, { ...this.pen }];
    const draw = (what: () => void): Shape => {
      const s = (this.shape = new Shape());
      this.at = new Matrix4();
      what();
      return s;
    };
    const fine = draw(near);
    this.parts.set(name, { name, near: fine, far: far === 'same' ? fine : far ? draw(far) : null, reach });
    [this.shape, this.at, this.pen] = [shape, at, pen];
  }
  /** One copy of a part. White paint in it takes `tint`. */
  copy(part: string, x: number, y: number, z: number, turn = 0, tint = 0xffffff, size: P3 = [1, 1, 1]): this {
    if (!this.parts.has(part)) throw new Error(`No part is called ${part}`);
    const m = new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), (turn * Math.PI) / 180), new Vector3(...size));
    this.copies.push({ part, at: this.at.clone().multiply(m), tint, seed: this.copies.length });
    return this;
  }
  /** A copy from corner o, with one meter to the right, up and out given as arrows. */
  hang(part: string, o: P3, x: P3, y: P3, z: P3, tint = 0xffffff): void {
    if (!this.parts.has(part)) throw new Error(`No part is called ${part}`);
    const m = new Matrix4().makeBasis(new Vector3(...x), new Vector3(...y), new Vector3(...z)).setPosition(...o);
    this.copies.push({ part, at: this.at.clone().multiply(m), tint, seed: this.copies.length });
  }

  /** Somebody, or a thing that the city already has as a scan or a model. Put down without tilting. */
  place(who: string, x: number, y: number, z: number, turn = 0): void {
    v.set(x, y, z).applyMatrix4(this.at);
    const ahead = new Vector3(0, 0, 1).transformDirection(this.at);
    this.people.push({ who, at: [v.x, v.y, v.z], turn: turn + (Math.atan2(ahead.x, ahead.z) * 180) / Math.PI });
  }

  /** Picks another material. What isn't named goes back to plain, apart from dirt. */
  use(surface: Surface, tint = 0xffffff, more: Partial<Pen> & { kind?: 'water' | 'polished' | 'leaf' | 'wet' } = {}): this {
    const { kind, ...rest } = more;
    this.pen = { surface, tint, rough: 1, dirt: this.pen.dirt, metal: 0, glow: 0, power: 1, does: 'burn', ...rest };
    this.kind = kind ? KIND[kind] : this.pen.glow > 0 ? KIND[this.pen.does] : KIND.plain;
    return this;
  }
  /** Light: a color, how bright it looks, and how much more it gives than that. */
  light(tint: number, glow: number, power = 1, does: Pen['does'] = 'burn'): this {
    return this.use('paint', tint, { glow, power, does, dirt: 0 });
  }

  /** A flood light: a steel box with a lens that looks along `way`. `flux` is its brightness times its size, and a street lamp has 80. */
  flood(x: number, y: number, z: number, way: P3, tint: number, flux: number, size = 0.5): this {
    const pen = this.pen, kind = this.kind;
    const d = new Vector3(...way).normalize(), side = Math.abs(d.y) > 0.95 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0).cross(d).normalize(), up = d.clone().cross(side);
    this.within(new Matrix4().makeBasis(side, up, d).setPosition(x, y, z), () => {
      const s = size / 2;
      this.use('painted', 0x191a1c, { metal: 0.5, dirt: 0.2 }).box(-s - 0.03, -s * 0.7 - 0.03, -0.14, s + 0.03, s * 0.7 + 0.03, 0.02, 0.015, 'Z');
      this.light(tint, 16, flux / (16 * size * size * 0.7)).quad([-s, -s * 0.7, 0.015], [s, -s * 0.7, 0.015], [s, s * 0.7, 0.015], [-s, s * 0.7, 0.015]);
    });
    [this.pen, this.kind] = [pen, kind];
    return this;
  }

  /** Draws `what` moved and turned, in degrees: around y first, then tilted around x, then rolled around z. */
  put(x: number, y: number, z: number, turn: number, what: () => void, tilt = 0, roll = 0): void {
    const r = Math.PI / 180;
    const q = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), turn * r);
    if (tilt) q.multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), tilt * r));
    if (roll) q.multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), roll * r));
    this.within(new Matrix4().compose(new Vector3(x, y, z), q, new Vector3(1, 1, 1)), what);
  }
  within(m: Matrix4, what: () => void): void {
    this.stack.push(this.at);
    this.at = this.at.clone().multiply(m);
    what();
    this.at = this.stack.pop()!;
  }

  vertex(x: number, y: number, z: number, nx: number, ny: number, nz: number, s: number, t: number): number {
    const k = this.shape;
    const i = k.count;
    v.set(x, y, z).applyMatrix4(this.at);
    k.position.push(Math.round(v.x / STEP) * STEP, Math.round(v.y / STEP) * STEP, Math.round(v.z / STEP) * STEP);
    n.set(nx, ny, nz).transformDirection(this.at);
    k.normal.push(n.x, n.y, n.z);
    k.uv.push(s, t);
    const { surface, tint, rough, dirt, glow, metal, power } = this.pen;
    k.pen.push(layerOf(surface), Math.min(255, Math.round(rough * 100)), packGlow(glow), Math.round(dirt * 255));
    k.tint.push((tint >> 16) & 255, (tint >> 8) & 255, tint & 255, Math.round(metal * 255));
    k.kind.push(this.kind);
    k.power.push(power);
    return i;
  }
  face(...i: number[]): void {
    for (let k = 2; k < i.length; k++) this.shape.index.push(i[0], i[k - 1], i[k]);
  }

  /** A box from corner to corner, its edges rounded by `soft` meters. `no` names sides nobody sees: small letters for the lower side of an axis, capitals for the upper. */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, soft = 0.006, no = ''): this {
    if (x1 < x0) [x0, x1] = [x1, x0];
    if (y1 < y0) [y0, y1] = [y1, y0];
    if (z1 < z0) [z0, z1] = [z1, z0];
    if (this.firm) this.stop(x0, y0, z0, x1, y1, z1);
    const lo = [x0, y0, z0];
    const hi = [x1, y1, z1];
    const s = Math.min(soft, (x1 - x0) * 0.45, (y1 - y0) * 0.45, (z1 - z0) * 0.45);
    const cuts = [0, 1, 2].map((a) => Math.max(1, Math.ceil((hi[a] - lo[a]) / this.grain)));
    const ids: (number[][] | null)[][] = [];
    for (let a = 0; a < 3; a++) {
      const [b, c] = [(a + 1) % 3, (a + 2) % 3];
      ids[a] = [0, 1].map((side) => {
        if (no.includes(side ? 'XYZ'[a] : 'xyz'[a])) return null;
        const rows: number[][] = [];
        for (let i = 0; i <= cuts[b]; i++) {
          const row: number[] = [];
          for (let j = 0; j <= cuts[c]; j++) {
            const p = [0, 0, 0];
            p[a] = side ? hi[a] : lo[a];
            p[b] = lo[b] + s + ((hi[b] - lo[b] - 2 * s) * i) / cuts[b];
            p[c] = lo[c] + s + ((hi[c] - lo[c] - 2 * s) * j) / cuts[c];
            const m = [0, 0, 0];
            m[a] = side ? 1 : -1;
            // Walls keep up as up in their pictures.
            const [u, w] = a === 0 ? [p[2], p[1]] : a === 1 ? [p[0], p[2]] : [p[0], p[1]];
            row.push(this.vertex(p[0], p[1], p[2], m[0], m[1], m[2], u, w));
          }
          rows.push(row);
        }
        for (let i = 0; i < cuts[b]; i++) for (let j = 0; j < cuts[c]; j++) {
          const q = [rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]];
          this.face(...(side ? q : q.toReversed()));
        }
        return rows;
      });
    }
    if (s <= 0) return this;
    for (let a = 0; a < 3; a++) {
      const [b, c] = [(a + 1) % 3, (a + 2) % 3];
      for (const i of [0, 1]) for (const j of [0, 1]) {
        // The edge between side i of a and side j of b runs along c.
        const [p, q] = [ids[a][i], ids[b][j]];
        if (!p || !q) continue;
        for (let k = 0; k < cuts[c]; k++) {
          const row = p[j ? cuts[b] : 0];
          const at = (m: number): number => q[m][i ? cuts[a] : 0];
          const quad = [row[k], row[k + 1], at(k + 1), at(k)];
          this.face(...(i === j ? quad.toReversed() : quad));
        }
      }
    }
    for (const i of [0, 1]) for (const j of [0, 1]) for (const k of [0, 1]) {
      const [f0, f1, f2] = [ids[0][i], ids[1][j], ids[2][k]];
      if (!f0 || !f1 || !f2) continue;
      const t = [f0[j ? cuts[1] : 0][k ? cuts[2] : 0], f1[k ? cuts[2] : 0][i ? cuts[0] : 0], f2[i ? cuts[0] : 0][j ? cuts[1] : 0]];
      this.face(...((i + j + k) % 2 ? t : t.toReversed()));
    }
    return this;
  }

  /** A flat piece between four corners, seen from where they go counterclockwise. */
  quad(a: P3, b: P3, c: P3, d: P3, both = false): this {
    const [A, B, C, D] = [a, b, c, d].map((p) => new Vector3(...p));
    const m = B.clone().sub(A).cross(D.clone().sub(A));
    if (m.lengthSq() < 1e-9) m.copy(C.clone().sub(B).cross(D.clone().sub(B)));
    m.normalize();
    const [wide, high] = [Math.max(A.distanceTo(B), D.distanceTo(C)), Math.max(A.distanceTo(D), B.distanceTo(C))];
    const [nu, nv] = [Math.max(1, Math.ceil(wide / this.grain)), Math.max(1, Math.ceil(high / this.grain))];
    for (const side of both ? [1, -1] : [1]) {
      const ids: number[][] = [];
      for (let j = 0; j <= nv; j++) {
        const row: number[] = [];
        for (let i = 0; i <= nu; i++) {
          const p = A.clone().lerp(B, i / nu).lerp(D.clone().lerp(C, i / nu), j / nv);
          row.push(this.vertex(p.x + m.x * side * 0.0008, p.y + m.y * side * 0.0008, p.z + m.z * side * 0.0008, m.x * side, m.y * side, m.z * side, (i / nu) * wide, (j / nv) * high));
        }
        ids.push(row);
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        const q = [ids[j][i], ids[j][i + 1], ids[j + 1][i + 1], ids[j + 1][i]];
        this.face(...(side > 0 ? q : q.toReversed()));
      }
    }
    return this;
  }

  /** A flat floor or ceiling of any outline, with holes. Outlines go around in either way. */
  plate(outline: readonly P2[], y: number, holes: readonly (readonly P2[])[] = [], up = true): this {
    const pts = (o: readonly P2[]): Vector2[] => o.map(([x, z]) => new Vector2(x, z));
    const [out, ins] = [pts(outline), holes.map(pts)];
    if (ShapeUtils.area(out) < 0) out.reverse();
    for (const h of ins) if (ShapeUtils.area(h) > 0) h.reverse();
    const all = [...out, ...ins.flat()], G = this.grain;
    const ids = new Map<string, number>();
    const id = (x: number, z: number): number => {
      const key = `${Math.round(x * 4096)} ${Math.round(z * 4096)}`;
      let i = ids.get(key);
      if (i === undefined) ids.set(key, (i = this.vertex(x, y, z, 0, up ? 1 : -1, 0, x, z)));
      return i;
    };
    // z points down on paper, so what turns left there turns right from above.
    const fan = (ring: readonly P2[], from?: P2): void => {
      const r = ring.map(([x, z]) => id(x, z)).filter((v, i, a) => v !== a[(i + 1) % a.length]);
      if (r.length < 3) return;
      const q = up ? r.toReversed() : r;
      if (from) { const c = id(...from); for (let i = 0; i < q.length; i++) this.face(c, q[i], q[(i + 1) % q.length]); } else this.face(...q);
    };
    // A square net over it. Squares that an edge runs through are cut along it, the others stay whole, so light is asked for evenly.
    const at = (x: number, z: number): number => Math.floor(x / G + 1e-6) * 65536 + Math.floor(z / G + 1e-6);
    const edge = new Set<number>();
    for (const line of [out, ...ins]) line.forEach((a, i) => {
      const b = line[(i + 1) % line.length], n = Math.ceil((a.distanceTo(b) / G) * 24) + 1;
      for (let k = 0; k <= n; k++) { const [x, z] = [a.x + ((b.x - a.x) * k) / n, a.y + ((b.y - a.y) * k) / n]; for (const dx of [-1, 1]) for (const dz of [-1, 1]) edge.add(at(x + dx * G * 0.022, z + dz * G * 0.022)); }
    });
    const clip = (ring: P2[], axis: 0 | 1, v: number, more: boolean): P2[] => {
      const into = (p: P2): number => (more ? p[axis] - v : v - p[axis]);
      const res: P2[] = [];
      for (let i = 0; i < ring.length; i++) {
        const [p, q] = [ring[i], ring[(i + 1) % ring.length]], [a, b] = [into(p), into(q)];
        if (a >= 0) res.push(p);
        if ((a > 0 && b < 0) || (a < 0 && b > 0)) { const t = a / (a - b), w: [number, number] = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; w[axis] = v; res.push(w); }
      }
      return res;
    };
    const near = new Map<number, P2[]>();
    const whole = new Set<number>();
    for (const [a, b, c] of ShapeUtils.triangulateShape(out, ins)) {
      const t = [all[a], all[b], all[c]];
      if (ShapeUtils.area(t) < 0) t.reverse();
      const xs = t.map((p) => p.x);
      const tri = t.map((p): P2 => [p.x, p.y]);
      for (let i = Math.floor(Math.min(...xs) / G); i <= Math.floor(Math.max(...xs) / G); i++) {
        const strip = clip(clip(tri, 0, i * G, true), 0, (i + 1) * G, false);
        if (strip.length < 3) continue;
        const sz = strip.map((p) => p[1]);
        for (let j = Math.floor(Math.min(...sz) / G); j <= Math.floor(Math.max(...sz) / G); j++) {
          const key = i * 65536 + j;
          if (!edge.has(key)) { whole.add(key); continue; }
          const bit = clip(clip(strip, 1, j * G, true), 1, (j + 1) * G, false);
          if (bit.length < 3 || Math.abs(ShapeUtils.area(bit.map(([x, z]) => new Vector2(x, z)))) < 1e-8) continue;
          fan(bit);
          near.set(key, [...(near.get(key) ?? []), ...bit]);
        }
      }
    }
    for (const key of whole) {
      const i = Math.round(key / 65536), j = key - i * 65536, [x0, x1, z0, z1] = [i * G, (i + 1) * G, j * G, (j + 1) * G];
      // Corners that the cut squares beside it put on the shared side belong to both, or a crack would show.
      const on = (k: number, axis: 0 | 1, v: number): P2[] => (near.get(k) ?? []).filter((p) => Math.abs(p[axis] - v) < 1e-9);
      const ring: P2[] = [[x0, z0], ...on(key - 1, 1, z0).toSorted((p, q) => p[0] - q[0]), [x1, z0], ...on(key + 65536, 0, x1).toSorted((p, q) => p[1] - q[1]), [x1, z1], ...on(key + 1, 1, z1).toSorted((p, q) => q[0] - p[0]), [x0, z1], ...on(key - 65536, 0, x0).toSorted((p, q) => q[1] - p[1])];
      const clean = ring.filter((p, k) => { const q = ring[(k + 1) % ring.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 2e-4; });
      if (clean.length > 4) fan(clean, [(x0 + x1) / 2, (z0 + z1) / 2]); else fan((i + j) % 2 ? clean : [...clean.slice(1), clean[0]]);
    }
    return this;
  }

  /** The upright sides of an outline, seen from outside, or from inside with `inside`. Outlines go counterclockwise seen from above when z comes toward you. */
  wall(outline: readonly P2[], y0: number, y1: number, inside = false, closed = true, smooth = false): this {
    const many = outline.length;
    const last = closed ? many : many - 1;
    const way = (i: number): [number, number] => {
      const [a, b] = [outline[((i % many) + many) % many], outline[(((i + 1) % many) + many) % many]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const s = inside ? 1 : -1;
      return [(s * (b[1] - a[1])) / l, (-s * (b[0] - a[0])) / l];
    };
    const nv = Math.max(1, Math.ceil(Math.abs(y1 - y0) / this.grain));
    let u = 0;
    for (let i = 0; i < last; i++) {
      const [a, b] = [outline[i], outline[(i + 1) % many]];
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const nu = Math.max(1, Math.ceil(long / this.grain));
      const mid = way(i);
      const mean = (p: [number, number], q: [number, number]): [number, number] => { const l = Math.hypot(p[0] + q[0], p[1] + q[1]) || 1; return [(p[0] + q[0]) / l, (p[1] + q[1]) / l]; };
      const from = smooth && (closed || i > 0) ? mean(way(i - 1), mid) : mid;
      const to = smooth && (closed || i < last - 1) ? mean(mid, way(i + 1)) : mid;
      const ids: number[][] = [];
      for (let j = 0; j <= nv; j++) {
        const row: number[] = [];
        for (let k = 0; k <= nu; k++) {
          const t = k / nu;
          row.push(this.vertex(a[0] + (b[0] - a[0]) * t, y0 + ((y1 - y0) * j) / nv, a[1] + (b[1] - a[1]) * t, from[0] + (to[0] - from[0]) * t, 0, from[1] + (to[1] - from[1]) * t, u + long * t, y0 + ((y1 - y0) * j) / nv));
        }
        ids.push(row);
      }
      for (let j = 0; j < nv; j++) for (let k = 0; k < nu; k++) {
        const q = [ids[j][k], ids[j][k + 1], ids[j + 1][k + 1], ids[j + 1][k]];
        this.face(...(inside ? q.toReversed() : q));
      }
      u += long;
    }
    return this;
  }

  /** A slab of any outline: top, bottom and sides. */
  slab(outline: readonly P2[], y0: number, y1: number, holes: readonly (readonly P2[])[] = [], smooth = false, no = ''): this {
    if (this.firm && !holes.length && outline.length === 4) this.stop(Math.min(...outline.map((p) => p[0])), y0, Math.min(...outline.map((p) => p[1])), Math.max(...outline.map((p) => p[0])), y1, Math.max(...outline.map((p) => p[1])));
    if (!no.includes('Y')) this.plate(outline, y1, holes, true);
    if (!no.includes('y')) this.plate(outline, y0, holes, false);
    if (!no.includes('o')) this.wall(outline, y0, y1, false, true, smooth);
    for (const h of holes) this.wall(h, y0, y1, true, true, smooth);
    return this;
  }

  /** Follows a line of points with a round section. */
  tube(points: readonly P3[], radius: number | ((along: number) => number), sides = 8, bend = 0, caps = true): this {
    let line = points.map((p) => new Vector3(...p));
    if (bend > 0 && line.length > 2) {
      const out = [line[0]];
      for (let i = 1; i < line.length - 1; i++) {
        const [a, b, c] = [line[i - 1], line[i], line[i + 1]];
        const r = Math.min(bend, a.distanceTo(b) * 0.49, c.distanceTo(b) * 0.49);
        const [p, q] = [b.clone().lerp(a, r / a.distanceTo(b)), b.clone().lerp(c, r / c.distanceTo(b))];
        for (let t = 0; t <= 5; t++) out.push(p.clone().lerp(b, t / 5).lerp(b.clone().lerp(q, t / 5), t / 5));
      }
      out.push(line.at(-1)!);
      line = out;
    }
    // Long straight pieces are cut too, or light from a lamp beside them would only reach their ends.
    const cut: Vector3[] = [line[0]];
    for (let i = 1; i < line.length; i++) {
      const many = Math.max(1, Math.ceil(line[i].distanceTo(line[i - 1]) / (this.grain * 2)));
      for (let k = 1; k <= many; k++) cut.push(line[i - 1].clone().lerp(line[i], k / many));
    }
    line = cut;
    const total = line.length - 1;
    const [side, up, ahead] = [new Vector3(), new Vector3(), new Vector3()];
    let along = 0;
    const rings: number[][] = [];
    for (let i = 0; i <= total; i++) {
      const was = ahead.clone();
      ahead.copy(line[Math.min(total, i + 1)]).sub(line[Math.max(0, i - 1)]).normalize();
      if (i === 0) {
        side.set(0, 1, 0);
        if (Math.abs(ahead.y) > 0.9) side.set(1, 0, 0);
        side.cross(ahead).normalize();
      } else {
        side.applyQuaternion(new Quaternion().setFromUnitVectors(was, ahead));
        along += line[i].distanceTo(line[i - 1]);
      }
      up.crossVectors(ahead, side);
      const r = typeof radius === 'number' ? radius : radius(i / total);
      const ring: number[] = [];
      for (let k = 0; k <= sides; k++) {
        const a = (k / sides) * Math.PI * 2;
        const [c, s] = [Math.cos(a), Math.sin(a)];
        const m: P3 = [side.x * c + up.x * s, side.y * c + up.y * s, side.z * c + up.z * s];
        ring.push(this.vertex(line[i].x + m[0] * r, line[i].y + m[1] * r, line[i].z + m[2] * r, ...m, a * r, along));
      }
      if (i) for (let k = 0; k < sides; k++) this.face(rings[i - 1][k], rings[i - 1][k + 1], ring[k + 1], ring[k]);
      rings.push(ring);
    }
    if (caps) for (const end of [0, 1]) {
      const at = end ? line[total] : line[0];
      const d = (end ? line[total].clone().sub(line[total - 1]) : line[0].clone().sub(line[1])).normalize();
      const r = typeof radius === 'number' ? radius : radius(end);
      const [q, w] = [new Vector3(0, 1, 0), new Vector3()];
      if (Math.abs(d.y) > 0.9) q.set(1, 0, 0);
      w.crossVectors(q, d).normalize();
      q.crossVectors(d, w);
      const mid = this.vertex(at.x, at.y, at.z, d.x, d.y, d.z, 0, 0);
      const ring: number[] = [];
      for (let k = 0; k <= sides; k++) {
        const a = (k / sides) * Math.PI * 2;
        const [c, s] = [Math.cos(a) * r, Math.sin(a) * r];
        ring.push(this.vertex(at.x + w.x * c + q.x * s, at.y + w.y * c + q.y * s, at.z + w.z * c + q.z * s, d.x, d.y, d.z, c, s));
      }
      for (let k = 0; k < sides; k++) this.face(mid, ring[k], ring[k + 1]);
    }
    return this;
  }

  /** Spins a profile of [radius, height] around the y axis. */
  spin(profile: readonly (readonly [r: number, h: number])[], x: number, y: number, z: number, sides = 24, from = 0, to = 360): this {
    let along = 0;
    const rows = profile.map(([r, h], i) => {
      const [a, b] = [profile[Math.max(0, i - 1)], profile[Math.min(profile.length - 1, i + 1)]];
      if (i) along += Math.hypot(r - a[0], h - a[1]);
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [nr, ny] = [(b[1] - a[1]) / len, -(b[0] - a[0]) / len];
      const row: number[] = [];
      for (let k = 0; k <= sides; k++) {
        const t = ((from + ((to - from) * k) / sides) * Math.PI) / 180;
        row.push(this.vertex(x + Math.sin(t) * r, y + h, z + Math.cos(t) * r, Math.sin(t) * nr, ny, Math.cos(t) * nr, t * r, along));
      }
      return row;
    });
    for (let i = 1; i < rows.length; i++) for (let k = 0; k < sides; k++) this.face(rows[i - 1][k], rows[i - 1][k + 1], rows[i][k + 1], rows[i][k]);
    return this;
  }
  /** A solid turned on a lathe, whichever way its outline was written: it's always seen from outside. */
  lathe(profile: readonly (readonly [r: number, h: number])[], x: number, y: number, z: number, sides = 24): this {
    let round = 0;
    for (let i = 1; i < profile.length; i++) round += ((profile[i][0] + profile[i - 1][0]) / 2) * (profile[i][1] - profile[i - 1][1]);
    return this.spin(round < 0 ? profile.toReversed() : profile, x, y, z, sides);
  }
  /** The same with sharp edges between its rings. */
  turned(profile: readonly (readonly [r: number, h: number])[], x: number, y: number, z: number, sides = 24): this {
    for (let i = 1; i < profile.length; i++) this.spin([profile[i - 1], profile[i]], x, y, z, sides);
    return this;
  }

  /** A bent sheet: `shape(s, t)` gives a point for s and t from 0 to 1. Seen from both sides when `both`. */
  sheet(across: number, along: number, shape: (s: number, t: number) => P3, both = false, thick = 0): this {
    const p: Vector3[] = [];
    for (let j = 0; j <= along; j++) for (let i = 0; i <= across; i++) p.push(new Vector3(...shape(i / across, j / along)));
    const id = (i: number, j: number): number => j * (across + 1) + i;
    for (const side of both ? [1, -1] : [1]) {
      const first = this.shape.count;
      const lengthU: number[] = [];
      for (let j = 0; j <= along; j++) {
        let u = 0;
        for (let i = 0; i <= across; i++) {
          if (i) u += p[id(i, j)].distanceTo(p[id(i - 1, j)]);
          lengthU[i] = j ? lengthU[i] + p[id(i, j)].distanceTo(p[id(i, j - 1)]) : 0;
          const a = p[id(Math.min(across, i + 1), j)].clone().sub(p[id(Math.max(0, i - 1), j)]);
          const b = p[id(i, Math.min(along, j + 1))].clone().sub(p[id(i, Math.max(0, j - 1))]);
          const m = a.cross(b).normalize().multiplyScalar(side);
          const off = thick / 2 + 0.0008;
          const q = p[id(i, j)];
          this.vertex(q.x + m.x * off, q.y + m.y * off, q.z + m.z * off, m.x, m.y, m.z, u, lengthU[i]);
        }
      }
      for (let j = 0; j < along; j++) for (let i = 0; i < across; i++) {
        const q = [id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)].map((k) => k + first);
        this.face(...(side > 0 ? q : q.toReversed()));
      }
    }
    return this;
  }

  /** A beam from a to b, `wide` across and `high` up. With `flange` it's an H of that thickness. */
  beam(a: P3, b: P3, wide: number, high: number, flange = 0, soft = 0.01): this {
    const [A, B] = [new Vector3(...a), new Vector3(...b)];
    const long = A.distanceTo(B);
    const z = B.sub(A).divideScalar(long);
    const x = new Vector3(0, 1, 0).cross(z);
    if (x.lengthSq() < 1e-4) x.set(1, 0, 0);
    x.normalize();
    const y = z.clone().cross(x);
    const [w, h] = [wide / 2, high / 2];
    this.within(new Matrix4().makeBasis(x, y, z).setPosition(A), () => {
      if (!flange) this.box(-w, -h, 0, w, h, long, soft);
      else {
        this.box(-w, -h, 0, w, -h + flange, long, soft).box(-w, h - flange, 0, w, h, long, soft);
        this.box(-flange * 0.35, -h + flange, 0, flange * 0.35, h - flange, long, 0, 'yY');
      }
    });
    return this;
  }

  /** Windows with rooms behind them, between lower left, lower right, upper right and upper left. */
  glass(a: P3, b: P3, c: P3, d: P3, front: Front, u0 = 0, v0 = 0, bays?: number, from?: number, to?: number): this {
    const at = [a, b, c, d].map((p): [number, number, number] => { v.set(...p).applyMatrix4(this.at); return [v.x, v.y, v.z]; });
    this.windows.leaning(at[0], at[1], at[2], at[3], front, u0, v0, bays, from, to);
    this.rooms.push({ at: at.flat(), awake: front.awake });
    return this;
  }

  /** A sign from the picture of signs, `wide` meters across unless its own size will do, its middle at x, y, z. It looks along +z. */
  sign(name: keyof typeof signs, x: number, y: number, z: number, turn = 0, wide = signs[name].wide, glow = signs[name].glows ? 3.2 : 1.1): this {
    const { at: [u0, v0, u1, v1], mean } = signs[name];
    const high = (wide * signs[name].high) / signs[name].wide;
    const pen = this.pen, kind = this.kind;
    // The bake wants its mean color, the page reads the picture.
    const top = Math.max(...mean, 1e-3);
    const tint = mean.reduce((sum, c) => sum * 256 + Math.round(255 * (c / top) ** (1 / 2.2)), 0);
    this.pen = { surface: 'paint', tint, rough: 1, dirt: 0, metal: 0, glow, power: top, does: 'burn' };
    this.kind = KIND.sign;
    this.put(x, y, z, turn, () => {
      const [w, h] = [wide / 2, high / 2];
      const nu = Math.max(1, Math.ceil(wide / 2)), nv = Math.max(1, Math.ceil(high / 2));
      const ids = Array.from({ length: nv + 1 }, (_, j) => Array.from({ length: nu + 1 }, (_, i) => this.vertex(-w + (wide * i) / nu, -h + (high * j) / nv, 0, 0, 0, 1, (u0 + ((u1 - u0) * i) / nu) * 32, (v0 + ((v1 - v0) * j) / nv) * 32)));
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) this.face(ids[j][i], ids[j][i + 1], ids[j + 1][i + 1], ids[j + 1][i]);
    });
    [this.pen, this.kind] = [pen, kind];
    return this;
  }

  /** A clear pane between four corners. */
  pane(a: P3, b: P3, c: P3, d: P3): this {
    const [shape, grain] = [this.shape, this.grain];
    [this.shape, this.grain] = [this.panes, 1e9];
    this.quad(a, b, c, d);
    [this.shape, this.grain] = [shape, grain];
    return this;
  }
}

export const circle = (r: number, sides: number, x = 0, z = 0, from = 0): P2[] => Array.from({ length: sides }, (_, i): P2 => { const a = from + (i / sides) * Math.PI * 2; return [x + Math.sin(a) * r, z + Math.cos(a) * r]; });
export const rect = (x0: number, z0: number, x1: number, z1: number): P2[] => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];

/** Numbers that come out the same every time. */
export function dice(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
