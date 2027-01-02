import { BoxGeometry, BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Euler, Float32BufferAttribute, Group, InstancedBufferAttribute, InstancedMesh, LinearFilter, Matrix4, Mesh, NoColorSpace, Quaternion, ShaderMaterial, TextureLoader, Vector3, type Texture } from 'three';
import { AT, BLAST, CEILING, EMBERS, FLOOR, ROOM, ROOMS } from '../content/flat.ts';
import { DOOR } from '../content/opening.ts';
import type { World } from '../sim/world.ts';
import type { Casts } from './casts.ts';
import { LIGHT_PARS, shared, sharedBlock } from './light.ts';
import { movingMaterial } from './props.ts';
import { Puffs } from './litter.ts';
import type { Manner, Sparks } from './sparks.ts';
import { thing } from './things.ts';

/**
 * What moves in the flat of the opening. The blast is over and the room hasn't noticed: what it threw still hangs in the air,
 * turning slowly, and so do its sparks. The first Burst lets all of it go at once. Whoever comes back later finds it on the floor.
 */

type V3 = [number, number, number];
/** A piece: where it hangs, how it lies, which way it was going, and where it is once it's loose. */
interface Piece { home: Vector3; at: Vector3; go: Vector3; turn: Quaternion; spin: Vector3; fast: number; big: number; half: number; phase: number; rests: boolean; inside: boolean; /** How it hangs, for those that should be seen from where you wake. */ hung?: Quaternion }
interface Kind { mesh: InstancedMesh[]; list: Piece[] }

const HANG: Manner = { life: [1.6, 4.2], size: 0.011, speed: 1, drag: 2.4, fall: -0.02, stray: 0.25, flicker: 0.25, hot: 0, glow: 1.15, neon: true };
const FLY: Manner = { life: [0.5, 2.4], size: 0.011, speed: 1, drag: 2.2, fall: 1.2, stray: 0.3, flicker: 0.15, hot: 0, glow: 1.15, neon: true };

/** The same dice every time, so that the room is the same one. */
let seed = 7;
const rnd = (): number => {
  seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
  return seed / 0x7fffffff;
};
const between = (lo: number, hi: number): number => lo + rnd() * (hi - lo);

/** Like `movingMaterial`, for hundreds of pieces at once, each with a color of its own. */
function rubble(): ShaderMaterial {
  return new ShaderMaterial({
    uniformsGroups: [sharedBlock], uniforms: { ...shared }, side: DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec3 paint;
      varying vec3 vPlace, vNormal, vPaint, vOwn;
      void main() {
        mat4 m = modelMatrix * instanceMatrix;
        vec4 p = m * vec4(position, 1.0);
        vPlace = p.xyz;
        vOwn = position + instanceMatrix[3].xyz;
        vPaint = paint;
        vNormal = mat3(m) * normal;
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (p.xyz - cameraPosition), 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vPlace, vNormal, vPaint, vOwn;
      ${LIGHT_PARS}
      float speck(vec3 p) { vec3 i = floor(p); return fract(sin(dot(i, vec3(12.99, 78.23, 37.72))) * 43758.5); }
      void main() {
        vec3 n = normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0);
        vec3 eye = cameraPosition - vPlace;
        float far = length(eye);
        float sun = max(0.0, dot(n, sunWay));
        if (sun > 0.0) sun *= sunny(vPlace, n);
        // Broken stuff is grainy: two sizes of it, and the finer one only close by.
        float grain = 0.9 + 0.1 * speck(vOwn * 70.0) + 0.08 * (speck(vOwn * 210.0) - 0.5) * smoothstep(3.0, 0.8, far);
        vec3 c = vPaint * grain * (air(vPlace, n) + sunColor * sun);
        c += 0.05 * pow(1.0 - max(0.0, dot(n, eye / far)), 4.0) * air(vPlace, reflect(-eye / far, n));
        gl_FragColor = vec4(hazed(c, far), 1.0);
      }`,
  });
}

/** A lump with flat sides: a box whose corners went their own ways. */
function lump([w, h, d]: V3, rough: number): BufferGeometry {
  const box = new BoxGeometry(w, h, d, 2, 1, 2).toNonIndexed(), at = box.getAttribute('position');
  const moved = new Map<string, V3>();
  for (let i = 0; i < at.count; i++) {
    const p: V3 = [at.getX(i), at.getY(i), at.getZ(i)], key = p.map((v) => v.toFixed(3)).join();
    if (!moved.has(key)) moved.set(key, [p[0] + between(-rough, rough) * w, p[1] * between(0.6, 1.15), p[2] + between(-rough, rough) * d]);
    at.setXYZ(i, ...moved.get(key)!);
  }
  box.computeVertexNormals();
  return box;
}
/** A sheet of paper that was on its way down. */
function sheet(): BufferGeometry {
  const at: number[] = [], n = 5;
  const p = (i: number, j: number): V3 => [(i / n - 0.5) * 0.21, 0.018 * Math.sin((i / n) * 5 + j * 0.4) + 0.012 * Math.cos((j / n) * 4), (j / n - 0.5) * 0.297];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) at.push(...p(i, j), ...p(i, j + 1), ...p(i + 1, j), ...p(i + 1, j), ...p(i, j + 1), ...p(i + 1, j + 1));
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(at, 3));
  g.computeVertexNormals();
  return g;
}

/** Glass, and which way it looks: in the flat's meters, and how large. From where you wake, all of it faces you more or less. */
const GLASS: readonly (readonly [x: number, y: number, z: number, size: number])[] = [
  [-0.3, 1.72, 0.85, 0.3], [0.5, 1.2, 1.55, 0.24], [-1.25, 1.2, 0.3, 0.27], [-1.7, 2.02, 1.35, 0.42], [-2.5, 1.15, 1.85, 0.46],
  [0.95, 2.05, 1.45, 0.17], [-3.3, 2.05, 0.7, 0.34], [-0.75, 0.72, 1.8, 0.27], [-2.2, 2.35, 3.1, 0.38], [-4.3, 1.5, 2.7, 0.5],
];
/** Where the picture in the glass was taken, see ELSEWHERE in src/landmarks/landmarks.ts. */
const EYE: V3 = [AT[0] - 0.3, FLOOR + 1.35, AT[1] + 1];
const through = {
  picture: { value: null as Texture | null }, there: { value: 1 }, time: { value: 0 },
  eye: { value: new Vector3(...EYE) }, lo: { value: new Vector3(AT[0] + ROOM[0], FLOOR, AT[1] + ROOM[1]) }, hi: { value: new Vector3(AT[0] + ROOM[2], CEILING, AT[1] + ROOM[3]) },
};
/** Glass that shows the same room somewhere else, where nothing went off and the sun is up. Nobody in the game says a word about it. */
function glass(): ShaderMaterial {
  return new ShaderMaterial({
    uniformsGroups: [sharedBlock], uniforms: { ...shared, ...through }, side: DoubleSide, transparent: true,
    vertexShader: /* glsl */ `
      attribute float rim;
      varying vec3 vPlace, vNormal;
      varying float vRim;
      void main() {
        mat4 m = modelMatrix * instanceMatrix;
        vPlace = (m * vec4(position, 1.0)).xyz;
        vNormal = mat3(m) * normal;
        vRim = rim;
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (vPlace - cameraPosition), 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D picture;
      uniform vec3 eye, lo, hi;
      uniform float there, time;
      varying vec3 vPlace, vNormal;
      varying float vRim;
      ${LIGHT_PARS}
      // Six sides in one picture, in the order and the way round that a cube has them.
      vec3 side(vec3 d) {
        vec3 a = abs(d);
        vec3 f = a.x >= a.y && a.x >= a.z ? vec3(d.x > 0.0 ? -d.z : d.z, -d.y, d.x > 0.0 ? 0.0 : 1.0) / vec3(a.xx, 1.0)
          : a.y >= a.z ? vec3(d.x, d.y > 0.0 ? d.z : -d.z, d.y > 0.0 ? 2.0 : 3.0) / vec3(a.yy, 1.0)
          : vec3(d.z > 0.0 ? d.x : -d.x, -d.y, d.z > 0.0 ? 4.0 : 5.0) / vec3(a.zz, 1.0);
        vec2 at = clamp(f.xy * 0.5 + 0.5, 0.001, 0.999);
        vec3 c = texture2D(picture, (vec2(mod(f.z, 3.0), floor(f.z / 3.0)) + at) / vec2(3.0, 2.0)).rgb;
        return c * c * 6.0;
      }
      vec3 beyond(vec3 from, vec3 d) {
        vec3 wall = (mix(lo, hi, step(0.0, d)) - from) / d;
        return side(from + d * min(wall.x, min(wall.y, wall.z)) - eye);
      }
      void main() {
        vec3 look = vPlace - cameraPosition;
        float far = length(look);
        look /= far;
        vec3 n = normalize(vNormal);
        if (dot(n, look) > 0.0) n = -n;
        float edge = smoothstep(0.55, 1.0, vRim), facing = -dot(n, look);
        vec3 from = clamp(vPlace, lo + 0.01, hi - 0.01);
        // It bends what is behind it, more toward the edge, and there the colors part. Now and then it slips.
        float slip = pow(max(0.0, sin(time * 0.8 + vPlace.x * 3.0)), 60.0) * 0.06;
        vec3 d = look - n * (0.05 + 0.25 * edge) + vec3(slip, 0.0, -slip), split = n * (0.012 + 0.07 * edge);
        vec3 c = vec3(beyond(from, d + split).r, beyond(from, d).g, beyond(from, d - split).b);
        vec3 shine = air(vPlace, reflect(look, n));
        float mirror = 0.05 + 0.95 * pow(1.0 - facing, 5.0);
        vec3 dull = shine * (0.5 + 2.5 * edge);
        c = mix(dull, c * (1.0 + 0.9 * edge) + shine * mirror, there);
        gl_FragColor = vec4(hazed(c, far), mix(0.1 + 0.5 * edge + 0.4 * mirror, 1.0, there));
      }`,
  });
}
/** A piece of a pane, with a thin edge that catches the light. */
function shard(size: number): BufferGeometry {
  const many = 5 + Math.floor(rnd() * 3), at: number[] = [], rim: number[] = [];
  const line = Array.from({ length: many }, (_, i): [number, number] => {
    const a = ((i + between(-0.33, 0.33)) / many) * Math.PI * 2, r = size * between(0.5, 1.15);
    return [Math.sin(a) * r * 0.72, Math.cos(a) * r * 1.2];
  });
  const put = (x: number, y: number, z: number, how: number): void => void (at.push(x, y, z), rim.push(how));
  for (let i = 0; i < many; i++) {
    const [p, q] = [line[i], line[(i + 1) % many]];
    const inner = ([x, y]: [number, number]): [number, number] => { const l = Math.hypot(x, y); return [x * (1 - 0.016 / l), y * (1 - 0.016 / l)]; };
    const [pi, qi] = [inner(p), inner(q)];
    for (const z of [0.004, -0.004]) {
      put(0, 0, z, 0); put(...pi, z, 0.5); put(...qi, z, 0.5);
      for (const [x, y, d, h] of [[...pi, z, 0.5], [...p, 0, 1], [...q, 0, 1], [...pi, z, 0.5], [...q, 0, 1], [...qi, z, 0.5]] as const) put(x, y, d, h);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(at, 3));
  g.setAttribute('rim', new Float32BufferAttribute(rim, 1));
  g.computeVertexNormals();
  return g;
}

/** Plaster, concrete, brick, wood and glass dust, as paint. */
const STUFF: readonly { make: () => BufferGeometry; many: number; big: readonly [number, number]; half: number; paints: readonly number[] }[] = [
  { make: () => lump([0.3, 0.07, 0.24], 0.16), many: 100, big: [0.2, 1], half: 0.03, paints: [0xb9b2a4, 0xa69f92, 0xc8c1b2] },
  { make: () => lump([0.16, 0.12, 0.13], 0.2), many: 140, big: [0.16, 1], half: 0.05, paints: [0x77736c, 0x8b867d, 0x5f5c57] },
  { make: () => lump([0.19, 0.06, 0.09], 0.08), many: 46, big: [0.5, 1.05], half: 0.03, paints: [0x7c3d2b, 0x8e4a33, 0x6a3326] },
  { make: () => lump([0.55, 0.025, 0.05], 0.06), many: 60, big: [0.3, 1.5], half: 0.02, paints: [0x8a6a48, 0x6e5137, 0xa08058] },
  { make: sheet, many: 44, big: [0.8, 1.1], half: 0.01, paints: [0xd8d2c2, 0xe2ddd0, 0xcfc6b0] },
];
/** And what was standing around. Their files are here for the rooms behind the city's windows. */
const OWNED: readonly { file: string; spots: readonly (readonly [x: number, y: number, z: number, big: number, half: number])[] }[] = [
  { file: 'chair', spots: [[-0.4, 1.25, 1.2, 1, 0.4]] },
  { file: 'stool', spots: [[-1.9, 0.75, 0.2, 1, 0.2]] },
  { file: 'tv', spots: [[-2.6, 1.7, -0.1, 0.9, 0.25]] },
  { file: 'bowl', spots: [[0.25, 1.35, 0.7, 1, 0.05], [0.7, 1.75, 1.5, 1, 0.05], [-1.2, 1.9, 0.9, 1, 0.05]] },
  { file: 'bottles', spots: [[0.9, 1.15, 2.2, 1, 0.1]] },
  { file: 'plant-low', spots: [[-1.3, 1.4, 2.5, 0.8, 0.2]] },
  { file: 'records', spots: [[1.5, 1.6, 2.6, 0.8, 0.1]] },
];

const [m, q, e, v] = [new Matrix4(), new Quaternion(), new Euler(), new Vector3()];
/** Meters from which on its pieces are only a few pixels wide. They are 170,000 triangles, and the crossing has none to spare. */
const NEAR = 48;

export class FlatRoom {
  readonly group = new Group();
  private readonly kinds: Kind[] = [];
  private readonly door = new Group();
  private readonly dust = new Puffs(40);
  /** What splinters off the frame. It lies still until the door goes. */
  private readonly chips: Piece[];
  private readonly sparks: Sparks;
  private readonly tones = EMBERS.map(({ color }) => new Color(color));
  private state: 'hangs' | 'loose' | 'lies' = 'lies';
  private clock = 0;
  /** Seconds since the door gave way, or -1 while it stands. */
  private fell = 99;
  private stale = true;
  private armed = false;

  constructor(sparks: Sparks) {
    this.sparks = sparks;
    this.group.visible = false;
    const paint = rubble();
    for (const { make, many, big, half, paints } of STUFF) {
      const shape = make(), mesh = new InstancedMesh(shape, paint, many);
      const list = Array.from({ length: many }, () => this.thrown(between(...big), half));
      const colors = list.flatMap(() => new Color(paints[Math.floor(rnd() * paints.length)]).multiplyScalar(between(0.7, 1.05)).toArray());
      shape.setAttribute('paint', new InstancedBufferAttribute(new Float32Array(colors), 3));
      this.add([mesh], list);
    }
    const chip = lump([0.17, 0.012, 0.02], 0.1);
    this.chips = Array.from({ length: 46 }, () => piece(new Vector3(), new Vector3(), between(0.3, 1.5), 0.01, true));
    chip.setAttribute('paint', new InstancedBufferAttribute(new Float32Array(this.chips.flatMap(() => new Color(rnd() < 0.3 ? 0x31444a : 0xa58a62).multiplyScalar(between(0.7, 1.1)).toArray())), 3));
    this.add([new InstancedMesh(chip, paint, this.chips.length)], this.chips);
    this.group.add(this.dust.mesh);
    const pane = glass(), wakes = new Vector3(AT[0] + 1.15, FLOOR + 1.6, AT[1] - 0.15);
    for (const [x, y, z, size] of GLASS) {
      const home = new Vector3(AT[0] + x, FLOOR + y, AT[1] + z), p = piece(home, home.clone().sub(v.set(...BLAST)).normalize().multiplyScalar(2), 1, 0.01, true);
      const way = wakes.clone().sub(home).normalize().add(v.set(between(-0.5, 0.5), between(-0.35, 0.35), between(-0.5, 0.5))).normalize();
      p.hung = new Quaternion().setFromUnitVectors(ax.set(0, 0, 1), way).multiply(q.setFromAxisAngle(ax, between(0, 6.28)));
      this.add([new InstancedMesh(shard(size), pane, 1)], [p]);
    }
    this.hang();
  }

  private add(mesh: InstancedMesh[], list: Piece[]): void {
    for (const o of mesh) {
      o.frustumCulled = false;
      o.instanceMatrix.setUsage(DynamicDrawUsage);
      this.group.add(o);
    }
    this.kinds.push({ mesh, list });
  }

  /** Away from the blast, into the room and out over the street, and never where you lie. */
  private thrown(big: number, half: number): Piece {
    for (;;) {
      const a = between(0, Math.PI * 2), rise = between(-0.5, 0.75), far = 0.7 + 5.2 * rnd() ** 0.8;
      const way = new Vector3(Math.cos(a) * Math.cos(rise), Math.sin(rise), Math.sin(a) * Math.cos(rise));
      const home = way.clone().multiplyScalar(far).add(v.set(...BLAST));
      const [x, y, z] = [home.x - AT[0], home.y - FLOOR, home.z - AT[1]];
      const inside = x > ROOMS.x0 && z < ROOMS.z1;
      if (inside && (x > 4.3 || z < -1.9 || y < 0.25 || y > 2.5)) continue;
      // Out there it goes no farther than the eye follows, and through the walls that still stand nothing went.
      if (!inside && (y < -1.5 || (x > 0.2 && z > ROOMS.z1 - 0.4) || (z < -0.2 && x < ROOMS.x0 + 0.4))) continue;
      if (Math.hypot(x - 1.15, z + 0.15) < 1.1) continue;
      return piece(home, way.multiplyScalar(between(2, 6) / (0.5 + big)), big, half, inside);
    }
  }

  /** Once the files are there. */
  arm(): void {
    if (this.armed) return;
    this.armed = true;
    void new TextureLoader().loadAsync(new URL('opening/elsewhere.webp', document.baseURI).href).then((t) => {
      Object.assign(t, { colorSpace: NoColorSpace, flipY: false, generateMipmaps: false, minFilter: LinearFilter, needsUpdate: true });
      through.picture.value = t;
    });
    for (const { file, spots } of OWNED) {
      const parts = thing(file);
      if (parts.length === 0) continue;
      const list = spots.map(([x, y, z, big, half]) => {
        const home = new Vector3(AT[0] + x, FLOOR + y, AT[1] + z);
        return piece(home, home.clone().sub(v.set(...BLAST)).normalize().multiplyScalar(2.4), big, half, true);
      });
      this.add(parts.map(({ shape, material }) => new InstancedMesh(shape, material, list.length)), list);
    }
    const leaf = new Mesh(new BoxGeometry(DOOR.x1 - DOOR.x0 - 0.02, DOOR.y1 - DOOR.y0 - 0.02, 0.05), movingMaterial(0x31444a, 0.4));
    leaf.position.set((DOOR.x1 - DOOR.x0) / 2, (DOOR.y1 - DOOR.y0) / 2, 0);
    const steel = movingMaterial(0x9a9a92, 1);
    const knob = new Mesh(new BoxGeometry(0.03, 0.2, 0.13), steel), plate = new Mesh(new BoxGeometry(0.04, 0.22, 0.01), steel);
    knob.position.set(DOOR.x1 - DOOR.x0 - 0.12, 1.02, 0);
    plate.position.set(DOOR.x1 - DOOR.x0 - 0.12, 1.3, 0.03);
    this.door.add(leaf, knob, plate);
    this.group.add(this.door);
  }

  /** As it was when you woke up. `dt` below 0 in `update` means that you are on another map. */
  hang(): void {
    this.set('hangs');
    this.fell = -1;
  }
  /** As whoever comes back later finds it. */
  lie(): void {
    this.set('lies');
    this.fell = 99;
  }
  private set(state: 'hangs' | 'lies'): void {
    this.state = state;
    this.stale = true;
    for (const { list } of this.kinds) for (const p of list) {
      p.at.copy(p.home);
      p.rests = false;
      p.go.copy(p.spin);
    }
  }
  breach(casts: Casts): void {
    this.fell = 0;
    const at = new Vector3((DOOR.x0 + DOOR.x1) / 2, FLOOR + 1.1, DOOR.z1 + 0.2);
    casts.light(at, new Color(0xfff0d0), 0.7, 5, 0.2);
    const go = new Vector3();
    for (let i = 0; i < 26; i++) {
      at.set(DOOR.x0 + Math.random() * (DOOR.x1 - DOOR.x0), FLOOR + Math.random() * 2, DOOR.z1);
      this.dust.add(at, go.set((Math.random() - 0.5) * 3, (Math.random() - 0.3) * 1.2, 1 + Math.random() * 7), 0.1, 0.5 + Math.random() * 0.8, 1.2 + Math.random() * 2, 0.4, DUST, 0.03);
    }
    for (const p of this.chips) {
      const side = Math.random();
      p.at.set(side < 0.4 ? DOOR.x0 : side < 0.8 ? DOOR.x1 : DOOR.x0 + Math.random(), FLOOR + Math.random() * 2, DOOR.z1);
      p.go.set((Math.random() - 0.5) * 3, Math.random() * 2.5, 1.5 + Math.random() * 6);
      p.rests = false;
    }
  }
  /** Everything goes on with what it was doing. */
  loose(w: World, casts: Casts): void {
    if (this.state !== 'hangs') return;
    this.state = 'loose';
    const { x, y, z } = w.player, me = new Vector3(x, y + 1.2, z);
    for (const { list } of this.kinds) for (const p of list) {
      const away = v.copy(p.at).sub(me), l = Math.max(0.6, away.length());
      p.go.copy(p.spin).multiplyScalar(0.7).addScaledVector(away, (6 / l) * Math.exp(-l / 5)).setY(p.go.y + 1.4);
    }
    EMBERS.forEach(({ at, r }, i) => {
      for (let n = 0; n < 420 * this.sparks.much; n++) this.spark(at, r, i, FLY, 7);
      casts.light(v.set(...at).clone(), this.tones[i], 1.6, 9, 0.5);
    });
  }

  private spark(at: readonly [number, number, number], r: number, i: number, how: Manner, fast: number): void {
    const way = new Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
    const from = way.clone().multiplyScalar(r * Math.random() ** 0.6).add(v.set(...at));
    this.sparks.add(from, way.multiplyScalar(fast * Math.random() ** 1.4), how.life[0] + Math.random() * (how.life[1] - how.life[0]), this.tones[i], how, FLOOR, undefined, 0, 0.5 + Math.random() ** 2);
  }

  update(w: World, eye: Vector3, dt: number): void {
    const far = Math.hypot(eye.x - BLAST[0], eye.y - BLAST[1], eye.z - BLAST[2]);
    this.group.visible = this.armed && dt >= 0 && far < NEAR;
    if (!this.group.visible) return;
    this.clock += dt;
    // The sparks never quite leave. Here something came through, and it's still a little open.
    if (dt > 0 && far < 40) EMBERS.forEach(({ at, r }, i) => {
      for (let n = this.sparks.rate(this.state === 'hangs' ? 46 : 16, dt); n > 0; n--) this.spark(at, r, i, HANG, 0.16);
    });
    if (this.fell >= 0 && this.fell < 9) this.fell += dt;
    this.dust.update(dt);
    // When everything lets go, so does the other side.
    through.time.value = this.clock;
    if (this.state === 'loose') through.there.value = Math.max(0, through.there.value - dt * 2.2);
    else through.there.value = this.state === 'hangs' && through.picture.value ? 1 : 0;
    this.swing();
    if (this.state === 'lies' && !this.stale) return;
    // Settled in one go, for whoever comes back.
    if (this.state === 'lies') for (const { list } of this.kinds) for (const p of list) for (let i = 0; i < 240 && !p.rests; i++) this.drop(w, p, 1 / 30);
    for (const { mesh, list } of this.kinds) {
      list.forEach((p, i) => {
        const chip = list === this.chips, hangs = this.state === 'hangs' && !chip;
        if (chip ? this.fell >= 0 : !hangs) this.drop(w, p, dt);
        // It still creeps the way it was thrown, and comes back, like something held by a breath.
        const t = Math.sin(this.clock * 0.23 + p.phase);
        v.copy(p.at);
        if (hangs) v.addScaledVector(p.spin, 0.022 * t).setY(v.y + 0.012 * Math.sin(this.clock * 0.6 + p.phase * 3));
        else if (p.rests) v.y = p.at.y;
        e.set(p.phase + p.fast * 0.05 * this.clock, p.phase * 2.3, p.phase * 1.7);
        if (p.hung) q.setFromEuler(e.set(0.07 * Math.sin(this.clock * 0.31 + p.phase), 0.09 * Math.sin(this.clock * 0.23 + p.phase * 2), 0.05 * t)).multiply(p.hung);
        else q.setFromEuler(e);
        if (hangs) p.turn.copy(q);
        for (const o of mesh) o.setMatrixAt(i, m.compose(v, p.turn, s.setScalar(chip && p.at.x === 0 ? 0 : p.big)));
      });
      for (const o of mesh) o.instanceMatrix.needsUpdate = true;
    }
    this.stale = false;
  }

  private drop(w: World, p: Piece, dt: number): void {
    if (p.rests) return;
    const { at, go } = p;
    go.y -= 9.8 * dt;
    at.addScaledVector(go, dt);
    q.setFromAxisAngle(ax.set(Math.sin(p.phase), Math.cos(p.phase * 2), Math.sin(p.phase * 3)).normalize(), p.fast * dt * 2.4);
    p.turn.premultiply(q);
    if (p.inside) {
      // Two walls still stand.
      if (at.x > AT[0] + 4.3) [at.x, go.x] = [AT[0] + 4.3, -go.x * 0.3];
      if (at.z < AT[1] - 2 && (at.x < AT[0] + 1.5 || at.x > AT[0] + 2.6)) [at.z, go.z] = [AT[1] - 2, -go.z * 0.3];
    }
    const ground = w.space.floor(at.x, at.y + 0.25, at.z, 0.02) + p.half * p.big;
    if (at.y > ground) return;
    at.y = ground;
    if (Math.abs(go.y) > 1.2) go.set(go.x * 0.55, -go.y * 0.28, go.z * 0.55);
    else if (Math.hypot(go.x, go.z) > 0.25) go.set(go.x * (1 - 6 * dt), 0, go.z * (1 - 6 * dt));
    else {
      p.rests = true;
      // Flat things come to lie flat.
      const up = ax.set(0, 1, 0).applyQuaternion(p.turn);
      p.turn.premultiply(q.setFromUnitVectors(up, v.set(0, up.y < 0 ? -1 : 1, 0)));
    }
    if (at.y < 0.5) p.rests = true;
  }

  /** In with a bang: it tips off its hinges, slides and lies there. */
  private swing(): void {
    const t = Math.min(1, Math.max(0, this.fell) / 0.42), k = t * t;
    this.door.position.set(DOOR.x0, FLOOR + 0.03 * k, (DOOR.z0 + DOOR.z1) / 2 + 0.9 * (1 - (1 - t) ** 2));
    this.door.rotation.set((k * Math.PI) / 2, 0.12 * k, 0, 'YXZ');
  }
}
const ax = new Vector3(), s = new Vector3(), DUST = new Color(0.34, 0.32, 0.29);
function piece(home: Vector3, spin: Vector3, big: number, half: number, inside: boolean): Piece {
  return { home, at: home.clone(), go: spin.clone(), turn: new Quaternion(), spin, fast: between(0.5, 3), big, half, phase: between(0, 6.28), rests: false, inside };
}
