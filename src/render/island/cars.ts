import { AdditiveBlending, BufferAttribute, BufferGeometry, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, Matrix4, Mesh, MultiplyBlending, ShaderMaterial, Sphere, Vector3, type Frustum, type Material } from 'three';
import { NYCAR, NYCOATS, parkedSteps, ROAD, type NyCar, type Parked } from '../../content/island/cars.ts';
import { CYCLE, drivingNear, offsetAt, trafficLevel } from '../../content/island/drive.ts';
import type { IslandTile } from '../../content/island/index.ts';
import { dayPlain } from '../day.ts';
import { LIGHT_PARS, shared, sharedBlock } from '../light.ts';
import { dotOf, thing } from '../things.ts';
import { wardrobe } from '../wardrobe.ts';

/**
 * The cars of New York: those at the curbs of the tiles around you, those that drive, their lamps and the dark under them, and the three eyes of
 * the traffic signals, which change with the lights that the drivers obey. Where each car is comes from src/content/island.
 */

/** Meters from which on a car is drawn lighter, and lighter still, and not at all, by the setting Traffic Density. */
const FROM = [[10, 30, 70, 220], [14, 40, 95, 300], [18, 50, 120, 380]] as const;
/** How far off cars that drive are looked for. */
const MOVING = 260;
/** How many of one kind can be drawn at one level. */
const ROOM = [80, 300, 900, 1800] as const;
const LAMPS = 600, SHADES = 700;

interface Level { turns: InstancedBufferAttribute; coats: InstancedBufferAttribute; many: number; meshes: InstancedMesh[] }

const dynamic = (size: number, room: number): InstancedBufferAttribute => new InstancedBufferAttribute(new Float32Array(size * room), size).setUsage(DynamicDrawUsage);
function send(a: InstancedBufferAttribute, many: number): void {
  a.clearUpdateRanges();
  a.addUpdateRange(0, many * a.itemSize);
  a.needsUpdate = many > 0;
}

/** One square from -1 to 1, as often as asked. */
function squares(...attributes: [string, InstancedBufferAttribute][]): InstancedBufferGeometry {
  const g = new InstancedBufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  for (const [name, a] of attributes) g.setAttribute(name, a);
  g.instanceCount = 0;
  return g;
}

export class IslandCars {
  readonly group = new Group();
  private readonly levels = new Map<NyCar, Level[]>();
  private readonly tiles = new Set<readonly Parked[]>();
  /** Where lamps are, which of the two, and the way their car looks. */
  private readonly lampAt = dynamic(4, LAMPS);
  private readonly lampWay = dynamic(2, LAMPS);
  /** Place and turn, then half as wide and half as long. */
  private readonly shadeAt = dynamic(4, SHADES);
  private readonly shadeIs = dynamic(2, SHADES);
  private readonly lamps = squares(['at', this.lampAt], ['way', this.lampWay]);
  private readonly pools = squares(['at', this.lampAt], ['way', this.lampWay]);
  private readonly shades = squares(['at', this.shadeAt], ['what', this.shadeIs]);
  private readonly lights = signalPaint();
  private lampMany = 0;
  private shadeMany = 0;
  private readonly turn = new Matrix4();
  private readonly ball = new Sphere(new Vector3(), 3.4);
  private readonly under = new Sphere(new Vector3(), 3.4);

  constructor() {
    for (const [g, m, order] of [[this.shades, shadePaint(), 1], [this.pools, poolPaint(), 2], [this.lamps, glarePaint(), 22]] as const) {
      const mesh = new Mesh(g, m);
      mesh.frustumCulled = false;
      mesh.renderOrder = order;
      this.group.add(mesh);
    }
  }

  /** The cars and signals of a tile that is being built. What comes back takes them away again. */
  *add(t: IslandTile): Generator<void, () => void> {
    const cars = yield* parkedSteps(t.i, t.j);
    this.tiles.add(cars);
    const eyes = signalsOf(t, this.lights);
    if (eyes) this.group.add(eyes);
    return () => {
      this.tiles.delete(cars);
      if (!eyes) return;
      this.group.remove(eyes);
      eyes.geometry.dispose();
    };
  }

  private level(kind: NyCar, k: number): Level {
    let all = this.levels.get(kind);
    if (!all) this.levels.set(kind, (all = []));
    if (all[k]) return all[k];
    const turns = dynamic(16, ROOM[k]), coats = dynamic(4, ROOM[k]);
    const parts = k === 3 ? dotOf(kind) : thing(kind + ['', '-far', '-tiny'][k]);
    return (all[k] = { turns, coats, many: 0, meshes: parts.map(({ shape, material }) => this.mesh(shape, material, turns, coats)) });
  }

  private mesh(shape: BufferGeometry, material: Material, turns: InstancedBufferAttribute, coats: InstancedBufferAttribute): InstancedMesh {
    // The same corners as everybody's, with a paint of its own for each car.
    const g = new BufferGeometry();
    for (const [name, a] of Object.entries(shape.attributes)) g.setAttribute(name, a);
    g.setIndex(shape.index);
    g.setAttribute('coat', coats);
    const m = new InstancedMesh(g, material, 0);
    m.instanceMatrix = turns;
    m.frustumCulled = false;
    this.group.add(m);
    return m;
  }

  private draw(car: Parked, size: number, lit: number, eye: Vector3, seen: Frustum | null, wet: number, from: (typeof FROM)[number]): number {
    const dx = car.x - eye.x, dz = car.z - eye.z, dy = ROAD + 0.9 - eye.y;
    const away = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (away > from[3]) return away;
    if (seen) {
      this.ball.center.set(car.x, ROAD + 0.9, car.z);
      if (!seen.intersectsSphere(this.ball)) {
        if (away > 120) return away;
        this.under.center.set(car.x, 2 * wet - ROAD - 0.9, car.z);
        if (!seen.intersectsSphere(this.under)) return away;
      }
    }
    let k = away < from[0] ? 0 : away < from[1] ? 1 : away < from[2] ? 2 : 3;
    if (k === 0) wardrobe.ask(car.kind, away);
    let level = this.level(car.kind, k);
    while (level.many >= ROOM[k] && k < 3) level = this.level(car.kind, ++k);
    if (level.many >= ROOM[k]) return away;
    // Nobody pops in: over the last tenth of the way they grow.
    const s = size * Math.min(1, Math.max(0.05, (from[3] - away) / (from[3] * 0.1)));
    const [c, n] = [Math.cos(car.yaw) * s, Math.sin(car.yaw) * s];
    this.turn.set(c, 0, n, car.x, 0, s, 0, ROAD, -n, 0, c, car.z, 0, 0, 0, 1).toArray(level.turns.array, level.many * 16);
    const [r, g, b] = NYCOATS[car.coat];
    level.coats.array.set([r, g, b, lit], level.many * 4);
    level.many++;
    if (away < 140 && this.shadeMany < SHADES) {
      const { half, back, front } = NYCAR[car.kind], mid = ((back + front) / 2) * size;
      this.shadeAt.array.set([car.x + Math.sin(car.yaw) * mid, ROAD, car.z + Math.cos(car.yaw) * mid, car.yaw], this.shadeMany * 4);
      this.shadeIs.array.set([half * size, ((front - back) / 2) * size], this.shadeMany * 2);
      this.shadeMany++;
    }
    return away;
  }

  /** `time` is the clock of the world, as the rules have it. */
  update(eye: Vector3, seen: Frustum | null, wet: number, time: number): void {
    const much = trafficLevel();
    for (const all of this.levels.values()) for (const l of all) if (l) l.many = 0;
    this.lampMany = this.shadeMany = 0;
    const from = FROM[much], night = dayPlain.dayHow.value.y;
    // Those that stand have their lamps off.
    for (const cars of this.tiles) for (const car of cars) if (Math.abs(car.x - eye.x) < from[3] && Math.abs(car.z - eye.z) < from[3]) this.draw(car, 1, 0.03, eye, seen, wet, from);
    for (const car of drivingNear(time, eye.x, eye.z, MOVING)) {
      const away = this.draw(car, car.size, Math.max(0.05, night), eye, seen, wet, from);
      if (night < 0.05 || car.size < 0.9 || away > from[3]) continue;
      const { head, tail } = NYCAR[car.kind], [s, c] = [Math.sin(car.yaw), Math.cos(car.yaw)];
      for (const [which, [x, y, z]] of [[0, head], [car.braking ? 2 : 1, tail]] as const) for (const side of [-1, 1]) {
        if (this.lampMany >= LAMPS) break;
        this.lampAt.array.set([car.x + side * x * c + z * s, ROAD + y, car.z - side * x * s + z * c, which], this.lampMany * 4);
        this.lampWay.array.set([s, c], this.lampMany * 2);
        this.lampMany++;
      }
    }
    for (const all of this.levels.values()) for (const l of all) {
      if (!l) continue;
      for (const m of l.meshes) {
        m.visible = l.many > 0;
        m.count = l.many;
      }
      send(l.turns, l.many);
      send(l.coats, l.many);
    }
    for (const a of [this.lampAt, this.lampWay]) send(a, this.lampMany);
    for (const a of [this.shadeAt, this.shadeIs]) send(a, this.shadeMany);
    this.lamps.instanceCount = this.pools.instanceCount = this.lampMany;
    this.shades.instanceCount = this.shadeMany;
    this.lights.uniforms.clock.value = ((time % CYCLE) + CYCLE) % CYCLE;
  }
}

/** A point of light and its glare, turned to the eye, and never smaller than a pixel. */
const glarePaint = (): ShaderMaterial => new ShaderMaterial({
  uniformsGroups: [sharedBlock], uniforms: shared, transparent: true, depthWrite: false, blending: AdditiveBlending,
  vertexShader: /* glsl */ `
    attribute vec4 at;
    attribute vec2 way;
    varying vec2 vOn;
    varying vec3 vPlace;
    flat varying vec3 vGlow;
    void main() {
      vec3 look = cameraPosition - at.xyz;
      float far = length(look);
      look /= far;
      bool front = at.w < 0.5;
      float facing = max(0.0, dot(vec3(way.x, 0.0, way.y) * (front ? 1.0 : -1.0), look));
      float much = front ? 0.2 * facing + 1.1 * pow(facing, 12.0) : 0.35 * facing * (at.w > 1.5 ? 2.6 : 1.0);
      much *= smoothstep(3.0, 14.0, far);
      float wide = front ? 0.28 + 0.4 * pow(facing, 12.0) : 0.22;
      float grown = max(1.0, far * 0.0016 / wide);
      vGlow = (front ? vec3(1.0, 0.92, 0.78) * 4.0 : vec3(1.0, 0.04, 0.02) * 5.0) * much / pow(grown, 1.2);
      vOn = position.xy;
      vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
      vPlace = at.xyz + look * 0.15 + (right * position.x + up * position.y) * wide * grown * (much > 0.0 ? 1.0 : 0.0);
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
      gl_FragColor = vec4(vGlow * much * dayHow.y * exp(-distance(cameraPosition, vPlace) * thick), 1.0);
    }`,
});

/** What a lamp throws on the road: a long patch ahead of a headlight, a small red one behind. */
const poolPaint = (): ShaderMaterial => new ShaderMaterial({
  uniformsGroups: [sharedBlock], uniforms: shared, transparent: true, depthWrite: false, blending: AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -12,
  vertexShader: /* glsl */ `
    attribute vec4 at;
    attribute vec2 way;
    varying vec2 vOn;
    varying vec3 vPlace;
    flat varying vec3 vGlow;
    void main() {
      bool front = at.w < 0.5;
      vec2 ahead = way * (front ? 1.0 : -1.0), side = vec2(way.y, -way.x);
      float reach = front ? 5.5 : 1.3, wide = front ? 1.8 : 0.8;
      vec2 p = at.xz + ahead * (reach * 0.95 + position.y * reach) + side * position.x * wide * (front ? 1.0 + position.y * 0.5 : 1.0);
      vOn = position.xy;
      vPlace = vec3(p.x, ${(ROAD + 0.02).toFixed(3)}, p.y);
      vGlow = (front ? vec3(1.0, 0.9, 0.72) * 0.11 : vec3(1.0, 0.03, 0.02) * (at.w > 1.5 ? 0.22 : 0.09));
      gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (vPlace - cameraPosition), 1.0);
    }`,
  fragmentShader: /* glsl */ `
    varying vec2 vOn;
    varying vec3 vPlace;
    flat varying vec3 vGlow;
    ${LIGHT_PARS}
    void main() {
      float much = max(0.0, 1.0 - vOn.x * vOn.x) * max(0.0, 1.0 - vOn.y * vOn.y);
      gl_FragColor = vec4(vGlow * much * much * dayHow.y * exp(-distance(cameraPosition, vPlace) * thick), 1.0);
    }`,
});

/** The dark under a car. */
const shadePaint = (): ShaderMaterial => new ShaderMaterial({
  transparent: true, depthWrite: false, blending: MultiplyBlending, premultipliedAlpha: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8,
  vertexShader: /* glsl */ `
    attribute vec4 at;
    attribute vec2 what;
    varying vec2 vOn;
    flat varying vec2 vSize;
    void main() {
      vSize = what;
      vOn = position.xy * (what + 0.35);
      float s = sin(at.w), c = cos(at.w);
      vec3 p = vec3(at.x + vOn.x * c + vOn.y * s, at.y + 0.012, at.z - vOn.x * s + vOn.y * c);
      gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (p - cameraPosition), 1.0);
    }`,
  fragmentShader: /* glsl */ `
    varying vec2 vOn;
    flat varying vec2 vSize;
    void main() {
      vec2 in_ = smoothstep(vec2(-0.35), vec2(0.35), vSize - abs(vOn));
      gl_FragColor = vec4(vec3(1.0 - in_.x * in_.y * 0.8), 1.0);
    }`,
});

/** The discs that lie over the eyes of the signals. Each knows which of the three it is, whose light it shows, and how late its corner is. */
const signalPaint = (): ShaderMaterial => new ShaderMaterial({
  uniforms: { clock: { value: 0 } },
  vertexShader: /* glsl */ `
    attribute vec3 lamp;
    uniform float clock;
    flat varying vec3 vColor;
    void main() {
      float t = mod(clock - lamp.z, ${CYCLE.toFixed(1)});
      // The avenues' round first, then the side streets'.
      float from = lamp.y < 0.5 ? 0.0 : 50.0, long_ = lamp.y < 0.5 ? 45.0 : 30.0;
      float now = t >= from && t < from + long_ ? 2.0 : t >= from + long_ && t < from + long_ + 3.0 ? 1.0 : 0.0;
      vec3 on = lamp.x < 0.5 ? vec3(5.0, 0.12, 0.05) : lamp.x < 1.5 ? vec3(5.0, 2.2, 0.06) : vec3(0.08, 4.0, 2.4);
      vColor = abs(lamp.x - now) < 0.5 ? on : on * 0.006;
      gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * ((modelMatrix * vec4(position, 1.0)).xyz - cameraPosition), 1.0);
    }`,
  fragmentShader: /* glsl */ `
    flat varying vec3 vColor;
    void main() {
      gl_FragColor = vec4(vColor, 1.0);
    }`,
});

/** Where the eyes of `art/props/nysignal.py` are: the middle of each head, and how it is turned. Back to back on the arm, and two on the pole. */
const HEADS: readonly (readonly [x: number, y: number, turn: number, out: number])[] = [
  ...[3.45, 6.3].flatMap((x) => [0, 180].map((turn) => [x, 6.02 + (0.08 * (x - 2.4)) / 4.2, turn, 0.305] as const)),
  [0, 3.72, 90, 0.458], [0, 3.72, -90, 0.458],
];
const ROUND = 10;

function signalsOf(t: IslandTile, paint: ShaderMaterial): Mesh | null {
  const place: number[] = [], lamp: number[] = [], index: number[] = [];
  for (const p of t.props) {
    if (p.file !== 'nysignal' && p.file !== 'nysignalr') continue;
    const [px, , pz] = p.at, offset = offsetAt(px, pz) % CYCLE, turned = (p.turn * Math.PI) / 180, size = p.size ?? 1;
    for (const [x, y, turn, out] of HEADS) {
      const own = (turn * Math.PI) / 180, all = turned + own;
      // The middle of the head's face, first in the pole's own directions.
      const [lx, lz] = [x + Math.sin(own) * out, Math.cos(own) * out];
      const [cx, cz] = [px + (lx * Math.cos(turned) + lz * Math.sin(turned)) * size, pz + (-lx * Math.sin(turned) + lz * Math.cos(turned)) * size];
      // Whoever drives along the island sees the heads that look up and down it.
      const group = Math.abs(Math.cos(all)) > Math.abs(Math.sin(all)) ? 0 : 1;
      for (let eye = 0; eye < 3; eye++) {
        const cy = (y + 0.355 - eye * 0.355) * size, first = place.length / 3;
        place.push(cx, cy, cz);
        lamp.push(eye, group, offset);
        for (let k = 0; k < ROUND; k++) {
          const a = (k / ROUND) * Math.PI * 2, [u, v] = [Math.cos(a) * 0.142 * size, Math.sin(a) * 0.142 * size];
          place.push(cx + u * Math.cos(all), cy + v, cz - u * Math.sin(all));
          lamp.push(eye, group, offset);
          index.push(first, first + 1 + k, first + 1 + ((k + 1) % ROUND));
        }
      }
    }
  }
  if (!index.length) return null;
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(place), 3));
  g.setAttribute('lamp', new BufferAttribute(new Float32Array(lamp), 3));
  g.setIndex(index);
  g.computeBoundingSphere();
  return new Mesh(g, paint);
}
