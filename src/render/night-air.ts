import { HalfFloatType, LinearFilter, Matrix4, Vector3, WebGLRenderTarget, type PerspectiveCamera, type Texture, type WebGLRenderer } from 'three';
import { PROBES } from '../content/probes.ts';
import { Press } from '../lab/art/grow/surfaces.ts';
import { shared } from './light.ts';

const box = (k: number): string => `vec3(${[PROBES.x0, PROBES.y0, PROBES.z0].map((v, i) => (v + k * PROBES.cell * [PROBES.nx, PROBES.ny, PROBES.nz][i]).toFixed(2)).join(', ')})`;

/** Between the bare picture and the lens: shadow where surfaces meet, and wet air that glows near every sign. Worked out at half size. */
export class NightAir {
  readonly whole = new WebGLRenderTarget(8, 8, { type: HalfFloatType, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter });
  private readonly half = new WebGLRenderTarget(8, 8, { type: HalfFloatType, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter });
  private readonly soft = new WebGLRenderTarget(8, 8, { type: HalfFloatType, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter });
  private readonly press: Press;
  private readonly eye;
  private readonly look;
  private readonly blur;
  private readonly join;

  constructor(renderer: WebGLRenderer, color: Texture, depth: Texture) {
    this.press = new Press(renderer);
    this.eye = { depth: { value: depth }, back: { value: new Matrix4() }, eye: { value: new Vector3() }, near: { value: 0.05 }, far: { value: 1500 }, tall: { value: 1 } };
    const place = /* glsl */ `
      uniform sampler2D depth; uniform mat4 back; uniform vec3 eye; uniform float near, far, tall;
      vec3 place(vec2 at, float d) { vec4 p = back * vec4(vec3(at, d) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
      float deep(float d) { return near * far / (far - d * (far - near)); }`;
    this.look = Press.shader(/* glsl */ `out vec4 o; ${place}
      uniform highp sampler3D airR, airG, airB;
      float noise(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
      void main() {
        float d = textureLod(depth, u, 0.0).r;
        vec3 p = place(u, d);
        float z = deep(d), turn = noise(gl_FragCoord.xy), shut = 0.0;
        if (z < 110.0) {
          vec2 px = 1.0 / vec2(textureSize(depth, 0));
          vec3 a = place(u + vec2(px.x, 0.0), textureLod(depth, u + vec2(px.x, 0.0), 0.0).r) - p, b = p - place(u - vec2(px.x, 0.0), textureLod(depth, u - vec2(px.x, 0.0), 0.0).r);
          vec3 c = place(u + vec2(0.0, px.y), textureLod(depth, u + vec2(0.0, px.y), 0.0).r) - p, e = p - place(u - vec2(0.0, px.y), textureLod(depth, u - vec2(0.0, px.y), 0.0).r);
          vec3 n = normalize(cross(dot(a, a) < dot(b, b) ? a : b, dot(c, c) < dot(e, e) ? c : e));
          float reach = clamp(0.16 * z, 0.1, 1.2), size = min(reach * tall / z, 0.28);
          for (int i = 0; i < 14; i++) {
            float f = (float(i) + turn) / 14.0, g = 6.2831853 * (float(i) * 0.618034 + turn * 7.0);
            vec2 at = u + vec2(cos(g), sin(g)) * f * size * vec2(px.x / px.y, 1.0);
            vec3 q = place(at, textureLod(depth, at, 0.0).r) - p;
            float l = length(q);
            shut += max(0.0, dot(q / max(l, 1e-4), n) - 0.08) * smoothstep(reach * 1.6, reach * 0.2, l);
          }
          shut = clamp(shut / 14.0 * 2.3, 0.0, 0.95) * smoothstep(110.0, 60.0, z);
        }
        vec3 ray = p - eye; float len = min(length(ray), 70.0); ray = normalize(ray);
        vec3 glow = vec3(0.0); float gone = 0.0, was = 0.0;
        for (int i = 0; i < 24; i++) {
          float t = (float(i) + turn) / 24.0, s = len * t * t, ds = s - was; was = s;
          vec3 q = (eye + ray * s - ${box(0)}) / (${box(1)} - ${box(0)});
          vec3 inside = smoothstep(vec3(-0.12), vec3(0.03), q) * smoothstep(vec3(1.35), vec3(0.97), q);
          float thick = 0.0075;
          vec3 m = vec3(texture(airR, q).r, texture(airG, q).r, texture(airB, q).r) * inside.x * inside.y * inside.z;
          gone += thick * ds;
          glow += m * thick * ds * exp(-gone);
        }
        o = vec4(max(glow, vec3(0.0)), 1.0 - shut);
      }`, { ...this.eye, airR: shared.airR, airG: shared.airG, airB: shared.airB });
    this.blur = Press.shader(/* glsl */ `out vec4 o; ${place} uniform sampler2D from;
      void main() {
        vec2 px = 1.0 / vec2(textureSize(from, 0)); float z = deep(textureLod(depth, u, 0.0).r); vec4 sum = vec4(0.0); float all = 0.0;
        for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
          vec2 at = u + vec2(x, y) * px; float w = exp(-abs(deep(textureLod(depth, at, 0.0).r) - z) * 9.0 / z) + 1e-4;
          sum += w * textureLod(from, at, 0.0); all += w;
        }
        o = sum / all;
      }`, { ...this.eye, from: { value: this.half.texture } });
    this.join = Press.shader(/* glsl */ `out vec4 o; uniform sampler2D from, soft, depth;
      void main() {
        vec3 c = texture(from, u).rgb; vec4 s = texture(soft, u);
        if (!(dot(c, vec3(1.0)) < 1e4)) c = vec3(0.0);
        // Only your hands are left in the depth by now, and they are too close for any of this.
        if (texture(depth, u).r < 1.0) { o = vec4(c, 1.0); return; }
        float bright = dot(c, vec3(0.3, 0.6, 0.1));
        o = vec4(c * mix(s.a, 1.0, smoothstep(0.7, 2.5, bright)) + s.rgb, 1.0);
      }`, { from: { value: color }, soft: { value: this.soft.texture }, depth: { value: depth } });
  }

  resize(width: number, height: number): void {
    this.whole.setSize(width, height);
    for (const t of [this.half, this.soft]) t.setSize(Math.max(1, width >> 1), Math.max(1, height >> 1));
  }

  /** After the world is drawn and before the hands are. */
  gather(camera: PerspectiveCamera): void {
    const { eye, press } = this;
    eye.back.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    eye.eye.value.setFromMatrixPosition(camera.matrixWorld);
    [eye.near.value, eye.far.value, eye.tall.value] = [camera.near, camera.far, camera.projectionMatrix.elements[5] / 2];
    press.run(this.look, this.half);
    press.run(this.blur, this.soft);
  }

  /** After the hands. */
  lay(): WebGLRenderTarget {
    this.press.run(this.join, this.whole);
    return this.whole;
  }
}
