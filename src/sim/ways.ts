import { cos, length, length3, sin } from './math.ts';
import { Paths, type Spot } from './paths.ts';
import type { Rng } from './rng.ts';
import type { Space } from './solid.ts';

/** Where sidewalks turn and cross, for a city too large to know every step of. */
export interface Walks {
  spots: readonly Spot[];
  links: readonly (readonly [a: number, b: number])[];
  /** Whether a place is on a road with cars, where nobody comes into the world. */
  road?(x: number, z: number): boolean;
}

/** Nobody looks for a sidewalk farther off than this. */
const NEAR = 70;

/** Every step of the middle of a city, as Paths knows it, and its sidewalks beyond. Ways go from one into the other. */
export class Ways extends Paths {
  walks: Walks = { spots: [], links: [] };
  private next: number[][] = [];
  /** Floors high over the middle that have ways of their own. */
  private readonly upstairs: Paths[] = [];
  private heard: { x: number; y: number; z: number; far: number } | null = null;

  constructor(space: Space, x0: number, z0: number, x1: number, z1: number, top: number, core: number, walks: Walks) {
    super(space, x0, z0, x1, z1, top, core);
    this.roam(walks);
  }

  /** Takes other sidewalks, where a city is so large that only those around the player are known. */
  roam(walks: Walks): void {
    if (walks === this.walks) return;
    this.walks = walks;
    this.next = walks.spots.map(() => []);
    for (const [a, b] of walks.links) {
      this.next[a].push(b);
      this.next[b].push(a);
    }
  }

  /** Learns to walk on a floor that the middle doesn't know: x, z, x, z, and from which height to which. */
  floor([x0, z0, x1, z1, bottom, top]: readonly [number, number, number, number, number, number]): this {
    this.upstairs.push(new Paths(this.ground, x0, z0, x1, z1, top, 0.02, bottom));
    return this;
  }

  override on(space: Space): this {
    for (const floor of this.upstairs) floor.on(space);
    return super.on(space);
  }

  override find(a: Spot, b: Spot, keys = false, close = false): Spot[] | null {
    for (const floor of this.upstairs) if (floor.node(a.x, a.y, a.z) >= 0) return floor.find(a, b, keys, close);
    const [from, to] = [this.node(a.x, a.y, a.z) >= 0, this.node(b.x, b.y, b.z) >= 0];
    if (from && to) return super.find(a, b, keys, close);
    if (this.open(a, b)) return [{ ...b }];
    // How far every corner is from where it goes, over sidewalks.
    const { spots } = this.walks;
    const far = new Float32Array(spots.length).fill(Infinity), then = new Int32Array(spots.length).fill(-1);
    const list = this.doors(b, to);
    for (const i of list) far[i] = length(spots[i].x - b.x, spots[i].z - b.z);
    const open = [...list];
    while (open.length > 0) {
      let k = 0;
      for (let i = 1; i < open.length; i++) if (far[open[i]] < far[open[k]]) k = i;
      const [i] = open.splice(k, 1);
      for (const j of this.next[i]) {
        const d = far[i] + length(spots[i].x - spots[j].x, spots[i].z - spots[j].z);
        if (d >= far[j] - 1e-3) continue;
        if (far[j] === Infinity) open.push(j);
        far[j] = d;
        then[j] = i;
      }
    }
    let first = -1, least = Infinity;
    for (const i of this.doors(a, from)) {
      const d = far[i] + length(spots[i].x - a.x, spots[i].z - a.z);
      if (d < least) [least, first] = [d, i];
    }
    if (first < 0) return null;
    const out: Spot[] = from ? [...super.find(a, spots[first], keys, true) ?? []] : [];
    for (let i = first; i >= 0; i = then[i]) out.push({ ...spots[i] });
    const last = out.at(-1)!;
    if (to) out.push(...super.find(last, b, keys, close) ?? []);
    else if (close || this.open(last, b)) out.push({ ...b });
    // Whoever stands between two corners doesn't go back to the first.
    if (!from) while (out.length > 1 && this.open(a, out[1])) out.shift();
    return out;
  }

  /** The corners one can walk to straight from a place. From the middle, those at its rim. */
  private doors(at: Spot, inside: boolean): number[] {
    const { spots } = this.walks;
    const near: [number, number][] = [];
    spots.forEach((s, i) => {
      const d = length(s.x - at.x, s.z - at.z);
      if (inside ? this.node(s.x, s.y, s.z) >= 0 : d < NEAR) near.push([d, i]);
    });
    near.sort((p, q) => p[0] - q[0]);
    if (inside) return near.map(([, i]) => i);
    const seen = near.slice(0, 12).filter(([, i]) => this.open(at, spots[i])).map(([, i]) => i);
    return seen.length > 0 ? seen : near.slice(0, 1).map(([, i]) => i);
  }

  /** Whether one can walk straight over flat ground. */
  open(a: Spot, b: Spot): boolean {
    const d = length(b.x - a.x, b.z - a.z);
    if (d > NEAR || Math.abs(a.y - b.y) > 0.4) return false;
    const n = Math.ceil(d / 0.5);
    for (let i = 1; i <= n; i++) if (!this.ground.fits(a.x + ((b.x - a.x) * i) / n, a.y + 0.33, a.z + ((b.z - a.z) * i) / n, 0.26, 1.3, false)) return false;
    return true;
  }

  /** Any place where somebody could stand, not far from another. */
  override some(dice: Rng, at: Spot, far: number): Spot {
    if (this.node(at.x, at.y, at.z) >= 0) return super.some(dice, at, far);
    const turn = dice.range(0, Math.PI * 2), d = far * Math.sqrt(dice.next());
    const [x, z] = [at.x + cos(turn) * d, at.z + sin(turn) * d];
    const y = this.ground.floor(x, at.y + 0.5, z, 0.2);
    return y > at.y - 1 && this.ground.fits(x, y + 0.05, z, 0.3, 1.6, false) ? { x, y, z } : { x: at.x, y: at.y, z: at.z };
  }

  override flood(a: Spot, far: number): void {
    this.heard = { x: a.x, y: a.y, z: a.z, far };
    super.flood(a, far);
  }

  override heardAt(b: Spot): number {
    const h = this.heard;
    if (!h || (this.node(b.x, b.y, b.z) >= 0 && this.node(h.x, h.y, h.z, 8) >= 0)) return super.heardAt(b);
    // Between houses a sound goes around a corner or two.
    const d = length3(b.x - h.x, b.y - h.y, b.z - h.z) * (this.ground.clear(h.x, h.y + 1.4, h.z, b.x, b.y + 1.4, b.z) ? 1 : 1.5);
    return d < h.far ? d : Infinity;
  }
}
