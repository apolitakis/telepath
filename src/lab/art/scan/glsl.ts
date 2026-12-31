import { GLOW, LAMPS, NEON, TINTS } from './lights.ts';

const n = (x: number): string => (Number.isInteger(x) ? `${x}.0` : String(x));
const v3 = (v: readonly number[] | { x: number; y: number; z: number } | { r: number; g: number; b: number }): string => {
  const [a, b, c] = Array.isArray(v) ? v : 'x' in v ? [v.x, v.y, v.z] : [(v as { r: number }).r, (v as { g: number }).g, (v as { b: number }).b];
  return `vec3(${n(a)}, ${n(b)}, ${n(c)})`;
};
const list = (type: string, name: string, items: string[]): string => `const ${type} ${name}[${items.length}] = ${type}[${items.length}](${items.join(', ')});`;

/** Every lamp is written into the shader, since none of them moves. */
export const LAMP_COUNT = LAMPS.length;
export const lampTable = [
  list('vec3', 'lampAt', LAMPS.map((l) => v3(l.at))),
  list('vec3', 'lampRight', LAMPS.map((l) => v3(l.right))),
  list('vec3', 'lampUp', LAMPS.map((l) => v3(l.up))),
  list('vec3', 'lampColor', LAMPS.map((l) => v3(l.color))),
  list('float', 'lampOne', LAMPS.map((l) => n(l.oneSided))),
].join('\n');
export const glowTable = list('vec3', 'glowColor', GLOW.map((c) => v3(c)));
export const neonTable = list('vec3', 'neonColor', NEON.map((c) => v3(c)));
export const tintTable = list('vec3', 'tintColor', TINTS.map((c) => v3(c)));

/** The air: haze that thickens with distance, lit by the city from below, and by each sign around itself. */
export const air = /* glsl */ `
#ifndef AIR
#define AIR
${lampTable}
float hash1(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec3 hash3(vec2 p) { return vec3(hash1(p), hash1(p + 17.3), hash1(p + 51.7)); }
vec3 skyGlow(float y) {
  // Low cloud with a city under it: brown and rose at the rim, blue black overhead.
  float h = clamp(y, -0.2, 1.0);
  return mix(vec3(0.050, 0.040, 0.048), vec3(0.0055, 0.0065, 0.012), smoothstep(-0.05, 0.75, h)) ;
}
vec3 airlight(vec3 eye, vec3 dir, float far) {
  vec3 sum = vec3(0.0);
  for (int i = 0; i < ${LAMPS.length}; i++) {
    if (lampOne[i] < 0.5) continue;
    float size = length(lampRight[i]) * length(lampUp[i]) * 4.0;
    vec3 n = normalize(cross(lampRight[i], lampUp[i]));
    vec3 q = eye - lampAt[i] - n * 0.4;
    float soft = 0.35 + size;
    float b = dot(dir, q), c = dot(q, q) + soft;
    float s = 1.0 / sqrt(max(c - b * b, 1e-3));
    sum += lampColor[i] * size * s * (atan((far + b) * s) - atan(b * s));
  }
  return sum;
}
vec3 haze(vec3 color, vec3 eye, vec3 at) {
  vec3 d = at - eye;
  float far = length(d);
  vec3 dir = d / max(far, 1e-3);
  float k = 0.0042 * exp(-max(min(eye.y, at.y), 0.0) * 0.006);
  float seen = exp(-max(far - 3.0, 0.0) * k);
  // One stray value would bloom over the whole picture.
  color = min(max(color, 0.0), vec3(60.0));
  return color * seen + skyGlow(dir.y) * 0.9 * (1.0 - seen) + airlight(eye, dir, far) * 0.00018;
}
#endif
`;

/** Photographed rooms seen through a window. p: meters from the room's lower left corner, v: into the room is -z. */
export const rooms = /* glsl */ `
#ifndef ROOMS
#define ROOMS
uniform sampler2D roomPicture;
vec3 lookIntoRoom(vec2 p, vec3 v, vec3 size, float room, float blur) {
  vec3 o = vec3(clamp(p, vec2(0.02), size.xy - 0.02), 0.0);
  vec3 inv = 1.0 / (abs(v) + 1e-5);
  float tx = (v.x > 0.0 ? size.x - o.x : o.x) * inv.x, ty = (v.y > 0.0 ? size.y - o.y : o.y) * inv.y, tz = size.z * inv.z;
  vec3 hit = o + v * min(tx, min(ty, tz));
  vec3 d = hit - vec3(size.x * 0.5, 1.5, 0.35);
  vec2 at = vec2(atan(d.x, -d.z), asin(clamp(d.y / length(d), -1.0, 1.0))) / 3.14159265 + 0.5;
  at = clamp(at, 0.006, 0.994);
  float cell = mod(room, 16.0);
  vec2 uv = (vec2(mod(cell, 4.0), 3.0 - floor(cell / 4.0)) + at) * 0.25;
  vec3 c = textureLod(roomPicture, uv, blur).rgb;
  return c * mix(1.0, 0.6, clamp(-hit.z / size.z, 0.0, 1.0));
}
#endif
`;

/** What mirrors the street sees a street: the captured picture is laid on the canyon's walls, not at infinity. */
export const boxed = /* glsl */ `
vec3 alongStreet(vec3 dir, vec3 at) {
  const vec3 lo = vec3(-9.0, -0.3, -60.0), hi = vec3(9.0, 70.0, 22.0), eye = vec3(0.0, 4.0, -5.0);
  vec3 a = (hi - at) / dir, b = (lo - at) / dir, t = max(a, b);
  float far = min(t.x, min(t.y, t.z));
  bool inside = all(greaterThan(at, lo - 0.6)) && all(lessThan(at, hi + 0.6));
  return inside && far > 0.0 ? normalize(at + dir * far - eye) : dir;
}
`;
export { glowTable as glows, neonTable as neons, tintTable as tints };
