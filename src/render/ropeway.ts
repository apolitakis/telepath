import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, Matrix4, Mesh, ShaderMaterial, Sphere, Vector3, type Frustum } from 'three';
import { CABIN, cabAt, CABINS, FAST, floorAt, GAUGE, HANG, homeOf, LONG, MASTS, STATIONS, WAY, WEST, ZONE, type Home } from '../content/ropeway.ts';
import { placeLight } from './dress/places.ts';
import { cabinGlows, cabinLight, cabinShape, gateShape, homeThing, mastShape, PANES, stationGlows, stationShape, wheelShape } from './dress/ropeway.ts';
import type { Shape } from './dress/shape.ts';
import { shapeMesh } from './dressing.ts';
import { LIGHT_PARS, shared, sharedBlock } from './light.ts';
import { mileUniforms } from './mile-light.ts';
import { paneOf } from './pane.ts';
import { Scatter, type Heap } from './things.ts';

/** How far off one sees masts and stations, a cabin, and what hangs in it or lies on a platform, by the setting for small things. */
const MAST = [600, 1000, 1700], CAB = [260, 480, 900], CLOSE = [70, 120, 220];

/** What stands still, for the streets to bring as you come near. */
export const ropewayStrips = (): { shape: () => Shape; lamps?: (s: Shape) => Float32Array; reach: readonly number[]; at: readonly [number, number, number]; r: number }[] => [
  ...MASTS.map(({ s, foot, floor }, k) => ({ shape: () => mastShape(k), reach: MAST, at: [WEST.x + WAY[0] * s, (foot + floor) / 2, WEST.z + WAY[1] * s] as const, r: (floor + 8 - foot) / 2 })),
  ...STATIONS.flatMap(({ at }, k) => [false, true].map((near) => ({ shape: () => stationShape(k, near), lamps: (s: Shape) => placeLight(stationGlows(k), s), reach: near ? CLOSE : MAST, at: [at.x, at.floor + 2, at.z] as const, r: 16 }))),
];

const m = new Matrix4(), up = new Vector3(0, 1, 0), spot = new Vector3(), ball = new Sphere();
interface Own { body: Mesh; gate: Mesh; heap: Heap | null; base: Matrix4; home: Home }
/** The cabins of the ropeway on their way, the cable they hang from, the wheels at its ends, and their light. */
export class Ropeway {
  readonly group = new Group();
  private readonly scatter = new Scatter();
  private readonly cabins: Own[];
  private readonly wheels: Mesh[];
  private readonly glass: InstancedMesh;
  private readonly at: InstancedBufferAttribute;

  constructor(paint: ShaderMaterial) {
    const gate = shapeMesh(gateShape(), paint).geometry;
    this.cabins = Array.from({ length: CABINS }, (_, i) => {
      const home = homeOf(i), shape = cabinShape(home, [0, 0, 1, 0, 2, 0, 3, 0, 4][i % 9], i + 1), body = shapeMesh(shape, paint, placeLight(cabinGlows(home), shape).map((v) => v * 0.7)), own = new Mesh(gate, paint), t = homeThing(home);
      body.frustumCulled = own.frustumCulled = false;
      this.group.add(body, own);
      const base = t ? new Matrix4().makeRotationAxis(up, (t.turn * Math.PI) / 180).setPosition(...t.at) : new Matrix4();
      return { body, gate: own, home, base, heap: t ? this.scatter.add([{ file: t.file, turn: new Matrix4() }]) : null };
    });
    const wheel = shapeMesh(wheelShape(), paint).geometry;
    this.wheels = STATIONS.map(({ at }) => { const w = new Mesh(wheel, paint); w.position.set(at.x, at.floor + HANG + 1.05, at.z); this.group.add(w); return w; });
    this.glass = new InstancedMesh(panes(), paneOf(), CABINS);
    this.glass.instanceMatrix.setUsage(DynamicDrawUsage);
    this.glass.frustumCulled = false;
    this.glass.renderOrder = 20;

    // One light in each cabin, and one on each mast.
    const g = new InstancedBufferGeometry(), many = CABINS + MASTS.length, tint = new Color();
    g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    this.at = new InstancedBufferAttribute(new Float32Array(many * 4), 4).setUsage(DynamicDrawUsage);
    g.setAttribute('at', this.at);
    g.setAttribute('glow', new InstancedBufferAttribute(new Float32Array(Array.from({ length: many }, (_, i) => tint.set(i < CABINS ? cabinLight(homeOf(i)) : 0xff2010).multiplyScalar(i < CABINS ? 0.8 : 3).toArray()).flat()), 3));
    MASTS.forEach(({ s, floor }, i) => this.at.setXYZW(CABINS + i, WEST.x + WAY[0] * s, floor + HANG + 1.75, WEST.z + WAY[1] * s, 0.6));
    g.instanceCount = many;
    const lights = new Mesh(g, shine), lines = new Mesh(cables(), cablePaint);
    lights.frustumCulled = lines.frustumCulled = false;
    lights.renderOrder = 22;
    this.group.add(this.scatter.group, this.glass, lights, lines);
  }

  /** `time` is the city's own, and the rest as for `Scatter`. */
  update(time: number, eye: Vector3, seen: Frustum | null, wet: number, least: number, level: number): void {
    let panes = 0;
    const near = [1e9, 1e9], { cabins, cabinGlow } = mileUniforms;
    this.cabins.forEach(({ body, gate, heap, base, home }, i) => {
      const c = cabAt(i, time), far = spot.set(c.x, c.y + 1.5, c.z).distanceTo(eye), shown = far < CAB[level] && (!seen || seen.intersectsSphere(ball.set(spot, 3.9))), free = Math.min(1, Math.max(0, (Math.min(c.s, LONG - c.s) - ZONE - 1) / 5));
      this.at.setXYZW(i, c.x, c.y + 1.7, c.z, 2.3);
      body.visible = shown;
      // The two nearest light whoever is in them.
      const k = far < near[0] ? 0 : far < near[1] ? 1 : 2;
      if (k === 0) { near[1] = near[0]; cabins.value[1].copy(cabins.value[0]); cabinGlow.value[1].copy(cabinGlow.value[0]); }
      if (k < 2) { near[k] = far; cabins.value[k].set(c.x, c.y, c.z, Math.atan2(-c.dz, c.dx)); cabinGlow.value[k].set(cabinLight(home)); }
      gate.visible = shown && far < CLOSE[level];
      if (!shown && !heap) return;
      // On its cable it swings a little. In a station, its rollers hold it.
      const swing = free * 0.012 * Math.sin(time * 0.9 + i * 2.1);
      body.rotation.set(0, Math.atan2(-c.dz, c.dx), 0);
      body.rotateX(swing);
      body.position.set(0, -HANG, 0).applyEuler(body.rotation).add(spot.set(c.x, c.y + HANG, c.z));
      body.updateMatrix();
      if (heap) {
        // Also out of sight, or it would stay behind.
        const thing = heap.spots[0], mid = this.scatter.ballOf(thing.file);
        thing.turn.copy(body.matrix).multiply(base);
        thing.ball.center.copy(mid.center).applyMatrix4(thing.turn);
        thing.ball.radius = mid.radius;
        [heap.x, heap.z, heap.r] = [c.x, c.z, 2];
      }
      if (!shown) return;
      const open = 1 - free;
      gate.matrixAutoUpdate = false;
      gate.matrix.copy(body.matrix).multiply(m.makeTranslation(open * open * (3 - 2 * open) * (CABIN.door * 2 - 0.16), 0, -CABIN.wide - 0.045));
      gate.matrixWorldNeedsUpdate = true;
      if (shown && far < CLOSE[level] * 1.5) this.glass.setMatrixAt(panes++, body.matrix);
    });
    this.glass.count = panes;
    this.glass.visible = panes > 0;
    this.glass.instanceMatrix.needsUpdate = true;
    this.at.needsUpdate = true;
    this.wheels.forEach((w, k) => { w.visible = Math.hypot(w.position.x - eye.x, w.position.y - eye.y, w.position.z - eye.z) < CLOSE[level] * 2; w.rotation.y = ((time * FAST) / GAUGE) % (Math.PI * 2) + k; });
    this.scatter.update(eye, seen, wet, least, CLOSE[level]);
  }
}

function panes(): BufferGeometry {
  const at: number[] = [], out: number[] = [], uv: number[] = [];
  for (const [a, b, c, d] of PANES) {
    const [x, z] = [b[2] - a[2], a[0] - b[0]], l = Math.hypot(x, z) * (x * a[0] + z * a[2] < 0 ? -1 : 1);
    for (const [p, u, v] of [[a, 0, 0], [b, 1, 0], [c, 1, 1], [a, 0, 0], [c, 1, 1], [d, 0, 1]] as const) { at.push(...p); uv.push(u, v); out.push(x / l, 0, z / l); }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(out), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  return g;
}

/** Both cables as bands that always show you their broad side. Each goes up to the large wheel at its ends. */
function cables(): BufferGeometry {
  const at: number[] = [], way: number[] = [], index: number[] = [], n = 260;
  for (const side of [-1, 1]) {
    const line = Array.from({ length: n + 1 }, (_, i): [number, number, number] => {
      const s = (i / n) * LONG, end = Math.max(0, 1 - Math.min(s, LONG - s) / 11);
      return [WEST.x + WAY[0] * s - WAY[1] * side * GAUGE, floorAt(s) + 0.2 + HANG + 0.02 + end * 0.85, WEST.z + WAY[1] * s + WAY[0] * side * GAUGE];
    });
    line.forEach((p, i) => {
      const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(n, i + 1)]], first = at.length / 3;
      for (const k of [-1, 1]) { at.push(...p); way.push(b[0] - a[0], b[1] - a[1], b[2] - a[2], k); }
      if (i < n) index.push(first, first + 1, first + 3, first, first + 3, first + 2);
    });
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  g.setAttribute('way', new BufferAttribute(new Float32Array(way), 4));
  g.setIndex(index);
  return g;
}
const cablePaint = new ShaderMaterial({
  uniformsGroups: [sharedBlock], uniforms: shared, side: DoubleSide, transparent: true, depthWrite: false,
  vertexShader: /* glsl */ `
    attribute vec4 way;
    varying vec3 vPlace;
    varying float vOn, vThin;
    void main() {
      vec3 to = cameraPosition - position;
      float far = length(to), half_ = max(0.024, far * 0.0007);
      vThin = 0.024 / half_;
      vOn = way.w;
      vPlace = position + normalize(cross(way.xyz, to)) * way.w * half_;
      gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (vPlace - cameraPosition), 1.0);
    }`,
  fragmentShader: /* glsl */ `
    varying vec3 vPlace;
    varying float vOn, vThin;
    ${LIGHT_PARS}
    void main() {
      vec3 c = vec3(0.10, 0.105, 0.11) * air(vPlace, vec3(0.0, 1.0, 0.0)) * (1.2 - abs(vOn)) + 0.003;
      gl_FragColor = vec4(hazed(c, distance(cameraPosition, vPlace)), min(1.0, 0.15 + vThin));
    }`,
});

const shine = new ShaderMaterial({
  uniformsGroups: [sharedBlock], uniforms: shared, transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending,
  vertexShader: /* glsl */ `
    attribute vec4 at;
    attribute vec3 glow;
    varying vec2 vOn;
    varying vec3 vPlace;
    flat varying vec3 vGlow;
    void main() {
      vec3 look = cameraPosition - at.xyz;
      float far = length(look), grown = max(1.0, far * 0.0024 / at.w);
      look /= far;
      // Up close one sees the cabin itself.
      vGlow = glow * (at.w > 1.0 ? smoothstep(25.0, 110.0, far) : 1.0) / pow(grown, 1.2);
      vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
      vPlace = at.xyz + look * (at.w > 1.0 ? 1.7 : 0.2) + (right * position.x + up * position.y) * at.w * grown;
      vOn = position.xy;
      gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (vPlace - cameraPosition), 1.0);
    }`,
  fragmentShader: /* glsl */ `
    varying vec2 vOn;
    varying vec3 vPlace;
    flat varying vec3 vGlow;
    ${LIGHT_PARS}
    void main() {
      float r = length(vOn);
      gl_FragColor = vec4(vGlow * (1.3 * exp(-r * r * 22.0) + 0.22 * exp(-r * 5.0)) * smoothstep(1.0, 0.6, r) * exp(-distance(cameraPosition, vPlace) * thick), 1.0);
    }`,
});
