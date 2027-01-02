import { BufferAttribute, Color, DataTexture, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, Mesh, RedFormat, RepeatWrapping, ShaderMaterial, Vector3 } from 'three';
import { INK, type InkId } from '../content/inks.ts';
import { COVERS } from './light-lines.ts';

/** A lead, the same ink where it is thick, and a rare glint. */
export interface Hue { main: Color; near: Color; far: Color }
/** Too much light turns red to salmon and green to cream on the film, and violet needs more than any of them to be seen. */
const even = (c: Color): Color => c.multiplyScalar(Math.min(c.r, c.g, c.b) > 0.4 ? 1.2 : Math.min(1.5, 0.42 + 0.11 / (0.21 * c.r + 0.72 * c.g + 0.07 * c.b)));
/** How much light ink gives, so that its color is the same in a dark alley, where the eyes are wide open, and at noon. */
export const level = { value: 1 };
export const INKS = Object.fromEntries(Object.entries(INK).map(([k, [main, near, far]]) => [k, { main: even(new Color(main)), near: even(new Color(near)), far: even(new Color(far)) }])) as Record<InkId, Hue>;

const made = new Map<number, Hue>();
/** Any other color as ink: with all the gray taken out of it. */
export function inkOf(color: Color | number): Hue {
  const from = new Color(color), key = from.getHex();
  let h = made.get(key);
  if (h) return h;
  const { h: hue, s } = from.getHSL({ h: 0, s: 0, l: 0 });
  const of = (turn: number, light: number): Color => (s < 0.15 ? from.clone().multiplyScalar(light * 2) : new Color().setHSL((hue + turn + 1) % 1, 1, light));
  made.set(key, (h = { main: even(of(0, 0.5)), near: even(of(-0.03, 0.33)), far: even(of(0.07, 0.55)) }));
  return h;
}
/** Nearly always the lead. Three colors in equal shares look like sprinkles on a cake. */
export function drop(h: Hue): Color {
  const r = Math.random();
  return r < 0.8 ? h.main : r < 0.97 ? h.near : h.far;
}

/** Everything that floats is carried by the same air, so what lies side by side stays side by side and folds as one. */
export const FOLD = /* glsl */ `
  vec3 fold(vec3 p, float t) {
    vec3 q = p * 1.25 + vec3(0.0, -t * 0.5, t * 0.3);
    q += 0.8 * sin(q.yzx * 1.6 + vec3(1.3, 4.1, 2.2));
    return sin(q.yzx * 1.2 + vec3(0.0, 2.0, 4.0)) + 0.5 * sin(q.zxy * 2.7 + vec3(3.0, 1.0, 5.0));
  }`;

/** One way for ink to look. Widths in meters, times in seconds. */
interface Style {
  many: number; wide: number; grow: number; life: number; fold: number;
  /** How much slower its end is than its head, which makes it long. */
  tail: number;
  /** How many sparks fly with it, compared with before. */
  sparks: number;
}
export const STYLES: readonly Style[] = [
  { many: 0.95, wide: 0.052, grow: 1.9, life: 1.4, fold: 0.3, tail: 0.22, sparks: 0.3 },
  { many: 2.8, wide: 0.006, grow: 0.4, life: 1.1, fold: 0.34, tail: 0.12, sparks: 0.45 },
  { many: 1, wide: 0.026, grow: 0.2, life: 0.75, fold: 0.16, tail: 0.3, sparks: 0.8 },
];

/** Soft noise, 64 cells of 4 points each, and then again. Looked up, since every pixel of ink asks for it up to six times. */
function grain(): DataTexture {
  const [cells, fine] = [64, 4], wide = cells * fine;
  const at = Float32Array.from({ length: cells * cells }, (_, i) => ((Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1 + 1) % 1);
  const out = new Uint8Array(wide * wide), ease = (t: number): number => t * t * (3 - 2 * t);
  for (let y = 0; y < wide; y++) for (let x = 0; x < wide; x++) {
    const [i, j, u, v] = [Math.floor(x / fine), Math.floor(y / fine), ease((x % fine) / fine), ease((y % fine) / fine)];
    const of = (a: number, b: number): number => at[((j + b) % cells) * cells + ((i + a) % cells)];
    out[y * wide + x] = 255 * ((of(0, 0) * (1 - u) + of(1, 0) * u) * (1 - v) + (of(0, 1) * (1 - u) + of(1, 1) * u) * v);
  }
  const t = new DataTexture(out, wide, wide, RedFormat);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.minFilter = t.magFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}

const MOST = 900;
const PARTS = 30;
const NAMES = ['born', 'way', 'lead', 'deep', 'manner'] as const;
const [v, w] = [new Vector3(), new Vector3()];
const chance = (lo: number, hi: number): number => lo + Math.random() * (hi - lo);

/** Strands of ink. Each is written once, when it is born, and the card draws it out, folds it and wears it away. */
export class Ink {
  readonly mesh: Mesh;
  much = 1;
  private readonly parts: InstancedBufferAttribute[];
  private readonly geometry = new InstancedBufferGeometry();
  private readonly uniforms = { time: { value: 0 }, style: { value: 0 }, level, grain: { value: grain() } };
  private next = 0;
  private fresh = 0;
  /** How many of them were needed since the air was clear. */
  private used = 0;
  private until = 0;

  constructor() {
    const at: number[] = [], index: number[] = [];
    for (let i = 0; i <= PARTS; i++) at.push(-1, i / PARTS, 0, 1, i / PARTS, 0);
    for (let i = 0; i < PARTS; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    this.geometry.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
    this.geometry.setIndex(index);
    this.parts = NAMES.map((name) => {
      const part = new InstancedBufferAttribute(new Float32Array(MOST * 4), 4).setUsage(DynamicDrawUsage) as InstancedBufferAttribute;
      this.geometry.setAttribute(name, part);
      return part;
    });
    const drawn = new ShaderMaterial({
      ...COVERS, side: 2, uniforms: this.uniforms,
      vertexShader: /* glsl */ `
        // born: place, time. way: speed, life. lead: color, width. deep: color, a number of its own. manner: drag, fall, fold, tail.
        attribute vec4 born, way, lead, deep, manner;
        uniform float time;
        uniform int style;
        varying vec3 vLead, vDeep;
        varying vec4 vAt;
        varying float vMuch, vWide;
        ${FOLD}
        vec3 place(float t, float age) {
          float run = (1.0 - exp(-manner.x * age)) / manner.x;
          vec3 p = born.xyz + way.xyz * mix(manner.w, 1.0, t) * run;
          p.y -= 0.5 * manner.y * age * age;
          return p + fold(p + deep.w * 0.35, age) * manner.z * (1.0 - exp(-age * 2.6)) * (0.35 + 0.65 * t);
        }
        void main() {
          float age = time - born.w, k = age / way.w, t = position.y;
          if (age < 0.0 || k >= 1.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
          vec3 p = place(t, age);
          vec3 ahead = place(t + 0.04, age) - place(t - 0.04, age), eye = cameraPosition - p;
          float far = length(eye);
          vec3 side = cross(ahead, eye);
          side /= max(length(side), 1e-5);
          // Thin where it came from, full behind the head.
          float shape = style == 0 ? pow(max(0.0, sin(3.1416 * pow(t, 0.8))), 0.7) : style == 1 ? sin(3.1416 * t) : smoothstep(0.0, 0.75, t) * smoothstep(1.0, 0.93, t) + 0.1;
          // Young smoke is a thread, and it opens as it slows down.
          float wide = lead.w * shape * (style == 0 ? 0.2 + 0.8 * smoothstep(0.0, 0.45, k) : 1.0), least = far * 0.0011;
          vMuch = min(1.0, wide / least + 0.1) * smoothstep(0.0, 0.05, k) * smoothstep(0.3, 1.3, far) * smoothstep(2.0, style == 1 ? 5.0 : 13.0, far / max(wide, 1e-4));
          // Room for the glow.
          vWide = max(wide, least);
          p += side * position.x * vWide * (style == 1 ? 3.0 : 1.35);
          gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (p - cameraPosition), 1.0);
          vLead = lead.rgb;
          vDeep = deep.rgb;
          // Times its width, or the card would bend everything drawn on a piece that gets narrower.
          vAt = vec4(position.x * vWide, t * length(way.xyz) * (1.0 - manner.w) * (1.0 - exp(-manner.x * age)) / manner.x, deep.w, k);
        }`,
      fragmentShader: /* glsl */ `
        uniform int style;
        uniform float level;
        uniform sampler2D grain;
        varying vec3 vLead, vDeep;
        varying vec4 vAt;
        varying float vMuch, vWide;
        float soft2(vec2 p) { return texture2D(grain, p / 64.0).r; }
        void main() {
          float k = vAt.w, own = vAt.z * 61.0, x = vAt.x / vWide;
          vec3 c;
          float a;
          if (style == 1) {
            // A thread of light, its color all the way through.
            float d = abs(x), worn = smoothstep(k * 1.25 - 0.3, k * 1.25, soft2(vec2(own, vAt.y * 2.2)));
            float core = smoothstep(0.42, 0.24, d) * worn, glow = (1.0 - d) * (1.0 - d) * worn;
            a = core * (1.0 - 0.5 * k);
            c = vLead * (a + glow * 0.22 * (1.0 - k));
          } else {
            float bend = soft2(vec2(own, vAt.y * 1.1)) - 0.5;
            float q = x * 1.35 + bend * (style == 0 ? 0.9 : 0.45);
            float n = soft2(vec2(q * 2.1 + own, vAt.y * 2.0)) * 0.65 + soft2(vec2(q * 5.0 - own, vAt.y * 4.6)) * 0.35;
            float body = 1.0 - q * q;
            // Off the strand, and that is half of its card.
            if (body < -0.3) discard;
            if (style == 0) {
              // Smoke in water: dark where it is thick, and alight where it thins out.
              float thick = body * 0.95 + (n - 0.5) * 1.5 - mix(0.12, 1.15, k * (0.6 + 0.4 * k));
              a = smoothstep(0.0, 0.42, thick) * smoothstep(1.0, 0.75, abs(x));
              #ifdef SOLID
                c = vec3(0.0);
              #else
              float rim = a * (1.0 - smoothstep(0.1, 0.75, thick));
              float vein = pow(max(0.0, 1.0 - abs(2.0 * soft2(vec2(q * 2.6 + own * 3.0 + 3.2 * soft2(vec2(q * 1.3 + own, vAt.y * 1.5)), vAt.y * 1.1)) - 1.0)), 5.0);
              c = mix(vDeep * 0.3, vLead, clamp(rim * 1.5 + vein * 0.9, 0.0, 1.0)) * (0.8 + rim * 0.35 + vein * 0.5) * a;
              #endif
              a *= 0.86;
            } else {
              // Liquid: a sharp edge, one wet line of light, and it parts into drops.
              float thick = body * 0.9 + (n - 0.5) * 1.1 - mix(0.0, 1.05, k * k) - 0.08;
              a = smoothstep(0.0, 0.1, thick) * smoothstep(1.0, 0.9, abs(x));
              float wet = smoothstep(0.16, 0.0, abs(q + 0.34)) * smoothstep(0.35, 0.7, n);
              c = (mix(vDeep, vLead, smoothstep(0.05, 0.5, thick)) * 0.9 + vLead * wet * 1.5) * a;
            }
          }
          #ifdef SOLID
            if (a * vMuch < 0.4) discard;
          #endif
          gl_FragColor = vec4(c * level, a) * vMuch;
        }`,
    });
    this.mesh = new Mesh(this.geometry, drawn);
    // The haze of the street is laid over the picture by how far off things are. Without a depth of its own, ink would get all of it that lies between it and the wall behind.
    const solid = drawn.clone();
    Object.assign(solid, { uniforms: this.uniforms, defines: { SOLID: 1 }, depthWrite: true, colorWrite: false });
    const depth = new Mesh(this.geometry, solid);
    depth.frustumCulled = false;
    depth.renderOrder = 43;
    this.mesh.add(depth);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 41;
    this.mesh.visible = false;
  }

  get style(): Style {
    return STYLES[this.uniforms.style.value];
  }

  use(style: number): void {
    this.uniforms.style.value = style;
  }

  reset(): void {
    this.until = 0;
  }

  /** With nothing in the air it begins at the front again, so that the card only looks at what was used. */
  private front(): void {
    if (this.uniforms.time.value >= this.until) this.next = this.used = this.fresh = 0;
  }

  /** Where the next strand goes, for `dye`. */
  get mark(): number {
    this.front();
    return this.next;
  }

  /** Everything thrown since `mark` takes on another color, by `much` of the way. */
  dye(mark: number, h: Hue, much: number): void {
    for (let n = mark; n !== this.next; n = (n + 1) % MOST) {
      for (const [part, to] of [[this.parts[2], h.main], [this.parts[3], h.near]] as const) {
        const all = part.array as Float32Array, i = n * 4;
        all[i] += (to.r - all[i]) * much;
        all[i + 1] += (to.g - all[i + 1]) * much;
        all[i + 2] += (to.b - all[i + 2]) * much;
        part.addUpdateRange(i, 4);
        part.needsUpdate = true;
      }
    }
  }

  /** One strand. `tail` is how fast its end follows, and without it that's up to the style. */
  strand(at: Vector3, go: Vector3, h: Hue, o: { life?: number; size?: number; drag?: number; fall?: number; tail?: number; fold?: number; wait?: number } = {}): void {
    this.front();
    const s = this.style, i = this.next * 4, life = s.life * (o.life ?? 1) * chance(0.6, 1.2);
    this.next = (this.next + 1) % MOST;
    this.used = Math.max(this.used, this.next || MOST);
    this.fresh = Math.min(MOST, this.fresh + 1);
    const born = this.uniforms.time.value + (o.wait ?? 0);
    this.until = Math.max(this.until, born + life);
    const r = Math.random(), lead = r < 0.9 ? h.main : h.far;
    // A few broad ones among many thin ones.
    const size = s.wide * (o.size ?? 1) * (0.35 + 1.9 * Math.random() ** 3);
    const put = (n: number, x: number, y: number, z: number, q: number): void => (this.parts[n].array as Float32Array).set([x, y, z, q], i);
    put(0, at.x, at.y, at.z, born);
    put(1, go.x, go.y, go.z, life);
    put(2, lead.r, lead.g, lead.b, Math.min(s.wide * 3, size * (1 + s.grow * Math.random())));
    put(3, h.near.r, h.near.g, h.near.b, Math.random());
    put(4, o.drag ?? 3.4, o.fall ?? 0, s.fold * (o.fold ?? 1), o.tail ?? s.tail * chance(0.4, 1.4));
  }

  /** Out from one point to all sides, or around a `way`. `wide` is how far it opens there. */
  splash(at: Vector3, many: number, fast: number, h: Hue, o: { way?: Vector3; wide?: number; size?: number; life?: number } = {}): void {
    for (let n = Math.round(many * this.style.many * this.much + Math.random() * 0.99); n > 0; n--) {
      v.set(chance(-1, 1), chance(-0.7, 1), chance(-1, 1)).normalize();
      w.copy(at).addScaledVector(v, 0.05);
      if (o.way) v.multiplyScalar(o.wide ?? 0.5).add(o.way).normalize();
      this.strand(w, v.multiplyScalar(fast * chance(0.3, 1.15)), h, o);
    }
  }

  update(seconds: number): void {
    if (seconds < this.uniforms.time.value - 1) this.until = 0;
    this.uniforms.time.value = seconds;
    this.geometry.instanceCount = this.used;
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
    this.mesh.visible = seconds < this.until;
  }
}
