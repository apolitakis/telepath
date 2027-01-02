import type { Mixer } from './mixer.ts';
import { note } from './release.ts';
import { onSphere, panner, seenFrom, type Ears } from './space.ts';
import { chain, filter, gain, noise, osc, percussive, sustained } from './synth.ts';

/** A cradle or a glass elevator near you. `speed` is meters a second, up or down. */
export interface Hoist { id: number; x: number; y: number; z: number; speed: number; cradle: boolean; /** Of a crane: its winch, or the arc of somebody who welds. Or a cabin of the ropeway. */ kind?: 'winch' | 'arc' | 'rope'; /** It beeps, since it comes down near people. */ warns?: boolean }

/** Meters at which one is half as loud, and how little is still heard. */
const REACH = 7, LEAST = 0.006;
interface Voice { level: GainNode; place: PannerNode; runs: GainNode; turns: OscillatorNode[]; moved: boolean; wipes: number }

/** What goes up and down the walls: a winch that buzzes and rubber on wet glass, or an elevator that hums and says with two bells that it's there. */
export class HoistSounds {
  private readonly mixer: Mixer;
  private readonly voices = new Map<number, Voice>();
  private waited = Infinity;
  private spits: AudioBuffer | null = null;

  constructor(mixer: Mixer) {
    this.mixer = mixer;
  }

  update(list: readonly Hoist[], ears: Ears, dt: number): void {
    this.waited += dt;
    if (this.waited < 0.05) return;
    this.waited = 0;
    const now = this.mixer.ctx.currentTime, keep = new Set<number>();
    for (const h of list) {
      const at = seenFrom(ears, h.x, h.y, h.z), far = Math.max(0, Math.hypot(at.x, at.y, at.z) - 1.5), loud = 0.5 / (1 + (far / (h.kind ? REACH * 1.8 : REACH)) ** 2);
      if (loud < LEAST) continue;
      keep.add(h.id);
      if (!this.voices.has(h.id)) note(() => this.add(h, now));
      const v = this.voices.get(h.id);
      if (!v) continue;
      const { x, y, z } = onSphere(at), fast = Math.abs(h.speed), moves = fast > 0.04;
      [v.place.positionX.value, v.place.positionY.value, v.place.positionZ.value] = [x, y, z];
      v.level.gain.setTargetAtTime(loud, now, 0.08);
      if (h.kind === 'arc') continue;
      if (h.kind === 'rope') { this.rope(h, v, now); continue; }
      if (h.kind) { this.winch(h, v, now); continue; }
      v.runs.gain.setTargetAtTime(moves ? (h.cradle ? 0.16 : 0.08 + Math.min(1, fast / 6) * 0.2) : 0, now, moves ? 0.12 : 0.05);
      const low = h.cradle ? 92 * (h.speed > 0 ? 1 : 1.12) : 62 + Math.min(8, fast) * 15;
      v.turns.forEach((o, i) => o.frequency.setTargetAtTime(low * [1, 2.01, 5.03][i], now, 0.08));
      if (v.moved && !moves) note(() => (h.cradle ? this.clunk(v, now) : this.bells(v, now)));
      v.moved = moves;
      if (h.cradle && now > v.wipes) {
        v.wipes = now + 1.6 + ((Math.imul(h.id + 1, 7919) + Math.floor(now * 10)) % 23) / 10;
        if (!moves) note(() => this.wipe(v, now));
      }
    }
    for (const [id, v] of this.voices) if (!keep.has(id)) this.drop(id, v);
  }

  /** The winch of a crane growls lower the heavier its work is, a chain clanks when it stops, and it beeps near people. */
  private winch(h: Hoist, v: Voice, now: number): void {
    const fast = Math.abs(h.speed), moves = fast > 0.04, low = (h.speed > 0 ? 52 : 60) + Math.min(4, fast) * 9;
    v.runs.gain.setTargetAtTime(moves ? 0.13 + Math.min(1, fast / 4) * 0.15 : 0, now, moves ? 0.2 : 0.08);
    v.turns.forEach((o, i) => o.frequency.setTargetAtTime(low * [1, 3.02, 7.1][i], now, 0.15));
    if (v.moved && !moves) note(() => { this.clunk(v, now); this.clunk(v, now + 0.16); });
    v.moved = moves;
    if (!h.warns || now < v.wipes) return;
    v.wipes = now + 0.96;
    const { ctx } = this.mixer;
    note(() => chain(osc(ctx, 'square', 1245, now, 0.3), filter(ctx, 'lowpass', 2600, 0.6), sustained(ctx, now, 0.05, 0.004, 0.2, 0.03), v.level));
  }

  /** A cable that hums, and the grip that clatters over the wheels of every mast. */
  private rope(h: Hoist, v: Voice, now: number): void {
    v.runs.gain.setTargetAtTime(0.008 + (h.speed / 7) * 0.024, now, 0.2);
    v.turns.forEach((o, i) => o.frequency.setTargetAtTime((70 + h.speed * 9) * [1, 2.01, 4.02][i], now, 0.2));
    // It rings as it comes into a station.
    if (v.moved && h.speed < 2) note(() => this.bells(v, now));
    v.moved = h.speed > 4 || (v.moved && h.speed >= 2);
    if (!h.warns || now < v.wipes) return;
    v.wipes = now + 0.085;
    const { ctx } = this.mixer;
    note(() => { chain(noise(ctx, now, 0.06), filter(ctx, 'bandpass', 1500 + Math.random() * 500, 3), percussive(ctx, now, 0.55, 0.001, 0.05), v.level); chain(osc(ctx, 'triangle', 150, now, 0.09), percussive(ctx, now, 0.42, 0.001, 0.07), v.level); });
  }

  /** An arc: mains hum chopped to pieces, and a hiss that spits. */
  private arc(level: GainNode, now: number): OscillatorNode[] {
    const { ctx } = this.mixer, spit = gain(ctx, 0.5), hiss = ctx.createBufferSource();
    if (!this.spits) {
      const long = ctx.sampleRate * 2, wave = (this.spits = ctx.createBuffer(1, long, ctx.sampleRate)).getChannelData(0);
      let on = 1;
      for (let i = 0; i < long; i++) {
        if (i % 190 === 0) on = Math.random() < 0.34 ? 0.15 : 0.4 + Math.random() * 0.9;
        wave[i] = (Math.random() * 2 - 1) * on;
      }
    }
    [hiss.buffer, hiss.loop] = [this.spits, true];
    chain(hiss, filter(ctx, 'bandpass', 4200, 0.5), spit, level);
    hiss.start(now);
    const hum = ctx.createOscillator();
    [hum.type, hum.frequency.value] = ['sawtooth', 100];
    chain(hum, filter(ctx, 'bandpass', 900, 0.7), gain(ctx, 0.16), level);
    hum.start(now);
    hum.addEventListener('ended', () => hiss.stop());
    return [hum];
  }

  private add({ id, cradle, kind }: Hoist, now: number): void {
    const { ctx, sfx, reverb } = this.mixer, level = gain(ctx, 0), place = panner(ctx, { x: 0, y: 0, z: -1 }), runs = gain(ctx, 0), box = cradle || kind ? filter(ctx, 'bandpass', kind ? 430 : 620, kind ? 0.5 : 0.8) : filter(ctx, 'lowpass', 520, 0.6);
    chain(level, place, sfx);
    chain(level, gain(ctx, 0.2), reverb);
    if (kind === 'arc') return void this.voices.set(id, { level, place, runs, turns: this.arc(level, now), moved: false, wipes: 0 });
    chain(box, runs, level);
    const turns = ([['sawtooth', 1], [cradle ? 'square' : 'triangle', 0.5], ['triangle', cradle ? 0.3 : 0.12]] as const).map(([type, much], i) => {
      const o = ctx.createOscillator();
      [o.type, o.frequency.value] = [type, 80 * (i + 1)];
      chain(o, gain(ctx, much), box);
      o.start(now);
      return o;
    });
    this.voices.set(id, { level, place, runs, turns, moved: false, wipes: now + 0.6 });
  }

  /** Two bells, the second one lower: here you are. */
  private bells(v: Voice, t: number): void {
    const { ctx } = this.mixer;
    for (const [from, hz] of [[0, 1318.5], [0.34, 1046.5]]) for (const [k, much, long] of [[1, 0.2, 1.3], [2.76, 0.05, 0.5], [5.4, 0.02, 0.2]]) chain(osc(ctx, 'sine', hz * k, t + from, long), percussive(ctx, t + from, much, 0.003, long), v.level);
  }

  private clunk(v: Voice, t: number): void {
    const { ctx } = this.mixer;
    chain(osc(ctx, 'triangle', 84, t, 0.2), percussive(ctx, t, 0.5, 0.002, 0.14), v.level);
    chain(noise(ctx, t, 0.12), filter(ctx, 'bandpass', 1900, 2), percussive(ctx, t, 0.35, 0.001, 0.07), v.level);
  }

  /** Rubber over wet glass: water, and a squeak that climbs. */
  private wipe(v: Voice, t: number): void {
    const { ctx } = this.mixer, long = 0.62;
    chain(noise(ctx, t, long + 0.1), filter(ctx, 'bandpass', 3400, 0.9), sustained(ctx, t, 0.1, 0.08, long * 0.5, 0.2), v.level);
    const o = osc(ctx, 'triangle', 900, t + 0.1, long);
    o.frequency.setValueAtTime(820, t + 0.1);
    o.frequency.linearRampToValueAtTime(1180, t + 0.42);
    o.frequency.linearRampToValueAtTime(1040, t + 0.62);
    const shake = osc(ctx, 'sine', 34, t + 0.1, long), deep = gain(ctx, 90);
    chain(shake, deep);
    deep.connect(o.frequency);
    chain(o, sustained(ctx, t + 0.1, 0.045, 0.06, 0.22, 0.16), v.level);
  }

  private drop(id: number, v: Voice): void {
    const now = this.mixer.ctx.currentTime;
    v.level.gain.cancelScheduledValues(now);
    v.level.gain.setTargetAtTime(0, now, 0.08);
    for (const o of v.turns) o.stop(now + 0.5);
    v.turns[0].addEventListener('ended', () => v.place.disconnect());
    this.voices.delete(id);
  }
}
