import {
  BackSide, BoxGeometry, CustomBlending, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Matrix4, Mesh, NearestFilter, OneFactor, OneMinusSrcAlphaFactor,
  Scene, ShaderMaterial, WebGLRenderTarget, type PerspectiveCamera, type Texture, type Vector3, type WebGLRenderer,
} from 'three';
import { shared } from './light.ts';

/** How much of it there is, by the setting. */
const MUCH = [0, 0.55, 1] as const;
/** Places at once. The oldest make room for new ones. */
const MOST = 160;
/** People who are in it, from head to foot, and places that stay. */
const ON = 72;
/** Seconds until a place is as gray as before, and how long it takes to get there. */
const STAYS = 24;
const GOES = 16;

/** Somewhere a power went off. */
interface Place { at: Vector3; wide: number; wait: number }
/** Somebody who was hit: as much as `much`, 0 to 1. Filled anew for every moment. */
interface Body { at: Vector3; tall: number; wide: number; much: number }

const fresh: Place[] = [];
export const bodies: Body[] = [];
/** Places that have their colors back for good, the nearest of them. Filled anew for every moment, too. */
export const stays: Body[] = [];
/** And where nothing has any color at all, for as long as somebody stands there. Filled anew for every moment, and no setting turns it off. */
export const grays: Body[] = [];
let over = false;

/** `wide` in meters, `wait` in seconds. */
export const relight = (at: Vector3, wide: number, wait = 0): void => void fresh.push({ at: at.clone(), wide, wait });
/** The world starts over, and it is gray again. */
export function dim(): void {
  fresh.length = bodies.length = grays.length = 0;
  over = true;
}

/**
 * Where a power went off, the gray is gone for a while: things there have their own colors, and better light. Nothing is
 * painted on them. Each place is a ball in the finished picture, and every pixel in it asks how deep it lies. What comes
 * out is one number, how far the gray has gone, and night-air.ts grades the picture by it.
 */
export class Relit {
  readonly target = new WebGLRenderTarget(8, 8, { depthBuffer: false, minFilter: NearestFilter, magFilter: NearestFilter });
  private much = 1;
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly shape = new InstancedBufferGeometry();
  private readonly parts: InstancedBufferAttribute[];
  private readonly mask: ShaderMaterial;
  private next = 0;
  private count = 0;

  constructor(renderer: WebGLRenderer, depth: Texture) {
    this.renderer = renderer;
    const box = new BoxGeometry(2, 2, 2);
    this.shape.index = box.index;
    this.shape.setAttribute('position', box.getAttribute('position'));
    this.parts = ['spot', 'how'].map((name) => {
      const a = new InstancedBufferAttribute(new Float32Array((MOST + ON) * 4), 4).setUsage(DynamicDrawUsage) as InstancedBufferAttribute;
      this.shape.setAttribute(name, a);
      return a;
    });
    this.mask = new ShaderMaterial({
      uniforms: { depth: { value: depth }, time: shared.time, back: { value: new Matrix4() } },
      side: BackSide, transparent: true, depthTest: false, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
      vertexShader: /* glsl */ `
        // spot: place and size. how: how tall it is, how much, when it came, or below 0 for somebody who was hit, and 1 where it takes the color instead.
        attribute vec4 spot, how;
        uniform float time;
        flat varying vec3 vSpot, vSize;
        flat varying float vMuch, vTakes;
        void main() {
          vTakes = how.w;
          float age = time - how.z;
          bool worn = how.z < 0.0;
          float grown = worn ? 1.0 : 1.0 - 0.7 * exp(-age * 7.0);
          vSpot = spot.xyz;
          vSize = vec3(spot.w, how.x, spot.w) * grown;
          vMuch = how.y * (worn ? 1.0 : smoothstep(${(STAYS + GOES).toFixed(1)}, ${STAYS.toFixed(1)}, age));
          if (vMuch <= 0.0 || (!worn && age < 0.0) || spot.w / distance(spot.xyz, cameraPosition) < 0.004) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
          gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (spot.xyz + position * vSize - cameraPosition), 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D depth;
        uniform mat4 back;
        flat varying vec3 vSpot, vSize;
        flat varying float vMuch, vTakes;
        void main() {
          vec2 u = gl_FragCoord.xy / vec2(textureSize(depth, 0));
          float d = texture2D(depth, u).r;
          if (d >= 1.0) discard;
          vec4 w = back * vec4(vec3(u, d) * 2.0 - 1.0, 1.0);
          float l = length((w.xyz / w.w - vSpot) / vSize);
          // No edge anywhere, or it would look like paint.
          float a = smoothstep(1.0, 0.15, l) * vMuch;
          if (a < 0.004) discard;
          gl_FragColor = vec4(a * (1.0 - vTakes), a * vTakes, 0.0, a);
        }`,
    });
    const mesh = new Mesh(this.shape, this.mask);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
  }

  resize(width: number, height: number): void {
    this.target.setSize(width, height);
  }

  use(level: number): void {
    this.much = MUCH[level] ?? 1;
  }

  /** After the world is drawn, while its depth is still there. */
  draw(camera: PerspectiveCamera): void {
    const [spot, how] = this.parts;
    if (over) this.next = this.count = 0;
    over = false;
    for (const s of fresh) {
      const i = this.next;
      this.next = (this.next + 1) % MOST;
      this.count = Math.min(MOST, this.count + 1);
      spot.setXYZW(i, s.at.x, s.at.y, s.at.z, s.wide);
      how.setXYZW(i, s.wide, this.much, shared.time.value + s.wait, 0);
    }
    const came = fresh.length > 0;
    fresh.length = 0;
    // People come right behind the places, and are written anew each time.
    const all = [...grays.slice(0, 4), ...bodies.slice(0, 32), ...stays], worn = Math.min(ON, all.length);
    for (let n = 0; n < worn; n++) {
      const o = all[n];
      spot.setXYZW(this.count + n, o.at.x, o.at.y, o.at.z, o.wide);
      const takes = grays.includes(o);
      how.setXYZW(this.count + n, o.tall, o.much * (takes ? 1 : this.much), -1, takes ? 1 : 0);
    }
    if (came || worn > 0) for (const p of this.parts) p.needsUpdate = true;
    this.shape.instanceCount = this.much > 0 || grays.length > 0 ? this.count + worn : 0;
    (this.mask.uniforms.back.value as Matrix4).multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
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
