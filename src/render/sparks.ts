import { Color, CustomBlending, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, BufferAttribute, AddEquation, Mesh, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, ZeroFactor, Vector3 } from 'three';
import type { Feeling } from '../sim/mind.ts';
import { FOLD, Ink, level } from './ink.ts';
import { feelingColor } from './thoughts.ts';

/** As many as can be in the air at once. The card moves them, so this costs hardly anything while they live. */
const MOST = 24576;
const WIDE = 20;
const [u, v, n] = [new Vector3(), new Vector3(), new Vector3()];
const chance = (lo: number, hi: number): number => lo + Math.random() * (hi - lo);

/** How one kind of spark moves. Times in seconds, lengths in meters. */
export interface Manner {
  life: readonly [number, number];
  size: number;
  speed: number;
  /** How soon the air stops it. */
  drag: number;
  /** Down is positive. */
  fall: number;
  /** How far it strays from its way. */
  stray: number;
  /** 0 a steady ember, 1 one that flickers. */
  flicker: number;
  /** How white it starts. */
  hot: number;
  glow: number;
  /** Neon: full color that covers what is behind it, with a glow around it. However many there are, they never add up to white. */
  neon?: boolean;
}

/** What each feeling is made of. You should know them apart with the colors taken away. */
export const MANNERS: Record<Feeling | 'plain' | 'wire', Manner> = {
  /** Static that can't keep still. */
  fear: { life: [0.2, 0.6], size: 0.006, speed: 1.9, drag: 5, fall: 0.3, stray: 0.16, flicker: 1, hot: 0.35, glow: 2.5 },
  /** From a grinder: heavy, white hot, and it bounces. */
  anger: { life: [0.4, 1.1], size: 0.008, speed: 4.4, drag: 1.5, fall: 9, stray: 0.01, flicker: 0.25, hot: 1, glow: 3.5 },
  /** Plankton in slow water. */
  calm: { life: [1.2, 3], size: 0.007, speed: 0.7, drag: 2.2, fall: -0.05, stray: 0.2, flicker: 0, hot: 0.15, glow: 1.5 },
  /** It only knows one way, and that is down. */
  grief: { life: [0.9, 1.8], size: 0.007, speed: 0.5, drag: 1.6, fall: 2.6, stray: 0.012, flicker: 0, hot: 0.25, glow: 2.5 },
  /** Embers that rise and look back. */
  longing: { life: [1, 2.4], size: 0.007, speed: 0.8, drag: 2, fall: -0.9, stray: 0.16, flicker: 0.3, hot: 0.3, glow: 2.0 },
  plain: { life: [0.4, 1.3], size: 0.006, speed: 1.8, drag: 3, fall: 0.5, stray: 0.07, flicker: 0.4, hot: 0.4, glow: 1.7 },
  wire: { life: [0.25, 0.8], size: 0.006, speed: 2.4, drag: 2, fall: 6, stray: 0.02, flicker: 0.6, hot: 0.8, glow: 2.5 },
};

const byColor = new Map<Color, Manner>((['fear', 'anger', 'calm', 'grief', 'longing'] as const).map((f) => [feelingColor(f), MANNERS[f]]));
/** Sparks of a color always move the same way. */
export const mannerOf = (color: Color): Manner => byColor.get(color) ?? MANNERS.plain;
export const teach = (color: Color, how: Manner): void => void byColor.set(color, how);

/** Where a spark that isn't free ends up. Hands move, so they are looked up while it flies. */
export type Home = 'left' | 'right' | Vector3;

/**
 * Sparks that the graphics card moves. Each is written once, when it is born: where, which way, when and how. What it
 * does after that follows from the time alone.
 */
export class Sparks {
  readonly mesh: Mesh;
  /** What flies with them, and folds in the same air. */
  readonly ink = new Ink();
  /** How many of them, from the settings. */
  much = 1;
  private readonly parts: InstancedBufferAttribute[] = [];
  private readonly geometry = new InstancedBufferGeometry();
  private readonly uniforms = { time: { value: 0 }, left: { value: new Vector3() }, right: { value: new Vector3() }, level };
  private next = 0;
  private fresh = 0;
  /** How many of them were needed since the air was clear. */
  private used = 0;
  /** When the last one goes out. */
  private until = 0;

  constructor() {
    this.geometry.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), 3));
    this.geometry.setIndex([0, 1, 2, 2, 1, 3]);
    for (let i = 0; i < WIDE / 4; i++) {
      const part = new InstancedBufferAttribute(new Float32Array(MOST * 4), 4).setUsage(DynamicDrawUsage) as InstancedBufferAttribute;
      this.parts.push(part);
      this.geometry.setAttribute(['born', 'way', 'paint', 'manner', 'goal'][i], part);
    }
    this.geometry.instanceCount = 0;
    this.mesh = new Mesh(this.geometry, new ShaderMaterial({
      uniforms: this.uniforms, transparent: true, depthWrite: false, side: 2, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
      vertexShader: /* glsl */ `
        // born: place, time. way: speed, life. paint: color, size, and below 0 it is neon. manner: drag, fall, stray, flicker and home. goal: where to, and a number of its own.
        attribute vec4 born, way, paint, manner, goal;
        uniform float time, level;
        uniform vec3 left, right;
        varying vec3 vPaint;
        varying vec2 vAt;
        varying float vHot, vNeon;

        ${FOLD}
        vec3 wander(float seed, float t) {
          vec3 k = vec3(seed * 91.7, seed * 47.3, seed * 73.1);
          return vec3(sin(t * 2.3 + k.x) + sin(t * 5.1 + k.y) * 0.5, sin(t * 2.9 + k.y) + sin(t * 4.3 + k.z) * 0.5, sin(t * 2.6 + k.z) + sin(t * 5.7 + k.x) * 0.5);
        }

        vec3 place(float age) {
          float home = floor(manner.w);
          float shake = fract(manner.w) * 2.0;
          // Nervous ones jump from place to place.
          float when = mix(age, floor(age * 26.0) / 26.0, step(0.95, shake));
          vec3 off = wander(goal.w, when * (1.0 + 5.0 * step(0.95, shake))) * manner.z * min(1.0, age * 4.0);
          vec3 free = born.xyz + way.xyz * (1.0 - exp(-manner.x * age)) / manner.x;
          // Ink gathers: whatever is close together is carried the same way.
          if (paint.w < 0.0) off = fold(free, age) * (manner.z * 1.9 + 0.05 * goal.w) * (1.0 - exp(-age * 2.6));
          if (home < 0.5) {
            free.y -= 0.5 * manner.y * age * age;
            free += off;
            // Off the floor again, lower, and then to rest.
            float under = goal.y + 0.012 - free.y;
            if (under > 0.0) free.y = goal.y + 0.012 + under * 0.5 * exp(-under * 5.0);
            return free;
          }
          vec3 to = home < 1.5 ? left : home < 2.5 ? right : goal.xyz;
          float k = clamp(age / way.w, 0.0, 1.0);
          float pull = k * k * (3.0 - 2.0 * k) * k;
          // Round the way there, closer and closer.
          vec3 along = normalize(to - born.xyz + 1e-4);
          vec3 side = normalize(cross(along, vec3(0.02, 1.0, 0.01)));
          float turn = goal.w * 6.283 + k * 7.0;
          float wide = sin(k * 3.1416) * (0.03 + 0.14 * fract(goal.w * 7.13));
          return mix(free + off, to, pull) + (side * cos(turn) + cross(along, side) * sin(turn)) * wide;
        }

        void main() {
          float age = time - born.w;
          float k = age / way.w;
          if (age < 0.0 || k >= 1.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
          vec3 p = place(age);
          bool neon = paint.w < 0.0;
          // Neon draws a longer stroke, so that hardly any is a dot.
          vec3 go = (p - place(max(0.0, age - (neon ? 0.045 : 0.02)))) * 1.1;
          vec3 eye = cameraPosition - p;
          float far = length(eye);
          float much = length(go);
          // A few large ones among a lot of fine ones.
          float size = abs(paint.w) * (neon ? 0.3 + 2.0 * pow(fract(goal.w * 13.7), 5.0) : 0.6 + 0.8 * fract(goal.w * 13.7)) * (1.0 - k * k);
          // Smaller than a pixel would flicker. It stays as large as one and gets dimmer.
          float least = far * 0.0010;
          float real = size;
          size = clamp(size, least, far * (neon ? 0.005 : 0.0042));
          vec3 ahead = much > size ? go / much : normalize(cross(eye, vec3(0.3, 1.0, 0.2)));
          vec3 side = normalize(cross(ahead, eye)) * size;
          vec3 half_ = ahead * max(size * (neon ? 3.0 : 1.0), min(much, far * 0.25) * 0.5 + size * 0.5);
          // Room for the glow.
          if (neon) { side *= 2.6; half_ += ahead * size * 1.6; }
          p += side * position.x + half_ * position.y - (much > size ? go * 0.5 : vec3(0.0));
          gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (p - cameraPosition), 1.0);
          vAt = position.xy;
          float shake = min(1.0, fract(manner.w) * 2.0);
          float blink = 1.0 - shake * 0.85 * step(0.45, fract(sin(floor(time * 30.0) + goal.w * 917.0) * 437.5));
          float light = smoothstep(0.0, 0.06, k) * (1.0 - k) * blink * min(1.0, real / least + 0.25) * smoothstep(0.12, 0.7, far);
          // A long streak is the same light, spread.
          light *= mix(1.0, 0.55, smoothstep(1.0, 12.0, much / size));
          vHot = 0.55 * goal.w * pow(1.0 - k, 4.0);
          vNeon = neon ? smoothstep(0.0, 0.03, k) * smoothstep(1.0, 0.6, k) * blink * min(1.0, real / least + 0.25) * smoothstep(0.15, 0.9, far) * mix(1.0, 0.7, smoothstep(4.0, 30.0, much / size)) : 0.0;
          vPaint = neon ? paint.rgb * level * (1.0 + 0.5 * pow(1.0 - k, 5.0)) : paint.rgb * light;
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vPaint;
        varying vec2 vAt;
        varying float vHot, vNeon;
        void main() {
          if (vNeon > 0.0) {
            float d = dot(vAt, vAt);
            if (d > 1.0) discard;
            // The tube covers, and the glow around it only adds.
            float tube = smoothstep(0.2, 0.06, d) * vNeon, glow = (1.0 - d) * (1.0 - d) * vNeon * 0.16;
            gl_FragColor = vec4(vPaint * tube + vPaint * glow, tube * 0.92);
            return;
          }
          float d = dot(vAt, vAt);
          if (d > 1.0) discard;
          float soft = (1.0 - d) * (1.0 - d);
          float core = smoothstep(0.35, 0.0, d);
          float peak = max(vPaint.r, max(vPaint.g, vPaint.b));
          gl_FragColor = vec4(vPaint * soft * 0.7 + mix(vPaint, vec3(peak), vHot) * core * 0.6, 0.0);
        }`,
    }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 42;
    this.mesh.visible = false;
  }

  reset(): void {
    this.ink.reset();
    this.until = 0;
  }

  /** One spark. `wait` is how long until it starts. */
  add(at: Vector3, go: Vector3, life: number, color: Color, how: Manner, floor: number, home?: Home, wait = 0, size = 1): void {
    // With nothing in the air it begins at the front again, so that the card only looks at what was used.
    if (this.uniforms.time.value >= this.until) this.next = this.used = this.fresh = 0;
    const i = this.next;
    this.next = (this.next + 1) % MOST;
    this.used = Math.max(this.used, this.next || MOST);
    this.fresh = Math.min(MOST, this.fresh + 1);
    const born = this.uniforms.time.value + wait;
    this.until = Math.max(this.until, born + life);
    const to = home instanceof Vector3 ? home : null;
    // Whole part: where it goes. The rest: half of how much it flickers, so that it never makes a whole.
    const where = (home === undefined ? 0 : home === 'left' ? 1 : home === 'right' ? 2 : 3) + Math.min(0.495, how.flicker * 0.495);
    const o = i * 4;
    const glow = how.glow;
    const white = how.hot * 0.12;
    const peak = Math.max(color.r, color.g, color.b);
    (this.parts[0].array as Float32Array).set([at.x, at.y, at.z, born], o);
    (this.parts[1].array as Float32Array).set([go.x, go.y, go.z, life], o);
    // Neon is a color with everything else taken out of it.
    const gray = Math.min(color.r, color.g, color.b) * 0.9;
    const silver = gray > peak * 0.55;
    const tint = (v: number): number => (how.neon ? silver ? v : ((v - gray) / (peak - gray)) ** 1.15 * Math.min(1.4, peak) : v + (peak - v) * white) * glow;
    (this.parts[2].array as Float32Array).set([tint(color.r), tint(color.g), tint(color.b), how.size * size * (how.neon ? -1 : 1)], o);
    (this.parts[3].array as Float32Array).set([how.drag, how.fall, how.stray, where], o);
    (this.parts[4].array as Float32Array).set([to?.x ?? 0, to?.y ?? floor, to?.z ?? 0, Math.random()], o);
  }

  /** So many per second, whatever the frame rate. */
  rate(perSecond: number, dt: number): number {
    return Math.floor(perSecond * this.much * dt + Math.random());
  }

  /** From one point to all sides, or mostly along `way`. */
  burst(at: Vector3, count: number, color: Color, how: Manner, floor: number, o: { speed?: number; way?: Vector3; round?: number; size?: number; wait?: number } = {}): void {
    for (let i = 0; i < count * this.much; i++) {
      n.set(chance(-1, 1), chance(-1, 1), chance(-1, 1)).normalize();
      u.copy(at).addScaledVector(n, (o.round ?? 0.04) * Math.cbrt(Math.random()));
      n.multiplyScalar(how.speed * (o.speed ?? 1) * chance(0.15, 1) ** 1.5);
      if (o.way) n.multiplyScalar(0.55).addScaledVector(o.way, how.speed * (o.speed ?? 1) * chance(0.1, 1));
      this.add(u, n, chance(...how.life), color, how, floor, undefined, o.wait ? Math.random() * o.wait : 0, o.size);
    }
  }

  /** From many places to one: what leaves somebody and ends up in your hand. */
  stream(from: (out: Vector3) => void, count: number, color: Color, how: Manner, home: Home, life: readonly [number, number], wait: number): void {
    for (let i = 0; i < count * this.much; i++) {
      from(u);
      v.set(chance(-1, 1), chance(-0.4, 1), chance(-1, 1)).multiplyScalar(0.5);
      this.add(u, v, chance(...life), color, how, -99, home, Math.random() * wait);
    }
  }

  /** A ring that runs out over the floor. */
  ring(at: Vector3, count: number, color: Color, how: Manner, floor: number, speed: number, tall = 0.1): void {
    for (let i = 0; i < count * this.much; i++) {
      const turn = Math.random() * Math.PI * 2;
      n.set(Math.cos(turn), chance(-tall, tall), Math.sin(turn)).multiplyScalar(speed * chance(0.75, 1.1));
      this.add(at, n, chance(...how.life), color, how, floor);
    }
  }

  /** Once a frame, after everything new was added. */
  update(seconds: number, left: Vector3, right: Vector3): void {
    // A game that starts over starts its clock over, too.
    if (seconds < this.uniforms.time.value - 1) this.until = 0;
    this.ink.much = Math.min(1.5, this.much);
    this.ink.update(seconds);
    this.uniforms.time.value = seconds;
    this.uniforms.left.value.copy(left);
    this.uniforms.right.value.copy(right);
    if (this.fresh > 0) {
      const start = (this.next - this.fresh + MOST) % MOST;
      for (const p of this.parts) {
        if (start + this.fresh > MOST) {
          p.addUpdateRange(start * 4, (MOST - start) * 4);
          p.addUpdateRange(0, (start + this.fresh - MOST) * 4);
        } else p.addUpdateRange(start * 4, this.fresh * 4);
        p.needsUpdate = true;
      }
      this.fresh = 0;
    }
    this.geometry.instanceCount = this.used;
    this.mesh.visible = seconds < this.until;
  }
}
