import { AdditiveBlending, DepthTexture, HalfFloatType, LinearFilter, Matrix3, NearestFilter, UnsignedIntType, Vector2, Vector3, WebGLRenderTarget, type IUniform, type Mesh, type PerspectiveCamera, type Scene, type ShaderMaterial, type WebGLRenderer } from 'three';
import { FIELD_READ } from './light.ts';
import { KEY, shared } from './skin.ts';
import { Press } from './surfaces.ts';

/** The air between the towers: GLSL with a function `airAt` that says how much light is in it at a place, and the uniforms it reads. */
export interface Air { parts: string; uniforms: Record<string, IUniform> }
const CORNER_AIR = (): Air => ({
  parts: /* glsl */ `${FIELD_READ} ${KEY}
      vec3 airAt(vec3 at) {
        vec3 m = texture(field0, fieldAt(at)).rgb * smoothstep(52.0, 40.0, at.y);
        // The lamp's own cone, cut by whatever hangs or stands in it.
        vec3 kt = keyAt - at; float k2 = dot(kt, kt), kd = kt.y / sqrt(k2);
        if (kd > 0.24 && k2 < 300.0) m += keyColor * kd * smoothstep(0.24, 0.42, kd) / (12.566 * max(k2, 0.25)) * keyOpen(at, 1);
        return m * exp(-max(at.y, 0.0) / 34.0);
      }`,
  uniforms: { field0: shared.field0, field1: shared.field1, field2: shared.field2, keyAt: shared.keyAt, keyColor: shared.keyColor, toKey: shared.toKey, keyStill: shared.keyStill, keyMoving: shared.keyMoving },
});

/** From the bare picture to what a camera would have caught: shadow in corners, air that glows near signs, light that bleeds in the lens. */
export class Finish {
  private readonly press: Press;
  private readonly renderer: WebGLRenderer;
  private readonly picture = new WebGLRenderTarget(8, 8, { type: HalfFloatType, samples: 4, depthTexture: new DepthTexture(8, 8, UnsignedIntType) });
  private readonly half = new WebGLRenderTarget(8, 8, { type: HalfFloatType, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter });
  private readonly soft = new WebGLRenderTarget(8, 8, { type: HalfFloatType, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter });
  private readonly whole = new WebGLRenderTarget(8, 8, { type: HalfFloatType, depthBuffer: false });
  private readonly steps = Array.from({ length: 7 }, () => new WebGLRenderTarget(8, 8, { type: HalfFloatType, depthBuffer: false }));
  private readonly eye = { depth: { value: this.picture.depthTexture }, turned: { value: new Matrix3() }, lens: { value: new Vector2() }, eye: { value: new Vector3() }, seconds: { value: 0 }, near: { value: 0.05 }, far: { value: 1500 }, tall: { value: 1 } };
  private readonly look;
  private readonly blur;
  private readonly join;
  private readonly down;
  private readonly add;
  private readonly show;

  constructor(renderer: WebGLRenderer, air = CORNER_AIR()) {
    this.renderer = renderer;
    this.press = new Press(renderer);
    this.picture.depthTexture!.minFilter = this.picture.depthTexture!.magFilter = NearestFilter;
    const place = /* glsl */ `
      uniform sampler2D depth; uniform mat3 turned; uniform vec2 lens; uniform vec3 eye; uniform float seconds, near, far, tall;
      float deep(float d) { return near * far / (far - d * (far - near)); }
      /** Where a pixel lies, as seen from the eye. In places of the city, hundreds of meters out, the last decimals are missing and corners get striped shadows. */
      vec3 place(vec2 at, float d) { return turned * (vec3((at * 2.0 - 1.0) * lens, -1.0) * deep(d)); }
      /** The middle of a pixel of the depth, out of every second row and column. Half a picture's pixels lie right between two of them, and which one answers changes in bands over the screen. */
      vec2 second(vec2 at) { vec2 many = vec2(textureSize(depth, 0)); return (floor(at * many * 0.5) * 2.0 + 0.5) / many; }`;
    this.look = Press.shader(/* glsl */ `out vec4 o; ${place} ${air.parts}
      float noise(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
      void main() {
        vec2 s0 = second(u); float d = textureLod(depth, s0, 0.0).r;
        vec3 p = place(s0, d);
        float z = deep(d), turn = noise(gl_FragCoord.xy);
        // Shadow where surfaces meet: how much of the half-sphere nearby is taken.
        float shut = 0.0;
        if (z < 120.0) {
          vec2 px = 1.0 / vec2(textureSize(depth, 0));
          vec3 a = place(s0 + vec2(px.x, 0.0), textureLod(depth, s0 + vec2(px.x, 0.0), 0.0).r) - p, b = p - place(s0 - vec2(px.x, 0.0), textureLod(depth, s0 - vec2(px.x, 0.0), 0.0).r);
          vec3 c = place(s0 + vec2(0.0, px.y), textureLod(depth, s0 + vec2(0.0, px.y), 0.0).r) - p, e = p - place(s0 - vec2(0.0, px.y), textureLod(depth, s0 - vec2(0.0, px.y), 0.0).r);
          vec3 n = normalize(cross(dot(a, a) < dot(b, b) ? a : b, dot(c, c) < dot(e, e) ? c : e));
          float reach = clamp(0.16 * z, 0.1, 1.2), size = min(reach * tall / z, 0.28);
          for (int i = 0; i < 14; i++) {
            float f = (float(i) + turn) / 14.0, g = 6.2831853 * (float(i) * 0.618034 + turn * 7.0);
            vec2 at = second(u + vec2(cos(g), sin(g)) * f * size * vec2(px.x / px.y, 1.0));
            vec3 q = place(at, textureLod(depth, at, 0.0).r) - p;
            float l = length(q);
            shut += max(0.0, dot(q / max(l, 1e-4), n) - 0.08) * smoothstep(reach * 1.6, reach * 0.2, l);
          }
          shut = clamp(shut / 14.0 * 2.3, 0.0, 0.95) * smoothstep(120.0, 60.0, z);
        }
        // The air itself, thick with drizzle and kitchen steam, lit by whatever is near.
        vec3 ray = p; float len = min(length(ray), 78.0); ray = normalize(ray);
        vec3 glow = vec3(0.0); float gone = 0.0, was = 0.0;
        for (int i = 0; i < 26; i++) {
          float t = (float(i) + turn) / 26.0, s = len * t * t, ds = s - was; was = s;
          vec3 at = eye + ray * s;
          gone += 0.0036 * exp(-max(at.y, 0.0) / 34.0) * ds;
          glow += airAt(at) * 0.0036 * ds * exp(-gone);
        }
        o = vec4(glow * 1.5, 1.0 - shut);
      }`, { ...this.eye, ...air.uniforms });
    this.blur = Press.shader(/* glsl */ `out vec4 o; ${place} uniform sampler2D from;
      void main() {
        vec2 px = 1.0 / vec2(textureSize(from, 0)); float z = deep(textureLod(depth, second(u), 0.0).r); vec4 sum = vec4(0.0); float all = 0.0;
        for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
          vec2 at = u + vec2(x, y) * px; float w = exp(-abs(deep(textureLod(depth, second(at), 0.0).r) - z) * 9.0 / z) + 1e-4;
          sum += w * textureLod(from, at, 0.0); all += w;
        }
        o = sum / all;
      }`, { ...this.eye, from: { value: this.half.texture } });
    this.join = Press.shader(/* glsl */ `out vec4 o; uniform sampler2D from, soft;
      void main() {
        vec3 c = texture(from, u).rgb; vec4 s = texture(soft, u);
        c /= 1.0 - min(max(c.r, max(c.g, c.b)), 0.985);
        if (!(dot(c, vec3(1.0)) < 1e4)) c = vec3(0.0);
        float bright = dot(c, vec3(0.3, 0.6, 0.1));
        o = vec4(c * mix(s.a, 1.0, smoothstep(0.7, 2.5, bright)) + s.rgb, 1.0);
      }`, { from: { value: this.picture.texture }, soft: { value: this.soft.texture } });
    this.down = Press.shader(/* glsl */ `out vec4 o; uniform sampler2D from; uniform float first;
      vec4 g(float x, float y) { vec4 c = textureLod(from, u + vec2(x, y) / vec2(textureSize(from, 0)), 0.0); return min(c, vec4(60.0)); }
      float w(vec4 c) { return mix(1.0, 1.0 / (1.0 + max(c.r, max(c.g, c.b))), first); }
      void main() {
        vec4 s = vec4(0.0); float all = 0.0; vec4 c;
        #define G(x, y, k) c = g(x, y); { float q = k * w(c); s += c * q; all += q; }
        G(-1., -1., .125) G(1., -1., .125) G(-1., 1., .125) G(1., 1., .125) G(0., 0., .125)
        G(-2., -2., .03125) G(2., -2., .03125) G(-2., 2., .03125) G(2., 2., .03125) G(0., -2., .0625) G(0., 2., .0625) G(-2., 0., .0625) G(2., 0., .0625)
        o = s / all;
      }`, { from: { value: null }, first: { value: 1 as number } });
    this.add = Press.shader(/* glsl */ `out vec4 o; uniform sampler2D from; uniform float much;
      void main() {
        vec2 px = 1.0 / vec2(textureSize(from, 0)); vec3 s = vec3(0.0);
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) s += textureLod(from, u + vec2(x, y) * px, 0.0).rgb * float((2 - abs(x)) * (2 - abs(y))) / 16.0;
        o = vec4(s * much, 1.0);
      }`, { from: { value: null }, much: { value: 1 } }, AdditiveBlending);
    this.show = Press.shader(/* glsl */ `out vec4 o; uniform sampler2D from, bleed; uniform float seconds;
      vec3 film(vec3 c) {
        // Stephen Hill's fit of the film curve that cinemas use.
        c = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * c;
        c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081);
        return clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * c, 0.0, 1.0);
      }
      void main() {
        vec2 q = u - 0.5; float r = dot(q, q);
        vec3 c = texture(from, u).rgb;
        c.r = texture(from, u + q * r * 0.0035).r; c.b = texture(from, u - q * r * 0.0035).b;
        c = mix(c, texture(bleed, u).rgb, 0.085);
        c *= 1.0 - 0.55 * r;
        c = film(c * 3.2);
        float grain = fract(sin(dot(gl_FragCoord.xy + fract(seconds) * 91.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
        c = pow(c, vec3(1.0 / 2.2));
        c += grain * 0.022 * (1.0 - 0.7 * dot(c, vec3(0.33)));
        o = vec4(c, 1.0);
      }`, { from: { value: this.whole.texture }, bleed: { value: this.steps[0].texture }, seconds: this.eye.seconds });
  }

  /** How often each pixel's edges are looked at: 0, 4 or 8. */
  smooth(samples: number): void {
    if (this.picture.samples === samples) return;
    this.picture.samples = samples;
    this.picture.dispose();
  }

  resize(width: number, height: number): void {
    [width, height] = [Math.round(width), Math.round(height)];
    this.picture.setSize(width, height);
    this.whole.setSize(width, height);
    const [w, h] = [Math.max(1, width >> 1), Math.max(1, height >> 1)];
    this.half.setSize(w, h);
    this.soft.setSize(w, h);
    this.steps.forEach((s, i) => s.setSize(Math.max(2, width >> (i + 1)), Math.max(2, height >> (i + 1))));
    (shared.pixels.value as Vector2).set(width, height);
  }

  draw(scene: Scene, camera: PerspectiveCamera, seconds: number): void {
    const { renderer, press, eye } = this;
    renderer.setRenderTarget(this.picture);
    renderer.clear();
    // The city brings its own uniforms, so everything is told by name.
    this.squeeze(scene, 1);
    renderer.render(scene, camera);
    this.squeeze(scene, 0);
    eye.turned.value.setFromMatrix4(camera.matrixWorld);
    eye.lens.value.set(camera.projectionMatrixInverse.elements[0], camera.projectionMatrixInverse.elements[5]);
    eye.eye.value.setFromMatrixPosition(camera.matrixWorld);
    [eye.near.value, eye.far.value, eye.tall.value, eye.seconds.value] = [camera.near, camera.far, camera.projectionMatrix.elements[5] / 2, seconds];
    press.run(this.look, this.half);
    press.run(this.blur, this.soft);
    press.run(this.join, this.whole);
    const { from, first } = this.down.uniforms;
    this.steps.forEach((s, i) => {
      from.value = i ? this.steps[i - 1].texture : this.whole.texture;
      first.value = i ? 0 : 1;
      press.run(this.down, s);
    });
    const auto = renderer.autoClear;
    renderer.autoClear = false;
    for (let i = this.steps.length - 2; i >= 0; i--) {
      this.add.uniforms.from.value = this.steps[i + 1].texture;
      this.add.uniforms.much.value = 0.9;
      press.run(this.add, this.steps[i]);
    }
    renderer.autoClear = auto;
    // Seven sizes were added up. Bring them back to one.
    press.run(this.show, null);
  }

  private squeeze(scene: Scene, on: number): void {
    scene.traverse((o) => {
      const { uniforms } = ((o as Mesh).material ?? {}) as Partial<ShaderMaterial>;
      if (uniforms) (uniforms.squeeze ??= { value: 0 }).value = on;
    });
  }

  dispose(): void {
    for (const t of [this.picture, this.half, this.soft, this.whole, ...this.steps]) t.dispose();
  }
}
