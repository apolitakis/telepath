/** Seconds. The music rises fast and falls slowly, and a level holds for a few bars, so it never flickers. */
const RISE = 0.8;
const FALL = 5;
const HOLD = 6.5;
/** How far past a level tension has to go before the music follows. */
const EDGE = 0.6;

/** Turns tension, 0 to 4, into one of the five levels. Knows nothing about sound, so it can be tested. */
export class Heat {
  level = 0;
  private heat = 0;
  private changed = -Infinity;
  private last: number | null = null;

  /** `now` is in seconds and only ever grows. Returns the level the music should be at. */
  update(tension: number, now: number): number {
    const dt = this.last === null ? 0 : Math.min(now - this.last, 0.5);
    this.last = now;
    this.heat += (tension - this.heat) * (1 - Math.exp(-dt / (tension > this.heat ? RISE : FALL)));
    // Trouble goes straight to where it is heading, and peace comes back one level at a time.
    const heading = Math.min(4, Math.floor(tension + 1 - EDGE));
    if (this.heat >= this.level + EDGE && heading > this.level) this.set(heading, now);
    else if (this.heat < this.level - EDGE && now - this.changed >= HOLD) this.set(this.level - 1, now);
    return this.level;
  }

  private set(level: number, now: number): void {
    this.level = level;
    this.changed = now;
  }
}
