import type { Mixer } from './mixer.ts';
import { note } from './release.ts';
import { onSphere, panner, seenFrom, type Ears } from './space.ts';
import { chain, distort, filter, gain } from './synth.ts';

export interface Engine {
  id: number;
  kind: 'patrol' | 'gunship' | 'tank';
  x: number;
  y: number;
  z: number;
  /** How hard it works, 0 hovering to 1 flat out. */
  hard: number;
  siren: boolean;
}

/**
 * What each one runs on. `hum` is the lowest note, `beat` how often a blade or a magnet passes in a second, `chop` how much
 * of the sound that takes with it, `air` the color of what it blows down, `reach` how far off it is half as loud.
 */
const RUNS = {
  patrol: { hum: 92, whine: 1120, beat: 31, chop: 0.3, air: 900, rush: 0.5, drone: 0.2, reach: 11, loud: 0.42 },
  gunship: { hum: 47, whine: 1760, beat: 15.5, chop: 0.92, air: 620, rush: 1.5, drone: 0.34, reach: 20, loud: 0.4 },
  tank: { hum: 34, whine: 430, beat: 6.5, chop: 0.55, air: 240, rush: 1.1, drone: 0.75, reach: 15, loud: 0.36 },
} as const;
const MOST = 4;
const SOUND_SPEED = 343;

interface Voice {
  place: PannerNode;
  level: GainNode;
  dull: BiquadFilterNode;
  wail: GainNode;
  /** Everything that turns, with the speed it turns at when hovering. */
  turns: { hz: AudioParam; at: number }[];
  air: BiquadFilterNode;
  stop: (t: number) => void;
  far: number;
}

/** The engines of everything that hovers over you, and the sirens. They bend as they pass, like a real one. */
export class Engines {
  private readonly mixer: Mixer;
  private readonly voices = new Map<number, Voice>();
  private rush: AudioBuffer | null = null;
  private waited = Infinity;

  constructor(mixer: Mixer) {
    this.mixer = mixer;
  }

  update(engines: readonly Engine[], ears: Ears, dt: number): void {
    this.waited += dt;
    if (this.waited < 0.05) return;
    const passed = Math.min(0.3, this.waited);
    this.waited = 0;
    const heard = engines
      .map((e) => {
        const at = seenFrom(ears, e.x, e.y, e.z);
        const far = Math.hypot(at.x, at.y, at.z);
        return { e, at, far, loud: RUNS[e.kind].loud / (1 + (far / RUNS[e.kind].reach) ** 1.9) };
      })
      .filter((h) => h.loud > 0.006)
      .toSorted((a, b) => b.loud - a.loud)
      .slice(0, MOST);
    const keep = new Set(heard.map((h) => h.e.id));
    for (const [id, voice] of this.voices) if (!keep.has(id)) this.drop(id, voice);

    const now = this.mixer.ctx.currentTime;
    for (const { e, at, far, loud } of heard) {
      if (!this.voices.has(e.id)) note(() => this.add(e, far));
      const voice = this.voices.get(e.id)!;
      const { x, y, z } = onSphere(at);
      [voice.place.positionX.value, voice.place.positionY.value, voice.place.positionZ.value] = [x, y, z];
      const nearing = Math.max(-45, Math.min(45, (voice.far - far) / passed));
      voice.far = far;
      const bend = (SOUND_SPEED / (SOUND_SPEED - nearing * 1.6)) * (1 + e.hard * 0.22);
      for (const { hz, at: still } of voice.turns) hz.setTargetAtTime(still * bend, now, 0.12);
      voice.air.frequency.setTargetAtTime(RUNS[e.kind].air * (1 + e.hard * 0.9), now, 0.15);
      voice.dull.frequency.setTargetAtTime(9000 / (1 + (far / 26) ** 1.5), now, 0.1);
      voice.level.gain.setTargetAtTime(loud * (0.8 + e.hard * 0.45), now, 0.12);
      voice.wail.gain.setTargetAtTime(e.siren ? 0.2 : 0, now, e.siren ? 0.3 : 0.5);
    }
  }

  private add({ id, kind }: Engine, far: number): void {
    const { ctx, sfx, reverb } = this.mixer;
    const run = RUNS[kind];
    const own = 0.96 + ((id * 0.6180339887) % 1) * 0.08;
    const now = ctx.currentTime;
    const sources: (OscillatorNode | AudioBufferSourceNode)[] = [];
    const turns: Voice['turns'] = [];
    const spin = (type: OscillatorType, hz: number, to: AudioNode | AudioParam, much: number): void => {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = hz * own;
      const g = gain(ctx, much);
      o.connect(g);
      if (to instanceof AudioParam) g.connect(to);
      else g.connect(to);
      o.start(now);
      sources.push(o);
      turns.push({ hz: o.frequency, at: hz * own });
    };
    const level = gain(ctx, 0);
    const dull = filter(ctx, 'lowpass', 2000, 0.5);
    const place = panner(ctx, { x: 0, y: 0, z: -1 });
    chain(dull, level, place, sfx);
    chain(level, gain(ctx, 0.22), reverb);

    // The blades cut everything the engine blows down.
    const cut = gain(ctx, 1 - run.chop * 0.5);
    spin(kind === 'gunship' ? 'sawtooth' : 'sine', run.beat, cut.gain, run.chop * 0.5);
    cut.connect(dull);
    const air = filter(ctx, 'bandpass', run.air, 0.6);
    const blown = ctx.createBufferSource();
    blown.buffer = this.noise();
    blown.loop = true;
    chain(blown, air, gain(ctx, run.rush), cut);
    blown.start(now, ((id * 0.37) % 1) * 2);
    sources.push(blown);
    const body = gain(ctx, run.drone);
    chain(body, distort(ctx, 2.2), filter(ctx, 'lowpass', run.hum * 9, 0.7), cut);
    spin('sawtooth', run.hum, body, 0.55);
    spin('sawtooth', run.hum * 1.503, body, 0.3);
    spin('triangle', run.hum * 2.01, body, 0.4);
    // A turbine, thin and far above.
    spin('sine', run.whine, dull, 0.03);
    spin('sine', run.whine * 1.337, dull, 0.018);

    // The siren climbs and falls, and a second horn a fourth above runs a little late, so the two never quite agree.
    const wail = gain(ctx, 0);
    chain(wail, filter(ctx, 'bandpass', 1150, 0.9), dull);
    for (const [hz, slow, much] of [[640, 0.38, 1], [858, 0.41, 0.55]] as const) {
      spin('square', hz, wail, 0.5 * much);
      const sweep = ctx.createOscillator();
      sweep.type = 'triangle';
      sweep.frequency.value = slow * own;
      const depth = gain(ctx, 420);
      chain(sweep, depth);
      depth.connect((sources.at(-1) as OscillatorNode).detune);
      sweep.start(now);
      sources.push(sweep);
    }
    const voice = { place, level, dull, wail, turns, air, far, stop: (t: number) => sources.forEach((s) => s.stop(t)) };
    this.voices.set(id, voice);
  }

  private noise(): AudioBuffer {
    if (this.rush) return this.rush;
    const { ctx } = this.mixer;
    const length = Math.floor(ctx.sampleRate * 2.3);
    this.rush = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = this.rush.getChannelData(0);
    let s = 5;
    for (let i = 0; i < length; i++) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      data[i] = s / 2147483648 - 1;
    }
    return this.rush;
  }

  private drop(id: number, { level, stop }: Voice): void {
    const now = this.mixer.ctx.currentTime;
    level.gain.cancelScheduledValues(now);
    level.gain.setTargetAtTime(0, now, 0.25);
    stop(now + 1.6);
    this.voices.delete(id);
  }
}
