import { Vector4 } from 'three';

/** How many rings from feet can spread at once. */
export const RINGS = 16;

/** Rings in the water around feet: x, minus z (the way a floor's own axes run), when it began, and how hard. */
export const rings = { rings: { value: Array.from({ length: RINGS }, () => new Vector4(0, 0, -99, 0)) }, waterSamples: { value: 14 } };

let next = 0;
const strides = new WeakMap<object, number>();

/** Somebody who walks leaves a ring with every step. Call it each frame for everybody. */
export function tread(who: { x: number; z: number; strode: number }, seconds: number, yaw: number): void {
  const step = Math.floor(who.strode / 0.95);
  const before = strides.get(who);
  strides.set(who, step);
  if (before === undefined || before === step) return;
  const side = step % 2 ? 0.11 : -0.11;
  rings.rings.value[next].set(who.x + Math.cos(yaw) * side, -(who.z - Math.sin(yaw) * side), seconds, 1);
  next = (next + 1) % RINGS;
}

/** The lengths of waves that a breath of wind makes between houses, in meters, and how steep each is. */
const WAVES: readonly (readonly [length: number, steep: number, way: number])[] = [
  [0.83, 0.005, 0.3], [0.56, 0.006, -0.7], [0.37, 0.007, 1.3], [0.27, 0.0075, -0.15], [0.17, 0.0065, 0.8], [0.113, 0.005, -1.2], [0.071, 0.0035, 0.1], [0.043, 0.003, 1.9],
];
const list = (name: string, of: readonly number[]): string => `const float ${name}[${of.length}] = float[${of.length}](${of.map((v) => v.toFixed(5)).join(', ')});`;
const turns = WAVES.map(([l]) => (2 * Math.PI) / l);

/**
 * Water that moves, as GLSL. Needs GRAIN. Waves keep the speed real ones of their length have. A wave too fine for a pixel isn't drawn:
 * it makes the water rougher instead, so it blurs what lies in it and never flickers. That is what `rest` is for, the slopes nobody can see, squared.
 */
export const RIPPLES = /* glsl */ `
  uniform vec4 rings[${RINGS}];
  ${list('WAVE_K', turns)}
  ${list('WAVE_STEEP', WAVES.map(([, s]) => s))}
  ${list('WAVE_X', WAVES.map(([, , a]) => Math.cos(a + 0.6)))}
  ${list('WAVE_Z', WAVES.map(([, , a]) => Math.sin(a + 0.6)))}
  ${list('WAVE_SPEED', turns.map((k) => Math.sqrt(9.81 * k + 7.3e-5 * k ** 3)))}

  /** How much wave a pixel can show that covers this much of its phase. */
  float shown(float covers) { return exp(-covers * covers * 0.16); }

  vec2 waves(vec2 p, vec2 dx, vec2 dy, float much, float seconds, out float rest) {
    // Gusts cross the water, and between them it nearly lies still.
    float gust = soft(p * 0.33 + vec2(-seconds * 0.24, seconds * 0.1)) * 0.65 + soft(p * 0.9 + vec2(-seconds * 0.5, 7.0)) * 0.35;
    much *= 0.16 + 1.5 * smoothstep(0.34, 0.85, gust);
    // Crests break off and start again, or the waves would cross like a woven cloth.
    vec2 broken = 7.0 * vec2(soft(p * 2.9 + vec2(3.0, seconds * 0.2)), soft(p * 2.3 + vec2(-seconds * 0.17, 11.0)));
    vec2 slope = vec2(0.0);
    rest = 0.0;
    for (int i = 0; i < ${WAVES.length}; i++) {
      vec2 k = vec2(WAVE_X[i], WAVE_Z[i]) * WAVE_K[i];
      float on = shown(abs(dot(k, dx)) + abs(dot(k, dy))), steep = WAVE_STEEP[i] * much;
      slope += normalize(k) * steep * on * cos(dot(k, p) - WAVE_SPEED[i] * seconds + float(i) * 2.4 + broken.x * WAVE_Z[i] + broken.y * WAVE_X[i]);
      rest += 0.5 * steep * steep * (1.0 - on * on);
    }
    return slope;
  }

  /** One ring that widens, a few waves thick. */
  vec2 ring(vec2 from, float age, float long_, float speed, float life, float px) {
    float r = length(from), front = r - age * speed;
    float k = 6.2831853 / long_;
    float there = exp(-front * front / (long_ * long_ * 1.6)) * smoothstep(0.0, 0.12, age) * max(0.0, 1.0 - age / life) / (1.0 + r * 3.0);
    return from / max(r, 1e-3) * there * cos(front * k) * shown(px * k) * smoothstep(0.0, long_ * 0.5, r);
  }

  /** What still drips from cables and coolers after the rain, and every step somebody takes. */
  vec2 stirred(vec2 p, float px, float seconds) {
    vec2 slope = vec2(0.0);
    if (px < 0.03) for (int i = 0; i < 2; i++) {
      vec2 q = p / 1.3 + float(i) * vec2(0.5, 0.37), cell = floor(q);
      float own = hash1(cell + float(i) * 19.0), every = 2.5 + 5.0 * own;
      float t = seconds / every + own * 9.0, turn = floor(t);
      // Few places drip, and those that do keep dripping.
      if (hash1(cell + 5.0 + float(i) * 31.0) > 0.3) continue;
      vec2 mid = 0.5 + 0.3 * (vec2(hash1(cell + 2.0), hash1(cell + 3.0)) - 0.5) + 0.03 * hash1(vec2(turn, own));
      slope += 0.16 * ring((fract(q) - mid) * 1.3, (t - turn) * every, 0.045, 0.24, 1.7, px);
    }
    for (int i = 0; i < ${RINGS}; i++) {
      float age = seconds - rings[i].z;
      if (age < 0.0 || age > 2.4) continue;
      vec2 from = p - rings[i].xy;
      if (dot(from, from) < 2.6) slope += 0.2 * rings[i].w * ring(from, age, 0.1, 0.5, 2.4, px);
    }
    return slope;
  }
`;
