import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial, Sphere, Vector3 } from 'three';
import type { Piece } from '../content/mile/index.ts';
import { Rng } from '../sim/rng.ts';
import { SHOAL } from './dress/shrine.ts';
import { GRAIN } from './grain.ts';
import { LIGHT_PARS, shared, sharedBlock } from './light.ts';

/** Koi in the water, and over it five made of light, as long as a car. Nobody says who switched them on. */
const WATER = 14, LIGHT = 5;

/** A fish one meter long that looks along x: `position`, and in `fin` how far out on a fin a corner is and how far back on the body. */
function fish(): BufferGeometry {
  const at: number[] = [], fin: number[] = [], index: number[] = [], rings = 16, round = 10;
  for (let i = 0; i <= rings; i++) for (let k = 0; k <= round; k++) {
    const t = i / rings, a = (k / round) * Math.PI * 2, r = Math.max(0.002, 0.125 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.07)) ** 0.75 * (1 - 0.35 * t));
    at.push(0.5 - t * 0.82, Math.sin(a) * r * 1.12, Math.cos(a) * r);
    fin.push(0, t);
    if (i && k) { const n = i * (round + 1) + k; index.push(n, n - 1, n - round - 1, n - 1, n - round - 2, n - round - 1); }
  }
  /** A sheet of five ribs from a line on the body to a line out in the water. */
  const sheet = (a: readonly number[], b: readonly number[], c: readonly number[], d: readonly number[]): void => {
    for (let i = 0; i <= 5; i++) for (let k = 0; k <= 4; k++) {
      const [u, v] = [i / 5, k / 4], p = [0, 1, 2].map((m) => (a[m] * (1 - u) + b[m] * u) * (1 - v) + (c[m] * (1 - u) + d[m] * u) * v);
      at.push(p[0] - 0.05 * v * Math.sin(u * Math.PI), p[1], p[2]);
      fin.push(0.15 + 0.85 * v, 0.5 - p[0]);
      if (i && k) { const n = at.length / 3 - 1; index.push(n, n - 1, n - 5, n - 1, n - 6, n - 5); }
    }
  };
  // The tail in two halves, a long fin on the back, and two pairs below.
  sheet([-0.28, 0.02, 0], [-0.3, 0, 0], [-0.66, 0.24, 0], [-0.5, 0.01, 0]); sheet([-0.28, -0.02, 0], [-0.3, 0, 0], [-0.66, -0.22, 0], [-0.5, 0, 0]);
  sheet([0.16, 0.12, 0], [-0.14, 0.09, 0], [0.04, 0.24, 0], [-0.26, 0.15, 0]);
  for (const k of [-1, 1]) { sheet([0.25, -0.05, k * 0.1], [0.16, -0.06, k * 0.1], [0.12, -0.11, k * 0.32], [0, -0.1, k * 0.2]); sheet([-0.06, -0.08, k * 0.05], [-0.13, -0.07, k * 0.05], [-0.16, -0.15, k * 0.17], [-0.25, -0.12, k * 0.1]); }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  g.setAttribute('fin', new BufferAttribute(new Float32Array(fin), 2));
  g.setIndex(index);
  return g;
}

const SWIM = /* glsl */ `
  attribute vec2 fin;
  /** The middle of its round and how wide that is, where on it, how fast, how long the fish is, how high it swims. */
  attribute vec4 way;
  attribute vec4 own;
  attribute vec3 tint;
  uniform float time;
  uniform vec3 pond;
  varying vec3 vPlace, vTint, vNormal;
  varying vec3 vOn;
  vec3 along(float a) {
    float wob = 1.0 + 0.16 * sin(a * 3.0 + own.x * 5.0);
    return vec3(way.x + cos(a) * way.z * wob, own.w + LIFT * (0.5 + 0.5 * sin(a * 1.5 + own.x * 3.0)), way.y + sin(a) * way.w * wob);
  }
  void main() {
    float a = own.x * 6.2832 + time * own.y, turn = sign(own.y), size = own.z;
    vec3 here = along(a), ahead = normalize(along(a + 0.03 * turn) - here);
    vec3 side = normalize(cross(ahead, vec3(0.0, 1.0, 0.0))), up = cross(side, ahead);
    // The body bends from the shoulders back, and the fins follow a little later.
    float back = clamp(fin.y, 0.0, 1.4), beat = time * (2.2 + 5.0 * abs(own.y)) + own.x * 40.0;
    vec3 p = position;
    p.z += sin(beat - back * 4.2 - fin.x * 0.9) * 0.085 * back * back * (1.0 + fin.x * 0.7);
    if (fin.x > 0.0 && abs(position.z) > 0.03) p.y += sin(beat * 0.5 + position.x * 6.0) * 0.05 * fin.x;
    vPlace = pond + here + (ahead * p.x + up * p.y + side * p.z) * size;
    vNormal = normalize(up * position.y + side * position.z + ahead * 0.0001);
    vTint = tint;
    vOn = vec3(fin, own.x);
    gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (vPlace - cameraPosition), 1.0);
  }`;

const body = fish();
const NOISE = GRAIN.slice(0, GRAIN.indexOf('/** 1 on the tile'));
/** All fish of one pond: those in the water and those of light. They swim in the shader, so nothing has to be done for them later. */
export function shoal(p: Piece): Mesh[] {
  const rng = new Rng(`shoal ${p.seed}`, 'looks'), pond = { value: new Vector3(p.x, 0, p.z) };
  const make = (many: number, one: (i: number) => { way: number[]; own: number[]; tint: number }, paint: ShaderMaterial, high: number): Mesh => {
    const g = new InstancedBufferGeometry(), [way, own, tint]: number[][] = [[], [], []];
    for (const name of ['position', 'fin']) g.setAttribute(name, body.getAttribute(name));
    g.setIndex(body.index);
    for (let i = 0; i < many; i++) { const f = one(i); way.push(...f.way); own.push(...f.own); tint.push(...new Color(f.tint).toArray()); }
    g.setAttribute('way', new InstancedBufferAttribute(new Float32Array(way), 4));
    g.setAttribute('own', new InstancedBufferAttribute(new Float32Array(own), 4));
    g.setAttribute('tint', new InstancedBufferAttribute(new Float32Array(tint), 3));
    g.instanceCount = many;
    g.boundingSphere = new Sphere(new Vector3(p.x, high / 2, p.z), Math.max(p.w, p.d) * 0.7 + high);
    return new Mesh(g as BufferGeometry, paint);
  };
  const water = make(WATER, (i) => {
    const r = rng.range(0.16, 0.4);
    return { way: [rng.range(-0.06, 0.06) * p.w, rng.range(-0.06, 0.06) * p.d, r * p.w * 0.9, r * p.d * 0.9], own: [rng.next(), (i % 3 ? 1 : -1) * rng.range(0.05, 0.12), rng.range(0.45, 0.8), 0.052], tint: [0xe8dccc, 0xd8481c, 0xe8dccc, 0xd89a2c, 0x1c1c22, 0xd8381c][i % 6] };
  }, koi(pond), 1);
  const light = make(LIGHT, (i) => ({
    way: [rng.range(-1, 1), rng.range(-1, 1), p.w * (0.26 + i * 0.05), p.d * (0.26 + i * 0.055)], own: [i / LIGHT + rng.range(-0.06, 0.06), (i === 3 ? -1 : 1) * rng.range(0.1, 0.16), [3.4, 2.4, 2.9, 2.1, 4.2][i], 2 + i * 0.55], tint: SHOAL[i],
  }), spirit(pond), 9);
  light.renderOrder = 4;
  return [water, light];
}

/** In the water: flat under the surface, paler where the back comes up. */
const koi = (pond: { value: Vector3 }): ShaderMaterial => new ShaderMaterial({
  uniformsGroups: [sharedBlock], uniforms: { ...shared, pond }, side: DoubleSide,
  // Pressed flat, so that a fish lies between the water and the leaves on it.
  vertexShader: SWIM.replace('LIFT', '0.0').replace('vTint = tint;', 'vPlace.y = own.w + 0.004 * (1.0 + position.y); vTint = tint;'),
  fragmentShader: /* glsl */ `
    varying vec3 vPlace, vTint, vNormal, vOn;
    ${LIGHT_PARS}
    ${NOISE}
    void main() {
      float patchy = soft(vec2(vOn.y * 5.0 + vOn.z * 31.0, vNormal.y * 1.4 + vOn.z * 17.0));
      vec3 c = mix(vTint, vec3(0.86, 0.8, 0.72), step(0.56, patchy)) * (1.0 - 0.5 * vOn.x);
      c *= air(vPlace + vec3(0.0, 0.3, 0.0), vec3(0.0, 1.0, 0.0)) * (0.35 + 0.5 * max(0.0, vNormal.y)) + 0.004;
      // A hand of green water over it.
      gl_FragColor = vec4(hazed(c * vec3(0.62, 0.8, 0.7), distance(cameraPosition, vPlace)), 1.0);
    }`,
});

/** Of light: a rim, scales that run from head to tail, and lines as on an old screen. */
const spirit = (pond: { value: Vector3 }): ShaderMaterial => new ShaderMaterial({
  uniformsGroups: [sharedBlock], uniforms: { ...shared, pond }, side: DoubleSide, transparent: true, depthWrite: false, blending: AdditiveBlending,
  vertexShader: SWIM.replace('LIFT', '2.6'),
  fragmentShader: /* glsl */ `
    uniform float time;
    varying vec3 vPlace, vTint, vNormal, vOn;
    ${LIGHT_PARS}
    ${NOISE}
    void main() {
      vec3 look = normalize(cameraPosition - vPlace);
      float far = distance(cameraPosition, vPlace), fine = smoothstep(40.0, 8.0, far);
      float rim = pow(1.0 - abs(dot(normalize(vNormal), look)), 2.0);
      vec2 q = vec2(vOn.y * 26.0, atan(vNormal.y, length(vNormal.xz)) * 7.0);
      q.x += 0.5 * step(0.5, fract(q.y * 0.5));
      float scale = smoothstep(0.25, 0.55, length(fract(q) - vec2(0.2, 0.5)));
      float ribs = 0.35 + 0.65 * smoothstep(0.3, 0.0, abs(fract(vOn.y * 34.0 + vPlace.y * 2.0) - 0.5));
      float line = mix(0.75, 0.55 + 0.45 * step(0.35, fract(vPlace.y * 46.0 - time * 1.5)), fine);
      float run = 0.6 + 0.8 * smoothstep(0.75, 1.0, sin(vOn.y * 5.0 - time * 1.7 + vOn.z * 20.0));
      float much = vOn.x > 0.0 ? (1.0 - 0.75 * vOn.x) * ribs * 0.42 : 0.05 + 0.6 * rim + 0.2 * mix(0.5, scale, fine) * run;
      // An eye, which looks at nobody.
      if (vOn.x == 0.0) { float eye = length(vec2((vOn.y - 0.13) * 20.0, (vNormal.y - 0.35) * 2.6)); much = mix(much, eye < 0.45 ? 0.0 : 1.1, smoothstep(1.0, 0.85, eye)); }
      // White patches, as on the real ones.
      vec3 tint = mix(vTint, vec3(0.75, 0.72, 0.66), 0.7 * step(0.6, soft(vec2(vOn.y * 4.0 + vOn.z * 31.0, vNormal.y + vOn.z * 17.0))));
      gl_FragColor = vec4(tint * much * line * 1.5 * exp(-far * 0.006) * (0.35 + 0.65 * dayHow.y), 1.0);
    }`,
});
