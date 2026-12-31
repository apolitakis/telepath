import { BackSide, GLSL3, Mesh, ShaderMaterial, SphereGeometry, type IUniform } from 'three';
import { SKY } from './light.ts';
import { NOISE } from './noise.ts';

/**
 * Smog. It lies thickest on the ground, thins out going up, and meets low cloud at 230 meters, where the tallest towers go in.
 * Call `hazed(color, where, eye)` last in any shader that draws something in the city. Needs SKY before it.
 */
export const HAZE = /* glsl */ `
float hazeBetween(vec3 a, vec3 b, out float cloud) {
  float d = length(b - a), h = 95.0, k = (b.y - a.y) / h;
  float mean = abs(k) < 1e-3 ? exp(-a.y / h) : exp(-a.y / h) * (1.0 - exp(-k)) / k;
  // How much of the way goes through the cloud, which gets thicker the higher you go.
  float in_ = clamp((b.y - 215.0) / 150.0, 0.0, 1.5);
  cloud = in_ * in_ * d * 0.0075 * clamp(150.0 / max(abs(b.y - a.y), 1.0), 0.0, 1.0);
  return 0.0027 * d * max(mean, 0.0) + 0.00045 * d + cloud;
}
/** Packs light into 0 to 1 while squeeze is 1, so that edges of very bright things come out smooth. Unpack with c / (1 - max(c)). */
uniform float squeeze;
vec3 squeezed(vec3 c) { c = c.r + c.g + c.b < 1e5 ? max(c, 0.0) : vec3(0.0); return c / (1.0 + squeeze * max(c.r, max(c.g, c.b))); }
vec3 hazed(vec3 c, vec3 at, vec3 eye) {
  vec3 d = normalize(at - eye); float cloud;
  float t = exp(-hazeBetween(eye, at, cloud));
  vec3 low = skyGlow(normalize(vec3(d.x, max(d.y, 0.0) * 0.8 + 0.02, d.z)));
  return squeezed(c * t + low * (1.0 - t) * 1.1);
}
`;

/** The sky itself: torn cloud that drags its lit belly over the roofs. Give it a `seconds` uniform to make it drift. */
export function cloudedSky(uniforms: Record<string, IUniform>): Mesh {
  const m = new Mesh(new SphereGeometry(1200, 48, 24), new ShaderMaterial({
    glslVersion: GLSL3, side: BackSide, depthWrite: false, uniforms,
    vertexShader: 'out vec3 way; void main() { way = position; gl_Position = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `in vec3 way; out vec4 result; uniform float seconds; ${NOISE} ${SKY} ${HAZE}
      void main() {
        vec3 d = normalize(way); vec3 c = skyGlow(d);
        vec2 at = d.xz / (max(d.y, 0.0) + 0.22) * 0.5 + vec2(seconds * 0.0025, 0.0);
        float a = fbm(at * 0.21 + 0.5, ivec2(6), 7, 0.55, 3), b = fbm(at * 0.21 + 0.5 + a * 0.06, ivec2(13), 6, 0.6, 9);
        float body = smoothstep(-0.35, 0.65, a + 0.45 * b), up = smoothstep(0.02, 0.35, d.y);
        // Whole districts light the cloud above them in their own color.
        vec3 town = mix(vec3(1.25, 0.86, 0.66), vec3(0.72, 0.98, 1.16), smoothstep(-0.3, 0.4, fbm(at * 0.05 + 0.3, ivec2(5), 3, 0.5, 21)));
        c = mix(c, c * mix(vec3(0.42), vec3(2.2) * town, body), up);
        result = vec4(squeezed(max(c, 0.0)), 1.0);
      }`,
  }));
  m.frustumCulled = false;
  m.renderOrder = -1;
  return m;
}
