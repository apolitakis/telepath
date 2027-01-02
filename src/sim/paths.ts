import { length } from './math.ts';
import type { Rng } from './rng.ts';
import { topAt, type Space } from './solid.ts';

const CELL = 0.4;
const R = 0.3;
const TALL = 1.7;
/** How much higher or lower the next cell may be. Stairs rise a step and a half in this space. */
const RISE = 0.46;
/** Going through a shut door takes a moment. For sound, a door is a wall with a gap under it. */
const DOOR_WALK = 1.5;
const DOOR_SOUND = 7;
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]] as const;

export interface Spot {
  x: number; y: number; z: number;
}

/**
 * Where people can walk: a grid with several floors, made once. Doors are open in it, and marked.
 * A core of 0.01 takes the top of a thin wall inside a floor for a place to stand. The plaza is tested with that, so it keeps it.
 */
export class Paths {
  private space: Space;
  private readonly x0: number;
  private readonly z0: number;
  private readonly w: number;
  private readonly d: number;
  /** Nodes of each cell, from the lowest floor up. */
  private readonly at: number[][];
  readonly nodes: Spot[] = [];
  /** Which door stands on a node, or -1. */
  private readonly door: number[] = [];
  /** Eight neighbors a node, -1 for none. */
  private readonly links: Int32Array;
  private readonly cost: Float32Array;
  private readonly from: Int32Array;
  private readonly touched: number[] = [];
  private readonly heap: number[] = [];
  private readonly rank: Float32Array;

  constructor(space: Space, x0: number, z0: number, x1: number, z1: number, top = 12, core = 0.01, bottom = -Infinity) {
    this.space = space;
    this.x0 = x0;
    this.z0 = z0;
    this.w = Math.floor((x1 - x0) / CELL);
    this.d = Math.floor((z1 - z0) / CELL);
    this.at = Array.from({ length: this.w * this.d }, () => []);
    const doors = space.doors.flatMap(({ def }, i) => (def.x1 > x0 - 1 && def.x0 < x1 + 1 && def.z1 > z0 - 1 && def.z0 < z1 + 1 ? [{ def, i }] : []));
    for (let cz = 0; cz < this.d; cz++) {
      for (let cx = 0; cx < this.w; cx++) {
        const x = x0 + (cx + 0.5) * CELL;
        const z = z0 + (cz + 0.5) * CELL;
        const tops = [...new Set(space.around(x - 0.01, z - 0.01, x + 0.01, z + 0.01, false).map((b) => topAt(b, x, z)))].toSorted((a, b) => a - b);
        for (const y of tops) {
          // A foot may stand partly on the next step, so the body starts a step higher.
          if (y > top || y < bottom || !space.fits(x, y + RISE, z, R * 0.8, TALL - RISE, false) || !space.fits(x, y, z, core, TALL, false)) continue;
          this.at[cz * this.w + cx].push(this.nodes.length);
          this.nodes.push({ x, y, z });
          this.door.push(doors.find(({ def }) => y >= def.y0 - 0.1 && y < def.y1 && x > def.x0 - 0.3 && x < def.x1 + 0.3 && z > def.z0 - 0.3 && z < def.z1 + 0.3)?.i ?? -1);
        }
      }
    }
    const n = this.nodes.length;
    this.links = new Int32Array(n * 8).fill(-1);
    this.cost = new Float32Array(n).fill(Infinity);
    this.rank = new Float32Array(n);
    this.from = new Int32Array(n);
    for (let cz = 0; cz < this.d; cz++) {
      for (let cx = 0; cx < this.w; cx++) {
        for (const i of this.at[cz * this.w + cx]) {
          DIRS.forEach(([dx, dz], k) => {
            const j = this.beside(cx + dx, cz + dz, this.nodes[i].y);
            if (j < 0) return;
            // No cutting corners.
            if (k >= 4 && (this.beside(cx + dx, cz, this.nodes[i].y) < 0 || this.beside(cx, cz + dz, this.nodes[i].y) < 0)) return;
            this.links[i * 8 + k] = j;
          });
        }
      }
    }
  }

  /** The same map for a fresh copy of the same place. */
  on(space: Space): this {
    this.space = space;
    return this;
  }

  protected get ground(): Space {
    return this.space;
  }

  /** Some place where somebody can stand. Whoever asks says near which place, which only a large city minds. */
  some(dice: Rng, _at: Spot, _far: number): Spot {
    return this.nodes[dice.int(this.nodes.length)];
  }

  private beside(cx: number, cz: number, y: number): number {
    if (cx < 0 || cz < 0 || cx >= this.w || cz >= this.d) return -1;
    for (const j of this.at[cz * this.w + cx]) if (Math.abs(this.nodes[j].y - y) <= RISE) return j;
    return -1;
  }

  /** The node nearest to a place, looking a little way around it. */
  node(x: number, y: number, z: number, reach = 4): number {
    const cx = Math.floor((x - this.x0) / CELL);
    const cz = Math.floor((z - this.z0) / CELL);
    let best = -1;
    let least = Infinity;
    for (let ring = 0; ring <= reach; ring++) {
      for (let dz = -ring; dz <= ring; dz++) {
        for (let dx = -ring; dx <= ring; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== ring) continue;
          if (cx + dx < 0 || cz + dz < 0 || cx + dx >= this.w || cz + dz >= this.d) continue;
          for (const j of this.at[(cz + dz) * this.w + cx + dx]) {
            const p = this.nodes[j];
            const up = Math.abs(p.y - y);
            if (up > 2) continue;
            const far = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z) + up * up * 9;
            if (far < least) {
              least = far;
              best = j;
            }
          }
        }
      }
      if (best >= 0 && ring > 0) break;
    }
    return best;
  }

  /**
   * A walkable way from a to b as corners to pass, without a itself, or null if there is none. With `close` it then
   * leads as near as feet can get.
   */
  find(a: Spot, b: Spot, keys = false, close = false): Spot[] | null {
    const start = this.node(a.x, a.y, a.z);
    let goal = this.node(b.x, b.y, b.z);
    if (start < 0 || goal < 0) return null;
    this.reset();
    const g = this.nodes[goal];
    const guess = (i: number): number => {
      const p = this.nodes[i];
      const dx = Math.abs(p.x - g.x);
      const dz = Math.abs(p.z - g.z);
      return Math.max(dx, dz) + 0.4142 * Math.min(dx, dz);
    };
    this.put(start, 0, -1, guess(start));
    while (this.heap.length > 0) {
      const i = this.pop();
      if (i === goal) break;
      this.spread(i, Infinity, (j) => {
        const door = this.door[j];
        if (door < 0 || this.space.doors[door].swing > 0.6) return 0;
        return this.space.doors[door].locked && !keys ? Infinity : DOOR_WALK;
      }, guess);
    }
    if (this.cost[goal] === Infinity) {
      if (!close) return null;
      let least = Infinity;
      for (const i of this.touched) {
        const p = this.nodes[i];
        const far = (p.x - g.x) * (p.x - g.x) + (p.z - g.z) * (p.z - g.z) + (p.y - g.y) * (p.y - g.y) * 2;
        if (far < least) {
          least = far;
          goal = i;
        }
      }
    }
    const way: number[] = [];
    for (let i = goal; i >= 0; i = this.from[i]) way.push(i);
    way.reverse();
    // Pull the string tight.
    const out: Spot[] = [];
    let here = 0;
    while (here < way.length - 1) {
      let next = Math.min(way.length - 1, here + 40);
      while (next > here + 1 && !this.straight(way[here], way[next])) next--;
      out.push({ ...this.nodes[way[next]] });
      here = next;
    }
    if (out.length === 0) out.push({ ...this.nodes[goal] });
    return out;
  }

  /** How far a sound has to travel from a place to each node, up to `far`. Read it with `heardAt` before the next call. */
  flood(a: Spot, far: number): void {
    this.reset();
    const start = this.node(a.x, a.y, a.z, 8);
    if (start < 0) return;
    this.put(start, 0, -1, 0);
    while (this.heap.length > 0) {
      const i = this.pop();
      this.spread(i, far, (j) => {
        const door = this.door[j];
        return door >= 0 && this.space.doors[door].swing <= 0.6 ? DOOR_SOUND / 2 : 0;
      }, () => 0);
    }
  }

  heardAt(b: Spot): number {
    const i = this.node(b.x, b.y, b.z);
    return i < 0 ? Infinity : this.cost[i];
  }

  /** Whether one can walk straight between two nodes. */
  private straight(i: number, j: number): boolean {
    const a = this.nodes[i];
    const b = this.nodes[j];
    const l = length(b.x - a.x, b.z - a.z);
    const n = Math.ceil(l / 0.2);
    let y = a.y;
    // Three lines side by side, as wide as shoulders.
    const sx = l > 0 ? ((b.z - a.z) / l) * 0.16 : 0;
    const sz = l > 0 ? (-(b.x - a.x) / l) * 0.16 : 0;
    for (let k = 1; k <= n; k++) {
      const x = a.x + ((b.x - a.x) * k) / n;
      const z = a.z + ((b.z - a.z) * k) / n;
      let next = -1;
      for (const s of [0, -1, 1]) {
        const at = this.beside(Math.floor((x + sx * s - this.x0) / CELL), Math.floor((z + sz * s - this.z0) / CELL), y);
        if (at < 0 || (this.door[at] >= 0) !== (this.door[i] >= 0)) return false;
        if (s === 0) next = at;
      }
      y = this.nodes[next].y;
    }
    return Math.abs(y - b.y) < RISE;
  }

  private reset(): void {
    for (const i of this.touched) this.cost[i] = Infinity;
    this.touched.length = this.heap.length = 0;
  }

  private spread(i: number, far: number, extra: (j: number) => number, guess: (j: number) => number): void {
    for (let k = 0; k < 8; k++) {
      const j = this.links[i * 8 + k];
      if (j < 0) continue;
      const cost = this.cost[i] + (k < 4 ? CELL : CELL * 1.41421356) + extra(j);
      if (cost < this.cost[j] - 1e-5 && cost <= far) this.put(j, cost, i, cost + guess(j));
    }
  }

  private put(i: number, cost: number, from: number, rank: number): void {
    if (this.cost[i] === Infinity) this.touched.push(i);
    this.cost[i] = cost;
    this.from[i] = from;
    this.rank[i] = rank;
    // A node may lie in the heap twice. The second time finds nothing better to do.
    const h = this.heap;
    h.push(i);
    let k = h.length - 1;
    while (k > 0) {
      const up = (k - 1) >> 1;
      if (this.rank[h[up]] <= this.rank[h[k]]) break;
      [h[up], h[k]] = [h[k], h[up]];
      k = up;
    }
  }

  private pop(): number {
    const h = this.heap;
    const top = h[0];
    const last = h.pop()!;
    if (h.length > 0) {
      h[0] = last;
      for (let k = 0; ;) {
        let low = k;
        for (const c of [2 * k + 1, 2 * k + 2]) if (c < h.length && this.rank[h[c]] < this.rank[h[low]]) low = c;
        if (low === k) break;
        [h[low], h[k]] = [h[k], h[low]];
        k = low;
      }
    }
    return top;
  }
}
