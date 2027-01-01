import { voice, type Mixer } from '../audio/mixer.ts';
import { hiss, tone, type Sound } from '../audio/sfx.ts';
import { chain, distort, filter, gain, noise, percussive, sweep, vary } from '../audio/synth.ts';

/** The guns as they were before recordings, all synthesized. Only the listening page has them, so that Alex can compare. */

/** Two hard parts that meet: a click with a little body, higher for smaller parts. */
function click(m: Mixer, to: AudioNode, t: number, hz: number, peak: number, body = 0.4): void {
  const p = vary(0.05);
  hiss(m, to, t, 'bandpass', hz * p, hz * 0.7, 3.5, 0.022, peak * 1.5, 0.0008);
  tone(m, to, 'triangle', t, hz * 0.31 * p, hz * 0.24, 0.035, peak * body, 0.001);
}

/** Brass on stone, a few times, closer and closer. */
function brass(m: Mixer, to: AudioNode, t: number, peak: number): void {
  const hz = 4300 * vary(0.12);
  [0, 0.13, 0.21, 0.255, 0.28].forEach((late, k) => {
    for (const [by, much] of [[1, 1], [1.52, 0.6], [2.31, 0.3]]) tone(m, to, 'sine', t + late, hz * by, hz * by * 0.995, 0.05 + 0.05 / (k + 1), (peak * much) / (1 + k * 0.8), 0.0008);
  });
}

/** Armor rings. A plate is a bad bell: many short notes that don't belong together. */
function steel(m: Mixer, to: AudioNode, t: number, hz: number, seconds: number, peak: number): void {
  for (const [by, much, long] of [[1, 1, 1], [1.47, 0.7, 0.8], [2.09, 0.6, 0.55], [2.76, 0.45, 0.4], [3.92, 0.3, 0.25]]) tone(m, to, 'sine', t, hz * by, hz * by * 0.985, seconds * long, peak * much, 0.0008);
}

/** A small gun between tall buildings. The crack is over at once, and the street answers from several walls. */
const fire: Sound = (m, t, options) => {
  const { ctx } = m;
  const loud = options.how ?? 1;
  const to = voice(m, options, 0.5);
  const burst = gain(ctx, 1);
  chain(burst, distort(ctx, 4), filter(ctx, 'highpass', 45), gain(ctx, 0.8 * loud), to);
  hiss(m, burst, t, 'lowpass', 9500 * vary(0.08), 700, 0.7, 0.09, 1.5, 0.0006);
  hiss(m, burst, t + 0.004, 'bandpass', 1500 * vary(0.08), 420, 0.9, 0.16, 1.1, 0.001);
  tone(m, burst, 'sine', t, 210 * vary(0.06), 48, 0.15, 1.3, 0.0008);
  // The slide goes back and comes home.
  click(m, to, t + 0.035, 2600, 0.3);
  click(m, to, t + 0.072, 1900, 0.34);
  for (const [late, much, hz] of [[0.09, 0.3, 2400], [0.17, 0.2, 1500], [0.31, 0.13, 900]] as const) {
    const lean = ctx.createStereoPanner();
    lean.pan.value = vary(1) - 1;
    lean.connect(to);
    hiss(m, lean, t + late * vary(0.1), 'bandpass', hz, hz * 0.4, 0.7, 0.34, much * loud, 0.012);
  }
  brass(m, to, t + 0.42 * vary(0.12), 0.045);
  m.dip(t, 0.45 * loud, 0.14);
};

/** Nothing. The loudest small sound there is. */
const dry: Sound = (m, t, options) => {
  const to = voice(m, options, 0.1);
  click(m, to, t, 3100, 0.8, 0.5);
  click(m, to, t + 0.05, 2300, 0.3);
};

const draw: Sound = (m, t, options) => {
  const to = voice(m, options, 0.12);
  hiss(m, to, t, 'bandpass', 900, 2600, 1.2, 0.13, 0.55, 0.05);
  click(m, to, t + 0.13, 2400, 0.55);
  click(m, to, t + 0.17, 1700, 0.4);
};

const stow: Sound = (m, t, options) => {
  const to = voice(m, options, 0.1);
  hiss(m, to, t, 'bandpass', 2200, 700, 1.2, 0.16, 0.5, 0.03);
  click(m, to, t + 0.14, 1300, 0.4, 0.8);
};

/** Magazine out, a new one against the edge, off it, in, and a slap. `how` is how long it takes, in seconds. */
const load: Sound = (m, t, options) => {
  const to = voice(m, options, 0.14);
  const all = options.how ?? 1.9;
  // The same moments as the hand has in src/render/guns.ts.
  click(m, to, t + all * 0.05, 2900, 0.45);
  hiss(m, to, t + all * 0.07, 'bandpass', 1500, 3100, 2, 0.1, 0.3, 0.03);
  // The old one lands.
  tone(m, to, 'triangle', t + all * 0.05 + 0.45, 420, 300, 0.05, 0.28, 0.001);
  click(m, to, t + all * 0.05 + 0.45, 1500, 0.4, 0.9);
  click(m, to, t + all * 0.05 + 0.55, 1900, 0.2, 0.9);
  hiss(m, to, t + all * 0.2, 'bandpass', 700, 1700, 1, 0.22, 0.22, 0.1);
  if (all > 1.3) {
    click(m, to, t + all * 0.43, 2100, 0.5);
    click(m, to, t + all * 0.49, 2500, 0.25);
  }
  hiss(m, to, t + all * 0.63, 'bandpass', 1300, 2700, 2.4, 0.1, 0.45, 0.05);
  click(m, to, t + all * 0.75, 1150, 1, 1.1);
  tone(m, to, 'sine', t + all * 0.75, 170, 90, 0.06, 0.5, 0.001);
};

/** The slide runs home. */
const loaded: Sound = (m, t, options) => {
  const to = voice(m, options, 0.16);
  hiss(m, to, t, 'bandpass', 2200, 3600, 2, 0.045, 0.4, 0.02);
  click(m, to, t + 0.04, 1700, 1, 0.9);
  steel(m, to, t + 0.04, 1900, 0.07, 0.1);
};

/** His sling gives, and it's heavier than yours. */
const rob: Sound = (m, t, options) => {
  const to = voice(m, options, 0.14);
  hiss(m, to, t, 'bandpass', 700, 2100, 1, 0.2, 0.6, 0.09);
  click(m, to, t + 0.16, 1500, 0.7, 0.9);
  click(m, to, t + 0.24, 1000, 0.9, 1.1);
  tone(m, to, 'sine', t + 0.24, 140, 80, 0.07, 0.5, 0.001);
};

const toss: Sound = (m, t, options) => {
  const to = voice(m, options, 0.12);
  hiss(m, to, t, 'bandpass', 500, 1700, 1.1, 0.24, 0.9, 0.06);
};

const clatter: Sound = (m, t, options) => {
  const to = voice(m, options, 0.35);
  [0, 0.17, 0.27, 0.33].forEach((late, k) => {
    click(m, to, t + late * vary(0.08), 1250, 1 - k * 0.2, 1);
    steel(m, to, t + late, 760 * vary(0.1), 0.09, 0.14 / (k + 1));
  });
};

/** Stone. Grit runs down after it. */
const hole: Sound = (m, t, options) => {
  const to = voice(m, options, 0.3);
  hiss(m, to, t, 'lowpass', 5200, 600, 0.8, 0.07, 1.1, 0.0008);
  tone(m, to, 'sine', t, 320 * vary(0.1), 110, 0.06, 0.6, 0.001);
  for (let k = 0; k < 5; k++) hiss(m, to, t + 0.07 + k * 0.045 * vary(0.4), 'bandpass', 4200 * vary(0.3), 3000, 3, 0.02, 0.22 - k * 0.035, 0.001);
};

/** It didn't go through, and you can hear that it didn't. Some of it flies off singing. */
const ping: Sound = (m, t, options) => {
  const { ctx } = m;
  const to = voice(m, options, 0.35);
  hiss(m, to, t, 'bandpass', 3800, 2200, 1.4, 0.03, 1.1, 0.0006);
  steel(m, to, t, 830 * vary(0.14), 0.2, 0.34);
  tone(m, to, 'sine', t, 190, 90, 0.07, 0.7, 0.001);
  const f = filter(ctx, 'bandpass', 3400, 14);
  const from = 3600 * vary(0.2);
  sweep(f.frequency, t + 0.02, from, from * 0.42, 0.36);
  chain(noise(ctx, t + 0.02, 0.4), f, percussive(ctx, t + 0.02, 1.3, 0.02, 0.38), to);
};

/** This one did. The plate cracks like a dish and falls off in pieces. */
const plate: Sound = (m, t, options) => {
  const to = voice(m, options, 0.4);
  hiss(m, to, t, 'lowpass', 7000, 500, 0.8, 0.14, 1.4, 0.0008);
  tone(m, to, 'sine', t, 150, 46, 0.22, 1.3, 0.001);
  steel(m, to, t, 415 * vary(0.06), 0.42, 0.42);
  for (let k = 0; k < 7; k++) {
    const late = 0.1 + k * 0.06 * vary(0.35);
    click(m, to, t + late, 2300 * vary(0.35), 0.6 - k * 0.07, 0.9);
  }
};

/** Cloth, and somebody under it. */
const flesh: Sound = (m, t, options) => {
  const to = voice(m, options, 0.15);
  hiss(m, to, t, 'lowpass', 1700, 260, 1, 0.07, 1.2, 0.001);
  tone(m, to, 'sine', t, 165 * vary(0.08), 62, 0.1, 1.1, 0.001);
};

/** Sharp and short: a street in daylight, with walls to answer it. */
const shot: Sound = (m, t, options) => {
  const { ctx } = m;
  const to = voice(m, { ...options, volume: (options.volume ?? 1) * 1.4 }, 0.55);
  const burst = gain(ctx, 1);
  hiss(m, burst, t, 'lowpass', 9000, 500, 0.8, 0.13, 1.3, 0.001);
  tone(m, burst, 'sine', t, 230, 48, 0.12, 1, 0.001);
  chain(burst, distort(ctx, 2.4), gain(ctx, 0.8), to);
  hiss(m, to, t + 0.09, 'bandpass', 1500, 600, 0.8, 0.2, 0.25, 0.01);
};

/** How loud each is against the rest. Your own shot stays under a guard's: it's the weaker gun. */
const mixed = (level: number, sound: Sound): Sound => (m, t, options) => sound(m, t, { ...options, volume: (options.volume ?? 1) * level });

/** A bullet stops, and rings as if the air were glass. */
const stopped: Sound = (m, t, options) => {
  const to = voice(m, options, 0.6);
  const p = [1, 1.122, 1.335][Math.floor((vary(1) / 2) * 2.99)];
  for (const [by, much] of [[1, 0.34], [2.76, 0.16], [5.4, 0.07]]) tone(m, to, 'sine', t, 1174.7 * p * by, 1174.7 * p * by * 0.996, 0.6 / by ** 0.4, much, 0.001);
  tone(m, to, 'sine', t, 210, 90, 0.1, 0.6, 0.001);
  hiss(m, to, t, 'bandpass', 5200, 900, 2, 0.16, 0.5, 0.001);
};

export const OLD_GUNS = {
  stopped, shot, fire: mixed(0.72, fire), dry, draw, stow, load: mixed(0.75, load), loaded: mixed(0.8, loaded), rob: mixed(0.75, rob), toss, clatter: mixed(0.8, clatter),
  hole: mixed(0.9, hole), ping, plate: mixed(0.85, plate), flesh,
} satisfies Record<string, Sound>;
