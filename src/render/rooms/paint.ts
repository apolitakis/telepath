import { Color, DoubleSide, GLSL3, ShaderMaterial, Vector4, type IUniform, type Texture } from 'three';
import { SURFACES, type SurfaceId } from '../../content/night.ts';
import { TELLY } from '../../lab/art/grow/glass.ts';
import { FIELD_NONE } from '../../lab/art/grow/light.ts';
import { NOISE } from '../../lab/art/grow/noise.ts';
import { LAYER, type Skin } from '../../lab/art/grow/surfaces.ts';
import { surfaces } from '../night-surfaces.ts';
import { PARTS, type Stacks, type Whole } from '../real.ts';
import { CLIPS, MOST_BLOCKS } from './plan.ts';

/** Pixels that describe one room in the picture `facts`, and the first one that holds a block. */
export const FACTS = 32;
export const BLOCKS_AT = 10;
/** And the one with the television: where it stands, and whether it's on. */
export const TV_AT = 30;

/** What a room's things are made of, by the kit's own names: which photograph, how much of its hue stays, how rough, how much metal, and how strongly it shows. */
const MADE: Partial<Record<Skin, readonly [of: SurfaceId, hue: number, rough: number, metal?: number, much?: number]>> = {
  wood: ['dark_wooden_planks', 0.25, 0.75, 0, 0.55], cloth: ['dirty_carpet', 0.05, 1, 0, 0.4], steel: ['metal_plate_02', 0.05, 0.5, 0.75, 0.3], enamel: ['worn_plaster_wall', 0.05, 0.55, 0, 0.18],
  zinc: ['metal_plate_02', 0.05, 0.5, 0.8, 0.5], tile: ['long_white_tiles', 0.1, 0.35, 0, 0.9], polymer: ['hangar_concrete_floor', 0, 0.5, 0, 0.1], film: ['hangar_concrete_floor', 0, 0.8, 0, 0],
};
const layer = (id: SurfaceId): number => SURFACES.findIndex((s) => s.id === id);
const row = (v: readonly number[]): string => `vec4(${v.map((x) => x.toFixed(4)).join(', ')})`;
const table = (name: string, rows: readonly string[]): string => `const vec4 ${name}[${rows.length}] = vec4[${rows.length}](${rows.join(', ')});`;
const look = ([of, hue, rough, metal = 0, much = 1, size = 1]: readonly [SurfaceId, number, number, number?, number?, number?]): [string, string, string] => {
  const s = SURFACES[layer(of)];
  return [row([layer(of), s.wide * size, hue, rough]), row([...s.mean, metal]), row([much, 0, 0, 0])];
};
const tables = (names: readonly [string, string, string], list: readonly (readonly [string, string, string])[]): string => names.map((n, i) => table(n, list.map((l) => l[i]))).join('\n');
const skins = Object.entries(LAYER).toSorted((a, b) => a[1] - b[1]).map(([s]) => look(MADE[s as Skin] ?? ['hangar_concrete_floor', 0.1, 0.7, 0, 0.3]));
/** Carpet, boards, concrete, tiles, straw mats, and then plaster for walls and ceilings. The last number makes the picture larger. */
const ground = ([['dirty_carpet', 0.1, 1, 0, 1], ['dark_wooden_planks', 0.35, 0.6, 0, 0.9], ['hangar_concrete_floor', 0.1, 0.45, 0, 0.7], ['long_white_tiles', 0.15, 0.35, 0, 0.7, 4], ['dirty_carpet', 0.1, 1, 0, 0.5], ['worn_plaster_wall', 0.05, 1, 0, 0.22]] as const).map(look);

/** The streets' light, read at the corners of things, where there is no pixel to shake the edges of shadows with. */
const CORNERS = FIELD_NONE.replaceAll('gl_FragCoord.xy', 'vec2(0.5)');
const VERTEX = /* glsl */ `
precision highp sampler2D;
uniform sampler2D facts;
in vec4 iAt, iSize, iPaint; in float iRoom;
#ifdef KIT
#ifndef SHELL
in vec4 pen, tint;
#endif
out vec4 vPen, vTint; out vec3 vAt, vFlat;
#ifndef SHELL
flat out float vThin;
#endif
#endif
#ifdef SOFT
in vec4 color; uniform float most;
#endif
#if defined(PROP) || defined(TENANT)
out vec2 vUv;
#endif
flat out vec4 vPaint;
#ifdef TENANT
in vec4 skinIndex, skinWeight; in float soft, part; uniform sampler2D poses; uniform vec4 clips[CLIPS]; uniform int rowAt; uniform float seconds, mosts[PARTS]; flat out int vPart; uniform mat4 toRest; out float vRise;
/** What one bone does in a clip at a time in seconds, blended between its two nearest pictures. */
void bend(vec4 clip, float at, inout vec3 p, inout vec3 n) {
  float f = fract(at * clip.z) * clip.y; int a = int(f), b = a + 1 >= int(clip.y) ? 0 : a + 1, top = rowAt + int(clip.x + 0.5); f = fract(f);
  vec4 x = vec4(0.0), y = vec4(0.0), z = vec4(0.0);
  for (int i = 0; i < 4; i++) {
    float w = skinWeight[i]; if (w <= 0.0) continue; int k = int(skinIndex[i] + 0.5) * 3;
    x += w * mix(texelFetch(poses, ivec2(k, top + a), 0), texelFetch(poses, ivec2(k, top + b), 0), f);
    y += w * mix(texelFetch(poses, ivec2(k + 1, top + a), 0), texelFetch(poses, ivec2(k + 1, top + b), 0), f);
    z += w * mix(texelFetch(poses, ivec2(k + 2, top + a), 0), texelFetch(poses, ivec2(k + 2, top + b), 0), f);
  }
  n = vec3(dot(x.xyz, n), dot(y.xyz, n), dot(z.xyz, n)); p = vec3(dot(x, vec4(p, 1.0)), dot(y, vec4(p, 1.0)), dot(z, vec4(p, 1.0)));
}
#endif
out vec3 vWorld, vIn, vInN; out float vSoft;
flat out vec4 fO, fX, fZ, fPlane, fClip, fLight, fOwn, fBulb, fOut; flat out vec3 fWalls, fFloor; flat out float fBox; flat out int fRow;
${NOISE}
${CORNERS}
vec4 fact(int r, int k) { return texelFetch(facts, ivec2(k, r), 0); }
void main() {
  int r = int(iRoom + 0.5); fRow = r;
  fO = fact(r, 0); fX = fact(r, 1); fZ = fact(r, 2); fPlane = fact(r, 3); fClip = fact(r, 4); fLight = fact(r, 5); fOwn = fact(r, 6); fBulb = fact(r, 7); fWalls = fact(r, 8).rgb; fFloor = fact(r, 9).rgb;
  fBox = iPaint.a; vSoft = 1.0; vPaint = iPaint;
#ifdef SHELL
  vec3 p = position * vec3(fO.w, fX.w, fZ.w), n = normal;
  vIn = p; vInN = n; vAt = p; vFlat = normal; vPen = vec4(0.0); vTint = vec4(1.0);
#else
#ifdef TENANT
  // For people, the size says what they do: a clip, how far they are in it, and another clip that it blends into.
  vec3 p = position, n = normal; bend(clips[int(iSize.x + 0.5)], seconds + iSize.y, p, n);
  if (iSize.w > 0.0) { vec3 p2 = position, n2 = normal; bend(clips[int(iSize.z + 0.5)], seconds + iSize.y, p2, n2); p = mix(p, p2, iSize.w); n = mix(n, n2, iSize.w); }
  n = normalize(n); vPart = int(part + 0.5); vRise = (toRest * vec4(position, 1.0)).y; vSoft = min(1.0, soft / mosts[vPart]);
#else
  vec3 p = position * iSize.xyz, n = normalize(normal.xyz / iSize.xyz);
#endif
  float c = cos(iAt.w), s = sin(iAt.w);
  vIn = iAt.xyz + vec3(p.x * c + p.z * s, p.y, p.x * s - p.z * c);
  vInN = vec3(n.x * c + n.z * s, n.y, n.x * s - n.z * c);
#ifdef KIT
  vAt = p + iSize.w * vec3(3.1, 0.0, 5.3); vFlat = normal.xyz; vPen = pen; vThin = step(0.0, iAt.z) * step(iAt.z, 0.14);
  vTint = vec4(pow(tint.rgb, vec3(2.2)), tint.a); if (dot(tint.rgb, vec3(1.0)) > 2.999) vTint.rgb = iPaint.rgb;
#endif
#endif
#if defined(PROP) || defined(TENANT)
  vUv = uv;
#endif
#ifdef SOFT
  vSoft = min(1.0, color.g / most);
#endif
  vWorld = fO.xyz + fX.xyz * vIn.x + vec3(0.0, vIn.y, 0.0) + fZ.xyz * vIn.z;
  // By day most lamps are off, as the glass has it from afar.
  fLight.rgb *= mix(1.0, 0.45, dayHow.x);
  // The city's own light at this window, which is all that a dark room has, and whether the sun gets to it.
  vec3 from, mean, mid = fO.xyz + fX.xyz * (fClip.x + fClip.y) * 0.5 + vec3(0.0, (fClip.z + fClip.w) * 0.5, 0.0);
  fOut = vec4(lit(mid + fPlane.xyz * 0.4, fPlane.xyz, from, mean) * 2.4, daySun.r > 0.0 && dot(dayWay, fPlane.xyz) > 0.0 ? dayShadow(mid, fPlane.xyz, 1.0) : 0.0);
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (vWorld - cameraPosition), 1.0);
}`;

const ROOM = /* glsl */ `
precision highp sampler2D; precision highp sampler2DArray;
uniform sampler2D facts; uniform vec3 dayWay, daySun;
in vec3 vWorld, vIn, vInN; in float vSoft;
flat in vec4 fO, fX, fZ, fPlane, fClip, fLight, fOwn, fBulb, fOut; flat in vec3 fWalls, fFloor; flat in float fBox; flat in int fRow; flat in vec4 vPaint; uniform float seconds;
out vec4 result;
${NOISE}
${TELLY}
vec3 turned(vec3 v) { return vec3(dot(v, fX.xyz), v.y, dot(v, fZ.xyz)); }
/** Every room is only seen through its own window. That way rooms may reach into each other where a tower is too thin for them. Gives the way to the glass. */
float window() {
  vec3 d = vWorld - cameraPosition;
  float t = (fPlane.w - dot(fPlane.xyz, cameraPosition)) / dot(fPlane.xyz, d);
  vec3 hit = cameraPosition + d * t - fO.xyz; float x = dot(hit, fX.xyz);
  if (!(t > 0.0) || t > 1.0 || x < fClip.x || x > fClip.y || hit.y < fClip.z || hit.y > fClip.w) discard;
  return t * length(d);
}
float inSpan(float x, float lo, float hi, float w) { return clamp((min(x + w * 0.5, hi) - max(x - w * 0.5, lo)) / max(w, 1e-4), 0.0, 1.0); }
/** How bright the ceiling is at a place, as the glass draws it from afar. */
float lamps(vec2 p, float w) {
  int type = int(fLight.w + 0.5);
  if (type == 0) { vec2 g = p / vec2(1.8, 2.4); float off = h3(ivec3(floor(g), int(fOwn.y * 99.0))).x; return inSpan(fract(g.x), 0.34, 0.66, w / 1.8) * inSpan(fract(g.y), 0.25, 0.75, w / 2.4) * step(0.14, off) * 3.6; }
  if (type == 1) return inSpan(fract(p.y / 1.9 + fOwn.y), 0.46, 0.54, w / 1.9) * 7.5 * inSpan(p.x, 0.25, fO.w - 0.25, w);
  if (type == 2) { vec2 g = (fract(p / 1.25) - 0.5) * 1.25; return mix(smoothstep(0.055 + w * 0.5, 0.045, length(g)) * 9.0, 0.09, smoothstep(0.1, 0.6, w)); }
  if (type == 3) return inSpan(fract(p.x / 1.5), 0.47, 0.53, w / 1.5) * inSpan(fract((p.y - 1.0) / 2.1 + 0.5), 0.2, 0.8, w / 2.1) * 9.0;
  return 0.0;
}
/** What a television throws into the room, which is often all the light there is. */
vec3 tvLight(vec3 q, vec3 n) {
  vec4 tv = texelFetch(facts, ivec2(${TV_AT}, fRow), 0); if (tv.w <= 0.0) return vec3(0.0);
  vec3 to = tv.xyz - q; float d2 = dot(to, to);
  return telly(seconds, fOwn.y) * tv.w * (0.1 + 3.2 * max(dot(n, to) / sqrt(d2 + 1e-4) + 0.15, 0.0) / (0.5 + d2));
}
/** Light from the lamps on something at q that faces n: corners are darker, and so is what lies under or beside something large. */
vec3 lampLight(vec3 q, vec3 n, out float open, out float shade) {
  vec3 dims = vec3(fO.w, fX.w, fZ.w), lo = exp(-max(q, 0.0) * 4.5), hi = exp(-max(dims - q, 0.0) * 4.5), a = abs(n);
  lo.z = 0.0; vec3 corner = 1.0 - 0.42 * max(lo, hi) * (1.0 - a); open = corner.x * corner.y * corner.z; shade = 1.0;
  bool office = fLight.w < 3.5; vec3 to = office ? vec3(0.0, dims.y - q.y, 0.0) : fBulb.xyz - q;
  int many = int(fBulb.w + 0.5);
  for (int i = 0; i < many; i++) {
    if (i == int(fBox)) continue;
    vec3 m = texelFetch(facts, ivec2(${BLOCKS_AT} + i * 2, fRow), 0).xyz, h = texelFetch(facts, ivec2(${BLOCKS_AT} + 1 + i * 2, fRow), 0).xyz, e = q - m;
    float near = length(max(abs(e + n * 0.22) - h, 0.0)) / 0.22, wide = length(max(abs(e + n * 0.75) - h, 0.0)) / 0.75;
    open *= mix(1.0, min(near, 1.0), 0.55) * mix(1.0, min(wide, 1.0), 0.45);
    vec3 inv = 1.0 / (to + vec3(1e-4)), t0 = (-h - e) * inv, t1 = (h - e) * inv, s0 = min(t0, t1), s1 = max(t0, t1);
    float in_ = max(max(s0.x, s0.y), max(s0.z, 0.0)), out_ = min(min(s1.x, s1.y), min(s1.z, 1.0));
    if (out_ > in_) { vec3 c = e + to * (in_ + out_) * 0.5; float edge = min(h.x - abs(c.x), h.z - abs(c.z)), soft = office ? 0.3 : 0.03 + 0.14 * length(to) * in_; shade *= 1.0 - (office ? 0.6 : 0.9) * smoothstep(0.0, soft, edge); }
  }
  if (office) {
    float up = max(dims.y - q.y, 0.15); vec4 d = vec4(q.x, dims.x - q.x, q.z + 1.0, dims.z - q.z) / up; d = d / sqrt(1.0 + d * d);
    float over = (d.x + d.y) * (d.z + d.w) * 0.25;
    return fLight.rgb * ((0.62 * max(n.y, 0.0) * over + 0.50 * (1.0 - a.y) * mix(0.7, 1.0, q.y / dims.y)) * shade + 0.22 + 0.12 * max(-n.y, 0.0));
  }
  float d2 = dot(to, to);
  return fLight.rgb * (0.16 + 2.3 * max(dot(n, to) / sqrt(d2), 0.0) / (0.7 + d2) * shade);
}
vec3 windowLight(vec3 q, vec3 n) {
  vec3 to = vec3((fClip.x + fClip.y) * 0.5, (fClip.z + fClip.w) * 0.5, 0.0) - q; float area = (fClip.y - fClip.x) * (fClip.w - fClip.z), d2 = dot(to, to), d = sqrt(d2) + 1e-3;
  return fOut.rgb * area * (max(dot(n, to) / d, 0.0) * 0.85 + 0.12) * (0.1 + max(q.z, 0.0) / d) / (3.14159 * d2 + area);
}
/** The sun through the window. It lies on the floor in the window's shape, and furniture stands in its way. */
vec3 sunLight(vec3 q, vec3 n) {
  vec3 l = turned(dayWay); float facing = dot(n, l); if (fOut.a < 0.01 || l.z > -0.02 || facing <= 0.0) return vec3(0.0);
  float t = max(q.z, 0.0) / -l.z; vec2 p = q.xy + l.xy * t, w = vec2(0.02 + 0.02 * t);
  float in_ = smoothstep(-w.x, w.x, min(p.x - fClip.x, fClip.y - p.x)) * smoothstep(-w.y, w.y, min(p.y - fClip.z, fClip.w - p.y)); if (in_ <= 0.0) return vec3(0.0);
  int many = int(fBulb.w + 0.5); vec3 inv = 1.0 / (l * t + vec3(1e-4));
  for (int i = 0; i < many; i++) {
    if (i == int(fBox)) continue;
    vec3 e = q - texelFetch(facts, ivec2(${BLOCKS_AT} + i * 2, fRow), 0).xyz, h = texelFetch(facts, ivec2(${BLOCKS_AT} + 1 + i * 2, fRow), 0).xyz, t0 = (-h - e) * inv, t1 = (h - e) * inv, s0 = min(t0, t1), s1 = max(t0, t1);
    float from = max(max(s0.x, s0.y), max(s0.z, 0.0)), to = min(min(s1.x, s1.y), min(s1.z, 1.0)); in_ *= 1.0 - smoothstep(0.0, 0.06, (to - from) * t);
  }
  return daySun * fOut.a * facing * in_;
}
vec3 paintRoom(vec3 color, vec3 q, vec3 n, float rough, float metal, float worn) {
  // A relief too fine for the picture glitters, so it goes into the roughness.
  vec3 nx = dFdx(n), ny = dFdy(n); rough = sqrt(min(rough * rough + min(dot(nx, nx) + dot(ny, ny), 0.35), 1.0));
  float open, shade; vec3 v = normalize(turned(cameraPosition - vWorld));
  vec3 e = lampLight(q, n, open, shade), w = windowLight(q, n) + tvLight(q, n), sun = sunLight(q, n); open *= worn;
  vec3 c = color * (1.0 - metal) * ((e + w) * open + sun), f0 = mix(vec3(0.04), color, metal), dims = vec3(fO.w, fX.w, fZ.w);
  float nv = clamp(dot(n, v), 0.02, 1.0); vec3 f = f0 + (max(vec3(1.0 - rough), f0) - f0) * pow(1.0 - nv, 5.0), r = reflect(-v, n);
  // What it mirrors: the lamps on the ceiling, or the walls in their light.
  vec3 seen = fLight.rgb * fWalls * 0.55 + fOut.rgb * 0.05;
  if (fLight.w < 3.5) {
    if (r.y > 0.02) { float t = (dims.y - q.y) / r.y; vec3 p = q + r * t; float in_ = smoothstep(-0.3, 0.1, min(min(p.x, dims.x - p.x), min(p.z + 0.5, dims.z - p.z))); seen = mix(seen, fLight.rgb * (0.16 + lamps(p.xz, 0.02 + t * rough * rough * 2.2)), in_); }
  } else {
    vec3 l = normalize(fBulb.xyz - q), h = normalize(l + v); float a = max(rough * rough, 0.01), k = max(dot(n, h), 0.0); k = k * k * (a * a - 1.0) + 1.0;
    c += f * fLight.rgb * shade * min(a * a / (k * k), 40.0) * 0.28 * max(dot(n, l), 0.0) / (0.35 + 0.25 * dot(fBulb.xyz - q, fBulb.xyz - q));
  }
  return c + seen * f * mix(open, 1.0, 0.3);
}
/** Nothing outshines a lamp, and a broken number would spread over the whole picture. */
vec4 done(vec3 c, float far) { return vec4(c.r + c.g + c.b < 1e5 ? min(max(c, 0.0), vec3(24.0)) : vec3(0.0), far); }
`;

const PHOTO = /* glsl */ `
uniform sampler2DArray surfColor, surfNormal;
/** A photographed surface in a color of one's own. */
void photo(vec4 A, vec4 B, float much, vec2 at, vec3 t, vec3 b, inout vec3 c, inout vec3 n, out float rough, out float metal) {
  vec2 uv = at / A.y; vec3 map = texture(surfColor, vec3(uv, A.x)).rgb, relief = texture(surfNormal, vec3(uv, A.x)).rgb;
  const vec3 L = vec3(0.25, 0.6, 0.15);
  c *= mix(vec3(1.0), min(mix(vec3(dot(map, L) / dot(B.rgb, L)), map / max(B.rgb, vec3(0.005)), A.z), 2.4), much);
  vec2 lean = (relief.xy * 2.0 - 1.0) * much; n = normalize(n + t * lean.x + b * lean.y);
  rough = clamp(mix(A.w, relief.z * A.w, much), 0.06, 1.0); metal = B.w;
}
`;

const uniformsOf = (facts: IUniform, more: Record<string, IUniform> = {}): Record<string, IUniform> => ({ facts, ...more });

/** Floor, walls and ceiling. `city` holds what the streets' light needs. */
export function shellPaint(facts: IUniform, city: Record<string, IUniform>): ShaderMaterial {
  return new ShaderMaterial({
    glslVersion: GLSL3, side: DoubleSide, defines: { KIT: 1, SHELL: 1 }, uniforms: uniformsOf(facts, { ...city, ...surfaces }), vertexShader: VERTEX,
    fragmentShader: /* glsl */ `${ROOM}${PHOTO}
      ${tables(['GROUND_A', 'GROUND_B', 'GROUND_C'], ground)}
      void main() {
        float far = window(), rough, metal; vec3 q = vIn, n = normalize(vInN), c, dims = vec3(fO.w, fX.w, fZ.w); bool office = fLight.w < 3.5; float w = length(fwidth(q));
        int type = int(fLight.w + 0.5);
        if (n.y > 0.5) {
          int kind = int(fOwn.w + 0.5); c = fFloor; vec2 at = q.xz + floor(fOwn.xy * 37.0); vec3 t = vec3(1.0, 0.0, 0.0), b = vec3(0.0, 0.0, 1.0);
          if (kind == 0) { vec2 g = floor(q.xz / 0.5); c *= 0.9 + 0.2 * h3(ivec3(g, 3)).x; if (mod(g.x + g.y, 2.0) > 0.5) { at = at.yx; } }
          if (kind == 4) {
            // Straw mats with dark borders, each half as wide as it is long.
            vec2 g = q.xz / vec2(0.9, 1.8); g.y += 0.5 * mod(floor(g.x), 2.0); vec2 e = abs(fract(g) - 0.5) * vec2(0.9, 1.8); float rim = inSpan(e.x, 0.42, 0.45, w);
            c *= 0.93 + 0.1 * sin(q.z * 900.0) * smoothstep(0.004, 0.001, w) + 0.06 * h3(ivec3(floor(g), 7)).x; c = mix(c, vec3(0.03, 0.045, 0.035), rim); c *= 1.0 - 0.5 * inSpan(e.y, 0.895, 0.9, w);
          }
          photo(GROUND_A[kind], GROUND_B[kind], GROUND_C[kind].x, at, t, b, c, n, rough, metal);
          if (kind == 1) rough *= 0.8;
          // Tiles are laid flat, and what is left of their relief only bends the lamps in them a little.
          if (kind == 3) n = normalize(mix(vec3(0.0, 1.0, 0.0), n, 0.2));
        } else if (n.y < -0.5) {
          c = office ? vec3(0.40) : vec3(0.52, 0.51, 0.48); photo(GROUND_A[5], GROUND_B[5], office ? 0.05 : 0.2, q.xz, vec3(1.0, 0.0, 0.0), vec3(0.0, 0.0, 1.0), c, n, rough, metal);
          if (type == 3) c *= 0.35;
          else if (office) { vec2 g = (abs(fract(q.xz / 0.6) - 0.5) - 0.5) * 0.6; float rail = max(inSpan(-g.x, -0.012, 0.012, w), inSpan(-g.y, -0.012, 0.012, w)); c *= 1.0 - 0.45 * rail; c *= 0.94 + 0.1 * h3(ivec3(floor(q.xz / 0.6), 9)).x; }
          float on = type == 3 ? 0.0 : lamps(q.xz, w);
          // Panels are little mirrors in rows, brightest in the middle of each.
          if (type == 0 && on > 0.0) { vec2 g = fract(q.xz / vec2(0.1, 0.3)); on *= mix(0.9, 0.55 + 0.75 * smoothstep(0.5, 0.1, abs(g.x - 0.5)), smoothstep(0.03, 0.008, w)); }
          if (on > 0.02) { result = done(fLight.rgb * (on + 0.2), far); return; }
        } else {
          bool back = abs(n.z) > 0.5; vec2 at = back ? q.xy : q.zy; vec3 t = back ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 0.0, 1.0);
          c = fWalls * 0.9; if (office && back && fOwn.z > 0.55) c = mix(vec3(0.16, 0.20, 0.24), vec3(0.34, 0.20, 0.13), step(0.78, fOwn.z));
          // Offices get a new coat every few years, flats don't.
          photo(GROUND_A[5], GROUND_B[5], office ? 0.07 : 0.26, at + fOwn.xz * 9.0, t, vec3(0.0, 1.0, 0.0), c, n, rough, metal);
          float skirt = inSpan(q.y, 0.0, 0.09, w); c = mix(c, office ? vec3(0.06) : vec3(0.45, 0.42, 0.37), skirt); c *= 1.0 - 0.6 * inSpan(q.y, 0.088, 0.1, w);
          // A socket here and there.
          float cell = floor(at.x / 2.3); vec2 s = vec2(at.x - (cell + 0.5) * 2.3, q.y - 0.3); c = mix(c, vec3(0.62, 0.60, 0.55) * (1.0 - 0.7 * inSpan(length(s * vec2(1.0, 1.0)), 0.014, 0.024, w)), inSpan(s.x, -0.04, 0.04, w) * inSpan(s.y, -0.04, 0.04, w));
          if (!office) c = mix(c, vec3(0.50, 0.48, 0.44), inSpan(q.y, dims.y - 0.06, dims.y, w));
        }
        result = done(paintRoom(c, q, n, rough, metal, 1.0), far);
      }`,
  });
}

/** Furniture drawn with the kit. */
export function kitPaint(facts: IUniform, city: Record<string, IUniform>): ShaderMaterial {
  return new ShaderMaterial({
    glslVersion: GLSL3, side: DoubleSide, defines: { KIT: 1 }, uniforms: uniformsOf(facts, { ...city, ...surfaces }), vertexShader: VERTEX,
    fragmentShader: /* glsl */ `${ROOM}${PHOTO}
      in vec4 vPen, vTint; in vec3 vAt, vFlat; flat in float vThin;
      ${tables(['MADE_A', 'MADE_B', 'MADE_C'], skins)}
      void main() {
        float far = window(), rough, metal; vec3 n = normalize(vInN), v = turned(cameraPosition - vWorld), c = vTint.rgb; if (dot(n, v) < 0.0) n = -n;
        if (vPen.w > 0.01) {
          // Lamps are as bright as the room they light. A screen shines by itself.
          vec3 on = vPen.w > 1.5 ? c * max(fLight.rgb, vec3(0.0)) : vPaint.g < 0.01 ? dot(c, vec3(0.4)) * telly(seconds, fOwn.y) * vPaint.r * 1.6 : c; result = done(on * vPen.w, far); return;
        }
        vec3 a = abs(vFlat), t, b; vec2 at; if (a.y > a.x && a.y > a.z) { at = vAt.xz; t = vec3(1.0, 0.0, 0.0); b = vec3(0.0, 0.0, 1.0); } else if (a.x > a.z) { at = vAt.zy; t = vec3(0.0, 0.0, 1.0); b = vec3(0.0, 1.0, 0.0); } else { at = vAt.xy; t = vec3(1.0, 0.0, 0.0); b = vec3(0.0, 1.0, 0.0); }
        int skin = int(vPen.x + 0.5); float m = MADE_C[skin].x; photo(MADE_A[skin], MADE_B[skin], m, at, t, b, c, n, rough, metal);
        vec3 sum = paintRoom(c, vIn, n, clamp(rough * vPen.y, 0.06, 1.0), max(metal, vTint.a), 1.0);
        // Light from the room comes through curtains and blinds.
        if (vIn.z < 0.19 && vThin > 0.5) { float open, shade; sum += c * lampLight(vec3(vIn.xy, 0.2), vec3(-n.x, n.y, abs(n.z)), open, shade) * 0.75; }
        result = done(sum, far);
      }`,
  });
}

/** What the files' own materials hold, see `skinOf` in real.ts. */
export interface Skinned { map: Texture | null; bump: Texture | null; orm: Texture | null; glows: Texture | null }
/** One part of a thing from public/props, with its own pictures, in the light of a room. */
export function propPaint(facts: IUniform, city: Record<string, IUniform>, from: ShaderMaterial): ShaderMaterial {
  const u = from.uniforms;
  const keep = Object.fromEntries(Object.entries(from.defines as Record<string, unknown>).filter(([k]) => ['MAP', 'BUMP', 'ORM', 'GLOWS', 'SOFT', 'CUT', 'LEAF'].includes(k)));
  return new ShaderMaterial({
    glslVersion: GLSL3, side: DoubleSide, defines: { PROP: 1, ...keep }, vertexShader: VERTEX,
    uniforms: uniformsOf(facts, { ...city, map: u.map, bump: u.bump, orm: u.orm, glows: u.glows, tint: u.tint, most: u.most, visor: u.visor, ...Object.fromEntries(['rough_', 'metal_'].map((k) => [k, u[k]])) }),
    fragmentShader: /* glsl */ `${ROOM}
      uniform sampler2D map, bump, orm, glows; uniform vec3 tint; uniform vec4 visor; uniform float rough_, metal_; in vec2 vUv;
      void main() {
        float far = window(); vec3 c = tint, v = turned(cameraPosition - vWorld);
      #ifdef MAP
        vec4 m = texture(map, vUv); c *= m.rgb;
        #ifdef CUT
          if (m.a < CUT) discard;
        #endif
      #endif
        vec3 n0 = normalize(vInN); if (dot(n0, v) < 0.0) n0 = -n0; vec3 n = n0;
      #ifdef BUMP
        vec3 dx = dFdx(vIn), dy = dFdy(vIn); vec2 ux = dFdx(vUv), uy = dFdy(vUv);
        // The same axes a picture has on the surface, from how both change over a pixel.
        float det = ux.x * uy.y - ux.y * uy.x;
        if (abs(det) > 1e-14) { vec3 t = normalize((dx * uy.y - dy * ux.y) * sign(det)), b = normalize((dy * ux.x - dx * uy.x) * sign(det)); vec2 s = texture(bump, vUv).xy * 2.0 - 1.0; n = normalize(t * s.x + b * s.y + n0 * sqrt(max(1.0 - dot(s, s), 0.0025))); }
      #endif
        float rough = rough_, metal = metal_, worn = clamp(vSoft * 1.1, 0.0, 1.0);
      #ifdef ORM
        vec3 o = texture(orm, vUv).rgb; rough *= o.g; metal *= o.b; worn *= mix(1.0, o.r, 0.7);
      #endif
        vec3 sum = paintRoom(c, vIn, n, clamp(rough, 0.08, 1.0), metal, worn);
      #ifdef GLOWS
        // Screens stay on after the lamps go out, only dimmer.
        sum += texture(glows, vUv).rgb * visor.rgb * (0.35 + 0.5 * min(max(fLight.r, fLight.b), 1.0)) * (vPaint.g < 0.01 ? vPaint.r * (0.4 + telly(seconds, fOwn.y)) : vec3(1.0));
      #endif
        result = done(sum, far);
      }`,
  });
}
/** Blocks have to fit in front of the picture's edge. */
export const ROOM_FOR_BLOCKS = BLOCKS_AT + MOST_BLOCKS * 2 <= FACTS;

/** Somebody who lives there: a far body in one piece, as `wholeOf` in real.ts draws it on the street, in the light of their room. */
export function tenantPaint(facts: IUniform, city: Record<string, IUniform>, who: Record<'poses' | 'clips' | 'rowAt', IUniform>, { pieces: [of], stacks }: { pieces: Whole[]; stacks: Stacks }): ShaderMaterial {
  const fill = <T>(list: readonly T[], rest: T): T[] => [...list, ...Array.from({ length: PARTS - list.length }, () => rest)];
  return new ShaderMaterial({
    glslVersion: GLSL3, side: DoubleSide, defines: { TENANT: 1, PARTS, CLIPS: CLIPS.length }, vertexShader: VERTEX,
    uniforms: uniformsOf(facts, {
      ...city, ...who, maps: { value: stacks.maps }, reliefs: { value: stacks.reliefs }, mapsBig: { value: stacks.mapsBig }, reliefsBig: { value: stacks.reliefsBig }, reliefsOdd: { value: stacks.reliefsOdd },
      toRest: { value: of.toRest }, tints: { value: fill(of.parts.map(({ paint, most }) => paint.color.clone().multiply(most)), new Color(0)) }, mosts: { value: fill(of.parts.map(({ paint, most }) => (paint.vertexColors ? most.g : 1)), 1) },
      // 1 for skin, 2 for hair, 16 for clothes, which come in many colors, and 32 for those that reach from the shoulders down to the shoes.
      looks: { value: fill(of.looks.map((l, i) => new Vector4(l.x, l.y, l.z, (l.w % 4) + ({ coat: 16, shell: 16, cloth: 48 }[of.parts[i].paint.name] ?? 0))), new Vector4()) }, layers: { value: fill(of.layers, new Vector4(-1, -1, -1, -1)) },
    }),
    fragmentShader: /* glsl */ `${ROOM}
      precision highp sampler2DArray; uniform sampler2DArray maps, reliefs, mapsBig, reliefsBig, reliefsOdd; uniform vec3 tints[PARTS]; uniform vec4 looks[PARTS], layers[PARTS];
      flat in int vPart; in vec2 vUv; in float vRise;
      vec4 reliefOf(float l, vec2 at) { return l >= 192.0 ? texture(reliefs, vec3(at * 0.5, l - 192.0)) : l >= 128.0 ? texture(reliefsOdd, vec3(at, l - 128.0)) : l >= 64.0 ? texture(reliefsBig, vec3(at, l - 64.0)) : texture(reliefs, vec3(at, l)); }
      void main() {
        float far = window(); vec4 made = looks[vPart], lay = layers[vPart]; int kind = int(made.w + 0.5); vec3 c = tints[vPart], v = turned(cameraPosition - vWorld);
        if (lay.x >= 0.0) { vec4 m = lay.x >= 64.0 ? texture(mapsBig, vec3(vUv, lay.x - 64.0)) : texture(maps, vec3(vUv, lay.x)); c *= m.rgb; if (m.a < made.z * 0.8) discard; }
        // Nobody wears their street clothes at home: the weave stays, in a color of their own. The smallest copy of a picture is its average.
        if ((kind & 16) != 0) { vec3 mean = (lay.x >= 64.0 ? textureLod(mapsBig, vec3(vUv, lay.x - 64.0), 12.0) : textureLod(maps, vec3(vUv, lay.x), 12.0)).rgb * tints[vPart]; const vec3 L = vec3(0.3, 0.6, 0.1); vec3 dye = vPaint.rgb; if ((kind & 32) != 0 && vRise < 0.86) dye = mix(vec3(0.045, 0.05, 0.06), dye.bgr * 0.35, 0.5); c = dye * clamp(dot(c, L) / max(dot(mean, L), 1e-4), 0.25, 2.2); }
        vec3 n0 = normalize(vInN); if ((kind & 2) == 0 && dot(n0, v) < 0.0) n0 = -n0; vec3 n = n0;
        if (lay.y >= 0.0) {
          vec3 dx = dFdx(vIn), dy = dFdy(vIn); vec2 ux = dFdx(vUv), uy = dFdy(vUv); float det = ux.x * uy.y - ux.y * uy.x;
          if (abs(det) > 1e-14) { vec3 t = normalize((dx * uy.y - dy * ux.y) * sign(det)), b = normalize((dy * ux.x - dx * uy.x) * sign(det)); vec2 s = reliefOf(lay.y, vUv).xy * 2.0 - 1.0; n = normalize(t * s.x + b * s.y + n0 * sqrt(max(1.0 - dot(s, s), 0.0025))); }
        }
        float rough = made.x, metal = made.y, worn = clamp(vSoft * 1.1, 0.0, 1.0);
        if (lay.z >= 0.0) { vec3 o = reliefOf(lay.z, vUv).rgb; rough *= o.g; metal *= o.b; worn *= mix(1.0, o.r, 0.7); }
        vec3 sum = paintRoom(c, vIn, n, clamp(rough, 0.2, 1.0), metal, worn);
        // Light goes into skin and comes out again beside where it went in, so a face has no black side. And people have to be seen from across a street.
        float open, shade; sum += c * lampLight(vIn, normalize(v), open, shade) * ((kind & 1) != 0 ? vec3(0.55, 0.42, 0.36) : vec3(0.34)) + c * fOut.rgb * 0.25;
        result = done(sum, far);
      }`,
  });
}
