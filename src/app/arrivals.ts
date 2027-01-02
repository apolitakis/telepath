import type { Name } from '../content/mile/names.ts';

/** Seconds in a place until it counts. In a fast flight that leaves out the corners one only brushes. */
const HOLD = 0.8;
/** Seconds away until a name is said again, so that walking along a border doesn't say two of them in turns. */
const AWAY = 60;
/** Nobody moves this far in a frame. It was a trip on the map, or a new start. */
const JUMP = 150;

/** Says when somebody has entered another neighborhood. */
export class Arrivals {
  private time = 0;
  private held = 0;
  private now = '';
  private next = '';
  private at: readonly [x: number, z: number] | null = null;
  /** When you were last in each. */
  private readonly seen = new Map<string, number>();

  /** Once a frame: where you are, if that has a name, and the seconds since the last time. Gives the name to show, or nothing. */
  update(here: Name | null, x: number, z: number, seconds: number): Name | null {
    this.time += seconds;
    if (this.at && Math.hypot(x - this.at[0], z - this.at[1]) > JUMP) {
      this.seen.clear();
      this.now = this.next = '';
    }
    this.at = [x, z];
    if (this.now) this.seen.set(this.now, this.time);
    if (!here || here.en === this.now) {
      this.next = '';
      return null;
    }
    if (here.en !== this.next) [this.next, this.held] = [here.en, 0];
    this.held += seconds;
    if (this.held < HOLD) return null;
    this.now = here.en;
    const last = this.seen.get(here.en);
    this.seen.set(here.en, this.time);
    return last === undefined || this.time - last > AWAY ? here : null;
  }
}
