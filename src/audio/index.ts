import { Calls, loadCalls, type Said } from './calls.ts';
import { HoistSounds, type Hoist } from './hoists.ts';
import { Tunes, type Tune } from './tune.ts';
import { Engines, type Engine } from './engines.ts';
import { Gate } from './gate.ts';
import { Heat } from './heat.ts';
import { Minds, type Mind } from './minds.ts';
import { createMixer, type Mixer } from './mixer.ts';
import { Player } from './player.ts';
import { nodesAlive, note } from './release.ts';
import { SOUNDS, type SoundName } from './sfx.ts';
import { SONGS, TRACKS, type SongName } from './songs/index.ts';
import { loadSamples } from './samples.ts';
import { seenFrom, type Ears, type Spot } from './space.ts';
import { around, type Feeler } from './walls.ts';
import { Relics, type Relic } from './finds.ts';
import { Gale } from './gale.ts';
import { Pulling } from './orb.ts';
import { Pouring } from './vivid.ts';
import type { Feeling } from '../sim/mind.ts';
import { Rails, type Train } from './rails.ts';
import { Roads, type Crossing, type Motor } from './streets.ts';
import { Wings, type Wing } from './wings.ts';

export type { Mind } from './minds.ts';
export type { Engine } from './engines.ts';
export type { Ears } from './space.ts';
export type { Train } from './rails.ts';
export type { Crossing, Motor } from './streets.ts';
export type { Wing } from './wings.ts';

/** A piece of music by its title, for the game to show. */
export interface Title { id: SongName; title: string; mood: string }
/** How often a track plays through before the next one begins. */
const ROUNDS = 2;

/** What happened, as `src/sim/world.ts` tells it. A `what` that has no sound in SOUNDS stays silent. */
export interface Heard {
  what: string;
  x: number;
  y: number;
  z: number;
  how: number;
  /** 0 is the player. */
  who?: number;
  /** For take, throw and soak: which feeling it is. */
  feeling?: string | null;
  /** Which kind of keepsake it was. */
  of?: string;
  /** Which gun it was. */
  gun?: string;
  /** Which of your hands did it. Only a gun in each is heard from its side. */
  hand?: 'left' | 'right';
}

/** Shots hear the place they are fired in. */
const LOUD = new Set(['fire', 'shot']);
/** Your own hands and head, whoever they reach for. */
const HANDS = new Set(['take', 'throw', 'knot', 'draft', 'enter', 'leave', 'pick', 'prize', 'win', 'forget', 'echo', 'faded', 'whom', 'wish', 'dream', 'send', 'join', 'order', 'breath', 'rob', 'palm', 'return', 'spent', 'bloom', 'conjure', 'orb', 'count', 'off', 'gate', 'finish', 'late', 'keepsake', 'unready', 'refund']);
/** What the player does like anybody else. In the middle when it is you, and from its place when it isn't. */
const OWN = new Set(['jump', 'land', 'dash', 'soar', 'sink', 'climb', 'step', 'back', 'cast', 'hurt', 'out', 'crash', 'strain', 'hush', 'fire', 'dry', 'draw', 'stow', 'load', 'loaded', 'rack', 'feed', 'racks', 'choose', 'toss', 'leap', 'wall', 'kickoff', 'plunge', 'slam', 'crater', 'crawl', 'resume']);

export interface Moment {
  /** Seconds since the last call. */
  dt: number;
  /** 0 nobody suspects anything, 1 somebody does, 2 they are looking for you, 3 a fight, 4 you are losing it. */
  tension: number;
  ears: Ears;
  minds: readonly Mind[];
  listening: boolean;
  /** How much runs out of your hand, 0 to 1, and the color of it. */
  pour?: number;
  /** How close a black hole is, from 0 to 1, and how full of things. */
  pull?: readonly [much: number, full: number];
  hue?: Feeling | null;
  /** How far time has slowed down, 0 to 1. */
  slow?: number;
  /** Behind somebody else's eyes. The world is a little muffled then. */
  inside?: boolean;
  /** The drones in the air. Leave them out while the game is paused. */
  wings?: readonly Wing[];
  /** What the police hover about in. */
  engines?: readonly Engine[];
  /** What goes by on rails. */
  trains?: readonly Train[];
  /** The cars on the road next to you, and the lights for people. */
  cars?: readonly Motor[];
  /** Cradles and elevators on the walls next to you. */
  hoists?: readonly Hoist[];
  /** What the speakers on the poles play, where there are any. */
  tune?: Tune | null;
  crossing?: Crossing | null;
  /** The keepsakes near you that nobody has found. */
  relics?: readonly Relic[];
  /** How hard the air rushes past you, 0 to 1. */
  wind?: number;
  /** How badly the line to you breaks up, 0 to 1. At 1 everything is silent. */
  broken?: number;
}

/** 0 to 10 each, and how strongly a voice sounds like a telephone, 0 to 2. */
export interface Loudness { volume: number; music: number; voices?: number; line?: number }

/** Everything the game sounds like. Every call is safe before `wake`, and then does nothing. */
export class Sound {
  /** 0 to 10 each. Read on every update, so a settings page can simply change them. */
  private readonly settings: Loudness;
  /** All the music, in the order it plays. */
  readonly tracks: readonly Title[] = (Object.keys(SONGS) as SongName[]).map((id) => ({ id, title: SONGS[id].name, mood: SONGS[id].mood }));
  private playing = 0;
  private mixer: Mixer | null = null;
  private player: Player | null = null;
  private minds: Minds | null = null;
  private wings: Wings | null = null;
  private engines: Engines | null = null;
  private rails: Rails | null = null;
  private roads: Roads | null = null;
  private hoists: HoistSounds | null = null;
  private tunes: Tunes | null = null;
  private calls: Calls | null = null;
  private gale: Gale | null = null;
  private pouring: Pouring | null = null;
  private pulling: Pulling | null = null;
  private relics: Relics | null = null;
  private readonly heat = new Heat();
  private readonly gate = new Gate();
  private ears: Ears = { x: 0, y: 0, z: 0, yaw: 0 };
  private listening = false;
  private inside = false;
  private slow = 0;
  /** Seconds until your heart beats again, which you only hear in slow time. */
  private heart = 0;
  private clock: { wall: number; sound: number } | null = null;
  private lost = 0;

  /** How far the walls are, for the echo of a shot. Until the game says so, every street is the same. */
  walls: Feeler | null = null;

  constructor(settings: Loudness) {
    this.settings = settings;
  }

  /** Reads the recordings ahead of the first click, so that the first shot has them. */
  load(): void {
    void loadSamples();
    void loadCalls();
  }

  /** Browsers only allow sound after a key or click, so call this from one. Calling it again does no harm. */
  wake(): void {
    this.load();
    if (!this.mixer) {
      const ctx = new AudioContext({ latencyHint: 'interactive' });
      this.mixer = createMixer(ctx);
      this.setVolumes(this.mixer);
      this.player = new Player(this.mixer);
      this.player.play(TRACKS[this.track.id], this.heat.level, 0);
      this.wings = new Wings(this.mixer);
      this.engines = new Engines(this.mixer);
      this.rails = new Rails(this.mixer);
      this.roads = new Roads(this.mixer);
      this.hoists = new HoistSounds(this.mixer);
      this.tunes = new Tunes(this.mixer);
      this.calls = new Calls(this.mixer);
      this.gale = new Gale(this.mixer);
      this.pouring = new Pouring(this.mixer);
      this.pulling = new Pulling(this.mixer);
      this.relics = new Relics(this.mixer);
      const minds = (this.minds = new Minds(this.mixer));
      // One loop at a time, so nothing stutters.
      const prepare = (): void => void (minds.prepare() && setTimeout(prepare, 60));
      setTimeout(prepare, 300);
      document.addEventListener('visibilitychange', () => void (document.hidden ? ctx.suspend() : ctx.resume()));
    }
    const { ctx } = this.mixer;
    if (ctx instanceof AudioContext && ctx.state === 'suspended') void ctx.resume();
  }

  /** What plays now. It also changes by itself, so compare its id now and then. */
  get track(): Title {
    return this.tracks[this.playing];
  }

  /** 1 for the next track, -1 for the one before. */
  skip(by: number): void {
    this.turnTo(this.playing + by, 0.5);
  }

  /** A track by its id. Any other word does nothing. */
  choose(id: string): void {
    const at = this.tracks.findIndex((t) => t.id === id);
    if (at >= 0 && at !== this.playing) this.turnTo(at, 0.5);
  }

  private turnTo(at: number, fade: number, from = 0): void {
    const { length } = this.tracks;
    this.playing = ((at % length) + length) % length;
    this.player?.play(TRACKS[this.track.id], this.heat.level, fade, from);
  }

  /** Call every frame, also while the game is paused, so the music never runs dry. */
  update({ dt, tension, ears, minds, listening, inside = false, slow = 0, wings = [], engines = [], trains = [], cars = [], hoists = [], tune = null, crossing = null, relics = [], wind = 0, pour = 0, pull = [0, 0], hue = null, broken = 0 }: Moment): void {
    this.ears = ears;
    this.slow = slow;
    if (!this.mixer || !this.player) return;
    this.measure(this.mixer.ctx);
    this.setVolumes(this.mixer);
    this.mixer.lose(broken);
    const before = this.heat.level;
    const level = this.heat.update(tension, this.mixer.ctx.currentTime);
    // From peace straight into trouble gets a swell that lands on the bar line.
    if (level - before >= 2) this.player.swell(level);
    else this.player.setLevel(level);
    this.player.update(ROUNDS);
    if (this.player.over !== null) this.turnTo(this.playing + 1, 3, this.player.over);
    if (listening !== this.listening || inside !== this.inside) {
      this.mixer.surround(listening ? 'listening' : inside ? 'inside' : 'open');
      if (listening !== this.listening) this.play(listening ? 'listen' : 'unlisten');
      [this.listening, this.inside] = [listening, inside];
    }
    this.heart = slow > 0.5 ? this.heart - dt : 0.35;
    if (this.heart < 0) {
      this.heart = 0.92;
      this.play('beat');
    }
    this.minds?.update(minds, ears, listening, dt);
    this.wings?.update(wings, ears, dt);
    this.engines?.update(engines, ears, dt);
    this.rails?.update(trains, ears, dt);
    this.roads?.update(cars, crossing, ears, dt);
    this.relics?.update(relics, ears);
    this.hoists?.update(hoists, ears, dt);
    this.tunes?.update(tune, ears, dt);
    this.gale?.update(wind, dt);
    this.pouring?.update(pour, hue, dt);
    this.pulling?.update(pull[0], pull[1], dt);
  }

  happen(events: readonly Heard[]): void {
    for (const e of events) {
      if (!(e.what in SOUNDS)) continue;
      const who = e.who ?? 0;
      const own = HANDS.has(e.what) || (who === 0 && OWN.has(e.what));
      const from = own ? undefined : seenFrom(this.ears, e.x, e.y, e.z);
      // In slow time you also hear the powder burn.
      if (e.what === 'shot' && this.slow > 0.4) this.play('drawl', { from, how: e.how, who, volume: 0.6 });
      const place = this.walls && LOUD.has(e.what) ? around(this.walls, e, this.ears) : undefined;
      this.play(e.what as SoundName, { from, how: e.how, who, feeling: e.feeling, of: e.of, gun: e.gun, lean: e.hand && e.gun === 'twins' ? (e.hand === 'left' ? -0.35 : 0.35) : undefined, slow: this.slow, around: place });
    }
  }

  /** One sound by name, in the middle unless it gets a place. */
  play(name: SoundName, options: Parameters<(typeof SOUNDS)[SoundName]>[2] = {}): void {
    const { mixer } = this;
    if (!mixer || mixer.ctx.state !== 'running') return;
    const now = mixer.ctx.currentTime;
    if (this.gate.ask(name, options.who ?? 0, now)) note(() => SOUNDS[name](mixer, now, options));
  }

  /** A line from whoever calls. `poles` are the speakers in the street, for those who use them. */
  say(said: Said, poles: readonly Spot[]): void {
    void this.calls?.say(said, (this.settings.line ?? 2) / 2, { poles, ears: this.ears });
  }

  /** They hang up. */
  hangUp(): void {
    this.calls?.hush();
  }

  /** How loud the caller is right now, 0 to 1. */
  get speaking(): number {
    return this.calls?.loud ?? 0;
  }

  /** How the sound keeps up: the nodes at work, and the seconds it has lost since it began. More than a tenth in a minute is a crackle. */
  health(): { nodes: number; lost: number } {
    return { nodes: nodesAlive(), lost: this.lost };
  }

  /** The sound's own clock stands still whenever it can't keep up. */
  private measure(ctx: BaseAudioContext): void {
    const at = { wall: performance.now() / 1000, sound: ctx.currentTime };
    const gone = this.clock ? at.wall - this.clock.wall : 0;
    if (this.clock && gone < 1) return;
    // A stretch with a hidden tab or a pause in it says nothing.
    if (this.clock && gone < 1.5 && ctx.state === 'running' && at.sound > this.clock.sound) this.lost += Math.max(0, gone - (at.sound - this.clock.sound) - 0.03);
    this.clock = at;
  }

  /** What the music is doing, for tools. */
  heard(): { bar: number; level: number } | null {
    return this.player?.heard() ?? null;
  }

  private setVolumes(mixer: Mixer): void {
    const { volume, music, voices = 8 } = this.settings;
    // Ears count in steps of loudness, so the middle of the slider is half as loud, not half the signal.
    mixer.setVolume((volume / 10) ** 1.7);
    // 7 of 10 is where the settings start, and what the mix was made for.
    mixer.setMusic((music / 7) ** 1.7);
    mixer.setSpeech((voices / 8) ** 1.7);
  }
}
