import type { Mixer } from './mixer.ts';
import { voice } from './mixer.ts';
import { note } from './release.ts';
import { hiss, tone, type Sound } from './sfx.ts';
import { seenFrom, type Ears } from './space.ts';
import { chain, distort, filter, gain, noise, osc, percussive, vary } from './synth.ts';

/**
 * Keepsakes, and what powers turn into. Each kind can be heard before it is seen: a tune, a speed bag, paper in the wind, a
 * ticking, and glass for the lanterns. All pitches are in the scale of the music: D, F, A and C.
 */

/** The teeth of the comb, from low to high. */
const COMB = [587.33, 698.46, 880, 1046.5, 1174.66, 1396.91, 1760, 2093, 2349.32];

/** One tooth of a music box: a clean note, a thin one far above it, and the click of the pin. */
function tooth(m: Mixer, out: AudioNode, t: number, hz: number, much: number, long = 1.1): void {
  tone(m, out, 'sine', t, hz, hz, long, much, 0.001);
  tone(m, out, 'sine', t, hz * 2.76, hz * 2.75, long * 0.22, much * 0.35, 0.001);
  tone(m, out, 'triangle', t, hz * 2, hz * 2, long * 0.4, much * 0.16, 0.001);
  hiss(m, out, t, 'bandpass', 6200, 4200, 5, 0.016, much * 0.7, 0.001);
}
/** The leather bag and the wood it swings against. */
function thup(m: Mixer, out: AudioNode, t: number, much: number): void {
  const p = vary(0.05);
  tone(m, out, 'sine', t, 175 * p, 68 * p, 0.11, much, 0.001);
  hiss(m, out, t, 'bandpass', 1500 * p, 420, 1.2, 0.05, much * 1.1, 0.001);
}
function tick(m: Mixer, out: AudioNode, t: number, hz: number, much: number): void {
  hiss(m, out, t, 'bandpass', hz, hz * 0.8, 9, 0.022, much * 3, 0.001);
  tone(m, out, 'sine', t, hz * 0.8, hz * 0.78, 0.03, much * 0.35, 0.001);
}
function paper(m: Mixer, out: AudioNode, t: number, much: number, long = 0.09): void {
  hiss(m, out, t, 'bandpass', 2600 * vary(0.3), 1500, 1.1, long, much, 0.008);
  hiss(m, out, t + long * 0.3, 'highpass', 5200 * vary(0.2), 4200, 0.7, long * 0.6, much * 0.4, 0.004);
}
const pane = (m: Mixer, out: AudioNode, t: number, much: number): void => {
  const hz = COMB[3 + Math.floor((vary(1) / 2) * 5.9)] * 1.5;
  tone(m, out, 'sine', t, hz, hz, 1.5, much * 0.5, 0.02);
  tone(m, out, 'sine', t, hz * 1.502, hz * 1.5, 1.1, much * 0.26, 0.03);
};

/** It comes loose and into your hands. */
const drawn: Sound = (m, t, options) => {
  const to = voice(m, options, 0.5);
  hiss(m, to, t, 'bandpass', 700, 5200, 1.5, 0.36, 0.5, 0.2);
  for (let i = 0; i < 4; i++) tone(m, to, 'sine', t + i * 0.055, COMB[i] * 1, COMB[i] * 1.01, 0.22, 0.14, 0.004);
};
/** How each kind answers once you have it. */
const HELLO: Readonly<Record<string, (m: Mixer, out: AudioNode, t: number) => void>> = {
  focus: (m, out, t) => [4, 6, 8].forEach((k, i) => tooth(m, out, t + i * 0.075, COMB[k], 0.3)),
  force: (m, out, t) => [0, 0.09, 0.18].forEach((late, i) => thup(m, out, t + late, 0.5 + i * 0.25)),
  reach: (m, out, t) => [0, 0.06, 0.13, 0.22].forEach((late) => paper(m, out, t + late, 0.5)),
  tempo: (m, out, t) => [0, 0.1, 0.2, 0.3].forEach((late, i) => tick(m, out, t + late, i % 2 ? 2700 : 3600, 0.55)),
  extra: (m, out, t) => [0, 0.08, 0.16].forEach((late) => pane(m, out, t + late, 0.5)),
};
/** `how` 0 is one more of a kind, 1 a level, 2 a new ability and 3 a power that turns into something else. */
const keepsake: Sound = (m, t, options) => {
  const how = options.how ?? 0;
  const to = voice(m, options, 0.7);
  HELLO[options.of ?? '']?.(m, to, t);
  const notes = how >= 2 ? [0, 2, 4, 6, 8] : how >= 1 ? [0, 2, 4] : [2, 4];
  notes.forEach((k, i) => {
    tone(m, to, 'sine', t + 0.04 + i * 0.08, COMB[k], COMB[k], i === notes.length - 1 ? 1.5 : 0.5, 0.26, 0.003);
    tone(m, to, 'triangle', t + 0.04 + i * 0.08, COMB[k] * 2, COMB[k] * 2, 0.35, 0.07, 0.003);
  });
  if (how < 1) return;
  hiss(m, to, t, 'bandpass', 500, 5600, 0.9, 0.7, 0.3, 0.2);
  tone(m, to, 'sine', t + 0.2, 146.83, 73.42, 0.6, 0.5, 0.004);
  if (how < 2) return;
  // The whole street takes a breath and lets go.
  const { ctx } = m;
  const crack = gain(ctx, 1);
  chain(crack, distort(ctx, 2), gain(ctx, 0.7), to);
  tone(m, crack, 'sine', t + 0.42, 98, 36.7, 1.1, 1.1, 0.003);
  hiss(m, crack, t + 0.42, 'lowpass', 5200, 200, 0.8, 0.5, 0.8, 0.002);
  const all = gain(ctx, 1), open = filter(ctx, 'lowpass', 400, 0.8);
  open.frequency.setValueAtTime(400, t + 0.3);
  open.frequency.exponentialRampToValueAtTime(4200, t + 0.9);
  open.frequency.exponentialRampToValueAtTime(500, t + 3);
  for (const hz of [73.42, 146.83, 220, 293.66, 440, 698.46]) for (const off of [-7, 8]) {
    const o = osc(ctx, 'sawtooth', hz, t + 0.3, 2.9);
    o.detune.value = off;
    chain(o, gain(ctx, 0.05), all);
  }
  chain(all, open, percussive(ctx, t + 0.3, 1, 0.3, 2.8), to);
  m.dip(t, 0.45, 1.4);
};
/** The glass around it gives way. */
const shard: Sound = (m, t, options) => {
  const to = voice(m, options, 0.5);
  hiss(m, to, t, 'highpass', 3000, 5200, 0.8, 0.14, 1.1, 0.001);
  tone(m, to, 'sine', t, 220, 70, 0.14, 0.7, 0.001);
  for (let i = 0; i < 22; i++) {
    const late = (vary(1) / 2) ** 1.6 * 0.95, hz = 2600 + vary(1) * 2300;
    tone(m, to, 'sine', t + 0.02 + late, hz, hz * 0.995, 0.05 + 0.12 * (1 - late), 0.17 * (1 - late * 0.8), 0.001);
  }
};
/** Paper takes the wind and is off. */
const kite: Sound = (m, t, options) => {
  const to = voice(m, options, 0.35);
  for (let i = 0; i < 9; i++) paper(m, to, t + i * 0.055 * (1 - i * 0.03), 0.8 - i * 0.06, 0.07);
  hiss(m, to, t, 'bandpass', 600, 2600, 1.2, 0.6, 0.6, 0.1);
};
/** A watch that is suddenly somewhere else: the ticking runs together into one note. */
const hop: Sound = (m, t, options) => {
  const to = voice(m, options, 0.5);
  for (let i = 0; i < 12; i++) tick(m, to, t + 0.3 * (1 - (1 - i / 12) ** 0.5), 2600 + i * 130, 0.5);
  tone(m, to, 'sine', t + 0.24, 880, 1760, 0.16, 0.3, 0.01);
  tone(m, to, 'sine', t + 0.3, 1760, 1760, 0.5, 0.14, 0.003);
};
/** From one body to the next: a snap with a low hum behind it. Every jump sits a step higher than the last. */
const arc: Sound = (m, t, options) => {
  const { ctx } = m;
  const to = voice(m, options, 0.5);
  const hot = gain(ctx, 1);
  chain(hot, distort(ctx, 3), gain(ctx, 0.62), to);
  hiss(m, hot, t, 'highpass', 1800, 5200, 0.7, 0.05, 1.5, 0.001);
  tone(m, hot, 'sawtooth', t, 1900 * vary(0.2), 90, 0.09, 0.7, 0.001);
  // The air crackles for a moment.
  for (let i = 0; i < 9; i++) hiss(m, hot, t + 0.03 + (vary(1) / 2) ** 1.4 * 0.32, 'bandpass', 4200 * vary(0.4), 2600, 3, 0.012, 0.7 * (1 - i / 11), 0.001);
  const hum = gain(ctx, 1);
  for (const hz of [73.42, 146.83, 220.2]) chain(osc(ctx, 'square', hz * vary(0.01), t, 0.4), hum);
  chain(hum, filter(ctx, 'lowpass', 900, 1), percussive(ctx, t, 0.2, 0.004, 0.36), to);
  tone(m, to, 'sine', t, 160, 42, 0.22, 0.9, 0.001);
  chain(noise(ctx, t, 0.4), filter(ctx, 'lowpass', 420, 0.8), percussive(ctx, t, 0.5, 0.003, 0.38), to);
};
/** You fly through somebody. */
const plow: Sound = (m, t, options) => {
  const to = voice(m, options, 0.4);
  tone(m, to, 'sine', t, 150, 40, 0.26, 1.2, 0.001);
  hiss(m, to, t, 'lowpass', 2600, 240, 0.9, 0.18, 1, 0.001);
  hiss(m, to, t, 'bandpass', 2600, 900, 1, 0.3, 0.4, 0.02);
};
/** Focus that comes back to you. */
const refund: Sound = (m, t, options) => {
  const how = Math.min(1, (options.how ?? 0.1) * 5);
  const to = voice(m, { ...options, volume: 0.25 + 0.6 * how }, 0.4);
  hiss(m, to, t, 'bandpass', 1800, 4600, 2, 0.16, 0.3, 0.06);
  if (how > 0.3) for (const [i, k] of [3, 5].entries()) tone(m, to, 'sine', t + 0.03 + i * 0.05, COMB[k], COMB[k], 0.3, 0.2, 0.004);
};
/** A hand that is raised too early. */
const unready: Sound = (m, t, options) => {
  const to = voice(m, options, 0.3);
  for (const hz of [146.83, 220]) tone(m, to, 'triangle', t, hz, hz * 0.94, 0.2, 0.3, 0.02);
  hiss(m, to, t, 'bandpass', 1400, 500, 1, 0.18, 0.35, 0.02);
};

export const FINDS = { drawn, keepsake, shard, kite, hop, arc, plow, refund, unready } as const;

/** What the nearest keepsakes are. */
export interface Relic { id: string; kind: string; x: number; y: number; z: number }

/** Two bars of eight for the music boxes, as places in the comb. -1 rests. Each box begins somewhere else in it. */
const TUNE = [4, -1, 2, 3, 5, -1, 4, 2, 6, -1, 5, 4, 2, 3, 2, -1, 1, -1, 2, 4, 3, -1, 2, 0, 1, 2, 4, 5, 4, -1, -1, -1];
const HEARD = 24;
const MOST = 3;

/** The sound of each near one, note by note, a little ahead of time. */
export class Relics {
  private readonly mixer: Mixer;
  private readonly next = new Map<string, { at: number; beat: number }>();

  constructor(mixer: Mixer) {
    this.mixer = mixer;
  }

  update(all: readonly Relic[], ears: Ears): void {
    const { mixer: m } = this;
    const now = m.ctx.currentTime;
    const near = all.map((r) => ({ r, far: Math.hypot(r.x - ears.x, r.y - ears.y, r.z - ears.z) })).filter((o) => o.far < HEARD).toSorted((a, b) => a.far - b.far).slice(0, MOST);
    for (const id of this.next.keys()) if (!near.some((o) => o.r.id === id)) this.next.delete(id);
    for (const { r, far } of near) {
      const own = Math.abs(Math.round(r.x * 7 + r.z * 13)) % TUNE.length;
      const s = this.next.get(r.id) ?? { at: now + 0.05, beat: own };
      this.next.set(r.id, s);
      // A tab that was away doesn't catch up on everything.
      if (s.at < now - 0.2) s.at = now + 0.02;
      while (s.at < now + 0.12) {
        const t = Math.max(now, s.at), volume = 1.5 * Math.min(1, (HEARD - far) / 8);
        note(() => {
          const to = voice(m, { from: seenFrom(ears, r.x, r.y, r.z), volume }, 0.35);
          s.at += sing(m, to, t, r.kind, s.beat);
        });
        s.beat++;
      }
    }
  }
}
/** One beat of a kind. Returns the seconds until the next. */
function sing(m: Mixer, to: AudioNode, t: number, kind: string, beat: number): number {
  if (kind === 'focus') {
    const k = TUNE[beat % TUNE.length];
    if (k >= 0) tooth(m, to, t, COMB[k], 0.3);
    if (beat % 8 === 0) tooth(m, to, t, COMB[0] / 2, 0.22);
    // The spring is never quite even.
    return 0.27 * vary(0.025);
  }
  if (kind === 'force') {
    // Triplets, as on a speed bag, and then a breath.
    const at = beat % 14;
    if (at < 12) thup(m, to, t, at % 3 === 0 ? 0.55 : 0.34);
    return at < 12 ? 0.135 : 0.42;
  }
  if (kind === 'reach') {
    paper(m, to, t, 0.42 * vary(0.5), 0.1 * vary(0.3));
    return 0.14 + 0.16 * (vary(1) / 2) + (beat % 7 === 6 ? 0.5 : 0);
  }
  if (kind === 'tempo') {
    tick(m, to, t, beat % 2 ? 2700 : 3500, 0.5);
    return 0.25;
  }
  pane(m, to, t, 0.4);
  return 0.35 + 0.5 * (vary(1) / 2);
}
