import './listen.css';
import { FEELINGS } from '../audio/feelings.ts';
import { Minds, REACH, type Mind } from '../audio/minds.ts';
import { createMixer, type Mixer } from '../audio/mixer.ts';
import { Player } from '../audio/player.ts';
import { note } from '../audio/release.ts';
import { instead, loadSamples } from '../audio/samples.ts';
import { AIM, CASTS, HITS, SOUNDS, TASTE, type CastName, type HitName, type SoundName, type SoundOptions } from '../audio/sfx.ts';
import { barsOf, LEVELS, notesOf, PHRASE, type Layer } from '../audio/song.ts';
import { SONGS, TRACKS, type SongName } from '../audio/songs/index.ts';
import { seenFrom } from '../audio/space.ts';
import { Wings } from '../audio/wings.ts';
import { h } from '../ui/dom.ts';
import { FIRING, PLACES, type Beat, type Place } from './firing.ts';
import { asText, Notes, type Note } from './notes.ts';
import { OLD_GUNS } from './old-guns.ts';
import TRIES from './tries.json';

/** The page Alex judges the sound on. `npm run listen` builds it, and `docs/SOUND.md` says how the notes come back. */

declare const __BUILD__: string;

const MEANS = ['Nobody knows you are here', 'Somebody thinks they saw something', 'They are looking for you', 'It has come to blows', 'You are about to go down'];
const TUNES: Record<string, string> = { a: 'First', b: 'Second', c: 'Third', d: 'Bridge' };
const PAINT: Record<Layer['kind'], string> = { tune: '#ff3d8b', arp: '#ffb02e', chord: '#19c2ae', bass: '#9a86ff', drum: '#ff6a4d' };
const CAST_NAMES: Record<CastName, string> = { word: 'A spat word', string: 'A slack string', snap: 'A finger snap' };
const HIT_NAMES: Record<HitName, string> = { gasp: 'They gasp', knock: 'A knock on wood', tear: 'A thought tears' };
const LOUD = { Fainter: 0.5, Normal: 1, Clearer: 2 };
const HEARING = ['Silent', 'Walking by', 'Listening'];
/** Name on the page, the sound, and how it is played. Other people stand a few meters off, to the right. */
const BOARD: [string, SoundName, SoundOptions?][] = [
  ['Walking', 'step', { how: 0.55 }], ['Running', 'step', { how: 1 }], ['Jump', 'jump'], ['Land', 'land', { how: 5 }], ['Land hard', 'land', { how: 14 }],
  ['Dash', 'dash'], ['Climb', 'climb'], ['Take off', 'soar'], ['Out of lift', 'sink'], ['Door opens', 'door', { how: 1 }], ['Door shuts', 'door', { how: 0 }], ['Door is locked', 'locked'], ['Elevator opens', 'ding'], ['Elevator', 'lift'],
  ['Spike misses', 'miss'], ['A lie breaks', 'doubt', { who: 2 }], ['They walk', 'tread', { who: 1 }], ['They talk', 'say', { who: 1 }], ['Another talks', 'say', { who: 3 }],
  ['They call out', 'call', { who: 1 }], ['They spot you', 'notice', { who: 1 }], ['Aim, then shot', 'aim', { who: 1 }], ['Bullet in a wall', 'impact', { how: 0.4, who: 1 }],
  ['Shove', 'shove', { who: 1 }], ['They fall', 'fall', { who: 1 }], ['You are hit', 'hurt'], ['You go down', 'out'],
];
/** The powers, in the order a player meets them, then the people who answer. `wings` is a drone flying by. */
const KITS: [string, [string, SoundName | 'wings', SoundOptions?][]][] = [
  ['Take and throw', [
    ...FEELINGS.map((feeling): [string, SoundName, SoundOptions] => [`Take ${feeling}`, 'take', { feeling }]),
    ['Throw anger', 'throw', { feeling: 'anger' }], ['Fear soaks in', 'soak', { who: 1, feeling: 'fear' }],
  ]],
  ['Wire', [['Tie two minds', 'tie', { who: 1 }], ['Tie yourself', 'knot'], ['A wire breaks', 'cut', { who: 1 }], ['A wound comes through', 'share', { who: 1 }]]],
  ['Edit', [['Hold a belief', 'draft'], ['Plant a lie', 'lie', { who: 1 }], ['Two minds trade', 'trade', { who: 1 }]]],
  ['Ride', [['Enter a head', 'enter'], ['Return to yours', 'leave'], ['Move their hands', 'twitch', { who: 1 }]]],
  ['Memory', [['Make them forget', 'forget'], ['Your echo starts', 'echo'], ['Your echo ends', 'faded']]],
  ['Choir', [['Everybody breathes in', 'breath'], ['One chord, every mouth', 'shout'], ['A stolen memory cries', 'cry', { who: 1 }]]],
  ['Listener', [['They hear your cast', 'ring', { who: 1 }], ['A crowd hums over it', 'cover', { who: 1 }], ['A hand on your forehead', 'hush']]],
  ['Street', [['A car hits somebody', 'bump', { who: 1 }], ['Pigeons take off', 'flock', { how: 1 }]]],
  ['Drone', [['Flies past and dives', 'wings'], ['Rams you', 'ram', { who: 1 }]]],
  ['Any kit', [['A cast finds nobody', 'fizzle', { how: 0 }], ['A cast falls short', 'fizzle', { how: 1 }], ['A mind refuses', 'refuse', { who: 1 }], ['A helmet comes off', 'helmet', { who: 1 }]]],
  ['Things', [['Pick up a kit', 'pick'], ['Turn the post', 'post'], ['Grab the prize', 'prize'], ['Drop it', 'drop'], ['Get out with it', 'win']]],
];
/** How a gun sounded before the recordings, beside the same gun now. */
const BEFORE: Record<string, [string, Beat[]][]> = { pistol: [['Old shots', FIRING.pistol.shots], ['Old reload', FIRING.pistol.reload]] };
const guard = (name: string, meters: number, slow = 0): [string, SoundName, SoundOptions] => [name, 'shot', { who: 1, slow, from: { x: meters * 0.5, y: 0, z: -meters * 0.87 } }];
const BULLETS: [string, [string, SoundName, SoundOptions?][]][] = [
  ['A guard fires', [guard('5 meters away', 5), guard('20 meters', 20), guard('60 meters', 60), guard('In slow time', 8, 1)]],
  ['It hits', [['A wall', 'hole', { who: 1 }], ['Armor that holds', 'ping', { who: 1 }], ['A plate breaks', 'plate', { who: 1 }], ['A body', 'flesh', { who: 1 }], ['A dart', 'prick', { who: 1 }]]],
  ['In your hands', [['Draw', 'draw'], ['Put away', 'stow'], ['Empty', 'dry'], ['Throw it', 'toss'], ['It lands', 'clatter', { who: 1 }], ['Shelves rush in', 'racks'], ['Take one', 'choose', { gun: 'carbine' }]]],
];
const SCOPES = ['This moment', 'The whole song', 'The guns', 'The minds', 'Spike', 'Powers and people', 'Anything else'] as const;
const DRAFT = 'telepath.sound-draft';

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

let song = Object.keys(SONGS)[0] as SongName;
let level = 0;
let playing = false;
/** Where the song starts when Play is pressed. */
let cue = 0;
let scope = 0;
let hearing = 0;
/** The instruments that play alone, by their place in the song. Empty means everybody plays. */
const alone = new Set<number>();
let lastKit = '';
let lastGun = '';
let place: Place = 'street';
/** The moment a note is about is taken at its first letter. */
interface Moment { song: SongName; bar: number; level: number; alone?: string[] }
let pinned: Moment | null = null;

// --- Sound ---

interface Ready { ctx: AudioContext; mixer: Mixer; player: Player; minds: Minds; wings: Wings }
let ready: Ready | null = null;

/** Sound may only start from a click or key. */
function wake(): Ready {
  if (!ready) {
    // On an iPhone, play even when the switch on its side is set to silent.
    const session = (navigator as { audioSession?: { type: string } }).audioSession;
    if (session) session.type = 'playback';
    const ctx = new AudioContext({ latencyHint: 'interactive' });
    const mixer = createMixer(ctx);
    ready = { ctx, mixer, player: new Player(mixer, true), minds: new Minds(mixer), wings: new Wings(mixer) };
    ready.minds.taste = loudness;
    everyMoment(tick);
  }
  void ready.ctx.resume();
  return ready;
}

/** A worker's clock keeps running at full speed when the page is in the background. */
function everyMoment(call: () => void): void {
  try {
    const worker = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 25)'])));
    worker.addEventListener('message', call);
    worker.addEventListener('error', () => setInterval(call, 25));
  } catch {
    setInterval(call, 25);
  }
}

const EARS = { x: 0, y: 0, z: 0, yaw: 0 };
/** Meters from you: x to the right, z behind. */
const crowd: Mind[] = FEELINGS.map((feeling, id) => {
  const a = -2.2 + id * 1.1;
  return { id, feeling, strength: 1, x: Math.sin(a) * (5 + id * 0.7), y: 0, z: -Math.cos(a) * (4 + (id % 2) * 2) };
});
let loudness = LOUD.Normal;
/** When the drone took off. */
let flight = -Infinity;

function tick(): void {
  if (!ready) return;
  ready.player.update();
  if (hearing > 0) ready.minds.prepare();
  ready.minds.update(hearing > 0 ? crowd : [], EARS, hearing === 2, 0.025);
  // It comes from the left, sees you on the right, and turns.
  const s = ready.ctx.currentTime - flight;
  const dive = Math.max(0, Math.min(1, (s - 2.6) / 0.5));
  const x = s < 2.6 ? -11 + s * 7 : 7.2 * (1 - (s - 2.6) / 1.4);
  ready.wings.update(s < 3.9 ? [{ id: 1, x, y: 2.5 - dive * 2, z: -4 + dive * 3, dive }] : [], EARS, 0.025);
}

function sound(name: SoundName, options: SoundOptions = {}, late = 0): void {
  const { ctx, mixer } = wake();
  const from = options.who ? seenFrom(EARS, 3, 0, -3) : undefined;
  note(() => SOUNDS[name](mixer, ctx.currentTime + 0.01 + late, { from, ...options }));
}
/** Big guns as they were, and deeper than in the game. They go once Alex has chosen. */
let tries: Promise<AudioBuffer> | null = null;
/** A few seconds with a gun. The recordings may still be on their way, so the first click waits for them. */
async function shoot(gun: string, beats: Beat[], all: Partial<typeof SOUNDS> = {}, version?: string): Promise<void> {
  const { ctx, mixer } = wake();
  await loadSamples();
  if (version) {
    const buffer = await (tries ??= fetch(new URL('sounds/tries.flac', document.baseURI)).then(async (f) => new OfflineAudioContext(2, 1, 48_000).decodeAudioData(await f.arrayBuffer())));
    instead({ whose: gun, buffer, takes: (TRIES as unknown as Record<string, Record<string, [number, number, number][]>>)[gun][version] });
  }
  const start = ctx.currentTime + 0.03;
  for (const b of beats) note(() => (all[b.what as SoundName] ?? SOUNDS[b.what as SoundName])(mixer, start + b.at, { gun, how: b.how, lean: b.lean, around: PLACES[place].around }));
  instead(null);
}
/** The hit comes as long after the cast as it takes to cross a room. */
function spike(hit: SoundName): void {
  sound('cast');
  sound(hit, { who: 1, how: hit === 'crack' ? 1 : 0.5, from: { x: 0, y: 0, z: -5 } }, 0.09);
}

function play(): void {
  const { player } = wake();
  player.play(TRACKS[song], level, 0.05);
  player.jump(cue);
  player.solo(alone);
  playing = true;
  show();
}
function pause(): void {
  cue = Math.floor(here());
  ready?.player.stop(0.08);
  playing = false;
  show();
}
/** Another song takes over at the same level, from the start of the same part. */
function choose(next: SongName, bar = Math.floor(here() / PHRASE) * PHRASE): void {
  const same = next === song;
  if (!same) alone.clear();
  cue = bar;
  song = next;
  if (playing && same) ready!.player.jump(bar);
  else if (playing) play();
  if (!same) buildScore();
  show();
}
function setLevel(next: number): void {
  // As in the game, a leap into trouble comes with a swell.
  if (playing && next - level >= 2) ready!.player.swell(next);
  else ready?.player.setLevel(next);
  level = next;
  drawn = '';
  show();
}
function setHearing(next: number): void {
  if (next === hearing) return;
  hearing = next;
  wake().mixer.surround(next === 2 ? 'listening' : 'open');
  if (next === 2) sound('listen');
  show();
}
const here = (): number => (playing ? ready!.player.heard()?.bar ?? cue : cue);

// --- The song as stripes of paint ---

const tall = (layer: Layer): number => (layer.kind === 'tune' ? 34 : 24);

/** Adds an instrument to those that play alone, or takes it out again. */
function solo(i: number): void {
  if (!alone.delete(i)) alone.add(i);
  ready?.player.solo(alone);
  drawn = '';
  // Where it rests, go on to the next part that has it.
  const { layers, form } = SONGS[song];
  const from = Math.floor(here() / PHRASE);
  const plays = (part: number): boolean => Array.from({ length: PHRASE }, (_, k) => notesOf(SONGS[song], layers[i], part * PHRASE + k)).some((n) => n.length > 0);
  const next = Array.from(form, (_, k) => (from + k) % form.length).find(plays) ?? from;
  if (alone.has(i) && alone.size === 1 && next !== from) choose(song, next * PHRASE);
  if (alone.has(i) && !playing) play();
  show();
}
function everybody(): void {
  alone.clear();
  ready?.player.solo(alone);
  drawn = '';
  show();
}
let drawn = '';

function buildScore(): void {
  const { layers, form } = SONGS[song];
  $('names').replaceChildren(...layers.map((l, i) => {
    const b = h('button', { type: 'button', title: l.name }, l.name);
    b.addEventListener('click', () => solo(i));
    return h('li', { style: `height:${tall(l)}px` }, b);
  }));
  $('parts').replaceChildren(...Array.from(form, (part, i) => {
    const b = h('button', { type: 'button' }, TUNES[part]);
    b.setAttribute('aria-label', `Go to part ${i + 1}, ${TUNES[part].toLowerCase()} tune`);
    b.addEventListener('click', () => choose(song, i * PHRASE));
    return b;
  }));
  drawn = '';
}

function drawScore(): void {
  const canvas = $<HTMLCanvasElement>('notes-drawn');
  const { layers } = SONGS[song];
  const width = canvas.clientWidth;
  const now = `${song} ${level} ${width}`;
  if (now === drawn || width === 0) return;
  drawn = now;
  const height = layers.reduce((sum, l) => sum + tall(l), 0);
  const scale = Math.max(1, Math.min(2, devicePixelRatio));
  [canvas.width, canvas.height] = [Math.round(width * scale), Math.round(height * scale)];
  canvas.style.height = `${height}px`;
  const g = canvas.getContext('2d')!;
  g.scale(scale, scale);
  const bars = barsOf(SONGS[song]);
  const x = (step: number): number => (step / (bars * 16)) * width;
  let top = 0;
  layers.forEach((layer, i) => {
    const on = alone.size > 0 ? alone.has(i) : layer.loud[level] > 0;
    $('names').children[i].classList.toggle('off', !on);
    $('names').children[i].firstElementChild!.setAttribute('aria-pressed', String(alone.has(i)));
    const rows = tall(layer);
    const notes = Array.from({ length: bars }, (_, bar) => notesOf(SONGS[song], layer, bar).map((n) => ({ ...n, at: bar * 16 + n.step }))).flat();
    if (on) {
      g.globalAlpha = 0.16;
      g.fillStyle = PAINT[layer.kind];
      g.fillRect(0, top, width, rows - 1);
    }
    g.globalAlpha = on ? 1 : 0.5;
    g.fillStyle = on ? PAINT[layer.kind] : '#5a5d66';
    const pitches = notes.flatMap((n) => n.midi);
    const [low, high] = [Math.min(...pitches), Math.max(...pitches)];
    for (const n of notes) {
      const long = Math.max(1.2, x(n.long) - 0.6);
      if (layer.kind === 'drum') {
        const deep = (rows - 5) * Math.min(1, n.v * 0.85);
        g.fillRect(x(n.at), top + (rows - 1 - deep) / 2, Math.max(1.2, x(0.7)), deep);
      } else if (layer.kind === 'chord') g.fillRect(x(n.at), top + 3, Math.min(long, x(30)), rows - 7);
      else for (const midi of n.midi) g.fillRect(x(n.at), top + 3 + (1 - (midi - low) / Math.max(1, high - low)) * (rows - 10), long, 3.2);
    }
    top += rows;
  });
  g.globalAlpha = 1;
  g.fillStyle = '#efece3';
  for (let part = 0; part < bars / PHRASE; part++) g.fillRect(x(part * PHRASE * 16), 0, 1, height);
}

// --- The plaza ---

const LIGHT = { fear: '#d9b3ff', anger: '#ff5a4d', calm: '#6ff0d8', grief: '#7fb0ff', longing: '#ffb3d1' };
/** Pixels to a meter. */
const spread = (width: number): number => Math.min(28, width / 21);
let held: Mind | null = null;

/** Each feeling as light that moves the way it sounds. */
function drawMind(g: CanvasRenderingContext2D, feeling: keyof typeof LIGHT, s: number): void {
  const color = LIGHT[feeling];
  g.fillStyle = g.strokeStyle = color;
  g.shadowColor = color;
  g.shadowBlur = 22;
  g.lineWidth = 4;
  g.beginPath();
  if (feeling === 'fear') {
    for (let i = 0; i < 18; i++) {
      const r = (i % 2 ? 9 : 20) + Math.sin(s * 41 + i * 2.3) * 3;
      g.lineTo(Math.cos((i / 18) * Math.PI * 2) * r, Math.sin((i / 18) * Math.PI * 2) * r);
    }
    g.fill();
  } else if (feeling === 'anger') {
    const r = 13 + 6 * (1 - ((s * 2) % 1)) ** 2;
    g.rotate(0.3);
    g.rect(-r, -r, r * 2, r * 2);
    g.fill();
  } else if (feeling === 'calm') {
    for (const late of [0, 0.5]) {
      const p = (s / 4 + late) % 1;
      g.globalAlpha = 1 - p;
      g.beginPath();
      g.arc(0, 0, 6 + p * 22, 0, Math.PI * 2);
      g.stroke();
    }
    g.globalAlpha = 1;
    g.beginPath();
    g.arc(0, 0, 6, 0, Math.PI * 2);
    g.fill();
  } else if (feeling === 'grief') {
    const p = (s / 4) % 1;
    g.translate(0, -7 + p * 14);
    g.moveTo(0, -20);
    g.bezierCurveTo(4, -6, 14, 0, 14, 9);
    g.arc(0, 9, 14, 0, Math.PI);
    g.bezierCurveTo(-14, 0, -4, -6, 0, -20);
    g.globalAlpha = Math.sin(p * Math.PI) * 0.6 + 0.4;
    g.fill();
  } else {
    // Threads that reach up and stop short.
    const p = Math.min(1, ((s / 4) % 1) * 1.5);
    for (const lean of [-9, 0, 9]) {
      g.moveTo(lean, 16);
      g.quadraticCurveTo(lean * 1.8, 0, lean * 0.4, 14 - 38 * p);
    }
    g.stroke();
  }
}

function drawPlaza(ms: number): void {
  const canvas = $<HTMLCanvasElement>('plaza');
  const [w, tallness] = [canvas.clientWidth, canvas.clientHeight];
  const scale = Math.max(1, Math.min(2, devicePixelRatio));
  if (canvas.width !== Math.round(w * scale) || canvas.height !== Math.round(tallness * scale)) [canvas.width, canvas.height] = [Math.round(w * scale), Math.round(tallness * scale)];
  const g = canvas.getContext('2d')!;
  g.setTransform(scale, 0, 0, scale, 0, 0);
  g.clearRect(0, 0, w, tallness);
  const m = spread(w);
  g.translate(w / 2, tallness / 2);
  // How far a mind carries without Listening.
  g.fillStyle = hearing === 2 ? '#30343d' : '#22252c';
  g.beginPath();
  g.arc(0, 0, hearing === 2 ? 2000 : REACH * m, 0, Math.PI * 2);
  g.fill();
  // You, from above, with your nose to the top.
  g.fillStyle = '#ffd21a';
  g.beginPath();
  g.ellipse(0, 4, 21, 9, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#efece3';
  g.beginPath();
  g.arc(0, 0, 11, 0, Math.PI * 2);
  g.moveTo(-5, -9);
  g.lineTo(0, -17);
  g.lineTo(5, -9);
  g.fill();
  g.font = "600 15px 'Schibsted Grotesk Variable', sans-serif";
  g.textAlign = 'center';
  g.fillText('You', 0, 34);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (const mind of crowd) {
    g.save();
    g.translate(mind.x * m, mind.z * m);
    g.save();
    g.globalAlpha = 1;
    drawMind(g, mind.feeling as keyof typeof LIGHT, still ? 1.2 : ms / 1000 + mind.id);
    g.restore();
    g.fillStyle = '#efece3';
    g.fillText(mind.feeling![0].toUpperCase() + mind.feeling!.slice(1), 0, 46);
    g.restore();
  }
}

function plazaPointer(): void {
  const canvas = $<HTMLCanvasElement>('plaza');
  const at = (e: PointerEvent): { x: number; z: number } => {
    const box = canvas.getBoundingClientRect();
    const m = spread(box.width);
    const [wide, deep] = [box.width / 2 / m - 1, box.height / 2 / m - 1];
    return { x: Math.max(-wide, Math.min(wide, (e.clientX - box.left - box.width / 2) / m)), z: Math.max(-deep, Math.min(deep, (e.clientY - box.top - box.height / 2) / m)) };
  };
  canvas.addEventListener('pointerdown', (e) => {
    const p = at(e);
    const near = crowd.toSorted((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
    if (Math.hypot(near.x - p.x, near.z - p.z) * spread(canvas.clientWidth) > 48) return;
    held = near;
    canvas.setPointerCapture(e.pointerId);
    if (hearing === 0) setHearing(1);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (held) Object.assign(held, at(e));
  });
  for (const end of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(end, () => (held = null));
}

// --- Notes ---

const notes = new Notes(() => showNotes());

const moment = (): Moment => pinned ?? { song, bar: Math.floor(here()), level, alone: [...alone].map((i) => SONGS[song].layers[i].name) };

function describe(): string {
  const m = moment();
  if (scope === 0) return `${SONGS[m.song].name}, bar ${m.bar + 1}, ${LEVELS[m.level]}${m.alone?.length ? `, only ${m.alone.join(' and ')}` : ''}`;
  if (scope === 1) return SONGS[m.song].name;
  if (scope === 2) return `The guns${lastGun && `, last heard: ${lastGun}`}, ${PLACES[place].name.toLowerCase()}`;
  const loud = Object.entries(LOUD).find(([, v]) => v === loudness)![0].toLowerCase();
  if (scope === 3) return `The minds, ${HEARING[hearing].toLowerCase()}, ${loud}`;
  if (scope === 4) return `Spike: ${CAST_NAMES[TASTE.cast].toLowerCase()}, then ${HIT_NAMES[TASTE.hit].toLowerCase()}`;
  return scope === 5 ? `Powers and people${lastKit && `, last heard: ${lastKit.toLowerCase()}`}` : 'Anything else';
}

function saveNote(): void {
  const text = $<HTMLTextAreaElement>('text');
  if (text.value.trim() === '') return;
  const m = moment();
  notes.add({
    about: describe(), text: text.value.trim(), build: __BUILD__,
    song: scope < 2 ? m.song : null, bar: scope === 0 ? m.bar : null, level: scope === 0 ? m.level : null,
  });
  text.value = '';
  pinned = null;
  keepDraft();
  say('');
  show();
}

function showNotes(): void {
  $('list').replaceChildren(...notes.all.map(noteLine));
  $<HTMLButtonElement>('send').disabled = notes.unsent.length === 0;
}

function noteLine(n: Note): HTMLElement {
  const target = n.song && n.song in SONGS ? (n.song as SongName) : null;
  const where = h('button', { type: 'button', disabled: !target }, n.about);
  where.addEventListener('click', () => {
    if (!target) return;
    if (n.level !== null) setLevel(n.level);
    choose(target, n.bar ?? 0);
    if (!playing) play();
  });
  const drop = h('button', { type: 'button' }, 'Remove');
  drop.setAttribute('aria-label', `Remove the note on ${n.about}`);
  drop.addEventListener('click', () => void notes.remove(n.id));
  return h('li', null, h('div.top', null, where, drop), h('p', null, n.text), n.answer ? h('p.answer', null, n.answer) : n.sent && h('p', null, 'Sent to Claude'));
}

const say = (words: string): void => void ($('status').textContent = words);

async function send(): Promise<void> {
  saveNote();
  const waiting = notes.unsent;
  if (waiting.length === 0) return;
  // Copied first, while the click still counts as one.
  const copied = navigator.clipboard?.writeText(asText(waiting)).then(() => true, () => false) ?? Promise.resolve(false);
  say('Sending');
  if ((await notes.send($('write'))) === 'sent') say('Sent. Answers appear under each note.');
  else if (await copied) say('Couldn’t send from here. Your notes are copied, so paste them in the chat.');
  else say('Couldn’t send from here. Tell Claude in the chat that your notes are ready.');
}

function keepDraft(): void {
  try {
    localStorage.setItem(DRAFT, JSON.stringify({ text: $<HTMLTextAreaElement>('text').value, scope, pinned }));
  } catch {
    // Without storage a reload loses the unfinished note, and nothing else.
  }
}

function findDraft(): void {
  try {
    const kept = JSON.parse(localStorage.getItem(DRAFT) ?? '{}') as { text?: string; scope?: number; pinned?: typeof pinned };
    if (!kept.text) return;
    $<HTMLTextAreaElement>('text').value = kept.text;
    scope = Math.min(SCOPES.length - 1, kept.scope ?? 0);
    if (kept.pinned && kept.pinned.song in SONGS) ({ pinned } = kept);
  } catch {
    // Nothing kept.
  }
}

// --- The page ---

/** A row of words of which one is chosen. */
function choice<T>(id: string, options: readonly (readonly [string, T])[], chosen: () => T, pick: (value: T) => void): () => void {
  const buttons = options.map(([name, value]) => {
    const b = h('button', { type: 'button' }, name);
    b.addEventListener('click', () => {
      pick(value);
      show();
    });
    return [b, value] as const;
  });
  $(id).append(...buttons.map(([b]) => b));
  return () => buttons.forEach(([b, value]) => b.setAttribute('aria-pressed', String(value === chosen())));
}

const names = Object.keys(SONGS) as SongName[];
const inGame = (name: string, is: boolean): string => (is ? `${name} (in the game)` : name);
const choices = [
  choice('songs', names.map((n) => [SONGS[n].name, n]), () => song, (n) => n !== song && choose(n)),
  choice('hearing', HEARING.map((n, i) => [n, i]), () => hearing, setHearing),
  choice('loudness', Object.entries(LOUD), () => loudness, (v) => {
    loudness = v;
    if (ready) ready.minds.taste = v;
  }),
  choice('casts', (Object.keys(CASTS) as CastName[]).map((n) => [inGame(CAST_NAMES[n], n === TASTE.cast), n]), () => TASTE.cast, (n) => {
    TASTE.cast = n;
    spike('jab');
  }),
  choice('hits', (Object.keys(HITS) as HitName[]).map((n) => [inGame(HIT_NAMES[n], n === TASTE.hit), n]), () => TASTE.hit, (n) => {
    TASTE.hit = n;
    spike('jab');
  }),
  choice('places', (Object.keys(PLACES) as Place[]).map((n) => [PLACES[n].name, n]), () => place, (n) => (place = n)),
  choice('scope', SCOPES.map((n, i) => [n, i]), () => scope, (i) => {
    scope = i;
    keepDraft();
  }),
];
LEVELS.forEach((name, i) => {
  const b = h('button', { type: 'button', title: MEANS[i] }, h('kbd', null, String(i + 1)), name);
  b.addEventListener('click', () => setLevel(i));
  $('levels').append(b);
});
for (const [name, what, options] of BOARD) {
  const b = h('button', { type: 'button' }, name);
  b.addEventListener('click', () => {
    sound(what, options);
    if (what === 'aim') sound('shot', options, AIM);
    // One step says nothing about walking.
    if (what === 'step' || what === 'tread') for (let k = 1; k < 6; k++) sound(what, options, k * (options?.how === 1 ? 0.27 : 0.42));
  });
  $('board').append(b);
}

$('play').addEventListener('click', () => (playing ? pause : play)());
$('everybody').addEventListener('click', everybody);
$('jab').addEventListener('click', () => spike('jab'));
$('break').addEventListener('click', () => spike('crack'));
$('send').addEventListener('click', () => void send());
$('paint').addEventListener('click', (e) => {
  if ((e.target as HTMLElement).tagName === 'BUTTON') return;
  const box = $('notes-drawn').getBoundingClientRect();
  const bars = barsOf(SONGS[song]);
  choose(song, Math.max(0, Math.min(bars - 1, Math.floor(((e.clientX - box.left) / box.width) * bars))));
  if (!playing) play();
});
$('write').addEventListener('submit', (e) => {
  e.preventDefault();
  saveNote();
});
const text = $<HTMLTextAreaElement>('text');
text.addEventListener('input', () => {
  if (text.value === '') pinned = null;
  else pinned ??= moment();
  keepDraft();
});
text.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') text.blur();
  if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
  e.preventDefault();
  saveNote();
});
addEventListener('keydown', (e) => {
  if (e.target === text || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
  const digit = Number(e.key);
  const key = e.key.toLowerCase();
  if (key === ' ') (playing ? pause : play)();
  else if (digit >= 1 && digit <= LEVELS.length) setLevel(digit - 1);
  else if (key === 'c') spike('jab');
  else if (key === 'v') spike('crack');
  else if (key === 'a') everybody();
  else if (key === 'n') text.focus();
  else return;
  e.preventDefault();
});
// A button pressed with the space bar would also start or stop the music.
addEventListener('keyup', (e) => e.key === ' ' && e.target !== text && e.preventDefault());

function show(): void {
  for (const mark of choices) mark();
  [...$('levels').children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === level)));
  $('about').textContent = `${SONGS[song].mood}.`;
  $('solo').textContent = alone.size > 0 ? 'Only what you picked plays.' : 'Click an instrument to hear it alone, and more to add them.';
  $('everybody').hidden = alone.size === 0;
  $('play').textContent = playing ? 'Pause' : 'Play';
}

for (const [kit, sounds] of KITS) {
  const row = h('div.choice', { role: 'group', 'aria-label': kit });
  for (const [name, what, options] of sounds) {
    const b = h('button', { type: 'button' }, name);
    b.addEventListener('click', () => {
      lastKit = name;
      if (what === 'wings') flight = wake().ctx.currentTime;
      else sound(what, options);
      // From both heads at once, as in the game.
      if (what === 'trade') sound(what, { who: 2, from: { x: -3, y: 0, z: -3 } });
      if (what === 'cover') for (const who of [2, 3, 4]) sound(what, { who, from: { x: 3 - who, y: 0, z: -3 } });
    });
    row.append(b);
  }
  $('kits').append(h('h3', null, kit), row);
}

void loadSamples();
/** One line of the guns: a name, and what there is to hear. */
function gunRow(name: string, sounds: [string, () => void][]): void {
  $('guns-all').append(h('h3', null, name), h('div.choice', { role: 'group', 'aria-label': name }, ...sounds.map(([label, run]) => {
    const b = h('button', { type: 'button' }, label);
    b.addEventListener('click', () => {
      lastGun = `${name}, ${label.toLowerCase()}`;
      run();
    });
    return b;
  })));
}
for (const [gun, { name, shots, reload }] of Object.entries(FIRING)) {
  gunRow(name, [
    ['Fire', () => void shoot(gun, shots)],
    [gun === 'taken' ? 'Take it from a guard' : gun === 'twins' ? 'Throw both, draw two' : 'Reload', () => void shoot(gun, reload)],
    ...(gun in TRIES ? [['Before', 'before'], ['Even deeper', 'deeper']] : []).map(([label, version]): [string, () => void] => [label, () => void shoot(gun, shots, {}, version)]),
    ...(BEFORE[gun] ?? []).map(([label, beats]): [string, () => void] => [label, () => void shoot(gun, beats, OLD_GUNS)]),
  ]);
}
for (const [name, sounds] of BULLETS) {
  const now = sounds.map(([label, what, options]): [string, () => void] => [label, () => void loadSamples().then(() => sound(what, { around: PLACES[place].around, ...options }))]);
  if (name === 'A guard fires') {
    now.push(['Old shot, 5 meters', () => {
      const { ctx, mixer } = wake();
      note(() => OLD_GUNS.shot(mixer, ctx.currentTime + 0.01, { from: { x: 2.5, y: 0, z: -4.35 } }));
    }]);
  }
  gunRow(name, now);
}
/** Bullets that stop an arm's length in front of you. */
const caught = (how: typeof SOUNDS.stopped, many: number): void => void loadSamples().then(() => {
  const { ctx, mixer } = wake();
  for (let k = 0; k < many; k++) note(() => how(mixer, ctx.currentTime + 0.02 + k * 0.13, { from: { x: 0.3 * k - 0.3, y: 0, z: -1.2 } }));
});
gunRow('You catch bullets', [['One', () => caught(SOUNDS.stopped, 1)], ['Four in a row', () => caught(SOUNDS.stopped, 4)], ['Before', () => caught(OLD_GUNS.stopped, 4)]]);

let words = '';
function frame(ms: number): void {
  drawScore();
  $('head').style.left = `${(here() / barsOf(SONGS[song])) * 100}%`;
  drawPlaza(ms);
  const about = describe();
  if (about !== words) $('moment').textContent = words = about;
  requestAnimationFrame(frame);
}

plazaPointer();
findDraft();
buildScore();
showNotes();
show();
requestAnimationFrame(frame);
