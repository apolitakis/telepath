import { BufferAttribute, DoubleSide, DynamicDrawUsage, GLSL3, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial, type IUniform, type Vector3, type WebGLRenderer } from 'three';
import { islandTile, tileOf, type IslandTree, type Piece } from '../../content/island/index.ts';
import { base } from '../../lab/art/grow/glass.ts';
import { PARK } from '../markings.ts';
import { mileUniforms } from '../mile-light.ts';
import { rainOf } from '../signage.ts';

/** The ground of parks near the eye: tufts of grass that stand up, fallen leaves in the woods, and bare earth and litter around the trunks. */

/** How far off blades are grown, by the setting for small things, and how far apart tufts stand. */
const REACH = [9, 15, 24], APART = [0.3, 0.23, 0.21];
/** Patches of earth show from farther, since they change the color of whole woods. */
const PATCHES = 70;
const ROOM = [12000, 22000, 44000];

const VERTEX = /* glsl */ `
  // x, z, size, and a number that is this one's own.
  in vec4 at;
  /** How far up a blade a corner is. */
  in float up;
  uniform float reach;
  out vec3 vWorld, vN;
  out float vUp;
  flat out float vSeed;
  void main() {
    float turn = at.w * 6.283, c = cos(turn), s = sin(turn);
    vec3 p = position;
    p.xz = mat2(c, s, -s, c) * p.xz;
    float far = distance(cameraPosition.xz, at.xy);
    // They sink into the ground toward the rim, so none appears or goes at once.
    float high = at.z * (1.0 - smoothstep(reach * 0.65, reach, far));
    p *= vec3(at.z, high, at.z);
    vec3 n = normal;
    n.xz = mat2(c, s, -s, c) * n.xz;
    vN = n;
    vUp = up;
    vSeed = at.w;
    vWorld = p + vec3(at.x, 0.002, at.y);
    gl_Position = high < 0.05 ? vec4(0.0, 0.0, 2.0, 1.0) : projectionMatrix * vec4(mat3(viewMatrix) * (vWorld - cameraPosition), 1.0);
  }`;

const LIGHT = /* glsl */ `
    vec3 from, mean, light = lit(vWorld, n, from, mean);
    light += sunOn(vWorld, n);`;

const blades = (): string => /* glsl */ `${base(true)}
  ${PARK}
  in vec3 vWorld, vN;
  in float vUp;
  flat in float vSeed;
  void main() {
    // Lit mostly as the ground is, a little as the blade stands.
    vec3 n = normalize(vec3(vN.x * 0.35, 1.0, vN.z * 0.35));
    vec3 color = parkGreen(vWorld.xz) * (0.55 + 1.05 * vUp) * (0.8 + 0.45 * fract(vSeed * 13.7));
    // A dry one here and there.
    color = mix(color, vec3(0.16, 0.14, 0.06) * (0.6 + 0.6 * vUp), step(0.93, fract(vSeed * 5.1)));${LIGHT}
    light += sunOn(vWorld, vec3(-vN.x, 0.4, -vN.z)) * vec3(0.18, 0.3, 0.06) * vUp;
    result = vec4(hazed(color * light * 0.75, vWorld, cameraPosition), 1.0);
  }`;

const leaves = (): string => /* glsl */ `${base(true)}
  in vec3 vWorld, vN;
  in float vUp;
  flat in float vSeed;
  void main() {
    vec3 n = vec3(0.0, 1.0, 0.0);
    float k = fract(vSeed * 7.3 + vUp);
    vec3 color = mix(vec3(0.13, 0.08, 0.03), vec3(0.22, 0.15, 0.05), k) * (0.55 + 0.7 * fract(k * 11.0));${LIGHT}
    result = vec4(hazed(color * light * 0.9, vWorld, cameraPosition), 1.0);
  }`;

const PATCH_VERTEX = /* glsl */ `
  in vec4 at;
  out vec3 vWorld;
  out vec2 vAt;
  flat out float vSeed;
  flat out float vBare;
  void main() {
    // at.w: a number of its own, and above 1 a mat of litter instead of bare earth.
    vBare = step(at.w, 1.0);
    vSeed = fract(at.w);
    vAt = position.xz;
    vWorld = vec3(at.x + position.x * at.z, 0.003 + 0.002 * vBare, at.y + position.z * at.z);
    gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (vWorld - cameraPosition), 1.0);
  }`;

const patches = (): string => /* glsl */ `${base(true)}
  ${PARK}
  in vec3 vWorld;
  in vec2 vAt;
  flat in float vSeed, vBare;
  void main() {
    vec2 p = vWorld.xz;
    float ragged = parkNoise(p * 2.3) * 0.5 + parkNoise(p * 7.0) * 0.3 + parkNoise(p * 0.9 + vSeed * 40.0) * 0.4;
    float cover = (1.0 - smoothstep(0.2, 1.0, length(vAt) + (ragged - 0.6) * 1.5));
    float fine = 1.0 - smoothstep(0.01, 0.07, length(fwidth(p)));
    vec3 color;
    if (vBare > 0.5) {
      // Trodden earth with grit and a root now and then.
      float grit = mix(0.5, parkNoise(p * 38.0), fine);
      color = vec3(0.075, 0.053, 0.034) * (0.6 + 0.55 * grit + 0.4 * parkNoise(p * 4.0));
    } else {
      // Leaves of last autumn, each its own shape and tone.
      vec2 q = p * 13.0 + vec2(parkNoise(p * 9.0), parkNoise(p * 9.0 + 5.0)) * 1.6;
      float one = parkHash(floor(q));
      float edge = mix(1.0, smoothstep(0.62, 0.3, length(fract(q) - 0.5)), fine);
      color = mix(vec3(0.035, 0.026, 0.014), mix(vec3(0.085, 0.05, 0.02), vec3(0.16, 0.105, 0.035), one), edge * mix(0.6, step(0.25, fract(one * 7.0)), fine));
      cover *= 0.85;
    }
    vec3 n = vec3(0.0, 1.0, 0.0);${LIGHT}
    if (cover < 0.01) discard;
    result = vec4(hazed(color * light * 0.9, vWorld, cameraPosition), cover);
  }`;

/** A handful of corners that many instances share. */
function shape(position: number[], normal: number[], up: number[]): InstancedBufferGeometry {
  const g = new InstancedBufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
  g.setAttribute('up', new BufferAttribute(new Float32Array(up), 1));
  g.instanceCount = 0;
  return g;
}
const chance = (a: number, b: number): number => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Nine blades, each bent its own way. */
function tuft(): InstancedBufferGeometry {
  const p: number[] = [], n: number[] = [], up: number[] = [];
  for (let k = 0; k < 9; k++) {
    const a = k * 2.4, r = 0.03 + 0.1 * chance(k, 1), x = Math.cos(a) * r, z = Math.sin(a) * r;
    const face = a + chance(k, 2) * 2 - 1, [sx, sz] = [-Math.sin(face) * 0.007, Math.cos(face) * 0.007];
    const high = 0.055 + 0.06 * chance(k, 3), lean = 0.02 + 0.05 * chance(k, 4), [lx, lz] = [Math.cos(face) * lean, Math.sin(face) * lean];
    const mid = [x + lx * 0.35, high * 0.65, z + lz * 0.35], tip = [x + lx, high, z + lz];
    p.push(x - sx, 0, z - sz, x + sx, 0, z + sz, mid[0] + sx * 0.7, mid[1], mid[2] + sz * 0.7, x - sx, 0, z - sz, mid[0] + sx * 0.7, mid[1], mid[2] + sz * 0.7, mid[0] - sx * 0.7, mid[1], mid[2] - sz * 0.7);
    p.push(mid[0] - sx * 0.7, mid[1], mid[2] - sz * 0.7, mid[0] + sx * 0.7, mid[1], mid[2] + sz * 0.7, tip[0], tip[1], tip[2]);
    up.push(0, 0, 0.65, 0, 0.65, 0.65, 0.65, 0.65, 1);
    for (let i = 0; i < 9; i++) n.push(Math.cos(face), 0.5, Math.sin(face));
  }
  return shape(p, n, up);
}

/** A few leaves lying about, curled a little. */
function fallen(): InstancedBufferGeometry {
  const p: number[] = [], n: number[] = [], up: number[] = [];
  for (let k = 0; k < 7; k++) {
    const a = k * 2.4, r = 0.24 * Math.sqrt(chance(k, 5)), x = Math.cos(a) * r, z = Math.sin(a) * r;
    const turn = chance(k, 6) * 6.283, long = 0.032 + 0.022 * chance(k, 7), [ax, az] = [Math.cos(turn) * long, Math.sin(turn) * long], [bx, bz] = [-az * 0.6, ax * 0.6];
    const y = 0.006 + 0.014 * chance(k, 8);
    p.push(x - ax, y, z - az, x + bx, y * 0.4, z + bz, x + ax, y * 1.4, z + az, x - ax, y, z - az, x + ax, y * 1.4, z + az, x - bx, y * 0.5, z - bz);
    for (let i = 0; i < 6; i++) {
      n.push(0, 1, 0);
      up.push(k / 7);
    }
  }
  return shape(p, n, up);
}

interface Layer { g: InstancedBufferGeometry; mesh: Mesh; at: Float32Array; many: number }

function inside(at: readonly number[], x: number, z: number): boolean {
  let odd = false;
  for (let n = 0, m = at.length - 2; n < at.length; m = n, n += 2) if (at[n + 1] > z !== at[m + 1] > z && x < at[n] + ((z - at[n + 1]) / (at[m + 1] - at[n + 1])) * (at[m] - at[n])) odd = !odd;
  return odd;
}

export class Grass {
  readonly group = new Group();
  private readonly reach: IUniform<number> = { value: 15 };
  private readonly tufts: Layer;
  private readonly litter: Layer;
  private readonly ground: Layer;
  private readonly middle = { x: 1e9, z: 1e9 };
  private readonly wide = { x: 1e9, z: 1e9 };
  private level = -1;

  constructor(renderer: WebGLRenderer) {
    const uniforms: Record<string, IUniform> = { ...mileUniforms, rain: { value: rainOf(renderer) }, seconds: { value: 0 }, reach: this.reach };
    const paint = (vertexShader: string, fragmentShader: string): ShaderMaterial => new ShaderMaterial({ glslVersion: GLSL3, uniforms, vertexShader, fragmentShader, side: DoubleSide });
    const flat = shape([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, -1, 1, 0, 1, -1, 0, 1], Array.from({ length: 6 }, () => [0, 1, 0]).flat(), [0, 0, 0, 0, 0, 0]);
    const patch = paint(PATCH_VERTEX, patches());
    Object.assign(patch, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
    this.tufts = this.layer(tuft(), paint(VERTEX, blades()), ROOM[2]);
    this.litter = this.layer(fallen(), paint(VERTEX, leaves()), ROOM[1]);
    this.ground = this.layer(flat, patch, 3000);
  }

  private layer(g: InstancedBufferGeometry, material: ShaderMaterial, room: number): Layer {
    const at = new Float32Array(room * 4), a = new InstancedBufferAttribute(at, 4);
    a.setUsage(DynamicDrawUsage);
    g.setAttribute('at', a);
    const mesh = new Mesh(g, material);
    mesh.frustumCulled = false;
    this.group.add(mesh);
    return { g, mesh, at, many: 0 };
  }

  private put(l: Layer, x: number, z: number, size: number, own: number): void {
    if (l.many * 4 >= l.at.length) return;
    l.at.set([x, z, size, own], l.many * 4);
    l.many++;
  }

  private done(l: Layer): void {
    const a = l.g.getAttribute('at') as InstancedBufferAttribute;
    l.g.instanceCount = l.many;
    l.mesh.visible = l.many > 0;
    a.clearUpdateRanges();
    a.addUpdateRange(0, Math.max(4, l.many * 4));
    a.needsUpdate = true;
  }

  update(eye: Vector3, level: number): void {
    this.group.visible = eye.y < 60;
    if (!this.group.visible) return;
    const fresh = level !== this.level;
    this.level = level;
    this.reach.value = REACH[level];
    if (fresh || Math.hypot(eye.x - this.wide.x, eye.z - this.wide.z) > 12) {
      [this.wide.x, this.wide.z] = [eye.x, eye.z];
      this.lay(eye.x, eye.z);
    }
    if (fresh || Math.hypot(eye.x - this.middle.x, eye.z - this.middle.z) > 2) {
      [this.middle.x, this.middle.z] = [eye.x, eye.z];
      this.grow(eye.x, eye.z, level);
    }
  }

  /** The lawns and the trees within reach of a place. */
  private around(x: number, z: number, reach: number): { lawns: { p: Piece; box: number[] }[]; trees: IslandTree[] } {
    const [a, b] = tileOf(x - reach, z - reach), [c, d] = tileOf(x + reach, z + reach);
    const lawns: { p: Piece; box: number[] }[] = [], trees: IslandTree[] = [];
    for (let j = b; j <= d; j++) for (let i = a; i <= c; i++) {
      const t = islandTile(i, j);
      if (!t) continue;
      for (const p of t.pieces) {
        if (p.skin !== 'leaf') continue;
        let [x0, z0, x1, z1] = [Infinity, Infinity, -Infinity, -Infinity];
        for (let n = 0; n < p.at.length; n += 2) [x0, z0, x1, z1] = [Math.min(x0, p.at[n]), Math.min(z0, p.at[n + 1]), Math.max(x1, p.at[n]), Math.max(z1, p.at[n + 1])];
        if (x0 < x + reach && x1 > x - reach && z0 < z + reach && z1 > z - reach) lawns.push({ p, box: [x0, z0, x1, z1] });
      }
      for (const tree of t.trees) if (Math.abs(tree.x - x) < reach + 10 && Math.abs(tree.z - z) < reach + 10) trees.push(tree);
    }
    return { lawns, trees };
  }

  /** Earth around every trunk on a lawn, and mats of leaves where trees stand close. */
  private lay(x: number, z: number): void {
    const { lawns, trees } = this.around(x, z, PATCHES);
    const l = this.ground;
    l.many = 0;
    for (const t of trees) {
      if (Math.hypot(t.x - x, t.z - z) > PATCHES || !lawns.some(({ p, box }) => t.x >= box[0] && t.x <= box[2] && t.z >= box[1] && t.z <= box[3] && inside(p.at, t.x, t.z))) continue;
      const own = chance(t.x, t.z) * 0.99;
      const near = trees.filter((o) => o !== t && Math.abs(o.x - t.x) < 9 && Math.abs(o.z - t.z) < 9).length;
      if (near >= 2) this.put(l, t.x, t.z, 2.6 + near * 0.35 + own * 1.5, 1.001 + own);
      this.put(l, t.x, t.z, 0.55 + Math.min(0.55, t.high * 0.018) * 2 + own * 0.6, own);
    }
    this.done(l);
  }

  private grow(x: number, z: number, level: number): void {
    const reach = REACH[level], apart = APART[level];
    const { lawns, trees } = this.around(x, z, reach);
    this.tufts.many = 0;
    this.litter.many = 0;
    for (const { p, box } of lawns) {
      const i0 = Math.ceil(Math.max(box[0], x - reach) / apart), i1 = Math.floor(Math.min(box[2], x + reach) / apart);
      const j0 = Math.ceil(Math.max(box[1], z - reach) / apart), j1 = Math.floor(Math.min(box[3], z + reach) / apart);
      if (i1 < i0 || j1 < j0) continue;
      // Trees that can matter to this lawn.
      const by = trees.filter((t) => t.x > box[0] - 10 && t.x < box[2] + 10 && t.z > box[1] - 10 && t.z < box[3] + 10);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const own = chance(i, j);
        const px = (i + (chance(j, i) - 0.5) * 0.9) * apart, pz = (j + (own - 0.5) * 0.9) * apart;
        if ((px - x) * (px - x) + (pz - z) * (pz - z) > reach * reach || !inside(p.at, px, pz)) continue;
        let close = 0, trunk = 99;
        for (const t of by) {
          const d = (t.x - px) * (t.x - px) + (t.z - pz) * (t.z - pz);
          if (d < 64) close++;
          if (d < 16) trunk = Math.min(trunk, Math.sqrt(d) - Math.min(0.55, t.high * 0.018) * 2);
        }
        if (trunk < 0.35 + chance(i * 3, j) * 0.8) continue;
        // In the woods grass is thin, and leaves lie instead.
        const woods = Math.min(1, Math.max(0, (close - 1) / 3));
        if (chance(j * 7, i) < woods * 0.72) {
          if (chance(i, j * 5) < 0.45) this.put(this.litter, px, pz, 0.9 + own * 0.5, own);
        } else {
          // Patches grow higher and lower than others.
          const clump = 0.7 + 0.75 * chance(Math.floor(px / 0.9), Math.floor(pz / 0.9));
          this.put(this.tufts, px, pz, clump * (1 - woods * 0.25), chance(i * 5, j * 3));
        }
      }
    }
    this.done(this.tufts);
    this.done(this.litter);
  }
}
