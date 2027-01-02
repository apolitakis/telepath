import { voice } from './mixer.ts';
import { LUCID } from './lucid.ts';
import { hiss, tone, type Sound } from './sfx.ts';
import { chain, distort, gain } from './synth.ts';
import { VIVID } from './vivid.ts';

/**
 * Mako. Every move has a call of its own before it comes, so that you can tell them apart with your back turned: one
 * note that climbs for the fist, three that gather for the burst, a trill for the stream, and one that falls for the slam.
 */
const winds: Sound = (m, t, options) => {
  const to = voice(m, { ...options, volume: (options.volume ?? 1) * 1.5 }, 0.45);
  // `how` is how many ticks it takes.
  const long = (options.how ?? 34) / 60;
  const note = (late: number, from: number, end: number, seconds: number, peak: number): void => {
    tone(m, to, 'sawtooth', t + late, from, end, seconds, peak * 0.35, 0.02);
    tone(m, to, 'sine', t + late, from * 2, end * 2, seconds, peak, 0.02);
  };
  if (options.of === 'burst') [0, 0.3, 0.55].forEach((k, i) => note(k * long, 220 * 1.5 ** i, 220 * 1.5 ** i, long * (1 - k), 0.3));
  else if (options.of === 'pour') for (let i = 0; i < 6; i++) note((i / 6) * long, i % 2 ? 587 : 440, i % 2 ? 587 : 440, long / 5, 0.14 + i * 0.05);
  else if (options.of === 'slam') note(0, 1174, 392, long, 0.5);
  else note(0, 294, 1174, long, 0.5);
  hiss(m, to, t, 'bandpass', 600, 5200, 1.3, long, 0.5, long * 0.92);
};
const strikes: Sound = (m, t, options) => {
  if (options.of === 'burst') return VIVID.bloom(m, t, { ...options, feeling: 'grief' });
  if (options.of === 'slam') return LUCID.plunge(m, t, options);
  const to = voice(m, { ...options, volume: (options.volume ?? 1) * 1.3 }, 0.4);
  if (options.of === 'pour') {
    // As long as it runs, which is 84 ticks.
    for (const [hz, much] of [[146.8, 0.3], [220, 0.2], [293.7, 0.14]]) tone(m, to, 'sawtooth', t, hz, hz * 1.02, 1.4, much * 0.5, 0.08);
    hiss(m, to, t, 'bandpass', 2400, 1500, 0.9, 1.4, 0.8, 0.06);
    return;
  }
  hiss(m, to, t, 'bandpass', 900, 4200, 1, 0.5, 1, 0.05);
  tone(m, to, 'sine', t, 110, 44, 0.4, 0.9, 0.004);
};
const parry: Sound = (m, t, options) => {
  const to = voice(m, options, 0.35);
  for (const hz of [1318, 1976, 2793]) tone(m, to, 'sine', t, hz, hz * 0.985, 0.28, 0.13, 0.001);
  hiss(m, to, t, 'bandpass', 3000, 900, 1.2, 0.09, 0.8, 0.001);
};
/** Glass, and the note that was climbing falls down the stairs. */
const broken: Sound = (m, t, options) => {
  const to = voice(m, { ...options, volume: (options.volume ?? 1) * 1.4 }, 0.5);
  const crack = gain(m.ctx, 1);
  chain(crack, distort(m.ctx, 2.2), gain(m.ctx, 0.8), to);
  tone(m, crack, 'sine', t, 150, 40, 0.3, 1.1, 0.002);
  for (let i = 0; i < 9; i++) tone(m, to, 'sine', t + 0.01 + i * 0.035, 2637 * 0.84 ** i, 2500 * 0.84 ** i, 0.16, 0.16, 0.001);
  hiss(m, to, t, 'highpass', 4200, 2200, 0.8, 0.4, 0.5, 0.001);
};
const clash: Sound = (m, t, options) => {
  LUCID.slam(m, t, { ...options, how: 24 });
  broken(m, t, options);
};
const halted: Sound = (m, t, options) => LUCID.stopped(m, t, options);
const returns: Sound = (m, t, options) => LUCID.push(m, t, options);
const rises: Sound = (m, t, options) => LUCID.leap(m, t, { ...options, volume: (options.volume ?? 1) * 0.8 });
const quakes: Sound = (m, t, options) => LUCID.slam(m, t, { ...options, how: 26 });
/** All of it runs out, down to a breath. */
const spentout: Sound = (m, t, options) => {
  const to = voice(m, { ...options, volume: (options.volume ?? 1) * 1.4 }, 0.5);
  for (const [hz, much] of [[587, 0.3], [440, 0.25], [294, 0.3]]) tone(m, to, 'sawtooth', t, hz, hz / 6, 0.9, much * 0.4, 0.01);
  for (const late of [0.9, 2, 3.1]) hiss(m, to, t + late, 'bandpass', 900, 1500, 1.4, 0.42, 0.28, 0.2);
};
/** The next world over: a tape that is stopped with a thumb, and another that starts. */
const slip: Sound = (m, t, options) => {
  const to = voice(m, { ...options, volume: 1.2 }, 0.7);
  for (const hz of [73.4, 110, 146.8, 220]) {
    tone(m, to, 'sawtooth', t, hz * 2, hz / 3, 0.5, 0.16, 0.01);
    tone(m, to, 'sawtooth', t + 0.5, hz / 3, hz, 1.1, 0.14, 0.7);
  }
  hiss(m, to, t, 'bandpass', 5000, 300, 1, 0.5, 0.6, 0.01);
  tone(m, to, 'sine', t + 0.5, 60, 31, 0.9, 1, 0.01);
};
const caught: Sound = (m, t, options) => slip(m, t, { ...options, volume: 0.7 });

export const RIVAL = { winds, strikes, parry, broken, clash, halted, returns, rises, quakes, spentout, slip, caught } as const;
