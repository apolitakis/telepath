import type { Mixer } from './mixer.ts';
import { chain, filter, gain } from './synth.ts';

const RATE = 22_050;
const SECONDS = 5;

/** Air without a beginning or an end: deep noise that leans left and right on its own. */
export function gust(seed: number): Float32Array<ArrayBuffer> {
  const length = RATE * SECONDS;
  const out = new Float32Array(length);
  let s = seed;
  let [low, lower] = [0, 0];
  // Twice around, so the filters arrive at the seam as they left it.
  for (let i = 0; i < length * 2; i++) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const white = s / 2147483648 - 1;
    low += (white - low) * 0.35;
    lower += (low - lower) * 0.05;
    const turn = (i % length) / length * Math.PI * 2;
    const swell = 0.7 + 0.18 * Math.sin(turn * 3 + seed) + 0.12 * Math.sin(turn * 7 + seed * 2);
    out[i % length] = (low * 0.45 + lower * 1.6) * swell;
  }
  return out;
}

/** The wind in your ears. Faster is louder, and above all brighter. */
export class Gale {
  private readonly mixer: Mixer;
  private voice: { tone: BiquadFilterNode; howl: BiquadFilterNode; level: GainNode; whistle: GainNode } | null = null;
  private waited = Infinity;

  constructor(mixer: Mixer) {
    this.mixer = mixer;
  }

  update(wind: number, dt: number): void {
    this.waited += dt;
    if (this.waited < 0.04 || (wind === 0 && !this.voice)) return;
    this.waited = 0;
    const { tone, howl, level, whistle } = (this.voice ??= this.start());
    const now = this.mixer.ctx.currentTime;
    // It comes up with you and takes a moment to go.
    const ease = wind > 0 ? 0.16 : 0.28;
    level.gain.setTargetAtTime(0.55 * wind ** 1.5, now, ease);
    tone.frequency.setTargetAtTime(280 + 3600 * wind ** 1.6, now, ease);
    howl.frequency.setTargetAtTime(420 + 520 * wind, now, ease);
    whistle.gain.setTargetAtTime(0.5 * wind ** 3, now, ease);
  }

  private start(): NonNullable<Gale['voice']> {
    const { ctx, sfx } = this.mixer;
    const both = ctx.createBuffer(2, RATE * SECONDS, RATE);
    both.copyToChannel(gust(77), 0);
    both.copyToChannel(gust(1234), 1);
    const source = ctx.createBufferSource();
    source.buffer = both;
    source.loop = true;
    const voice = { tone: filter(ctx, 'lowpass', 300, 0.5), howl: filter(ctx, 'bandpass', 420, 7), level: gain(ctx, 0), whistle: gain(ctx, 0) };
    chain(source, voice.tone, voice.level, sfx);
    chain(source, voice.howl, voice.whistle, voice.level);
    source.start();
    return voice;
  }
}
