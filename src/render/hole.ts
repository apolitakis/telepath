import { AddEquation, Color, CustomBlending, HalfFloatType, InstancedBufferAttribute, InstancedBufferGeometry, BufferAttribute, LinearFilter, Mesh, OneFactor, OneMinusSrcAlphaFactor, Scene, ShaderMaterial, Uniform, Vector2, Vector3, Vector4, WebGLRenderTarget, ZeroFactor, type PerspectiveCamera, type Texture, type WebGLRenderer } from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { INKS, level } from './ink.ts';

/**
 * A black hole as one would look. Every pixel near it follows its ray of light step by step: what comes too close falls
 * in and stays black, what gets past is bent, and so the street behind it runs around it in a ring. The glowing disk
 * that turns around it is seen over its top and under its belly at once, for the same reason.
 *
 * It is drawn into the finished picture and not into the scene, since it needs to know what is behind it.
 */
export interface Hole {
  /** Its middle, and how large the black part is, in meters. With `hand` both are in the space of your hands. */
  at: Vector3;
  size: number;
  hand: boolean;
  /** How bright the disk is, how far out it goes from 0 to 1, and how many sparks go around. */
  bright: number;
  disk: number;
  sparks: number;
  /** What the disk turns around, and how far it has turned. */
  axis: Vector3;
  turn: number;
  seed: number;
}
/** Filled anew for every picture, like the smoke. */
export const holes: Hole[] = [];
/** As many at once. */
const MOST = 4;
/** Light is bent within so many times its size. */
const FIELD = 8.5;

const CORNER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }`;
const DEEP = /* glsl */ `
  uniform vec2 range;
  float deep(float d) { return range.x * range.y / (range.y - d * (range.y - range.x)); }`;

const SWARM = 260;
const at = new Vector3();

export class Holes {
  private readonly picture = new WebGLRenderTarget(8, 8, { type: HalfFloatType, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter });
  /** Where something stands in front of each of them. */
  private readonly front = new WebGLRenderTarget(8, 8, { depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter });
  private readonly from = new Uniform<Texture | null>(null);
  private readonly depth: Uniform<Texture>;
  private readonly range = new Uniform(new Vector2(0.05, 1500));
  private readonly far = new Uniform(new Vector4());
  private readonly soft = new Uniform(new Vector4());
  private readonly own = {
    middle: new Uniform(new Vector3()), axis: new Uniform(new Vector3(0, 1, 0)), view: new Uniform(new Vector2()), size: new Uniform(1), bright: new Uniform(1), disk: new Uniform(1), stride: new Uniform(1),
    turn: new Uniform(0), seed: new Uniform(0), hand: new Uniform(0), which: new Uniform(new Vector4()), bends: new Uniform(1), level,
    lead: new Uniform(INKS.orb.main), thick: new Uniform(INKS.orb.near), glint: new Uniform(INKS.orb.far), hot: new Uniform(new Color(1, 0.5, 0.16)), screen: new Uniform(new Vector2()),
  };
  private readonly look: FullScreenQuad;
  private readonly trace: FullScreenQuad;
  private readonly copy: FullScreenQuad;
  private readonly scene = new Scene();
  private readonly many: InstancedBufferGeometry;

  /** How long the steps are that light takes. Longer ones cost less, and the rim gets a little rough. */
  stride(to: number): void {
    this.own.stride.value = to;
  }

  constructor(depth: Texture) {
    this.depth = new Uniform(depth);
    const plain = { vertexShader: CORNER, depthTest: false, depthWrite: false };
    this.copy = new FullScreenQuad(new ShaderMaterial({ ...plain, uniforms: { from: this.from }, fragmentShader: 'uniform sampler2D from; varying vec2 vUv; void main() { gl_FragColor = texture2D(from, vUv); }' }));
    this.look = new FullScreenQuad(new ShaderMaterial({
      ...plain, uniforms: { depth: this.depth, range: this.range, far: this.far, soft: this.soft },
      fragmentShader: /* glsl */ `
        uniform sampler2D depth;
        uniform vec4 far, soft;
        varying vec2 vUv;
        ${DEEP}
        void main() { vec4 d = vec4(deep(texture2D(depth, vUv).r)); gl_FragColor = 1.0 - smoothstep(far - soft, far, d); }`,
    }));
    // Whether something is in front of it at this pixel. Your hands are for everything but what lies in them.
    const COVERED = /* glsl */ `
      uniform sampler2D depth, front;
      uniform vec4 which;
      uniform float hand;
      uniform vec2 screen;
      ${DEEP}
      float covered(float z) {
        vec2 u = gl_FragCoord.xy / screen;
        float d = texture2D(depth, u).r;
        if (hand > 0.5) return d < 1.0 && deep(d) < z ? 1.0 : 0.0;
        return d < 1.0 ? 1.0 : dot(texture2D(front, u), which);
      }`;
    const shared = { ...this.own, from: this.from, depth: this.depth, front: new Uniform(this.front.texture), range: this.range };
    this.trace = new FullScreenQuad(new ShaderMaterial({
      ...plain, uniforms: shared,
      fragmentShader: /* glsl */ `
        uniform sampler2D from;
        uniform vec3 middle, axis, lead, thick, glint, hot;
        uniform vec2 view;
        uniform float size, bright, disk, turn, seed, bends, level, stride;
        varying vec2 vUv;
        ${COVERED}
        float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float noise(vec2 p, float round_) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = mod(i.y, round_), b = mod(i.y + 1.0, round_);
          return mix(mix(hash(vec2(i.x, a)), hash(vec2(i.x + 1.0, a)), f.x), mix(hash(vec2(i.x, b)), hash(vec2(i.x + 1.0, b)), f.x), f.y);
        }
        /** Long threads, since what is farther in goes around faster. */
        float threads(float r, float turned) {
          float a = turned / 6.28319 + 2.0;
          return noise(vec2(r * 5.0 + seed, a * 7.0), 7.0) * 0.45 + noise(vec2(r * 13.0 - seed, a * 12.0), 12.0) * 0.35 + noise(vec2(r * 31.0, a * 18.0), 18.0) * 0.2;
        }
        vec4 glowing(vec3 p, vec3 way, vec3 u, vec3 v) {
          float outer = mix(2.2, 6.0, disk), r = length(p);
          if (r < 1.9 || r > outer) return vec4(0.0);
          float a = atan(dot(p, v), dot(p, u)), fast = 7.0 / (r * sqrt(r));
          // It would wind up forever, so two of it take turns.
          float k = fract(turn * 0.4), m = fract(turn * 0.4 + 0.5);
          float n = mix(threads(r, a + fast * (k - 0.5) * 2.5 + turn * 1.1), threads(r + 3.7, a + fast * (m - 0.5) * 2.5 + turn * 1.1), abs(2.0 * k - 1.0));
          float edge = smoothstep(1.9, 2.5, r) * smoothstep(outer, outer * 0.55, r);
          float body = smoothstep(0.3, 0.72, n * 0.75 + edge * 0.34);
          // What comes toward you is brighter.
          vec3 go = normalize(cross(axis, p));
          float toward = 1.0 - 0.55 * dot(go, way);
          float heat = smoothstep(4.2, 2.0, r);
          vec3 c = mix(thick * 0.8, lead * 1.5, smoothstep(0.25, 0.75, n + heat * 0.35));
          c = mix(c, hot * 2.6, heat * heat * smoothstep(0.42, 0.8, n));
          c += glint * pow(n, 7.0) * 3.0;
          float alpha = edge * mix(0.25, 0.96, body);
          return vec4(c * toward * toward * body * bright * level, 1.0) * alpha;
        }
        void main() {
          vec2 to = (vUv * 2.0 - 1.0) * view;
          vec3 way = normalize(vec3(to, -1.0));
          vec4 was = texture2D(from, vUv);
          float cover = covered(-middle.z);
          if (cover > 0.99) { gl_FragColor = was; return; }
          // In here it is 1 large, and in the middle.
          vec3 p = -middle / size;
          float b = dot(p, way), c = dot(p, p) - ${FIELD.toFixed(1)} * ${FIELD.toFixed(1)}, root = b * b - c;
          if (root <= 0.0) { gl_FragColor = was; return; }
          root = sqrt(root);
          if (-b + root <= 0.0) { gl_FragColor = was; return; }
          p += way * max(0.0, -b - root);
          vec3 v = way, u1 = normalize(cross(axis, vec3(0.31, 0.2, 0.93))), v1 = cross(axis, u1);
          vec3 h = cross(p, v);
          float h2 = dot(h, h), least = 99.0, gone = 0.0;
          vec4 sum = vec4(0.0);
          for (int i = 0; i < 56; i++) {
            if (float(i) * stride > 56.0) break;
            float r = length(p);
            least = min(least, r);
            if (r < 1.0) { gone = 1.0; break; }
            if (r > ${FIELD.toFixed(1)} && dot(p, v) > 0.0) break;
            float dt = clamp(r * 0.14, 0.08, 0.9) * stride;
            // Softly nothing at the edge of the field, or one would see where it ends.
            float pull = smoothstep(${FIELD.toFixed(1)}, ${(FIELD * 0.35).toFixed(1)}, r);
            v += -1.5 * h2 * p / (r * r * r * r * r) * dt * pull;
            vec3 next = p + v * dt;
            float one = dot(p, axis), two = dot(next, axis);
            if (one * two < 0.0) {
              vec4 g = glowing(mix(p, next, one / (one - two)), normalize(v), u1, v1);
              sum += g * (1.0 - sum.a);
            }
            p = next;
          }
          // What is behind it, where the bent ray ends up.
          v = normalize(v);
          vec3 hits = middle + (p + v * 9.0 * bends) * size;
          vec2 seen = hits.xy / max(0.02 * size, -hits.z) / view * 0.5 + 0.5;
          seen = 1.0 - abs(1.0 - mod(seen, 2.0));
          vec3 back = texture2D(from, seen).rgb;
          // At the field's rim nothing is bent, and the two pictures meet there.
          float off = length(cross(-middle / size, way)) / ${FIELD.toFixed(1)};
          back = mix(back, was.rgb, smoothstep(0.86, 1.0, off));
          // Light gets lost near it, and the very last to get out makes one thin bright ring.
          back *= mix(0.3, 1.0, smoothstep(0.22, 0.75, off));
          float rim = exp(-pow((least - 1.5) / 0.1, 2.0)) * (1.0 - gone);
          back += (hot * 1.9 + lead * 0.6) * rim * bright * level * 0.8;
          // And a breath of its color in the air around it.
          back += lead * bright * level * 0.16 * exp(-off * 7.0) * (0.4 + 0.6 * disk);
          vec3 color = sum.rgb + (1.0 - sum.a) * back * (1.0 - gone);
          gl_FragColor = vec4(mix(color, was.rgb, cover), 1.0);
        }`,
    }));
    // Sparks that fall around it, closer and faster, until they are gone.
    this.many = new InstancedBufferGeometry();
    this.many.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), 3));
    this.many.setIndex([0, 1, 2, 2, 1, 3]);
    this.many.setAttribute('luck', new InstancedBufferAttribute(Float32Array.from({ length: SWARM * 4 }, () => Math.random()), 4));
    const swarm = new Mesh(this.many, new ShaderMaterial({
      uniforms: shared, transparent: true, depthTest: false, depthWrite: false, side: 2, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
      vertexShader: /* glsl */ `
        attribute vec4 luck;
        uniform vec3 middle, axis, lead, thick, glint;
        uniform float size, turn, bright, level, seed;
        varying vec2 vAt;
        varying vec4 vPaint;
        varying float vFar;
        vec3 place(float k, vec3 n, vec3 u, vec3 v) {
          // A spiral: slow far out, and a blur at the end.
          float r = mix(6.5 + 3.0 * luck.z, 1.25, pow(k, 0.75));
          float a = luck.w * 6.283 + 9.0 * pow(k, 1.7) + k * 4.0;
          return (u * cos(a) + v * sin(a)) * r + n * sin(a * 2.0 + luck.x * 9.0) * 0.1 * r;
        }
        void main() {
          float k = fract(turn * (0.3 + 0.5 * luck.x) + luck.y + seed);
          // Most go with the disk, and the rest wherever they like.
          vec3 any = normalize(vec3(luck.x - 0.5, luck.y - 0.5, luck.z - 0.5) + 1e-3);
          vec3 n = normalize(mix(axis, any, luck.w < 0.55 ? 0.25 : 0.95)), u = normalize(cross(n, vec3(0.2, 0.31, 0.93))), v = cross(n, u);
          vec3 p = place(k, n, u, v), q = place(min(1.0, k + 0.012 + 0.02 * luck.z), n, u, v);
          vec3 a = middle + p * size, b = middle + q * size, eye = normalize(a);
          vec3 ahead = b - a;
          float much = length(ahead);
          float thin = size * (0.028 + 0.075 * pow(luck.z, 4.0)) * smoothstep(0.0, 0.12, k), least = -a.z * 0.0009;
          vec3 side = normalize(cross(ahead, eye)) * max(thin, least) * 2.4;
          vec3 at = a + ahead * (position.y * 0.5 + 0.5) + side * position.x + normalize(ahead) * position.y * max(thin, least) * 1.5;
          gl_Position = projectionMatrix * vec4(at, 1.0);
          // Behind the black part nobody sees it.
          vec3 m = middle / size + p;
          float off = length(cross(middle / size, normalize(m)));
          float hides = dot(p, normalize(middle)) > 0.0 && off < 2.5 ? 0.0 : 1.0;
          float light = hides * min(1.0, thin / least + 0.2) * smoothstep(0.0, 0.1, k) * smoothstep(1.0, 0.9, k) * min(1.0, bright);
          vec3 c = luck.x < 0.72 ? lead : luck.x < 0.9 ? glint : thick;
          vPaint = vec4(c * level * (1.0 + 0.9 * k), light);
          vAt = position.xy;
          vFar = -a.z;
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vAt;
        varying vec4 vPaint;
        varying float vFar;
        ${COVERED}
        void main() {
          float d = dot(vAt, vAt);
          if (d > 1.0 || vPaint.a <= 0.0 || covered(vFar) > 0.5) discard;
          float tube = smoothstep(0.24, 0.07, d), glow = (1.0 - d) * (1.0 - d) * 0.2;
          gl_FragColor = vec4(vPaint.rgb * (tube + glow), tube * 0.9) * vPaint.a;
        }`,
    }));
    swarm.frustumCulled = false;
    this.scene.add(swarm);
    this.scene.matrixAutoUpdate = false;
  }

  resize(width: number, height: number): void {
    this.picture.setSize(width, height);
    this.front.setSize(width, height);
  }

  /** After the world is drawn and before your hands are, while its depth is still there. */
  behind(r: WebGLRenderer, camera: PerspectiveCamera): void {
    const list = holes.slice(0, MOST);
    if (!list.some((h) => !h.hand)) return;
    this.range.value.set(camera.near, camera.far);
    this.far.value.fromArray([0, 1, 2, 3].map((i) => (list[i] && !list[i].hand ? -at.copy(list[i].at).applyMatrix4(camera.matrixWorldInverse).z : 0)));
    // The street in front of it goes under softly, or its edge would be one straight line across the picture.
    this.soft.value.fromArray([0, 1, 2, 3].map((i) => Math.max(0.05, (list[i]?.size ?? 0) * 2.2)));
    r.setRenderTarget(this.front);
    this.look.render(r);
  }

  /** The picture with all of them in it. `bends` is the setting for bent pictures. */
  draw(r: WebGLRenderer, whole: WebGLRenderTarget, camera: PerspectiveCamera, hands: PerspectiveCamera, bends: number): WebGLRenderTarget {
    if (holes.length === 0) return whole;
    const { picture, own } = this, { width, height } = picture;
    this.from.value = whole.texture;
    picture.scissorTest = false;
    r.setRenderTarget(picture);
    this.copy.render(r);
    own.screen.value.set(width, height);
    own.bends.value = bends;
    holes.slice(0, MOST).forEach((h, i) => {
      const eye = h.hand ? hands : camera, tall = Math.tan((eye.fov * Math.PI) / 360), { size } = h;
      const middle = own.middle.value.copy(h.at).applyMatrix4(eye.matrixWorldInverse), far = middle.length();
      if (size <= 0 || (middle.z > 0 && far > size * FIELD) || size / far < 0.0008) return;
      this.range.value.set(eye.near, eye.far);
      own.view.value.set(tall * eye.aspect, tall);
      own.axis.value.copy(h.axis).transformDirection(eye.matrixWorldInverse);
      own.which.value.set(+(i === 0), +(i === 1), +(i === 2), +(i === 3));
      Object.assign(own.size, { value: size });
      own.bright.value = h.bright;
      own.disk.value = h.disk;
      own.turn.value = h.turn;
      own.seed.value = h.seed;
      own.hand.value = h.hand ? 1 : 0;
      // Only where its light can be. Close by that is everywhere.
      const wide = far > size * FIELD * 1.05 && middle.z < 0 ? Math.min(3, (size * FIELD) / Math.sqrt(far * far - size * size * FIELD * FIELD) * 1.25) : 99;
      const [x, y] = [middle.x / Math.max(1e-3, -middle.z), middle.y / Math.max(1e-3, -middle.z)].map((v, k) => v / own.view.value.getComponent(k));
      const [rx, ry] = [wide / own.view.value.x, wide / own.view.value.y];
      const [x0, y0, x1, y1] = [x - rx, y - ry, x + rx, y + ry].map((v, k) => Math.round((Math.max(-1, Math.min(1, v)) * 0.5 + 0.5) * (k % 2 ? height : width)));
      if (x1 <= x0 || y1 <= y0) return;
      picture.scissor.set(x0, y0, x1 - x0, y1 - y0);
      picture.scissorTest = true;
      r.setRenderTarget(picture);
      this.trace.render(r);
      picture.scissorTest = false;
      r.setRenderTarget(picture);
      this.many.instanceCount = Math.round(SWARM * Math.min(1, h.sparks));
      if (this.many.instanceCount > 0) r.render(this.scene, eye);
    });
    return picture;
  }
}
