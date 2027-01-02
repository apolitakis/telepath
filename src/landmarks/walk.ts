import { Vector3 } from 'three';
import type { Landmark } from './catalog.ts';
import type { About } from './file.ts';
import type { List } from './pack.ts';

/** Every triangle of a landmark that can be stood on or bumped into, in a grid of cubes. */
const CELL = 1.6, EDGE = 64;
/** Parts that give way. */
const SOFT = /grass|tuft|leaf|wash|lantern|car|bush|flood|spot|tube/;

export class Ground {
  private readonly tri: Float32Array;
  private readonly start: Uint32Array;
  private readonly ids: Uint32Array;
  private readonly n: readonly [number, number, number];
  private readonly home: readonly [number, number];
  private readonly half: readonly [number, number];
  private readonly high: number;

  constructor(about: About, lists: Record<string, List>, of: Landmark) {
    [this.home, this.half, this.high] = [of.at, of.half, of.high];
    const out: number[] = [];
    about.sections.forEach((_, i) => {
      const p = lists[`section${i} p`], ix = lists[`section${i} i`];
      if (!ix?.length) return;
      for (let k = 0; k < ix.length; k++) { const v = ix[k] * 3; out.push(p[v] / 2048, p[v + 1] / 2048, p[v + 2] / 2048); }
    });
    for (const name of ['panes']) { const p = lists[`${name} p`], ix = lists[`${name} i`]; if (ix) for (let k = 0; k < ix.length; k++) { const v = ix[k] * 3; out.push(p[v] / 2048, p[v + 1] / 2048, p[v + 2] / 2048); } }
    const wp = lists['windows position'], wi = lists['windows index'];
    if (wi) for (let k = 0; k < wi.length; k++) out.push(wp[wi[k] * 3], wp[wi[k] * 3 + 1], wp[wi[k] * 3 + 2]);
    // Copies are boxes as wide as they are between knee and head, or all of them where they are low enough to step on.
    const where = lists.where;
    let from = 0;
    about.parts.forEach(({ name, many }, i) => {
      const p = lists[`part${i} p`];
      const whole = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], body = [...whole];
      for (let v = 0; v < p.length; v += 3) { const y = p[v + 1] / 2048; for (const b of y > 0.25 && y < 1.7 ? [whole, body] : [whole]) for (let a = 0; a < 3; a++) { b[a] = Math.min(b[a], p[v + a] / 2048); b[a + 3] = Math.max(b[a + 3], p[v + a] / 2048); } }
      const box = whole[4] < 0.3 ? whole : body[0] < 1e8 ? [body[0], whole[1], body[2], body[3], whole[4] < 2.2 ? whole[4] : 2.2, body[5]] : null;
      if (box && !SOFT.test(name)) for (let k = from; k < from + many; k++) {
        const at = (x: number, y: number, z: number): number[] => [0, 1, 2].map((r) => where[k * 12 + r] * x + where[k * 12 + 3 + r] * y + where[k * 12 + 6 + r] * z + where[k * 12 + 9 + r]);
        const [x0, y0, z0, x1, y1, z1] = box;
        const c = [at(x0, y0, z0), at(x1, y0, z0), at(x1, y0, z1), at(x0, y0, z1), at(x0, y1, z0), at(x1, y1, z0), at(x1, y1, z1), at(x0, y1, z1)];
        for (const [a, b, d, e] of [[4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]) out.push(...c[a], ...c[b], ...c[d], ...c[a], ...c[d], ...c[e]);
      }
      from += many;
    });
    this.tri = new Float32Array(out);
    const n = (this.n = [Math.ceil((EDGE * 2) / CELL), Math.ceil((of.high + 12) / CELL), Math.ceil((EDGE * 2) / CELL)]);
    const count = new Uint32Array(n[0] * n[1] * n[2] + 1);
    const each = (t: number, f: (cell: number) => void): void => {
      const r = [0, 1, 2].map((a) => { const o = a === 1 ? 4 : EDGE, v = [0, 3, 6].map((k) => this.tri[t * 9 + k + a]); return [Math.max(0, Math.floor((Math.min(...v) + o) / CELL)), Math.min(n[a] - 1, Math.floor((Math.max(...v) + o) / CELL))]; });
      for (let x = r[0][0]; x <= r[0][1]; x++) for (let y = r[1][0]; y <= r[1][1]; y++) for (let z = r[2][0]; z <= r[2][1]; z++) f(x + n[0] * (y + n[1] * z));
    };
    const many = this.tri.length / 9;
    for (let t = 0; t < many; t++) each(t, (c) => count[c + 1]++);
    for (let i = 1; i < count.length; i++) count[i] += count[i - 1];
    this.start = count;
    this.ids = new Uint32Array(count[count.length - 1]);
    const next = count.slice();
    for (let t = 0; t < many; t++) each(t, (c) => { this.ids[next[c]++] = t; });
  }

  private readonly seen = new Set<number>();
  private near(p: Vector3, low: number, high: number, wide: number): Set<number> {
    const { seen, n, start, ids } = this;
    seen.clear();
    const r = [[p.x - wide + EDGE, p.x + wide + EDGE], [low + 4, high + 4], [p.z - wide + EDGE, p.z + wide + EDGE]].map(([a, b], i) => [Math.max(0, Math.floor(a / CELL)), Math.min(n[i] - 1, Math.floor(b / CELL))]);
    for (let x = r[0][0]; x <= r[0][1]; x++) for (let y = r[1][0]; y <= r[1][1]; y++) for (let z = r[2][0]; z <= r[2][1]; z++) { const c = x + n[0] * (y + n[1] * z); for (let i = start[c]; i < start[c + 1]; i++) seen.add(ids[i]); }
    return seen;
  }

  /** The highest floor under a place, between `low` and `high`. The street is always there. */
  floor(x: number, z: number, low: number, high: number): number {
    const p = new Vector3(x - this.home[0], 0, z - this.home[1]), { tri } = this;
    let best = low <= 0 ? 0 : -1e9;
    for (const t of this.near(p, low, high, 0.01)) {
      const o = t * 9, [ax, ay, az, bx, by, bz, cx, cy, cz] = [tri[o], tri[o + 1], tri[o + 2], tri[o + 3], tri[o + 4], tri[o + 5], tri[o + 6], tri[o + 7], tri[o + 8]];
      const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (Math.abs(d) < 1e-7) continue;
      const u = ((bz - cz) * (p.x - cx) + (cx - bx) * (p.z - cz)) / d, v = ((cz - az) * (p.x - cx) + (ax - cx) * (p.z - cz)) / d;
      if (u < -0.001 || v < -0.001 || u + v > 1.001) continue;
      const y = u * ay + v * by + (1 - u - v) * cy;
      if (y > best && y >= low && y <= high) best = y;
    }
    return best;
  }

  /** Pushes somebody whose feet are at p out of whatever they stand in. */
  free(p: Vector3, r = 0.27): void {
    const { tri, home, half } = this;
    const q = new Vector3(p.x - home[0], p.y, p.z - home[1]);
    if (q.y < 4) { q.x = Math.max(-half[0] - 9, Math.min(half[0] + 9, q.x)); q.z = Math.max(-half[1] - 9, Math.min(half[1] + 9, q.z)); }
    for (let round = 0; round < 3; round++) {
      let hit = false;
      for (const t of this.near(q, q.y + 0.5, q.y + 1.85, r)) {
        const o = t * 9;
        a.set(tri[o], tri[o + 1], tri[o + 2]); b.set(tri[o + 3], tri[o + 4], tri[o + 5]); c.set(tri[o + 6], tri[o + 7], tri[o + 8]);
        for (const h of [0.8, 1.2, 1.58]) {
          at.set(q.x, q.y + h, q.z);
          closest(at, a, b, c, on);
          const far = at.distanceTo(on);
          if (!(far < r && far > 1e-6)) continue; // A triangle without a size has no nearest point.
          at.sub(on);
          at.y = 0;
          const l = at.length();
          if (l < 1e-5) continue;
          q.addScaledVector(at, (r - far) / l);
          hit = true;
        }
      }
      if (!hit) break;
    }
    p.set(q.x + home[0], p.y, q.z + home[1]);
  }
  get top(): number { return this.high; }
}

const [a, b, c, at, on] = Array.from({ length: 5 }, () => new Vector3());
const [ab, ac, ap, bp, cp] = Array.from({ length: 5 }, () => new Vector3());
/** The place on a triangle that is closest to p. */
function closest(p: Vector3, a: Vector3, b: Vector3, c: Vector3, to: Vector3): void {
  ab.subVectors(b, a); ac.subVectors(c, a); ap.subVectors(p, a);
  const [d1, d2] = [ab.dot(ap), ac.dot(ap)];
  if (d1 <= 0 && d2 <= 0) { to.copy(a); return; }
  bp.subVectors(p, b);
  const [d3, d4] = [ab.dot(bp), ac.dot(bp)];
  if (d3 >= 0 && d4 <= d3) { to.copy(b); return; }
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) { to.copy(a).addScaledVector(ab, d1 / (d1 - d3)); return; }
  cp.subVectors(p, c);
  const [d5, d6] = [ab.dot(cp), ac.dot(cp)];
  if (d6 >= 0 && d5 <= d6) { to.copy(c); return; }
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) { to.copy(a).addScaledVector(ac, d2 / (d2 - d6)); return; }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { to.copy(b).addScaledVector(ac.sub(ab), (d4 - d3) / (d4 - d3 + (d5 - d6))); return; }
  const k = 1 / (va + vb + vc);
  to.copy(a).addScaledVector(ab, vb * k).addScaledVector(ac, vc * k);
}

const TALL = 1.68;
/** Somebody on foot: runs, jumps, climbs stairs and falls off things. */
export class Walker {
  readonly feet = new Vector3();
  private fall = 0;
  private stands = false;
  private eye = 0;
  /** Stands up at a place, or at the nearest floor to it, since some pictures are taken from over an edge. Says whether there is one. */
  place(eye: Vector3, ground: Ground): boolean {
    this.fall = 0;
    for (let r = 0; r <= 9; r += 0.5) for (let k = 0; k < (r ? 12 : 1); k++) {
      this.feet.set(eye.x + Math.cos(k * 0.5236) * r, 0, eye.z + Math.sin(k * 0.5236) * r);
      const y = ground.floor(this.feet.x, this.feet.z, eye.y - 3.2, eye.y - 1.1);
      if (y < -1e8) continue;
      this.feet.y = y;
      ground.free(this.feet);
      // Out of a rail may be out over the edge.
      if (Math.abs(ground.floor(this.feet.x, this.feet.z, y - 0.4, y + 0.4) - y) > 0.4) continue;
      this.eye = eye.y - y;
      return true;
    }
    this.feet.set(eye.x, eye.y - TALL, eye.z);
    this.eye = TALL;
    return false;
  }
  /** `x` and `z` are meters per second over the ground. */
  step(seconds: number, x: number, z: number, jump: boolean, ground: Ground, eye: Vector3): void {
    const { feet } = this;
    if (jump && this.stands) { this.fall = -5.2; this.stands = false; }
    this.fall = Math.min(48, this.fall + 15 * seconds);
    const many = Math.max(1, Math.ceil((Math.hypot(x, z) * seconds) / 0.14));
    for (let i = 0; i < many; i++) { feet.x += (x * seconds) / many; feet.z += (z * seconds) / many; ground.free(feet); }
    const down = this.stands && this.fall > 0 ? 0.5 : Math.max(0, this.fall * seconds);
    let y = -1e9;
    for (const [dx, dz] of [[0, 0], [0.14, 0], [-0.14, 0], [0, 0.14], [0, -0.14]]) y = Math.max(y, ground.floor(feet.x + dx, feet.z + dz, feet.y - down - 0.02, feet.y + (this.stands ? 0.5 : 0.35)));
    if (y > -1e8 && this.fall >= 0) { const was = feet.y; feet.y = y; this.stands = true; this.fall = 0; this.eye += was - y; }
    else { feet.y -= this.fall * seconds; this.stands = false; }
    // The eye follows steps softly.
    this.eye += (TALL - this.eye) * (1 - Math.exp(-seconds * 12));
    eye.set(feet.x, feet.y + this.eye, feet.z);
  }
}
