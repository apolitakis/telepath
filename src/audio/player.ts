import { createStems, impact, ownStems, riser, type Stems } from './instruments.ts';
import type { Mixer } from './mixer.ts';
import { note } from './release.ts';
import type { Track } from './song.ts';

/** Seconds of music scheduled ahead, so a slow frame doesn't leave a hole. */
const AHEAD = 0.25;

/** Plays one track, moving between its levels only on bar lines. */
export class Player {
  private readonly mixer: Mixer;
  private readonly split: boolean;
  private own: ReturnType<typeof ownStems>[] = [];
  private alone: ReadonlySet<number> = new Set();
  private track: Track | null = null;
  private stems: Stems | null = null;
  private out: GainNode | null = null;
  private next = 0;
  private at = 0;
  private wanted = 0;
  private level = 0;
  /** When the track came to its end, if `update` was given one. */
  over: number | null = null;
  /** The step on which a swell lands. */
  private lands = -1;
  /** A bar asked for by `jump`. */
  private target: number | null = null;
  /** When each bar begins, from the one being heard to the last one scheduled. */
  private marks: { t: number; bar: number; level: number }[] = [];

  /** With `split`, every instrument gets a way out of its own, and `solo` works. The game does without. */
  constructor(mixer: Mixer, split = false) {
    this.mixer = mixer;
    this.split = split;
  }

  /** `from` is the time of its first note, if that should be later than now. */
  play(track: Track, level: number, fade = 0.2, from = 0): void {
    this.stop(fade);
    const { ctx } = this.mixer;
    this.track = track;
    this.out = ctx.createGain();
    this.out.connect(this.mixer.music);
    this.stems = createStems(ctx, this.out, this.mixer.hall, 15 / track.song.bpm);
    this.own = this.split ? track.song.layers.map(() => ownStems(this.stems!)) : [];
    this.solo(new Set(), 0);
    this.next = Math.max(ctx.currentTime + 0.1, from);
    this.over = null;
    this.at = 0;
    this.level = this.wanted = level;
    this.lands = -1;
    this.target = null;
    this.marks = [];
  }

  /** Goes on from another bar at the next bar line. Right after `play`, starts there. */
  jump(bar: number): void {
    this.target = bar;
  }

  /** What is coming out of the speakers now: the bar, with how much of it has gone by as a fraction, and the level. */
  heard(): { bar: number; level: number } | null {
    const { track, marks } = this;
    if (!track || marks.length === 0) return null;
    const now = this.mixer.ctx.currentTime;
    const { t, bar, level } = marks.findLast((m) => m.t <= now) ?? marks[0];
    return { bar: bar + Math.max(0, Math.min(0.999, (now - t) / (240 / track.song.bpm))), level };
  }

  stop(seconds = 1.5): void {
    const { out, stems } = this;
    if (!out || !stems) return;
    const { currentTime } = this.mixer.ctx;
    for (const { gain } of [out, stems.reverb]) {
      gain.setValueAtTime(gain.value, currentTime);
      gain.linearRampToValueAtTime(0, currentTime + seconds);
    }
    setTimeout(() => {
      stems.end();
      out.disconnect();
      stems.reverb.disconnect();
    }, (seconds + 0.5) * 1000);
    this.track = this.stems = this.out = null;
  }

  /** Only these instruments are heard, by their place in the song. None means all of them. */
  solo(layers: ReadonlySet<number>, seconds = 0.012): void {
    this.alone = layers;
    if (seconds > 0) this.own.forEach((o, i) => o.level(layers.size === 0 || layers.has(i) ? 1 : 0, seconds));
  }

  /** Takes effect at the next bar line. */
  setLevel(level: number): void {
    this.wanted = level;
  }

  /** Call every frame or so. After so many `rounds` it falls silent on the bar line, but never in the middle of a fight. */
  update(rounds = Infinity): void {
    const { track, stems } = this;
    if (!track || !stems || this.over !== null) return;
    const now = this.mixer.ctx.currentTime;
    const sd = 15 / track.song.bpm;
    // After a hidden tab, skip what was missed and keep the beat.
    while (this.next < now - 0.1) {
      this.next += sd;
      this.at++;
    }
    while (this.next < now + AHEAD) {
      const step = this.at % 16;
      if (step === 0) {
        this.level = this.wanted;
        if (this.level < 3 && this.at >= rounds * track.bars * 16) {
          this.over = this.next;
          return;
        }
        if (this.target !== null) {
          this.at = this.target * 16;
          this.target = null;
          this.lands = -1;
        }
      }
      const bar = Math.floor(this.at / 16) % track.bars;
      if (step === 0 || this.marks.length === 0) {
        this.marks = this.marks.filter((_, i) => (this.marks[i + 1]?.t ?? Infinity) > now);
        this.marks.push({ t: this.next - step * sd, bar, level: this.level });
      }
      track.step(stems, this.next, bar, step, sd, this.level, this.split ? { stems: this.own.map((o) => o.stems), layers: this.alone } : undefined);
      this.next += sd;
      this.at++;
    }
  }

  /** A riser into the next bar line and an impact on it, where the music steps up. */
  swell(level: number): void {
    const { track, stems } = this;
    this.wanted = level;
    if (!track || !stems || this.lands >= this.at) return;
    const sd = 15 / track.song.bpm;
    const steps = (16 - (this.at % 16)) % 16;
    const hit = this.next + steps * sd;
    this.lands = this.at + steps;
    const long = Math.min(hit - this.mixer.ctx.currentTime - 0.03, 1.8);
    // With the bar line this close there is only time for the impact.
    if (long > 0.35) note(() => riser(stems, hit - long, long));
    note(() => impact(stems, hit, 1));
  }
}
