import type { Box, DoorDef } from './types.ts';
import { length } from './math.ts';

/** How high a foot lifts without a jump. */
export const STEP = 0.32;
const CELL = 2;
const EPS = 1e-4;

export interface Door {
  readonly def: DoorDef;
  readonly box: Box;
  /** 0 shut, 1 open. It blocks until it is mostly open. */
  swing: number;
  /** Where it is heading. */
  wide: boolean;
  /** A pair of leaves swings away from whoever opened it: 1 is against the way it looks. */
  way: 1 | -1;
  /** When it shuts by itself, or 0. */
  shutAt: number;
  locked: boolean;
}

export interface Hit {
  /** Distance along the ray. */
  t: number;
  nx: number; ny: number; nz: number;
  box: Box;
}

/** How high a box is at a place, or at the place on it that is closest. */
export function topAt(b: Box, x: number, z: number): number {
  if (!b.tilt) return b.y1;
  const [u, w] = b.tilt;
  return b.y1 + u * (Math.max(b.x0, Math.min(x, b.x1)) - (u > 0 ? b.x1 : b.x0)) + w * (Math.max(b.z0, Math.min(z, b.z1)) - (w > 0 ? b.z1 : b.z0));
}

/** Boxes by the squares of ground they stand on. */
class Grid {
  private readonly boxes: readonly Box[];
  private readonly cells: (number[] | undefined)[];
  private readonly x0: number;
  private readonly z0: number;
  private readonly w: number;
  private readonly d: number;
  private readonly cell: number;
  private readonly seen: Int32Array;
  private look = 0;

  constructor(boxes: readonly Box[], cell: number) {
    [this.boxes, this.cell] = [boxes, cell];
    let [x0, z0, x1, z1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const b of boxes) [x0, z0, x1, z1] = [Math.min(x0, b.x0), Math.min(z0, b.z0), Math.max(x1, b.x1), Math.max(z1, b.z1)];
    [this.x0, this.z0] = boxes.length ? [x0, z0] : [0, 0];
    this.w = boxes.length ? Math.ceil((x1 - x0) / cell) + 1 : 0;
    this.d = boxes.length ? Math.ceil((z1 - z0) / cell) + 1 : 0;
    this.cells = Array.from({ length: this.w * this.d });
    boxes.forEach((b, i) => {
      for (let cz = this.at(b.z0, this.z0, this.d); cz <= this.at(b.z1, this.z0, this.d); cz++) for (let cx = this.at(b.x0, this.x0, this.w); cx <= this.at(b.x1, this.x0, this.w); cx++) (this.cells[cz * this.w + cx] ??= []).push(i);
    });
    this.seen = new Int32Array(boxes.length);
  }

  private at(v: number, from: number, many: number): number {
    return Math.max(0, Math.min(many - 1, Math.floor((v - from) / this.cell)));
  }

  around(x0: number, z0: number, x1: number, z1: number, out: Box[]): void {
    if (!this.w || x1 < this.x0 || z1 < this.z0 || x0 > this.x0 + this.w * this.cell || z0 > this.z0 + this.d * this.cell) return;
    const mark = ++this.look;
    const [ax, az, bx, bz] = [this.at(x0, this.x0, this.w), this.at(z0, this.z0, this.d), this.at(x1, this.x0, this.w), this.at(z1, this.z0, this.d)];
    for (let cz = az; cz <= bz; cz++) {
      for (let cx = ax; cx <= bx; cx++) {
        const list = this.cells[cz * this.w + cx];
        if (!list) continue;
        for (const i of list) {
          if (this.seen[i] === mark) continue;
          this.seen[i] = mark;
          const b = this.boxes[i];
          if (b.x1 > x0 && b.x0 < x1 && b.z1 > z0 && b.z0 < z1) out.push(b);
        }
      }
    }
  }

  /** Hands every box near a ray to `test`, in the order of the cells it crosses, until the cells lie farther than `best` says. */
  along(x: number, z: number, dx: number, dz: number, best: () => number, test: (b: Box) => void): void {
    if (!this.w) return;
    const { cell } = this;
    let cx = Math.floor((x - this.x0) / cell);
    let cz = Math.floor((z - this.z0) / cell);
    const sx = Math.sign(dx);
    const sz = Math.sign(dz);
    let tx = dx === 0 ? Infinity : ((cx + (sx > 0 ? 1 : 0)) * cell + this.x0 - x) / dx;
    let tz = dz === 0 ? Infinity : ((cz + (sz > 0 ? 1 : 0)) * cell + this.z0 - z) / dz;
    const mark = ++this.look;
    for (let t = 0; t < best();) {
      if (cx >= 0 && cz >= 0 && cx < this.w && cz < this.d) {
        for (const i of this.cells[cz * this.w + cx] ?? []) {
          if (this.seen[i] === mark) continue;
          this.seen[i] = mark;
          test(this.boxes[i]);
        }
      }
      if (tx < tz) {
        t = tx;
        tx += cell / Math.abs(dx);
        cx += sx;
      } else {
        t = tz;
        tz += cell / Math.abs(dz);
        cz += sz;
      }
      if (t === Infinity) break;
    }
  }
}

/** What stands on the ground around a place, one list for every tile. The same place always gives the same lists. */
export type Tiles = (x: number, z: number) => readonly (readonly Box[])[];

/** Everything that stands still, plus the doors. All of it upright boxes, so every question has an exact answer. */
export class Space {
  readonly doors: Door[];
  /** What drives around, as boxes that change from tick to tick. Bodies bump into them, eyes and thoughts don't. */
  readonly movers: Box[] = [];
  /** What is close together, and what lies far around it in squares eight times as wide. */
  private grids: readonly Grid[];
  private readonly fixed: readonly Grid[];
  private readonly tiles: Tiles | null;
  private readonly stood = { x: 1e9, z: 1e9 };
  private readonly near: Box[] = [];

  /** `far` is the rest of a large map. A grid once made for it can be handed on, since none of it ever moves. */
  constructor(boxes: readonly Box[], doors: readonly DoorDef[], far: readonly Box[] = [], tiles: Tiles | null = null) {
    this.tiles = tiles;
    this.fixed = this.grids = [new Grid(boxes.filter((b) => !b.soft), CELL), ...(far.length ? [gridOf(far)] : [])];
    this.doors = doors.map((def) => ({ def, box: { ...def, skin: 'wood' }, swing: 0, wide: false, way: 1, shutAt: 0, locked: def.locked ?? false }));
  }

  /** Takes in the tiles of a city around a place, and lets go of those behind. Call it once a tick with where the player is. */
  move(x: number, z: number): void {
    if (!this.tiles || (Math.abs(x - this.stood.x) < 12 && Math.abs(z - this.stood.z) < 12)) return;
    [this.stood.x, this.stood.z] = [x, z];
    this.grids = [...this.fixed, ...this.tiles(x, z).map(gridOf)];
  }

  /** What may touch this area. The list is reused by the next call. */
  around(x0: number, z0: number, x1: number, z1: number, doors = true): readonly Box[] {
    const out = this.near;
    out.length = 0;
    for (const g of this.grids) g.around(x0, z0, x1, z1, out);
    if (doors) for (const door of this.doors) if (door.swing < 0.6 && door.box.x1 > x0 && door.box.x0 < x1 && door.box.z1 > z0 && door.box.z0 < z1) out.push(door.box);
    if (doors) for (const b of this.movers) if (b.x1 > x0 && b.x0 < x1 && b.z1 > z0 && b.z0 < z1) out.push(b);
    return out;
  }

  /** Whether an upright cylinder has room here. */
  fits(x: number, y: number, z: number, r: number, h: number, doors = true): boolean {
    for (const b of this.around(x - r, z - r, x + r, z + r, doors)) {
      if (topAt(b, x, z) <= y + EPS || b.y0 >= y + h - EPS) continue;
      if (gap2(b, x, z) < r * r - EPS) return false;
    }
    return true;
  }

  /** The highest surface under a cylinder that is no higher than `y`, or -Infinity. */
  floor(x: number, y: number, z: number, r: number): number {
    let top = -Infinity;
    for (const b of this.around(x - r, z - r, x + r, z + r)) {
      const high = topAt(b, x, z);
      if (high <= y + EPS && high > top && gap2(b, x, z) < r * r - EPS) top = high;
    }
    return top;
  }

  /** The lowest surface over a cylinder that is no lower than `y`, or Infinity. */
  ceiling(x: number, y: number, z: number, r: number): number {
    let low = Infinity;
    for (const b of this.around(x - r, z - r, x + r, z + r)) if (b.y0 >= y - EPS && b.y0 < low && gap2(b, x, z) < r * r - EPS) low = b.y0;
    return low;
  }

  /** The first thing in the way. Sight, thoughts and bullets pass through what is clear. */
  ray(x: number, y: number, z: number, dx: number, dy: number, dz: number, far: number, throughClear = true): Hit | null {
    let best = far;
    let found: Box | null = null;
    let axis = 0;
    // Which way a side at an angle looks: the one just tried, and the one that was hit.
    let [sx, sz, fx, fz] = [0, 0, 0, 0];
    const test = (b: Box): void => {
      let lo = 0;
      let hi = best;
      let a = 0;
      for (let k = 0; k < 3; k++) {
        const o = k === 0 ? x : k === 1 ? y : z;
        const d = k === 0 ? dx : k === 1 ? dy : dz;
        const from = k === 0 ? b.x0 : k === 1 ? b.y0 : b.z0;
        const to = k === 0 ? b.x1 : k === 1 ? b.y1 : b.z1;
        if (Math.abs(d) < 1e-9) {
          if (o <= from || o >= to) return;
          continue;
        }
        const p = (from - o) / d;
        const q = (to - o) / d;
        if (Math.min(p, q) > lo) {
          lo = Math.min(p, q);
          a = k;
        }
        hi = Math.min(hi, Math.max(p, q));
        if (lo >= hi) return;
      }
      if (b.plan) {
        // The sides that stand at an angle cut the line shorter still.
        const q = b.plan, turn = way(q);
        for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) {
          const [ex, ez] = [q[i] - q[j], q[i + 1] - q[j + 1]];
          const l = length(ex, ez);
          const [ux, uz] = [(ez / l) * turn, (-ex / l) * turn];
          const [off, into] = [(x - q[j]) * ux + (z - q[j + 1]) * uz, dx * ux + dz * uz];
          if (Math.abs(into) < 1e-9) {
            if (off >= 0) return;
            continue;
          }
          const t = -off / into;
          if (into > 0) hi = Math.min(hi, t);
          else if (t > lo) {
            lo = t;
            a = 3;
            [sx, sz] = [ux, uz];
          }
          if (lo >= hi) return;
        }
      }
      if (b.tilt) {
        // What is over its leaning top is not inside it.
        const [u, w] = b.tilt, over = y - b.y1 - u * (x - (u > 0 ? b.x1 : b.x0)) - w * (z - (w > 0 ? b.z1 : b.z0)), into = dy - u * dx - w * dz;
        if (Math.abs(into) < 1e-9) {
          if (over >= 0) return;
        } else if (into > 0) hi = Math.min(hi, -over / into);
        else if (-over / into > lo) {
          lo = -over / into;
          a = 4;
        }
        if (lo >= hi) return;
      }
      if (lo <= 0 || lo >= best) return;
      best = lo;
      found = b;
      axis = a;
      [fx, fz] = [sx, sz];
    };
    const solid = (b: Box): void => { if (!(throughClear && b.clear)) test(b); };
    for (const g of this.grids) g.along(x, z, dx, dz, () => best, solid);
    for (const door of this.doors) if (door.swing < 0.6) solid(door.box);
    if (!throughClear) for (const b of this.movers) test(b);
    if (!found) return null;
    if (axis === 4) {
      const [u, w] = (found as Box).tilt!, l = Math.sqrt(1 + u * u + w * w);
      return { t: best, nx: -u / l, ny: 1 / l, nz: -w / l, box: found };
    }
    const side = (k: number, d: number): number => (axis === k ? -Math.sign(d) : 0);
    return axis === 3 ? { t: best, nx: fx, ny: 0, nz: fz, box: found } : { t: best, nx: side(0, dx), ny: side(1, dy), nz: side(2, dz), box: found };
  }

  /** The shut door that a hand or a blast meets first, and how far off it is. Glass ones count too. */
  doorOn(x: number, y: number, z: number, dx: number, dy: number, dz: number, far: number): { door: Door; t: number } | null {
    const wall = this.ray(x, y, z, dx, dy, dz, far);
    let best: { door: Door; t: number } | null = null;
    for (const door of this.doors) {
      if (door.wide) continue;
      if (wall?.box === door.box) best = { door, t: wall.t };
      if (!door.def.clear) continue;
      const t = through(door.box, x, y, z, dx, dy, dz);
      if (t < (best?.t ?? wall?.t ?? far)) best = { door, t };
    }
    return best;
  }

  /** Whether nothing solid lies between two points. */
  clear(ax: number, ay: number, az: number, bx: number, by: number, bz: number): boolean {
    const [dx, dy, dz] = [bx - ax, by - ay, bz - az];
    const l = Math.sqrt(dx * dx + dy * dy + dz * dz);
    return l < 1e-6 || this.ray(ax, ay, az, dx / l, dy / l, dz / l, l) === null;
  }
}

/** How far along a line a thin upright slab is met, or Infinity. */
function through({ x0, x1, y0, y1, z0, z1, plan }: Box, x: number, y: number, z: number, dx: number, dy: number, dz: number): number {
  const q = plan ?? [x0, z0, x1, z0, x1, z1, x0, z1];
  let [lo, hi] = [0, Infinity];
  const side = (off: number, into: number): void => {
    if (Math.abs(into) < 1e-9) return void (off > 0 && (hi = -1));
    if (into > 0) hi = Math.min(hi, -off / into);
    else lo = Math.max(lo, -off / into);
  };
  const turn = way(q);
  for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) {
    const [ux, uz] = [(q[i + 1] - q[j + 1]) * turn, -(q[i] - q[j]) * turn];
    side((x - q[j]) * ux + (z - q[j + 1]) * uz, dx * ux + dz * uz);
  }
  side(y - y1, dy);
  side(y0 - y, -dy);
  return lo < hi && lo > 0 ? lo : Infinity;
}

const grids = new WeakMap<readonly Box[], Grid>();
function gridOf(far: readonly Box[]): Grid {
  let g = grids.get(far);
  if (!g) grids.set(far, (g = new Grid(far.filter((b) => !b.soft), CELL * 8)));
  return g;
}

/** 1 or -1: which way round an outline goes. */
function way(q: readonly number[]): number {
  return (q[2] - q[0]) * (q[5] - q[3]) - (q[3] - q[1]) * (q[4] - q[2]) > 0 ? 1 : -1;
}

/** The place on an outline that is closest to a point, kept in `edge`. Gives back whether the point is inside. */
export const edge = { x: 0, z: 0 };
export function rim(q: readonly number[], x: number, z: number): boolean {
  const turn = way(q);
  let inside = true;
  let best = Infinity;
  for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) {
    const [ex, ez, px, pz] = [q[i] - q[j], q[i + 1] - q[j + 1], x - q[j], z - q[j + 1]];
    if ((ez * px - ex * pz) * turn > 0) inside = false;
    const t = Math.max(0, Math.min(1, (px * ex + pz * ez) / (ex * ex + ez * ez)));
    const [dx, dz] = [px - ex * t, pz - ez * t];
    if (dx * dx + dz * dz >= best) continue;
    best = dx * dx + dz * dz;
    edge.x = q[j] + ex * t;
    edge.z = q[j + 1] + ez * t;
  }
  return inside;
}

/** Squared distance from a point to a box, seen from above. */
function gap2(b: Box, x: number, z: number): number {
  if (b.plan) return rim(b.plan, x, z) ? 0 : (x - edge.x) * (x - edge.x) + (z - edge.z) * (z - edge.z);
  const dx = x < b.x0 ? b.x0 - x : x > b.x1 ? x - b.x1 : 0;
  const dz = z < b.z0 ? b.z0 - z : z > b.z1 ? z - b.z1 : 0;
  return dx * dx + dz * dz;
}

/** An upright cylinder that walks. Its place is where its feet are. */
export interface Body {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  r: number;
  h: number;
  grounded: boolean;
}

/** Moves a body for `dt`, sliding along walls and climbing steps. Returns how hard it landed, or 0. */
export function moveBody(space: Space, b: Body, dt: number): number {
  const [ox, oz] = [b.x, b.z];
  // Fast bodies go in shorter hops, so that none passes a thin wall.
  const hops = Math.max(1, Math.ceil((length(b.vx, b.vz) * dt) / (b.r * 0.6)));
  const reach = b.grounded && b.vy <= 0 ? STEP : 0.12;
  for (let i = 0; i < hops; i++) {
    b.x += (b.vx * dt) / hops;
    b.z += (b.vz * dt) / hops;
    pushOut(space, b, reach);
  }
  // A step is only a step if there is room to stand on it.
  if (b.grounded) {
    const top = space.floor(b.x, b.y + reach, b.z, b.r);
    if (top > b.y + EPS && !space.fits(b.x, top, b.z, b.r, b.h)) {
      b.x = ox;
      b.z = oz;
      b.vx = b.vz = 0;
    }
  }
  const from = b.y;
  b.y += b.vy * dt;
  let landed = 0;
  if (b.vy <= 0) {
    const top = space.floor(b.x, from + reach, b.z, b.r);
    const hold = b.grounded ? STEP : 0;
    if (b.y <= top + hold) {
      if (!b.grounded) landed = -b.vy;
      b.y = top;
      b.vy = 0;
      b.grounded = true;
    } else b.grounded = false;
  } else {
    b.grounded = false;
    const low = space.ceiling(b.x, from + b.h, b.z, b.r);
    if (b.y + b.h > low) {
      b.y = low - b.h;
      b.vy = 0;
    }
  }
  return landed;
}

/** Out of every wall it is in, along the shortest way. */
export function pushOut(space: Space, b: Body, reach: number): void {
  for (let round = 0; round < 4; round++) {
    let deepest = EPS;
    let [px, pz] = [0, 0];
    for (const w of space.around(b.x - b.r, b.z - b.r, b.x + b.r, b.z + b.r)) {
      if (topAt(w, b.x, b.z) <= b.y + reach || w.y0 >= b.y + b.h - EPS) continue;
      const within = w.plan ? rim(w.plan, b.x, b.z) : false;
      const qx = w.plan ? edge.x : Math.max(w.x0, Math.min(b.x, w.x1));
      const qz = w.plan ? edge.z : Math.max(w.z0, Math.min(b.z, w.z1));
      const dx = b.x - qx;
      const dz = b.z - qz;
      const l = Math.sqrt(dx * dx + dz * dz);
      if (within) {
        // Out through the side it is closest to, and then as far as it is wide.
        const deep = l + b.r;
        if (deep > deepest && l > 1e-9) {
          deepest = deep;
          px = (-dx / l) * deep;
          pz = (-dz / l) * deep;
        }
      } else if (l > EPS) {
        const deep = b.r - l;
        if (deep > deepest) {
          deepest = deep;
          px = (dx / l) * deep;
          pz = (dz / l) * deep;
        }
      } else {
        // Its middle is inside, so it leaves by the nearest side.
        const sides = [b.x - w.x0, w.x1 - b.x, b.z - w.z0, w.z1 - b.z];
        const least = Math.min(...sides);
        const k = sides.indexOf(least);
        deepest = least + b.r;
        px = k === 0 ? -deepest : k === 1 ? deepest : 0;
        pz = k === 2 ? -deepest : k === 3 ? deepest : 0;
      }
    }
    if (px === 0 && pz === 0) return;
    b.x += px;
    b.z += pz;
    const l = length(px, pz);
    const into = (b.vx * px + b.vz * pz) / l;
    if (into < 0) {
      b.vx -= (into * px) / l;
      b.vz -= (into * pz) / l;
    }
  }
}
