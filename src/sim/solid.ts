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

/** Everything that stands still, plus the doors. All of it upright boxes, so every question has an exact answer. */
export class Space {
  readonly doors: Door[];
  /** What drives around, as boxes that change from tick to tick. Bodies bump into them, eyes and thoughts don't. */
  readonly movers: Box[] = [];
  private readonly boxes: Box[];
  private readonly cells: number[][];
  private readonly x0: number;
  private readonly z0: number;
  private readonly w: number;
  private readonly d: number;
  private readonly seen: Int32Array;
  private look = 0;
  private readonly near: Box[] = [];

  constructor(boxes: readonly Box[], doors: readonly DoorDef[]) {
    this.boxes = boxes.filter((b) => !b.soft);
    this.x0 = Math.min(...this.boxes.map((b) => b.x0));
    this.z0 = Math.min(...this.boxes.map((b) => b.z0));
    this.w = Math.ceil((Math.max(...this.boxes.map((b) => b.x1)) - this.x0) / CELL) + 1;
    this.d = Math.ceil((Math.max(...this.boxes.map((b) => b.z1)) - this.z0) / CELL) + 1;
    this.cells = Array.from({ length: this.w * this.d }, () => []);
    this.boxes.forEach((b, i) => {
      for (let cz = this.cz(b.z0); cz <= this.cz(b.z1); cz++) for (let cx = this.cx(b.x0); cx <= this.cx(b.x1); cx++) this.cells[cz * this.w + cx].push(i);
    });
    this.seen = new Int32Array(this.boxes.length);
    this.doors = doors.map((def) => ({ def, box: { ...def, skin: 'wood' }, swing: 0, wide: false, shutAt: 0, locked: def.locked ?? false }));
  }

  private cx(x: number): number {
    return Math.max(0, Math.min(this.w - 1, Math.floor((x - this.x0) / CELL)));
  }

  private cz(z: number): number {
    return Math.max(0, Math.min(this.d - 1, Math.floor((z - this.z0) / CELL)));
  }

  /** What may touch this area. The list is reused by the next call. */
  around(x0: number, z0: number, x1: number, z1: number, doors = true): readonly Box[] {
    const out = this.near;
    out.length = 0;
    const mark = ++this.look;
    for (let cz = this.cz(z0); cz <= this.cz(z1); cz++) {
      for (let cx = this.cx(x0); cx <= this.cx(x1); cx++) {
        for (const i of this.cells[cz * this.w + cx]) {
          if (this.seen[i] === mark) continue;
          this.seen[i] = mark;
          const b = this.boxes[i];
          if (b.x1 > x0 && b.x0 < x1 && b.z1 > z0 && b.z0 < z1) out.push(b);
        }
      }
    }
    if (doors) for (const door of this.doors) if (door.swing < 0.6 && door.box.x1 > x0 && door.box.x0 < x1 && door.box.z1 > z0 && door.box.z0 < z1) out.push(door.box);
    if (doors) for (const b of this.movers) if (b.x1 > x0 && b.x0 < x1 && b.z1 > z0 && b.z0 < z1) out.push(b);
    return out;
  }

  /** Whether an upright cylinder has room here. */
  fits(x: number, y: number, z: number, r: number, h: number, doors = true): boolean {
    for (const b of this.around(x - r, z - r, x + r, z + r, doors)) {
      if (b.y1 <= y + EPS || b.y0 >= y + h - EPS) continue;
      if (gap2(b, x, z) < r * r - EPS) return false;
    }
    return true;
  }

  /** The highest surface under a cylinder that is no higher than `y`, or -Infinity. */
  floor(x: number, y: number, z: number, r: number): number {
    let top = -Infinity;
    for (const b of this.around(x - r, z - r, x + r, z + r)) if (b.y1 <= y + EPS && b.y1 > top && gap2(b, x, z) < r * r - EPS) top = b.y1;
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
      if (lo <= 0 || lo >= best) return;
      best = lo;
      found = b;
      axis = a;
    };
    // Walk the cells the ray crosses, in order.
    let cx = Math.floor((x - this.x0) / CELL);
    let cz = Math.floor((z - this.z0) / CELL);
    const sx = Math.sign(dx);
    const sz = Math.sign(dz);
    let tx = dx === 0 ? Infinity : ((cx + (sx > 0 ? 1 : 0)) * CELL + this.x0 - x) / dx;
    let tz = dz === 0 ? Infinity : ((cz + (sz > 0 ? 1 : 0)) * CELL + this.z0 - z) / dz;
    const mark = ++this.look;
    for (let t = 0; t < best;) {
      if (cx >= 0 && cz >= 0 && cx < this.w && cz < this.d) {
        for (const i of this.cells[cz * this.w + cx]) {
          if (this.seen[i] === mark) continue;
          this.seen[i] = mark;
          const b = this.boxes[i];
          if (!(throughClear && b.clear)) test(b);
        }
      }
      if (tx < tz) {
        t = tx;
        tx += CELL / Math.abs(dx);
        cx += sx;
      } else {
        t = tz;
        tz += CELL / Math.abs(dz);
        cz += sz;
      }
      if (t === Infinity) break;
    }
    for (const door of this.doors) if (door.swing < 0.6) test(door.box);
    if (!throughClear) for (const b of this.movers) test(b);
    if (!found) return null;
    const side = (k: number, d: number): number => (axis === k ? -Math.sign(d) : 0);
    return { t: best, nx: side(0, dx), ny: side(1, dy), nz: side(2, dz), box: found };
  }

  /** Whether nothing solid lies between two points. */
  clear(ax: number, ay: number, az: number, bx: number, by: number, bz: number): boolean {
    const [dx, dy, dz] = [bx - ax, by - ay, bz - az];
    const l = Math.sqrt(dx * dx + dy * dy + dz * dz);
    return l < 1e-6 || this.ray(ax, ay, az, dx / l, dy / l, dz / l, l) === null;
  }
}

/** Squared distance from a point to a box, seen from above. */
function gap2(b: Box, x: number, z: number): number {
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
      if (w.y1 <= b.y + reach || w.y0 >= b.y + b.h - EPS) continue;
      const qx = Math.max(w.x0, Math.min(b.x, w.x1));
      const qz = Math.max(w.z0, Math.min(b.z, w.z1));
      const dx = b.x - qx;
      const dz = b.z - qz;
      const l = Math.sqrt(dx * dx + dz * dz);
      if (l > EPS) {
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
