import { CustomBlending, DataArrayTexture, Data3DTexture, DoubleSide, FrontSide, GLSL3, LinearFilter, Matrix4, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, Vector2, Vector3, Vector4, type IUniform } from 'three';
import { HAZE } from '../lab/art/grow/air.ts';
import { FIELD_NONE, SKY } from '../lab/art/grow/light.ts';
import { NOISE } from '../lab/art/grow/noise.ts';
import { SHINE_CITY } from '../lab/art/grow/skin.ts';
import { mileUniforms } from '../render/mile-light.ts';
import { layers, STUFF, SURFACE_NAMES } from './surfaces.ts';

/** Up to this many boxes of light readings at once: a wide one and a fine one for each room. */
export const VOLUMES = 4;

const nothing3 = ((): Data3DTexture => {
  const t = new Data3DTexture(new Uint16Array(4), 1, 1, 1);
  t.type = 1016;
  t.needsUpdate = true;
  return t;
})();
const nothing2 = ((): DataArrayTexture => {
  const t = new DataArrayTexture(new Uint8Array(4), 1, 1, 1);
  t.needsUpdate = true;
  return t;
})();

/** What the viewer's shaders share. One landmark is the one being visited, and its light and its rooms are in here. */
export const shared: Record<string, IUniform> = {
  ...mileUniforms,
  surfColor: { value: nothing2 }, surfNormal: { value: nothing2 }, signs: { value: null }, rain: { value: null },
  seconds: { value: 0 }, squeeze: { value: 0 },
  around: { value: null }, aroundAt: { value: new Vector4() }, aroundMean: { value: 0.05 },
  room: { value: null }, roomLo: { value: new Vector3() }, roomHi: { value: new Vector3() }, roomAt: { value: new Vector4() },
  mirror: { value: null }, toMirror: { value: new Matrix4() }, mirrorY: { value: -1e9 }, pixels: { value: new Vector2(1280, 720) },
};

/** The light of one landmark: a texture for each box, where the box begins, and how large it is. */
export interface Field { uniforms: Record<string, IUniform> }
export function field(): Field {
  const uniforms: Record<string, IUniform> = { volumeLo: { value: Array.from({ length: VOLUMES }, () => new Vector4()) }, volumeHi: { value: Array.from({ length: VOLUMES }, () => new Vector4()) }, volumeMany: { value: Array.from({ length: VOLUMES }, () => new Vector4(1, 1, 1, 1)) } };
  for (let i = 0; i < VOLUMES; i++) uniforms[`light${i}`] = { value: nothing3 };
  return { uniforms };
}

const each = (what: (i: number) => string, order = [0, 1, 2, 3]): string => order.map(what).join('\n');
/** Reads the light at a place, and remembers what was baked into a corner. */
export const FIELD = /* glsl */ `
${FIELD_NONE.replace('vec3 lit(', 'vec3 cityLit(')}
uniform vec4 volumeLo[${VOLUMES}], volumeHi[${VOLUMES}], volumeMany[${VOLUMES}];
// How much light in the lower half of each texture, and from where in the upper one. Two textures for that would be too many: Macs allow 16 in a shader.
uniform highp sampler3D ${Array.from({ length: VOLUMES }, (_, i) => `light${i}`).join(', ')};
const vec3 HALF_UP = vec3(1.0, 1.0, 0.5);
/** How far p is inside box i, from 0 at its skin to 1, and where that is in its texture. */
float within(int i, vec3 p, out vec3 q) {
  vec3 lo = volumeLo[i].xyz, hi = volumeHi[i].xyz, n = volumeMany[i].xyz;
  q = (clamp((p - lo) / max(hi - lo, 1e-3), 0.0, 1.0) * (n - 1.0) + 0.5) / n;
  vec3 d = min(p - lo, hi - p); float cell = max(volumeLo[i].w, 1e-3);
  // Floors and the ground are the end of a box, but not of its light.
  return volumeHi[i].w * clamp(min(min(d.x, d.z), d.y + cell * 1.5) / (cell * 1.5) + 0.3, 0.0, 1.0);
}
/** The mean light in the air, and where it comes from. */
bool airLight(vec3 p, out vec3 mean, out vec3 way) {
  vec3 q; float w; mean = vec3(0.0); way = vec3(0.0); float all = 0.0;
  ${each((i) => `if (all < 0.999) { w = within(${i}, p, q); if (w > 0.0) { w *= 1.0 - all; q *= HALF_UP; mean += texture(light${i}, q).rgb * w; way += texture(light${i}, q + vec3(0.0, 0.0, 0.5)).rgb * w; all += w; } }`, [1, 2, 3, 0])}
  if (all <= 0.0) return false;
  if (all < 0.999) { vec3 w_; vec3 c = cityGlow(p, w_); mean += c * (1.0 - all); way += w_ * (1.0 - all); }
  mean = max(mean, 1e-5);
  return true;
}
/** How far inside a room under a roof, 0 to 1. */
float indoors(vec3 p) { vec3 q; float c = 0.0; ${[1, 2, 3].map((i) => `c = max(c, within(${i}, p, q) * volumeMany[${i}].w);`).join(' ')} return smoothstep(0.0, 0.5, c); }
vec3 bakedLight, bakedWay, bakedFlat; float baked = 0.0;
/** Where a landmark stands in the order in which neon wakes, see src/render/waking.ts. Below 0 nobody knows. */
float ownOrder = -1.0;
/** Light on its walls is a mix of lamps and neon, so even a little color in it counts. */
vec3 tired(vec3 c) {
  float top = max(c.r, max(c.g, c.b)), much = smoothstep(0.12, 0.45, (top - min(c.r, min(c.g, c.b))) / max(top, 1e-5));
  return ownOrder < 0.0 ? faded(c) : mix(c, wakeLight(c, ownOrder), much);
}
/** The light as it was measured, which was at night. */
vec3 litByNight(vec3 p, vec3 n, out vec3 from, out vec3 mean) {
  vec3 way;
  if (baked > 0.5) {
    float k = min(length(bakedWay), 0.95); vec3 l = bakedWay / max(length(bakedWay), 1e-4);
    float own = max(dot(bakedFlat, l), 0.28);
    mean = max(bakedLight * mix(1.0, 0.25 / own, k), 1e-5);
    from = l * k * dot(mean, vec3(0.25, 0.6, 0.15));
    return bakedLight * mix(1.0, clamp(max(dot(n, l), 0.0) / own, 0.0, 1.9), k);
  }
  if (!airLight(p, mean, way)) return cityLit(p, n, from, mean);
  from = way * dot(mean, vec3(0.25, 0.6, 0.15));
  return fall(mean, way * mean.r, way * mean.g, way * mean.b, n);
}
/** By day the street's lamps go out and the sky comes in. Rooms keep their lamps, and get a little of the sky through the glass. */
vec3 lit(vec3 p, vec3 n, out vec3 from, out vec3 mean) {
  if (baked < 0.5) { vec3 q; if (max(max(within(0, p, q), within(1, p, q)), max(within(2, p, q), within(3, p, q))) <= 0.0) return cityLit(p, n, from, mean); }
  vec3 sum = litByNight(p, n, from, mean);
  // Light from its neon is as awake as the landmark. In its rooms everything has its own color from the start.
  if (dull.x > 0.0) { float in_ = indoors(p); sum = mix(tired(sum), sum, in_); mean = mix(tired(mean), mean, in_); }
  if (dayHow.x <= 0.0 && dayHow.y >= 1.0) return sum;
  float room = indoors(p), lamps = mix(dayHow.y, 1.0, room);
  vec4 open = dayMile(p + n * 3.0);
  vec3 day = mix(dayFrom(open, n), mix(dayLow, dayTop, 0.4) * 0.1, room);
  from = from * lamps + open.yzw * dot(day, vec3(0.3, 0.55, 0.15)) * 1.2 * (1.0 - room);
  mean = mean * lamps + day;
  return sum * lamps + day;
}
`;
const MIRRORED = /* glsl */ `
uniform samplerCube around, room; uniform vec4 aroundAt, roomAt; uniform vec3 roomLo, roomHi; uniform float aroundMean;
uniform sampler2D mirror; uniform mat4 toMirror; uniform float mirrorY; uniform vec2 pixels;
/** What comes from direction d: the room's own picture inside it, the city's outside, and the sky when there is none yet. */
vec3 mirrored(vec3 p, vec3 d, float rough) {
  // As blurred in a large picture as in a small one, or rough walls show the picture's own pixels as stripes.
  float lod = rough * (2.2 - rough) * 6.0, soft = smoothstep(0.03, 0.3, rough);
  if (roomAt.w > 0.0 && all(greaterThan(p, roomLo - 0.35)) && all(lessThan(p, roomHi + 0.35))) {
    vec3 a = clamp(p, roomLo + 0.01, roomHi - 0.01), t = max((roomLo - a) / d, (roomHi - a) / d);
    return min(textureLod(room, a + d * min(min(t.x, t.y), t.z) - roomAt.xyz, lod + soft * log2(float(textureSize(room, 0).x) / 128.0)).rgb, vec3(12.0));
  }
  // Without a picture, as on the island, the street below is taken for a third as bright as the sky over it.
  if (aroundAt.w <= 0.0) return mix(skyGlow(vec3(d.x, abs(d.y) + 0.1, d.z)) * 0.32, skyGlow(d), smoothstep(-0.04, 0.06, d.y));
  // The picture was taken low between the towers of the crossing. From high up those don't stand around anymore, and a puddle on a roof shows the sky.
  float high = smoothstep(40.0, 110.0, p.y - aroundAt.y) * smoothstep(-0.10, 0.03, d.y);
  vec3 sky = vec3(0.0);
  if (high > 0.0) {
    sky = skyGlow(d);
    if (rough < 0.4) { float a = fbm(d.xz / (max(d.y, 0.0) + 0.22) * 0.105 + 0.5, ivec2(6), 5, 0.55, 3); sky *= mix(1.0, mix(0.5, 1.9, smoothstep(-0.35, 0.65, a)), smoothstep(0.02, 0.35, d.y)); }
    if (high >= 1.0) return sky;
  }
  vec3 q = p - aroundAt.xyz; float b = dot(q, d), h = b * b - dot(q, q) + 8100.0;
  return mix(min(textureLod(around, h > 0.0 ? q + d * (sqrt(h) - b) : d, lod + soft * log2(float(textureSize(around, 0).x) / 128.0)).rgb, vec3(12.0)), sky, high);
}
/** The picture under the floor, at a place where it's seen with a tilt of lean and that much blur. */
vec3 under(vec3 p, vec2 lean, float rough, float far) {
  vec4 q = toMirror * vec4(p, 1.0);
  vec2 at = q.xy / q.w + lean * vec2(0.10, 0.34);
  float lod = rough * 7.5, r = exp2(lod); vec2 px = r / pixels; vec3 sum = vec3(0.0);
  // Turned by another angle in every pixel, so that bright lamps don't come back as a pattern of dots.
  float turn = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  for (int i = 0; i < 8; i++) { float a = float(i) * 2.399963 + turn, d = sqrt((float(i) + 0.5) / 8.0); sum += min(textureLod(mirror, clamp(at + vec2(cos(a), sin(a) * 1.7) * d * px, 0.002, 0.998), lod + 0.6).rgb, vec3(7.0)); }
  return sum * 0.125;
}
`;
const OWN_SHINE = SHINE_CITY.replace('const float aroundMean = 0.05, aroundOn = 1.0;', 'const float aroundOn = 1.0;').replace('vec3 mirrored(vec3 p, vec3 d, float rough) { return skyGlow(d); }', MIRRORED);
export const BASE = `precision highp sampler3D;\nprecision highp sampler2DArray;\nuniform sampler2D rain; uniform float seconds; out vec4 result;\n${NOISE}\n${FIELD}\n${SKY}\n${HAZE}\n${OWN_SHINE}\n`;

const four = (v: number[]): string => `vec4(${v.map((x) => x.toFixed(4)).join(', ')})`;
const list = (name: string, rows: number[][]): string => `const vec4 ${name}[${rows.length}] = vec4[${rows.length}](${rows.map(four).join(', ')});`;
const stuff = SURFACE_NAMES.map((n) => STUFF[n]);
const tables = (): string => [
  list('STUFF_A', stuff.map((s) => [Math.max(0, layers.files.indexOf(s.file)), s.wide, s.hue, s.rough])),
  list('STUFF_B', stuff.map((s) => [...s.mean, s.metal])),
  list('STUFF_C', stuff.map((s) => [s.much, 0, 0, 0])),
].join('\n');

/** A light that burns, blinks or stutters. */
const DOES = /* glsl */ `
float does(int kind, vec3 at) {
  if (kind == 2) return smoothstep(0.5, 0.62, abs(fract(seconds * 0.55 + dot(at.xz, vec2(0.013, 0.027))) - 0.5) * 2.0);
  if (kind == 3) return value(vec2(seconds * 13.0 + dot(floor(at.xz), vec2(3.7, 9.1)), 0.5), ivec2(9999), 5) > 0.24 ? 1.0 : 0.12;
  return 1.0;
}`;

/** Everything a landmark is made of. `copied` for parts that stand there many times, `baked` for corners that know their own light. */
export function solid(uniforms: Record<string, IUniform>, how: { copied?: boolean; baked?: boolean }): ShaderMaterial {
  return new ShaderMaterial({
    glslVersion: GLSL3, side: how.copied ? DoubleSide : FrontSide, uniforms: { ...shared, ...uniforms },
    defines: { ...(how.copied ? { COPIED: 1 } : {}), ...(how.baked ? { BAKED: 1 } : {}) },
    vertexShader: /* glsl */ `
      in vec4 pen, tint; in vec4 norm;
      #ifdef BAKED
      in uint shine; in vec4 way;
      #endif
      #ifdef COPIED
      in vec4 row0, row1, row2, paint;
      #endif
      out vec3 vWorld, vNear, vN, vLight, vWay; out vec2 vAt; out vec4 vTint; out vec3 vPen; flat out ivec2 vKind; flat out float vSeed, vOwn;
      // The last number of the first box says whether lamps and paint are never asleep here.
      uniform vec4 volumeMany[${VOLUMES}];
      void main() {
        vec3 n = norm.xyz; vec4 p = vec4(position, 1.0); vSeed = 0.5; vOwn = volumeMany[0].w > 0.5 ? 2.0 : fract(sin(dot(modelMatrix[3].xz, vec2(0.129898, 0.78233))) * 43758.5453); vTint = vec4(pow(tint.rgb, vec3(2.2)), tint.a);
      #ifdef COPIED
        p = vec4(dot(row0, p), dot(row1, p), dot(row2, p), 1.0); n = vec3(dot(row0.xyz, n), dot(row1.xyz, n), dot(row2.xyz, n));
        if (dot(tint.rgb, vec3(1.0)) > 2.99) vTint.rgb = pow(paint.rgb, vec3(2.2));
        vSeed = paint.a;
      #endif
        vPen = vec3(pen.y * 2.55, pen.z * pen.z * 40.0, pen.w); vKind = ivec2(int(pen.x * 255.0 + 0.5), int(norm.w * 127.0 + 0.5)); vAt = uv;
        vLight = vec3(0.0); vWay = vec3(0.0);
      #ifdef BAKED
        vLight = vec3(shine & 511u, (shine >> 9u) & 511u, (shine >> 18u) & 511u) * exp2(float(shine >> 27u) - 24.0); vWay = way.xyz;
      #endif
        vec4 w = modelMatrix * p; vWorld = w.xyz; vN = mat3(modelMatrix) * n;
        // Half a kilometer out, a place in the city is too coarse a number to compare two pixels by. Counted from the eye it isn't.
        vNear = mat3(modelMatrix) * p.xyz + (modelMatrix[3].xyz - cameraPosition);
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (w.xyz - cameraPosition), 1.0);
      }`,
    fragmentShader: /* glsl */ `${BASE}
      in vec3 vWorld, vNear, vN, vLight, vWay; in vec2 vAt; in vec4 vTint; in vec3 vPen; flat in ivec2 vKind; flat in float vSeed, vOwn;
      uniform sampler2DArray surfColor, surfNormal; uniform sampler2D signs;
      ${tables()}
      ${DOES}
      /** Neon outside sleeps like the rest of the city's. Inside, everything has its own color from the start, also right at the walls. */
      vec3 outside(vec3 c) { return dull.x <= 0.0 ? c : mix(wakeLoud(c, vOwn), c, min(indoors(vWorld) * 1.2, 1.0)); }
      /** Waves for water: how the surface leans. */
      vec2 waves(vec2 p, float t) {
        vec2 a = vec2(grad(p * 1.3 + t * vec2(0.21, 0.13), ivec2(4096), 3), grad(p * 1.3 + 31.7 - t * vec2(0.17, 0.2), ivec2(4096), 7));
        return a + 0.5 * vec2(grad(p * 3.7 - t * vec2(0.4, 0.31), ivec2(4096), 11), grad(p * 3.7 + 11.3 + t * vec2(0.33, 0.42), ivec2(4096), 13));
      }
      void main() {
        vec3 to = -vNear; float far = length(to); vec3 v = to / far, n0 = normalize(vN), tone = vTint.rgb;
        int kind = vKind.y; ownOrder = vOwn;
      #ifdef COPIED
        if (!gl_FrontFacing && kind != 6) n0 = -n0;
      #endif
        if (kind == 8) { result = vec4(hazed(outside(texture(signs, vAt / 32.0).rgb) * vPen.y, vWorld, cameraPosition), 1.0); return; }
        if (kind >= 1 && kind <= 3) { result = vec4(hazed((kind == 2 ? tone : outside(tone)) * vPen.y * does(kind, vWorld), vWorld, cameraPosition), 1.0); return; }
      #ifdef BAKED
        baked = 1.0; bakedLight = vLight; bakedWay = vWay; bakedFlat = n0;
      #endif
        vec3 from, mean;
        if (kind == 6) {
          // Leaves let half of the light through.
          vec3 n = dot(n0, v) < 0.0 ? -n0 : n0, e = lit(vWorld, n0, from, mean) * 0.7 + lit(vWorld, -n0, from, mean) * 0.45;
          float one = fract(vSeed * 7.0 + dot(floor(vWorld * 9.0), vec3(0.37, 0.71, 0.19)));
          vec3 c = tone * (0.55 + 0.7 * one) * mix(vec3(1.0), vec3(1.25, 1.05, 0.6), 0.5 * fract(one * 5.0)) * e;
          c += mean * 0.05 * pow(max(1.0 - abs(dot(n, v)), 0.0), 3.0) + tone * (sunOn(vWorld, n0) * 0.8 + sunOn(vWorld, -n0) * 0.45);
          result = vec4(hazed(c, vWorld, cameraPosition), 1.0); return;
        }
        vec4 A = STUFF_A[vKind.x], B = STUFF_B[vKind.x]; float much = STUFF_C[vKind.x].x;
        vec2 uv = (vAt + floor(vSeed * 97.0) * vec2(0.37, 0.61)) / A.y;
        // The way across and the way up, from how the picture lies on the surface.
        vec3 px = dFdx(vNear), py = dFdy(vNear); vec2 ux = dFdx(vAt), uy = dFdy(vAt);
        vec3 cy = cross(py, n0), cx = cross(n0, px), T = cy * ux.x + cx * uy.x, U = cy * ux.y + cx * uy.y;
        float size = inversesqrt(max(max(dot(T, T), dot(U, U)), 1e-20));
        float texel = max(length(px), length(py));
        vec2 lean = vec2(0.0); vec3 n = n0; float rough, metal = max(vTint.a, B.w);
        if (kind == 4) {
          // Water: what lies under it, bent, and what shines on it.
          float calm = 1.0 / (1.0 + texel * 9.0);
          vec2 w = waves(vWorld.xz * 1.6, seconds) * 0.055 * calm;
          n = normalize(vec3(w.x, 1.0, w.y));
          vec2 bed = (vWorld.xz - v.xz / max(v.y, 0.25) * 0.26 + w * 3.0) / 1.5;
          const int LAYER_BED = ${SURFACE_NAMES.indexOf('pebbles')};
          vec3 stone = texture(surfColor, vec3(bed, STUFF_A[LAYER_BED].x)).rgb, e = lit(vWorld, n0, from, mean);
          vec3 c = stone * e * vec3(0.16, 0.24, 0.26);
          float edge = 0.02 + 0.98 * pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 5.0);
          vec3 seen = abs(vWorld.y - mirrorY) < 0.2 ? under(vWorld, w * 1.6, 0.12 + 0.25 * (1.0 - calm), far) : mirrored(vWorld, reflect(-v, n), 0.06);
          result = vec4(hazed(c * (1.0 - edge) + seen * edge * 1.5, vWorld, cameraPosition), 1.0); return;
        }
        vec4 map = texture(surfColor, vec3(uv, A.x)), relief = texture(surfNormal, vec3(uv, A.x));
        vec3 own = map.rgb / max(B.rgb, 0.01); float grey = dot(map.rgb, vec3(0.25, 0.6, 0.15)) / dot(B.rgb, vec3(0.25, 0.6, 0.15));
        vec3 c = tone * mix(vec3(1.0), min(mix(vec3(grey), own, A.z), 2.6), much);
        lean = (relief.xy * 2.0 - 1.0) * much;
        rough = clamp(relief.z * A.w * vPen.x, 0.05, 1.0);
        // Weather runs down what stands and lies on what points up.
        float side = 1.0 - abs(n0.y);
        vec4 weather = texture(rain, vAt / 9.0), close = texture(rain, vAt / 2.3 + 0.37); weather.rgb *= weather.rgb; close.rgb *= close.rgb;
        float dirt = clamp(vPen.z * (0.7 * weather.r + 0.3 * weather.g + 0.45 * close.r * side + 0.15 * close.g), 0.0, 0.75);
        if (kind == 7) {
          // Rain lies in every dip. Where it's deepest the stone is gone and only the sky is left.
          vec4 wide = texture(rain, vWorld.xz / 23.0 + 0.13), mid = texture(rain, vWorld.xz / 7.1);
          float deep = smoothstep(0.50, 0.78, wide.g * 0.62 + mid.g * 0.38 + 0.18 * (1.0 - grey));
          c *= mix(0.8, 0.45, deep); rough = mix(rough * 0.62, 0.045, deep); lean *= 1.0 - 0.92 * deep; dirt *= 1.0 - deep;
          vec2 w = waves(vWorld.xz * 2.1, seconds * 0.8) * 0.02 * deep / (1.0 + texel * 20.0); lean += w;
        }
        n = normalize(n0 + (T * lean.x + U * lean.y) * size);
        c = mix(c, vec3(0.030, 0.026, 0.021), dirt); rough = mix(rough, 0.8, dirt * 0.7); metal *= 1.0 - dirt;
        // Relief too fine for a pixel doesn't sparkle, it blurs what is mirrored.
        vec3 nx = dFdx(n), ny = dFdy(n); rough = sqrt(min(rough * rough + min(dot(nx, nx) + dot(ny, ny), 0.35), 1.0));
        if (kind == 7 || kind == 5) {
          // Floors that mirror: their own picture from below, as far as the camera has one of this height.
          vec3 e = lit(vWorld + n0 * 0.3, n, from, mean) + sunOn(vWorld, n);
          float nv = max(dot(n, v), 0.02), edge = kind == 5 ? 0.045 + 0.9 * pow(1.0 - nv, 5.0) : 0.028 + 0.95 * pow(1.0 - nv, 5.0);
          edge *= mix(1.0, 0.35, smoothstep(0.15, 0.75, rough));
          vec3 seen;
          if (abs(vWorld.y - mirrorY) < 0.16) seen = under(vWorld, (n.xz - n0.xz) * 0.8, clamp(rough * 0.9, 0.03, 0.62) * (0.45 + 0.55 * smoothstep(0.0, 14.0, far)), far);
          else seen = mirrored(vWorld, reflect(-v, n), rough) * mix(1.0, clamp(luma(mean) / max(aroundMean, 0.01), 0.1, 1.5), 0.5);
          result = vec4(hazed(c * e * (1.0 - edge) + seen * edge * 1.25, vWorld, cameraPosition), 1.0); return;
        }
        vec3 sum = shade(vWorld, n0, n, v, c, rough, metal, 1.0, 1.0);
        // Green glass stays green under white lamps. By night a sleeping landmark keeps only a little of that, by day all of it.
        if (dull.x > 0.0) sum = mix(sum, vec3(luma(sum)), 0.75 * (1.0 - awakeAt(vOwn)) * (1.0 - indoors(vWorld)) * (1.0 - clamp(dayHow.x, 0.0, 1.0)));
        result = vec4(hazed(sum, vWorld, cameraPosition), 1.0);
      }`,
  });
}

/** Clear glass: it only adds what it mirrors, and a little dirt. */
export function clear(uniforms: Record<string, IUniform>): ShaderMaterial {
  return new ShaderMaterial({
    glslVersion: GLSL3, uniforms: { ...shared, ...uniforms }, side: DoubleSide, transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    vertexShader: 'in vec4 norm; out vec3 vWorld, vN; out vec2 vAt; void main() { vN = mat3(modelMatrix) * norm.xyz; vAt = uv; vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (w.xyz - cameraPosition), 1.0); }',
    fragmentShader: /* glsl */ `${BASE} in vec3 vWorld, vN; in vec2 vAt;
      void main() {
        vec3 n = normalize(vN), v = normalize(cameraPosition - vWorld); if (dot(n, v) < 0.0) n = -n;
        vec4 weather = texture(rain, vAt / 5.0 + vWorld.xz * 0.01); weather.rgb *= weather.rgb;
        float edge = 0.035 + 0.965 * pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 5.0), dirt = 0.025 * weather.g + 0.02 * weather.r;
        vec3 from, mean, e = lit(vWorld + n * 0.3, n, from, mean);
        vec3 c = mirrored(vWorld, reflect(-v, n), 0.03) * edge + e * 0.3 * dirt;
        float much = min(edge + dirt, 1.0); c = hazed(c / max(much, 1e-3), vWorld, cameraPosition) * much;
        result = vec4(c, much);
      }`,
  });
}

/** Somebody out of the game's people, in the light of the place where they stand. */
export function somebody(uniforms: Record<string, IUniform>, of: { map: IUniform; bumps: IUniform; rough: IUniform; has: Vector3; tint: Vector3; much: Vector3; hole: number; skin: boolean }): ShaderMaterial {
  return new ShaderMaterial({
    glslVersion: GLSL3, side: of.hole ? DoubleSide : FrontSide, vertexColors: true,
    uniforms: { ...shared, ...uniforms, map: of.map, bumps: of.bumps, roughs: of.rough, has: { value: of.has }, cloth: { value: of.tint }, much: { value: of.much }, hole: { value: of.hole } },
    vertexShader: /* glsl */ `
      #include <common>
      #include <skinning_pars_vertex>
      out vec3 vWorld, vN, vColor; out vec2 vAt;
      void main() {
        #include <skinbase_vertex>
        vec3 objectNormal = normal;
        #include <skinnormal_vertex>
        vec3 transformed = position;
        #include <skinning_vertex>
        vec4 w = modelMatrix * vec4(transformed, 1.0);
        vWorld = w.xyz; vN = mat3(modelMatrix) * objectNormal; vAt = uv; vColor = color.rgb;
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (w.xyz - cameraPosition), 1.0);
      }`,
    fragmentShader: /* glsl */ `${BASE}
      in vec3 vWorld, vN, vColor; in vec2 vAt; uniform sampler2D map, bumps, roughs; uniform vec3 has, cloth, much; uniform float hole;
      void main() {
        vec4 c = has.x > 0.5 ? texture(map, vAt) : vec4(1.0); if (c.a < hole) discard;
        c.rgb *= cloth * vColor;
        vec3 v = normalize(cameraPosition - vWorld), n0 = normalize(vN), n; if (!gl_FrontFacing) n0 = -n0; n = n0;
        vec3 px = dFdx(vWorld), py = dFdy(vWorld); vec2 ux = dFdx(vAt), uy = dFdy(vAt);
        if (has.y > 0.5) {
          vec3 cy = cross(py, n0), cx = cross(n0, px), T = cy * ux.x + cx * uy.x, U = cy * ux.y + cx * uy.y;
          vec3 b = texture(bumps, vAt).xyz * 2.0 - 1.0; b.xy *= much.z;
          n = normalize(n0 + (T * b.x - U * b.y) * inversesqrt(max(max(dot(T, T), dot(U, U)), 1e-20)));
        }
        float rough = much.x, metal = much.y, open = 1.0;
        if (has.z > 0.5) { vec3 r = texture(roughs, vAt).rgb; open = r.r; rough *= r.g; metal *= r.b; }
        vec3 sum = shade(vWorld, n0, n, v, c.rgb, clamp(rough, 0.08, 1.0), metal, open, 1.0);
        ${of.skin ? '{ vec3 from, mean; lit(vWorld, n0, from, mean); sum += c.rgb * vec3(1.0, 0.45, 0.3) * mean * 0.22; }' : ''}
        result = vec4(hazed(sum, vWorld, cameraPosition), 1.0);
      }`,
  });
}

/** Surfaces to draw with, empty, `side` pixels wide. */
export function pictures(side: number, srgb: boolean): DataArrayTexture {
  const t = new DataArrayTexture(null, side, side, layers.files.length);
  if (srgb) t.colorSpace = 'srgb';
  t.wrapS = t.wrapT = 1000;
  t.magFilter = LinearFilter;
  t.minFilter = 1008;
  t.anisotropy = 16;
  t.generateMipmaps = true;
  return t;
}
