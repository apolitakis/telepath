import type { Mixer } from './mixer.ts';
import { note } from './release.ts';
import { onSphere, panner, seenFrom, type Ears, type Spot } from './space.ts';
import { chain, distort, filter, gain, hertz, noise, osc, percussive, sustained } from './synth.ts';

/** The city's tune: how many seconds it has played, or -1, and the speakers near you, the nearest one first. */
export interface Tune { at: number; poles: readonly Spot[] }

/** Seconds a beat, and the notes: beat, pitch. Five tones and no more, as in old school songs there. It ends where it began, an octave up. */
const BEAT = 0.72;
const NOTES: readonly (readonly [beat: number, midi: number])[] = [
  [0, 72], [1, 74], [1.5, 77], [3, 81], [4, 79], [4.5, 77], [6, 74], [7, 72], [7.5, 69], [9, 74], [10, 77], [10.5, 79], [12, 81], [13, 84], [13.5, 79], [15, 74], [16, 79], [16.5, 77],
];
const LOW: readonly (readonly [beat: number, midi: number])[] = [[0, 53], [3, 57], [6, 50], [9, 58], [12, 53], [15, 55], [16.5, 53]];
/** Sound needs its time, so the pole at the next corner is late. And meters at which one is half as loud. */
const SPEED = 343, REACH = 34;
/** How much of the music is left meanwhile. */
const UNDER = 0.1;

interface Horn { from: Spot; late: DelayNode; air: BiquadFilterNode; level: GainNode; place: PannerNode }

export class Tunes {
  private readonly mixer: Mixer;
  private horns: Horn[] = [];
  private bus: GainNode | null = null;
  private waited = Infinity;

  constructor(mixer: Mixer) {
    this.mixer = mixer;
  }

  update(tune: Tune | null, ears: Ears, dt: number): void {
    const now = this.mixer.ctx.currentTime;
    if (!tune || tune.at < 0) return this.end(now);
    if (!this.bus) {
      // Whoever comes late hears the rest of it.
      if (tune.poles.length === 0) return;
      note(() => this.begin(tune, ears, now));
    }
    this.waited += dt;
    if (this.waited < 0.05) return;
    this.waited = 0;
    for (const h of this.horns) this.aim(h, ears, now, 0.12);
  }

  private aim(h: Horn, ears: Ears, now: number, soft: number): void {
    const at = seenFrom(ears, h.from.x, h.from.y, h.from.z), far = Math.hypot(at.x, at.y, at.z), to = onSphere(at);
    [h.place.positionX.value, h.place.positionY.value, h.place.positionZ.value] = [to.x, to.y, to.z];
    h.level.gain.setTargetAtTime(0.3 / (1 + (far / REACH) ** 1.7), now, soft);
    h.air.frequency.setTargetAtTime(Math.max(900, 5200 - far * 24), now, soft);
    h.late.delayTime.setTargetAtTime(Math.min(1.4, far / SPEED + 0.02), now, 0.3);
  }

  private begin({ at, poles }: Tune, ears: Ears, now: number): void {
    const { ctx, sfx, reverb, music } = this.mixer;
    const bus = (this.bus = gain(ctx, 1)), low = filter(ctx, 'highpass', 340, 0.8), nose = filter(ctx, 'peaking', 1250, 1.1), out = gain(ctx, 1);
    nose.gain.value = 7;
    chain(bus, low, nose, distort(ctx, 1.6), filter(ctx, 'lowpass', 4600, 0.6), out);
    this.horns = poles.map((from) => {
      const h: Horn = { from, late: ctx.createDelay(1.6), air: filter(ctx, 'lowpass', 4000, 0.5), level: gain(ctx, 0), place: panner(ctx, { x: 0, y: 0, z: -1 }) };
      h.late.delayTime.value = Math.min(1.4, Math.hypot(from.x - ears.x, from.y - ears.y, from.z - ears.z) / SPEED + 0.02);
      chain(out, h.late, h.air, h.level, h.place, sfx);
      chain(h.level, gain(ctx, 0.55), reverb);
      this.aim(h, ears, now, 0.01);
      return h;
    });
    // Everything else steps back for it.
    music.gain.setTargetAtTime(UNDER, now, 0.5);
    // The horns are switched on a moment before: a click, and the hum of an old amplifier.
    if (at < 0.5) chain(noise(ctx, now, 0.05), filter(ctx, 'bandpass', 1500, 1), percussive(ctx, now, 0.5, 0.001, 0.04), bus);
    for (const [hz, much] of [[100, 0.02], [200, 0.006], [300, 0.004]]) chain(osc(ctx, 'triangle', hz, now, 17), sustained(ctx, now, much, 0.1, 14.6, 1.2), bus);
    const start = now + 0.45 - at;
    for (const [beat, midi] of NOTES) this.bell(bus, hertz(midi), start + beat * BEAT, 0.26, 2.5);
    for (const [beat, midi] of LOW) {
      this.bell(bus, hertz(midi + 12), start + beat * BEAT, 0.13, 3);
      this.bell(bus, hertz(midi + 19), start + beat * BEAT + 0.02, 0.07, 2.6);
    }
  }

  /** A rod that is struck softly, off a tape that has been played every evening for years. */
  private bell(bus: GainNode, hz: number, t: number, loud: number, long: number): void {
    const { ctx } = this.mixer;
    if (t < ctx.currentTime) return;
    const worn = osc(ctx, 'sine', 0.7, t, long), deep = gain(ctx, 7);
    chain(worn, deep);
    for (const [k, much, ring] of [[1, 1, 1], [2, 0.42, 0.7], [3.01, 0.2, 0.4], [5.43, 0.1, 0.16]]) {
      const o = osc(ctx, 'sine', hz * k, t, long * ring);
      deep.connect(o.detune);
      chain(o, percussive(ctx, t, loud * much, 0.006, long * ring), bus);
    }
  }

  private end(now: number): void {
    if (!this.bus) return;
    const { horns, bus } = this;
    this.mixer.music.gain.setTargetAtTime(1, now, 1.4);
    bus.gain.setTargetAtTime(0, now, 0.3);
    setTimeout(() => { bus.disconnect(); for (const h of horns) for (const n of [h.late, h.air, h.level, h.place]) n.disconnect(); }, 3000);
    [this.bus, this.horns] = [null, []];
  }
}
