/** Shader parts that several of the forge's materials share. Light in, light out, in the bake's own units. */

/** Haze lit by lamps, as it lies between the eye and a point. Used by the finish, and by surfaces inside mirrors. */
export const HAZE = /* glsl */ `
#define LAMPS 12
uniform vec3 lampAt[LAMPS];
uniform vec3 lampColor[LAMPS];
uniform vec3 lampAxis[LAMPS];
uniform float hazeMuch;
vec3 skyGlow(vec3 d) {
  float up = clamp(d.y, 0.0, 1.0);
  // Low cloud: brightest just over the roofs, where the city shines on it.
  vec3 low = vec3(0.052, 0.046, 0.066), high = vec3(0.010, 0.011, 0.020);
  return mix(low, high, pow(up, 0.55));
}
float hazeDepth(vec3 from, vec3 to) {
  float d = distance(from, to);
  float y = max(0.0, 0.5 * (from.y + to.y));
  return d * (0.0031 + 0.0016 * exp(-y * 0.12) + 0.0042 * smoothstep(110.0, 330.0, to.y));
}
vec3 lampHaze(vec3 from, vec3 dir, float far) {
  vec3 sum = vec3(0.0);
  for (int i = 0; i < LAMPS; i++) {
    vec3 q = from - lampAt[i];
    float b = dot(q, dir);
    float h = sqrt(max(dot(q, q) - b * b, 0.09));
    float s = (atan((far + b) / h) - atan(b / h)) / h;
    // A sign shines forward. Haze behind it stays dark.
    vec3 near = from + dir * clamp(-b, 0.0, far) - lampAt[i];
    float ahead = smoothstep(-0.5, 0.6, dot(normalize(near + 1e-4), lampAxis[i]));
    sum += lampColor[i] * s * (0.12 + 0.88 * ahead);
  }
  return sum * hazeMuch;
}
vec3 throughHaze(vec3 c, vec3 from, vec3 to) {
  vec3 dir = normalize(to - from);
  float k = 1.0 - exp(-hazeDepth(from, to));
  return mix(c, skyGlow(vec3(dir.x, max(dir.y, 0.02), dir.z)), k) + lampHaze(from, dir, min(distance(from, to), 140.0));
}
`;

/** Baked light from the volume: how much arrives at a point on a surface that faces n. */
export const VOLUME = /* glsl */ `
uniform mediump sampler3D volumeA;
uniform mediump sampler3D volumeB;
uniform vec3 lowA, sizeA, countA, lowB, sizeB, countB;
vec3 sideLight(mediump sampler3D v, vec3 q, vec3 count, float side) {
  float z = (clamp(q.z, 0.5 / count.z, 1.0 - 0.5 / count.z) + side) / 6.0;
  return texture(v, vec3(q.xy, z)).rgb;
}
vec3 boxLight(mediump sampler3D v, vec3 low, vec3 size, vec3 count, vec3 p, vec3 n) {
  vec3 q = ((p - low) / size * (count - 1.0) + 0.5) / count;
  vec3 w = n * n;
  return w.x * sideLight(v, q, count, n.x > 0.0 ? 0.0 : 1.0) + w.y * sideLight(v, q, count, n.y > 0.0 ? 2.0 : 3.0) + w.z * sideLight(v, q, count, n.z > 0.0 ? 4.0 : 5.0);
}
vec3 volumeLight(vec3 p, vec3 n) {
  vec3 q = p + n * 0.22;
  float up = smoothstep(6.6, 7.4, p.y);
  vec3 near = up < 1.0 ? boxLight(volumeA, lowA, sizeA, countA, q, n) : vec3(0.0);
  vec3 high = up > 0.0 ? boxLight(volumeB, lowB, sizeB, countB, q, n) : vec3(0.0);
  vec3 l = mix(near, high, up);
  // Past the edge of what was measured, only the sky and a little of the street.
  float out1 = max(max(abs(p.x) - 23.0, -48.0 - p.z), max(p.z - 14.0, p.y - 50.0));
  vec3 rest = vec3(0.020, 0.021, 0.032) * (0.7 + 0.3 * n.y) + vec3(0.05, 0.036, 0.026) * exp(-max(p.y, 0.0) / 14.0);
  return mix(l, rest, smoothstep(-4.0, 2.0, out1));
}
`;

/** Light in the open air, for rain and steam. */
export const AIR = HAZE + VOLUME;

/** What a smooth surface mirrors, from pictures taken at four places in the corner. */
export const MIRROR = /* glsl */ `
uniform samplerCube aroundStreet, aroundBar, aroundLobby, aroundHigh;
vec3 blurred(samplerCube m, vec3 d, float rough) { return textureLod(m, d, 5.0 * rough * (2.0 - rough)).rgb; }
vec3 insideBox(vec3 p, vec3 d, vec3 low, vec3 high, vec3 eye) {
  vec3 t = max((high - p) / d, (low - p) / d);
  float k = min(min(t.x, t.y), t.z);
  return p + d * max(k, 0.0) - eye;
}
vec3 around(vec3 p, vec3 d, float rough) {
  d += vec3(1e-5);
  if (p.x < -9.05 && p.x > -14.6 && p.z > -11.1 && p.z < -2.9 && p.y < 3.6) return blurred(aroundBar, insideBox(p, d, vec3(-14.5, 0.15, -11.0), vec3(-9.0, 3.5, -3.0), vec3(-10.6, 1.6, -7.0)), rough);
  if (p.x > 9.05 && p.x < 21.1 && p.z > -13.1 && p.z < -2.9 && p.y < 7.0) return blurred(aroundLobby, insideBox(p, d, vec3(9.0, 0.15, -13.0), vec3(21.0, 6.85, -3.0), vec3(13.0, 2.2, -8.0)), rough);
  vec3 low = blurred(aroundStreet, insideBox(p, d, vec3(-9.0, 0.0, -60.0), vec3(9.0, 90.0, 40.0), vec3(0.4, 2.2, -4.0)), rough);
  if (p.y < 8.0) return low;
  vec3 high = blurred(aroundHigh, insideBox(p, d, vec3(-9.0, 0.0, -80.0), vec3(9.0, 220.0, 60.0), vec3(0.0, 24.0, -8.0)), rough);
  return mix(low, high, smoothstep(8.0, 18.0, p.y));
}
/** How much of a mirror picture comes back, by Karis. */
vec3 returns(vec3 f0, float rough, float facing) {
  vec4 r = rough * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04);
  float a = min(r.x * r.x, exp2(-9.28 * facing)) * r.x + r.y;
  vec2 k = vec2(-1.04, 1.04) * a + r.zw;
  return f0 * k.x + k.y;
}
`;

export const VERTEX = /* glsl */ `
in vec4 tint;
in vec2 light;
out vec3 vAt;
out vec3 vNormal;
out vec2 vUv;
out vec4 vTint;
out vec2 vLight;
#include <skinning_pars_vertex>
void main() {
  vec4 p = vec4(position, 1.0);
  vec3 n = normal;
  #ifdef USE_SKINNING
    mat4 bones = skinWeight.x * getBoneMatrix(skinIndex.x) + skinWeight.y * getBoneMatrix(skinIndex.y) + skinWeight.z * getBoneMatrix(skinIndex.z) + skinWeight.w * getBoneMatrix(skinIndex.w);
    bones = bindMatrixInverse * bones * bindMatrix;
    p = bones * p;
    n = mat3(modelMatrix) * mat3(bones) * n;
  #endif
  #ifdef USE_INSTANCING
    p = instanceMatrix * p;
    n = mat3(instanceMatrix) * n;
  #endif
  p = modelMatrix * p;
  vAt = p.xyz;
  vNormal = n;
  vUv = uv;
  vTint = tint;
  vLight = light;
  gl_Position = projectionMatrix * viewMatrix * p;
}
`;

const HEAD = /* glsl */ `
in vec3 vAt;
in vec3 vNormal;
in vec2 vUv;
in vec4 vTint;
in vec2 vLight;
layout(location = 0) out vec4 color;
uniform float time;
uniform bool inMirror;
vec3 toLinear(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec4 hash4(vec2 p) { vec4 q = fract(vec4(p.xyxy) * vec4(0.1031, 0.1030, 0.0973, 0.1099)); q += dot(q, q.wzxy + 33.33); return fract((q.xxyz + q.yzzw) * q.zywx); }
`;

/** Every solid surface. SURFACE_ROAD and SURFACE_WALK lie under water, THIN is lit from the volume. */
export const SURFACE = HEAD + HAZE + VOLUME + MIRROR + /* glsl */ `
uniform sampler2D tileColor, tileRelief, cloud;
uniform sampler2D light0, light1, light2;
uniform float lightRange;
#ifdef BAKED
uniform sampler2D bakedColor, bakedNormal, bakedRest, bakedGlow;
uniform float glowMuch;
#endif
uniform float meters;
uniform vec3 own;
#ifndef BAKED
uniform float metal;
#endif
uniform vec2 roughness;
#ifdef WET
uniform sampler2D mirrorPicture;
uniform mat4 mirrorMatrix;
#endif
vec3 lampLight(sampler2D m) { vec3 c = texture(m, vLight).rgb; return c * c * c * lightRange; }
#ifdef SURFACE_ROAD
float bar(float x, float half1, float soft) { return 1.0 - smoothstep(half1 - soft, half1 + soft, abs(x)); }
/** Paint on the road: lines at the edge, dashes in the middle, a crossing. */
float roadPaint(vec2 p) {
  float s = fwidth(p.x) + 0.004;
  float edge = max(bar(abs(p.x) - 4.02, 0.05, s), bar(abs(p.x) - 3.84, 0.05, s));
  float dash = bar(p.x, 0.055, s) * smoothstep(0.0, 0.03, abs(fract(p.y / 6.0) - 0.5) - 0.17);
  float sy = fwidth(p.y) + 0.006;
  float cross1 = bar(mod(p.x + 0.45, 0.9) - 0.45, 0.225, s) * bar(p.y + 13.4, 1.5, sy) * step(abs(p.x), 3.7);
  float stop1 = bar(p.y + 10.9, 0.15, sy) * step(p.x, 3.7) * step(0.1, p.x);
  return max(max(edge * step(2.2, abs(p.y + 13.4)), dash * step(3.4, abs(p.y + 13.4))), max(cross1, stop1));
}
#endif
void main() {
  vec3 N = normalize(vNormal);
  vec3 toEye = cameraPosition - vAt;
  vec3 V = normalize(toEye);
  if (!gl_FrontFacing) N = -N;
  // Which way the surface's coordinates run, from how they change on screen.
  vec3 dp1 = dFdx(vAt), dp2 = dFdy(vAt);
  vec2 d1 = dFdx(vUv), d2 = dFdy(vUv);
  vec3 a = cross(dp2, N), b = cross(N, dp1);
  vec3 T = a * d1.x + b * d2.x, B = a * d1.y + b * d2.y;
  float inv = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-20));
  T *= inv; B *= inv;

  vec3 n = N;
  float rough = roughness.y;
  float deep = 1.0;
  #ifdef BAKED
    vec3 base = toLinear(texture(bakedColor, vUv).rgb);
    vec3 rest = texture(bakedRest, vUv).rgb;
    vec3 lean = texture(bakedNormal, vUv).xyz * 2.0 - 1.0;
    n = normalize(T * lean.x - B * lean.y + N * lean.z);
    float metal = rest.b;
    // Where the bumps get smaller than a pixel they turn into roughness, or wires would sparkle.
    vec3 change = fwidth(n);
    rough = sqrt(clamp(rest.g * rest.g + min(dot(change, change) * 0.25, 0.18), 0.002, 1.0));
    deep = rest.r;
  #else
    vec3 base = toLinear(vTint.rgb) * own;
  #endif
  #ifdef PRINT
    base *= toLinear(texture(tileColor, vUv).rgb);
  #endif
  #ifdef TILED
    vec2 at = vUv / meters;
    vec3 c = texture(tileColor, at).rgb;
    vec3 r = texture(tileRelief, at).rgb;
    vec2 slope = r.xy * 2.0 - 1.0;
    // The same few meters over and over give a wall away. Clouds of dirt that repeat far less often break it up.
    vec3 k1 = texture(cloud, vAt.zy * 0.031 + vAt.xx * 0.043).rgb;
    vec3 k2 = texture(cloud, vAt.xz * 0.037).rgb;
    vec3 clouds = mix(k1, k2, smoothstep(0.5, 0.8, abs(N.y)));
    base *= toLinear(c) * (0.62 + 0.76 * clouds.r);
    #ifdef HEIGHT
      float high = r.b;
      rough = 0.9;
    #else
      rough = clamp(r.b * roughness.x + roughness.y + (clouds.g - 0.5) * 0.12, 0.045, 1.0);
    #endif
    #ifdef SURFACE_ROAD
      vec2 q = vAt.xz;
      vec3 w1 = texture(cloud, q * 0.043 + 0.13).rgb, w2 = texture(cloud, q * 0.17).rgb, w3 = texture(cloud, q * 0.9).rgb;
      float paint = roadPaint(q);
      paint *= smoothstep(0.30, 0.52, w2.g * 0.6 + w3.b * 0.4 + high * 0.25 - 0.12);
      base = mix(base, vec3(0.42, 0.42, 0.40) * (0.6 + 0.4 * w2.r) * (0.75 + 0.25 * high), paint * 0.85);
      // Old repairs: blacker, smoother.
      float patch1 = smoothstep(0.60, 0.61, texture(cloud, floor(q * vec2(0.45, 0.16)) * 0.37).r) ;
      base *= mix(1.0, 0.62, patch1 * step(abs(q.x), 3.2));
      float level = (w1.r - 0.5) * 1.5 + (w2.r - 0.5) * 0.45 + smoothstep(3.2, 4.5, abs(q.x)) * 0.34 - 0.02;
      float water = smoothstep(0.02, 0.16, level - (high - 0.5) * 0.24);
      float damp = 1.0;
    #endif
    #ifdef SURFACE_WALK
      vec2 q = vAt.xz;
      vec3 w1 = texture(cloud, q * 0.061 + 0.41).rgb, w2 = texture(cloud, q * 0.23).rgb;
      float shelter = smoothstep(-8.9, -7.6, q.x) * (1.0 - smoothstep(8.2, 9.0, q.x) * 0.5);
      float level = (w1.r - 0.5) * 1.5 + (w2.r - 0.5) * 0.5 - 0.12;
      float water = smoothstep(0.02, 0.16, level - (high - 0.5) * 0.3) * shelter;
      float damp = (0.45 + 0.55 * w1.g) * shelter;
    #endif
    #ifdef WET
      base *= mix(1.0, 0.42, max(damp * 0.8, water));
      rough = mix(mix(0.85, 0.34, damp), 0.02, water);
      slope *= mix(mix(1.0, 0.75, damp), 0.0, water);
      // A little wind on the puddles, and drops.
      vec2 cell = floor(q * 3.0), f = fract(q * 3.0) - 0.5;
      vec4 h = hash4(cell);
      float age = fract(time * (0.55 + h.z * 0.5) + h.w);
      float far1 = length(f - (h.xy - 0.5) * 0.7);
      float ring = sin((far1 - age * 0.45) * 70.0) * exp(-abs(far1 - age * 0.45) * 26.0) * (1.0 - age);
      slope += water * (normalize(f - (h.xy - 0.5) * 0.7 + 1e-4) * ring * 0.10 + (texture(cloud, q * 0.6 + time * 0.012).rg - 0.5) * 0.010);
    #endif
    n = normalize(T * slope.x + B * slope.y + N * sqrt(max(0.05, 1.0 - dot(slope, slope))));
  #endif

  vec3 E;
  #ifdef THIN
    E = volumeLight(vAt, n) * deep;
    // Under and behind things less light arrives than the coarse volume says.
  #else
    vec3 t = normalize(cross(vec3(0.0, 1.0, 0.02), N)), u = cross(N, t);
    vec3 l0 = lampLight(light0), l1 = lampLight(light1), l2 = lampLight(light2);
    vec3 w = vec3(dot(n, 0.8164966 * t + 0.5773503 * N), dot(n, -0.4082483 * t + 0.7071068 * u + 0.5773503 * N), dot(n, -0.4082483 * t - 0.7071068 * u + 0.5773503 * N));
    w = clamp(w, 0.0, 1.0); w *= w;
    E = (l0 * w.x + l1 * w.y + l2 * w.z) / max(w.x + w.y + w.z, 1e-3);
  #endif

  float facing = clamp(dot(n, V), 0.001, 1.0);
  vec3 f0 = mix(vec3(0.04), base, metal);
  vec3 R = reflect(-V, n);
  if (dot(R, N) < 0.0) R = normalize(R - N * dot(R, N) * 1.02);
  vec3 seen = around(vAt, R, rough);
  // The pictures were taken in the open. In a corner the light that arrives says how much of them can be seen.
  float here = dot(E, vec3(0.3, 0.55, 0.15));
  float open = clamp(here / (0.05 + 0.6 * dot(blurred(aroundStreet, N, 1.0), vec3(0.3, 0.55, 0.15))), 0.0, 1.0);
  seen *= mix(1.0, open, 0.35 + 0.6 * rough);
  vec3 spec = seen * returns(f0, rough, facing);
  #ifdef WET
    if (!inMirror) {
      vec4 m = mirrorMatrix * vec4(vAt.x, vAt.y, vAt.z, 1.0);
      vec2 s = m.xy / m.w;
      vec3 flatV = normalize(vec3(n.x, 0.0, n.z) + 1e-6);
      vec2 lean = (mat3(viewMatrix) * (n - N)).xy;
      float stretch = 1.0 / (0.6 + 0.05 * length(toEye));
      vec3 sum = vec3(0.0); float all = 0.0;
      float lod = clamp(log2(1.0 + rough * 46.0), 0.0, 6.0);
      for (int i = -3; i <= 3; i++) {
        float g = exp(-float(i * i) * 0.22);
        vec2 o = lean * vec2(0.10, 0.22) * stretch + vec2(0.0, float(i) * rough * 0.05);
        sum += g * textureLod(mirrorPicture, clamp(s + o, 0.002, 0.998), lod).rgb;
        all += g;
      }
      vec3 back = sum / all;
      vec3 glaze = returns(vec3(0.025), rough, clamp(dot(mix(n, N, water), V), 0.001, 1.0));
      spec = back * glaze * mix(0.55 * damp + 0.1, 1.0, water);
    }
  #endif
  #ifdef BAKED
    spec *= clamp(pow(facing + deep, exp2(-16.0 * rough - 1.0)) - 1.0 + deep, 0.0, 1.0);
  #endif
  vec3 lit = E * base * (1.0 - metal) + spec;
  #ifdef BAKED
    // The pictures of the surroundings are too coarse for the sparkle of a sign on wet cloth, so the twelve largest lamps answer for themselves.
    vec3 glints = vec3(0.0);
    for (int i = 0; i < LAMPS; i++) {
      vec3 L = lampAt[i] - vAt;
      float d2 = max(dot(L, L), 0.5);
      L /= sqrt(d2);
      float nl = dot(n, L);
      if (nl <= 0.0) continue;
      float al = rough * rough + 0.10 + 0.25 / sqrt(d2), a2 = al * al;
      float sharp2 = (rough * rough + 0.02) / al;
      vec3 H = normalize(L + V);
      float nh = max(dot(n, H), 0.0), q = nh * nh * (a2 - 1.0) + 1.0;
      float D = a2 * sharp2 * sharp2 / (3.1416 * q * q);
      float vis = 0.25 / max(mix(nl * facing * 2.0, nl + facing, al), 0.05);
      vec3 F1 = f0 + (1.0 - f0) * pow(1.0 - max(dot(H, V), 0.0), 5.0);
      glints += lampColor[i] * F1 * (D * vis * nl * max(dot(-L, lampAxis[i]), 0.0) / d2);
    }
    // Light that the volume says never arrives here can't shine back either.
    lit += glints * 31.8 * 2.0 * open * deep;
  #endif
  #ifdef BAKED_GLOW
    lit += toLinear(texture(bakedGlow, vUv).rgb) * glowMuch;
  #endif
  if (inMirror) lit = throughHaze(lit, cameraPosition, vAt);
  color = vec4(lit, 1.0);
}
`;

/** Windows. Behind each is a box of a room, read from a picture of one. */
export const WINDOW = HEAD + HAZE + VOLUME + MIRROR + /* glsl */ `
uniform sampler2D rooms, cloud;
uniform vec3 room;
uniform float row;
uniform float lit;
void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(cameraPosition - vAt);
  vec2 cell = floor(vUv + 1e-4), f = fract(vUv + 1e-4);
  vec4 h = hash4(cell + row * 17.0), h2 = hash4(cell.yx + 71.0 + row);
  float whole = hash(vec2(cell.y, floor(cell.x / 23.0) + 5.0));
  // Offices light up by the floor, flats one by one.
  float on = row < 1.0 ? step(h.x, lit * (0.25 + 2.2 * whole * whole)) : step(h.x, lit);
  vec3 T = normalize(cross(vec3(0.0, 1.0, 0.0), N));
  vec3 d = vec3(dot(-V, T), -V.y, dot(-V, N)) / room;
  d.z = min(d.z, -1e-3);
  bool turned = h.z > 0.5;
  vec2 g = f;
  if (turned) { g.x = 1.0 - g.x; d.x = -d.x; }
  // Where the line of sight ends: a side wall, floor, ceiling or the back.
  vec2 side = (step(0.0, d.xy) - g) / (abs(d.xy) + 1e-6) * sign(d.xy + 1e-9);
  float k = min(min(side.x, side.y), -1.0 / d.z);
  vec3 hit = vec3(g + d.xy * k, -d.z * k);
  vec2 at = 0.5 + (hit.xy - 0.5) / (1.0 + clamp(hit.z, 0.0, 1.0));
  float which = floor(h.y * 7.999);
  vec2 place = vec2(mod(which, 4.0), 3.0 - (row * 2.0 + floor(which / 4.0)));
  vec2 gx = dFdx(vUv) * 0.25, gy = dFdy(vUv) * 0.25;
  at = clamp(at, 0.004, 0.996);
  vec3 inside = textureGrad(rooms, (place + at) * 0.25, gx, gy).rgb;
  vec3 warm = mix(vec3(1.0, 0.82, 0.62), vec3(0.86, 0.95, 1.08), step(0.45, h2.x));
  vec3 shine = inside * mix(0.35, 1.5, h2.y * h2.y) * (row < 1.0 ? mix(vec3(1.0), warm, 0.5) : warm) * on;
  shine += inside * 0.006 * (1.0 - on);
  // Dirt on the glass catches the street's light.
  float dirt = texture(cloud, vAt.zy * 0.21 + vAt.x * 0.13).r;
  vec3 E = volumeLight(vAt, N);
  // No pane hangs quite straight, so each mirrors its own piece of the city.
  vec2 pane = floor(vUv * vec2(4.0, 1.0));
  vec4 p = hash4(pane + 3.0);
  vec3 n = normalize(N + T * (p.x - 0.5) * 0.018 + vec3(0.0, (p.y - 0.5) * 0.018, 0.0));
  n = normalize(n + (T * (dirt - 0.5) + vec3(0.0, texture(cloud, vAt.yz * 0.13).g - 0.5, 0.0)) * 0.012);
  float facing = clamp(dot(n, V), 0.001, 1.0);
  vec3 seen = around(vAt, reflect(-V, n), 0.03 + 0.12 * dirt * dirt);
  float mirror = 0.045 + 0.955 * pow(1.0 - facing, 5.0);
  if (row < 1.0) mirror = 0.10 + 0.90 * pow(1.0 - facing, 4.2);
  vec3 lit1 = shine * (1.0 - mirror) * 0.9 + seen * mirror + E * vec3(0.028, 0.027, 0.024) * (0.3 + dirt);
  if (inMirror) lit1 = throughHaze(lit1, cameraPosition, vAt);
  color = vec4(lit1, 1.0);
}
`;

/** Things that shine by themselves: tubes, light boxes, lamps. */
export const GLOW = HEAD + HAZE + /* glsl */ `
#ifdef PRINTED
uniform sampler2D prints;
#endif
void main() {
  float power = exp2(vTint.a * 255.0 / 32.0) - 1.0;
  vec3 c = toLinear(vTint.rgb);
  #ifdef PRINTED
    c = toLinear(texture(prints, vUv).rgb);
  #endif
  #ifdef TUBE
    // Gas glows through the whole tube: white hot down the middle, its true color at the rim.
    float f = clamp(dot(normalize(vNormal), normalize(cameraPosition - vAt)), 0.0, 1.0);
    c = mix(c * 0.55, c + 0.16 + 0.35 * c, f * f);
    float who = floor(vAt.y * 0.7) + floor(vAt.z * 0.31);
    power *= 0.97 + 0.03 * sin(time * 50.0 + who);
  #endif
  #ifdef BEACON
    c = vec3(1.0, 0.05, 0.02);
    power = 34.0 * smoothstep(0.1, 0.9, sin(time * 1.9 + floor(vAt.x * 0.02) * 1.3) * 0.5 + 0.6);
  #endif
  vec3 lit = c * power;
  if (inMirror) lit = throughHaze(lit, cameraPosition, vAt);
  color = vec4(lit, 1.0);
}
`;

/** Clear glass one can look through. The lobby's front mirrors the street. */
export const PANE = HEAD + HAZE + VOLUME + MIRROR + /* glsl */ `
uniform sampler2D cloud;
void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(cameraPosition - vAt);
  if (dot(N, V) < 0.0) N = -N;
  float dirt = texture(cloud, vAt.zy * 0.33 + vAt.x * 0.21).r;
  vec3 n = normalize(N + (vec3(texture(cloud, vAt.yz * 0.09).g) - 0.5) * 0.008);
  float facing = clamp(dot(n, V), 0.001, 1.0);
  float f = 0.05 + 0.95 * pow(1.0 - facing, 5.0);
  vec3 seen = around(vAt + N * 0.12, reflect(-V, n), 0.02);
  vec3 film = volumeLight(vAt, N) * 0.02 * smoothstep(0.4, 0.8, dirt);
  float a = clamp(f + 0.03, 0.0, 1.0);
  color = vec4((seen * f + film) / a, a);
}
`;

/** The screen as large as a house: a face drawn by lamps two centimeters apart. */
/** Clear film with rain on it. Lamps behind it make it glow, drops turn what's behind them upside down. */
export const FILM = HEAD + HAZE + VOLUME + MIRROR + /* glsl */ `
uniform sampler2D cloud;
void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(cameraPosition - vAt);
  if (dot(N, V) < 0.0) N = -N;
  vec3 P = vAt;
  float a = vUv.x * 0.7854, r = vUv.y;
  vec2 flat2 = r * 0.56 * vec2(cos(a), sin(a));
  float ripple = texture(cloud, flat2 * 1.7).g - 0.5;
  // Drops sit still on the film, larger toward the rim.
  float bead = 0.0; vec2 lean = vec2(0.0);
  for (int k = 0; k < 2; k++) {
    float cell = k == 0 ? 0.0085 : 0.019;
    vec2 q = flat2 / cell + float(k) * 7.3, i = floor(q), f = fract(q) - 0.5;
    vec4 h = hash4(i + float(k) * 31.0);
    vec2 d = f - (h.xy - 0.5) * 0.5;
    float size = (0.12 + 0.24 * h.z) * step(h.w, k == 0 ? 0.55 : 0.30 + 0.3 * r), l = length(d) / max(size, 1e-3);
    if (l < 1.0) { bead = sqrt(1.0 - l * l); lean = d / max(size, 1e-3); }
  }
  bead *= clamp(1.6 - fwidth(flat2.x + flat2.y) / 0.004, 0.0, 1.0);
  vec3 side = normalize(cross(N, vec3(0.0, 1.0, 0.31))), up = cross(side, N);
  vec3 n = normalize(N + (side * ripple + up * (texture(cloud, flat2.yx * 1.3).r - 0.5)) * 0.16 + (side * lean.x + up * lean.y) * 1.1 * step(0.01, bead));
  float facing = clamp(dot(n, V), 0.001, 1.0);
  float f = 0.05 + 0.95 * pow(1.0 - facing, 5.0);
  vec3 seen = around(P, reflect(-V, n), 0.06);
  float dirt = texture(cloud, flat2 * 2.3 + 0.4).r;
  float milk = 0.05 + 0.05 * dirt + 0.05 * smoothstep(0.97, 0.995, r) + 0.10 * smoothstep(0.03, 0.0, min(fract(vUv.x), 1.0 - fract(vUv.x)) * r);
  vec3 lit = (volumeLight(P, N) + volumeLight(P, -N)) * milk * 0.5;
  for (int i = 0; i < LAMPS; i++) {
    vec3 L = lampAt[i] - P;
    float d2 = max(dot(L, L), 0.5);
    L /= sqrt(d2);
    // Straight through, with a wide soft edge: the halo that clear film has in front of a sign.
    float ahead = max(dot(L, -V), 0.0);
    lit += lampColor[i] * max(dot(-L, lampAxis[i]), 0.0) / d2 * (0.030 * pow(ahead, 24.0) + 0.006 * pow(ahead, 5.0));
  }
  vec3 through = bead > 0.01 ? around(P, normalize(-V - (side * lean.x + up * lean.y) * 1.5), 0.05) : vec3(0.0);
  float cover = clamp(f + milk + 0.55 * step(0.01, bead) * bead, 0.0, 1.0);
  vec3 all = seen * f + lit + through * 0.55 * bead;
  color = vec4(all / cover, cover);
}
`;
export const SCREEN = HEAD + HAZE + /* glsl */ `
uniform sampler2D film;
/** One of sixteen pictures: eight turns of a head with open eyes, then the same with closed ones. */
vec3 frame(vec2 p, float k) {
  vec2 at = vec2(mod(k, 4.0), 3.0 - floor(k / 4.0));
  return toLinear(textureLod(film, (at + clamp(p, 0.002, 0.998)) / 4.0, 0.0).rgb);
}
void main() {
  vec2 px = vec2(480.0, 280.0);
  vec2 g = vUv * px;
  vec2 c = (floor(g) + 0.5) / px;
  float roll = step(0.985, hash(vec2(floor(time * 7.0), 3.0)));
  float line = hash(vec2(floor(c.y * 70.0), floor(time * 14.0)));
  c.x += roll * (line - 0.5) * 0.05;
  float turn = 3.5 + 3.5 * sin(time * 0.33 + 0.9 * sin(time * 0.13));
  float k0 = min(floor(turn), 6.0), part = smoothstep(0.0, 1.0, turn - k0);
  float beat = fract(time / 4.3), shut = smoothstep(0.0, 0.012, beat) * (1.0 - smoothstep(0.022, 0.045, beat));
  vec3 a = mix(mix(frame(c, k0), frame(c, k0 + 1.0), part), mix(frame(c, k0 + 8.0), frame(c, k0 + 9.0), part), shut);
  float seen = clamp(1.4 - max(fwidth(g.x), fwidth(g.y)) * 1.1, 0.0, 1.0);
  vec2 f = fract(g) - 0.5;
  float dot1 = smoothstep(0.46, 0.20, length(f)) * 2.1;
  a *= mix(1.0, dot1, seen);
  vec2 panel = fract(vUv * vec2(12.0, 7.0));
  a *= 0.965 + 0.035 * hash(floor(vUv * vec2(12.0, 7.0)));
  a *= smoothstep(0.0, 0.006, min(min(panel.x, 1.0 - panel.x), min(panel.y, 1.0 - panel.y)));
  vec3 lit = a * 5.5 + 0.004;
  if (inMirror) lit = throughHaze(lit, cameraPosition, vAt);
  color = vec4(lit, 1.0);
}
`;
