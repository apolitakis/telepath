import { NearestFilter, ShaderMaterial, Uniform, WebGLRenderTarget, type IUniform, type Texture, type WebGLRenderer } from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const CORNER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }`;
/** Both passes cut the picture into the same squares, as every video file does: 18 pixels wide on a screen 1080 high. */
const SQUARES = /* glsl */ `
  uniform float much, seconds;
  varying vec2 vUv;
  float dice(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float cloud(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(dice(i), dice(i + vec2(1, 0)), f.x), mix(dice(i + vec2(0, 1)), dice(i + vec2(1, 1)), f.x), f.y);
  }
  float cellOf(vec2 size) { return floor(max(5.0, size.y / 60.0)); }`;
/** How often a second the lost squares move on, like a film that stutters. */
const RATE = 30;

/**
 * A video call about to drop. Squares lose touch with the picture and go on moving what they last showed, lines tear
 * sideways, colors come apart. It only runs while something is wrong, and changes place by place and never all at once,
 * so that the screen doesn't flash.
 */
export class Breaking {
  /** What the lost squares show. Its fourth number says which ones are lost. */
  private held = [0, 1].map(() => new WebGLRenderTarget(1, 1, { depthBuffer: false, minFilter: NearestFilter, magFilter: NearestFilter }));
  private readonly now: IUniform = new Uniform(null);
  private readonly past: IUniform = new Uniform(null);
  private readonly much = new Uniform(0);
  private readonly seconds = new Uniform(0);
  private readonly fresh = new Uniform(1);
  private readonly losing: FullScreenQuad;
  private readonly showing: FullScreenQuad;
  private beat = -1;

  constructor() {
    const { now, past, much, seconds, fresh } = this;
    const uniforms = { now, past, much, seconds, fresh };
    this.losing = new FullScreenQuad(new ShaderMaterial({
      uniforms, vertexShader: CORNER, depthTest: false, depthWrite: false,
      fragmentShader: /* glsl */ `
        uniform sampler2D now, past;
        uniform float fresh;
        ${SQUARES}
        void main() {
          vec2 size = vec2(textureSize(past, 0));
          float cell = cellOf(size);
          vec2 square = floor(gl_FragCoord.xy / cell), field = floor(square / 7.0);
          // Lost squares come in clouds with ragged edges.
          float where = cloud(square * 0.13 + floor(seconds * 2.2) * 5.7) * 0.72 + dice(square + floor(seconds * 9.0) * 3.1) * 0.28;
          bool lost = fresh < 0.5 && where > mix(0.86, 0.2, much);
          // What was there goes on moving the way it did, each part of the picture its own way.
          float turn = floor(seconds * 1.1 + dice(field) * 4.0);
          vec2 way = vec2(dice(field + turn * 2.3) - 0.5, (dice(field + turn * 4.1 + 9.0) - 0.72) * 0.7);
          vec2 from = (gl_FragCoord.xy - floor(way * cell * (0.45 + much * 1.1))) / size;
          vec3 c = lost ? texture2D(past, clamp(from, 0.0, 1.0)).rgb : texture2D(now, vUv).rgb;
          // And its colors run away, since nothing sets them right any more.
          if (lost) c += (vec3(dice(square + 1.7), dice(square + 5.3), dice(square + 8.9)) - 0.5) * 0.05 * much;
          gl_FragColor = vec4(clamp(c, 0.0, 1.0), lost ? 1.0 : 0.0);
        }`,
    }));
    this.showing = new FullScreenQuad(new ShaderMaterial({
      uniforms, vertexShader: CORNER, depthTest: false, depthWrite: false,
      fragmentShader: /* glsl */ `
        uniform sampler2D now, past;
        ${SQUARES}
        void main() {
          vec2 size = vec2(textureSize(past, 0));
          float cell = cellOf(size), beat = floor(seconds * 11.0);
          vec2 square = floor(gl_FragCoord.xy / cell);
          // Lines tear off to the side, a few at a time.
          float band = floor(vUv.y * 54.0), wide = floor(vUv.y * 9.0);
          float torn = step(1.0 - much * 0.3, dice(vec2(band, beat))) * step(0.45, dice(vec2(wide, beat + 31.0)));
          vec2 at = vUv + vec2((dice(vec2(band, beat + 7.0)) - 0.5) * 0.2 * much * torn, 0.0);
          // Some squares have only a few numbers left: first four by four of them, then one.
          float poor = dice(square * 1.3 + floor(seconds * 7.0));
          if (poor < much * 0.45) {
            float grain = poor < much * much * 0.16 ? cell : cell / 4.0;
            at += ((floor(gl_FragCoord.xy / grain) + 0.5) * grain - gl_FragCoord.xy) / size;
          }
          float split = (0.0015 + 0.011 * much) * much * (0.5 + dice(vec2(wide, beat)));
          vec3 c = vec3(texture2D(now, at + vec2(split, 0.0)).r, texture2D(now, at).g, texture2D(now, at - vec2(split, 0.0)).b);
          vec4 kept = texture2D(past, vUv);
          if (kept.a > 0.5) c = kept.rgb;
          // The waves that squares are put together from show in the worst ones.
          if (poor > 1.0 - much * 0.3) {
            vec2 in_ = fract(gl_FragCoord.xy / cell);
            vec2 n = 1.0 + floor(vec2(dice(square + beat), dice(square + beat + 3.0)) * 4.0);
            c *= 1.0 + cos(3.14159 * n.x * in_.x) * cos(3.14159 * n.y * in_.y) * 0.55 * much;
            c += cos(3.14159 * n.x * in_.x) * cos(3.14159 * n.y * in_.y) * 0.05 * much;
          }
          // Slabs of the picture never arrive, and the one next to them stands in. A few stay empty.
          vec2 slab = vec2(floor(square.x / 9.0 + dice(vec2(floor(square.y / 3.0), 2.0)) * 4.0), floor(square.y / 3.0));
          float miss = dice(slab + floor(seconds * 3.5) * 17.0);
          if (miss < much * much * 0.3) c = texture2D(now, vec2(vUv.x, (floor(square.y / 3.0) * 3.0 * cell + 1.0) / size.y)).rgb;
          if (miss < (much - 0.5) * 0.13 && dice(square * vec2(0.0, 1.0) + slab + beat) > 0.35) c *= 0.06;
          gl_FragColor = vec4(c, 1.0);
        }`,
    }));
  }

  /** Draws `picture` onto the screen. `much` is above 0. */
  draw(r: WebGLRenderer, picture: Texture, much: number, seconds: number, width: number, height: number): void {
    const [a] = this.held;
    if (a.width !== width || a.height !== height) {
      for (const t of this.held) t.setSize(width, height);
      this.beat = -1;
    }
    this.now.value = picture;
    this.much.value = Math.min(1, much);
    this.seconds.value = seconds % 1000;
    const beat = Math.floor(seconds * RATE);
    if (beat !== this.beat) {
      // After a while without trouble, what is held is from another time.
      this.fresh.value = this.beat < 0 || Math.abs(beat - this.beat) > RATE / 4 ? 1 : 0;
      this.beat = beat;
      this.past.value = this.held[0].texture;
      r.setRenderTarget(this.held[1]);
      this.losing.render(r);
      this.held.reverse();
    }
    this.past.value = this.held[0].texture;
    r.setRenderTarget(null);
    this.showing.render(r);
  }
}
