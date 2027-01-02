import { AdditiveBlending, Box3, BufferAttribute, BufferGeometry, CustomBlending, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, Matrix4, Mesh, MultiplyBlending, OneFactor, Quaternion, ShaderMaterial, Sphere, SrcAlphaFactor, Vector3, type Frustum, type Material } from 'three';
import { COATS, FLYERS, KINDS_OF_FLYER, newPose, rideAt, ridesOf, roughly, stopAt, type FlyerId, type Landed, type Pose, type Ride, type Stop } from '../content/traffic.ts';
import type { Lane } from '../content/area.ts';
import { driverPose, drivers } from '../content/streets.ts';
import { LIGHT_PARS, shared, sharedBlock } from './light.ts';
import { roughOf, thing } from './things.ts';
import { wardrobe } from './wardrobe.ts';

/**
 * Every flying car of the city, in the air and on the ground: its body in six levels of detail, its legs, the dark under it, its lamps, which are
 * never too small to see, and what they light up in the smog. Where each one is comes from src/content/traffic.ts, and the models from tools/forge/flyer.py.
 */

/** Its levels of detail: three from its files, then about so many triangles. At the distances below a car is 90, 45 and 15 pixels long on a screen 1,440 high. */
const LEVELS = ['', '-far', '-tiny', 3000, 500, 60] as const;
/** Meters from which on a car is drawn in the next of them, by the setting. */
const FROM = [[6, 20, 45, 100, 300], [11, 34, 70, 150, 420], [16, 60, 130, 260, 700]] as const;
/** How far off one sees them at all. Lamps are seen farther than cars. */
const SEEN = [420, 1200, 1500] as const;
/** How many of those in the air there are. Who has landed is solid, so they are always there. */
const SHARE = [0.3, 0.55, 1] as const;
/** Up to here they have legs and a shadow. */
const CLOSE = 90;
/** Up to here their headlights show in the smog and on the road. */
const SHINES = 170;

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
interface Car { kind: FlyerId; coat: number; move: ((time: number, out: Pose) => Pose) | null; /** In the air for good, so a lower setting may leave it out. */ share: number; /** A lane without an end, and who it is on it. */ lane?: Lane; ride?: Ride; /** It drives on the road. */ road?: boolean; pose: Pose; turn: Matrix4; ball: Sphere; seed: number }

const unit = new Vector3(1, 1, 1), at = new Vector3(), q = new Quaternion(), q1 = new Quaternion();
const [X, Y, Z] = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)];
const leg = new Matrix4(), under = new Sphere();

export class Traffic {
  readonly group = new Group();
  /** All light that comes from cars, for measuring what it costs. */
  readonly shining: Mesh[] = [];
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
  /** The same for the headlights of those nearby. */
  private readonly beamAt: Rows;
  private readonly beamIs: Rows;
  private readonly lamps: InstancedBufferGeometry;
  private readonly beams: InstancedBufferGeometry;
  private readonly pools: InstancedBufferGeometry;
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
    ridesOf(lanes).forEach((r, i) => Object.assign(this.cars[this.cars.push(car(r.kind, r.coat, (time, out) => rideAt(r, time, out), ((i * 0.618034) % 1) + 1e-6)) - 1], r.lane.open && { lane: r.lane, ride: r }));
    for (const s of stops) this.cars.push(car(s.kind, s.coat, (time, out) => stopAt(s, time, out)));
    // Those on the road go by the lights, which have a clock of their own.
    if (drive) for (const d of drivers()) this.cars[this.cars.push(car(d.kind, d.coat, (_, out) => driverPose(d, this.street!, out))) - 1].road = true;
    this.add(landed);
    for (const kind of FLYERS) {
      const many = this.cars.reduce((n, c) => n + (c.kind === kind ? 1 : 0), 0) + (grows ? 700 : 0);
      if (many) this.levels.set(kind, LEVELS.map((how, i) => this.level(kind, how, i < 3 ? Math.min(many, 260) : many)));
    }
    this.legTurns = new Rows(16, 600);
    for (const { shape, material } of thing('carleg')) this.legs.push(this.mesh(shape, material, this.legTurns));
    const all = Math.max(1, this.cars.length + (grows ? 2000 : 0));
    this.lampAt = new Rows(4, all);
    this.lampIs = new Rows(4, all);
    this.darkAt = new Rows(4, 300);
    this.darkIs = new Rows(4, 300);
    this.beamAt = new Rows(4, 400);
    this.beamIs = new Rows(4, 400);
    const own = (g: InstancedBufferGeometry, where: Rows, what: Rows): InstancedBufferGeometry => {
      g.setAttribute('at', where.data);
      g.setAttribute('what', what.data);
      return g;
    };
    this.lamps = own(quads(5), this.lampAt, this.lampIs);
    this.beams = own(hull(), this.beamAt, this.beamIs);
    this.pools = own(quads(1), this.beamAt, this.beamIs);
    this.shade = own(quads(1), this.darkAt, this.darkIs);
    const sizes = FLYERS.map((kind) => KINDS_OF_FLYER[kind]);
    const list = (f: (k: (typeof sizes)[number]) => readonly number[]): string => sizes.map((k) => `vec3(${f(k).map((n) => n.toFixed(3)).join(', ')})`).join(', ');
    const KINDS = /* glsl */ `
      const vec3 HEAD[${sizes.length}] = vec3[${sizes.length}](${list((k) => k.head)});
      const vec3 TAIL[${sizes.length}] = vec3[${sizes.length}](${list((k) => k.tail)});
      const vec3 BEACON[${sizes.length}] = vec3[${sizes.length}](${list((k) => k.beacon)});`;
    for (const [g, m] of [[this.shade, darkness()], [this.pools, poolPaint(KINDS)], [this.beams, beamPaint(KINDS)], [this.lamps, lampPaint(KINDS)]] as const) {
      const mesh = new Mesh(g, m);
      mesh.frustumCulled = false;
      mesh.renderOrder = m.polygonOffset ? 1 : 22;
      this.group.add(mesh);
      if (g !== this.shade) this.shining.push(mesh);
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

  private level(kind: FlyerId, how: (typeof LEVELS)[number], room: number): Level {
    const turns = new Rows(16, room), coats = new Rows(4, room);
    const parts = typeof how === 'string' ? thing(kind + how) : roughOf(kind, how).slice(0, how < 1000 ? 1 : 9);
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
    this.legTurns.many = this.lampAt.many = this.lampIs.many = this.darkAt.many = this.darkIs.many = this.beamAt.many = this.beamIs.many = 0;
    const from = FROM[much];
    for (const c of this.cars) {
      if (c.share > SHARE[much] || (c.road && this.street === null)) continue;
      const { pose, ball, kind, lane } = c;
      let size = 1;
      if (c.move) {
        // Most avenues are too far off to ask who flies there.
        const ns = lane && lane.way % 180 === 0;
        if (lane && Math.abs(ns ? lane.at[0] - eye.x : lane.at[2] - eye.z) > SEEN[much]) continue;
        if (lane) {
          // Nor what it does there, if it's only a place nobody sees.
          roughly(c.ride!, time, ball.center);
          const along = ns ? 'z' : 'x';
          ball.center[along] += Math.round((eye[along] - ball.center[along]) / lane.long) * lane.long;
          ball.radius = 9;
          const off = ball.center.distanceTo(eye);
          if (off > SEEN[much] + 9 || (seen && off > 160 && !seen.intersectsSphere(ball))) continue;
        }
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
      let k = 0;
      while (k < from.length && away >= from[k]) k++;
      while (k < 3 && levels[k].turns.many * 16 >= levels[k].turns.data.array.length) k++;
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
        if (away < SHINES && this.beamAt.many * 4 < this.beamAt.data.array.length) {
          const o = this.beamAt.many++ * 4;
          put(this.beamAt.data.array, o, pose.x, pose.y, pose.z, pose.yaw);
          // How high it is, instead of a number of its own.
          put(this.beamIs.data.array, o, FLYERS.indexOf(kind), pose.lit, pose.pitch, pose.up);
          this.beamIs.many++;
        }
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
    for (const r of [this.legTurns, this.lampAt, this.lampIs, this.darkAt, this.darkIs, this.beamAt, this.beamIs]) r.send();
    this.lamps.instanceCount = this.lampAt.many;
    this.beams.instanceCount = this.pools.instanceCount = this.beamAt.many;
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

/** A box that widens from the lamps to where their light ends, seen from outside: which side, which height, and how far along. */
function hull(): InstancedBufferGeometry {
  const g = new InstancedBufferGeometry();
  const place = [0, 1].flatMap((z) => [[-1, -1, z], [1, -1, z], [1, 1, z], [-1, 1, z]]).flat();
  g.setAttribute('position', new BufferAttribute(new Float32Array(place), 3));
  g.setIndex([0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 3, 7, 6, 3, 6, 2, 0, 4, 7, 0, 7, 3, 1, 2, 6, 1, 6, 5]);
  g.instanceCount = 0;
  return g;
}

/** How far headlights reach in the smog, and how wide their light is there. */
const BELL = /* glsl */ `
  const float REACH = 13.0;
  float wideAt(float z) { return 0.09 + 0.1 * z; }`;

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
      gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (vPlace - cameraPosition), 1.0);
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

/**
 * What headlights light up in the smog. Each lamp's light is a bell around its middle line that widens along the way, and how much of it lies
 * on a line of sight follows from where the two lines pass each other, so there is no rim to see, and two beams melt into one.
 */
const beamPaint = (kinds: string): ShaderMaterial => new ShaderMaterial({
  uniformsGroups: [sharedBlock], uniforms: shared, transparent: true, depthWrite: false, blending: AdditiveBlending,
  vertexShader: /* glsl */ `
    ${TURNED}
    ${kinds}
    varying vec3 vPlace;
    flat varying vec3 vLeft, vRight, vWay;
    flat varying float vMuch;
    void main() {
      vec3 lamp = HEAD[int(what.x + 0.5)];
      float far = distance(cameraPosition, at.xyz);
      vMuch = min(1.0, what.y) * (1.0 - smoothstep(${SHINES - 70}.0, ${SHINES - 10}.0, far));
      vLeft = at.xyz + turned(lamp);
      vRight = at.xyz + turned(lamp * vec3(-1.0, 1.0, 1.0));
      vWay = turned(normalize(vec3(0.0, -0.09, 1.0)));
      float z = position.z * REACH, wide = 2.4 * wideAt(z);
      vPlace = at.xyz + turned(vec3(position.x * (lamp.x + wide), lamp.y - 0.09 * z + position.y * wide, lamp.z + z) * (vMuch > 0.0 ? 1.0 : 0.0));
      gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (vPlace - cameraPosition), 1.0);
    }`.replace('void main', `${BELL}\n    void main`),
  fragmentShader: /* glsl */ `
    varying vec3 vPlace;
    flat varying vec3 vLeft, vRight, vWay;
    flat varying float vMuch;
    ${LIGHT_PARS}
    ${BELL}
    /** How much of one lamp's light lies along a line of sight. */
    float crossed(vec3 lamp, vec3 look) {
      vec3 from = cameraPosition - lamp;
      float lean = dot(look, vWay), square = max(1.0 - lean * lean, 1e-3);
      float a = dot(from, vWay), b = dot(from, look);
      // Where the beam's middle line is closest to the line of sight, and the sight to that place.
      float z = clamp((a - lean * b) / square, 0.0, REACH);
      float t = max(0.0, z * lean - b);
      vec3 gap = from + look * t - vWay * z;
      float w = wideAt(z), fades = 1.0 - z / REACH;
      // The more one looks along it, the longer the way through it, up to its own length.
      float long_ = min(w * 1.77 / sqrt(square), 5.0);
      return exp(-dot(gap, gap) / (w * w)) * long_ * fades * fades / (0.35 + w * w * 2.2);
    }
    void main() {
      vec3 look = vPlace - cameraPosition;
      float far = length(look);
      look /= far;
      // Gone before one looks out of it.
      float much = (crossed(vLeft, look) + crossed(vRight, look)) * vMuch * 0.05 * smoothstep(0.3, 5.0, far);
      gl_FragColor = vec4(vec3(1.0, 0.92, 0.78) * much * dayHow.y * exp(-far * thick), 1.0);
    }`,
});

/**
 * The road in front of a car, brighter by what its headlights send there: two lobes that melt together. It mostly multiplies what is there, so
 * the road keeps its grain. No lamp is worked out for it, and a car costs two triangles.
 */
const poolPaint = (kinds: string): ShaderMaterial => new ShaderMaterial({
  uniformsGroups: [sharedBlock], uniforms: shared, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -12,
  blending: CustomBlending, blendSrc: OneFactor, blendDst: SrcAlphaFactor,
  vertexShader: /* glsl */ `
    attribute vec4 at, what;
    ${kinds}
    varying vec2 vOn;
    varying vec3 vPlace;
    flat varying float vApart, vMuch;
    void main() {
      vec3 lamp = HEAD[int(what.x + 0.5)];
      // The higher it is, the wider and paler, and from a few meters on there is none.
      vMuch = smoothstep(0.3, 1.0, min(1.0, what.y)) * (1.0 - smoothstep(0.9, 2.5, what.w)) * (1.0 - smoothstep(${SHINES - 70}.0, ${SHINES - 10}.0, distance(cameraPosition, at.xyz)));
      vApart = lamp.x;
      vOn = vec2(position.x * 5.5, position.y * 9.5 + 9.5);
      float s = sin(at.w), c = cos(at.w), z = vOn.y + lamp.z;
      vPlace = at.xyz + vec3(vOn.x * c + z * s, 0.015 - what.w, -vOn.x * s + z * c);
      gl_Position = vMuch > 0.0 ? projectionMatrix * vec4(mat3(viewMatrix) * (vPlace - cameraPosition), 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    varying vec2 vOn;
    varying vec3 vPlace;
    flat varying float vApart, vMuch;
    ${LIGHT_PARS}
    void main() {
      float z = vOn.y, wide = 0.45 + 0.15 * z;
      vec2 off = (vec2(vOn.x) + vec2(-vApart, vApart)) / wide;
      float much = (exp(-off.x * off.x) + exp(-off.y * off.y)) * smoothstep(0.3, 3.2, z) * exp(-max(0.0, z - 3.0) * 0.19) * smoothstep(19.0, 13.0, z);
      much *= vMuch * dayHow.y * exp(-distance(cameraPosition, vPlace) * thick);
      gl_FragColor = vec4(vec3(1.0, 0.9, 0.74) * much * 0.08, 1.0 + much * 1.8);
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
      gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (p - cameraPosition), 1.0);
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
