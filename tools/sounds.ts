/**
 * Renders every sound, and part of every song at each level, to out/sounds/<name>.wav without speakers, with a
 * spectrogram beside it when ffmpeg is installed. Fails on anything silent, clipped or broken, and on a level that is
 * hardly fuller than the one below it.
 *
 * `npm run sounds -- jab curfew` renders only names that contain one of the words. `--full` renders whole songs.
 */
import TAPE from '../src/assets/calls.json' with { type: 'json' };
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import type { Page } from 'playwright';
import { FEELINGS } from '../src/audio/feelings.ts';
import { CASTS, HITS, SOUNDS } from '../src/audio/sfx.ts';
import { LEVELS } from '../src/audio/song.ts';
import { TRACKS, type SongName } from '../src/audio/songs/index.ts';
import { script, type Caller } from '../src/content/story.ts';
import { FIRING, PLACES, type Place } from '../src/listen/firing.ts';
import { launch, serve } from './browser.ts';

const OUT = 'out/sounds';
const RATE = 44_100;
const decibels = (x: number): number => 20 * Math.log10(Math.max(x, 1e-9));

type Job =
  | { name: string; sound: string; how: number; feeling?: string }
  | { name: string; gun: string; part: 'shots' | 'reload'; place: Place; old: boolean }
  | { name: string; feeling: string }
  | { name: string; dive: number }
  | { name: string; pour: 'own' | 'grief' }
  | { name: string; engine: 'patrol' | 'gunship' | 'tank' }
  | { name: string; train: 'platform' | 'inside' }
  | { name: string; street: 'corner' | 'road' }
  | { name: string; wall: 'cradle' | 'elevator' }
  | { name: string; site: 'yard' | 'top' }
  | { name: string; rope: 'mast' | 'station' }
  | { name: string; garden: 'spout' | 'bamboo' }
  | { name: string; tune: 'corner' | 'between' }
  | { name: string; call: string; who: Caller; opens: boolean; much: number }
  | { name: string; song: SongName; level: number; from: number; bars: number };

function wav(channels: Float32Array[]): Buffer {
  const frames = channels[0].length;
  const buffer = Buffer.alloc(44 + frames * 4);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + frames * 4, 4);
  buffer.write('WAVEfmt ', 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(2, 22);
  buffer.writeUInt32LE(RATE, 24);
  buffer.writeUInt32LE(RATE * 4, 28);
  buffer.writeUInt16LE(4, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(frames * 4, 40);
  for (let i = 0; i < frames; i++) channels.forEach((c, k) => buffer.writeInt16LE(Math.round(Math.max(-1, Math.min(1, c[i])) * 32767), 44 + i * 4 + k * 2));
  return buffer;
}

/** Loads the audio code in the page, makes its randomness repeat, and hands back what was rendered. */
async function render(page: Page, job: Job): Promise<Float32Array[]> {
  const packed = await page.evaluate(async ({ job, rate }) => {
    const load = (path: string): Promise<unknown> => import(path);
    const sfx = (await load('/src/audio/sfx.ts')) as typeof import('../src/audio/sfx.ts');
    const { TRACKS } = (await load('/src/audio/songs/index.ts')) as typeof import('../src/audio/songs/index.ts');
    const { createMixer } = (await load('/src/audio/mixer.ts')) as typeof import('../src/audio/mixer.ts');
    const { createStems } = (await load('/src/audio/instruments.ts')) as typeof import('../src/audio/instruments.ts');
    const { Minds } = (await load('/src/audio/minds.ts')) as typeof import('../src/audio/minds.ts');
    const { Wings } = (await load('/src/audio/wings.ts')) as typeof import('../src/audio/wings.ts');
    const { Pouring } = (await load('/src/audio/vivid.ts')) as typeof import('../src/audio/vivid.ts');
    const { Engines } = (await load('/src/audio/engines.ts')) as typeof import('../src/audio/engines.ts');
    const { Rails } = (await load('/src/audio/rails.ts')) as typeof import('../src/audio/rails.ts');
    const { Roads } = (await load('/src/audio/streets.ts')) as typeof import('../src/audio/streets.ts');
    const { GardenSounds } = (await load('/src/audio/garden.ts')) as typeof import('../src/audio/garden.ts');
    const { spoutAt } = (await load('/src/content/city/index.ts')) as typeof import('../src/content/city/index.ts');
    const { HoistSounds } = (await load('/src/audio/hoists.ts')) as typeof import('../src/audio/hoists.ts');
    const { Tunes } = (await load('/src/audio/tune.ts')) as typeof import('../src/audio/tune.ts');
    const { Calls } = (await load('/src/audio/calls.ts')) as typeof import('../src/audio/calls.ts');
    const { polesNear } = (await load('/src/content/speakers.ts')) as typeof import('../src/content/speakers.ts');
    const { climbers, climbs } = (await load('/src/content/climbers.ts')) as typeof import('../src/content/climbers.ts');
    const { cranesNear, roundOf, sites } = (await load('/src/content/cranes.ts')) as typeof import('../src/content/cranes.ts');
    const { carsNear, speakersNear, walkAt } = (await load('/src/content/streets.ts')) as typeof import('../src/content/streets.ts');
    const { LEG, trainsNear } = (await load('/src/content/rail.ts')) as typeof import('../src/content/rail.ts');
    const { setRandom } = (await load('/src/audio/synth.ts')) as typeof import('../src/audio/synth.ts');
    const { loadSamples } = (await load('/src/audio/samples.ts')) as typeof import('../src/audio/samples.ts');
    const { FIRING, PLACES } = (await load('/src/listen/firing.ts')) as typeof import('../src/listen/firing.ts');
    const { OLD_GUNS } = (await load('/src/listen/old-guns.ts')) as typeof import('../src/listen/old-guns.ts');
    await loadSamples('/sounds/');
    let s = 42;
    setRandom(() => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
    let seconds = 3;
    let play: (m: ReturnType<typeof createMixer>) => void;
    /** What moves while it sounds: called every 50 milliseconds. */
    let during: ((time: number, dt: number) => void) | null = null;
    if ('sound' in job) {
      const all = { ...sfx.SOUNDS, ...sfx.CASTS, ...sfx.HITS } as Record<string, import('../src/audio/sfx.ts').Sound>;
      play = (m) => all[job.sound](m, 0.02, { how: job.how, who: job.sound === 'hush' ? 0 : 1, feeling: job.feeling });
    } else if ('gun' in job) {
      seconds = 7;
      // The limiter holds back whatever comes in its first moments, so the first shot waits for it.
      const start = 0.5;
      const all = { ...sfx.SOUNDS, ...(job.old ? OLD_GUNS : {}) } as Record<string, import('../src/audio/sfx.ts').Sound>;
      play = (m) => {
        for (const b of FIRING[job.gun][job.part]) all[b.what](m, start + b.at, { gun: job.gun, how: b.how, lean: b.lean, around: PLACES[job.place].around });
      };
    } else if ('feeling' in job) {
      seconds = 8;
      // Five meters off to the right, while you Listen.
      play = (m) => {
        const minds = new Minds(m);
        while (minds.prepare());
        minds.update([{ id: 1, x: 5, y: 0, z: 0, feeling: job.feeling, strength: 1 }], { x: 0, y: 0, z: 0, yaw: 0 }, true, 1);
      };
    } else if ('dive' in job) {
      // Four meters off to the right.
      play = (m) => new Wings(m).update([{ id: 1, x: 4, y: 0, z: 0, dive: job.dive }], { x: 0, y: 0, z: 0, yaw: 0 }, 1);
    } else if ('pour' in job) {
      play = (m) => new Pouring(m).update(1, job.pour === 'own' ? null : job.pour, 1);
    } else if ('engine' in job) {
      // Twelve meters off to the right, with its siren if it has one.
      seconds = 5;
      play = (m) => new Engines(m).update([{ id: 1, kind: job.engine, x: 12, y: 2, z: 0, hard: 0.4, siren: job.engine === 'patrol' }], { x: 0, y: 0, z: 0, yaw: 0 }, 1);
    } else if ('street' in job) {
      // At a corner from amber to green again, or in the middle of the road while cars come.
      const from = job.street === 'corner' ? 28 : 120, ears = job.street === 'corner' ? { x: 139, y: 1.6, z: 139, yaw: 0.7 } : { x: 132.3, y: 1.6, z: 190, yaw: Math.PI };
      seconds = job.street === 'corner' ? 44 : 14;
      play = (m) => {
        const roads = new Roads(m);
        during = (time, dt) => roads.update(carsNear(from + time, ears.x, 0, ears.z), { time: from + time, ...walkAt(from + time), speakers: speakersNear(ears.x, ears.z) }, ears, dt);
      };
    } else if ('wall' in job) {
      // Three meters in front of one, over one of its trips and a while of its stop.
      const c = climbers().find(({ kind }) => (kind === 'cradle') === (job.wall === 'cradle'))!, speed = (t: number): number => (climbs(c, t + 0.05) - climbs(c, t - 0.05)) / 0.1;
      let from = 60;
      while (Math.abs(speed(from)) > 0.01 || Math.abs(speed(from + 1)) < 0.02) from += 0.5;
      seconds = job.wall === 'cradle' ? 24 : 30;
      play = (m) => {
        const walls = new HoistSounds(m);
        during = (time, dt) => walls.update([{ id: 1, x: 2, y: 1, z: -2.5, speed: speed(from + time), cradle: job.wall === 'cradle' }], { x: 0, y: 1.6, z: 0, yaw: 0 }, dt);
      };
    } else if ('site' in job) {
      // In the yard of a building site as the load comes down, or on the top floor beside whoever welds.
      const s = sites()[0], c = s.crane, end = job.site === 'yard' ? c.from : c.to, ears = { x: c.x + Math.cos(end.angle) * (end.far - 4), y: end.y + 1.6, z: c.z + Math.sin(end.angle) * (end.far - 4), yaw: 0 }, round = roundOf(c);
      const from = round * 2 - (c.seed % 97) - (job.site === 'yard' ? 10 : round / 2 + 10);
      seconds = 18;
      play = (m) => {
        const sounds = new HoistSounds(m);
        during = (time, dt) => sounds.update(cranesNear(from + time, ears.x, ears.y, ears.z), ears, dt);
      };
    } else if ('rope' in job) {
      // In a cabin of the ropeway as it goes over the first mast, or on the platform while they come and go.
      const { cabAt, ROUND, CABINS, MASTS, WEST } = (await load('/src/content/ropeway.ts')) as typeof import('../src/content/ropeway.ts');
      let from = 0;
      while (cabAt(0, from).back || cabAt(0, from).s < MASTS[0].s - 50) from += 0.5;
      seconds = job.rope === 'mast' ? 14 : ROUND / CABINS + 6;
      play = (m) => {
        const sounds = new HoistSounds(m);
        during = (time, dt) => { const c = cabAt(0, from + time), ears = job.rope === 'mast' ? { x: c.x, y: c.y + 1.6, z: c.z, yaw: 0 } : { x: WEST.x, y: WEST.floor + 1.6, z: WEST.z + 5, yaw: 0 }; sounds.update(cranesNear(from + time, ears.x, ears.y, ears.z), ears, dt); };
      };
    } else if ('garden' in job) {
      // Three meters from the cane as it fills and tips, or on the path through the bamboo.
      seconds = 24;
      play = (m) => {
        const sounds = new GardenSounds(m);
        during = (time, dt) => sounds.update([job.garden === 'spout' ? { id: 1, x: 2, y: 0.4, z: -2.5, kind: 'spout', ...spoutAt(1, time + 2) } : { id: 1, x: 0, y: 6.5, z: 0, kind: 'bamboo' }], { x: 0, y: 1.6, z: 0, yaw: 0 }, dt);
      };
    } else if ('tune' in job) {
      const ears = job.tune === 'corner' ? { x: -2, y: 1.6, z: 18, yaw: 0 } : { x: 70, y: 1.6, z: 9, yaw: 0 }, poles = polesNear(ears.x, ears.z);
      seconds = 19;
      play = (m) => {
        const tunes = new Tunes(m);
        during = (time, dt) => tunes.update({ at: time < 17 ? time : -1, poles }, ears, dt);
      };
    } else if ('call' in job) {
      // At the corner of the crossing, where there are speakers on the poles.
      const ears = { x: -2, y: 1.6, z: 18, yaw: 0 }, TAPE = (await (await fetch('/src/assets/calls.json')).json()) as Record<string, [number, number, number]>, [at, bytes] = TAPE[job.call];
      const tape = await (await fetch('/calls/calls.mp3')).arrayBuffer(), line = await new OfflineAudioContext(1, 1, rate).decodeAudioData(tape.slice(at, at + bytes));
      seconds = line.duration + 4;
      play = (m) => new Calls(m).begin({ id: job.call, who: job.who, opens: job.opens }, line, job.much, { poles: polesNear(ears.x, ears.z), ears }, 0.02);
    } else if ('train' in job) {
      // From the platform: one comes in, stands and leaves. From inside: on through a corner.
      const from = job.train === 'platform' ? LEG * 2 - 8 : 17, ears = { x: 0, y: 10.1, z: -132.5, yaw: 0 };
      seconds = job.train === 'platform' ? 36 : 24;
      play = (m) => {
        const rails = new Rails(m);
        during = (time, dt) => rails.update(trainsNear(from + time, ears.x, ears.z, job.train === 'inside' ? { train: 0 } : null), ears, dt);
      };
    } else {
      const track = TRACKS[job.song];
      const sd = 15 / track.song.bpm;
      seconds = job.bars * 16 * sd;
      play = (m) => {
        const stems = createStems(m.ctx, m.music, m.hall, sd);
        for (let i = 0; i < job.bars * 16; i++) track.step(stems, 0.02 + i * sd, (job.from + Math.floor(i / 16)) % track.bars, i % 16, sd, job.level);
      };
    }
    const ctx = new OfflineAudioContext(2, Math.ceil(rate * seconds), rate);
    play(createMixer(ctx));
    if (during) {
      const tick = during as (time: number, dt: number) => void;
      tick(0, 1);
      for (let at = 0.05; at < seconds; at += 0.05) void ctx.suspend(at).then(() => { tick(ctx.currentTime, 0.051); return ctx.resume(); });
    }
    const buffer = await ctx.startRendering();
    const both = [buffer.getChannelData(0), buffer.getChannelData(1)];
    let end = both[0].length;
    while (end > 1 && Math.abs(both[0][end - 1]) < 1e-3 && Math.abs(both[1][end - 1]) < 1e-3) end--;
    // Base64, because a list of a million numbers takes far longer to hand over.
    return both.map((c) => {
      const bytes = new Uint8Array(c.slice(0, end).buffer);
      let text = '';
      for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      return btoa(text);
    });
  }, { job, rate: RATE });
  return packed.map((p) => new Float32Array(new Uint8Array(Buffer.from(p, 'base64')).buffer));
}

let failed = false;

/** Writes the file and its picture, and reports how loud it is. */
function save(name: string, channels: Float32Array[]): { loud: number; bright: number } {
  let peak = 0;
  let sum = 0;
  let edges = 0;
  const sides = [0, 0];
  channels.forEach((c, k) => {
    for (let i = 0; i < c.length; i++) {
      peak = Math.max(peak, Math.abs(c[i]));
      sum += c[i] ** 2;
      sides[k] += c[i] ** 2;
      if (i > 0) edges += (c[i] - c[i - 1]) ** 2;
    }
  });
  const loud = decibels(Math.sqrt(sum / channels[0].length / 2));
  /** Energy of the slope, which counts high sounds for more. */
  const bright = decibels(Math.sqrt(edges / channels[0].length / 2));
  const file = `${OUT}/${name}.wav`;
  writeFileSync(file, wav(channels));
  spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', file, '-lavfi', 'showspectrumpic=s=800x400:stop=10000:scale=log', `${OUT}/${name}.png`]);
  // Loudness as ears have it. A short sound gets silence around it, since the measure needs 0.4 s.
  const report = spawnSync('ffmpeg', ['-nostats', '-i', file, '-af', 'apad=pad_dur=0.4,ebur128', '-f', 'null', '-']).stderr?.toString() ?? '';
  const heard = [...report.matchAll(/ M: *(-?[\d.]+)/g)].reduce((most, [, v]) => Math.max(most, Number(v)), -99);
  const trouble = !(peak <= 1) ? 'CLIPPED OR BROKEN' : peak < 0.03 ? 'TOO QUIET' : '';
  failed ||= trouble !== '';
  const lean = decibels(Math.sqrt(sides[1] / Math.max(sides[0], 1e-12)));
  console.log(`${name.padEnd(26)} ${(channels[0].length / RATE).toFixed(2).padStart(6)} s  peak ${decibels(peak).toFixed(1).padStart(5)}  loudest ${heard.toFixed(1).padStart(5)}  average ${loud.toFixed(1)}  bright ${bright.toFixed(1)}  right ${lean.toFixed(1)}  ${trouble}`);
  return { loud, bright };
}

const words = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const full = process.argv.includes('--full');
const jobs: Job[] = [
  ...Object.keys(SOUNDS).filter((n) => n !== 'cast' && n !== 'jab').map((sound) => ({ name: sound, sound, how: sound === 'slam' ? 16 : sound === 'wanted' ? 5 : 1 })),
  ...Object.keys(CASTS).map((sound) => ({ name: `cast-${sound}`, sound, how: 1 })),
  ...Object.keys(HITS).map((sound) => ({ name: `jab-${sound}`, sound, how: 0.5 })),
  ...FEELINGS.map((feeling) => ({ name: `take-${feeling}`, sound: 'take', how: 1, feeling })),
  ...Object.keys(FIRING).flatMap((gun): Job[] => [
    ...(Object.keys(PLACES) as Place[]).map((place): Job => ({ name: `gun-${gun}-${place}`, gun, part: 'shots', place, old: false })),
    { name: `gun-${gun}-reload`, gun, part: 'reload', place: 'street', old: false },
  ]),
  { name: 'gun-pistol-old', gun: 'pistol', part: 'shots' as const, place: 'street' as const, old: true },
  ...FEELINGS.map((feeling) => ({ name: `mind-${feeling}`, feeling })),
  ...[0, 1].map((dive) => ({ name: dive ? 'wings-dive' : 'wings-cruise', dive })),
  ...(['own', 'grief'] as const).map((pour) => ({ name: `pour-${pour}`, pour })),
  ...(['patrol', 'gunship', 'tank'] as const).map((engine) => ({ name: `engine-${engine}`, engine })),
  ...(['spout', 'bamboo'] as const).map((garden) => ({ name: `garden-${garden}`, garden })),
  ...(['cradle', 'elevator'] as const).map((wall) => ({ name: `wall-${wall}`, wall })),
  ...(['yard', 'top'] as const).map((site) => ({ name: `site-${site}`, site })),
  ...(['mast', 'station'] as const).map((rope) => ({ name: `rope-${rope}`, rope })),
  ...(['corner', 'between'] as const).map((tune) => ({ name: `tune-${tune}`, tune })),
  ...(['corner', 'road'] as const).map((street) => ({ name: `street-${street}`, street })),
  ...(['platform', 'inside'] as const).map((train) => ({ name: `train-${train}`, train })),
  // Every caller's first line, as the game plays it and dry. All of them: -- call- --full
  ...script().filter((l, i, all) => full || all.findIndex((o) => o.who === l.who) === i).filter((l) => l.id in TAPE).flatMap((l): Job[] => (full ? [1] : [1, 0]).map((much) => ({ name: `call-${l.who}-${l.id}${much ? '' : '-dry'}`, call: l.id, who: l.who, opens: l.id.endsWith('.1'), much }))),
  ...Object.entries(TRACKS).flatMap(([song, track]) => LEVELS.map((label, level) => ({
    name: `${song}-${level}-${label.toLowerCase()}`, song: song as SongName, level, ...(full ? { from: 0, bars: track.bars } : { from: 12, bars: 4 }),
  }))),
].filter((j) => words.length === 0 || words.some((w) => j.name.includes(w)));

mkdirSync(OUT, { recursive: true });
const [server, browser] = await Promise.all([serve(), launch()]);
/** Placing a sound around the head now and then never finishes in Chromium while anything else renders, so these wait and go one by one. */
const placed = (job: Job): boolean => 'dive' in job || 'engine' in job || 'train' in job || 'street' in job || (!('sound' in job) && 'feeling' in job);
const levels = new Map<string, { loud: number; bright: number }[]>();
const work = async (queue: Job[]): Promise<void> => {
  const page = await browser.newPage();
  // Any page of the server will do, and this one draws nothing.
  await page.goto(`${server.url}CLAUDE.md`);
  for (let job = queue.shift(); job; job = queue.shift()) {
    const measured = save(job.name, await render(page, job));
    if ('song' in job) {
      if (!levels.has(job.song)) levels.set(job.song, []);
      levels.get(job.song)![job.level] = measured;
    }
  }
};
const others = jobs.filter((j) => !placed(j));
await Promise.all(Array.from({ length: 4 }, () => work(others)));
await work(jobs.filter(placed));
for (const [song, all] of levels) {
  for (let k = 1; k < all.length; k++) {
    if (!all[k] || !all[k - 1]) continue;
    const more = all[k].loud - all[k - 1].loud + (all[k].bright - all[k - 1].bright);
    if (more < 1) {
      failed = true;
      console.error(`${song}: ${LEVELS[k]} is hardly fuller than ${LEVELS[k - 1]} (${more.toFixed(1)} dB)`);
    }
  }
}
await Promise.all([browser.close(), server.close()]);
process.exit(failed ? 1 : 0);
