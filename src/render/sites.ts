import { AdditiveBlending, BufferAttribute, BufferGeometry, DoubleSide, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedBufferGeometry, Matrix4, Mesh, ShaderMaterial, Sphere, Vector3, type Frustum } from 'three';
import { hookAt, sites, weldOn } from '../content/cranes.ts';
import { FLOOR, type Site } from '../content/mile/sites.ts';
import { craneArm, craneCat, craneLoad, moonOf, ROPES, siteFence, siteFloors, siteFrame, siteLight, siteScaffold, siteYard } from './dress/sites.ts';
import type { Shape } from './dress/shape.ts';
import { shapeMesh } from './dressing.ts';
import { LIGHT_PARS, shared, sharedBlock } from './light.ts';
import { Scatter, type Heap } from './things.ts';

/** How far off one sees a frame and its crane, by the setting for small things, and how far off what lies on its floors. */
const FRAME = [500, 900, 1600], FLOORS = [90, 160, 300];
/** From one floor to another in steps, as pairs. */
const pieces = (from: number, to: number, step: number): [from: number, to: number][] => Array.from({ length: Math.ceil((to - from) / step) }, (_, i) => [from + i * step, Math.min(to, from + (i + 1) * step)]);

/** A shape of a site that comes when you are near: how far, and light of its own. */
export interface SiteStrip { shape: () => Shape; lamps: (s: Shape) => Float32Array; reach: readonly number[]; at: readonly [number, number, number]; r: number }
export const siteStrips = (): SiteStrip[] => sites().flatMap((s) => {
  const wide = Math.hypot(s.w, s.d) + 2, strip = (shape: () => Shape, reach: readonly number[], y0: number, y1: number): SiteStrip => ({ shape, lamps: (o) => siteLight(s, o), reach, at: [s.x, (y0 + y1) / 2, s.z], r: Math.hypot(wide, (y1 - y0) / 2) });
  return [
    ...pieces(0, s.floors, 5).map(([a, b]) => strip(() => siteFrame(s, a, b), FRAME, a * FLOOR, b === s.floors ? s.crane.y : b * FLOOR)),
    strip(() => siteFence(s), [130, 240, 420], 0, 4), strip(() => siteYard(s), [130, 240, 420], 0, 6), strip(() => siteScaffold(s), [110, 200, 400], 0, s.wrap + 1),
    // The youngest floors stand full of props, so each comes alone.
    ...[...pieces(0, s.floors - 3, 3), ...pieces(s.floors - 3, s.floors + 1, 1)].map(([a, b]) => strip(() => siteFloors(s, a, b), FLOORS, a * FLOOR, b * FLOOR + 2)),
  ];
});

const FAR = new Vector3();
/** The cranes, their loads, and the light of the sites: red lamps, the moon over the yard, and somebody who welds. */
export class Sites {
  readonly group = new Group();
  private readonly scatter = new Scatter();
  private readonly cranes: { s: Site; arm: Mesh; cat: Mesh; load: Mesh; ropes: Mesh; heap: Heap; base: Matrix4; ball: Sphere }[] = [];
  private readonly seconds = { value: 0 };
  private readonly at: InstancedBufferAttribute;

  constructor(paint: ShaderMaterial) {
    const cat = shapeMesh(craneCat(), paint), ropes = ropeShape();
    for (const s of sites()) {
      const arm = shapeMesh(craneArm(s), paint), shape = craneLoad(s), load = shapeMesh(shape, paint), own = new Mesh(cat.geometry, paint), lines = new Mesh(ropes, ropePaint);
      const [cargo] = shape.things, base = new Matrix4().fromArray([...cargo.at, 0, 0, 0, 1]).transpose();
      for (const m of [arm, load, own, lines]) m.frustumCulled = false;
      this.group.add(arm, load, own, lines);
      this.cranes.push({ s, arm, load, cat: own, ropes: lines, base, heap: this.scatter.add([{ file: cargo.file, turn: new Matrix4() }]), ball: new Sphere(new Vector3(s.crane.x, s.crane.y / 2, s.crane.z), s.crane.y / 2 + s.crane.long) });
    }
    const all = sites(), g = new InstancedBufferGeometry(), place: number[] = [];
    // Three red lamps on the arm, the moon, the arc with its glow, then the sparks.
    for (let k = 0; k < 6 + SPARKS; k++) for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) place.push(x, y, k);
    g.setAttribute('position', new BufferAttribute(new Float32Array(place), 3));
    this.at = new InstancedBufferAttribute(new Float32Array(all.length * 4), 4).setUsage(DynamicDrawUsage);
    g.setAttribute('at', this.at);
    g.setAttribute('arm', new InstancedBufferAttribute(new Float32Array(all.flatMap(({ crane: c }) => [c.long, c.seed % 97])), 2));
    g.setAttribute('moon', new InstancedBufferAttribute(new Float32Array(all.flatMap((s) => into(s, ...moonOf(s)))), 3));
    g.setAttribute('weld', new InstancedBufferAttribute(new Float32Array(all.flatMap((s) => { const [x, z] = weldOn(s); return into(s, x + s.side * 0.33, s.top + 1.08, z); })), 3));
    g.setAttribute('edge', new InstancedBufferAttribute(new Float32Array(all.flatMap((s) => { const a = (s.turn * Math.PI) / 180; return [Math.sin(a), Math.cos(a), s.top]; })), 3));
    g.instanceCount = all.length;
    const lights = new Mesh(g, shine(this.seconds));
    lights.frustumCulled = false;
    lights.renderOrder = 22;
    this.group.add(this.scatter.group, lights);
  }

  update(time: number, eye: Vector3, seen: Frustum | null, wet: number, least: number, level: number): void {
    this.seconds.value = time % 3600;
    this.cranes.forEach(({ s, arm, cat, load, ropes, heap, base, ball }, i) => {
      const c = s.crane, h = hookAt(c, time), far = FAR.set(c.x, Math.min(eye.y, c.y), c.z).distanceTo(eye);
      const shown = far < FRAME[level] && (!seen || seen.intersectsSphere(ball)), near = shown && far < FRAME[level] * 0.5;
      arm.visible = shown;
      cat.visible = load.visible = ropes.visible = near;
      arm.position.set(c.x, c.y, c.z);
      arm.rotation.y = -h.angle;
      cat.position.set(c.x + Math.cos(h.angle) * h.far, c.y, c.z + Math.sin(h.angle) * h.far);
      cat.rotation.y = -h.angle;
      load.position.set(h.x, h.y, h.z);
      // Ropes lean to where the load swings.
      const [dx, dy, dz] = [h.x - cat.position.x, h.y + ROPES - c.y + 0.2, h.z - cat.position.z];
      ropes.matrixAutoUpdate = false;
      ropes.matrix.set(1, -dx, 0, cat.position.x, 0, -dy, 0, c.y - 0.2, 0, -dz, 1, cat.position.z, 0, 0, 0, 1);
      ropes.matrixWorldNeedsUpdate = true;
      const spot = heap.spots[0], mid = this.scatter.ballOf(spot.file);
      spot.turn.makeTranslation(h.x, h.y, h.z).multiply(base);
      spot.ball.center.copy(mid.center).applyMatrix4(spot.turn);
      spot.ball.radius = mid.radius;
      [heap.x, heap.z, heap.r] = [h.x, h.z, 4];
      this.at.setXYZW(i, c.x, c.y, c.z, h.angle);
    });
    this.at.needsUpdate = true;
    this.scatter.update(eye, seen, wet, least, FRAME[level] * 0.5);
  }
}
const into = (s: Site, x: number, y: number, z: number): [number, number, number] => { const a = (s.turn * Math.PI) / 180; return [s.x + x * Math.cos(a) + z * Math.sin(a), y, s.z - x * Math.sin(a) + z * Math.cos(a)]; };

/** Four ropes as crossed bands, one meter long downward. The matrix stretches them. */
function ropeShape(): BufferGeometry {
  const at: number[] = [];
  for (const x of [-0.16, 0.16]) for (const z of [-0.1, 0.1]) for (const [a, b] of [[0.012, 0], [0, 0.012]]) for (const [k, y] of [[-1, 0], [1, 0], [1, -1], [-1, 0], [1, -1], [-1, -1]]) at.push(x + k * a, y, z + k * b);
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  return g;
}
const ropePaint = new ShaderMaterial({
  uniformsGroups: [sharedBlock], uniforms: shared, side: DoubleSide,
  vertexShader: /* glsl */ `varying vec3 vPlace; void main() { vPlace = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (vPlace - cameraPosition), 1.0); }`,
  fragmentShader: /* glsl */ `varying vec3 vPlace; ${LIGHT_PARS} void main() { gl_FragColor = vec4(hazed(vec3(0.04) * air(vPlace, vec3(0.0, 1.0, 0.0)) + 0.002, distance(cameraPosition, vPlace)), 1.0); }`,
});

const SPARKS = 150;
const shine = (seconds: { value: number }): ShaderMaterial => new ShaderMaterial({
  uniformsGroups: [sharedBlock], uniforms: { ...shared, seconds }, transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending,
  vertexShader: /* glsl */ `
    attribute vec4 at;
    attribute vec2 arm;
    attribute vec3 moon, weld, edge;
    uniform float seconds;
    varying vec2 vOn;
    varying vec3 vPlace;
    flat varying vec4 vGlow;
    float own(float n) { return fract(sin(n * 91.345 + arm.y * 7.31) * 47453.5453); }
    // When the arc burns, as arcAt in src/content/cranes.ts has it.
    float burns(float t) { return step(0.0, sin(t * 0.9 + arm.y) + 0.6 * sin(t * 2.3 + arm.y * 2.0) + 0.25); }
    void main() {
      int k = int(position.z + 0.5);
      vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
      vec2 way = vec2(cos(at.w), sin(at.w));
      vOn = position.xy;
      vGlow = vec4(0.0, 0.0, 0.0, 1.0);
      vec3 mid = at.xyz;
      if (k < 6) {
        float wide;
        vec3 color;
        if (k < 3) {
          float along = k == 0 ? arm.x : k == 1 ? 0.0 : -9.4;
          mid += vec3(way.x * along, k == 1 ? 7.7 : 1.5, way.y * along);
          color = vec3(1.0, 0.09, 0.03) * 5.0 * smoothstep(0.55, 0.85, sin(seconds * 1.9 + arm.y));
          wide = 0.45;
        } else if (k == 3) {
          mid = moon;
          color = vec3(1.0, 0.90, 0.72) * 0.55;
          wide = 5.0;
        } else {
          mid = weld;
          float flick = 0.55 + 0.45 * own(floor(seconds * 24.0));
          color = k == 4 ? vec3(0.62, 0.78, 1.0) * 9.0 : vec3(0.30, 0.45, 1.0) * 0.8 * smoothstep(3.0, 30.0, distance(cameraPosition, mid));
          color *= burns(seconds) * flick;
          wide = k == 4 ? 0.5 : 7.0;
        }
        vec3 look = cameraPosition - mid;
        float far = length(look), grown = max(1.0, far * 0.0024 / wide);
        vGlow.rgb = color / pow(grown, 1.2);
        vPlace = mid + look / far * 0.35 + (right * position.x + up * position.y) * wide * grown;
      } else {
        // A spark is thrown off, falls past the edge, and is gone before it reaches the ground. Each has its turn.
        float n = float(k), life = 1.1 + 1.9 * own(n), turn = (seconds + own(n + 0.3) * life) / life, age = fract(turn) * life, born = seconds - age, draw = floor(turn) * 0.37 + n;
        float a = own(draw) * 6.2831853, hard = 0.6 + 3.2 * own(draw + 0.1) * own(draw + 0.2);
        vec3 v = vec3(cos(a) * hard * 0.6 + edge.x * 2.3, 0.4 + 2.4 * own(draw + 0.4), sin(a) * hard * 0.6 + edge.y * 2.3), g = vec3(0.0, -7.6, 0.0);
        vec3 p = weld + v * age + 0.5 * g * age * age, now = v + g * age;
        // Those that land on the floor stay on it.
        float past = dot(p.xz - weld.xz, edge.xy);
        if (past < 0.62 && p.y < edge.z + 0.03) { p.y = edge.z + 0.03; now.y = 0.0; }
        float far = distance(cameraPosition, p), left = 1.0 - age / life;
        vec3 along = now * max(0.024, far * 0.0004), side = normalize(cross(along + vec3(1e-4), cameraPosition - p)) * max(0.008, far * 0.0011);
        vPlace = p + along * position.y + side * position.x;
        vGlow.rgb = mix(vec3(1.0, 0.25, 0.04), vec3(1.0, 0.72, 0.36), left) * 7.0 * left * burns(born) / max(1.0, far * 0.0011 / 0.05);
        vGlow.a = 0.0;
      }
      gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (vPlace - cameraPosition), 1.0);
      if (dot(vGlow.rgb, vec3(1.0)) < 1e-4) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    varying vec2 vOn;
    varying vec3 vPlace;
    flat varying vec4 vGlow;
    ${LIGHT_PARS}
    void main() {
      float r = length(vOn), lamp = (1.5 * exp(-r * r * 26.0) + 0.28 * exp(-r * 5.0)) * smoothstep(1.0, 0.6, r), streak = (1.0 - vOn.x * vOn.x) * smoothstep(1.0, 0.2, abs(vOn.y));
      gl_FragColor = vec4(vGlow.rgb * mix(streak, lamp, vGlow.a) * exp(-distance(cameraPosition, vPlace) * thick), 1.0);
    }`,
});
