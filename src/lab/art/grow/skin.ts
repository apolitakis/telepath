import { Color, DoubleSide, FrontSide, GLSL3, Matrix4, NormalBlending, ShaderMaterial, Vector2, Vector3, Vector4, type IUniform } from 'three';
import { tidy } from '../../../render/day.ts';
import { FIELD_READ, SKY } from './light.ts';
import { HAZE } from './air.ts';
import { NOISE } from './noise.ts';
import { SIZES, LAYER } from './surfaces.ts';

/** What every material shares: the surfaces, the light, the mirrored street and the time. */
export const shared: Record<string, IUniform> = {
  tidy,
  skins: { value: null }, reliefs: { value: null },
  field0: { value: null }, field1: { value: null }, field2: { value: null },
  around: { value: null }, aroundAt: { value: new Vector3(0, 3, -4) }, aroundMean: { value: 0.1 }, aroundOn: { value: 0 },
  mirror: { value: null }, toMirror: { value: new Matrix4() }, mirrorOn: { value: 0 },
  rain: { value: null }, squeeze: { value: 0 },
  keyAt: { value: new Vector3() }, keyColor: { value: new Color(0, 0, 0) }, toKey: { value: new Matrix4() }, keyStill: { value: null }, keyMoving: { value: null },
  seconds: { value: 0 }, pixels: { value: new Vector2(1280, 720) },
  /** People, as rounded rods that take light away from the ground: feet and head, with the radius in w. */
  rodLow: { value: [new Vector4(), new Vector4(), new Vector4(), new Vector4()] }, rodHigh: { value: [new Vector4(), new Vector4(), new Vector4(), new Vector4()] },
};

const LUMA = 'float luma(vec3 c) { return dot(c, vec3(0.25, 0.6, 0.15)); }\n';
const AROUND = /* glsl */ `
uniform samplerCube around;
uniform vec3 aroundAt;
uniform float aroundMean, aroundOn;
${LUMA}
/** What a mirror at p shows in direction d. The street's two walls stand where they stand, so reflections in windows line up. */
vec3 mirrored(vec3 p, vec3 d, float rough) {
  vec3 lo = vec3(-9.0, 0.0, -70.0), hi = vec3(9.0, 170.0, 30.0);
  if (p.x > lo.x - 0.6 && p.x < hi.x + 0.6) {
    p.x = clamp(p.x, lo.x + 0.01, hi.x - 0.01); p.y = max(p.y, 0.01);
    vec3 t = max((lo - p) / d, (hi - p) / d);
    d = p + d * min(min(t.x, t.y), t.z) - aroundAt;
  } else rough = max(rough, 0.6); // Indoors nobody has looked around, so only the rough tone is right.
  return textureLod(around, d, rough * (2.2 - rough) * 7.2).rgb * aroundOn;
}
`;
/** The lamp that throws real shadows. */
export const KEY = /* glsl */ `
uniform vec3 keyAt, keyColor; uniform mat4 toKey; uniform sampler2D keyStill, keyMoving;
float keyDeep(float d) { return 0.12 * 32.0 / (32.0 - d * 31.88); }
float keyOpen(vec3 p, int taps) {
  vec4 q = toKey * vec4(p, 1.0); if (q.w < 0.12) return 0.0;
  vec2 at = q.xy / q.w; if (max(abs(at.x - 0.5), abs(at.y - 0.5)) > 0.495) return 0.0;
  float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853, z = q.w - 0.015 - 0.004 * q.w;
  if (taps < 2) return step(z, keyDeep(textureLod(keyStill, at, 0.0).r)) * step(z, keyDeep(textureLod(keyMoving, at, 0.0).r));
  // How far away is what stands in between? The closer it is, the sharper its edge.
  float near = 0.0, many = 0.0, sum = 0.0;
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 2.4 + turn; vec2 o = vec2(cos(a), sin(a)) * sqrt((float(i) + 0.5) / 8.0) * 0.035 / max(q.w, 0.5);
    float d = min(keyDeep(textureLod(keyStill, at + o, 0.0).r), keyDeep(textureLod(keyMoving, at + o, 0.0).r));
    if (d < z) { near += d; many += 1.0; }
  }
  if (many < 0.5) return 1.0;
  near /= many; float wide = clamp((z - near) / near * 0.17, 0.0025, 0.4) / (7.46 * q.w);
  wide = max(wide, 0.0006);
  for (int i = 0; i < taps; i++) {
    float a = float(i) * 2.4 + turn; vec2 o = vec2(cos(a), sin(a)) * sqrt((float(i) + 0.5) / float(taps)) * wide;
    sum += step(z, keyDeep(textureLod(keyStill, at + o, 0.0).r)) * step(z, keyDeep(textureLod(keyMoving, at + o, 0.0).r));
  }
  return sum / float(taps);
}
/** Its light at p, over pi, and the way to it. */
vec3 keyLight(vec3 p, vec3 n, out vec3 to) {
  to = keyAt - p; float d2 = dot(to, to); to /= sqrt(d2);
  float down = to.y; if (down < 0.2 || dot(n, to) < -0.2 || d2 > 700.0 || keyColor.r <= 0.0) return vec3(0.0);
  return keyColor * down * smoothstep(0.24, 0.42, down) / (3.14159 * max(d2, 0.05)) * keyOpen(p + n * 0.02, 14);
}
`;
const SHADE = /* glsl */ `
vec3 fresnel(vec3 f0, float rough, float nv) {
  vec4 r = rough * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04);
  float a = min(r.x * r.x, exp2(-9.28 * nv)) * r.x + r.y;
  vec2 ab = vec2(-1.04, 1.04) * a + r.zw;
  return f0 * ab.x + ab.y;
}
/** Everything a surface sends to the eye from the light around it. */
vec3 shade(vec3 p, vec3 flatN, vec3 n, vec3 v, vec3 color, float rough, float metal, float open, float shiny) {
  vec3 from, mean, f1, m1;
  vec3 e = lit(p + flatN * 0.3, n, from, mean);
  float nv = clamp(dot(n, v), 0.02, 1.0);
  vec3 f0 = mix(vec3(0.04) * shiny, color, metal);
  vec3 c = color * (1.0 - metal) * e * open;
  // Most of the light here comes from one side. That side leaves a highlight.
  float way = length(from), k = min(way / luma(mean), 0.98);
  vec3 l = from / max(way, 1e-6), hv = normalize(l + v);
  float a = max(rough * rough, 0.05 + 0.5 * (1.0 - k)), nh = max(dot(n, hv), 0.0), nl = max(dot(n, l), 0.0), q = nh * nh * (a * a - 1.0) + 1.0;
  float vis = 0.5 / (nl * (nv * (1.0 - a) + a) + nv * (nl * (1.0 - a) + a) + 1e-4);
  vec3 fr = f0 + (1.0 - f0) * pow(1.0 - clamp(dot(v, hv), 0.0, 1.0), 5.0);
  c += fr * a * a / (3.14159 * q * q) * vis * nl * mean * 12.566 * k * open * (1.0 - smoothstep(0.65, 0.2, rough) * aroundOn);
  // And the lamp overhead, with its shadows.
  vec3 kl, ke = keyLight(p, flatN, kl); float kn = max(dot(n, kl), 0.0);
  if (kn > 0.0 && ke.r > 0.0) {
    vec3 kh = normalize(kl + v); float ka = max(rough * rough, 0.012), kd = max(dot(n, kh), 0.0); kd = kd * kd * (ka * ka - 1.0) + 1.0;
    float kv = 0.5 / (kn * (nv * (1.0 - ka) + ka) + nv * (kn * (1.0 - ka) + ka) + 1e-4);
    c += ke * kn * (color * (1.0 - metal) + 3.14159 * min(ka * ka / (3.14159 * kd * kd), 60.0) * kv * (f0 + (1.0 - f0) * pow(1.0 - clamp(dot(v, kh), 0.0, 1.0), 5.0)));
  }
  vec3 r = reflect(-v, n);
  // A tilted normal can look into its own surface.
  r += flatN * max(0.0, -dot(r, flatN)) * 1.02;
  float here = clamp(luma(mean) / aroundMean, 0.06, 1.6);
  vec3 seen = mix(mean * 1.1, mirrored(p, normalize(r), rough) * mix(1.0, here, clamp(0.35 + rough, 0.0, 1.0)), aroundOn);
  c += seen * fresnel(f0, rough, nv) * mix(open, 1.0, 0.3);
  return c;
}
`;

/** Reflections and highlights: with a picture of the surroundings, or in a city that has none. */
export const SHINE = AROUND + KEY + SHADE;
export const SHINE_CITY = `const float aroundMean = 0.05, aroundOn = 1.0;\n${LUMA}vec3 mirrored(vec3 p, vec3 d, float rough) { return skyGlow(d); }\nvec3 keyLight(vec3 p, vec3 n, out vec3 to) { to = dayWay; return daySun.r > 0.0 && dot(n, dayWay) > -0.1 ? daySun * dayShadow(p, n, 1.3) : vec3(0.0); }\n${SHADE}`;

const vertex = /* glsl */ `
in vec4 pen; in vec4 tint;
#ifdef WORN
in vec4 rest;
#endif
out vec3 vObject, vObjectN, vWorld, vWorldN; out vec4 vPen, vTint;
flat out float vLayer;
#include <common>
#include <skinning_pars_vertex>
void main() {
  vec3 transformed = position, objectNormal = normal;
  vObject = position; vObjectN = normal;
#ifdef WORN
  vObject = rest.xyz;
#endif
  vLayer = pen.x; vPen = pen; vTint = tint;
#ifdef USE_INSTANCING_COLOR
  vTint.rgb *= instanceColor;
#endif
#ifdef USE_SKINNING
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
#endif
  mat4 place = modelMatrix;
#ifdef USE_INSTANCING
  place = modelMatrix * instanceMatrix;
  vObject += fract(instanceMatrix[3].xyz * vec3(7.13, 3.7, 5.31)) * 3.0;
#endif
  vec4 w = place * vec4(transformed, 1.0);
  vWorld = w.xyz;
  vWorldN = mat3(place) * objectNormal;
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (w.xyz - cameraPosition), 1.0);
}`;

const fragment = /* glsl */ `
precision highp sampler2DArray; precision highp sampler3D;
in vec3 vObject, vObjectN, vWorld, vWorldN; in vec4 vPen, vTint; flat in float vLayer;
out vec4 result;
uniform sampler2DArray skins, reliefs;
uniform float seconds, tidy;
uniform vec4 rodLow[4], rodHigh[4];
${NOISE}
${FIELD_READ}
${SKY}
${HAZE}
${SHINE}
const float SIZE[${SIZES.length}] = float[](${SIZES.map((s) => s.toFixed(3)).join(', ')});
const float WEATHER = ${LAYER.weather}.0;
#ifdef GROUND
uniform sampler2D mirror; uniform mat4 toMirror; uniform float mirrorOn; uniform vec2 pixels;
#endif
vec4 smp(sampler2DArray t, vec2 p, vec2 dx, vec2 dy, float layer, float size) { return textureGrad(t, vec3(p / size, layer), dx / size, dy / size); }
/** How much of the light from l the people let through. */
float rods(vec3 p, vec3 l, float wide) {
  float open = 1.0;
  for (int i = 0; i < 4; i++) {
    if (rodLow[i].w <= 0.0) continue;
    vec3 a = rodLow[i].xyz - p, ab = rodHigh[i].xyz - rodLow[i].xyz;
    if (dot(a, a) > 30.0) continue;
    // The place on the rod nearest to the ray, then a cone of light around the ray against a ball there.
    float bl = dot(ab, l), t = clamp((bl * dot(a, l) - dot(a, ab)) / max(dot(ab, ab) - bl * bl, 1e-4), 0.0, 1.0);
    vec3 c = a + ab * t;
    float along = dot(c, l), off = length(c - l * max(along, 0.0)), r = mix(rodLow[i].w, rodHigh[i].w, t);
    float s = smoothstep(r * 0.55, r + wide * max(along, 0.0) + 0.03, off);
    open *= mix(1.0, s, smoothstep(-0.1, 0.15, along) * exp(-max(along, 0.0) * 0.35));
    // And the sky they stand in front of.
    float d = length(c);
    open *= 1.0 - 0.5 * clamp(r * r / (d * d + 1e-3), 0.0, 1.0);
  }
  return open;
}
void main() {
  float layer = floor(vLayer + 0.5), size = SIZE[int(layer)];
  vec3 dw1 = dFdx(vWorld), dw2 = dFdy(vWorld), do1 = dFdx(vObject), do2 = dFdy(vObject);
  vec3 n = normalize(vWorldN) * (gl_FrontFacing ? 1.0 : -1.0), v = normalize(cameraPosition - vWorld), side = abs(vObjectN);
  vec4 color, relief; vec2 dux, duy;
  vec3 r1 = cross(dw2, n), r2 = cross(n, dw1); float det = dot(dw1, r1); vec3 bump = vec3(0.0);
#ifdef THREEWAY
  vec3 w = pow(side, vec3(9.0)); w /= w.x + w.y + w.z;
  color = relief = vec4(0.0);
  for (int k = 0; k < 3; k++) {
    if (w[k] < 0.04) continue;
    vec2 q = k == 0 ? vObject.zy : k == 1 ? vObject.xz : vObject.xy;
    dux = k == 0 ? do1.zy : k == 1 ? do1.xz : do1.xy; duy = k == 0 ? do2.zy : k == 1 ? do2.xz : do2.xy;
    vec4 rl = smp(reliefs, q, dux, duy, layer, size);
    color += w[k] * smp(skins, q, dux, duy, layer, size); relief += w[k] * rl;
    vec2 s = rl.xy * 2.0 - 1.0;
    bump += w[k] * (s.x * (dux.x * r1 + duy.x * r2) + s.y * (dux.y * r1 + duy.y * r2));
  }
#else
  int k = side.x > side.y && side.x > side.z ? 0 : side.y > side.z ? 1 : 2;
  vec2 q = k == 0 ? vObject.zy : k == 1 ? vObject.xz : vObject.xy;
  dux = k == 0 ? do1.zy : k == 1 ? do1.xz : do1.xy; duy = k == 0 ? do2.zy : k == 1 ? do2.xz : do2.xy;
  color = smp(skins, q, dux, duy, layer, size); relief = smp(reliefs, q, dux, duy, layer, size);
  vec2 slope = relief.xy * 2.0 - 1.0;
#endif
  vec3 c = color.rgb * color.rgb;
  float rough = relief.z * vPen.y, metal = relief.w, dirt = vPen.z, open = 1.0;
  float up = n.y, wall = 1.0 - smoothstep(0.3, 0.7, abs(up));
#ifndef GROUND
  c *= mix(vec3(1.0), pow(vTint.rgb, vec3(2.2)) * 1.65, color.a);
  metal = max(metal, vTint.a);
#endif
  // Weather. Rain runs down walls, dust and water lie on what faces up, and the street splashes back.
  vec2 wp = wall > 0.5 ? vec2(vWorld.x + vWorld.z, vWorld.y) : vWorld.xz, w1 = wall > 0.5 ? vec2(dw1.x + dw1.z, dw1.y) : dw1.xz, w2 = wall > 0.5 ? vec2(dw2.x + dw2.z, dw2.y) : dw2.xz;
  vec4 weather = smp(skins, wp, w1, w2, WEATHER, 6.0); weather.rgb *= weather.rgb;
  float splash = wall * smoothstep(1.1, 0.0, vWorld.y + 0.6 * weather.g) * dirt;
#ifndef GROUND
  {
    float run = weather.r * wall, blot = weather.g;
    vec3 grime = vec3(0.034, 0.029, 0.023);
    float grim = clamp(dirt * (0.75 * run + 0.55 * smoothstep(0.45, 1.0, blot) + 0.35 * weather.b * blot) * (1.0 - 0.67 * tidy) + 0.75 * splash, 0.0, 0.92);
    c = mix(c, c * 0.25 + grime, grim);
    metal *= 1.0 - 0.7 * grim;
    rough = mix(rough, 0.78, grim * 0.6);
    float wet = smoothstep(0.75, 0.95, up) * smoothstep(0.35, 0.6, weather.a) * smoothstep(0.1, 0.4, dirt);
    c *= 1.0 - 0.45 * wet; rough = mix(rough, 0.12, wet);
    // Last hour's rain still shines in the streaks.
    float shine = run * wall * dirt; rough = mix(rough, 0.3, shine * 0.6);
  }
#endif
#ifndef THREEWAY
  float keep = 1.0;
#ifdef GROUND
  // Where water stands: in the wheel ruts, along the curb, and wherever the ground has sunk.
  vec4 far = smp(skins, vWorld.zx * 0.31 + 1.7, dw1.zx * 0.31, dw2.zx * 0.31, WEATHER, 6.0);
  float high = color.a, sunk = far.a * 0.62 + weather.a * 0.38;
#ifdef ROAD
  float rut = exp(-pow((abs(abs(vWorld.x) - 2.1) - 0.75) * 2.2, 2.0)), gutter = smoothstep(3.6, 4.5, abs(vWorld.x));
  float level = sunk + 0.06 * rut + 0.24 * gutter - 0.5 + 0.035;
#else
  float level = sunk - 0.63;
#endif
  float water = smoothstep(-0.015, 0.03, level - (high - 0.5) * 0.22), damp = smoothstep(-0.3, -0.02, level);
#ifdef FLOOR
  water = damp = 0.0; vec2 slabs = abs(fract(vWorld.xz / 1.2) - 0.5) * 1.2; float gap = smoothstep(0.594, 0.5975, max(slabs.x, slabs.y));
  c *= 1.0 - 0.8 * gap;
#endif
  c = c * mix(0.8, 0.42, max(damp, water)) * (1.0 - 0.35 * weather.g);
  c = mix(c, vec3(0.012, 0.0115, 0.010), 0.55 * water);
#ifndef FLOOR
  rough = mix(mix(rough, 0.34 + 0.25 * relief.z, 0.55 + 0.45 * damp), 0.035, water);
#endif
  keep = mix(0.75, 0.02, water);
  metal = 0.0;
#endif
  slope *= keep;
  bump = slope.x * (dux.x * r1 + duy.x * r2) + slope.y * (dux.y * r1 + duy.y * r2);
#endif
  vec3 m = abs(det) > 1e-14 ? normalize(abs(det) * n + sign(det) * bump) : n;
#ifdef GROUND
  // Air moves over the puddles.
  vec2 rp = vWorld.xz * 7.0 + vec2(seconds * 0.5, seconds * 0.31);
  vec2 wave = vec2(grad(rp, ivec2(4096), 3), grad(rp + 71.3, ivec2(4096), 4)) * 0.0035 * water * exp(-0.05 * length(vWorld - cameraPosition));
  m = normalize(m + vec3(wave.x, 0.0, wave.y));
#endif
  // Tiny bumps too far away to see still blur what they mirror.
  vec3 dn1 = dFdx(m), dn2 = dFdy(m);
  rough = sqrt(sqrt(clamp(rough * rough * rough * rough + min(0.35 * (dot(dn1, dn1) + dot(dn2, dn2)), 0.12), 0.0, 1.0)));
  vec3 from, mean; lit(vWorld + n * 0.3, n, from, mean);
#ifdef SHADED
  open *= rods(vWorld + n * 0.01, normalize(from + n * 0.02 * length(from)), 0.55 * (1.3 - min(length(from) / luma(mean), 1.0)) + 0.12);
#endif
  vec3 shown;
#ifdef GROUND
  shown = c * lit(vWorld + n * 0.3, m, from, mean) * open;
  vec3 kl, ke = keyLight(vWorld, n, kl); shown += c * ke * max(dot(m, kl), 0.0);
  float nv = clamp(dot(m, v), 0.02, 1.0);
  vec3 r = reflect(-v, m); r.y = abs(r.y);
  vec4 at = toMirror * vec4(vWorld + r * 5.0, 1.0);
  vec2 uv = at.xy / at.w;
  float lod = rough * 6.5; vec3 seen = vec3(0.0); float all = 0.0;
  // Rough water smears light toward you far more than sideways.
  for (int i = -4; i <= 4; i++) {
    float g = exp(-float(i * i) * 0.14);
    seen += g * min(textureLod(mirror, uv + vec2(0.0, float(i) * rough * 0.045), lod).rgb, vec3(14.0)); all += g;
  }
  seen = mix(mean, seen / all, mirrorOn);
  shown += seen * fresnel(vec3(mix(0.034, 0.021, water)), rough, nv) * mix(1.0 - 0.35 * rough, 1.0, water);
#else
  shown = shade(vWorld, n, m, v, c, clamp(rough, 0.04, 1.0), metal, open, 1.0);
  shown += pow(vTint.rgb, vec3(2.2)) * vPen.w;
#endif
  result = vec4(hazed(shown, vWorld, cameraPosition), 1.0);
#ifdef DECAL
  result.a = DECAL;
#endif
}`;

/** The one material nearly everything is drawn with. The pen's numbers sit in the shape itself. */
export function skin(kind: { ground?: 'road' | 'walk' | 'floor'; threeway?: boolean; shaded?: boolean; both?: boolean; rest?: boolean } = {}): ShaderMaterial {
  const defines: Record<string, string> = {};
  if (kind.ground) defines.GROUND = '';
  if (kind.ground === 'road') defines.ROAD = '';
  if (kind.ground === 'floor') defines.FLOOR = '';
  if (kind.threeway) defines.THREEWAY = '';
  if (kind.shaded || kind.ground) defines.SHADED = '';
  if (kind.rest) defines.WORN = '';
  return new ShaderMaterial({ glslVersion: GLSL3, vertexShader: vertex, fragmentShader: fragment, uniforms: shared, defines, side: kind.both ? DoubleSide : FrontSide, blending: NormalBlending });
}
