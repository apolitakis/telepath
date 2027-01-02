import {
  AdditiveBlending, BufferAttribute, Color, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, LinearMipmapLinearFilter, Mesh, MultiplyBlending, OrthographicCamera, RGBFormat, Scene, ShaderMaterial, UnsignedInt101111Type,
  Vector4, WebGLRenderTarget, type Texture, type WebGLRenderer,
} from 'three';
import type { Area } from '../content/area.ts';
import { frontsOf, HALF, mile } from '../content/mile/index.ts';
import { placed } from '../content/district.ts';
import { DAY_PARS, dayPictures, dayPlain } from './day.ts';

/**
 * Light on the streets of the square mile. A bake of the whole map would take hours and a file no page could hold, so a picture of its ground
 * from above holds how much light falls where: every lamp, shop window and sign adds its own patch to it when the map opens. Walls, people and
 * things read the same picture, a step out from where they stand.
 */
export const mileUniforms = {
  mileLight: { value: null as Texture | null },
  /** 1 on a map that has the mile around it. */
  mileOn: { value: 0 },
  /** The ground where baked light is better: x0, z0, x1, z1. */
  mileIn: { value: new Vector4() },
  ...dayPlain,
  ...dayPictures,
};
/** Meters that the picture shows, on each side. A little more than there is. */
const SIDE = HALF * 2 + 64;
/** The same for shaders. */
export const MILE_SIDE = SIDE.toFixed(1);

/** Needs the shared block, or DAY_PLAIN. Everything here is the city's own light, which pales by day. */
export const MILE_PARS = /* glsl */ `
  ${DAY_PARS}
  uniform sampler2D mileLight;
  uniform float mileOn;
  uniform vec4 mileIn;
  /** 0 where baked light knows better, 1 out in the mile. */
  float mileOut(vec2 p) { vec2 d = max(mileIn.xy - p, p - mileIn.zw); return mileOn * smoothstep(-5.0, 1.0, max(d.x, d.y)); }
  vec3 mileAt(vec2 p, float lod) { return textureLod(mileLight, p / ${MILE_SIDE} + 0.5, lod).rgb * dayHow.y; }
  /** What smog gives back of a whole city's light: warm from below, cold from above. */
  vec3 mileSmog(float y, float up) { return (mix(vec3(0.05, 0.039, 0.032) * exp(-max(y, 0.0) / 42.0), vec3(0.012, 0.0125, 0.0155), 0.5 + 0.5 * up) + 0.004) * dayHow.z; }
  /** Light in the air out there, on something that faces n. */
  vec3 mileAir(vec3 p, vec3 n) {
    float y = max(p.y, 0.0);
    float side = length(n.xz), up = max(n.y, 0.0), down = max(-n.y, 0.0);
    // Lamps hang at seven meters and shine down. What comes back up from the ground fades slowly.
    float under = 1.0 - smoothstep(5.0, 8.5, y);
    vec3 close = mileAt(p.xz + n.xz * 1.8, 1.0), wide = mileAt(p.xz + n.xz * 5.0, 5.0);
    return close * under * (up + 0.42 * side) + wide * exp(-y / 8.0) * (0.25 * up + 0.34 * side + 0.3 * down) + mileSmog(y, n.y);
  }
`;

/** One patch of light: a line on the ground under something that shines. */
interface Patch {
  line: readonly [x0: number, z0: number, x1: number, z1: number];
  color: Color;
  /** How high it hangs, and how far its light is kept. */
  high: number;
  reach: number;
  /** A lamp that looks down, a window or sign that looks one way, or a blade that looks both ways. */
  kind: 0 | 1 | 2 | 3;
  way: readonly [x: number, z: number];
}

export interface Shining { at: { x: number; y: number; z: number }; yaw: number; wide: number; high: number; color: Color; both: boolean }

/** Lamps out here are this much stronger than the crossing's, which has ten times as many other lights around it. */
const LAMP = 2;
const WARM = [0xffd9a0, 0xe6f2ff, 0xffc489, 0xfff3da, 0xffe2b4, 0xd6ffe9];

function patches(area: Area, signs: readonly Shining[]): Patch[] {
  const out: Patch[] = [];
  const { lamps, houses, props } = mile();
  for (const { x, z, turn, color } of lamps) {
    const [u, v] = placed(x, z, turn, 0, 1.99);
    out.push({ line: [u, v, u, v], color: new Color(color).multiplyScalar((LAMP * 190 * 0.256) / Math.PI), high: 6.87, reach: 17, kind: 0, way: [0, 0] });
    const [p, q] = placed(x, z, turn, 0, -0.66);
    out.push({ line: [p, q, p, q], color: new Color(0xffdcae).multiplyScalar((34 * 0.0576) / Math.PI), high: 4.38, reach: 8, kind: 0, way: [0, 0] });
  }
  // Strings of small bulbs around the trees.
  for (const { file, at, size = 1 } of props) if (file === 'tree') out.push({ line: [at[0], at[2], at[0], at[2]], color: new Color(0xffb45e).multiplyScalar(4.5 * size), high: 2.4, reach: 9, kind: 0, way: [0, 0] });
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
    }
  });
  for (const { at, yaw, wide, high, color, both } of signs) if (at.y < 24) {
    const a = (yaw * Math.PI) / 180;
    out.push({ line: [at.x, at.z, at.x, at.z], color: color.clone().multiplyScalar((wide * high) / Math.PI), high: at.y, reach: 7 + at.y * 1.6, kind: both ? 3 : 2, way: [Math.sin(a), Math.cos(a)] });
  }
  // What shines at the rim of the crossing reaches out of it.
  for (const { at: [x, y, z], size, color, power, way, both } of area.shines) {
    if (y < 0 || y > 24 || (Math.abs(x) < 44 && Math.abs(z) < 36)) continue;
    const a = way === 'down' ? 0 : (way * Math.PI) / 180;
    out.push({ line: [x, z, x, z], color: new Color(color).multiplyScalar((size[0] * size[1] * power) / Math.PI), high: y, reach: way === 'down' ? 17 : 7 + y * 1.6, kind: way === 'down' ? 0 : both ? 3 : 2, way: [Math.sin(a), Math.cos(a)] });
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

/** What keeps the light off the ground under it: half as wide, from back to front, and how much gets through. */
const DARK: Record<string, readonly [half: number, back: number, front: number, through: number]> = {
  taxi: [0.95, -2.4, 2.4, 0.16], van: [0.9, -1.85, 1.85, 0.16], kei: [0.78, -1.7, 1.7, 0.16], coupe: [0.95, -2.25, 2.25, 0.16], dumpster: [1.3, 0, 1.4, 0.2], vending: [0.55, 0, 0.85, 0.3], battery: [0.65, 0, 1.2, 0.2], gas: [0.5, 0, 0.5, 0.3], tree: [1.6, -1.6, 1.6, 0.62],
  scooter: [0.4, -0.8, 0.8, 0.5], booth: [0.5, -0.5, 0.5, 0.4], bench: [0.9, -0.35, 0.35, 0.45], bags: [0.6, 0, 0.9, 0.3], crate: [0.5, -0.4, 0.5, 0.4],
};
/** The soft dark under cars, trees and bins, laid over the light. */
function shadows(): Mesh {
  const list = mile().props.filter((p) => DARK[p.file]);
  const g = quads(list.length);
  const [at, size] = [new Float32Array(list.length * 4), new Float32Array(list.length * 4)];
  list.forEach((p, i) => {
    at.set([p.at[0], p.at[2], (p.turn * Math.PI) / 180, 0], i * 4);
    size.set(DARK[p.file], i * 4);
  });
  g.setAttribute('at', new InstancedBufferAttribute(at, 4));
  g.setAttribute('size', new InstancedBufferAttribute(size, 4));
  const mesh = new Mesh(g, new ShaderMaterial({
    blending: MultiplyBlending, premultipliedAlpha: true, depthTest: false, depthWrite: false, transparent: true,
    vertexShader: /* glsl */ `
      attribute vec4 at, size;
      varying vec2 vOn;
      flat varying vec4 vSize;
      void main() {
        vSize = size;
        vOn = mix(vec2(-size.x - 0.5, size.y - 0.5), vec2(size.x + 0.5, size.z + 0.5), position.xy);
        float s = sin(at.z), c = cos(at.z);
        gl_Position = vec4((at.xy + vec2(vOn.x * c + vOn.y * s, -vOn.x * s + vOn.y * c)) / ${(SIDE / 2).toFixed(1)}, 0.0, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vOn;
      flat varying vec4 vSize;
      void main() {
        float x = vSize.x + 0.25 - abs(vOn.x), y = min(vOn.y - vSize.y + 0.25, vSize.z + 0.25 - vOn.y);
        float in_ = smoothstep(-0.25, 0.45, x) * smoothstep(-0.25, 0.45, y);
        gl_FragColor = vec4(vec3(mix(1.0, vSize.w, in_)), 1.0);
      }`,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  return mesh;
}

/** Draws the picture, `size` pixels wide. */
export function shineMile(renderer: WebGLRenderer, area: Area, signs: readonly Shining[], size: number): void {
  const list = patches(area, signs);
  const g = quads(list.length);
  const [line, tint, how] = [new Float32Array(list.length * 4), new Float32Array(list.length * 3), new Float32Array(list.length * 4)];
  list.forEach((p, i) => {
    line.set(p.line, i * 4);
    tint.set([p.color.r, p.color.g, p.color.b], i * 3);
    how.set([p.high, p.reach, p.kind, Math.atan2(p.way[1], p.way[0])], i * 4);
  });
  g.setAttribute('line', new InstancedBufferAttribute(line, 4));
  g.setAttribute('tint', new InstancedBufferAttribute(tint, 3));
  g.setAttribute('how', new InstancedBufferAttribute(how, 4));
  const material = new ShaderMaterial({
    blending: AdditiveBlending, depthTest: false, depthWrite: false, transparent: true,
    vertexShader: /* glsl */ `
      attribute vec4 line, how;
      attribute vec3 tint;
      varying vec2 vAt;
      flat varying vec4 vLine, vHow;
      flat varying vec3 vTint;
      void main() {
        vec2 lo = min(line.xy, line.zw) - how.y, hi = max(line.xy, line.zw) + how.y;
        vAt = mix(lo, hi, position.xy);
        vLine = line; vHow = how; vTint = tint;
        gl_Position = vec4(vAt / ${(SIDE / 2).toFixed(1)}, 0.0, 1.0);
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
        else e = h * (vHow.z < 2.5 ? max(face, 0.0) : abs(face)) / (d2 * d2);
        gl_FragColor = vec4(vTint * e * k * k, 1.0);
      }`,
  });
  const mesh = new Mesh(g, material);
  mesh.frustumCulled = false;
  const scene = new Scene();
  const dark = shadows();
  scene.add(mesh, dark);
  const target = new WebGLRenderTarget(size, size, { type: UnsignedInt101111Type, format: RGBFormat, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true, depthBuffer: false });
  target.texture.anisotropy = 4;
  const [before, color, alpha] = [renderer.getRenderTarget(), renderer.getClearColor(new Color()), renderer.getClearAlpha()];
  renderer.setRenderTarget(target);
  renderer.setClearColor(0, 1);
  renderer.clear();
  renderer.render(scene, new OrthographicCamera());
  renderer.setRenderTarget(before);
  renderer.setClearColor(color, alpha);
  for (const m of [mesh, dark]) {
    m.geometry.dispose();
    (m.material as ShaderMaterial).dispose();
  }
  mileUniforms.mileLight.value = target.texture;
}
