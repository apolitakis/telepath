import {
  AdditiveBlending, Color, DepthTexture, HalfFloatType, LinearFilter, ShaderMaterial, Uniform, Vector2, Vector4, WebGLRenderTarget,
  type IUniform, type PerspectiveCamera, type Scene, type WebGLRenderer,
} from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import type { Settings } from '../app/settings.ts';
import type { Look } from '../content/looks.ts';

const STEPS = 6;
const CORNER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }`;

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
    /** Eyes open wider in dim rooms. */
    open: new Uniform(1),
  };
  private much = 1;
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
          vec3 c = min(texture2D(from, vUv + at * texel).rgb, vec3(24.0));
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
      uniforms: { from: new Uniform(this.frame.texture), glow: new Uniform(this.steps[0].texture), ...this.mood },
      vertexShader: CORNER, depthTest: false, depthWrite: false,
      fragmentShader: /* glsl */ `
        uniform sampler2D from;
        uniform sampler2D glow;
        uniform vec3 tint, dark, bright;
        uniform vec4 ink;
        uniform float glows, edge, bend, time, listen, flash, saturation, open;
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
        void main() {
          vec2 off = vUv - 0.5;
          float wide = float(textureSize(from, 0).x) / float(textureSize(from, 0).y);
          vec2 round_ = off * vec2(wide, 1.0);
          float rim = smoothstep(0.32, 0.95, length(round_));
          vec2 at = vUv + bend * rim * 0.05 * vec2(noise(vUv * 5.0 + time * 0.7) - 0.5, noise(vUv * 5.0 + 9.0 - time * 0.6) - 0.5);
          vec2 texel = 1.0 / vec2(textureSize(from, 0));
          vec3 c = texture2D(from, at).rgb;
          // A touch of contrast between neighbors.
          vec3 around = texture2D(from, at + vec2(texel.x, 0.0)).rgb + texture2D(from, at - vec2(texel.x, 0.0)).rgb + texture2D(from, at + vec2(0.0, texel.y)).rgb + texture2D(from, at - vec2(0.0, texel.y)).rgb;
          c = max(c + clamp((c - around * 0.25) * 0.25, vec3(-0.06), vec3(0.06)), vec3(0.0));
          c *= open;
          float light = dot(c, vec3(0.25, 0.6, 0.15));
          // Listening drains the world a little, so that thoughts stand out. What glows stays.
          c = mix(c, mix(vec3(light), c, 0.35) * vec3(0.5, 0.56, 0.7), listen * smoothstep(2.2, 0.9, light));
          c += texture2D(glow, at).rgb * open * glows * (1.0 + listen * 0.6);
          light = dot(c, vec3(0.25, 0.6, 0.15));
          // Shadows lean to violet and lights to warm, which is most of what painters do with sun.
          c *= mix(dark, bright, smoothstep(0.0, 0.45, light));
          c = max(vec3(0.0), mix(vec3(light), c, saturation));
          float veil = edge * smoothstep(0.35, 1.05, length(round_) + (noise(round_ * 3.0 + time * 0.25) - 0.5) * 0.35);
          c = mix(c, tint * (0.25 + light), clamp(veil, 0.0, 0.85));
          c += flash * (0.35 + 0.65 * rim);
          c = fold(c);
          if (ink.z > 0.0) {
            // Ink runs in from the side the danger is on.
            float side = dot(normalize(off + 1e-5), normalize(ink.xy + 1e-5));
            float reach = length(round_) + (noise(round_ * 7.0 + 3.0) - 0.5) * 0.24 + (noise(round_ * 23.0) - 0.5) * 0.08;
            float wet = smoothstep(1.12 - ink.z * 0.62, 1.2 - ink.z * 0.62, reach + side * 0.2 * ink.w);
            c = mix(c, vec3(0.012, 0.01, 0.03), wet);
          }
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
          gl_FragColor.rgb += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
        }`,
    }));
  }

  /** The look's own colors. */
  wear(grade: Look['grade']): void {
    this.mood.dark.value.setRGB(...(grade?.dark ?? [0.95, 0.94, 1.14]));
    this.mood.bright.value.setRGB(...(grade?.light ?? [1.02, 1, 0.97]));
    this.mood.saturation.value = grade?.saturation ?? 1.12;
    this.much = grade?.glow ?? 1;
  }

  use(settings: Settings): void {
    this.mood.glows.value = [0.08, 0.16, 0.34][settings.glow] * this.much;
  }

  resize(width: number, height: number): void {
    this.frame.setSize(width, height);
    this.steps.forEach((t, i) => t.setSize(Math.max(1, width >> (i + 1)), Math.max(1, height >> (i + 1))));
  }

  render(scene: Scene, camera: PerspectiveCamera, over: Scene | null, overCamera: PerspectiveCamera): void {
    const r = this.renderer;
    r.setRenderTarget(this.frame);
    r.render(scene, camera);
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
    let source = this.frame;
    for (const target of this.steps) {
      this.first.value = source === this.frame ? 1 : 0;
      this.pass(this.down, source, target);
      source = target;
    }
    for (let i = STEPS - 1; i > 0; i--) this.pass(this.up, this.steps[i], this.steps[i - 1]);
    r.setRenderTarget(null);
    this.last.render(r);
    r.autoClear = autoClear;
  }

  private pass(quad: FullScreenQuad, from: WebGLRenderTarget, to: WebGLRenderTarget): void {
    this.from.value = from.texture;
    this.texel.value.set(1 / from.width, 1 / from.height);
    this.renderer.setRenderTarget(to);
    quad.render(this.renderer);
  }
}
