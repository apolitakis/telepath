import { voice, type Mixer } from './mixer.ts';
import { sample, takesOf, type Played } from './samples.ts';
import { hiss, tone, type Sound, type SoundOptions } from './sfx.ts';
import { panner } from './space.ts';
import { chain, filter, gain, noise, percussive, sweep, vary, type Ctx } from './synth.ts';
import { OPEN, type Around } from './walls.ts';

/**
 * The guns, and what they hit. Recordings of real ones, put together by `tools/bang`. What makes each shot its own is done here:
 * another take, its own slide or bolt, its own brass, and an answer from the walls that stand around it. Part of an experiment: see src/sim/guns.ts.
 */
interface Voice {
  /** How loud a shot is against the others. */
  loud: number;
  /** How many walls answer, at most. A gun that fires twenty times a second needs few. */
  echoes: number;
  /** How much of it stays in the air of the place. */
  air: number;
  /** Seconds until the case lands, or 0 when it stays in the gun. */
  brass: number;
  /** How deep a hole it makes in the music, and for how long. */
  dip: readonly [deep: number, seconds: number];
}

const VOICES: Record<string, Voice> = {
  pistol: { loud: 0.84, echoes: 5, air: 0.5, brass: 0.46, dip: [0.45, 0.14] },
  taken: { loud: 0.74, echoes: 2, air: 0.34, brass: 0.5, dip: [0.45, 0.1] },
  revolver: { loud: 1.04, echoes: 6, air: 0.7, brass: 0, dip: [0.65, 0.24] },
  twins: { loud: 0.56, echoes: 1, air: 0.26, brass: 0.44, dip: [0.4, 0.08] },
  shotgun: { loud: 1.08, echoes: 6, air: 0.75, brass: 0, dip: [0.75, 0.3] },
  carbine: { loud: 0.84, echoes: 3, air: 0.45, brass: 0.48, dip: [0.5, 0.12] },
  rifle: { loud: 1.2, echoes: 6, air: 0.95, brass: 0, dip: [0.85, 0.42] },
  // Nobody but you hears it, and the street doesn't either.
  dart: { loud: 0.4, echoes: 0, air: 0.05, brass: 0, dip: [0, 0] },
};
/** A gun nobody has recorded yet sounds like the pistol, which is better than nothing. */
const known = (gun: string | undefined): string => (gun && gun in VOICES ? gun : 'pistol');
/** Slow time makes everything deeper and longer, down to less than half. */
const paceOf = (options: SoundOptions): number => 1 - 0.55 * Math.min(1, options.slow ?? 0);

// --- The air of a place ---

interface Air { street: GainNode; room: GainNode }
const airs = new WeakMap<Mixer, Air>();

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

/** Two places that are always there and cost nothing while nobody shoots: a canyon of towers, and a room. */
function airOf(m: Mixer): Air {
  let air = airs.get(m);
  if (!air) {
    const { ctx } = m;
    const place = (impulse: AudioBuffer, low: number): GainNode => {
      const input = gain(ctx, 1);
      const space = ctx.createConvolver();
      space.buffer = impulse;
      chain(input, filter(ctx, 'highpass', low, 0.5), space, m.sfx);
      return input;
    };
    airs.set(m, (air = { street: place(wash(ctx, 2.8, 0.06, 3.4, 2.6), 90), room: place(wash(ctx, 0.7, 0.006, 3, 5), 140) }));
  }
  return air;
}

/** What the walls send back. Each answer is the same gun through a far microphone, later, duller and from its own side. */
function answer(m: Mixer, t: number, gun: string, from: AudioNode, place: Around, loud: number, pace: number): void {
  const { ctx } = m;
  const v = VOICES[gun];
  const { street, room } = airOf(m);
  if (place.roof > 0) chain(from, gain(ctx, v.air * 0.9 * place.roof), room);
  const open = (1 - place.roof) * (0.1 + 1.3 * place.street);
  if (open > 0) chain(from, gain(ctx, v.air * 0.8 * open), street);
  for (const e of place.echoes.slice(0, v.echoes)) {
    const dull = filter(ctx, 'lowpass', 900 + 5200 / (1 + e.path / 30), 0.5);
    chain(dull, panner(ctx, e.from), m.sfx);
    sample(ctx, dull, t + e.late / pace, 'shots', gun, 'far', { rate: 0.96 * pace, peak: loud * e.loud * 0.85 });
  }
}

// --- Small parts ---

/** Two hard parts that meet: a click with a little body, higher for smaller parts. Stands in for a recording that hasn't arrived. */
function click(m: Mixer, to: AudioNode, t: number, hz: number, peak: number, body = 0.4): void {
  const p = vary(0.05);
  hiss(m, to, t, 'bandpass', hz * p, hz * 0.7, 3.5, 0.022, peak * 1.5, 0.0008);
  tone(m, to, 'triangle', t, hz * 0.31 * p, hz * 0.24, 0.035, peak * body, 0.001);
}

/** One movement of a hand on a gun, with its loudest moment at t. */
function part(m: Mixer, to: AudioNode, t: number, gun: string, what: string, peak: number, how: Played = {}): void {
  const whose = `${gun}-hands`;
  // A gun without that part borrows the pistol's.
  if (!sample(m.ctx, to, t, 'hands', takesOf('hands', whose, what) ? whose : 'pistol-hands', what, { hit: true, peak: peak * 2.2, ...how })) click(m, to, t, 1900, peak * 0.6, 0.8);
}
function thing(m: Mixer, to: AudioNode, t: number, what: string, peak: number, how: Played = {}): boolean {
  return sample(m.ctx, to, t, 'hands', 'things', what, { peak: peak * 2, loose: 0.08, ...how });
}
const cloth = (m: Mixer, to: AudioNode, t: number, peak: number): void => {
  // Without the rumble that a microphone hears in a sleeve.
  const thin = filter(m.ctx, 'highpass', 320, 0.6);
  thin.connect(to);
  if (!thing(m, thin, t, 'cloth', peak * 1.3)) hiss(m, to, t, 'bandpass', 900, 2000, 1.2, 0.16, peak * 0.6, 0.05);
};

// --- Shots ---

/** Yours. */
const fire: Sound = (m, t, options) => {
  const { ctx } = m;
  const gun = known(options.gun);
  const v = VOICES[gun];
  const pace = paceOf(options);
  const to = voice(m, options, 0.04);
  const burst = gain(ctx, v.loud);
  burst.connect(to);
  if (!sample(ctx, burst, t, 'shots', gun, 'shot', { rate: pace, loose: 0.02, peak: 1 })) {
    hiss(m, burst, t, 'lowpass', 9000 * vary(0.08), 500, 0.7, 0.12, 1.3, 0.0006);
    tone(m, burst, 'sine', t, 200, 50, 0.14, 1.1, 0.0008);
  }
  // What moves inside it, under the roar. You feel it more than you hear it.
  if (gun !== 'revolver' && gun !== 'shotgun' && gun !== 'rifle' && gun !== 'dart') part(m, to, t + 0.045 / pace, gun, 'slide', 0.16 * v.loud, { rate: pace * 1.05 });
  answer(m, t, gun, burst, options.around ?? OPEN, v.loud, pace);
  if (v.brass && !(gun === 'twins' && vary(1) < 1)) thing(m, to, t + (v.brass * vary(0.15)) / pace, 'brass', 0.05, { rate: pace * vary(0.1) });
  if (v.dip[0]) m.dip(t, v.dip[0], v.dip[1]);
};

/** A guard's, out of his gun. Near you there is the crack, far away only what the air left of it. */
const shot: Sound = (m, t, options) => {
  const { ctx } = m;
  const pace = paceOf(options);
  const to = voice(m, { ...options, volume: (options.volume ?? 1) * 1.5 }, 0.06);
  const far = options.from ? Math.hypot(options.from.x, options.from.y, options.from.z) : 0;
  // Equal power, so that it gets farther and never dips in between.
  const close = Math.cos(Math.min(1, far / 22) * Math.PI * 0.5);
  const burst = gain(ctx, 1);
  burst.connect(to);
  const played = [['shot', close], [far > 30 ? 'far' : 'mid', Math.sqrt(1 - close * close)]] as const;
  let any = false;
  for (const [what, much] of played) if (much > 0.05) any = sample(ctx, burst, t, 'shots', 'taken', what, { rate: pace * 0.95, peak: much }) || any;
  if (!any) {
    hiss(m, burst, t, 'lowpass', 9000, 500, 0.8, 0.13, 1.3, 0.001);
    tone(m, burst, 'sine', t, 230, 48, 0.12, 1, 0.001);
  }
  const near = 1 / (1 + (far / 9) ** 1.2);
  const street = gain(ctx, near);
  burst.connect(street);
  answer(m, t, 'taken', street, options.around ?? OPEN, 0.75 * Math.sqrt(near), pace);
  m.dip(t, 0.35 * near, 0.1);
};

// --- Hands ---

/** Nothing. The loudest small sound there is. */
const dry: Sound = (m, t, options) => part(m, voice(m, options, 0.06), t + 0.006, known(options.gun), 'dry', 0.5);

const draw: Sound = (m, t, options) => {
  const gun = known(options.gun);
  const to = voice(m, options, 0.06);
  cloth(m, to, t, 0.34);
  thing(m, to, t + 0.06, 'strap', 0.2);
  for (const [k, side] of (gun === 'twins' ? [0, 1] : [0]).entries()) part(m, side ? voice(m, { ...options, lean: -0.5 }, 0.06) : to, t + 0.16 + k * 0.09, gun, 'ready', 0.34);
  if (gun === 'twins') part(m, to, t + 0.5, gun, 'home', 0.3);
};

const stow: Sound = (m, t, options) => {
  const to = voice(m, options, 0.06);
  cloth(m, to, t, 0.3);
  thing(m, to, t + 0.13, 'strap', 0.32);
};

/** One movement while loading: when, as a part of the whole, which one, how loud, and how fast it plays. */
type Step = readonly [when: number, what: string, peak: number, rate?: number];
/** The same moments as the hands have in src/render/guns.ts. */
const MAGAZINE: Step[] = [[0.05, 'out', 0.42], [0.75, 'in', 0.6]];
const LOADING: Record<string, Step[]> = {
  pistol: MAGAZINE,
  taken: MAGAZINE,
  carbine: [...MAGAZINE, [0.88, 'home', 0.6]],
  rifle: [...MAGAZINE, [0.88, 'home', 0.6]],
  revolver: [[0.08, 'open', 0.5], [0.2, 'spill', 0.45], [0.6, 'in', 0.5], [0.66, 'in', 0.3, 1.1], [0.88, 'home', 0.62], [0.9, 'spin', 0.2]],
  dart: [[0.1, 'open', 0.42], [0.5, 'in', 0.34], [0.85, 'home', 0.5]],
};
/** Guns whose last step of loading is the end of it. The others close in LOADING already. */
const CLOSES_LAST = new Set(['pistol', 'taken', 'shotgun', 'twins']);

/** `how` is how long it takes, in seconds. */
const load: Sound = (m, t, options) => {
  const gun = known(options.gun);
  const to = voice(m, options, 0.07);
  const all = options.how ?? 1.9;
  cloth(m, to, t + all * 0.14, 0.22);
  for (const [when, what, peak, rate = 1] of LOADING[gun] ?? []) part(m, to, t + all * when, gun, what, peak, { rate });
  if (LOADING[gun]?.[0] === MAGAZINE[0]) {
    // The old one lands on the street.
    thing(m, to, t + all * 0.05 + 0.45, 'drop', 0.16, { rate: 1.25 });
    // Somebody who never learned it finds the edge first, and only then the hole.
    if (all > 1.3) part(m, to, t + all * 0.43, gun, 'ready', 0.2);
  } else if (gun === 'revolver') for (const late of [0.42, 0.47, 0.55]) thing(m, to, t + all * 0.2 + late, 'brass', 0.14, { rate: vary(0.12) });
};

/** It is ready. The slide runs home, or the hand settles on it again. */
const loaded: Sound = (m, t, options) => {
  const gun = known(options.gun);
  const to = voice(m, options, 0.08);
  if (gun === 'shotgun') part(m, to, t + 0.03, gun, 'back', 0.5);
  part(m, to, t + (gun === 'shotgun' ? 0.17 : 0.03), gun, CLOSES_LAST.has(gun) ? 'home' : 'ready', CLOSES_LAST.has(gun) ? 0.6 : 0.22);
};

/** The pump or the bolt after a shot. `how` is how long it takes, in seconds. */
const rack: Sound = (m, t, options) => {
  const gun = options.gun === 'rifle' ? 'rifle' : 'shotgun';
  const pace = paceOf(options);
  const to = voice(m, options, 0.08);
  const all = options.how ?? (gun === 'rifle' ? 0.5 : 0.35);
  const steps: Step[] = gun === 'rifle' ? [[0.1, 'up', 0.44], [0.4, 'back', 0.5], [0.74, 'forth', 0.54], [0.96, 'up', 0.34, 0.9]] : [[0.25, 'back', 0.66], [0.78, 'forth', 0.72]];
  for (const [when, what, peak, rate = 1] of steps) part(m, to, t + all * when, gun, what, peak, { rate: rate * pace });
  // A paper case is duller than a brass one.
  thing(m, to, t + all * 0.4 + 0.42 / pace, 'brass', gun === 'rifle' ? 0.13 : 0.1, { rate: (gun === 'rifle' ? 0.85 : 0.5) * pace });
};

/** One more shell into the tube. */
const feed: Sound = (m, t, options) => {
  const to = voice(m, options, 0.07);
  const all = options.how ?? 0.5;
  cloth(m, to, t, 0.12);
  part(m, to, t + all * 0.7, 'shotgun', 'feed', 0.46, { loose: 0.05 });
};

/** His sling gives, and it's heavier than yours. */
const rob: Sound = (m, t, options) => {
  const to = voice(m, options, 0.08);
  cloth(m, to, t, 0.36);
  thing(m, to, t + 0.07, 'strap', 0.5);
  part(m, to, t + 0.24, 'taken', 'ready', 0.5);
  thing(m, to, t + 0.25, 'drop', 0.16, { rate: 0.8 });
};

const toss: Sound = (m, t, options) => {
  const to = voice(m, options, 0.12);
  cloth(m, to, t, 0.3);
  for (const late of options.gun === 'twins' ? [0, 0.08] : [0]) hiss(m, to, t + late, 'bandpass', 500, 1700, 1.1, 0.24, 0.8, 0.06);
};

const clatter: Sound = (m, t, options) => {
  const to = voice(m, options, 0.2);
  [0, 0.17, 0.27, 0.33].forEach((late, k) => {
    if (!thing(m, to, t + late * vary(0.08), 'drop', 0.5 - k * 0.11, { rate: 0.85 + k * 0.07 })) click(m, to, t + late, 1250, 1 - k * 0.2, 1);
  });
  thing(m, to, t, 'steel', 0.24);
};

/** Shelves full of guns come in from both sides and stop in front of you. */
const racks: Sound = (m, t, options) => {
  const { ctx } = m;
  const long = 0.55;
  for (const side of [-1, 1]) {
    const to = voice(m, options, 0.25);
    const pan = ctx.createStereoPanner();
    pan.pan.setValueAtTime(side, t);
    pan.pan.linearRampToValueAtTime(side * 0.25, t + long);
    pan.connect(to);
    const f = filter(ctx, 'bandpass', 300, 0.8);
    sweep(f.frequency, t, 260, 1900, long);
    chain(noise(ctx, t, long + 0.1), f, percussive(ctx, t, 0.6, long * 0.85, long + 0.1), pan);
    // Everything that hangs on them rattles, closer and closer.
    for (let k = 0; k < 9; k++) thing(m, pan, t + long * (1 - (1 - k / 9) ** 1.6) + 0.02 * vary(1), k % 3 ? 'ring' : 'drop', 0.05 + k * 0.014, { rate: vary(0.25) });
    thing(m, pan, t + long, 'steel', 0.34, { rate: 0.9 });
  }
  tone(m, voice(m, options, 0.2), 'sine', t + long, 110, 42, 0.22, 0.6, 0.002);
};
/** One of them leaves its hook. */
const choose: Sound = (m, t, options) => {
  const gun = known(options.gun);
  const to = voice(m, options, 0.1);
  thing(m, to, t, 'ring', 0.3);
  thing(m, to, t + 0.03, 'strap', 0.3);
  part(m, to, t + 0.2, gun, takesOf('hands', `${gun}-hands`, 'forth') ? 'forth' : 'home', 0.55);
};

// --- What it hits ---

/** Stone. Grit runs down after it. */
const hole: Sound = (m, t, options) => {
  const to = voice(m, options, 0.16);
  hiss(m, to, t, 'lowpass', 6200, 700, 0.8, 0.05, 0.9, 0.0006);
  thing(m, to, t, 'stone', 0.6, { rate: 1.15 * vary(0.1) });
  tone(m, to, 'sine', t, 260 * vary(0.1), 90, 0.07, 0.5, 0.001);
  for (let k = 0; k < 5; k++) hiss(m, to, t + 0.07 + k * 0.045 * vary(0.4), 'bandpass', 4200 * vary(0.3), 3000, 3, 0.02, 0.2 - k * 0.03, 0.001);
};

/** What is left of a bullet goes off singing, lower as it leaves. */
function whine(m: Mixer, to: AudioNode, t: number, peak: number): void {
  const { ctx } = m;
  const from = 3300 * vary(0.3);
  const seconds = 0.42 * vary(0.3);
  for (const [by, much] of [[1, 1], [1.48, 0.45]]) {
    const f = filter(ctx, 'bandpass', from * by, 26);
    sweep(f.frequency, t, from * by, from * by * 0.36, seconds);
    chain(noise(ctx, t, seconds), f, percussive(ctx, t, peak * much, 0.03, seconds), to);
  }
}

/** It didn't go through, and you can hear that it didn't. */
const ping: Sound = (m, t, options) => {
  const to = voice(m, options, 0.18);
  hiss(m, to, t, 'bandpass', 4200, 2400, 1.2, 0.02, 0.9, 0.0006);
  thing(m, to, t, 'plate', 0.62, { rate: 1.18 * vary(0.1) });
  thing(m, to, t, 'ring', 0.26, { rate: 1.3 * vary(0.12) });
  tone(m, to, 'sine', t, 190, 90, 0.07, 0.6, 0.001);
  if (vary(1) > 1.2) whine(m, to, t + 0.02, 1.7);
};

/** This one did. The plate cracks like a dish and falls off in pieces. */
const plate: Sound = (m, t, options) => {
  const to = voice(m, options, 0.25);
  hiss(m, to, t, 'lowpass', 7000, 500, 0.8, 0.14, 1.2, 0.0008);
  tone(m, to, 'sine', t, 150, 46, 0.22, 1.2, 0.001);
  thing(m, to, t, 'steel', 0.6, { rate: 0.85 });
  thing(m, to, t, 'dish', 0.5, { rate: 0.7 });
  for (let k = 0; k < 4; k++) thing(m, to, t + 0.16 + k * 0.08 * vary(0.35), 'ring', 0.2 - k * 0.035, { rate: 0.8 * vary(0.2) });
};

/** Cloth, and somebody under it. */
const flesh: Sound = (m, t, options) => {
  const to = voice(m, options, 0.1);
  thing(m, to, t, 'flesh', 0.5);
  hiss(m, to, t, 'lowpass', 1700, 260, 1, 0.06, 0.8, 0.001);
  tone(m, to, 'sine', t, 165 * vary(0.08), 62, 0.1, 0.9, 0.001);
};

/** How loud each is against the rest of the game. */
const mixed = (level: number, sound: Sound): Sound => (m, t, options) => sound(m, t, { ...options, volume: (options.volume ?? 1) * level });

export const GUNS = { fire, shot, dry, draw, stow, load, loaded, rack, feed, rob, toss, clatter, racks, choose, hole: mixed(0.9, hole), ping, plate: mixed(0.85, plate), flesh } satisfies Record<string, Sound>;
/** Shots hear the place they are fired in. */
export const LOUD = new Set(['fire', 'shot']);
