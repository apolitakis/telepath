import type { Gap } from '../../../content/night.ts';
import { mileUniforms } from '../../../render/mile-light.ts';
import { ownOf } from '../../../render/waking.ts';
import { CubeCamera, GLSL3, Group, HalfFloatType, LinearMipmapLinearFilter, Mesh, ShaderMaterial, Vector2, Vector3, Vector4, WebGLCubeRenderTarget, type BufferGeometry, type Frustum, type IUniform, type Scene, type Texture, type WebGLRenderer } from 'three';
import { takeAround } from '../../../render/faces.ts';
import { cloudedSky } from './air.ts';
import { Cells, Copies, MOST_GLOWS, type CellSet, type Glow, type Wall } from './cells.ts';
import { fabric, glowUniforms, type Photos } from './fabric.ts';
import { CORNERS, dressHouse, HOUSE_SIZE } from './facades.ts';
import { dressFront, PARTS, type Make } from './fronts.ts';
import { base, windowGlass, Windows, type Front } from './glass.ts';
import { dice, Kit } from './kit.ts';
import { built, chamfer, makeOf, makeOfBlock, makeOfHouse, rect, stackOf, TOWER_PLANS, wings, type Built, type P2, type Thing } from '../../../content/mile/tower.ts';
import { facadeOf, type HouseMake } from '../../../content/city/facade.ts';
import type { House } from '../../../content/mile/plan.ts';
import { roofThing } from './roofs.ts';
import { NEW_YORK } from './newyork/index.ts';
import type { About } from './newyork/manner.ts';
import { strokesOf, word } from './script.ts';
import { growRain, type Skin } from './surfaces.ts';

/**
 * Towers for a night city, a few hundred at a time, in three draws. Nothing here knows about the street corner: hand it a list and put what comes
 * back in any scene. Its shaders bring their own light (the city's glow), their own smog and their own rooms behind the glass.
 */
export interface Tower {
  /** Its middle, in meters. */
  x: number;
  z: number;
  wide: number;
  deep: number;
  high: number;
  seed: number;
  /** Where it starts. */
  y?: number;
  /** Turned around, in degrees. */
  turn?: number;
  /** How it's built. Without one, the seed decides. */
  plan?: Plan;
  /** 2 builds every post and floor, for towers within some 150 m. 1 builds the outline only. 0 leaves out the machines on the roof as well. */
  detail?: 0 | 1 | 2;
  /** Its roof stays empty. */
  bare?: boolean;
  /** Bays of its foot that somebody else builds: which wall, which floor, and from and to for the glass and for what is cast around it. */
  gaps?: readonly Gap[];
}
export const PLANS = TOWER_PLANS;
export type Plan = (typeof PLANS)[number];

/** How a tower's outside is built. */
export interface Style {
  make: Make | HouseMake;
  bay: number;
  floor: number;
  kind: Front['kind'];
  awake: number;
  wall: number;
  /** Posts that stand out from the glass: every how many bays, how far, how wide. */
  post: [every: number, out: number, wide: number];
  /** The edge of every floor: every how many floors, how far out, how high. */
  slab: [every: number, out: number, high: number];
  metal: number;
  /** Whether people look at it. */
  street?: boolean;
  /** A front of New York, by its name in newyork/index.ts, and the house behind it. */
  manner?: { name: string; about: About };
}
const FINE: Style = { make: 'fine', bay: 1.5, floor: 4, kind: 0, awake: 0.42, wall: 0x2a3034, post: [1, 0.22, 0.07], slab: [1, 0.05, 0.22], metal: 0x5a5f64 };
const HEAVY: Style = { make: 'heavy', bay: 3, floor: 3.9, kind: 0, awake: 0.34, wall: 0x1d2024, post: [1, 0.75, 0.55], slab: [1, 0.35, 0.8], metal: 0x77736b };
const BLACK: Style = { make: 'black', bay: 1.5, floor: 4.1, kind: 0, awake: 0.26, wall: 0x14191d, post: [6, 1.1, 0.35], slab: [3, 0.25, 0.35], metal: 0x34383c };
const BANDS: Style = { make: 'bands', bay: 2, floor: 4.2, kind: 0, awake: 0.5, wall: 0x3a3530, post: [2, 0.4, 0.2], slab: [1, 0.6, 0.5], metal: 0x4b4640 };
const FLATS: Style = { make: 'flats', bay: 3.1, floor: 2.95, kind: 1, awake: 0.36, wall: 0x8d8778, post: [3, 0.5, 0.35], slab: [1, 0.06, 0.12], metal: 0x857f72 };
const SLABS: Style = { make: 'slabs', bay: 2.6, floor: 3, kind: 3, awake: 0.4, wall: 0x6f7674, post: [2, 0.25, 0.25], slab: [1, 0.9, 0.18], metal: 0x8b8b86 };

export const STYLES: Readonly<Record<Make, Style>> = { fine: FINE, heavy: HEAVY, black: BLACK, bands: BANDS, flats: FLATS, slabs: SLABS };

/** Closed outlines go counterclockwise from above when x is right and z comes toward you. */
const round = (w: number, d: number, sides: number): P2[] => Array.from({ length: sides }, (_, i): P2 => [Math.sin(((i + 0.5) / sides) * Math.PI * 2) * w, Math.cos(((i + 0.5) / sides) * Math.PI * 2) * d]);
const scaled = (o: readonly P2[], k: number): P2[] => o.map(([x, z]): P2 => [x * k, z * k]);

/** How high the floor with the shops is. */
export const SHOPS = 4.2;

/** Neon that only lines an edge or spells a name. Every tower that has any gets one color of its own. */
const HUES = [0xff2f4e, 0xffa21f, 0x23d8ff, 0x3dff9a, 0xff5ad0, 0x5f8cff, 0xffe14a, 0xffffff, 0xff6a2a, 0xb08cff];

export class Builder {
  /** Walls, lids, neon: what is always drawn. */
  kit = new Kit();
  windows = new Windows();
  /** What stands on roofs, as outlines, and with everything it has. */
  rough = new Kit();
  fine = new Kit();
  cells: Cells;
  /** Which half is being built: what the whole city sees, what only somebody nearby does, or both. */
  far = true;
  near = true;
  constructor(cells: Cells) {
    this.cells = cells;
  }

  /** Runs `what` with every pen moved to the same place. */
  at(x: number, z: number, turn: number, what: () => void): void {
    this.windows.at = [x, z, turn];
    this.kit.put(x, 0, z, turn, () => this.rough.put(x, 0, z, turn, () => this.fine.put(x, 0, z, turn, what)));
  }

  things(list: readonly Thing[]): void {
    for (const t of list) {
      if (this.far) roofThing(this.rough, t, false);
      if (this.near) roofThing(this.fine, t, true);
    }
  }

  /** When the neon of the next tower or house wakes, with all that stands on its roof. */
  private order(own: number): void {
    this.kit.own = this.rough.own = this.fine.own = own;
  }

  /** The low walls around its roofs. */
  rims(b: Built): void {
    if (this.near) for (const k of b.decks) if (k.rim) this.kit.put(k.at[0], 0, k.at[1], 0, () => this.rim(k.outline, k.y));
  }
  rim(outline: readonly P2[], y: number): void {
    outline.forEach((a, i) => {
      const b = outline[(i + 1) % outline.length];
      const many = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2));
      const wall = this.wall(a, b, y, y + 1, 1, many, { bay: 1, floor: 1, kind: 2, seed: 1, awake: 0, far: 1, wall: 0 }, 0);
      for (let k = 0; k < many; k++) this.cells.hang('parapet', wall, k, 0, [1, 1], 0x6a6862);
    });
  }

  /** One stretch of tower between two outlines: windows, posts and floors. */
  shaft(low: readonly P2[], high: readonly P2[], y0: number, y1: number, s: Style, seed: number, detail: number): void {
    let u = 0;
    low.forEach((_, i) => (u += this.face(low, high, i, y0, y1, s, seed, detail, u)));
  }

  /** What is left out of the walls being built. */
  private gaps: readonly Gap[] = [];

  /** One of its walls. Gives back how many bays it has. */
  face(low: readonly P2[], high: readonly P2[], i: number, y0: number, y1: number, s: Style, seed: number, detail: number, u: number): number {
    const floors = Math.max(1, Math.round((y1 - y0) / s.floor));
    const floor = (y1 - y0) / floors;
    const lean = low !== high;
    const [a, b, c, d] = [low[i], low[(i + 1) % low.length], high[(i + 1) % high.length], high[i]];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (long < 0.2) return 0;
    const bays = Math.max(1, Math.round(long / s.bay));
    const bay = long / bays;
    const [every, , wide] = s.post;
    const [often, , tall] = s.slab;
    // Seen from far off, the glass paints its own posts and floors. Nearby, copied parts stand in front of it.
    const front: Front = { bay, floor, kind: s.kind, seed: seed * 17 + (s.kind ? i : 0), awake: s.awake, far: 1, wall: s.wall, post: every === 1 || detail < 1 ? wide / bay : 0, slab: often === 1 || detail < 1 ? tall / floor : 0 };
    const rows = lean ? Math.ceil(floors / 4) : 1;
    const gap = this.gaps.find((g) => g.wall === i);
    if (this.far && gap) {
      const pane = (from: number, to: number, f0: number, f1: number): void => {
        if (to <= from || f1 <= f0) return;
        const at = (k: number, j: number): [number, number, number] => [a[0] + ((b[0] - a[0]) * k) / bays, y0 + j * floor, a[1] + ((b[1] - a[1]) * k) / bays];
        this.windows.leaning(at(from, f0), at(to, f0), at(to, f1), at(from, f1), front, u + from, 0, to - from, f0, f1);
      };
      pane(0, bays, 0, gap.floor);
      pane(0, gap.glass[0], gap.floor, gap.floor + 1);
      pane(gap.glass[1], bays, gap.floor, gap.floor + 1);
      pane(0, bays, gap.floor + 1, floors);
    } else if (this.far) for (let k = 0; k < rows; k++) {
      const at = (p: P2, q: P2, t: number): [number, number, number] => [p[0] + (q[0] - p[0]) * t, y0 + (y1 - y0) * t, p[1] + (q[1] - p[1]) * t];
      const [t0, t1] = [k / rows, (k + 1) / rows];
      this.windows.leaning(at(a, d, t0), at(b, c, t0), at(b, c, t1), at(a, d, t1), front, u, t0 * floors, bays, t0 * floors, t1 * floors);
    }
    if (this.near && detail > 0) {
      const wall = this.wall(a, b, y0, y1, floors, bays, front, u);
      this.cells.skip = gap ? (k, j) => j === gap.floor && k >= gap.cast[0] && k < gap.cast[1] : null;
      if (lean) {
        const top = this.wall(d, c, y1, y1 + 1, 1, bays, front, u);
        wall.top = { o: top.o, x: top.x, floors };
      }
      if (s.manner) NEW_YORK[s.manner.name].dress(this.cells, wall, { a, b, y0, y1, floors, bays, seed: seed * 31 + i, paint: s.metal, skin: s.wall, street: s.street ?? true }, s.manner.about);
      else if (s.make in HOUSE_SIZE) dressHouse(this.cells, wall, bays, floors, s.make as HouseMake, s.metal, s.wall, seed * 31 + i, s.street ?? true);
      else dressFront(this.cells, wall, bays, floors, s.make as Make, s.metal, s.wall, seed * 31 + i);
      this.cells.skip = null;
      this.corner(low, i, y0, y1, floors, s, lean ? high : null);
    }
    return bays;
  }

  /** A house of some floors: shops toward the street, flats or offices over them, blank walls where the next one leans on it. Its middle is where it stands. */
  house(h: House): void {
    this.order(ownOf(h.x0, h.seed, h.z0));
    const how = facadeOf(h);
    if (how) return this.local(h, how);
    const rnd = dice(h.seed * 53 + 29);
    const [w, d] = [(h.x1 - h.x0) / 2, (h.z1 - h.z0) / 2];
    const o = rect(w, d);
    const pick = <T>(list: readonly T[]): T => list[Math.floor(rnd() * list.length)];
    const s = STYLES[makeOfHouse(h.quarter, h.seed)];
    rnd();
    const wall = s.kind ? pick([0x8d8778, 0x7f8a86, 0x92806f, 0x76798a, 0x8a6a58, 0x6d7468]) : s.wall;
    const style: Style = { ...s, wall, awake: h.quarter === 'works' ? 0.16 : s.awake };
    // North, east, south and west, as the outline runs: south first.
    const order = [2, 1, 0, 3];
    let u = 0;
    for (let i = 0; i < 4; i++) {
      const what = h.sides[order[i]];
      const [a, b] = [o[i], o[(i + 1) % 4]];
      // Where houses touch, a bare wall shows over the lower one. Some have windows that were never allowed.
      if (what === 'joined' && (h.seed + i) % 3) this.blank(a, b, 0, h.top, [0x5e5b54, 0x66584c, 0x54585a][h.seed % 3]);
      else {
        u += this.face(o, o, i, SHOPS, h.top, what === 'joined' ? { ...style, awake: style.awake * 0.5 } : style, h.seed * 7, 1, u);
        if (what === 'street') u += this.face(o, o, i, 0, SHOPS, { ...HEAVY, bay: 3.5, floor: SHOPS, awake: 0.7, wall: 0x2a2724 }, h.seed * 7 + 3, 0, u);
        else this.blank(a, b, 0, SHOPS, 0x55534d);
      }
      // A ledge where the houses begin, over the shops.
      if (this.far && what === 'street') this.ledge(a, b, SHOPS - 0.12, 0.34, 0.3);
    }
    this.lid(o, h.top, 0x45443f);
    if (this.near) this.rim(o, h.top);
  }

  /** A house in the manner of its district. */
  private local(h: House, { how, wall, paint }: NonNullable<ReturnType<typeof facadeOf>>): void {
    const [w, d] = [(h.x1 - h.x0) / 2, (h.z1 - h.z0) / 2];
    const o = rect(w, d);
    const [bay, floor] = HOUSE_SIZE[how.make];
    const style: Style = { make: how.make, bay, floor, kind: how.kind, awake: how.awake, wall, post: [1, 0.1, how.make === 'iron' ? 0.3 : 0.12], slab: [1, 0.1, how.make === 'iron' || how.make === 'estate' ? 0.3 : 0.1], metal: paint };
    const order = [2, 1, 0, 3];
    let u = 0;
    for (let i = 0; i < 4; i++) {
      const what = h.sides[order[i]];
      const [a, b] = [o[i], o[(i + 1) % 4]];
      if (what === 'joined') this.blank(a, b, 0, h.top, how.bare === 'concrete' || how.bare === 'plaster' ? 0x6a665e : [0x7a6a5e, 0x6b6660, 0x86705f][h.seed % 3], how.bare);
      else {
        u += this.face(o, o, i, SHOPS, h.top, { ...style, street: what === 'street' }, h.seed * 7, 1, u);
        if (what === 'street' && how.make !== 'shed') u += this.face(o, o, i, 0, SHOPS, { ...HEAVY, bay: 3.5, floor: SHOPS, awake: 0.7, wall: 0x2a2724 }, h.seed * 7 + 3, 0, u);
        else this.blank(a, b, 0, SHOPS, wall, how.bare);
      }
      if (what !== 'joined' && how.cornice && this.near && !h.ridge) this.crown(a, b, h.top, paint);
    }
    if (h.ridge) this.ridge(h, h.ridge, how.make, wall, paint, w, d);
    else {
      this.lid(o, h.top, how.lid);
      if (this.near) this.rim(o, h.top);
    }
  }

  /** The cornice over a street. */
  crown(a: P2, b: P2, y: number, tint: number): void {
    const many = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1])));
    const wall = this.wall(a, b, y, y + 1, 1, many, { bay: 1, floor: 1, kind: 2, seed: 1, awake: 0, far: 1, wall: 0 }, 0);
    for (let k = 0; k < many; k++) this.cells.hang('cornice', wall, k, 0, [1, 1], tint, 0, 0.12);
  }

  /** A roof with a slope, or several behind each other with daylight between them. */
  private ridge(h: House, { kind, high, way }: NonNullable<House['ridge']>, make: HouseMake, wall: number, paint: number, w: number, d: number): void {
    const { kit } = this;
    const [long, half] = way === 'x' ? [w, d] : [d, w];
    /** From along the ridge, across it, and up. */
    const at = (s: number, t: number, y: number): [number, number, number] => (way === 'x' ? [s, h.top + y, t] : [t, h.top + y, s]);
    const flat = (pts: [number, number, number][], toward: [number, number, number]): void => {
      const [p, q, r] = pts.map((v) => new Vector3(...v));
      const n = q.clone().sub(p).cross(r.clone().sub(p)).normalize();
      const right = n.dot(new Vector3(...toward)) >= 0;
      if (!right) n.negate();
      kit.face(...(right ? pts : pts.toReversed()).map((v) => kit.vertex(...v, n.x, n.y, n.z)));
    };
    const side = (t: number, y = 0): [number, number, number] => (way === 'x' ? [0, y, t] : [t, y, 0]);
    const end = (s: number): [number, number, number] => (way === 'x' ? [s, 0, 0] : [0, 0, s]);
    const roof: Skin = make === 'shed' ? 'corrugated' : 'rooftile';
    const tint = make === 'shed' ? [0x6a7070, 0x7a5a48, 0x59666a][h.seed % 3] : paint;
    if (kind === 'gable') {
      const over = make === 'shed' ? 0.3 : 0.55, drop = (high * over) / half, tip = 0.35;
      for (const s of [-1, 1]) {
        if (this.far) {
          kit.use(roof, tint);
          flat([at(-long - tip, s * (half + over), -drop), at(long + tip, s * (half + over), -drop), at(long + tip, 0, high), at(-long - tip, 0, high)], side(s, 1));
          kit.use('wood', 0x3c3029);
          flat([at(-long - tip, s * (half + over), -drop - 0.06), at(long + tip, s * (half + over), -drop - 0.06), at(long + tip, 0, high - 0.06), at(-long - tip, 0, high - 0.06)], side(-s, -1));
          kit.use(make === 'shed' ? 'corrugated' : h.seed % 2 ? 'planks' : 'plaster', wall);
          flat([at(s * long, -half, 0), at(s * long, half, 0), at(s * long, 0, high - 0.05)], end(s));
        }
        // The edge of the roof, piece by piece.
        if (this.near && make !== 'shed') {
          const [p, q] = [at(-long - tip, s * (half + over), 0), at(long + tip, s * (half + over), 0)];
          const turned = (way === 'x') === (s > 0);
          const [a, b]: P2[] = turned ? [[p[0], p[2]], [q[0], q[2]]] : [[q[0], q[2]], [p[0], p[2]]];
          const many = Math.max(1, Math.round((long + tip) * 2));
          const line = this.wall(a, b, h.top - drop, h.top - drop + 1, 1, many, { bay: 1, floor: 1, kind: 2, seed: 1, awake: 0, far: 1, wall: 0 }, 0);
          for (let k = 0; k < many; k++) this.cells.hang('eave', line, k, 0, [1, 1], tint);
        }
      }
      if (this.far) {
        kit.use(roof, tint).tube([at(-long - tip, 0, high + 0.05), at(long + tip, 0, high + 0.05)], 0.14, 6);
        // The boards along the gable, and the tile with a face at the end of the ridge.
        if (make !== 'shed') for (const s of [-1, 1]) {
          kit.use('wood', 0x3c3029);
          for (const t of [-1, 1]) kit.tube([at(s * (long + tip), t * (half + over), -drop - 0.03), at(s * (long + tip), 0, high - 0.03)], 0.06, 4, 0, false);
          kit.use('rooftile', tint).spin([[0, 0], [0.17, 0.02], [0.2, 0.2], [0.1, 0.42], [0, 0.46]], at(s * (long + tip), 0, 0)[0], h.top + high, at(s * (long + tip), 0, 0)[2], 8);
        }
      }
      return;
    }
    if (!this.far) return;
    const n = Math.max(1, Math.round((half * 2) / 9)), wide = (half * 2) / n;
    for (let i = 0; i < n; i++) {
      const [a, b] = [-half + i * wide, -half + (i + 1) * wide];
      kit.use(roof, tint);
      flat([at(-long, a, 0), at(long, a, 0), at(long, b, high), at(-long, b, high)], side(-high, wide));
      kit.use('corrugated', wall);
      for (const s of [-1, 1]) flat([at(s * long, a, 0), at(s * long, b, 0), at(s * long, b, high)], end(s));
      kit.use('zinc', 0x6a6e6d).tube([at(-long, b, high + 0.04), at(long, b, high + 0.04)], 0.09, 5);
      // The steep side is glass.
      const [p, q] = [at(-long, b, 0), at(long, b, 0)];
      const [from, to]: [number, number][] = way === 'x' ? [[p[0], p[2]], [q[0], q[2]]] : [[q[0], q[2]], [p[0], p[2]]];
      this.windows.pane(from, to, h.top, h.top + high, { bay: 3, floor: high, kind: 4, seed: h.seed * 3 + i, awake: 0.85, far: 1, wall: 0x3c4244, deep: 9 });
    }
  }

  blank(a: P2, b: P2, y0: number, y1: number, tint: number, skin: Skin = 'concrete'): void {
    if (!this.far) return;
    const { kit } = this;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [nx, nz] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    kit.use(skin, tint);
    kit.face(kit.vertex(a[0], y0, a[1], nx, 0, nz), kit.vertex(b[0], y0, b[1], nx, 0, nz), kit.vertex(b[0], y1, b[1], nx, 0, nz), kit.vertex(a[0], y1, a[1], nx, 0, nz));
  }

  ledge(a: P2, b: P2, y: number, high: number, out: number): void {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const { kit } = this;
    kit.use('concrete', 0x6d6a62);
    kit.put(a[0], y, a[1], (Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 180) / Math.PI, () => this.slim(0, 0, l, high, out));
  }

  /** The same wall in the world, for the parts that hang on it. */
  wall(a: P2, b: P2, y0: number, y1: number, floors: number, bays: number, f: Front, u: number): Wall {
    const { at } = this.kit;
    const o = new Vector3(a[0], y0, a[1]).applyMatrix4(at);
    return { o, x: new Vector3(b[0], y0, b[1]).applyMatrix4(at).sub(o).divideScalar(bays), y: new Vector3(0, (y1 - y0) / floors, 0), seed: f.seed, awake: f.awake, kind: f.kind, u };
  }

  /** A post where two fronts meet, if they meet at an angle. */
  private corner(o: readonly P2[], i: number, y0: number, y1: number, floors: number, s: Style, high: readonly P2[] | null): void {
    const [p, a, b] = [o[(i + o.length - 1) % o.length], o[i], o[(i + 1) % o.length]];
    const [v, w] = [new Vector3(a[0] - p[0], 0, a[1] - p[1]).normalize(), new Vector3(b[0] - a[0], 0, b[1] - a[1]).normalize()];
    const turn = v.x * w.z - v.z * w.x;
    if (turn > -0.45) return;
    const square = turn < -0.95;
    const way = square ? w : v.clone().add(w).normalize();
    const [part, thick] = s.manner ? NEW_YORK[s.manner.name].corner : s.make in CORNERS ? CORNERS[s.make as HouseMake] : ['corner', { fine: 0.36, heavy: 1.06, black: 0.5, bands: 1.12, flats: 0.6, slabs: 0.3 }[s.make as Make]] as const;
    const size = thick * (square ? 1 : 0.8);
    const { at } = this.kit;
    const step = (y1 - y0) / floors;
    const x = way.clone().transformDirection(at).multiplyScalar(size);
    for (let j = 0; j < floors; j++) {
      if (i === 0 && this.gaps.some((g) => g.floor === j)) continue;
      const t = j / floors;
      const q = high ? [a[0] + (high[i][0] - a[0]) * t, a[1] + (high[i][1] - a[1]) * t] : a;
      const ledge = s.make === 'bands';
      const from = new Vector3(q[0], y0 + j * step - (ledge ? 0.22 : 0), q[1]).applyMatrix4(at);
      const up = new Vector3(0, ledge ? 0.52 : step, 0);
      if (high) up.add(new Vector3(high[i][0] - a[0], 0, high[i][1] - a[1]).divideScalar(floors).transformDirection(at).multiplyScalar(Math.hypot(high[i][0] - a[0], high[i][1] - a[1]) / floors));
      this.cells.add(part, from, x, up, [i, j, 3, 0], s.manner || s.make === 'flats' || (s.make in CORNERS && s.make !== 'iron') ? s.wall : s.metal, 2, [1, 1], size, true);
    }
  }

  /** A box without a back or soft edges, for things nobody sees up close. */
  slim(x0: number, y0: number, x1: number, y1: number, out: number): void {
    const { kit } = this;
    const quad = (p: [number, number, number][], n: [number, number, number]): void => kit.face(...p.map((q) => kit.vertex(...q, ...n)));
    quad([[x0, y0, out], [x1, y0, out], [x1, y1, out], [x0, y1, out]], [0, 0, 1]);
    quad([[x0, y0, 0], [x0, y0, out], [x0, y1, out], [x0, y1, 0]], [-1, 0, 0]);
    quad([[x1, y0, out], [x1, y0, 0], [x1, y1, 0], [x1, y1, out]], [1, 0, 0]);
    quad([[x0, y1, out], [x1, y1, out], [x1, y1, 0], [x0, y1, 0]], [0, 1, 0]);
    quad([[x0, y0, 0], [x1, y0, 0], [x1, y0, out], [x0, y0, out]], [0, -1, 0]);
  }

  /** Closes an outline from above, or from below with `down`. */
  lid(outline: readonly P2[], y: number, tint = 0x4c4b48, down = false): void {
    if (!this.far) return;
    const { kit } = this;
    kit.use('concrete', tint);
    const n = down ? -1 : 1;
    const mid = kit.vertex(0, y, 0, 0, n, 0);
    const ids = outline.map(([a, b]) => kit.vertex(a, y, b, 0, n, 0));
    ids.forEach((id, i) => (down ? kit.face(mid, ids[(i + 1) % ids.length], id) : kit.face(mid, id, ids[(i + 1) % ids.length])));
  }

  /** A line of light along an outline. */
  halo(outline: readonly P2[], y: number, tint: number, glow: number, thick = 0.22): void {
    if (!this.far) return;
    const pts = [...outline, outline[0]].map(([a, b]): [number, number, number] => [a * 1.015, y, b * 1.015]);
    this.kit.line(pts, thick, tint, glow);
  }

  /** A name in Japanese on a wall that faces +z, one character under the other or side by side. */
  name(seed: number, many: number, x: number, y: number, z: number, size: number, tint: number, glow: number, down: boolean): void {
    if (!this.far) return;
    const { kit } = this;
    const said = word(seed, many);
    for (const [i, c] of said.entries()) {
      const [ox, oy] = down ? [x - size / 2, y - (i + 1) * size * 1.25] : [x + (i - said.length / 2) * size * 1.25, y - size];
      kit.use('polymer', tint, { glow });
      for (const s of strokesOf(c)) kit.tube(s.map(([a, b]): [number, number, number] => [ox + a * size, oy + b * size, z]), size * 0.045, 4);
    }
  }

  /** The cradle that window cleaners left hanging, with its work lamp on. */
  cradle(x: number, top: number, drop: number, z: number): void {
    if (!this.near) return;
    const kit = this.fine;
    const y = top - drop;
    kit.use('steel', 0x55585a);
    for (const s of [-1.7, 1.7]) {
      kit.tube([[x + s, y + 1.1, z + 0.35], [x + s, top + 1.6, z + 0.35]], 0.016, 4, 0, false);
      kit.box(x + s - 0.06, top + 1.5, z - 2.2, x + s + 0.06, top + 1.7, z + 0.45, 0.01);
    }
    kit.use('worn', 0xb5862a).box(x - 2, y, z, x + 2, y + 0.06, z + 0.7, 0.01);
    for (const [a, b] of [[z, z + 0.03], [z + 0.67, z + 0.7]]) {
      kit.box(x - 2, y, a, x + 2, y + 0.2, b, 0.005).box(x - 2, y + 1.06, a, x + 2, y + 1.11, b + 0.02, 0.005).box(x - 2, y + 0.6, a, x + 2, y + 0.63, b, 0.005);
      for (let k = 0; k <= 5; k++) kit.box(x - 2 + k * 0.79, y, a, x - 1.95 + k * 0.79, y + 1.1, b, 0.005);
    }
    kit.use('enamel', 0x8a8c8b).box(x - 1.95, y + 0.1, z + 0.12, x - 1.5, y + 0.75, z + 0.55, 0.03).box(x + 1.5, y + 0.1, z + 0.12, x + 1.95, y + 0.75, z + 0.55, 0.03);
    kit.use('polymer', 0x6a3a2c).spin([[0.13, 0], [0.16, 0.32], [0.15, 0.32], [0.12, 0.05]], x - 0.4, y + 0.06, z + 0.35, 10);
    kit.use('polymer', 0xffe2b0, { glow: 9 }).box(x + 0.5, y + 1.12, z + 0.1, x + 0.8, y + 1.3, z + 0.16, 0.01);
  }

  build(t: Tower): void {
    const { kit } = this;
    const rnd = dice(t.seed * 101 + 7);
    const plan = t.plan ?? PLANS[Math.floor(rnd() * PLANS.length)];
    const detail = t.detail ?? 1;
    const own = { x: t.x, z: t.z, w: t.wide, d: t.deep, h: t.high, y: t.y, plan, seed: t.seed, bare: t.bare };
    const parts = built(own);
    if (detail > 0) this.rims(parts);
    this.things(parts.things);
    const [w, d, ground] = [t.wide / 2, t.deep / 2, t.y ?? 0];
    const top = ground + t.high;
    const at = (part: number): number => ground + t.high * part;
    const hue = HUES[Math.floor(rnd() * HUES.length)];
    const loud = rnd();
    const mast = 10 + rnd() * 34;
    const id = t.seed * 7;
    const shop = { ...HEAVY, awake: 0.75 };
    // The rules know from the same numbers how far its front stands out.
    const front = STYLES[makeOf(own, plan)];
    kit.pen.dirt = 0.6;
    this.order(ownOf(t.x, t.seed, t.z));
    const whole = (o: readonly P2[], a: number, b: number, s: Style, k = 0): void => this.shaft(o, o, a, b, s, id + k, detail);
    const foot = (high: number): void => {
      this.gaps = t.gaps ?? [];
      whole(rect(w, d), ground, ground + high, shop, 1);
      this.gaps = [];
      this.lid(rect(w, d), ground + high);
    };
    if (plan === 'homes') {
      foot(16);
      const s = front;
      rnd();
      const o = wings(w, d, 0.45);
      whole(o, ground + 16, top, { ...s, wall: [0x8d8778, 0x7f8a86, 0x92806f, 0x76798a][Math.floor(rnd() * 4)] });
      this.lid(o, top);
      if (loud > 0.6 && !t.bare) this.name(id, 3, 0, top - 4, d + 0.6, 5, hue, 9, true);
    } else if (plan === 'stepped') {
      const s = front;
      rnd();
      const cuts: [number, number, number][] = [[0, 0.42, 1], [0.42, 0.72, 0.82], [0.72, 0.9, 0.62], [0.9, 1, 0.4]];
      for (const [i, [a, b, k]] of cuts.entries()) {
        const o = chamfer(w * k, d * k, Math.min(w, d) * 0.12);
        whole(o, at(a), at(b), s, i);
        this.lid(o, at(b));
        // A line of lamps lies on each ledge.
        if (i && loud > 0.35) this.halo(o, at(a) + 0.5, loud > 0.75 ? hue : 0xffc58a, 7, 0.16);
      }
    } else if (plan === 'drum') {
      const o = round(w, d, 24);
      whole(o, ground, top, front);
      rnd();
      this.lid(o, top);
      const crown = scaled(o, 0.8);
      this.shaft(crown, crown, top, top + 9, { ...FINE, awake: 1 }, id + 5, 0);
      this.lid(crown, top + 9);
      if (loud > 0.3) this.halo(o, top + 0.6, hue, 12);
    } else if (plan === 'twins') {
      const s = front;
      rnd();
      for (const [side, k] of [[-1, 1], [1, 0.9]] as const) {
        kit.put(side * w * 0.58, 0, 0, 0, () => {
          this.moved(side * w * 0.58, () => whole(rect(w * 0.42, d), ground, at(k), s, side));
          this.lid(rect(w * 0.42, d), at(k));
        });
      }
      if (this.far) kit.use('concrete', 0x2c2e31).box(-w * 0.17, ground, -d * 0.7, w * 0.17, at(0.86), d * 0.7, 0);
      // Lifts climb in the gap, and bridges cross it.
      kit.use('polymer', loud > 0.5 ? hue : 0xffe0b0, { glow: 7 });
      if (this.far) for (const x of [-0.12, 0.12]) kit.box(x * w - 0.12, ground + 6, d * 0.7, x * w + 0.12, at(0.85), d * 0.7 + 0.12, 0);
      for (const k of [0.3, 0.62]) {
        this.shaft(rect(w * 0.17, d * 0.86), rect(w * 0.17, d * 0.86), at(k), at(k) + 9, { ...FINE, awake: 1 }, id + 9, 0);
        this.lid(rect(w * 0.17, d * 0.86), at(k), 0x333333, true);
      }
    } else if (plan === 'spire') {
      // It leans in all the way up, and ends in a lantern.
      const o = chamfer(w, d, Math.min(w, d) * 0.28);
      const cuts = [[0, 1], [0.35, 0.93], [0.7, 0.74], [0.92, 0.45]];
      for (let i = 1; i < cuts.length; i++) this.shaft(scaled(o, cuts[i - 1][1]), scaled(o, cuts[i][1]), at(cuts[i - 1][0]), at(cuts[i][0]), { ...FINE, awake: 0.4 }, id + i, detail);
      const [neck, tip] = [scaled(o, 0.45), scaled(o, 0.06)];
      this.lid(neck, at(0.92));
      this.shaft(scaled(neck, 0.82), tip, at(0.92), top, { ...FINE, awake: 1.4, bay: 1.2, floor: 3 }, id + 8, 0);
      this.halo(neck, at(0.92) + 0.5, loud > 0.4 ? hue : 0xffe6c0, 11);
      if (this.far) kit.use('worn', 0x8a8f94).tube([[0, top, 0], [0, top + mast * 1.3, 0]], (k) => 0.7 - 0.6 * k, 6);
      if (this.far) kit.use('polymer', 0xff2b1c, { glow: 30, dirt: -1 }).box(-0.4, top + mast * 1.3, -0.4, 0.4, top + mast * 1.3 + 0.8, 0.4, 0);
    } else if (plan === 'stack') {
      // Boxes put on each other by somebody in a hurry. Each hangs over the one below.
      stackOf(own).forEach((q, i) => {
        const o = rect(q.w, q.d);
        kit.put(q.x, 0, q.z, 0, () => {
          this.moved(q.x, () => whole(o, q.y0 + 2.5, q.y1, STYLES[makeOfBlock(q)], i + 1), q.z);
          this.lid(o, q.y1);
          this.lid(o, q.y0 + 2.5, 0x2a2a2a, true);
          if (this.far) kit.use('concrete', 0x232528).box(-q.w * 0.8, q.y0, -q.d * 0.8, q.w * 0.8, q.y0 + 2.5, q.d * 0.8, 0);
          if (loud > 0.55 && !(i % 2)) this.halo(o, q.y0 + 2.4, hue, 8, 0.16);
        });
      });
    } else {
      const frame = plan === 'frame';
      const o = frame ? rect(w, d) : chamfer(w, d, Math.min(w, d) * 0.18);
      const s = front;
      if (!frame) rnd();
      whole(o, ground, at(0.94), s);
      if (frame && this.far) {
        // Its bones are outside: crossed braces eight floors high.
        kit.use('worn', 0x4a4f55);
        const steps = Math.max(2, Math.round((t.high * 0.94) / 34));
        for (let i = 0; i < steps; i++) {
          const [a, b] = [ground + (t.high * 0.94 * i) / steps, ground + (t.high * 0.94 * (i + 1)) / steps];
          for (const side of [-1, 1]) for (const f of [-1, 1]) {
            kit.tube([[side * w, a, f * (d + 0.9)], [-side * w, b, f * (d + 0.9)]], 0.55, 4, 0, false);
            kit.tube([[f * (w + 0.9), a, side * d], [f * (w + 0.9), b, -side * d]], 0.55, 4, 0, false);
          }
          for (const f of [-1, 1]) kit.box(-w - 1, b - 0.5, f * (d + 0.9) - 0.4, w + 1, b + 0.5, f * (d + 0.9) + 0.4, 0).box(f * (w + 0.9) - 0.4, b - 0.5, -d - 1, f * (w + 0.9) + 0.4, b + 0.5, d + 1, 0);
        }
      }
      // A plant floor behind louvers, then a screen of blades around the roof.
      this.louvers(o, at(0.94), top, s.metal);
      this.lid(o, top);
      if (loud > 0.45) this.name(id, 4, 0, top - 1.2, d + 0.9, t.high * 0.028 + 2.4, hue, 10, false);
      // Dim enough to keep their color: at 9 they burned white, and outshone the roof next door.
      if (loud > 0.8 && this.far) for (const [a, b] of o) kit.use('polymer', hue === 0xffffff ? 0x2f9dff : hue, { glow: 3.2 }).box(a * 1.01 - 0.14, at(0.3), b * 1.01 - 0.14, a * 1.01 + 0.14, at(0.93), b * 1.01 + 0.14, 0);
      if (detail > 0) for (const side of [0, 180]) kit.put(0, 0, 0, side, () => this.cradle((rnd() - 0.5) * w * 0.8, top, t.high * (0.25 + rnd() * 0.6), d + 1.35));
    }
  }

  louvers(o: readonly P2[], y0: number, y1: number, tint: number): void {
    if (!this.far) return;
    o.forEach((a, i) => {
      const b = o[(i + 1) % o.length];
      this.windows.pane([...a], [...b], y0, y1, { bay: 3, floor: 3, kind: 2, seed: 1, awake: 0, far: 1, wall: tint });
    });
  }

  /** Windows don't follow the kit's own moves, so shift them by hand. */
  moved(x: number, what: () => void, z = 0): void {
    const old = this.windows.at;
    const a = (old[2] * Math.PI) / 180;
    this.windows.at = [old[0] + x * Math.cos(a) + z * Math.sin(a), old[1] - x * Math.sin(a) + z * Math.cos(a), old[2]];
    what();
    this.windows.at = old;
  }
}

/** Steel, concrete and lamps of the skyline, drawn without any textures but the rain's. */
export function stuff(uniforms: Record<string, IUniform>): ShaderMaterial {
  return new ShaderMaterial({
    glslVersion: GLSL3, uniforms,
    vertexShader: 'in vec4 pen, tint; out vec3 vWorld, vN; out vec4 vPen, vTint; void main() { vPen = pen; vTint = tint; vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (w.xyz - cameraPosition), 1.0); }',
    fragmentShader: /* glsl */ `${base(true)} in vec3 vWorld, vN; in vec4 vPen, vTint;
      void main() {
        vec3 n = normalize(vN), tone = pow(vTint.rgb, vec3(2.2)), from, mean;
        vec2 at = abs(n.y) > 0.6 ? vWorld.xz : vec2(vWorld.x + vWorld.z, vWorld.y);
        vec4 weather = texture(rain, at / 11.0); weather.rgb *= weather.rgb;
        vec3 c = tone * step(vPen.w, 0.01) * (1.0 - 0.45 * weather.r - 0.35 * weather.g) * (lit(vWorld, n, from, mean) + sunOn(vWorld, n));
        float blink = vPen.z < -0.5 ? smoothstep(0.5, 0.62, abs(fract(seconds * 0.55 + dot(vWorld.xz, vec2(0.013, 0.027))) - 0.5) * 2.0) : 1.0;
        // A bad contact stutters.
        if (vPen.z < -1.5) blink = value(vec2(seconds * 13.0 + dot(floor(vWorld.xz), vec2(3.7, 9.1)), 0.5), ivec2(9999), 5) > 0.24 ? 1.0 : 0.12;
        if (vPen.w > 0.01 && (vPen.z > -0.5 || vPen.z < -1.5)) tone = wakeLoud(tone, vTint.a);
        c += tone * vPen.w * blink;
        result = vec4(hazed(c, vWorld, cameraPosition), 1.0);
      }`,
  });
}

export interface City {
  /** What everything drawn with a kit is made of, for things that keep meshes of their own. */
  readonly stuff: ShaderMaterial;
  /** The next look builds all details around at once, as after a jump. */
  rush: () => void;
  object: Group;
  /** Lets lamps blink, televisions flicker and clouds drift. */
  update(seconds: number): void;
  /** Brings out the edges of what is near `eye`. With `seen`, only of what is in view or lies in a wet ground at the height `mirror`. */
  look(eye: Vector3, seen?: Frustum | null, mirror?: number): void;
  /** Takes the picture that the windows mirror, from `from`, `side` pixels wide, or only one of its six faces again. Hide first what shouldn't be in it. */
  lookAround(renderer: WebGLRenderer, scene: Scene, from: Vector3, side: number, face?: number): Texture;
  /** How much is drawn: 0 plain, 1 usual, 2 everything. */
  level(much: number): void;
  /** Builds another part of the city, one house for every step, and shows it once it's whole. What comes back takes it away again. */
  add(towers: readonly Tower[], houses: readonly House[], others?: readonly Other[]): Generator<void, () => void>;
  /** What was copied onto the fronts, and how often. */
  sums(): { part: string; copies: number; triangles: number }[];
  dispose(): void;
}
/** Anything else that is built from the same parts: its ball, and what draws it with the pens of a builder. */
export interface Other { x: number; y: number; z: number; r: number; make: (b: Builder) => void }
export interface More {
  /** Real surfaces. Without them, everything is plain paint. */
  photos?: Photos;
  /** Signs and screens that throw their color on the walls. */
  glows?: readonly Glow[];
  /** Houses between the towers. */
  houses?: readonly House[];
  /** Builds the details of a house only when somebody comes near it, as a city needs that is larger than one can see. */
  grows?: boolean;
  /** Hears of every new mesh of windows, for whoever furnishes rooms behind them. What it gives back runs when they go. */
  walls?: (windows: BufferGeometry) => () => void;
}
/** Something that gets its details when you are near: its ball, its outline in the large mesh, and what stands there instead of it. */
interface Plot { x: number; y: number; z: number; r: number; make: () => void; from: number; many: number; now: { fine: Mesh | null; cells: CellSet } | null }
/** Details come this much before they are seen, and go this much later, in meters. */
const EARLY = 40, LATE = 90;
/** How long one frame may build, in milliseconds. */
const SPARE = 5;
/** How far every edge is drawn, and how far off posts, sills and balconies are real. In meters. */
const REACH: readonly [near: number, mid: number][] = [[16, 60], [40, 180], [120, 420]];

/** Towers and houses that come and go together. */
interface Quarter { plots: Plot[]; meshes: Mesh[]; cells: CellSet; show: (p: Plot, on: boolean) => void; b: Builder }

/** Builds the towers. The sky they stand in comes along unless `sky` is false. */
export function growCity(renderer: WebGLRenderer, towers: readonly Tower[], sky = true, more: More = {}): City {
  const rain = growRain(renderer);
  const glows = (more.glows ?? []).slice(0, MOST_GLOWS);
  const uniforms: Record<string, IUniform> = { ...mileUniforms, rain: { value: rain.texture }, seconds: { value: 0 }, reach: { value: 0 }, reaches: { value: new Vector2() }, city: { value: null }, cityAt: { value: new Vector4() }, ...glowUniforms(glows) };
  const copies = new Copies(PARTS, fabric(uniforms, true, more.photos));
  const plain = fabric(uniforms, false, more.photos);
  const glass = windowGlass(uniforms, true);
  const object = new Group();
  const quarters = new Set<Quarter>();
  /** Builds a part of the city in small steps, one house or tower each. */
  function* raise(some: readonly Tower[], houses: readonly House[], grows: boolean, others: readonly Other[] = []): Generator<void, Quarter> {
    const b = new Builder(new Cells(glows));
    const plots: Plot[] = [];
    const grow = (x: number, z: number, r: number, y: number, close: boolean, make: () => void): void => {
      [b.far, b.near] = [true, close && !grows];
      // Whoever gets everything now needs no outline of it.
      const rough = b.rough;
      if (b.near) b.rough = new Kit();
      const from = b.rough.size;
      make();
      if (close && grows) plots.push({ x, y, z, r, make, from, many: b.rough.size - from, now: null });
      b.rough = rough;
    };
    for (const t of some) {
      grow(t.x, t.z, Math.hypot(t.wide, t.deep, t.high) / 2, (t.y ?? 0) + t.high / 2, (t.detail ?? 1) > 0, () => b.at(t.x, t.z, t.turn ?? 0, () => b.build(t)));
      yield;
    }
    for (const h of houses) {
      const [x, z] = [(h.x0 + h.x1) / 2, (h.z0 + h.z1) / 2];
      grow(x, z, Math.hypot(h.x1 - h.x0, h.z1 - h.z0, h.top) / 2, h.top / 2, true, () => {
        b.at(x, z, 0, () => b.house(h));
        // Their roofs are measured from the map's own middle.
        b.at(0, 0, 0, () => b.things(h.things));
      });
      yield;
    }
    for (const { x, y, z, r, make } of others) {
      grow(x, z, r, y, true, () => make(b));
      yield;
    }
    const meshes = [new Mesh(b.windows.geometry(), glass)];
    yield;
    meshes.push(new Mesh(b.kit.geometry(), plain));
    yield;
    const outlines = new Mesh(b.rough.geometry(), plain);
    meshes.push(outlines);
    if (b.fine.count) meshes.push(new Mesh(b.fine.geometry(), plain));
    const index = outlines.geometry.index!;
    const whole = grows ? index.array.slice() : null;
    const show = ({ from, many }: Plot, on: boolean): void => {
      if (!many) return;
      if (on) index.array.set(whole!.subarray(from, from + many), from);
      else index.array.fill(0, from, from + many);
      index.addUpdateRange(from, many);
      index.needsUpdate = true;
    };
    // What was collected is in the meshes now.
    const cells = b.cells.pack();
    [b.windows, b.kit, b.rough] = [new Windows(), new Kit(), new Kit()];
    return { plots, meshes, cells, show, b };
  }
  const settle = (q: Quarter): (() => void) | undefined => {
    quarters.add(q);
    if (q.meshes.length) object.add(...q.meshes);
    copies.add(q.cells);
    return more.walls?.(q.meshes[0].geometry);
  };
  const raised = raise(towers, more.houses ?? [], !!more.grows);
  for (let step = raised.next(); ; step = raised.next()) if (step.done) { settle(step.value); break; }
  if (sky) object.add(cloudedSky(uniforms));
  object.add(copies.object);
  const away = (p: Plot, eye: Vector3): number => Math.hypot(p.x - eye.x, p.y - eye.y, p.z - eye.z) - p.r;
  const begin = (p: Plot, { b, show }: Quarter): void => {
    [b.far, b.near, b.cells, b.fine] = [false, true, new Cells(glows), new Kit()];
    p.make();
    const fine = b.fine.count ? new Mesh(b.fine.geometry(), plain) : null;
    if (fine) object.add(fine);
    p.now = { fine, cells: b.cells.pack() };
    copies.add(p.now.cells);
    show(p, false);
  };
  const end = (p: Plot, { show }: Quarter): void => {
    copies.remove(p.now!.cells);
    if (p.now!.fine) {
      object.remove(p.now!.fine);
      p.now!.fine.geometry.dispose();
    }
    p.now = null;
    show(p, true);
  };
  const last = new Vector3(1e9, 0, 0);
  let wanted: [p: Plot, q: Quarter][] = [];
  /** Something was built since the nearest houses were last picked. */
  let fresh = false;
  /** Brings the nearest houses their details, a little every frame. The first time it does all of them at once. */
  const tend = (eye: Vector3): void => {
    if (!more.grows) return;
    const jumped = last.distanceToSquared(eye) > 3600;
    if (jumped || fresh || last.distanceToSquared(eye) > 36) {
      fresh = false;
      last.copy(eye);
      const reach = uniforms.reach.value as number;
      wanted = [];
      for (const q of quarters) for (const p of q.plots) {
        if (!p.now) { if (away(p, eye) < reach + EARLY) wanted.push([p, q]); } else if (away(p, eye) > reach + LATE) end(p, q);
      }
      wanted.sort(([p], [q]) => away(q, eye) - away(p, eye));
    }
    const until = performance.now() + (jumped ? 1e5 : SPARE);
    while (wanted.length && performance.now() < until) begin(...wanted.pop()!);
  };
  let picture: WebGLCubeRenderTarget | null = null;
  let now = -1;
  const level = (much: number): void => {
    if (much === now) return;
    now = much;
    copies.far(...REACH[much]);
    uniforms.reach.value = REACH[much][1];
    uniforms.reaches.value.set(...REACH[much]);
    last.x = 1e9;
  };
  level(1);
  if (!more.grows) copies.look(new Vector3(0, 2, 0));
  return {
    object, level, stuff: plain,
    lookAround: (by, scene, from, side, face) => {
      const old = face !== undefined && picture?.width === side ? picture : null;
      const target = old ?? new WebGLCubeRenderTarget(side, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter });
      const camera = new CubeCamera(1, 1500, target);
      camera.position.copy(from);
      uniforms.city.value = null;
      uniforms.cityAt.value.set(0, 0, 0, 0);
      if (!old) picture?.dispose();
      picture = target;
      takeAround(by, scene, camera, old ? face : undefined);
      uniforms.city.value = target.texture;
      uniforms.cityAt.value.set(from.x, from.y, from.z, 1);
      return target.texture;
    },
    rush: () => void (last.x = 1e9),
    update: (seconds) => void (uniforms.seconds.value = seconds),
    look: (eye, seen, mirror) => {
      if (seen) tend(eye);
      copies.look(eye, seen, mirror);
    },
    sums: () => copies.sums,
    *add(some, houses, others = []) {
      const q = yield* raise(some, houses, true, others);
      const forget = settle(q);
      fresh = true;
      return () => {
        forget?.();
        quarters.delete(q);
        for (const p of q.plots) if (p.now) end(p, q);
        wanted = wanted.filter(([, o]) => o !== q);
        copies.remove(q.cells);
        for (const m of q.meshes) {
          object.remove(m);
          m.geometry.dispose();
        }
      };
    },
    dispose: () => {
      rain.dispose();
      copies.dispose();
      picture?.dispose();
      for (const m of object.children) if (m instanceof Mesh) m.geometry.dispose();
    },
  };
}
