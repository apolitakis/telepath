import { BufferAttribute, BufferGeometry, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial, Vector3, Vector4 } from 'three';
import { Rng } from '../sim/rng.ts';
import type { Box } from '../content/shape.ts';
import { GRAIN } from './grain.ts';
import { LIGHT_PARS, shared, sharedBlock } from './light.ts';

/** How many tufts stand around you, by the setting for small things. */
const TUFTS = [14_000, 42_000, 90_000];
/** They fill a square this wide that goes with you. Past it the ground's own paint does. */
const WIDE = 44;
const LAWNS = 8;
const BLADES = 6;

/** Grass you can see from your knees, on whatever lawns are near. The same blades wrap around you, each on a spot of its own in the world. */
export class Lawn {
  readonly mesh: Mesh<BufferGeometry, ShaderMaterial>;
  private readonly lawns = new Set<readonly Box[]>();
  private readonly near = Array.from({ length: LAWNS }, () => new Vector4(1, 1, 0, 0));
  private readonly middle = { value: new Vector3() };
  private readonly g = new InstancedBufferGeometry();

  constructor() {
    const rng = new Rng('grass', 'looks');
    // A tuft: blades that lean away from one root, each a bent sliver of three triangles. The third number is how far up the blade.
    const at: number[] = [], index: number[] = [];
    for (let i = 0; i < BLADES; i++) {
      const a = (i / BLADES) * Math.PI * 2 + rng.range(-0.4, 0.4), out = rng.range(0.2, 0.8), high = rng.range(0.55, 1), root = rng.range(0.1, 0.5);
      const [dx, dz] = [Math.cos(a), Math.sin(a)], n = at.length / 3;
      for (const [side, up] of [[-1, 0], [1, 0], [-0.75, 0.55], [0.75, 0.55], [0, 1]]) at.push(dx * (root + out * up * up) - dz * side * 0.05, up * high, dz * (root + out * up * up) + dx * side * 0.05);
      index.push(n, n + 1, n + 2, n + 1, n + 3, n + 2, n + 2, n + 3, n + 4);
    }
    this.g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
    this.g.setIndex(index);
    const spot = new Float32Array(TUFTS[2] * 4);
    for (let i = 0; i < spot.length; i++) spot[i] = rng.next();
    this.g.setAttribute('spot', new InstancedBufferAttribute(spot, 4));
    this.g.instanceCount = 0;
    this.mesh = new Mesh(this.g as BufferGeometry, new ShaderMaterial({
      uniformsGroups: [sharedBlock], uniforms: { ...shared, lawns: { value: this.near }, middle: this.middle }, side: DoubleSide,
      vertexShader: /* glsl */ `
        attribute vec4 spot;
        uniform float time;
        uniform vec3 middle;
        uniform vec4 lawns[${LAWNS}];
        varying vec3 vPlace;
        varying vec2 vBlade;
        ${GRAIN.slice(0, GRAIN.indexOf('/** 1 on the tile'))}
        void main() {
          const float wide = ${WIDE.toFixed(1)};
          vec2 root = middle.xz + (fract(spot.xy - middle.xz / wide) - 0.5) * wide;
          float there = 0.0;
          for (int i = 0; i < ${LAWNS}; i++) there = max(there, step(lawns[i].x + 0.05, root.x) * step(root.x, lawns[i].z - 0.05) * step(lawns[i].y + 0.05, root.y) * step(root.y, lawns[i].w - 0.05));
          // Thin where the ground shows through, and lower toward the rim of what is drawn.
          float bare = smoothstep(0.55, 0.72, cloudy(root * 0.45 + 9.0) + 0.1);
          float high = there * (1.0 - bare) * smoothstep(wide * 0.5, wide * 0.36, distance(root, middle.xz)) * (0.05 + 0.1 * spot.z * (0.6 + 0.8 * soft(root * 0.9)));
          float turn = spot.w * 6.2832, s = sin(turn), c = cos(turn);
          vec3 p = position * vec3(0.085, high, 0.085);
          p.xz = mat2(c, s, -s, c) * p.xz;
          float bend = position.y * position.y * 0.035;
          p.x += bend * (soft(root * 0.35 + vec2(time * 0.7, 0.0)) * 1.6 - 0.5 + 0.25 * sin(time * 2.3 + root.x * 3.0 + spot.w * 9.0));
          p.z += bend * (soft(root * 0.35 + vec2(7.0, time * 0.6)) - 0.5);
          vPlace = vec3(root.x, 0.1, root.y) + p;
          vBlade = vec2(position.y, fract(spot.w * 7.13 + spot.z));
          gl_Position = high < 0.008 ? vec4(0.0, 0.0, 2.0, 1.0) : projectionMatrix * vec4(mat3(viewMatrix) * (vPlace - cameraPosition), 1.0);
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vPlace;
        varying vec2 vBlade;
        ${LIGHT_PARS}
        void main() {
          vec3 tone = mix(vec3(0.03, 0.055, 0.018), vec3(0.1, 0.12, 0.035), vBlade.y * vBlade.y);
          // Roots stand in each other's shade, and wet tips catch what light there is.
          vec3 light = air(vPlace + vec3(0.0, 0.4, 0.0), vec3(0.0, 1.0, 0.0));
          vec3 c = tone * (0.25 + 1.1 * vBlade.x) * light * 1.5 + light * 0.05 * smoothstep(0.7, 1.0, vBlade.x);
          gl_FragColor = vec4(hazed(c, distance(cameraPosition, vPlace)), 1.0);
        }`,
    }));
    this.mesh.frustumCulled = false;
  }

  /** Lawns of one tile. What comes back takes them away. */
  add(ground: readonly Box[]): () => void {
    const own = ground.filter((b) => b.skin === 'leaf');
    this.lawns.add(own);
    return () => void this.lawns.delete(own);
  }

  /** Call it once a frame with where you are. */
  update(eye: Vector3, level: number): void {
    const away = (b: Box): number => Math.max(b.x0 - eye.x, eye.x - b.x1, b.z0 - eye.z, eye.z - b.z1);
    const near = eye.y > 30 ? [] : [...this.lawns].flatMap((list) => list.filter((b) => away(b) < WIDE / 2)).slice(0, LAWNS);
    this.near.forEach((v, i) => (near[i] ? v.set(near[i].x0, near[i].z0, near[i].x1, near[i].z1) : v.set(1, 1, 0, 0)));
    this.middle.value.copy(eye);
    this.g.instanceCount = near.length ? TUFTS[level] : 0;
    this.mesh.visible = near.length > 0;
  }
}
