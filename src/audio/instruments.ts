import type { Instrument } from './song.ts';
import { chain, distort, filter, gain, hertz, mouth, noise, osc, percussive, sustained, sweep, vary, type Ctx, type Vowel } from './synth.ts';

/** Where a track's notes go. `pumped` ducks under every kick. */
export interface Stems {
  ctx: Ctx;
  dry: GainNode;
  pumped: GainNode;
  /** What a kick pushes down: `pumped`, also when an instrument has a way out of its own. */
  duck: GainNode;
  reverb: GainNode;
  /** Repeats in time with the music, left and right in turn. */
  echo: GainNode;
  /** Lets go of the repeats. Without it they would go round unheard for good. */
  end(): void;
}

/** `sd` is how long a sixteenth lasts. */
export function createStems(ctx: Ctx, out: AudioNode, hall: AudioNode, sd: number): Stems {
  const dry = gain(ctx, 1);
  const pumped = gain(ctx, 1);
  dry.connect(out);
  pumped.connect(out);
  // The reverb goes through a gain of its own, so a track that fades out takes its echo along.
  const wet = gain(ctx, 1);
  chain(pumped, gain(ctx, 0.12), wet);
  wet.connect(hall);

  const echo = gain(ctx, 1);
  const again = gain(ctx, 0.46);
  const [first, second] = [-0.75, 0.75].map((pan) => {
    const delay = ctx.createDelay(2);
    delay.delayTime.value = sd * 3;
    // Every time around it gets darker, like tape.
    const dull = filter(ctx, 'lowpass', 2600, 0.5);
    chain(delay, dull, leaning(ctx, pan, pumped));
    return { delay, dull };
  });
  chain(echo, filter(ctx, 'highpass', 260, 0.5), first.delay);
  chain(first.dull, gain(ctx, 0.72), second.delay);
  chain(second.dull, again, first.delay);
  return { ctx, dry, pumped, duck: pumped, reverb: wet, echo, end: () => again.disconnect() };
}

/** A way out for one instrument alone, through the same rooms. `level` opens and shuts it. */
export function ownStems(s: Stems): { stems: Stems; level(to: number, seconds: number): void } {
  const mine = [s.dry, s.pumped, s.reverb, s.echo].map((to) => {
    const node = gain(s.ctx, 1);
    node.connect(to);
    return node;
  });
  const [dry, pumped, reverb, echo] = mine;
  return {
    stems: { ctx: s.ctx, dry, pumped, duck: s.duck, reverb, echo, end: () => {} },
    level: (to, seconds) => mine.forEach((n) => n.gain.setTargetAtTime(to, s.ctx.currentTime, seconds)),
  };
}

function leaning(ctx: Ctx, pan: number, to: AudioNode): StereoPannerNode {
  const node = ctx.createStereoPanner();
  node.pan.value = pan;
  node.connect(to);
  return node;
}

/** Part of a sound goes somewhere else too. */
const send = (ctx: Ctx, from: AudioNode, level: number, to: AudioNode): void => chain(from, gain(ctx, level), to);

function pump(s: Stems, t: number, deep: number, seconds: number): void {
  s.duck.gain.setValueAtTime(1 - deep, t);
  s.duck.gain.linearRampToValueAtTime(1, t + seconds);
}

// --- Drums, as the machines of 1982 made them ---

export const kick: Instrument = (s, t, { v }) => {
  const { ctx, dry } = s;
  const o = osc(ctx, 'sine', 150, t, 0.36);
  o.frequency.setValueAtTime(150, t);
  o.frequency.exponentialRampToValueAtTime(60, t + 0.045);
  o.frequency.exponentialRampToValueAtTime(41, t + 0.18);
  chain(o, distort(ctx, 1.8), percussive(ctx, t, 0.7 * v, 0.002, 0.32), dry);
  chain(noise(ctx, t, 0.012), filter(ctx, 'bandpass', 2600, 0.8), percussive(ctx, t, 0.2 * v, 0.001, 0.014), dry);
  pump(s, t, 0.6 * Math.min(1, v), 0.26);
};

/** A burst of room that is cut off before it can fade. */
export const snare: Instrument = ({ ctx, dry, reverb }, t, { v }) => {
  const env = gain(ctx, 0);
  env.gain.setValueAtTime(0.0001, t);
  env.gain.linearRampToValueAtTime(0.75 * v, t + 0.002);
  env.gain.exponentialRampToValueAtTime(0.26 * v, t + 0.05);
  env.gain.setValueAtTime(0.26 * v, t + 0.17);
  env.gain.linearRampToValueAtTime(0.0001, t + 0.21);
  chain(noise(ctx, t, 0.22), filter(ctx, 'bandpass', 1500, 0.45), env, dry);
  const o = osc(ctx, 'triangle', 240, t, 0.16);
  sweep(o.frequency, t, 240, 165, 0.06);
  chain(o, percussive(ctx, t, 0.6 * v, 0.002, 0.16), dry);
  send(ctx, env, 0.22, reverb);
};

export const clap: Instrument = ({ ctx, dry, reverb }, t, { v }) => {
  const tone = filter(ctx, 'bandpass', 1250, 1.3);
  tone.connect(dry);
  send(ctx, tone, 0.4, reverb);
  [0, 0.011, 0.023].forEach((late, i) => {
    chain(noise(ctx, t + late, 0.15), percussive(ctx, t + late, 1.5 * v, 0.001, i === 2 ? 0.16 : 0.012), tone);
  });
};

const hiss = (seconds: number, hz: number, level: number, attack = 0.001): Instrument => ({ ctx, dry }, t, { v }) =>
  chain(noise(ctx, t, seconds), filter(ctx, 'bandpass', hz, 0.9), percussive(ctx, t, level * v * vary(0.12), attack, seconds), dry);
export const hat = hiss(0.045, 8200, 0.8);
export const openHat = hiss(0.17, 7600, 0.62);
/** Grains in a tube: they take a moment to land. */
export const shaker = hiss(0.075, 5600, 0.48, 0.02);

/** Somebody hits a pipe with a wrench. Its tones are a fifth apart and bent, so it rings like metal and stays in every key. */
export const clang: Instrument = ({ ctx, dry, reverb, echo }, t, { v }) => {
  const env = percussive(ctx, t, 0.75 * v * vary(0.1), 0.001, 0.34);
  const index = gain(ctx, 0);
  index.gain.setValueAtTime(1400, t);
  index.gain.exponentialRampToValueAtTime(30, t + 0.3);
  chain(osc(ctx, 'sine', 587.3 * 1.414, t, 0.36), index);
  for (const hz of [587.3, 880]) {
    const o = osc(ctx, 'triangle', hz, t, 0.36);
    index.connect(o.frequency);
    chain(o, gain(ctx, 0.5), env);
  }
  chain(env, filter(ctx, 'highpass', 420, 0.7), leaning(ctx, 0.35, dry));
  send(ctx, env, 0.4, reverb);
  send(ctx, env, 0.2, echo);
};

/** The edge of a cymbal, thin enough to play all the way through. */
export const ride: Instrument = ({ ctx, dry }, t, { v }) => {
  const env = percussive(ctx, t, 0.55 * v * vary(0.12), 0.001, 0.3);
  const thin = filter(ctx, 'highpass', 6800, 0.8);
  for (const hz of [3140, 4410, 5630]) chain(osc(ctx, 'square', hz, t, 0.32), gain(ctx, 0.3), thin);
  chain(noise(ctx, t, 0.3), gain(ctx, 0.35), thin);
  chain(thin, env, leaning(ctx, -0.3, dry));
};

/** An electronic tom that bends down as it goes. */
const tom = (hz: number, pan: number): Instrument => ({ ctx, dry, reverb }, t, { v }) => {
  const o = osc(ctx, 'sine', hz * 1.9, t, 0.42);
  sweep(o.frequency, t, hz * 1.9, hz, 0.12);
  const env = percussive(ctx, t, 0.8 * v, 0.002, 0.42);
  chain(o, env, leaning(ctx, pan, dry));
  chain(noise(ctx, t, 0.07), filter(ctx, 'lowpass', 1800, 0.7), percussive(ctx, t, 0.35, 0.001, 0.07), env);
  send(ctx, env, 0.35, reverb);
};
export const highTom = tom(147, 0.4);
export const midTom = tom(110, 0);
export const lowTom = tom(73.4, -0.4);

/** Something enormous, a long way down. */
export const boom: Instrument = ({ ctx, dry, reverb }, t, { v }) => {
  const o = osc(ctx, 'sine', 92, t, 0.9);
  sweep(o.frequency, t, 92, 36.7, 0.14);
  const env = percussive(ctx, t, 0.6 * v, 0.004, 0.9);
  chain(o, distort(ctx, 2), env, dry);
  chain(noise(ctx, t, 0.2), filter(ctx, 'lowpass', 420, 1), percussive(ctx, t, 0.7, 0.003, 0.2), env);
  send(ctx, env, 0.3, reverb);
};
/** The same through a wall, for a pulse. */
export const heart: Instrument = ({ ctx, dry }, t, { v }) => {
  const o = osc(ctx, 'sine', 78, t, 0.3);
  sweep(o.frequency, t, 78, 44, 0.09);
  chain(o, distort(ctx, 2.4), filter(ctx, 'lowpass', 240, 0.6), percussive(ctx, t, 0.6 * v, 0.006, 0.3), dry);
};

// --- Low ---

interface Low { cut: number; snap: number; level: number; dirt?: number; length?: number }
/** Two saws and a square an octave down, through a filter that shuts after every note. */
const analog = ({ cut, snap, level, dirt = 0, length = 0.9 }: Low): Instrument => ({ ctx, pumped }, t, { midi, seconds, v, open, accent, slideTo }) => {
  const long = Math.max(0.06, seconds * length);
  const [lp, steeper] = [filter(ctx, 'lowpass', cut, 4), filter(ctx, 'lowpass', cut, 0.6)];
  const top = cut * (0.8 + 1.6 * open) * (accent ? 1.7 : 1);
  for (const f of [lp, steeper]) sweep(f.frequency, t, top, Math.max(90, cut * (0.24 + 0.3 * open)), snap);
  const mix = gain(ctx, 1);
  for (const [type, times, cents, loud] of [['sawtooth', 1, -6, 0.5], ['sawtooth', 1, 7, 0.5], ['square', 0.5, 0, 0.3]] as const) {
    // An octave below the lowest notes there is nothing left to hear.
    const f = hertz(midi[0]) * (midi[0] < 34 && times < 1 ? 1 : times);
    const o = osc(ctx, type, f, t, long + 0.06);
    o.detune.value = cents;
    if (slideTo !== undefined) {
      const ratio = hertz(slideTo) / hertz(midi[0]);
      o.frequency.setValueAtTime(f, t + long * 0.6);
      o.frequency.exponentialRampToValueAtTime(f * ratio, t + long);
    }
    chain(o, gain(ctx, loud), mix);
  }
  const env = sustained(ctx, t, level * (accent ? 1.15 : 1) * v, 0.004, Math.max(0.01, long - 0.04), 0.05);
  if (dirt > 0) chain(mix, distort(ctx, dirt), lp, steeper, env, pumped);
  else chain(mix, lp, steeper, env, pumped);
};
/** Short and insisting. */
export const throb = analog({ cut: 620, snap: 0.14, level: 0.5, length: 0.72 });
/** Long enough to sing. */
export const rubber = analog({ cut: 520, snap: 0.5, level: 0.34 });
/** With teeth. */
export const grit = analog({ cut: 1150, snap: 0.11, level: 0.25, dirt: 3, length: 0.8 });

/** A loose cable: one saw through a filter that is close to whistling, and then through too much gain. */
export const wire: Instrument = ({ ctx, pumped, echo }, t, { midi, seconds, v, open }) => {
  const long = Math.max(0.09, seconds * 0.85);
  const [lp, steeper] = [filter(ctx, 'lowpass', 300, 9), filter(ctx, 'lowpass', 300, 2)];
  for (const f of [lp, steeper]) sweep(f.frequency, t, 380 + 2300 * open * Math.min(1.2, v), 240, 0.13);
  const env = sustained(ctx, t, 0.16 * v, 0.003, Math.max(0.01, long - 0.05), 0.05);
  const o = osc(ctx, 'sawtooth', hertz(midi[0]), t, long + 0.07);
  chain(o, lp, steeper, distort(ctx, 2.2), filter(ctx, 'highpass', 90, 0.5), env, pumped);
  send(ctx, env, 0.14, echo);
};

/** A horn as long as a ship. It opens once, and the floor shakes. */
export const braam: Instrument = ({ ctx, pumped, reverb }, t, { midi, seconds, v, open }) => {
  const low = midi[0] > 40 ? midi[0] - 12 : midi[0];
  const lp = filter(ctx, 'lowpass', 120, 1.4);
  lp.frequency.setValueAtTime(140, t);
  lp.frequency.exponentialRampToValueAtTime(700 + 1500 * open, t + 0.22);
  lp.frequency.exponentialRampToValueAtTime(150, t + seconds);
  const notes = saws(ctx, [low, low + 12], t, seconds + 0.5, [-14, 1, 12], lp);
  drift(ctx, t, seconds + 0.5, 0.8, 9, notes);
  const env = sustained(ctx, t, 0.15 * v, 0.03, Math.max(seconds * 0.6, 0.05), seconds * 0.4);
  chain(lp, gain(ctx, 0.5), distort(ctx, 2.6), env, pumped);
  send(ctx, env, 0.5, reverb);
};

export const deep: Instrument = ({ ctx, pumped }, t, { midi, seconds, v }) => {
  const env = sustained(ctx, t, 0.27 * v, 0.03, Math.max(seconds - 0.14, 0.01), 0.12);
  chain(osc(ctx, 'sine', hertz(midi[0]), t, seconds + 0.05), env, pumped);
  // A little of the octave, for speakers that can't go down there.
  chain(osc(ctx, 'triangle', hertz(midi[0]) * 2, t, seconds + 0.05), gain(ctx, 0.16), env);
};

/** A machine room under the street: a note that opens and shuts as slowly as the chord. */
export const engine: Instrument = ({ ctx, pumped, reverb }, t, { midi, seconds, v, open }) => {
  const lp = filter(ctx, 'lowpass', 130, 2.5);
  lp.frequency.setValueAtTime(130, t);
  lp.frequency.linearRampToValueAtTime(260 + 520 * open, t + seconds * 0.55);
  lp.frequency.linearRampToValueAtTime(140, t + seconds + 0.3);
  const low = midi[0] > 40 ? midi[0] - 12 : midi[0];
  saws(ctx, [low, low + 12], t, seconds + 0.4, [-9, 8], lp);
  const env = sustained(ctx, t, 0.1 * v, 0.25, Math.max(seconds - 0.25, 0.05), 0.4);
  chain(lp, env, pumped);
  send(ctx, env, 0.2, reverb);
};

// --- Chords ---

function saws(ctx: Ctx, midi: readonly number[], t: number, seconds: number, cents: readonly number[], to: AudioNode): OscillatorNode[] {
  return midi.flatMap((n) => cents.map((c) => {
    const o = osc(ctx, 'sawtooth', hertz(n), t, seconds);
    o.detune.value = c * vary(0.15);
    o.connect(to);
    return o;
  }));
}

/** Moves the pitch of everything given to it, by so many cents. */
function drift(ctx: Ctx, t: number, seconds: number, hz: number, cents: number, notes: readonly OscillatorNode[]): void {
  const depth = gain(ctx, cents);
  chain(osc(ctx, 'sine', hz, t, seconds), depth);
  for (const o of notes) depth.connect(o.detune);
}

interface Wide { level: number; attack: number; fall: number; low: number; high: number; thin?: number; hz?: number; cents?: number; up?: number }
/** A chord in two halves, left and right, which never quite agree on the pitch. */
const wide = ({ level, attack, fall, low, high, thin = 0, hz = 0.37, cents = 5, up = 0 }: Wide): Instrument => ({ ctx, pumped, reverb }, t, { midi, seconds, v, open }) => {
  const long = seconds + fall;
  const notes = up === 0 ? midi : midi.map((n) => n + up);
  const env = sustained(ctx, t, level * v, Math.min(attack, seconds * 0.5), Math.max(seconds - attack, 0.05), fall);
  for (const side of [-1, 1]) {
    const lp = filter(ctx, 'lowpass', low, 0.9);
    const cut = low + high * open;
    lp.frequency.setValueAtTime(cut * 0.55, t);
    lp.frequency.linearRampToValueAtTime(cut, t + seconds * 0.5);
    lp.frequency.linearRampToValueAtTime(cut * 0.6, t + long);
    drift(ctx, t, long, hz * (side > 0 ? 1.27 : 1), cents * side, saws(ctx, notes, t, long, [side * 7], lp));
    const pan = leaning(ctx, side * 0.75, env);
    if (thin > 0) chain(lp, filter(ctx, 'highpass', thin, 0.6), pan);
    else lp.connect(pan);
  }
  env.connect(pumped);
  send(ctx, env, 0.5, reverb);
};
/** Warm fog, the color of a screen in the next street. */
export const fog = wide({ level: 0.1, attack: 0.9, fall: 1.6, low: 620, high: 1700 });
/** A string machine with its chorus on. */
export const machine = wide({ level: 0.075, attack: 0.5, fall: 1, low: 2200, high: 2600, thin: 420, hz: 4.9, cents: 7, up: 12 });

/** Light on the underside of a cloud: high, slow, hardly there. */
export const shimmer = wide({ level: 0.075, attack: 1.6, fall: 2, low: 1500, high: 2400, thin: 700, hz: 0.53, cents: 8, up: 12 });

interface Horn { level: number; rise: number; top: number; fall: number }
/** Synthetic brass: it takes a moment to open, and leans on long notes. */
const horn = ({ level, rise, top, fall }: Horn): Instrument => ({ ctx, pumped, reverb, echo }, t, { midi, seconds, v, open }) => {
  const long = Math.max(rise, seconds * 0.94);
  const lp = filter(ctx, 'lowpass', 300, 1.1);
  const cut = top * (0.55 + 0.75 * open);
  lp.frequency.setValueAtTime(280, t);
  lp.frequency.exponentialRampToValueAtTime(cut, t + rise);
  lp.frequency.exponentialRampToValueAtTime(cut * 0.55, t + long);
  lp.frequency.exponentialRampToValueAtTime(240, t + long + fall);
  const notes = saws(ctx, midi, t, long + fall, [-9, 8], lp);
  if (seconds > 0.5) wobble(ctx, t, long, 11, notes);
  const env = sustained(ctx, t, level * v, rise * 0.7, Math.max(long - rise * 0.7, 0.01), fall);
  chain(lp, env, pumped);
  send(ctx, env, 0.55, reverb);
  send(ctx, env, 0.16, echo);
};
/** One big voice over the roofs. */
export const brass = horn({ level: 0.16, rise: 0.17, top: 2300, fall: 0.4 });
/** A whole section, leaning in. */
export const section = horn({ level: 0.075, rise: 0.4, top: 1500, fall: 0.5 });
/** Struck and let go. */
export const stab = horn({ level: 0.1, rise: 0.02, top: 2600, fall: 0.14 });

/** Strings cut to the grid: the whole chord, there and gone, now left and now right. */
export const chop: Instrument = ({ ctx, pumped, reverb, echo }, t, { midi, seconds, v, open }) => {
  side = -side;
  const long = Math.max(0.07, seconds * 0.7);
  const lp = filter(ctx, 'lowpass', 1100 + 3600 * open, 0.9);
  saws(ctx, midi.map((n) => n + 12), t, long + 0.08, [side * 8], lp);
  const env = sustained(ctx, t, 0.16 * v, 0.006, Math.max(0.01, long - 0.03), 0.06);
  chain(lp, filter(ctx, 'highpass', 380, 0.6), env, leaning(ctx, side * 0.55, pumped));
  send(ctx, env, 0.3, reverb);
  send(ctx, env, 0.12, echo);
};

/** People holding a chord on one vowel, far off. */
const choir = (vowel: Vowel, level: number, attack: number, fall: number): Instrument => ({ ctx, pumped, reverb }, t, { midi, seconds, v }) => {
  const sung = gain(ctx, 1);
  drift(ctx, t, seconds + fall, 4.9 * vary(0.08), 11, saws(ctx, midi, t, seconds + fall, [-9, 6], sung));
  const env = sustained(ctx, t, level * v, attack, Math.max(seconds - attack - fall * 0.4, 0.02), fall);
  mouth(ctx, sung, vowel, env);
  chain(sung, filter(ctx, 'lowpass', 300, 0.7), gain(ctx, 0.35), env);
  env.connect(pumped);
  send(ctx, env, 0.9, reverb);
};
export const voices = choir('u', 0.066, 0.8, 1);
export const chant = choir('a', 0.1, 0.25, 0.6);

// --- Notes ---

let side = 1;
/** A step sequencer: short, a little resonant, now left and now right. */
export const sequence: Instrument = ({ ctx, pumped, echo }, t, { midi, v, open }) => {
  side = -side;
  const lp = filter(ctx, 'lowpass', 500, 5);
  sweep(lp.frequency, t, 900 + 2600 * open, 320, 0.16);
  for (const [type, cents, loud] of [['sawtooth', -5, 0.7], ['square', 6, 0.5]] as const) {
    const o = osc(ctx, type, hertz(midi[0]), t, 0.24);
    o.detune.value = cents;
    chain(o, gain(ctx, loud), lp);
  }
  const env = percussive(ctx, t, 0.4 * v, 0.003, 0.24);
  chain(lp, env, leaning(ctx, side * 0.3, pumped));
  send(ctx, env, 0.34, echo);
};

/** A sequencer with round edges: every note a drop of glass that leaves rings. */
export const beads: Instrument = ({ ctx, pumped, reverb, echo }, t, { midi, v, open }) => {
  side = -side;
  const f = hertz(midi[0]);
  const body = osc(ctx, 'triangle', f, t, 0.5);
  const index = gain(ctx, 0);
  index.gain.setValueAtTime(f * (0.5 + 1.8 * open), t);
  index.gain.exponentialRampToValueAtTime(1, t + 0.12 + 0.16 * open);
  chain(osc(ctx, 'sine', f * 3, t, 0.5), index);
  index.connect(body.frequency);
  const env = percussive(ctx, t, 0.56 * v, 0.004, 0.3 + 0.16 * open);
  chain(body, filter(ctx, 'lowpass', 1400 + 4200 * open, 0.7), env, leaning(ctx, side * 0.4, pumped));
  send(ctx, env, 0.4, echo);
  send(ctx, env, 0.3, reverb);
};

/** A drop of water on metal, somewhere near. */
export const drip: Instrument = ({ ctx, dry, reverb, echo }, t, { v }) => {
  const hz = 1174.7 * (vary(1) > 1 ? 1 : 0.749);
  const o = osc(ctx, 'sine', hz * 0.7, t, 0.09);
  sweep(o.frequency, t, hz * 0.7, hz * 1.12, 0.06);
  const env = percussive(ctx, t, 0.6 * v, 0.002, 0.08);
  chain(o, env, leaning(ctx, 0.5, dry));
  send(ctx, env, 0.7, reverb);
  send(ctx, env, 0.5, echo);
};

/** One finger on a cheap keyboard, in a room with nobody in it. */
export const keys: Instrument = ({ ctx, pumped, reverb, echo }, t, { midi, v, open }) => {
  const f = hertz(midi[0]);
  const lp = filter(ctx, 'lowpass', 900, 1.2);
  sweep(lp.frequency, t, Math.min(7000, f * (4 + 4 * open)), f * 1.3, 0.3);
  const env = percussive(ctx, t, 0.42 * v, 0.003, 0.62);
  chain(osc(ctx, 'triangle', f, t, 0.65), lp, env, leaning(ctx, 0.2, pumped));
  chain(osc(ctx, 'sawtooth', f * 1.003, t, 0.65), gain(ctx, 0.35), lp);
  chain(osc(ctx, 'sine', f * 2, t, 0.3), percussive(ctx, t, 0.3, 0.002, 0.25), env);
  send(ctx, env, 0.45, reverb);
  send(ctx, env, 0.18, echo);
};

/** Cold light: two sines that ring against each other. */
export const glass: Instrument = ({ ctx, dry, reverb, echo }, t, { midi, v }) => {
  const f = hertz(midi[0]);
  const carrier = osc(ctx, 'sine', f, t, 1.6);
  const index = gain(ctx, 0);
  index.gain.setValueAtTime(f * 0.9, t);
  index.gain.exponentialRampToValueAtTime(1, t + 0.5);
  chain(osc(ctx, 'sine', f * 2.003, t, 1.6), index);
  index.connect(carrier.frequency);
  const env = percussive(ctx, t, 0.25 * v, 0.006, 1.6);
  chain(carrier, env, leaning(ctx, -0.3, dry));
  send(ctx, env, 0.6, reverb);
  send(ctx, env, 0.4, echo);
};

/** Vibrato that only comes in on a long note. Everything given to it wobbles by `cents`. */
function wobble(ctx: Ctx, t: number, seconds: number, cents: number, notes: readonly OscillatorNode[]): void {
  const depth = gain(ctx, 0);
  depth.gain.setValueAtTime(0, t);
  depth.gain.linearRampToValueAtTime(cents, t + Math.max(0.25, seconds * 0.6));
  chain(osc(ctx, 'sine', 5.2, t, seconds + 0.5), depth);
  for (const o of notes) depth.connect(o.detune);
}

/** The voice of the film: a fat mono synthesizer that slides up into its notes. */
export const solo: Instrument = ({ ctx, pumped, reverb, echo }, t, { midi, seconds, v, open }) => {
  const long = Math.max(0.1, seconds * 0.93);
  const f = hertz(midi[0]);
  const lp = filter(ctx, 'lowpass', 1500, 1.8);
  sweep(lp.frequency, t, 2100 + 2200 * open, 1500 + 900 * open, 0.25);
  const pair = saws(ctx, midi, t, long + 0.12, [-7, 7], lp);
  const under = osc(ctx, 'square', f / 2, t, long + 0.12);
  chain(under, gain(ctx, 0.35), lp);
  const notes = [...pair, under];
  for (const o of notes) {
    const to = o === under ? f / 2 : f;
    o.frequency.setValueAtTime(to * 0.97, t);
    o.frequency.exponentialRampToValueAtTime(to, t + 0.05);
  }
  wobble(ctx, t, long, 15, notes);
  const env = sustained(ctx, t, 0.145 * v, 0.014, Math.max(long - 0.02, 0.01), 0.1);
  chain(lp, env, pumped);
  send(ctx, env, 0.3, reverb);
  send(ctx, env, 0.3, echo);
};

/** A warm lead that stays behind glass: it opens as it is held, and never gets sharp. */
export const glow: Instrument = ({ ctx, pumped, reverb, echo }, t, { midi, seconds, v, open }) => {
  const long = Math.max(0.16, seconds * 0.97);
  const f = hertz(midi[0]);
  const lp = filter(ctx, 'lowpass', f * 1.6, 0.9);
  lp.frequency.setValueAtTime(f * 1.4, t);
  lp.frequency.linearRampToValueAtTime(Math.min(5200, f * (2.6 + 2.4 * open)), t + Math.min(0.5, long * 0.6));
  const notes = [...saws(ctx, midi, t, long + 0.35, [-8, 8], lp)];
  const under = osc(ctx, 'triangle', f, t, long + 0.35);
  chain(under, lp);
  notes.push(under);
  wobble(ctx, t, long, 12, notes);
  const env = sustained(ctx, t, 0.1 * v, 0.06, Math.max(long - 0.07, 0.01), 0.3);
  chain(lp, env, pumped);
  send(ctx, env, 0.55, reverb);
  send(ctx, env, 0.36, echo);
};

/** Nearly a person whistling, nearly a wire in the wind. */
export const whistle: Instrument = ({ ctx, pumped, reverb, echo }, t, { midi, seconds, v }) => {
  const long = Math.max(0.16, seconds * 0.96);
  const f = hertz(midi[0]);
  const env = sustained(ctx, t, 0.09 * v, 0.07, Math.max(long - 0.08, 0.01), 0.22);
  const notes = [osc(ctx, 'sine', f, t, long + 0.25), osc(ctx, 'triangle', f, t, long + 0.25)];
  notes.forEach((o, i) => {
    o.frequency.setValueAtTime(f * 0.975, t);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.08);
    chain(o, gain(ctx, i === 0 ? 1 : 0.3), env);
  });
  wobble(ctx, t, long, 17, notes);
  env.connect(pumped);
  send(ctx, env, 0.7, reverb);
  send(ctx, env, 0.45, echo);
};

// --- Between bars ---

/** Noise and a note climbing toward a downbeat at t + seconds. */
export function riser({ ctx, dry }: Stems, t: number, seconds: number, v = 1): void {
  const env = gain(ctx, 0);
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(0.2 * v, t + seconds - 0.02);
  env.gain.linearRampToValueAtTime(0.0001, t + seconds);
  const f = filter(ctx, 'bandpass', 260, 1.3);
  sweep(f.frequency, t, 260, 3600, seconds);
  chain(noise(ctx, t, seconds), f, env, dry);
  const o = osc(ctx, 'sawtooth', hertz(38), t, seconds);
  sweep(o.frequency, t, hertz(38), hertz(62), seconds);
  chain(o, filter(ctx, 'lowpass', 900, 1), gain(ctx, 0.35), env);
}

/** A door the size of a building. No cymbal. */
export function impact({ ctx, dry, reverb }: Stems, t: number, v = 1): void {
  const lp = filter(ctx, 'lowpass', 5000, 0.5);
  sweep(lp.frequency, t, 5000, 260, 1.3);
  const env = percussive(ctx, t, 0.24 * v, 0.003, 1.6);
  chain(noise(ctx, t, 1.6), lp, env, dry);
  send(ctx, env, 0.5, reverb);
  const o = osc(ctx, 'sine', 98, t, 0.9);
  sweep(o.frequency, t, 98, 36.7, 0.4);
  chain(o, distort(ctx, 1.8), percussive(ctx, t, 0.55 * v, 0.004, 0.9), dry);
}
