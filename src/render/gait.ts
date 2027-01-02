/**
 * How a foot goes through a step. A step is as long as the rules say (`stepOf`), and while a foot carries it goes back under the body
 * exactly as fast as the body goes ahead, so it stays where it landed.
 */

/** The ball of the foot and the heel, as far before and behind the ankle. */
const [BALL, HEEL] = [0.13, 0.05];

const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const smooth = (a: number, b: number, v: number): number => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** 0 for a walk, 1 for a run. */
export const runs = (speed: number): number => smooth(1.7, 3.6, speed);

/** The part of two steps that a foot is on the ground. Walkers always have one there, runners don't. */
export const carries = (speed: number, step: number): number => Math.min(mix(0.62, 0.38, runs(speed)), 0.96 / (2 * step));

export interface Foot {
  /** Where the ankle is, ahead of the body and over the ground. */
  along: number;
  up: number;
  /** How far the toes point down, as an angle. They point up as it lands. */
  tip: number;
  /** Where the sole would be if the body stood over it, to hold it in place: `along` without what the ankle does over the toes. */
  sole: number;
  /** How far it has swung, from 0 to 1, or -1 while it carries. */
  swung: number;
}

/** How high the ankle has to be at this angle for the sole to touch the ground, and how far it moves ahead for it. */
const over = (tip: number, high: number): [up: number, ahead: number] => {
  const [s, c] = [Math.sin(Math.abs(tip)), Math.cos(tip)];
  return tip > 0 ? [BALL * s + high * c, BALL * (1 - c) + high * s] : [HEEL * s + high * c, HEEL * (c - 1) - high * s];
};

/** One foot at `u` of its two steps, from 0 as it lands to 1 as it lands again. `high` is the ankle's height on a flat foot. */
export function footAt(u: number, speed: number, step: number, high: number, out: Foot): Foot {
  const run = runs(speed);
  const carry = carries(speed, step);
  const far = 2 * step * carry;
  // It lands a little before the body and leaves well behind it.
  const first = far * mix(0.42, 0.36, run);
  const [lands, leaves] = [mix(-0.3, -0.06, run), mix(0.85, 0.95, run) * Math.min(1, far / 0.6)];
  if (u < carry) {
    const t = u / carry;
    out.tip = lands * (1 - smooth(0, 0.16, t)) + leaves * smooth(mix(0.58, 0.45, run), 1.12, t) / smooth(mix(0.58, 0.45, run), 1.12, 1);
    const [up, ahead] = over(out.tip, high);
    out.sole = first - far * t;
    out.along = out.sole + ahead;
    out.up = up;
    out.swung = -1;
    return out;
  }
  const t = (u - carry) / (1 - carry);
  const [a, b] = [over(leaves, high), over(lands, high)];
  // It leaves and lands at some of the ground's speed, and is fastest in between.
  const slope = -far * (1 - carry) / carry;
  const [p, q, m, n] = [first - far + a[1], first + b[1], slope * 0.3, slope * 0.35];
  const [t2, t3] = [t * t, t * t * t];
  out.along = (2 * t3 - 3 * t2 + 1) * p + (t3 - 2 * t2 + t) * m + (3 * t2 - 2 * t3) * q + (t3 - t2) * n;
  out.sole = out.along;
  out.tip = t < 0.6 ? mix(leaves, 0, smooth(0, 0.6, t)) + run * 0.5 * Math.sin((Math.PI * t) / 0.6) : mix(0, lands, smooth(0.6, 1, t));
  const kick = Math.sin(Math.PI * t ** 0.75) * (0.02 + 0.3 * run * Math.min(1, speed / 4.2));
  out.up = Math.max(mix(a[0], b[0], smooth(0, 1, t)), over(out.tip, high)[0]) + kick;
  out.swung = t;
  return out;
}
