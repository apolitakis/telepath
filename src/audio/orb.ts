import { gust } from './gale.ts';
import { voice, type Mixer } from './mixer.ts';
import { hiss, tone, type Sound } from './sfx.ts';
import { chain, distort, filter, gain, noise, osc, percussive, vary } from './synth.ts';

/**
 * Black Hole: everything it does is a sound that goes the wrong way. It swells before it is there, its pitch falls
 * without an end, and right before the blow it takes all other sounds along. It shares its low D with Lucid and Vivid.
 */

/** Something backward: quiet, and then louder and louder until it stops dead. */
function inward(m: Mixer, to: AudioNode, t: number, seconds: number, from: number, until: number, peak: number): void {
  const { ctx } = m;
  const f = filter(ctx, 'bandpass', from, 1.3);
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(until, t + seconds);
  const g = gain(ctx, 0.0001);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + seconds * 0.96);
  g.gain.linearRampToValueAtTime(0, t + seconds);
  chain(noise(ctx, t, seconds + 0.02), f, g, to);
}

/** It gathers: a breath in, and a low tone that leans on everything. */
const conjure: Sound = (m, t, options) => {
  const to = voice(m, options, 0.4);
  inward(m, to, t, 0.42, 500, 3600, 0.5);
  tone(m, to, 'sine', t, 36.7, 73.4, 0.5, 0.7, 0.12);
  for (let i = 0; i < 9; i++) hiss(m, to, t + 0.05 + i * 0.045 * vary(0.3), 'bandpass', 4200 * vary(0.4), 7000, 3, 0.03, 0.16, 0.004);
};
/** Out of the hand: a heavy string let go. */
const orb: Sound = (m, t, options) => {
  const { ctx } = m;
  const to = voice(m, options, 0.5);
  const body = gain(ctx, 1);
  chain(body, distort(ctx, 2), gain(ctx, 0.75), to);
  tone(m, body, 'sine', t, 210, 41, 0.42, 1.1, 0.003);
  tone(m, body, 'triangle', t, 98, 49, 0.5, 0.45, 0.004);
  hiss(m, to, t, 'bandpass', 900, 240, 0.9, 0.5, 0.9, 0.012);
  // Its voice goes off with it.
  const o = osc(ctx, 'sawtooth', 146.8, t, 0.9);
  o.frequency.setValueAtTime(146.8, t);
  o.frequency.exponentialRampToValueAtTime(55, t + 0.85);
  chain(o, filter(ctx, 'lowpass', 700, 3), percussive(ctx, t, 0.34, 0.02, 0.85), to);
  m.dip(t, 0.3, 0.15);
};
const gulp: Sound = (m, t, options) => {
  const to = voice(m, options, 0.3);
  inward(m, to, t, 0.09, 1800, 500, 0.6);
  tone(m, to, 'sine', t + 0.08, 320 * vary(0.15), 70, 0.13, 0.55, 0.003);
};
/** It closes, and the street goes quiet. */
const fold: Sound = (m, t, options) => {
  const to = voice(m, options, 0.4);
  inward(m, to, t, 0.43, 300, 4200, 1.1);
  tone(m, to, 'sine', t, 62, 220, 0.43, 0.7, 0.3);
  m.dip(t, 0.72, 0.42);
};
/** And lets go: first a crack, then the floor, then what comes down again. */
const nova: Sound = (m, t, options) => {
  const { ctx } = m;
  const to = voice(m, options, 0.8);
  const crack = gain(ctx, 1);
  chain(crack, distort(ctx, 3), gain(ctx, 0.85), to);
  tone(m, crack, 'sine', t, 190, 26, 0.75, 1.5, 0.002);
  hiss(m, crack, t, 'lowpass', 7600, 180, 0.8, 0.5, 1.4, 0.001);
  hiss(m, to, t + 0.03, 'bandpass', 1600, 260, 0.7, 1.5, 0.7, 0.02);
  tone(m, to, 'sine', t + 0.02, 36.7, 29, 1.7, 0.9, 0.02);
  // Two notes of the chord that Vivid sings, bent down.
  for (const hz of [146.8, 220]) tone(m, to, 'sawtooth', t + 0.02, hz * 1.02, hz * 0.5, 1.2, 0.09, 0.01);
  for (let i = 0; i < 20; i++) hiss(m, to, t + 0.12 + (vary(1) / 2) ** 1.6 * 1.2, 'bandpass', 4600 * vary(0.5), 2600, 2.5, 0.05, 0.3, 0.004);
  m.dip(t, 0.6, 0.35);
};
/** The sky opens: the same breath, far up, and a horn nobody blows. */
const summon: Sound = (m, t, options) => {
  const { ctx } = m;
  const to = voice(m, options, 1);
  inward(m, to, t, 0.5, 240, 1800, 0.8);
  const all = gain(ctx, 1);
  for (const [hz, off] of [[36.7, 0], [73.4, 5], [73.4, -6], [110, 3]] as const) {
    const o = osc(ctx, 'sawtooth', hz, t, 2);
    o.detune.setValueAtTime(off + 160, t);
    o.detune.linearRampToValueAtTime(off, t + 0.5);
    chain(o, gain(ctx, 0.26), all);
  }
  const f = filter(ctx, 'lowpass', 160, 2);
  f.frequency.setValueAtTime(160, t);
  f.frequency.exponentialRampToValueAtTime(900, t + 0.5);
  f.frequency.exponentialRampToValueAtTime(140, t + 1.9);
  chain(all, f, percussive(ctx, t, 0.95, 0.35, 1.9), to);
};
const seal: Sound = (m, t, options) => {
  const to = voice(m, options, 0.8);
  hiss(m, to, t, 'bandpass', 1500, 160, 1, 0.7, 0.6, 0.01);
  tone(m, to, 'sine', t, 110, 30, 0.7, 0.7, 0.004);
};
/** One comes through: a tear, and then it falls. */
const meteor: Sound = (m, t, options) => {
  const to = voice(m, options, 0.7);
  hiss(m, to, t, 'bandpass', 2600 * vary(0.2), 380, 1.1, 0.75, 0.8, 0.03);
  tone(m, to, 'sawtooth', t, 420 * vary(0.12), 90, 0.7, 0.1, 0.05);
};
const meteorite: Sound = (m, t, options) => {
  const { ctx } = m;
  const to = voice(m, options, 0.6);
  const crack = gain(ctx, 1);
  chain(crack, distort(ctx, 2.6), gain(ctx, 0.8), to);
  tone(m, crack, 'sine', t, 150 * vary(0.1), 30, 0.45, 1.3, 0.002);
  hiss(m, crack, t, 'lowpass', 5200 * vary(0.15), 200, 0.8, 0.34, 1.2, 0.001);
  // Stones that were a street.
  for (let i = 0; i < 9; i++) hiss(m, to, t + 0.1 + (vary(1) / 2) ** 1.4 * 0.7, 'bandpass', 1700 * vary(0.5), 900, 4, 0.05, 0.42, 0.002);
};

export const ORB = { conjure, orb, gulp, fold, nova, summon, seal, meteor, meteorite } as const;

/** The pull, for as long as one is open: air that runs in, and a tone that falls and never arrives. */
export class Pulling {
  private readonly mixer: Mixer;
  private parts: { level: GainNode; air: BiquadFilterNode; falls: { o: OscillatorNode; g: GainNode }[] } | null = null;
  private waited = Infinity;
  private fallen = 0;

  constructor(mixer: Mixer) {
    this.mixer = mixer;
  }

  /** `much` from 0 to 1, and how full it is. */
  update(much: number, full: number, dt: number): void {
    this.waited += dt;
    if (this.waited < 0.04 || (much === 0 && !this.parts)) return;
    const { level, air, falls } = (this.parts ??= this.start()), now = this.mixer.ctx.currentTime;
    this.fallen = (this.fallen + this.waited * 0.24) % 1;
    this.waited = 0;
    level.gain.setTargetAtTime(0.34 * much, now, much > 0 ? 0.07 : 0.05);
    air.frequency.setTargetAtTime(260 + 1500 * full, now, 0.1);
    // Four of them an octave apart. Each fades out at the bottom while one fades in on top, so it falls forever.
    falls.forEach(({ o, g }, i) => {
      const k = (this.fallen + i / falls.length) % 1;
      if (k < 0.02) o.frequency.setValueAtTime(587 * 2 ** (-4 * k), now);
      else o.frequency.setTargetAtTime(587 * 2 ** (-4 * k), now, 0.03);
      g.gain.setTargetAtTime(Math.sin(k * Math.PI) ** 2 * 0.3, now, 0.03);
    });
  }

  private start(): NonNullable<Pulling['parts']> {
    const { ctx, sfx, reverb } = this.mixer;
    const level = gain(ctx, 0);
    chain(level, sfx);
    chain(level, gain(ctx, 0.3), reverb);
    const both = ctx.createBuffer(2, 22_050 * 5, 22_050);
    both.copyToChannel(gust(31), 0);
    both.copyToChannel(gust(77), 1);
    const wind = ctx.createBufferSource();
    Object.assign(wind, { buffer: both, loop: true });
    wind.playbackRate.value = 0.8;
    const air = filter(ctx, 'bandpass', 260, 0.8);
    chain(wind, air, gain(ctx, 1.1), level);
    const falls = [0, 1, 2, 3].map(() => {
      const o = ctx.createOscillator(), g = gain(ctx, 0);
      o.type = 'sine';
      chain(o, g, level);
      o.start();
      return { o, g };
    });
    wind.start();
    return { level, air, falls };
  }
}
