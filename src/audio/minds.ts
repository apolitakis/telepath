import { FEELINGS, loopOf, RATE, type Feeling } from './feelings.ts';
import type { Mixer } from './mixer.ts';
import { onSphere, panner, seenFrom, type Ears } from './space.ts';
import { chain, filter, gain } from './synth.ts';

export interface Mind {
  id: number;
  x: number;
  y: number;
  z: number;
  /** One of FEELINGS. Anything else is silent. */
  feeling: string | null;
  /** 0 to 1. */
  strength: number;
}

/** More at once is a murmur, and nobody could point at one of them. */
const MOST = 6;
/** Meters at which a mind can no longer be heard, unless you Listen. */
export const REACH = 14;

interface Voice { feeling: Feeling; source: AudioBufferSourceNode; level: GainNode; dull: BiquadFilterNode; place: PannerNode }

/** How well a mind is heard from this far. Listening carries across the whole block. */
export const carries = (meters: number, listening: boolean): number =>
  (listening ? 1 / (1 + (meters / 12) ** 1.7) : 0.42 * Math.max(0, 1 - meters / REACH) ** 1.5);

/** Everybody's feelings, each from its own place. */
export class Minds {
  /** How loud they are, for Alex's ear. 1 is what the game has. */
  taste = 1;
  private readonly mixer: Mixer;
  private readonly loops = new Map<Feeling, AudioBuffer>();
  private readonly voices = new Map<number, Voice>();
  private waited = Infinity;

  constructor(mixer: Mixer) {
    this.mixer = mixer;
  }

  update(minds: readonly Mind[], ears: Ears, listening: boolean, dt: number): void {
    // Twenty times a second is plenty for a place.
    this.waited += dt;
    if (this.waited < 0.05) return;
    this.waited = 0;
    const heard = minds
      .filter((m) => this.loops.has(m.feeling as Feeling))
      .map((mind) => {
        const at = seenFrom(ears, mind.x, mind.y, mind.z);
        const loud = Math.max(0, Math.min(1, mind.strength)) * carries(Math.hypot(at.x, at.y, at.z), listening);
        // Who is already heard keeps their turn when two are equally near.
        return { mind, at, loud, turn: this.voices.has(mind.id) ? loud * 1.25 : loud };
      })
      .filter((h) => h.loud > 0.004)
      .toSorted((a, b) => b.turn - a.turn)
      .slice(0, MOST);

    const keep = new Set(heard.map((h) => h.mind.id));
    for (const [id, voice] of this.voices) if (!keep.has(id)) this.drop(id, voice);

    const now = this.mixer.ctx.currentTime;
    for (const { mind, at, loud } of heard) {
      const feeling = mind.feeling as Feeling;
      let voice = this.voices.get(mind.id);
      if (voice && voice.feeling !== feeling) {
        this.drop(mind.id, voice);
        voice = undefined;
      }
      voice ??= this.add(mind.id, feeling);
      const { x, y, z } = onSphere(at);
      [voice.place.positionX.value, voice.place.positionY.value, voice.place.positionZ.value] = [x, y, z];
      voice.level.gain.setTargetAtTime(loud * this.taste, now, 0.08);
      voice.dull.frequency.setTargetAtTime(listening ? 9000 : 1500, now, 0.08);
    }
  }

  private add(id: number, feeling: Feeling): Voice {
    const { ctx, minds } = this.mixer;
    const source = ctx.createBufferSource();
    const loop = this.loops.get(feeling)!;
    source.buffer = loop;
    source.loop = true;
    // Two people never feel the same thing in step, or on exactly the same note.
    const own = (Math.abs(id) * 0.6180339887) % 1;
    source.playbackRate.value = 0.993 + own * 0.014;
    const voice = { feeling, source, level: gain(ctx, 0), dull: filter(ctx, 'lowpass', 1500, 0.5), place: panner(ctx, { x: 0, y: 0, z: -1 }) };
    chain(source, voice.dull, voice.level, voice.place, minds);
    source.start(ctx.currentTime, own * loop.duration);
    this.voices.set(id, voice);
    return voice;
  }

  private drop(id: number, { source, level, place }: Voice): void {
    const now = this.mixer.ctx.currentTime;
    level.gain.cancelScheduledValues(now);
    level.gain.setTargetAtTime(0, now, 0.1);
    source.stop(now + 0.7);
    source.addEventListener('ended', () => place.disconnect());
    this.voices.delete(id);
  }

  /** Works out one loop that isn't there yet, and says whether it did. A mind is silent until its loop is ready. */
  prepare(): boolean {
    const missing = FEELINGS.find((f) => !this.loops.has(f));
    if (!missing) return false;
    const samples = loopOf(missing);
    const buffer = this.mixer.ctx.createBuffer(1, samples.length, RATE);
    buffer.copyToChannel(samples, 0);
    this.loops.set(missing, buffer);
    return true;
  }
}
