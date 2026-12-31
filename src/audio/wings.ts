import type { Mixer } from './mixer.ts';
import { onSphere, panner, seenFrom, type Ears } from './space.ts';
import { chain, filter, gain } from './synth.ts';

export interface Wing {
  id: number;
  x: number;
  y: number;
  z: number;
  /** 0 cruising to 1 coming at you. */
  dive: number;
}

/** Meters at which a drone can no longer be heard. */
const REACH = 22;
const MOST = 4;
const RATE = 22_050;
/** Wingbeats in the loop, and how many of them a second takes when it cruises. */
const BEATS = 16;
const SPEED = 15;

/** A paper fan that opens and shuts: a crisp flap, and a softer one on the way back. */
export function flutter(): Float32Array<ArrayBuffer> {
  const length = Math.round((BEATS / SPEED) * RATE);
  const out = new Float32Array(length);
  let s = 77;
  let [low, high] = [0, 0];
  // Twice around, so the filters arrive at the seam as they left it.
  for (let i = 0; i < length * 2; i++) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const beat = ((i % length) / length) * BEATS;
    const part = beat % 1;
    const flap = (from: number): number => (part < from ? 0 : Math.min(1, (part - from) / 0.04) * Math.max(0, 1 - (part - from) / 0.48) ** 2.5);
    high += (s / 2147483648 - 1 - high) * 0.6;
    low += (high - low) * 0.12;
    out[i % length] = (high - low) * (flap(0) * (1 - 0.25 * (Math.floor(beat) % 3 === 1 ? 1 : 0)) + 0.45 * flap(0.5));
  }
  return out;
}

interface Voice { source: AudioBufferSourceNode; tone: BiquadFilterNode; level: GainNode; place: PannerNode }

/** The drones in the air, each from its own place. A dive beats faster, brighter and louder. */
export class Wings {
  private readonly mixer: Mixer;
  private readonly voices = new Map<number, Voice>();
  private loop: AudioBuffer | null = null;
  private waited = Infinity;

  constructor(mixer: Mixer) {
    this.mixer = mixer;
  }

  update(wings: readonly Wing[], ears: Ears, dt: number): void {
    this.waited += dt;
    if (this.waited < 0.05) return;
    this.waited = 0;
    const heard = wings
      .map((wing) => {
        const at = seenFrom(ears, wing.x, wing.y, wing.z);
        const dive = Math.max(0, Math.min(1, wing.dive));
        return { id: wing.id, at, dive, loud: Math.max(0, 1 - Math.hypot(at.x, at.y, at.z) / REACH) ** 2 * (0.8 + dive * 0.6) };
      })
      .filter((h) => h.loud > 0.004)
      .toSorted((a, b) => b.loud - a.loud)
      .slice(0, MOST);
    const keep = new Set(heard.map((h) => h.id));
    for (const [id, voice] of this.voices) if (!keep.has(id)) this.drop(id, voice);

    const now = this.mixer.ctx.currentTime;
    for (const { id, at, dive, loud } of heard) {
      const { source, tone, level, place } = this.voices.get(id) ?? this.add(id);
      const { x, y, z } = onSphere(at);
      [place.positionX.value, place.positionY.value, place.positionZ.value] = [x, y, z];
      const own = 0.94 + ((Math.abs(id) * 0.6180339887) % 1) * 0.12;
      source.playbackRate.setTargetAtTime(own * (1 + dive * 0.75), now, 0.07);
      tone.frequency.setTargetAtTime(1500 + dive * 2600, now, 0.07);
      level.gain.setTargetAtTime(loud, now, 0.07);
    }
  }

  private add(id: number): Voice {
    const { ctx, sfx } = this.mixer;
    if (!this.loop) {
      const samples = flutter();
      this.loop = ctx.createBuffer(1, samples.length, RATE);
      this.loop.copyToChannel(samples, 0);
    }
    const source = ctx.createBufferSource();
    source.buffer = this.loop;
    source.loop = true;
    const voice = { source, tone: filter(ctx, 'lowpass', 1500, 0.8), level: gain(ctx, 0), place: panner(ctx, { x: 0, y: 0, z: -1 }) };
    chain(source, voice.tone, voice.level, voice.place, sfx);
    source.start(ctx.currentTime, ((Math.abs(id) * 0.6180339887) % 1) * this.loop.duration);
    this.voices.set(id, voice);
    return voice;
  }

  private drop(id: number, { source, level, place }: Voice): void {
    const now = this.mixer.ctx.currentTime;
    level.gain.cancelScheduledValues(now);
    level.gain.setTargetAtTime(0, now, 0.05);
    source.stop(now + 0.4);
    source.addEventListener('ended', () => place.disconnect());
    this.voices.delete(id);
  }
}
