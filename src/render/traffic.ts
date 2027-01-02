import { AdditiveBlending, Box3, BufferAttribute, BufferGeometry, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, Matrix4, Mesh, MultiplyBlending, Quaternion, ShaderMaterial, Sphere, Vector3, type Frustum, type Material } from 'three';
import { COATS, FLYERS, KINDS_OF_FLYER, newPose, rideAt, ridesOf, stopAt, type FlyerId, type Landed, type Pose, type Stop } from '../content/traffic.ts';
import type { Lane } from '../content/area.ts';
import { driverPose, drivers } from '../content/streets.ts';
import { LIGHT_PARS, shared, sharedBlock } from './light.ts';
import { dotOf, thing } from './things.ts';
import { wardrobe } from './wardrobe.ts';

/**
 * Every flying car of the city, in the air and on the ground: its body in four levels of detail, its legs, the dark under it, its lamps, which are
 * never too small to see, and what they light up in the smog. Where each one is comes from src/content/traffic.ts, and the models from tools/forge/flyer.py.
 */

/** Meters from which on a car is drawn lighter, and lighter still, by the setting. */
const FROM = [[6, 24, 70], [11, 42, 120], [16, 60, 170]] as const;
/** How far off one sees them at all. Lamps are seen farther than cars. */
const SEEN = [420, 800, 1500] as const;
/** How many of those in the air there are. Who has landed is solid, so they are always there. */
const SHARE = [0.45, 0.75, 1] as const;
/** Up to here they have legs, a shadow, and beams. */
const CLOSE = 90;

/** A list that grows, and lies in the graphics card's memory as one attribute for several meshes. */
class Rows {
  readonly size: number;
  many = 0;
  data: InstancedBufferAttribute;
  constructor(size: number, room: number) {
    this.size = size;
    this.data = new InstancedBufferAttribute(new Float32Array(size * room), size).setUsage(DynamicDrawUsage);
  }
  send(): void {
    this.data.clearUpdateRanges();
    this.data.addUpdateRange(0, this.many * this.size);
    this.data.needsUpdate = this.many > 0;
  }
}

function put(list: InstancedBufferAttribute['array'], i: number, a: number, b: number, c: number, d: number): void {
  list[i] = a;
  list[i + 1] = b;
  list[i + 2] = c;
  list[i + 3] = d;
}

interface Level { turns: Rows; coats: Rows; meshes: InstancedMesh[] }
interface Car { kind: FlyerId; coat: number; move: ((time: number, out: Pose) => Pose) | null; /** In the air for good, so a lower setting may leave it out. */ share: number; /** A lane without an end. */ lane?: Lane; /** It drives on the road. */ road?: boolean; pose: Pose; turn: Matrix4; ball: Sphere; seed: number }

const unit = new Vector3(1, 1, 1), at = new Vector3(), q = new Quaternion(), q1 = new Quaternion();
const [X, Y, Z] = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)];
const leg = new Matrix4(), under = new Sphere();

export class Traffic {
  readonly group = new Group();
  /** Seconds on the clock of the streets, or nothing where nobody drives on them. */
  street: number | null = null;
  private cars: Car[] = [];
  private born = 0;
  private readonly levels = new Map<FlyerId, Level[]>();
  private readonly middle = new Map<FlyerId, Sphere>();
  private readonly legs: InstancedMesh[] = [];
  private readonly legTurns: Rows;
  /** Place and turn, and then which kind, how bright, and how low over the ground. */
  private readonly lampAt: Rows;
  private readonly lampIs: Rows;
  private readonly darkAt: Rows;
  private readonly darkIs: Rows;
  private readonly lamps: InstancedBufferGeometry;
  private readonly beams: InstancedBufferGeometry;
  private readonly shade: InstancedBufferGeometry;

  constructor(lanes: readonly Lane[], landed: readonly Landed[] = [], stops: readonly Stop[] = [], drive = false) {
    const grows = lanes.some((l) => l.open);
    const car = (kind: FlyerId, coat: number, move: Car['move'], share = 0): Car => ({ kind, coat, move, share, pose: newPose(), turn: new Matrix4(), ball: new Sphere(), seed: (this.born++ * 0.618034) % 1 });
    this.car = car;
    for (const kind of FLYERS) {
      const box = new Box3();
      for (const { shape } of thing(kind)) box.union(new Box3().setFromBufferAttribute(shape.getAttribute('position') as BufferAttribute));
      this.middle.set(kind, box.isEmpty() ? new Sphere(new Vector3(0, 1, 0), 3) : box.getBoundingSphere(new Sphere()));
    }
    ridesOf(lanes).forEach((r, i) => this.cars[this.cars.push(car(r.kind, r.coat, (time, out) => rideAt(r, time, out), ((i * 0.618034) % 1) + 1e-6)) - 1].lane = r.lane.open && r.lane);
    for (const s of stops) this.cars.push(car(s.kind, s.coat, (time, out) => stopAt(s, time, out)));
    // Those on the road go by the lights, which have a clock of their own.
    if (drive) for (const d of drivers()) this.cars[this.cars.push(car(d.kind, d.coat, (_, out) => driverPose(d, this.street!, out))) - 1].road = true;
    this.add(landed);
    for (const kind of FLYERS) {
      const many = this.cars.reduce((n, c) => n + (c.kind === kind ? 1 : 0), 0) + (grows ? 700 : 0);
      if (many) this.levels.set(kind, ['', '-far', '-tiny', '-dot'].map((end, i) => this.level(kind, end, i < 2 ? Math.min(many, 260) : many)));
    }
    this.legTurns = new Rows(16, 600);
    for (const { shape, material } of thing('carleg')) this.legs.push(this.mesh(shape, material, this.legTurns));
    const all = Math.max(1, this.cars.length + (grows ? 2000 : 0));
    this.lampAt = new Rows(4, all);
    this.lampIs = new Rows(4, all);
    this.darkAt = new Rows(4, 300);
    this.darkIs = new Rows(4, 300);
    const own = (g: InstancedBufferGeometry, where: Rows, what: Rows): InstancedBufferGeometry => {
      g.setAttribute('at', where.data);
      g.setAttribute('what', what.data);
      return g;
    };
    this.lamps = own(quads(5), this.lampAt, this.lampIs);
    this.beams = own(cones(), this.lampAt, this.lampIs);
    this.shade = own(quads(1), this.darkAt, this.darkIs);
    const sizes = FLYERS.map((kind) => KINDS_OF_FLYER[kind]);
    const list = (f: (k: (typeof sizes)[number]) => readonly number[]): string => sizes.map((k) => `vec3(${f(k).map((n) => n.toFixed(3)).join(', ')})`).join(', ');
    const KINDS = /* glsl */ `
      const vec3 HEAD[${sizes.length}] = vec3[${sizes.length}](${list((k) => k.head)});
      const vec3 TAIL[${sizes.length}] = vec3[${sizes.length}](${list((k) => k.tail)});
      const vec3 BEACON[${sizes.length}] = vec3[${sizes.length}](${list((k) => k.beacon)});`;
    for (const [g, m] of [[this.shade, darkness()], [this.beams, beamPaint(KINDS)], [this.lamps, lampPaint(KINDS)]] as const) {
      const mesh = new Mesh(g, m);
      mesh.frustumCulled = false;
      mesh.renderOrder = m.blending === MultiplyBlending ? 1 : 22;
      this.group.add(mesh);
    }
  }

  private readonly car: (kind: FlyerId, coat: number, move: Car['move']) => Car;

  /** More that have landed, for a part of the city that has just been built. What comes back takes them away again. */
  add(landed: readonly Landed[]): () => void {
    const more = new Set(landed.map(({ kind, coat, at: [x, y, z], turn, lit }) => {
      const c = this.car(kind, coat, null);
      Object.assign(c.pose, { x, y, z, yaw: (turn * Math.PI) / 180, legs: 1, lit, up: 0 });
      this.place(c);
      return c;
    }));
    this.cars.push(...more);
    return () => void (this.cars = this.cars.filter((c) => !more.has(c)));
  }

  private level(kind: FlyerId, end: string, room: number): Level {
    const turns = new Rows(16, room), coats = new Rows(4, room);
    const parts = end === '-dot' ? dotOf(kind).slice(0, 1) : thing(kind + end);
    return { turns, coats, meshes: parts.map(({ shape, material }) => this.mesh(shape, material, turns, coats)) };
  }

  private mesh(shape: BufferGeometry, material: Material, turns: Rows, coats?: Rows): InstancedMesh {
    // The same corners as everybody's, with a paint of its own for each car.
    const g = new BufferGeometry();
    for (const [name, a] of Object.entries(shape.attributes)) g.setAttribute(name, a);
    g.setIndex(shape.index);
    if (coats) g.setAttribute('coat', coats.data);
    const m = new InstancedMesh(g, material, 0);
    m.instanceMatrix = turns.data;
    m.frustumCulled = false;
    if (material.transparent) m.renderOrder = 20;
    this.group.add(m);
    return m;
  }

  private place({ kind, pose, turn, ball }: Car): void {
    q.setFromAxisAngle(Y, pose.yaw);
    if (pose.pitch) q.multiply(q1.setFromAxisAngle(X, pose.pitch));
    if (pose.roll) q.multiply(q1.setFromAxisAngle(Z, pose.roll));
    turn.compose(at.set(pose.x, pose.y, pose.z), q, unit);
    const mid = this.middle.get(kind)!;
    ball.center.copy(mid.center).applyMatrix4(turn);
    ball.radius = mid.radius;
  }

  /** `time` is the city's own, in seconds. Without a camera's view, in every direction, for mirrors. `much` is the setting. */
  update(time: number, eye: Vector3, seen: Frustum | null, wet: number, much: number): void {
    for (const levels of this.levels.values()) for (const l of levels) l.turns.many = l.coats.many = 0;
    this.legTurns.many = this.lampAt.many = this.lampIs.many = this.darkAt.many = this.darkIs.many = 0;
    const [near, far, tiny] = FROM[much];
    for (const c of this.cars) {
      if (c.share > SHARE[much] || (c.road && this.street === null)) continue;
      const { pose, ball, kind, lane } = c;
      let size = 1;
      if (c.move) {
        // Most avenues are too far off to ask who flies there.
        const ns = lane && lane.way % 180 === 0;
        if (lane && Math.abs(ns ? lane.at[0] - eye.x : lane.at[2] - eye.z) > SEEN[much]) continue;
        c.move(time, pose);
        if ((size = pose.size) < 0.02) continue;
        if (lane) {
          const along = ns ? 'z' : 'x';
          pose[along] += Math.round((eye[along] - pose[along]) / lane.long) * lane.long;
          size = lane.open!(pose[along]);
          if (size < 0.02) continue;
        }
        // Whoever is behind you needs no more than a place.
        ball.center.set(pose.x, pose.y + 1, pose.z);
        ball.radius = 6;
      }
      const away = Math.max(0, ball.center.distanceTo(eye) - ball.radius);
      const end = SEEN[much] * (c.move ? 1 : 0.5);
      if (away > end) continue;
      if (seen && !seen.intersectsSphere(ball)) {
        if (away > 140) continue;
        under.copy(ball).center.y = 2 * wet - ball.center.y;
        if (!seen.intersectsSphere(under)) continue;
      }
      if (c.move) this.place(c);
      const levels = this.levels.get(kind)!;
      let k = away < near ? 0 : away < far ? 1 : away < tiny ? 2 : 3;
      while (k < 2 && levels[k].turns.many * 16 >= levels[k].turns.data.array.length) k++;
      if (k === 0) wardrobe.ask(kind, away);
      const { turns, coats } = levels[k];
      if (turns.many * 16 >= turns.data.array.length) continue;
      // Nobody pops in: over the last fifth of the way they grow.
      (size *= Math.min(1, Math.max(0.01, (end - away) / (end * 0.2))));
      (size < 1 ? leg.copy(c.turn).scale(at.setScalar(size)) : c.turn).toArray(turns.data.array, turns.many++ * 16);
      const [r, g, b] = COATS[c.coat];
      const o = coats.many++ * 4, paint = coats.data.array;
      put(paint, o, r, g, b, Math.min(1, pose.lit));
      if (pose.lit > 0.3 && this.lampAt.many * 4 < this.lampAt.data.array.length) {
        const i = this.lampAt.many++ * 4, [where, is] = [this.lampAt.data.array, this.lampIs.data.array];
        put(where, i, pose.x, pose.y, pose.z, pose.yaw);
        put(is, i, FLYERS.indexOf(kind), pose.lit, pose.pitch, c.seed);
        this.lampIs.many++;
      }
      if (away < CLOSE && (pose.legs > 0.01 || (c.move && pose.up < 2.5))) this.stand(c);
    }
    for (const levels of this.levels.values()) for (const { turns, coats, meshes } of levels) {
      for (const m of meshes) {
        m.visible = turns.many > 0;
        m.count = turns.many;
      }
      if (!turns.many) continue;
      turns.send();
      coats.send();
    }
    for (const m of this.legs) {
      m.visible = this.legTurns.many > 0;
      m.count = this.legTurns.many;
    }
    for (const r of [this.legTurns, this.lampAt, this.lampIs, this.darkAt, this.darkIs]) r.send();
    this.lamps.instanceCount = this.beams.instanceCount = this.lampAt.many;
    this.shade.instanceCount = this.darkAt.many;
  }

  /** Legs, and the soft dark on the ground under somebody who stands or is about to. */
  private stand({ kind, pose, turn }: Car): void {
    const { legs, body, cabin } = KINDS_OF_FLYER[kind];
    if (pose.legs > 0.01) for (const [x, z] of legs) for (const s of [-1, 1]) {
      if (this.legTurns.many * 16 >= this.legTurns.data.array.length) break;
      leg.makeTranslation(s * x, (1 - pose.legs) * 0.24, z).premultiply(turn);
      leg.toArray(this.legTurns.data.array, this.legTurns.many++ * 16);
    }
    if (pose.up > 2.5 || this.darkAt.many * 4 >= this.darkAt.data.array.length) return;
    const o = this.darkAt.many++ * 4, [where, what] = [this.darkAt.data.array, this.darkIs.data.array];
    this.darkIs.many++;
    put(where, o, pose.x, pose.y - pose.up, pose.z, pose.yaw);
    put(what, o, body[0], body[2], Math.max(body[3], cabin[3]), pose.up);
  }
}

/** So many squares from -1 to 1 for every car, numbered by z. */
function quads(many: number): InstancedBufferGeometry {
  const g = new InstancedBufferGeometry();
  const index: number[] = [], place: number[] = [];
  for (let i = 0; i < many; i++) {
    place.push(-1, -1, i, 1, -1, i, 1, 1, i, -1, 1, i);
    index.push(...[0, 1, 2, 0, 2, 3].map((n) => i * 4 + n));
  }
  g.setAttribute('position', new BufferAttribute(new Float32Array(place), 3));
  g.setIndex(index);
  g.instanceCount = 0;
  return g;
}

/** Two cones of light: how far around, how far along, and which side. */
function cones(): InstancedBufferGeometry {
  const g = new InstancedBufferGeometry();
  const index: number[] = [], place: number[] = [];
  const [AROUND, ALONG] = [14, 5];
  for (const side of [-1, 1]) for (let i = 0; i <= ALONG; i++) for (let k = 0; k <= AROUND; k++) {
    const o = place.length / 3;
    place.push((k / AROUND) * Math.PI * 2, (i / ALONG) ** 1.5, side);
    if (i > 0 && k > 0) index.push(o - AROUND - 2, o - AROUND - 1, o - 1, o - 1, o - AROUND - 1, o);
  }
  g.setAttribute('position', new BufferAttribute(new Float32Array(place), 3));
  g.setIndex(index);
  g.instanceCount = 0;
  return g;
}

const TURNED = /* glsl */ `
  attribute vec4 at, what;
  uniform float time;
  /** From the car's own space into the world: nose up or down first, then where it looks. */
  vec3 turned(vec3 v) {
    float s = sin(what.z), c = cos(what.z);
    v = vec3(v.x, v.y * c - v.z * s, v.y * s + v.z * c);
    s = sin(at.w);
    c = cos(at.w);
    return vec3(v.x * c + v.z * s, v.y, -v.x * s + v.z * c);
  }`;

/** Lamps as one sees them from afar: a point and its glare. They turn toward the eye, and never get smaller than a pixel, only paler. */
const lampPaint = (kinds: string): ShaderMaterial => new ShaderMaterial({
  uniformsGroups: [sharedBlock], uniforms: shared, transparent: true, depthWrite: false, blending: AdditiveBlending,
  vertexShader: /* glsl */ `
    ${TURNED}
    ${kinds}
    varying vec2 vOn;
    varying vec3 vPlace;
    flat varying vec3 vGlow;
    void main() {
      int kind = int(what.x + 0.5), i = int(position.z + 0.5);
      float side = i == 0 || i == 2 ? 1.0 : -1.0;
      vec3 on = i < 2 ? HEAD[kind] : i < 4 ? TAIL[kind] : BEACON[kind];
      vec3 mid = at.xyz + turned(on * vec3(side, 1.0, 1.0));
      vec3 look = cameraPosition - mid;
      float far = length(look);
      look /= far;
      vec3 way = turned(i < 2 ? vec3(0.0, -0.05, 1.0) : i < 4 ? vec3(0.0, 0.0, -1.0) : vec3(0.0, -1.0, 0.0));
      float facing = max(0.0, dot(way, look));
      float much = i < 2 ? 0.25 * facing + 1.6 * pow(facing, 14.0) : i < 4 ? 0.35 * facing : facing * step(fract(time * 0.8 + what.w), 0.14);
      much *= smoothstep(0.3, 1.0, what.y);
      // Who brakes shows it.
      if (i == 2 || i == 3) much *= 1.0 + 3.0 * max(0.0, what.y - 1.0);
      // Close by, the lamp itself is there to look at.
      much *= smoothstep(3.0, 14.0, far) * (facing > 0.0 ? 1.0 : 0.0);
      float wide = i < 2 ? 0.34 + 0.5 * pow(facing, 14.0) : i < 4 ? 0.30 : 0.34;
      float least = far * 0.0016, grown = max(1.0, least / wide);
      vGlow = (i < 2 ? vec3(1.0, 0.92, 0.78) * 5.0 : i < 4 ? vec3(1.0, 0.05, 0.03) * 6.0 : vec3(1.0, 0.14, 0.06) * 9.0) * much / pow(grown, 1.2);
      vOn = position.xy;
      vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
      vPlace = mid + look * 0.12 + (right * position.x + up * position.y) * wide * grown * (much > 0.0 ? 1.0 : 0.0);
      gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    varying vec2 vOn;
    varying vec3 vPlace;
    flat varying vec3 vGlow;
    ${LIGHT_PARS}
    void main() {
      float r = length(vOn);
      float much = (1.5 * exp(-r * r * 26.0) + 0.28 * exp(-r * 5.0)) * smoothstep(1.0, 0.6, r);
      gl_FragColor = vec4(vGlow * much * exp(-distance(cameraPosition, vPlace) * thick), 1.0);
    }`,
});

/** What headlights light up in the smog. */
const beamPaint = (kinds: string): ShaderMaterial => new ShaderMaterial({
  uniformsGroups: [sharedBlock], uniforms: shared, transparent: true, depthWrite: false, blending: AdditiveBlending, side: 2,
  vertexShader: /* glsl */ `
    ${TURNED}
    ${kinds}
    varying vec3 vPlace, vOut;
    varying float vAlong;
    flat varying float vMuch;
    void main() {
      vec3 on = HEAD[int(what.x + 0.5)] * vec3(position.z, 1.0, 1.0);
      float s = sin(position.x), c = cos(position.x), wide = mix(0.07, 1.25, position.y);
      float far = distance(cameraPosition, at.xyz);
      vMuch = min(1.0, what.y) * (1.0 - smoothstep(90.0, 170.0, far));
      vAlong = position.y;
      vOut = turned(vec3(c, s, -0.12));
      vPlace = at.xyz + turned(on + vec3(c * wide, s * wide * 0.8 - position.y * 0.9, position.y * 10.0) * (vMuch > 0.0 ? 1.0 : 0.0));
      gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    varying vec3 vPlace, vOut;
    varying float vAlong;
    flat varying float vMuch;
    ${LIGHT_PARS}
    void main() {
      vec3 look = cameraPosition - vPlace;
      float far = length(look);
      // Thick in its middle, nothing at its rim, and gone before one looks out of it.
      float body = abs(dot(normalize(vOut), look / far));
      float much = vMuch * body * body * pow(1.0 - vAlong, 2.2) * 0.11 * smoothstep(0.5, 4.0, far);
      gl_FragColor = vec4(vec3(1.0, 0.92, 0.78) * much * dayHow.y * exp(-far * thick), 1.0);
    }`,
});

/** The dark under a car. The higher it hovers, the softer and paler. */
const darkness = (): ShaderMaterial => new ShaderMaterial({
  transparent: true, depthWrite: false, blending: MultiplyBlending, premultipliedAlpha: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8,
  vertexShader: /* glsl */ `
    attribute vec4 at, what;
    varying vec2 vOn;
    flat varying vec4 vSize;
    void main() {
      float soft = 0.35 + what.w * 0.6;
      vSize = vec4(what.xyz, soft);
      vOn = mix(vec2(-what.x - soft, what.y - soft), vec2(what.x + soft, what.z + soft), position.xy * 0.5 + 0.5);
      float s = sin(at.w), c = cos(at.w);
      vec3 p = at.xyz + vec3(vOn.x * c + vOn.y * s, 0.012, -vOn.x * s + vOn.y * c);
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    varying vec2 vOn;
    flat varying vec4 vSize;
    void main() {
      float soft = vSize.w;
      float x = vSize.x + soft - abs(vOn.x), y = min(vOn.y - vSize.y + soft, vSize.z + soft - vOn.y);
      float in_ = smoothstep(0.0, soft * 2.0, x) * smoothstep(0.0, soft * 2.0, y);
      gl_FragColor = vec4(vec3(1.0 - in_ * 0.88 / (1.0 + 2.0 * (soft - 0.35))), 1.0);
    }`,
});
