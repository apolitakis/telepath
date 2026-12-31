import { VOWELS, type Vowel } from './synth.ts';

export const FEELINGS = ['fear', 'anger', 'calm', 'grief', 'longing'] as const;
export type Feeling = (typeof FEELINGS)[number];

/** Enough for a voice, and cheap to work out. */
export const RATE = 16_000;

interface Sung {
  at: number;
  seconds: number;
  vowel: Vowel;
  /** In hertz, at a part 0 to 1 of the note. */
  pitch: (part: number, seconds: number) => number;
  loud: (part: number, seconds: number) => number;
  /** How much breath is in it. */
  air?: number;
}

/** Fades in and out at the ends, `rise` and `fall` as parts of the note. */
const swell = (part: number, rise: number, fall: number): number => Math.sin((Math.PI / 2) * Math.min(1, part / rise, (1 - part) / fall)) ** 2;
const glide = (from: number, to: number, part: number): number => from * (to / from) ** part;
/** Slow at both ends. */
const ease = (x: number): number => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/**
 * Each is one person's feeling, going round without a seam. They are told apart by how they move, as their shapes are.
 * Every pitch is a D, an A or a neighbor in the key that all the songs share, and stays the same whatever plays.
 */
const LOOPS: Record<Feeling, { seconds: number; level: number; notes: Sung[] }> = {
  /** Shivers, in quick catches of breath. */
  fear: {
    seconds: 4, level: 0.44,
    notes: [0, 0.24, 0.48, 1.35, 1.59, 2.3, 2.54, 2.78, 3.02].map((at, i) => ({
      at, seconds: 0.23, vowel: 'i', air: 1.1,
      pitch: (p, s) => 587.3 * (1 + 0.035 * Math.sin(s * 2 * Math.PI * 13)) * (1 + 0.06 * p) * (i % 3 === 2 ? 1.122 : 1),
      loud: (p) => swell(p, 0.25, 0.6),
    })),
  },
  /** Grinds its teeth, twice a second. */
  anger: {
    seconds: 4, level: 0.58,
    notes: Array.from({ length: 8 }, (_, i) => ({
      at: i * 0.5, seconds: 0.46, vowel: 'a', air: 0.25,
      pitch: (p, s) => (i % 4 === 3 ? 82.4 : 73.4) * (1 + 0.05 * Math.sin(s * 2 * Math.PI * 31)) * (1.05 - 0.07 * p),
      loud: (p, s) => swell(p, 0.12, 0.7) * (0.6 + 0.4 * Math.sin(s * 2 * Math.PI * 34)) * (i % 2 === 0 ? 1 : 0.65),
    })),
  },
  /** Comes and goes like water. */
  calm: {
    seconds: 8, level: 0.25,
    notes: [[0, 293.7], [0.3, 440], [4, 293.7], [4.3, 392]].map(([at, hz]) => ({
      at, seconds: 4.6, vowel: 'm',
      pitch: (_, s) => hz * (1 + 0.0015 * Math.sin(s * 2 * Math.PI * 0.5)),
      loud: (p) => swell(p, 0.5, 0.5),
    })),
  },
  /** Sinks, and sinks from lower down. */
  grief: {
    seconds: 8, level: 0.26,
    notes: [[0, 440, 349.2], [3.7, 392, 293.7]].map(([at, from, to]) => ({
      at, seconds: 3.3, vowel: 'u', air: 0.3,
      pitch: (p, s) => glide(from, to, ease((p - 0.15) / 0.6)) * (1 + 0.007 * Math.sin(s * 2 * Math.PI * 4.6)),
      loud: (p) => swell(p, 0.12, 0.75),
    })),
  },
  /** Reaches up, stops one note short and hangs there. */
  longing: {
    seconds: 8, level: 0.32,
    notes: [[0, 293.7, 523.3], [4, 220, 392]].map(([at, from, to]) => ({
      at, seconds: 3.6, vowel: 'a', air: 0.15,
      pitch: (p, s) => glide(from, to, ease(p / 0.62)) * (1 + 0.013 * ease((p - 0.5) * 3) * Math.sin(s * 2 * Math.PI * 5.4)),
      loud: (p) => swell(p, 0.6, 0.12),
    })),
  },
};

/** How strongly a mouth on this vowel lets a frequency through. */
function through(vowel: Vowel, hz: number): number {
  let sum = 0;
  for (const [at, level] of VOWELS[vowel]) sum += level / (1 + ((hz - at) / (60 + at * 0.09)) ** 2);
  return sum + 0.02;
}

/** Works a loop out sample by sample. Whatever runs past the end comes in again at the start. */
export function loopOf(feeling: Feeling): Float32Array<ArrayBuffer> {
  const { seconds, level, notes } = LOOPS[feeling];
  const out = new Float32Array(Math.round(seconds * RATE));
  let s = 77;
  for (const note of notes) {
    const count = Math.round(note.seconds * RATE);
    const from = Math.round(note.at * RATE);
    const middle = note.pitch(0.5, note.seconds / 2);
    const parts = Array.from({ length: Math.min(28, Math.floor(4500 / middle)) }, (_, k) => through(note.vowel, middle * (k + 1)) / Math.sqrt(k + 1));
    // Overtones too weak to hear cost as much as the others.
    const strongest = Math.max(...parts);
    while (parts[parts.length - 1] < strongest * 0.025) parts.pop();
    let angle = 0;
    // One ringing filter for the breath, at the mouth's second formant.
    const ring = 2 * Math.cos((2 * Math.PI * VOWELS[note.vowel][1][0]) / RATE) * 0.96;
    let [y1, y2] = [0, 0];
    for (let i = 0; i < count; i++) {
      const [part, now] = [i / count, i / RATE];
      angle += (2 * Math.PI * note.pitch(part, now)) / RATE;
      // Every overtone from the two before it, which is much faster than a sine for each.
      const twice = 2 * Math.cos(angle);
      let [before, sine] = [0, Math.sin(angle)];
      let sum = 0;
      for (const weight of parts) {
        sum += weight * sine;
        [before, sine] = [sine, twice * sine - before];
      }
      if (note.air) {
        s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
        const y = (s / 2147483648 - 1) * 0.09 * note.air + ring * y1 - 0.9216 * y2;
        [y2, y1] = [y1, y];
        sum += y;
      }
      out[(from + i) % out.length] += sum * note.loud(part, now);
    }
  }
  // The same power for all, leaving out what small speakers do. The levels above then make them equally loud to an ear.
  let power = 0;
  let low = 0;
  for (const x of out) {
    low += (x - low) * 0.08;
    power += (x - low) ** 2;
  }
  const scale = (0.11 * level) / Math.sqrt(power / out.length);
  for (let i = 0; i < out.length; i++) out[i] *= scale;
  return out;
}
