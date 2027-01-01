import { describe, expect, it } from 'vitest';
import { FEELINGS, loopOf } from '../src/audio/feelings.ts';
import { Sound } from '../src/audio/index.ts';
import { Gate } from '../src/audio/gate.ts';
import { Heat } from '../src/audio/heat.ts';
import * as instruments from '../src/audio/instruments.ts';
import { carries, Minds, type Mind } from '../src/audio/minds.ts';
import type { Mixer } from '../src/audio/mixer.ts';
import { Player } from '../src/audio/player.ts';
import { nodesAlive, note, watch } from '../src/audio/release.ts';
import { SOUNDS, type SoundName } from '../src/audio/sfx.ts';
import { barsOf, compose, loudAlone, notesOf, readBass, type Instrument, type Layer, type Track } from '../src/audio/song.ts';
import { SONGS } from '../src/audio/songs/index.ts';
import { onSphere, seenFrom } from '../src/audio/space.ts';
import { flutter, Wings } from '../src/audio/wings.ts';

describe.each(Object.values(SONGS))('$name', (song) => {
  it('stays in its key, and every layer plays somewhere', () => {
    for (const layer of song.layers) {
      let played = 0;
      for (let bar = 0; bar < barsOf(song); bar++) {
        for (const n of notesOf(song, layer, bar)) {
          played++;
          for (const midi of [...n.midi, n.slideTo ?? n.midi[0] ?? song.key[0]]) expect(song.key, `${layer.name}, bar ${bar}, note ${midi}`).toContain(midi % 12);
        }
      }
      expect(played, layer.name).toBeGreaterThan(0);
      expect(Math.max(...layer.loud), layer.name).toBeGreaterThan(0);
    }
  });

  it('has whole bars, and tunes that never play over themselves', () => {
    for (const layer of song.layers) {
      if (layer.kind === 'bass') for (const line of layer.line) expect(readBass(line), layer.name).toHaveLength(16);
      else if (layer.kind === 'tune') {
        for (const tune of Object.values(layer.tune)) {
          const starts = tune.map(([bar, step, , long]) => [bar * 16 + step, long]);
          starts.forEach(([at, long], i) => expect(at + long, `${layer.name}, ${at}`).toBeLessThanOrEqual(starts[i + 1]?.[0] ?? 128));
        }
      } else {
        expect(128 % layer.beat.length, `${layer.name} ${layer.beat.length}`).toBe(0);
        expect(layer.beat, layer.name).toMatch(/^[-Xx.]+$/);
      }
    }
  });

  it('keeps its tunes small, since they play behind a fight', () => {
    for (const layer of song.layers) {
      if (layer.kind !== 'tune') continue;
      const notes = Object.values(layer.tune).flat();
      const midi = notes.map((n) => n[2]);
      expect(Math.max(...midi) - Math.min(...midi), layer.name).toBeLessThanOrEqual(7);
      for (const tune of Object.values(layer.tune)) expect(tune.length, layer.name).toBeLessThanOrEqual(13);
    }
  });

  it('plays something at every level', () => {
    for (let level = 0; level < 5; level++) expect(song.layers.filter((l) => l.loud[level] > 0).length).toBeGreaterThanOrEqual(3);
  });
});

it('leaves some fights without any tune', () => {
  const without = Object.values(SONGS).filter((song) => song.layers.every((l) => l.kind !== 'tune' || (l.loud[3] === 0 && l.loud[4] === 0)));
  expect(without.length).toBeGreaterThanOrEqual(3);
});

/** Stands in for every node and method of Web Audio. */
const anything: unknown = new Proxy(() => anything, { get: (_, name) => (name === Symbol.toPrimitive ? () => 0 : anything), set: () => true });
const pretend = (): { ctx: Record<string, unknown>; mixer: Mixer } => {
  const ctx = new Proxy({ currentTime: 0, sampleRate: 8 } as Record<string, unknown>, { get: (at, name) => (name in at ? at[name as string] : anything) });
  return { ctx, mixer: { ctx, music: anything, reverb: anything, hall: anything, minds: anything } as unknown as Mixer };
};

const track = (step: (...at: Parameters<Track['step']>) => unknown): Track => ({ song: { ...SONGS.curfew, bpm: 150 }, bars: 8, step: (...at) => void step(...at) });

/** Every pitch each tone of a note is sent to, in order. As in a browser, a pitch read back before the note begins says 440. */
function pitches(name: string, midi: number, slideTo?: number): number[][] {
  const { ctx } = pretend();
  const tones: number[][] = [];
  ctx.createOscillator = () => {
    const went: number[] = [];
    tones.push(went);
    const to = (hz: number): void => void went.push(hz);
    const frequency = { value: 440, setValueAtTime: to, exponentialRampToValueAtTime: to, linearRampToValueAtTime: to, setTargetAtTime: to };
    return new Proxy({ frequency } as Record<string, unknown>, { get: (at, key) => at[key as string] ?? anything, set: () => true });
  };
  const s = { ctx, dry: anything, pumped: anything, duck: anything, reverb: anything, echo: anything, end: () => {} } as unknown as instruments.Stems;
  (instruments as unknown as Record<string, Instrument>)[name](s, 1, { midi: [midi], seconds: 1, v: 1, open: 0.7, slideTo });
  // Slower than 20 Hz is a wobble, not a tone.
  return tones.filter((t) => t[0] > 20);
}

describe('the pitch that comes out', () => {
  const pitched = ['throb', 'rubber', 'grit', 'deep', 'engine', 'wire', 'braam', 'chop', 'fog', 'machine', 'shimmer', 'brass', 'section', 'stab', 'voices', 'chant', 'sequence', 'beads', 'keys', 'glass', 'solo', 'glow', 'whistle'];
  it.each(pitched)('%s follows the note it is given', (name) => {
    const [low, high] = [pitches(name, 45), pitches(name, 52)];
    expect(low.length).toBeGreaterThan(0);
    low.forEach((tone, i) => tone.forEach((hz, k) => expect(high[i][k] / hz, `tone ${i}, step ${k}`).toBeCloseTo(2 ** (7 / 12), 2)));
  });
  it.each(['throb', 'rubber', 'grit'])('%s slides to the note it is given', (name) => {
    for (const tone of pitches(name, 45, 52)) expect(tone.at(-1)! / tone[0]).toBeCloseTo(2 ** (7 / 12), 2);
  });
  it('ends the lead on its note, with an octave below', () => {
    expect(pitches('solo', 69).map((tone) => Math.round(tone.at(-1)!))).toEqual([440, 440, 220]);
  });
});

/** A context that remembers its nodes, which ones were taken apart, and when each source ends. */
function counting() {
  const nodes: { kind: string; gone: boolean; ends: number; over(): void }[] = [];
  const param = (): unknown => new Proxy({ value: 1 }, { get: (at, key) => (key === 'value' ? at.value : () => {}), set: () => true });
  const made: Record<string, unknown> = { currentTime: 0, sampleRate: 800, destination: {}, state: 'running' };
  made.createBuffer = (_: number, length: number, rate: number) => ({ duration: length / rate, length, numberOfChannels: 1, sampleRate: rate, getChannelData: () => new Float32Array(length), copyToChannel: () => {} });
  for (const kind of ['Gain', 'BiquadFilter', 'Oscillator', 'BufferSource', 'ConstantSource', 'StereoPanner', 'Panner', 'WaveShaper', 'Delay', 'Convolver', 'DynamicsCompressor']) {
    made[`create${kind}`] = () => {
      const heard: (() => void)[] = [];
      const entry = { kind, gone: false, ends: Infinity, over: () => heard.forEach((f) => f()) };
      nodes.push(entry);
      const params = new Map<unknown, unknown>();
      const own: Record<string, unknown> = {
        connect: () => {}, disconnect: () => (entry.gone = true), addEventListener: (_: string, f: () => void) => heard.push(f),
        ...(/Oscillator|Source/.test(kind) && { start: (t = 0, from = 0, long = Infinity) => (entry.ends = Math.min(entry.ends, own.loop ? Infinity : own.buffer ? t + Math.min(long, (own.buffer as AudioBuffer).duration - from) : Infinity)), stop: (t = 0) => (entry.ends = t) }),
      };
      return new Proxy(own, { get: (at, key) => (key in at ? at[key as string] : (params.has(key) || params.set(key, param()), params.get(key))), set: (at, key, value) => ((at[key as string] = value), true) });
    };
  }
  return { ctx: made as unknown as BaseAudioContext, nodes };
}

describe('what is over is let go', () => {
  const plays = (run: (ctx: BaseAudioContext) => void): void => {
    const { ctx, nodes } = counting();
    watch(ctx);
    const before = nodesAlive();
    note(() => run(ctx));
    expect(nodes.length).toBeGreaterThan(0);
    const sources = nodes.filter((n) => /Oscillator|Source/.test(n.kind));
    for (const s of sources) expect(s.ends, `a ${s.kind} without an end`).toBeLessThan(60);
    for (const s of sources) s.over();
    expect(nodes.filter((n) => !n.gone).map((n) => n.kind)).toEqual([]);
    expect(nodesAlive()).toBe(before);
  };
  const aside = { connect: () => {}, gain: { setValueAtTime: () => {}, linearRampToValueAtTime: () => {} } };
  const tones = Object.entries(instruments).filter(([name]) => !['createStems', 'ownStems', 'riser', 'impact'].includes(name)) as [string, Instrument][];
  it.each(tones)('%s', (_, play) => plays((ctx) => play({ ctx, dry: aside, pumped: aside, duck: aside, reverb: aside, echo: aside, end: () => {} } as unknown as instruments.Stems, 1, { midi: [45], seconds: 0.5, v: 1, open: 0.5 })));
  it.each(Object.keys(SOUNDS) as SoundName[])('the sound %s', (name) => plays((ctx) => {
    SOUNDS[name]({ ctx, sfx: aside, music: aside, reverb: aside, hall: aside, minds: aside, master: aside, dip: () => {}, smother: () => {}, surround: () => {} } as unknown as Mixer, 1, { how: 1, who: 1, feeling: 'fear', from: { x: 1, y: 0, z: -3 } });
  }));
});

describe('an instrument alone', () => {
  it('plays where its level leaves it out, as loud as at the nearest one that has it', () => {
    const only = (...loud: number[]): Layer => ({ loud }) as unknown as Layer;
    expect(loudAlone(only(0, 0, 0, 0.6, 0.9), 0)).toBe(0.6);
    expect(loudAlone(only(0, 0.3, 0.5, 0.6, 0.9), 2)).toBe(0.5);
    expect(loudAlone(only(0.4, 0, 0, 0, 0), 4)).toBe(0.4);
  });

  it('goes out its own way, and the others keep to their level', () => {
    const heard: string[] = [];
    const base = SONGS['long-way-up'].layers.find((l) => l.kind === 'tune')!;
    const layer = (name: string, loud: number[]): Layer => ({ ...base, name, loud, only: undefined, play: (s: unknown) => heard.push(`${name} ${String(s)}`) }) as unknown as Layer;
    const made = compose({ ...SONGS['long-way-up'], layers: [layer('calm', [1, 1, 1, 1, 1]), layer('lead', [0, 0, 0, 0, 1]), layer('resting', [0, 0, 0, 0, 1])] });
    const stems = ['one', 'two', 'three'] as unknown as instruments.Stems[];
    for (let bar = 0; bar < made.bars; bar++) for (let step = 0; step < 16; step++) made.step('all' as unknown as instruments.Stems, 0, bar, step, 0.1, 0, { stems, layers: new Set([1]) });
    expect([...new Set(heard)].toSorted()).toEqual(['calm one', 'lead two']);
  });
});

/** Plays for some seconds at 60 frames each, and hands back every step's time, place and level. A bar lasts 1.6 s. */
const listen = (seconds: number, each: (player: Player, frame: number) => void) => {
  const { ctx, mixer } = pretend();
  const steps: { t: number; bar: number; step: number; level: number }[] = [];
  const player = new Player(mixer);
  player.play(track((_, t, bar, step, __, level) => steps.push({ t, bar, step, level })), 0);
  for (let i = 0; i < seconds * 60; i++) {
    ctx.currentTime = i / 60;
    each(player, i);
    player.update();
  }
  return steps;
};

describe('player', () => {
  it.each(['setLevel', 'swell'] as const)('%s changes the level on a bar line, soon', (how) => {
    const steps = listen(8, (player, frame) => frame === 130 && player[how](3));
    const turn = steps.findIndex((s) => s.level === 3);
    expect(steps[turn].step).toBe(0);
    expect(steps[turn].t).toBeGreaterThan(130 / 60);
    expect(steps[turn].t).toBeLessThan(130 / 60 + 1.6 + 0.3);
    expect(steps.slice(turn).every((s) => s.level === 3)).toBe(true);
  });

  it('starts where it is told, and jumps on a bar line', () => {
    const heard: number[] = [];
    const steps = listen(8, (player, frame) => {
      if (frame === 0) player.jump(5);
      if (frame === 150) player.jump(2);
      heard.push(player.heard()?.bar ?? -1);
    });
    expect(steps[0]).toMatchObject({ bar: 5, step: 0 });
    const turn = steps.findIndex((s) => s.bar === 2);
    expect(steps[turn].step).toBe(0);
    expect(steps[turn - 1]).toMatchObject({ bar: 6, step: 15 });
    expect(heard[180]).toBeCloseTo(6 + (3 - 1.7) / 1.6, 1);
  });

  it('ends on a bar line after so many rounds, but not in a fight', () => {
    const { ctx, mixer } = pretend();
    let steps = 0;
    const player = new Player(mixer);
    player.play(track(() => steps++), 3);
    const until = (seconds: number): void => {
      while ((ctx.currentTime as number) < seconds) {
        player.update(1);
        (ctx.currentTime as number) += 1 / 60;
      }
    };
    until(8 * 1.6 + 2);
    expect(player.over).toBeNull();
    player.setLevel(1);
    until(8 * 1.6 + 6);
    expect(player.over).toBeCloseTo(0.1 + 10 * 1.6);
    expect(steps).toBe(160);
  });

  it('keeps every step in order and evenly apart, also after a long pause', () => {
    const { ctx, mixer } = pretend();
    const times: number[] = [];
    const player = new Player(mixer);
    player.play(track((_, t) => times.push(t)), 0);
    for (const now of [0, 0.1, 0.3, 30, 30.1, 30.2]) {
      ctx.currentTime = now;
      player.update();
    }
    for (let i = 1; i < times.length; i++) expect(((times[i] - times[i - 1]) / 0.1) % 1).toBeOneOf([expect.closeTo(0, 5), expect.closeTo(1, 5)]);
    expect(times.filter((t) => t > 1 && t < 29)).toEqual([]);
  });
});

it('skips around the list, also before there is any sound, and ignores a name it does not know', () => {
  const sound = new Sound({ volume: 8, music: 7 });
  const ids = sound.tracks.map((t) => t.id);
  expect(sound.track).toBe(sound.tracks[0]);
  sound.skip(-1);
  expect(sound.track.id).toBe(ids.at(-1));
  sound.skip(1);
  expect(sound.track.id).toBe(ids[0]);
  sound.choose(ids[2]);
  sound.choose('no such thing');
  expect(sound.track.id).toBe(ids[2]);
});

describe('heat', () => {
  /** Feeds one tension per 0.1 s and returns the level after each. */
  const run = (heat: Heat, from: number, seconds: number, tension: number): number[] => Array.from({ length: seconds * 10 }, (_, i) => heat.update(tension, from + i / 10));

  it.each([0, 1, 2, 3, 4])('settles on the level that tension %i names', (tension) => {
    const heat = new Heat();
    expect(run(heat, 0, 20, tension).at(-1)).toBe(tension);
    run(heat, 20, 20, 4);
    expect(run(heat, 40, 60, tension).at(-1)).toBe(tension);
  });

  it('goes straight to a fight within a second, and falls one level at a time', () => {
    const heat = new Heat();
    expect(new Set(run(heat, 0, 1, 3))).toEqual(new Set([0, 3]));
    run(heat, 1, 11, 3);
    const falling = run(heat, 12, 60, 0);
    expect(falling.at(-1)).toBe(0);
    falling.forEach((l, i) => i > 0 && expect(falling[i - 1] - l).toBeOneOf([0, 1]));
  });

  it('does not flicker when tension wobbles between two levels', () => {
    const heat = new Heat();
    run(heat, 0, 20, 2);
    expect(new Set(Array.from({ length: 600 }, (_, i) => heat.update(i % 10 < 5 ? 1.5 : 2.5, 20 + i / 10))).size).toBe(1);
  });
});

describe('space', () => {
  const ears = { x: 10, y: 1.6, z: 5, yaw: 0 };
  it('hears right as right, whichever way you look', () => {
    expect(seenFrom(ears, 13, 1.6, 5)).toMatchObject({ x: 3, z: 0 });
    // A quarter turn to the left looks toward -x, so what was ahead is now on the right.
    const turned = seenFrom({ ...ears, yaw: Math.PI / 2 }, 10, 1.6, 1);
    expect(turned.x).toBeCloseTo(4);
    expect(turned.z).toBeCloseTo(0);
    expect(seenFrom({ ...ears, yaw: Math.PI / 2 }, 8, 1.6, 5).z).toBeCloseTo(-2);
  });
  it('has a direction even for a sound inside your head', () => {
    const at = onSphere({ x: 0, y: 0, z: 0 });
    expect(Math.hypot(at.x, at.y, at.z)).toBeCloseTo(1);
  });
});

describe('minds', () => {
  it('carry farther while you Listen, and fade with distance', () => {
    for (let m = 0; m < 60; m++) {
      expect(carries(m, true)).toBeGreaterThan(carries(m, false));
      expect(carries(m, true)).toBeGreaterThan(carries(m + 1, true));
    }
  });

  it('never play more than six at once, and let go of whoever leaves', () => {
    const { ctx, mixer } = pretend();
    let playing = 0;
    ctx.createBufferSource = () => ({ playbackRate: {}, connect: () => {}, start: () => playing++, stop: () => playing--, addEventListener: () => {} });
    ctx.createBuffer = () => ({ duration: 4, copyToChannel: () => {} });
    const minds = new Minds(mixer);
    while (minds.prepare());
    const crowd = (count: number, feeling: string | null): Mind[] => Array.from({ length: count }, (_, id) => ({ id, x: id, y: 0, z: 0, feeling, strength: 1 }));
    const ears = { x: 0, y: 0, z: 0, yaw: 0 };
    minds.update(crowd(20, 'fear'), ears, true, 1);
    expect(playing).toBe(6);
    minds.update(crowd(20, 'grief'), ears, true, 1);
    expect(playing).toBe(6);
    minds.update(crowd(20, null), ears, true, 1);
    expect(playing).toBe(0);
  });

  it.each(FEELINGS)('%s goes round without a click', (feeling) => {
    const loop = loopOf(feeling);
    let steepest = 0;
    for (let i = 1; i < loop.length; i++) steepest = Math.max(steepest, Math.abs(loop[i] - loop[i - 1]));
    expect(steepest).toBeGreaterThan(0);
    expect(Math.abs(loop[0] - loop[loop.length - 1])).toBeLessThanOrEqual(steepest);
    expect(loop.every(Number.isFinite)).toBe(true);
  });
});

it('a drone is heard while it flies, four at most, and goes round without a click', () => {
  const { ctx, mixer } = pretend();
  let playing = 0;
  ctx.createBufferSource = () => ({ playbackRate: { setTargetAtTime: () => {} }, connect: () => {}, start: () => playing++, stop: () => playing--, addEventListener: () => {} });
  ctx.createBuffer = () => ({ duration: 1, copyToChannel: () => {} });
  const wings = new Wings(mixer);
  const ears = { x: 0, y: 0, z: 0, yaw: 0 };
  wings.update(Array.from({ length: 9 }, (_, id) => ({ id, x: id, y: 2, z: 0, dive: 0 })), ears, 1);
  expect(playing).toBe(4);
  wings.update([{ id: 0, x: 90, y: 2, z: 0, dive: 1 }], ears, 1);
  expect(playing).toBe(0);
  const loop = flutter();
  expect(loop.every(Number.isFinite)).toBe(true);
  expect(Math.abs(loop[0] - loop[loop.length - 1])).toBeLessThan(0.05);
});

it('the gate lets everybody speak, but nobody twice at once', () => {
  const gate = new Gate();
  expect([gate.ask('say', 1, 0), gate.ask('say', 1, 0.1), gate.ask('say', 2, 0.1), gate.ask('say', 1, 1)]).toEqual([true, false, true, true]);
  expect(Array.from({ length: 20 }, (_, who) => gate.ask('tread', who, 5)).filter(Boolean)).toHaveLength(6);
});
