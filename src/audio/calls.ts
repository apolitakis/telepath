import LINES from '../assets/calls.json' with { type: 'json' };
import type { Caller } from '../content/story.ts';
import type { Mixer } from './mixer.ts';
import { note } from './release.ts';
import { panner, seenFrom, type Ears, type Spot } from './space.ts';
import { chain, distort, filter, gain, noise, osc, percussive, sustained, vary } from './synth.ts';

/**
 * The voices of whoever calls. They are recorded dry, by tools/story, and every line goes through the telephone, radio or
 * loudspeaker of its character here, so an effect can change without another recording. How they are made: docs/STORY.md.
 *
 * All lines lie in one file, each a whole MP3 of its own, and the list beside it says where: first byte, how many, and seconds.
 */
const TAPE = LINES as unknown as Record<string, readonly [at: number, bytes: number, seconds: number]>;
let tape: ArrayBuffer | null = null;
let asked: Promise<void> | null = null;

/** Reads the file, once. Without it the callers only write. */
export function loadCalls(from = new URL('calls/', document.baseURI).href): Promise<void> {
  return (asked ??= Object.keys(TAPE).length === 0 ? Promise.resolve() : fetch(`${from}calls.mp3`).then(async (file) => {
    if (!file.ok) throw new Error(`calls.mp3: ${file.status}`);
    tape = await file.arrayBuffer();
  }).catch((e: unknown) => console.warn('The callers have no voices.', e)));
}

/** Seconds from the first sound of a line until its first word, and after its last. Only a speaker in the street rings first. */
const LEAD: Record<Caller, number> = { sunday: 0.1, dispatch: 0.12, hato: 0.1, withheld: 0.55, calm: 0.12 };
const TAIL: Record<Caller, number> = { sunday: 0.05, dispatch: 0.16, hato: 0.05, withheld: 0.5, calm: 0.5 };
const GONG = 1.15;
const leads = (who: Caller, opens: boolean): number => LEAD[who] + (who === 'calm' && opens ? GONG : 0);

/** How long a line takes, all in all, or null if nobody recorded it. */
export const lasting = (id: string, who: Caller, opens: boolean): number | null => (TAPE[id] ? leads(who, opens) + TAPE[id][2] + TAIL[who] : null);

/** How far the music and the street step back for each of them. */
const UNDER: Record<Caller, readonly [music: number, street: number]> = { sunday: [0.45, 0.72], dispatch: [0.5, 0.78], hato: [0.45, 0.74], withheld: [0.14, 0.34], calm: [0.4, 0.8] };

export interface Said { id: string; who: Caller; opens: boolean }
/** The speakers in the street, for whoever uses them, and where your ears are. */
export interface Street { poles: readonly Spot[]; ears: Ears }

export class Calls {
  private readonly mixer: Mixer;
  private readonly meter: AnalyserNode;
  private readonly wave: Float32Array<ArrayBuffer>;
  /** What speaks now. Another number means that somebody else does, or nobody. */
  private turn = 0;
  private out: GainNode | null = null;
  private sources: AudioScheduledSourceNode[] = [];

  constructor(mixer: Mixer) {
    this.mixer = mixer;
    this.meter = mixer.ctx.createAnalyser();
    this.meter.fftSize = 1024;
    this.wave = new Float32Array(this.meter.fftSize);
  }

  /** How loud the voice is right now, 0 to 1. */
  get loud(): number {
    if (!this.out) return 0;
    this.meter.getFloatTimeDomainData(this.wave);
    return Math.min(1, Math.sqrt(this.wave.reduce((sum, v) => sum + v * v, 0) / this.wave.length) * 5);
  }

  /** `much` is how strong the effects are: 0 is the dry voice, 1 all of it. */
  async say(said: Said, much: number, street: Street | null): Promise<void> {
    this.hush(0.03);
    const turn = this.turn, { ctx } = this.mixer, at = TAPE[said.id];
    this.mixer.aside(...UNDER[said.who]);
    // Each needs a copy of its own, since reading it uses it up.
    const buffer = tape && at ? await ctx.decodeAudioData(tape.slice(at[0], at[0] + at[1])).catch(() => null) : null;
    if (turn === this.turn) note(() => this.begin(said, buffer, much, street));
  }

  /** The line goes dead. */
  hush(fade = 0.08): void {
    this.turn++;
    this.mixer.aside(1, 1);
    if (!this.out) return;
    const t = this.mixer.ctx.currentTime;
    this.out.gain.setTargetAtTime(0, t, fade / 3);
    for (const s of this.sources) s.stop(t + fade * 2);
    this.out = null;
    this.sources = [];
  }

  /** Also for tools/sounds.ts, which has a buffer of its own. */
  begin({ who, opens }: Said, buffer: AudioBuffer | null, much: number, street: Street | null, now = this.mixer.ctx.currentTime + 0.01): void {
    const { ctx, speech } = this.mixer, out = (this.out = gain(ctx, 1)), meter = gain(ctx, 1);
    out.connect(speech);
    meter.connect(this.meter);
    const lead = leads(who, opens), long = buffer?.duration ?? 0.3, start = now + lead;
    /** A filter that opens up as the effects go down. */
    const cut = (type: 'highpass' | 'lowpass', hz: number, q = 0.7): BiquadFilterNode => filter(ctx, type, type === 'highpass' ? hz ** much * 40 ** (1 - much) : hz ** much * 16_000 ** (1 - much), q);
    const nose = (hz: number, db: number): BiquadFilterNode => {
      const f = filter(ctx, 'peaking', hz, 1);
      f.gain.value = db * much;
      return f;
    };
    const dirt = (amount: number): WaveShaperNode => distort(ctx, 0.3 + amount * much);
    const voice = (rate = 1, from = buffer): AudioBufferSourceNode => {
      const s = ctx.createBufferSource();
      s.buffer = from ?? ctx.createBuffer(1, 1, ctx.sampleRate);
      s.playbackRate.value = rate;
      s.start(start);
      this.sources.push(s);
      return s;
    };
    /** Something silent that is last to end, so that nothing is taken apart while an echo still sounds. */
    const end = (seconds: number): void => chain(osc(ctx, 'sine', 20, now, lead + long + seconds), gain(ctx, 0), out);
    const s = voice();
    s.connect(meter);
    if (who === 'sunday') {
      // A telephone on a wall, and a cable as old as the house.
      const line = gain(ctx, 1);
      chain(s, cut('highpass', 320), cut('highpass', 260), dirt(1.5), nose(1500, 5), cut('lowpass', 3300), cut('lowpass', 3600), gain(ctx, 1.1), line, out);
      if (much > 0) {
        for (const [hz, loud] of [[100, 0.012], [300, 0.004]]) chain(osc(ctx, 'triangle', hz, now, lead + long), sustained(ctx, now, loud * much, 0.03, lead + long - 0.05, 0.05), out);
        chain(noise(ctx, now, lead + long), filter(ctx, 'bandpass', 2600, 0.6), sustained(ctx, now, 0.008 * much, 0.03, lead + long - 0.05, 0.05), out);
        // The receiver comes off the hook.
        if (opens) for (const [t, hz] of [[0, 1900], [0.055, 1250]]) chain(noise(ctx, now + t, 0.05), filter(ctx, 'bandpass', hz, 2.5), percussive(ctx, now + t, 0.5 * much, 0.001, 0.035), out);
        chain(line, gain(ctx, 0.05 * much), this.mixer.reverb);
      }
      end(0.1);
    } else if (who === 'dispatch') {
      // A police radio: it opens, it grinds, it shuts.
      chain(s, cut('highpass', 480), cut('highpass', 420), gain(ctx, 1 + much), dirt(3.4), nose(1900, 6), cut('lowpass', 2700), cut('lowpass', 2900), gain(ctx, 0.95 - 0.44 * much), out);
      if (much > 0) {
        chain(noise(ctx, now, lead + long), filter(ctx, 'bandpass', 1900, 0.7), sustained(ctx, now, 0.022 * much, 0.01, lead + long - 0.02, 0.01), out);
        const squelch = (t: number, seconds: number, loud: number): void => chain(noise(ctx, t, seconds), filter(ctx, 'bandpass', 2100, 0.8), sustained(ctx, t, loud * much, 0.002, seconds, 0.012), out);
        if (opens) squelch(now, 0.07, 0.2);
        squelch(start + long + 0.03, 0.09, 0.18);
        chain(osc(ctx, 'sine', 1150, now, 0.05), percussive(ctx, now, opens ? 0.1 * much : 0, 0.002, 0.045), out);
      }
      end(0.2);
    } else if (who === 'hato') {
      // A mobile phone on a roof, in the wind, held by somebody who won't keep still.
      const hold = gain(ctx, 1), slap = ctx.createDelay(0.3);
      slap.delayTime.value = 0.093;
      chain(s, cut('highpass', 210), nose(2400, 4), dirt(0.7), cut('lowpass', 5200), hold, out);
      chain(hold, slap, filter(ctx, 'lowpass', 2600, 0.5), gain(ctx, 0.16 * much), out);
      if (much > 0) {
        const wind = filter(ctx, 'bandpass', 420, 0.7), gusts = gain(ctx, 0.05 * much);
        chain(noise(ctx, now, lead + long), wind, gusts, sustained(ctx, now, 1, 0.12, lead + long - 0.2, 0.1), out);
        const [turning, gusty] = [gain(ctx, 190), gain(ctx, 0.03 * much)];
        chain(osc(ctx, 'sine', 0.43, now, lead + long), turning);
        turning.connect(wind.frequency);
        chain(osc(ctx, 'sine', 0.71, now, lead + long), gusty);
        gusty.connect(gusts.gain);
        // Now and then the tower loses it, for no longer than half a syllable.
        for (let t = start + 0.9 * vary(0.5); t < start + long - 0.5; t += 2.1 * vary(0.4)) {
          hold.gain.setValueAtTime(1, t);
          hold.gain.linearRampToValueAtTime(1 - 0.85 * much, t + 0.006);
          hold.gain.setValueAtTime(1 - 0.85 * much, t + 0.045);
          hold.gain.linearRampToValueAtTime(1, t + 0.052);
        }
        // What a phone did to every radio in the room, just before it rang.
        if (opens) for (const t of [0, 0.028, 0.07, 0.098]) chain(osc(ctx, 'square', 217, now + t, 0.016), filter(ctx, 'bandpass', 1100, 0.6), percussive(ctx, now + t, 0.16 * much, 0.001, 0.02), out);
      }
      end(0.4);
    } else if (who === 'withheld') {
      // No line at all. It is where you are, and there are two of it.
      const near = gain(ctx, 1);
      chain(s, nose(180, 4), nose(5200, 3), near, out);
      if (much > 0 && buffer) {
        const low = voice(1, deeper(ctx, buffer, 0.72));
        chain(low, filter(ctx, 'lowpass', 1500, 0.5), gain(ctx, 0.5 * much), near);
        for (const side of [-1, 1]) {
          const late = ctx.createDelay(0.1), pan = ctx.createStereoPanner();
          late.delayTime.value = side < 0 ? 0.013 : 0.021;
          pan.pan.value = side * 0.9;
          chain(near, late, gain(ctx, 0.34 * much), pan, out);
        }
        chain(near, gain(ctx, 0.3 * much), this.mixer.reverb);
        // Its first breath arrives before it does.
        const back = ctx.createBufferSource(), swell = gain(ctx, 0);
        back.buffer = backwards(ctx, buffer, 0.9);
        swell.gain.setValueAtTime(0.0001, now);
        swell.gain.exponentialRampToValueAtTime(0.5 * much, start);
        swell.gain.linearRampToValueAtTime(0, start + 0.03);
        chain(back, filter(ctx, 'lowpass', 3000, 0.5), swell, this.mixer.reverb);
        swell.connect(out);
        back.start(now, Math.max(0, back.buffer.duration - lead));
        this.sources.push(back);
      }
      end(2);
    } else this.address(s, now, lead, long, opens, much, cut, nose, dirt, street, end);
  }

  /** The speakers on the poles, a gong first, and the same words again from the next corner. */
  private address(s: AudioNode, now: number, lead: number, long: number, opens: boolean, much: number, cut: (type: 'highpass' | 'lowpass', hz: number) => AudioNode, nose: (hz: number, db: number) => AudioNode, dirt: (amount: number) => AudioNode, street: Street | null, end: (seconds: number) => void): void {
    const { ctx, reverb } = this.mixer, out = this.out!, horn = gain(ctx, 1), all = gain(ctx, 1);
    chain(s, horn, cut('highpass', 340), nose(1250, 7), dirt(1.3), cut('lowpass', 4600), all);
    if (opens) for (const [t, hz] of [[0, 698.46], [0.42, 587.33]]) for (const [k, loud, ring] of [[1, 0.3, 1], [2.76, 0.07, 0.4], [5.4, 0.03, 0.15]]) {
      chain(osc(ctx, 'sine', hz * k, now + t, ring), percussive(ctx, now + t, loud, 0.004, ring), horn);
    }
    if (much > 0) chain(osc(ctx, 'triangle', 100, now, lead + long), sustained(ctx, now, 0.02 * much, 0.03, lead + long, 0.1), horn);
    const near = (street?.poles ?? []).map((p) => seenFrom(street!.ears, p.x, p.y, p.z)).map((at) => ({ at, far: Math.hypot(at.x, at.y, at.z) })).toSorted((a, b) => a.far - b.far).slice(0, 4);
    // You hear them wherever you are: the nearest as if it stood at the next corner, the others after it, as late as they are far.
    const horns = near.length > 0 ? near : [{ at: { x: -4, y: 5, z: -6 }, far: 10 }, { at: { x: 7, y: 5, z: 3 }, far: 62 }];
    horns.forEach(({ at, far }, i) => {
      const late = ctx.createDelay(1.5), behind = Math.min(1.2, (far - horns[0].far) / 343 + i * 0.03), loud = i === 0 ? 0.95 : 0.4 * much / (1 + far / 90);
      late.delayTime.value = behind;
      chain(all, late, filter(ctx, 'lowpass', i === 0 ? 9000 : 2600, 0.5), gain(ctx, loud), panner(ctx, at), out);
      chain(late, gain(ctx, 0.35 * much * loud), reverb);
    });
    end(3);
  }
}

const deep = new WeakMap<AudioBuffer, AudioBuffer>();
/**
 * The same words in a deeper voice, at the same speed. Short pieces are played slower and laid over each other, each where
 * it fits the one before best, so that nothing beats.
 */
function deeper(ctx: BaseAudioContext, from: AudioBuffer, rate: number): AudioBuffer {
  let to = deep.get(from);
  if (to) return to;
  const { sampleRate, length } = from, x = from.getChannelData(0);
  to = ctx.createBuffer(1, length, sampleRate);
  const y = to.getChannelData(0), hop = Math.round(sampleRate * 0.03), search = Math.round(sampleRate * 0.009);
  /** What a piece that begins at `at` has at its sample `i`. */
  const piece = (at: number, i: number): number => {
    const p = at + i * rate, k = Math.floor(p);
    return k < 0 || k + 1 >= length ? 0 : x[k] + (x[k + 1] - x[k]) * (p - k);
  };
  let before = 0;
  for (let t = 0; t < length; t += hop) {
    let best = t, most = -Infinity;
    for (let d = -search; d <= search; d += 6) {
      let sum = 0;
      for (let i = 0; i < hop; i += 9) sum += piece(t + d, i) * piece(before, i + hop);
      if (sum > most) [most, best] = [sum, t + d];
    }
    for (let i = 0; i < hop && t + i < length; i++) {
      const k = i / hop;
      y[t + i] = piece(best, i) * k + piece(before, i + hop) * (1 - k);
    }
    before = best;
  }
  deep.set(from, to);
  return to;
}

/** The first seconds of something, from back to front. */
function backwards(ctx: BaseAudioContext, from: AudioBuffer, seconds: number): AudioBuffer {
  const n = Math.min(from.length, Math.round(from.sampleRate * seconds)), to = ctx.createBuffer(1, n, from.sampleRate);
  to.getChannelData(0).set(from.getChannelData(0).slice(0, n).toReversed());
  return to;
}
