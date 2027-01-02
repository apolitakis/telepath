import type { SoundName } from './sfx.ts';

/** Seconds before the same person may make the same sound again. Others wait 0.03. */
const REST: Partial<Record<SoundName, number>> = { say: 0.5, call: 0.6, notice: 0.8, doubt: 0.4, aim: 0.5, hurt: 0.12, strain: 0.4, locked: 0.25, ring: 0.4, cover: 0.5, fizzle: 0.1, close: 0.12, thud: 0.06, spent: 0.3, clang: 0.05, refund: 0.16, unready: 0.5, kite: 1, ding: 1.5 };
/** The ordinary noise of a street shares a budget. Everything else is news, and always plays. */
const ORDINARY = new Set<SoundName>(['tread', 'say', 'impact', 'thud']);
const BUDGET = 6;
const WINDOW = 0.25;

/** Thins out a hail of sounds, so a busy fight stays readable. */
export class Gate {
  private readonly last = new Map<string, number>();
  private recent: number[] = [];

  ask(name: SoundName, who: number, now: number): boolean {
    const key = `${name} ${who}`;
    if (now - (this.last.get(key) ?? -Infinity) < (REST[name] ?? 0.03)) return false;
    if (ORDINARY.has(name)) {
      this.recent = this.recent.filter((t) => now - t < WINDOW);
      if (this.recent.length >= BUDGET) return false;
      this.recent.push(now);
    }
    this.last.set(key, now);
    return true;
  }
}
