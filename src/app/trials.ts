import { KEEP, newPilot, pilot, type Track } from '../sim/pilot.ts';
import { medal, type Run, type Trial } from '../sim/race.ts';
import type { Air } from '../sim/flight.ts';
import type { World } from '../sim/world.ts';

/** Your best times, and what is known about the run that is on. The rules are in src/sim/race.ts. */

const KEY = 'telepath.trials';
/** The best run of one course. `course` tells whether the course still is what it was. */
export interface Best { course: string; time: number; splits: number[]; track: Track }
export interface Result { time: number; medal: number; /** The best from before, if there was one. */ before: number | null; best: boolean }

/** A course in a word. Another one means that its times no longer count. */
export function signature({ gates, way = [], start }: Trial): string {
  let sum = 7;
  for (const { x, y, z } of [start, ...gates, ...way]) for (const v of [x, y, z]) sum = (Math.imul(sum, 31) + Math.round(v * 2)) | 0;
  for (const { flees } of gates) sum = (Math.imul(sum, 31) + (flees?.speed ?? 0)) | 0;
  return (sum >>> 0).toString(36);
}

export class TimeTrials {
  private readonly kept: Record<string, Best>;
  private readonly flown = new Map<Trial, { track: Track; splits: number[] }>();
  /** The run that is being followed. */
  private run: Run | null = null;
  /** Where you were in it. */
  private track: Track = [];
  private phase: Run['phase'] = 'ready';
  /** The best there was when it began, so that the times at the gates keep comparing with the same run. */
  rival: Best | null = null;
  result: Result | null = null;
  /** At the last gate: how far behind your best, in seconds, and when. */
  gap: { by: number; at: number } | null = null;
  /** A run began, for the first time or again. */
  onBegin: (trial: Trial) => void = () => {};

  constructor() {
    this.kept = read();
  }

  best(trial: Trial): Best | null {
    const b = this.kept[trial.id];
    return b && b.course === signature(trial) ? b : null;
  }

  /** How the pilot flies it, which takes a few milliseconds to find out. */
  shown(trial: Trial, w: World, air: Air): { track: Track; splits: number[] } {
    let f = this.flown.get(trial);
    if (!f) {
      const q = newPilot(trial);
      pilot(w.space, air, q, 60 * 300);
      this.flown.set(trial, (f = { track: q.track, splits: q.run.splits }));
    }
    return f;
  }

  /** Once after every tick. */
  tick(w: World): void {
    const { run } = w.race;
    if (run !== this.run) {
      this.run = run;
      this.track = [];
      this.result = this.gap = null;
      this.phase = 'ready';
      if (run) {
        this.rival = this.best(run.trial);
        this.onBegin(run.trial);
      }
    }
    if (!run) return;
    const p = w.player;
    // By the clock and not by ticks, since slow time has more of those.
    if (run.phase === 'go' || (run.phase === 'done' && this.phase === 'go')) while ((this.track.length / 5) * KEEP <= run.clock * 60) this.track.push(...[p.x, p.y, p.z, p.yaw, p.pitch].map((v) => Math.round(v * 100) / 100));
    for (const e of w.happened) {
      const split = this.rival?.splits[run.at - 1];
      if (e.what === 'gate' && split !== undefined) this.gap = { by: run.clock - split, at: run.clock };
    }
    if (run.phase === 'done' && this.phase !== 'done') {
      const before = this.rival?.time ?? null;
      const best = before === null || run.clock < before;
      this.result = { time: run.clock, medal: medal(run.trial, run.clock), before, best };
      if (best) {
        this.kept[run.trial.id] = { course: signature(run.trial), time: run.clock, splits: run.splits.map((s) => Math.round(s * 1000) / 1000), track: this.track };
        keep(this.kept);
      }
    }
    this.phase = run.phase;
  }
}

function read(): Record<string, Best> {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, Best>;
    return Object.fromEntries(Object.entries(kept).filter(([, b]) => typeof b?.time === 'number' && Array.isArray(b.splits) && Array.isArray(b.track)));
  } catch {
    return {};
  }
}
function keep(kept: Record<string, Best>): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(kept));
  } catch {
    // No storage in this frame, so a best time lasts until the page closes.
  }
}
