import { watch } from './release.ts';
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
  /** A much larger room, for the music alone. */
  hall: GainNode;
  /** The air that a loud bang fills: a canyon of towers, and a room. They cost little while nobody shoots. */
  street: GainNode;
  room: GainNode;
  /** Whoever calls. Nothing that muffles the world muffles them. */
  speech: GainNode;
  /** The music and the street make room for a voice. 1 and 1 is back again. */
  aside(music: number, street: number): void;
  /** How the world and the music reach you. */
  surround(how: keyof typeof SURROUND): void;
  /** A hole in the music for a blow to land in. `deep` 0 to 1. */
  dip(t: number, deep: number, seconds: number): void;
  /** A hand over everything, minds and echoes too, for so many seconds. */
  smother(t: number, seconds: number): void;
  /** The line to you breaks up, 0 to 1. At 1 nothing gets through. Call it every frame while it does, and once with 0. */
  lose(much: number): void;
  /** Both are 1 for the mix as it was made. The first turns down everything, after the limiter. */
  setVolume(volume: number): void;
  setMusic(volume: number): void;
  setSpeech(volume: number): void;
}

const MUSIC = 0.4;
/** Highest pitch let through, in hertz, and how loud. Listening shuts the world out, another skull only dulls it. */
const SURROUND = { open: [20_000, 1], listening: [750, 0.55], inside: [2400, 0.9] } as const;

export function createMixer(ctx: Ctx): Mixer {
  watch(ctx);
  const master = gain(ctx, 0.9);
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -14;
  limiter.knee.value = 10;
  limiter.ratio.value = 4;
  limiter.attack.value = 0.004;
  limiter.release.value = 0.2;
  const loud = gain(ctx, 1);
  const palm = filter(ctx, 'lowpass', 20_000, 0.5);
  const under = gain(ctx, 1);
  chain(master, palm, under, limiter, gain(ctx, 1 / 2), ceiling(ctx, 2), loud);
  const lose = line(ctx, loud);

  const reverb = gain(ctx, 0.32);
  const convolver = ctx.createConvolver();
  convolver.buffer = roomEcho(ctx, 1.6, 3.2);
  chain(reverb, convolver, filter(ctx, 'lowpass', 5200), master);

  const sfx = gain(ctx, 1);
  const outside = filter(ctx, 'lowpass', 20_000, 0.5);
  const hushed = gain(ctx, 1);
  const [quieter, behind] = [gain(ctx, 1), gain(ctx, 1)];
  chain(sfx, behind, hushed);
  const music = gain(ctx, 1);
  const dipped = gain(ctx, 1);
  const volume = gain(ctx, MUSIC);
  chain(music, volume, dipped, quieter, hushed, outside, master);
  const hall = gain(ctx, 0.5);
  const far = ctx.createConvolver();
  far.buffer = roomEcho(ctx, 4.2, 4.5);
  chain(hall, filter(ctx, 'highpass', 180, 0.5), far, filter(ctx, 'lowpass', 3600, 0.5), music);
  const minds = gain(ctx, 1);
  minds.connect(master);
  const speech = gain(ctx, 1);
  speech.connect(master);
  const [street, room] = ([[wash(ctx, 2.8, 0.06, 3.4, 2.6), 50], [wash(ctx, 0.7, 0.006, 3, 5), 140]] as const).map(([air, low]) => {
    const input = gain(ctx, 1);
    const space = ctx.createConvolver();
    space.buffer = air;
    chain(input, filter(ctx, 'highpass', low, 0.5), space, sfx);
    return input;
  });

  return {
    ctx, master, sfx, music, minds, reverb, hall, street, room, lose, speech,
    aside(much, world) {
      for (const [g, to] of [[quieter, much], [behind, world]] as const) g.gain.setTargetAtTime(to, ctx.currentTime, to < 1 ? 0.12 : 0.5);
    },
    surround(how) {
      const t = ctx.currentTime;
      const [hertz, loud] = SURROUND[how];
      outside.frequency.setTargetAtTime(hertz, t, how === 'open' ? 0.16 : 0.07);
      hushed.gain.setTargetAtTime(loud, t, how === 'open' ? 0.2 : 0.09);
    },
    dip(t, deep, seconds) {
      dipped.gain.cancelScheduledValues(t);
      dipped.gain.setTargetAtTime(1 - deep, t, 0.003);
      dipped.gain.setTargetAtTime(1, t + seconds, seconds * 0.6);
    },
    smother(t, seconds) {
      for (const [param, shut, open] of [[palm.frequency, 260, 20_000], [under.gain, 0.4, 1]] as const) {
        param.cancelScheduledValues(t);
        param.setTargetAtTime(shut, t, 0.09);
        param.setTargetAtTime(open, t + seconds, 0.25);
      }
    },
    setVolume(level) {
      loud.gain.setTargetAtTime(level, ctx.currentTime, 0.03);
    },
    setSpeech(level) {
      speech.gain.setTargetAtTime(level, ctx.currentTime, 0.05);
    },
    setMusic(level) {
      volume.gain.setTargetAtTime(MUSIC * level, ctx.currentTime, 0.05);
    },
  };
}

/** The last stretch to your ears. It loses the high and the low, hangs on a tenth of a second again and again, and drops out. */
function line(ctx: Ctx, from: AudioNode): (much: number) => void {
  const [high, low] = [filter(ctx, 'highpass', 10, 0.5), filter(ctx, 'lowpass', 20_000, 0.5)];
  const [live, into, hangs, again, through] = [1, 1, 0, 0, 1].map((v) => gain(ctx, v));
  const loop = ctx.createDelay(0.2);
  loop.delayTime.value = 0.086;
  from.connect(high);
  chain(high, low, live, through, ctx.destination);
  chain(low, into, loop, hangs, through);
  chain(loop, again, loop);
  let was = 0;
  let next = 0;
  return (much) => {
    if (much === 0 && was === 0) return;
    const t = ctx.currentTime;
    const to = (param: AudioParam, v: number, soon = 0.003): void => void param.setTargetAtTime(v, t, soon);
    was = much;
    to(high.frequency, much === 0 ? 10 : 40 + 520 * much, 0.06);
    to(low.frequency, much === 0 ? 20_000 : 9000 * (1 - much) ** 1.5 + 1100, 0.06);
    if (much === 0 || much >= 1) {
      for (const [param, v] of [[live.gain, 1], [into.gain, 1], [hangs.gain, 0], [again.gain, 0]] as const) to(param, v);
      // Back at once after a fit, and slowly after the end.
      to(through.gain, much === 0 ? 1 : 0, much === 0 ? 0.12 : 0.004);
      next = 0;
      return;
    }
    if (t < next) return;
    next = t + 0.07 + Math.random() * 0.12;
    const stuck = Math.random() < much * 0.75;
    const gone = Math.random() < much * much * 0.55;
    for (const [param, v] of [[live.gain, stuck ? 0 : 1], [into.gain, stuck ? 0 : 1], [hangs.gain, stuck ? 1 : 0], [again.gain, stuck ? 1 : 0], [through.gain, gone ? 0 : 1]] as const) to(param, v);
  };
}

/** Rounds off what still gets past the limiter, so a shot on top of a loud fight never crackles. `reach` is the loudest it takes in. */
function ceiling(ctx: Ctx, reach: number): WaveShaperNode {
  const node = ctx.createWaveShaper();
  const flat = 0.75;
  node.curve = Float32Array.from({ length: 4097 }, (_, i) => {
    const x = (i / 2048 - 1) * reach;
    const over = Math.abs(x) - flat;
    return over <= 0 ? x : Math.sign(x) * (flat + (0.98 - flat) * Math.tanh(over / (0.98 - flat)));
  });
  return node;
}

function roomEcho(ctx: Ctx, seconds: number, steep: number): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  let s = 11;
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i++) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      data[i] = (s / 2147483648 - 1) * (1 - i / length) ** steep;
    }
  }
  return buffer;
}

/** Noise that dies the way a place does: `gap` until the first wall, `seconds` until it is gone, and the top goes first. */
function wash(ctx: Ctx, seconds: number, gap: number, steep: number, dark: number): AudioBuffer {
  const { sampleRate } = ctx;
  const n = Math.floor(sampleRate * seconds);
  const buffer = ctx.createBuffer(2, n, sampleRate);
  let s = 77;
  for (let side = 0; side < 2; side++) {
    const data = buffer.getChannelData(side);
    let low = 0;
    for (let i = 0; i < n; i++) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      const t = i / sampleRate;
      const much = Math.min(1, Math.max(0, t - gap * 0.3) / gap) * (1 - t / seconds) ** steep;
      // From bright to a rumble on the way down the street.
      const open = 1 - Math.exp((-2 * Math.PI * (350 + 7000 * Math.exp(-t * dark))) / sampleRate);
      low += (s / 2147483648 - 1 - low) * open;
      data[i] = low * much;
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
