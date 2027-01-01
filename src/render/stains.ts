import {
  BackSide, BoxGeometry, CustomBlending, DynamicDrawUsage, HalfFloatType, InstancedBufferAttribute, InstancedBufferGeometry, Matrix4, Mesh, NearestFilter, OneFactor, OneMinusSrcAlphaFactor,
  Scene, ShaderMaterial, WebGLRenderTarget, type Color, type Data3DTexture, type PerspectiveCamera, type Texture, type Vector3, type WebGLRenderer,
} from 'three';
import { shared } from './light.ts';

/** How many places keep their color, by the setting. The oldest make room for new ones. */
const MANY = [0, 220, 720] as const;
const MOST = MANY[2];
/** People who carry it around on them. */
const ON = 32;

/** Color that landed somewhere and stays. */
export interface Stain {
  at: Vector3;
  /** Meters. */
  wide: number;
  color: Color;
  /** A second color that runs through the first. */
  vein: Color;
  /** Seconds until it arrives. */
  wait?: number;
}
/** Color on somebody: as much as `much`, 0 to 1, from the middle of their body. Filled anew for every moment. */
export interface Coat { at: Vector3; tall: number; wide: number; color: Color; vein: Color; much: number; seed: number }

const fresh: Stain[] = [];
export const coats: Coat[] = [];
let washed = false;

export const stain = (s: Stain): void => void fresh.push({ ...s, at: s.at.clone() });
/** The world starts over, and it is gray again. */
export function wash(): void {
  fresh.length = coats.length = 0;
  washed = true;
}

/**
 * Where powers were used, the world keeps the color. Each stain is a box in the finished picture: every pixel in it asks
 * how deep it lies, works out which place that is, and takes color if the splash reached it. So it lies on walls, curbs,
 * cars and coats alike, and none of them knows about it. What comes out is a picture of color alone, which night-air.ts
 * lays over the gray one.
 */
export class Stains {
  readonly target = new WebGLRenderTarget(8, 8, { type: HalfFloatType, depthBuffer: false, minFilter: NearestFilter, magFilter: NearestFilter });
  private level = 2;
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly shape = new InstancedBufferGeometry();
  private readonly parts: InstancedBufferAttribute[];
  private readonly paint: ShaderMaterial;
  private next = 0;
  private count = 0;

  constructor(renderer: WebGLRenderer, depth: Texture, grain: { value: Data3DTexture }) {
    this.renderer = renderer;
    const box = new BoxGeometry(2, 2, 2);
    this.shape.index = box.index;
    this.shape.setAttribute('position', box.getAttribute('position'));
    this.parts = ['spot', 'hue', 'vein'].map((name) => {
      const a = new InstancedBufferAttribute(new Float32Array((MOST + ON) * 4), 4).setUsage(DynamicDrawUsage) as InstancedBufferAttribute;
      this.shape.setAttribute(name, a);
      return a;
    });
    this.paint = new ShaderMaterial({
      uniforms: { depth: { value: depth }, grain, time: shared.time, back: { value: new Matrix4() } },
      side: BackSide, transparent: true, depthTest: false, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
      vertexShader: /* glsl */ `
        // spot: place and size. hue: color and when it landed. vein: color, and below 0 how tall a body is that wears it.
        attribute vec4 spot, hue, vein;
        uniform float time;
        flat varying vec4 vSpot, vHue, vVein;
        void main() {
          vSpot = spot; vHue = hue; vVein = vein;
          bool worn = vein.w < 0.0;
          vec3 size = worn ? vec3(spot.w, -vein.w, spot.w) : vec3(spot.w * 1.7, spot.w * 2.1, spot.w * 1.7);
          float far = distance(spot.xyz, cameraPosition);
          // Too far off to be more than a dot, or not here yet.
          if (spot.w <= 0.0 || spot.w / far < 0.004 || (!worn && time < hue.w)) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
          gl_Position = projectionMatrix * viewMatrix * vec4(spot.xyz + position * size, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D depth;
        uniform highp sampler3D grain;
        uniform mat4 back;
        uniform float time;
        flat varying vec4 vSpot, vHue, vVein;
        float speck(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
        void main() {
          vec2 u = gl_FragCoord.xy / vec2(textureSize(depth, 0));
          float d = texture2D(depth, u).r;
          if (d >= 1.0) discard;
          vec4 w = back * vec4(vec3(u, d) * 2.0 - 1.0, 1.0);
          vec3 p = w.xyz / w.w, q = p - vSpot.xyz;
          float far = distance(p, cameraPosition), a, edge, age = 9.0;
          bool worn = vVein.w < 0.0;
          if (worn) {
            // On somebody it grows from the chest, and it goes with them.
            vec3 s = q / vec3(vSpot.w, -vVein.w, vSpot.w);
            float l = length(s);
            if (l > 1.0) discard;
            vec3 at = q * 0.55 + vHue.w;
            float n = texture(grain, at).r * 0.7 + texture(grain, at * 3.1).g * 0.3;
            edge = l * 0.6 + (1.0 - n) * 0.75;
            a = smoothstep(1.0, 0.86, edge);
          } else {
            age = time - vHue.w;
            float r = vSpot.w * (1.0 - 0.75 * exp(-age * 9.0)), seed = fract(vSpot.x * 3.1 + vSpot.z * 7.3) * 9.0;
            vec3 flat_ = cross(dFdx(p), dFdy(p));
            float wall = 1.0 - smoothstep(0.3, 0.7, abs(flat_.y) / max(length(flat_), 1e-9));
            // On a wall it runs down, in threads, and takes its time.
            if (wall > 0.0 && q.y < 0.0) {
              float thread = texture(grain, vec3(p.x * 0.9, seed, p.z * 0.9)).g;
              q.y *= mix(1.0, 0.42, wall * smoothstep(0.42, 0.62, thread) * (1.0 - exp(-age * 0.7)));
            }
            float l = length(q) / r;
            if (l > 1.7) discard;
            vec3 at = p * 0.31 + seed;
            float n = texture(grain, at).b, m = texture(grain, at * 3.7).r, f = texture(grain, at * 9.0).g;
            edge = l + (n - 0.5) * 1.1 + (0.45 - m) * 0.5 + (0.4 - f) * 0.16;
            a = smoothstep(1.0, 0.94, edge);
            // What splashed further lies around it in drops.
            a = max(a, smoothstep(0.56, 0.62, texture(grain, p * 0.83 + seed).g) * smoothstep(1.7, 0.7, l + (n - 0.5) * 0.8));
          }
          if (a < 0.01) discard;
          // Color gathers where it dried last, and the second one runs through it.
          float rim = smoothstep(0.72, 0.97, edge);
          float vein = smoothstep(0.42, 0.66, texture(grain, p * 0.47 + 3.0).b * 0.7 + texture(grain, p * 2.1).r * 0.35);
          vec3 c = mix(vHue.rgb, vVein.rgb, vein * 0.75);
          float bright = 0.8 + 0.5 * rim + 2.4 * exp(-age * 2.6);
          // Flakes that came to rest catch the light now and then.
          vec3 cell = floor(p * 70.0);
          float s = speck(cell);
          bright += step(0.975, s) * smoothstep(9.0, 3.0, far) * (2.0 + 5.0 * pow(0.5 + 0.5 * sin(time * (0.6 + s * 40.0 - 38.0) + s * 900.0), 6.0));
          a *= 0.94 * exp(-far * 0.004);
          gl_FragColor = vec4(c * bright * a, a);
        }`,
    });
    const mesh = new Mesh(this.shape, this.paint);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
  }

  resize(width: number, height: number): void {
    this.target.setSize(width, height);
  }

  use(level: number): void {
    if (level === this.level) return;
    this.level = level;
    this.next = this.count = 0;
  }

  /** After the world is drawn, while its depth is still there. */
  draw(camera: PerspectiveCamera): void {
    const [spot, hue, vein] = this.parts;
    const most = MANY[this.level];
    if (washed) this.next = this.count = 0;
    washed = false;
    for (const s of most > 0 ? fresh : []) {
      const i = this.next;
      this.next = (this.next + 1) % most;
      this.count = Math.min(most, this.count + 1);
      spot.setXYZW(i, s.at.x, s.at.y, s.at.z, s.wide);
      hue.setXYZW(i, s.color.r, s.color.g, s.color.b, shared.time.value + (s.wait ?? 0));
      vein.setXYZW(i, s.vein.r, s.vein.g, s.vein.b, 1);
    }
    const came = most > 0 && fresh.length > 0;
    fresh.length = 0;
    // People come right behind the places, and are written anew each time.
    const worn = most > 0 ? Math.min(ON, coats.length) : 0;
    for (let n = 0; n < worn; n++) {
      const o = coats[n];
      const k = 0.35 + 0.75 * o.much;
      const i = this.count + n;
      spot.setXYZW(i, o.at.x, o.at.y, o.at.z, o.wide * k);
      hue.setXYZW(i, o.color.r, o.color.g, o.color.b, o.seed);
      vein.setXYZW(i, o.vein.r, o.vein.g, o.vein.b, -o.tall * k);
    }
    if (came || worn > 0) for (const p of this.parts) p.needsUpdate = true;
    this.shape.instanceCount = this.count + worn;
    (this.paint.uniforms.back.value as Matrix4).multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    const r = this.renderer;
    r.setRenderTarget(this.target);
    const alpha = r.getClearAlpha();
    r.setClearAlpha(0);
    r.clear();
    r.setClearAlpha(alpha);
    const { autoClear } = r;
    r.autoClear = false;
    if (this.shape.instanceCount > 0) r.render(this.scene, camera);
    r.autoClear = autoClear;
  }
}
