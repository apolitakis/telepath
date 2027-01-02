import { DUEL, MAKO, WORLDS } from '../content/duel.ts';
import { challenge, fighting, letGoOf, meetRival, openTo, type Move, type Rival } from '../sim/rival.ts';
import { DT } from '../sim/player.ts';
import type { World } from '../sim/world.ts';
import type { Story } from './story.ts';

/**
 * The end of act one, as a course of events: Mako has called, a light stands over the roof, Iris is too late, Mako says
 * everything, and the two of you go through three worlds. The fight itself is src/sim/rival.ts, its words are in
 * src/content/story.ts, and docs/STORY.md says what it is about.
 */

/** How near you have to be for Mako to be there, and for Iris to get through. */
const NEAR = 105, WARNS = 48;
/** How often a move is announced, after the first time in each world. */
const OFTEN = 0.4;

export class Duel {
  /** The world the two of you left off in. */
  private world = 0;
  private readonly told = new Set<string>();
  /** Seconds until Mako comes at you without another word, or until something else is said. */
  private soon = 0;
  private next: (() => void) | null = null;
  /** It's over, and nobody comes back to this roof while you are still on it. */
  private done = false;
  private readonly story: Story;

  constructor(story: Story) {
    this.story = story;
  }

  /** Mako and you, and nobody else has anything to say. */
  on(w: World): boolean {
    const s = w.rival?.state;
    // And for a moment after it, in which it is quiet.
    if (this.done && this.next) return true;
    return s !== undefined && s !== 'gone' && (s !== 'waits' || here(w));
  }

  /** It's just over and you are still up there, where nobody rings you about other things. */
  get rests(): boolean {
    return this.done;
  }

  /** Where to go, once Mako has called and until it is over. */
  get place(): { x: number; y: number; z: number } | null {
    return this.story.knows('meet') && !this.said('beaten') ? DUEL : null;
  }

  /** What time it is in the world you are in, or null for the clock's. */
  hour(w: World): number | null {
    const s = w.rival?.state;
    return s && s !== 'waits' && s !== 'gone' ? WORLDS[w.rival!.world] : null;
  }

  /** What the frame in the corner shows while it lasts. */
  foe(w: World): { health: number; focus: number; spent: boolean } | null {
    const r = w.rival;
    if (!r || !(fighting(w) || r.state === 'beaten')) return null;
    const p = w.people[r.who - 1];
    return { health: p.health / (p.kind.health * (1 + 0.15 * r.world)), focus: r.focus, spent: openTo(r) };
  }

  /** At once, from any place: the roof, and Mako on it. The first time Mako talks before. */
  start(w: World, world: number): void {
    this.world = world;
    this.reset();
    this.story.lent = true;
    this.stand(w);
    meetRival(w, DUEL, MAKO, world);
    // The first one comes by itself, since nobody has been told anything.
    if (world > 0) {
      this.told.add('reveal');
      this.again(w, 1);
    }
  }

  /** Back to the story as it is. */
  reset(): void {
    this.told.clear();
    this.next = null;
    this.done = this.story.lent = false;
  }

  /** You were knocked out in the middle of it, and this is the world after. */
  resume(w: World): void {
    this.stand(w);
    meetRival(w, DUEL, MAKO, this.world);
    this.again(w, 1.6);
  }

  /** Whether it has been said, now or on another day. A fight that is only tried out begins at the beginning. */
  private said(id: string): boolean {
    return this.told.has(id) || (!this.story.lent && this.story.knows(id));
  }

  private stand(w: World): void {
    const { x, y, z, yaw } = DUEL.comes;
    w.space.move(x, z);
    Object.assign(w.player, { x, y: y + 0.02, z, yaw, vx: 0, vy: 0, vz: 0, grounded: true });
  }

  private again(w: World, seconds: number): void {
    this.story.cue('duel-again');
    this.wait(seconds, () => challenge(w));
  }

  private wait(seconds: number, next: () => void): void {
    [this.soon, this.next] = [seconds, next];
  }

  /** After each tick. `talks` is whether calls are on at all, and without them it goes by the clock. */
  tick(w: World, talks: boolean): void {
    const { story } = this, r = w.rival;
    if (this.next && (this.soon -= DT) <= 0) {
      const { next } = this;
      this.next = null;
      next();
    }
    if (off(w) > NEAR + 20) this.done = false;
    if (!r || r.state === 'gone') {
      if (this.place && !this.done && !w.player.gone && off(w) < NEAR) meetRival(w, DUEL, MAKO, this.world);
    } else if (r.state === 'waits') this.meets(w, r, talks);
    for (const e of w.happened) {
      if (e.what === 'rival') {
        // Hit before the last word, or after it.
        for (const id of ['warning', 'reveal']) {
          story.drop(id);
          this.told.add(id);
        }
        this.world = r!.world;
      } else if (e.what === 'winds') this.calls(r!, e.of as Move);
      else if (e.what === 'slip' && r!.state === 'fights') {
        this.world = r!.world;
        story.cue(`duel-${r!.world + 1}`);
      } else if (e.what === 'slip' && r!.state === 'beaten') {
        story.cue('beaten');
        if (!talks) this.wait(3, () => letGoOf(w));
      } else if (e.what === 'spentout') story.cue('duel-spent');
      else if (e.what === 'caught' && e.how === 1) story.cue('duel-fell');
      else if (e.what === 'clash') story.cue('duel-clash');
      else if (e.what === 'slip') {
        this.world = 0;
        this.done = true;
        this.wait(4, () => story.cue('after'));
      }
    }
  }

  private meets(w: World, r: Rival, talks: boolean): void {
    const { story } = this;
    if (off(w) > NEAR + 20) {
      Object.assign(w.people[r.who - 1], { gone: true, down: true });
      w.rival = null;
      return;
    }
    if (this.said('reveal')) {
      if (here(w) && !this.next) this.again(w, 1.6);
    } else if (!talks) {
      if (here(w) && !this.next) this.wait(2.5, () => challenge(w));
    } else if (!this.said('warning')) {
      if (off(w) < WARNS && w.player.y > DUEL.y - 30) story.cue('warning');
    } else if (here(w)) story.cue('reveal');
  }

  /** Somebody has said everything. */
  over(w: World, call: string): void {
    this.told.add(call);
    if (call === 'after' && this.story.lent) {
      this.reset();
      this.done = true;
    }
    if (call === 'reveal') challenge(w);
    else if (call === 'beaten') letGoOf(w);
  }

  /**
   * In the first world Mako says what is coming, out of habit: that is how you were always spoken to. In the second Mako
   * is silent, and in the third it's a lie.
   */
  private calls(r: Rival, move: Move): void {
    if (r.world === 1 || r.state !== 'fights') return;
    const key = `${r.world} ${move}`;
    if (this.told.has(key) && Math.random() > OFTEN) return;
    this.told.add(key);
    this.story.cue(`duel-${r.world === 0 ? move : LIES[move]}`);
  }
}
/** What Mako says instead. Each would send you the wrong way. */
const LIES: Record<Move, Move> = { strike: 'slam', slam: 'pour', pour: 'burst', burst: 'strike' };

const off = (w: World): number => Math.hypot(w.player.x - DUEL.x, w.player.z - DUEL.z);
/** On the roof itself. */
const here = (w: World): boolean => off(w) < 34 && Math.abs(w.player.y - DUEL.y) < 5;
