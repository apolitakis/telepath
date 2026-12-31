import type { Instrument } from './song.ts';
import { chain, distort, filter, gain, hertz, mouth, noise, osc, percussive, plucked, sustained, sweep, vary, type Ctx, type Vowel } from './synth.ts';

/** Where a track's notes go. `pumped` ducks under every kick. */
export interface Stems {
  ctx: Ctx;
  dry: GainNode;
  pumped: GainNode;
  reverb: AudioNode;
}

export function createStems(ctx: Ctx, out: AudioNode, reverb: AudioNode): Stems {
  const dry = gain(ctx, 1);
  const pumped = gain(ctx, 1);
  dry.connect(out);
  pumped.connect(out);
  // The reverb goes through a gain of its own, so a track that fades out takes its echo along.
  const wet = gain(ctx, 1);
  chain(pumped, gain(ctx, 0.35), wet);
  wet.connect(reverb);
  return { ctx, dry, pumped, reverb: wet };
}

const leaning = (ctx: Ctx, pan: number, to: AudioNode): StereoPannerNode => {
  const node = ctx.createStereoPanner();
  node.pan.value = pan;
  node.connect(to);
  return node;
};

function pump(s: Stems, t: number, deep: number, seconds: number): void {
  s.pumped.gain.setValueAtTime(1 - deep, t);
  s.pumped.gain.linearRampToValueAtTime(1, t + seconds);
}

// --- Drums ---

export const kick: Instrument = (s, t, { v }) => {
  const { ctx, dry } = s;
  const o = osc(ctx, 'sine', 165, t, 0.36);
  o.frequency.setValueAtTime(165, t);
  o.frequency.exponentialRampToValueAtTime(62, t + 0.05);
  o.frequency.exponentialRampToValueAtTime(43.65, t + 0.16);
  chain(o, distort(ctx, 1.6), percussive(ctx, t, 0.7 * v, 0.002, 0.3), dry);
  chain(noise(ctx, t, 0.012), filter(ctx, 'bandpass', 3400, 0.8), percussive(ctx, t, 0.22 * v, 0.001, 0.014), dry);
  pump(s, t, 0.6 * Math.min(1, v), 0.24);
};

export const clap: Instrument = ({ ctx, dry, reverb }, t, { v }) => {
  const tone = filter(ctx, 'bandpass', 1450, 1.3);
  tone.connect(dry);
  chain(tone, gain(ctx, 0.35), reverb);
  [0, 0.011, 0.023].forEach((late, i) => {
    chain(noise(ctx, t + late, 0.15), percussive(ctx, t + late, 0.42 * v, 0.001, i === 2 ? 0.16 : 0.012), tone);
  });
};

export const snare: Instrument = ({ ctx, dry }, t, { v }) => {
  chain(noise(ctx, t, 0.14), filter(ctx, 'bandpass', 2100, 0.8), percussive(ctx, t, 0.4 * v, 0.002, 0.13), dry);
  const o = osc(ctx, 'triangle', 210, t, 0.09);
  sweep(o.frequency, t, 210, 130, 0.07);
  chain(o, percussive(ctx, t, 0.3 * v, 0.002, 0.09), dry);
};

/** A stick across the rim: dry and wooden. */
export const rim: Instrument = ({ ctx, dry, reverb }, t, { v }) => {
  const env = percussive(ctx, t, 0.34 * v, 0.001, 0.05);
  chain(osc(ctx, 'triangle', 820, t, 0.05), env, dry);
  chain(osc(ctx, 'sine', 1240, t, 0.03), env);
  chain(env, gain(ctx, 0.3), reverb);
};

const hiss = (seconds: number, hz: number, level: number, attack = 0.001): Instrument => ({ ctx, dry }, t, { v }) =>
  chain(noise(ctx, t, seconds), filter(ctx, 'highpass', hz), percussive(ctx, t, level * v * vary(0.12), attack, seconds), dry);
export const hat = hiss(0.04, 7800, 0.16);
export const openHat = hiss(0.17, 7400, 0.15);
/** Seeds in a gourd: they take a moment to land. */
export const shaker = hiss(0.075, 5200, 0.13, 0.018);
/** Air and no pitch. */
export const wash = hiss(0.28, 6800, 0.08, 0.002);

/** A palm on skin. It bends down as the skin lets go. */
const skin = (hz: number, seconds: number, pan: number, slap: number): Instrument => ({ ctx, dry, reverb }, t, { v }) => {
  const out = leaning(ctx, pan, dry);
  const o = osc(ctx, 'sine', hz * 1.35, t, seconds);
  o.frequency.setValueAtTime(hz * 1.35 * vary(0.015), t);
  o.frequency.exponentialRampToValueAtTime(hz, t + 0.035);
  const env = percussive(ctx, t, 0.36 * v, 0.002, seconds);
  chain(o, env, out);
  chain(env, gain(ctx, 0.25), reverb);
  chain(noise(ctx, t, 0.03), filter(ctx, 'bandpass', hz * 5, 1.2), percussive(ctx, t, slap * v, 0.001, 0.03), out);
};
export const highSkin = skin(294, 0.17, 0.25, 0.35);
export const lowSkin = skin(196, 0.26, -0.25, 0.22);
export const slapSkin = skin(330, 0.06, 0.25, 0.8);
export const deepSkin = skin(73.4, 0.42, 0, 0.3);

/** Two sticks of hard wood. */
export const wood: Instrument = ({ ctx, dry, reverb }, t, { v }) => {
  const env = percussive(ctx, t, 0.2 * v, 0.001, 0.09);
  chain(osc(ctx, 'sine', 1174.7, t, 0.09), env, leaning(ctx, -0.35, dry));
  chain(env, gain(ctx, 0.5), reverb);
};

// --- Drums made with a mouth ---

export const boom: Instrument = (s, t, { v }) => {
  const { ctx, dry } = s;
  const o = osc(ctx, 'sine', 130, t, 0.3);
  sweep(o.frequency, t, 130, 52, 0.09);
  chain(o, distort(ctx, 1.4), percussive(ctx, t, 0.72 * v, 0.004, 0.28), dry);
  // The lips let go.
  chain(noise(ctx, t, 0.05), filter(ctx, 'lowpass', 700, 2), percussive(ctx, t, 0.5 * v, 0.002, 0.05), dry);
  pump(s, t, 0.5 * Math.min(1, v), 0.22);
};
export const ka: Instrument = ({ ctx, dry, reverb }, t, { v }) => {
  const env = percussive(ctx, t, 0.75 * v, 0.001, 0.11);
  mouth(ctx, noise(ctx, t, 0.12), 'a', env, 3);
  chain(noise(ctx, t, 0.02), filter(ctx, 'bandpass', 2700, 1.2), percussive(ctx, t, 0.5 * v, 0.001, 0.022), env);
  env.connect(dry);
  chain(env, gain(ctx, 0.4), reverb);
};
export const tss: Instrument = ({ ctx, dry }, t, { v }) =>
  chain(noise(ctx, t, 0.07), filter(ctx, 'bandpass', 6900, 2.2), percussive(ctx, t, 0.5 * v * vary(0.15), 0.004, 0.065), dry);
/** A drawn breath, all of `seconds` long. */
export const breathIn: Instrument = ({ ctx, dry, reverb }, t, { v, seconds }) => {
  const env = gain(ctx, 0);
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(0.3 * v, t + seconds * 0.85);
  env.gain.linearRampToValueAtTime(0.0001, t + seconds);
  const f = filter(ctx, 'bandpass', 900, 1.4);
  sweep(f.frequency, t, 900, 2600, seconds);
  chain(noise(ctx, t, seconds), f, env, dry);
  chain(env, gain(ctx, 0.5), reverb);
};
let side = 1;
/** Somebody whispers a syllable, now on one side and now on the other. */
export const whisper: Instrument = ({ ctx, dry, reverb }, t, { v }) => {
  side = -side;
  const vowel = (['e', 'i', 'a', 'u'] as const)[Math.floor(Math.abs(vary(1)) * 1.99)];
  const env = percussive(ctx, t, 1.5 * v, 0.012, 0.11);
  mouth(ctx, noise(ctx, t, 0.12), vowel, env, 5);
  env.connect(leaning(ctx, side * 0.75, dry));
  chain(env, gain(ctx, 0.5), reverb);
};

// --- Low ---

/** A round finger on a thick string. */
export const roundBass: Instrument = ({ ctx, pumped }, t, { midi, seconds, v, open, accent, slideTo }) => {
  const long = Math.max(0.08, seconds * 0.92);
  const lp = filter(ctx, 'lowpass', 260 + 520 * open, 2);
  sweep(lp.frequency, t, (accent ? 1500 : 850) * (0.6 + open), 240 + 420 * open, 0.14);
  const env = sustained(ctx, t, (accent ? 0.52 : 0.42) * v, 0.006, Math.max(0.01, long - 0.05), 0.06);
  for (const [type, level] of [['triangle', 1], ['sawtooth', 0.22]] as const) {
    const o = osc(ctx, type, hertz(midi[0]), t, long + 0.05);
    if (slideTo !== undefined) {
      o.frequency.setValueAtTime(hertz(midi[0]), t + long * 0.55);
      o.frequency.exponentialRampToValueAtTime(hertz(slideTo), t + long);
    }
    chain(o, gain(ctx, level), lp);
  }
  chain(lp, env, pumped);
};

/** Three saws that drift against each other. */
export const wideBass: Instrument = ({ ctx, pumped }, t, { midi, seconds, v, open, accent, slideTo }) => {
  const long = seconds * 0.95;
  const lp = filter(ctx, 'lowpass', 300, 3);
  const base = 220 + 750 * open;
  lp.frequency.setValueAtTime(base, t);
  lp.frequency.linearRampToValueAtTime(base * (accent ? 1.9 : 1.3), t + long * 0.6);
  for (const cents of [-15, 0, 13]) {
    const o = osc(ctx, 'sawtooth', hertz(midi[0]), t, long);
    o.detune.value = cents;
    if (slideTo !== undefined) {
      o.frequency.setValueAtTime(hertz(midi[0]), t + long * 0.7);
      o.frequency.exponentialRampToValueAtTime(hertz(slideTo), t + long);
    }
    o.connect(lp);
  }
  const env = sustained(ctx, t, (accent ? 0.17 : 0.13) * v, 0.01, Math.max(0.01, long - 0.05), 0.04);
  chain(lp, env, pumped);
  chain(osc(ctx, 'sine', hertz(midi[0]), t, long), gain(ctx, 1.3), env);
};

/** "Dm": a chest and closed lips. */
export const chestBass: Instrument = ({ ctx, pumped }, t, { midi, seconds, v, open, accent }) => {
  const long = Math.max(0.12, seconds * 0.9);
  const o = osc(ctx, 'sawtooth', hertz(midi[0]), t, long + 0.05);
  o.frequency.setValueAtTime(hertz(midi[0]) * 0.92, t);
  o.frequency.exponentialRampToValueAtTime(hertz(midi[0]), t + 0.04);
  const env = sustained(ctx, t, (accent ? 0.42 : 0.33) * v, 0.012, Math.max(0.01, long - 0.07), 0.07);
  chain(o, filter(ctx, 'lowpass', 190 + 160 * open, 1), env);
  // The mouth opens for a moment at the start.
  const word = percussive(ctx, t, 0.35 + 0.5 * open, 0.006, 0.13);
  mouth(ctx, o, 'o', word, 5);
  word.connect(env);
  env.connect(pumped);
};

export const deep: Instrument = ({ ctx, pumped }, t, { midi, seconds, v }) =>
  chain(osc(ctx, 'sine', hertz(midi[0]), t, seconds), sustained(ctx, t, 0.32 * v, 0.02, Math.max(seconds - 0.1, 0.01), 0.08), pumped);

// --- Chords ---

const saws = (ctx: Ctx, midi: readonly number[], t: number, seconds: number, cents: readonly number[], to: AudioNode): OscillatorNode[] =>
  midi.flatMap((n) => cents.map((c) => {
    const o = osc(ctx, 'sawtooth', hertz(n), t, seconds);
    o.detune.value = c;
    o.connect(to);
    return o;
  }));

/** Warm air under everything. */
export const pad: Instrument = ({ ctx, pumped }, t, { midi, seconds, v, open }) => {
  const lp = filter(ctx, 'lowpass', 650 + 1500 * open, 0.6);
  saws(ctx, midi, t, seconds + 0.9, [-8, 8], lp);
  chain(lp, sustained(ctx, t, 0.036 * v, 0.6, Math.max(seconds - 0.6, 0.1), 0.8), pumped);
};

/** A chord breathed out: noise through the notes. */
export const airPad: Instrument = (s, t, n) => {
  pad(s, t, { ...n, v: n.v * 0.6 });
  const { ctx, pumped, reverb } = s;
  const env = gain(ctx, 0);
  env.gain.setValueAtTime(0.0001, t);
  env.gain.linearRampToValueAtTime(0.42 * n.v, t + n.seconds * 0.35);
  env.gain.linearRampToValueAtTime(0.0001, t + n.seconds * 0.95);
  const air = noise(ctx, t, n.seconds);
  for (const midi of n.midi) chain(air, filter(ctx, 'bandpass', hertz(midi + 24), 26), env);
  env.connect(pumped);
  chain(env, gain(ctx, 0.5), reverb);
};

/** A small organ, struck and let go. */
export const organ: Instrument = ({ ctx, pumped, reverb }, t, { midi, seconds, v, open }) => {
  const env = sustained(ctx, t, 0.055 * v, 0.004, Math.min(0.2, seconds * 0.5), 0.05);
  for (const n of midi) {
    for (const [times, level] of [[1, 1], [2, 0.7], [3, 0.5 * open], [4, 0.35 * open]]) {
      if (level > 0) chain(osc(ctx, 'sine', hertz(n) * times, t, 0.3), gain(ctx, level), env);
    }
  }
  env.connect(pumped);
  chain(env, gain(ctx, 0.35), reverb);
};

/** A bright stab, chopped off. */
export const stab: Instrument = ({ ctx, pumped, reverb }, t, { midi, v, open }) => {
  const lp = filter(ctx, 'lowpass', 2600, 2);
  sweep(lp.frequency, t, 1800 + 2400 * open, 520, 0.17);
  saws(ctx, midi, t, 0.22, [-7, 7], lp);
  const env = percussive(ctx, t, 0.085 * v, 0.003, 0.22);
  chain(lp, env, pumped);
  chain(env, gain(ctx, 0.3), reverb);
};

/** People holding a chord on one vowel. */
const choir = (vowel: Vowel, level: number, attack: number, fall: number): Instrument => ({ ctx, pumped, reverb }, t, { midi, seconds, v }) => {
  const sung = gain(ctx, 1);
  const voices = saws(ctx, midi, t, seconds + fall, [-9, 6], sung);
  const depth = gain(ctx, 11);
  chain(osc(ctx, 'sine', 4.9 * vary(0.08), t, seconds + fall), depth);
  for (const o of voices) depth.connect(o.detune);
  const env = sustained(ctx, t, level * v, attack, Math.max(seconds - attack - fall * 0.4, 0.02), fall);
  mouth(ctx, sung, vowel, env);
  chain(sung, filter(ctx, 'lowpass', 300, 0.7), gain(ctx, 0.35), env);
  env.connect(pumped);
  chain(env, gain(ctx, 0.5), reverb);
};
export const humming = choir('m', 0.11, 0.7, 0.9);
export const singing = choir('a', 0.055, 0.35, 0.7);
/** Short and all together. */
export const shout = choir('e', 0.085, 0.012, 0.09);

// --- Notes ---

/** Nylon strings, a chord rolled quickly or a single note. */
const strings = (ring: number, level: number): Instrument => ({ ctx, pumped, reverb }, t, { midi, v, open }) => {
  midi.forEach((n, i) => {
    const env = gain(ctx, level * v);
    chain(plucked(ctx, n, t + i * 0.014, ring), filter(ctx, 'lowpass', 1900 + 3600 * open, 0.6), env, leaning(ctx, 0.3, pumped));
    chain(env, gain(ctx, 0.35), reverb);
  });
};
export const nylon = strings(0.8, 1);
/** The same strings under the side of a hand. */
export const muted = strings(0.12, 1.15);

/** Rosewood bars with tubes under them. */
export const marimba: Instrument = ({ ctx, pumped, reverb }, t, { midi, v }) => {
  const f = hertz(midi[0]);
  const env = percussive(ctx, t, 0.22 * v, 0.002, 0.55);
  chain(osc(ctx, 'sine', f, t, 0.6), env, leaning(ctx, -0.3, pumped));
  chain(osc(ctx, 'sine', f * 3.93, t, 0.12), percussive(ctx, t, 0.3, 0.001, 0.1), env);
  chain(env, gain(ctx, 0.45), reverb);
};

/** Glass, for quiet moments. */
export const bell: Instrument = ({ ctx, dry, reverb }, t, { midi, v }) => {
  const f = hertz(midi[0]);
  const carrier = osc(ctx, 'sine', f, t, 1.4);
  const index = gain(ctx, 0);
  index.gain.setValueAtTime(f * 1.2, t);
  index.gain.exponentialRampToValueAtTime(1, t + 0.7);
  chain(osc(ctx, 'sine', f * 2, t, 1.4), index);
  index.connect(carrier.frequency);
  const env = percussive(ctx, t, 0.085 * v, 0.004, 1.4);
  chain(carrier, env, dry);
  chain(env, gain(ctx, 0.6), reverb);
};

export const pluck: Instrument = ({ ctx, pumped }, t, { midi, v, open }) => {
  const lp = filter(ctx, 'lowpass', 500, 4);
  sweep(lp.frequency, t, 1500 + 3000 * open, 480, 0.15);
  chain(osc(ctx, 'square', hertz(midi[0]), t, 0.2), lp, percussive(ctx, t, 0.1 * v, 0.003, 0.2), pumped);
};

/** Vibrato that only comes in on a long note. Everything given to it wobbles by `cents`. */
function wobble(ctx: Ctx, t: number, seconds: number, cents: number, notes: OscillatorNode[]): void {
  const depth = gain(ctx, 0);
  depth.gain.setValueAtTime(0, t);
  depth.gain.linearRampToValueAtTime(cents, t + Math.max(0.22, seconds * 0.6));
  chain(osc(ctx, 'sine', 5.3, t, seconds + 0.2), depth);
  for (const o of notes) depth.connect(o.detune);
}

/** A small reed blown by mouth, a little flat until it speaks. */
export const melodica: Instrument = ({ ctx, pumped, reverb }, t, { midi, seconds, v }) => {
  const f = hertz(midi[0]);
  const long = seconds * 0.9;
  const env = sustained(ctx, t, 0.1 * v, 0.022, Math.max(long - 0.03, 0.01), 0.08);
  const notes = [-5, 6].map((cents) => {
    const o = osc(ctx, 'square', f, t, long + 0.1);
    o.detune.value = cents;
    o.frequency.setValueAtTime(f * 0.965, t);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.045);
    chain(o, gain(ctx, 0.5), filter(ctx, 'lowpass', Math.min(4200, f * 4.5), 0.9), env);
    return o;
  });
  wobble(ctx, t, long, 14, notes);
  chain(noise(ctx, t, 0.06), filter(ctx, 'bandpass', f * 3, 2), percussive(ctx, t, 0.4, 0.006, 0.06), env);
  env.connect(pumped);
  chain(env, gain(ctx, 0.45), reverb);
};

/** Two saws that sing. */
export const lead: Instrument = ({ ctx, pumped, reverb }, t, { midi, seconds, v }) => {
  const long = seconds * 0.88;
  const lp = filter(ctx, 'lowpass', 2700, 1.4);
  wobble(ctx, t, long, 16, saws(ctx, midi, t, long + 0.08, [-7, 7], lp));
  const env = sustained(ctx, t, 0.085 * v, 0.008, Math.max(long - 0.01, 0.01), 0.07);
  chain(lp, env, pumped);
  chain(env, gain(ctx, 0.35), reverb);
};

/** One person singing a note, sliding into it from below. */
const singer = (vowel: Vowel, level: number, pan: number): Instrument => ({ ctx, pumped, reverb }, t, { midi, seconds, v }) => {
  const long = Math.max(0.1, seconds * 0.92);
  const f = hertz(midi[0]);
  const sung = gain(ctx, 1);
  const notes = saws(ctx, midi, t, long + 0.1, [-4, 5], sung);
  for (const o of notes) {
    o.frequency.setValueAtTime(f * 0.955, t);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.06);
  }
  wobble(ctx, t, long, 24, notes);
  chain(noise(ctx, t, long), gain(ctx, 0.12), sung);
  const env = sustained(ctx, t, level * v, 0.028, Math.max(long - 0.04, 0.01), 0.1);
  mouth(ctx, sung, vowel, env, 6);
  chain(sung, filter(ctx, 'lowpass', f * 1.5, 0.7), gain(ctx, 0.4), env);
  env.connect(leaning(ctx, pan, pumped));
  chain(env, gain(ctx, 0.5), reverb);
};
export const softSinger = singer('u', 0.2, -0.15);
export const openSinger = singer('a', 0.15, 0);
export const highSinger = singer('i', 0.16, 0.3);
const left = singer('o', 0.15, -0.6);
const right = singer('e', 0.15, 0.6);
/** Two people who take every second note. */
export const hocket: Instrument = (s, t, n) => {
  side = -side;
  (side > 0 ? left : right)(s, t, n);
};

// --- Between bars ---

/** Noise climbing toward a downbeat at t + seconds. */
export function riser({ ctx, dry }: Stems, t: number, seconds: number, v = 1): void {
  const f = filter(ctx, 'bandpass', 320, 1.3);
  sweep(f.frequency, t, 320, 5200, seconds);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(0.2 * v, t + seconds - 0.02);
  env.gain.linearRampToValueAtTime(0.0001, t + seconds);
  chain(noise(ctx, t, seconds), f, env, dry);
}

export function crash({ ctx, dry, reverb }: Stems, t: number, v = 1): void {
  const env = percussive(ctx, t, 0.17 * v, 0.002, 1.5);
  chain(noise(ctx, t, 1.6), filter(ctx, 'highpass', 4800), env, dry);
  chain(env, gain(ctx, 0.4), reverb);
  const o = osc(ctx, 'sine', 95, t, 0.7);
  sweep(o.frequency, t, 95, 34, 0.5);
  chain(o, percussive(ctx, t, 0.5 * v, 0.004, 0.7), dry);
}
