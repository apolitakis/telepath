import { Box3, BufferAttribute, BufferGeometry, Matrix4, Quaternion, Sphere, Vector3 } from 'three';
import { LAYER, type Skin } from './surfaces.ts';

/** What the next shapes are made of. */
export interface Pen {
  skin: Skin;
  /** Paint, as you'd pick it on a screen. Goes only where the surface still has any. */
  tint: number;
  /** Times the surface's own roughness. */
  rough: number;
  /** How much weather it has seen, 0 to 1. */
  dirt: number;
  /** Light it gives off, in the paint's color. 0 is none, 1 is as bright as lit paper, 30 is a tube. */
  glow: number;
  metal: number;
}

type P3 = [number, number, number];
const v = new Vector3();
const n = new Vector3();

/** Draws solid things into one mesh, in meters. */
export class Kit {
  private position = new Float32Array(3 * 4096);
  private normal = new Float32Array(3 * 4096);
  private pens = new Float32Array(4 * 4096);
  private tints = new Uint8Array(4 * 4096);
  private index: number[] = [];
  count = 0;
  readonly at = new Matrix4();
  private readonly stack: Matrix4[] = [];
  pen: Pen = { skin: 'concrete', tint: 0xffffff, rough: 1, dirt: 0.5, glow: 0, metal: 0 };

  /** For what shines: where its sign stands in the order in which they wake, see src/render/waking.ts. */
  own = 0;

  /** Places too far from anybody for a round edge. Without it, everything is near. */
  coarse: ((x: number, y: number, z: number) => boolean) | null = null;
  far(x: number, y: number, z: number): boolean {
    return !!this.coarse && this.coarse(...(v.set(x, y, z).applyMatrix4(this.at).toArray() as P3));
  }

  /** Changes the pen. What isn't named goes back to plain, apart from dirt. */
  use(skin: Skin, tint = 0xffffff, more: Partial<Pen> = {}): this {
    this.pen = { skin, tint, rough: 1, dirt: this.pen.dirt, glow: 0, metal: 0, ...more };
    return this;
  }

  /** Draws `what` moved and turned (degrees around y). */
  put(x: number, y: number, z: number, turn: number, what: () => void, tilt = 0, roll = 0): void {
    this.stack.push(this.at.clone());
    const q = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), (turn * Math.PI) / 180);
    if (tilt) q.multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), (tilt * Math.PI) / 180));
    if (roll) q.multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), (roll * Math.PI) / 180));
    this.at.multiply(new Matrix4().compose(new Vector3(x, y, z), q, new Vector3(1, 1, 1)));
    what();
    this.at.copy(this.stack.pop()!);
  }

  vertex(x: number, y: number, z: number, nx: number, ny: number, nz: number): number {
    const i = this.count++;
    if (i * 3 >= this.position.length) {
      const grow = <T extends Float32Array | Uint8Array>(a: T): T => {
        const b = new (a.constructor as new (n: number) => T)(a.length * 2);
        b.set(a);
        return b;
      };
      [this.position, this.normal, this.pens, this.tints] = [grow(this.position), grow(this.normal), grow(this.pens), grow(this.tints)];
    }
    v.set(x, y, z).applyMatrix4(this.at).toArray(this.position, i * 3);
    n.set(nx, ny, nz).transformDirection(this.at).toArray(this.normal, i * 3);
    const { skin, tint, rough, dirt, glow, metal } = this.pen;
    this.pens.set([LAYER[skin], rough, dirt, glow], i * 4);
    this.tints.set([(tint >> 16) & 255, (tint >> 8) & 255, tint & 255, (glow > 0 ? this.own : metal) * 255], i * 4);
    return i;
  }
  face(...i: number[]): void {
    for (let k = 2; k < i.length; k++) this.index.push(i[0], i[k - 1], i[k]);
  }

  /** A box from corner to corner. Its edges are rounded by `soft` meters, since nothing real has a sharp one. */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, soft = 0.006): this {
    if (x1 < x0) [x0, x1] = [x1, x0];
    if (y1 < y0) [y0, y1] = [y1, y0];
    if (z1 < z0) [z0, z1] = [z1, z0];
    if (soft < 0.05 && this.far((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)) soft = 0;
    const s = Math.min(soft, (x1 - x0) * 0.45, (y1 - y0) * 0.45, (z1 - z0) * 0.45);
    const lo: P3 = [x0, y0, z0];
    const hi: P3 = [x1, y1, z1];
    // For each axis and side, four corners pulled in along the other two axes.
    const ids: number[][][] = [];
    for (let a = 0; a < 3; a++) {
      const [b, c] = [(a + 1) % 3, (a + 2) % 3];
      ids[a] = [0, 1].map((side) => {
        const out: number[] = [];
        for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
          const p: P3 = [0, 0, 0];
          p[a] = side ? hi[a] : lo[a];
          p[b] = i ? hi[b] - s : lo[b] + s;
          p[c] = j ? hi[c] - s : lo[c] + s;
          const m: P3 = [0, 0, 0];
          m[a] = side ? 1 : -1;
          out.push(this.vertex(...p, ...m));
        }
        if (side) this.face(...out);
        else this.face(...[...out].toReversed());
        return out;
      });
    }
    if (s <= 0) return this;
    const corner = (a: number, side: number, i: number, j: number): number => ids[a][side][j ? (i ? 2 : 3) : i ? 1 : 0];
    for (let a = 0; a < 3; a++) {
      const b = (a + 1) % 3;
      for (const i of [0, 1]) for (const j of [0, 1]) {
        // The edge between face a and face b runs along c.
        const q = [corner(a, i, j, 0), corner(a, i, j, 1), corner(b, j, 1, i), corner(b, j, 0, i)];
        this.face(...(i === j ? q.toReversed() : q));
      }
    }
    for (const i of [0, 1]) for (const j of [0, 1]) for (const k of [0, 1]) {
      const t = [corner(0, i, j, k), corner(1, j, k, i), corner(2, k, i, j)];
      this.face(...((i + j + k) % 2 ? t : t.toReversed()));
    }
    return this;
  }

  /** Follows a line of points with a round section. Corners are bent, not cut. */
  tube(points: P3[], radius: number | ((along: number) => number), sides = 8, bend = 0, caps = true): this {
    let line = points.map((p) => new Vector3(...p));
    if (sides > 4 && this.far(...points[points.length >> 1])) [sides, caps] = [4, false];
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
    const total = line.length - 1;
    const side = new Vector3();
    const up = new Vector3();
    const ahead = new Vector3();
    let before: number[] = [];
    const rings: number[][] = [];
    for (let i = 0; i <= total; i++) {
      const was = ahead.clone();
      ahead.copy(line[Math.min(total, i + 1)]).sub(line[Math.max(0, i - 1)]).normalize();
      if (i === 0) {
        side.set(0, 1, 0);
        if (Math.abs(ahead.y) > 0.9) side.set(1, 0, 0);
        side.cross(ahead).normalize();
      } else side.applyQuaternion(new Quaternion().setFromUnitVectors(was, ahead));
      up.crossVectors(ahead, side);
      const r = typeof radius === 'number' ? radius : radius(i / total);
      const ring: number[] = [];
      for (let k = 0; k < sides; k++) {
        const a = (k / sides) * Math.PI * 2;
        const [c, s] = [Math.cos(a), Math.sin(a)];
        const m = [side.x * c + up.x * s, side.y * c + up.y * s, side.z * c + up.z * s] as P3;
        ring.push(this.vertex(line[i].x + m[0] * r, line[i].y + m[1] * r, line[i].z + m[2] * r, ...m));
      }
      if (i) for (let k = 0; k < sides; k++) this.face(before[k], before[(k + 1) % sides], ring[(k + 1) % sides], ring[k]);
      rings.push((before = ring));
    }
    if (caps) {
      for (const [ring, flip] of [[rings[0], true], [rings.at(-1)!, false]] as const) {
        const end = flip ? line[0] : line.at(-1)!;
        const d = flip ? line[0].clone().sub(line[1]).normalize() : line.at(-1)!.clone().sub(line.at(-2)!).normalize();
        const rim = ring.map((id) => {
          const q = new Vector3().fromArray(this.position, id * 3).applyMatrix4(this.at.clone().invert());
          return this.vertex(q.x, q.y, q.z, d.x, d.y, d.z);
        });
        const mid = this.vertex(end.x, end.y, end.z, d.x, d.y, d.z);
        for (let k = 0; k < sides; k++) this.face(mid, ...(flip ? [rim[(k + 1) % sides], rim[k]] : [rim[k], rim[(k + 1) % sides]]));
      }
    }
    return this;
  }

  /** A thin line that burns, such as the ring of a landing pad. From far away it grows to about two pixels and pales as much, or it would crumble into dots. */
  line(points: P3[], r: number, tint: number, glow: number): this {
    const { dirt } = this.pen;
    // For what burns, dirt above 1 says that it's a line, and how thick.
    this.use('polymer', tint, { glow, dirt: 1 + r }).tube(points, r, 4, 0, false);
    this.pen.dirt = dirt;
    return this;
  }

  /** Spins a profile of [radius, height] around the y axis. */
  spin(profile: [number, number][], x: number, y: number, z: number, sides = 20, from = 0, to = 360): this {
    const rows = profile.map(([r, h], i) => {
      const [a, b] = [profile[Math.max(0, i - 1)], profile[Math.min(profile.length - 1, i + 1)]];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [nr, ny] = [(b[1] - a[1]) / len, -(b[0] - a[0]) / len];
      const row: number[] = [];
      for (let k = 0; k <= sides; k++) {
        const t = ((from + ((to - from) * k) / sides) * Math.PI) / 180;
        row.push(this.vertex(x + Math.sin(t) * r, y + h, z + Math.cos(t) * r, Math.sin(t) * nr, ny, Math.cos(t) * nr));
      }
      return row;
    });
    for (let i = 1; i < rows.length; i++) for (let k = 0; k < sides; k++) this.face(rows[i - 1][k], rows[i - 1][k + 1], rows[i][k + 1], rows[i][k]);
    return this;
  }

  /** A sheet bent along its height or width: `shape(s, t)` gives a point for s and t from 0 to 1. Seen from both sides when `both`. */
  sheet(across: number, along: number, shape: (s: number, t: number) => P3, both = false): this {
    const p: Vector3[] = [];
    for (let j = 0; j <= along; j++) for (let i = 0; i <= across; i++) p.push(new Vector3(...shape(i / across, j / along)));
    const id = (i: number, j: number): number => j * (across + 1) + i;
    for (const side of both ? [1, -1] : [1]) {
      const first = this.count;
      for (let j = 0; j <= along; j++) for (let i = 0; i <= across; i++) {
        const a = p[id(Math.min(across, i + 1), j)].clone().sub(p[id(Math.max(0, i - 1), j)]);
        const b = p[id(i, Math.min(along, j + 1))].clone().sub(p[id(i, Math.max(0, j - 1))]);
        const m = a.cross(b).normalize().multiplyScalar(side);
        const q = p[id(i, j)];
        this.vertex(q.x + m.x * 0.0005, q.y + m.y * 0.0005, q.z + m.z * 0.0005, m.x, m.y, m.z);
      }
      for (let j = 0; j < along; j++) for (let i = 0; i < across; i++) {
        const q = [id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)].map((k) => k + first);
        this.face(...(side > 0 ? q : q.toReversed()));
      }
    }
    return this;
  }

  /** How many corners its triangles have by now. */
  get size(): number {
    return this.index.length;
  }

  geometry(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(this.position.slice(0, this.count * 3), 3));
    const m = new Int8Array(this.count * 4);
    for (let i = 0; i < this.count; i++) for (let k = 0; k < 3; k++) m[i * 4 + k] = Math.round(this.normal[i * 3 + k] * 127);
    g.setAttribute('normal', new BufferAttribute(m, 4, true));
    g.setAttribute('pen', new BufferAttribute(this.pens.slice(0, this.count * 4), 4));
    g.setAttribute('tint', new BufferAttribute(this.tints.slice(0, this.count * 4), 4, true));
    g.setIndex(new BufferAttribute(new Uint32Array(this.index), 1));
    g.computeBoundingSphere();
    return g;
  }
}

/** Cuts a mesh into blocks of `size` meters, so that what's behind you isn't drawn. The points stay in one piece. */
export function blocks(g: BufferGeometry, size: number): BufferGeometry[] {
  const [p, all] = [g.attributes.position.array, g.index!.array];
  const cells = new Map<string, number[]>();
  for (let i = 0; i < all.length; i += 3) {
    const mid = [0, 1, 2].map((a) => Math.floor((p[all[i] * 3 + a] + p[all[i + 1] * 3 + a] + p[all[i + 2] * 3 + a]) / 3 / size));
    const key = mid.join();
    let list = cells.get(key);
    if (!list) cells.set(key, (list = []));
    list.push(all[i], all[i + 1], all[i + 2]);
  }
  return [...cells.values()].map((list) => {
    const part = new BufferGeometry();
    for (const [name, a] of Object.entries(g.attributes)) part.setAttribute(name, a);
    part.setIndex(new BufferAttribute(new Uint32Array(list), 1));
    const box = new Box3();
    for (const i of list) box.expandByPoint(v.fromArray(p, i * 3));
    part.boundingSphere = box.getBoundingSphere(new Sphere());
    return part;
  });
}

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

/** Seen from far off, a box has no soft edges and its back is never seen. */
export const plain = (kit: Kit, near: boolean) => (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, soft = 0.012): void => {
  if (near) kit.box(x0, y0, z0, x1, y1, z1, soft);
  else {
    const quad = (p: P3[], n: P3): void => kit.face(...p.map((q) => kit.vertex(...q, ...n)));
    quad([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1]);
    quad([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0]);
    quad([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0]);
    quad([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0]);
    quad([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0]);
  }
};
