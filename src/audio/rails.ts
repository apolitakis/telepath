import type { Mixer } from './mixer.ts';
import { note } from './release.ts';
import { onSphere, panner, seenFrom, type Ears } from './space.ts';
import { chain, filter, gain, hertz, osc, percussive } from './synth.ts';

export interface Train {
  id: number;
  x: number;
  y: number;
  z: number;
  /** Meters a second, and how hard it turns, 0 to 1. */
  speed: number;
  bend: number;
  /** Seconds since it stopped, or less than nothing while it is on its way. How long it stands. */
  since: number;
  wait: number;
  /** You are in it, so you hear it through its floor. */
  inside: boolean;
}

const RATE = 22_050;
const FAST = 11;
/** Meters at which it is half as loud, and how little is still heard. */
const REACH = 17, LEAST = 0.006;
/** Seconds before the doors shut at which the melody begins. */
const MELODY = 7.5;
/** A tune for each station, in MIDI notes, one every 0.19 seconds. 0 is a rest. */
const TUNES = [[74, 78, 81, 86, 85, 81, 78, 0, 76, 79, 83, 88, 86, 0, 86], [79, 76, 72, 76, 79, 84, 83, 0, 81, 77, 74, 77, 79, 0, 72]] as const;

/** Two seconds of wheels at full speed: steel that rolls, and two pairs of wheels over two joints of the rail. */
export function rolling(): Float32Array<ArrayBuffer> {
  const length = RATE * 2, out = new Float32Array(length);
  let s = 4711, low = 0, mid = 0, high = 0;
  const knocks = [0.10, 0.27, 0.82, 0.99, 1.13, 1.30, 1.84, 1.975];
  for (let i = 0; i < length * 2; i++) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const n = s / 2147483648 - 1, t = (i % length) / RATE;
    high += (n - high) * 0.5;
    mid += (high - mid) * 0.09;
    low += (mid - low) * 0.05;
    let knock = 0;
    for (const at of knocks) { const d = t - at; if (d >= 0 && d < 0.2) knock += Math.exp(-d * 34) * (Math.sin(d * 2 * Math.PI * 86) * 0.8 + (high - mid) * 1.1); }
    // A wheel is never quite round.
    out[i % length] = low * 3.4 * (1 + 0.25 * Math.sin(t * Math.PI * 9)) + (mid - low) * 0.5 + (high - mid) * 0.05 + knock * 0.5;
  }
  return out;
}

interface Voice { level: GainNode; dull: BiquadFilterNode; place: PannerNode; roll: AudioBufferSourceNode; rolls: GainNode; hum: OscillatorNode[]; hums: GainNode; cry: OscillatorNode[]; cries: GainNode; sources: (OscillatorNode | AudioBufferSourceNode)[]; /** What it has sounded at this stop already. */ done: number }

/** What the motors sing as they get going: the switches in an old inverter step up through the notes before they hum on with the wheels. */
const STEPS = [58, 60, 62, 63, 65, 67, 69, 70, 72] as const;

/** The trains of the Loop Line: wheels, motors, wheels that cry in a corner, air for the doors, and the melody before they shut. */
export class Rails {
  private readonly mixer: Mixer;
  private readonly voices = new Map<number, Voice>();
  private loop: AudioBuffer | null = null;
  private waited = Infinity;

  constructor(mixer: Mixer) {
    this.mixer = mixer;
  }

  update(trains: readonly Train[], ears: Ears, dt: number): void {
    this.waited += dt;
    if (this.waited < 0.05) return;
    this.waited = 0;
    const now = this.mixer.ctx.currentTime, keep = new Set<number>();
    for (const t of trains) {
      const at = seenFrom(ears, t.x, t.y, t.z), far = t.inside ? 0 : Math.max(0, Math.hypot(at.x, at.y, at.z) - 9), loud = (t.inside ? 0.28 : 0.5) / (1 + (far / REACH) ** 2);
      if (loud < LEAST) continue;
      keep.add(t.id);
      if (!this.voices.has(t.id)) note(() => this.add(t));
      const v = this.voices.get(t.id)!, fast = Math.min(1, t.speed / FAST);
      const { x, y, z } = onSphere(t.inside ? { x: 0, y: -1, z: -0.3 } : at);
      [v.place.positionX.value, v.place.positionY.value, v.place.positionZ.value] = [x, y, z];
      v.level.gain.setTargetAtTime(loud, now, 0.1);
      v.dull.frequency.setTargetAtTime(t.inside ? 1500 : 8000 / (1 + (far / 30) ** 1.4), now, 0.15);
      v.roll.playbackRate.setTargetAtTime(Math.max(0.06, fast), now, 0.1);
      v.rolls.gain.setTargetAtTime(fast < 0.01 ? 0 : 0.25 + fast * 0.75, now, 0.15);
      // The motors sing going up and coming down, and only a little in between.
      const sings = fast < 0.01 ? 0 : fast < 0.97 ? 1 : 0.35, step = Math.min(STEPS.length - 1, Math.floor(fast * 2.6 * STEPS.length));
      const hz = fast < 1 / 2.6 ? hertz(STEPS[step]) : hertz(STEPS[STEPS.length - 1]) * (0.62 + fast);
      // Standing, there is still the fan in the roof.
      v.hum.forEach((o, i) => o.frequency.setTargetAtTime((fast < 0.01 ? 98 : hz) * [1, 2.003, 3.01][i], now, 0.018));
      v.hums.gain.setTargetAtTime(fast < 0.01 ? 0.05 : sings * 0.11, now, 0.12);
      v.cry.forEach((o, i) => o.frequency.setTargetAtTime([2310, 3470][i] * (0.9 + fast * 0.1), now, 0.3));
      v.cries.gain.setTargetAtTime(t.bend * fast * 0.022, now, 0.4);
      if (t.since < 0) v.done = 0;
      else {
        const sound = (bit: number, when: boolean, call: () => void): void => { if (when && !(v.done & bit)) { v.done |= bit; note(call); } };
        const left = t.wait - t.since;
        sound(1, t.since > 0.5 && t.since < 3, () => this.air(v, now));
        sound(2, left < MELODY && left > 4.5, () => this.tune(v, now, TUNES[t.z < 0 ? 0 : 1]));
        sound(4, left < 3.4 && left > 1, () => { this.chime(v, now); this.air(v, now + 0.6); });
      }
    }
    for (const [id, v] of this.voices) if (!keep.has(id)) this.drop(id, v);
  }

  private add({ id, since, wait }: Train): void {
    const { ctx, sfx, reverb } = this.mixer, now = ctx.currentTime;
    if (!this.loop) {
      const samples = rolling();
      this.loop = ctx.createBuffer(1, samples.length, RATE);
      this.loop.copyToChannel(samples, 0);
    }
    const level = gain(ctx, 0), dull = filter(ctx, 'lowpass', 2000, 0.5), place = panner(ctx, { x: 0, y: 0, z: -1 });
    chain(dull, level, place, sfx);
    chain(level, gain(ctx, 0.16), reverb);
    const roll = ctx.createBufferSource(), rolls = gain(ctx, 0);
    roll.buffer = this.loop;
    roll.loop = true;
    chain(roll, rolls, dull);
    roll.start(now, (id * 0.77) % 2);
    const turn = (type: OscillatorType, much: number, to: AudioNode): OscillatorNode => {
      const o = ctx.createOscillator();
      o.type = type;
      chain(o, gain(ctx, much), to);
      o.start(now);
      return o;
    };
    const hums = gain(ctx, 0), cries = gain(ctx, 0);
    chain(hums, filter(ctx, 'lowpass', 1400, 0.6), dull);
    chain(cries, dull);
    const hum = [turn('triangle', 0.8, hums), turn('triangle', 0.35, hums), turn('sine', 0.2, hums)], cry = [turn('sine', 1, cries), turn('sine', 0.5, cries)];
    // Whoever comes by late hasn't heard the start of it, and doesn't hear it now.
    this.voices.set(id, { level, dull, place, roll, rolls, hum, hums, cry, cries, sources: [roll, ...hum, ...cry], done: since > 3 ? 1 | (wait - since < MELODY - 0.5 ? 2 : 0) : 0 });
  }

  /** Doors that run on air. */
  private air(v: Voice, t: number): void {
    const { ctx } = this.mixer, hiss = ctx.createBufferSource(), g = percussive(ctx, t, 0.5, 0.03, 0.7);
    hiss.buffer = this.loop;
    hiss.playbackRate.value = 6;
    chain(hiss, filter(ctx, 'highpass', 2400, 0.7), g, v.dull);
    hiss.start(t);
    hiss.stop(t + 0.8);
    const shut = osc(ctx, 'sine', 74, t + 1.05, 0.2);
    chain(shut, percussive(ctx, t + 1.05, 0.5, 0.004, 0.16), v.dull);
  }

  /** Two notes for the doors. */
  private chime(v: Voice, t: number): void {
    [[88, 0], [84, 0.28], [88, 0.56], [84, 0.84]].forEach(([n, d]) => this.bell(v, n, t + d, 0.05));
  }

  private tune(v: Voice, t: number, notes: readonly number[]): void {
    notes.forEach((n, i) => { if (n) this.bell(v, n, t + i * 0.19, 0.075); });
  }

  /** One note out of a speaker that has hung there for thirty years. */
  private bell(v: Voice, n: number, t: number, loud: number): void {
    const { ctx } = this.mixer;
    for (const [k, much, long] of [[1, 1, 0.9], [2, 0.4, 0.5], [5.4, 0.12, 0.14]]) chain(osc(ctx, 'sine', hertz(n) * k, t, long), percussive(ctx, t, loud * much * 2, 0.004, long), v.dull);
  }

  private drop(id: number, { level, place, sources }: Voice): void {
    const now = this.mixer.ctx.currentTime;
    level.gain.cancelScheduledValues(now);
    level.gain.setTargetAtTime(0, now, 0.1);
    for (const s of sources) s.stop(now + 0.8);
    sources[0].addEventListener('ended', () => place.disconnect());
    this.voices.delete(id);
  }
}
