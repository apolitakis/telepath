import { Group, type BufferGeometry, type Frustum, type Mesh, type ShaderMaterial, type Vector3, type WebGLRenderer } from 'three';
import type { Area } from '../content/area.ts';
import { landAt, rectOf, tile, TILE, tileAt, TILES } from '../content/city/index.ts';
import { OUTER, shopsIn, signsIn, type Mile } from '../content/mile/index.ts';
import type { City, Tower } from '../lab/art/grow/city.ts';
import { mileGround } from './block.ts';
import type { Ground } from './craters.ts';
import type { FarCity } from './far-city.ts';
import type { CityLight } from './mile-light.ts';
import type { MileStreets } from './mile-streets.ts';
import { spills } from './lots.ts';
import type { Shore } from './shore.ts';
import { signageIn } from './signage.ts';
import type { Traffic } from './traffic.ts';

/** How far off a tile is built for real, by the setting for small things, in meters from its edge. It goes when you are this much farther. */
const NEAR = [260, 420, 800], LATE = 180;
/** Milliseconds that one frame may spend on tiles. */
const SPARE = 5;
/** Right after a jump to another place, tiles this close are built before you see it. */
const AT_ONCE = 120;
/** So many far tiles are put into the picture of the light together. */
const BATCH = 20;

interface Near { i: number; j: number; ground: Ground[]; undo: (() => void)[] }

/**
 * The city comes and goes with you. Around you its tiles stand as they are, built a few milliseconds every frame, the nearest first. Everything
 * else is there as plain boxes, which fill in from near to far right after the start.
 */
export class CityStream {
  readonly group = new Group();
  private readonly renderer: WebGLRenderer;
  private readonly area: Area;
  private readonly parts: { city: City; streets: MileStreets; traffic: Traffic; light: CityLight; far: FarCity; shore: Shore };
  private readonly near = new Map<number, Near>();
  private readonly signs = new Set<(seconds: number) => void>();
  private readonly own: Ground;
  private readonly middle = { x: 1e9, z: 1e9 };
  private level = -1;
  /** Tiles that only the far view wants, nearest last. */
  private later: [i: number, j: number][] = [];
  private batch: Mile[] = [];
  private job: { near: Near; steps: Generator<void, void> } | null = null;
  private wanted: [i: number, j: number][] = [];

  constructor(renderer: WebGLRenderer, area: Area, parts: CityStream['parts'], ground: Mesh) {
    [this.renderer, this.area, this.parts] = [renderer, area, parts];
    this.own = ground.userData.ground as Ground;
    this.group.add(parts.far.group, parts.shore.group);
    for (let j = 0; j < TILES; j++) for (let i = 0; i < TILES; i++) if (!['sea', 'mile'].includes(landAt(i, j))) this.later.push([i, j]);
  }

  /** See `Props`. */
  lighten(on: boolean): void { this.parts.streets.lighten(on); }

  /** The streets around a place, for whatever breaks them. */
  readonly ground = (x: number, z: number): readonly Ground[] => {
    const out: Ground[] = Math.max(Math.abs(x), Math.abs(z)) < TILE * 2 + 10 ? [this.own] : [];
    for (const [dx, dz] of [[-8, -8], [8, -8], [-8, 8], [8, 8]]) {
      const [i, j] = tileAt(x + dx, z + dz);
      for (const g of this.near.get(j * TILES + i)?.ground ?? []) if (!out.includes(g)) out.push(g);
    }
    return out;
  };

  /** Call it once a frame. */
  update(eye: Vector3, seen: Frustum, wet: number, level: number, seconds: number, time: number): void {
    this.tend(eye, level);
    for (const step of this.signs) step(seconds);
    this.parts.light.update(eye);
    this.parts.far.update(eye, seconds);
    this.parts.shore.update(eye, level, seconds);
    this.parts.streets.update(eye, seen, wet, level, seconds, time);
  }

  /** Every tile is there, at least as boxes. */
  get full(): boolean {
    return !this.later.length;
  }
  readonly around: FarCity['around'] = (x, z, reach) => [
    ...this.parts.far.around(x, z, reach),
    ...OUTER.filter(({ at }) => Math.max(Math.abs(at[0] - x), Math.abs(at[1] - z)) < reach).flatMap(({ at, hulls }) => hulls.map(([x0, z0, x1, z1, y1, y0 = 0]) => ({ x0: at[0] + x0, z0: at[1] + z0, x1: at[0] + x1, z1: at[1] + z1, y0, y1 }))),
  ];

  /** Builds everything that is wanted right now, near and far. For pictures, and behind a loading bar. */
  finish(eye: Vector3, level: number): void {
    this.tend(eye, level, 1e6);
    this.parts.shore.update(eye, level, 0, true);
  }

  /** Builds on what stands around a place for some milliseconds, for a journey there behind a loading bar. Says how many tiles are left. */
  arrive(eye: Vector3, level: number, spare: number): number {
    this.tend(eye, level, spare, false);
    return this.wanted.length + (this.job ? 1 : 0);
  }

  private tend(eye: Vector3, level: number, spare = SPARE, whole = true): void {
    const away = (i: number, j: number): number => {
      const [x0, z0, x1, z1] = rectOf(i, j);
      return Math.hypot(Math.max(x0 - eye.x, 0, eye.x - x1), Math.max(z0 - eye.z, 0, eye.z - z1));
    };
    const moved = Math.hypot(eye.x - this.middle.x, eye.z - this.middle.z), jumped = whole && moved > 150;
    if (moved > 25 || level !== this.level) {
      [this.middle.x, this.middle.z, this.level] = [eye.x, eye.z, level];
      for (const [key, n] of this.near) if (away(n.i, n.j) > NEAR[level] + LATE) this.leave(key, n);
      this.wanted = [];
      const [ci, cj] = tileAt(eye.x, eye.z), reach = Math.ceil(NEAR[level] / TILE) + 1;
      for (let j = Math.max(0, cj - reach); j <= Math.min(TILES - 1, cj + reach); j++) for (let i = Math.max(0, ci - reach); i <= Math.min(TILES - 1, ci + reach); i++) {
        if (!['sea', 'mile'].includes(landAt(i, j)) && !this.near.has(j * TILES + i) && away(i, j) < NEAR[level]) this.wanted.push([i, j]);
      }
      this.wanted.sort(([a, b], [c, d]) => away(c, d) - away(a, b));
      this.later.sort(([a, b], [c, d]) => away(c, d) - away(a, b));
    }
    const until = performance.now() + spare;
    // What was begun where you came from must not hold up what stands right here.
    const here = (): boolean => jumped && [this.job && ([this.job.near.i, this.job.near.j] as const), this.wanted.at(-1)].some((t) => t && away(t[0], t[1]) < AT_ONCE);
    for (;;) {
      if (!this.job) {
        const next = this.wanted.pop();
        if (next) this.job = this.come(...next);
      }
      const { job } = this;
      // Nothing left to build here, so the rest of the city gets its boxes.
      if (!job) {
        if (!whole) return;
        if (performance.now() > until || !this.widen()) return;
        continue;
      }
      if (performance.now() > until && !here()) return;
      if (job.steps.next().done) this.job = null;
    }
  }

  /** The next tile for the far view. False when all are there. */
  private widen(): boolean {
    const { far, light } = this.parts;
    const next = this.later.pop();
    if (next) {
      const t = tile(...next)!;
      far.add(...next, t.id, t.plan);
      if (this.near.has(next[1] * TILES + next[0])) far.show(...next, false);
      this.batch.push(t.plan);
    }
    if (this.batch.length >= BATCH || (!next && this.batch.length)) {
      light.widen(this.batch);
      this.parts.shore.lanterns(this.batch, !this.later.length);
      this.batch = [];
    }
    return next !== undefined;
  }

  private come(i: number, j: number): { near: Near; steps: Generator<void, void> } {
    const near: Near = { i, j, ground: [], undo: [] };
    this.near.set(j * TILES + i, near);
    return { near, steps: this.build(near) };
  }

  /** Builds one tile in small steps. Everything of it appears in the same frame. */
  private *build(near: Near): Generator<void, void> {
    const { city, streets, light, far } = this.parts;
    const { i, j, undo } = near;
    const { plan } = tile(i, j)!;
    yield;
    yield* shopsIn(plan);
    const signs = yield* signsIn(plan);
    yield;
    const many = yield* signageIn(this.renderer, signs);
    yield;
    // Each side of a river has streets of its own, and so a ground of its own.
    const ground: Mesh<BufferGeometry, ShaderMaterial>[] = [];
    for (const part of plan.parts ?? [plan]) {
      ground.push(mileGround(part, this.area));
      yield;
    }
    const towers = plan.houses.flatMap((h): Tower[] => (h.tower ? [{ x: h.tower.x, z: h.tower.z, wide: h.tower.w, deep: h.tower.d, high: h.tower.h, seed: h.tower.seed, y: h.tower.y, plan: h.tower.plan, detail: 1 }] : []));
    const walls = yield* city.add(towers, plan.houses);
    undo.push(walls);
    undo.push(yield* streets.add(plan), this.parts.traffic.add(plan.landed));
    this.group.add(...ground, many.object);
    this.signs.add(many.update);
    undo.push(light.add(plan, [...many.lamps, ...spills(tile(i, j)!.at)]), () => {
      this.group.remove(...ground, many.object);
      for (const g of ground) {
        g.geometry.dispose();
        g.material.dispose();
      }
      this.signs.delete(many.update);
      many.dispose();
    });
    near.ground = ground.map((g) => g.userData.ground as Ground);
    far.show(i, j, false);
  }

  private leave(key: number, n: Near): void {
    if (this.job?.near === n) {
      // Half built: finish it first, since its parts only know how to go as a whole.
      while (!this.job.steps.next().done);
      this.job = null;
    }
    for (const gone of n.undo) gone();
    this.near.delete(key);
    this.parts.far.show(n.i, n.j, true);
  }

}
