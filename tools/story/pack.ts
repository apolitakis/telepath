/**
 * Puts the recorded lines into the game: `node tools/story/pack.ts <folder with open.1.1.wav and so on>`.
 *
 * Silence goes from both ends, every voice gets the same loudness, and all of them become one file of MP3s, each whole, with a list of where they
 * are. Lines without a recording are named, and play as words only. Recordings that no line asks for are named too.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { script } from '../../src/content/story.ts';

const [from] = process.argv.slice(2);
if (!from) throw new Error('Name the folder with the recordings');
/** Quiet ends, then one loudness. A whisper sits lower than a loudspeaker, but both are as close as a voice on the phone. */
const TRIM = 'silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.02';
const LOUD = 'loudnorm=I=-19:TP=-2:LRA=7';
const run = (args: string[]): Buffer => {
  const { status, stdout, stderr } = spawnSync('ffmpeg', ['-loglevel', 'error', ...args], { maxBuffer: 1 << 26 });
  if (status !== 0) throw new Error(stderr.toString());
  return stdout;
};

const lines = script(), parts: Buffer[] = [], list: Record<string, [number, number, number]> = {}, missing: string[] = [];
let at = 0;
for (const { id } of lines) {
  const file = ['wav', 'flac'].map((kind) => `${from}/${id}.${kind}`).find(existsSync);
  if (!file) {
    missing.push(id);
    continue;
  }
  const raw = run(['-i', file, '-af', `${TRIM},areverse,${TRIM},areverse,${LOUD}`, '-ac', '1', '-ar', '24000', '-f', 's16le', '-']);
  const mp3 = spawnSync('ffmpeg', ['-loglevel', 'error', '-f', 's16le', '-ar', '24000', '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '40k', '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', '-'], { input: raw }).stdout;
  list[id] = [at, mp3.length, Math.round((raw.length / 2 / 24_000) * 100) / 100];
  parts.push(mp3);
  at += mp3.length;
}
writeFileSync('public/calls/calls.mp3', Buffer.concat(parts));
writeFileSync('src/assets/calls.json', `${JSON.stringify(list).replaceAll('],', '],\n')}\n`);
const extra = readdirSync(from).map((f) => f.replace(/\.(?:wav|flac)$/, '')).filter((f) => !lines.some((l) => l.id === f));
console.log(`${parts.length} lines, ${Math.round(Object.values(list).reduce((s, [, , t]) => s + t, 0))} s, ${(at / 1e6).toFixed(2)} MB`);
if (missing.length > 0) console.log(`Without a voice: ${missing.join(' ')}`);
if (extra.length > 0) console.log(`Not in the script: ${extra.join(' ')}`);
