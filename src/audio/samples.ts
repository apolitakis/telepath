import SHEETS from '../assets/gun-sounds.json' with { type: 'json' };
import { gain, vary, type Ctx } from './synth.ts';

/**
 * Recordings, which only the guns have. `tools/bang/bake.py` cuts them out of a free library into two long files,
 * and the list beside them says where each take begins, how long it is, and when its loudest moment comes, in seconds.
 */
type Take = readonly [at: number, long: number, peak: number];
type Sheet = keyof typeof SHEETS;
const TAKES = SHEETS as unknown as Record<Sheet, Record<string, Record<string, Take[]>>>;

const sheets = new Map<Sheet, AudioBuffer>();
let asked: Promise<void> | null = null;

/** Reads both files, once. Needs no click, so it can begin with the page. Without them every sound has a plain stand-in. */
export function loadSamples(from = new URL('sounds/', document.baseURI).href): Promise<void> {
  return (asked ??= Promise.all((Object.keys(TAKES) as Sheet[]).map(async (name) => {
    const file = await fetch(`${from}${name}.flac`);
    if (!file.ok) throw new Error(`${name}.flac: ${file.status}`);
    sheets.set(name, await new OfflineAudioContext(2, 1, 48_000).decodeAudioData(await file.arrayBuffer()));
  })).then(() => undefined, (e: unknown) => console.warn('The guns fall back to plain sounds.', e)));
}

/** Another version in place of a gun's shots, until it is taken back with null. Only the listening page has any. */
let other: { whose: string; buffer: AudioBuffer; takes: Take[] } | null = null;
export const instead = (version: typeof other): void => void (other = version);

/** How many takes of something there are. 0 says that there is no such sound. */
export const takesOf = (sheet: Sheet, whose: string, part: string): number => TAKES[sheet][whose]?.[part]?.length ?? 0;

const last = new Map<string, number>();
/** Any take but the one before, since two equal shots in a row are what makes a gun sound like a machine that plays files. */
function another(key: string, many: number): number {
  const was = last.get(key) ?? -1;
  let next = Math.min(many - 1, Math.floor((vary(1) / 2) * (was < 0 ? many : many - 1)));
  if (was >= 0 && many > 1 && next >= was) next++;
  last.set(key, next);
  return next;
}

export interface Played {
  /** 1 is as recorded, less is slower and deeper. */
  rate?: number;
  peak?: number;
  /** How much rate and loudness differ from play to play. */
  loose?: number;
  /** Puts the loudest moment at t, not the beginning. */
  hit?: boolean;
}

/** Plays one take into `to`. False when there is none, or it hasn't arrived yet. */
export function sample(ctx: Ctx, to: AudioNode, t: number, sheet: Sheet, whose: string, part: string, { rate = 1, peak = 1, loose = 0.03, hit = false }: Played = {}): boolean {
  const swapped = other?.whose === whose && part === 'shot' ? other : null;
  const takes = swapped?.takes ?? TAKES[sheet][whose]?.[part];
  const buffer = swapped?.buffer ?? sheets.get(sheet);
  if (!takes || !buffer) return false;
  const [at, long, loudest] = takes[another(`${whose} ${part} ${takes.length}`, takes.length)];
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const speed = rate * vary(loose);
  source.playbackRate.value = speed;
  const level = gain(ctx, peak * vary(loose * 2));
  source.connect(level).connect(to);
  source.start(Math.max(ctx.currentTime, hit ? t - loudest / speed : t), at, long);
  return true;
}
