import {
  BufferAttribute, BufferGeometry, CustomBlending, DynamicDrawUsage, Frustum, GLSL3, Group, IcosahedronGeometry, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, Matrix4, Mesh, Quaternion, ShaderMaterial,
  Sphere, SrcColorFactor, Vector3, ZeroFactor, type IUniform, type WebGLRenderer,
} from 'three';
import { GROVE, islandTile, LONG, TILE, tileOf, WIDE, X0, Z0, type IslandTile, type IslandTree } from '../../content/island/index.ts';
import { base } from '../../lab/art/grow/glass.ts';
import { mileUniforms } from '../mile-light.ts';
import { rainOf } from '../signage.ts';
import { thing } from '../things.ts';

/** So many tiles each way share one draw, as in far.ts. */
const BLOCK = 2;
const FAR = 7000;
/** How far off a tree is still its whole model, and its light one, by the setting for small things. Beyond that it is the low shape. */
const WHOLE = [20, 32, 55], MODEL = [75, 120, 210];
/** How high and wide the models of tools/forge/grove.py are, in the order of the kinds. */
const SHAPES: readonly (readonly [high: number, wide: number])[] = [[17.4, 14.6], [20.3, 17.6], [7.3, 7.4]];
/** The ground far off lies this low, see floor in far.ts. */
const LOW = -3.2;

/** Decides who draws a tree: the models measure from the eye to this height of it, and the low shapes have to measure the same. */
const MIDDLE = 0.6;

interface Region { crowns: Mesh; shade: Mesh; room: number; many: number; tree: Float32Array; more: Float32Array; middle: Vector3; r: number }

const VERTEX = /* glsl */ `
  // x, z, height, crown width; kind and the height of the ground it stands on.
  in vec4 tree;
  in vec2 more;
  /** 1 for the trunk. */
  in float wood;
  uniform float grown;
  out vec3 vWorld, vN;
  flat out float vSeed, vKind, vWood;
  float hash(float a) { return fract(sin(a) * 43758.5453); }
  void main() {
    vec2 at = tree.xy;
    float high = tree.z, wide = tree.w, kind = more.x, seed = hash(dot(at, vec2(0.1317, 0.0971)));
    float low = high * (kind > 1.5 ? 0.24 : kind > 0.5 ? 0.42 : 0.27);
    vec3 p = position;
    if (wood > 0.5) {
      // A trunk of three sides, from the ground into the crown.
      p = vec3(position.x * max(high * 0.017, 0.12), position.y > 0.5 ? low + high * 0.12 : more.y, position.z * max(high * 0.017, 0.12));
      vN = normalize(vec3(position.x, 0.2, position.z));
    } else {
      float turn = seed * 6.283, c = cos(turn), s = sin(turn);
      p.xz = mat2(c, s, -s, c) * p.xz;
      // Lumps: every corner stands out or in on its own.
      float bump = 0.72 + 0.56 * hash(seed * 91.7 + float(gl_VertexID % 12) * 7.31);
      vec3 radius = vec3(wide * 0.52, (high - low) * 0.53, wide * 0.52);
      vN = normalize(p * bump / radius + vec3(0.0, 0.25 / radius.y, 0.0) + (vec3(hash(seed + float(gl_VertexID)), 0.5, hash(seed - float(gl_VertexID))) - 0.5) * 0.12);
      p = p * bump * radius;
      p.y += (high + low) * 0.5 - high * 0.02;
    }
    vWorld = p + vec3(at.x, 0.0, at.y);
    vSeed = seed; vKind = kind; vWood = wood;
    // Close by, a model stands here.
    bool gone = distance(cameraPosition, vec3(at.x, high * ${MIDDLE.toFixed(1)}, at.y)) < grown;
    gl_Position = gone ? vec4(0.0, 0.0, 2.0, 1.0) : projectionMatrix * vec4(mat3(viewMatrix) * (vWorld - cameraPosition), 1.0);
  }`;

const fragment = (): string => /* glsl */ `${base(true)}
  in vec3 vWorld, vN;
  flat in float vSeed, vKind, vWood;
  /** Noise in the room: three plans of it, each counting where a face looks its way, so that none runs into streaks. */
  float solid(vec3 p, vec3 n, int s) {
    vec3 w = n * n;
    return (value(p.yz, ivec2(9999), s) * w.x + value(p.xz + 7.3, ivec2(9999), s) * w.y + value(p.xy + 3.1, ivec2(9999), s) * w.z) / (w.x + w.y + w.z);
  }
  void main() {
    vec3 eye = cameraPosition - vWorld;
    float far = length(eye);
    vec3 look = eye / far;
    // Clumps of leaves, which only show as long as a pixel is smaller than they are.
    float sharp = 1.0 - smoothstep(0.3, 1.2, length(fwidth(vWorld)));
    float clump = mix(0.5, solid(vWorld * 0.85, vN, 3), 1.0 - smoothstep(0.8, 3.0, length(fwidth(vWorld))));
    float leaf = mix(0.5, solid(vWorld * 3.1 + 17.0, vN, 4), sharp);
    // A ragged edge instead of a hard outline.
    float facing = abs(dot(normalize(vN), look));
    if (vWood < 0.5 && facing < (1.15 - clump - leaf) * 0.75 && far < 900.0) discard;
    vec3 n = normalize(vN + (vec3(clump, solid(vWorld * 0.9 + 5.0, vN, 5), solid(vWorld * 0.9 + 9.0, vN, 6)) - 0.5) * 1.5);
    // June: from a yellowish plane to a dark elm, each tree its own.
    vec3 color = mix(vec3(0.07, 0.125, 0.03), vec3(0.036, 0.084, 0.03), fract(vSeed * 7.7));
    color = mix(color, vec3(0.09, 0.128, 0.025), step(0.88, fract(vSeed * 3.1)));
    color *= (vKind > 0.5 && vKind < 1.5 ? 0.86 : vKind > 1.5 ? 1.12 : 1.0) * (0.55 + 0.6 * clump + 0.32 * leaf);
    if (vWood > 0.5) color = vec3(0.05, 0.04, 0.032);
    vec3 from, mean, light = lit(vWorld, n, from, mean);
    light += sunOn(vWorld, n) * (0.7 + 0.6 * leaf);
    // Underneath it is shaded by all that hangs above.
    light *= mix(0.55, 1.0, smoothstep(-0.7, 0.5, n.y));
    // Leaves let light through.
    light += sunOn(vWorld, -n) * vec3(0.25, 0.4, 0.12);
    result = vec4(hazed(color * light * 1.3, vWorld, cameraPosition), 1.0);
  }`;

/** The soft dark under a crown, multiplied onto whatever the ground is. */
const SHADE_VERTEX = /* glsl */ `
  in vec4 tree;
  in vec2 more;
  out vec2 vAt;
  out float vFar;
  void main() {
    vAt = position.xz;
    vec3 p = vec3(tree.x + position.x * tree.w * 0.68, more.y + 0.035, tree.y + position.z * tree.w * 0.68);
    vFar = distance(cameraPosition, p);
    gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (p - cameraPosition), 1.0);
  }`;
const SHADE_FRAGMENT = /* glsl */ `
  in vec2 vAt;
  in float vFar;
  out vec4 result;
  void main() {
    float d = (1.0 - smoothstep(0.25, 1.0, length(vAt))) * 0.5 * (1.0 - smoothstep(900.0, 2400.0, vFar));
    result = vec4(vec3(1.0 - d), 1.0);
  }`;

/** A crown of twenty triangles and a trunk of six. */
function lowShape(): { position: BufferAttribute; wood: BufferAttribute; index: BufferAttribute } {
  const ico = new IcosahedronGeometry(1, 0).getAttribute('position');
  // Its corners come apart, one set for each side. Put together again, so that a lump moves all of them alike.
  const corners: number[] = [], index: number[] = [];
  for (let k = 0; k < ico.count; k++) {
    const p = [ico.getX(k), ico.getY(k), ico.getZ(k)];
    let at = 0;
    while (at < corners.length / 3 && Math.hypot(corners[at * 3] - p[0], corners[at * 3 + 1] - p[1], corners[at * 3 + 2] - p[2]) > 1e-4) at++;
    if (at === corners.length / 3) corners.push(...p);
    index.push(at);
  }
  const first = corners.length / 3;
  for (let s = 0; s < 3; s++) {
    const a = (s / 3) * Math.PI * 2;
    corners.push(Math.cos(a), 0, Math.sin(a), Math.cos(a), 1, Math.sin(a));
  }
  for (let s = 0; s < 3; s++) {
    const a = first + s * 2, b = first + ((s + 1) % 3) * 2;
    index.push(a, a + 1, b + 1, a, b + 1, b);
  }
  const wood = Float32Array.from({ length: corners.length / 3 }, (_, i) => (i < first ? 0 : 1));
  return { position: new BufferAttribute(new Float32Array(corners), 3), wood: new BufferAttribute(wood, 1), index: new BufferAttribute(new Uint16Array(index), 1) };
}

interface Standing { x: number; z: number; middle: number; kind: number; ball: Sphere; turn: Float32Array }

/** Every tree of the island: low shapes wherever you aren't, and the grown models around you. */
export class Trees {
  readonly group = new Group();
  private readonly regions = new Map<number, Region>();
  private readonly spans = new Map<number, { region: Region; from: number; many: number }>();
  private readonly crowns: ShaderMaterial;
  private readonly shade: ShaderMaterial;
  private readonly grown: IUniform<number> = { value: 0 };
  private readonly shape = lowShape();
  /** The whole models and the light ones, by kind. */
  private models: InstancedMesh[][][] | null = null;
  private near: Standing[] = [];
  private readonly middle = { x: 1e9, z: 1e9 };
  private level = -1;

  constructor(renderer: WebGLRenderer) {
    const uniforms: Record<string, IUniform> = { ...mileUniforms, rain: { value: rainOf(renderer) }, seconds: { value: 0 }, grown: this.grown };
    this.crowns = new ShaderMaterial({ glslVersion: GLSL3, uniforms, vertexShader: VERTEX, fragmentShader: fragment() });
    this.shade = new ShaderMaterial({
      glslVersion: GLSL3, vertexShader: SHADE_VERTEX, fragmentShader: SHADE_FRAGMENT, transparent: true, depthWrite: false,
      blending: CustomBlending, blendSrc: ZeroFactor, blendDst: SrcColorFactor, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8,
    });
  }

  /** Puts the low shapes of a tile up. */
  add({ i, j, trees }: IslandTile): void {
    if (!trees.length) return;
    const key = Math.floor(j / BLOCK) * WIDE + Math.floor(i / BLOCK);
    let r = this.regions.get(key);
    if (!r) this.regions.set(key, (r = this.region(key)));
    if (r.many + trees.length > r.room) this.grow(r, r.many + trees.length);
    const from = r.many;
    trees.forEach((t, k) => {
      r.tree.set([t.x, t.z, t.high, t.wide], (from + k) * 4);
      r.more.set([t.kind, LOW], (from + k) * 2);
    });
    r.many += trees.length;
    this.spans.set(j * WIDE + i, { region: r, from, many: trees.length });
    for (const m of [r.crowns, r.shade]) (m.geometry as InstancedBufferGeometry).instanceCount = r.many;
    this.touch(r, 'tree', from * 4, trees.length * 4);
    this.touch(r, 'more', from * 2, trees.length * 2);
  }

  /** A tile that is built for real has its ground at 0, and one that isn't has it low. Trunks and shadows go with it. */
  show(i: number, j: number, far: boolean): void {
    const s = this.spans.get(j * WIDE + i);
    if (!s) return;
    for (let n = s.from; n < s.from + s.many; n++) s.region.more[n * 2 + 1] = far ? LOW : 0;
    this.touch(s.region, 'more', s.from * 2, s.many * 2);
  }

  update(eye: Vector3, seen: Frustum, level: number): void {
    for (const r of this.regions.values()) {
      const away = Math.hypot(r.middle.x - eye.x, r.middle.z - eye.z) - r.r;
      r.crowns.visible = away < FAR;
      r.shade.visible = away < 2400;
    }
    this.models ??= this.load();
    this.grown.value = this.models ? MODEL[level] : 0;
    if (!this.models) return;
    if (level !== this.level || Math.hypot(eye.x - this.middle.x, eye.z - this.middle.z) > 12) {
      [this.middle.x, this.middle.z, this.level] = [eye.x, eye.z, level];
      this.gather(MODEL[level] + 12);
    }
    const many = this.models.map(() => [0, 0]);
    for (const { x, z, middle, kind, ball, turn } of this.near) {
      const away = Math.hypot(x - eye.x, middle - eye.y, z - eye.z);
      if (away >= MODEL[level] || !seen.intersectsSphere(ball)) continue;
      const k = away < WHOLE[level] ? 0 : 1, n = many[kind][k]++;
      for (const m of this.models[kind][k]) {
        if (n >= m.instanceMatrix.count) continue;
        (m.instanceMatrix.array as Float32Array).set(turn, n * 16);
      }
    }
    this.models.forEach((levels, kind) => levels.forEach((meshes, k) => {
      for (const m of meshes) {
        const n = Math.min(many[kind][k], m.instanceMatrix.count);
        m.count = n;
        m.visible = n > 0;
        m.instanceMatrix.clearUpdateRanges();
        m.instanceMatrix.addUpdateRange(0, n * 16);
        m.instanceMatrix.needsUpdate = n > 0;
      }
    }));
  }

  private load(): InstancedMesh[][][] | null {
    if (GROVE.some((name) => !thing(name).length || !thing(`${name}-far`).length)) return null;
    // So many can stand within reach at the highest setting, in the thickest woods.
    return GROVE.map((name) => [[thing(name), 220], [thing(`${name}-far`), 2400]].map(([parts, room]) => (parts as ReturnType<typeof thing>).map(({ shape, material }) => {
      const m = new InstancedMesh(shape, material, room as number);
      m.instanceMatrix.setUsage(DynamicDrawUsage);
      m.frustumCulled = false;
      m.visible = false;
      this.group.add(m);
      return m;
    })));
  }

  private gather(reach: number): void {
    const { x, z } = this.middle, [a, b] = tileOf(x - reach, z - reach), [c, d] = tileOf(x + reach, z + reach);
    const found: IslandTree[] = [];
    for (let j = Math.max(0, b); j <= Math.min(LONG - 1, d); j++) for (let i = Math.max(0, a); i <= Math.min(WIDE - 1, c); i++) {
      if (Math.hypot(Math.max(X0 + i * TILE - x, 0, x - X0 - (i + 1) * TILE), Math.max(Z0 + j * TILE - z, 0, z - Z0 - (j + 1) * TILE)) > reach) continue;
      for (const t of islandTile(i, j)?.trees ?? []) if (Math.hypot(t.x - x, t.z - z) < reach) found.push(t);
    }
    // Nearest first, so that the nearest stay if there are ever too many.
    found.sort((p, q) => Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z));
    const up = new Vector3(0, 1, 0), at = new Matrix4(), spin = new Quaternion(), lean = new Quaternion(), side = new Vector3();
    this.near = found.map((t) => {
      const [high, wide] = SHAPES[t.kind], tall = Math.max(0.42, Math.min(1.8, t.high / high)), across = Math.max(tall * 0.72, Math.min(tall * 1.35, t.wide / wide));
      // No two stand alike: each turned its own way and leaning a little.
      const own = Math.abs((t.x * 7.13 + t.z * 3.71) % 1);
      spin.setFromAxisAngle(up, own * Math.PI * 2);
      spin.premultiply(lean.setFromAxisAngle(side.set(Math.cos(own * 41), 0, Math.sin(own * 41)), 0.015 + ((own * 13) % 1) * 0.06));
      at.compose(new Vector3(t.x, 0, t.z), spin, new Vector3(across, tall, across));
      return { x: t.x, z: t.z, kind: t.kind, middle: t.high * MIDDLE, ball: new Sphere(new Vector3(t.x, t.high / 2, t.z), Math.max(t.high, t.wide) * 0.75), turn: new Float32Array(at.elements) };
    });
  }

  private touch(r: Region, name: string, from: number, many: number): void {
    const a = (r.crowns.geometry as InstancedBufferGeometry).getAttribute(name) as InstancedBufferAttribute;
    a.addUpdateRange(from, many);
    a.needsUpdate = true;
  }

  private region(key: number): Region {
    const half = (BLOCK * TILE) / 2, middle = new Vector3(X0 + (key % WIDE) * BLOCK * TILE + half, 20, Z0 + Math.floor(key / WIDE) * BLOCK * TILE + half);
    const crowns = new Mesh(new BufferGeometry(), this.crowns), shade = new Mesh(new BufferGeometry(), this.shade);
    shade.renderOrder = 1;
    this.group.add(crowns, shade);
    return { crowns, shade, room: 0, many: 0, tree: new Float32Array(0), more: new Float32Array(0), middle, r: half * 1.42 };
  }

  /** More room. Attributes can't change under a geometry that was drawn, so it gets new ones. */
  private grow(r: Region, least: number): void {
    r.room = Math.max(256, least, Math.round(r.room * 1.6));
    const wider = (old: Float32Array, per: number): Float32Array => { const now = new Float32Array(r.room * per); now.set(old); return now; };
    [r.tree, r.more] = [wider(r.tree, 4), wider(r.more, 2)];
    const tree = new InstancedBufferAttribute(r.tree, 4), more = new InstancedBufferAttribute(r.more, 2);
    const ball = new Sphere(r.middle, r.r + 60);
    const crowns = new InstancedBufferGeometry(), shade = new InstancedBufferGeometry();
    crowns.setAttribute('position', this.shape.position);
    crowns.setAttribute('wood', this.shape.wood);
    crowns.setIndex(this.shape.index);
    shade.setAttribute('position', new BufferAttribute(new Float32Array([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1]), 3));
    shade.setIndex([0, 1, 2, 0, 2, 3]);
    for (const [mesh, g] of [[r.crowns, crowns], [r.shade, shade]] as const) {
      g.setAttribute('tree', tree);
      g.setAttribute('more', more);
      g.boundingSphere = ball;
      mesh.geometry.dispose();
      mesh.geometry = g;
    }
  }
}
