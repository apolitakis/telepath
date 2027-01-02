import type { Mixer } from './mixer.ts';
import { note } from './release.ts';
import { onSphere, panner, seenFrom, type Ears } from './space.ts';
import { chain, filter, gain, noise, osc, percussive } from './synth.ts';

/** A cane that knocks, with how many times it has so far, or wind in bamboo. */
export interface Rustle { id: number; x: number; y: number; z: number; kind: 'spout' | 'bamboo'; knocks?: number; pours?: number }

const REACH = { spout: 5, bamboo: 9 }, LEAST = 0.01;
interface Voice { level: GainNode; place: PannerNode; airs: { source: AudioBufferSourceNode; much: GainNode }[]; next: number; knocks: number; poured: boolean }

/** The quiet sounds of a park. They end where the street's begin. */
export class GardenSounds {
  private readonly mixer: Mixer;
  private readonly voices = new Map<number, Voice>();
  private waited = Infinity;
  private hiss: AudioBuffer | null = null;

  constructor(mixer: Mixer) {
    this.mixer = mixer;
  }

  update(list: readonly Rustle[], ears: Ears, dt: number): void {
    this.waited += dt;
    if (this.waited < 0.05) return;
    this.waited = 0;
    const now = this.mixer.ctx.currentTime, keep = new Set<number>();
    for (const r of list) {
      const at = seenFrom(ears, r.x, r.y, r.z), far = Math.max(0, Math.hypot(at.x, at.y, at.z) - (r.kind === 'spout' ? 2 : 6)), loud = 0.5 / (1 + (far / REACH[r.kind]) ** 2);
      if (loud < LEAST) continue;
      keep.add(r.id);
      if (!this.voices.has(r.id)) note(() => this.add(r, now));
      const v = this.voices.get(r.id);
      if (!v) continue;
      const { x, y, z } = onSphere(at);
      [v.place.positionX.value, v.place.positionY.value, v.place.positionZ.value] = [x, y, z];
      v.level.gain.setTargetAtTime(loud, now, 0.12);
      if (r.kind === 'spout') {
        if (Math.random() < 0.3) note(() => this.drop(v, now + Math.random() * 0.05));
        if (r.pours && !v.poured) note(() => this.pour(v, now));
        v.poured = !!r.pours;
        if ((r.knocks ?? 0) > v.knocks) note(() => this.knock(v, now));
        v.knocks = r.knocks ?? 0;
      } else {
        // Gusts go through it, and the leaves answer a little after the canes.
        const gust = (t: number): number => Math.max(0, 0.45 + 0.35 * Math.sin(t * 0.41 + r.id) + 0.3 * Math.sin(t * 0.93 + r.id * 2));
        v.airs[0].much.gain.setTargetAtTime(0.1 + 0.28 * gust(now), now, 0.3);
        v.airs[1].much.gain.setTargetAtTime(0.02 + 0.16 * gust(now - 0.5) ** 2, now, 0.2);
        if (now > v.next) { v.next = now + 1.5 + Math.random() * 5; if (gust(now) > 0.5) note(() => this.canes(v, now)); }
      }
    }
    for (const [id, v] of this.voices) if (!keep.has(id)) this.leave(id, v);
  }

  private add({ id, kind, knocks = 0 }: Rustle, now: number): void {
    const { ctx, sfx, reverb } = this.mixer, level = gain(ctx, 0), place = panner(ctx, { x: 0, y: 0, z: -1 });
    chain(level, place, sfx);
    chain(level, gain(ctx, kind === 'spout' ? 0.3 : 0.08), reverb);
    if (!this.hiss) {
      const wave = (this.hiss = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate)).getChannelData(0);
      for (let i = 0; i < wave.length; i++) wave[i] = Math.random() * 2 - 1;
    }
    const airs = (kind === 'spout' ? [[1500, 1.2, 0.05], [3600, 2, 0.02]] : [[520, 0.5, 0.1], [4600, 0.7, 0.03]]).map(([hz, q, much], i) => {
      const source = ctx.createBufferSource(), own = gain(ctx, much);
      [source.buffer, source.loop, source.playbackRate.value] = [this.hiss, true, 1 - i * 0.13];
      chain(source, filter(ctx, 'bandpass', hz, q), own, level);
      source.start(now, (id % 4) + i * 0.4);
      return { source, much: own };
    });
    this.voices.set(id, { level, place, airs, next: now + 2.5, knocks, poured: false });
  }

  /** One drop: a bubble whose note climbs as it closes. */
  private drop(v: Voice, t: number): void {
    const { ctx } = this.mixer, hz = 700 + Math.random() * 1500, o = osc(ctx, 'sine', hz, t, 0.09);
    o.frequency.exponentialRampToValueAtTime(hz * 1.7, t + 0.06);
    chain(o, percussive(ctx, t, 0.05 + Math.random() * 0.07, 0.004, 0.07), v.level);
  }

  /** What was in the cane falls into the bowl. */
  private pour(v: Voice, t: number): void {
    const { ctx } = this.mixer;
    chain(noise(ctx, t, 0.9), filter(ctx, 'bandpass', 1700, 0.8), percussive(ctx, t, 0.3, 0.16, 0.85), v.level);
  }

  /** It falls back on its stone: hollow wood, heard all over the garden. */
  private knock(v: Voice, hit: number): void {
    const { ctx } = this.mixer;
    for (const [hz, much, long] of [[415, 0.6, 0.19], [1010, 0.26, 0.1], [1930, 0.1, 0.05]]) chain(osc(ctx, 'sine', hz, hit, long + 0.05), percussive(ctx, hit, much, 0.0015, long), v.level);
    chain(noise(ctx, hit, 0.03), filter(ctx, 'bandpass', 2600, 1), percussive(ctx, hit, 0.2, 0.001, 0.02), v.level);
    chain(osc(ctx, 'sine', 430, hit + 0.22, 0.15), percussive(ctx, hit + 0.22, 0.11, 0.002, 0.11), v.level);
  }

  /** Two canes touch. */
  private canes(v: Voice, t: number): void {
    const { ctx } = this.mixer, hz = 340 + Math.random() * 260;
    for (let i = 0, at = t; i < 1 + Math.floor(Math.random() * 3); i++, at += 0.09 + Math.random() * 0.16) for (const [k, much] of [[1, 0.13], [2.7, 0.05]]) chain(osc(ctx, 'sine', hz * k, at, 0.12), percussive(ctx, at, much / (i + 1), 0.002, 0.09), v.level);
  }

  private leave(id: number, v: Voice): void {
    const now = this.mixer.ctx.currentTime;
    v.level.gain.cancelScheduledValues(now);
    v.level.gain.setTargetAtTime(0, now, 0.15);
    for (const { source } of v.airs) source.stop(now + 0.8);
    v.airs[0].source.addEventListener('ended', () => v.place.disconnect());
    this.voices.delete(id);
  }
}
