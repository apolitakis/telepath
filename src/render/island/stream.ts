import { Color, Group, Matrix4, Quaternion, Vector3, type Frustum, type Mesh, type ShaderMaterial, type WebGLRenderer } from 'three';
import type { Area } from '../../content/area.ts';
import { warmCars } from '../../content/island/cars.ts';
import { warmDriving } from '../../content/island/drive.ts';
import { hasTile, islandTile, islandTilesAll, LONG, TILE, tileOf, WIDE, X0, Z0, type IslandTile } from '../../content/island/index.ts';
import { marksOf } from '../../content/island/marks.ts';
import { signsOf } from '../../content/island/signs.ts';
import { warmWalks } from '../../content/island/walks.ts';
import type { Lamp } from '../../content/mile/index.ts';
import type { City } from '../../lab/art/grow/city.ts';
import { piecePaint } from '../block.ts';
import type { Ground } from '../craters.ts';
import { bulbs } from '../mile-streets.ts';
import type { CityLight, Lit, Patch } from '../mile-light.ts';
import { Scatter } from '../things.ts';
import { IslandBridges } from './bridges.ts';
import { IslandCars } from './cars.ts';
import { FarIsland } from './far.ts';
import { Grass } from './grass.ts';
import { groundMesh, marksMesh } from './ground.ts';
import { otherOf } from './house.ts';
import { shopMeshes } from './lettering.ts';
import { LANDMARKS } from './landmarks/index.ts';
import { shoreGroup } from './shores.ts';
import { signsMesh } from './signs.ts';
import { timesSquare } from './timessquare.ts';
import { Trees } from './trees.ts';

/** How far off a tile is built for real, by the setting for small things, in meters from its edge. It goes when you are this much farther. */
const NEAR = [220, 360, 700], LATE = 180;
/** Milliseconds that one frame may spend on tiles. */
const SPARE = 5;
/** Right after a jump to another place, tiles this close are built before you see it. */
const AT_ONCE = 120;
/** So many far tiles are put into the picture of the light together. */
const BATCH = 20;
/** How far off one sees trees, lamps and hydrants, and how small they may get. */
const SMALL = [220, 380, 1100], LEAST = [0.006, 0.0025, 0.0012];
/** How far around you the fine picture of the light has to be whole. */
const LIGHT = 1030;
/** Heaps of things cover this many meters. */
const CELL = 50;

/** What shines out of a shop, by how late it's open and what it sells. */
const WARM = [0xffd9a0, 0xe6f2ff, 0xffc489, 0xfff3da, 0xffe2b4, 0xd6ffe9];
const DARK = new Set(['vacant', 'school', 'church', 'office', 'garage', 'bank', 'lawyer', 'clinic']);

interface Near { i: number; j: number; undo: (() => void)[] }

/** What a tile's shops, lobbies and lamps give to the picture of the light. */
function litBy(t: IslandTile): Lit {
  const shops: Patch[] = [];
  for (const h of t.houses) for (const { x0, z0, x1, z1, shops: list } of h.fronts) {
    const l = Math.hypot(x1 - x0, z1 - z0) || 1, [ux, uz] = [(x1 - x0) / l, (z1 - z0) / l];
    list.forEach((s, k) => {
      const seed = (h.id + k * 7) % 997, bright = (DARK.has(s.trade) ? 0.12 : s.open ? 0.9 : 0.25) * (0.5 + (seed % 10) / 10);
      const [a, b] = [Math.max(0, s.along), Math.min(l, s.along + s.wide)];
      shops.push({ line: [x0 + ux * a, z0 + uz * a, x0 + ux * b, z0 + uz * b], color: new Color(WARM[seed % WARM.length]).multiplyScalar(bright), high: 2.6, reach: 11, kind: 1, way: [uz, -ux] });
    });
  }
  return { lamps: t.lamps, houses: [], props: t.props, shops };
}

/** The island comes and goes with you, as the city does in city-stream.ts: tiles around you as they are, and the rest as plain walls with lit windows. */
export class IslandStream {
  readonly group = new Group();
  private readonly city: City;
  private readonly light: CityLight;
  private readonly far: FarIsland;
  private readonly trees: Trees;
  private readonly grass: Grass;
  private readonly scatter = new Scatter();
  private readonly cars = new IslandCars();
  private readonly bridges: IslandBridges;
  private readonly paint: ShaderMaterial;
  private readonly marks: ShaderMaterial;
  private readonly near = new Map<number, Near>();
  private readonly middle = { x: 1e9, z: 1e9 };
  private level = -1;
  private later: [i: number, j: number][];
  private batch: Lit[] = [];
  /** The tiles whose light is in the fine picture around you, which reaches farther than what is built. */
  private readonly lit = new Map<number, () => void>();
  private dark: [i: number, j: number][] = [];
  private job: { near: Near; steps: Generator<void, void> } | null = null;
  private wanted: [i: number, j: number][] = [];

  constructor(renderer: WebGLRenderer, area: Area, city: City, light: CityLight) {
    [this.city, this.light] = [city, light];
    this.far = new FarIsland(renderer);
    this.trees = new Trees(renderer);
    this.grass = new Grass(renderer);
    this.paint = piecePaint(area);
    this.marks = piecePaint(area);
    Object.assign(this.marks, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    this.group.add(this.far.group, this.trees.group, this.grass.group, this.scatter.group, this.cars.group, shoreGroup(renderer));
    this.later = islandTilesAll();
    this.bridges = new IslandBridges(city.stuff);
    this.group.add(this.bridges.group);
    const square = timesSquare();
    this.group.add(square.mesh);
    this.light.add({ lamps: [], houses: [], props: [], shops: square.lit }, []);
  }

  /** Leaves out what is small and far off while the street's mirror is drawn. */
  lighten(on: boolean): void { this.scatter.lighten(on); }

  /** Nothing breaks the ground here yet. */
  readonly ground = (): readonly Ground[] => [];

  /** Call it once a frame. */
  update(eye: Vector3, seen: Frustum, wet: number, level: number, seconds: number, now = 0): void {
    // The cars go by the rules' own clock, two ticks ahead of what the view hands on for trains.
    this.cars.update(eye, seen, wet, now + 2 / 60);
    this.tend(eye, level);
    this.bridges.update(eye);
    this.light.update(eye);
    this.far.update(eye, seconds);
    this.trees.update(eye, seen, level);
    this.grass.update(eye, level);
    this.scatter.update(eye, seen, wet, LEAST[level], SMALL[level]);
  }

  /** Every tile is there, at least as walls. */
  get full(): boolean {
    return !this.later.length;
  }
  readonly around: FarIsland['around'] = (x, z, reach) => this.far.around(x, z, reach);

  /** Builds everything that is wanted right now, near and far. For pictures, and behind a loading bar. */
  finish(eye: Vector3, level: number): void {
    this.tend(eye, level, 1e6);
    this.bridges.update(eye, 1e6);
    this.city.rush();
  }

  /** Builds on what stands around a place for some milliseconds, for a journey there behind a loading bar. Says how many tiles are left. */
  arrive(eye: Vector3, level: number, spare: number): number {
    this.tend(eye, level, spare, false);
    return this.wanted.length + (this.job ? 1 : 0);
  }

  private tend(eye: Vector3, level: number, spare = SPARE, whole = true): void {
    const away = (i: number, j: number): number => {
      const [x0, z0] = [X0 + i * TILE, Z0 + j * TILE];
      return Math.hypot(Math.max(x0 - eye.x, 0, eye.x - x0 - TILE), Math.max(z0 - eye.z, 0, eye.z - z0 - TILE));
    };
    const moved = Math.hypot(eye.x - this.middle.x, eye.z - this.middle.z), jumped = whole && moved > 150;
    if (moved > 25 || level !== this.level) {
      [this.middle.x, this.middle.z, this.level] = [eye.x, eye.z, level];
      for (const [key, n] of this.near) if (away(n.i, n.j) > NEAR[level] + LATE) this.leave(key, n);
      this.wanted = [];
      const [ci, cj] = tileOf(eye.x, eye.z), reach = Math.ceil(NEAR[level] / TILE) + 1;
      for (let j = Math.max(0, cj - reach); j <= Math.min(LONG - 1, cj + reach); j++) for (let i = Math.max(0, ci - reach); i <= Math.min(WIDE - 1, ci + reach); i++) {
        if (hasTile(i, j) && !this.near.has(j * WIDE + i) && away(i, j) < NEAR[level]) this.wanted.push([i, j]);
      }
      this.wanted.sort(([a, b], [c, d]) => away(c, d) - away(a, b));
      // The square that the fine picture shows, and what you can still go before it moves.
      const [a, b] = tileOf(eye.x - LIGHT, eye.z - LIGHT), [c, d] = tileOf(eye.x + LIGHT, eye.z + LIGHT);
      const inside = (key: number): boolean => key % WIDE >= a && key % WIDE <= c && key >= b * WIDE && key < (d + 1) * WIDE;
      for (const [key, gone] of this.lit) if (!inside(key)) { gone(); this.lit.delete(key); }
      this.dark = [];
      for (let j = b; j <= d; j++) for (let i = a; i <= c; i++) if (hasTile(i, j) && !this.lit.has(j * WIDE + i)) this.dark.push([i, j]);
      this.dark.sort(([m, n], [o, p]) => away(o, p) - away(m, n));
      this.later.sort(([a, b], [c, d]) => away(c, d) - away(a, b));
    }
    const until = performance.now() + spare;
    // What was begun where you came from must not hold up what stands right here.
    const here = (): boolean => jumped && [this.job && ([this.job.near.i, this.job.near.j] as const), this.wanted.at(-1)].some((t) => t && away(t[0], t[1]) < AT_ONCE);
    for (;;) {
      if (!this.job) {
        const next = this.wanted.pop();
        if (next) {
          const near: Near = { i: next[0], j: next[1], undo: [] };
          this.near.set(next[1] * WIDE + next[0], near);
          this.job = { near, steps: this.build(near) };
        }
      }
      const { job } = this;
      // Nothing left to build here, so the rest of the island gets its walls.
      if (!job) {
        if (!whole || performance.now() > until) return;
        const dim = this.dark.pop();
        if (dim) this.lit.set(dim[1] * WIDE + dim[0], this.light.add(litBy(islandTile(...dim)!), []));
        else if (!this.widen()) return;
        continue;
      }
      if (performance.now() > until && !here()) return;
      if (job.steps.next().done) this.job = null;
    }
  }

  /** The next tile for the far view. False when all are there. */
  private widen(): boolean {
    const next = this.later.pop();
    if (next) {
      const t = islandTile(...next)!;
      this.far.add(t);
      this.trees.add(t);
      if (this.near.has(next[1] * WIDE + next[0])) this.show(...next, false);
      this.batch.push(litBy(t));
    }
    if (this.batch.length >= BATCH || (!next && this.batch.length)) {
      this.light.widen(this.batch);
      // Whole avenues show as strings of light from the air.
      const lamps: Lamp[] = this.batch.flatMap((b) => b.lamps);
      if (lamps.length) this.group.add(bulbs(lamps));
      this.batch = [];
    }
    return next !== undefined;
  }

  /** Builds one tile in small steps. Everything of it appears in the same frame. */
  private *build({ i, j, undo }: Near): Generator<void, void> {
    const t = islandTile(i, j)!;
    yield;
    const meshes: Mesh[] = [groundMesh(t.pieces, this.paint)];
    yield;
    const shops = shopMeshes(t.houses.filter((h) => !LANDMARKS.has(h.id)));
    meshes.push(...shops);
    yield;
    meshes.push(marksMesh(marksOf(i, j), this.marks));
    yield;
    const signs = signsMesh(signsOf(t));
    if (signs) meshes.push(signs.mesh);
    yield;
    const cells = new Map<string, { file: string; turn: Matrix4 }[]>(), up = new Vector3(0, 1, 0);
    for (const p of t.props) {
      const key = `${Math.floor(p.at[0] / CELL)} ${Math.floor(p.at[2] / CELL)}`;
      const one = { file: p.file, turn: new Matrix4().compose(new Vector3(...p.at), new Quaternion().setFromAxisAngle(up, (p.turn * Math.PI) / 180), new Vector3(1, 1, 1).multiplyScalar(p.size ?? 1)) };
      const list = cells.get(key);
      if (list) list.push(one);
      else cells.set(key, [one]);
    }
    yield;
    const walls = yield* this.city.add([], [], t.houses.map(otherOf));
    const heaps = [...cells.values()].map((list) => this.scatter.add(list));
    yield;
    const cars = yield* this.cars.add(t);
    this.group.add(...meshes);
    undo.push(walls, cars, () => {
      signs?.gone();
      for (const h of heaps) this.scatter.remove(h);
      for (const m of meshes) {
        this.group.remove(m);
        m.geometry.dispose();
      }
    });
    this.show(i, j, false);
    // What the rules ask for once you are there: the cars at the curbs, how the others drive, and the sidewalks.
    yield;
    yield* warmCars(i, j);
    yield* warmDriving(i, j);
    yield* warmWalks(i, j);
  }

  /** Whether a tile shows from far off, or is built for real. */
  private show(i: number, j: number, far: boolean): void {
    this.far.show(i, j, far);
    this.trees.show(i, j, far);
  }

  private leave(key: number, n: Near): void {
    if (this.job?.near === n) {
      // Half built: finish it first, since its parts only know how to go as a whole.
      while (!this.job.steps.next().done);
      this.job = null;
    }
    for (const gone of n.undo) gone();
    this.near.delete(key);
    this.show(n.i, n.j, true);
  }
}
