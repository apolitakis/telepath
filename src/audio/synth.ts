/**
 * Building blocks for sounds, copied from Virulent, which had them from Cytostorm.
 * They work on any BaseAudioContext, so the same code plays live and renders to files offline.
 */
export type Ctx = BaseAudioContext;

/** Sound may vary freely from play to play. Offline renders swap in a fixed sequence. */
let random: () => number = Math.random;

export function setRandom(next: () => number): void {
  random = next;
}

export function vary(amount: number): number {
  return 1 + (random() * 2 - 1) * amount;
}

const noiseBuffers = new WeakMap<Ctx, AudioBuffer>();

export function noise(ctx: Ctx, t: number, seconds: number): AudioNode {
  let buffer = noiseBuffers.get(ctx);
  if (!buffer) {
    buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = random() * 2 - 1;
    noiseBuffers.set(ctx, buffer);
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  source.start(t, random() * 1.5);
  source.stop(t + seconds + 0.05);
  return source;
}

export function osc(ctx: Ctx, type: OscillatorType, hz: number, t: number, seconds: number): OscillatorNode {
  const node = ctx.createOscillator();
  // Never read `frequency.value` back: until the note begins it says 440, whatever was asked for.
  node.detune.automationRate = 'k-rate';
  node.type = type;
  node.frequency.setValueAtTime(hz, t);
  node.start(t);
  node.stop(t + seconds + 0.05);
  return node;
}

export function filter(ctx: Ctx, type: BiquadFilterType, hz: number, q = 1): BiquadFilterNode {
  const node = ctx.createBiquadFilter();
  node.type = type;
  // A new setting every 128 samples is as smooth to the ear as one for each, and takes half the work.
  node.frequency.automationRate = node.detune.automationRate = node.Q.automationRate = node.gain.automationRate = 'k-rate';
  node.frequency.value = hz;
  node.Q.value = q;
  return node;
}

export function gain(ctx: Ctx, level: number): GainNode {
  const node = ctx.createGain();
  node.gain.value = level;
  return node;
}

/** Quick attack to peak, then a decay to silence `seconds` after t. */
export function percussive(ctx: Ctx, t: number, peak: number, attack: number, seconds: number): GainNode {
  const node = ctx.createGain();
  node.gain.setValueAtTime(0.0001, t);
  node.gain.linearRampToValueAtTime(peak, t + attack);
  node.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  return node;
}

export function sweep(param: AudioParam, t: number, from: number, to: number, seconds: number): void {
  param.setValueAtTime(from, t);
  param.exponentialRampToValueAtTime(to, t + seconds);
}

export function chain(...nodes: AudioNode[]): void {
  for (let i = 1; i < nodes.length; i++) nodes[i - 1].connect(nodes[i]);
}

/** A soft clipper. Higher is dirtier. */
export function distort(ctx: Ctx, amount: number): WaveShaperNode {
  const node = ctx.createWaveShaper();
  let curve = curves.get(amount);
  if (!curve) {
    curve = Float32Array.from({ length: 1024 }, (_, i) => Math.tanh((i / 511.5 - 1) * amount) / Math.tanh(amount));
    curves.set(amount, curve);
  }
  node.curve = curve;
  return node;
}

const curves = new Map<number, Float32Array<ArrayBuffer>>();

/** Attack, hold, release. */
export function sustained(ctx: Ctx, t: number, peak: number, attack: number, hold: number, fall: number): GainNode {
  const node = ctx.createGain();
  node.gain.setValueAtTime(0.0001, t);
  node.gain.linearRampToValueAtTime(peak, t + attack);
  node.gain.setValueAtTime(peak, t + attack + hold);
  node.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + fall);
  return node;
}

/** Pitch of a MIDI note. 69 is A4. */
export function hertz(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

/** Where the mouth rests: the first three formants in hertz, and how loud each is. */
export const VOWELS = {
  a: [[760, 1], [1180, 0.55], [2600, 0.2]],
  o: [[500, 1], [860, 0.45], [2500, 0.1]],
  u: [[330, 1], [780, 0.28], [2300, 0.05]],
  e: [[520, 1], [1840, 0.4], [2550, 0.2]],
  i: [[300, 1], [2200, 0.3], [3000, 0.2]],
  m: [[260, 1], [900, 0.1], [2100, 0.03]],
} as const satisfies Record<string, readonly (readonly [hertz: number, level: number])[]>;
export type Vowel = keyof typeof VOWELS;

/** Sends `source` through a mouth. The three filters run side by side into `out`. */
export function mouth(ctx: Ctx, source: AudioNode, vowel: Vowel, out: AudioNode, narrow = 7): BiquadFilterNode[] {
  return VOWELS[vowel].map(([hz, level], i) => {
    const f = filter(ctx, 'bandpass', hz, narrow + i * 2);
    chain(source, f, gain(ctx, level * 2.2), out);
    return f;
  });
}

const strings = new WeakMap<Ctx, Map<string, AudioBuffer>>();

/** A plucked string, worked out once for each note (Karplus and Strong). `ring` 0 to 1 is how long it sounds. */
export function plucked(ctx: Ctx, midi: number, t: number, ring: number): AudioBufferSourceNode {
  let made = strings.get(ctx);
  if (!made) strings.set(ctx, (made = new Map()));
  const name = `${midi} ${ring}`;
  let buffer = made.get(name);
  // The delay is a whole number of samples and a half, and the speed of playing makes up the difference.
  const delay = Math.max(2, Math.floor(ctx.sampleRate / hertz(midi) - 0.5));
  if (!buffer) {
    const length = Math.floor(ctx.sampleRate * (0.35 + 1.5 * ring));
    buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const y = buffer.getChannelData(0);
    let s = midi * 7919 + 1;
    let soft = 0;
    // The ends of the string give back less the higher it is tuned.
    const keep = 0.9 + 0.0985 * ring ** 0.12 - Math.max(0, midi - 60) * 0.00018;
    for (let i = 0; i < length; i++) {
      if (i <= delay) {
        s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
        soft += (s / 2147483648 - 1 - soft) * 0.42;
        y[i] = soft;
      } else y[i] = keep * 0.5 * (y[i - delay] + y[i - delay - 1]);
    }
    const end = Math.floor(length * 0.2);
    for (let i = 0; i < end; i++) y[length - 1 - i] *= i / end;
    made.set(name, buffer);
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = hertz(midi) / (ctx.sampleRate / (delay + 0.5));
  source.start(t);
  return source;
}
