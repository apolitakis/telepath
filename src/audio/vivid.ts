import type { Feeling } from '../sim/mind.ts';
import { gust } from './gale.ts';
import { voice, type Mixer } from './mixer.ts';
import { hiss, tone, type Sound } from './sfx.ts';
import { chain, distort, filter, gain, noise, osc, percussive, vary } from './synth.ts';

/**
 * Vivid: what people wouldn't let themselves feel, let out at once. So there are always voices in it, far too many to
 * make out one, and what flies out rustles like leaves. It shares its low D with Lucid.
 */

/** Where a throat makes an "ah", in hertz. */
const AH = [[700, 9, 1], [1150, 10, 0.55], [2600, 9, 0.22]] as const;
/** The chord that each feeling rings in, in steps over D. */
const CHORD: Record<Feeling | 'own', readonly number[]> = {
  own: [0, 7, 14, 16], fear: [0, 6, 13, 18], anger: [0, 7, 10, 13], calm: [0, 7, 12, 19], grief: [0, 3, 7, 14], longing: [0, 4, 11, 14],
};
const chordOf = (what: string | null | undefined): readonly number[] => CHORD[(what ?? 'own') as Feeling | 'own'];
const hertz = (steps: number, from = 146.8): number => from * 2 ** (steps / 12);

/** Many throats on one chord. They open quickly and take their time to close. */
function choir(m: Mixer, to: AudioNode, t: number, what: string | null | undefined, rise: number, seconds: number, peak: number, from = 146.8): void {
  const { ctx } = m;
  const all = gain(ctx, 1);
  for (const steps of chordOf(what)) for (const off of [-9, 8]) {
    const o = osc(ctx, 'sawtooth', hertz(steps, from), t, seconds);
    o.detune.setValueAtTime(off - 40, t);
    o.detune.linearRampToValueAtTime(off * vary(0.2), t + rise * 1.5);
    chain(o, gain(ctx, 0.13), all);
  }
  const body = percussive(ctx, t, peak, rise, seconds);
  for (const [hz, sharp, much] of AH) chain(all, filter(ctx, 'bandpass', hz * vary(0.03), sharp / 2), gain(ctx, much * 1.7), body);
  chain(body, to);
}
/** Thousands of small dry things in the air: noise in grains, thinner and thinner. */
function rustle(m: Mixer, to: AudioNode, t: number, many: number, seconds: number, peak: number): void {
  for (let i = 0; i < many; i++) {
    const late = (vary(1) / 2) ** 1.7 * seconds;
    hiss(m, to, t + late, 'bandpass', 5200 * vary(0.45), 3400, 2.5, 0.045, peak * (1 - (late / seconds) * 0.8), 0.006);
  }
}

/** A shotgun whose shells are full of voices. */
const bloom: Sound = (m, t, options) => {
  const { ctx } = m;
  const to = voice(m, options, 0.5);
  const crack = gain(ctx, 1);
  chain(crack, distort(ctx, 2.6), gain(ctx, 0.78), to);
  tone(m, crack, 'sine', t, 165, 34, 0.3, 1.25, 0.002);
  hiss(m, crack, t, 'lowpass', 6800, 260, 0.8, 0.2, 1.3, 0.001);
  // The air it takes along.
  const f = filter(ctx, 'bandpass', 500, 0.8);
  f.frequency.setValueAtTime(3200, t);
  f.frequency.exponentialRampToValueAtTime(420, t + 0.6);
  chain(noise(ctx, t, 0.7), f, percussive(ctx, t, 0.9, 0.012, 0.65), to);
  choir(m, to, t, options.feeling, 0.03, 1.2, 2.6, 293.7);
  rustle(m, to, t + 0.04, 24, 1, 0.34);
  m.dip(t, 0.6, 0.2);
};
/** Somebody is full, and it all comes out. */
const brim: Sound = (m, t, options) => {
  const to = voice(m, { ...options, volume: (options.volume ?? 1) * 0.62 }, 0.7);
  const crack = gain(m.ctx, 1);
  // First it goes in.
  hiss(m, to, t, 'bandpass', 500, 4200, 1.4, 0.13, 0.7, 0.11);
  chain(crack, distort(m.ctx, 2.2), gain(m.ctx, 0.8), to);
  tone(m, crack, 'sine', t + 0.1, 130, 31, 0.5, 1.2, 0.002);
  hiss(m, crack, t + 0.1, 'lowpass', 5200, 300, 0.8, 0.3, 1, 0.002);
  choir(m, to, t + 0.1, options.feeling, 0.06, 1.9, 2.8, 293.7);
  chordOf(options.feeling).forEach((steps, k) => tone(m, to, 'sine', t + 0.12 + k * 0.05, hertz(steps, 1174.7), hertz(steps, 1174.7), 0.8, 0.11, 0.003));
  rustle(m, to, t + 0.15, 22, 1.3, 0.32);
  m.dip(t, 0.5, 0.3);
};
/** What somebody held on to goes to your hands: one sigh. */
const release: Sound = (m, t, options) => {
  const to = voice(m, options, 0.6);
  hiss(m, to, t, 'bandpass', 1500, 500, 1.2, 0.8, 0.35, 0.12);
  choir(m, to, t + 0.03, options.feeling, 0.16, 1.1, 1.3);
};

export const VIVID = { bloom, brim, release } as const;

/** The stream, for as long as it runs: breath, voices and a rustle. */
export class Pouring {
  private readonly mixer: Mixer;
  private parts: { level: GainNode; air: BiquadFilterNode; throats: OscillatorNode[] } | null = null;
  private waited = Infinity;
  private chord: readonly number[] = [];

  constructor(mixer: Mixer) {
    this.mixer = mixer;
  }

  /** `much` from 0 to 1, and the color of it. */
  update(much: number, what: Feeling | null, dt: number): void {
    this.waited += dt;
    if (this.waited < 0.03 || (much === 0 && !this.parts)) return;
    this.waited = 0;
    const { level, air, throats } = (this.parts ??= this.start());
    const now = this.mixer.ctx.currentTime;
    level.gain.setTargetAtTime(0.28 * much, now, much > 0 ? 0.05 : 0.14);
    air.frequency.setTargetAtTime(much > 0 ? 2600 : 500, now, 0.2);
    const chord = chordOf(what);
    if (chord !== this.chord) throats.forEach((o, i) => o.frequency.setTargetAtTime(hertz(chord[i >> 1], 293.7), now, 0.08));
    this.chord = chord;
  }

  private start(): NonNullable<Pouring['parts']> {
    const { ctx, sfx, reverb } = this.mixer;
    const level = gain(ctx, 0);
    chain(level, sfx);
    chain(level, gain(ctx, 0.35), reverb);
    const both = ctx.createBuffer(2, 22_050 * 5, 22_050);
    both.copyToChannel(gust(9), 0);
    both.copyToChannel(gust(502), 1);
    const wind = ctx.createBufferSource();
    wind.buffer = both;
    wind.loop = true;
    const air = filter(ctx, 'lowpass', 500, 0.6);
    chain(wind, air, gain(ctx, 0.45), level);
    // The same air much faster is a rustle.
    const leaves = ctx.createBufferSource();
    leaves.buffer = both;
    leaves.loop = true;
    leaves.playbackRate.value = 1.9;
    const flutter = gain(ctx, 0.7);
    const beat = ctx.createOscillator();
    beat.frequency.value = 17;
    const depth = gain(ctx, 0.5);
    chain(beat, depth);
    depth.connect(flutter.gain);
    chain(leaves, filter(ctx, 'highpass', 3800, 0.7), flutter, level);
    const all = gain(ctx, 1);
    const throats = [0, 0, 1, 1, 2, 2, 3, 3].map((_, i) => {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.detune.value = (i % 2 ? 1 : -1) * (7 + i);
      chain(o, gain(ctx, 0.26), all);
      o.start();
      return o;
    });
    for (const [hz, sharp, loud] of AH) chain(all, filter(ctx, 'bandpass', hz, sharp / 2), gain(ctx, loud), level);
    wind.start();
    leaves.start();
    beat.start();
    return { level, air, throats };
  }
}
