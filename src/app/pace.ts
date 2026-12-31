/** Frames looked at before anything changes. */
const LOOK = 45;
/** Seconds a frame may take. A little slower than 60 a second, so that a screen's own rhythm never counts as slow. */
const SLOW = 1 / 51;
const STEP = 0.86;
const LEAST = 0.55;

/** Keeps the game smooth: when frames come late, the picture gets a little softer, and sharp again once there is room. */
export class Pace {
  scale = 1;
  private frames = 0;
  private slow = 0;
  private good = 0;
  /** Seconds of smooth play before it tries a sharper picture. Longer after every try that failed. */
  private patience = 8;
  private tried = false;

  /** Takes the length of a frame in seconds. True when the scale changed. */
  frame(dt: number): boolean {
    // A page that was hidden, or something loading, says nothing about speed.
    if (dt > 0.2) return false;
    this.frames++;
    this.good += dt;
    if (dt > SLOW) this.slow++;
    if (this.frames < LOOK) return false;
    const late = this.slow > LOOK * 0.4;
    this.frames = this.slow = 0;
    if (late) {
      if (this.tried) this.patience = Math.min(120, this.patience * 2);
      this.tried = false;
      this.good = 0;
      if (this.scale <= LEAST) return false;
      this.scale = Math.max(LEAST, this.scale * STEP);
      return true;
    }
    if (this.scale === 1 || this.good < this.patience) return false;
    this.good = 0;
    this.tried = true;
    this.scale = Math.min(1, this.scale / STEP);
    return true;
  }
}
