import { ClampToEdgeWrapping, Color, Data3DTexture, DataUtils, FloatType, HalfFloatType, LinearFilter, NearestFilter, RGBAFormat, Vector3, Vector4, WebGLRenderTarget, type WebGLRenderer } from 'three';
import type { Block } from '../../corner.ts';
import { DAY_PLAIN } from '../../../render/day.ts';
import { MILE_PARS } from '../../../render/mile-light.ts';
import { Press } from './surfaces.ts';

/** A flat thing that gives light: its middle, half its width and half its height as arrows, and how bright. Shines along the cross of the two. */
export interface Lamp {
  at: Vector3;
  right: Vector3;
  up: Vector3;
  /** Linear light per square meter. */
  color: Color;
  both?: boolean;
  /** Its direct light is drawn elsewhere, so only what bounces is kept. */
  key?: boolean;
}
/** A box that light bounces off, with a rough color and the light it gives off by itself. */
export interface Solid {
  block: Block;
  color: Color;
  glow?: Color;
}

/** Where light is known: one reading every half meter, tighter near the ground. */
export const FIELD = { x0: -15, x1: 21.5, y1: 52, z0: -46, z1: 14, nx: 74, ny: 34, nz: 121 };

/** Beyond the corner there are no readings, only the city's own glow: warm from the streets below, cold from above. */
const CITY_GLOW = /* glsl */ `
vec3 cityGlow(vec3 p, out vec3 way) {
  way = normalize(vec3(sin(p.x * 0.031), -0.55, cos(p.z * 0.027))) * 0.62;
  return vec3(0.095, 0.074, 0.062) * exp(-max(p.y, 0.0) / 42.0) + vec3(0.0125, 0.014, 0.020);
}
/** Light from a main direction (r, g and l hold one for each color) falling on a surface that faces n. */
vec3 fall(vec3 mean, vec3 r, vec3 g, vec3 l, vec3 n) {
  vec3 len = max(vec3(length(r), length(g), length(l)), 1e-6);
  vec3 h = 0.5 + 0.5 * vec3(dot(r, n), dot(g, n), dot(l, n)) / len;
  vec3 k = min(len / mean, 0.98), pw = 1.0 + 2.0 * k, w = (1.0 - k) / (1.0 + k);
  return mean * (w + (1.0 - w) * (pw + 1.0) * pow(max(h, 0.0), pw));
}
`;

/** The same call as FIELD_READ's, for places that have no readings at all. */
export const FIELD_NONE = /* glsl */ `
${CITY_GLOW}
${DAY_PLAIN}
${MILE_PARS}
/** The sun on something that faces n, over pi, with the shadows of the towers. */
vec3 sunOn(vec3 p, vec3 n) {
  float facing = dot(n, dayWay);
  return daySun.r > 0.0 && facing > 0.0 ? daySun * facing * dayShadow(p, n, 1.3) : vec3(0.0);
}
vec3 lit(vec3 p, vec3 n, out vec3 from, out vec3 mean) {
  vec3 way; mean = cityGlow(p, way) * dayHow.z;
  from = way * dot(mean, vec3(0.3, 0.55, 0.15));
  vec3 sum = fall(mean, way * mean.r, way * mean.g, way * mean.b, n);
  // The feet of the houses stand in the light of their street.
  if (mileOn > 0.5 && p.y < 45.0) sum += max(mileAir(p, n) - mileSmog(p.y, n.y), 0.0) * 1.3;
  if (dayHow.x > 0.0) {
    vec4 open = dayMile(p + n * 3.0);
    vec3 day = dayFrom(open, n);
    sum += day;
    // By day the light comes from the open side.
    mean += day;
    from += open.yzw * dot(day, vec3(0.3, 0.55, 0.15)) * 1.2;
  }
  return sum;
}
`;

/** Reads the light at a place. Needs the three textures as `field0` to `field2`. */
export const FIELD_READ = /* glsl */ `
${CITY_GLOW}
uniform highp sampler3D field0, field1, field2;
vec3 fieldAt(vec3 p) {
  vec3 q = vec3((p.x - ${FIELD.x0.toFixed(1)}) / ${(FIELD.x1 - FIELD.x0).toFixed(1)}, sqrt(clamp(p.y, 0.0, ${FIELD.y1.toFixed(1)}) / ${FIELD.y1.toFixed(1)}), (p.z - ${FIELD.z0.toFixed(1)}) / ${(FIELD.z1 - FIELD.z0).toFixed(1)});
  vec3 n = vec3(${FIELD.nx}.0, ${FIELD.ny}.0, ${FIELD.nz}.0);
  return (clamp(q, 0.0, 1.0) * (n - 1.0) + 0.5) / n;
}
/** Light arriving at a surface that faces n, over pi. Also says where most of it comes from. */
vec3 lit(vec3 p, vec3 n, out vec3 from, out vec3 mean) {
  vec3 q = fieldAt(p);
  vec4 a = texture(field0, q), b = texture(field1, q), c = texture(field2, q);
  vec3 out_ = max(max(vec3(${FIELD.x0.toFixed(1)}, 0.0, ${FIELD.z0.toFixed(1)}) - p, p - vec3(${FIELD.x1.toFixed(1)}, ${(FIELD.y1 - 8).toFixed(1)}, ${FIELD.z1.toFixed(1)})), 0.0);
  float away = smoothstep(0.0, 8.0, max(max(out_.x, out_.y), out_.z));
  vec3 r = vec3(b.x, b.w, c.z), g = vec3(b.y, c.x, c.w), l = vec3(b.z, c.y, a.w), way, glow = cityGlow(p, way);
  mean = max(mix(a.rgb, glow, away), 1e-5);
  r = mix(r, way * glow.r, away); g = mix(g, way * glow.g, away); l = mix(l, way * glow.b, away);
  from = r * 0.3 + g * 0.55 + l * 0.15;
  return fall(mean, r, g, l, n);
}
`;

/** The sky over a big city at night: low cloud, lit from below. */
export const SKY = /* glsl */ `
vec3 skyNight(vec3 d) {
  float up = max(d.y, 0.0);
  vec3 low = vec3(0.060, 0.059, 0.063), mid = vec3(0.031, 0.034, 0.042), high = vec3(0.0165, 0.0185, 0.027);
  // Downtown lies to the north, and its light is colder.
  float north = 0.5 - 0.5 * d.z / max(length(d.xz), 1e-3);
  low = mix(low * vec3(1.3, 1.0, 0.8), low * vec3(0.84, 1.0, 1.16), north);
  return mix(mix(low, mid, smoothstep(0.0, 0.34, up)), high, smoothstep(0.2, 0.95, up));
}
/** The same at any hour. */
vec3 skyGlow(vec3 d) {
#ifdef DAYLIT
  return skyNight(d) * dayHow.z + daySky(d);
#else
  return skyNight(d);
#endif
}
`;

const MOST_SOLIDS = 110;
const MOST_LAMPS = 48;

/**
 * Lights the corner. The graphics card follows rays from every reading to every lamp, then lets what they hit light the rest, twice. It works on
 * a rough model in boxes, which is enough for soft light and for the shadows under balconies.
 */
export async function growLight(renderer: WebGLRenderer, solids: Solid[], lamps: Lamp[], rays: number, step: (much: number) => Promise<void>): Promise<{ textures: [Data3DTexture, Data3DTexture, Data3DTexture]; at(p: Vector3): Color }> {
  if (solids.length > MOST_SOLIDS || lamps.length > MOST_LAMPS) throw new Error(`Too much to light: ${solids.length} solids, ${lamps.length} lamps`);
  const { nx, ny, nz } = FIELD;
  // The readings lie side by side in one flat picture: slices in a grid.
  const across = 11;
  const down = Math.ceil(nz / across);
  const flat = new WebGLRenderTarget(nx * across, ny * down, { count: 3, type: FloatType, minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: false });
  const pad = <T>(list: T[], many: number, nothing: () => T): T[] => [...list, ...Array.from({ length: many - list.length }, nothing)];
  const make = (): Data3DTexture => {
    const t = new Data3DTexture(new Uint16Array(nx * ny * nz * 4), nx, ny, nz);
    t.format = RGBAFormat;
    t.type = HalfFloatType;
    t.minFilter = t.magFilter = LinearFilter;
    t.wrapS = t.wrapT = t.wrapR = ClampToEdgeWrapping;
    t.needsUpdate = true;
    return t;
  };
  const textures: [Data3DTexture, Data3DTexture, Data3DTexture] = [make(), make(), make()];
  const four = (x: Vector3 | Color, w: number): Vector4 => ('isColor' in x ? new Vector4(x.r, x.g, x.b, w) : new Vector4(x.x, x.y, x.z, w));
  const none = (): Vector4 => new Vector4();
  const uniforms = {
    lo: { value: pad(solids.map(({ block: b }) => new Vector4(b[0], b[1], b[2], 0)), MOST_SOLIDS, none) },
    hi: { value: pad(solids.map(({ block: b }) => new Vector4(b[3], b[4], b[5], 0)), MOST_SOLIDS, none) },
    paint: { value: pad(solids.map((s) => four(s.color, 0)), MOST_SOLIDS, none) },
    glow: { value: pad(solids.map((s) => four(s.glow ?? new Color(0, 0, 0), 0)), MOST_SOLIDS, none) },
    many: { value: solids.length },
    lampAt: { value: pad(lamps.map((l) => four(l.at, l.key ? 2 : l.both ? 1 : 0)), MOST_LAMPS, none) },
    lampRight: { value: pad(lamps.map((l) => four(l.right, 0)), MOST_LAMPS, none) },
    lampUp: { value: pad(lamps.map((l) => four(l.up, 0)), MOST_LAMPS, none) },
    lampColor: { value: pad(lamps.map((l) => four(l.color, 0)), MOST_LAMPS, none) },
    lampMany: { value: lamps.length },
    field0: { value: textures[0] }, field1: { value: textures[1] }, field2: { value: textures[2] },
    part: { value: 0 }, bounce: { value: 0 }, keyOnly: { value: false }, rays: { value: rays }, across: { value: rays < 32 ? 1 : 3 },
  };
  const material = Press.shader(/* glsl */ `
    layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1; layout(location = 2) out vec4 o2;
    uniform vec4 lo[${MOST_SOLIDS}], hi[${MOST_SOLIDS}], paint[${MOST_SOLIDS}], glow[${MOST_SOLIDS}];
    uniform vec4 lampAt[${MOST_LAMPS}], lampRight[${MOST_LAMPS}], lampUp[${MOST_LAMPS}], lampColor[${MOST_LAMPS}];
    uniform bool keyOnly; uniform int many, lampMany, part, bounce, rays, across;
    ${FIELD_READ}
    ${SKY}
    bool blocked(vec3 p, vec3 d, float far) {
      vec3 inv = 1.0 / d;
      for (int i = 0; i < many; i++) {
        vec3 a = (lo[i].xyz - p) * inv, b = (hi[i].xyz - p) * inv, s = min(a, b), e = max(a, b);
        float near = max(max(s.x, s.y), s.z), out_ = min(min(e.x, e.y), e.z);
        if (near < out_ && out_ > 0.02 && near < far - 0.05 && near > -0.3) return true;
      }
      return false;
    }
    float hash(uvec2 v) { v = v * 1664525u + 1013904223u; v.x += v.y * 1664525u; v.y += v.x * 1664525u; v ^= v >> 16u; v.x += v.y * 1664525u; v ^= v >> 16u; return float(v.x >> 8u) / 16777216.0; }
    void main() {
      ivec2 px = ivec2(gl_FragCoord.xy);
      int slice = px.x / ${nx} + (px.y / ${ny}) * ${across};
      o0 = o1 = o2 = vec4(0.0);
      if (slice >= ${nz} || slice % 8 != part) discard;
      vec3 t = vec3(px.x % ${nx}, px.y % ${ny}, slice) / vec3(${nx - 1}.0, ${ny - 1}.0, ${nz - 1}.0);
      vec3 p = vec3(mix(${FIELD.x0.toFixed(1)}, ${FIELD.x1.toFixed(1)}, t.x), t.y * t.y * ${FIELD.y1.toFixed(1)} + 0.04, mix(${FIELD.z0.toFixed(1)}, ${FIELD.z1.toFixed(1)}, t.z));
      // A reading inside something moves out through the nearest side, if that is close, or doesn't count.
      for (int k = 0; k < 2; k++) for (int i = 0; i < many; i++) {
        vec3 a = p - lo[i].xyz, b = hi[i].xyz - p;
        if (min(min(min(a.x, a.y), a.z), min(min(b.x, b.y), b.z)) < 0.0) continue;
        vec3 m = min(a, b);
        float least = min(min(m.x, m.y), m.z);
        if (least > 0.55) { o0.w = -99.0; return; }
        if (least == m.x) p.x = a.x < b.x ? lo[i].x - 0.04 : hi[i].x + 0.04;
        else if (least == m.y) p.y = a.y < b.y ? lo[i].y - 0.04 : hi[i].y + 0.04;
        else p.z = a.z < b.z ? lo[i].z - 0.04 : hi[i].z + 0.04;
      }
      vec3 sum = vec3(0.0), r = vec3(0.0), g = vec3(0.0), l = vec3(0.0);
      if (bounce == 0) {
        for (int i = 0; i < lampMany; i++) {
          if ((lampAt[i].w > 1.5) != keyOnly) continue;
          vec3 n = cross(lampRight[i].xyz, lampUp[i].xyz);
          float area = 4.0 * length(n);
          n = normalize(n);
          float turn = hash(uvec2(px) + uvec2(i * 37, 0)) , turn2 = hash(uvec2(px) + uvec2(0, i * 53 + 9));
          for (int s = 0; s < across * across; s++) {
            vec2 q = (vec2(s % across, s / across) + vec2(turn, turn2)) * 2.0 / float(across) - 1.0;
            vec3 to = lampAt[i].xyz + lampRight[i].xyz * q.x + lampUp[i].xyz * q.y - p;
            float d = length(to), face = -dot(n, to) / d;
            if (lampAt[i].w == 1.0) face = abs(face);
            if (face <= 0.0 || d < 0.02) continue;
            vec3 dir = to / d;
            if (area * face / (d * d) < 0.0004 || blocked(p, dir, d)) continue;
            vec3 e = lampColor[i].rgb * face * min(area / float(across * across) / (d * d), 1.2);
            sum += e; r += e.r * dir; g += e.g * dir; l += e.b * dir;
          }
        }
      } else {
        float spin = hash(uvec2(px)) * 6.2831853, lift = hash(uvec2(px) + 77u);
        for (int s = 0; s < rays; s++) {
          float y = 1.0 - 2.0 * (float(s) + lift) / float(rays), a = float(s) * 2.3999632 + spin;
          vec3 d = vec3(cos(a), 0.0, sin(a)) * sqrt(max(0.0, 1.0 - y * y));
          d.y = y;
          vec3 inv = 1.0 / (d + 1e-6);
          float best = 400.0; int hit = -1;
          for (int i = 0; i < many; i++) {
            vec3 q0 = (lo[i].xyz - p) * inv, q1 = (hi[i].xyz - p) * inv, a0 = min(q0, q1), a1 = max(q0, q1);
            float near = max(max(a0.x, a0.y), a0.z);
            if (near < min(min(a1.x, a1.y), a1.z) && near > 0.0 && near < best) { best = near; hit = i; }
          }
          vec3 e;
          if (hit < 0) e = skyGlow(d);
          else {
            vec3 at = p + d * best, mid = (lo[hit].xyz + hi[hit].xyz) * 0.5, half_ = (hi[hit].xyz - lo[hit].xyz) * 0.5, q = (at - mid) / half_, n = vec3(0.0);
            vec3 b = abs(q);
            if (b.x > b.y && b.x > b.z) n.x = sign(q.x); else if (b.y > b.z) n.y = sign(q.y); else n.z = sign(q.z);
            vec3 from, mean;
            e = glow[hit].rgb + paint[hit].rgb * lit(at + n * 0.3, n, from, mean);
          }
          e *= 12.5663706 / float(rays);
          sum += e; r += e.r * d; g += e.g * d; l += e.b * d;
        }
      }
      o0 = vec4(sum, l.z) / 12.5663706; o1 = vec4(r.x, g.x, l.x, r.y) / 12.5663706; o2 = vec4(g.y, l.y, r.z, g.z) / 12.5663706;
    }`, uniforms);
  const press = new Press(renderer);
  const cells = nx * ny * nz;
  const direct = [0, 1, 2].map(() => new Float32Array(cells * 4));
  const keyed = [0, 1, 2].map(() => new Float32Array(cells * 4));
  const now = [0, 1, 2].map(() => new Float32Array(cells * 4));
  const picture = new Float32Array(flat.width * flat.height * 4);
  // First every lamp but the key, then the key alone, then what bounces, twice.
  for (let round = 0; round < 4; round++) {
    const bounce = Math.max(0, round - 1);
    uniforms.bounce.value = bounce;
    uniforms.keyOnly.value = round === 1;
    renderer.autoClear = false;
    for (let part = 0; part < 8; part++) {
      uniforms.part.value = part;
      press.run(material, flat);
      await step((round * 8 + part + 1) / 32);
    }
    renderer.autoClear = true;
    for (let k = 0; k < 3; k++) {
      renderer.readRenderTargetPixels(flat, 0, 0, flat.width, flat.height, picture, undefined, k);
      for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) {
        const from = (((Math.floor(z / across) * ny + y) * flat.width) + (z % across) * nx) * 4;
        const to = (z * ny + y) * nx * 4;
        now[k].set(picture.subarray(from, from + nx * 4), to);
      }
    }
    fill(now);
    if (round < 2) for (let k = 0; k < 3; k++) (round ? keyed : direct)[k].set(now[k]);
    if (!round) continue;
    for (let k = 0; k < 3; k++) {
      const out = textures[k].image.data as unknown as Uint16Array;
      const [a, b, last] = [direct[k], keyed[k], round === 3];
      for (let i = 0; i < out.length; i++) out[i] = DataUtils.toHalfFloat(a[i] + (round > 1 ? now[k][i] : 0) + (last ? 0 : b[i]));
      textures[k].needsUpdate = true;
    }
  }
  flat.dispose();
  material.dispose();
  renderer.setRenderTarget(null);
  return {
    textures,
    at: (p) => {
      const index = (v: number, lo: number, hi: number, n: number): number => Math.max(0, Math.min(n - 1, Math.round(((v - lo) / (hi - lo)) * (n - 1))));
      const i = (index(p.z, FIELD.z0, FIELD.z1, nz) * ny + Math.round(Math.sqrt(Math.max(0, p.y) / FIELD.y1) * (ny - 1))) * nx + index(p.x, FIELD.x0, FIELD.x1, nx);
      const d = textures[0].image.data as unknown as Uint16Array;
      return new Color(...([0, 1, 2].map((k) => DataUtils.fromHalfFloat(d[i * 4 + k])) as [number, number, number]));
    },
  };
}

/** Readings inside walls take the mean of their neighbors, so that walls don't darken what's next to them. */
function fill(of: Float32Array[]): void {
  const { nx, ny, nz } = FIELD;
  const bad = new Uint8Array(nx * ny * nz);
  for (let i = 0; i < bad.length; i++) if (of[0][i * 4 + 3] < -50) bad[i] = 1;
  const steps = [1, -1, nx, -nx, nx * ny, -nx * ny];
  for (let round = 0; round < 4; round++) {
    const done: number[] = [];
    for (let i = 0; i < bad.length; i++) {
      if (!bad[i]) continue;
      const near = steps.map((s) => i + s).filter((j) => j >= 0 && j < bad.length && !bad[j]);
      if (!near.length) continue;
      for (const a of of) for (let c = 0; c < 4; c++) a[i * 4 + c] = near.reduce((sum, j) => sum + a[j * 4 + c], 0) / near.length;
      done.push(i);
    }
    for (const i of done) bad[i] = 0;
  }
  for (let i = 0; i < bad.length; i++) if (bad[i]) for (const a of of) a.fill(0, i * 4, i * 4 + 4);
}
