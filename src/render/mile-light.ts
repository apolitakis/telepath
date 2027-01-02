import {
  AdditiveBlending, BufferAttribute, Color, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, LinearMipmapLinearFilter, Mesh, MultiplyBlending, OrthographicCamera, RGBFormat, Scene, ShaderMaterial, UnsignedInt101111Type,
  Vector2, Vector4, WebGLArrayRenderTarget, Vector3, type Texture, type WebGLRenderer,
} from 'three';
import type { Area } from '../content/area.ts';
import { CITY_DISTRICTS, CITY_HALF } from '../content/city/index.ts';
import { frontsOf, HALF, type Mile } from '../content/mile/index.ts';
import { placed } from '../content/district.ts';
import { CANOPY, CAR, FLOOR, PLATFORM, RING } from '../content/rail.ts';
import { CABIN } from '../content/ropeway.ts';
import { DAY_PARS, dayPictures, dayPlain, tidy } from './day.ts';
import { dull, ownOf, WAKE_PARS } from './waking.ts';

/**
 * Light on the streets of the city. A bake of the whole map would take weeks and files no page could hold, so a picture of its ground from above
 * holds how much light falls where: every lamp, shop window and sign adds its own patch to it. Walls, people and things read the same picture,
 * a step out from where they stand. It has two layers: a fine one around you, drawn again as you move on, and a coarse one of the whole city.
 */
export const mileUniforms = {
  mileLight: { value: null as Texture | null },
  /** The middle of its fine layer. */
  mileMid: { value: new Vector2() },
  /** The middle of its coarse layer, how many meters that shows, and how much coarser it is, in halvings. */
  mileWide: { value: new Vector4(0, 0, 1, 0) },
  /** 1 on a map that has the mile around it. */
  mileOn: { value: 0 },
  /** The ground where baked light is better: x0, z0, x1, z1. */
  mileIn: { value: new Vector4() },
  /** The cars of the railway, whose lamps light whoever is in them: x, z, and which way each is turned. */
  railCars: { value: [0, 1, 2, 3].map(() => new Vector4(0, 0, 1, 0)) },
  /** The two nearest cabins of the ropeway: where, which way each is turned, and the color of its lamp. */
  cabins: { value: [0, 1].map(() => new Vector4(0, -999, 0, 0)) },
  cabinGlow: { value: [0, 1].map(() => new Color(0, 0, 0)) },
  dull,
  ...dayPlain,
  ...dayPictures,
  tidy,
};
/** Meters that each layer shows, on each side. */
const SIDE = HALF * 2 + 64, WIDE = CITY_HALF * 2 + 256;
/** What the coarse layer covers on the island: all of it, which is longer than the city. */
export const ISLAND_LIGHT = { x: -200, z: -4200, wide: 24800 };
const wideOf = (x: number, z: number, wide: number): [number, number, number, number] => [x, z, wide, Math.log2(wide / SIDE)];
/** How far you go before the fine layer is drawn again around you, and the steps its middle moves by, so that nothing in it flickers then. */
const FAR = 190, STEPS = SIDE / 128;

/** Needs the shared block, or DAY_PLAIN. Everything here is the city's own light, which pales by day. */
export const MILE_PARS = /* glsl */ `
  ${DAY_PARS}
  ${WAKE_PARS}
  precision highp sampler2DArray;
  uniform sampler2DArray mileLight;
  uniform vec2 mileMid;
  uniform vec4 mileWide;
  uniform float mileOn;
  uniform vec4 mileIn;
  /** 0 where baked light knows better, 1 out in the mile. */
  float mileOut(vec2 p) { vec2 d = max(mileIn.xy - p, p - mileIn.zw); return mileOn * smoothstep(-5.0, 1.0, max(d.x, d.y)); }
  float mileEdge(vec2 a) { a = abs(a); return smoothstep(0.43, 0.49, max(a.x, a.y)); }
  vec3 mileAt(vec2 p, float lod) {
    vec2 a = (p - mileMid) / ${SIDE.toFixed(1)};
    float edge = mileEdge(a);
    vec3 c = edge < 1.0 ? textureLod(mileLight, vec3(a + 0.5, 0.0), lod).rgb : vec3(0.0);
    return (edge > 0.0 ? mix(c, faded(textureLod(mileLight, vec3((p - mileWide.xy) / mileWide.z + 0.5, 1.0), max(lod - mileWide.w, 0.0)).rgb), edge) : c) * dayHow.y;
  }
  /** The same as sharp as this pixel can show it. */
  vec3 mileHere(vec2 p) {
    vec2 a = (p - mileMid) / ${SIDE.toFixed(1)};
    return mix(texture(mileLight, vec3(a + 0.5, 0.0)).rgb, faded(texture(mileLight, vec3((p - mileWide.xy) / mileWide.z + 0.5, 1.0)).rgb), mileEdge(a)) * dayHow.y;
  }
  /** What smog gives back of a whole city's light: warm from below, cold from above. */
  vec3 mileSmog(float y, float up) { return (mix(vec3(0.05, 0.039, 0.032) * exp(-max(y, 0.0) / 42.0), vec3(0.012, 0.0125, 0.0155), 0.5 + 0.5 * up) + 0.004) * dayHow.z; }
  uniform vec4 railCars[4];
  /** What hangs over people on the railway: a lamp along the middle of every car, and two along a platform. */
  vec3 railLight(vec3 p, vec3 n) {
    float up = p.y - ${FLOOR.toFixed(2)};
    vec2 r = abs(p.xz);
    if (mileWide.z > 15000.0 || up < -1.3 || up > 3.0 || abs(max(r.x, r.y) - ${RING.toFixed(1)}) > 14.0) return vec3(0.0);
    float inside = 0.0;
    vec3 c = vec3(0.0);
    for (int i = 0; i < 4; i++) {
      vec2 d = p.xz - railCars[i].xy;
      float u = d.x * railCars[i].z - d.y * railCars[i].w, v = d.x * railCars[i].w + d.y * railCars[i].z;
      if (abs(u) > ${(CAR.long + 0.3).toFixed(2)} || abs(v) > ${(CAR.wide + 0.02).toFixed(2)} || up < -0.06 || up > ${CAR.high.toFixed(2)}) continue;
      inside = 1.0;
      vec2 to = vec2(-v, 2.36 - up), a = vec2(n.x * railCars[i].w + n.z * railCars[i].z, n.y);
      float l = length(to) + 0.3;
      c = vec3(1.0, 0.94, 0.84) * (1.7 * max(0.0, dot(a, to) + 0.12) / (l * l) + 0.16);
    }
    if (r.y > r.x) {
      float o = r.y - ${RING.toFixed(1)};
      vec2 to = vec2(3.2 - o, ${(CANOPY.y - FLOOR - 0.12).toFixed(2)} - up), a = vec2(n.z * sign(p.z), n.y);
      float l = length(to) + 0.35;
      c += (1.0 - 0.8 * inside) * smoothstep(${(PLATFORM.half + 7).toFixed(1)}, ${(PLATFORM.half - 4).toFixed(1)}, r.x) * vec3(0.9, 0.97, 1.0) * (2.4 * max(0.0, dot(a, to) + 0.1) / (l * l) + 0.07 * smoothstep(7.0, 3.0, abs(o - 3.0)));
    }
    return c * (0.45 + 0.55 * dayHow.y);
  }
  uniform vec4 cabins[2];
  uniform vec3 cabinGlow[2];
  /** The same for whoever rides in a cabin of the ropeway. */
  vec3 cabinLight(vec3 p, vec3 n) {
    for (int i = 0; i < 2; i++) {
      vec3 d = p - cabins[i].xyz;
      if (dot(d, d) > 9.0) continue;
      float c = cos(cabins[i].w), s = sin(cabins[i].w);
      if (abs(d.x * c - d.z * s) > ${(CABIN.long + 0.02).toFixed(2)} || abs(d.x * s + d.z * c) > ${(CABIN.wide + 0.02).toFixed(2)} || d.y < -0.02 || d.y > ${CABIN.high.toFixed(2)}) continue;
      vec3 to = vec3(0.0, 2.0, 0.0) - d;
      float l = length(to) + 0.3;
      return cabinGlow[i] * (1.1 * max(0.0, dot(n, to) + 0.15) / (l * l) + 0.14) * (0.45 + 0.55 * dayHow.y);
    }
    return vec3(0.0);
  }
  /** Light in the air out there, on something that faces n. */
  vec3 mileAir(vec3 p, vec3 n) {
    float y = max(p.y, 0.0);
    float side = length(n.xz), up = max(n.y, 0.0), down = max(-n.y, 0.0);
    // Lamps hang at seven meters and shine down. What comes back up from the ground fades slowly.
    float under = 1.0 - smoothstep(5.0, 8.5, y);
    vec3 close = mileAt(p.xz + n.xz * 1.8, 1.0), wide = mileAt(p.xz + n.xz * 5.0, 5.0);
    return close * under * (up + 0.42 * side) + wide * exp(-y / 8.0) * (0.25 * up + 0.34 * side + 0.3 * down) + mileSmog(y, n.y) + railLight(p, n) + cabinLight(p, n);
  }
`;

/** One patch of light: a line on the ground under something that shines. */
export interface Patch {
  line: readonly [x0: number, z0: number, x1: number, z1: number];
  color: Color;
  /** How high it hangs, and how far its light is kept. */
  high: number;
  reach: number;
  /** A lamp that looks down, a window or sign that looks one way, a blade that looks both ways, or floodlights aimed all around. */
  kind: 0 | 1 | 2 | 3 | 4;
  way: readonly [x: number, z: number];
  /** For a sign, where it stands in the order in which they wake, see waking.ts. */
  own?: number;
}

export interface Shining { at: { x: number; y: number; z: number }; yaw: number; wide: number; high: number; color: Color; both: boolean; own?: number }

/** Lamps out here are this much stronger than the crossing's, which has ten times as many other lights around it. */
const LAMP = 2;
/** What the busiest streets glow in, seen from far off. */
const NEON = [0xff3f6a, 0x35c8ff, 0xffb13a, 0xff57d0, 0x5f8cff, 0x3dff9a];
const WARM = [0xffd9a0, 0xe6f2ff, 0xffc489, 0xfff3da, 0xffe2b4, 0xd6ffe9];

/** What shines on the ground of one tile. Signs are only known where somebody is near, so without them the busiest parts get some color of their own. */
/** What a tile has to have to shine: the parts of a mile, or patches that were worked out elsewhere. */
export type Lit = Pick<Mile, 'lamps' | 'houses' | 'props'> & { glows?: Mile['glows']; floods?: Mile['floods']; shops?: readonly Patch[] };
function patches({ lamps, houses, props, glows = [], floods = [], shops = [] }: Lit, signs: readonly Shining[] | null, area: Area | null): Patch[] {
  const out: Patch[] = [...shops];
  for (const { x, z, turn, color, head, power = 1 } of lamps) {
    const [u, v] = placed(x, z, turn, 0, head?.[0] ?? 1.99);
    // A higher lamp needs more power for the same light on the ground.
    const high = head?.[1] ?? 6.87;
    out.push({ line: [u, v, u, v], color: new Color(color).multiplyScalar((LAMP * 190 * 0.256 * (high / 6.87) ** 2 * power) / Math.PI), high, reach: head ? 21 : 17, kind: 0, way: [0, 0] });
    // The city's lamp has a small one for the sidewalk behind it. Others don't.
    if (head) continue;
    const [p, q] = placed(x, z, turn, 0, -0.66);
    out.push({ line: [p, q, p, q], color: new Color(0xffdcae).multiplyScalar((34 * 0.0576) / Math.PI), high: 4.38, reach: 8, kind: 0, way: [0, 0] });
  }
  for (const { x, z, color, power, high, reach } of floods ?? []) out.push({ line: [x, z, x, z], color: new Color(color).multiplyScalar(power), high, reach, kind: 4, way: [0, 0] });
  // Strings of small bulbs around the trees.
  for (const { file, at, size = 1 } of props) if (file === 'tree') out.push({ line: [at[0], at[2], at[0], at[2]], color: new Color(0xffb45e).multiplyScalar(4.5 * size), high: 2.4, reach: 9, kind: 0, way: [0, 0] });
  // Lanterns and lit paper in the parks.
  for (const { x, y, z, color, power } of glows) out.push({ line: [x, z, x, z], color: new Color(color).multiplyScalar(power * 1.3), high: Math.max(0.9, y), reach: 11, kind: 0, way: [0, 0] });
  // Shops on the ground floor: one long window along every street front.
  for (const h of houses) frontsOf(h).forEach(([x, z, turn, long], i) => {
    if (h.sides[i] !== 'street') return;
    const way = placed(0, 0, turn, 0, 1);
    // In stretches, since not every shop is open.
    const n = Math.max(1, Math.round(long / 7));
    for (let k = 0; k < n; k++) {
      const open = Math.sin(h.seed * 12.9 + i * 78.2 + k * 37.7) * 0.5 + 0.5;
      const [a, b] = [placed(x, z, turn, (k / n) * long, 0), placed(x, z, turn, ((k + 1) / n) * long, 0)];
      out.push({ line: [...a, ...b], color: new Color(WARM[(h.seed + k) % WARM.length]).multiplyScalar((h.quarter === 'works' ? 0.35 : 0.8) * (0.25 + open)), high: 2.6, reach: 11, kind: 1, way });
      if (!signs && h.district && CITY_DISTRICTS[h.district].signs > 3) out.push({ line: [...a, ...b], color: new Color(NEON[(h.seed * 7 + k + i) % NEON.length]).multiplyScalar(0.22 * CITY_DISTRICTS[h.district].signs * open), high: 4, reach: 14, kind: 1, way });
    }
  });
  for (const { at, yaw, wide, high, color, both, own } of signs ?? []) if (at.y < 24) {
    const a = (yaw * Math.PI) / 180;
    out.push({ line: [at.x, at.z, at.x, at.z], color: color.clone().multiplyScalar((wide * high) / Math.PI), high: at.y, reach: 7 + at.y * 1.6, kind: both ? 3 : 2, way: [Math.sin(a), Math.cos(a)], own });
  }
  // What shines at the rim of the crossing reaches out of it.
  for (const { at: [x, y, z], size, color, power, way, both, seed } of area?.shines ?? []) {
    if (y < 0 || y > 24 || (Math.abs(x) < 44 && Math.abs(z) < 36)) continue;
    const a = way === 'down' ? 0 : (way * Math.PI) / 180;
    out.push({ line: [x, z, x, z], color: new Color(color).multiplyScalar((size[0] * size[1] * power) / Math.PI), high: y, reach: way === 'down' ? 17 : 7 + y * 1.6, kind: way === 'down' ? 0 : both ? 3 : 2, way: [Math.sin(a), Math.cos(a)], own: seed === undefined ? undefined : ownOf(x, y, z) });
  }
  return out;
}

function quads(many: number): InstancedBufferGeometry {
  const g = new InstancedBufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.instanceCount = many;
  return g;
}

/** Which piece of the ground a layer shows: its middle, and half of its side. Everything that draws into it shares this. */
const view = { view: { value: new Vector3() } };
let shade: ShaderMaterial | null = null, glow: ShaderMaterial | null = null;

/** What keeps the light off the ground under it: half as wide, from back to front, and how much gets through. */
const DARK: Record<string, readonly [half: number, back: number, front: number, through: number]> = {
  taxi: [0.95, -2.4, 2.4, 0.16], van: [0.9, -1.85, 1.85, 0.16], kei: [0.78, -1.7, 1.7, 0.16], coupe: [0.95, -2.25, 2.25, 0.16], dumpster: [1.3, 0, 1.4, 0.2], vending: [0.55, 0, 0.85, 0.3], battery: [0.65, 0, 1.2, 0.2], gas: [0.5, 0, 0.5, 0.3], tree: [1.6, -1.6, 1.6, 0.62],
  scooter: [0.4, -0.8, 0.8, 0.5], booth: [0.5, -0.5, 0.5, 0.4], bench: [0.9, -0.35, 0.35, 0.45], bags: [0.6, 0, 0.9, 0.3], crate: [0.5, -0.4, 0.5, 0.4],
};
/** The soft dark under cars, trees and bins, laid over the light. */
function shadows({ props }: Pick<Mile, 'props'>): Mesh {
  const list = props.filter((p) => DARK[p.file]);
  const g = quads(list.length);
  const [at, size] = [new Float32Array(list.length * 4), new Float32Array(list.length * 4)];
  list.forEach((p, i) => {
    at.set([p.at[0], p.at[2], (p.turn * Math.PI) / 180, 0], i * 4);
    size.set(DARK[p.file], i * 4);
  });
  g.setAttribute('at', new InstancedBufferAttribute(at, 4));
  g.setAttribute('size', new InstancedBufferAttribute(size, 4));
  const mesh = new Mesh(g, (shade ??= new ShaderMaterial({
    uniforms: view, blending: MultiplyBlending, premultipliedAlpha: true, depthTest: false, depthWrite: false, transparent: true,
    vertexShader: /* glsl */ `
      attribute vec4 at, size;
      uniform vec3 view;
      varying vec2 vOn;
      flat varying vec4 vSize;
      void main() {
        vSize = size;
        vOn = mix(vec2(-size.x - 0.5, size.y - 0.5), vec2(size.x + 0.5, size.z + 0.5), position.xy);
        float s = sin(at.z), c = cos(at.z);
        gl_Position = vec4((at.xy + vec2(vOn.x * c + vOn.y * s, -vOn.x * s + vOn.y * c) - view.xy) / view.z, 0.0, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vOn;
      flat varying vec4 vSize;
      void main() {
        float x = vSize.x + 0.25 - abs(vOn.x), y = min(vOn.y - vSize.y + 0.25, vSize.z + 0.25 - vOn.y);
        float in_ = smoothstep(-0.25, 0.45, x) * smoothstep(-0.25, 0.45, y);
        gl_FragColor = vec4(vec3(mix(1.0, vSize.w, in_)), 1.0);
      }`,
  })));
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  return mesh;
}

function glows(list: readonly Patch[]): Mesh {
  const g = quads(list.length);
  const [line, tint, how] = [new Float32Array(list.length * 4), new Float32Array(list.length * 4), new Float32Array(list.length * 4)];
  list.forEach((p, i) => {
    line.set(p.line, i * 4);
    tint.set([p.color.r, p.color.g, p.color.b, p.own ?? -1], i * 4);
    how.set([p.high, p.reach, p.kind, Math.atan2(p.way[1], p.way[0])], i * 4);
  });
  g.setAttribute('line', new InstancedBufferAttribute(line, 4));
  g.setAttribute('tint', new InstancedBufferAttribute(tint, 4));
  g.setAttribute('how', new InstancedBufferAttribute(how, 4));
  const mesh = new Mesh(g, (glow ??= new ShaderMaterial({
    uniforms: { ...view, dull }, blending: AdditiveBlending, depthTest: false, depthWrite: false, transparent: true,
    vertexShader: /* glsl */ `
      attribute vec4 line, how;
      attribute vec4 tint;
      uniform vec3 view;
      ${WAKE_PARS}
      varying vec2 vAt;
      flat varying vec4 vLine, vHow;
      flat varying vec3 vTint;
      void main() {
        vec2 lo = min(line.xy, line.zw) - how.y, hi = max(line.xy, line.zw) + how.y;
        vAt = mix(lo, hi, position.xy);
        vLine = line; vHow = how;
        // The light of a sign is as awake as the sign is. In here it doesn't stutter, since it is drawn only now and then.
        vTint = dull.x <= 0.0 ? tint.rgb : tint.w < 0.0 ? (view.z > ${(SIDE / 2 + 1).toFixed(1)} ? tint.rgb : faded(tint.rgb)) : wakeLight(tint.rgb, tint.w);
        gl_Position = vec4((vAt - view.xy) / view.z, 0.0, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vAt;
      flat varying vec4 vLine, vHow;
      flat varying vec3 vTint;
      void main() {
        vec2 ab = vLine.zw - vLine.xy, d = vAt - vLine.xy;
        float long_ = dot(ab, ab);
        float along = long_ > 0.0 ? clamp(dot(d, ab) / long_, 0.0, 1.0) : 0.0;
        d -= ab * along;
        float h = vHow.x, r2 = dot(d, d), d2 = r2 + h * h, k = max(0.0, 1.0 - r2 / (vHow.y * vHow.y));
        float face = dot(d, vec2(cos(vHow.w), sin(vHow.w)));
        float e;
        if (vHow.z < 0.5) e = h * h / (d2 * d2);
        else if (vHow.z < 1.5) { float r = max(face, 0.0); e = 0.5 * (r / sqrt(r * r + 0.2) - r / sqrt(r * r + 9.0)) * step(0.0, face) * k; }
        else if (vHow.z > 3.5) e = 1.0 / (h * h + 0.35 * r2);
        else e = h * (vHow.z < 2.5 ? max(face, 0.0) : abs(face)) / (d2 * d2);
        gl_FragColor = vec4(vTint * e * k * k, 1.0);
      }`,
  })));
  mesh.frustumCulled = false;
  return mesh;
}

/** Keeps the picture. */
export class CityLight {
  private readonly renderer: WebGLRenderer;
  private readonly target: WebGLArrayRenderTarget;
  private readonly fine = new Scene();
  private readonly coarse = new Scene();
  private readonly camera = new OrthographicCamera();
  private stale = true;
  /** How much was asleep when the fine layer was last drawn, and the frames since. */
  private dull = 0;
  private since = 30;
  private readonly over: { x: number; z: number; wide: number };

  constructor(renderer: WebGLRenderer, size: number, over = { x: 0, z: 0, wide: WIDE }) {
    this.renderer = renderer;
    this.over = over;

    this.target = new WebGLArrayRenderTarget(size, size, 2, { type: UnsignedInt101111Type, format: RGBFormat, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true, depthBuffer: false });
    this.target.texture.anisotropy = 4;
    this.enter();
    this.press(1, this.coarse, true);
  }

  /** Its picture is the one that lights the streets from now on. Every large map has its own. */
  enter(): void {
    const { over, target } = this;
    mileUniforms.mileLight.value = target.texture;
    mileUniforms.mileMid.value.set(over.x, over.z);
    mileUniforms.mileWide.value.set(...wideOf(over.x, over.z, over.wide));
    this.stale = true;
  }

  /** A tile near you, with its signs. What comes back takes its light away again. */
  add(plan: Lit, signs: readonly Shining[], area: Area | null = null): () => void {
    const own = [glows(patches(plan, signs, area)), shadows(plan)];
    this.fine.add(...own);
    this.stale = true;
    return () => {
      this.fine.remove(...own);
      for (const m of own) m.geometry.dispose();
      this.stale = true;
    };
  }

  /** Tiles as the whole city sees them, for good. Hand it many at once: every call costs the same. */
  widen(plans: readonly Lit[]): void {
    const own = plans.flatMap((p) => [glows(patches(p, null, null)), shadows(p)]);
    if (!own.length) return;
    this.coarse.add(...own);
    this.press(1, this.coarse, false);
    this.coarse.clear();
    for (const m of own) m.geometry.dispose();
  }

  /** Call it once a frame. Draws the fine layer again when you have gone far enough or something new has come. */
  update(eye: Vector3): void {
    const mid = mileUniforms.mileMid.value;
    const gone = Math.max(Math.abs(eye.x - mid.x), Math.abs(eye.z - mid.y)) > FAR;
    // While signs wake, it is drawn again every half second or so.
    const other = dull.value.x !== this.dull && ++this.since > 30;
    if (dull.value.x === this.dull) this.since = 30;
    if (!gone && !this.stale && !other) return;
    this.stale = false;
    [this.dull, this.since] = [dull.value.x, 0];
    if (gone) mid.set(Math.round(eye.x / STEPS) * STEPS, Math.round(eye.z / STEPS) * STEPS);
    this.press(0, this.fine, true);
  }

  private press(layer: 0 | 1, scene: Scene, clean: boolean): void {
    const { renderer } = this;
    const mid = mileUniforms.mileMid.value;
    const { over } = this;
    view.view.value.set(layer ? over.x : mid.x, layer ? over.z : mid.y, (layer ? over.wide : SIDE) / 2);
    const [before, color, alpha, auto] = [renderer.getRenderTarget(), renderer.getClearColor(new Color()), renderer.getClearAlpha(), renderer.autoClear];
    renderer.autoClear = false;
    renderer.setRenderTarget(this.target, layer);
    renderer.setClearColor(0, 1);
    if (clean) renderer.clear();
    renderer.render(scene, this.camera);
    renderer.setRenderTarget(before);
    renderer.setClearColor(color, alpha);
    renderer.autoClear = auto;
  }
}
