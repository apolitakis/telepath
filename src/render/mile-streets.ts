import { Box3, BoxGeometry, BufferAttribute, Color, Group, InstancedBufferAttribute, InstancedBufferGeometry, Matrix4, Mesh, Quaternion, ShaderMaterial, Sphere, Vector3, type Frustum } from 'three';
import type { Area } from '../content/area.ts';
import { frontsOf, mile, placeOf, type Piece } from '../content/mile/index.ts';
import { streetFront } from './dress/mile.ts';
import { placeShape, wheel } from './dress/places.ts';
import type { Shape } from './dress/shape.ts';
import { milePaint, shapeMesh } from './dressing.ts';
import { Lawn } from './lawn.ts';
import { LIGHT_PARS, shared, sharedBlock } from './light.ts';
import { Scatter, type Heap } from './things.ts';

/** How far off shops, doors and bills are real, by the setting for small things. Past it, the houses' own glass fronts do. */
const NEAR = [45, 85, 200];
/** How far off one sees cars, trees and hydrants. */
const SMALL = [180, 300, 900];
/** How far off one sees what stands in the parks. The big wheel shows from anywhere. */
const FAR = [160, 260, 420];
/** Milliseconds a frame may spend on new fronts. */
const SPARE = 4;
/** Heaps of things cover this many meters. */
const CELL = 50;

interface Strip { shape: () => Shape; reach: readonly number[]; ball: Sphere; now: { mesh: Mesh; heap: Heap | null } | null }

/** What stands in the streets of the square mile: lamps, cars, trees and small things from their files, and the shops, which are built as you come near. */
export class MileStreets {
  readonly group = new Group();
  private readonly scatter = new Scatter();
  private readonly lawn = new Lawn(mile().ground);
  private readonly strips: Strip[] = [];
  private readonly paint: ShaderMaterial;
  private readonly last = new Vector3(1e9, 0, 0);
  private wanted: Strip[] = [];
  private readonly turning: ((seconds: number) => void)[] = [];
  private level = 1;

  constructor(area: Area) {
    this.paint = milePaint(area);
    const { props, lamps, houses } = mile();
    const cells = new Map<string, { file: string; turn: Matrix4 }[]>();
    const up = new Vector3(0, 1, 0);
    for (const p of props) {
      const key = `${Math.floor(p.at[0] / CELL)} ${Math.floor(p.at[2] / CELL)}`;
      const turn = new Matrix4().compose(new Vector3(...p.at), new Quaternion().setFromAxisAngle(up, (p.turn * Math.PI) / 180), new Vector3(1, 1, 1).multiplyScalar(p.size ?? 1));
      const list = cells.get(key);
      if (list) list.push({ file: p.file, turn });
      else cells.set(key, [{ file: p.file, turn }]);
    }
    for (const list of cells.values()) this.scatter.add(list);
    for (const house of houses) frontsOf(house).forEach(([x, z, turn, long], side) => {
      if (house.sides[side] === 'joined') return;
      const a = (turn * Math.PI) / 180;
      this.strips.push({ shape: () => streetFront(house, side), reach: NEAR, ball: new Sphere(new Vector3(x + (Math.cos(a) * long) / 2, 2.5, z - (Math.sin(a) * long) / 2), long / 2 + 3), now: null });
    });
    for (const o of mile().open) {
      if (o.kind === 'parking') continue;
      const place = placeOf(o);
      // A few pieces at a time, so that no frame has to wait for a whole market.
      for (let i = 0; i < place.pieces.length; i += 5) {
        const some = place.pieces.slice(i, i + 5), around = new Box3();
        for (const p of some) {
          const wide = Math.hypot(p.w, p.d) / 2 + 2;
          around.expandByPoint(new Vector3(p.x - wide, 0, p.z - wide)).expandByPoint(new Vector3(p.x + wide * (p.kind === 'string' ? 2 : 1), p.h * 1.3 + 3, p.z + wide * (p.kind === 'string' ? 2 : 1)));
        }
        this.strips.push({ shape: () => placeShape(place, some), reach: FAR, ball: around.getBoundingSphere(new Sphere()), now: null });
      }
      for (const p of place.pieces) if (p.kind === 'wheel') this.turning.push(this.turn(p));
    }
    this.group.add(this.scatter.group, this.lawn.mesh, bulbs(lamps));
  }

  /** A big wheel and its cabins, which stay upright. */
  private turn(p: Piece): (seconds: number) => void {
    const { rim, cabin, r, many } = wheel(p);
    const around = shapeMesh(rim, this.paint), first = shapeMesh(cabin, this.paint), hub = new Group();
    const cabins = Array.from({ length: many }, () => new Mesh(first.geometry, this.paint));
    hub.position.set(p.x, p.h * 0.5, p.z);
    hub.rotation.y = (p.turn * Math.PI) / 180;
    hub.add(around, ...cabins);
    this.group.add(hub);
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

  /** Call it once a frame. Builds the nearest fronts, a few at a time, or all of them at once after a jump. */
  update(eye: Vector3, seen: Frustum, wet: number, level: number, seconds: number): void {
    for (const turn of this.turning) turn(seconds);
    this.tend(eye, level);
    this.lawn.update(eye, level);
    this.scatter.update(eye, seen, wet, [0.006, 0.0025, 0.0012][level], SMALL[level]);
  }

  private tend(eye: Vector3, level: number): void {
    const moved = this.last.distanceToSquared(eye), jumped = moved > 3600;
    if (moved > 16 || level !== this.level) {
      this.level = level;
      this.last.copy(eye);
      const away = ({ ball }: Strip): number => ball.center.distanceTo(eye) - ball.radius;
      for (const s of this.strips) if (s.now && away(s) > s.reach[level] + 30) this.drop(s);
      this.wanted = this.strips.filter((s) => !s.now && away(s) < s.reach[level] + 10).toSorted((a, b) => away(b) - away(a));
    }
    const until = performance.now() + (jumped ? 1e5 : SPARE);
    while (this.wanted.length && performance.now() < until) this.build(this.wanted.pop()!);
  }

  private build(s: Strip): void {
    const shape = s.shape();
    const mesh = shapeMesh(shape, this.paint);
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

/** What burns in every street lamp. It is never smaller than a pixel or so, so that whole streets show as strings of light from far away. */
function bulbs(lamps: ReturnType<typeof mile>['lamps']): Mesh {
  const unit = new BoxGeometry(1, 1, 1);
  const g = new InstancedBufferGeometry();
  g.setAttribute('position', unit.getAttribute('position'));
  g.setIndex(unit.index);
  const [at, tint] = [new Float32Array(lamps.length * 4), new Float32Array(lamps.length * 3)];
  lamps.forEach(({ x, z, turn, color }, i) => {
    at.set([x, 0, z, (turn * Math.PI) / 180], i * 4);
    new Color(color).toArray(tint, i * 3);
  });
  g.setAttribute('at', new InstancedBufferAttribute(at, 4));
  g.setAttribute('tint', new InstancedBufferAttribute(tint, 3));
  g.instanceCount = lamps.length;
  const mesh = new Mesh(g as InstancedBufferGeometry & { attributes: { position: BufferAttribute } }, new ShaderMaterial({
    uniformsGroups: [sharedBlock], uniforms: shared,
    vertexShader: /* glsl */ `
      attribute vec4 at;
      attribute vec3 tint;
      varying vec3 vPlace;
      flat varying vec3 vGlow;
      void main() {
        float s = sin(at.w), c = cos(at.w);
        vec3 mid = at.xyz + vec3(1.99 * s, 6.893, 1.99 * c);
        float far = distance(cameraPosition, mid);
        // Grows with the distance, and pales as much as it grew.
        float grown = max(1.0, far * 0.0008 / 0.1);
        vec3 p = position * vec3(0.2, 0.008, 0.42) * vec3(grown, max(1.0, far * 0.0008 / 0.008), max(1.0, grown * 0.5));
        vPlace = mid + vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c);
        vGlow = tint * mix(24.0, 2.6, smoothstep(40.0, 260.0, far));
        gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vPlace;
      flat varying vec3 vGlow;
      ${LIGHT_PARS}
      void main() { gl_FragColor = vec4(hazed(vGlow, distance(cameraPosition, vPlace)), 1.0); }`,
  }));
  mesh.frustumCulled = false;
  return mesh;
}
