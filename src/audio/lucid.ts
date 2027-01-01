import { voice, type Mixer } from './mixer.ts';
import { sample } from './samples.ts';
import { hiss, tone, type Sound } from './sfx.ts';
import { chain, distort, filter, gain, noise, osc, percussive, sweep, vary } from './synth.ts';

/** Lucid: weight that lets go and comes back, time that thickens, and air that does what you say. Low D is its floor. */

/** Air that is pushed: a hump of noise that opens and closes. */
function gust(m: Mixer, to: AudioNode, t: number, low: number, high: number, rise: number, seconds: number, peak: number): void {
  const f = filter(m.ctx, 'bandpass', low, 0.9);
  f.frequency.setValueAtTime(low, t);
  f.frequency.exponentialRampToValueAtTime(high, t + rise);
  f.frequency.exponentialRampToValueAtTime(low * 0.8, t + seconds);
  chain(noise(m.ctx, t, seconds), f, percussive(m.ctx, t, peak, rise, seconds), to);
}
/** Gravel, dust and small things that come down again. */
function rubble(m: Mixer, to: AudioNode, t: number, many: number, seconds: number, peak: number): void {
  for (let i = 0; i < many; i++) {
    const late = (vary(1) / 2) ** 1.4 * seconds;
    hiss(m, to, t + late, 'bandpass', 2400 * vary(0.5), 1400, 3, 0.03, peak * (1 - (late / seconds) * 0.7), 0.001);
  }
}
/** A body of sound you feel in the chest. */
function weight(m: Mixer, to: AudioNode, t: number, from: number, end: number, seconds: number, peak: number): void {
  tone(m, to, 'sine', t, from, end, seconds, peak, 0.003);
  tone(m, to, 'triangle', t, from * 2, end * 2, seconds * 0.5, peak * 0.3, 0.002);
}

/** The street lets go of you. */
const leap: Sound = (m, t, options) => {
  const to = voice(m, options, 0.3);
  weight(m, to, t, 88, 37, 0.26, 0.95);
  gust(m, to, t, 260, 1900, 0.16, 0.75, 0.85);
  tone(m, to, 'sine', t, 73.4, 220, 0.55, 0.22, 0.05);
  rubble(m, to, t + 0.03, 5, 0.3, 0.25);
};
const wall: Sound = (m, t, options) => {
  const to = voice(m, options, 0.2);
  hiss(m, to, t, 'bandpass', 1500, 700, 1, 0.12, 0.7, 0.004);
  tone(m, to, 'sine', t, 160, 70, 0.09, 0.55);
  gust(m, to, t, 400, 1200, 0.2, 0.6, 0.35);
};
const kickoff: Sound = (m, t, options) => {
  const to = voice(m, options, 0.25);
  weight(m, to, t, 130, 52, 0.14, 0.8);
  hiss(m, to, t, 'bandpass', 1700, 800, 1.2, 0.05, 0.8, 0.001);
  gust(m, to, t + 0.02, 400, 2100, 0.07, 0.35, 0.7);
};
/** Held breath, then the way down. */
const plunge: Sound = (m, t, options) => {
  const to = voice(m, options, 0.2);
  tone(m, to, 'sine', t, 293.7, 73.4, 0.6, 0.28, 0.03);
  gust(m, to, t + 0.05, 500, 2600, 0.45, 0.8, 0.6);
};
/** `how` is how fast you were, in meters a second. */
const slam: Sound = (m, t, options) => {
  const hard = Math.min(1.3, (options.how ?? 16) / 18);
  const to = voice(m, options, 0.5);
  const crack = gain(m.ctx, 1);
  chain(crack, distort(m.ctx, 2.6), gain(m.ctx, 0.75), to);
  weight(m, crack, t, 120, 27, 0.5, 1.25 * hard);
  hiss(m, crack, t, 'lowpass', 5200, 160, 0.8, 0.3, 1.2 * hard, 0.001);
  gust(m, to, t + 0.03, 180, 900, 0.1, 1, 0.8 * hard);
  rubble(m, to, t + 0.08, 15, 0.95, 0.5 * hard);
  m.dip(t, 0.75, 0.3);
};

/** The ground gives way: a blow, slabs that snap one after the other on their way out, and then everything that went up comes down. `how` is the speed. */
const crater: Sound = (m, t, options) => {
  const hard = Math.min(1, Math.max(0.12, ((options.how ?? 30) - 15) / 32));
  const to = voice(m, options, 0.35 + 0.4 * hard);
  const blow = gain(m.ctx, 1);
  chain(blow, distort(m.ctx, 2.2), gain(m.ctx, 0.7), to);
  weight(m, blow, t, 95, 24, 0.35 + 0.6 * hard, 0.5 + 0.9 * hard);
  hiss(m, blow, t, 'lowpass', 4200, 130, 0.8, 0.16 + 0.3 * hard, 0.5 + 0.7 * hard, 0.001);
  // Stone snaps dry and high, closer together at first.
  const snaps = Math.round(3 + 9 * hard);
  for (let i = 0; i < snaps; i++) {
    const late = 0.012 + (i / snaps) ** 1.7 * (0.16 + 0.55 * hard);
    hiss(m, to, t + late * vary(0.25), 'bandpass', 1500 * vary(0.55), 500, 2.2, 0.035 + 0.03 * hard, (0.95 - (i / snaps) * 0.6) * (0.4 + 0.6 * hard), 0.001);
    if (i % 3 === 0) tone(m, to, 'triangle', t + late, 190 * vary(0.4), 60, 0.07, 0.35 * hard, 0.001);
  }
  // The slabs grind against each other and come to rest.
  hiss(m, to, t + 0.06, 'lowpass', 520, 90, 1.4, 0.5 + 0.9 * hard, 0.55 * hard, 0.05);
  rubble(m, to, t + 0.25, Math.round(5 + 26 * hard), 0.6 + 1.5 * hard, 0.22 + 0.3 * hard);
  if (hard > 0.3) m.dip(t, 0.7, 0.35);
};

/** Everything that hurried runs down, like a record under a thumb. */
const crawl: Sound = (m, t, options) => {
  const to = voice(m, options, 0.45);
  for (const [hz, much] of [[293.7, 0.3], [440, 0.16], [146.8, 0.4]]) tone(m, to, 'sawtooth', t, hz, hz / 5.4, 0.5, much * 0.5, 0.006);
  weight(m, to, t + 0.16, 73.4, 36.7, 0.75, 0.85);
  hiss(m, to, t, 'lowpass', 7000, 140, 1.5, 0.55, 0.7, 0.01);
  m.dip(t, 0.5, 0.5);
};
const resume: Sound = (m, t, options) => {
  const to = voice(m, options, 0.3);
  for (const [hz, much] of [[293.7, 0.2], [146.8, 0.3]]) tone(m, to, 'sawtooth', t, hz / 4, hz, 0.2, much * 0.45, 0.1);
  hiss(m, to, t, 'bandpass', 200, 3600, 1, 0.24, 0.6, 0.2);
  tone(m, to, 'sine', t + 0.2, 146.8, 73.4, 0.14, 0.5);
};
/** Your own heart, which is the only thing that keeps its speed. */
const beat: Sound = (m, t, options) => {
  const to = voice(m, options, 0);
  for (const [late, peak] of [[0, 0.75], [0.17, 0.5]]) tone(m, to, 'sine', t + late, 74, 38, 0.15, peak, 0.006);
};
/** A shot in slow time: you hear the powder burn. */
const drawl: Sound = (m, t, options) => {
  const to = voice(m, { ...options, volume: (options.volume ?? 1) * 1.5 }, 0.5);
  const burst = gain(m.ctx, 1);
  chain(burst, distort(m.ctx, 2), gain(m.ctx, 0.8), to);
  hiss(m, burst, t, 'lowpass', 1500, 90, 1, 0.6, 1.3, 0.02);
  tone(m, burst, 'sine', t, 92, 27, 0.55, 1, 0.01);
  gust(m, to, t + 0.1, 160, 420, 0.5, 1.1, 0.4);
};

const grip: Sound = (m, t, options) => {
  const { ctx } = m;
  const to = voice(m, options, 0.3);
  gust(m, to, t, 200, 800, 0.05, 0.4, 0.9);
  weight(m, to, t, 58, 73.4, 0.3, 0.7);
  // Something heavy starts to hum.
  const o = osc(ctx, 'sawtooth', 73.4, t, 0.7);
  sweep(o.frequency, t, 62, 73.4, 0.2);
  chain(o, filter(ctx, 'lowpass', 340, 4), percussive(ctx, t, 0.5, 0.08, 0.7), to);
};
const palm: Sound = (m, t, options) => {
  const to = voice(m, options, 0.25);
  gust(m, to, t, 180, 520, 0.05, 0.35, 0.8);
  tone(m, to, 'sine', t, 110, 146.8, 0.3, 0.35, 0.03);
};
/** `how` above 1 is somebody you held. */
const push: Sound = (m, t, options) => {
  const how = options.how ?? 1;
  const to = voice(m, options, 0.4);
  const crack = gain(m.ctx, 1);
  chain(crack, distort(m.ctx, 2.2), gain(m.ctx, 0.8), to);
  weight(m, crack, t, 150, 34, 0.34, 1.1 * how);
  hiss(m, crack, t, 'lowpass', 3800, 200, 0.8, 0.16, 0.9, 0.001);
  gust(m, to, t, 300, 2400, 0.06, 0.55, 1);
  m.dip(t, 0.45, 0.16);
};
const recoil: Sound = (m, t, options) => {
  push(m, t, { ...options, how: 0.8 });
  rubble(m, voice(m, options, 0.3), t + 0.08, 7, 0.5, 0.35);
};
const kick: Sound = (m, t, options) => {
  const to = voice(m, options, 0.25);
  const crack = gain(m.ctx, 1);
  chain(crack, distort(m.ctx, 3), gain(m.ctx, 0.8), to);
  weight(m, crack, t, 170, 42, 0.2, 1.2);
  hiss(m, crack, t, 'bandpass', 2200, 600, 0.8, 0.07, 1.3, 0.001);
  gust(m, to, t + 0.02, 300, 1500, 0.06, 0.4, 0.6);
  m.dip(t, 0.6, 0.14);
};
/** A body ends against something. */
const thud: Sound = (m, t, options) => {
  const hard = Math.min(1.2, options.how ?? 0.6);
  const to = voice(m, options, 0.25);
  weight(m, to, t, 125 * vary(0.1), 40, 0.17, 0.5 + 0.6 * hard);
  hiss(m, to, t, 'lowpass', 1700, 240, 0.8, 0.14, 0.4 + 0.5 * hard, 0.002);
  if (hard > 0.5) rubble(m, to, t + 0.05, 6, 0.5, 0.35 * hard);
};
const burst: Sound = (m, t, options) => {
  const to = voice(m, options, 0.5);
  push(m, t, { ...options, how: 1.2 });
  for (const [hz, late] of [[311, 0], [467, 0.01], [733, 0], [1109, 0.02]]) tone(m, to, 'square', t + late, hz, hz * 0.97, 0.28, 0.12, 0.001);
  hiss(m, to, t, 'bandpass', 1600, 500, 0.7, 0.25, 1, 0.001);
  rubble(m, to, t + 0.1, 9, 0.7, 0.4);
};

/** A bullet stops in the air, like a fist in a mattress. No note and no ring: Alex wanted it dull. */
const stopped: Sound = (m, t, options) => {
  const to = voice(m, options, 0.12);
  const p = vary(0.1);
  weight(m, to, t, 112 * p, 43 * p, 0.17, 0.78);
  hiss(m, to, t, 'lowpass', 1100, 170, 0.7, 0.08, 0.9, 0.0015);
  const thick = filter(m.ctx, 'lowpass', 620, 0.6);
  thick.connect(to);
  sample(m.ctx, thick, t, 'hands', 'things', 'flesh', { rate: 0.62, peak: 1.3, loose: 0.08 });
  // The air it was stopped by gives a little.
  gust(m, to, t + 0.02, 120, 260, 0.05, 0.26, 0.45);
};
const spill: Sound = (m, t, options) => {
  const to = voice(m, options, 0.25);
  [0.28, 0.42, 0.5, 0.55].forEach((late, k) => tone(m, to, 'sine', t + late * vary(0.08), 3400 * vary(0.15), 3300, 0.06, 0.3 / (k + 1), 0.001));
};
/** `how` is how many go home. */
const giveBack: Sound = (m, t, options) => {
  push(m, t, { ...options, how: 1 });
  const to = voice(m, options, 0.4);
  for (let i = 0; i < Math.min(6, options.how ?? 1); i++) hiss(m, to, t + 0.03 + i * 0.035, 'bandpass', 3600 * vary(0.1), 900, 4, 0.18, 0.7, 0.003);
};
const snatch: Sound = (m, t, options) => {
  const to = voice(m, options, 0.2);
  gust(m, to, t, 500, 2600, 0.04, 0.24, 0.8);
  hiss(m, to, t, 'bandpass', 2600, 1900, 3, 0.03, 1, 0.001);
  tone(m, to, 'sine', t + 0.2, 200, 90, 0.08, 0.6, 0.001);
  hiss(m, to, t + 0.2, 'bandpass', 1900, 1300, 2.5, 0.05, 1, 0.001);
};
/** A bullet goes by your ear, and you're wide awake. */
const close: Sound = (m, t, options) => {
  const to = voice(m, options, 0.3);
  hiss(m, to, t, 'bandpass', 4200, 700, 5, 0.22, 1.1, 0.03);
  for (const [hz, late] of [[587.3, 0.05], [880, 0.11]]) tone(m, to, 'sine', t + late, hz, hz, 0.35, 0.16, 0.01);
};
const spent: Sound = (m, t, options) => {
  const to = voice(m, options, 0.1);
  for (const late of [0, 0.09]) tone(m, to, 'sine', t + late, 98, 87, 0.08, 0.5, 0.004);
  hiss(m, to, t, 'bandpass', 700, 400, 1.5, 0.12, 0.3, 0.01);
};

export const LUCID = { leap, wall, kickoff, plunge, slam, crater, crawl, resume, beat, drawl, grip, palm, push, recoil, kick, thud, burst, stopped, spill, return: giveBack, snatch, close, spent } as const;
