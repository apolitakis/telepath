import { AddEquation, CircleGeometry, Color, ConeGeometry, CustomBlending, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedMesh, Mesh, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, Quaternion, ShaderMaterial, Vector3, type PerspectiveCamera } from 'three';
import { thing } from './things.ts';
import { wardrobe } from './wardrobe.ts';
import { everywhere, shared } from './light.ts';
import { flat } from './block.ts';
import type { Casts } from './casts.ts';
import { GRAIN } from './grain.ts';
import { Ribbons } from './light-lines.ts';
import { hard, Litter, Puffs, splinterShape } from './litter.ts';
import { warps } from './lucid.ts';
import type { Crowd } from './people.ts';
import type { Manner, Sparks } from './sparks.ts';
import type { World } from '../sim/world.ts';
import { BARREL, SEAT, type Ride, type Vehicle } from '../sim/vehicles.ts';

/** How the police's vehicles look: their bodies, lamps and fans, what a cannon does to a street, and calls on their way out. The rules are in src/sim/vehicles.ts. */

const chance = (lo: number, hi: number): number => lo + Math.random() * (hi - lo);
const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
const q = new Quaternion();
const UP = new Vector3(0, 1, 0);

const RED = new Color(1, 0.05, 0.03);
const BLUE = new Color(0.08, 0.25, 1);
const WHITE = new Color(0.82, 0.91, 1);
const HOT = new Color(1, 0.52, 0.16);
/** The color of the signs, as it lies on metal. */
const EDGE = new Color(1, 0.28, 0.62);
const PUSH = new Color(0.25, 0.55, 1);
const CALL = new Color(1, 0.82, 0.1);
const SMOKE = new Color(0.10, 0.10, 0.11);
const DUST = new Color(0.42, 0.40, 0.38);
const SPRAY = new Color(0.55, 0.6, 0.68);
const DEBRIS: Manner = { life: [0.5, 1.7], size: 0.011, speed: 9, drag: 1.1, fall: 9, stray: 0.02, flicker: 0.25, hot: 1, glow: 4 };
const GRIND: Manner = { life: [0.12, 0.5], size: 0.005, speed: 6, drag: 2.2, fall: 9, stray: 0, flicker: 0.1, hot: 1, glow: 2.6 };

/** Fans, in the model's own space: to its left, up, ahead, and how wide. */
const FANS: Record<Ride, readonly (readonly [number, number, number, number])[]> = {
  patrol: [[1.505, 0.64, 1.72, 0.47], [-1.505, 0.64, 1.72, 0.47], [1.571, 0.64, -1.86, 0.55], [-1.571, 0.64, -1.86, 0.55]],
  gunship: [[2.36, 1.46, -2.06, 1], [-2.36, 1.46, -2.06, 1], [1.55, 0.88, 2.52, 0.55], [-1.55, 0.88, 2.52, 0.55]],
  tank: [],
};
/** Lamps that shine ahead. */
const HEADS: Record<Ride, readonly (readonly [number, number, number])[]> = { patrol: [[0.5, 0.57, 2.95], [-0.5, 0.57, 2.95]], gunship: [], tank: [[1.33, 0.75, 3.15], [-1.33, 0.75, 3.15]] };
const CHIN = [0, 0.02, 3.42] as const;
/** What stands on what, and where it turns. */
const PIVOT = { gun: [0, BARREL.tank.y, 0.62], door: [1.42, 1.5, SEAT.gunship[2]] } as const;
const FILES: Record<Ride, string> = { patrol: 'patrol', gunship: 'gunship', tank: 'hovertank' };
/** From here on the light shape will do. */
const FAR = 55;

interface State { x: number; y: number; z: number; yaw: number; turret: number; pitch: number }
const stateOf = (v: Vehicle): State => ({ x: v.x, y: v.y, z: v.z, yaw: v.yaw, turret: v.turret, pitch: v.pitch });
const around = (from: number, to: number, k: number): number => from + (to - from - Math.PI * 2 * Math.round((to - from) / (Math.PI * 2))) * k;

/** One vehicle as it is drawn. */
class Rig {
  readonly root = new Group();
  readonly shade = new Group();
  readonly turret = new Group();
  readonly gun = new Group();
  private readonly near: Mesh[] = [];
  private readonly far: Mesh[] = [];
  private readonly files: string[] = [];
  readonly fans: { mesh: Mesh; material: ShaderMaterial }[] = [];
  readonly kind: Ride;
  from: State;
  to: State;
  tick = -1;
  /** How it leans, and how fast that changes. */
  private readonly lean = { x: 0, z: 0, vx: 0, vz: 0 };
  private was = { x: 0, z: 0 };
  spin = 1;
  smoke = 0;
  spray = 0;

  constructor(v: Vehicle) {
    this.kind = v.kind;
    this.from = this.to = stateOf(v);
    this.dress(this.root, this.shade, FILES[v.kind]);
    this.root.add(this.turret);
    this.turret.add(this.gun);
    if (v.kind === 'tank') {
      const shade = new Group();
      this.dress(this.turret, shade, 'tankturret');
      this.dress(this.gun, shade, 'tankgun');
      this.turret.position.set(0, 0, BARREL.tank.z);
      this.gun.position.set(...PIVOT.gun);
      this.shade.add(shade);
    } else if (v.kind === 'gunship') {
      this.turret.position.set(...PIVOT.door);
      this.dress(this.gun, null, 'doorgun');
    }
    for (const [x, y, z, r] of FANS[v.kind]) {
      const material = whirl();
      const mesh = new Mesh(new CircleGeometry(r * 0.985, 40).rotateX(-Math.PI / 2), material);
      mesh.position.set(x, y, z);
      mesh.renderOrder = 24;
      this.root.add(mesh);
      this.fans.push({ mesh, material });
    }
  }

  private dress(to: Group, shade: Group | null, file: string): void {
    this.files.push(file);
    for (const [name, list] of [[file, this.near], [`${file}-far`, this.far]] as const) for (const { shape, material } of thing(name)) {
      const mesh = new Mesh(shape, material);
      to.add(mesh);
      list.push(mesh);
      if (shade && list === this.far) shade.add(new Mesh(shape, flat));
    }
  }

  place(v: Vehicle, tick: number, part: number, dt: number, eye: Vector3): void {
    if (this.tick !== tick) {
      this.from = tick - this.tick > 4 ? stateOf(v) : this.to;
      this.to = stateOf(v);
      this.tick = tick;
    }
    const { from, to, lean, root } = this;
    const mix = (x: number, y: number): number => x + (y - x) * part;
    root.position.set(mix(from.x, to.x), mix(from.y, to.y), mix(from.z, to.z));
    const yaw = around(from.yaw, to.yaw, part);
    // It tips toward where it pushes itself, and rocks when something hits it.
    const [ax, az] = [(v.vx - this.was.x) / Math.max(dt, 0.008), (v.vz - this.was.z) / Math.max(dt, 0.008)];
    this.was = { x: v.vx, z: v.vz };
    const [s, k] = [Math.sin(yaw), Math.cos(yaw)];
    const heavy = v.kind === 'tank' ? 0.0022 : 0.011;
    const most = v.kind === 'tank' ? 0.035 : 0.24;
    const hold = (x: number): number => Math.max(-most, Math.min(most, x));
    const ahead = -v.vx * s - v.vz * k;
    const side = v.vx * k - v.vz * s;
    const wreck = v.phase === 'wreck';
    const wantX = wreck ? (v.id % 2 ? 0.05 : -0.04) : hold((-ax * s - az * k) * heavy * 0.6 + ahead * heavy * 0.9);
    const wantZ = wreck ? (v.id % 3 ? 0.07 : -0.06) : hold((ax * k - az * s) * heavy * 0.6 + side * heavy * 0.9);
    if (v.knock > 0.05) {
      lean.vx -= v.knock * dt * (v.kind === 'tank' ? 6 : 9);
      lean.vz += v.knock * dt * 5 * (v.id % 2 ? 1 : -1);
    }
    for (let left = dt; left > 0; left -= 1 / 90) {
      const h = Math.min(left, 1 / 90);
      lean.vx += ((wantX - lean.x) * 26 - lean.vx * 6) * h;
      lean.vz += ((wantZ - lean.z) * 26 - lean.vz * 6) * h;
      lean.x += lean.vx * h;
      lean.z += lean.vz * h;
    }
    // Models look along +z, and the rules along -z.
    root.rotation.set(lean.x, yaw + Math.PI, lean.z, 'YXZ');
    const turret = around(from.turret, to.turret, part);
    this.turret.rotation.y = turret - yaw;
    this.gun.rotation.x = -mix(from.pitch, to.pitch);
    this.gun.position.z = (v.kind === 'tank' ? PIVOT.gun[2] : 0) - (v.kind === 'tank' ? v.knock * 0.35 : 0);
    const light = eye.distanceTo(root.position) > FAR;
    for (const mesh of this.near) mesh.visible = !light || this.far.length === 0;
    if (!light) for (const file of this.files) wardrobe.ask(file, eye.distanceTo(root.position) - 3);
    for (const mesh of this.far) mesh.visible = light;
    root.updateMatrixWorld(true);
    this.shade.position.copy(root.position);
    this.shade.quaternion.copy(root.quaternion);
    if (this.shade.children.length > this.far.length) this.shade.children.at(-1)!.rotation.y = this.turret.rotation.y;
  }

  at(x: number, y: number, z: number, out = new Vector3()): Vector3 {
    return this.root.localToWorld(out.set(x, y, z));
  }
}

/** Blades too fast to see: a dark disc with streaks that turn. */
function whirl(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { turn: { value: 0 }, fast: { value: 1 } }, transparent: true, depthWrite: false, side: 2, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 vAt; void main() { vAt = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform float turn, fast;
      varying vec2 vAt;
      void main() {
        float r = length(vAt), t = atan(vAt.y, vAt.x);
        // Seven blades, each smeared over as much of the circle as it crosses in a moment.
        float one = fract((t + turn) / 6.2831853 * 7.0);
        float blade = mix(smoothstep(0.0, 0.05, one) * smoothstep(0.34, 0.28, one), 0.36 + 0.22 * sin(one * 6.2831853), fast);
        float slow = 0.5 + 0.5 * sin((t - turn * 0.13) * 3.0);
        float a = blade * (0.72 - 0.25 * slow * fast) * smoothstep(0.20, 0.25, r) * smoothstep(1.0, 0.97, r);
        vec3 c = vec3(0.016, 0.018, 0.021) * (1.0 + 1.5 * slow) + vec3(0.05, 0.06, 0.075) * smoothstep(0.90, 0.97, r);
        gl_FragColor = vec4(c * a, a);
      }`,
  });
}

/** A beam in hazy air: brightest at its edge-on middle, and gone toward its end. */
function beam(): Mesh<ConeGeometry, ShaderMaterial> {
  const g = new ConeGeometry(1, 1, 40, 1, true).translate(0, -0.5, 0);
  const mesh = new Mesh(g, new ShaderMaterial({
    uniforms: { ...shared, color: { value: WHITE }, much: { value: 1 } }, transparent: true, depthWrite: false, side: 2, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor,
    vertexShader: /* glsl */ `
      varying vec3 vPlace, vSide;
      varying float vAlong;
      void main() {
        vAlong = -position.y;
        vPlace = (modelMatrix * vec4(position, 1.0)).xyz;
        vec3 axis = (modelMatrix * vec4(0.0, position.y, 0.0, 1.0)).xyz;
        vSide = vPlace - axis;
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (vPlace - cameraPosition), 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 color;
      uniform float much, time;
      varying vec3 vPlace, vSide;
      varying float vAlong;
      ${GRAIN}
      void main() {
        vec3 look = normalize(cameraPosition - vPlace);
        float face = abs(dot(normalize(vSide + 1e-5), look));
        float haze = 0.55 + 0.75 * cloudy(vPlace.xz * 0.35 + vec2(vPlace.y * 0.5 - time * 0.25, time * 0.1));
        float a = pow(face, 2.2) * haze * smoothstep(0.0, 0.03, vAlong) * mix(1.0, 0.16, sqrt(clamp(vAlong, 0.0, 1.0))) * smoothstep(0.3, 3.0, length(cameraPosition - vPlace));
        gl_FragColor = vec4(color * a * much * 0.16, 0.0);
      }`,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 36;
  return mesh;
}

const GLOWS = 220;
interface Flame { at: Vector3; go: Vector3; age: number; life: number; from: number; to: number; much: number; seed: number }

/** Soft glares on lamps, and fire. All of them turn to the eye. */
class Glows {
  readonly mesh: InstancedMesh;
  private readonly at = new InstancedBufferAttribute(new Float32Array(GLOWS * 4), 4).setUsage(DynamicDrawUsage) as InstancedBufferAttribute;
  private readonly paint = new InstancedBufferAttribute(new Float32Array(GLOWS * 4), 4).setUsage(DynamicDrawUsage) as InstancedBufferAttribute;
  private count = 0;

  constructor() {
    const g = new PlaneGeometry(2, 2);
    g.setAttribute('at', this.at);
    g.setAttribute('paint', this.paint);
    this.mesh = new InstancedMesh(g, new ShaderMaterial({
      transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
      vertexShader: /* glsl */ `
        attribute vec4 at, paint;
        varying vec2 vAt;
        varying vec4 vPaint;
        void main() {
          vAt = position.xy; vPaint = paint;
          vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
          vec3 eye = normalize(cameraPosition - at.xyz);
          // Inside a ball of fire there is only fire, and nobody wants a white screen.
          if (paint.w >= 0.0) vPaint.z *= mix(0.16, 1.0, smoothstep(0.6, 4.0, distance(cameraPosition, at.xyz) / at.w));
          // A glare comes a little way out of its lamp, or the lamp would cut it in half.
          vec3 p = at.xyz + eye * min(at.w * 0.5, 0.35) + (right * position.x + up * position.y) * at.w;
          gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (p - cameraPosition), 1.0);
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vAt;
        varying vec4 vPaint;
        ${GRAIN}
        void main() {
          float r = length(vAt);
          if (r > 1.0) discard;
          if (vPaint.w < 0.0) {
            float glow = pow(1.0 - r, 3.5) * 0.5 + smoothstep(0.16, 0.02, r) * 1.6 + pow(max(0.0, 1.0 - abs(vAt.y) * 14.0), 2.0) * pow(1.0 - r, 2.0) * 0.5;
            gl_FragColor = vec4(vPaint.rgb * glow, 0.0);
            return;
          }
          // Fire. paint: how old, its own number, how bright.
          float old = vPaint.x, seed = vPaint.y;
          vec2 p = vAt * 1.25 + seed * 7.3;
          float fold = cloudy(p * 1.6 + vec2(0.0, -old * 1.2)), fine = cloudy(p * 3.7 + fold * 1.7 + vec2(0.0, -old * 2.0));
          float body = smoothstep(1.0, 0.25, r + (fold - 0.45) * 1.1);
          float heat = clamp(body * (1.25 - old * 1.15) + (fine - 0.55) * 0.9, 0.0, 1.0) * body;
          vec3 c = mix(vec3(0.5, 0.05, 0.01), vec3(1.0, 0.36, 0.06), smoothstep(0.15, 0.5, heat));
          c = mix(c, vec3(1.0, 0.82, 0.45), smoothstep(0.5, 0.95, heat));
          float a = smoothstep(0.08, 0.35, heat);
          gl_FragColor = vec4(c * a * (0.6 + heat * 3.2) * vPaint.z, a * 0.55);
        }`,
    }), GLOWS);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 42;
  }
  begin(): void {
    this.count = 0;
  }
  glare(at: Vector3, size: number, color: Color, much: number): void {
    if (this.count >= GLOWS || much < 0.01) return;
    this.at.setXYZW(this.count, at.x, at.y, at.z, size);
    this.paint.setXYZW(this.count++, color.r * much, color.g * much, color.b * much, -1);
  }
  fire(f: Flame): void {
    if (this.count >= GLOWS) return;
    const k = f.age / f.life;
    this.at.setXYZW(this.count, f.at.x, f.at.y, f.at.z, f.from + (f.to - f.from) * (1 - (1 - k) ** 2.6));
    this.paint.setXYZW(this.count++, k, f.seed, f.much * Math.min(1, k * 20), 1);
  }
  end(): void {
    this.mesh.count = this.count;
    this.mesh.visible = this.count > 0;
    this.at.needsUpdate = this.paint.needsUpdate = true;
  }
}

/** Burnt ground: soot that covers it, and for a while what still glows. */
function soot(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { seed: { value: 0 }, heat: { value: 0 } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 vAt; void main() { vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform float seed, heat;
      varying vec2 vAt;
      ${GRAIN}
      void main() {
        float r = length(vAt), t = atan(vAt.y, vAt.x);
        // Both ends of the circle meet where the rays are the same.
        float ray = cloudy(vec2(abs(t) * 3.0 + seed, seed * 3.0)), grain = cloudy(vAt * 5.0 + seed);
        float a = clamp(smoothstep(1.0, 0.1, r * (0.72 + 0.75 * ray)) * (0.5 + 0.7 * grain), 0.0, 0.93) * smoothstep(1.0, 0.8, r);
        if (a < 0.01) discard;
        float ember = heat * smoothstep(0.5, 0.05, r) * smoothstep(0.5, 0.75, grain);
        gl_FragColor = vec4(vec3(0.004) * a + vec3(1.0, 0.24, 0.04) * ember * 1.3, a);
      }`,
  });
}

export class Vehicles {
  readonly group = new Group();
  readonly shade = new Group();
  private readonly rigs = new Map<number, Rig>();
  private readonly lines = new Ribbons();
  private readonly glows = new Glows();
  private readonly puffs = new Puffs(260);
  private readonly flames: Flame[] = [];
  private readonly beams = [beam(), beam()];
  private readonly splinters = [1, 2].map((k) => new Litter(splinterShape(0.11 - k * 0.02, 0.012, k + 20), hard(0x24272a, 0.45, 0.5), 60, 0.006));
  private readonly rubble = new Litter(splinterShape(0.045, 0.03, 31), hard(0x55534f, 0.9, 0), 120, 0.015);
  private readonly burns: { mesh: Mesh; material: ShaderMaterial; age: number }[] = [];
  private nextBurn = 0;
  /** Words on their way out: where from, how long ago, and whether they arrived. */
  private readonly sent: { at: Vector3; age: number; color: Color }[] = [];
  private readonly shells = new Map<object, Vector3>();
  private readonly sparks: Sparks;

  constructor(sparks: Sparks) {
    this.sparks = sparks;
    this.burns = Array.from({ length: 10 }, (_, i) => {
      const material = soot();
      const mesh = new Mesh(new PlaneGeometry(2, 2), material);
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      mesh.renderOrder = 3 + i;
      return { mesh, material, age: 0 };
    });
    for (const x of this.beams) x.visible = false;
    this.group.add(this.lines.mesh, this.glows.mesh, this.puffs.mesh, this.rubble.mesh, ...this.beams, ...this.splinters.map((x) => x.mesh), ...this.burns.map((x) => x.mesh));
  }

  reset(): void {
    for (const rig of this.rigs.values()) {
      this.group.remove(rig.root);
      this.shade.remove(rig.shade);
    }
    this.rigs.clear();
    for (const x of [this.puffs, this.rubble, ...this.splinters]) x.clear();
    for (const x of this.burns) x.mesh.visible = false;
    this.flames.length = this.sent.length = 0;
    this.shells.clear();
    this.light(null, null, null);
  }

  /** Called every tick with what happened in it. */
  happen(w: World, crowd: Crowd, casts: Casts): void {
    for (const e of w.happened) {
      const at = a.set(e.x, e.y, e.z).clone();
      if (e.what === 'blast') this.blast(w, at, e.how, casts);
      else if (e.what === 'cannon') {
        const s = w.shots.find((o) => o.shell && o.by === e.who && o.age < 2);
        const way = new Vector3(s?.dx ?? 0, s?.dy ?? 0, s?.dz ?? 1);
        for (let i = 0; i < 7; i++) this.flames.push({ at: at.clone().addScaledVector(way, i * 0.22), go: way.clone().multiplyScalar(7 - i * 0.5).add(b.randomDirection()), age: 0, life: chance(0.08, 0.17), from: 0.15, to: chance(0.5, 1.0) * (1 - i * 0.07), much: 1.6, seed: Math.random() * 9 });
        for (let i = 0; i < 16; i++) this.puffs.add(at, b.copy(way).multiplyScalar(chance(1, 9)).add(c.randomDirection().multiplyScalar(2.4)), 0.2, chance(0.7, 1.7), chance(0.8, 2.2), 0.3, DUST, 0.3);
        this.sparks.burst(at, 120, HOT, GRIND, e.y - 2, { way, speed: 2.2, round: 0.1 });
        casts.light(at, HOT, 7, 16, 0.16);
        casts.shake = Math.max(casts.shake, Math.min(1, 16 / Math.max(8, at.distanceTo(a.set(w.player.x, w.player.y, w.player.z)))));
        this.ring(w, at.x, e.y - 1.9, at.z, 20, 1.6, 7);
      } else if (e.what === 'touchdown') {
        this.ring(w, at.x, at.y, at.z, e.how > 1 ? 54 : 22, e.how > 1 ? 1.7 : 1, e.how > 1 ? 15 : 7);
        if (e.how > 1) {
          casts.shake = Math.max(casts.shake, Math.min(1, 18 / Math.max(6, at.distanceTo(a.set(w.player.x, w.player.y, w.player.z)))));
          for (let i = 0; i < 40; i++) this.rubble.add(b.set(at.x + chance(-2, 2), at.y + 0.1, at.z + chance(-3, 3)), c.set(chance(-5, 5), chance(1, 5), chance(-5, 5)), chance(5, 20), chance(0.4, 1.3));
          this.burn(w, at, 3.4, 0);
        }
      } else if (e.what === 'clang') {
        this.sparks.burst(at, 24 * e.how, HOT, GRIND, e.y - 1, { way: b.randomDirection().setY(0.6), speed: 0.8, round: 0.03 });
        casts.light(at, HOT, 0.5, 3, 0.07);
      } else if (e.what === 'cutoff' || e.what === 'hungup') {
        // The line breaks, and its pieces fall.
        const head = crowd.headOf(w.people[e.who - 1]);
        for (let i = 0; i < 26; i++) casts.bit(b.set(head.x, head.y + 0.2 + i * 0.14, head.z), c.set(chance(-1, 1), chance(-1.5, 0.4), chance(-1, 1)), 0.05, 0.008, CALL, 1.4, chance(0.3, 0.8), 2, 7);
      } else if (e.what === 'reported' || e.what === 'nothing') this.sent.push({ at: crowd.headOf(w.people[e.who - 1]).clone(), age: 0, color: e.what === 'reported' ? CALL : WHITE });
    }
  }

  /** Dust and spray that run away over the ground. */
  private ring(w: World, x: number, y: number, z: number, many: number, size: number, fast: number): void {
    const floor = w.space.floor(x, y + 0.5, z, 0.3);
    for (let i = 0; i < many; i++) {
      const t = (i / many) * Math.PI * 2 + chance(-0.1, 0.1);
      this.puffs.add(b.set(x + Math.cos(t) * size, floor + 0.15, z + Math.sin(t) * size), c.set(Math.cos(t), 0.06, Math.sin(t)).multiplyScalar(fast * chance(0.6, 1.3)), 0.25, chance(0.6, 1.5) * size, chance(0.7, 1.7), 0.26, SPRAY, 0.15);
    }
  }

  private burn(w: World, at: Vector3, size: number, heat: number): void {
    const floor = w.space.floor(at.x, at.y + 0.3, at.z, 0.2);
    if (at.y - floor > 2.5 || floor < -50) return;
    const one = this.burns[this.nextBurn++ % this.burns.length];
    one.age = heat > 0 ? 0 : 99;
    one.mesh.visible = true;
    one.mesh.position.set(at.x, floor + 0.012, at.z);
    one.mesh.rotation.z = Math.random() * 6;
    one.mesh.scale.setScalar(size);
    one.material.uniforms.seed.value = Math.random() * 30;
  }

  private blast(w: World, at: Vector3, how: number, casts: Casts): void {
    for (let i = 0; i < 26; i++) {
      const way = new Vector3().randomDirection();
      way.y = Math.abs(way.y) * 0.9 + 0.1;
      this.flames.push({ at: at.clone().addScaledVector(way, chance(0.1, 0.6) * how), go: way.multiplyScalar(chance(2, 9) * how), age: -chance(0, 0.05), life: chance(0.25, 0.75), from: 0.3 * how, to: chance(0.9, 1.9) * how, much: 1.5, seed: Math.random() * 9 });
    }
    for (let i = 0; i < 34; i++) {
      const way = new Vector3().randomDirection();
      way.y = Math.abs(way.y);
      this.puffs.add(b.copy(at).addScaledVector(way, chance(0.2, 1)), way.multiplyScalar(chance(2, 11) * how), 0.5, chance(1.3, 2.9) * how, chance(1.6, 4.5), 0.62, SMOKE, chance(0.5, 1.4));
    }
    this.ring(w, at.x, at.y, at.z, 30, 1, 16);
    this.sparks.burst(at, 700, HOT, DEBRIS, Math.max(-50, w.space.floor(at.x, at.y + 0.3, at.z, 0.2)), { speed: how * 1.3, round: 0.3 });
    for (let i = 0; i < 34; i++) {
      const way = c.randomDirection().multiplyScalar(chance(3, 11));
      way.y = Math.abs(way.y) + 2;
      (i % 3 ? this.rubble : this.splinters[i % 2]).add(b.copy(at).addScaledVector(way, 0.03), way, chance(6, 26), chance(0.5, 1.8));
    }
    this.burn(w, at, 3.1 * how, 1);
    casts.light(at.clone().setY(at.y + 0.6), HOT, 26 * how, 22 * how, 0.5);
    const near = at.distanceTo(a.set(w.player.x, w.player.y + 1, w.player.z));
    casts.shake = Math.max(casts.shake, Math.min(1.5, (14 * how) / Math.max(6, near)));
    casts.flash = Math.max(casts.flash, Math.min(0.5, (2.2 * how) / Math.max(3, near)));
  }

  /** Two lamps that turn and one that points, for the walls and streets they fall on. */
  private light(siren: [Vector3, Color, number][] | null, from: Vector3 | null, to: Vector3 | null, power = 0): void {
    for (const i of [0, 1]) {
      const one = siren?.[i];
      everywhere.thoughtAt.value[4 + i].set(one?.[0].x ?? 0, one?.[0].y ?? -99, one?.[0].z ?? 0, 17);
      everywhere.thoughtColor.value[4 + i].copy(one?.[1] ?? RED).multiplyScalar(one?.[2] ?? 0);
    }
    everywhere.beamColor.value.copy(WHITE).multiplyScalar(from ? power : 0);
    if (!from || !to) return;
    const way = b.copy(to).sub(from);
    const far = way.length();
    way.divideScalar(far || 1);
    everywhere.beamAt.value.set(from.x, from.y, from.z, far + 3);
    everywhere.beamWay.value.set(way.x, way.y, way.z, Math.cos(Math.atan(3.1 / Math.max(3, far))));
  }

  update(w: World, crowd: Crowd, camera: PerspectiveCamera, dt: number, part: number, seconds: number): void {
    const { vehicles } = w.alarm;
    const eye = camera.position;
    this.lines.begin(camera);
    this.glows.begin();
    for (const [id, rig] of this.rigs) if (!vehicles.some((v) => v.id === id)) {
      this.group.remove(rig.root);
      this.shade.remove(rig.shade);
      this.rigs.delete(id);
    }
    let siren: { far: number; lamps: [Vector3, Color, number][] } | null = null;
    let lamp: { from: Vector3; to: Vector3; power: number } | null = null;
    for (const x of this.beams) x.visible = false;
    for (const v of vehicles) {
      let rig = this.rigs.get(v.id);
      if (!rig) {
        this.rigs.set(v.id, rig = new Rig(v));
        this.group.add(rig.root);
        this.shade.add(rig.shade);
      }
      rig.place(v, w.tick, part, dt, eye);
      const far = eye.distanceTo(rig.root.position);
      const alive = v.phase !== 'wreck';
      const on = alive && !(v.kind === 'tank' && v.phase === 'come' && v.t < 100);
      rig.spin += ((alive ? 1 : 0) - rig.spin) * Math.min(1, dt * (alive ? 3 : 0.7));
      for (const [i, { material }] of rig.fans.entries()) {
        material.uniforms.turn.value += dt * (i % 2 ? -1 : 1) * 41 * rig.spin;
        material.uniforms.fast.value = Math.min(1, rig.spin * 1.2);
      }
      this.under(w, v, rig, dt, on);
      if (on) {
        for (const at of HEADS[v.kind]) this.glows.glare(rig.at(...at, a), 0.75, WHITE, this.toward(rig, eye, 1) * 1.1);
      }
      if (v.kind === 'patrol' && alive) {
        // Two quick flashes on one side, then two on the other.
        const t = (seconds * 1.9 + v.id * 0.37) % 1;
        const flash = (at: number): number => Math.exp(-Math.max(0, t - at) * 26) * (t >= at ? 1 : 0);
        const [red, blue] = [flash(0) + flash(0.14), flash(0.5) + flash(0.64)];
        const lamps: [Vector3, Color, number][] = [[rig.at(-0.42, 1.95, 0.46), RED, red * 9], [rig.at(0.42, 1.95, 0.46), BLUE, blue * 13]];
        this.glows.glare(rig.at(-0.45, 1.80, 0.46, a), 1.5, RED, red * 2.4);
        this.glows.glare(rig.at(0.45, 1.80, 0.46, a), 1.5, BLUE, blue * 3);
        if (far < 90 && (!siren || far < siren.far)) siren = { far, lamps };
      } else if (v.kind === 'gunship') {
        const blink = Math.sin(seconds * 7) > 0.6 ? 1 : 0.15;
        this.glows.glare(rig.at(3.52, 1.42, -2.06, a), 0.6, RED, blink);
        this.glows.glare(rig.at(-3.52, 1.42, -2.06, a), 0.6, BLUE, blink);
        if (alive && v.phase !== 'fall') {
          const from = rig.at(...CHIN);
          const to = new Vector3(v.lamp.x, v.lamp.y, v.lamp.z);
          // From within, all that air would only be a veil.
          const along = b.copy(to).sub(from).normalize().dot(c.copy(eye).sub(from).normalize());
          const inside = Math.min(1, Math.max(0, (along - Math.cos(Math.atan(3.1 / from.distanceTo(to)) * 1.6)) * 60));
          this.shine(this.beams[0], from, to, 3.1, 3.4 - inside * 2.7);
          this.glows.glare(from, 2.6, WHITE, 1.5 + 3 * Math.max(0, along) ** 30);
          lamp = { from, to, power: 1.9 };
        }
      } else if (v.kind === 'tank') {
        if (v.phase === 'come') {
          // First a light from high up says where.
          const k = Math.min(1, v.t / 90) * (v.t > 200 ? Math.max(0, 1 - (v.t - 200) / 40) : 1);
          const from = new Vector3(v.spot.x, v.spot.y + 70, v.spot.z);
          const to = new Vector3(v.spot.x, v.spot.y, v.spot.z);
          this.shine(this.beams[1], from, to, 2.8, 3.6 * k);
          lamp ??= { from, to, power: 1.9 * k };
          if (v.t > 105) for (const [x, z] of [[1.35, 2], [-1.35, 2], [1.35, -2.2], [-1.35, -2.2]]) this.glows.glare(rig.at(x, -0.3, z, a), 1.8, PUSH, 2.2);
        } else if (alive) {
          for (const x of [0.5, -0.5]) {
            const jet = rig.at(x, 0.7, -3.3, a).clone();
            this.glows.glare(jet, 0.7, PUSH, 0.5 + Math.hypot(v.vx, v.vz) * 0.22);
            warps.push({ at: jet, wide: 0.5, much: 0.4, ring: false });
          }
          this.laser(w, v, rig);
        }
      }
      // What else shines up there isn't in the light of the block, so a dark hull gets a cool edge and a warm one.
      if (alive && v.kind !== 'patrol' && far < 90 && (!siren || far < siren.far) && v.phase !== 'come') {
        const tank = v.kind === 'tank';
        // Close to the ground it would paint the whole street.
        const high = Math.max(0.12, Math.min(1, (v.y - w.space.floor(v.x, v.y, v.z, 0.5)) / 12));
        const key = tank ? rig.at(0.8, 3.5, 2.2, a).clone() : b.copy(eye).sub(rig.root.position).setY(0).normalize().multiplyScalar(4.5).add(rig.root.position).setY(v.y + 3.2).clone();
        siren = { far, lamps: [[key, WHITE, tank ? 6 : 46 * high], [rig.at(tank ? -1.2 : -3.6, tank ? 3.2 : -1.6, -3, a).clone(), EDGE, tank ? 4 : 30 * high]] };
      }
      this.crew(w, v, rig, crowd);
      // Hurt, it smokes. Broken, it burns.
      const worn = v.health < 130 && alive ? 1 - v.health / 130 : alive ? 0 : Math.max(0, 1 - v.t / 2400);
      rig.smoke += dt * (alive ? 9 : 13) * worn;
      for (; rig.smoke > 1; rig.smoke--) {
        const at = rig.at(chance(-0.5, 0.5), alive ? 1.7 : 1.1, alive ? -1.6 : chance(-1.6, 1), new Vector3());
        this.puffs.add(at, b.set(chance(-0.4, 0.4), chance(0.8, 2), chance(-0.4, 0.4)), 0.25, chance(1, 2.4), chance(1.5, 3.4), 0.4, SMOKE, 1.5);
        if (!alive || v.phase === 'fall') this.flames.push({ at: at.add(b.set(0, 0.1, 0)), go: new Vector3(chance(-0.3, 0.3), chance(0.9, 2), chance(-0.3, 0.3)), age: 0, life: chance(0.4, 0.9), from: 0.25, to: chance(0.5, 1) * (0.4 + worn * 0.6), much: 1.1, seed: Math.random() * 9 });
      }
      if (!alive && worn > 0.1 && far < 60 && !siren) siren = { far: 60, lamps: [[rig.at(0, 1.9, -0.5), HOT, worn * (4 + 1.5 * Math.sin(seconds * 13) + Math.sin(seconds * 31))]] };
    }
    this.light(siren?.lamps ?? null, lamp?.from ?? null, lamp?.to ?? null, lamp?.power ?? 0);
    this.fly(w, part, seconds);
    this.calls(w, crowd, seconds, dt);
    for (let i = this.flames.length - 1; i >= 0; i--) {
      const f = this.flames[i];
      f.age += dt;
      if (f.age >= f.life) {
        this.flames.splice(i, 1);
        continue;
      }
      f.go.multiplyScalar(Math.exp(-dt * 4));
      f.go.y += dt * 2.4;
      f.at.addScaledVector(f.go, dt);
      if (f.age > 0) this.glows.fire(f);
    }
    for (const x of this.burns) if (x.mesh.visible) x.material.uniforms.heat.value = Math.max(0, 1 - (x.age += dt) / 9) * (0.8 + 0.2 * Math.sin(seconds * 5));
    this.puffs.update(dt);
    for (const x of [this.rubble, ...this.splinters]) x.update(w.space, dt);
    this.glows.end();
    this.lines.end();
  }

  /** 1 when its front looks at you. */
  private toward(rig: Rig, eye: Vector3, sharp: number): number {
    const way = b.set(0, 0, 1).applyQuaternion(rig.root.quaternion);
    return Math.max(0, way.dot(c.copy(eye).sub(rig.root.position).normalize())) ** sharp;
  }

  private shine(mesh: Mesh<ConeGeometry, ShaderMaterial>, from: Vector3, to: Vector3, wide: number, much: number): void {
    const way = b.copy(from).sub(to);
    const far = way.length();
    mesh.visible = much > 0.01;
    mesh.position.copy(from);
    mesh.quaternion.copy(q.setFromUnitVectors(UP, way.divideScalar(far || 1)));
    mesh.scale.set(wide, far, wide);
    mesh.updateMatrixWorld(true);
    mesh.material.uniforms.much.value = much;
  }

  /** What its fans blow over the ground. */
  private under(w: World, v: Vehicle, rig: Rig, dt: number, on: boolean): void {
    if (!on || v.phase === 'fall') return;
    const floor = w.space.floor(v.x, v.y + 0.3, v.z, 0.5);
    const high = v.y - floor;
    if (v.kind !== 'gunship') for (const [x, z] of v.kind === 'tank' ? [[1.35, 1.9], [-1.35, 1.9], [1.35, -0.2], [-1.35, -0.2], [1.35, -2.2], [-1.35, -2.2]] : [[0, 0.9], [0, -1]]) this.glows.glare(rig.at(x, -0.16, z, a), 0.9, PUSH, 0.32);
    if (high > 9) return;
    rig.spray += dt * 26 * (1 - high / 9);
    for (; rig.spray > 1; rig.spray--) {
      const t = chance(0, Math.PI * 2);
      const r = chance(1, 2.6);
      this.puffs.add(b.set(v.x + Math.cos(t) * r, floor + 0.12, v.z + Math.sin(t) * r), c.set(Math.cos(t), 0.05, Math.sin(t)).multiplyScalar(chance(3, 8)), 0.15, chance(0.5, 1.2), chance(0.5, 1.1), 0.17, SPRAY, 0.1);
    }
  }

  /** A red line from the cannon. It gets steady before it fires. */
  private laser(w: World, v: Vehicle, rig: Rig): void {
    const p = w.people[v.crew - 1];
    if (!p || p.gun.phase !== 'aim' && p.gun.phase !== 'fire') return;
    const soon = p.gun.phase === 'fire' ? 1 : Math.max(0, 1 - p.gun.t / 84);
    const from = rig.gun.localToWorld(new Vector3(0, 0.0, 2.6));
    const way = new Vector3(p.gun.x, p.gun.y, p.gun.z).sub(from);
    const far = way.length();
    way.divideScalar(far);
    const hit = w.space.ray(from.x, from.y, from.z, way.x, way.y, way.z, 90)?.t ?? 90;
    const end = from.clone().addScaledVector(way, Math.min(hit, far + 3));
    this.lines.add((t, out) => out.lerpVectors(from, end, t), RED, () => 0.008 + 0.022 * soon * soon, () => 0.5 + 2.4 * soon * soon, 0.5);
    this.glows.glare(end, 0.25 + soon * 0.4, RED, 0.6 + soon * 2.5);
    this.glows.glare(from, 0.3 + soon * 0.5, RED, 0.3 + soon * soon * 2);
  }

  /** Whoever stands in it leans along, and their gun is its gun. */
  private crew(w: World, v: Vehicle, rig: Rig, crowd: Crowd): void {
    const p = w.people[v.crew - 1];
    const body = p && crowd.bodies.get(p.id);
    if (!p || !body || p.aboard !== v.id) return;
    body.mans = v.kind;
    const [right, up, front] = SEAT[v.kind];
    const at = a.set(-right, up, front);
    if (v.kind === 'tank') {
      // The hatch turns with the turret.
      rig.turret.localToWorld(at);
    } else rig.root.localToWorld(at);
    const before = b.copy(body.group.position);
    body.group.position.copy(at);
    body.head.add(at).sub(before);
    body.group.updateMatrixWorld(true);
    body.shade.position.copy(at);
    rig.gun.localToWorld(body.muzzle.set(0, 0, v.kind === 'tank' ? 2.6 : 1.18));
  }

  /** Shells glow, and leave smoke behind. */
  private fly(w: World, part: number, seconds: number): void {
    const now = new Set<object>();
    for (const s of w.shots) {
      if (!s.shell) continue;
      now.add(s);
      const ahead = s.held ? 0 : (part - 1) * (26 / 60);
      const at = new Vector3(s.x + s.dx * ahead, s.y + s.dy * ahead, s.z + s.dz * ahead);
      this.glows.glare(at, 0.55, HOT, 2.6 + Math.sin(seconds * 60) * 0.4);
      const was = this.shells.get(s) ?? at.clone();
      const gone = was.distanceTo(at);
      const way = b.set(s.dx, s.dy, s.dz).normalize().clone();
      for (let d = 0.3; d < gone; d += 0.3) this.puffs.add(c.copy(was).addScaledVector(way, d), new Vector3().randomDirection().multiplyScalar(0.25), 0.09, chance(0.25, 0.5), chance(0.7, 1.5), 0.34, DUST, 0.12);
      if (gone > 0.3 || !this.shells.has(s)) this.shells.set(s, at);
      const tail = at.clone().addScaledVector(way, -1.1);
      if (!s.held) this.lines.add((t, out) => out.lerpVectors(at, tail, t), HOT, (t) => 0.07 * (1 - t), (t) => 3 * (1 - t), 0.3);
      else warps.push({ at, wide: 0.6, much: 1, ring: false });
    }
    for (const key of this.shells.keys()) if (!now.has(key)) this.shells.delete(key);
  }

  /** A call is a thread of light that grows out of somebody's head. Once it is long enough, it gets away. */
  private calls(w: World, crowd: Crowd, seconds: number, dt: number): void {
    for (const p of w.people) {
      if (p.report <= 0) continue;
      const k = 1 - p.report / p.reports;
      const head = crowd.headOf(p);
      const [x, y, z] = [head.x, head.y + 0.16, head.z];
      const high = 0.3 + 7 * k * k + 1.2 * k;
      this.lines.add((t, out) => out.set(x + Math.sin(t * 9 + seconds * 3) * 0.03 * t, y + high * t, z + Math.cos(t * 8 + seconds * 2.6) * 0.03 * t), CALL, () => 0.012, (t) => (1.5 + 0.9 * k) * (1 - t * 0.55), 0.7, 0.9, -seconds * 3.2);
      this.glows.glare(a.set(x, y + high, z), 0.28 + 0.3 * k, CALL, 0.8 + k * 1.4);
    }
    for (let i = this.sent.length - 1; i >= 0; i--) {
      const o = this.sent[i];
      o.age += dt;
      const k = o.age / 1.1;
      if (k >= 1) {
        this.sent.splice(i, 1);
        continue;
      }
      const top = o.at.y + 8 + 150 * k * k + 20 * k;
      const low = o.at.y + 130 * k * k;
      this.lines.add((t, out) => out.set(o.at.x, low + (top - low) * t, o.at.z), o.color, () => 0.03, (t) => 3 * t * (1 - k), 0.4);
      this.glows.glare(a.set(o.at.x, top, o.at.z), 1.6, o.color, 2.5 * (1 - k));
    }
  }
}

