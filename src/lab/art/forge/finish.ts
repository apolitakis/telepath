import {
  DepthTexture, GLSL3, HalfFloatType, LinearFilter, Matrix4, Mesh, NearestFilter, NoBlending, OrthographicCamera, PlaneGeometry, ShaderMaterial, UnsignedIntType, Vector2, Vector3, WebGLRenderTarget,
  type IUniform, type PerspectiveCamera, type Scene, type Texture, type WebGLRenderer,
} from 'three';
import { HAZE } from './glsl.ts';

const quad = new Mesh(new PlaneGeometry(2, 2));
const flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
const VERTEX = 'out vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const picture = (): WebGLRenderTarget => new WebGLRenderTarget(8, 8, { type: HalfFloatType, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter });
const pass = (fragmentShader: string, uniforms: Record<string, IUniform>): ShaderMaterial =>
  new ShaderMaterial({ glslVersion: GLSL3, vertexShader: VERTEX, fragmentShader: `in vec2 at; layout(location = 0) out vec4 color;\n${fragmentShader}`, uniforms, depthTest: false, depthWrite: false, blending: NoBlending });

/** From the drawn scene to the screen: haze, glow around lamps, and how a camera would write it down. */
export class Finish {
  private readonly scene = new WebGLRenderTarget(8, 8, { type: HalfFloatType, samples: 4 });
  private readonly hazy = picture();
  private readonly small = Array.from({ length: 7 }, picture);
  private readonly large = Array.from({ length: 6 }, picture);
  private readonly haze: ShaderMaterial;
  private readonly down = pass(/* glsl */ `
    uniform sampler2D from; uniform vec2 px; uniform bool first;
    vec3 get(vec2 o) { vec3 c = texture(from, at + o * px).rgb; return first ? min(c, vec3(60.0)) : c; }
    float calm(vec3 c) { return first ? 1.0 / (1.0 + max(c.r, max(c.g, c.b))) : 1.0; }
    void main() {
      vec3 sum = vec3(0.0); float all = 0.0;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        vec3 c = get(vec2(x, y) * 1.5);
        float w = (2.0 - abs(float(x))) * (2.0 - abs(float(y))) * calm(c);
        sum += c * w; all += w;
      }
      color = vec4(sum / all, 1.0);
    }`, { from: { value: null }, px: { value: new Vector2() }, first: { value: false } });
  private readonly up = pass(/* glsl */ `
    uniform sampler2D from, under; uniform vec2 px; uniform float keep;
    void main() {
      vec3 sum = vec3(0.0);
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) sum += texture(from, at + vec2(x, y) * px).rgb * (2.0 - abs(float(x))) * (2.0 - abs(float(y))) / 16.0;
      color = vec4(texture(under, at).rgb + sum * keep, 1.0);
    }`, { from: { value: null }, under: { value: null }, px: { value: new Vector2() }, keep: { value: 1 } });
  private readonly last: ShaderMaterial;

  constructor(shared: Record<string, IUniform>) {
    const depth = new DepthTexture(8, 8, UnsignedIntType);
    depth.minFilter = depth.magFilter = NearestFilter;
    this.scene.depthTexture = depth;
    this.haze = pass(`${HAZE}
      uniform sampler2D from, depth; uniform mat4 back; uniform vec3 eye;
      void main() {
        float z = texture(depth, at).r;
        vec4 p = back * vec4(vec3(at, z) * 2.0 - 1.0, 1.0);
        vec3 to = p.xyz / p.w;
        vec3 c = texture(from, at).rgb;
        if (z > 0.999999) { vec3 d = normalize(to - eye); color = vec4(skyGlow(vec3(d.x, max(d.y, 0.02), d.z)) + lampHaze(eye, d, 140.0), 1.0); return; }
        color = vec4(throughHaze(c, eye, to), 1.0);
      }`, { ...shared, from: { value: this.scene.texture }, depth: { value: depth }, back: { value: new Matrix4() }, eye: { value: new Vector3() } });
    this.last = pass(/* glsl */ `
      uniform sampler2D from, glow; uniform float time, exposure; uniform vec2 px;
      vec3 agx(vec3 c) {
        // AgX by Troy Sobotka, in the fit by Benjamin Wrensch.
        const mat3 a = mat3(0.842479062253094, 0.0423282422610123, 0.0423756549057051, 0.0784335999999992, 0.878468636469772, 0.0784336, 0.0792237451477643, 0.0791661274605434, 0.879142973793104);
        const mat3 b = mat3(1.19687900512017, -0.0528968517574562, -0.0529716355144438, -0.0980208811401368, 1.15190312990417, -0.0980434501171241, -0.0990297440797205, -0.0989611768448433, 1.15107367264116);
        c = a * max(c, 1e-9);
        c = clamp((log2(c) + 12.47393) / 16.5, 0.0, 1.0);
        vec3 x2 = c * c, x4 = x2 * x2;
        c = 15.5 * x4 * x2 - 40.14 * x4 * c + 31.96 * x4 - 6.868 * x2 * c + 0.4298 * x2 + 0.1191 * c - 0.00232;
        // More contrast and color than its plain look: night, wet, neon.
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = pow(max(c, 0.0), vec3(1.16));
        l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = l + 1.22 * (c - l);
        return clamp(b * c, 0.0, 1.0);
      }
      float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      void main() {
        vec2 o = at - 0.5;
        vec2 far = o * dot(o, o) * 0.0045;
        vec3 c = vec3(texture(from, at - far).r, texture(from, at).g, texture(from, at + far).b);
        // A little sharper, without halos around lamps.
        vec3 round = (texture(from, at + vec2(px.x, 0.0)).rgb + texture(from, at - vec2(px.x, 0.0)).rgb + texture(from, at + vec2(0.0, px.y)).rgb + texture(from, at - vec2(0.0, px.y)).rgb) * 0.25;
        c += clamp((c - round) * 0.35, -0.12 * c, 0.12 * c);
        c = mix(c, texture(glow, at).rgb, 0.075);
        c *= exposure * (1.0 - 0.55 * dot(o, o));
        c = agx(c);
        float g = hash(gl_FragCoord.xy + fract(time * 7.3) * 311.0) + hash(gl_FragCoord.xy * 1.7 + fract(time * 5.1) * 173.0) - 1.0;
        color = vec4(c + g * 0.013 * (1.1 - c), 1.0);
      }`, { from: { value: this.hazy.texture }, glow: { value: this.large[0].texture }, time: { value: 0 }, exposure: { value: 2.6 }, px: { value: new Vector2() } });
  }

  resize(width: number, height: number): void {
    this.scene.setSize(width, height);
    this.hazy.setSize(width, height);
    this.last.uniforms.px.value.set(1 / width, 1 / height);
    this.small.forEach((t, i) => t.setSize(Math.max(2, width >> (i + 1)), Math.max(2, height >> (i + 1))));
    this.large.forEach((t, i) => t.setSize(Math.max(2, width >> (i + 1)), Math.max(2, height >> (i + 1))));
  }

  private run(renderer: WebGLRenderer, m: ShaderMaterial, to: WebGLRenderTarget | null): void {
    quad.material = m;
    renderer.setRenderTarget(to);
    renderer.render(quad, flat);
  }

  draw(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, seconds: number): void {
    renderer.setRenderTarget(this.scene);
    renderer.clear();
    renderer.render(scene, camera);
    this.haze.uniforms.back.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    this.haze.uniforms.eye.value.setFromMatrixPosition(camera.matrixWorld);
    this.run(renderer, this.haze, this.hazy);
    let from: Texture = this.hazy.texture;
    let [w, h] = [this.hazy.width, this.hazy.height];
    this.small.forEach((to, i) => {
      const u = this.down.uniforms;
      u.from.value = from;
      u.px.value.set(1 / w, 1 / h);
      u.first.value = i === 0;
      this.run(renderer, this.down, to);
      [from, w, h] = [to.texture, to.width, to.height];
    });
    for (let i = 5; i >= 0; i--) {
      const u = this.up.uniforms;
      u.from.value = from;
      u.under.value = this.small[i].texture;
      u.px.value.set(1 / w, 1 / h);
      u.keep.value = 1;
      this.run(renderer, this.up, this.large[i]);
      [from, w, h] = [this.large[i].texture, this.large[i].width, this.large[i].height];
    }
    this.last.uniforms.time.value = seconds;
    this.run(renderer, this.last, null);
  }

  dispose(): void {
    for (const t of [this.scene, this.hazy, ...this.small, ...this.large]) t.dispose();
    for (const m of [this.haze, this.down, this.up, this.last]) m.dispose();
  }
}
