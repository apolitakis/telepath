/** Independent random streams, so that rolling one more drop never changes the next room. */
export type RngStream = 'world' | 'people' | 'looks' | 'police' | 'birds' | 'rival';

/** sfc32: integer operations only, so it gives the same numbers everywhere. */
export class Rng {
  private readonly s = new Uint32Array(4);

  constructor(seed: string, stream: RngStream) {
    const text = `${stream}/${seed}`;
    for (let k = 0; k < 3; k++) {
      let h = 0x811c9dc5 ^ Math.imul(k + 1, 0x9e3779b9);
      for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
      this.s[k] = h ^ (h >>> 15);
    }
    this.s[3] = 1;
    for (let i = 0; i < 15; i++) this.next();
  }

  /** 0 up to but not including 1. */
  next(): number {
    const s = this.s;
    const t = (s[0] + s[1] + s[3]) | 0;
    s[3] = s[3] + 1;
    s[0] = s[1] ^ (s[1] >>> 9);
    s[1] = s[2] + (s[2] << 3);
    s[2] = ((s[2] << 21) | (s[2] >>> 11)) + t;
    return (t >>> 0) / 4294967296;
  }

  range(lo: number, hi: number): number {
    return lo + (hi - lo) * this.next();
  }

  /** 0 up to but not including n. */
  int(n: number): number {
    return Math.floor(this.next() * n);
  }

  /** For saves. */
  save(): number[] {
    return [...this.s];
  }

  load(state: number[]): void {
    this.s.set(state);
  }
}
