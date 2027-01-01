import type { Stems } from './instruments.ts';
import { note } from './release.ts';

/** What each level of tension is called, from strolling to nearly dead. */
export const LEVELS = ['Unnoticed', 'Suspected', 'Hunted', 'Fight', 'Losing'] as const;

/** One note or chord for an instrument. Drums ignore the pitch. */
export interface Played {
  midi: readonly number[];
  seconds: number;
  /** Loudness, about 1. */
  v: number;
  /** 0 shut to 1 bright. Grows with the level. */
  open: number;
  accent?: boolean;
  slideTo?: number;
}
export type Instrument = (s: Stems, t: number, n: Played) => void;

export type Part = 'a' | 'b' | 'c' | 'd';
/** Every part lasts eight bars. */
export const PHRASE = 8;

/** [bar, step, note, length in steps] */
export type Tune = readonly (readonly [bar: number, step: number, midi: number, long: number])[];

interface Shared {
  name: string;
  play: Instrument;
  /** How loud it is at each of the five levels, 0 for not at all. */
  loud: readonly [number, number, number, number, number];
  /** Plays only in these parts. */
  only?: string;
  /** How far its filter opens and shuts again over every eight bars, on top of what the level does. */
  moves?: number;
}
/** One instrument with what it plays. Patterns have a character per sixteenth: `X` hard, `x` normal, `-` soft, `.` nothing. */
export type Layer = Shared & (
  | { kind: 'drum'; beat: string }
  /** Strikes the chord, and holds it until the next strike or for `long` steps. */
  | { kind: 'chord'; beat: string; long?: number }
  /** Walks over the chord. `steps` are half tones above its root, pulled to the nearest chord note. */
  | { kind: 'arp'; beat: string; steps: readonly number[]; long: number; up?: number }
  /**
   * Bars of bass, as half tones above the chord's root: `.` rests, `-` holds the note before it, `^` accents,
   * `~` slides into the next.
   */
  | { kind: 'bass'; line: readonly string[] }
  | { kind: 'tune'; tune: Partial<Record<Part, Tune>>; up?: number }
);

export interface Song {
  name: string;
  /** A few words for whoever wonders what it is. */
  mood: string;
  bpm: number;
  /** The notes it may use, 0 to 11 from C. */
  key: readonly number[];
  /** How late every second sixteenth comes, as a part of its length. */
  swing: number;
  /** Two bars for each chord. The first note is the bass. */
  chords: Partial<Record<Part, readonly (readonly number[])[]>>;
  /** The parts in order. */
  form: string;
  layers: readonly Layer[];
}

export interface Note { step: number; long: number; midi: readonly number[]; v: number; accent?: boolean; slideTo?: number }

/** A beat that strikes once in so many steps. */
export const once = (steps: number, at = 0): string => `${'.'.repeat(at)}x`.padEnd(steps, '.');
/** A beat that is silent until its end. */
export const fill = (steps: number, end: string): string => end.padStart(steps, '.');

/** A bar of bass that stays silent. */
export const REST = '. . . . | . . . . | . . . . | . . . .';

const HARD: Record<string, number> = { X: 1.2, x: 1, '-': 0.5 };
const OPEN = [0, 0.15, 0.4, 0.7, 1];

export interface BassStep { interval: number; accent: boolean; slides: boolean; long: number }

export function readBass(text: string): (BassStep | null)[] {
  const line: (BassStep | null)[] = [];
  let last: BassStep | null = null;
  for (const token of text.replaceAll('|', ' ').trim().split(/\s+/)) {
    if (token === '-') {
      if (last) last.long++;
      line.push(null);
      continue;
    }
    last = token === '.' ? null : { interval: parseInt(token, 10), accent: token.includes('^'), slides: token.includes('~'), long: 1 };
    line.push(last);
  }
  return line;
}

/** Raises a note that falls between two of the key's. */
export const inKey = (key: readonly number[], midi: number): number => (key.includes(midi % 12) ? midi : midi + 1);

/** The bass stays between E1 and D sharp 2 whatever the chord. */
export const bottom = (chord: readonly number[]): number => ((((chord[0] - 28) % 12) + 12) % 12) + 28;

/** The chord note nearest to `interval` above the root in the middle of the keyboard. */
export function chordTone(chord: readonly number[], interval: number): number {
  const wanted = bottom(chord) + 24 + interval;
  let best = wanted;
  let off = Infinity;
  for (const n of chord) {
    for (let midi = n % 12; midi < 120; midi += 12) {
      if (Math.abs(midi - wanted) < off) [off, best] = [Math.abs(midi - wanted), midi];
    }
  }
  return best;
}

export const barsOf = (song: Song): number => song.form.length * PHRASE;

/** What one layer plays in one bar, at any level that has it. The listening page draws the same notes. */
export function notesOf(song: Song, layer: Layer, bar: number): Note[] {
  const part = song.form[Math.floor(bar / PHRASE) % song.form.length] as Part;
  if (layer.only && !layer.only.includes(part)) return [];
  const phrase = bar % PHRASE;
  const chords = song.chords[part]!;
  const chord = chords[Math.floor(phrase / 2) % chords.length];
  if (layer.kind === 'tune') {
    return (layer.tune[part] ?? []).filter(([b]) => b === phrase).map(([, step, midi, long]) => ({ step, long, midi: [midi + (layer.up ?? 0)], v: 1 }));
  }
  if (layer.kind === 'bass') {
    const line = readBass(layer.line[phrase % layer.line.length]);
    const low = bottom(chord);
    return line.flatMap((n, step) => {
      if (!n) return [];
      const next = n.slides ? line[(step + n.long) % 16] : null;
      return [{ step, long: n.long, midi: [inKey(song.key, low + n.interval)], v: 1, accent: n.accent, slideTo: next ? inKey(song.key, low + next.interval) : undefined }];
    });
  }
  const { beat } = layer;
  const from = (bar * 16) % beat.length;
  const notes: Note[] = [];
  for (let step = 0; step < 16; step++) {
    const v = HARD[beat[from + step]];
    if (v === undefined) continue;
    if (layer.kind === 'drum') notes.push({ step, long: 1, midi: [], v });
    else if (layer.kind === 'arp') {
      // Its place in the walk counts the strikes since the phrase began, so the walk turns against the bar.
      const struck = Array.from(beat.repeat(Math.ceil((PHRASE * 16) / beat.length)).slice(0, phrase * 16 + step)).filter((c) => c in HARD).length;
      notes.push({ step, long: layer.long, midi: [chordTone(chord, layer.steps[struck % layer.steps.length]) + (layer.up ?? 0)], v });
    } else {
      let long = layer.long ?? 1;
      if (layer.long === undefined) while (long < 32 && !((beat[(from + step + long) % beat.length] ?? '.') in HARD)) long++;
      notes.push({ step, long, midi: chord.slice(1), v });
    }
  }
  return notes;
}

/** Some instruments alone. Each has stems of its own, so the others can fall silent at once. */
export interface Alone { stems: readonly Stems[]; layers: ReadonlySet<number> }

/** How loud a layer is when it plays alone. One that this level leaves out plays as it does at the nearest level that has it. */
export function loudAlone({ loud }: Layer, level: number): number {
  const near = [0, 1, -1, 2, -2, 3, -3, 4, -4].find((by) => (loud[level + by] ?? 0) > 0) ?? 0;
  return loud[level + near];
}

/** A song made ready: each layer's notes for every bar, by step. */
export interface Track {
  song: Song;
  bars: number;
  step(s: Stems, t: number, bar: number, step: number, sd: number, level: number, alone?: Alone): void;
}

export function compose(song: Song): Track {
  const bars = barsOf(song);
  const layers = song.layers.map((layer) => ({
    layer,
    bars: Array.from({ length: bars }, (_, bar) => {
      const steps: (Note | undefined)[] = [];
      for (const n of notesOf(song, layer, bar)) steps[n.step] = n;
      return steps;
    }),
  }));
  return {
    song, bars,
    step(s, t, bar, step, sd, level, alone) {
      const at = step % 2 === 1 ? t + sd * song.swing : t;
      for (const [i, { layer, bars }] of layers.entries()) {
        const v = alone?.layers.has(i) ? loudAlone(layer, level) : layer.loud[level];
        const n = v > 0 ? bars[bar][step] : undefined;
        const tide = layer.moves ? (layer.moves * (1 - Math.cos((((bar % PHRASE) + step / 16) / PHRASE) * 2 * Math.PI))) / 2 : 0;
        if (n) note(() => layer.play(alone?.stems[i] ?? s, at, { midi: n.midi, seconds: n.long * sd, v: v * n.v, open: Math.min(1, OPEN[level] + tide), accent: n.accent, slideTo: n.slideTo }));
      }
    },
  };
}
