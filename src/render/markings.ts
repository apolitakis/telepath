import { RING, SKY } from '../content/skydeck.ts';
import { BETWEEN } from '../content/probes.ts';
import { Vector3, type IUniform } from 'three';
import type { Mile, Street } from '../content/mile/index.ts';

/**
 * What a map's ground knows about itself, as GLSL: where water stands and mirrors, how high dirt splashes, and what is painted on it.
 * Paint lies under the wet, and it is as worn as the wheels have left it.
 */
/** Lines and bars as wide as they are, or as a pixel. */
const BARS = /* glsl */ `
    /** 1 between a and b, with edges as wide as a pixel. */
    float band(float a, float b, float v) { float w = fwidth(v) + 1e-4; return smoothstep(a - w, a + w, v) * smoothstep(b + w, b - w, v); }
    /** Bars that repeat: how long one is, and how far the next one starts. */
    float bars(float v, float wide, float every) { float w = fwidth(v) + 1e-4, t = abs(fract(v / every) - 0.5) * every; return smoothstep(every * 0.5 - wide * 0.5 - w, every * 0.5 - wide * 0.5 + w, t) * smoothstep(every, every * 0.25, w); }`;

/** A park's green as it is from a few meters off: mown lawns, and the darker floor of its woods. The far ground of the island uses the same, so that nothing changes where one takes over. */
export const PARK = /* glsl */ `
    // Without a sine, which loses its way at the large numbers that places on the island are.
    float parkHash(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float parkNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3.0 - 2.0 * f); return mix(mix(parkHash(i), parkHash(i + vec2(1.0, 0.0)), f.x), mix(parkHash(i + vec2(0.0, 1.0)), parkHash(i + 1.0), f.x), f.y); }
    vec3 parkGreen(vec2 p) {
      float woods = smoothstep(0.42, 0.62, parkNoise(p / 47.0) * 0.68 + parkNoise(p / 13.0) * 0.32);
      vec3 lawn = vec3(0.064, 0.105, 0.028) * (0.86 + 0.28 * parkNoise(p / 6.0));
      return mix(lawn, vec3(0.034, 0.05, 0.02) * (0.7 + 0.6 * parkNoise(p / 2.3)), woods);
    }`;

const GROUND: Record<string, string> = {
  plaza: /* glsl */ `
    bool wetAt(vec3 p) { return abs(p.y - wetLevel) < 0.05 && (p.y < 0.05 || p.z > ${BETWEEN}.0); }
    bool lowAt(vec3 p) { return p.y < 0.05 || abs(p.y - 14.0) < 0.01; }
    float splashed(float y) { return step(y, 1.4) + step(13.9, y) * step(y, 15.4); }
    void painted(vec3 p, int skin, inout vec3 color, inout float rough, inout vec2 lean) {}`,
  crossing: /* glsl */ `
    bool wetAt(vec3 p) { return abs(p.y - wetLevel) < 0.2; }
    bool lowAt(vec3 p) { return p.y < 0.05; }
    float splashed(float y) { return step(y, 1.4) + step(102.7, y) * step(y, 103.6) + step(5.35, y) * step(y, 6.2) + step(10.75, y) * step(y, 11.6); }

    ${BARS}
    void painted(vec3 p, int skin, inout vec3 color, inout float rough, inout vec2 lean) {
      vec2 a = abs(p.xz);
      vec3 what = vec3(0.0);
      float much = 0.0, yellow = 0.0;
      float keep = smoothstep(0.34, 0.5, cloudy(p.xz * 0.9) * 0.55 + cloudy(p.xz * 6.0) * 0.55);
      if (p.y > 60.0) {
        // On the roof: a ring to come down in, worn by weather, and an arrow to the board.
        vec2 q = p.xz - vec2(${RING.x.toFixed(2)}, ${RING.z.toFixed(2)});
        float r = length(q), turn = atan(q.y, q.x) / 6.2831853;
        yellow = band(${(RING.r - 0.16).toFixed(2)}, ${RING.r.toFixed(2)}, r);
        much = band(${(RING.r - 0.44).toFixed(2)}, ${(RING.r - 0.34).toFixed(2)}, r) * step(0.5, fract(turn * 24.0));
        much += band(-0.07, 0.07, q.x) * band(-0.9, 0.5, q.y) + step(0.5, q.y) * step(q.y, 1.3) * smoothstep(0.02, 0.0, abs(q.x) - (1.3 - q.y) * 0.5);
        much *= step(${SKY.x0.toFixed(2)}, p.x) * step(p.x, ${SKY.x1.toFixed(2)});
      } else if (skin == 1 && p.y < -0.1 && p.y > -0.2) {
        if (a.x < 7.0) {
          // The avenue: two lines in the middle, a broken one in each half, stop lines, and zebras.
          yellow = (band(0.08, 0.2, a.x)) * step(12.0, a.y);
          much = band(3.42, 3.56, a.x) * bars(p.z, 3.0, 9.0) * step(13.0, a.y) + band(6.55, 6.67, a.x) * step(12.0, a.y);
          much += band(11.3, 11.75, a.y) * step(p.x * p.z, 0.0) * step(0.3, a.x);
          much += band(6.4, 10.2, a.y) * bars(p.x, 0.5, 1.0);
          // An arrow in each lane.
          vec2 q = vec2(a.x - 5.1, 17.5 - a.y);
          if (a.x > 3.6) much += step(p.x * p.z, 0.0) * (band(-0.09, 0.09, q.x) * band(-1.6, 0.6, q.y) + step(0.6, q.y) * step(q.y, 1.7) * smoothstep(0.02, 0.0, abs(q.x) - (1.7 - q.y) * 0.42));
        }
        if (a.y < 5.5 && a.x > 7.0) {
          much += band(0.05, 0.17, a.y) * bars(p.x, 2.0, 5.0) * step(14.0, a.x) + band(5.05, 5.17, a.y) * step(13.5, a.x) * step(a.x, 60.0);
          much += band(12.9, 13.35, a.x) * step(0.0, p.x * p.z) * step(0.3, a.y);
          much += band(8.0, 12.0, a.x) * bars(p.z, 0.5, 1.0);
        }
        // Where cars may not wait.
        if (a.x < 5.0 && a.y < 4.2) yellow = max(yellow, max(bars(p.x + p.z, 0.16, 2.4), bars(p.x - p.z, 0.16, 2.4)) * band(0.0, 4.6, a.x) * band(0.0, 3.8, a.y));
        // The way around the houses.
        if (a.x > 62.0 || a.y > 50.0) much += (a.y > 50.0 && a.x > 13.0 && a.x < 66.0 ? band(52.95, 53.05, a.y) * bars(p.x, 1.5, 5.0) : 0.0) + (a.x > 62.0 && a.y > 11.0 && a.y < 54.0 ? band(64.95, 65.05, a.x) * bars(p.z, 1.5, 5.0) : 0.0);
      } else if (skin == 1 && p.x > -44.0 && p.x < -14.0 && p.z > 12.0 && p.z < 48.0 && p.y > -0.1) {
        // Bays in the parking house, and arrows round and round.
        float row = min(abs(p.z - 15.1), abs(p.z - 44.9));
        much = step(row, 2.5) * bars(p.x + 44.0, 0.1, 2.72) * step(-41.0, p.x);
        vec2 q = vec2(p.z - 21.5, p.x + 30.0);
        much += band(-0.09, 0.09, q.x) * band(-1.6, 0.6, q.y) + step(0.6, q.y) * step(q.y, 1.7) * smoothstep(0.02, 0.0, abs(q.x) - (1.7 - q.y) * 0.42);
        yellow = band(26.55, 26.75, p.z) * step(-41.0, p.x) * step(p.x, -27.0) + band(33.25, 33.45, p.z) * step(-41.0, p.x) * step(p.x, -27.0);
      } else {
        // Yellow slabs with knobs, for feet that can't see: where sidewalks meet a zebra, and along the platform.
        bool mouth = skin == 0 && p.y > -0.05 && p.y < 0.05 && ((a.x > 7.05 && a.x < 7.65 && a.y > 6.4 && a.y < 10.2) || (a.y > 5.55 && a.y < 6.15 && a.x > 8.0 && a.x < 12.0));
        bool edge = p.y < -4.4 && p.y > -4.6 && p.x > -4.0 && p.z > -6.4 && p.z < -5.8;
        if (mouth || edge) {
          vec2 k = fract(p.xz / 0.06) - 0.5;
          float knob = smoothstep(0.34, 0.26, length(k)) * smoothstep(0.03, 0.008, fwidth(p.x) + fwidth(p.z));
          color = mix(vec3(0.3, 0.2, 0.03) * (0.5 + 0.5 * cloudy(p.xz * 3.0)), color, 0.25) * (0.75 + 0.5 * knob);
          lean += k * knob * 0.9;
          rough = 0.5;
          return;
        }
      }
      much = clamp(much, 0.0, 1.0) * keep;
      yellow = clamp(yellow, 0.0, 1.0) * keep;
      color = mix(color, vec3(0.3, 0.3, 0.28), much * 0.85);
      color = mix(color, vec3(0.3, 0.19, 0.03), yellow * 0.8);
      rough = mix(rough, 0.45, max(much, yellow) * 0.6);
    }`,
};

const OUT = /* glsl */ `
    bool wetAt(vec3 p) { return abs(p.y - wetLevel) < 0.2; }
    bool lowAt(vec3 p) { return p.y < -0.1; }
    float splashed(float y) { return 1.0; }`;
/** The island. Nothing is painted on what was baked, since there is none. */
GROUND.manhattan = `${OUT}
    void painted(vec3 p, int skin, inout vec3 color, inout float rough, inout vec2 lean) {}`;
/** And its streets, where paint lies on strips of their own that say what color they are. */
GROUND.island = `${OUT}
    ${BARS}
    ${PARK}
    void painted(vec3 p, int skin, inout vec3 color, inout float rough, inout vec2 lean) {
      if (skin == 18) {
        float px = length(fwidth(p.xz));
        // Blades where a pixel can tell them, clumps farther off, and dry patches farther still.
        float blades = parkNoise(p.xz * 24.0), tufts = parkNoise(p.xz * 6.5 + 3.0), patchy = parkNoise(p.xz * 0.8 + 11.0);
        float near_ = 1.0 - smoothstep(0.01, 0.06, px), mid = 1.0 - smoothstep(0.06, 0.4, px);
        color = parkGreen(p.xz) * mix(1.0, 0.5 + 1.0 * blades, near_) * mix(1.0, 0.65 + 0.7 * tufts, mid);
        color = mix(color, color * vec3(1.6, 1.25, 0.75), smoothstep(0.55, 0.85, patchy) * 0.7);
        float bare = smoothstep(0.66, 0.82, parkNoise(p.xz * 0.45 + 9.0) * 0.8 + 0.3 * tufts);
        color = mix(color, vec3(0.05, 0.037, 0.023) * (0.6 + 0.8 * blades), bare * mid * 0.75);
        rough = 0.95;
        lean = (vec2(parkNoise(p.xz * 17.0), parkNoise(p.xz * 17.0 + 7.0)) - 0.5) * 0.7 * near_;
        return;
      }
      if (vSheet.x > 4.5) {
        // Bethesda Terrace: brick laid in a herringbone, between bands of granite.
        float px = length(fwidth(p.xz)), seen = 1.0 - smoothstep(0.01, 0.07, px);
        vec2 q = p.xz / 0.1, cell = floor(q);
        float turn = mod(floor((cell.x + cell.y) / 2.0), 2.0);
        vec2 brick = turn < 0.5 ? vec2(floor(q.x / 2.0 + cell.y), cell.y) : vec2(cell.x, floor(q.y / 2.0 + cell.x));
        float joint = turn < 0.5 ? abs(fract(q.y) - 0.5) : abs(fract(q.x) - 0.5);
        color = mix(vec3(0.085, 0.032, 0.022), vec3(0.14, 0.06, 0.036), mix(0.5, parkHash(brick), seen)) * (1.0 - 0.4 * smoothstep(0.38, 0.48, joint) * seen);
        vec2 band = abs(fract(p.xz / 4.8) - 0.5) * 4.8;
        float stone = max(step(2.25, band.x), step(2.25, band.y));
        color = mix(color, vec3(0.11, 0.105, 0.095) * (0.8 + 0.4 * parkNoise(p.xz * 30.0)), stone);
        rough = 0.75;
        lean *= 0.2;
        return;
      }
      if (vSheet.x > 2.5) {
        float px = length(fwidth(p.xz)), fine = 1.0 - smoothstep(0.004, 0.04, px);
        float grit = mix(0.5, parkNoise(p.xz * 70.0), fine), stain = parkNoise(p.xz * 0.7 + 2.0) * 0.6 + parkNoise(p.xz * 3.0) * 0.4;
        lean *= 0.25;
        if (vSheet.x > 3.5) {
          // The low edge of gray granite.
          color = vec3(0.17, 0.165, 0.15) * (0.7 + 0.6 * grit) * (1.0 - 0.35 * smoothstep(0.93, 0.98, fract((p.x + p.z) / 0.9)));
          rough = 0.8;
          return;
        }
        // Dark asphalt, worn smooth, with the fine stones showing.
        color = vec3(0.036, 0.035, 0.036) * (0.75 + 0.5 * stain) * (0.8 + 0.4 * grit);
        rough = 0.72;
        // Six-sided blocks of it in Central Park, about a foot across.
        if (p.x > -800.0 && p.x < 80.0 && p.z < -2060.0) {
          vec2 q = p.xz / 0.21, k = vec2(1.0, 1.7320508);
          vec2 m1 = mod(q, k) - k * 0.5, m2 = mod(q - k * 0.5, k) - k * 0.5, h = dot(m1, m1) < dot(m2, m2) ? m1 : m2;
          float edge = max(abs(h.x), dot(abs(h), k * 0.5)), seen = 1.0 - smoothstep(0.012, 0.05, px);
          color *= (1.0 - 0.5 * smoothstep(0.43, 0.48, edge) * seen) * mix(1.0, 0.85 + 0.3 * parkHash(floor((q - h) * 2.0 + 0.5)), seen);
          lean = h * smoothstep(0.38, 0.5, edge) * seen * 0.35;
        }
        return;
      }
      if (length(fwidth(p.xz)) > 1.5 && vSheet.x < 0.5) return;
      if (skin == 1) {
        float dug = step(0.86, hash1(floor(p.xz / vec2(2.3, 3.7)))) * step(length(fwidth(p.xz)), 0.3);
        color *= 1.0 - 0.3 * dug;
        if (vSheet.x > 0.5) {
          float keep = smoothstep(0.34, 0.5, cloudy(p.xz * 0.9) * 0.55 + cloudy(p.xz * 6.0) * 0.55);
          color = mix(color, vSheet.x > 1.5 ? vec3(0.3, 0.17, 0.02) : vec3(0.3, 0.3, 0.28), keep * 0.85);
          rough = mix(rough, 0.45, keep * 0.6);
        }
      } else if (skin == 0) {
        // Flags of concrete five feet wide.
        vec2 slab = abs(fract(p.xz / 1.52) - 0.5) * 1.52;
        float joint = max(slab.x, slab.y), w = fwidth(joint) + 1e-4;
        color *= (1.0 - 0.45 * smoothstep(0.752 - w, 0.752 + w, joint) * smoothstep(0.4, 0.05, w)) * (0.86 + 0.28 * hash1(floor(p.xz / 1.52)));
      }
    }`;

/** So many streets run each way through one tile at most. */
const MOST = 16;
const row = (list: readonly Street[]): Vector3[] => Array.from({ length: MOST }, (_, i) => (list[i] ? new Vector3(list[i].at, list[i].road, list[i].line) : new Vector3(1e6, 1, 1)));
/** The streets of one tile for whatever is painted with GROUND `mile`: where their middles are, half a road, and how far the houses are. */
export interface StreetPaint { streetsNS: { value: Vector3[] }; streetsEW: { value: Vector3[] }; [name: string]: IUniform }
export const streetPaint = ({ ns, ew }: Pick<Mile, 'ns' | 'ew'>): StreetPaint => ({ streetsNS: { value: row(ns) }, streetsEW: { value: row(ew) } });

/** The streets of a tile: which two are close says what is painted there. */
const streets = (): string => /* glsl */ `
    bool wetAt(vec3 p) { return abs(p.y - wetLevel) < 0.2; }
    bool lowAt(vec3 p) { return p.y < -0.1; }
    float splashed(float y) { return 1.0; }
    ${BARS}
    uniform vec3 streetsNS[${MOST}], streetsEW[${MOST}];
    /** Of one street: across from its middle, along to the nearest street that crosses it (from the edge of that one's road), and on which side of it. */
    void lines(float across, float off, float way, float along, float road, inout float much, inout float yellow) {
      float u = abs(across);
      bool wide = road > 6.0;
      yellow = (wide ? band(0.08, 0.2, u) : 0.0) * step(6.4, off);
      if (!wide) much += band(-0.01, 0.07, u) * (road > 4.0 ? bars(along, 2.0, 5.0) : 0.0) * step(6.4, off);
      if (wide) much += band(3.42, 3.56, u) * bars(along, 3.0, 9.0) * step(6.9, off);
      if (road > 4.0) much += band(road - 0.45, road - 0.33, u) * step(6.0, off);
      // Everybody walks over white bars, and cars wait before them. Who drives on the left looks at the line on their own side.
      much += band(0.9, 4.7, off) * bars(across, 0.5, 1.0) * step(u, road - 0.1);
      much += band(5.5, 5.95, off) * step(way, 0.0) * step(0.25, u) * step(u, road - 0.3);
      if (wide) {
        vec2 q = vec2(u - 5.1, 12.0 - off);
        if (u > 3.6) much += step(way, 0.0) * (band(-0.09, 0.09, q.x) * band(-1.6, 0.6, q.y) + step(0.6, q.y) * step(q.y, 1.7) * smoothstep(0.02, 0.0, abs(q.x) - (1.7 - q.y) * 0.42));
      }
    }
    void painted(vec3 p, int skin, inout vec3 color, inout float rough, inout vec2 lean) {
      if (skin == 18) {
        // Grass that gets by on lamplight, worn through where people cut corners.
        float blades = cloudy(p.xz * vec2(38.0, 31.0)), bare = smoothstep(0.55, 0.72, cloudy(p.xz * 0.45 + 9.0) + 0.2 * blades);
        color = mix(mix(vec3(0.018, 0.034, 0.012), vec3(0.05, 0.075, 0.022), blades), vec3(0.045, 0.034, 0.022) * (0.6 + 0.6 * blades), bare);
        rough = 0.9;
        lean = (vec2(blades, cloudy(p.xz * 29.0 + 4.0)) - 0.5) * 0.9;
        return;
      }
      if (length(fwidth(p.xz)) > 1.5) return;
      // How far from the road of the nearest street each way, and from the nearest road that crosses.
      vec3 a = vec3(1e4), b = vec3(1e4);
      float s, t;
      for (int i = 0; i < ${MOST}; i++) { vec3 k = streetsNS[i]; float d = abs(p.x - k.x) - k.y; if (d < a.x) { a = vec3(d, p.x - k.x, k.y); s = k.z; } }
      for (int i = 0; i < ${MOST}; i++) { vec3 k = streetsEW[i]; float d = abs(p.z - k.x) - k.y; if (d < b.x) { b = vec3(d, p.z - k.x, k.y); t = k.z; } }
      float keep = smoothstep(0.34, 0.5, cloudy(p.xz * 0.9) * 0.55 + cloudy(p.xz * 6.0) * 0.55);
      float much = 0.0, yellow = 0.0;
      if (skin == 1 && p.y < -0.1) {
        if (a.x < 0.0 && b.x < 0.0) {
          if (a.z > 6.0 || b.z > 6.0) { vec2 q = abs(vec2(a.y, b.y)); yellow = max(bars(p.x + p.z, 0.16, 2.4), bars(p.x - p.z, 0.16, 2.4)) * band(0.0, a.z - 1.6, q.x) * band(0.0, b.z - 1.6, q.y); }
        } else if (a.x < 0.0) lines(a.y, b.x, a.y * b.y, p.z, a.z, much, yellow);
        else if (b.x < 0.0) lines(b.y, a.x, -a.y * b.y, p.x, b.z, much, yellow);
        // Patches where somebody dug, and oil where cars wait.
        float dug = step(0.86, hash1(floor(p.xz / vec2(2.3, 3.7)))) * step(length(fwidth(p.xz)), 0.3);
        color *= 1.0 - 0.3 * dug;
      } else if (skin == 0) {
        // Yellow slabs with knobs where sidewalks meet a zebra, for feet that can't see.
        bool mouth = (a.x > 0.05 && a.x < 0.65 && b.x > 0.9 && b.x < 4.7) || (b.x > 0.05 && b.x < 0.65 && a.x > 0.9 && a.x < 4.7);
        if (mouth) {
          vec2 k = fract(p.xz / 0.06) - 0.5;
          float knob = smoothstep(0.34, 0.26, length(k)) * smoothstep(0.03, 0.008, fwidth(p.x) + fwidth(p.z));
          color = mix(vec3(0.3, 0.2, 0.03) * (0.5 + 0.5 * cloudy(p.xz * 3.0)), color, 0.25) * (0.75 + 0.5 * knob);
          lean += k * knob * 0.9;
          rough = 0.5;
          return;
        }
        // A curb of long stones.
        float rim = min(max(a.x, 0.0), max(b.x, 0.0));
        if (rim < 0.28) { color *= 1.5; color *= 1.0 - 0.6 * max(band(0.26, 0.28, rim), bars(a.x < b.x ? p.z : p.x, 0.015, 1.2)); }
      }
      much = clamp(much, 0.0, 1.0) * keep;
      yellow = clamp(yellow, 0.0, 1.0) * keep;
      color = mix(color, vec3(0.3, 0.3, 0.28), much * 0.85);
      color = mix(color, vec3(0.3, 0.19, 0.03), yellow * 0.8);
      rough = mix(rough, 0.45, max(much, yellow) * 0.6);
    }`;

export const groundOf = (id: string): string => (id === 'mile' ? streets() : GROUND[id]);
