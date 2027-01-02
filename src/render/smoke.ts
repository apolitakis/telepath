import {
  BackSide, BoxGeometry, CustomBlending, Data3DTexture, HalfFloatType, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, Mesh, OneFactor,
  OneMinusSrcAlphaFactor, RepeatWrapping, RGBAFormat, Scene, ShaderMaterial, Vector3, WebGLRenderTarget, type PerspectiveCamera, type Texture, type WebGLRenderer,
} from 'three';
import type { Area } from '../content/area.ts';
import { LIGHT_PARS, shared, sharedBlock } from './light.ts';

/** One body of smoke: a column that rises from a vent, a sheet that creeps over the ground, or a ring that hangs around a place. */
export interface Cloud {
  at: readonly [x: number, y: number, z: number];
  shape: 'column' | 'sheet' | 'ring';
  wide: number;
  high: number;
  much: number;
  /** A light of its own, for smoke that somebody only thinks is there. */
  glow?: readonly [r: number, g: number, b: number];
  seed: number;
}

const SHAPES = ['column', 'sheet', 'ring'] as const;
const MOST = 64;

/** Smoke that powers make. Whoever draws them fills this anew for every moment. */
export const clouds: Cloud[] = [];

/** What always steams and drifts on a map. */
const always = ({ vents, mists }: Area): Cloud[] => [
  ...vents.map(([x, y, z, wide, high, much], i): Cloud => ({ at: [x, y, z], shape: 'column', wide, high, much, seed: i * 1.7 + 0.3 })),
  ...mists.map(([x, y, z, wide, high, much], i): Cloud => ({ at: [x, y, z], shape: 'sheet', wide, high, much, seed: i * 2.3 + 11 })),
];

/**
 * Real volumes of smoke. Every pixel walks through them in small steps, and each step is lit by the signs around it:
 * red from the side a red sign is on, with its own shade behind it. It curls, billows and frays at the edges.
 */
export class Smoke {
  readonly target = new WebGLRenderTarget(8, 8, { type: HalfFloatType, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter });
  /** A block of noise, for anybody else who needs clouds. */
  readonly grain = { value: billows() };
  /** 0 off, 1 half as sharp as the picture, 2 as sharp. */
  level = 1;
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly from = new InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
  private readonly how = new InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
  private readonly glow = new InstancedBufferAttribute(new Float32Array(MOST * 3), 3);
  private readonly shape = new InstancedBufferGeometry();
  private readonly paint: ShaderMaterial;
  private size: [number, number] = [8, 8];
  private own: Cloud[] = [];

  enter(area: Area): void {
    this.own = always(area);
  }

  constructor(renderer: WebGLRenderer, depth: Texture) {
    this.renderer = renderer;
    const box = new BoxGeometry(1, 1, 1);
    this.shape.index = box.index;
    this.shape.setAttribute('position', box.getAttribute('position'));
    for (const [name, a] of [['from', this.from], ['how', this.how], ['glow', this.glow]] as const) this.shape.setAttribute(name, a);
    this.paint = new ShaderMaterial({
      uniformsGroups: [sharedBlock], uniforms: { ...shared, depth: { value: depth }, grain: this.grain, near: { value: 0.05 }, far: { value: 1500 }, ahead: { value: new Vector3() }, shrink: { value: 1 } },
      defines: { STEPS: 30 },
      side: BackSide, transparent: true, depthTest: false, depthWrite: false,
      blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
      vertexShader: /* glsl */ `
        attribute vec4 from, how;
        attribute vec3 glow;
        flat varying vec4 vFrom, vHow;
        flat varying vec3 vGlow, vLow, vHigh;
        varying vec3 vPlace;
        void main() {
          vFrom = from; vHow = how; vGlow = glow;
          // A column leans with the wind as it climbs.
          float half_ = how.w < 0.5 ? how.x * 1.6 : how.w < 1.5 ? how.x * 1.35 : how.x * 1.45, lean = how.w < 0.5 ? how.y * 0.2 : 0.0;
          vLow = from.xyz + vec3(-half_, 0.0, -half_);
          vHigh = from.xyz + vec3(half_ + lean, how.y, half_);
          vPlace = mix(vLow, vHigh, position + 0.5);
          gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (vPlace - cameraPosition), 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform highp sampler3D grain;
        uniform sampler2D depth;
        uniform float time, near, far, shrink;
        uniform vec3 ahead;
        flat varying vec4 vFrom, vHow;
        flat varying vec3 vGlow, vLow, vHigh;
        varying vec3 vPlace;
        ${LIGHT_PARS}

        /** How thick the smoke is at a place. Without fine, only its large folds. */
        float thickness(vec3 p, bool fine) {
          vec3 q = p - vFrom.xyz;
          float wide = vHow.x, h = q.y / vHow.y, seed = vFrom.w, body, t = time;
          if (h <= 0.0 || h >= 1.0) return 0.0;
          vec3 s;
          float fray = 1.05;
          if (vHow.w < 0.5) {
            float climb = 0.55 + 0.25 * fract(seed * 3.7);
            q.xz -= vec2(sin(h * 4.2 - t * 0.6 + seed), cos(h * 3.6 - t * 0.47 + seed * 1.7)) * wide * 0.32 * h + vec2(h * h * vHow.y * 0.2, 0.0);
            // It turns around itself on the way up.
            float a = h * 2.6 + seed + 0.5 * sin(t * 0.17 + seed);
            q.xz = mat2(cos(a), sin(a), -sin(a), cos(a)) * q.xz;
            s = vec3(q.x, (q.y - t * climb) * 0.8, q.z) / (wide * 1.7) + seed;
            vec2 push = textureLod(grain, s * 0.6, 0.0).ba - 0.5;
            float d = length(q.xz + push * wide * (0.25 + 1.5 * h)) / (wide * (0.24 + 0.95 * pow(h, 0.75)));
            body = smoothstep(1.0, 0.1, d) * smoothstep(0.0, 0.05, h) * pow(1.0 - h, 0.6) * 0.98;
            fray = 1.2 - 0.6 * h;
            s.xz += push * 0.22;
          } else if (vHow.w < 1.5) {
            s = vec3(q.x - t * 0.16, q.y * 1.6 - t * 0.03, q.z + t * 0.07) / 2.3 + seed;
            vec2 push = textureLod(grain, s * 0.35, 0.0).ba - 0.5;
            float d = length(q.xz) / wide + push.x * 0.7;
            // Banks that roll: high in one place, nearly nothing in the next.
            float top = 0.25 + 1.3 * textureLod(grain, vec3(s.x * 0.4, 0.3, s.z * 0.4), 0.0).r;
            body = smoothstep(1.0, 0.35, d) * smoothstep(top, 0.0, h) * smoothstep(0.0, 0.1, h) * 0.75;
            s.xz += push * 0.3;
          } else {
            float a = t * 0.25 + q.y * 0.35;
            q.xz = mat2(cos(a), sin(a), -sin(a), cos(a)) * q.xz;
            s = vec3(q.x, q.y * 0.55 + t * 0.35, q.z) / 2.4 + seed;
            vec2 push = textureLod(grain, s * 0.5, 0.0).ba - 0.5;
            float d = (length(q.xz + push * 0.7) - wide * 0.95) / 0.5;
            body = exp(-d * d) * smoothstep(1.0, 0.55, h) * smoothstep(0.0, 0.08, h) * 1.1;
            s.xz += push * 0.25;
          }
          if (body < 0.02) return 0.0;
          float n = textureLod(grain, s, 0.0).r;
          if (fine) n = n * 0.6 + textureLod(grain, s * 2.3 + vec3(0.0, -t * 0.05, 0.0), 0.0).g * 0.34 + textureLod(grain, s * 5.3 + n * 0.3, 0.0).g * 0.2;
          return max(0.0, body - (1.0 - n) * fray) * vHow.z * 7.0;
        }

        /** Light that arrives there from all sides, and the side most of it comes from. */
        vec3 arriving(vec3 p, vec3 n, out vec3 way) {
          vec3 at = airAt(p);
          vec4 r = texture(airR, at), g = texture(airG, at), b = texture(airB, at);
          way = r.gba * 0.35 + g.gba * 0.5 + b.gba * 0.15;
          way /= max(length(way), 1e-4);
          vec4 k = vec4(1.0, n * 1.25);
          vec3 lamps = max(vec3(dot(r, k), dot(g, k), dot(b, k)), vec3(0.0));
          if (dayHow.x <= 0.0) return lamps;
          // By day it shines on the side of the sun, or from wherever the sky is open.
          if (daySun.r > 0.0) way = dayWay;
          return (daylit(lamps, p, n) + daySun * (0.2 + 0.5 * max(dot(n, dayWay), 0.0)) * dayShadow(p, vec3(0.0), 1.0)) * mix(1.0, 0.55, dayHow.x);
        }

        void main() {
          vec3 ray = normalize(vPlace - cameraPosition);
          vec3 a = (vLow - cameraPosition) / ray, b = (vHigh - cameraPosition) / ray, lo = min(a, b), hi = max(a, b);
          float from_ = max(max(lo.x, max(lo.y, lo.z)), 0.0), to = min(hi.x, min(hi.y, hi.z));
          float d = texelFetch(depth, ivec2(floor(gl_FragCoord.xy) * shrink + 0.01), 0).r;
          float wall = near * far / (far - d * (far - near)) / max(dot(ray, ahead), 0.05);
          to = min(to, wall);
          if (to <= from_) discard;
          float stride = (to - from_) / float(STEPS);
          float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
          vec3 sum = vec3(0.0);
          float through = 1.0, e = vHow.x * 0.14;
          for (int i = 0; i < STEPS; i++) {
            float s = from_ + (float(i) + turn) * stride;
            vec3 p = cameraPosition + ray * s;
            // It thins out before your face, so nothing fills the screen.
            float much = thickness(p, true) * smoothstep(0.3, 2.0, s);
            if (much < 0.01) continue;
            float here = thickness(p, false);
            vec3 n = vec3(here - thickness(p + vec3(e, 0.0, 0.0), false), here - thickness(p + vec3(0.0, e, 0.0), false), here - thickness(p + vec3(0.0, 0.0, e), false));
            n /= length(n) + 0.25;
            vec3 way, light = arriving(p, n, way);
            float shade = thickness(p + way * vHow.x * 0.22, false) + thickness(p + way * vHow.x * 0.6, false);
            // Light that comes from behind shines through.
            float ahead_ = max(0.0, dot(ray, way));
            light *= (0.25 + 0.95 * exp(-shade * vHow.x * 0.8)) * (1.0 + 1.3 * ahead_ * ahead_ * ahead_);
            light += thoughts(p, n) * 0.8 + vGlow * (0.35 + 0.65 * exp(-much));
            float kept = exp(-much * stride * 2.2);
            sum += through * (1.0 - kept) * light;
            through *= kept;
            if (through < 0.02) break;
          }
          float whole = 1.0 - through;
          if (whole < 0.002) discard;
          gl_FragColor = vec4(hazed(sum / whole, from_) * whole, whole);
        }`,
    });
    const mesh = new Mesh(this.shape, this.paint);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
  }

  resize(width: number, height: number): void {
    this.size = [width, height];
    this.fit();
  }

  use(level: number): void {
    if (level === this.level) return;
    this.level = level;
    this.paint.defines.STEPS = level > 1 ? 44 : 30;
    this.paint.needsUpdate = true;
    this.fit();
  }

  /** After the world is drawn, while its depth is still there. */
  draw(camera: PerspectiveCamera): void {
    const r = this.renderer;
    const { x, y, z } = camera.position;
    const off = (c: Cloud): number => Math.hypot(c.at[0] - x, c.at[1] + c.high / 2 - y, c.at[2] - z);
    const all = this.level === 0 ? [] : [...this.own, ...clouds].toSorted((a, b) => off(b) - off(a)).slice(-MOST);
    all.forEach((c, i) => {
      this.from.setXYZW(i, ...c.at, c.seed);
      this.how.setXYZW(i, c.wide, c.high, c.much, SHAPES.indexOf(c.shape));
      this.glow.setXYZ(i, ...(c.glow ?? [0, 0, 0] as const));
    });
    for (const a of [this.from, this.how, this.glow]) a.needsUpdate = true;
    this.shape.instanceCount = all.length;
    const u = this.paint.uniforms;
    [u.near.value, u.far.value] = [camera.near, camera.far];
    camera.getWorldDirection(u.ahead.value as Vector3);
    r.setRenderTarget(this.target);
    const alpha = r.getClearAlpha();
    r.setClearAlpha(0);
    r.clear();
    r.setClearAlpha(alpha);
    const autoClear = r.autoClear;
    r.autoClear = false;
    if (all.length > 0) r.render(this.scene, camera);
    r.autoClear = autoClear;
  }

  private fit(): void {
    const k = this.level > 1 ? 1 : 0.5;
    this.target.setSize(Math.max(1, Math.round(this.size[0] * k)), Math.max(1, Math.round(this.size[1] * k)));
    // Pixels of this one to pixels of the depth, which the shader divides by.
    this.paint.uniforms.shrink.value = this.size[0] / this.target.width;
  }
}

/** A block of noise that repeats: round billows, small billows, and two slow drifts to push things around with. */
function billows(): Data3DTexture {
  const N = 64;
  const out = new Uint8Array(N * N * N * 4);
  const chance = (x: number, y: number, z: number, k: number): number => {
    let h = (x * 374761393 + y * 668265263 + z * 1274126177 + k * 974634777) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  /** 1 in the middle of a cell's point and 0 far from any. */
  const cells = (many: number, k: number): Float32Array => {
    const points = new Float32Array(many ** 3 * 3);
    for (let i = 0, z = 0; z < many; z++) for (let y = 0; y < many; y++) for (let x = 0; x < many; x++) for (let c = 0; c < 3; c++) points[i++] = [x, y, z][c] + chance(x, y, z, k + c);
    const f = new Float32Array(N ** 3);
    const wrap = (v: number): number => (v + many) % many;
    for (let i = 0, z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
      const [px, py, pz] = [(x / N) * many, (y / N) * many, (z / N) * many];
      const [cx, cy, cz] = [Math.floor(px), Math.floor(py), Math.floor(pz)];
      let best = 9;
      for (let dz = -1; dz <= 1; dz++) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const j = (wrap(cz + dz) * many * many + wrap(cy + dy) * many + wrap(cx + dx)) * 3;
        const ax = points[j] + (cx + dx < 0 ? -many : cx + dx >= many ? many : 0) - px;
        const ay = points[j + 1] + (cy + dy < 0 ? -many : cy + dy >= many ? many : 0) - py;
        const az = points[j + 2] + (cz + dz < 0 ? -many : cz + dz >= many ? many : 0) - pz;
        best = Math.min(best, ax * ax + ay * ay + az * az);
      }
      f[i] = Math.max(0, 1 - Math.sqrt(best));
    }
    return f;
  };
  const drift = (many: number, k: number): Float32Array => {
    const f = new Float32Array(N ** 3);
    const ease = (v: number): number => v * v * (3 - 2 * v);
    for (let i = 0, z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
      const p = [x, y, z].map((v) => (v / N) * many);
      const [a, b, c] = p.map(Math.floor);
      const [u, v, w] = p.map((q) => ease(q - Math.floor(q)));
      let sum = 0;
      for (let n = 0; n < 8; n++) {
        const [dx, dy, dz] = [n & 1, (n >> 1) & 1, n >> 2];
        sum += chance((a + dx) % many, (b + dy) % many, (c + dz) % many, k) * (dx ? u : 1 - u) * (dy ? v : 1 - v) * (dz ? w : 1 - w);
      }
      f[i] = sum;
    }
    return f;
  };
  const [c4, c8, c16, d4, d8, e4, e8] = [cells(4, 1), cells(8, 11), cells(16, 21), drift(4, 31), drift(9, 41), drift(4, 51), drift(9, 61)];
  for (let i = 0; i < N ** 3; i++) {
    out[i * 4] = 255 * Math.min(1, 0.1 + c4[i] * 0.62 + c8[i] * 0.3 + (d8[i] - 0.5) * 0.35);
    out[i * 4 + 1] = 255 * Math.min(1, 0.1 + c8[i] * 0.6 + c16[i] * 0.4);
    out[i * 4 + 2] = 255 * (d4[i] * 0.7 + d8[i] * 0.3);
    out[i * 4 + 3] = 255 * (e4[i] * 0.7 + e8[i] * 0.3);
  }
  const t = new Data3DTexture(out, N, N, N);
  t.format = RGBAFormat;
  t.minFilter = t.magFilter = LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = RepeatWrapping;
  t.needsUpdate = true;
  return t;
}
