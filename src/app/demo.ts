import { scenesFor, type Aim, type Scene } from '../content/demo.ts';
import { SYSTEMS } from '../content/systems.ts';
import { headOf } from '../sim/people.ts';
import { BUTTON, STILL, type InputFrame } from '../sim/input.ts';
import { turnTo } from '../sim/walker.ts';
import { eyesOf, type World } from '../sim/world.ts';

/** Ticks a hand takes to find what it looks for, at most. */
const SEEK = 75;
/** How quickly the eyes turn: about half a second to anything. */
const PULL = 0.011;
const DRAG = 2 * Math.sqrt(PULL);

/** Plays the powers by itself, one scene after another, as an invisible player with calm hands. */
export class Demo {
  /** What it goes through. */
  scenes: readonly Scene[] = scenesFor(false);
  /** The scene that plays, or -1. */
  at = -1;
  /** What is said now. */
  say = '';
  why = '';
  /** The button it shows is down. */
  pressing = false;
  /** Any of this is new. */
  onChange: () => void = () => {};
  /** Ticks before the first move: longer where a system says what it is. */
  private before = 0;
  private move = -1;
  private part: 'seek' | 'press' | 'wait' = 'wait';
  private t = 0;
  private yaw = 0;
  private pitch = 0;
  private speed = [0, 0];
  /** Where the eyes were a tick ago, to draw between. */
  private was = [0, 0];

  get on(): boolean {
    return this.at >= 0;
  }
  get scene(): Scene {
    return this.scenes[this.at];
  }

  /** The people and the place are up to the game. */
  start(at: number): Scene {
    this.at = (at + this.scenes.length) % this.scenes.length;
    this.move = -1;
    const { system, moves } = this.scene;
    const opens = this.scenes.findIndex((s) => s.system === system) === this.at;
    const own = opens && SYSTEMS.find((s) => s.id === system);
    [this.say, this.why] = own ? [own.line, own.cost] : [moves[0].say ?? '', moves[0].why ?? ''];
    this.before = own ? 210 : 40;
    this.t = 0;
    this.part = 'wait';
    this.yaw = this.was[0] = this.scene.start.yaw;
    this.pitch = this.was[1] = -0.06;
    this.speed = [0, 0];
    this.pressing = false;
    this.onChange();
    return this.scene;
  }

  stop(): void {
    this.at = -1;
    this.onChange();
  }

  /** The first scene of the next system. */
  after(): number {
    const next = this.scenes.findIndex((s, i) => i > this.at && s.system !== this.scene.system);
    return Math.max(0, next);
  }

  eyes(part: number): { yaw: number; pitch: number } {
    return { yaw: this.was[0] + (this.yaw - this.was[0]) * part, pitch: this.was[1] + (this.pitch - this.was[1]) * part };
  }

  /** What the hands do this tick. Null when the scene is over. */
  next(w: World): InputFrame | null {
    const { moves } = this.scene;
    const m = moves[this.move];
    this.t++;
    // A moment to look around before the first one.
    if (!m) {
      if (this.t === 1) Object.assign(w.powers, this.scene.set);
      if (this.t > this.before) this.go(w);
      return this.frame(w, undefined, 0);
    }
    const also = m.also ? BUTTON[m.also] : 0;
    if (this.part === 'seek') {
      const off = this.frame(w, m.at, also, also ? m.walk : undefined);
      const near = m.at === undefined || this.far(w, m.at) < 0.02;
      if (this.t > 16 && near || this.t > SEEK) this.turn(m.press ? 'press' : 'wait');
      return off;
    }
    if (this.part === 'press') {
      const hold = m.hold ?? 3;
      const half = m.drag !== undefined && this.t > hold * 0.35;
      if (this.t > hold || m.enough?.(w)) this.turn('wait');
      else return this.frame(w, half ? m.drag : m.at, BUTTON[m.press!] | also, m.walk);
    }
    if (this.t >= (m.wait ?? 60) || m.until?.(w)) {
      if (this.move === moves.length - 1) return null;
      this.go(w);
    }
    // Straight on, with the hand still closed around something.
    const next = m.wait === 0 ? moves[this.move].also : undefined;
    return this.frame(w, m.after ?? m.at, next ? BUTTON[next] : 0, m.walk);
  }

  private go(w: World): void {
    const m = this.scene.moves[++this.move];
    m.first?.(w);
    if (m.say) {
      [this.say, this.why] = [m.say, m.why ?? ''];
    }
    this.turn('seek');
  }

  private turn(part: 'seek' | 'press' | 'wait'): void {
    this.part = part;
    this.t = 0;
    this.pressing = part === 'press';
    this.onChange();
  }

  private angles(w: World, to: Aim | ((w: World) => Aim)): [number, number] {
    const aim = typeof to === 'function' ? to(w) : to;
    const p = typeof aim === 'number' ? w.people[aim - 1] : null;
    const [x, y, z] = p ? [p.x, headOf(p) - 0.12, p.z] : (aim as readonly [number, number, number]);
    const [ex, ey, ez] = eyesOf(w);
    const yaw = turnTo(x - ex, z - ez);
    return [yaw - Math.PI * 2 * Math.round((yaw - this.yaw) / (Math.PI * 2)), Math.max(-1.4, Math.min(1.3, Math.atan2(y - ey, Math.hypot(x - ex, z - ez))))];
  }

  private far(w: World, to: Aim | ((w: World) => Aim)): number {
    const [yaw, pitch] = this.angles(w, to);
    return Math.hypot((yaw - this.yaw) * Math.cos(pitch), pitch - this.pitch);
  }

  private frame(w: World, to: Aim | ((w: World) => Aim) | undefined, buttons: number, walk: readonly [number, number] = [0, 0]): InputFrame {
    this.was = [this.yaw, this.pitch];
    const want = to === undefined ? this.was : this.angles(w, to);
    this.speed = this.speed.map((v, i) => v + (want[i] - this.was[i]) * PULL - v * DRAG);
    this.yaw += this.speed[0];
    this.pitch += this.speed[1];
    return { ...STILL, yaw: this.yaw, pitch: this.pitch, help: 0.07, buttons, moveX: Math.round(walk[0] * 127), moveY: Math.round(walk[1] * 127) };
  }
}
