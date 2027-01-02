import { GUNS } from './guns.ts';
import { POLICE } from './police.ts';
import { LUCID } from './lucid.ts';
import { RIVAL } from './rival.ts';
import { VIVID } from './vivid.ts';
import { RACE } from './race.ts';
import { FINDS } from './finds.ts';
import { voice, type Mixer, type PlayOptions } from './mixer.ts';
import type { Around } from './walls.ts';
import { chain, distort, filter, gain, hertz, noise, osc, percussive, plucked, sustained, sweep, vary, VOWELS, type Vowel } from './synth.ts';

export interface SoundOptions extends PlayOptions {
  /** How strongly it happened. */
  how?: number;
  /** Whose it is, so everybody has a voice of their own. */
  who?: number;
  /** What was carried, for the sounds that move a feeling around. Without it they stay plain. */
  feeling?: string | null;
  /** Which kind of keepsake it was. */
  of?: string;
  /** Which gun it was. */
  gun?: string;
  /** How far time has slowed down, 0 to 1. Only guns follow it. */
  slow?: number;
  /** The walls around a shot. */
  around?: Around;
}
/** Schedules a whole sound at audio time t. Whatever has a pitch keeps to D and its neighbors, as the music does. */
export type Sound = (m: Mixer, t: number, options: SoundOptions) => void;

/** One gliding note with a quick start and a dying end. */
export function tone(m: Mixer, out: AudioNode, type: OscillatorType, t: number, from: number, to: number, seconds: number, peak: number, attack = 0.003): void {
  const o = osc(m.ctx, type, from, t, seconds * 1.15);
  sweep(o.frequency, t, from, to, seconds);
  chain(o, percussive(m.ctx, t, peak, attack, seconds * 1.15), out);
}

export function hiss(m: Mixer, out: AudioNode, t: number, type: BiquadFilterType, from: number, to: number, q: number, seconds: number, peak: number, attack = 0.002): void {
  const f = filter(m.ctx, type, from, q);
  sweep(f.frequency, t, from, to, seconds);
  chain(noise(m.ctx, t, seconds), f, percussive(m.ctx, t, peak, attack, seconds), out);
}

interface Uttered { hz: readonly [number, number]; vowels: readonly [Vowel, Vowel]; seconds: number; peak: number; attack?: number; air?: number }

/** A mouth that moves from one vowel to another. */
function utter({ ctx }: Mixer, out: AudioNode, t: number, { hz, vowels, seconds, peak, attack = 0.008, air = 0.2 }: Uttered): void {
  const sung = gain(ctx, 1);
  for (const cents of [-6, 7]) {
    const o = osc(ctx, 'sawtooth', hz[0], t, seconds);
    o.detune.value = cents;
    sweep(o.frequency, t, hz[0], hz[1], seconds);
    o.connect(sung);
  }
  if (air > 0) chain(noise(ctx, t, seconds), gain(ctx, air), sung);
  const env = percussive(ctx, t, peak, attack, seconds);
  VOWELS[vowels[0]].forEach(([from, level], i) => {
    const [to, end] = VOWELS[vowels[1]][i];
    const f = filter(ctx, 'bandpass', from, 5 + i * 2);
    sweep(f.frequency, t, from, to, seconds);
    const loud = gain(ctx, level * 2);
    sweep(loud.gain, t, level * 2, end * 2, seconds);
    chain(sung, f, loud, env);
  });
  env.connect(out);
}

/** Everybody speaks at a height of their own. */
const height = (who = 1): number => 98 * 2 ** (((Math.abs(who) * 0.6180339887) % 1) * 1.1);

// --- Your own body ---

let foot = 1;
/** A soft sole on warm stone, left and right in turn. */
const step: Sound = (m, t, options) => {
  foot = -foot;
  const how = options.how ?? 0.55;
  const out = voice(m, { ...options, lean: foot * 0.14, volume: (options.volume ?? 1) * (0.3 + 0.7 * how) }, 0.06);
  const p = vary(0.09) * (foot > 0 ? 1.04 : 1);
  tone(m, out, 'sine', t, 150 * p, 62, 0.06, 0.34);
  hiss(m, out, t, 'bandpass', 1150 * p, 520, 1, 0.055, 0.42);
  // The toes roll off.
  hiss(m, out, t + 0.045 * vary(0.2), 'bandpass', 2500 * p, 1700, 1.4, 0.05, 0.13 + 0.14 * how, 0.012);
};

const jump: Sound = (m, t, options) => {
  const out = voice(m, options, 0.05);
  hiss(m, out, t, 'bandpass', 700, 1900, 1, 0.13, 0.32, 0.015);
  tone(m, out, 'sine', t, 95, 150, 0.09, 0.26);
};

/** `how` is the speed of the fall in meters a second. */
const land: Sound = (m, t, options) => {
  const hard = Math.min(1, (options.how ?? 5) / 14);
  const out = voice(m, options, 0.08 + 0.1 * hard);
  tone(m, out, 'sine', t, 150, 45, 0.12 + 0.1 * hard, 0.35 + 0.65 * hard);
  hiss(m, out, t, 'lowpass', 1500 + 1800 * hard, 300, 0.8, 0.1 + 0.08 * hard, 0.35 + 0.5 * hard);
  hiss(m, out, t + 0.05, 'bandpass', 2200, 1100, 1.2, 0.09, 0.12 + 0.12 * hard, 0.015);
};

/** The air folds around you. */
const dash: Sound = (m, t, options) => {
  const { ctx } = m;
  const out = voice(m, options, 0.12);
  const f = filter(ctx, 'bandpass', 500, 1.1);
  f.frequency.setValueAtTime(420, t);
  f.frequency.exponentialRampToValueAtTime(2600, t + 0.07);
  f.frequency.exponentialRampToValueAtTime(500, t + 0.3);
  chain(noise(ctx, t, 0.32), f, percussive(ctx, t, 1.05, 0.025, 0.32), out);
  tone(m, out, 'sine', t, 130, 55, 0.16, 0.45);
};

/** The ground lets go: a soft boom that opens upward, and the air closing behind you. */
const soar: Sound = (m, t, options) => {
  const { ctx } = m;
  const out = voice(m, options, 0.3);
  tone(m, out, 'sine', t, 62, 36, 0.55, 0.85, 0.008);
  tone(m, out, 'triangle', t, 110, 48, 0.2, 0.35);
  const f = filter(ctx, 'bandpass', 260, 0.9);
  sweep(f.frequency, t, 260, 2400, 0.5);
  chain(noise(ctx, t, 0.75), f, percussive(ctx, t, 0.8, 0.09, 0.75), out);
  // D and A, far up and hardly there.
  for (const [i, note] of [587.3, 880, 1174.7].entries()) tone(m, out, 'sine', t + 0.05 + i * 0.05, note * 0.97, note, 0.9, 0.05 / (i + 1), 0.18);
};

/** What held you up runs out. */
const sink: Sound = (m, t, options) => {
  const out = voice(m, options, 0.25);
  for (const [i, note] of [587.3, 440].entries()) tone(m, out, 'sine', t + i * 0.06, note, note * 0.5, 0.7, 0.13, 0.02);
  tone(m, out, 'triangle', t, 120, 41, 0.6, 0.35, 0.02);
  hiss(m, out, t, 'bandpass', 1600, 240, 1, 0.55, 0.35, 0.03);
};

/** Two hands, then the rest of you. */
const climb: Sound = (m, t, options) => {
  const out = voice(m, options, 0.08);
  for (const [late, peak] of [[0, 0.6], [0.07, 0.45]]) {
    hiss(m, out, t + late, 'bandpass', 1700 * vary(0.1), 800, 1.3, 0.045, peak);
    tone(m, out, 'sine', t + late, 190, 90, 0.05, 0.25);
  }
  hiss(m, out, t + 0.16, 'bandpass', 900, 2100, 1, 0.2, 0.2, 0.09);
};

/** Into the water: a slap, a deep gulp, and what was thrown up comes down again. `how` is the speed of the fall. */
const splash: Sound = (m, t, options) => {
  const hard = Math.min(1, 0.3 + (options.how ?? 5) / 20), out = voice(m, options, 0.2 + 0.15 * hard);
  hiss(m, out, t, 'lowpass', 5200, 500, 0.7, 0.3 + 0.35 * hard, 0.5 + 0.5 * hard, 0.004);
  tone(m, out, 'sine', t + 0.02, 120, 38, 0.24, 0.5 * hard);
  hiss(m, out, t + 0.12, 'bandpass', 480, 1500, 2, 0.5, 0.35 * hard, 0.12);
  for (let i = 0; i < 9; i++) {
    const late = t + 0.3 + Math.random() * 0.75 * (0.5 + hard), hz = 500 + Math.random() * 1100;
    tone(m, out, 'sine', late, hz, hz * 1.7, 0.035, 0.05 + 0.05 * hard);
    hiss(m, out, late, 'bandpass', 3400, 1800, 1.5, 0.05, 0.1);
  }
};
/** One arm through the water, left and right by turns. */
const stroke: Sound = (m, t, options) => {
  foot = -foot;
  const how = options.how ?? 0.5, out = voice(m, { ...options, lean: foot * 0.3, volume: (options.volume ?? 1) * (0.45 + 0.55 * how) }, 0.1);
  hiss(m, out, t, 'bandpass', 620 * vary(0.1), 1500, 1.1, 0.34, 0.42, 0.07);
  hiss(m, out, t + 0.16, 'lowpass', 2600, 500, 0.8, 0.22, 0.24, 0.03);
  for (let i = 0; i < 3; i++) { const hz = (420 + Math.random() * 700) * vary(0.1); tone(m, out, 'sine', t + 0.2 + Math.random() * 0.25, hz, hz * 1.6, 0.04, 0.07); }
};
/** Out of it, hand over hand, and dripping. */
const haul: Sound = (m, t, options) => {
  const out = voice(m, options, 0.14);
  hiss(m, out, t, 'bandpass', 900, 2600, 0.8, 0.5, 0.45, 0.08);
  for (let i = 0; i < 5; i++) { tone(m, out, 'sine', t + 0.1 + i * 0.3, 210 * vary(0.06), 95, 0.06, 0.28); hiss(m, out, t + 0.1 + i * 0.3, 'bandpass', 1700 * vary(0.1), 800, 1.3, 0.05, 0.3); }
  for (let i = 0; i < 14; i++) { const late = Math.random() ** 1.5 * 2.2, hz = 700 + Math.random() * 1300; tone(m, out, 'sine', t + 0.3 + late, hz, hz * 1.5, 0.03, 0.06); }
};

/** Someone hits you: a dull blow, and your own ears close for a moment. */
const hurt: Sound = (m, t, options) => {
  const { ctx } = m;
  const out = voice(m, options, 0.05);
  const o = osc(ctx, 'square', 165, t, 0.17);
  sweep(o.frequency, t, 165 * vary(0.04), 62, 0.15);
  chain(o, distort(ctx, 3), filter(ctx, 'lowpass', 1500, 1), percussive(ctx, t, 0.42, 0.002, 0.17), out);
  hiss(m, out, t, 'lowpass', 2600, 300, 1, 0.12, 0.8);
  m.dip(t, 0.6, 0.16);
};

/** A wall, at speed: a body, the street's rumble, and grit that comes down after. `how` is the speed it took, in meters a second. */
const crash: Sound = (m, t, options) => {
  const { ctx } = m;
  const hard = Math.min(1, (options.how ?? 20) / 45);
  const to = voice(m, options, 0.22);
  const o = osc(ctx, 'square', 120, t, 0.3);
  sweep(o.frequency, t, 120 * vary(0.05), 38, 0.24);
  chain(o, distort(ctx, 4), filter(ctx, 'lowpass', 900, 1), percussive(ctx, t, 0.35 + 0.35 * hard, 0.002, 0.3), to);
  tone(m, to, 'sine', t, 88, 30, 0.5, 0.7 + 0.3 * hard);
  hiss(m, to, t, 'lowpass', 4200, 240, 0.8, 0.26, 0.9);
  for (let i = 0; i < 5; i++) hiss(m, to, t + 0.12 + i * 0.07 * vary(0.5), 'bandpass', 2600 * vary(0.5), 900, 2.5, 0.05, 0.16 * hard);
  m.dip(t, 0.7, 0.3);
};

/** A power without focus: something in your head is pulled too tight, and the line crackles. */
const strain: Sound = (m, t, options) => {
  const { ctx } = m;
  const to = voice(m, options, 0.08);
  for (const [f, level] of [[587.3, 0.05], [622.3, 0.05], [73.4, 0.3]]) {
    const o = osc(ctx, 'sawtooth', f, t, 0.34);
    sweep(o.frequency, t, f, f * 0.94, 0.3);
    chain(o, filter(ctx, 'lowpass', 2400, 2), percussive(ctx, t, level, 0.02, 0.32), to);
  }
  for (let i = 0; i < 4; i++) hiss(m, to, t + i * 0.045 * vary(0.4), 'highpass', 3200, 5200, 1, 0.014, 0.2);
};

/** Everything goes down and doesn't come back. */
const out: Sound = (m, t, options) => {
  const { ctx } = m;
  const to = voice(m, options, 0.4);
  for (const [f, level] of [[293.7, 0.14], [220, 0.14], [73.4, 0.3]]) {
    const o = osc(ctx, 'sawtooth', f, t, 1.5);
    o.frequency.setValueAtTime(f, t + 0.08);
    o.frequency.exponentialRampToValueAtTime(f * 0.5, t + 1.3);
    const lp = filter(ctx, 'lowpass', 1800, 1);
    sweep(lp.frequency, t, 1800, 90, 1.2);
    chain(o, lp, percussive(ctx, t, level, 0.01, 1.5), to);
  }
  tone(m, to, 'sine', t, 120, 36, 0.5, 0.8);
  m.dip(t, 0.85, 0.9);
};

/** Out of the world and back at the start: a breath the wrong way around. */
const back: Sound = (m, t, options) => {
  const to = voice(m, options, 0.4);
  hiss(m, to, t, 'bandpass', 500, 3200, 1.4, 0.5, 0.4, 0.44);
  tone(m, to, 'sine', t + 0.46, 293.7, 293.7, 0.5, 0.22);
  tone(m, to, 'sine', t + 0.46, 440, 440, 0.5, 0.16);
};

/** Listening begins: the world is drawn in like a breath. It ends with one let go. */
const listen: Sound = (m, t, options) => {
  const to = voice(m, options, 0.3);
  hiss(m, to, t, 'bandpass', 400, 1700, 1.6, 0.3, 0.3, 0.2);
  tone(m, to, 'sine', t, 146.8, 293.7, 0.35, 0.12, 0.15);
};
const unlisten: Sound = (m, t, options) => hiss(m, voice(m, options, 0.2), t, 'bandpass', 1500, 380, 1.4, 0.28, 0.22, 0.04);

// --- The block ---

/** `how` 1 opens and 0 shuts. */
const door: Sound = (m, t, options) => {
  const to = voice(m, options, 0.2);
  const opens = (options.how ?? 1) > 0;
  const latch = (at: number, peak: number): void => {
    hiss(m, to, at, 'bandpass', 2300, 1500, 2, 0.03, peak);
    tone(m, to, 'triangle', at, 420, 240, 0.04, peak * 0.6);
  };
  if (opens) {
    latch(t, 0.6);
    latch(t + 0.045, 0.4);
    hiss(m, to, t + 0.05, 'bandpass', 320, 780, 1, 0.3, 0.42, 0.1);
    tone(m, to, 'sine', t + 0.3, 110, 70, 0.1, 0.25);
  } else {
    hiss(m, to, t, 'bandpass', 700, 300, 1, 0.28, 0.36, 0.14);
    tone(m, to, 'sine', t + 0.27, 120, 52, 0.16, 0.8);
    hiss(m, to, t + 0.27, 'lowpass', 1400, 300, 1, 0.09, 0.6);
    latch(t + 0.29, 0.5);
  }
};

/** An elevator is here: two soft bells, and its doors run apart. */
const ding: Sound = (m, t, options) => {
  const to = voice(m, options, 0.4);
  for (const [at, hz] of [[0, 783.99], [0.16, 587.33]]) {
    tone(m, to, 'sine', t + at, hz, hz, 0.9, 0.42, 0.003);
    tone(m, to, 'sine', t + at, hz * 2.76, hz * 2.75, 0.22, 0.09, 0.002);
  }
  hiss(m, to, t + 0.05, 'bandpass', 480, 900, 1.3, 0.5, 0.26, 0.14);
  tone(m, to, 'sine', t + 0.05, 74, 88, 0.5, 0.2, 0.12);
};
/** Off it goes, and you're there: a breath of air, a hum that climbs, the stop, and the doors again. */
const lift: Sound = (m, t, options) => {
  const to = voice(m, options, 0.5);
  hiss(m, to, t, 'bandpass', 300, 1500, 0.9, 0.34, 0.5, 0.05);
  tone(m, to, 'sine', t, 82, 196, 0.36, 0.5, 0.04);
  tone(m, to, 'triangle', t, 164, 392, 0.34, 0.1, 0.05);
  tone(m, to, 'sine', t + 0.34, 96, 48, 0.16, 0.7);
  for (const [at, hz] of [[0.36, 587.33], [0.48, 783.99]]) tone(m, to, 'sine', t + at, hz, hz, 0.9, 0.34, 0.003);
  hiss(m, to, t + 1.15, 'bandpass', 900, 420, 1.3, 0.5, 0.24, 0.16);
  tone(m, to, 'sine', t + 1.62, 130, 60, 0.1, 0.4);
};
/** The handle gives a little, twice, and that is all. */
const locked: Sound = (m, t, options) => {
  const to = voice(m, options, 0.15);
  for (const at of [t, t + 0.11]) {
    hiss(m, to, at, 'bandpass', 1700, 1100, 2.5, 0.035, 0.7);
    tone(m, to, 'triangle', at, 240, 150, 0.05, 0.5);
  }
};

// --- Spike ---

/** A string pulled tight between two heads, let go. */
const castString: Sound = (m, t, options) => {
  const { ctx } = m;
  const to = voice(m, options, 0.12);
  for (const [midi, peak] of [[50, 0.95], [57, 0.6], [62, 0.45]]) {
    const string = plucked(ctx, midi, t, 0.1);
    // It is slack a moment later.
    const speed = string.playbackRate.value;
    string.playbackRate.setValueAtTime(speed * 1.5, t);
    string.playbackRate.exponentialRampToValueAtTime(speed * 0.97, t + 0.06);
    chain(string, gain(ctx, peak * 1.3), to);
  }
  tone(m, to, 'sine', t, 210, 62, 0.09, 0.75, 0.002);
  hiss(m, to, t, 'highpass', 5200, 2600, 0.8, 0.03, 0.4, 0.001);
};

/** One syllable, spat: "tkh". No throat in it, only teeth and breath over a push from the chest. */
const castWord: Sound = (m, t, options) => {
  const { ctx } = m;
  const to = voice(m, options, 0.14);
  hiss(m, to, t, 'bandpass', 4600, 3600, 1.4, 0.022, 1.1, 0.001);
  hiss(m, to, t + 0.018, 'bandpass', 1900 * vary(0.05), 950, 2.2, 0.12, 1.5, 0.004);
  tone(m, to, 'sine', t, 190, 55, 0.12, 0.85, 0.002);
  utter(m, to, t + 0.015, { hz: [220, 147], vowels: ['e', 'u'], seconds: 0.1, peak: 0.35, air: 0.8 });
  // It leaves: a thin line that rises out of hearing.
  const line = osc(ctx, 'sine', 880, t + 0.02, 0.12);
  sweep(line.frequency, t + 0.02, 880, 3520, 0.11);
  chain(line, percussive(ctx, t + 0.02, 0.09, 0.01, 0.12), to);
};

/** Fingers snapped inside a skull. */
const castSnap: Sound = (m, t, options) => {
  const to = voice(m, options, 0.2);
  hiss(m, to, t, 'bandpass', 2350 * vary(0.03), 2100, 5, 0.07, 2.1, 0.001);
  hiss(m, to, t, 'bandpass', 1300, 1150, 4, 0.05, 1.1, 0.001);
  tone(m, to, 'sine', t, 240, 50, 0.13, 0.95, 0.001);
  tone(m, to, 'triangle', t, 587.3, 293.7, 0.05, 0.3, 0.001);
};

/** The blow that every landed Spike has under it, whichever voice goes on top. */
function blow(m: Mixer, to: AudioNode, t: number, hard: number): void {
  tone(m, to, 'sine', t, 175, 41, 0.17, 0.7 + 0.25 * hard, 0.001);
  hiss(m, to, t, 'bandpass', 2900, 700, 0.9, 0.05, 0.9, 0.001);
  m.dip(t, 0.35 + 0.3 * hard, 0.07 + 0.08 * hard);
}

/** You hear them lose their breath, from the inside. */
const hitGasp: Sound = (m, t, options) => {
  const how = options.how ?? 0.5;
  const to = voice(m, options, 0.25);
  blow(m, to, t, how);
  const hz = height(options.who) * 1.9 * vary(0.03);
  utter(m, to, t + 0.006, { hz: [hz * 1.35, hz * 0.8], vowels: ['a', 'u'], seconds: 0.2 + 0.1 * how, peak: 0.62, attack: 0.004, air: 0.9 });
};

/** A wooden knock with a head behind it. */
const hitKnock: Sound = (m, t, options) => {
  const how = options.how ?? 0.5;
  const to = voice(m, options, 0.3);
  blow(m, to, t, how);
  const p = vary(0.03);
  tone(m, to, 'sine', t, 610 * p, 587.3 * p, 0.12, 0.75, 0.001);
  tone(m, to, 'sine', t, 905 * p, 880 * p, 0.07, 0.4, 0.001);
  hiss(m, to, t, 'bandpass', 590, 580, 9, 0.1, 1.3, 0.001);
};

/** The thought they were having tears, and hangs in two pieces that drift apart. */
const hitTear: Sound = (m, t, options) => {
  const how = options.how ?? 0.5;
  const to = voice(m, options, 0.45);
  blow(m, to, t, how);
  for (const [from, end, peak] of [[587.3, 494, 0.2], [587.3, 698.5, 0.16], [880, 880, 0.07]]) tone(m, to, 'triangle', t + 0.004, from, end, 0.42, peak, 0.002);
  for (let k = 0; k < 4; k++) hiss(m, to, t + k * 0.019 * vary(0.3), 'bandpass', 3000 - 420 * k, 1100, 2.5, 0.045, 0.6, 0.001);
};

/** Their focus breaks. The big one: the world stops for a moment and then the voice falls out of it. */
const crack: Sound = (m, t, options) => {
  const { ctx } = m;
  const to = voice(m, options, 0.6);
  blow(m, to, t, 1);
  m.dip(t, 0.9, 0.24);
  tone(m, to, 'sine', t, 98, 30, 0.5, 0.95, 0.002);
  for (let k = 0; k < 7; k++) {
    const at = t + 0.02 + k * k * 0.006;
    chain(osc(ctx, 'triangle', hertz(86 - k * 2.5) * vary(0.02), at, 0.05), percussive(ctx, at, 0.3 - k * 0.025, 0.001, 0.055), to);
  }
  const hz = height(options.who) * 2;
  utter(m, to, t + 0.05, { hz: [hz * 1.5, hz * 0.6], vowels: ['a', 'o'], seconds: 0.55, peak: 0.6, attack: 0.02, air: 0.7 });
};

/** It goes past everybody and thins out. */
const miss: Sound = (m, t, options) => hiss(m, voice(m, options, 0.3), t, 'bandpass', 2400, 700, 2, 0.16, 0.26, 0.02);

/** A lie breaks in somebody's mind: two notes that agreed until now slide apart, and they notice. "Hm?" */
const doubt: Sound = (m, t, options) => {
  const to = voice(m, options, 0.4);
  tone(m, to, 'triangle', t, 440, 466.2, 0.45, 0.17, 0.02);
  tone(m, to, 'triangle', t, 440, 392, 0.45, 0.17, 0.02);
  const hz = height(options.who) * 1.2;
  utter(m, to, t + 0.16, { hz: [hz, hz * 1.5], vowels: ['m', 'm'], seconds: 0.26, peak: 0.6, attack: 0.03, air: 0 });
};

// --- Other people ---

/** Heavier than yours, with a heel, so you can tell them apart. */
const tread: Sound = (m, t, options) => {
  const how = options.how ?? 0.6;
  const to = voice(m, { ...options, volume: (options.volume ?? 1) * (0.45 + 0.55 * how) }, 0.12);
  const p = vary(0.07);
  tone(m, to, 'sine', t, 175 * p, 70, 0.07, 0.6);
  hiss(m, to, t, 'bandpass', 1750 * p, 900, 1.6, 0.03, 0.8);
  hiss(m, to, t + 0.07, 'bandpass', 900 * p, 600, 1, 0.05, 0.3, 0.01);
};

/** A few syllables without words. Which words they are stands on the screen. */
const say: Sound = (m, t, options) => {
  const to = voice(m, options, 0.15);
  const hz = height(options.who);
  const vowels: Vowel[] = ['a', 'e', 'o', 'i', 'u'];
  const any = (): Vowel => vowels[Math.min(4, Math.floor((vary(1) / 2) * 5))];
  const count = 3 + Math.round(vary(1));
  let at = t;
  for (let k = 0; k < count; k++) {
    const seconds = (k === count - 1 ? 0.2 : 0.12) * vary(0.2);
    const high = hz * (1.2 - 0.09 * k) * vary(0.08);
    utter(m, to, at, { hz: [high, high * 0.88], vowels: [any(), any()], seconds, peak: 0.6, attack: 0.02, air: 0.12 });
    at += seconds * 0.95;
  }
};

/** "Hey, here!" */
const call: Sound = (m, t, options) => {
  const to = voice(m, { ...options, volume: (options.volume ?? 1) * 1.5 }, 0.35);
  const hz = height(options.who) * 1.7;
  utter(m, to, t, { hz: [hz, hz * 1.25], vowels: ['e', 'i'], seconds: 0.2, peak: 0.7, attack: 0.012, air: 0.3 });
  utter(m, to, t + 0.2, { hz: [hz * 1.3, hz * 0.85], vowels: ['a', 'o'], seconds: 0.34, peak: 0.8, attack: 0.012, air: 0.3 });
};

/** How long a gun takes to settle on you. The shot belongs at the end of it. */
export const AIM = 0.8;
/** Three clicks and a whine that tightens. */
const aim: Sound = (m, t, options) => {
  const { ctx } = m;
  // A warning is no use if it can't be heard, so it carries farther than it should.
  const to = voice(m, { ...options, volume: (options.volume ?? 1) * 1.5 }, 0.08);
  const o = osc(ctx, 'sawtooth', 220, t, AIM);
  sweep(o.frequency, t, 220, 880, AIM);
  const env = gain(ctx, 0);
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(0.32, t + AIM - 0.03);
  env.gain.linearRampToValueAtTime(0.0001, t + AIM);
  chain(o, filter(ctx, 'bandpass', 1100, 1.2), env, to);
  for (const part of [0, 0.45, 0.75, 0.92]) hiss(m, to, t + AIM * part, 'bandpass', 2600, 2100, 3, 0.02, 0.9, 0.001);
};

/** Somebody goes down: knees, then the rest. */
const fall: Sound = (m, t, options) => {
  const to = voice(m, options, 0.18);
  for (const [late, peak] of [[0, 0.5], [0.2, 0.95], [0.29, 0.35]]) {
    tone(m, to, 'sine', t + late, 120 * vary(0.1), 48, 0.12, peak);
    hiss(m, to, t + late, 'lowpass', 1100, 260, 0.8, 0.12, peak * 0.8, 0.006);
  }
};

const shove: Sound = (m, t, options) => {
  const to = voice(m, options, 0.1);
  hiss(m, to, t, 'bandpass', 600, 1500, 1, 0.12, 0.55, 0.02);
  tone(m, to, 'sine', t + 0.03, 135, 58, 0.11, 0.7);
};

/** Somebody sees you: a caught breath and two notes that stand up. Always the same, so it needs no learning. */
const notice: Sound = (m, t, options) => {
  const { ctx } = m;
  const to = voice(m, options, 0.4);
  hiss(m, to, t, 'bandpass', 900, 2800, 2, 0.12, 0.55, 0.09);
  for (const [f, late] of [[293.7, 0.1], [440, 0.1], [587.3, 0.17]]) {
    const env = sustained(ctx, t + late, 0.11, 0.006, 0.12, 0.3);
    chain(osc(ctx, 'sawtooth', f, t + late, 0.45), filter(ctx, 'lowpass', 2400, 1), env, to);
  }
};

// --- Take and throw ---

/** A feeling in a third of a second, moving the way it does when you hear it in a mind. */
function felt(m: Mixer, to: AudioNode, t: number, feeling: string | null | undefined, peak: number): void {
  const say = (late: number, from: number, end: number, vowel: Vowel, seconds: number, loud = 1): void =>
    utter(m, to, t + late, { hz: [from, end], vowels: [vowel, vowel], seconds, peak: peak * loud, attack: 0.02, air: 0.3 });
  if (feeling === 'fear') for (let k = 0; k < 4; k++) say(k * 0.065, 587.3, 622.3, 'i', 0.075);
  else if (feeling === 'anger') for (let k = 0; k < 2; k++) say(k * 0.15, 82.4, 73.4, 'a', 0.17, 1.5);
  else if (feeling === 'calm') for (const hz of [293.7, 440]) tone(m, to, 'sine', t, hz, hz, 0.4, peak * 0.4, 0.09);
  else if (feeling === 'grief') say(0, 440, 293.7, 'u', 0.4);
  else if (feeling === 'longing') say(0, 293.7, 523.3, 'a', 0.36);
}

/** Drawn out of them by the left hand, and in your palm a fifth of a second later. */
const take: Sound = (m, t, options) => {
  const to = voice(m, { ...options, lean: -0.35 }, 0.16);
  const hz = height(options.who) * 1.6;
  hiss(m, to, t, 'bandpass', 420, 2300, 2, 0.21, 0.75, 0.18);
  utter(m, to, t, { hz: [hz, hz * 1.5], vowels: ['a', 'm'], seconds: 0.2, peak: 0.4, attack: 0.05, air: 0.5 });
  const palm = t + 0.2;
  tone(m, to, 'sine', palm, 190, 82, 0.1, 0.8, 0.002);
  hiss(m, to, palm, 'bandpass', 1500, 800, 1.5, 0.04, 0.6, 0.001);
  felt(m, to, palm + 0.01, options.feeling, 0.4);
};

/** The right hand lets it go, and it wants to go. */
const fling: Sound = (m, t, options) => {
  const { ctx } = m;
  const to = voice(m, { ...options, lean: 0.35 }, 0.14);
  hiss(m, to, t, 'bandpass', 1900, 1200, 1.4, 0.03, 0.8, 0.001);
  tone(m, to, 'sine', t, 230, 58, 0.13, 0.9, 0.002);
  const f = filter(ctx, 'bandpass', 600, 1.6);
  f.frequency.setValueAtTime(600, t);
  f.frequency.exponentialRampToValueAtTime(3000, t + 0.05);
  f.frequency.exponentialRampToValueAtTime(700, t + 0.24);
  chain(noise(ctx, t, 0.25), f, percussive(ctx, t, 1, 0.02, 0.25), to);
  felt(m, to, t + 0.015, options.feeling, 0.45);
};

/** It sinks into somebody, and they breathe out as somebody else. */
const soak: Sound = (m, t, options) => {
  const to = voice(m, options, 0.35);
  tone(m, to, 'sine', t, 120, 55, 0.16, 0.8, 0.003);
  hiss(m, to, t, 'lowpass', 2600, 240, 1.5, 0.32, 0.6, 0.01);
  const hz = height(options.who) * 1.5;
  utter(m, to, t + 0.03, { hz: [hz * 1.1, hz * 0.9], vowels: ['m', 'o'], seconds: 0.3, peak: 0.45, attack: 0.05, air: 0.6 });
  felt(m, to, t + 0.12, options.feeling, 0.55);
};

// --- Wire ---

/** One string, which can start slack or go slack: `from` and `end` are parts of its proper speed. */
function string(m: Mixer, to: AudioNode, t: number, midi: number, ring: number, peak: number, from = 1, end = 1): void {
  const source = plucked(m.ctx, midi, t, ring);
  const speed = source.playbackRate.value;
  source.playbackRate.setValueAtTime(speed * from, t);
  source.playbackRate.exponentialRampToValueAtTime(speed * end, t + 0.09);
  chain(source, gain(m.ctx, peak), to);
}

/** A thread pulled taut between two people. */
const tie: Sound = (m, t, options) => {
  const to = voice(m, options, 0.35);
  hiss(m, to, t, 'bandpass', 3800, 2600, 2, 0.025, 0.8, 0.001);
  string(m, to, t, 62, 0.3, 1.1, 0.62);
  string(m, to, t + 0.05, 69, 0.3, 0.8, 0.75);
  tone(m, to, 'sine', t, 150, 90, 0.08, 0.5, 0.002);
};

/** One end is you: a thicker string that rubs against its neighbor, and your own heart, twice. */
const knot: Sound = (m, t, options) => {
  const to = voice(m, options, 0.12);
  hiss(m, to, t, 'bandpass', 2200, 1200, 2, 0.04, 0.9, 0.001);
  string(m, to, t, 50, 0.35, 1.1, 0.6);
  string(m, to, t + 0.03, 52, 0.25, 0.7, 0.7);
  for (const [late, peak] of [[0.05, 0.95], [0.21, 0.65]]) tone(m, to, 'sine', t + late, 92, 46, 0.13, peak, 0.005);
};

/** It parts with a crack, and both ends fly. */
const cut: Sound = (m, t, options) => {
  const to = voice(m, options, 0.3);
  hiss(m, to, t, 'bandpass', 4200, 2000, 1.2, 0.035, 1.3, 0.001);
  string(m, to, t, 69, 0.12, 1, 1.4, 0.5);
  string(m, to, t + 0.02, 62, 0.12, 0.8, 1.2, 0.45);
};

// --- Edit ---

/** You have hold of what somebody believes. Quiet, so that nobody turns around. */
const draft: Sound = (m, t, options) => {
  const to = voice(m, options, 0.4);
  hiss(m, to, t, 'bandpass', 2800, 3600, 3, 0.16, 0.22, 0.05);
  tone(m, to, 'sine', t, 293.7, 329.6, 0.35, 0.16, 0.12);
  tone(m, to, 'sine', t, 440, 440, 0.35, 0.1, 0.12);
};

/** Doubt the other way around: two notes that disagree slide into one, and it clicks shut. */
const lie: Sound = (m, t, options) => {
  const to = voice(m, options, 0.4);
  for (const from of [392, 493.9]) {
    tone(m, to, 'triangle', t, from, 440, 0.16, 0.2, 0.01);
    tone(m, to, 'triangle', t + 0.16, 440, 440, 0.4, 0.15, 0.004);
  }
  tone(m, to, 'sine', t + 0.16, 220, 110, 0.09, 0.55, 0.002);
  hiss(m, to, t + 0.16, 'bandpass', 1500, 1000, 3, 0.03, 0.7, 0.001);
};

/** Which way the last one went. The two halves of a trade come together, and one rises as the other falls. */
let over = 1;
/** Two minds pass each other in the air: a voice leaves this head, and another moves in. */
const trade: Sound = (m, t, options) => {
  over = -over;
  const to = voice(m, options, 0.45);
  const [from, end] = over > 0 ? [293.7, 587.3] : [587.3, 293.7];
  utter(m, to, t, { hz: [from, end], vowels: over > 0 ? ['u', 'a'] : ['a', 'u'], seconds: 0.42, peak: 0.45, attack: 0.04, air: 0.5 });
  tone(m, to, 'triangle', t, from, end, 0.38, 0.16, 0.03);
  tone(m, to, 'sine', t + 0.36, 146.8, 73.4, 0.16, 0.8, 0.002);
  hiss(m, to, t + 0.36, 'bandpass', 1400, 700, 1.6, 0.05, 0.6, 0.001);
};

// --- Ride ---

/** The street rushes at you, and shuts behind you. Then a breath that isn't yours. */
const enter: Sound = (m, t, options) => {
  const to = voice(m, options, 0.2);
  hiss(m, to, t, 'bandpass', 380, 3400, 1.2, 0.2, 0.95, 0.17);
  tone(m, to, 'sine', t, 110, 330, 0.2, 0.35, 0.1);
  tone(m, to, 'sine', t + 0.2, 130, 40, 0.2, 1, 0.003);
  hiss(m, to, t + 0.2, 'lowpass', 900, 180, 1, 0.12, 0.8, 0.002);
  const hz = height(options.who) * 1.2;
  utter(m, to, t + 0.36, { hz: [hz, hz * 0.9], vowels: ['m', 'm'], seconds: 0.3, peak: 0.35, attack: 0.1, air: 1.5 });
};

/** Back in your own skin, all at once. */
const leave: Sound = (m, t, options) => {
  const to = voice(m, options, 0.2);
  hiss(m, to, t, 'bandpass', 3400, 420, 1.2, 0.16, 0.9, 0.004);
  tone(m, to, 'sine', t, 330, 110, 0.14, 0.4, 0.004);
  tone(m, to, 'sine', t + 0.13, 150, 50, 0.13, 0.9, 0.002);
  hiss(m, to, t + 0.2, 'bandpass', 900, 2400, 1.6, 0.2, 0.35, 0.14);
};

/** Hands that move without being asked: cloth, and a string that jerks. */
const twitch: Sound = (m, t, options) => {
  const to = voice(m, options, 0.15);
  for (const late of [0, 0.075]) {
    string(m, to, t + late, late === 0 ? 57 : 62, 0.08, 0.9, 1.35, 0.95);
    hiss(m, to, t + late, 'bandpass', 1500 * vary(0.1), 800, 1.4, 0.04, 0.8, 0.001);
  }
};

/** "Mm-mm." The mind stays shut, and your push comes back to you. */
const refuse: Sound = (m, t, options) => {
  const to = voice(m, options, 0.15);
  const hz = height(options.who) * 1.3;
  [1, 0.84].forEach((down, k) => {
    const at = t + k * 0.13;
    tone(m, to, 'sine', at, 200 * down, 120 * down, 0.08, 0.8, 0.002);
    utter(m, to, at, { hz: [hz * down, hz * down * 0.95], vowels: ['m', 'm'], seconds: 0.12, peak: 0.6, attack: 0.012, air: 0 });
  });
};

// --- Losing it and playing it back ---

/** A mind crumbles in your hand like dry plaster, and then there is nothing there, for you either. */
const forget: Sound = (m, t, options) => {
  const to = voice(m, options, 0.35);
  utter(m, to, t, { hz: [293.7, 146.8], vowels: ['a', 'm'], seconds: 0.5, peak: 0.4, attack: 0.02, air: 1.2 });
  // The crumbs fall farther apart as they run out.
  for (let k = 0; k < 14; k++) hiss(m, to, t + 0.03 + (k / 14) ** 1.6 * 0.7, 'bandpass', 2600 * vary(0.35), 1100, 3, 0.035, 1.1 * (1 - k / 17), 0.001);
  [74, 69, 65, 62].forEach((midi, k) => string(m, to, t + 0.06 + k * 0.11 + k * k * 0.02, midi, 0.1, 0.55 - k * 0.09, 1, 0.94));
  tone(m, to, 'sine', t + 0.62, 98, 36.7, 0.7, 0.9, 0.03);
  hiss(m, to, t + 0.6, 'lowpass', 700, 130, 0.7, 0.9, 0.5, 0.2);
};

/** Notes that run backward: each swells up and is cut off where it should have begun. */
function backward(m: Mixer, to: AudioNode, t: number, hz: number, seconds: number, peak: number): void {
  const env = gain(m.ctx, 0);
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(peak, t + seconds);
  env.gain.linearRampToValueAtTime(0, t + seconds + 0.012);
  chain(osc(m.ctx, 'triangle', hz, t, seconds), env, to);
}

/** The street winds back five seconds, and catches. */
const echo: Sound = (m, t, options) => {
  const to = voice(m, options, 0.4);
  [587.3, 523.3, 440, 293.7].forEach((hz, k) => backward(m, to, t + k * 0.11, hz, 0.13, 0.4));
  hiss(m, to, t, 'bandpass', 700, 3600, 1.4, 0.46, 0.6, 0.42);
  tone(m, to, 'sine', t + 0.46, 160, 73.4, 0.16, 0.9, 0.002);
  for (const late of [0.46, 0.6, 0.74]) tone(m, to, 'sine', t + late, 587.3, 587.3, 0.2, 0.3 - (late - 0.46) * 0.7, 0.002);
};

/** The echo runs out, and your fingers are yours again. */
const faded: Sound = (m, t, options) => {
  const to = voice(m, options, 0.3);
  [440, 587.3].forEach((hz, k) => tone(m, to, 'sine', t + k * 0.09, hz, hz, 0.24, 0.22, 0.004));
  hiss(m, to, t, 'bandpass', 3000, 800, 1.4, 0.22, 0.5, 0.01);
  tone(m, to, 'sine', t + 0.2, 170, 80, 0.1, 0.9, 0.002);
  hiss(m, to, t + 0.2, 'bandpass', 1300, 900, 1.6, 0.035, 0.7, 0.001);
};

/** The stolen memory wakes: a child's two notes, sung by three throats that don't quite agree. */
const cry: Sound = (m, t, options) => {
  const to = voice(m, options, 0.6);
  for (const [off, late] of [[1, 0], [1.012, 0.05], [0.5, 0.09]]) {
    tone(m, to, 'triangle', t + late, 698.5 * off, 880 * off, 0.4, 0.3, 0.05);
    tone(m, to, 'triangle', t + late + 0.36, 880 * off, 587.3 * off, 0.9, 0.3, 0.05);
  }
};

/** A cast that finds nobody. One that fell short goes on a little, and sinks. */
const fizzle: Sound = (m, t, options) => {
  const to = voice(m, options, 0.2);
  const short = (options.how ?? 0) >= 1;
  hiss(m, to, t, 'bandpass', 2400, short ? 380 : 900, 1.5, short ? 0.36 : 0.14, 0.7, 0.006);
  tone(m, to, 'triangle', t, 329.6, short ? 146.8 : 246.9, short ? 0.32 : 0.12, 0.3, 0.006);
};

// --- The Listener, the crowd and the drone ---

/** They heard that. A small bowl, struck once, whose two notes turn slowly around each other. */
const ring: Sound = (m, t, options) => {
  const to = voice(m, options, 0.55);
  for (const [hz, peak, seconds] of [[880, 0.4, 1.1], [884, 0.3, 1.1], [2434, 0.16, 0.35], [4720, 0.07, 0.12]]) tone(m, to, 'sine', t, hz, hz, seconds, peak, 0.002);
  hiss(m, to, t, 'bandpass', 3200, 2400, 3, 0.02, 0.5, 0.001);
};

/** A palm on your forehead. The world goes, and what is left is your own blood. */
const hush: Sound = (m, t, options) => {
  const to = voice(m, options, 0.1);
  if (!options.who) m.smother(t + 0.05, 3.6);
  hiss(m, to, t, 'lowpass', 1500, 240, 1, 0.3, 0.9, 0.05);
  utter(m, to, t, { hz: [146.8, 110], vowels: ['u', 'm'], seconds: 0.7, peak: 0.5, attack: 0.12, air: 1.2 });
  for (let k = 0; k < 4; k++) {
    for (const [late, peak] of [[0, 1.5], [0.17, 1]]) tone(m, to, 'sine', t + 0.55 + k * 0.82 + late, 98, 55, 0.16, options.who ? 0.2 : peak, 0.008);
  }
};

/** Somebody in a crowd who happens to hum, just then. Each has a note of the same chord. */
const cover: Sound = (m, t, options) => {
  const who = Math.abs(options.who ?? 1);
  const hz = [146.8, 220, 293.7, 349.2][who % 4];
  const seconds = 0.85;
  utter(m, voice(m, options, 0.4), t + (who % 3) * 0.04, { hz: [hz * vary(0.01), hz], vowels: ['m', who % 2 ? 'o' : 'm'], seconds, peak: 0.45, attack: 0.12, air: 0.25 });
};

/** Paper, bamboo and speed, straight into you. */
const ram: Sound = (m, t, options) => {
  const to = voice(m, options, 0.2);
  tone(m, to, 'sine', t, 170, 48, 0.17, 1.2, 0.002);
  hiss(m, to, t, 'bandpass', 1900, 900, 1, 0.06, 1.3, 0.001);
  for (const late of [0.03, 0.065, 0.11, 0.17]) hiss(m, to, t + late * vary(0.15), 'bandpass', 3400 * vary(0.25), 1900, 1.6, 0.045, 0.9 - late * 3, 0.001);
  string(m, to, t + 0.01, 45, 0.08, 1, 1.2, 0.8);
};

/** Sheet metal against a body: the body low, the metal after it, and something loose inside. */
const bump: Sound = (m, t, options) => {
  const how = Math.min(1, options.how ?? 0.7), to = voice(m, { ...options, volume: (options.volume ?? 1) * (0.5 + 0.5 * how) }, 0.25);
  tone(m, to, 'sine', t, 118, 38, 0.24, 1.5, 0.002);
  hiss(m, to, t, 'lowpass', 900, 220, 0.8, 0.09, 1.4, 0.001);
  for (const [hz, long, peak] of [[212, 0.22, 0.34], [347, 0.16, 0.22], [561, 0.1, 0.14]] as const) tone(m, to, 'triangle', t + 0.004, hz * vary(0.05), hz * 0.96, long, peak, 0.001);
  for (const late of [0.07, 0.13, 0.21]) hiss(m, to, t + late * vary(0.2), 'bandpass', 2600 * vary(0.2), 1700, 2.2, 0.03, 0.32, 0.001);
};

/** A flock takes off: claps of wings that overlap, close together at first, and then only air. */
const flock: Sound = (m, t, options) => {
  const how = Math.min(1, options.how ?? 0.7), to = voice(m, options, 0.3), many = Math.round(4 + how * 7);
  for (let i = 0; i < many; i++) {
    const from = t + (i / many) ** 1.3 * 0.55 * vary(0.2), beat = 0.088 * vary(0.14);
    for (let k = 0; k < 7; k++) hiss(m, to, from + k * beat * (1 + k * 0.03), 'bandpass', 1500 * vary(0.25), 620, 0.9, 0.055, (0.5 / (1 + k * 0.3)) * (0.5 + 0.5 * how), 0.004);
  }
  // Here and there one coos.
  for (const late of [0.12, 0.5]) tone(m, to, 'sine', t + late * vary(0.3), 420 * vary(0.1), 330, 0.12, 0.05, 0.02);
};

/** The wire carries it: a string bends under the load, and whoever is on the end feels it. */
const share: Sound = (m, t, options) => {
  const to = voice(m, options, 0.3);
  string(m, to, t, 57, 0.3, 1, 0.8, 1.12);
  string(m, to, t + 0.02, 58, 0.2, 0.55, 0.8, 1.1);
  tone(m, to, 'sine', t + 0.1, 150, 52, 0.15, 1, 0.002);
  const hz = height(options.who) * 1.7;
  utter(m, to, t + 0.11, { hz: [hz * 1.25, hz], vowels: ['e', 'a'], seconds: 0.2, peak: 0.5, attack: 0.01, air: 0.8 });
};

// --- Things to have ---

const rolled = (m: Mixer, to: AudioNode, t: number, notes: readonly number[], every: number, peak: number): void =>
  notes.forEach((midi, k) => string(m, to, t + k * every, midi, 0.7, peak));

/** A kit comes off its stand: wood lets go, and it is in tune with your hands. */
const pick: Sound = (m, t, options) => {
  const to = voice(m, options, 0.25);
  hiss(m, to, t, 'bandpass', 1400, 900, 2, 0.04, 0.8, 0.001);
  tone(m, to, 'sine', t, 180, 95, 0.08, 0.6, 0.002);
  rolled(m, to, t + 0.05, [50, 57, 62], 0.045, 0.7);
};

/** A clasp gives, and an empty shell rolls on the stones. Lifted for a moment, it stays in the hand. */
const helmet: Sound = (m, t, options) => {
  const to = voice(m, options, 0.35);
  hiss(m, to, t, 'bandpass', 3400, 2400, 4, 0.025, 0.9, 0.001);
  if ((options.how ?? 1) < 1) return hiss(m, to, t + 0.09, 'bandpass', 1500, 900, 2, 0.04, 0.6, 0.001);
  [0.24, 0.4, 0.5, 0.57].forEach((late, k) => {
    tone(m, to, 'triangle', t + late, 587.3 * vary(0.02), 523.3, 0.09, 0.5 - k * 0.1, 0.001);
    hiss(m, to, t + late, 'bandpass', 1300, 800, 2, 0.04, 0.7 - k * 0.14, 0.001);
  });
};

/** It slips out of your arms: a heavy thing in a wooden case. */
const drop: Sound = (m, t, options) => {
  const to = voice(m, options, 0.3);
  tone(m, to, 'sine', t, 130, 49, 0.18, 1, 0.002);
  hiss(m, to, t, 'bandpass', 900, 500, 1.4, 0.07, 0.8, 0.001);
  string(m, to, t + 0.01, 45, 0.2, 0.7, 1, 0.94);
  string(m, to, t + 0.05, 57, 0.2, 0.35, 1, 0.94);
};

/** A dial turns one notch, and other people wait in the plaza. */
const post: Sound = (m, t, options) => {
  const to = voice(m, options, 0.25);
  for (const late of [0, 0.07]) hiss(m, to, t + late, 'bandpass', 2100, 1500, 3, 0.025, 0.8, 0.001);
  tone(m, to, 'sine', t + 0.07, 440, 440, 0.3, 0.3, 0.003);
  tone(m, to, 'sine', t + 0.07, 659.3, 659.3, 0.22, 0.15, 0.003);
};

/** What you came for. The same, and it goes on climbing. */
const prize: Sound = (m, t, options) => {
  const to = voice(m, options, 0.4);
  hiss(m, to, t, 'bandpass', 900, 2600, 2, 0.09, 0.6, 0.02);
  tone(m, to, 'sine', t + 0.04, 146.8, 73.4, 0.3, 0.7, 0.003);
  rolled(m, to, t + 0.05, [57, 62, 69, 74, 76], 0.055, 0.65);
};

/** Out with it: the climb from Nobody Home Upstairs, and this time it arrives. */
const win: Sound = (m, t, options) => {
  const { ctx } = m;
  const to = voice(m, options, 0.5);
  const brass = (late: number, notes: readonly number[], seconds: number, peak: number): void => {
    const lp = filter(ctx, 'lowpass', 400, 1);
    sweep(lp.frequency, t + late, 400, 3200, 0.12);
    for (const midi of notes) {
      for (const cents of [-8, 8]) {
        const o = osc(ctx, 'sawtooth', hertz(midi), t + late, seconds + 0.4);
        o.detune.value = cents;
        o.connect(lp);
      }
    }
    chain(lp, sustained(ctx, t + late, peak, 0.03, seconds, 0.4), to);
  };
  for (const [late, chord, seconds] of [[0, [38, 50, 57, 62], 0.7], [0.84, [34, 46, 58, 62], 0.35], [1.26, [38, 50, 57, 62, 64], 0.9]] as const) brass(late, chord, seconds, 0.07);
  for (const [late, midi, seconds] of [[0, 74, 0.3], [0.42, 76, 0.08], [0.56, 77, 0.2], [0.84, 79, 0.3], [1.26, 81, 1]]) brass(late, [midi], seconds, 0.13);
  for (const late of [0, 1.26]) tone(m, to, 'sine', t + late, 98, 36.7, 0.5, 0.7, 0.004);
};

/** Everybody fills their lungs. */
const breath: Sound = (m, t, options) => {
  const to = voice(m, options, 0.4);
  hiss(m, to, t, 'bandpass', 500, 2600, 1.2, 1.1, 0.7, 0.9);
  for (const hz of [146.8, 220, 293.7]) tone(m, to, 'triangle', t, hz * 0.99, hz, 1.2, 0.12, 1);
};

/** One chord out of every mouth. Each mouth is a happening of its own, so more of them are louder. */
const shout: Sound = (m, t, options) => {
  const who = Math.abs(options.who ?? 0);
  const to = voice(m, options, 0.6);
  const hz = [146.8, 220, 293.7, 174.6, 349.2][who % 5];
  utter(m, to, t, { hz: [hz * 1.03, hz * 0.97], vowels: ['a', 'o'], seconds: 0.8, peak: 0.9, attack: 0.008, air: 0.5 });
  if (who === 0) {
    tone(m, to, 'sine', t, 98, 36, 0.5, 1.4, 0.003);
    hiss(m, to, t, 'lowpass', 2600, 200, 0.8, 0.5, 1, 0.002);
  }
};

/** The mix: how loud each sound is against the others, after hearing them one by one. */
const mixed = (level: number, sound: Sound): Sound => (m, t, options) => sound(m, t, { ...options, volume: (options.volume ?? 1) * level });

/** What the listening page switches between. The game plays what TASTE says. */
export const CASTS = { word: mixed(1.5, castWord), string: mixed(0.55, castString), snap: mixed(1.25, castSnap) };
export const HITS = { gasp: hitGasp, knock: hitKnock, tear: hitTear };
export type CastName = keyof typeof CASTS;
export type HitName = keyof typeof HITS;
export const TASTE: { cast: CastName; hit: HitName } = { cast: 'word', hit: 'gasp' };

/** A fist on a front door, three times. */
const knock: Sound = (m, t, options) => {
  const to = voice(m, options, 1);
  for (const [i, late] of [0, 0.21, 0.43].entries()) {
    const at = t + late * vary(0.05);
    tone(m, to, 'sine', at, 128 - i * 4, 74, 0.13, 0.9, 0.002);
    hiss(m, to, at, 'bandpass', 560, 330, 1.2, 0.07, 0.8, 0.001);
  }
};
/** The lock bursts, the leaf flies in and lands flat, and what the frame was made of comes after it. */
const breach: Sound = (m, t, options) => {
  const to = voice(m, options, 1);
  tone(m, to, 'sine', t, 104, 31, 0.5, 1.3, 0.001);
  hiss(m, to, t, 'lowpass', 5200, 300, 0.8, 0.2, 1.5, 0.001);
  for (const hz of [1870, 2630, 4010]) tone(m, to, 'square', t + 0.006, hz * vary(0.04), hz * 0.96, 0.05, 0.09, 0.001);
  for (let i = 0; i < 9; i++) hiss(m, to, t + 0.02 + i * 0.026 * vary(0.5), 'bandpass', 1500 * vary(0.4), 800, 5, 0.035, 0.75 - i * 0.05, 0.001);
  // Flat on the boards.
  tone(m, to, 'sine', t + 0.4, 82, 36, 0.3, 1.1, 0.002);
  hiss(m, to, t + 0.4, 'lowpass', 1500, 140, 0.7, 0.22, 1, 0.002);
  for (let i = 0; i < 8; i++) hiss(m, to, t + 0.5 + i * 0.09 * vary(0.5), 'bandpass', 2300 * vary(0.5), 1400, 6, 0.03, 0.24, 0.001);
};
/** What is left in your ears after a bang: a high tone that fades, and your own blood. */
const ringing: Sound = (m, t, options) => {
  const to = voice(m, options, 1);
  tone(m, to, 'sine', t, 4186, 4120, 6.5, 0.07, 0.05);
  tone(m, to, 'sine', t, 4699, 4640, 5, 0.03, 0.05);
  for (let i = 0; i < 5; i++) {
    tone(m, to, 'sine', t + 0.5 + i * 0.95, 58, 41, 0.2, 0.5 - i * 0.07, 0.01);
    tone(m, to, 'sine', t + 0.74 + i * 0.95, 52, 39, 0.16, 0.32 - i * 0.05, 0.01);
  }
};

export const SOUNDS = {
  knock, ringing, breach,
  step: mixed(1.7, step), jump: mixed(1.8, jump), land: mixed(1.5, land), dash, soar, sink, climb: mixed(1.3, climb), splash: mixed(1.3, splash), stroke: mixed(1.1, stroke), haul, hurt: mixed(1.2, hurt), out, crash, strain, back: mixed(0.8, back),
  listen, unlisten: mixed(2.2, unlisten), door: mixed(1.4, door), locked, ding: mixed(0.8, ding), lift,
  cast: (m, t, options) => CASTS[TASTE.cast](m, t, options),
  jab: (m, t, options) => HITS[TASTE.hit](m, t, options),
  crack, miss: mixed(2.4, miss), doubt: mixed(0.8, doubt), tread: mixed(1.4, tread), say: mixed(0.6, say), call: mixed(0.75, call),
  aim, fall: mixed(0.8, fall), shove, notice,
  take, throw: mixed(1.3, fling), soak, tie: mixed(0.75, tie), knot: mixed(0.65, knot), cut: mixed(0.9, cut), draft, lie, trade,
  enter: mixed(0.8, enter), leave, twitch: mixed(0.75, twitch), refuse, pick: mixed(0.55, pick), prize: mixed(0.6, prize), win,
  forget: mixed(0.7, forget), echo: mixed(0.75, echo), faded, fizzle: mixed(1.5, fizzle), empty: mixed(1.5, fizzle), cry, ring, hush, cover, ram, bump, flock: mixed(0.7, flock), share: mixed(0.8, share), helmet, drop, post, thing: mixed(0.55, draft),
  whom: mixed(0.8, tie), wish: mixed(0.8, lie), wont: refuse, wonder: mixed(0.6, doubt), dream: draft, send: mixed(1.1, fling), shatter: mixed(1.2, doubt), unmade: mixed(0.7, faded), join: mixed(0.7, cover), unjoin: mixed(0.8, cut), order: mixed(0.6, tie), breath, shout, keys: mixed(0.7, helmet),
  ...GUNS, ...LUCID, ...RIVAL, ...VIVID, ...POLICE, ...RACE, ...FINDS,
} satisfies Record<string, Sound>;
export type SoundName = keyof typeof SOUNDS;
