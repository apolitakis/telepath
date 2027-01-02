import {
  BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, FrontSide, GLSL3, Group, InstancedBufferAttribute, InstancedBufferGeometry, Matrix4, Mesh, ShaderMaterial, Sphere, Vector3, type IUniform, type Texture, type Vector4,
} from 'three';
import { Mason, type Shape } from '../../tools/landmarks/mason.ts';
import { along, filling, SHAFT, type Entrance, type Front, type Lift } from '../content/entrances.ts';
import { BASE, clear, field, shared, solid } from '../landmarks/material.ts';
import type { Door } from '../sim/solid.ts';
import type { World } from '../sim/world.ts';

/**
 * Doors one can open and elevators one can take. Built when the game starts from the same numbers that say what blocks the way, and made of what the
 * landmarks are made of, so that each stands in the light of its own tower. Wherever one can go in, a strip of light lies over the door.
 */

/** What a place among the landmarks knows of its light, once that landmark is there. Anywhere else it's the city's. */
export type Home = (lot: string | undefined) => Record<string, IUniform> | undefined;

const RAD = Math.PI / 180, WIDE_OPEN = 1.62;
const DARK = 0x1c1e21;

/** Shapes as the landmarks' material reads them. */
function geometry(s: Shape): BufferGeometry {
  const g = new BufferGeometry(), n = s.count;
  const norm = new Int8Array(n * 4);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) norm[i * 4 + k] = Math.round(s.normal[i * 3 + k] * 127); norm[i * 4 + 3] = s.kind[i]; }
  g.setAttribute('position', new BufferAttribute(new Float32Array(s.position), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(s.uv), 2));
  g.setAttribute('norm', new BufferAttribute(norm, 4, true));
  g.setAttribute('pen', new BufferAttribute(new Uint8Array(s.pen), 4, true));
  g.setAttribute('tint', new BufferAttribute(new Uint8Array(s.tint), 4, true));
  g.setIndex(s.index);
  return g;
}
const draw = (what: (m: Mason) => void): { body: Shape; panes: Shape } => { const m = new Mason(); what(m); return { body: m.shape, panes: m.panes }; };

/** Copies of a shape, each with its own place. */
function copies(g: BufferGeometry, at: readonly Matrix4[]): InstancedBufferGeometry {
  const q = new InstancedBufferGeometry();
  q.index = g.index;
  for (const [k, a] of Object.entries(g.attributes)) q.setAttribute(k, a as BufferAttribute);
  for (let r = 0; r < 3; r++) q.setAttribute(`row${r}`, new InstancedBufferAttribute(new Float32Array(at.length * 4), 4).setUsage(DynamicDrawUsage));
  q.setAttribute('paint', new InstancedBufferAttribute(new Uint8Array(at.length * 4).map((_, i) => (i % 4 === 3 ? (i * 37) % 256 : 255)), 4, true));
  q.instanceCount = at.length;
  at.forEach((m, i) => place(q, i, m));
  return q;
}
function place(g: InstancedBufferGeometry, i: number, { elements: e }: Matrix4): void {
  for (let r = 0; r < 3; r++) { const a = g.attributes[`row${r}`] as InstancedBufferAttribute; a.setXYZW(i, e[r], e[4 + r], e[8 + r], e[12 + r]); a.needsUpdate = true; }
}

/** One leaf of a glass door, from its hinge along x: slim steel around a pane, a rail at the foot that shoes may hit, and a long handle on both sides. */
function glassLeaf(m: Mason, wide: number, high: number, metal: number): void {
  const [s, top, foot, d] = [0.055, 0.075, 0.2, 0.024];
  m.use('steel', metal, { dirt: 0.06 });
  m.box(0.008, 0.012, -d, s, high - 0.008, d, 0.004).box(wide - s, 0.012, -d, wide - 0.006, high - 0.008, d, 0.004);
  m.box(s, high - top, -d, wide - s, high - 0.008, d, 0.004).box(s, 0.012, -d, wide - s, foot, d, 0.004);
  m.use('painted', DARK, { dirt: 0 }).box(s, foot, -0.008, s + 0.006, high - top, 0.008, 0).box(wide - s - 0.006, foot, -0.008, wide - s, high - top, 0.008, 0);
  const x = wide - 0.13, [y0, y1] = [0.62, Math.min(1.78, high - 0.3)];
  m.use('steel', 0xd4d6d8, { dirt: 0.02, rough: 0.55 });
  for (const z of [-1, 1]) {
    m.tube([[x, y0, z * 0.085], [x, y1, z * 0.085]], 0.0165, 12);
    for (const y of [y0 + 0.12, y1 - 0.12]) m.tube([[x, y, 0], [x, y, z * 0.085]], 0.009, 8);
  }
  // A band of dots at the height of the eyes, so that nobody walks into the pane.
  m.use('paint', 0xe8eaec, { dirt: 0 });
  for (let u = s + 0.06; u < wide - s - 0.03; u += 0.075) m.box(u - 0.011, 1.5, -0.007, u + 0.011, 1.522, 0.007, 0);
  m.pane([s, foot, 0], [wide - s, foot, 0], [wide - s, high - top, 0], [s, high - top, 0]);
}
/** A leaf of a back door: folded steel or wood, with a lever, a lock and a plate where people kick it. */
function plainLeaf(m: Mason, wide: number, high: number, tint: number, metal: number, locked: boolean): void {
  m.use('paint', tint, { dirt: 0.35, rough: 1.1 }).box(0.01, 0.012, -0.025, wide - 0.008, high - 0.01, 0.025, 0.004);
  for (const z of [-1, 1]) {
    for (const [y0, y1] of [[0.42, 1.0], [1.14, high - 0.16]]) m.use('paint', tint, { dirt: 0.5, rough: 1.1 }).box(0.13, y0, z * 0.025, wide - 0.13, y1, z * 0.032, 0.006);
    m.use('steel', 0x8c9094, { dirt: 0.25 }).box(0.05, 0.05, z * 0.025, wide - 0.05, 0.3, z * 0.0285, 0.001);
    const x = wide - 0.085;
    m.use('steel', metal, { dirt: 0.08 }).box(x - 0.028, 0.93, z * 0.025, x + 0.028, 1.17, z * 0.034, 0.003);
    m.tube([[x, 1.06, z * 0.03], [x, 1.06, z * 0.08], [x - 0.125, 1.06, z * 0.08]], 0.0105, 8, 0.02);
    m.light(locked ? 0xff3020 : 0x40ff90, 3).box(x - 0.008, 1.13, z * 0.034, x + 0.008, 1.145, z * 0.036, 0);
  }
  for (const y of [0.25, high / 2, high - 0.25]) m.use('steel', 0x9a9ea2, { dirt: 0.2 }).tube([[0, y - 0.05, -0.026], [0, y + 0.05, -0.026]], 0.011, 8);
}

/** What stands still: posts, the glass beside and over the leaves, a mat, and the light that says one can go in. */
function frame(m: Mason, e: Entrance): void {
  const { many, leaf, side, tall, over, inner } = filling(e), half = (many * leaf) / 2, w = inner / 2, d = 0.07;
  m.put(e.x, e.y, e.z, e.turn, () => {
    m.use('steel', e.metal, { dirt: 0.08 });
    for (const s of [-1, 1]) m.box(s * w, 0, -d, s * (w + 0.06), e.high, d, 0.005);
    m.box(-w, e.high - 0.07, -d, w, e.high, d, 0.005);
    const post = (x: number): void => void m.box(x - 0.022, 0, -d * 0.8, x + 0.022, tall + over, d * 0.8, 0.004);
    const pane = (x0: number, x1: number, y0: number, y1: number): void => void m.pane([x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]);
    if (!many) {
      m.box(-w, 0, -0.03, w, 0.1, 0.03, 0.004);
      for (let i = 1, n = Math.round(inner / 1.45); i < n; i++) post(-w + (i * inner) / n);
      pane(-w, w, 0.1, tall);
      return;
    }
    if (side) for (const s of [-1, 1]) {
      post(s * (half + 0.01));
      const [a, b] = [Math.min(s * half, s * w), Math.max(s * half, s * w)];
      m.box(a, 0, -0.03, b, 0.1, 0.03, 0.004);
      pane(a, b, 0.1, tall);
    }
    if (over) { m.box(-w, tall, -d * 0.9, w, tall + 0.06, d * 0.9, 0.005); pane(-w, w, tall + 0.06, tall + 0.06 + over); }
    if (e.solid === undefined) {
      m.use('steel', 0x6a6d70, { dirt: 0.3 }).box(-w, 0, -d, w, 0.012, d, 0.003);
      for (const s of [-1, 1]) m.use('carpet', 0x2a2c2e, { dirt: 0.2 }).box(-half + 0.05, 0, s * 0.12, half - 0.05, 0.014, s * (s > 0 ? 0.95 : 1.3), 0.004);
      // The machine that shuts it, over each leaf.
      m.use('painted', DARK, { dirt: 0.05 }).box(-half + 0.06, tall - 0.005, -d - 0.05, half - 0.06, tall + 0.075, -d * 0.6, 0.01);
    }
    // The light over it, and what it throws down onto the sill.
    const y = e.high + 0.015;
    m.use('painted', DARK, { dirt: 0.1 }).box(-w - 0.06, y, 0, w + 0.06, y + 0.075, d + 0.1, 0.008);
    m.light(e.light, 5, 4).box(-w, y + 0.014, d + 0.1, w, y + 0.06, d + 0.108, 0, 'z').box(-w, y - 0.006, d + 0.03, w, y, d + 0.085, 0, 'Y');
    if (e.solid === undefined) for (const s of [-1, 1]) m.light(e.light, 3, 2).box(s * (w + 0.022), 0.05, d, s * (w + 0.036), e.high - 0.03, d + 0.004, 0, 'z');
  });
}

/** How far before the wall an elevator's leaves are drawn. */
const outOf = (f: Front): number => (f.bare ?? (f.house ? 0.1 : f.proud ?? 0)) + 0.036;
/** Around an elevator's doors: the button, and where a tower has none of its own also the frame, the shaft and a lamp that says it's there. */
function shaft(m: Mason, f: Front): void {
  const { wide, high } = f, h = wide / 2, out = outOf(f), own = f.bare !== undefined || f.house !== undefined, j = 0.16;
  m.put(f.x, f.y, f.z, f.turn, () => {
    if (f.house) {
      const [w, top] = [h + SHAFT.side, high + SHAFT.top];
      m.use(f.paint === undefined ? 'steel' : 'paint', f.paint ?? f.metal, { dirt: 0.2 }).box(-w, -0.1, -f.house, w, top, 0, 0.02);
      m.use('painted', DARK, { dirt: 0.2 }).box(-w - 0.05, top, -f.house - 0.05, w + 0.05, top + 0.09, 0.28, 0.01);
      for (const y of [0.1, top / 2, top - 0.05]) for (const s of [-1, 1]) m.box(s * w, y - 0.02, -f.house + 0.04, s * (w + 0.012), y + 0.02, -0.04, 0.002);
      m.light(f.light, 4, 3).box(-w, top - 0.004, 0.1, w, top, 0.2, 0, 'Y').box(-w - 0.05, top + 0.03, 0.28, w + 0.05, top + 0.055, 0.285, 0, 'z');
    }
    if (own) {
      m.use('steel', f.metal, { dirt: 0.08 });
      for (const s of [-1, 1]) m.box(s * h, 0, 0, s * (h + j), high + j, out + 0.03, 0.006);
      m.box(-h, high, 0, h, high + j, out + 0.03, 0.006);
      m.use('steel', 0x606468, { dirt: 0.3 }).box(-h, 0, 0, h, 0.012, out + 0.05, 0.002);
    }
    if (own) {
      const y = high + j + 0.05;
      m.use('painted', DARK, { dirt: 0.05 }).box(-0.3, y, 0, 0.3, y + 0.12, out + 0.03, 0.01);
      m.light(f.light, 5, 3).box(-0.26, y + 0.035, out + 0.03, 0.26, y + 0.085, out + 0.036, 0, 'z');
    }
    const x = h + (own ? j + 0.14 : 0.47), z = 0;
    m.use('steel', 0x8c9094, { dirt: 0.08 }).box(x - 0.065, 0.92, z, x + 0.065, 1.3, z + 0.03, 0.006);
    m.light(0xffffff, 4, 2).put(x, 1.13, z + 0.031, 0, () => m.plate(ring(0.034), 0, [ring(0.024).toReversed()]), 90);
    m.light(f.light, 2.4, 2).box(x - 0.03, 1.22, z + 0.03, x + 0.03, 1.25, z + 0.032, 0, 'z');
  });
}
const ring = (r: number): [number, number][] => Array.from({ length: 20 }, (_, i) => [Math.sin(i * 0.31416) * r, Math.cos(i * 0.31416) * r]);

/** Two steel leaves that slide apart, and behind them a lit car that isn't there. */
function car(uniforms: Record<string, IUniform>): ShaderMaterial {
  return new ShaderMaterial({
    glslVersion: GLSL3, side: FrontSide, uniforms: { ...shared, ...uniforms },
    vertexShader: /* glsl */ `
      in vec4 row0, row1, row2; in vec4 size; in vec3 tone;
      out vec3 vWorld, vAt, vEye; flat out vec4 vSize; flat out vec3 vTone, vOut;
      void main() {
        vec4 p = vec4(position.x * size.x, position.y * size.y, 0.0, 1.0);
        if (size.w > 0.5 && size.z <= 0.0) p.xyz = vec3(0.0);
        vec3 w = vec3(dot(row0, p), dot(row1, p), dot(row2, p)), e = cameraPosition - vec3(row0.w, row1.w, row2.w);
        // The eye as somebody at these doors would say where it is.
        vEye = e.x * vec3(row0.x, row0.y, row0.z) + e.y * vec3(row1.x, row1.y, row1.z) + e.z * vec3(row2.x, row2.y, row2.z);
        vWorld = w; vAt = p.xyz; vSize = size; vTone = tone; vOut = vec3(row0.z, row1.z, row2.z);
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (w - cameraPosition), 1.0);
      }`,
    fragmentShader: /* glsl */ `${BASE}
      in vec3 vWorld, vAt, vEye; flat in vec4 vSize; flat in vec3 vTone, vOut;
      /** Steel with fine lines up and down. */
      float brushed(vec2 p) { return 0.5 * value(vec2(p.x * 420.0, p.y * 3.0), ivec2(4096), 3) + 0.5 * value(vec2(p.x * 97.0, p.y * 1.1), ivec2(4096), 9); }
      float seam(float x, float at, float wide) { return 1.0 - smoothstep(wide * 0.5, wide, abs(x - at)); }
      void main() {
        vec3 v = normalize(cameraPosition - vWorld); float h = vSize.x * 0.5, gap = vSize.z * (h - 0.03), x = abs(vAt.x);
        if (x > gap) {
          float l = x - gap, line = brushed(vec2(vAt.x - sign(vAt.x) * gap, vAt.y));
          float edge = max(seam(l, 0.0, 0.016), max(seam(l, 0.045, 0.004), seam(vAt.y, 1.02, 0.005)));
          vec3 n = normalize(vOut + vec3(vOut.z, 0.0, -vOut.x) * (line - 0.5) * 0.05), c = vTone * (0.78 + 0.34 * line) * (1.0 - 0.75 * edge);
          result = vec4(hazed(shade(vWorld, vOut, n, v, c, 0.34 + 0.12 * line, 0.95 * (1.0 - edge), 1.0, 1.0), vWorld, cameraPosition), 1.0);
          return;
        }
        // Inside: where the line of sight meets the car's walls.
        vec3 d = normalize(vAt - vEye), lo = vec3(-max(h, 0.85), 0.0, -1.75), hi = vec3(max(h, 0.85), vSize.y + 0.08, 0.0);
        vec3 t3 = max((lo - vAt) / d, (hi - vAt) / d); if (d.z < 0.0) t3.z = (lo.z - vAt.z) / d.z; else t3.z = 1e9;
        float t = min(min(t3.x, t3.y), t3.z); vec3 q = vAt + d * t, c; float glow = 0.0;
        vec2 tile = abs(fract(vec2(q.x / (hi.x * 1.0) * 1.0 + 0.5, q.z / 0.875)) - 0.5);
        float up = clamp(q.y / hi.y, 0.0, 1.0), lamps = mix(0.22, 1.0, up * up * 0.6 + 0.25), corner = smoothstep(0.0, 0.22, min(hi.x - abs(q.x) + (t == t3.x ? 1.0 : 0.0), q.z - lo.z + (t == t3.z ? 1.0 : 0.0)));
        vec3 warm = vec3(1.0, 0.84, 0.64);
        if (t == t3.y && d.y > 0.0) { float panel = smoothstep(0.37, 0.35, max(tile.x, tile.y)); c = mix(vec3(0.16), warm * 4.2, panel); }
        else if (t == t3.y) { float w = seam(tile.x, 0.5, 0.02) + seam(tile.y, 0.5, 0.02); c = vec3(0.045, 0.043, 0.042) * (1.0 - 0.5 * w) + warm * 0.07 * smoothstep(0.42, 0.3, max(tile.x, tile.y)); c *= 1.4 * corner; }
        else {
          vec2 a = t == t3.z ? vec2(q.x, q.y) : vec2(q.z, q.y);
          float rail = smoothstep(0.03, 0.018, abs(a.y - 0.95)), joint = max(seam(fract(a.x / 0.58 + 0.5), 0.5, 0.012), seam(a.y, 1.12, 0.008)), line = brushed(a);
          vec3 wood = vec3(0.20, 0.105, 0.05) * (0.7 + 0.6 * value(vec2(a.x * 34.0, a.y * 2.0), ivec2(4096), 5)), steel = vec3(0.42, 0.43, 0.45) * (0.75 + 0.4 * line);
          c = a.y < 1.12 ? wood : steel;
          // The back wall is a mirror from the rail up: it shows the ceiling's lamps once more.
          if (t == t3.z && a.y > 1.12) { vec3 r = vec3(d.xy, -d.z); vec3 s3 = max((lo - q) / r, (hi - q) / r); float s = min(min(s3.x, s3.y), s3.z); vec3 k = q + r * s; vec2 tt = abs(fract(vec2(k.x / hi.x + 0.5, k.z / 0.875)) - 0.5); c = s == s3.z ? vec3(0.05, 0.05, 0.055) : s == s3.y && r.y > 0.0 ? warm * 3.0 * smoothstep(0.37, 0.35, max(tt.x, tt.y)) + 0.1 : vec3(0.30, 0.31, 0.33) * (0.6 + 0.4 * line); }
          c = c * lamps * warm * 1.5 * mix(0.45, 1.0, corner) * (1.0 - 0.7 * joint);
          c = mix(c, vec3(0.75, 0.70, 0.62) * lamps * 1.6, rail);
          // Buttons, on the right wall behind the door.
          if (t == t3.x && q.x > 0.0) { vec2 b = vec2(-q.z - 0.34, a.y - 1.0); if (abs(b.x) < 0.1 && b.y > -0.14 && b.y < 0.56) { vec2 k = abs(fract(b / 0.08) - 0.5); c = vec3(0.05); if (max(k.x, k.y) < 0.24 && b.y > 0.0) c = (floor(b.y / 0.08) == 3.0 ? vec3(1.0, 0.45, 0.12) * 3.0 : vec3(0.8, 0.85, 0.9) * 0.7); } }
        }
        c *= 0.62;
        // The jambs, in their own shadow.
        c *= mix(0.35, 1.0, smoothstep(0.0, 0.05, gap - x));
        result = vec4(hazed(c, vWorld, cameraPosition), 1.0);
      }`,
  });
}

interface Leaf { mesh: InstancedBufferGeometry; at: number; hinge: Matrix4; way: 1 | -1; glass: { from: number; shape: Shape } | null }
interface Site { group: Group; ball: Sphere; doors: { id: string; leaves: Leaf[]; was: number }[]; panes: BufferGeometry | null; fronts: { front: Front; at: number; open: number }[]; cars: InstancedBufferGeometry | null }

interface Plan { lot?: string; doors: Entrance[]; fronts: Front[] }
interface Light { body: ShaderMaterial; glass: ShaderMaterial; car: ShaderMaterial }
/** What is near each other in one landmark, on one floor. */
function sites(entrances: readonly Entrance[], lifts: readonly Lift[]): Plan[] {
  const all = new Map<string, Plan>();
  const of = (s: Entrance | Front): Plan => {
    const key = s.lot ? `${s.lot} ${Math.round(s.y / 4)}` : `city ${Math.round(s.y / 40)} ${Math.round(s.x / 30)} ${Math.round(s.z / 30)}`;
    return all.get(key) ?? all.set(key, { lot: s.lot, doors: [], fronts: [] }).get(key)!;
  };
  for (const e of entrances) of(e).doors.push(e);
  for (const l of lifts) for (const s of l.stops) for (const f of s.fronts) of(f).fronts.push(f);
  return [...all.values()];
}

const spot = new Vector3(), Y = new Vector3(0, 1, 0);
export class Entrances {
  readonly group = new Group();
  private readonly sites: Site[] = [];
  private later: Plan[];
  private readonly home: Home;
  private readonly near: number;
  private readonly made = new Map<string, Light>();
  private readonly quad = new BufferGeometry();

  /** With `near`, each is built only once somebody is so close. */
  constructor(entrances: readonly Entrance[], lifts: readonly Lift[], home: Home, near = Infinity) {
    [this.home, this.near] = [home, near];
    this.later = sites(entrances, lifts);
    this.quad.setAttribute('position', new BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]), 3));
    this.quad.setIndex([0, 1, 2, 0, 2, 3]);
    this.come();
  }

  /** Builds the doors of every landmark that has arrived. Those of the districts come one at a time, and their light with them. */
  private come(eye?: Vector3): void {
    this.later = this.later.filter((s) => {
      const { x, y, z } = s.fronts[0] ?? s.doors[0];
      if (this.near < Infinity && !(eye && Math.hypot(x - eye.x, y - eye.y, z - eye.z) < this.near)) return true;
      const key = s.lot ?? '', uniforms = this.made.has(key) ? undefined : this.home(s.lot);
      if (uniforms) this.made.set(key, { body: solid(uniforms, { copied: true }), glass: clear(uniforms), car: car(uniforms) });
      const light = this.made.get(key);
      if (light) this.sites.push(this.build(s, light));
      return !light;
    });
  }

  private build({ doors, fronts }: Plan, light: Light): Site {
    const group = new Group(), still = draw((m) => { for (const e of doors) frame(m, e); for (const f of fronts) shaft(m, f); });
    const ball = new Sphere().setFromPoints([...doors, ...fronts].map((e) => new Vector3(e.x, e.y + 1.5, e.z)));
    ball.radius += 4;
    const show = (g: BufferGeometry, m: ShaderMaterial, order = 0): void => { g.boundingSphere = ball; const o = new Mesh(g, m); o.renderOrder = order; group.add(o); };
    show(copies(geometry(still.body), [new Matrix4()]), light.body);
    // Leaves of one size are copies of each other. Their glass is one sheet with the rest, whose corners move.
    const kinds = new Map<string, { e: Entrance; at: Matrix4[]; to: Leaf[] }>();
    const swings = doors.filter((e) => !e.fixed).map((e) => {
      const { many, leaf, tall } = filling(e), key = [leaf, tall, e.metal, e.solid, e.locked].join();
      const kind = kinds.get(key) ?? kinds.set(key, { e, at: [], to: [] }).get(key)!;
      const leaves = Array.from({ length: many }, (_, i): Leaf => {
        const [x, z] = along(e, (i ? 1 : -1) * ((many * leaf) / 2)), hinge = new Matrix4().makeRotationY(e.turn * RAD + (i ? Math.PI : 0)).setPosition(x, e.y, z);
        const l: Leaf = { mesh: null as never, at: kind.at.length, hinge, way: i ? -1 : 1, glass: null };
        kind.at.push(hinge);
        kind.to.push(l);
        return l;
      });
      return { id: e.id, leaves, was: 0 };
    });
    const panes = still.panes;
    for (const { e, at, to } of kinds.values()) {
      const { leaf, tall } = filling(e);
      const one = draw((m) => (e.solid === undefined ? glassLeaf(m, leaf, tall, e.metal) : plainLeaf(m, leaf, tall, e.solid, e.metal, e.locked === true)));
      const g = copies(geometry(one.body), at);
      show(g, light.body);
      for (const l of to) {
        l.mesh = g;
        if (!one.panes.count) continue;
        l.glass = { from: panes.count, shape: one.panes };
        for (const [k, list] of Object.entries(one.panes) as [keyof Shape, unknown][]) if (Array.isArray(list)) (panes[k] as number[]).push(...(k === 'index' ? (list as number[]).map((v) => v + l.glass!.from) : (list as number[])));
      }
    }
    const glass = panes.count ? geometry(panes) : null;
    if (glass) show(glass, light.glass, 6);
    let cars: InstancedBufferGeometry | null = null;
    if (fronts.length) {
      const own = new Color();
      cars = copies(this.quad, fronts.map((f) => { const [x, z] = along(f, 0, outOf(f)); return new Matrix4().makeRotationY(f.turn * RAD).setPosition(x, f.y + 0.012, z); }));
      cars.setAttribute('size', new InstancedBufferAttribute(new Float32Array(fronts.flatMap((f) => [f.wide, f.high - 0.012, 0, f.bare === undefined && !f.house ? 1 : 0])), 4).setUsage(DynamicDrawUsage));
      cars.setAttribute('tone', new InstancedBufferAttribute(new Float32Array(fronts.flatMap((f) => own.setHex(f.metal).lerp(new Color(0x9a9ea2), 0.35).toArray())), 3));
      show(cars, light.car);
    }
    this.group.add(group);
    const site: Site = { group, ball, doors: swings, panes: glass, fronts: fronts.map((front, at) => ({ front, at, open: 0 })), cars };
    for (const d of swings) for (const l of d.leaves) this.turn(site, l, 0);
    return site;
  }

  private turn(site: Site, l: Leaf, swing: number): void {
    const m = l.hinge.clone().multiply(new Matrix4().makeRotationAxis(Y, l.way * swing * WIDE_OPEN));
    place(l.mesh, l.at, m);
    if (!l.glass || !site.panes) return;
    const { from, shape: { position: p, normal: n, count } } = l.glass, [a, b] = [site.panes.attributes.position as BufferAttribute, site.panes.attributes.norm as BufferAttribute];
    for (let i = 0; i < count; i++) {
      spot.fromArray(p, i * 3).applyMatrix4(m);
      a.setXYZ(from + i, spot.x, spot.y, spot.z);
      spot.fromArray(n, i * 3).transformDirection(m);
      b.setXYZ(from + i, spot.x, spot.y, spot.z);
    }
    a.needsUpdate = b.needsUpdate = true;
  }

  /** Shows what is near, and moves what moves. `reach` is the setting for how far off small things are drawn. */
  update(world: World, eye: Vector3, reach: number, dt: number): void {
    if (this.later.length) this.come(eye);
    const doors = new Map<string, Door>(world.space.doors.map((d) => [d.def.id, d]));
    const comes = world.arrived && world.tick < world.arrived.until ? world.arrived.front : null;
    for (const s of this.sites) {
      if (!(s.group.visible = s.ball.center.distanceTo(eye) - s.ball.radius < 170 * reach)) continue;
      for (const d of s.doors) {
        const door = doors.get(d.id), swing = door ? door.swing * door.swing * (3 - 2 * door.swing) * door.way : 0;
        if (swing === d.was) continue;
        d.was = swing;
        for (const l of d.leaves) this.turn(s, l, swing);
      }
      for (const f of s.fronts) {
        const to = world.lift?.front === f.front || comes === f.front ? 1 : 0;
        // You step out of doors that stand open already.
        const open = comes === f.front ? 1 : Math.min(1, Math.max(0, f.open + Math.sign(to - f.open) * Math.min(Math.abs(to - f.open), dt / 0.5)));
        if (open === f.open) continue;
        f.open = open;
        const size = s.cars!.attributes.size as InstancedBufferAttribute;
        size.setZ(f.at, open * open * (3 - 2 * open));
        size.needsUpdate = true;
      }
    }
  }
}

/** The light of a place that no landmark has measured. */
export const cityHome = (around: { around: IUniform<Texture | null>; aroundAt: IUniform<Vector4> }): Record<string, IUniform> => ({ ...field().uniforms, ...around });
