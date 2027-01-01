import { ANDROID } from './android.ts';

/**
 * What the large screens show. Each film is drawn lamp by lamp: `wide` is how many lamps the screen has. The words come from one picture,
 * public/screen/words.webp, at the size of the lamps, so that no letter is ever stretched.
 */
const WORDS = /* glsl */ `
  uniform sampler2D words; uniform vec2 wide;
  /** A piece of the sheet, its top left corner at \`at\`, all in lamps. */
  float word(vec2 p, vec2 at, vec4 cut) { vec2 q = vec2(p.x - at.x, at.y - p.y); return any(lessThan(q, vec2(0.0))) || any(greaterThan(q, cut.zw)) ? 0.0 : textureLod(words, vec2(cut.x + q.x, 640.0 - cut.y - q.y) / vec2(4096.0, 640.0), 0.0).r; }
  /** The line along the foot. It runs through a sheet of glass, with a hair of light on top. */
  vec3 foot(vec3 c, vec2 p, float line, vec3 ink, float t) {
    float edge = 1.0 - smoothstep(61.0, 62.0, p.y);
    c = mix(c, c * 0.16 + ink * 0.012, edge) + ink * 0.35 * smoothstep(1.4, 0.4, abs(p.y - 62.0));
    float x = mod(p.x + t * 74.0, 4096.0);
    return p.y > 54.0 || p.y < 7.0 ? c : mix(c, ink, textureLod(words, vec2(x, 640.0 - line * 48.0 - (54.0 - p.y)) / vec2(4096.0, 640.0), 0.0).r * smoothstep(0.0, 70.0, min(p.x, wide.x - p.x)));
  }`;

/** An android as tall as a house: a porcelain mask in front of white leaves, and what it promises. Filmed in Blender by tools/screen/android.py. */
export const FACE = /* glsl */ `out vec4 o; uniform float seconds, shape;
  uniform sampler2D film, flow; uniform vec4 now;
  ${WORDS}
  const vec2 GRID = vec2(${ANDROID.across}.0, ${ANDROID.down}.0);
  vec2 cell(float i) { return vec2(mod(i, GRID.x), GRID.y - 1.0 - floor(i / GRID.x)); }
  vec2 drift(float i, vec2 q, float back) { vec2 g = vec2(1.0, 2.0) * GRID, at = (cell(i) + vec2(0.0, GRID.y * (1.0 - back)) + clamp(q, 0.003, 0.997)) / g; return (textureLod(flow, at, 0.0).rg * 255.0 - 128.0) / 127.0 * ${ANDROID.reach.toFixed(4)}; }
  vec4 shot(float i, vec2 q) { vec4 c = textureLod(film, (cell(i) + clamp(q, 0.0008, 0.9992)) / GRID, 0.0); c.rgb *= c.a; return c; }
  /** Between two pictures, every point is on its way from where it was to where it will be. */
  vec4 android(vec2 q) {
    float f = now.z;
    vec2 a = drift(now.x, q, 0.0), b = drift(now.y, q, 1.0);
    a = drift(now.x, q - a * f, 0.0); b = drift(now.y, q - b * (1.0 - f), 1.0);
    return mix(shot(now.x, q - a * f), shot(now.y, q - b * (1.0 - f)), f);
  }
  float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main() {
    float t = seconds;
    vec2 p = u * wide, mid = vec2(wide.x - 372.0, 395.0), d = p - mid;
    float r = length(d), a = atan(d.y, d.x);
    // A studio wall, lit from behind the head.
    vec3 c = mix(vec3(0.10, 0.09, 0.18), vec3(0.18, 0.15, 0.28), u.y) + vec3(0.30, 0.22, 0.33) * exp(-r * r / 120000.0);
    // Rings as in a tree, one for each year somebody kept. They turn, and a light runs round some of them.
    float ring = (r - 292.0) / 15.0, id = floor(ring), turn = a + t * (0.05 + 0.06 * grain(vec2(id, 3.0))) * (mod(id, 2.0) * 2.0 - 1.0);
    float line = smoothstep(1.5, 0.5, abs(fract(ring) - 0.5) * 15.0) * step(0.0, ring) * smoothstep(40.0, 4.0, ring) * smoothstep(560.0, 720.0, p.x + max(0.0, 300.0 - p.y) * 1.2);
    float part = step(0.32, grain(vec2(id, floor(turn * (3.0 + id * 0.35) / 1.5708)))), run = pow(fract(turn / 6.2831853 + grain(vec2(id, 9.0))), 24.0) * step(0.6, grain(vec2(id, 5.0)));
    c += line * (part * vec3(0.10, 0.085, 0.12) + run * vec3(0.75, 0.46, 0.26));
    c *= 0.985 + 0.03 * grain(p);
    // What it says: three promises, each for a while.
    float turnOf = mod(floor(t / 7.0), 3.0), s = fract(t / 7.0) * 7.0, on = smoothstep(0.3, 1.3, s) * smoothstep(6.9, 6.2, s), slide = 16.0 * pow(1.0 - clamp((s - 0.3) / 1.4, 0.0, 1.0), 3.0);
    vec3 ink = vec3(1.25, 1.21, 1.17);
    vec4 her = android((p - vec2(wide.x - 745.0, 2.0)) / 740.0);
    float say = word(p, vec2(70.0 - slide, 520.0), vec4(20.0 + turnOf * 760.0 - 10.0, 148.0, 690.0, 250.0)) * on;
    say = max(say, word(p, vec2(64.0, 668.0), vec4(10.0, 438.0, 400.0, 56.0)));
    c = mix(c, ink, say);
    // Porcelain is bright, but what gives it its shape is the shade.
    c = c * (1.0 - her.a) + her.rgb * (0.60 + 0.40 * dot(her.rgb, vec3(0.5, 0.35, 0.15)) / max(her.a, 0.01)) * vec3(0.92, 0.885, 0.87);
    c = foot(c, p, 0.0, ink, t);
    o = vec4(pow(c, vec3(2.5)) * 0.25, 1.0);
  }`;

const LETTERS = /* glsl */ `
  float n(vec2 p) { return fract(sin(dot(floor(p), vec2(12.9898, 78.233))) * 43758.5453); }
  float soft_(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(n(i), n(i + vec2(1.0, 0.0)), f.x), mix(n(i + vec2(0.0, 1.0)), n(i + 1.0), f.x), f.y); }
  float cloud(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * soft_(p); p = p * 2.07 + 3.1; a *= 0.5; } return s; }
  /** A line that is thicker at one end, and two shapes that flow into one. */
  float limb(vec2 p, vec2 a, vec2 b, float r0, float r1) { vec2 q = p - a, d = b - a; float h = clamp(dot(q, d) / dot(d, d), 0.0, 1.0); return length(q - d * h) - mix(r0, r1, h); }
  float melt(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
  ${WORDS}`;

/** One eye, as large as a house. It looks for somebody in the crowd, finds them, and opens. */
export const EYE = /* glsl */ `out vec4 o; uniform float seconds, shape;
  ${LETTERS}
  void main() {
    float t = seconds;
    vec2 at = (u - vec2(0.5, 0.53)) * vec2(shape, 1.0) * 2.0;
    float blink = smoothstep(0.0, 0.09, abs(fract(t / 6.1) - 0.5) * 6.1 - 0.05);
    float g = floor(t / 2.6), m = smoothstep(0.0, 0.07, fract(t / 2.6));
    vec2 look = mix(vec2(n(vec2(g, 1.0)), n(vec2(g, 2.0))), vec2(n(vec2(g + 1.0, 1.0)), n(vec2(g + 1.0, 2.0))), m) - 0.5;
    look *= vec2(0.75, 0.2);
    // Lids: two arcs, the upper one closes.
    float across = at.x / 1.5;
    float top = mix(-0.36, 0.74, blink) * (1.0 - across * across) + 0.06 * at.x, low = -0.5 * (1.0 - across * across) + 0.02;
    float in_ = smoothstep(0.0, 0.02, top - at.y) * smoothstep(0.0, 0.02, at.y - low) * step(abs(across), 1.0);
    vec2 p = at - look;
    float r = length(p), a = atan(p.y, p.x);
    float pupil = 0.2 + 0.05 * sin(t * 0.7) + 0.05 * (1.0 - m);
    float fibers = cloud(vec2(a * 9.0, r * 2.5)) * 0.7 + cloud(vec2(a * 30.0, r * 5.0)) * 0.5;
    vec3 iris = mix(vec3(0.95, 0.38, 0.06), vec3(0.5, 0.1, 0.02), smoothstep(pupil, 0.62, r)) * (0.35 + 1.1 * fibers);
    iris += vec3(0.9, 0.62, 0.2) * smoothstep(0.1, 0.0, abs(r - pupil - 0.06)) * fibers;
    iris *= smoothstep(pupil - 0.02, pupil + 0.03, r) * smoothstep(0.64, 0.56, r);
    vec3 white = vec3(0.5, 0.44, 0.42) * (1.0 - 0.45 * dot(at, at) * 0.5) - 0.16 * smoothstep(0.022, 0.0, abs(cloud(at * vec2(2.2, 5.0) + 7.0) - 0.47)) * smoothstep(0.7, 1.2, abs(at.x)) * vec3(0.1, 0.8, 0.8);
    vec3 ball = mix(iris, white, smoothstep(0.58, 0.66, r));
    ball *= 0.35 + 0.65 * smoothstep(0.0, 0.34, top - at.y);
    // A window of this city stands in it.
    vec2 w = (at - look * 0.6 - vec2(-0.17, 0.24)) / vec2(0.15, 0.19);
    ball += vec3(0.75, 0.85, 1.0) * step(max(abs(w.x), abs(w.y)), 1.0) * step(0.12, abs(fract(w.x * 1.0 + 0.5) - 0.5)) * (0.6 + 0.3 * w.y);
    vec3 skin = vec3(0.30, 0.13, 0.09) * (0.5 + 0.5 * cloud(at * 7.0)) * (1.1 - 0.5 * length(at * vec2(0.5, 0.8)));
    skin *= 0.5 + 0.5 * smoothstep(0.0, 0.25, max(at.y - top, low - at.y));
    skin *= 1.0 - 0.5 * smoothstep(0.06, 0.0, abs(at.y - top - 0.24 + 0.05 * across));
    vec3 c = mix(skin, ball, in_);
    // Lashes.
    float l = smoothstep(0.0, 0.3, at.y - top) ;
    float lash = step(-0.01, at.y - top) * step(at.y - top, 0.17 + 0.07 * n(vec2(at.x * 19.0, 3.0))) * smoothstep(0.34, 0.2, abs(fract((at.x + (at.y - top) * at.x * 0.5) * 19.0) - 0.5) + l) * step(abs(across), 0.97);
    c = mix(c, vec3(0.015, 0.008, 0.008), max(lash, smoothstep(0.035, 0.01, abs(at.y - top)) * step(abs(across), 1.0)));
    c = foot(c, u * wide, 1.0, vec3(0.98, 0.84, 0.66), t);
    o = vec4(c * c * 1.1, 1.0);
  }`;

/** An afternoon at the sea that somebody sold. The sun in it is the only one in this city. */
export const SEA = /* glsl */ `out vec4 o; uniform float seconds, shape;
  ${LETTERS}
  void main() {
    float t = seconds;
    vec2 at = (u - vec2(0.5, 0.52)) * vec2(shape, 1.0) * 2.0;
    vec2 sun = vec2(0.55, 0.24);
    float d = length(at - sun);
    vec3 c;
    if (at.y > 0.0) {
      c = mix(vec3(0.95, 0.52, 0.24), vec3(0.10, 0.26, 0.42), pow(clamp(at.y, 0.0, 1.0), 0.6));
      float k = cloud(vec2(at.x * 1.3 - t * 0.012, at.y * 5.0 + 2.0));
      c = mix(c, mix(vec3(0.9, 0.42, 0.3), vec3(0.42, 0.3, 0.4), at.y), smoothstep(0.48, 0.72, k) * 0.8);
      c += vec3(1.0, 0.6, 0.25) * (smoothstep(0.17, 0.155, d) * 0.9 + 0.35 * exp(-d * 2.6));
    } else {
      float far = 0.16 / (0.02 - at.y);
      float wave = cloud(vec2(at.x * far * 2.0, far * 5.0 + t * 0.35)), fine = cloud(vec2(at.x * far * 9.0 + t * 0.2, far * 22.0 + t * 0.8));
      c = mix(vec3(0.03, 0.15, 0.2), vec3(0.75, 0.42, 0.24), smoothstep(0.0, 1.0, far * 0.24 + wave * 0.3));
      float glit = smoothstep(0.55, 0.75, fine * 0.6 + wave * 0.45) * exp(-abs(at.x - sun.x) * (1.3 + 1.6 * abs(at.y)) * 1.5);
      c += vec3(1.0, 0.72, 0.4) * glit * 1.3;
      // The last wave runs up the sand, and back.
      float edge = -0.62 + 0.05 * sin(t * 0.6) + 0.07 * soft_(vec2(at.x * 2.2, t * 0.15));
      vec3 sand = vec3(0.42, 0.27, 0.17) * (0.8 + 0.3 * cloud(at * vec2(8.0, 20.0)));
      c = mix(c, sand, smoothstep(edge + 0.01, edge - 0.02, at.y));
      c += vec3(0.75, 0.68, 0.6) * smoothstep(0.03, 0.0, abs(at.y - edge)) * (0.4 + 0.8 * fine);
    }
    // Somebody stands there, back to us, with a child by the hand.
    vec2 p = at - vec2(0.40, -0.36), q = p - vec2(0.235, -0.075);
    float sway = 0.008 * sin(t * 1.3), coat = 0.012 * sin(t * 1.9 + p.y * 9.0) * smoothstep(0.1, -0.1, p.y);
    float body = limb(p, vec2(0.004, 0.345), vec2(0.0, 0.325), 0.042, 0.036);
    body = melt(body, limb(p, vec2(0.0, 0.30), vec2(0.0, 0.22), 0.016, 0.05), 0.03);
    body = melt(body, limb(p, vec2(-0.045, 0.215), vec2(0.045, 0.215), 0.034, 0.034), 0.03);
    body = melt(body, limb(p, vec2(0.0, 0.2), vec2(coat, -0.02), 0.058, 0.078), 0.03);
    body = min(body, min(limb(p, vec2(-0.034, 0.0), vec2(-0.044, -0.27), 0.032, 0.017), limb(p, vec2(0.034, 0.0), vec2(0.050, -0.265), 0.032, 0.017)));
    body = melt(body, limb(p, vec2(-0.062, 0.2), vec2(-0.092, 0.0), 0.022, 0.014), 0.012);
    body = melt(body, limb(p, vec2(0.062, 0.2), vec2(0.125, 0.02 + sway), 0.022, 0.012), 0.012);
    float child = limb(q, vec2(0.0, 0.165), vec2(0.0, 0.15), 0.036, 0.032);
    child = melt(child, limb(q, vec2(0.0, 0.12), vec2(0.0, 0.08), 0.012, 0.03), 0.02);
    child = melt(child, limb(q, vec2(0.0, 0.07), vec2(coat, -0.07), 0.03, 0.062), 0.02);
    child = min(child, min(limb(q, vec2(-0.022, -0.08), vec2(-0.026, -0.185), 0.015, 0.011), limb(q, vec2(0.022, -0.08), vec2(0.030, -0.18), 0.015, 0.011)));
    child = melt(child, limb(q, vec2(-0.03, 0.08), vec2(-0.108, 0.095 + sway), 0.014, 0.010), 0.012);
    body = min(body, child);
    c = mix(c, vec3(0.05, 0.03, 0.05), smoothstep(0.012, 0.0, body));
    // The film is old.
    c *= 0.88 + 0.12 * n(vec2(floor(t * 12.0), 4.0)); c *= 1.0 - 0.28 * dot(at, at) * 0.25;
    c = mix(c, vec3(1.0, 0.85, 0.65), 0.25 * step(0.997, n(vec2(u.x * 90.0, floor(t * 9.0)))));
    vec2 lamp = u * wide;
    vec3 ink = vec3(1.0, 0.95, 0.86);
    c = mix(c, ink, max(word(lamp, vec2(64.0, 668.0), vec4(770.0, 438.0, 400.0, 56.0)), max(word(lamp, vec2(62.0, 622.0), vec4(2290.0, 148.0, 690.0, 250.0)), word(lamp, vec2(64.0, 392.0), vec4(770.0, 494.0, 400.0, 56.0)))));
    c = foot(c, lamp, 2.0, ink, t);
    o = vec4(c * c * 1.25, 1.0);
  }`;
