import { TIMES, timeAt } from '../content/hours.ts';

/** Minutes that a day takes, for each level of the setting. 0 stands still. */
const LONG = [0, 48, 24, 6] as const;
/** How long it takes to go to another time of day, in seconds. One sees the sun travel. */
const TRAVEL = 2.6;

/** What time it is in the city. It runs while the game does, and a key sends it to the next time of day. */
export class Clock {
  /** 0 to 24. */
  hour: number;
  private trip: { from: number; to: number; t: number } | null = null;

  constructor(hour: number) {
    this.hour = hour;
  }

  /** Which of the times of day it is, or is on its way to. */
  get time(): number {
    return timeAt(this.trip ? this.trip.to : this.hour);
  }

  /** Sets out for a time of day. The sun goes the way that `by` says, or the shorter one. At once without `slowly`. */
  go(time: number, by = 0, slowly = true): void {
    const { at } = TIMES[time];
    const ahead = (at - this.hour + 48) % 24;
    const far = by > 0 || (by === 0 && ahead <= 12) ? ahead : ahead - 24;
    if (slowly) this.trip = { from: this.hour, to: this.hour + far, t: 0 };
    else [this.hour, this.trip] = [at, null];
  }

  /** `dt` in seconds. Time runs on only while `running`, but the way to another time of day is seen behind a menu too. */
  update(dt: number, cycle: number, running: boolean): void {
    if (this.trip) {
      const { trip } = this;
      trip.t = Math.min(1, trip.t + dt / TRAVEL);
      const k = trip.t * trip.t * (3 - 2 * trip.t);
      this.hour = (trip.from + (trip.to - trip.from) * k + 48) % 24;
      if (trip.t === 1) this.trip = null;
    } else if (running && LONG[cycle] > 0) this.hour = (this.hour + (dt * 24) / (LONG[cycle] * 60)) % 24;
  }
}
