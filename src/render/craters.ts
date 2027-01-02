import { streetPaint, type StreetPaint } from './markings.ts';
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, Group, IcosahedronGeometry, Mesh, PlaneGeometry, Quaternion, ShaderMaterial, TubeGeometry, Vector3, type WebGLRenderer, type WebGLRenderTarget } from 'three';
import { NOWHERE, type Area } from '../content/area.ts';
import { SPREAD, type Face } from '../content/faces.ts';
import type { Box } from '../content/shape.ts';
import type { Space } from '../sim/solid.ts';
import { PLAYER } from '../sim/mind.ts';
import type { World } from '../sim/world.ts';
import type { Casts } from './casts.ts';
import { craterPaint, FracturePress, newSpot, skinNumber, type Spot } from './crater-paint.ts';
import { fracture, type Fracture } from './fracture.ts';
import { GRAIN } from './grain.ts';
import { LIGHT_PARS, shared, sharedBlock } from './light.ts';
import { hard, Litter, Puffs } from './litter.ts';
import { INKS } from './ink.ts';
import { GRIT } from './lucid.ts';
import { clouds } from './smoke.ts';
import { mannerOf, type Sparks } from './sparks.ts';

/** The setting Environment Damage: how many broken places stay, how fine their picture is, steps into the ground, and how much flies about. */
const LEVELS = [
  { stay: 4, side: 512, steps: 16, much: 0.35 },
  { stay: 8, side: 1024, steps: 28, much: 0.7 },
  { stay: 14, side: 2048, steps: 44, much: 1 },
] as const;
/** As many pieces of ground, curb and wall one blow can break. */
const SHEETS = 10;
/** A curb belongs to its street. Anything higher or lower is another floor. */
const CURB = 0.35;
/** And a floor thinner than this breaks all the way through. */
const THIN = 1.2;

/** What a map's own walls and floors look like: every side of every box, with its skin and its place in the light. */
export interface Ground { faces: readonly Face[]; boxes: readonly Box[]; width: number; rows: number; /** The streets on it, out in the city. */ paint?: StreetPaint }

interface Crater { sheets: { mesh: Mesh<PlaneGeometry, ShaderMaterial>; spot: Spot }[]; picture: WebGLRenderTarget; age: number; wide: number; at: Vector3; runs: { x: number; z: number; far: number; sent: number }[] }

/** How far cracks run, from how fast you came down. A leap leaves a small web, and a fall from a roof opens the street. */
export const craterWidth = (how: number): number => Math.min(7.2, 1.15 + Math.max(0, how - 17) * 0.17);

const chance = (lo: number, hi: number): number => lo + Math.random() * (hi - lo);
/** You came down here, in the color of leaping. */
const LANDED = INKS.leap.main;
const DUST = new Color(0.3, 0.285, 0.26);
const AXES = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)];
const [a, b] = [new Vector3(), new Vector3()];

/** Ground that breaks under whoever comes down hard: cracks, plates, chunks that fly and stay, rods that stick out, and dust. */
export class Craters {
  /** The broken sheets. They don't show in water. */
  readonly group = new Group();
  /** Everything that flies and then lies there. */
  readonly loose = new Group();
  private readonly press: FracturePress;
  private readonly sheet = new PlaneGeometry(2, 2);
  private readonly stones: Litter[];
  private readonly rods: Litter[];
  private readonly puffs = new Puffs(140);
  private readonly all: Crater[] = [];
  private readonly drops: { at: Vector3; left: number; wide: number }[] = [];
  private readonly sparks: Sparks;
  private level: (typeof LEVELS)[number] = LEVELS[2];
  private area: Area | null = null;
  private ground: Ground | null = null;
  private mile: ((x: number, z: number) => readonly Ground[]) | null = null;

  constructor(renderer: WebGLRenderer, sparks: Sparks) {
    this.press = new FracturePress(renderer);
    this.sparks = sparks;
    const material = stone();
    // From fist to paving slab. Big ones are few.
    this.stones = [[1, 90, 0.5], [2, 90, 0.42], [3, 90, 0.36], [4, 60, 0.3]].map(([seed, most, flat]) => new Litter(stoneShape(seed, flat), material, most, 0.02, true));
    this.rods = [1, 2, 3].map((seed) => new Litter(rodShape(seed), hard(0x4a2a1c, 0.75, 0.55), 20, 0.01));
    for (const x of [...this.stones, ...this.rods, this.puffs]) this.loose.add(x.mesh);
  }

  use(level: number): void {
    this.level = LEVELS[level];
  }

  /** Another map, with other walls. `mile` knows the streets around a place out in the city. */
  enter(area: Area, ground: Ground, mile: ((x: number, z: number) => readonly Ground[]) | null): void {
    if (this.area !== area) this.reset();
    [this.area, this.ground, this.mile] = [area, ground, mile];
    // One of each kind waits unseen, so that the first blow finds its shader ready.
    if (this.group.children.some((m) => m.userData.area === area.id)) return;
    for (const far of mile ? [false, true] : [false]) {
      const idle = new Mesh(this.sheet, craterPaint(far ? streetsOf(area) : area, newSpot(), far ? NO_STREETS : null));
      idle.visible = false;
      idle.userData = { area: area.id, idle: true };
      this.group.add(idle);
    }
  }

  reset(): void {
    while (this.all.length) this.forget();
    for (const x of [...this.stones, ...this.rods, this.puffs]) x.clear();
    this.drops.length = 0;
  }

  private forget(): void {
    const c = this.all.shift()!;
    for (const { mesh } of c.sheets) {
      this.group.remove(mesh);
      mesh.material.dispose();
    }
    c.picture.dispose();
  }

  happen(w: World, casts: Casts, night: boolean): void {
    for (const e of w.happened) if (e.what === 'crater') this.hit(w.space, a.set(e.x, e.y, e.z).clone(), craterWidth(e.how), casts, night, e.who === PLAYER ? LANDED : INKS.orb.main);
  }

  /** Breaks whatever is around a place, `wide` meters to all sides. */
  hit(space: Space, at: Vector3, wide: number, casts: Casts, night: boolean, lead = LANDED): void {
    const { level } = this;
    const under = this.under(space, at);
    // Glass, cloth, leaves and metal have ways of their own to give in.
    if (!under || !this.breaks(under)) return;
    const pattern = fracture(wide, Math.random);
    const crater: Crater = { sheets: [], picture: this.press.press(pattern, wide, wide > 2.5 ? level.side : level.side / 2), age: 0, wide, at, runs: [] };
    if (night && this.area) for (const s of this.sheetsAround(space, at, wide, under)) this.lay(crater, s, pattern, this.all.length, lead);
    for (const [x0, z0, , , , , fine] of pattern.cracks) if (!fine && crater.runs.length < 44 && Math.random() < 0.06) crater.runs.push({ x: x0 * wide, z: z0 * wide, far: Math.hypot(x0, z0), sent: 0 });
    this.all.push(crater);
    while (this.all.length > level.stay) this.forget();
    this.throw(space, crater, pattern, under);

    // --- The air over it ---
    const hard = Math.min(1, wide / 6);
    this.sparks.ring(b.copy(at).setY(at.y + 0.05).clone(), 200 + 900 * hard, GRIT, mannerOf(GRIT), at.y, 4 + 7 * hard);
    this.sparks.ring(b.clone(), 60 + 260 * hard, lead === LANDED ? INKS.leap : INKS.orb, mannerOf(lead), at.y, 2 + 5 * hard);
    casts.shake = Math.max(casts.shake, 0.8 + 1.6 * hard);
    casts.light(b.copy(at).setY(at.y + 0.5).clone(), lead, 0.12 + 0.2 * hard, 2 + wide, 0.25);
    if (wide > 2) this.drops.push({ at: at.clone(), left: 2.2, wide });
  }

  /** Hidden boxes of a map hold a model of something else. Those of the towers only leave the drawing to the towers. */
  private breaks(box: Box): boolean {
    return !box.clear && !box.own && STONE.has(box.skin) && !(box.hidden && this.ground?.boxes.includes(box));
  }

  /** The box whose top you stand on. */
  private under(space: Space, at: Vector3): Box | null {
    return space.ray(at.x, at.y + 0.3, at.z, 0, -1, 0, 0.7, false)?.box ?? null;
  }

  /** Every sheet the cracks can reach: the floor and its curbs, walls that stand on it, and the side of a ledge. */
  private sheetsAround(space: Space, at: Vector3, wide: number, under: Box): Sheet[] {
    const out: Sheet[] = [];
    const c = [at.x, at.y, at.z];
    for (const [ground, light] of [[this.ground, 0] as const, ...(this.mile?.(at.x, at.z) ?? []).map((g) => [g, 1] as const)]) {
      if (ground) for (const f of ground.faces) {
        const box = ground.boxes[f.box];
        if (box.own || box.hidden || box.clear || !STONE.has(f.skin)) continue;
        const [ku, kv] = SPREAD[f.axis];
        const lo = [Math.max(f.u0, c[ku] - wide), Math.max(f.v0, c[kv] - wide)];
        const hi = [Math.min(f.u1, c[ku] + wide), Math.min(f.v1, c[kv] + wide)];
        if (hi[0] - lo[0] < 0.02 || hi[1] - lo[1] < 0.02) continue;
        const sheet: Sheet = { axis: f.axis, sign: f.sign, at: f.at, lo, hi, skin: skinNumber(f.skin), light, face: f, width: ground.width, rows: ground.rows, paint: ground.paint, far: 0 };
        if (f.axis === 1) {
          // Through a thin floor the cracks show on the ceiling under it as well.
          const beneath = f.sign < 0 && box === under && at.y - f.at < THIN;
          if (!beneath && (f.sign < 0 || Math.abs(f.at - at.y) > CURB)) continue;
          sheet.far = Math.hypot(Math.max(0, f.u0 - at.x, at.x - f.u1), Math.max(0, f.v0 - at.z, at.z - f.v1));
        } else {
          const gap = (f.at - c[f.axis]) * f.sign;
          // A wall looks at you and begins at the floor. A ledge looks away, and its top is the floor.
          const wall = gap < 0 && f.v0 < at.y + 0.1 && f.v1 > at.y + CURB;
          const ledge = gap >= 0 && Math.abs(f.v1 - at.y) < 0.02 && f.v0 < at.y - CURB;
          const beside = Math.max(0, f.u0 - c[ku], c[ku] - f.u1);
          sheet.far = Math.hypot(gap, beside);
          if ((!wall && !ledge) || sheet.far > wide * 0.85) continue;
          const reach = wide - Math.abs(gap);
          sheet.lo[1] = Math.max(f.v0, wall ? at.y : at.y - reach);
          sheet.hi[1] = Math.min(f.v1, wall ? at.y + reach : at.y);
          if (sheet.hi[1] - sheet.lo[1] < 0.02) continue;
          // Something may stand between.
          if (wall && !space.clear(at.x, at.y + 0.5, at.z, ...beforeWall(f, c))) continue;
        }
        if (sheet.far < wide) out.push(sheet);
      }
    }
    // A roof out in the city: the towers are drawn by others, and only their boxes are known.
    if (!out.some((s) => s.axis === 1 && Math.abs(s.at - at.y) < 0.02 && s.far === 0)) {
      for (const box of new Set([under, ...space.around(at.x - wide, at.z - wide, at.x + wide, at.z + wide)])) {
        if (Math.abs(box.y1 - at.y) > 0.02 || !this.breaks(box)) continue;
        out.push({ axis: 1, sign: 1, at: box.y1, lo: [Math.max(box.x0, at.x - wide), Math.max(box.z0, at.z - wide)], hi: [Math.min(box.x1, at.x + wide), Math.min(box.z1, at.z + wide)], skin: skinNumber('roof'), light: 2, face: null, width: 1, rows: 1, far: box === under ? 0 : 1 });
      }
    }
    return out.toSorted((p, q) => p.far - q.far).slice(0, SHEETS);
  }

  private lay(crater: Crater, s: Sheet, pattern: Fracture, order: number, lead: Color): void {
    const { at, wide } = crater;
    const spot = newSpot();
    const [ku, kv] = SPREAD[s.axis];
    spot.broken.value = crater.picture.texture;
    spot.facing.value.copy(AXES[s.axis]).multiplyScalar(s.sign);
    spot.along.value.copy(AXES[ku]);
    spot.across.value.copy(AXES[kv]);
    spot.edges.value.set(s.lo[0], s.lo[1], s.hi[0], s.hi[1]);
    // The blow as it lies in this sheet. On a wall it is as far under the floor as the wall is away.
    spot.blow.value.copy(at).setComponent(s.axis, s.at);
    if (s.axis !== 1) {
      const gap = s.at - at.getComponent(s.axis);
      const wall = gap * s.sign < 0;
      const way = Math.sign(gap) * (wall ? 1 : -1);
      const fold = s.axis === 0 ? spot.foldX.value : spot.foldZ.value;
      fold.set(0, way, 0);
      spot.blow.value.y = at.y - (wall ? 1 : -1) * Math.abs(gap);
    }
    if (s.face) {
      // Where the face's corners lie in the map of light, in the same order as blockMesh puts them.
      const f = s.face;
      const [w, h] = [(f.lw - 1) / (f.u1 - f.u0) / s.width, (f.lh - 1) / (f.v1 - f.v0) / s.rows];
      spot.sheetAt.value.set((f.lx + 0.5) / s.width - f.u0 * w, (f.ly + 0.5) / s.rows - f.v0 * h, w, h);
    }
    const flat = s.axis === 1 && s.sign > 0;
    // A thin roof can't sink as far as a street.
    spot.size.value.set(wide, flat ? Math.min(0.3, 0.035 + wide * 0.042) : 0, flat ? Math.min(0.2, 0.03 + wide * 0.03) : 0.05, flat ? pattern.core : 0);
    spot.skin.value = s.skin;
    spot.light.value = s.light;
    spot.steps.value = this.level.steps;
    spot.spark.value.copy(lead).multiplyScalar(0.07);
    const mile = s.light > 0 && this.mile ? s.paint ?? NO_STREETS : null;
    const mesh = new Mesh(this.sheet, craterPaint(mile ? streetsOf(this.area!) : this.area!, spot, mile));
    mesh.frustumCulled = false;
    // After everything solid, newer ones over older.
    mesh.renderOrder = -20 + order * 0.1;
    this.group.add(mesh);
    crater.sheets.push({ mesh, spot });
  }

  /** What comes loose. */
  private throw(space: Space, { at, wide }: Crater, { lips, core }: Fracture, under: Box): void {
    const { much } = this.level;
    const hard = Math.min(1, wide / 6);
    const send = (from: Vector3, go: Vector3, size: number): void => this.stones[Math.floor(chance(0, this.stones.length))].add(from, go, chance(3, 15), size);
    // Crumbs first, out of the whole ring, and then the large ones, which don't get far.
    for (let i = 0; i < (18 + 130 * hard) * much; i++) {
      const t = chance(0, 6.283);
      const r = wide * chance(0.03, Math.max(0.16, core * 0.9));
      const up = chance(1.2, 3 + 4.2 * hard);
      send(a.set(at.x + Math.cos(t) * r, at.y + 0.06, at.z + Math.sin(t) * r), b.set(Math.cos(t), 0, Math.sin(t)).multiplyScalar(chance(0.6, 2 + 3.4 * hard)).setY(up), 0.008 + 0.045 * Math.random() ** 2.2 * (1 + hard * 0.5));
    }
    for (const [x, z, turn] of lips) {
      const many = (1 + 2.2 * hard) * much;
      for (let i = 0; i < many; i++) {
        const far = Math.hypot(x, z) * wide;
        send(a.set(at.x + x * wide + chance(-0.1, 0.1), at.y + 0.1, at.z + z * wide + chance(-0.1, 0.1)), b.set(Math.cos(turn) * chance(0.2, 1.8), chance(1, 3.4), Math.sin(turn) * chance(0.2, 1.8)), (0.035 + (0.06 + 0.1 * hard) * Math.random() ** 2.5) * (far < 0.4 ? 0.6 : 1));
      }
      // Steel that held the slab together, bent up out of the gaps.
      if (wide > 3 && Math.random() < 0.3 * much) {
        // Only where the slab itself is, and not under a bench.
        if (Math.abs(space.floor(at.x + x * wide, at.y + 2, at.z + z * wide, 0.15) - at.y) > 0.02) continue;
        const q = new Quaternion().setFromAxisAngle(AXES[1], -turn + chance(-0.5, 0.5) + Math.PI);
        this.rods[Math.floor(chance(0, 3))].plant(a.set(at.x + x * wide, at.y - 0.06, at.z + z * wide), q, chance(0.75, 1.15));
      }
    }
    // Near an edge the edge itself gives way, and it's a long way down.
    for (const [far, x, z, nx, nz] of [[under.x1 - at.x, under.x1, 0, 1, 0], [at.x - under.x0, under.x0, 0, -1, 0], [under.z1 - at.z, 0, under.z1, 0, 1], [at.z - under.z0, 0, under.z0, 0, -1]]) {
      if (far > wide * 0.7) continue;
      const [ex, ez] = [nx ? x : at.x, nz ? z : at.z];
      if (space.floor(ex + nx * 0.4, at.y + 0.2, ez + nz * 0.4, 0.05) > at.y - 0.8) continue;
      const side = Math.sqrt(wide * wide * 0.5 - far * far * 0.9);
      for (let i = 0; i < (10 + 34 * hard) * much; i++) {
        const s = chance(-side, side);
        send(a.set(ex + nx * 0.08 + Math.abs(nz) * s, at.y - chance(0.02, 0.4), ez + nz * 0.08 + Math.abs(nx) * s), b.set(nx * chance(0.3, 2.2) + Math.abs(nz) * chance(-0.5, 0.5), chance(-0.5, 1.6), nz * chance(0.3, 2.2) + Math.abs(nx) * chance(-0.5, 0.5)), 0.025 + (0.07 + 0.13 * hard) * Math.random() ** 2);
      }
      for (let i = 0; i < 6; i++) this.puffs.add(a.set(ex + nx * 0.2 + Math.abs(nz) * chance(-side, side), at.y - 0.2, ez + nz * 0.2 + Math.abs(nx) * chance(-side, side)), b.set(nx, -0.6, nz), 0.2, 1.1, chance(1.4, 2.4), 0.5, DUST, -0.35);
    }
    // A floor with a room under it rains on whoever is in there.
    const thick = under.y1 - under.y0;
    if (wide > 2 && thick < THIN && space.floor(at.x, under.y0 - 0.05, at.z, 0.1) < under.y0 - 1.8) {
      for (let i = 0; i < 40 * hard * much; i++) send(a.set(at.x + chance(-0.4, 0.4) * wide, under.y0 - 0.06, at.z + chance(-0.4, 0.4) * wide), b.set(chance(-0.4, 0.4), chance(-1.5, 0), chance(-0.4, 0.4)), chance(0.02, 0.07));
      for (let i = 0; i < 9; i++) this.puffs.add(a.set(at.x + chance(-0.4, 0.4) * wide, under.y0 - 0.1, at.z + chance(-0.4, 0.4) * wide), b.set(0, -1.6, 0), 0.15, 0.9, chance(1.2, 2.2), 0.45, DUST, -0.5);
    }
  }

  update(space: Space, dt: number): void {
    for (const c of this.all) {
      c.age += dt;
      // Fast at first, and the last bit creeps.
      const front = c.age > 6 ? 1.3 : 1.3 * (0.78 * (1 - Math.exp(-c.age * 15)) + 0.22 * (1 - Math.exp(-c.age * 1.6)));
      for (const { spot } of c.sheets) {
        spot.front.value = front;
        spot.since.value = Math.min(c.age, 30);
      }
      // Dust shoots up where a crack has just arrived.
      for (const r of c.runs) if (!r.sent && front > r.far) {
        r.sent = 1;
        const big = Math.min(1, c.wide / 5) * (1 - r.far * 0.6);
        const l = Math.max(0.05, Math.hypot(r.x, r.z));
        this.puffs.add(a.set(c.at.x + r.x, c.at.y + 0.05, c.at.z + r.z), b.set((r.x / l) * 2.2 * big, chance(1.6, 4.2) * big, (r.z / l) * 2.2 * big), 0.08, 0.35 + 0.75 * big, chance(0.9, 2), 0.55, DUST, 0.02);
      }
    }
    // What was thrown up hangs in the air and comes down slowly.
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.left -= dt;
      if (d.left <= 0) {
        this.drops.splice(i, 1);
        continue;
      }
      const k = 1 - d.left / 2.2;
      clouds.push({ at: [d.at.x, d.at.y, d.at.z], shape: 'ring', wide: d.wide * (0.45 + 0.5 * (1 - (1 - k) ** 3)), high: 0.7 + d.wide * 0.16, much: 0.08 * Math.min(1, k * 14) * (1 - k) ** 1.2, seed: d.at.x % 20 });
    }
    for (const x of [...this.stones, ...this.rods]) x.update(space, dt);
    this.puffs.update(dt);
  }
}

interface Sheet { axis: 0 | 1 | 2; sign: 1 | -1; at: number; lo: number[]; hi: number[]; skin: number; light: 0 | 1 | 2; face: Face | null; width: number; rows: number; paint?: StreetPaint; far: number }

/** What breaks like stone. */
const STONE: ReadonlySet<string> = new Set(['paving', 'road', 'plaster', 'plaster2', 'plaster3', 'trim', 'tile', 'floor', 'roof', 'planter']);

/** A place a hand's width before a wall, at the height of a knee. */
function beforeWall(f: Face, c: number[]): [number, number, number] {
  const p: [number, number, number] = [0, c[1] + 0.5, 0];
  p[f.axis] = f.at + f.sign * 0.05;
  const u = SPREAD[f.axis][0];
  p[u] = Math.max(f.u0 + 0.05, Math.min(f.u1 - 0.05, c[u]));
  return p;
}

const NO_STREETS = streetPaint({ ns: [], ew: [] });
const miles = new Map<string, Area>();
/** The streets of the mile have markings of their own and no rooms. As in mileGround. */
function streetsOf(area: Area): Area {
  let m = miles.get(area.id);
  if (!m) miles.set(area.id, (m = { ...area, id: 'mile', rooms: [NOWHERE] }));
  return m;
}

/** A lump of concrete: flat where it broke along the slab, rough everywhere else. */
function stoneShape(seed: number, flat: number): BufferGeometry {
  const g = new IcosahedronGeometry(1, 2);
  const p = g.getAttribute('position') as BufferAttribute;
  const noise = (x: number, y: number, z: number): number => Math.sin(x * 3.1 + seed * 5.7) * Math.sin(y * 2.7 + seed * 2.3) * Math.sin(z * 3.7 + seed * 9.1) + 0.6 * Math.sin(x * 7.3 + y * 5.1 + seed);
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const k = 1 + 0.3 * noise(x, y, z);
    // Cut by planes: the skin of the street on top, a few clean breaks around.
    const corner = (v: number, most: number): number => Math.max(-most, Math.min(most, v));
    const turn = seed * 1.3;
    const [u, v] = [x * Math.cos(turn) + z * Math.sin(turn), z * Math.cos(turn) - x * Math.sin(turn)];
    p.setXYZ(i, corner(u * k, 0.78), corner(y * k, flat), corner(v * k, 0.62 + 0.1 * seed * 0.5));
  }
  g.computeVertexNormals();
  // Cut corners leave triangles without a size, and those have no way to face.
  const n = g.getAttribute('normal') as BufferAttribute;
  for (let i = 0; i < n.count; i++) if (!(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) > 0.5)) n.setXYZ(i, 0, 1, 0);
  return g;
}

/** A rod as thick as a finger that somebody tore out of a slab. */
function rodShape(seed: number): BufferGeometry {
  const bend = [0.18, 0.34, 0.5][seed - 1];
  const g = new TubeGeometry(new CatmullRomCurve3([new Vector3(-0.2, -0.1, 0), new Vector3(0, 0.02, 0), new Vector3(0.09, 0.1, 0.02 * seed), new Vector3(0.12 + bend * 0.3, 0.17, 0.04 * (seed - 2)), new Vector3(0.14 + bend * 0.6, 0.17 + 0.05 * seed, 0.09 * (seed - 2))]), 22, 0.006, 7);
  const p = g.getAttribute('position') as BufferAttribute;
  const n = g.getAttribute('normal') as BufferAttribute;
  // Ribs, so that concrete holds on to it.
  for (let i = 0; i < p.count; i++) if (Math.floor(i / 8) % 2) p.setXYZ(i, p.getX(i) + n.getX(i) * 0.002, p.getY(i) + n.getY(i) * 0.002, p.getZ(i) + n.getZ(i) * 0.002);
  return g;
}

/** Concrete, broken a moment ago: pale, full of pebbles, and with the dark skin of the street on some sides. */
function stone(): ShaderMaterial {
  return new ShaderMaterial({
    uniformsGroups: [sharedBlock], uniforms: { ...shared },
    vertexShader: /* glsl */ `
      varying vec3 vPlace, vNormal, vOwn;
      flat varying vec3 vFace;
      flat varying float vSeed;
      void main() {
        vec4 p = instanceMatrix * vec4(position, 1.0);
        float size = length(instanceMatrix[0].xyz);
        vPlace = p.xyz;
        vNormal = mat3(instanceMatrix) * normal;
        vOwn = position * size;
        vFace = abs(normal);
        vSeed = fract(float(gl_InstanceID) * 0.618034);
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (p.xyz - cameraPosition), 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vPlace, vNormal, vOwn;
      flat varying vec3 vFace;
      flat varying float vSeed;
      ${LIGHT_PARS}
      ${GRAIN}
      void main() {
        vec3 eye = cameraPosition - vPlace;
        float far = length(eye);
        vec3 look = eye / far, n = normalize(vNormal);
        vec2 p = (vFace.y > max(vFace.x, vFace.z) ? vOwn.xz : vFace.x > vFace.z ? vOwn.zy : vOwn.xy) + vSeed * 7.0;
        vec2 id;
        float gap = cracks(p * 90.0, id), close = smoothstep(0.012, 0.003, fwidth(p.x) + fwidth(p.y));
        float pebble = mix(0.5, smoothstep(0.0, 0.3, gap) * 0.3 + 0.35 + 0.35 * hash1(id) * step(0.45, hash1(id + 3.0)), close);
        vec3 color = vec3(0.3, 0.285, 0.26) * (0.55 + 0.5 * pebble + 0.35 * cloudy(p * 14.0)) * (0.75 + 0.5 * vSeed);
        // One side of some was the street.
        if (vFace.y > 0.85 && vSeed > 0.6) color = vec3(0.045, 0.045, 0.043) * (0.7 + 0.7 * cloudy(p * 30.0));
        vec2 lean = (vec2(soft(p * 150.0), soft(p * 150.0 + 4.0)) - 0.5) * 0.8 * close;
        n = normalize(n + vec3(lean.x, lean.y, -lean.x));
        vec3 light = air(vPlace + n * 0.1, n) + sunColor * max(dot(n, sunWay), 0.0) * sunny(vPlace, n) + thoughts(vPlace, n);
        // What lies on the ground gets no light from there.
        light *= 0.75 + 0.25 * n.y;
        vec3 c = color * light;
        c += 0.04 * (1.0 + 4.0 * pow(1.0 - max(0.0, dot(n, look)), 5.0)) * air(vPlace, reflect(-look, n)) * 0.6;
        gl_FragColor = vec4(hazed(c, far), 1.0);
      }`,
  });
}
