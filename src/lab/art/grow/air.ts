import { BackSide, GLSL3, Mesh, ShaderMaterial, SphereGeometry, type IUniform } from 'three';
import { DAY_PARS, DAY_PLAIN } from '../../../render/day.ts';
import { WAKE_PARS } from '../../../render/waking.ts';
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
#ifdef DAYLIT
  // In clear air the clouds are far above every roof.
  cloud *= 1.0 - clearAir();
#endif
  return 0.0027 * d * max(mean, 0.0) + 0.00045 * d + cloud;
}
/** Packs light into 0 to 1 while squeeze is 1, so that edges of very bright things come out smooth. Unpack with c / (1 - max(c)). */
uniform float squeeze;
vec3 squeezed(vec3 c) { c = c.r + c.g + c.b < 1e5 ? max(c, 0.0) : vec3(0.0); return c / (1.0 + squeeze * max(c.r, max(c.g, c.b))); }
vec3 hazed(vec3 c, vec3 at, vec3 eye) {
  vec3 d = normalize(at - eye); float cloud;
  float thick = hazeBetween(eye, at, cloud);
#ifdef DAYLIT
  float t = exp(-thick * dayHow.w);
  if (dayHow.x > 0.0) {
    vec3 night = skyNight(normalize(vec3(d.x, max(d.y, 0.0) * 0.8 + 0.02, d.z))) * 1.1;
    return squeezed(c * t + (night * dayHow.z + daySmog(d)) * (1.0 - t));
  }
#else
  float t = exp(-thick);
#endif
  vec3 low = skyGlow(normalize(vec3(d.x, max(d.y, 0.0) * 0.8 + 0.02, d.z)));
  return squeezed(c * t + low * (1.0 - t) * 1.1);
}
`;

/** The sky itself: torn cloud that drags its lit belly over the roofs. Give it a `seconds` uniform to make it drift. */
export function cloudedSky(uniforms: Record<string, IUniform>): Mesh {
  const m = new Mesh(new SphereGeometry(1200, 48, 24), new ShaderMaterial({
    glslVersion: GLSL3, side: BackSide, depthWrite: false, uniforms,
    vertexShader: 'out vec3 way; void main() { way = position; gl_Position = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `in vec3 way; out vec4 result; uniform float seconds; ${NOISE} ${DAY_PLAIN} ${DAY_PARS} ${WAKE_PARS} ${SKY} ${HAZE}
      float chance(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      /** The rest of the city from above, past the last house that is built: dark roofs, and streets that glow between them. */
      vec3 beyond(vec2 p) {
        vec2 block = p / vec2(58.0, 74.0), q = abs(fract(block) - 0.5) * vec2(58.0, 74.0), fine = fwidth(p);
        float soft = 0.5 + max(fine.x, fine.y);
        float street = max(smoothstep(23.0 - soft, 23.0 + soft, q.x), smoothstep(30.0 - soft, 30.0 + soft, q.y));
        float tone = chance(floor(block)), part = chance(floor(p / 9.5) + 7.0);
        vec3 roof = vec3(0.011, 0.012, 0.015) * (0.5 + tone + 0.7 * part);
        // A few lit roofs, and lamps along every street.
        vec2 cell = floor(p / 6.0), in_ = (fract(p / 6.0) - 0.5) * 6.0;
        float dots = exp(-dot(in_, in_) / (0.5 * soft * soft)) * min(1.0, 1.4 / (soft * soft)) * 2.2;
        vec3 hue = mix(vec3(1.0, 0.6, 0.3), mix(vec3(0.35, 0.75, 1.0), vec3(1.0, 0.25, 0.55), chance(cell + 3.0)), step(0.72, chance(cell + 11.0)));
        hue = faded(hue);
        roof += hue * dots * step(0.94, chance(cell));
        vec3 road = mix(vec3(0.085, 0.05, 0.028), vec3(0.05, 0.055, 0.062), step(0.6, tone)) * (0.6 + 0.8 * part) + hue * dots * step(0.45, chance(cell + 5.0));
        vec3 dark = mix(roof, road, street) * mix(1.0, dayHow.y, dayHow.x);
        // By day the same roofs and streets lie in the sun, a house's shadow beside each.
        vec3 stone = mix(vec3(0.16, 0.155, 0.145) * (0.6 + 0.5 * tone + 0.5 * part), vec3(0.07), street);
        return dark + stone * (mix(dayLow, dayTop, 0.5) * mix(0.9, 0.4, street) + daySun * max(dayWay.y, 0.0) * mix(0.8, 0.3, street));
      }
      void main() {
        vec3 d = normalize(way);
        if (d.y < -0.002 && cameraPosition.y > 0.5) {
          vec3 there = cameraPosition - d * (cameraPosition.y / d.y);
          result = vec4(hazed(beyond(there.xz), there, cameraPosition), 1.0);
          return;
        }
        vec3 c = skyNight(d) * dayHow.z;
        vec2 at = d.xz / (max(d.y, 0.0) + 0.22) * 0.5 + vec2(seconds * 0.0025, 0.0);
        float a = fbm(at * 0.21 + 0.5, ivec2(6), 7, 0.55, 3), b = fbm(at * 0.21 + 0.5 + a * 0.06, ivec2(13), 6, 0.6, 9);
        float body = smoothstep(-0.35, 0.65, a + 0.45 * b), up = smoothstep(0.02, 0.35, d.y);
        // Whole districts light the cloud above them in their own color.
        vec3 town = mix(vec3(1.25, 0.86, 0.66), vec3(0.72, 0.98, 1.16), smoothstep(-0.3, 0.4, fbm(at * 0.05 + 0.3, ivec2(5), 3, 0.5, 21)));
        c = mix(c, c * mix(vec3(0.42), vec3(2.2) * town, body), up);
        // At the horizon the smog of the whole city lies in front of it, in the color that the last houses fade into.
        c = mix(skyNight(normalize(vec3(d.x, d.y * 0.8 + 0.02, d.z))) * 1.1 * dayHow.z, c, smoothstep(0.0, 0.14, d.y));
        if (dayHow.x > 0.0) {
          // Smog in layers: pale where the sun comes through, gray where a bank lies in front of it.
          vec3 day = daySky(d);
          float near = max(dot(d, dayWay), 0.0), bank = smoothstep(-0.3, 0.5, a + 0.5 * b), veil = fbm(vec2(at.x * 0.5, d.y * 5.0) * 0.16 + 0.2, ivec2(8), 4, 0.5, 33);
          day *= mix(1.0, mix(0.8, 1.13, bank), up) * (1.0 + 0.12 * veil);
          day += daySun * 0.1 * pow(near, 7.0) * bank;
          // On a clear day white clouds stand in the blue, gray underneath, and brighter toward the sun.
          float heap = smoothstep(0.02, 0.42, a + 0.35 * b) * smoothstep(0.03, 0.2, d.y);
          vec3 white = mix(dayLow, dayTop, 0.3) * 0.75 + daySun * (0.3 + 0.35 * pow(near, 6.0)) * (1.0 - 0.45 * smoothstep(0.3, 0.9, a + 0.35 * b));
          day = mix(day, white, heap * 0.85 * clearAir());
          day = mix(daySmog(d), day, smoothstep(0.0, 0.1, d.y));
          // The sun is a disc one can look at, and dimmer the more smog there is.
          float disc = smoothstep(0.99989, 0.99994, near) * mix(1.0, 0.45, bank * up);
          day += daySun * (disc * 7.0 + 0.9 * pow(near, 900.0) + 0.28 * pow(near, 130.0)) / (0.6 + 0.4 * dayHow.w);
          c += day;
        }
        result = vec4(squeezed(max(c, 0.0)), 1.0);
      }`,
  }));
  m.frustumCulled = false;
  m.renderOrder = -1;
  return m;
}
