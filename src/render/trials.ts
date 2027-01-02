import { BufferAttribute, CircleGeometry, Color, CylinderGeometry, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial, TorusGeometry, Vector3, type BufferGeometry, type PerspectiveCamera } from 'three';
import { KEEP, trackAt, WIDE, type Track } from '../sim/pilot.ts';
import { gateNow, MARK, medal, onWay, racing, type Gate, type Run, type Trial } from '../sim/race.ts';
import type { World } from '../sim/world.ts';
import type { Casts } from './casts.ts';
import { dayPlain } from './day.ts';
import { COVERS, Ribbons } from './light-lines.ts';
import { relight } from './relit.ts';
import type { Manner, Sparks } from './sparks.ts';

/**
 * Time trials, as you see them. Color that people let go of gathers in some places and rises there, and those are the
 * markers. The gates are rings of it, and the line between them is what the last one to fly there left behind.
 */

/** What the race shows beside its gates. Set by the game when a run begins. */
export interface Guide {
  /** Where the pilot flew, and when it passed each gate. */
  line: Track;
  splits: readonly number[];
  /** Whom you race against: your best run or the pilot. */
  ghost: Track | null;
}

const MEDALS = [0x8a8f98, 0xe08a4c, 0xdfe9f5, 0xffc531, 0x7fe9ff].map((c) => new Color(c));
const LOOSE: Manner = { life: [0.7, 2.2], size: 0.014, speed: 1, drag: 1.5, fall: -0.2, stray: 0.5, flicker: 0.2, hot: 0, glow: 1.05, neon: true };
const SPARK: Manner = { life: [0.3, 1.1], size: 0.014, speed: 1, drag: 1.3, fall: 3, stray: 0.05, flicker: 0.4, hot: 0.7, glow: 3.2 };
const chance = (lo: number, hi: number): number => lo + Math.random() * (hi - lo);

const colors = new Map<number, { main: Color; near: Color; far: Color }>();
/** A color and the two that run through it, so that it is never flat. */
function kin(hex: number): { main: Color; near: Color; far: Color } {
  let k = colors.get(hex);
  if (!k) colors.set(hex, (k = { main: new Color(hex), near: new Color(hex).offsetHSL(0.07, 0, 0.05), far: new Color(hex).offsetHSL(-0.11, 0.05, 0) }));
  return k;
}

/** Shapes of light, drawn many at once: where, how it stands, and its color, written anew each frame. */
class Lights {
  readonly mesh: Mesh;
  private readonly parts: InstancedBufferAttribute[];
  private readonly geometry = new InstancedBufferGeometry();
  private count = 0;
  private readonly most: number;

  constructor(shape: BufferGeometry, most: number, vertex: string, fragment: string, uniforms: { time: { value: number } }) {
    this.most = most;
    this.geometry.index = shape.index;
    for (const name of ['position', 'normal', 'uv']) this.geometry.setAttribute(name, shape.getAttribute(name) as BufferAttribute);
    this.parts = ['place', 'way', 'tint'].map((name) => {
      const part = new InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(DynamicDrawUsage) as InstancedBufferAttribute;
      this.geometry.setAttribute(name, part);
      return part;
    });
    this.mesh = new Mesh(this.geometry, new ShaderMaterial({
      ...COVERS, side: 2, uniforms: { ...uniforms, dayHow: dayPlain.dayHow },
      vertexShader: /* glsl */ `
        // place: where, and how wide. way: which way it faces, and how tall. tint: its color, and how strong it is.
        attribute vec4 place, way, tint;
        uniform float time;
        varying vec4 vTint;
        varying vec3 vAt;
        varying float vFar;
        void main() {
          vTint = tint;
          ${vertex}
          gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (p - cameraPosition), 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform float time;
        uniform vec4 dayHow;
        varying vec4 vTint;
        varying vec3 vAt;
        varying float vFar;
        void main() {
          ${fragment}
          // Against a bright sky light alone goes pale, so by day it's ink as well: deeper, and it covers what is behind it.
          float gray = dot(gl_FragColor.rgb, vec3(0.3333));
          gl_FragColor.rgb = max(vec3(0.0), mix(vec3(gray), gl_FragColor.rgb, 1.0 + 0.7 * dayHow.x)) * (1.0 - 0.5 * dayHow.x);
          gl_FragColor.a = min(1.0, gl_FragColor.a * (1.0 + 3.0 * dayHow.x));
        }`,
    }));
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.geometry.instanceCount = 0;
  }

  begin(): void {
    this.count = 0;
  }

  add(x: number, y: number, z: number, wide: number, dx: number, dy: number, dz: number, tall: number, color: Color, much: number): void {
    if (this.count >= this.most || much <= 0.003) return;
    const i = this.count++;
    this.parts[0].setXYZW(i, x, y, z, wide);
    this.parts[1].setXYZW(i, dx, dy, dz, tall);
    this.parts[2].setXYZW(i, color.r, color.g, color.b, much);
  }

  end(): void {
    this.geometry.instanceCount = this.count;
    this.mesh.visible = this.count > 0;
    if (this.count > 0) for (const p of this.parts) {
      p.clearUpdateRanges();
      p.addUpdateRange(0, this.count * 4);
      p.needsUpdate = true;
    }
  }
}

/** Turns a flat shape so that it faces `way`. */
const FACING = /* glsl */ `
  vec3 n = normalize(way.xyz);
  vec3 u = normalize(cross(n, abs(n.y) > 0.95 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0)));
  vec3 v = cross(u, n);`;
const QUAD = (): InstancedBufferGeometry => {
  const g = new InstancedBufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(12), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(8), 2));
  g.setIndex([0, 1, 2, 2, 1, 3]);
  return g;
};

/** Seconds that a gate you passed still opens. */
const OPENS = 0.7;

export class Trials {
  readonly group = new Group();
  guide: Guide | null = null;
  private readonly time = { time: { value: 0 } };
  /** Light that stands on the ground and gets thinner as it rises. */
  readonly columns = new Lights(new CylinderGeometry(1, 1, 1, 56, 1, true), 110, /* glsl */ `
    float far = length(cameraPosition - place.xyz);
    float wide = max(place.w, far * 0.0016);
    vec3 p = place.xyz + vec3(position.x * wide, (position.y + 0.5) * way.w, position.z * wide);
    vAt = vec3(atan(position.z, position.x), position.y + 0.5, way.w);
    vFar = far;`, /* glsl */ `
    float up = vAt.y;
    float veil = pow(max(1.0 - up, 0.0), 2.4);
    float slim = step(30.0, vAt.z);
    // Curtains of it, which drift around.
    float folds = 0.5 + 0.5 * sin(vAt.x * 9.0 + sin(up * 5.0 - time * 1.3) * 1.6 + time * 0.5);
    float foot = smoothstep(0.22 / vAt.z, 0.0, up) * 1.6;
    float a = vTint.a * (veil * mix(0.16 + 0.3 * folds * folds, 0.55, slim) + foot * (1.0 - slim));
    // Right before your eyes it would be a wall.
    a *= mix(0.06, 1.0, smoothstep(3.0, 16.0, vFar));
    gl_FragColor = vec4(vTint.rgb * a * 1.5, a * 0.28);`, this.time);
  /** The rings. Their tube is never thinner than what you can see from afar. */
  readonly rings = new Lights(new TorusGeometry(1, 0.3, 8, 96), 60, /* glsl */ `
    ${FACING}
    vec2 rim = normalize(position.xy);
    vec3 out_ = u * rim.x + v * rim.y;
    vec3 middle = place.xyz + out_ * place.w;
    vFar = length(cameraPosition - middle);
    float tube = max(way.w, vFar * 0.0021);
    vec3 p = middle + (out_ * dot(normal.xy, rim) + n * normal.z) * tube;
    vAt = vec3(atan(position.y, position.x), dot(normal.xy, rim), 0.0);`, /* glsl */ `
    float run = fract(vAt.x / 6.2832 * 3.0 - time * 0.45);
    float light = 0.72 + 0.95 * smoothstep(0.45, 1.0, run) * smoothstep(1.0, 0.985, run);
    float white = 0.08 + 0.35 * smoothstep(0.7, 1.0, run);
    float peak = max(vTint.r, max(vTint.g, vTint.b));
    gl_FragColor = vec4(mix(vTint.rgb, vec3(peak), white) * light * vTint.a * 1.7, min(1.0, vTint.a * 0.9));`, this.time);
  /** A skin of light in the ring, which you go through. */
  private readonly skins = new Lights(new CircleGeometry(1, 64), 8, /* glsl */ `
    ${FACING}
    vec3 p = place.xyz + (u * position.x + v * position.y) * place.w;
    vFar = length(cameraPosition - p);
    vAt = position;`, /* glsl */ `
    float r = length(vAt.xy);
    float turn = atan(vAt.y, vAt.x);
    float curl = 0.5 + 0.5 * sin(turn * 5.0 + log(r + 0.08) * 6.0 + time * 2.6);
    float fine = 0.5 + 0.5 * sin(turn * 13.0 - log(r + 0.08) * 9.0 - time * 1.7);
    float a = vTint.a * (0.5 * pow(r, 7.0) + 0.11 * pow(r, 2.0) * curl * (0.5 + fine));
    a *= smoothstep(1.0, 0.985, r) * smoothstep(1.5, 13.0, vFar);
    gl_FragColor = vec4(vTint.rgb * a * 1.3, a * 0.3);`, this.time);
  /** Neon sparks. `way` is a number of its own, and then which way it points and how long it is. */
  readonly embers = new Lights(QUAD(), 5200, /* glsl */ `
    vec3 eye = cameraPosition - place.xyz;
    vFar = length(eye);
    float least = vFar * 0.0011;
    float size = clamp(place.w, least, vFar * 0.012);
    float long_ = max(1.0, length(way.yzw));
    vec3 ahead = way.yzw / long_;
    vec3 side = cross(ahead, eye / vFar);
    // Pointing right at you it is a dot.
    side = length(side) < 0.05 ? vec3(1.0, 0.0, 0.0) : normalize(side);
    vec3 up = long_ > 1.01 ? ahead : cross(eye / vFar, side);
    vec3 p = place.xyz + side * position.x * size + up * position.y * size * long_;
    vAt = position;
    float blink = 0.75 + 0.25 * sin(time * (5.0 + 9.0 * fract(way.x * 31.1)) + way.x * 90.0);
    vTint.a *= blink * min(1.0, place.w / least + 0.3) * smoothstep(0.2, 1.0, vFar);`, /* glsl */ `
    float d = dot(vAt.xy, vAt.xy);
    if (d > 1.0) discard;
    // As in sparks.ts: the tube covers, and the glow around it only adds.
    float tube = smoothstep(0.3, 0.08, d) * vTint.a, glow = (1.0 - d) * (1.0 - d) * vTint.a * 0.2;
    gl_FragColor = vec4(mix(vTint.rgb, vTint.rgb + vec3(0.15), smoothstep(0.06, 0.0, d)) * 1.15 * tube + vTint.rgb * glow, min(1.0, tube) * 0.9);`, this.time);
  private readonly lines = new Ribbons();
  private readonly sparks: Sparks;
  /** Gates that were passed just now. */
  private readonly gone: { gate: Gate; color: Color; age: number }[] = [];
  /** How much of the gates is there: they come with the count. */
  private here = 0;
  private near = 0;
  private readonly ink = new Color();

  /** What else is made of the same light, and adds its own before it's drawn. */
  more: (seconds: number) => void = () => {};

  constructor(sparks: Sparks) {
    this.sparks = sparks;
    [this.columns, this.skins, this.rings, this.embers].forEach((l, i) => {
      l.mesh.renderOrder = 36 + i;
      this.group.add(l.mesh);
    });
    this.lines.mesh.visible = false;
    this.group.add(this.lines.mesh);
  }

  reset(): void {
    this.gone.length = 0;
    this.here = this.near = 0;
  }

  happen(w: World, casts: Casts): void {
    const { run } = w.race;
    if (!run) return;
    const { main, near, far } = kin(run.trial.color);
    const p = w.player;
    const some = (): Color => (Math.random() < 0.6 ? main : Math.random() < 0.65 ? near : far);
    for (const e of w.happened) {
      if (e.what === 'off') {
        const { start: s } = run.trial;
        for (let i = 0; i < 260 * this.sparks.much; i++) {
          const t = Math.random() * 6.283;
          b.set(Math.cos(t), 0, Math.sin(t));
          this.sparks.add(a.set(s.x, s.y + 0.1, s.z).addScaledVector(b, MARK.r * chance(0.8, 1)), b.multiplyScalar(chance(0.5, 3)).setY(chance(4, 16)), chance(0.6, 2), some(), LOOSE, s.y);
        }
        casts.light(a.set(s.x, s.y + 1.5, s.z).clone(), main, 1.4, 12, 0.6);
      } else if (e.what === 'gate' || e.what === 'finish') {
        const last = e.what === 'finish';
        const gate = { ...gateNow({ ...run, at: run.at - 1, since: run.splits.at(-2) ?? 0, along: run.along - caught(run) }, run.at - 1) };
        const won = last ? MEDALS[medal(run.trial, run.clock)] : main;
        this.gone.push({ gate, color: won, age: 0 });
        this.shower(w, gate, last ? 1500 : 520, last ? () => (Math.random() < 0.6 ? won : some()) : some);
        casts.light(a.set(p.x, p.y + 1, p.z).clone(), won, last ? 2 : 1.2, last ? 16 : 11, last ? 0.9 : 0.45);
        // The street around it has its own colors back for a while, so a course wakes the city behind you.
        relight(a.set(p.x, p.y + 1, p.z), last ? 26 : 16);
      } else if (e.what === 'late') this.shower(w, gateNow(run, run.at), 260, () => MEDALS[0]);
    }
  }

  /** The ring comes apart, and some of it flies along with you. */
  private shower(w: World, g: Gate, many: number, some: () => Color): void {
    const p = w.player;
    across(g);
    for (let i = 0; i < many * this.sparks.much; i++) {
      const t = Math.random() * 6.283;
      c.copy(u).multiplyScalar(Math.cos(t)).addScaledVector(v, Math.sin(t));
      a.set(g.x, g.y, g.z).addScaledVector(c, g.r);
      b.copy(c).multiplyScalar(chance(-4, 7)).addScaledVector(d.set(p.vx, p.vy, p.vz), chance(0, 0.9) ** 2);
      b.x += chance(-1, 1);
      b.y += chance(-1, 1.5);
      b.z += chance(-1, 1);
      const spark = Math.random() < 0.25;
      this.sparks.add(a, b, chance(...(spark ? SPARK : LOOSE).life), some(), spark ? SPARK : LOOSE, -99, undefined, 0, chance(0.6, 1.8));
    }
  }

  /** `line` and `ghost` say whether the settings want to see them. `part` is how far between two ticks this frame lies. */
  update(w: World, camera: PerspectiveCamera, dt: number, part: number, seconds: number, line: boolean, ghost: boolean, feet: { x: number; y: number; z: number } | null): void {
    this.time.time.value = seconds;
    const { run } = w.race;
    const on = racing(w);
    this.here += ((on ? 1 : 0) - this.here) * (1 - Math.exp(-dt * 6));
    for (const l of [this.columns, this.rings, this.skins, this.embers]) l.begin();
    if (!on) for (const t of w.place.trials ?? []) this.marker(t, w, camera, seconds, 1 - this.here);
    for (const q of this.gone) q.age += dt;
    while (this.gone.length > 0 && this.gone[0].age > OPENS) this.gone.shift();
    for (const { gate: g, color, age } of this.gone) {
      const k = age / OPENS;
      const wide = g.r * (1 + 0.9 * (1 - (1 - k) ** 3));
      this.rings.add(g.x, g.y + (g.land ? 0.15 + k * 3 : 0), g.z, wide, g.dx, g.dy, g.dz, 0.16 * (1 - k), color, 1.3 * (1 - k) ** 2);
      this.skins.add(g.x, g.y + (g.land ? 0.15 : 0), g.z, wide, g.dx, g.dy, g.dz, 0, color, 1.2 * (1 - k) ** 3);
    }
    const draws = run && on && this.guide;
    if (draws) {
      // Between two ticks, or a gate that runs would stutter.
      const clock = run.phase === 'go' ? Math.max(0, run.clock - (1 - part) / 60) : 0;
      const now: Run = { ...run, clock };
      const { gates } = run.trial;
      for (let i = run.at; i < Math.min(gates.length, run.at + 3); i++) {
        const g = gateNow(now, i);
        // Those that run show themselves one at a time, and the next one only as a promise.
        if (g.flees && i > run.at) break;
        this.gate(g, run.trial, i - run.at, camera, seconds, i === gates.length - 1);
      }
      this.lines.begin(camera);
      if (line) this.path(now, feet ?? w.player, seconds);
      if (ghost && this.guide!.ghost) this.ghost(this.guide!.ghost, clock, run, camera, seconds);
      this.lines.end();
    } else this.lines.mesh.visible = false;
    this.more(seconds);
    for (const l of [this.columns, this.rings, this.skins, this.embers]) l.end();
  }

  /** Where a trial begins: a ring on the ground, a veil of light, sparks that rise, and a thread up into the sky. */
  private marker({ start: s, color }: Trial, w: World, camera: PerspectiveCamera, seconds: number, much: number): void {
    const { main, near, far } = kin(color);
    const away = Math.hypot(camera.position.x - s.x, camera.position.y - s.y, camera.position.z - s.z);
    if (away > 900) return;
    const inside = Math.hypot(w.player.x - s.x, w.player.z - s.z) < MARK.r && Math.abs(w.player.y - s.y) < MARK.high;
    const strong = much * (inside ? 1.35 : 1);
    this.columns.add(s.x, s.y + 0.02, s.z, MARK.r, 0, 1, 0, 6.5, main, strong);
    this.columns.add(s.x, s.y + 0.02, s.z, MARK.r * 0.55, 0, 1, 0, 9, near, strong * 0.5);
    // In the middle of the thin one, all you see would be its color.
    const off = Math.min(1, Math.max(0, Math.hypot(camera.position.x - s.x, camera.position.z - s.z) - 0.4) / 4);
    this.columns.add(s.x, s.y, s.z, 0.05, 0, 1, 0, 130, main, strong * (0.3 + 0.6 * Math.min(1, away / 90)) * off);
    this.rings.add(s.x, s.y + 0.06, s.z, MARK.r, 0, 1, 0, 0.045, main, strong * 0.9);
    this.rings.add(s.x, s.y + 0.05, s.z, MARK.r * (0.35 + 0.55 * ((seconds * 0.35) % 1)), 0, 1, 0, 0.02, near, strong * 0.5 * (1 - ((seconds * 0.35) % 1)));
    const many = Math.round((away < 60 ? 110 : away < 200 ? 60 : 26) * Math.min(1.6, 0.4 + 0.6 * this.sparks.much));
    for (let i = 0; i < many; i++) {
      const own = (i * 0.6180339) % 1;
      const k = (seconds * (0.05 + 0.07 * ((i * 0.377) % 1)) + own) % 1;
      const turn = own * 40 + seconds * (0.25 + 0.3 * ((i * 0.71) % 1)) + k * 3;
      const wide = MARK.r * (0.25 + 0.75 * ((i * 0.237) % 1)) * (1 - 0.72 * k);
      this.embers.add(s.x + Math.cos(turn) * wide, s.y + 0.1 + k * k * 9 + k * 7, s.z + Math.sin(turn) * wide, 0.016 + 0.022 * ((i * 0.59) % 1), own, 0, 2.5 + 5 * k, 0, i % 5 < 3 ? main : i % 5 === 3 ? near : far, strong * Math.min(1, k * 9) * (1 - k) * 1.3);
    }
  }

  /** One gate. `after` is 0 for the one that counts, 1 and 2 for those behind it. */
  private gate(g: Gate, { color }: Trial, after: number, camera: PerspectiveCamera, seconds: number, last: boolean): void {
    const { main, near, far } = kin(color);
    const away = Math.hypot(camera.position.x - g.x, camera.position.y - g.y, camera.position.z - g.z);
    const much = this.here * [1, 0.34, 0.14][after];
    const beat = after === 0 ? 1 + 0.03 * Math.sin(seconds * 5) : 1;
    const y = g.y + (g.land ? 0.12 : 0);
    this.rings.add(g.x, y, g.z, g.r * beat, g.dx, g.dy, g.dz, after === 0 ? 0.15 : 0.07, main, much);
    if (after === 0) {
      this.rings.add(g.x, y, g.z, g.r * (0.86 + 0.02 * Math.sin(seconds * 3)), g.dx, g.dy, g.dz, 0.035, near, much * 0.7);
      this.skins.add(g.x, y, g.z, g.r, g.dx, g.dy, g.dz, 0, main, much * 1.5);
      if (last) this.rings.add(g.x, y, g.z, g.r * 1.16, g.dx, g.dy, g.dz, 0.05, far, much * 0.9);
    }
    if (g.land) {
      this.columns.add(g.x, g.y + 0.03, g.z, g.r, 0, 1, 0, 11, main, much);
      this.columns.add(g.x, g.y, g.z, 0.2, 0, 1, 0, 60, main, much * 0.9);
    }
    if (after > 1) return;
    across(g);
    const many = Math.round((after === 0 ? 220 : 60) * Math.min(1.8, 0.4 + 0.6 * this.sparks.much) * Math.min(1, 260 / (away + 60)));
    for (let i = 0; i < many; i++) {
      const own = (i * 0.6180339) % 1;
      const turn = own * 6.283 + seconds * (0.5 + 0.5 * ((i * 0.377) % 1));
      const wide = g.r * (1.0 + 0.1 * Math.sin(i * 7.1 + seconds * 1.3));
      const off = 0.35 * Math.sin(i * 3.7 + seconds * 0.9);
      a.set(g.x, y, g.z).addScaledVector(u, Math.cos(turn) * wide).addScaledVector(v, Math.sin(turn) * wide);
      b.copy(u).multiplyScalar(-Math.sin(turn)).addScaledVector(v, Math.cos(turn)).multiplyScalar(4 + 5 * own);
      this.embers.add(a.x + g.dx * off, a.y + g.dy * off, a.z + g.dz * off, 0.026 + 0.04 * ((i * 0.59) % 1), own, b.x, b.y, b.z, i % 5 < 3 ? main : i % 5 === 3 ? near : far, much * 1.1);
    }
  }

  /** The line to the next gate and a little past it: what the pilot flew, or for gates that run, their own way. */
  private path(run: Run, me: { x: number; y: number; z: number }, seconds: number): void {
    const { trial, at } = run;
    const { main, near } = kin(trial.color);
    const points = this.points;
    points.length = 0;
    const { flees } = trial.gates[at];
    if (flees) {
      const gone = run.along + flees.ahead + (run.clock - run.since) * flees.speed;
      const out = { x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0 };
      let [best, far] = [Infinity, 0];
      for (let back = 0; back < 140; back += 4) {
        onWay(trial.way!, Math.max(0, gone - back), out);
        const l = Math.hypot(out.x - me.x, out.y - me.y, out.z - me.z);
        if (l < best) [best, far] = [l, back];
      }
      for (let back = far - 5; back > 0; back -= 3) {
        onWay(trial.way!, Math.max(0, gone - back), out);
        points.push(new Vector3(out.x, out.y, out.z));
      }
    } else {
      const { line, splits } = this.guide!;
      const index = (s: number): number => Math.min(line.length / WIDE - 1, Math.round((s * 60) / KEEP));
      const [from, to, end] = [at === 0 ? 0 : index(splits[at - 1]), index(splits[at] ?? 1e9), index(splits[at + 1] ?? splits.at(-1) ?? 0)];
      let [best, first] = [Infinity, from];
      for (let i = from; i <= to; i++) {
        const l = Math.hypot(line[i * WIDE] - me.x, line[i * WIDE + 1] - me.y, line[i * WIDE + 2] - me.z);
        if (l < best) [best, first] = [l, i];
      }
      let long = 0;
      for (let i = first; i <= end && long < 150; i++) {
        const p = new Vector3(line[i * WIDE], line[i * WIDE + 1] + 0.7, line[i * WIDE + 2]);
        const prev = points.at(-1);
        // Places where the pilot hardly moved would bunch up.
        if (prev && prev.distanceTo(p) < 1) continue;
        if (prev) long += prev.distanceTo(p);
        points.push(p);
      }
    }
    if (points.length < 4) return;
    const last = points.length - 1;
    const on = (t: number, out: Vector3): Vector3 => {
      const k = Math.min(last - 1, Math.floor(t));
      return out.copy(points[k]).lerp(points[k + 1], Math.min(1, t - k));
    };
    const pieces = Math.max(1, Math.ceil(last / 16));
    const fade = (t: number): number => Math.min(1, t / 3) * (1 - t / last) ** 0.8;
    const day = dayPlain.dayHow.value.x;
    const ink = this.ink.copy(main).multiplyScalar(1 - 0.7 * day);
    for (let n = 0; n < pieces; n++) {
      const [lo, hi] = [(n * last) / pieces, ((n + 1) * last) / pieces];
      this.lines.add((t, out) => on(lo + (hi - lo) * t, out), ink, () => 0.05 + 0.07 * day, (t) => (0.42 + 0.55 * day) * this.here * fade(lo + (hi - lo) * t), 0.2 + 0.8 * day);
    }
    // Sparks run along it, the way you should go.
    const many = Math.round(Math.min(90, last * 2) * Math.min(1.5, 0.4 + 0.6 * this.sparks.much));
    for (let i = 0; i < many; i++) {
      const k = ((i + 0.5) / many + seconds * 0.22) % 1;
      on(Math.min(last, k * last + 0.5), b).sub(on(k * last, a)).normalize().multiplyScalar(6);
      const own = (i * 0.6180339) % 1;
      const wide = 0.16 + 0.24 * ((i * 0.377) % 1);
      const turn = own * 40 + seconds * 1.4;
      this.embers.add(a.x + Math.cos(turn) * wide, a.y + Math.sin(turn) * wide, a.z + Math.sin(turn * 1.3) * wide, 0.02 + 0.025 * own, own, b.x, b.y, b.z, i % 3 ? main : near, this.here * 1.1 * fade(k * last));
    }
  }
  private readonly points: Vector3[] = [];

  /** Whoever you race against, made of sparks: arms along the sides, and a tail of light behind both hands. */
  private ghost(track: Track, clock: number, run: Run, camera: PerspectiveCamera, seconds: number): void {
    const at = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
    const back = { ...at };
    if (!trackAt(track, clock, at) || !trackAt(track, Math.max(0, clock - 0.1), back)) return;
    a.set(at.x - back.x, at.y - back.y, at.z - back.z);
    const fast = Math.min(1, a.length() / 1.2);
    // Lies along its way when it's fast, and stands when it isn't.
    const ahead = d.set(-Math.sin(at.yaw) * Math.cos(at.pitch), Math.sin(at.pitch), -Math.cos(at.yaw) * Math.cos(at.pitch));
    const up = fast > 0.05 ? c.copy(Y).lerp(ahead, fast * 0.92).normalize() : c.copy(Y);
    const side = b.crossVectors(ahead, Y).normalize();
    const front = new Vector3().crossVectors(up, side).negate();
    // Inside of you it would only be in the way.
    const away = Math.hypot(camera.position.x - at.x, camera.position.y - at.y - 1, camera.position.z - at.z);
    this.near = Math.max(0, Math.min(1, (away - 3.2) / 4));
    const much = this.near * (run.phase === 'ready' ? 0.5 : 1) * this.here;
    const { near } = kin(run.trial.color);
    const grow = Math.max(1, away / 45);
    const put = (x: number, y: number, z: number, size: number, own: number, color: Color, k: number): void => {
      a.set(at.x, at.y + 0.95, at.z).addScaledVector(side, x * grow).addScaledVector(up, (y - 0.95) * grow).addScaledVector(front, z * grow);
      this.embers.add(a.x, a.y, a.z, size * grow, own, 0, 0, 0, color, much * k);
    };
    for (const [n, [x0, y0, z0, r0, x1, y1, z1, r1, many]] of LIMBS.entries()) for (let i = 0; i < many; i++) {
      const [k, own] = [(i + 0.5) / many, (i * 0.6180339 + n * 0.137) % 1];
      const turn = i * 2.4 + Math.sin(seconds * 2 + i) * 0.3;
      const r = (r0 + (r1 - r0) * k) * 0.95;
      put(x0 + (x1 - x0) * k + Math.cos(turn) * r, y0 + (y1 - y0) * k + (k === 0 ? 0 : Math.sin(turn * 0.7) * 0.02), z0 + (z1 - z0) * k + Math.sin(turn) * r, 0.042, own, own < 0.7 ? GHOST : near, 0.85);
    }
    for (const hand of [-1, 1]) this.lines.add((t, out) => {
      trackAt(track, Math.max(0, clock - t * 0.9), back);
      return out.set(back.x, back.y + 0.9, back.z).addScaledVector(side, hand * 0.34 * grow).addScaledVector(Y, Math.sin(seconds * 8 - t * 9 + hand) * 0.06);
    }, near, (t) => 0.03 * (1 - t), (t) => 0.6 * much * fast * (1 - t) ** 1.5, 0);
  }
}

/** How far the gate that was just caught had run. */
function caught(run: Run): number {
  const { flees } = run.trial.gates[run.at - 1];
  return flees ? flees.ahead + ((run.splits.at(-1) ?? 0) - (run.splits.at(-2) ?? 0)) * flees.speed : 0;
}

const GHOST = new Color(0xdfe9f5);
/** A body: from where to where each part goes, how thick it is at both ends, and how many sparks it has. To the side, up, and ahead. */
const LIMBS: readonly (readonly [number, number, number, number, number, number, number, number, number])[] = [
  [0, 1.58, 0, 0.09, 0, 1.78, 0, 0.1, 22], [0, 1.02, 0, 0.15, 0, 1.46, 0, 0.2, 56],
  [0.24, 1.42, 0, 0.055, 0.36, 0.84, -0.04, 0.04, 20], [-0.24, 1.42, 0, 0.055, -0.36, 0.84, -0.04, 0.04, 20],
  [0.1, 0.98, 0, 0.085, 0.12, 0.08, 0, 0.05, 30], [-0.1, 0.98, 0, 0.085, -0.12, 0.08, 0, 0.05, 30],
];
const [a, b, c, d, u, v] = [new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3()];
const Y = new Vector3(0, 1, 0);
/** Two ways across a gate, into `u` and `v`. */
function across(g: Gate): void {
  d.set(g.dx, g.dy, g.dz);
  u.crossVectors(d, Math.abs(d.y) > 0.95 ? a.set(1, 0, 0) : Y).normalize();
  v.crossVectors(u, d);
}
