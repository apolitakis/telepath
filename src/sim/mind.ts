/**
 * A mind has five parts: what it sees, believes, feels, wants and remembers. Powers change these parts, and what a
 * person does follows from them in people.ts. Nothing here knows about any power.
 */
import type { Wish } from './wishes.ts';

/** The player's number. People count from 1. */
export const PLAYER = 0;
export const NOBODY = -1;

export type Feeling = 'fear' | 'anger' | 'calm' | 'grief' | 'longing';
export const FEELINGS: readonly Feeling[] = ['fear', 'anger', 'calm', 'grief', 'longing'];
/** What is left behind when a feeling is taken away. */
export const OPPOSITE: Record<Feeling, Feeling> = { fear: 'anger', anger: 'calm', calm: 'fear', grief: 'longing', longing: 'grief' };

export interface Feels {
  what: Feeling;
  /** 0 to 1. From STRONG on it decides what somebody does. */
  much: number;
  /** Whom it is about, or NOBODY. */
  about: number;
}
export const STRONG = 0.6;

export type Side = 'friend' | 'foe' | 'none';

/** Where somebody is thought to be. */
export interface Belief {
  who: number;
  x: number; y: number; z: number;
  /** How far they crouched when last seen. */
  low: number;
  /** 0 to 1. A sound is worth less than a look. */
  sure: number;
  tick: number;
  /** Put there by a power, so the world will contradict it. */
  lie: boolean;
}

export interface Memory {
  what: 'hurt' | 'saw' | 'lost' | 'heard' | 'shot' | 'fell' | 'told' | 'lied' | 'blank';
  tick: number;
  who: number;
  x: number; y: number; z: number;
}
/** What somebody saw you do that the police would want to hear of. */
export type Deed = 'gun' | 'flight' | 'force' | 'mind' | 'hurt' | 'body' | 'war';
export interface Tale {
  deeds: { what: Deed; much: number; tick: number }[];
  /** Where it was. */
  x: number; y: number; z: number;
  /** Not before this tick do they try to call. */
  from: number;
}
/** Half a minute. */
export const MEMORY = 1800;

export type Want =
  | { do: 'post' }
  | { do: 'look'; x: number; y: number; z: number; until: number }
  | { do: 'search'; x: number; y: number; z: number; left: number }
  | { do: 'fight'; who: number }
  | { do: 'flee'; who: number; x: number; y: number; z: number }
  | { do: 'mourn'; x: number; y: number; z: number }
  /** Somebody else's idea, in wishes.ts. */
  | Wish
  /** Tied to somebody, and drawn to them. */
  | { do: 'meet'; who: number; until: number }
  | { do: 'go'; who: number; x: number; y: number; z: number };

export interface Mind {
  /** What only this one knows, and thinks about when nothing is wrong. */
  knows?: readonly string[];
  /** Sees: who is in view, and how clearly, 0 to 1. At 1 there is no doubt. */
  readonly sees: Map<number, number>;
  /** Believes: where others are, and whose side they're on. */
  readonly where: Map<number, Belief>;
  readonly sides: Map<number, Side>;
  feels: Feels;
  /** What it feels when nothing happens, and always drifts back to. */
  readonly temper: Feels;
  /** Wants: now, and after that. */
  wants: Want;
  next: Want | null;
  /** Wishes that wait behind the one they're busy with. */
  plans: Wish[];
  /** Remembers: the last half minute, oldest first. */
  remembers: Memory[];
  /** What they would tell the police, until they have. */
  tale: Tale | null;
  /** Lies that broke make it harder to fool, 0 to 1. */
  wary: number;
  /** Knows how to fight and whom to call. A mind takes that along into another body. */
  readonly trained: boolean;
}

export function newMind(temper: Feels, trained = false): Mind {
  return { sees: new Map(), where: new Map(), sides: new Map(), feels: { ...temper }, temper: { ...temper }, wants: { do: 'post' }, next: null, plans: [], remembers: [], tale: null, wary: 0, trained };
}

/** The same mind once more, for a body that shares it. */
export function copyMind(m: Mind): Mind {
  return { ...m, sees: new Map(m.sees), where: new Map([...m.where].map(([who, b]) => [who, { ...b }])), sides: new Map(m.sides), feels: { ...m.feels }, wants: { ...m.wants }, plans: [], remembers: m.remembers.map((e) => ({ ...e })) };
}

export function sideOf(m: Mind, who: number): Side {
  return m.sides.get(who) ?? 'none';
}

export function believe(m: Mind, who: number, x: number, y: number, z: number, sure: number, tick: number, lie = false, low = 0): Belief {
  const b = { who, x, y, z, low, sure, tick, lie };
  m.where.set(who, b);
  return b;
}

export function remember(m: Mind, what: Memory['what'], tick: number, who: number, x: number, y: number, z: number): void {
  if (what === 'blank') m.tale = null;
  // The same thing twice in a row is one memory that lasts longer. Every wound counts, though.
  const last = m.remembers.findLast((e) => e.what === what && e.who === who);
  if (last && what !== 'hurt' && tick - last.tick < 90) Object.assign(last, { tick, x, y, z });
  else m.remembers.push({ what, tick, who, x, y, z });
}

export function recall(m: Mind, what: Memory['what'], tick: number, within = MEMORY): Memory | undefined {
  return m.remembers.findLast((e) => e.what === what && tick - e.tick <= within);
}

/** Adds to a feeling. A new one has to push the old one out first. */
export function feel(m: Mind, what: Feeling, much: number, about = NOBODY): void {
  const f = m.feels;
  if (f.what === what) {
    f.much = Math.min(1, f.much + much);
    if (about !== NOBODY) f.about = about;
  } else if (much >= f.much * 0.6) m.feels = { what, much: Math.min(1, much), about };
  else f.much -= much * 0.6;
}

/** The feeling that decides, if there is one. */
export function ruling(m: Mind): Feeling | null {
  return m.feels.much >= STRONG ? m.feels.what : null;
}

/** One tick of forgetting and calming down. */
export function settle(m: Mind, tick: number): void {
  while (m.remembers.length > 0 && tick - m.remembers[0].tick > MEMORY) m.remembers.shift();
  const f = m.feels;
  const { temper } = m;
  // About a third is gone after ten seconds.
  if (f.what === temper.what) f.much += (temper.much - f.much) * 0.0008;
  else {
    f.much -= 0.0007;
    if (f.much < 0.15) m.feels = { ...temper, much: Math.min(temper.much, 0.15) };
  }
  m.wary = Math.max(0, m.wary - 1 / 3600);
}
