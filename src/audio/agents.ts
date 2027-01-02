import { voice } from './mixer.ts';
import { LUCID } from './lucid.ts';
import { RIVAL } from './rival.ts';
import { hiss, tone, type Sound } from './sfx.ts';

/**
 * Agents. You have a chord, and they have one note: the 400 hertz that a Japanese telephone hums when you pick it up.
 * A caller who goes stiff hums it, and whatever an agent is about to do is that note, bent. Nobody else in the city sounds like it.
 */
const LINE = 400;

/** The line opens around the caller, and the hum climbs for as long as it takes, which is 54 ticks. */
const taken: Sound = (m, t, options) => {
  const to = voice(m, { ...options, volume: (options.volume ?? 1) * 1.7 }, 0.35);
  hiss(m, to, t, 'bandpass', 2400, 2600, 4, 0.04, 1, 0.001);
  // A ring is the same note, sixteen times a second.
  for (let i = 0; i < 14; i++) tone(m, to, 'sine', t + 0.05 + i * 0.061, LINE, LINE, 0.055, 0.16 + i * 0.022, 0.004);
  tone(m, to, 'sawtooth', t, LINE / 4, LINE / 2, 0.92, 0.16, 0.5);
  hiss(m, to, t, 'bandpass', 500, 6200, 1.2, 0.92, 0.6, 0.85);
};
/** Somebody picks up. All of it stops at once, and there is a body where there was none. */
const arrives: Sound = (m, t, options) => {
  // On foot they only walk in.
  if ((options.how ?? 1) < 1) return;
  LUCID.slam(m, t, { ...options, how: 11 });
  const to = voice(m, { ...options, volume: (options.volume ?? 1) * 1.6 }, 0.6);
  hiss(m, to, t, 'bandpass', 3200, 1400, 3, 0.05, 1.2, 0.001);
  tone(m, to, 'sine', t + 0.02, LINE, LINE, 1.1, 0.3, 0.002);
  tone(m, to, 'sine', t + 0.02, LINE / 8, LINE / 10, 0.9, 0.8, 0.004);
};
/** Cut off: three short ones. */
const untaken: Sound = (m, t, options) => {
  const to = voice(m, { ...options, volume: (options.volume ?? 1) * 1.3 }, 0.2);
  for (let i = 0; i < 3; i++) tone(m, to, 'square', t + i * 0.24, LINE, LINE, 0.13, 0.32, 0.004);
};
/** Cloth, three times in the same place. */
const sway: Sound = (m, t, options) => {
  const to = voice(m, { ...options, volume: (options.volume ?? 1) * 1.5 }, 0.2);
  for (let i = 0; i < 4; i++) hiss(m, to, t + i * 0.042, 'bandpass', 1900 - i * 260, 700, 1.6, 0.075, 0.9 - i * 0.16, 0.012);
  // Higher while there is breath, and it sinks with every one.
  const hz = LINE * (1 + (options.how ?? 1));
  tone(m, to, 'sine', t, hz, hz * 0.98, 0.16, 0.14, 0.01);
};
const vault: Sound = (m, t, options) => {
  const to = voice(m, { ...options, volume: (options.volume ?? 1) * 1.3 }, 0.3);
  tone(m, to, 'sine', t, 96, 40, 0.22, 0.9, 0.003);
  hiss(m, to, t, 'bandpass', 300, 1700, 0.9, 0.5, 0.7, 0.12);
};
const lands: Sound = (m, t, options) => LUCID.slam(m, t, { ...options, how: 5 + 9 * (options.how ?? 0.5), volume: (options.volume ?? 1) * 0.8 });
/** One note up for the fist, one that leaps an octave for the hand that wants you out of the air, and a slide that is pulled back for the gun. */
const squares: Sound = (m, t, options) => {
  const to = voice(m, { ...options, volume: (options.volume ?? 1) * 1.4 }, 0.35);
  const long = (options.how ?? 27) / 60;
  const note = (late: number, from: number, end: number, seconds: number, peak: number): void => {
    tone(m, to, 'sine', t + late, from, end, seconds, peak, 0.02);
    tone(m, to, 'triangle', t + late, from / 2, end / 2, seconds, peak * 0.6, 0.02);
  };
  if (options.of === 'shots') {
    hiss(m, to, t + 0.1, 'bandpass', 2600, 1800, 5, 0.03, 1.1, 0.001);
    hiss(m, to, t + 0.2, 'bandpass', 3400, 2900, 6, 0.03, 1.3, 0.001);
    return note(0.24, LINE, LINE, long - 0.24, 0.12);
  }
  if (options.of === 'grab') {
    note(0, LINE, LINE, long * 0.5, 0.26);
    return note(long * 0.5, LINE * 2, LINE * 2, long * 0.5, 0.3);
  }
  note(0, LINE, LINE * 1.5, long, 0.34);
};
const lunges: Sound = (m, t, options) => {
  if (options.of === 'shots') return;
  const to = voice(m, { ...options, volume: (options.volume ?? 1) * 1.4 }, 0.3);
  hiss(m, to, t, 'bandpass', 500, 3400, 0.9, 0.42, 1.1, 0.04);
  tone(m, to, 'sine', t, 130, 46, 0.3, 0.9, 0.003);
};
const grabs: Sound = (m, t, options) => {
  LUCID.thud(m, t, options);
  const to = voice(m, { ...options, volume: (options.volume ?? 1) * 1.4 }, 0.3);
  tone(m, to, 'sine', t, 170, 34, 0.4, 1, 0.002);
  tone(m, to, 'sine', t, LINE, LINE / 4, 0.7, 0.3, 0.004);
};
const collide: Sound = (m, t, options) => RIVAL.clash(m, t, options);
/** The note lets go, and it turns out to have been a whole chord all along. */
const freed: Sound = (m, t, options) => {
  const to = voice(m, { ...options, volume: (options.volume ?? 1) * 1.8 }, 0.9);
  tone(m, to, 'sine', t, LINE, 440, 0.5, 0.35, 0.01);
  [220, 293.7, 440, 554.4, 659.3, 880, 1108.7, 1318.5].forEach((hz, i) => {
    tone(m, to, 'sine', t + 0.28 + i * 0.07, hz, hz, 2.6 - i * 0.16, 0.24, 0.015);
    tone(m, to, 'triangle', t + 0.28 + i * 0.07, hz * 2.003, hz * 2, 1.2, 0.05, 0.01);
  });
  hiss(m, to, t + 0.25, 'highpass', 5200, 9000, 0.7, 2, 0.28, 0.3);
};

export const AGENTS = { taken, arrives, untaken, sway, vault, lands, squares, lunges, grabs, collide, freed } as const;
