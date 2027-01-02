/**
 * Curved and hung things that dress the block: shells, silk, lanterns, leaves.
 * Only numbers in here and no Three.js, so the light baker can bounce sun off the same shapes the game draws.
 * Meters, y up, +x east, +z south. Nothing in a shape is ever in anyone's way.
 */
import { Rng } from '../../sim/rng.ts';

export type V3 = readonly [number, number, number];
export type V2 = readonly [number, number];

/** What things are made of. The order is the number the shader sees. */
export const MATS = ['paint', 'metal', 'glass', 'cloth', 'lacquer', 'paper', 'concrete', 'leaf', 'cable', 'art', 'machine', 'wood', 'scales', 'pearl',
  // For the night: gas in glass tubes, panes with a room behind, printed light boxes, a moving screen, raw steel, rubber.
  'neon', 'pane', 'lightbox', 'screen', 'steel', 'rubber', 'shutter', 'plaster', 'rust',
  // For the districts: walls of brick, of boards and of sheet metal, and roofs of tile.
  'brick', 'boards', 'sheet', 'kawara',
  // Loose stones, as they lie in the court of a shrine.
  'gravel'] as const;
/** Things that give light. The baker counts them on their own. */
export const GLOWING: ReadonlySet<Mat> = new Set<Mat>(['neon', 'lightbox', 'screen']);
export type Mat = (typeof MATS)[number];
/** Thin things take light from both sides and let some of it through. */
export const THIN: ReadonlySet<Mat> = new Set<Mat>(['cloth', 'paper', 'leaf', 'art']);

export interface Paint {
  mat: Mat;
  /** One sRGB color, or one for each place on the surface. */
  color: number | ((u: number, v: number) => number);
  /** How far wind moves it, in meters, from 0 to 0.5. */
  sway?: number | ((u: number, v: number) => number);
  /** Where on the surface a place is. In meters unless the material is `art`, which wants the picture's corner to corner. */
  uv?: (u: number, v: number) => V2;
}

type M = readonly number[];
const SAME: M = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
const times = (a: M, b: M): M => {
  const o: number[] = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) o.push(a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0));
  return o;
};

export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const mix3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: V3): V3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const TAU = Math.PI * 2;

/** Mixes two sRGB colors the way paint in between would look. */
export function blend(a: number, b: number, t: number): number {
  const one = (s: number): number => Math.round(lerp((a >> s) & 255, (b >> s) & 255, Math.max(0, Math.min(1, t))));
  return (one(16) << 16) | (one(8) << 8) | one(0);
}

/** A rope between two points that hangs `sag` below the middle. */
export function hang(a: V3, b: V3, sag: number, n = 16): V3[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const p = mix3(a, b, t);
    return [p[0], p[1] - sag * 4 * t * (1 - t), p[2]] as V3;
  });
}

/** A smooth line through points. */
export function curve(points: readonly V3[], n = 8): V3[] {
  const out: V3[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, d] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]];
    for (let j = 0; j < n; j++) {
      const t = j / n;
      const f = (k: 0 | 1 | 2): number => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
      out.push([f(0), f(1), f(2)]);
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

export class Shape {
  readonly rng: Rng;
  readonly position: number[] = [];
  readonly normal: number[] = [];
  readonly uv: number[] = [];
  readonly color: number[] = [];
  readonly sway: number[] = [];
  readonly mat: number[] = [];
  readonly index: number[] = [];
  /** Small leaves, drawn with the bushes: place, which way they face, size. Seven numbers each. The baker leaves them out. */
  readonly sprigs: number[] = [];
  /** Files from public/props, each with where it goes: the first three rows of a matrix. The baker leaves them out too. */
  readonly things: { file: string; at: M }[] = [];
  /** From here on, `index` holds what can only be seen from inside or close by. */
  far = Infinity;
  private m: M = SAME;

  constructor(seed: string) {
    this.rng = new Rng(seed, 'looks');
  }

  /** Everything drawn inside `call` is moved, then turned by y, x and z, then scaled. Angles in degrees. */
  put(to: V3, turn: V3, scale: number | V3, call: () => void): void {
    const before = this.m;
    const [x, y, z] = turn.map((v) => (v * Math.PI) / 180);
    const s = typeof scale === 'number' ? [scale, scale, scale] : scale;
    const [cx, sx, cy, sy, cz, sz] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)];
    const move: M = [1, 0, 0, to[0], 0, 1, 0, to[1], 0, 0, 1, to[2]];
    const ry: M = [cy, 0, sy, 0, 0, 1, 0, 0, -sy, 0, cy, 0];
    const rx: M = [1, 0, 0, 0, 0, cx, -sx, 0, 0, sx, cx, 0];
    const rz: M = [cz, -sz, 0, 0, sz, cz, 0, 0, 0, 0, 1, 0];
    const size: M = [s[0], 0, 0, 0, 0, s[1], 0, 0, 0, 0, s[2], 0];
    this.m = [move, ry, rx, rz, size].reduce(times, before);
    call();
    this.m = before;
  }

  thing(file: string): void {
    this.things.push({ file, at: this.m });
  }

  sprig(p: V3, out: V3, size: number): void {
    const m = this.m;
    const way = unit([m[0] * out[0] + m[1] * out[1] + m[2] * out[2], m[4] * out[0] + m[5] * out[1] + m[6] * out[2], m[8] * out[0] + m[9] * out[1] + m[10] * out[2]]);
    this.sprigs.push(m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3], m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7], m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11], ...way, size);
  }

  private vertex(p: V3, n: V3, uv: V2, color: number, sway: number, mat: Mat): number {
    const m = this.m;
    this.position.push(m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3], m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7], m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11]);
    this.normal.push(...n);
    this.uv.push(uv[0], uv[1]);
    this.color.push(color);
    this.sway.push(sway);
    this.mat.push(MATS.indexOf(mat));
    return this.mat.length - 1;
  }

  private spot(i: number): V3 {
    return [this.position[i * 3], this.position[i * 3 + 1], this.position[i * 3 + 2]];
  }

  /**
   * A smooth sheet of nu by nv patches, where `f` says where each corner goes for u and v from 0 to 1.
   * `core` gives a point on its inner side, so that a closed body faces outward.
   */
  grid(nu: number, nv: number, f: (u: number, v: number) => V3, paint: Paint, core?: (u: number, v: number) => V3): void {
    const first = this.mat.length;
    const side = nu + 1;
    const value = (x: Paint['color'] | Paint['sway'], u: number, v: number): number => (typeof x === 'function' ? x(u, v) : x ?? 0);
    const rows: V3[][] = [];
    for (let j = 0; j <= nv; j++) rows.push(Array.from({ length: side }, (_, i) => f(i / nu, j / nv)));
    // Meters along each way, measured down the middle.
    const run = (n: number, at: (k: number) => V3): number[] => {
      const out = [0];
      for (let k = 1; k <= n; k++) out.push(out[k - 1] + Math.hypot(...add(at(k), at(k - 1), -1)));
      return out;
    };
    const us = run(nu, (i) => rows[nv >> 1][i]);
    const vs = run(nv, (j) => rows[j][nu >> 1]);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const [u, v] = [i / nu, j / nv];
      this.vertex(rows[j][i], [0, 0, 0], paint.uv ? paint.uv(u, v) : [us[i], vs[j]], value(paint.color, u, v), value(paint.sway, u, v), paint.mat);
    }
    const from = this.index.length;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = first + j * side + i;
      this.index.push(a, a + 1, a + side + 1, a, a + side + 1, a + side);
    }
    const n = this.smooth(first, from);
    // Where the sheet meets itself or shrinks to a point, its corners agree on which way they face.
    const same = (a: number, b: number): boolean => Math.hypot(...add(this.spot(a), this.spot(b), -1)) < 1e-5;
    const share = (list: number[]): void => {
      const sum = unit(list.reduce<V3>((s, k) => add(s, n[k - first]), [0, 0, 0]));
      for (const k of list) n[k - first] = sum;
    };
    for (let j = 0; j <= nv; j++) if (same(first + j * side, first + j * side + nu)) share([first + j * side, first + j * side + nu]);
    for (let i = 0; i <= nu; i++) if (same(first + i, first + nv * side + i)) share([first + i, first + nv * side + i]);
    for (const j of [0, nv]) {
      const row = Array.from({ length: side }, (_, i) => first + j * side + i);
      if (same(row[0], row[nu >> 1])) share(row);
    }
    let flip = false;
    if (core) {
      let out = 0;
      const m = this.m;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const c = core(i / nu, j / nv);
        const w: V3 = [m[0] * c[0] + m[1] * c[1] + m[2] * c[2] + m[3], m[4] * c[0] + m[5] * c[1] + m[6] * c[2] + m[7], m[8] * c[0] + m[9] * c[1] + m[10] * c[2] + m[11]];
        const d = unit(add(this.spot(first + j * side + i), w, -1));
        const k = n[j * side + i];
        out += d[0] * k[0] + d[1] * k[1] + d[2] * k[2];
      }
      flip = out < 0;
    }
    this.settle(first, from, n, flip);
  }

  private smooth(first: number, from: number): V3[] {
    const n: V3[] = Array.from({ length: this.mat.length - first }, () => [0, 0, 0]);
    for (let i = from; i < this.index.length; i += 3) {
      const [a, b, c] = [this.index[i], this.index[i + 1], this.index[i + 2]];
      const p = this.spot(a);
      const w = cross(add(this.spot(b), p, -1), add(this.spot(c), p, -1));
      for (const k of [a, b, c]) n[k - first] = add(n[k - first], w);
    }
    return n.map(unit);
  }

  private settle(first: number, from: number, n: V3[], flip: boolean): void {
    const s = flip ? -1 : 1;
    n.forEach((v, i) => {
      for (const k of [0, 1, 2] as const) this.normal[(first + i) * 3 + k] = v[k] * s;
    });
    if (flip) for (let i = from; i < this.index.length; i += 3) [this.index[i + 1], this.index[i + 2]] = [this.index[i + 2], this.index[i + 1]];
  }

  /** Turned on a lathe around y. The profile goes from one end to the other as [radius, height]. `ribs` bulges it into gores. `up` is for the inside of a dish, which faces +y. */
  lathe(profile: readonly V2[], paint: Paint, { round = 20, ribs = 0, deep = 0.08, from = 0, to = TAU, fine = 1, up = false }: { round?: number; ribs?: number; deep?: number; from?: number; to?: number; fine?: number; up?: boolean } = {}): void {
    const n = (profile.length - 1) * fine;
    const at = (v: number): V2 => {
      const x = v * (profile.length - 1);
      const i = Math.min(profile.length - 2, Math.floor(x));
      if (fine === 1) return [lerp(profile[i][0], profile[i + 1][0], x - i), lerp(profile[i][1], profile[i + 1][1], x - i)];
      const [a, b, c, d] = [profile[Math.max(0, i - 1)], profile[i], profile[i + 1], profile[Math.min(profile.length - 1, i + 2)]];
      const t = x - i;
      const f = (k: 0 | 1): number => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
      return [Math.max(0, f(0)), f(1)];
    };
    this.grid(round, n, (u, v) => {
      const [r, y] = at(v);
      const a = lerp(from, to, u);
      const k = ribs ? 1 + deep * (Math.abs(Math.cos((a * ribs) / 2)) * 2 - 1) : 1;
      return [Math.cos(a) * r * k, y, Math.sin(a) * r * k];
    }, paint, up ? () => [0, -99, 0] : (_, v) => {
      const [, y] = at(v);
      // The inner side is toward the middle of the whole body, or caps would face the wrong way.
      const mid = (profile[0][1] + profile[profile.length - 1][1]) / 2;
      return [0, lerp(y, mid, 0.5), 0];
    });
  }

  /** A short collar around an upright pipe. */
  collar(x: number, y: number, z: number, r: number, h: number, paint: Paint): void {
    this.put([x, y, z], [0, 0, 0], 1, () => this.lathe([[r * 0.7, 0], [r, 0.01], [r, h - 0.01], [r * 0.7, h]], paint, { round: 8 }));
  }

  ball(at: V3, r: number, paint: Paint, round = 12): void {
    const n = Math.max(4, round >> 1);
    this.grid(round, n, (u, v) => {
      const [a, b] = [u * TAU, v * Math.PI];
      return [at[0] + Math.cos(a) * Math.sin(b) * r, at[1] + Math.cos(b) * r, at[2] + Math.sin(a) * Math.sin(b) * r];
    }, paint, () => at);
  }

  /** A tube along a line. Its thickness can change from 0 to 1 along it. */
  tube(line: readonly V3[], r: number | ((t: number) => number), paint: Paint, round = 6): void {
    const n = line.length - 1;
    const loop = Math.hypot(...add(line[0], line[n], -1)) < 1e-6;
    // Carry one direction along the line, so the tube never twists.
    let side: V3 = [0, 0, 0];
    const frames = line.map((_, i) => {
      const way = unit(add(line[i === n ? (loop ? 1 : n) : i + 1], line[i === 0 ? (loop ? n - 1 : 0) : i - 1], -1));
      if (i === 0) side = Math.abs(way[1]) < 0.9 ? cross(way, [0, 1, 0]) : cross(way, [1, 0, 0]);
      side = unit(add(side, way, -(side[0] * way[0] + side[1] * way[1] + side[2] * way[2])));
      return [side, cross(way, side)] as const;
    });
    this.grid(round, n, (u, v) => {
      const i = Math.round(v * n);
      const [a, b] = frames[i];
      const k = typeof r === 'function' ? r(v) : r;
      return add(add(line[i], a, Math.cos(u * TAU) * k), b, Math.sin(u * TAU) * k);
    }, paint, (_, v) => line[Math.round(v * n)]);
  }

  /** A box with rounded edges. */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, paint: Paint, soft = 0.02): void {
    const r = Math.min(soft, (x1 - x0) * 0.45, (y1 - y0) * 0.45, (z1 - z0) * 0.45);
    const lo = [x0, y0, z0];
    const hi = [x1, y1, z1];
    const color = typeof paint.color === 'function' ? paint.color(0.5, 0.5) : paint.color;
    const first = this.mat.length;
    const from = this.index.length;
    const ids = new Map<string, number>();
    for (let axis = 0; axis < 3; axis++) for (const s of [0, 1]) for (const a of [0, 1]) for (const b of [0, 1]) {
      const [ka, kb] = axis === 0 ? [2, 1] : axis === 1 ? [0, 2] : [0, 1];
      const bits = [0, 0, 0];
      bits[axis] = s;
      bits[ka] = a;
      bits[kb] = b;
      const p = [0, 1, 2].map((k) => (bits[k] ? hi[k] - (k === axis ? 0 : r) : lo[k] + (k === axis ? 0 : r)));
      const uv: V2 = paint.mat === 'art' ? [a, b] : [p[ka] - lo[ka], p[kb] - lo[kb]];
      ids.set(`${axis}${bits.join('')}`, this.vertex(p as unknown as V3, [0, 0, 0], paint.uv ? paint.uv(a, b) : uv, color, 0, paint.mat));
    }
    const center: V3 = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
    const m = this.m;
    const c: V3 = [m[0] * center[0] + m[1] * center[1] + m[2] * center[2] + m[3], m[4] * center[0] + m[5] * center[1] + m[6] * center[2] + m[7], m[8] * center[0] + m[9] * center[1] + m[10] * center[2] + m[11]];
    const tri = (a: number, b: number, d: number): void => {
      const p = this.spot(a);
      const w = cross(add(this.spot(b), p, -1), add(this.spot(d), p, -1));
      const o = add(p, c, -1);
      if (w[0] * o[0] + w[1] * o[1] + w[2] * o[2] < 0) this.index.push(a, d, b);
      else this.index.push(a, b, d);
    };
    const id = (axis: number, x: number, y: number, z: number): number => ids.get(`${axis}${x}${y}${z}`)!;
    for (const s of [0, 1]) for (const [p, q, t, w] of [
      [id(0, s, 0, 0), id(0, s, 0, 1), id(0, s, 1, 1), id(0, s, 1, 0)], [id(1, 0, s, 0), id(1, 1, s, 0), id(1, 1, s, 1), id(1, 0, s, 1)], [id(2, 0, 0, s), id(2, 1, 0, s), id(2, 1, 1, s), id(2, 0, 1, s)],
    ]) {
      tri(p, q, t);
      tri(p, t, w);
    }
    // Faces keep their own straight normals. Only the narrow strips between them bend.
    const n = this.smooth(first, from);
    // Sharp edges have none.
    if (r <= 0) return this.settle(first, from, n, false);
    for (const a of [0, 1]) for (const b of [0, 1]) {
      for (const [p, q, t, w] of [
        [id(0, a, b, 0), id(0, a, b, 1), id(1, a, b, 1), id(1, a, b, 0)], [id(0, a, 0, b), id(0, a, 1, b), id(2, a, 1, b), id(2, a, 0, b)], [id(1, 0, a, b), id(1, 1, a, b), id(2, 1, a, b), id(2, 0, a, b)],
      ]) {
        tri(p, q, t);
        tri(p, t, w);
      }
      for (const d of [0, 1]) tri(id(0, a, b, d), id(1, a, b, d), id(2, a, b, d));
    }
    this.settle(first, from, n, false);
  }

  /** A flat plate cut to an outline in x and y, `deep` thick along z. The outline may be hollow, but never crosses itself. */
  plate(outline: readonly V2[], deep: number, paint: Paint): void {
    const area = outline.reduce((s, [x, y], i) => {
      const [x2, y2] = outline[(i + 1) % outline.length];
      return s + x * y2 - x2 * y;
    }, 0);
    const o = area > 0 ? outline : outline.toReversed();
    const color = (x: number, y: number): number => (typeof paint.color === 'function' ? paint.color(x, y) : paint.color);
    const cap = ears(o);
    for (const s of [1, -1]) {
      const first = this.mat.length;
      const from = this.index.length;
      for (const [x, y] of o) this.vertex([x, y, (s * deep) / 2], [0, 0, 0], paint.uv ? paint.uv(x, y) : [x, y], color(x, y), 0, paint.mat);
      for (const [a, b, c] of cap) this.index.push(first + a, first + (s > 0 ? b : c), first + (s > 0 ? c : b));
      this.settle(first, from, this.smooth(first, from), false);
    }
    o.forEach((p, i) => {
      const q = o[(i + 1) % o.length];
      this.grid(1, 1, (u, v) => [lerp(p[0], q[0], u), lerp(p[1], q[1], u), (v - 0.5) * deep], { ...paint, uv: paint.uv ? () => paint.uv!(p[0], p[1]) : undefined, color: color(p[0], p[1]) }, () => [(p[0] + q[0]) / 2 - (q[1] - p[1]), (p[1] + q[1]) / 2 + (q[0] - p[0]), 0]);
    });
  }
}

/** Cuts a hollow outline into triangles. */
function ears(o: readonly V2[]): [number, number, number][] {
  const left = o.map((_, i) => i);
  const out: [number, number, number][] = [];
  const turn = (a: V2, b: V2, c: V2): number => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (let guard = o.length * o.length; left.length > 3 && guard > 0; guard--) {
    const n = left.length;
    const k = left.findIndex((_, i) => {
      const [a, b, c] = [o[left[(i + n - 1) % n]], o[left[i]], o[left[(i + 1) % n]]];
      if (turn(a, b, c) <= 1e-12) return false;
      return left.every((j) => {
        const p = o[j];
        return p === a || p === b || p === c || turn(a, b, p) < 0 || turn(b, c, p) < 0 || turn(c, a, p) < 0;
      });
    });
    const i = k < 0 ? 0 : k;
    out.push([left[(i + n - 1) % n], left[i], left[(i + 1) % n]]);
    left.splice(i, 1);
  }
  if (left.length === 3) out.push([left[0], left[1], left[2]]);
  return out;
}
