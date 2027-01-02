import { CALLS, lineId, type Call, type Caller, type Facts } from '../content/story.ts';
import { OUTER } from '../content/mile/lots.ts';
import { chime } from '../sim/chime.ts';
import { keepsakesNear } from '../sim/keepsakes.ts';
import { PLAYER } from '../sim/mind.ts';
import { DT } from '../sim/player.ts';
import type { Happening, World } from '../sim/world.ts';

/**
 * Who calls you, and when. It watches the game and never changes it: what there is to say is in src/content/story.ts,
 * what a voice sounds like in src/audio/calls.ts, and the face in the corner in src/ui/caller.ts.
 *
 * A call comes when its moment does, waits for its turn and goes away when it is too late for it. What was cut short
 * goes on with the line it was at. A call counts as heard with its last line, so whoever leaves in the middle gets it again.
 */

/** One line on the air. */
export interface Speech { id: string; call: string; who: Caller; say: string; /** The first line of a call, or the first by somebody else. */ opens: boolean; urgent: boolean }

interface Waiting { call: Call; take: number; line: number; until: number }

/** Seconds of quiet between two calls, before the first word of one, and between its lines. */
const REST = 2.5, REST_URGENT = 0.4;
const RING = 0.75, RING_URGENT = 0.3;
const GAP = 0.32;
/** With so few seconds left, a line may finish before somebody cuts in. */
const NEARLY = 1.2;
/** How long a call waits if it doesn't say. */
const KEEP = 4;
/** And one that was cut short, at least, so that it outlives what cut in. */
const CUT = 9;
/** People this near could have seen it. */
const AROUND = 45;
/** The call that everything begins with. */
const FIRST = 'hello';
const POWERS = new Set(['leap', 'soar', 'slam', 'kickoff', 'grip', 'burst', 'bloom', 'return', 'snatch', 'jab', 'crack']);

/** The Vault: where you stand to touch your drawer, and its hall, from the middle of the tower. docs/LANDMARKS.md */
const [VX, VZ] = OUTER.find((l) => l.id === 'vault')!.at;
export const DRAWER = { x: VX, y: 124, z: VZ - 7 };
const atDrawer = { x: VX, y: 122.25, z: VZ - 5 };
const inHall = (x: number, y: number, z: number): boolean => Math.abs(x - VX) < 12 && z - VZ > 8 && z - VZ < 19 && y < 8;

/** Seconds that a line takes where there is no recording to ask. */
const reading = (say: string): number => 1.2 + say.length / 15;

export class Story {
  private readonly kept: { readonly ids: readonly string[]; add(id: string): void };
  private readonly lasts: (id: string, who: Caller, opens: boolean) => number | null;
  /** When each call was last over, on the clock below. */
  private readonly over = new Map<string, number>();
  private readonly lastTake = new Map<string, number>();
  private waiting: Waiting[] = [];
  private on: Waiting | null = null;
  /** Seconds left: of the ring before the line, then of the line. */
  private ring = 0;
  private left = 0;
  private spoken = false;
  private held = false;
  /** Seconds heard so far, and when things last were different. */
  private clock = 0;
  private quietSince = 0;
  private safeSince = 0;
  private clean = 0;
  private highest = 0;
  private fled = 0;
  /** When you last came back from being knocked out. */
  private cameBack = -Infinity;
  /** Somebody begins to speak, and after the last line nobody does. */
  onLine: (speech: Speech) => void = () => {};
  onQuiet: () => void = () => {};
  /** Somebody only tries something out, and the story stays where it was. */
  lent = false;
  /** A call that was heard to its end. */
  onOver: (call: string) => void = () => {};

  constructor(kept: { readonly ids: readonly string[]; add(id: string): void }, lasts: (id: string, who: Caller, opens: boolean) => number | null = () => null) {
    this.kept = kept;
    this.lasts = lasts;
  }

  get speaking(): boolean {
    return this.on !== null && this.spoken;
  }

  /** Whether a call was heard to its end, now or on another day. */
  knows(id: string): boolean {
    return this.heard(id);
  }

  private heard(id: string): boolean {
    return this.kept.ids.includes(id);
  }

  /** What they know of you. Call it once for every tick. */
  facts(w: World, calm: boolean): Facts {
    const { growth: g, player: p, alarm } = w;
    const grows = g.strength === 'found';
    if (!calm || alarm.level > 0) this.safeSince = this.clock;
    this.highest = Math.max(this.highest, alarm.level);
    if (alarm.level === 0 && this.highest > 0) [this.fled, this.highest] = [this.highest, 0];
    if (w.happened.some((e) => POWERS.has(e.what) && (e.who === PLAYER || e.what === 'jab' || e.what === 'crack'))) {
      const around = w.people.filter((o) => !o.down && !o.gone && !o.kind.flies && Math.hypot(o.x - p.x, o.z - p.z) < AROUND);
      if (around.some((o) => (o.mind.sees.get(PLAYER) ?? 0) >= 0.6)) this.clean = 0;
      else if (around.length > 0) this.clean++;
    }
    const near = grows && g.found.size === 0 && w.place.keepsakes ? Math.min(Infinity, ...keepsakesNear(w, 40).map((k) => Math.hypot(k.x - p.x, k.y - p.y, k.z - p.z))) : Infinity;
    const course = Math.min(Infinity, ...(w.place.trials ?? []).map(({ start }) => Math.hypot(start.x - p.x, start.y - p.y, start.z - p.z)));
    return {
      time: this.clock, safe: this.clock - this.safeSince, quiet: this.on ? 0 : this.clock - this.quietSince,
      now: (what: Happening['what']) => w.happened.find((e) => e.what === what),
      level: alarm.level, fled: this.fled, found: g.found.size, grows, near, flies: g.moves.has('fly'), learned: grows ? g.moves.size : 0, clean: this.clean,
      health: p.health, high: p.y, tune: chime(w), course,
      drawer: Math.hypot(atDrawer.x - p.x, atDrawer.y - p.y, atDrawer.z - p.z), hall: inHall(p.x, p.y, p.z), returned: this.clock - this.cameBack < 12,
    };
  }

  /** After every tick: whether anybody has a reason to call. While the game itself brings the calls, only time passes. `alone` is while somebody stands before you who won't have it. */
  tick(w: World, calm: boolean, alone = false): void {
    this.clock += DT;
    const facts = this.facts(w, calm);
    if (!alone) this.consider(facts);
  }

  consider(f: Facts): void {
    for (const call of CALLS) {
      const { id, again } = call;
      if (this.on?.call === call || this.waiting.some((o) => o.call === call)) continue;
      // Mako is gone after act one, and takes all of these along.
      if (this.heard('beaten') && call.takes[0].some(([who]) => who === 'mako')) continue;
      if (again === undefined ? this.heard(id) : this.clock - (this.over.get(id) ?? -Infinity) < again) continue;
      // Until somebody has called who knows you, nobody else has your number.
      if (id !== FIRST && !this.heard(FIRST)) continue;
      if (call.after?.some((o) => !this.heard(o)) || !call.when(f)) continue;
      this.queue(call);
    }
  }

  /** Somebody asks for this one, whatever was heard before. */
  ask(id: string): void {
    const call = CALLS.find((c) => c.id === id);
    if (!call) return;
    this.end();
    this.waiting = [];
    this.begin({ call, take: this.pick(call), line: 0, until: Infinity });
  }

  /** The game has reached a moment that only it knows. What was heard already stays quiet. */
  cue(id: string): void {
    const call = CALLS.find((c) => c.id === id);
    if (!call || (call.again === undefined && this.heard(id)) || this.on?.call === call || this.waiting.some((o) => o.call === call)) return;
    this.queue(call);
  }

  /** Nobody needs to hear the rest of it. It counts as heard if it has begun. */
  drop(id: string): void {
    this.waiting = this.waiting.filter((o) => o.call.id !== id);
    if (this.on?.call.id !== id) return;
    const { call } = this.on;
    this.end();
    this.finish(call);
  }

  private queue(call: Call): void {
    for (const o of CALLS.filter((o) => call.ends?.includes(o.id))) {
      if (this.on?.call === o) this.end();
      this.waiting = this.waiting.filter((w) => w.call !== o);
      this.finish(o);
    }
    this.waiting.push({ call, take: this.pick(call), line: 0, until: this.clock + (call.keep ?? KEEP) });
  }

  /** Any take but the last one. */
  private pick({ id, takes }: Call): number {
    const last = this.lastTake.get(id) ?? -1;
    const next = takes.length === 1 ? 0 : (last + 1 + Math.floor(Math.random() * (last < 0 ? takes.length : takes.length - 1))) % takes.length;
    this.lastTake.set(id, next);
    return next;
  }

  /** With every frame, in your own time, since a voice doesn't slow down with the world. While `may` is false the line waits, and begins again after. */
  update(dt: number, may: boolean): void {
    if (!may) {
      if (this.on && !this.held) {
        this.held = true;
        this.spoken = false;
        this.onQuiet();
      }
      return;
    }
    if (this.held) {
      this.held = false;
      this.ring = RING_URGENT;
    }
    for (const o of this.waiting.filter((o) => o.until < this.clock)) {
      // What was said in part has been heard.
      if (o.line > 0) this.finish(o.call);
      this.waiting.splice(this.waiting.indexOf(o), 1);
    }
    if (!this.on) return this.next();
    if (this.ring > 0) {
      this.ring -= dt;
      if (this.ring <= 0) this.speak();
      return;
    }
    this.left -= dt;
    if (this.left <= 0) return this.advance();
    // Almost done is done. Otherwise the whole line comes again later.
    if (this.left > NEARLY && this.cutIn()) this.putOff();
  }

  private next(): void {
    const rank = (o: Waiting): number => CALLS.indexOf(o.call) - (o.call.urgent ? CALLS.length : 0);
    const best = this.waiting.toSorted((a, b) => rank(a) - rank(b))[0];
    if (!best || this.clock - this.quietSince < (best.call.quick ? 0 : best.call.urgent ? REST_URGENT : REST)) return;
    this.waiting.splice(this.waiting.indexOf(best), 1);
    this.begin(best);
  }

  private begin(o: Waiting): void {
    this.on = o;
    this.ring = o.call.quick ? 0.01 : o.call.urgent ? RING_URGENT : RING;
    this.spoken = false;
  }

  private speak(): void {
    const { call, take, line } = this.on!;
    const [who, say] = call.takes[take][line];
    const id = lineId(call.id, take, line);
    const opens = !this.spoken || line === 0 || call.takes[take][line - 1][0] !== who;
    this.left = (this.lasts(id, who, opens) ?? reading(say)) + GAP;
    this.spoken = true;
    this.onLine({ id, call: call.id, who, say, opens, urgent: call.urgent ?? false });
  }

  /** The line is over. Another one, or something more urgent, or quiet. */
  private advance(): void {
    const o = this.on!;
    o.line++;
    if (o.line >= o.call.takes[o.take].length) {
      this.end();
      this.finish(o.call);
      return this.onOver(o.call.id);
    }
    if (this.cutIn()) this.putOff();
    else this.speak();
  }

  /** Whether somebody waits who can't. */
  private cutIn(): boolean {
    const now = this.on!.call;
    return this.waiting.some(({ call }) => call.urgent && (!now.urgent || CALLS.indexOf(call) < CALLS.indexOf(now)));
  }

  private putOff(): void {
    const o = this.on!;
    this.end();
    this.waiting.push({ ...o, until: this.clock + Math.max(o.call.keep ?? KEEP, CUT) });
  }

  private finish(call: Call): void {
    this.over.set(call.id, this.clock);
    if (!this.heard(call.id) && !this.lent) this.kept.add(call.id);
  }

  private end(): void {
    if (this.on && this.spoken) this.onQuiet();
    this.on = null;
    this.spoken = false;
    this.quietSince = this.clock;
  }

  /** Another world: nobody is after you there, and whoever told you so has nothing to say. `out` is whether you were knocked out in the last one. */
  reset(out = false): void {
    if (out) this.cameBack = this.clock;
    this.waiting = this.waiting.filter((o) => !o.call.urgent);
    const now = this.on?.call;
    if (now?.urgent) {
      // Cut off by the black screen, which is how it was meant.
      this.end();
      this.finish(now);
    }
    this.clean = this.highest = 0;
  }
}
