/**
 * How badly the picture and the sound of the game break up, 0 to 1. At the end of a life it grows until nothing is left,
 * and a hard blow shows a little of it long before, so that the end isn't the first time.
 */
import type { World } from '../sim/world.ts';

/** Ticks after you are knocked out: when it begins, when the screen is black, and when there is something to press. */
export const BEGINS = 20;
export const BLACK = 168;
export const ENDS = BLACK + 36;

/** From `out`, the ticks since you were knocked out. 1 is black and silent. */
export function broken(out: number): number {
  const t = Math.max(0, Math.min(1, (out - BEGINS) / (BLACK - BEGINS)));
  // Short fits at first, each worse than the last, and then it is lost.
  const fit = 0.5 + 0.5 * Math.cos(t * Math.PI * 7);
  return t >= 1 ? 1 : Math.min(0.99, t ** 1.25 * (1 - 0.45 * fit * (1 - t)) + (t > 0 ? 0.06 : 0));
}

export class Signal {
  private jolts = 0;

  /** Once, and gone within half a second. */
  jolt(much: number): void {
    this.jolts = Math.max(this.jolts, much);
  }

  /** What a tick did to you. */
  happen(w: World): void {
    for (const { what, how } of w.happened) {
      if (what === 'crash') this.jolt(Math.min(0.5, 0.2 + how * 0.007));
      // `how` of a wound is a twentieth of what it took.
      else if (what === 'hurt' && how > 0.9) this.jolt(Math.min(0.45, how * 0.13));
      else if (what === 'strain') this.jolt(0.1);
    }
  }

  /** For this frame. */
  level(out: number, health: number, seconds: number, dt: number): number {
    this.jolts = this.jolts < 0.02 ? 0 : this.jolts * Math.exp(-dt * 6);
    if (out > 0) return broken(out);
    // Near the end it flickers by itself every few seconds.
    const t = seconds % 2.9;
    return Math.max(this.jolts, health < 25 && t < 0.2 ? 0.16 : 0);
  }
}
