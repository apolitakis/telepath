import type { Mixer } from './mixer.ts';
import { note } from './release.ts';
import { onSphere, panner, seenFrom, type Ears } from './space.ts';
import { chain, filter, gain, percussive } from './synth.ts';

export interface Motor { id: number; x: number; y: number; z: number; /** Meters a second. */ speed: number; /** 1 while it pulls away, -1 while it brakes. */ push: number; large: boolean; /** Somebody stands in its way, and that's you. */ honks: boolean }
export interface Crossing { /** Seconds on the clock of the streets. */ time: number; go: boolean; blinks: boolean; speakers: readonly { x: number; y: number; z: number }[] }

const RATE = 22_050, FAST = 13.9;
/** Meters at which a car is half as loud, and how little is still heard. */
const REACH = 9, LEAST = 0.008;
/** Seconds between two birds while one may cross, and when it's about to end. */
const BEAT = 0.9, HURRY = 0.45;

interface Voice { level: GainNode; place: PannerNode; air: GainNode; band: BiquadFilterNode; hum: OscillatorNode[]; hums: GainNode; sings: GainNode; sing: OscillatorNode; sources: AudioScheduledSourceNode[]; honked: number }

/** The road: cars on a cushion of air, whose motors sing as they pull away, horns, and the birds that say when to cross. */
export class Roads {
  private readonly mixer: Mixer;
  private readonly voices = new Map<number, Voice>();
  private waited = Infinity;
  private beat = -1;

  constructor(mixer: Mixer) {
    this.mixer = mixer;
  }

  update(cars: readonly Motor[], crossing: Crossing | null, ears: Ears, dt: number): void {
    this.waited += dt;
    if (this.waited < 0.05) return;
    this.waited = 0;
    const now = this.mixer.ctx.currentTime, keep = new Set<number>();
    for (const c of cars) {
      const at = seenFrom(ears, c.x, c.y, c.z), far = Math.max(0, Math.hypot(at.x, at.y, at.z) - 2.5), loud = (c.large ? 0.34 : 0.24) / (1 + (far / REACH) ** 2);
      if (loud < LEAST) continue;
      keep.add(c.id);
      if (!this.voices.has(c.id)) note(() => this.add(c.id, c.large));
      const v = this.voices.get(c.id)!, fast = Math.min(1, c.speed / FAST), { x, y, z } = onSphere(at);
      [v.place.positionX.value, v.place.positionY.value, v.place.positionZ.value] = [x, y, z];
      v.level.gain.setTargetAtTime(loud, now, 0.08);
      // The cushion hisses a little while it stands, and the wind comes with the speed.
      v.air.gain.setTargetAtTime(0.1 + fast * fast * 0.9, now, 0.1);
      v.band.frequency.setTargetAtTime((c.large ? 260 : 420) + fast * 900, now, 0.1);
      const low = (c.large ? 41 : 55) * (1 + fast * 0.9);
      v.hum.forEach((o, i) => o.frequency.setTargetAtTime(low * [1, 1.504, 2.01][i], now, 0.06));
      v.hums.gain.setTargetAtTime(0.1 + (c.push > 0 ? 0.22 : 0.07) * Math.min(1, fast * 4), now, 0.12);
      v.sing.frequency.setTargetAtTime((c.large ? 190 : 260) * (1 + fast * 2.4), now, 0.05);
      v.sings.gain.setTargetAtTime(c.push === 0 || fast < 0.02 ? 0 : c.push > 0 ? 0.045 : 0.03, now, 0.1);
      if (c.honks && now - v.honked > 3.5) {
        v.honked = now;
        note(() => this.horn(v, now, c.large));
      }
    }
    for (const [id, v] of this.voices) if (!keep.has(id)) this.drop(id, v);
    if (!crossing || (!crossing.go && !crossing.blinks)) return void (this.beat = -1);
    const beat = Math.floor(crossing.time / (crossing.blinks ? HURRY : BEAT));
    if (beat === this.beat) return;
    this.beat = beat;
    // The two masts next to you answer each other.
    const from = crossing.speakers[beat % Math.max(1, crossing.speakers.length)];
    if (from) note(() => this.bird(now, seenFrom(ears, from.x, from.y, from.z), beat % 2 === 1));
  }

  private add(id: number, large: boolean): void {
    const { ctx, sfx, reverb } = this.mixer, now = ctx.currentTime;
    const level = gain(ctx, 0), place = panner(ctx, { x: 0, y: 0, z: -1 }), air = gain(ctx, 0), band = filter(ctx, 'bandpass', 500, 0.5), hums = gain(ctx, 0), sings = gain(ctx, 0);
    chain(level, place, sfx);
    chain(level, gain(ctx, 0.12), reverb);
    const wind = this.hiss();
    chain(wind, band, air, level);
    wind.start(now, (id * 0.77) % 1.5);
    chain(hums, filter(ctx, 'lowpass', large ? 300 : 420, 0.7), level);
    chain(sings, filter(ctx, 'lowpass', 1600, 0.5), level);
    const turn = (type: OscillatorType, hz: number, much: number, to: AudioNode): OscillatorNode => {
      const o = ctx.createOscillator();
      [o.type, o.frequency.value] = [type, hz];
      chain(o, gain(ctx, much), to);
      o.start(now);
      return o;
    };
    const hum = [turn('triangle', 55, 1, hums), turn('triangle', 83, 0.5, hums), turn('sawtooth', 110, 0.12, hums)], sing = turn('triangle', 260, 1, sings);
    this.voices.set(id, { level, place, air, band, hum, hums, sing, sings, sources: [wind, ...hum, sing], honked: -9 });
  }

  /** Noise without an end. */
  private hiss(): AudioBufferSourceNode {
    const { ctx } = this.mixer, out = ctx.createBufferSource();
    if (!noise || noise.sampleRate !== RATE) {
      noise = ctx.createBuffer(1, RATE * 2, RATE);
      const d = noise.getChannelData(0);
      let s = 77;
      for (let i = 0; i < d.length; i++) {
        s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
        d[i] = s / 2147483648 - 1;
      }
    }
    out.buffer = noise;
    out.loop = true;
    return out;
  }

  /** Two notes at once, short and not friendly. */
  private horn(v: Voice, t: number, large: boolean): void {
    const { ctx } = this.mixer, g = gain(ctx, 0), dull = filter(ctx, 'lowpass', 2100, 0.9);
    g.gain.setValueAtTime(0, t);
    for (const [from, long] of [[0, 0.13], [0.2, 0.42]] as const) {
      g.gain.linearRampToValueAtTime(0, t + from);
      g.gain.linearRampToValueAtTime(0.5, t + from + 0.012);
      g.gain.setValueAtTime(0.5, t + from + long);
      g.gain.linearRampToValueAtTime(0, t + from + long + 0.04);
    }
    chain(dull, g, v.level);
    for (const hz of large ? [185, 233] : [392, 494]) for (const off of [0.997, 1.004]) {
      const o = ctx.createOscillator();
      [o.type, o.frequency.value] = ['sawtooth', hz * off];
      chain(o, gain(ctx, 0.35), dull);
      o.start(t);
      o.stop(t + 0.8);
    }
  }

  /** A small bird out of a cheap speaker: two quick calls, or a lower one that answers. */
  private bird(t: number, at: { x: number; y: number; z: number }, answers: boolean): void {
    const { ctx, sfx, reverb } = this.mixer, far = Math.hypot(at.x, at.y, at.z), loud = 0.085 / (1 + (far / 13) ** 2);
    if (loud < 0.004) return;
    const out = gain(ctx, loud), box = filter(ctx, 'bandpass', 2300, 1.1);
    chain(box, out, panner(ctx, onSphere(at)), sfx);
    chain(out, gain(ctx, 0.3), reverb);
    for (const [i, from] of [0, 0.13].entries()) {
      const s = t + from, o = ctx.createOscillator(), g = percussive(ctx, s, 1, 0.006, 0.1), hz = (answers ? 1750 : 2150) * (i ? 0.94 : 1);
      o.type = 'triangle';
      o.frequency.setValueAtTime(hz * 1.05, s);
      o.frequency.exponentialRampToValueAtTime(hz * 1.42, s + 0.035);
      o.frequency.exponentialRampToValueAtTime(hz * 0.92, s + 0.1);
      chain(o, g, box);
      o.start(s);
      o.stop(s + 0.16);
    }
  }

  private drop(id: number, v: Voice): void {
    const now = this.mixer.ctx.currentTime;
    v.level.gain.cancelScheduledValues(now);
    v.level.gain.setTargetAtTime(0, now, 0.08);
    for (const s of v.sources) s.stop(now + 0.5);
    v.sources[0].addEventListener('ended', () => v.place.disconnect());
    this.voices.delete(id);
  }
}

let noise: AudioBuffer | null = null;
