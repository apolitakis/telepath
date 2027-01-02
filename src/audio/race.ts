import { voice } from './mixer.ts';
import { hiss, tone, type Sound } from './sfx.ts';

/** Time trials. The gates climb through the scale of the music, so a whole course is one long run upward. */

const SCALE = [293.66, 349.23, 392, 440, 523.25, 587.33, 698.46, 783.99, 880, 1046.5, 1174.66];

/** Glass with some air in it. */
const bell = (m: Parameters<Sound>[0], out: AudioNode, t: number, hz: number, much: number, long: number): void => {
  tone(m, out, 'sine', t, hz, hz, long, much, 0.002);
  tone(m, out, 'triangle', t, hz * 2, hz * 2, long * 0.5, much * 0.3, 0.002);
  tone(m, out, 'sine', t, hz * 3.01, hz * 3, long * 0.22, much * 0.2, 0.001);
};

/** 3, 2, 1. */
const count: Sound = (m, t, options) => {
  const to = voice(m, options, 0.35);
  bell(m, to, t, 293.66, 0.55, 0.3);
  tone(m, to, 'sine', t, 147, 120, 0.14, 0.5);
  hiss(m, to, t, 'bandpass', 2400, 1500, 2, 0.04, 0.4);
};
const off: Sound = (m, t, options) => {
  const to = voice(m, options, 0.5);
  for (const hz of [587.33, 880]) bell(m, to, t, hz, 0.42, 0.7);
  tone(m, to, 'sine', t, 110, 55, 0.35, 0.8);
  hiss(m, to, t, 'bandpass', 500, 4200, 0.9, 0.5, 0.6, 0.05);
};
/** `how` is how much of the course is done. */
const gate: Sound = (m, t, options) => {
  const to = voice(m, options, 0.45);
  const at = Math.min(SCALE.length - 2, Math.floor((options.how ?? 0) * (SCALE.length - 1)));
  bell(m, to, t, SCALE[at], 0.42, 0.45);
  bell(m, to, t + 0.07, SCALE[at + 1], 0.36, 0.6);
  // You go through it, so it also goes by.
  hiss(m, to, t, 'bandpass', 900, 3800, 1.2, 0.28, 0.55, 0.03);
};
/** `how` is the medal, 3 for gold and 4 for platinum. */
const finish: Sound = (m, t, options) => {
  const to = voice(m, options, 1.1);
  const notes = [[587.33, 698.46], [587.33, 698.46, 880], [587.33, 880, 1174.66, 1396.9], [587.33, 880, 1174.66, 1396.9, 1760, 2349.3]][Math.max(0, Math.min(3, (options.how ?? 1) - 1))];
  notes.forEach((hz, i) => bell(m, to, t + i * 0.11, hz, 0.44, i === notes.length - 1 ? 1.5 : 0.5));
  for (const hz of [146.83, 220, 293.66]) tone(m, to, 'triangle', t + 0.05, hz, hz, 1.4, 0.2, 0.05);
  hiss(m, to, t, 'bandpass', 700, 5200, 0.8, 0.9, 0.5, 0.15);
};
const late: Sound = (m, t, options) => {
  const to = voice(m, options, 0.7);
  for (const [hz, wait] of [[293.66, 0], [261.63, 0.16], [220, 0.32]]) tone(m, to, 'triangle', t + wait, hz, hz * 0.985, 0.45, 0.42, 0.006);
  tone(m, to, 'sine', t + 0.32, 98, 60, 0.6, 0.6);
};
/** The last ten seconds, one each. */
const hurry: Sound = (m, t, options) => {
  const to = voice(m, options, 0.1);
  tone(m, to, 'square', t, 880, 870, 0.05, 0.12, 0.001);
  hiss(m, to, t, 'bandpass', 3400, 2600, 4, 0.03, 0.5, 0.001);
};

export const RACE = { count, off, gate, finish, late, hurry } as const;
