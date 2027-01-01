import { BoxGeometry, BufferAttribute, Color, Group, InstancedBufferAttribute, InstancedBufferGeometry, Matrix4, Mesh, Quaternion, ShaderMaterial, Sphere, Vector3, type Frustum } from 'three';
import type { Area } from '../content/area.ts';
import { frontsOf, mile, type House } from '../content/mile/index.ts';
import { streetFront } from './dress/mile.ts';
import { milePaint, shapeMesh } from './dressing.ts';
import { Lawn } from './lawn.ts';
import { LIGHT_PARS, shared, sharedBlock } from './light.ts';
import { Scatter, type Heap } from './things.ts';

/** How far off shops, doors and bills are real, by the setting for small things. Past it, the houses' own glass fronts do. */
const NEAR = [50, 110, 200];
/** How far off one sees cars, trees and hydrants. */
const SMALL = [200, 480, 900];
/** Milliseconds a frame may spend on new fronts. */
const SPARE = 4;
/** Heaps of things cover this many meters. */
const CELL = 50;

interface Strip { house: House; side: number; ball: Sphere; now: { mesh: Mesh; heap: Heap | null } | null }

/** What stands in the streets of the square mile: lamps, cars, trees and small things from their files, and the shops, which are built as you come near. */
export class MileStreets {
  readonly group = new Group();
  private readonly scatter = new Scatter();
  private readonly lawn = new Lawn(mile().ground);
  private readonly strips: Strip[] = [];
  private readonly paint: ShaderMaterial;
  private readonly last = new Vector3(1e9, 0, 0);
  private wanted: Strip[] = [];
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
      this.strips.push({ house, side, ball: new Sphere(new Vector3(x + (Math.cos(a) * long) / 2, 2.5, z - (Math.sin(a) * long) / 2), long / 2 + 3), now: null });
    });
    this.group.add(this.scatter.group, this.lawn.mesh, bulbs(lamps));
  }

  /** Call it once a frame. Builds the nearest fronts, a few at a time, or all of them at once after a jump. */
  update(eye: Vector3, seen: Frustum, wet: number, level: number): void {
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
      for (const s of this.strips) if (s.now && away(s) > NEAR[level] + 30) this.drop(s);
      this.wanted = this.strips.filter((s) => !s.now && away(s) < NEAR[level] + 10).toSorted((a, b) => away(b) - away(a));
    }
    const until = performance.now() + (jumped ? 1e5 : SPARE);
    while (this.wanted.length && performance.now() < until) this.build(this.wanted.pop()!);
  }

  private build(s: Strip): void {
    const shape = streetFront(s.house, s.side);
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
