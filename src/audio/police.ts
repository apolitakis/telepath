import { voice, type Mixer, type PlayOptions } from './mixer.ts';
import { hiss, tone, type Sound } from './sfx.ts';
import { chain, distort, filter, gain, mouth, osc, sustained, vary, VOWELS, type Vowel } from './synth.ts';

/** Calls to the police, and what answers them. Engines and sirens are in engines.ts. */

/** Loud things carry: the same as `voice`, but half as loud only at `reach` meters. Near you nothing gets louder than it is. */
function carried(m: Mixer, options: PlayOptions, reach: number, volume: number, wet: number): GainNode {
  const { from } = options;
  const far = from ? Math.hypot(from.x, from.y, from.z) : 0;
  return voice(m, { ...options, volume: (volume * (1 + (far / 5) ** 1.4)) / (1 + (far / reach) ** 1.4) }, wet);
}

/** The click and the breath of a radio that somebody opens. */
function squelch(m: Mixer, to: AudioNode, t: number, seconds: number, peak: number): void {
  hiss(m, to, t, 'bandpass', 2600, 2300, 1.4, seconds, peak, 0.002);
  tone(m, to, 'square', t, 1900, 1900, 0.012, peak * 0.4, 0.001);
}

/** Words through a small speaker. You hear that somebody talks, and never what. */
function chatter(m: Mixer, out: AudioNode, t: number, words: number, hz: number, peak: number): number {
  const { ctx } = m;
  const box = gain(ctx, 1);
  chain(box, distort(ctx, 7), filter(ctx, 'highpass', 520), filter(ctx, 'lowpass', 2700), gain(ctx, peak), out);
  const names = Object.keys(VOWELS) as Vowel[];
  let at = t;
  for (let i = 0; i < words; i++) {
    const long = 0.075 + Math.abs(vary(1) - 1) * 0.07;
    const loud = sustained(ctx, at, 0.9, 0.012, long * 0.5, long * 0.5);
    const source = osc(ctx, 'sawtooth', hz * vary(0.16) * (1 - (i / words) * 0.12), at, long + 0.1);
    mouth(ctx, source, names[Math.floor(Math.abs(vary(1) - 1) * names.length * 0.999)], loud, 5);
    loud.connect(box);
    at += long + (i % 3 === 2 ? 0.09 : 0.018);
  }
  return at;
}

/** Somebody dials. Two notes that ask, so you look up. */
const report: Sound = (m, t, options) => {
  const to = carried(m, options, 13, 0.9, 0.35);
  squelch(m, to, t, 0.07, 0.35);
  for (const [late, hz] of [[0.08, 1180], [0.2, 1570], [0.44, 1180], [0.56, 1570]]) {
    tone(m, to, 'triangle', t + late, hz, hz, 0.1, 0.34, 0.004);
    tone(m, to, 'sine', t + late, hz * 2, hz * 2, 0.06, 0.1, 0.004);
  }
};
/** The line goes dead. */
const cutoff: Sound = (m, t, options) => {
  const to = carried(m, options, 13, 1.1, 0.3);
  squelch(m, to, t, 0.16, 0.5);
  tone(m, to, 'triangle', t + 0.02, 1180, 240, 0.24, 0.4, 0.002);
};
/** It went through: the city itself answers, from above. */
const reported: Sound = (m, t) => {
  const to = voice(m, { volume: 0.5 }, 0.45);
  squelch(m, to, t, 0.06, 0.3);
  const end = chatter(m, to, t + 0.1, 9, 128, 0.3);
  squelch(m, to, end + 0.03, 0.09, 0.3);
};
const nothing: Sound = (m, t) => {
  const to = voice(m, { volume: 0.5 }, 0.4);
  squelch(m, to, t, 0.05, 0.25);
  squelch(m, to, chatter(m, to, t + 0.08, 4, 118, 0.26) + 0.02, 0.07, 0.25);
  tone(m, to, 'sine', t + 0.5, 620, 465, 0.3, 0.18, 0.01);
};
const silence: Sound = (m, t) => {
  const to = voice(m, { volume: 0.55 }, 0.5);
  squelch(m, to, t, 0.7, 0.28);
  chatter(m, to, t + 0.75, 5, 140, 0.32);
};
/** The police think more of you. A horn over the roofs, and deeper with every step. */
const wanted: Sound = (m, t, options) => {
  const { ctx } = m;
  const how = options.how ?? 1;
  const to = voice(m, { volume: 0.18 + how * 0.035 }, 1.1);
  const horn = gain(ctx, 1);
  chain(horn, filter(ctx, 'lowpass', 500 + how * 190, 1.1), to);
  const root = [196, 174.6, 155.6, 130.8, 98][how - 1] ?? 196;
  for (const [late, long] of how >= 4 ? [[0, 0.5], [0.62, 1.5]] : [[0, 0.9]]) {
    const loud = sustained(ctx, t + late, 0.5, 0.05, long, 0.7);
    loud.connect(horn);
    for (const by of how >= 3 ? [1, 1.006, 1.06, 0.5] : [1, 1.005, 1.5]) osc(ctx, 'sawtooth', root * by, t + late, long + 0.9).connect(loud);
  }
  m.dip(t, 0.3, 0.5);
};
const cooler: Sound = (m, t) => {
  const to = voice(m, { volume: 0.4 }, 0.7);
  tone(m, to, 'sine', t, 392, 392, 0.5, 0.3, 0.02);
  tone(m, to, 'sine', t + 0.16, 294, 294, 0.9, 0.3, 0.02);
};
/** Tons come down on a cushion of air, and the street feels it. */
const touchdown: Sound = (m, t, options) => {
  const heavy = (options.how ?? 1) > 1;
  const to = carried(m, options, heavy ? 34 : 18, heavy ? 0.8 : 0.6, 0.6);
  tone(m, to, 'sine', t, heavy ? 74 : 110, heavy ? 27 : 46, heavy ? 1.1 : 0.4, 1.1, 0.004);
  hiss(m, to, t, 'lowpass', heavy ? 900 : 1500, 130, 0.7, heavy ? 1.3 : 0.6, 0.9, 0.01);
  for (const [hz, late] of [[310, 0.03], [437, 0.05], [702, 0.11]]) tone(m, to, 'triangle', t + late, hz, hz * 0.96, heavy ? 0.5 : 0.2, 0.18, 0.001);
  if (heavy) m.dip(t, 0.5, 0.4);
};
/** A door slides, boots on a step. */
const deploy: Sound = (m, t, options) => {
  const to = carried(m, options, 14, 0.6, 0.35);
  hiss(m, to, t, 'bandpass', 700, 1900, 1.6, 0.3, 0.5, 0.05);
  tone(m, to, 'triangle', t + 0.3, 190, 90, 0.1, 0.7, 0.001);
  hiss(m, to, t + 0.3, 'bandpass', 2400, 1400, 2, 0.06, 0.6, 0.001);
};
/** Air tears first, then the hull rings, then every wall sends it back. */
const cannon: Sound = (m, t, options) => {
  const { ctx } = m;
  const to = carried(m, options, 38, 0.65, 0.9);
  const burst = gain(ctx, 1);
  chain(burst, distort(ctx, 5), filter(ctx, 'highpass', 26), gain(ctx, 0.85), to);
  hiss(m, burst, t, 'lowpass', 12_000, 260, 0.7, 0.28, 1.8, 0.0006);
  tone(m, burst, 'sine', t, 128, 24, 0.75, 1.8, 0.001);
  for (const hz of [143, 211, 337]) tone(m, to, 'sine', t + 0.02, hz, hz * 0.985, 0.9, 0.2, 0.002);
  for (const [late, much, hz] of [[0.16, 0.5, 900], [0.34, 0.4, 600], [0.62, 0.3, 380], [1.02, 0.18, 260]]) hiss(m, to, t + late * vary(0.1), 'bandpass', hz, hz * 0.4, 0.6, 0.6, much, 0.03);
  m.dip(t, 0.75, 0.35);
};
const blast: Sound = (m, t, options) => {
  const { ctx } = m;
  const to = carried(m, options, 38, 0.55, 1);
  const burst = gain(ctx, 1);
  chain(burst, distort(ctx, 6), filter(ctx, 'highpass', 24), gain(ctx, 0.85), to);
  hiss(m, burst, t, 'lowpass', 7000, 90, 0.7, 1.1, 2, 0.001);
  tone(m, burst, 'sine', t, 92, 20, 1.3, 1.9, 0.002);
  hiss(m, to, t + 0.08, 'lowpass', 420, 60, 0.6, 2.4, 0.9, 0.12);
  // What it threw up comes down again.
  for (let i = 0; i < 14; i++) hiss(m, to, t + 0.45 + i * 0.09 * vary(0.5), 'bandpass', 1900 * vary(0.5), 1100, 3, 0.045, 0.3 * (1 - i / 18), 0.001);
  m.dip(t, 0.8, 0.6);
};
/** A bullet on a hull that doesn't care. */
const clang: Sound = (m, t, options) => {
  const to = carried(m, options, 16, 0.9, 0.4);
  const hz = 620 * vary(0.2);
  for (const [by, much, long] of [[1, 1, 0.5], [1.71, 0.7, 0.35], [2.63, 0.5, 0.22], [4.1, 0.35, 0.1]]) tone(m, to, 'sine', t, hz * by, hz * by * 0.99, long, 0.36 * much, 0.0008);
  hiss(m, to, t, 'highpass', 5200, 3000, 0.7, 0.03, 0.8, 0.0006);
};
const wreck: Sound = (m, t, options) => {
  blast(m, t, options);
  const to = carried(m, options, 30, 0.5, 0.8);
  for (let i = 0; i < 7; i++) {
    const at = t + 0.2 + i * 0.17 * vary(0.3);
    const hz = 240 * vary(0.5);
    for (const by of [1, 1.47, 2.09, 2.76]) tone(m, to, 'sine', at, hz * by, hz * by * 0.97, 0.6, 0.16, 0.001);
  }
};

export const POLICE = {
  report, cutoff, reported, nothing, hungup: cutoff, silence, wanted, cooler, touchdown, deploy, cannon, blast, clang, wreck,
} satisfies Record<string, Sound>;
