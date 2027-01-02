import {
  AdditiveBlending, Color, DepthTexture, HalfFloatType, LinearFilter, ShaderMaterial, Uniform, Vector2, Vector3, Vector4, WebGLRenderTarget,
  type IUniform, type PerspectiveCamera, type Scene, type WebGLRenderer,
} from 'three';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import type { Area } from '../content/area.ts';
import type { Settings } from '../app/settings.ts';
import type { Look } from '../content/looks.ts';
import { holes, Holes } from './hole.ts';
import { warps } from './lucid.ts';
import { NightAir } from './night-air.ts';
import { Breaking } from './signal.ts';

const STEPS = 6;
/** As many places can bend the air at once. */
const WARPS = 20;
const seen = new Vector3();
const CORNER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }`;

/** Sets how often each pixel of a picture is looked at while it is drawn, by the setting for MSAA. The picture is made anew for it. */
export function sampled(target: WebGLRenderTarget, msaa: number): void {
  const samples = [0, 2, 4][msaa];
  if (target.samples === samples) return;
  target.samples = samples;
  target.dispose();
}

/**
 * What happens to the picture after the scene is drawn. The brightest parts bleed light, colors roll off softly
 * instead of clipping, and what a feeling does to your eyes happens at the edges, never in the middle.
 */
export class Finish {
  private readonly renderer: WebGLRenderer;
  /** Brighter than white is allowed in here, which is what makes a glow possible. */
  readonly frame = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4, depthTexture: new DepthTexture(1, 1) });
  private readonly steps = Array.from({ length: STEPS }, () => new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false }));
  private readonly from: IUniform = new Uniform(null);
  private readonly texel = new Uniform(new Vector2());
  private readonly first = new Uniform(1);
  private readonly whole: IUniform = new Uniform(this.frame.texture);
  readonly mood = {
    glows: new Uniform(0.16),
    /** A feeling at the edge of the eyes: its color, and how far in it reaches. */
    tint: new Uniform(new Color(1, 1, 1)),
    edge: new Uniform(0),
    /** Danger is ink that creeps in from where it comes from: x and y on screen from the middle, how much, how dark. */
    ink: new Uniform(new Vector4()),
    /** Bent edges: how strongly, and time. */
    bend: new Uniform(0),
    time: new Uniform(0),
    /** 0 the world as it is, 1 only thoughts in color. */
    listen: new Uniform(0),
    flash: new Uniform(0),
    saturation: new Uniform(1.12),
    /** What dark and light parts lean to. */
    dark: new Uniform(new Color(0.95, 0.94, 1.14)),
    bright: new Uniform(new Color(1.02, 1, 0.97)),
    /** How much light falls on the film at night, and 0 by day. */
    film: new Uniform(0),
    /** Where air bends the picture: place on screen, how wide, how strongly. A ring has a width below 0. */
    warps: new Uniform(Array.from({ length: WARPS }, () => new Vector4())),
    /** How far time has slowed down. */
    slow: new Uniform(0),
    /** Eyes open wider in dim rooms. */
    open: new Uniform(1),
  };
  private much = 1;
  /** How badly the picture breaks up, 0 to 1. At 0 it costs nothing. */
  broken = 0;
  private breaking: Breaking | null = null;
  /** The picture as the screen would show it, before its last steps are smoothed, and after. */
  private readonly shown = [0, 1].map(() => new WebGLRenderTarget(1, 1, { depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter }));
  private readonly smooth = new SMAAPass();
  private readonly shrink: FullScreenQuad;
  /** 0 as it comes, 1 smoothed, 2 drawn larger and smoothed. */
  private edges = 1;
  /** How much larger than the screen it is drawn. */
  get larger(): number {
    return this.edges > 1 ? 1.5 : 1;
  }
  private readonly holes = new Holes(this.frame.depthTexture!);
  private bends = 1;
  private air: NightAir | null = null;
  private area: Area | null = null;
  private readonly down: FullScreenQuad;
  private readonly up: FullScreenQuad;
  private readonly last: FullScreenQuad;

  constructor(renderer: WebGLRenderer) {
    this.renderer = renderer;
    for (const t of [this.frame, ...this.steps]) t.texture.minFilter = t.texture.magFilter = LinearFilter;
    const uniforms = { from: this.from, texel: this.texel, first: this.first };
    this.down = new FullScreenQuad(new ShaderMaterial({
      uniforms, vertexShader: CORNER, depthTest: false, depthWrite: false,
      fragmentShader: /* glsl */ `
        uniform sampler2D from;
        uniform vec2 texel;
        uniform float first;
        varying vec2 vUv;
        vec3 take(vec2 at) {
          vec3 c = texture2D(from, vUv + at * texel).rgb;
          // A pixel that is no number would glow as the brightest lamp there is, over half the picture.
          if (!(dot(c, c) < 1e12)) return vec3(0.0);
          c = min(c, vec3(24.0));
          float light = max(c.r, max(c.g, c.b));
          float over = clamp(light - 1.0, 0.0, 0.6);
          return mix(c, c * max(over * over, light - 1.3) / max(light, 1e-4), first);
        }
        void main() {
          vec3 c = take(vec2(0.0)) * 4.0;
          c += take(vec2(-1.0, -1.0)) + take(vec2(1.0, -1.0)) + take(vec2(-1.0, 1.0)) + take(vec2(1.0, 1.0));
          gl_FragColor = vec4(c / 8.0, 1.0);
        }`,
    }));
    this.up = new FullScreenQuad(new ShaderMaterial({
      uniforms, vertexShader: CORNER, depthTest: false, depthWrite: false, transparent: true, blending: AdditiveBlending,
      fragmentShader: /* glsl */ `
        uniform sampler2D from;
        uniform vec2 texel;
        varying vec2 vUv;
        void main() {
          vec3 c = vec3(0.0);
          for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
            c += texture2D(from, vUv + vec2(x, y) * texel).rgb * float((2 - abs(x)) * (2 - abs(y))) / 16.0;
          }
          gl_FragColor = vec4(c * 0.85, 1.0);
        }`,
    }));
    this.last = new FullScreenQuad(new ShaderMaterial({
      uniforms: { from: this.whole, glow: new Uniform(this.steps[0].texture), hands: new Uniform(this.frame.depthTexture), ...this.mood },
      vertexShader: CORNER, depthTest: false, depthWrite: false,
      fragmentShader: /* glsl */ `
        uniform sampler2D from;
        uniform sampler2D glow, hands;
        uniform vec3 tint, dark, bright;
        uniform vec4 ink, warps[${WARPS}];
        uniform float film, glows, edge, bend, time, listen, flash, saturation, open, slow;
        varying vec2 vUv;

        float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
        }
        /** Leaves ordinary colors as painted, and folds what is too bright back under white without losing its hue. */
        vec3 fold(vec3 c) {
          const float start = 0.72;
          float peak = max(c.r, max(c.g, c.b));
          if (peak < start) return c;
          float room = 1.0 - start;
          float now = 1.0 - room * room / (peak + room - start);
          c *= now / peak;
          return mix(c, vec3(now), 1.0 - 1.0 / (0.16 * (peak - now) + 1.0));
        }
        /** Stephen Hill's fit of the curve that cinema film has. */
        vec3 filmed(vec3 c) {
          c = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * c;
          c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081);
          return clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * c, 0.0, 1.0);
        }
        void main() {
          vec2 off = vUv - 0.5;
          float wide = float(textureSize(from, 0).x) / float(textureSize(from, 0).y);
          vec2 round_ = off * vec2(wide, 1.0);
          float rim = smoothstep(0.32, 0.95, length(round_));
          vec2 at = vUv + bend * rim * 0.05 * vec2(noise(vUv * 5.0 + time * 0.7) - 0.5, noise(vUv * 5.0 + 9.0 - time * 0.6) - 0.5);
          for (int i = 0; i < ${WARPS}; i++) {
            vec4 w = warps[i];
            if (w.w == 0.0) break;
            vec2 to = (vUv - w.xy) * vec2(wide, 1.0);
            float far = length(to) / abs(w.z);
            if (far > 1.25 || far < 0.001) continue;
            // A ring has one steep edge, a lens has ripples in it.
            float push_ = w.z < 0.0 ? -exp(-pow((far - 0.86) / 0.13, 2.0)) * sign(far - 0.86 + 0.3) : sin(far * 15.7 - time * 30.0) * pow(max(0.0, 1.0 - far), 1.5) * smoothstep(0.0, 0.2, far);
            at += normalize(to) / vec2(wide, 1.0) * push_ * w.w;
          }
          // The air is behind your hands, and they don't end up in it either. Only they are left in this depth.
          if (min(texture2D(hands, vUv).r, texture2D(hands, at).r) < 1.0) at = vUv;
          vec2 texel = 1.0 / vec2(textureSize(from, 0));
          vec3 c = texture2D(from, at).rgb;
          if (!(dot(c, c) < 1e12)) c = vec3(0.0);
          // In slow time the colors of light come in one after another at the rim.
          float split = slow * 0.0065 * dot(round_, round_);
          if (split > 0.0) c = vec3(texture2D(from, at - off * split * 2.0).r, c.g, texture2D(from, at + off * split * 2.0).b);
          // A touch of contrast between neighbors.
          vec3 around = texture2D(from, at + vec2(texel.x, 0.0)).rgb + texture2D(from, at - vec2(texel.x, 0.0)).rgb + texture2D(from, at + vec2(0.0, texel.y)).rgb + texture2D(from, at - vec2(0.0, texel.y)).rgb;
          c = max(c + clamp((c - around * 0.25) * 0.25, vec3(-0.06), vec3(0.06)), vec3(0.0));
          c *= open;
          float light = dot(c, vec3(0.25, 0.6, 0.15));
          // Listening drains the world a little, so that thoughts stand out. What glows stays.
          c = mix(c, mix(vec3(light), c, 0.35) * vec3(0.5, 0.56, 0.7), listen * smoothstep(2.2, 0.9, light));
          // And what has no light of its own goes green and still, like an old screen.
          float gray = dot(c, vec3(0.25, 0.6, 0.15));
          c = mix(c, mix(vec3(gray), c, 0.62) * vec3(0.74, 1.08, 0.86), slow * smoothstep(3.0, 0.6, gray));
          c += texture2D(glow, at).rgb * open * glows * (1.0 + listen * 0.6);
          light = dot(c, vec3(0.25, 0.6, 0.15));
          // Shadows lean to violet and lights to warm, which is most of what painters do with sun.
          c *= mix(dark, bright, smoothstep(0.0, 0.45, light));
          c = max(vec3(0.0), mix(vec3(light), c, saturation));
          float veil = edge * smoothstep(0.35, 1.05, length(round_) + (noise(round_ * 3.0 + time * 0.25) - 0.5) * 0.35);
          c = mix(c, tint * (0.25 + light), clamp(veil, 0.0, 0.85));
          c += flash * (0.35 + 0.65 * rim);
          c = film > 0.0 ? filmed(c * film * (1.0 - 0.22 * rim)) : fold(c);
          if (ink.z > 0.0) {
            // Ink runs in from the side the danger is on.
            float side = dot(normalize(off + 1e-5), normalize(ink.xy + 1e-5));
            float reach = length(round_) + (noise(round_ * 7.0 + 3.0) - 0.5) * 0.24 + (noise(round_ * 23.0) - 0.5) * 0.08;
            float wet = smoothstep(1.12 - ink.z * 0.62, 1.2 - ink.z * 0.62, reach + side * 0.2 * ink.w);
            c = mix(c, vec3(0.012, 0.01, 0.03), wet);
          }
          gl_FragColor = vec4(c, 1.0);
          gl_FragColor = sRGBTransferOETF(gl_FragColor);
          gl_FragColor.rgb += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
        }`,
    }));
    // Nine soft looks at a larger picture, so that lines thinner than a pixel stay whole.
    this.shrink = new FullScreenQuad(new ShaderMaterial({
      uniforms: { from: new Uniform(this.shown[1].texture) }, vertexShader: CORNER, depthTest: false, depthWrite: false,
      fragmentShader: /* glsl */ `
        uniform sampler2D from;
        varying vec2 vUv;
        void main() {
          vec2 px = 0.75 / vec2(textureSize(from, 0));
          vec3 c = texture2D(from, vUv).rgb * 4.0;
          for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) if (x != 0 || y != 0) c += texture2D(from, vUv + vec2(x, y) * px).rgb * (x == 0 || y == 0 ? 2.0 : 1.0);
          gl_FragColor = vec4(c / 16.0, 1.0);
        }`,
    }));
    this.smooth.clear = true;
    // Dark against a little less dark is most of this city, so it has to notice less than the usual contrast.
    (Reflect.get(this.smooth, '_materialEdges') as ShaderMaterial).defines.SMAA_THRESHOLD = '0.035';
  }

  /** The look's own colors. */
  wear(grade: Look['grade']): void {
    this.mood.dark.value.setRGB(...(grade?.dark ?? [0.95, 0.94, 1.14]));
    this.mood.bright.value.setRGB(...(grade?.light ?? [1.02, 1, 0.97]));
    this.mood.saturation.value = grade?.saturation ?? 1.12;
    this.much = grade?.glow ?? 1;
    this.mood.film.value = grade?.film ?? 0;
    if (grade && !this.air) {
      this.air = new NightAir(this.renderer, this.frame.texture, this.frame.depthTexture!);
      this.air.resize(this.frame.width, this.frame.height);
      if (this.area) this.air.enter(this.area);
    }
  }

  /** Steam and mist are where the map has them. */
  enter(area: Area): void {
    if (this.area === area) return;
    this.area = area;
    this.air?.enter(area);
  }

  use(settings: Settings): void {
    this.air?.smoke.use(settings.smoke);
    this.air?.use(settings.air);
    sampled(this.frame, settings.msaa);
    this.air?.relit.use(settings.color);
    this.edges = settings.edges;
    this.mood.glows.value = [0.08, 0.16, 0.34][settings.glow] * this.much;
  }

  resize(width: number, height: number): void {
    this.frame.setSize(width, height);
    this.air?.resize(width, height);
    this.holes.resize(width, height);
    for (const t of this.shown) t.setSize(width, height);
    this.smooth.setSize(width, height);
    this.steps.forEach((t, i) => t.setSize(Math.max(1, width >> (i + 1)), Math.max(1, height >> (i + 1))));
  }

  /** `much` is the setting for bent pictures, 0 to about 2. */
  warp(camera: PerspectiveCamera, much: number): void {
    this.bends = much;
    const list = this.mood.warps.value;
    let n = 0;
    const tall = 2 * Math.tan((camera.fov * Math.PI) / 360);
    // The strongest first, for when there are more than fit.
    for (const w of much > 0 ? warps.toSorted((p, q) => q.much - p.much) : []) {
      if (n === WARPS) break;
      seen.copy(w.at).applyMatrix4(camera.matrixWorldInverse);
      const far = -seen.z;
      if (far < 0.15) continue;
      const wide = Math.min(3, w.wide / (far * tall));
      if (wide < 0.004) continue;
      seen.applyMatrix4(camera.projectionMatrix);
      list[n++].set(seen.x * 0.5 + 0.5, seen.y * 0.5 + 0.5, w.ring ? -wide : wide, Math.min(0.05, wide * 0.16) * w.much * much);
    }
    if (n < WARPS) list[n].w = 0;
  }

  render(scene: Scene, camera: PerspectiveCamera, over: Scene | null, overCamera: PerspectiveCamera): void {
    const r = this.renderer;
    r.setRenderTarget(this.frame);
    r.render(scene, camera);
    const air = this.mood.film.value > 0 ? this.air : null;
    air?.gather(camera);
    this.holes.behind(r, camera);
    if (air || holes.length > 0) r.setRenderTarget(this.frame);
    if (over) {
      // Hands are drawn after the world, so they never poke into a wall.
      const autoClear = r.autoClear;
      r.autoClear = false;
      r.clearDepth();
      r.render(over, overCamera);
      r.autoClear = autoClear;
    }
    const autoClear = r.autoClear;
    r.autoClear = false;
    const whole = this.holes.draw(r, air?.lay() ?? this.frame, camera, overCamera, this.bends);
    this.whole.value = whole.texture;
    let source = whole;
    for (const target of this.steps) {
      this.first.value = source === whole ? 1 : 0;
      this.pass(this.down, source, target);
      source = target;
    }
    for (let i = STEPS - 1; i > 0; i--) this.pass(this.up, this.steps[i], this.steps[i - 1]);
    const breaks = this.broken > 0;
    r.setRenderTarget(this.edges > 0 || breaks ? this.shown[0] : null);
    this.last.render(r);
    if (this.edges > 0) {
      this.smooth.renderToScreen = this.edges === 1 && !breaks;
      this.smooth.render(r, this.shown[1], this.shown[0], 0, false);
    }
    if (breaks) {
      const { width, height } = this.shown[0], k = 1 / this.larger;
      (this.breaking ??= new Breaking()).draw(r, this.shown[this.edges > 0 ? 1 : 0].texture, this.broken, this.mood.time.value, Math.round(width * k), Math.round(height * k));
    } else if (this.edges > 1) {
      r.setRenderTarget(null);
      this.shrink.render(r);
    }
    r.autoClear = autoClear;
  }

  private pass(quad: FullScreenQuad, from: WebGLRenderTarget, to: WebGLRenderTarget): void {
    this.from.value = from.texture;
    this.texel.value.set(1 / from.width, 1 / from.height);
    this.renderer.setRenderTarget(to);
    quad.render(this.renderer);
  }
}
