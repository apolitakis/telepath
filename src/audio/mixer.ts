import { chain, filter, gain, type Ctx } from './synth.ts';
import { panner, type Spot } from './space.ts';

/** Where everything ends up: effects a little under the music, minds on their own, one reverb, one limiter. */
export interface Mixer {
  ctx: Ctx;
  master: GainNode;
  sfx: GainNode;
  music: GainNode;
  /** Other people's feelings. They come forward while you Listen. */
  minds: GainNode;
  reverb: GainNode;
  /** The world around you, 1 open to 0 shut out. Moves as you begin and stop to Listen. */
  hush(on: boolean): void;
  /** A hole in the music for a blow to land in. `deep` 0 to 1. */
  dip(t: number, deep: number, seconds: number): void;
  /** Both are 1 for the mix as it was made. The first turns down everything, after the limiter. */
  setVolume(volume: number): void;
  setMusic(volume: number): void;
}

const MUSIC = 0.5;

export function createMixer(ctx: Ctx): Mixer {
  const master = gain(ctx, 0.9);
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -14;
  limiter.knee.value = 10;
  limiter.ratio.value = 4;
  limiter.attack.value = 0.004;
  limiter.release.value = 0.2;
  const loud = gain(ctx, 1);
  chain(master, limiter, loud, ctx.destination);

  const reverb = gain(ctx, 0.32);
  const convolver = ctx.createConvolver();
  convolver.buffer = roomEcho(ctx, 1.6);
  chain(reverb, convolver, filter(ctx, 'lowpass', 5200), master);

  const sfx = gain(ctx, 1);
  const outside = filter(ctx, 'lowpass', 20_000, 0.5);
  const hushed = gain(ctx, 1);
  chain(sfx, hushed);
  const music = gain(ctx, 1);
  const dipped = gain(ctx, 1);
  const volume = gain(ctx, MUSIC);
  chain(music, volume, dipped, hushed, outside, master);
  const minds = gain(ctx, 1);
  minds.connect(master);

  return {
    ctx, master, sfx, music, minds, reverb,
    hush(on) {
      const t = ctx.currentTime;
      outside.frequency.setTargetAtTime(on ? 750 : 20_000, t, on ? 0.07 : 0.16);
      hushed.gain.setTargetAtTime(on ? 0.55 : 1, t, on ? 0.09 : 0.2);
    },
    dip(t, deep, seconds) {
      dipped.gain.cancelScheduledValues(t);
      dipped.gain.setTargetAtTime(1 - deep, t, 0.003);
      dipped.gain.setTargetAtTime(1, t + seconds, seconds * 0.6);
    },
    setVolume(level) {
      loud.gain.setTargetAtTime(level, ctx.currentTime, 0.03);
    },
    setMusic(level) {
      volume.gain.setTargetAtTime(MUSIC * level, ctx.currentTime, 0.05);
    },
  };
}

function roomEcho(ctx: Ctx, seconds: number): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  let s = 11;
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i++) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      data[i] = (s / 2147483648 - 1) * (1 - i / length) ** 3.2;
    }
  }
  return buffer;
}

export interface PlayOptions {
  /** Where it is, seen from your ears. Left out for a sound of your own. */
  from?: Spot;
  volume?: number;
  /** A sound of your own can still lean to one side, -1 to 1. */
  lean?: number;
}

/** The input of one sound: volume, place and how much of it reaches the reverb. */
export function voice(m: Mixer, options: PlayOptions, wet: number): GainNode {
  const { ctx } = m;
  const { from } = options;
  if (!from) {
    const input = gain(ctx, options.volume ?? 1);
    const pan = ctx.createStereoPanner();
    pan.pan.value = options.lean ?? 0;
    chain(input, pan, m.sfx);
    if (wet > 0) chain(pan, gain(ctx, wet), m.reverb);
    return input;
  }
  const far = Math.hypot(from.x, from.y, from.z);
  const input = gain(ctx, options.volume ?? 1);
  // Far away it is quieter and duller, and more of what is left comes off the walls.
  const near = 1 / (1 + (far / 5) ** 1.4);
  const dull = filter(ctx, 'lowpass', 14_000 / (1 + far / 9), 0.5);
  chain(input, dull, gain(ctx, near), panner(ctx, from), m.sfx);
  chain(dull, gain(ctx, (wet + 0.12) * Math.sqrt(near)), m.reverb);
  return input;
}
