import { Vector2 } from 'three';

/**
 * The city's neon starts out asleep: dingy tubes, all about the color of an old fluorescent lamp. As you get further in the game, sign after
 * sign gets its own color back, in an order of chance that is always the same. Nothing in the game says so. How far you are is `progress` in
 * src/sim/growth.ts. `dull` is the part of them that still sleeps, and the clock that those about to wake stutter by. Where nobody sets it,
 * as on the plaza or in the lab, everything is awake.
 */
export const dull = { value: new Vector2(0, 0) };

/** Where a sign stands in the order, 0 to 1. The last ones to wake are near 0. */
export function ownOf(x: number, y: number, z: number): number {
  const s = Math.sin(x * 12.9898 + y * 37.719 + z * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

export const WAKE_PARS = /* glsl */ `
  uniform vec2 dull;
  /**
   * What a color looks like asleep: gray gas in one of four whites, each tube as tired as it is, and a breath of its own color. Dim enough that
   * the film doesn't burn it to a clean white. "much" is how bright: 1 for a bare tube, more for what was never that bright.
   */
  vec3 asleep(vec3 c, float own, float much) {
    float top = max(c.r, max(c.g, c.b)), y = mix(dot(c, vec3(0.3, 0.55, 0.15)), top, 0.45), k = fract(own * 17.3);
    vec3 gas = k < 0.4 ? vec3(0.72, 1.0, 0.89) : k < 0.65 ? vec3(1.0, 0.87, 0.63) : k < 0.85 ? vec3(0.74, 0.90, 1.0) : vec3(1.0, 0.81, 0.76);
    return mix(gas * y, c, 0.1) * mix(0.15, 0.32, fract(own * 31.7)) * much;
  }
  /** 0 asleep, 1 awake. A few at a time are in between. */
  float awakeAt(float own) { return clamp((own - dull.x * 1.012 + 0.012) / 0.012, 0.0, 1.0); }
  /** The same at this moment: one that is about to wake stutters into its color and back. */
  float stirring(float own) {
    float k = awakeAt(own);
    return k <= 0.0 || k >= 1.0 ? k : fract(sin(floor(dull.y * 9.0) * 12.9898 + own * 78.233) * 43758.5453) < k * k ? 1.0 : 0.3 * k;
  }
  /** The color of a sign's tubes. */
  vec3 wake(vec3 c, float own) { return dull.x <= 0.0 ? c : mix(asleep(c, own, 1.0), c, stirring(own)); }
  /** The color of a printed sheet with a lamp behind it, which has faded in the sun, but not as far. */
  vec3 wakeSheet(vec3 c, float own) { return dull.x <= 0.0 ? c : mix(asleep(c, own, 2.0), c, max(stirring(own), 0.14)); }
  /** 1 for colors as strong as neon's, 0 for lamps and white paper. */
  float loudness(vec3 c) { float top = max(c.r, max(c.g, c.b)); return smoothstep(0.5, 0.85, (top - min(c.r, min(c.g, c.b))) / max(top, 1e-5)); }
  /** For things of which some are only lamps, which stay as they are. */
  vec3 wakeLoud(vec3 c, float own) { return dull.x <= 0.0 ? c : mix(c, wake(c, own), loudness(c)); }
  /** The light that one sign throws on something. */
  vec3 wakeLight(vec3 c, float own) { return dull.x <= 0.0 ? c : mix(asleep(c, own, 2.4), c, awakeAt(own)); }
  /** Light from many signs at once: as much of its color is gone as signs are asleep. */
  vec3 faded(vec3 c) { return dull.x <= 0.0 ? c : mix(c, asleep(c, 0.5, 2.8), loudness(c) * dull.x); }
`;

/** Follows the game's progress, slowly enough to be seen. */
export class Waking {
  /** How much of the city's neon is awake, 0 to 1. */
  awake = 1;

  /** `now` is for the first picture of a place. */
  update(passed: number, seconds: number, now: boolean): void {
    const want = 1 - Math.max(0, Math.min(1, this.awake)), d = dull.value;
    const left = want - d.x;
    d.set(now || Math.abs(left) < 2e-4 ? want : d.x + left * (1 - Math.exp(-passed * 1.3)), seconds % 1000);
  }
}
