import { ACROSS, BRINK, DOOR, PROMPTS, SQUAD, WAKE, type PromptId } from '../content/opening.ts';
import { AT, BLAST, FLOOR, ROOMS } from '../content/flat.ts';
import type { PowerId } from '../sim/growth.ts';
import { ASKS, BUTTON, type InputFrame } from '../sim/input.ts';
import { FIRST } from '../sim/known.ts';
import { believe, PLAYER } from '../sim/mind.ts';
import type { Person } from '../sim/people.ts';
import { DT } from '../sim/player.ts';
import { tell, type World } from '../sim/world.ts';

/**
 * Who decides what happens in the opening, and when. It works on the same world as everything else and only nudges it: it holds
 * the door shut, tells the police where to stand, and waits for you. Nothing in here draws or makes a sound.
 *
 *   dark    black, and then a blurred floor. Your first press gets you up
 *   look    the room is yours, until they have the door open. Whoever walks to the hole makes them hurry
 *   breach  two come in with their guns down. The first Burst is where you find out what you are
 *   fight   more come up, and they shoot. Nothing in here can knock you out
 *   edge    the only way left is out
 *   out     in the air, or on the way down
 *   landed  the name of the game, and then somebody calls
 */
export type Beat = 'dark' | 'look' | 'breach' | 'fight' | 'edge' | 'out' | 'landed' | 'over';

export type OpeningEvent = 'up' | 'breach' | 'loose' | 'title' | 'over';

const s = (seconds: number): number => Math.round(seconds / DT);
/** How long you lie there before a press counts, and how long getting up takes. */
const DARK = s(4.4), RISE = s(1.7);
/** From getting up to the first knock, and to the door. Nobody is kept waiting who has seen enough. */
const KNOCKS = [s(4), s(5.6), s(14.5)], DOOR_AT = s(17), SOONEST = s(7);
/** When somebody who does nothing gets what they came for. */
const PATIENCE = s(11);
/** How much Bullet Time is enough to have understood it. */
const SLOWED = s(0.6);

export class Opening {
  beat: Beat = 'dark';
  /** Ticks in this beat, and since you got up. */
  t = 0;
  private up = -1;
  prompt: PromptId | null = null;
  /** The door, until it gives way, and whether what hung in the air has come down. */
  door = true;
  hangs = true;
  private first = 0;
  private sent = 2;
  private slowed = 0;
  private bursts = 0;
  onCue: (id: string) => void = () => {};
  onEvent: (what: OpeningEvent) => void = () => {};

  /** Right after the world was made, with the squad in it from `first` on. */
  begin(w: World, first: number): void {
    this.first = first;
    w.mercy = true;
    w.dark = new Set(FIRST);
    for (const p of this.squad(w).slice(2)) Object.assign(p, { gone: true, down: true });
    w.space.movers.push({ ...DOOR });
    // The guards down in the street haven't heard of you yet. They would shoot at whoever has just landed.
    for (const p of w.people.slice(0, first)) p.mind.sides.delete(PLAYER);
  }

  squad(w: World): Person[] {
    return w.people.slice(this.first, this.first + SQUAD.length);
  }

  /** How far you are on your feet, 0 lying and 1 standing. */
  get risen(): number {
    return this.up < 0 ? 0 : Math.min(1, this.up / RISE);
  }

  /** What your keys may do: nothing while you lie there. */
  steer(input: InputFrame): InputFrame {
    if (this.risen >= 1) return input;
    return { ...input, moveX: 0, moveY: 0, buttons: 0 };
  }

  private go(beat: Beat): void {
    this.beat = beat;
    this.t = 0;
  }

  /** Before the world's own tick, with what was really pressed. */
  before(pressed: InputFrame): void {
    if (this.up >= 0 || this.t < DARK) return;
    this.prompt = 'up';
    if (pressed.buttons & (BUTTON.jump | BUTTON.use | BUTTON.spike | ASKS.right) || Math.hypot(pressed.moveX, pressed.moveY) > 40) {
      this.up = 0;
      this.prompt = null;
      this.onEvent('up');
    }
  }

  /** After every tick of the world. */
  tick(w: World): void {
    if (this.beat === 'over') return;
    this.t++;
    if (this.up >= 0) this.up++;
    // What moves through the city is counted anew in every tick, and the door with it.
    if (this.door) w.space.movers.push({ ...DOOR });
    const me = w.player;
    const inside = me.y > FLOOR - 0.6 && me.x > AT[0] + ROOMS.x0 - 0.5 && me.z < AT[1] + ROOMS.z1 + 0.5;
    if (this.up >= 0 && !inside && this.beat !== 'out' && this.beat !== 'landed') {
      this.prompt = null;
      if (this.door) this.breach(w, false);
      // Nobody gets out of here without what they came for, however they left.
      w.dark.clear();
      this.go('out');
    }
    for (const e of w.happened) if (e.what === 'bloom' && this.up >= 0) this.burst();
    const edge = Math.hypot(me.x - BLAST[0], me.z - BLAST[2]) < 2.3;
    switch (this.beat) {
      case 'dark':
        if (this.risen >= 1) this.go('look');
        break;
      case 'look': {
        if (KNOCKS.includes(this.t)) {
          tell(w, 'knock', 1, (DOOR.x0 + DOOR.x1) / 2, FLOOR + 1.2, DOOR.z0);
        }
        if (this.t === KNOCKS[1] + s(0.9)) this.onCue('hale-door');
        if (this.t >= DOOR_AT || (this.t > SOONEST && (edge || this.bursts > 0))) this.breach(w, true);
        break;
      }
      case 'breach': {
        if (this.t === s(1.4)) this.onCue('hale-breach');
        if (this.t === s(2.2) && this.bursts === 0) this.ask(w, 'burst');
        const hurt = this.squad(w).some((p) => p.soak > 0.2 || p.down);
        if ((this.bursts > 0 && hurt) || this.t > PATIENCE) this.fight(w);
        break;
      }
      case 'fight':
        this.press(w);
        break;
      case 'edge':
        this.press(w);
        if (this.t >= s(0.5)) this.ask(w, edge ? 'leap' : this.prompt ?? 'leave');
        if (edge && this.t > s(0.5)) this.onCue('hale-edge');
        break;
      case 'out':
        if (me.grounded && me.y < FLOOR - 2 && this.t > 20) this.go('landed');
        // Back in through the hole, and everything is as it was.
        else if (inside && me.grounded) this.go('edge');
        break;
      case 'landed':
        this.letGo(w);
        if (this.t === s(0.9)) this.onEvent('title');
        if (this.t === s(3.4)) this.onCue('hale-gone');
        if (this.t === s(8)) {
          w.mercy = false;
          for (const p of this.squad(w)) if (!p.down) Object.assign(p, { gone: true, down: true });
          this.go('over');
          this.onEvent('over');
        }
        break;
    }
  }

  /** What you are asked for, and the Focus for it: nobody is taught a power that won't come. */
  private ask(w: World, what: PromptId): void {
    if (this.prompt !== what) w.player.lift = 1;
    if (what === 'leave') this.has(w, 'burst', 'slow', 'strike');
    else if (what !== 'up') this.has(w, what);
    this.prompt = what;
  }

  /** From now on you have these, and their keys light up. */
  private has(w: World, ...what: PowerId[]): void {
    for (const p of what) w.dark.delete(p);
  }

  private burst(): void {
    this.bursts++;
    if (this.prompt === 'burst') this.prompt = null;
    if (!this.hangs) return;
    this.hangs = false;
    this.onEvent('loose');
    if (this.beat === 'breach') this.onCue('hale-sparks');
  }

  /** The door flies in. `calm` when they still hope to talk. */
  private breach(w: World, calm: boolean): void {
    this.door = false;
    w.space.movers.splice(0, Infinity, ...w.space.movers.filter((b) => b.z0 !== DOOR.z0 || b.x0 !== DOOR.x0));
    tell(w, 'breach', 1, (DOOR.x0 + DOOR.x1) / 2, FLOOR + 1.1, DOOR.z1, -1, 30);
    this.onEvent('breach');
    // Whoever tries it before anybody asks has found out on their own.
    this.has(w, 'burst');
    if (!calm) return;
    this.squad(w).slice(0, 2).forEach((p, i) => this.send(p, i));
    this.go('breach');
  }

  private send(p: Person, i: number): void {
    const [x, y, z] = SQUAD[i].to;
    p.post = { x, y, z, yaw: Math.atan2(-(WAKE.x - x), -(WAKE.z - z)) };
  }

  private fight(w: World): void {
    if (this.prompt === 'burst') this.prompt = null;
    this.angry(w);
    this.go('fight');
  }

  /** They have seen it now. */
  private angry(w: World): void {
    for (const p of this.squad(w)) {
      if (p.gone || p.down) continue;
      p.mind.sides.set(PLAYER, 'foe');
      believe(p.mind, PLAYER, w.player.x, w.player.y, w.player.z, 0.9, w.tick);
    }
  }

  /** Once you are on the ground they hold their fire and go back out of the door. Otherwise they shoot from the hole at somebody who listens to the first call. */
  private letGo(w: World): void {
    this.squad(w).forEach((p, i) => {
      if (p.gone || p.down) return;
      const [x, y, z] = SQUAD[i].at;
      for (const list of [p.mind.sees, p.mind.where, p.mind.sides]) list.delete(PLAYER);
      if (this.t > 1) return;
      Object.assign(p.mind, { wants: { do: 'post' }, next: null, plans: [], remembers: [], tale: null });
      p.post = { x, y, z, yaw: 0 };
    });
  }

  /** Never more than two of them on their feet, and the next powers while they last. */
  private press(w: World): void {
    const squad = this.squad(w), up = squad.filter((p) => !p.gone && !p.down);
    if (this.t > s(2) && up.length < 2 && this.sent < squad.length && this.t % s(1.5) === 0) {
      const i = this.sent++, [x, y, z] = SQUAD[i].at;
      Object.assign(squad[i], { gone: false, down: false, x, y, z, since: w.tick });
      this.send(squad[i], i);
      this.angry(w);
    }
    if (this.beat !== 'fight') return;
    if (w.powers.slow > 0.5) this.slowed++;
    if (this.slowed < SLOWED) {
      if (this.t > s(2.6)) this.ask(w, 'slow');
    } else if (w.happened.some((e) => e.what === 'kick' || e.what === 'jab')) this.slowed = 9999;
    else if (this.slowed < 9999) {
      if (up.length > 0) this.ask(w, 'strike');
      else this.prompt = null;
    }
    const all = this.sent === squad.length && up.length === 0;
    if ((this.slowed >= 9999 && this.t > s(6)) || all || this.t > s(26)) {
      this.prompt = null;
      this.go('edge');
    }
  }

  /** Where the eyes should go. */
  mark(w: World): { x: number; y: number; z: number } | null {
    if (this.prompt === 'leave') return BRINK;
    if (this.prompt === 'leap') return ACROSS;
    if (this.prompt !== 'burst' && this.prompt !== 'strike') return null;
    const me = w.player;
    const near = this.squad(w).filter((p) => !p.down && !p.gone).toSorted((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0];
    return near ? { x: near.x, y: near.y + 1.9, z: near.z } : null;
  }

  get words(): { say: string; why?: string } | null {
    return this.prompt ? PROMPTS[this.prompt] : null;
  }
}
