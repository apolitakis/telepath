import { RING, SKY } from '../content/skydeck.ts';
import { BETWEEN } from '../content/probes.ts';

/**
 * What a map's ground knows about itself, as GLSL: where water stands and mirrors, how high dirt splashes, and what is painted on it.
 * Paint lies under the wet, and it is as worn as the wheels have left it.
 */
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

    /** 1 between a and b, with edges as wide as a pixel. */
    float band(float a, float b, float v) { float w = fwidth(v) + 1e-4; return smoothstep(a - w, a + w, v) * smoothstep(b + w, b - w, v); }
    /** Bars that repeat: how long one is, and how far the next one starts. */
    float bars(float v, float wide, float every) { float w = fwidth(v) + 1e-4, t = abs(fract(v / every) - 0.5) * every; return smoothstep(every * 0.5 - wide * 0.5 - w, every * 0.5 - wide * 0.5 + w, t) * smoothstep(every, every * 0.25, w); }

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

export const groundOf = (id: string): string => GROUND[id];
