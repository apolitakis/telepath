import { Box3, BoxGeometry, BufferAttribute, Color, Group, InstancedBufferAttribute, InstancedBufferGeometry, Matrix4, Mesh, Quaternion, ShaderMaterial, Sphere, Vector3, type Frustum } from 'three';
import type { Area } from '../content/area.ts';
import { spoutAt, spoutId } from '../content/city/index.ts';
import { frontsOf, mile, placeOf, type Mile, type Piece } from '../content/mile/index.ts';
import { Climbers } from './climbers.ts';
import { climberLines } from './dress/climbers.ts';
import { streetFront } from './dress/mile.ts';
import { CANE, cane, gush } from './dress/shrine.ts';
import { placeLight, placeShape, wheel } from './dress/places.ts';
import { railStretches } from './dress/rail.ts';
import type { Shape } from './dress/shape.ts';
import { milePaint, shapeMesh } from './dressing.ts';
import { Lawn } from './lawn.ts';
import { LIGHT_PARS, shared, sharedBlock } from './light.ts';
import { Rail } from './rail.ts';
import { Sites, siteStrips } from './sites.ts';
import { Ropeway, ropewayStrips } from './ropeway.ts';
import { shoal } from './shoal.ts';
import { Scatter, type Heap } from './things.ts';

/** How far off shops, doors and bills are real, by the setting for small things. Past it, the houses' own glass fronts do. */
const NEAR = [45, 85, 200];
/** How far off one sees cars, trees and hydrants. */
const SMALL = [180, 300, 900];
/** How far off one sees what stands in the parks. The big wheel shows from anywhere. */
const FAR = [160, 260, 420];
/** What takes so long to draw that only this many come at once. */
const LARGE: Partial<Record<Piece['kind'], number>> = { bamboo: 2, stage: 1, teahouse: 1, mere: 1, sacred: 1, lanterns: 1, barrels: 1, maple: 1, azalea: 2, nobori: 3, raked: 1, gravel: 1, string: 1, cherry: 1 };
/** The railway, which is longer than a place and plainer. */
const LINE = [260, 420, 900];
/** Ropes and rails on the walls. */
const HANGS = [140, 240, 420];
/** As far as anything here shows: the frames of building sites. */
const REACH = [500, 900, 1600];
/** Milliseconds a frame may spend on new fronts. */
const SPARE = 4;
/** Heaps of things cover this many meters. */
const CELL = 50;

interface Strip { shape: () => Shape; /** Light of its own on top of what is in the air. */ lamps?: (s: Shape) => Float32Array; reach: readonly number[]; ball: Sphere; now: { mesh: Mesh; heap: Heap | null } | null }

/** One tile's worth, and where it lies. */
interface Streets { strips: Strip[]; turning: ((seconds: number, time: number, eye: Vector3) => void)[]; x0: number; z0: number; x1: number; z1: number }

/** What stands in the streets of the city: lamps, cars, trees and small things from their files, and the shops, which are built as you come near. */
export class MileStreets {
  readonly group = new Group();
  private readonly scatter = new Scatter();
  private readonly lawn = new Lawn();
  private readonly tiles = new Set<Streets>();
  private readonly paint: ShaderMaterial;
  private readonly rail: Rail;
  private readonly climbers = new Climbers();
  private readonly sites: Sites;
  private readonly ropeway: Ropeway;
  private readonly last = new Vector3(1e9, 0, 0);
  private wanted: Strip[] = [];
  private level = 1;
  /** A tile came since the nearest fronts were last picked. */
  private fresh = false;

  constructor(area: Area) {
    this.paint = milePaint(area);
    this.rail = new Rail(this.paint);
    this.sites = new Sites(this.paint);
    this.ropeway = new Ropeway(this.paint);
    this.group.add(this.scatter.group, this.lawn.mesh, this.rail.group, this.climbers.group, this.sites.group, this.ropeway.group);
  }

  /** Brings a tile, in small steps. What comes back takes it away again. */
  *add(plan: Mile): Generator<void, () => void> {
    const { props, lamps, houses, ns, ew } = plan;
    // The airport has no streets, so its ground says how far it goes.
    const edge = (side: 'x0' | 'x1' | 'z0' | 'z1'): number => plan.ground.reduce((far, b) => (side.endsWith('0') ? Math.min(far, b[side]) : Math.max(far, b[side])), side.endsWith('0') ? 1e9 : -1e9);
    const own: Streets = { strips: [], turning: [], x0: ns[0]?.at ?? edge('x0'), x1: ns.at(-1)?.at ?? edge('x1'), z0: ew[0]?.at ?? edge('z0'), z1: ew.at(-1)?.at ?? edge('z1') };
    const heaps: Heap[] = [], group = new Group();
    const cells = new Map<string, { file: string; turn: Matrix4 }[]>();
    const up = new Vector3(0, 1, 0);
    for (const p of props) {
      const key = `${Math.floor(p.at[0] / CELL)} ${Math.floor(p.at[2] / CELL)}`;
      const turn = new Matrix4().compose(new Vector3(...p.at), new Quaternion().setFromAxisAngle(up, (p.turn * Math.PI) / 180), new Vector3(1, 1, 1).multiplyScalar(p.size ?? 1));
      const list = cells.get(key);
      if (list) list.push({ file: p.file, turn });
      else cells.set(key, [{ file: p.file, turn }]);
    }
    yield;
    for (const list of cells.values()) {
      heaps.push(this.scatter.add(list));
      yield;
    }
    for (const house of houses) frontsOf(house).forEach(([x, z, turn, long], side) => {
      if (house.sides[side] === 'joined') return;
      const a = (turn * Math.PI) / 180;
      own.strips.push({ shape: () => streetFront(house, side, plan), reach: NEAR, ball: new Sphere(new Vector3(x + (Math.cos(a) * long) / 2, 2.5, z - (Math.sin(a) * long) / 2), long / 2 + 3), now: null });
    });
    if (plan === mile()) for (const { at, r, shape } of climberLines()) own.strips.push({ shape, reach: HANGS, ball: new Sphere(new Vector3(...at), r), now: null });
    if (plan === mile()) for (const { at, r, ...rest } of [...siteStrips(), ...ropewayStrips()]) own.strips.push({ ...rest, ball: new Sphere(new Vector3(...at), r), now: null });
    if (plan === mile()) for (const { at: [x, z], r, shape } of railStretches()) own.strips.push({ shape, reach: LINE, ball: new Sphere(new Vector3(x, 6, z), r), now: null });
    yield;
    for (const o of plan.open) {
      if (o.kind === 'parking') continue;
      const place = placeOf(o);
      // A few pieces at a time, so that no frame has to wait for a whole market.
      for (let i = 0, n = 0; i < place.pieces.length; i += n) {
        n = Math.min(LARGE[place.pieces[i].kind] ?? 5, place.pieces.length - i);
        const some = place.pieces.slice(i, i + n), around = new Box3();
        for (const p of some) {
          const wide = Math.hypot(p.w, p.d) / 2 + 2;
          around.expandByPoint(new Vector3(p.x - wide, 0, p.z - wide)).expandByPoint(new Vector3(p.x + wide * (p.kind === 'string' ? 2 : 1), p.h * 1.3 + 3, p.z + wide * (p.kind === 'string' ? 2 : 1)));
        }
        own.strips.push({ shape: () => placeShape(place, some), lamps: (shape) => placeLight(place.glows, shape), reach: FAR, ball: around.getBoundingSphere(new Sphere()), now: null });
      }
      for (const p of place.pieces) if (p.kind === 'wheel') own.turning.push(this.turn(p, group)); else if (p.kind === 'mere') group.add(...shoal(p)); else if (p.kind === 'spout') own.turning.push(this.spout(p, group));
      yield;
    }
    group.add(bulbs(lamps));
    const cut = this.lawn.add(plan.ground);
    this.group.add(group);
    this.tiles.add(own);
    this.fresh = true;
    return () => {
      this.tiles.delete(own);
      for (const s of own.strips) if (s.now) this.drop(s);
      const gone = new Set(own.strips);
      this.wanted = this.wanted.filter((s) => !gone.has(s));
      for (const h of heaps) this.scatter.remove(h);
      cut();
      this.group.remove(group);
      group.traverse((m) => m instanceof Mesh && m.geometry.dispose());
    };
  }

  /** A big wheel and its cabins, which stay upright. */
  private turn(p: Piece, group: Group): (seconds: number) => void {
    const { rim, cabin, r, many } = wheel(p);
    const around = shapeMesh(rim, this.paint), first = shapeMesh(cabin, this.paint), hub = new Group();
    const cabins = Array.from({ length: many }, () => new Mesh(first.geometry, this.paint));
    hub.position.set(p.x, p.h * 0.5, p.z);
    hub.rotation.y = (p.turn * Math.PI) / 180;
    hub.add(around, ...cabins);
    group.add(hub);
    return (seconds) => {
      const now = seconds * 0.045;
      around.rotation.z = now;
      cabins.forEach((c, i) => {
        const a = now + ((i + 0.5) / many) * Math.PI * 2;
        c.position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
        c.rotation.z = 0.03 * Math.sin(seconds * 0.8 + i);
      });
    };
  }

  /** The cane that fills, tips and knocks, in step with what one hears of it in src/audio/garden.ts. */
  private spout(p: Piece, group: Group): (seconds: number, time: number, eye: Vector3) => void {
    const still = new Group(), arm = shapeMesh(cane(), this.paint), water = shapeMesh(gush(), this.paint), id = spoutId(p.x, p.z);
    still.position.set(p.x, CANE.y, p.z);
    still.rotation.y = (p.turn * Math.PI) / 180;
    arm.position.z = CANE.z;
    still.add(arm, water);
    group.add(still);
    return (_, time, eye) => {
      still.visible = Math.hypot(eye.x - p.x, eye.z - p.z) < 90;
      if (!still.visible) return;
      const { tip, pours } = spoutAt(id, time), a = -0.42 + tip * 0.95;
      arm.rotation.x = a;
      water.visible = pours > 0;
      water.position.set(0, -Math.sin(a) * 0.48, CANE.z + Math.cos(a) * 0.48);
    };
  }

  /** Call it once a frame. Builds the nearest fronts, a few at a time, or all of them at once after a jump. */
  update(eye: Vector3, seen: Frustum, wet: number, level: number, seconds: number, time: number): void {
    this.rail.update(time, eye, seen, wet, [0.006, 0.0025, 0.0012][level], LINE[level]);
    this.climbers.update(time, eye, seen, wet, [0.006, 0.0025, 0.0012][level], LINE[level]);
    this.sites.update(time, eye, seen, wet, [0.006, 0.0025, 0.0012][level], level);
    this.ropeway.update(time, eye, seen, wet, [0.006, 0.0025, 0.0012][level], level);
    for (const t of this.tiles) for (const turn of t.turning) turn(seconds, time, eye);
    this.tend(eye, level);
    this.lawn.update(eye, level);
    this.scatter.update(eye, seen, wet, [0.006, 0.0025, 0.0012][level], SMALL[level]);
  }

  /** See `Props`. */
  lighten(on: boolean): void {
    for (const s of [this.scatter, this.rail.scatter, this.climbers.scatter]) s.lighten(on);
  }

  private tend(eye: Vector3, level: number): void {
    const moved = this.last.distanceToSquared(eye), jumped = moved > 3600;
    if (moved > 16 || level !== this.level || this.fresh) {
      this.fresh = false;
      this.level = level;
      this.last.copy(eye);
      const away = ({ ball }: Strip): number => ball.center.distanceTo(eye) - ball.radius;
      this.wanted = [];
      for (const t of this.tiles) {
        // Most tiles have nothing within reach, and a few hundred meters more than the reach to drop what they had.
        if (Math.hypot(Math.max(t.x0 - eye.x, 0, eye.x - t.x1), Math.max(t.z0 - eye.z, 0, eye.z - t.z1)) > REACH[level] + 300) continue;
        for (const s of t.strips) {
          if (!s.now) { if (away(s) < s.reach[level] + 10) this.wanted.push(s); } else if (away(s) > s.reach[level] + 30) this.drop(s);
        }
      }
      this.wanted.sort((a, b) => away(b) - away(a));
    }
    const until = performance.now() + (jumped ? 1e5 : SPARE);
    while (this.wanted.length && performance.now() < until) this.build(this.wanted.pop()!);
  }

  private build(s: Strip): void {
    const shape = s.shape();
    const mesh = shapeMesh(shape, this.paint, s.lamps?.(shape));
    mesh.geometry.boundingSphere = s.ball;
    const heap = shape.things.length ? this.scatter.add(shape.things.map(({ file, at }) => ({ file, turn: new Matrix4().fromArray([...at, 0, 0, 0, 1]).transpose() }))) : null;
    this.group.add(mesh);
    s.now = { mesh, heap };
  }

  private drop(s: Strip): void {
    this.group.remove(s.now!.mesh);
    s.now!.mesh.geometry.dispose();
    if (s.now!.heap) this.scatter.remove(s.now!.heap);
    s.now = null;
  }
}

let bulb: ShaderMaterial | null = null;
/** What burns in every street lamp. It is never smaller than a pixel or so, so that whole streets show as strings of light from far away. */
export function bulbs(lamps: Mile['lamps']): Mesh {
  const unit = new BoxGeometry(1, 1, 1);
  const g = new InstancedBufferGeometry();
  g.setAttribute('position', unit.getAttribute('position'));
  g.setIndex(unit.index);
  const [at, tint] = [new Float32Array(lamps.length * 4), new Float32Array(lamps.length * 3)];
  const head = new Float32Array(lamps.length * 2);
  lamps.forEach(({ x, z, turn, color, head: own }, i) => {
    head.set(own ?? [1.99, 6.893], i * 2);
    at.set([x, 0, z, (turn * Math.PI) / 180], i * 4);
    new Color(color).toArray(tint, i * 3);
  });
  g.setAttribute('at', new InstancedBufferAttribute(at, 4));
  g.setAttribute('tint', new InstancedBufferAttribute(tint, 3));
  g.setAttribute('head', new InstancedBufferAttribute(head, 2));
  g.instanceCount = lamps.length;
  const mesh = new Mesh(g as InstancedBufferGeometry & { attributes: { position: BufferAttribute } }, (bulb ??= new ShaderMaterial({
    uniformsGroups: [sharedBlock], uniforms: shared,
    vertexShader: /* glsl */ `
      attribute vec4 at;
      attribute vec3 tint;
      attribute vec2 head;
      varying vec3 vPlace;
      flat varying vec3 vGlow;
      void main() {
        float s = sin(at.w), c = cos(at.w);
        vec3 mid = at.xyz + vec3(head.x * s, head.y, head.x * c);
        float far = distance(cameraPosition, mid);
        // Grows with the distance, and pales as much as it grew.
        float grown = max(1.0, far * 0.0008 / 0.1);
        vec3 p = position * vec3(0.2, 0.008, 0.42) * vec3(grown, max(1.0, far * 0.0008 / 0.008), max(1.0, grown * 0.5));
        vPlace = mid + vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c);
        vGlow = tint * mix(24.0, 2.6, smoothstep(40.0, 260.0, far)) / (1.0 + pow(max(far - 1800.0, 0.0) / 1500.0, 2.0));
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (vPlace - cameraPosition), 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vPlace;
      flat varying vec3 vGlow;
      ${LIGHT_PARS}
      void main() { gl_FragColor = vec4(hazed(vGlow, distance(cameraPosition, vPlace)), 1.0); }`,
  })));
  const all = new Box3();
  for (const { x, z } of lamps) all.expandByPoint(new Vector3(x, 7, z));
  g.boundingSphere = all.getBoundingSphere(new Sphere());
  g.boundingSphere.radius += 3;
  return mesh;
}
