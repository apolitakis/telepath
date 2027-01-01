import { CubeCamera, GLSL3, Group, HalfFloatType, LinearMipmapLinearFilter, Mesh, ShaderMaterial, Vector3, Vector4, WebGLCubeRenderTarget, type Frustum, type IUniform, type Scene, type Texture, type WebGLRenderer } from 'three';
import { cloudedSky } from './air.ts';
import { Cells, MOST_GLOWS, type Glow, type Wall } from './cells.ts';
import { fabric, glowUniforms, type Photos } from './fabric.ts';
import { dressFront, PARTS, type Make } from './fronts.ts';
import { base, windowGlass, Windows, type Front } from './glass.ts';
import { dice, Kit } from './kit.ts';
import { glyph } from './script.ts';
import { growRain } from './surfaces.ts';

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
}
export const PLANS = ['curtain', 'stepped', 'drum', 'twins', 'homes', 'spire', 'stack', 'frame'] as const;
export type Plan = (typeof PLANS)[number];

type P2 = [number, number];

/** How a tower's outside is built. */
interface Style {
  make: Make;
  bay: number;
  floor: number;
  kind: 0 | 1 | 3;
  awake: number;
  wall: number;
  /** Posts that stand out from the glass: every how many bays, how far, how wide. */
  post: [every: number, out: number, wide: number];
  /** The edge of every floor: every how many floors, how far out, how high. */
  slab: [every: number, out: number, high: number];
  metal: number;
}
const FINE: Style = { make: 'fine', bay: 1.5, floor: 4, kind: 0, awake: 0.42, wall: 0x2a3034, post: [1, 0.22, 0.07], slab: [1, 0.05, 0.22], metal: 0x5a5f64 };
const HEAVY: Style = { make: 'heavy', bay: 3, floor: 3.9, kind: 0, awake: 0.34, wall: 0x1d2024, post: [1, 0.75, 0.55], slab: [1, 0.35, 0.8], metal: 0x77736b };
const BLACK: Style = { make: 'black', bay: 1.5, floor: 4.1, kind: 0, awake: 0.26, wall: 0x14191d, post: [6, 1.1, 0.35], slab: [3, 0.25, 0.35], metal: 0x34383c };
const BANDS: Style = { make: 'bands', bay: 2, floor: 4.2, kind: 0, awake: 0.5, wall: 0x3a3530, post: [2, 0.4, 0.2], slab: [1, 0.6, 0.5], metal: 0x4b4640 };
const FLATS: Style = { make: 'flats', bay: 3.1, floor: 2.95, kind: 1, awake: 0.36, wall: 0x8d8778, post: [3, 0.5, 0.35], slab: [1, 0.06, 0.12], metal: 0x857f72 };
const SLABS: Style = { make: 'slabs', bay: 2.6, floor: 3, kind: 3, awake: 0.4, wall: 0x6f7674, post: [2, 0.25, 0.25], slab: [1, 0.9, 0.18], metal: 0x8b8b86 };

/** Closed outlines, counterclockwise from above when x is right and z comes toward you. */
const rect = (w: number, d: number): P2[] => [[-w, d], [w, d], [w, -d], [-w, -d]];
const chamfer = (w: number, d: number, c: number): P2[] => [[-w + c, d], [w - c, d], [w, d - c], [w, -d + c], [w - c, -d], [-w + c, -d], [-w, -d + c], [-w, d - c]];
const wings = (w: number, d: number, a: number): P2[] => [[-a * w, d], [a * w, d], [a * w, a * d], [w, a * d], [w, -a * d], [a * w, -a * d], [a * w, -d], [-a * w, -d], [-a * w, -a * d], [-w, -a * d], [-w, a * d], [-a * w, a * d]];
const round = (w: number, d: number, sides: number): P2[] => Array.from({ length: sides }, (_, i) => [Math.sin(((i + 0.5) / sides) * Math.PI * 2) * w, Math.cos(((i + 0.5) / sides) * Math.PI * 2) * d]);
const scaled = (o: P2[], k: number): P2[] => o.map(([x, z]) => [x * k, z * k]);

/** Neon that only lines an edge or spells a name. Every tower that has any gets one color of its own. */
const HUES = [0xff2f4e, 0xffa21f, 0x23d8ff, 0x3dff9a, 0xff5ad0, 0x5f8cff, 0xffe14a, 0xffffff, 0xff6a2a, 0xb08cff];

class Builder {
  readonly kit = new Kit();
  readonly windows = new Windows();
  readonly cells: Cells;
  constructor(cells: Cells) {
    this.cells = cells;
  }

  /** One stretch of tower between two outlines: windows, posts and floors. */
  shaft(low: P2[], high: P2[], y0: number, y1: number, s: Style, seed: number, detail: number): void {
    const { windows } = this;
    const floors = Math.max(1, Math.round((y1 - y0) / s.floor));
    const floor = (y1 - y0) / floors;
    const lean = low !== high;
    let u = 0;
    low.forEach((a, i) => {
      const b = low[(i + 1) % low.length];
      const [c, d] = [high[(i + 1) % high.length], high[i]];
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (long < 0.2) return;
      const bays = Math.max(1, Math.round(long / s.bay));
      const bay = long / bays;
      const [every, , wide] = s.post;
      const [often, , tall] = s.slab;
      // Seen from far off, the glass paints its own posts and floors. Nearby, copied parts stand in front of it.
      const front: Front = { bay, floor, kind: s.kind, seed: seed * 17 + (s.kind ? i : 0), awake: s.awake, far: 1, wall: s.wall, post: every === 1 || detail < 1 ? wide / bay : 0, slab: often === 1 || detail < 1 ? tall / floor : 0 };
      const rows = lean ? Math.ceil(floors / 4) : 1;
      for (let k = 0; k < rows; k++) {
        const at = (p: P2, q: P2, t: number): [number, number, number] => [p[0] + (q[0] - p[0]) * t, y0 + (y1 - y0) * t, p[1] + (q[1] - p[1]) * t];
        const [t0, t1] = [k / rows, (k + 1) / rows];
        windows.leaning(at(a, d, t0), at(b, c, t0), at(b, c, t1), at(a, d, t1), front, u, t0 * floors, bays, t0 * floors, t1 * floors);
      }
      if (detail > 0) {
        const wall = this.wall(a, b, y0, y1, floors, bays, front, u);
        if (lean) {
          const top = this.wall(d, c, y1, y1 + 1, 1, bays, front, u);
          wall.top = { o: top.o, x: top.x, floors };
        }
        dressFront(this.cells, wall, bays, floors, s.make, s.metal, s.wall, seed * 31 + i);
        this.corner(low, i, y0, y1, floors, s, lean ? high : null);
      }
      u += bays;
    });
  }

  /** The same wall in the world, for the parts that hang on it. */
  private wall(a: P2, b: P2, y0: number, y1: number, floors: number, bays: number, f: Front, u: number): Wall {
    const { at } = this.kit;
    const o = new Vector3(a[0], y0, a[1]).applyMatrix4(at);
    return { o, x: new Vector3(b[0], y0, b[1]).applyMatrix4(at).sub(o).divideScalar(bays), y: new Vector3(0, (y1 - y0) / floors, 0), seed: f.seed, awake: f.awake, kind: f.kind, u };
  }

  /** A post where two fronts meet, if they meet at an angle. */
  private corner(o: P2[], i: number, y0: number, y1: number, floors: number, s: Style, high: P2[] | null): void {
    const [p, a, b] = [o[(i + o.length - 1) % o.length], o[i], o[(i + 1) % o.length]];
    const [v, w] = [new Vector3(a[0] - p[0], 0, a[1] - p[1]).normalize(), new Vector3(b[0] - a[0], 0, b[1] - a[1]).normalize()];
    const turn = v.x * w.z - v.z * w.x;
    if (turn > -0.45) return;
    const square = turn < -0.95;
    const way = square ? w : v.clone().add(w).normalize();
    const size = { fine: 0.36, heavy: 1.06, black: 0.5, bands: 1.12, flats: 0.6, slabs: 0.3 }[s.make] * (square ? 1 : 0.8);
    const { at } = this.kit;
    const step = (y1 - y0) / floors;
    const x = way.clone().transformDirection(at).multiplyScalar(size);
    for (let j = 0; j < floors; j++) {
      const t = j / floors;
      const q = high ? [a[0] + (high[i][0] - a[0]) * t, a[1] + (high[i][1] - a[1]) * t] : a;
      const ledge = s.make === 'bands';
      const from = new Vector3(q[0], y0 + j * step - (ledge ? 0.22 : 0), q[1]).applyMatrix4(at);
      const up = new Vector3(0, ledge ? 0.52 : step, 0);
      if (high) up.add(new Vector3(high[i][0] - a[0], 0, high[i][1] - a[1]).divideScalar(floors).transformDirection(at).multiplyScalar(Math.hypot(high[i][0] - a[0], high[i][1] - a[1]) / floors));
      this.cells.add('corner', from, x, up, [i, j, 3, 0], s.make === 'flats' ? s.wall : s.metal, 2, [1, 1], size, true);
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

  /** Whether roofs get a parapet, which only matters where you can see one. */
  private edged = false;

  /** Closes an outline from above, or from below with `down`. */
  lid(outline: P2[], y: number, tint = 0x4c4b48, down = false): void {
    const { kit } = this;
    kit.use('concrete', tint);
    const n = down ? -1 : 1;
    const mid = kit.vertex(0, y, 0, 0, n, 0);
    const ids = outline.map(([a, b]) => kit.vertex(a, y, b, 0, n, 0));
    if (!down && this.edged) outline.forEach((a, i) => {
      const b = outline[(i + 1) % outline.length];
      const many = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2));
      const wall: Wall = { ...this.wall(a, b, y, y + 1, 1, many, { bay: 1, floor: 1, kind: 2, seed: 1, awake: 0, far: 1, wall: 0 }, 0) };
      for (let k = 0; k < many; k++) this.cells.hang('parapet', wall, k, 0, [1, 1], 0x6a6862);
    });
    ids.forEach((id, i) => (down ? kit.face(mid, ids[(i + 1) % ids.length], id) : kit.face(mid, id, ids[(i + 1) % ids.length])));
  }

  /** A line of light along an outline. */
  halo(outline: P2[], y: number, tint: number, glow: number, thick = 0.22): void {
    this.kit.use('polymer', tint, { glow });
    const pts = [...outline, outline[0]].map(([a, b]): [number, number, number] => [a * 1.015, y, b * 1.015]);
    this.kit.tube(pts, thick, 4, 0, false);
  }

  /** A name in the city's script on a wall that faces +z, one character under the other or side by side. */
  name(seed: number, many: number, x: number, y: number, z: number, size: number, tint: number, glow: number, down: boolean): void {
    const { kit } = this;
    for (let i = 0; i < many; i++) {
      const [ox, oy] = down ? [x - size / 2, y - (i + 1) * size * 1.25] : [x + (i - many / 2) * size * 1.25, y - size];
      kit.use('polymer', tint, { glow });
      for (const s of glyph(seed + i)) kit.tube(s.map(([a, b]): [number, number, number] => [ox + a * size, oy + b * size, z]), size * 0.045, 4);
    }
  }

  /** What gathers on a roof: machines, tanks, masts with dishes, red lamps for aircraft, and the crane that lowers the window cleaners. */
  machines(w: number, d: number, y: number, rnd: () => number, mast: number, detail: number): void {
    const { kit } = this;
    kit.use('concrete', 0x5c5c5a);
    const top = y + 4 + rnd() * 5;
    kit.box(-w * 0.55, y, -d * 0.45, w * 0.35, top, d * 0.5, 0);
    if (detail > 0) {
      kit.use('zinc', 0x8f9294);
      for (let i = 0; i < 8; i++) {
        const [a, b, s] = [(rnd() - 0.5) * w * 1.6, (rnd() - 0.5) * d * 1.6, 0.8 + rnd() * 2];
        const high = 1.4 + rnd() * 2;
        kit.use(i % 3 ? 'zinc' : 'enamel', [0x8f9294, 0x6d7a78, 0xa39f92][i % 3]).box(a - s, y + 0.3, b - s * 0.7, a + s, y + 0.3 + high, b + s * 0.7, 0.03);
        // Grilles on its long side, a fan on top, feet of steel.
        kit.use('steel', 0x4c4f51);
        for (let k = 0.3; k < high - 0.2; k += 0.22) kit.box(a - s * 0.85, y + 0.3 + k, b + s * 0.7, a + s * 0.85, y + 0.38 + k, b + s * 0.7 + 0.04, 0);
        kit.box(a - s, y, b - 0.1, a - s + 0.2, y + 0.3, b + 0.1, 0).box(a + s - 0.2, y, b - 0.1, a + s, y + 0.3, b + 0.1, 0);
        const r = s * 0.5;
        kit.use('worn', 0x55595a).spin([[r, 0], [r * 1.06, 0.35], [r, 0.38], [r * 0.94, 0.05], [0, 0.05]], a, y + 0.3 + high, b, 14);
        for (let k = 0; k < 4; k++) kit.put(a, y + 0.55 + high, b, k * 90 + i * 20, () => kit.box(0.05, 0, -0.09, r * 0.9, 0.03, 0.09, 0));
      }
      // Ducts cross the roof, pipes follow them, and a tank stands on legs.
      const from = (rnd() - 0.5) * d;
      kit.use('zinc', 0x9a9d9f).box(-w * 0.9, y + 0.6, from - 0.5, w * 0.7, y + 1.5, from + 0.5, 0.03).box(w * 0.7, y, from - 0.55, w * 0.7 + 1.1, y + 1.55, from + 0.55, 0.03);
      for (let k = -0.8; k < 0.7; k += 0.16) kit.box(w * k - 0.05, y + 0.56, from - 0.55, w * k + 0.05, y + 1.54, from + 0.55, 0);
      for (let k = 0; k < 3; k++) kit.use(k ? 'worn' : 'rust', 0x777a7a).tube([[-w * 0.9, y + 0.3, from + 0.9 + k * 0.3], [w * 0.8, y + 0.3, from + 0.9 + k * 0.3], [w * 0.8, y + 2.4, from + 0.9 + k * 0.3]], 0.09, 6, 0.3);
      const [tx, tz, tr] = [w * 0.55 * (rnd() > 0.5 ? 1 : -1), -d * 0.55, 1.4 + rnd()];
      kit.use('worn', 0x7d7465).spin([[0, 4.9], [tr, 4.3], [tr * 1.02, 4.25], [tr, 4.2], [tr, 1.9], [tr * 0.9, 1.8], [0, 1.8]], tx, y, tz, 20);
      kit.use('rust');
      for (const h of [2.4, 3.1, 3.8]) kit.spin([[tr, h], [tr + 0.05, h + 0.03], [tr + 0.05, h + 0.09], [tr, h + 0.12]], tx, y, tz, 20);
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) kit.tube([[tx + a * tr * 0.65, y, tz + b * tr * 0.65], [tx + a * tr * 0.6, y + 1.9, tz + b * tr * 0.6]], 0.09, 4, 0, false).tube([[tx + a * tr * 0.65, y, tz + b * tr * 0.65], [tx - b * tr * 0.6, y + 1.8, tz + a * tr * 0.6]], 0.03, 4, 0, false);
      // Aerials on poles at the edge, where the street can see them.
      for (let k = 0; k < 5; k++) {
        const [s, t, high] = [k % 2 ? 1 : -1, (rnd() - 0.5) * 1.7, 3 + rnd() * 4];
        const [a, b] = k < 3 ? [t * w, s * d * 0.97] : [s * w * 0.97, t * d];
        kit.use('zinc', 0x8b8e90).tube([[a, y, b], [a, y + high, b]], 0.06, 6);
        for (let q = 0; q < 3; q++) kit.put(a, y + high - 1.9, b, q * 120 + k * 31, () => kit.use('enamel', 0xb9b9b2).box(-0.15, 0, 0.16, 0.15, 1.6, 0.3, 0.02).use('steel', 0x6b6d6f).box(-0.03, 0.7, 0, 0.03, 0.8, 0.17, 0));
        if (k % 2) kit.put(a, y + high * 0.45, b, rnd() * 360, () => kit.use('enamel', 0xc4c2b8).put(0, 0, 0.35, 0, () => kit.spin([[0, 0], [0.45, 0.07], [0.8, 0.25], [0.82, 0.25], [0.45, 0.03], [0, -0.03]], 0, 0, 0, 18), 70));
      }
      const side = rnd() > 0.5 ? 1 : -1;
      kit.use('worn', 0x9a8f7a);
      kit.box(side * w * 0.5 - 1, y, d * 0.4, side * w * 0.5 + 1, y + 3.5, d * 0.4 + 2, 0);
      kit.tube([[side * w * 0.5, y + 3.3, d * 0.4 + 1], [side * w * 0.8, y + 6.5, d * 0.9], [side * w * 0.95, y + 5.6, d + 2.6]], 0.28, 5);
      kit.use('concrete', 0x5c5c5a);
      for (const s of [-1, 1]) {
        kit.box(-w, y, s * d - 0.2, w, y + 1.3, s * d + 0.2, 0).box(s * w - 0.2, y, -d, s * w + 0.2, y + 1.3, d, 0);
      }
    }
    const [mx, tip] = [-w * 0.1, top + mast];
    if (mast > 4) {
      kit.use('worn', 0x7a3a30);
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) kit.tube([[mx + a * 1.2, top, b * 1.2], [mx, tip, 0]], 0.16, 4, 0, false);
      if (detail > 0) for (let h = 2; h < mast - 3; h += 2.6) {
        const r = 1.2 * (1 - h / mast);
        kit.box(mx - r, top + h, -r, mx + r, top + h + 0.14, r, 0);
      }
    }
    // A pen with negative dirt blinks.
    kit.use('polymer', 0xff2b1c, { glow: 30, dirt: -1 });
    kit.box(mx - 0.4, tip, -0.4, mx + 0.4, tip + 0.8, 0.4, 0);
    kit.use('polymer', 0xff2b1c, { glow: 22, dirt: 0 });
    for (const [a, b] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) kit.box(a * w - 0.25, y + 1.3, b * d - 0.25, a * w + 0.25, y + 1.8, b * d + 0.25, 0);
  }

  /** The cradle that window cleaners left hanging, with its work lamp on. */
  cradle(x: number, top: number, drop: number, z: number): void {
    const { kit } = this;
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
    this.edged = detail > 0;
    const [w, d, ground] = [t.wide / 2, t.deep / 2, t.y ?? 0];
    const top = ground + t.high;
    const at = (part: number): number => ground + t.high * part;
    const hue = HUES[Math.floor(rnd() * HUES.length)];
    const loud = rnd();
    const mast = 10 + rnd() * 34;
    const id = t.seed * 7;
    const shop = { ...HEAVY, awake: 0.75 };
    kit.pen.dirt = 0.6;
    const whole = (o: P2[], a: number, b: number, s: Style, k = 0): void => this.shaft(o, o, a, b, s, id + k, detail);
    const foot = (high: number): void => {
      whole(rect(w, d), ground, ground + high, shop, 1);
      this.lid(rect(w, d), ground + high);
    };
    if (plan === 'homes') {
      foot(16);
      const s = rnd() > 0.5 ? FLATS : SLABS;
      const o = wings(w, d, 0.45);
      whole(o, ground + 16, top, { ...s, wall: [0x8d8778, 0x7f8a86, 0x92806f, 0x76798a][Math.floor(rnd() * 4)] });
      if (t.bare) this.edged = false;
      this.lid(o, top);
      if (!t.bare) this.machines(w * 0.4, d * 0.4, top, rnd, mast * 0.5, detail);
      if (loud > 0.6 && !t.bare) this.name(id, 3, 0, top - 4, d + 0.6, 5, hue, 9, true);
    } else if (plan === 'stepped') {
      const s = rnd() > 0.4 ? HEAVY : BANDS;
      const cuts: [number, number, number][] = [[0, 0.42, 1], [0.42, 0.72, 0.82], [0.72, 0.9, 0.62], [0.9, 1, 0.4]];
      for (const [i, [a, b, k]] of cuts.entries()) {
        const o = chamfer(w * k, d * k, Math.min(w, d) * 0.12);
        whole(o, at(a), at(b), s, i);
        this.lid(o, at(b));
        // A line of lamps lies on each ledge.
        if (i && loud > 0.35) this.halo(o, at(a) + 0.5, loud > 0.75 ? hue : 0xffc58a, 7, 0.16);
      }
      this.machines(w * 0.3, d * 0.3, top, rnd, mast * 1.5, detail);
    } else if (plan === 'drum') {
      const o = round(w, d, detail > 1 ? 36 : 24);
      whole(o, ground, top, rnd() > 0.5 ? BANDS : FINE);
      this.lid(o, top);
      const crown = scaled(o, 0.8);
      this.shaft(crown, crown, top, top + 9, { ...FINE, awake: 1 }, id + 5, 0);
      this.lid(crown, top + 9);
      if (loud > 0.3) this.halo(o, top + 0.6, hue, 12);
      this.machines(w * 0.45, d * 0.45, top + 9, rnd, mast, detail);
    } else if (plan === 'twins') {
      const s = rnd() > 0.5 ? FINE : BLACK;
      for (const [side, k] of [[-1, 1], [1, 0.9]] as const) {
        kit.put(side * w * 0.58, 0, 0, 0, () => {
          this.moved(side * w * 0.58, () => whole(rect(w * 0.42, d), ground, at(k), s, side));
          this.lid(rect(w * 0.42, d), at(k));
          this.machines(w * 0.36, d * 0.8, at(k), rnd, side < 0 ? mast : 0, detail);
        });
      }
      kit.use('concrete', 0x2c2e31).box(-w * 0.17, ground, -d * 0.7, w * 0.17, at(0.86), d * 0.7, 0);
      // Lifts climb in the gap, and bridges cross it.
      kit.use('polymer', loud > 0.5 ? hue : 0xffe0b0, { glow: 7 });
      for (const x of [-0.12, 0.12]) kit.box(x * w - 0.12, ground + 6, d * 0.7, x * w + 0.12, at(0.85), d * 0.7 + 0.12, 0);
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
      kit.use('worn', 0x8a8f94).tube([[0, top, 0], [0, top + mast * 1.3, 0]], (k) => 0.7 - 0.6 * k, 6);
      kit.use('polymer', 0xff2b1c, { glow: 30, dirt: -1 }).box(-0.4, top + mast * 1.3, -0.4, 0.4, top + mast * 1.3 + 0.8, 0.4, 0);
    } else if (plan === 'stack') {
      // Boxes put on each other by somebody in a hurry. Each hangs over the one below.
      let y = ground;
      let i = 0;
      while (y < top - 12) {
        const h = Math.min(top - y, t.high * (0.12 + rnd() * 0.16));
        const [k, ox, oz] = [0.68 + rnd() * 0.3, (rnd() - 0.5) * w * 0.35, (rnd() - 0.5) * d * 0.35];
        const s = [FINE, HEAVY, SLABS, BLACK][Math.floor(rnd() * 4)];
        const o = rect(w * k, d * k);
        const [from, own] = [y, ++i];
        kit.put(ox, 0, oz, 0, () => {
          this.moved(ox, () => whole(o, from + 2.5, from + h, s, own), oz);
          this.lid(o, from + h);
          this.lid(o, from + 2.5, 0x2a2a2a, true);
          kit.use('concrete', 0x232528).box(-w * k * 0.8, from, -d * k * 0.8, w * k * 0.8, from + 2.5, d * k * 0.8, 0);
          if (loud > 0.55 && own % 2) this.halo(o, from + 2.4, hue, 8, 0.16);
        });
        y += h;
      }
      kit.put(0, 0, 0, 0, () => this.machines(w * 0.5, d * 0.5, y, rnd, mast, detail));
    } else {
      const frame = plan === 'frame';
      const o = frame ? rect(w, d) : chamfer(w, d, Math.min(w, d) * 0.18);
      const s = frame ? BLACK : [FINE, BANDS, HEAVY][Math.floor(rnd() * 3)];
      whole(o, ground, at(0.94), s);
      if (frame) {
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
      if (loud > 0.8) for (const [a, b] of o) kit.use('polymer', hue === 0xffffff ? 0x2f9dff : hue, { glow: 3.2 }).box(a * 1.01 - 0.14, at(0.3), b * 1.01 - 0.14, a * 1.01 + 0.14, at(0.93), b * 1.01 + 0.14, 0);
      this.machines(w * 0.8, d * 0.8, top, rnd, mast, detail);
      if (detail > 0) for (const side of [0, 180]) kit.put(0, 0, 0, side, () => this.cradle((rnd() - 0.5) * w * 0.8, top, t.high * (0.25 + rnd() * 0.6), d + 1.35));
    }
  }

  louvers(o: P2[], y0: number, y1: number, tint: number): void {
    o.forEach((a, i) => {
      const b = o[(i + 1) % o.length];
      this.windows.pane(a, b, y0, y1, { bay: 3, floor: 3, kind: 2, seed: 1, awake: 0, far: 1, wall: tint });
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
    vertexShader: 'in vec4 pen, tint; out vec3 vWorld, vN; out vec4 vPen, vTint; void main() { vPen = pen; vTint = tint; vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */ `${base(true)} in vec3 vWorld, vN; in vec4 vPen, vTint;
      void main() {
        vec3 n = normalize(vN), tone = pow(vTint.rgb, vec3(2.2)), from, mean;
        vec2 at = abs(n.y) > 0.6 ? vWorld.xz : vec2(vWorld.x + vWorld.z, vWorld.y);
        vec4 weather = texture(rain, at / 11.0); weather.rgb *= weather.rgb;
        vec3 c = tone * step(vPen.w, 0.01) * (1.0 - 0.45 * weather.r - 0.35 * weather.g) * lit(vWorld, n, from, mean);
        float blink = vPen.z < -0.5 ? smoothstep(0.5, 0.62, abs(fract(seconds * 0.55 + dot(vWorld.xz, vec2(0.013, 0.027))) - 0.5) * 2.0) : 1.0;
        // A bad contact stutters.
        if (vPen.z < -1.5) blink = value(vec2(seconds * 13.0 + dot(floor(vWorld.xz), vec2(3.7, 9.1)), 0.5), ivec2(9999), 5) > 0.24 ? 1.0 : 0.12;
        c += tone * vPen.w * blink;
        result = vec4(hazed(c, vWorld, cameraPosition), 1.0);
      }`,
  });
}

export interface City {
  object: Group;
  /** Lets lamps blink, televisions flicker and clouds drift. */
  update(seconds: number): void;
  /** Brings out the edges of what is near `eye`. With `seen`, only of what is in view or lies in a wet ground at the height `mirror`. */
  look(eye: Vector3, seen?: Frustum | null, mirror?: number): void;
  /** Takes the picture that the windows mirror, from `from`, `side` pixels wide. Hide first what shouldn't be in it. */
  lookAround(renderer: WebGLRenderer, scene: Scene, from: Vector3, side: number): Texture;
  /** How much is drawn: 0 plain, 1 usual, 2 everything. */
  level(much: number): void;
  /** What was copied onto the fronts, and how often. */
  sums(): { part: string; copies: number; triangles: number }[];
  dispose(): void;
}
export interface More {
  /** Real surfaces. Without them, everything is plain paint. */
  photos?: Photos;
  /** Signs and screens that throw their color on the walls. */
  glows?: readonly Glow[];
}
/** How far every edge is drawn, and how far off posts, sills and balconies are real. In meters. */
const REACH: readonly [near: number, mid: number][] = [[16, 60], [40, 180], [90, 320]];

/** Builds the towers. The sky they stand in comes along unless `sky` is false. */
export function growCity(renderer: WebGLRenderer, towers: readonly Tower[], sky = true, more: More = {}): City {
  const rain = growRain(renderer);
  const glows = (more.glows ?? []).slice(0, MOST_GLOWS);
  const uniforms: Record<string, IUniform> = { rain: { value: rain.texture }, seconds: { value: 0 }, reach: { value: 0 }, city: { value: null }, cityAt: { value: new Vector4() }, ...glowUniforms(glows) };
  const b = new Builder(new Cells(PARTS, glows));
  for (const t of towers) {
    b.windows.at = [t.x, t.z, t.turn ?? 0];
    b.kit.put(t.x, 0, t.z, t.turn ?? 0, () => b.build(t));
  }
  const object = new Group();
  for (const [g, m] of [[b.windows.geometry(), windowGlass(uniforms, true)], [b.kit.geometry(), fabric(uniforms, false, more.photos)]] as const) object.add(new Mesh(g, m));
  if (sky) object.add(cloudedSky(uniforms));
  const copies = b.cells.finish(fabric(uniforms, true, more.photos));
  object.add(copies.object);
  let picture: WebGLCubeRenderTarget | null = null;
  let now = -1;
  const level = (much: number): void => {
    if (much === now) return;
    now = much;
    copies.far(...REACH[much]);
    uniforms.reach.value = REACH[much][1];
  };
  level(1);
  copies.look(new Vector3(0, 2, 0));
  return {
    object, level,
    lookAround: (by, scene, from, side) => {
      const target = new WebGLCubeRenderTarget(side, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter });
      const camera = new CubeCamera(1, 1500, target);
      camera.position.copy(from);
      uniforms.city.value = null;
      uniforms.cityAt.value.set(0, 0, 0, 0);
      picture?.dispose();
      picture = target;
      camera.update(by, scene);
      uniforms.city.value = target.texture;
      uniforms.cityAt.value.set(from.x, from.y, from.z, 1);
      return target.texture;
    },
    update: (seconds) => void (uniforms.seconds.value = seconds),
    look: (eye, seen, mirror) => copies.look(eye, seen, mirror),
    sums: () => copies.sums,
    dispose: () => {
      rain.dispose();
      copies.dispose();
      picture?.dispose();
      for (const m of object.children) if (m instanceof Mesh) m.geometry.dispose();
    },
  };
}
