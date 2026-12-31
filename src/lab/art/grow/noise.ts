/** Noise that repeats, for surfaces that tile. `p` counts cells, `n` is after how many it repeats. */
export const NOISE = /* glsl */ `
uvec3 pcg(uvec3 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return v;
}
vec3 h3(ivec3 p) { return vec3(pcg(uvec3(p + 32768)) >> 8u) / 16777216.0; }
vec3 h2(ivec2 p, int s) { return h3(ivec3(p, s)); }
ivec2 wrap(ivec2 p, ivec2 n) { return ((p % n) + n) % n; }
float value(vec2 p, ivec2 n, int s) {
  ivec2 i = ivec2(floor(p));
  vec2 f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(h2(wrap(i, n), s).x, h2(wrap(i + ivec2(1, 0), n), s).x, f.x),
             mix(h2(wrap(i + ivec2(0, 1), n), s).x, h2(wrap(i + ivec2(1, 1), n), s).x, f.x), f.y);
}
float grad(vec2 p, ivec2 n, int s) {
  ivec2 i = ivec2(floor(p));
  vec2 f = p - vec2(i), w = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float g[4];
  for (int k = 0; k < 4; k++) {
    ivec2 o = ivec2(k & 1, k >> 1);
    float a = h2(wrap(i + o, n), s).x * 6.2831853;
    g[k] = dot(vec2(cos(a), sin(a)), f - vec2(o));
  }
  return mix(mix(g[0], g[1], w.x), mix(g[2], g[3], w.x), w.y) * 1.4;
}
/** Around 0, mostly within -1 to 1. */
float fbm(vec2 u, ivec2 n, int octaves, float keep, int s) {
  float a = 0.5, sum = 0.0;
  for (int o = 0; o < octaves; o++) {
    sum += a * grad(u * vec2(n), n, s + o);
    n *= 2; a *= keep;
  }
  return sum * 1.6;
}
/** x: to the nearest point, y: how far the border is, zw: that cell's own numbers. In cells. */
vec4 cells(vec2 p, ivec2 n, float loose, int s) {
  ivec2 i = ivec2(floor(p));
  vec2 f = fract(p), near, id = vec2(0.0);
  float d1 = 9.0;
  ivec2 at = ivec2(0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    ivec2 o = ivec2(x, y);
    vec3 r = h2(wrap(i + o, n), s);
    vec2 v = vec2(o) + 0.5 + (r.xy - 0.5) * loose - f;
    float d = dot(v, v);
    if (d < d1) { d1 = d; near = v; at = o; id = vec2(r.z, fract(r.z * 91.7 + r.x)); }
  }
  float edge = 9.0;
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
    ivec2 o = at + ivec2(x, y);
    if (o == at) continue;
    vec2 v = vec2(o) + 0.5 + (h2(wrap(i + o, n), s).xy - 0.5) * loose - f;
    edge = min(edge, dot(0.5 * (near + v), normalize(v - near)));
  }
  return vec4(sqrt(d1), edge, id);
}
float sat(float x) { return clamp(x, 0.0, 1.0); }
`;
