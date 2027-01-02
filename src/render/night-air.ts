import { HalfFloatType, LinearFilter, Matrix3, NearestFilter, Vector2, Vector3, WebGLRenderTarget, type PerspectiveCamera, type RawShaderMaterial, type Texture, type WebGLRenderer } from 'three';
import type { Area } from '../content/area.ts';
import { AIR_PARS } from '../content/probes.ts';
import { Press } from '../lab/art/grow/surfaces.ts';
import { BLOCK_PARS, shared, sharedBlock } from './light.ts';
import { MILE_PARS, mileUniforms } from './mile-light.ts';
import { Smoke } from './smoke.ts';
import { Relit } from './relit.ts';

/** Between the bare picture and the lens: shadow where surfaces meet, and wet air that glows near every sign. Worked out at half size. */
export class NightAir {
  readonly whole = new WebGLRenderTarget(8, 8, { type: HalfFloatType, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter });
  private readonly half = new WebGLRenderTarget(8, 8, { type: HalfFloatType, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter });
  private readonly soft = new WebGLRenderTarget(8, 8, { type: HalfFloatType, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter });
  /** Both in the size of the picture, with edges where the picture has them: the glow and the shadow, and the smoke. */
  private readonly full = new WebGLRenderTarget(8, 8, { count: 2, type: HalfFloatType, depthBuffer: false, minFilter: NearestFilter, magFilter: NearestFilter });
  readonly smoke: Smoke;
  readonly relit: Relit;
  private readonly press: Press;
  private readonly eye;
  /** The light in the haze and the shading in corners, with half the work and with all of it. */
  private readonly looks: RawShaderMaterial[];
  /** The setting for Volumetric Lighting: 2 works it out at half the picture's size, 1 at a quarter, 0 at a quarter with half the steps. */
  private level = 2;
  private size = [0, 0];
  private readonly blur;
  private readonly rise;
  private readonly join;

  constructor(renderer: WebGLRenderer, color: Texture, depth: Texture) {
    this.press = new Press(renderer);
    this.smoke = new Smoke(renderer, depth);
    this.relit = new Relit(renderer, depth);
    this.eye = { depth: { value: depth }, turned: { value: new Matrix3() }, lens: { value: new Vector2() }, eye: { value: new Vector3() }, near: { value: 0.05 }, far: { value: 1500 }, tall: { value: 1 } };
    const place = /* glsl */ `
      uniform sampler2D depth; uniform mat3 turned; uniform vec2 lens; uniform vec3 eye; uniform float near, far, tall;
      float deep(float d) { return near * far / (far - d * (far - near)); }
      /** Where a pixel lies, as seen from the eye. In places of the city, hundreds of meters out, the last decimals are missing. */
      vec3 place(vec2 at, float d) { return turned * (vec3((at * 2.0 - 1.0) * lens, -1.0) * deep(d)); }
      /** The middle of a pixel of the depth, out of every second row and column. Half a picture's pixels lie right between two of them, and which one answers changes in bands over the screen, which drew stripes. */
      vec2 second(vec2 at) { vec2 many = vec2(textureSize(depth, 0)); return (floor(at * many * 0.5) * 2.0 + 0.5) / many; }`;
    // How many looks around for the shading in corners, and how many steps through the haze.
    const look = (taps: number, steps: number): RawShaderMaterial => Press.shader(/* glsl */ `out vec4 o; ${place}
      uniform highp sampler3D airR, airG, airB, grain; uniform float time;
      ${BLOCK_PARS}
      ${AIR_PARS}
      ${MILE_PARS}
      float noise(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
      void main() {
        vec2 s0 = second(u); float d = textureLod(depth, s0, 0.0).r;
        vec3 p = place(s0, d);
        float z = deep(d), turn = noise(gl_FragCoord.xy), shut = 0.0;
        if (z < 110.0) {
          vec2 px = 1.0 / vec2(textureSize(depth, 0));
          vec3 a = place(s0 + vec2(px.x, 0.0), textureLod(depth, s0 + vec2(px.x, 0.0), 0.0).r) - p, b = p - place(s0 - vec2(px.x, 0.0), textureLod(depth, s0 - vec2(px.x, 0.0), 0.0).r);
          vec3 c = place(s0 + vec2(0.0, px.y), textureLod(depth, s0 + vec2(0.0, px.y), 0.0).r) - p, e = p - place(s0 - vec2(0.0, px.y), textureLod(depth, s0 - vec2(0.0, px.y), 0.0).r);
          vec3 n = normalize(cross(dot(a, a) < dot(b, b) ? a : b, dot(c, c) < dot(e, e) ? c : e));
          float reach = clamp(0.16 * z, 0.1, 1.2), size = min(reach * tall / z, 0.28);
          for (int i = 0; i < ${taps}; i++) {
            float f = (float(i) + turn) / ${taps}.0, g = 6.2831853 * (float(i) * 0.618034 + turn * 7.0);
            vec2 at = second(u + vec2(cos(g), sin(g)) * f * size * vec2(px.x / px.y, 1.0));
            vec3 q = place(at, textureLod(depth, at, 0.0).r) - p;
            float l = length(q);
            shut += max(0.0, dot(q / max(l, 1e-4), n) - 0.08) * smoothstep(reach * 1.6, reach * 0.2, l);
          }
          shut = clamp(shut / ${taps}.0 * 2.3, 0.0, 0.95) * smoothstep(110.0, 60.0, z);
        }
        vec3 ray = p; float len = min(length(ray), 70.0); ray = normalize(ray);
        vec3 glow = vec3(0.0); float gone = 0.0, was = 0.0;
        for (int i = 0; i < ${steps}; i++) {
          float t = (float(i) + turn) / ${steps}.0, s = len * t * t, ds = s - was; was = s;
          vec3 at = eye + ray * s, q = airIn(at), from = airAt(at);
          vec3 inside = smoothstep(vec3(-0.12), vec3(0.03), q) * smoothstep(vec3(1.35), vec3(0.97), q);
          // Smog drifts past in banks, so the glow around a sign is never even.
          vec3 w = at * vec3(0.045, 0.08, 0.045) + vec3(time * 0.011, -time * 0.004, time * 0.007);
          float bank = textureLod(grain, w, 0.0).b * 0.7 + textureLod(grain, w * 2.7 + 0.4, 0.0).r * 0.5;
          float thick = 0.0085 * (0.25 + 2.0 * smoothstep(0.3, 0.85, bank));
          vec3 m = vec3(texture(airR, from).r, texture(airG, from).r, texture(airB, from).r) * inside.x * inside.y * inside.z * dayHow.y;
          // Out in the mile, every lamp stands in a cone of it.
          float out_ = mileOut(at.xz);
          if (out_ > 0.0 && at.y < 40.0) m += (mileAt(at.xz, 2.5) * 0.4 * (1.0 - smoothstep(5.0, 7.5, at.y)) + mileAt(at.xz, 5.0) * 0.5 * exp(-max(at.y, 0.0) / 11.0)) * out_;
          gone += thick * ds;
          glow += m * thick * ds * exp(-gone);
        }
        if (daySun.r > 0.0) {
          // Sun in the smog: the gaps between towers stand out as long soft beams.
          float long_ = min(length(p), 620.0), last = 0.0, near_ = max(dot(ray, dayWay), 0.0), dim = 0.0, beams = 0.0;
          for (int i = 0; i < 22; i++) {
            float t = (float(i) + turn) / 22.0, s = long_ * t * t, ds = s - last; last = s;
            vec3 at = eye + ray * s;
            float k = 0.0021 * dayHow.w * exp(-max(at.y, 0.0) / 120.0) * ds;
            dim += k;
            beams += k * exp(-dim) * dayShadow(at, vec3(0.0), 2.0);
          }
          glow += daySun * beams * (0.1 + 0.5 * pow(near_, 5.0) + 0.7 * pow(near_, 28.0));
        }
        o = vec4(max(glow, vec3(0.0)), 1.0 - shut);
      }`, { ...this.eye, ...mileUniforms, airR: shared.airR, airG: shared.airG, airB: shared.airB, grain: this.smoke.grain, time: shared.time });
    this.looks = [look(7, 12), look(14, 24)];
    for (const m of this.looks) m.uniformsGroups = [sharedBlock];
    this.blur = Press.shader(/* glsl */ `out vec4 o; ${place} uniform sampler2D from;
      void main() {
        vec2 px = 1.0 / vec2(textureSize(from, 0)); float z = deep(textureLod(depth, second(u), 0.0).r); vec4 sum = vec4(0.0); float all = 0.0;
        for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
          vec2 at = u + vec2(x, y) * px; float w = exp(-abs(deep(textureLod(depth, second(at), 0.0).r) - z) * 9.0 / z) + 1e-4;
          sum += w * textureLod(from, at, 0.0); all += w;
        }
        o = sum / all;
      }`, { ...this.eye, from: { value: this.half.texture } });
    // Every pixel takes what its neighbors at half size say, but only from those at its own depth. Otherwise a dark edge before a bright haze comes out in steps.
    this.rise = Press.shader(/* glsl */ `layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1; ${place} uniform sampler2D soft, smoke;
      vec4 near4(sampler2D from, float z) {
        ivec2 size = textureSize(from, 0), each = ivec2(vec2(textureSize(depth, 0)) / vec2(size) + 0.5);
        vec2 p = u * vec2(size) - 0.5, f = fract(p); ivec2 i = ivec2(floor(p));
        vec4 sum = vec4(0.0); float all = 0.0;
        for (int y = -1; y <= 2; y++) for (int x = -1; x <= 2; x++) {
          ivec2 at = clamp(i + ivec2(x, y), ivec2(0), size - 1);
          vec2 off = abs(vec2(x, y) - f);
          float d = deep(texelFetch(depth, at * each, 0).r);
          float w = (max(0.0, 1.6 - off.x) * max(0.0, 1.6 - off.y) + 1e-3) * (exp(-abs(d - z) * 14.0 / min(z, 60.0)) + 1e-5);
          sum += w * texelFetch(from, at, 0); all += w;
        }
        return sum / all;
      }
      void main() { float z = deep(textureLod(depth, u, 0.0).r); o0 = near4(soft, z); o1 = near4(smoke, z); }`, { ...this.eye, soft: { value: this.soft.texture }, smoke: { value: this.smoke.target.texture } });
    this.join = Press.shader(/* glsl */ `out vec4 o; uniform sampler2D from, soft, depth, smoke, relit;
      void main() {
        vec3 c = texture(from, u).rgb; vec4 s = texture(soft, u);
        if (!(dot(c, vec3(1.0)) < 1e4)) c = vec3(0.0);
        // Only your hands are left in the depth by now, and they are too close for any of this.
        if (texture(depth, u).r < 1.0) { o = vec4(c, 1.0); return; }
        // Where a power went off the gray is gone: what is there has its own color back, more light, and less of the haze.
        vec2 tone = texture(relit, u).rg;
        float k = tone.r;
        // Around an agent there is none of it left.
        if (tone.g > 0.003) {
          c = mix(c, vec3(dot(c, vec3(0.3, 0.6, 0.1))) * vec3(0.95, 0.98, 1.0), min(1.0, tone.g * 1.15));
          s.rgb = mix(s.rgb, vec3(dot(s.rgb, vec3(0.3, 0.6, 0.1))), tone.g);
        }
        if (k > 0.003) {
          float lit = dot(c, vec3(0.3, 0.6, 0.1));
          // What is full of color already, like a street in a red light, would turn into paint.
          float most = max(c.r, max(c.g, c.b)), dull = 1.0 - (most - min(c.r, min(c.g, c.b))) / max(most, 1e-4);
          dull = smoothstep(0.1, 0.7, dull);
          vec3 own = max(mix(vec3(lit), c, 1.0 + 1.9 * dull), vec3(0.0));
          c = mix(c, own * (1.25 + dull * (0.45 + 1.5 * exp(-lit * 9.0))) * vec3(1.06, 1.0, 0.95), k);
          s.rgb *= 1.0 - 0.55 * k; s.a = mix(s.a, 1.0, 0.55 * k);
        }
        float bright = dot(c, vec3(0.3, 0.6, 0.1));
        vec4 m = texture(smoke, u);
        o = vec4((c * mix(s.a, 1.0, smoothstep(0.7, 2.5, bright))) * (1.0 - m.a) + m.rgb + s.rgb, 1.0);
      }`, { from: { value: color }, soft: { value: this.full.textures[0] }, depth: { value: depth }, smoke: { value: this.full.textures[1] }, relit: { value: this.relit.target.texture } });
  }

  /** You are on another map, with other vents. */
  enter(area: Area): void {
    this.smoke.enter(area);
  }

  resize(width: number, height: number): void {
    this.whole.setSize(width, height);
    this.full.setSize(width, height);
    this.smoke.resize(width, height);
    this.relit.resize(width, height);
    this.size = [width, height];
    const by = this.level === 2 ? 1 : 2;
    for (const t of [this.half, this.soft]) t.setSize(Math.max(1, width >> by), Math.max(1, height >> by));
  }

  use(level: number): void {
    if (level === this.level) return;
    this.level = level;
    this.resize(this.size[0], this.size[1]);
  }

  /** After the world is drawn and before the hands are. */
  gather(camera: PerspectiveCamera): void {
    const { eye, press } = this;
    eye.turned.value.setFromMatrix4(camera.matrixWorld);
    eye.lens.value.set(1 / camera.projectionMatrix.elements[0], 1 / camera.projectionMatrix.elements[5]);
    eye.eye.value.setFromMatrixPosition(camera.matrixWorld);
    [eye.near.value, eye.far.value, eye.tall.value] = [camera.near, camera.far, camera.projectionMatrix.elements[5] / 2];
    press.run(this.looks[this.level === 0 ? 0 : 1], this.half);
    press.run(this.blur, this.soft);
    this.smoke.draw(camera);
    this.relit.draw(camera);
    press.run(this.rise, this.full);
  }

  /** After the hands. */
  lay(): WebGLRenderTarget {
    this.press.run(this.join, this.whole);
    return this.whole;
  }
}
