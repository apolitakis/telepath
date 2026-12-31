/** A face made of distance fields. `u` runs over the picture, `shape` is how much wider than high it is. */
export const FACE = /* glsl */ `out vec4 o; uniform float seconds, shape;
  float ball(vec3 p, vec3 r) { float k0 = length(p / r), k1 = length(p / (r * r)); return k0 * (k0 - 1.0) / k1; }
  float melt(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * h * k / 6.0; }
  float rod(vec3 p, vec3 a, vec3 b, float r) { vec3 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0.0, 1.0)) - r; }
  float blink; float speak;
  float head(vec3 p) {
    vec3 q = vec3(abs(p.x), p.yz);
    float d = ball(p - vec3(0.0, 0.18, -0.15), vec3(0.72, 0.86, 0.86));
    d = melt(d, ball(p - vec3(0.0, -0.42, 0.12), vec3(0.46, 0.52, 0.5)), 0.42);
    d = melt(d, ball(q - vec3(0.38, -0.12, 0.38), vec3(0.2, 0.17, 0.18)), 0.3);
    d = melt(d, rod(q, vec3(0.13, 0.22, 0.66), vec3(0.46, 0.23, 0.46), 0.05), 0.14);
    d = melt(d, rod(p, vec3(0.0, 0.16, 0.68), vec3(0.0, -0.16, 0.86), 0.055), 0.13);
    d = melt(d, ball(q - vec3(0.075, -0.19, 0.76), vec3(0.06, 0.05, 0.07)), 0.07);
    d = -melt(-d, ball(q - vec3(0.27, 0.08, 0.72), vec3(0.17, 0.10, 0.16)), 0.16);
    d = melt(d, ball(p - vec3(0.0, -0.40, 0.62), vec3(0.19, 0.13, 0.12)), 0.14);
    d = melt(d, rod(q, vec3(0.0, -0.355, 0.745), vec3(0.15, -0.395, 0.64), 0.03), 0.045);
    d = melt(d, rod(q, vec3(0.0, -0.455 - speak, 0.74), vec3(0.13, -0.42 - speak * 0.5, 0.645), 0.038), 0.04);
    d = -melt(-d, rod(q, vec3(0.0, -0.405 - speak * 0.5, 0.79), vec3(0.15, -0.408 - speak * 0.2, 0.67), 0.006 + speak * 0.4), 0.02);
    d = melt(d, ball(p - vec3(0.0, -0.68, 0.52), vec3(0.16, 0.13, 0.14)), 0.16);
    d = melt(d, rod(p, vec3(0.0, -0.6, -0.15), vec3(0.0, -1.7, -0.25), 0.36), 0.2);
    // Lids over the eyes.
    float lid = ball(q - vec3(0.27, 0.075, 0.545), vec3(0.128));
    float open_ = abs(q.y - 0.075 + 0.25 * (q.x - 0.27) * (q.x - 0.27)) - 0.05 * blink * sqrt(max(0.0, 1.0 - pow((q.x - 0.27) / 0.12, 2.0)));
    d = melt(d, max(lid, -open_), 0.02);
    return d;
  }
  float n(vec2 p) { return fract(sin(dot(floor(p), vec2(12.9898, 78.233))) * 43758.5453); }
  void main() {
    vec2 at = (u - 0.5) * vec2(shape, 1.0) * 2.0;
    float t = seconds; vec3 c = vec3(0.0);
    blink = smoothstep(0.0, 0.10, abs(fract(t / 4.3) - 0.5) * 4.3 - 0.04); speak = 0.035 * max(0.0, sin(t * 5.0) * sin(t * 1.3));
    float turn = 0.42 + 0.16 * sin(t * 0.31), nod = 0.05 * sin(t * 0.47) - 0.04;
    // Slices of the picture slip now and then, as on a tired screen.
    float slip = step(0.985, n(vec2(floor(u.y * 24.0), floor(t * 7.0)))) * 0.08; at.x += slip;
    vec3 ro = vec3(-0.12, -0.02, 4.4), rd = normalize(vec3(at.x - 0.42, at.y - 0.02, -3.6));
    float a = 0.0; bool hit = false; vec3 p;
    for (int i = 0; i < 70; i++) {
      p = ro + rd * a; p.yz = mat2(cos(nod), sin(nod), -sin(nod), cos(nod)) * p.yz; p.xz = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * p.xz;
      float d = min(head(p), length(vec3(abs(p.x), p.yz) - vec3(0.27, 0.075, 0.545)) - 0.112);
      if (d < 0.002) { hit = true; break; } a += d * 0.85; if (a > 8.0) break;
    }
    if (hit) {
      vec2 e = vec2(0.004, 0.0);
      vec3 nn = normalize(vec3(head(p + e.xyy) - head(p - e.xyy), head(p + e.yxy) - head(p - e.yxy), head(p + e.yyx) - head(p - e.yyx)));
      vec3 q = vec3(abs(p.x), p.yz); bool eye = length(q - vec3(0.27, 0.075, 0.545)) < 0.1135;
      if (eye) nn = normalize(q - vec3(0.27, 0.075, 0.545)) * vec3(sign(p.x), 1.0, 1.0);
      vec3 l = normalize(vec3(-0.75, 0.5, 0.45)), back = normalize(vec3(0.95, 0.1, -0.25));
      float dif = max(dot(nn, l), 0.0), rim = pow(max(dot(nn, back), 0.0), 1.6);
      float shut = clamp(head(p + nn * 0.09) / 0.09, 0.0, 1.0) * 0.6 + clamp(head(p + nn * 0.22) / 0.22, 0.0, 1.0) * 0.4;
      vec3 tone = vec3(0.95, 0.60, 0.50); float lips = smoothstep(0.075, 0.035, length((q.xy - vec2(0.0, -0.405)) * vec2(0.42, 1.0))) * step(0.5, p.z);
      tone = mix(tone, vec3(0.85, 0.10, 0.22), lips);
      float shade_ = smoothstep(0.10, 0.02, abs(q.y - 0.155 - 0.10 * (q.x - 0.2))) * smoothstep(0.07, 0.15, q.x) * smoothstep(0.48, 0.38, q.x) * step(0.3, p.z);
      tone *= 1.0 - 0.35 * shade_;
      float brow = smoothstep(0.028, 0.014, abs(q.y - 0.27 - 0.12 * (q.x - 0.15) + 0.5 * max(0.0, q.x - 0.36))) * smoothstep(0.1, 0.14, q.x) * smoothstep(0.5, 0.42, q.x) * step(0.2, p.z); tone *= 1.0 - 0.85 * brow;
      if (eye) { float iris = length(nn.xy * vec2(sign(p.x), 1.0) - vec2(sign(p.x) * 0.02 + 0.1, 0.02)); tone = mix(vec3(0.05, 0.02, 0.06), mix(vec3(0.25, 0.55, 0.9), vec3(0.9), smoothstep(0.42, 0.46, iris)), smoothstep(0.17, 0.2, iris)); }
      c = tone * (vec3(1.0, 0.72, 0.95) * dif * 0.95 * shut + vec3(0.12, 0.08, 0.34) * shut) + vec3(0.15, 0.45, 1.0) * rim * 1.1 * shut;
      float hl = pow(max(dot(reflect(rd, nn), l), 0.0), eye ? 60.0 : 18.0); c += hl * (eye ? 1.4 : 0.22 + lips * 0.6);
      // Hair, cut straight.
      float hair = step(0.44 - 0.12 * q.x * q.x, p.y - 0.32 * smoothstep(0.35, 0.62, q.x) * -1.6) * step(-0.2, -p.z + 0.86);
      hair = max(hair, step(p.z, 0.14)); c = mix(c, vec3(0.10, 0.03, 0.22) * (0.4 + 2.2 * pow(abs(dot(nn, normalize(vec3(0.2, 0.9, 0.4)))), 14.0)) + vec3(0.2, 0.4, 0.9) * rim * 0.5, hair);
    } else {
      vec2 g = at * 3.0; float k = n(vec2(g.x * 2.0, floor(t * 0.5))); float rise = fract(u.y * 0.6 - t * 0.05 + k);
      c = mix(vec3(0.10, 0.02, 0.24), vec3(0.42, 0.10, 0.62), u.y) * (0.5 + 0.5 * smoothstep(0.8, 1.0, rise));
    }
    // Lines of the city's script run along the foot.
    if (u.y < 0.12) { float x = u.x * 26.0 + t * 1.4; float m = step(0.35, n(vec2(x * 4.0, u.y * 70.0))) * step(0.18, fract(x)) * step(0.02, u.y) * step(u.y, 0.10); c = mix(vec3(0.02, 0.01, 0.05), vec3(0.62, 0.42, 0.6), m); }
    o = vec4(c * c * 1.6, 1.0);
  }`;
