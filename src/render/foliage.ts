import { BufferAttribute, BufferGeometry, Color, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial } from 'three';
import type { Look } from '../content/looks.ts';
import type { Box } from '../content/shape.ts';
import { Rng } from '../sim/rng.ts';
import { LIGHT_PARS, shared, sharedBlock } from './light.ts';

const leafColor = { value: new Color() };
const leafSecond = { value: new Color() };
/** 0 a pointed leaf, 1 a strip of paper that hangs. */
const leafStrip = { value: 0 };
const VERTEX = /* glsl */ `
  attribute vec3 at, out_;
  attribute vec3 how;
  uniform float time, leafStrip;
  varying vec3 vPlace, vOut;
  varying vec2 vLeaf;
  varying float vTone;
  vec3 turned(vec3 v, float a, float b) {
    v.yz = mat2(cos(b), sin(b), -sin(b), cos(b)) * v.yz;
    v.xz = mat2(cos(a), sin(a), -sin(a), cos(a)) * v.xz;
    return v;
  }
  void main() {
    vLeaf = position.xy;
    vec3 p = position * vec3(0.55, 1.0, 1.0) * how.y;
    p.z += position.y * position.y * 0.25 * how.y;
    p = turned(p, how.x, 0.9 + how.z * 1.4);
    if (leafStrip > 0.5) {
      // The four corners of the leaf, squared up.
      vec2 c = abs(position.y) > 0.5 ? sign(position.yy) : vec2(1.0, -1.0) * sign(position.x);
      vLeaf = vec2(0.3, c.y);
      p = turned(vec3(c.x * 0.3, c.y, sin(c.y * 2.0 + how.z * 6.0) * 0.15) * how.y * 1.25, how.x, (how.z - 0.5) * 0.7);
    }
    float sway = sin(time * 1.3 + at.x * 1.7 + at.z) * 0.025 + sin(time * 3.1 + at.z * 5.0) * 0.008;
    vPlace = at + p + vec3(sway, 0.0, sway * 0.6);
    vOut = normalize(out_ + turned(vec3(0.0, 0.0, 1.0), how.x, how.z * 3.0) * 0.45);
    vTone = how.z;
    gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (vPlace - cameraPosition), 1.0);
  }`;

/** Bushes and treetops: clouds of single leaves that take light as if they were one round body. */
export function foliage(boxes: readonly Box[], look: Look, sprigs: readonly number[] = []): Mesh<BufferGeometry, ShaderMaterial> {
  paintLeaves(look);
  const rng = new Rng('leaves', 'looks');
  const at: number[] = [];
  const out: number[] = [];
  const how: number[] = [];
  for (const b of boxes) {
    if (b.skin !== 'leaf') continue;
    const [cx, cy, cz] = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2];
    const [rx, ry, rz] = [(b.x1 - b.x0) / 2, (b.y1 - b.y0) / 2, (b.z1 - b.z0) / 2];
    const tree = rx > 3;
    const n = Math.round((rx * rz + rx * ry + ry * rz) * (tree ? 110 : 260) * look.leaves.thick);
    // Clumps, so the outline is lumpy.
    const lumps = Array.from({ length: Math.ceil(n / 160) }, () => {
      const a = rng.range(0, Math.PI * 2);
      const y = rng.range(-0.75, 0.85);
      const r = Math.sqrt(1 - y * y) * rng.range(0.35, 0.8);
      return [Math.cos(a) * r, y * 0.7, Math.sin(a) * r, rng.range(0.3, 0.5)];
    });
    for (let i = 0; i < n; i++) {
      const l = lumps[i % lumps.length];
      const y = rng.range(-1, 1);
      const a = rng.range(0, Math.PI * 2);
      const r = Math.sqrt(1 - y * y);
      const d = [Math.cos(a) * r, y, Math.sin(a) * r];
      const k = l[3] * rng.range(0.75, 1.05);
      const p = [cx + (l[0] + d[0] * k) * rx, cy + (l[1] + d[1] * k) * ry, cz + (l[2] + d[2] * k) * rz];
      at.push(...p);
      const o = [d[0] + l[0], d[1] + l[1] + 0.25, d[2] + l[2]];
      const len = Math.hypot(...o) || 1;
      out.push(o[0] / len, o[1] / len, o[2] / len);
      how.push(rng.range(0, Math.PI * 2), rng.range(0.1, 0.2) * (tree ? 1.5 : 1) * look.leaves.size, rng.next());
    }
  }
  for (let i = 0; i < sprigs.length; i += 7) {
    at.push(sprigs[i], sprigs[i + 1], sprigs[i + 2]);
    out.push(sprigs[i + 3], sprigs[i + 4], sprigs[i + 5]);
    how.push(rng.range(0, Math.PI * 2), sprigs[i + 6], rng.next());
  }
  const g = new InstancedBufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array([0, -1, 0, 0.6, -0.2, 0, 0, 1, 0, -0.6, -0.2, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('at', new InstancedBufferAttribute(new Float32Array(at), 3));
  g.setAttribute('out_', new InstancedBufferAttribute(new Float32Array(out), 3));
  g.setAttribute('how', new InstancedBufferAttribute(new Float32Array(how), 3));
  g.instanceCount = at.length / 3;
  const mesh = new Mesh(g, new ShaderMaterial({
    uniformsGroups: [sharedBlock], uniforms: { ...shared, leafColor, leafSecond, leafStrip }, side: DoubleSide, vertexShader: VERTEX,
    fragmentShader: /* glsl */ `
      uniform vec3 leafColor, leafSecond;
      varying vec3 vPlace, vOut;
      varying vec2 vLeaf;
      varying float vTone;
      ${LIGHT_PARS}
      void main() {
        vec3 n = normalize(vOut);
        vec3 look = cameraPosition - vPlace;
        float far = length(look);
        vec3 color = mix(leafColor, leafSecond, step(0.62, fract(vTone * 7.31))) * mix(0.6, 1.35, vTone) * (0.86 + 0.14 * smoothstep(0.0, 0.05, abs(vLeaf.x)));
        float shade = sunny(vPlace, n);
        // Sun comes through a leaf from behind, and warms on the way.
        float front = max(0.0, dot(n, sunWay)), back = max(0.0, -dot(n, sunWay)) * 0.5 + 0.12;
        vec3 c = color * (air(vPlace, n) + sunColor * shade * front + thoughts(vPlace, n)) + color * color * 1.8 * sunColor * shade * back;
        gl_FragColor = vec4(hazed(c, far), 1.0);
      }`,
  }));
  mesh.frustumCulled = false;
  return mesh;
}

/** The same leaves for the shadow map, which only cares where they are. */
export function foliageShadow(mesh: Mesh<BufferGeometry, ShaderMaterial>): Mesh {
  const m = new Mesh(mesh.geometry, new ShaderMaterial({ uniforms: { ...shared, leafStrip }, side: DoubleSide, vertexShader: VERTEX, fragmentShader: 'void main() { gl_FragColor = vec4(1.0); }' }));
  m.frustumCulled = false;
  return m;
}

function paintLeaves(look: Look): void {
  leafColor.value.setHex(look.skins.leaf);
  leafSecond.value.setHex(look.leaves.second);
  leafStrip.value = look.leaves.strip ? 1 : 0;
}
