import type { Device } from '../ui/prompts.ts';
import { PAD, type PadButton } from '../ui/prompts.ts';

/** A stick rests somewhere near its middle, and few reach the full circle. Between these, tilt sets speed. */
const REST = 0.2;
const FULL = 0.8;
/** Triggers and worn buttons flutter, so letting go takes more than pressing. */
const PRESS = 0.5;
const LET_GO = 0.3;
/** How far a stick has to lean to move a choice, and how far back before it can again. */
const LEAN = 0.6;
const UPRIGHT = 0.4;
/** Holding a direction repeats after this long, then this often, in ms. */
const REPEAT_AFTER = 380;
const REPEAT_EVERY = 120;
/** Steam and some drivers show one controller twice. For this long, in ms, the same button on another one is an echo. */
const ECHO = 120;

export type Step = readonly [dx: number, dy: number];

/** The parts of the browser's Gamepad this uses, so tests can make one up. */
export interface PadLike {
  readonly index: number;
  readonly id: string;
  readonly mapping: string;
  readonly connected: boolean;
  readonly axes: readonly number[];
  readonly buttons: readonly { readonly pressed: boolean; readonly value: number }[];
  readonly vibrationActuator?: { playEffect?(type: 'dual-rumble', how: object): Promise<unknown> } | null;
}

/** Whose names are on the buttons. Most controllers for computers copy the Xbox one. */
export function maker(id: string): Exclude<Device, 'keys'> {
  if (/054c|dualsense|dualshock|playstation/i.test(id)) return 'playstation';
  if (/057e|nintendo|joy-?con|switch/i.test(id)) return 'switch';
  return 'xbox';
}

/** A stick without its wobble around the middle: direction kept, length 0 to 1. y is up. */
export function stick(x = 0, y = 0): { x: number; y: number } {
  const l = Math.hypot(x, y);
  if (l <= REST) return { x: 0, y: 0 };
  const k = Math.min(1, (l - REST) / (FULL - REST)) / l;
  return { x: x * k, y: -y * k };
}

/** Turns a held direction into single steps: one at once, then a steady run. */
export class Repeater {
  private way = '';
  private next = 0;
  /** Waits for the middle first, so a direction held since before a page opened doesn't count. */
  private stale = false;

  settle(): void {
    this.stale = true;
  }

  read(x: number, y: number, now: number): Step | null {
    const [ax, ay] = [Math.abs(x), Math.abs(y)];
    if (Math.max(ax, ay) < (this.way === '' && !this.stale ? LEAN : UPRIGHT)) {
      this.way = '';
      this.stale = false;
      return null;
    }
    if (this.stale) return null;
    const step: Step = ax > ay ? [Math.sign(x), 0] : [0, Math.sign(y)];
    const way = step.join();
    if (way === this.way) {
      if (now < this.next) return null;
      this.next = now + REPEAT_EVERY;
      return step;
    }
    this.way = way;
    this.next = now + REPEAT_AFTER;
    return step;
  }
}

/** Reads controllers. Browsers don't announce presses, so somebody has to ask every frame. */
export class Gamepads {
  /** Buttons that went down since the last look. */
  readonly pressed: PadButton[] = [];
  /** Both sticks, -1..1, y up. */
  move = { x: 0, y: 0 };
  aim = { x: 0, y: 0 };
  /** One step of a choice with the cross or left stick, and one with the right stick. */
  step: Step | null = null;
  look: Step | null = null;
  device: Exclude<Device, 'keys'> = 'xbox';
  /** Something on the controller was touched since the last look. */
  touched = false;
  /** The controller in use was there at the last look and is gone now. */
  lost = false;
  /** Whether there is one at all: in use, none, one whose buttons nobody can tell apart, or a page that isn't allowed to look. */
  state: 'ready' | 'none' | 'unknown' | 'blocked' = 'none';
  /** How hard it shakes, 0 to 1. */
  force = 1;

  private readonly list: () => readonly (PadLike | null)[];
  private readonly held = new Map<number, Set<PadButton>>();
  /** Buttons that were down when something else took over. They count again once they have been let go. */
  private readonly spent = new Set<PadButton>();
  private current = -1;
  private pad: PadLike | null = null;
  private readonly steps = new Repeater();
  private readonly looks = new Repeater();
  private readonly echo = { from: -1, until: 0, buttons: new Set<PadButton>() };
  private rumbleUntil = 0;
  private rumblePower = 0;

  constructor(list = (): readonly (PadLike | null)[] => navigator.getGamepads()) {
    this.list = list;
  }

  /** Forgets directions that are being held, because what they steer has changed. */
  settle(): void {
    this.steps.settle();
    this.looks.settle();
  }

  read(now: number): void {
    this.pressed.length = 0;
    this.touched = this.lost = false;
    let pads: readonly (PadLike | null)[] = [];
    let blocked = false;
    try {
      pads = this.list();
    } catch {
      // The page is in a frame that isn't allowed to see controllers.
      blocked = true;
    }
    this.state = blocked ? 'blocked' : pads.some((p) => p?.connected && p.mapping === 'standard') ? 'ready' : pads.some((p) => p?.connected) ? 'unknown' : 'none';
    let mine: PadLike | null = null;
    for (const pad of pads) {
      // Without the standard layout there is no telling which button is which.
      if (!pad?.connected || pad.mapping !== 'standard') continue;
      const fresh = this.heard(pad.index, this.presses(pad), now);
      const [mx = 0, my = 0, ax = 0, ay = 0] = pad.axes;
      const leans = Math.max(Math.hypot(mx, my), Math.hypot(ax, ay)) > LEAN;
      if (fresh === null || fresh.length > 0 || (leans && this.current < 0)) {
        this.current = pad.index;
        this.touched = true;
        this.pressed.push(...(fresh ?? []));
      }
      if (pad.index === this.current) {
        mine = pad;
        if (leans) this.touched = true;
      }
    }
    for (const index of this.held.keys()) if (!pads.some((p) => p?.connected && p.index === index)) this.held.delete(index);
    if (!mine) {
      this.lost = this.pad !== null;
      this.pad = null;
      this.current = -1;
      this.move = { x: 0, y: 0 };
      this.aim = { x: 0, y: 0 };
      this.step = this.look = null;
      return;
    }
    this.pad = mine;
    for (const button of this.spent) if (!this.held.get(mine.index)?.has(button)) this.spent.delete(button);
    this.device = maker(mine.id);
    this.move = stick(mine.axes[0], mine.axes[1]);
    this.aim = stick(mine.axes[2], mine.axes[3]);
    const held = this.held.get(mine.index)!;
    const cross = { x: Number(held.has('right')) - Number(held.has('left')), y: Number(held.has('up')) - Number(held.has('down')) };
    const way = cross.x || cross.y ? cross : this.move;
    this.step = this.steps.read(way.x, -way.y, now);
    this.look = this.looks.read(this.aim.x, -this.aim.y, now);
  }

  /** Leaves out what another controller has just said. */
  private heard(index: number, fresh: PadButton[] | null, now: number): PadButton[] | null {
    const { echo } = this;
    if (!fresh || fresh.length === 0) return fresh;
    if (index !== echo.from && now < echo.until) return fresh.filter((b) => !echo.buttons.has(b));
    Object.assign(echo, { from: index, until: now + ECHO, buttons: new Set(fresh) });
    return fresh;
  }

  /**
   * What went down on this controller. Null at first sight: browsers show a controller only once a button is
   * pressed, and that press was meant to wake it.
   */
  private presses(pad: PadLike): PadButton[] | null {
    let held = this.held.get(pad.index);
    const first = !held;
    if (!held) this.held.set(pad.index, held = new Set());
    const fresh: PadButton[] = [];
    PAD.forEach((name, i) => {
      const b = pad.buttons[i];
      const value = b ? Math.max(b.value, Number(b.pressed && b.value === 0)) : 0;
      if (held.has(name)) {
        if (value < LET_GO) held.delete(name);
      } else if (value > PRESS) {
        held.add(name);
        fresh.push(name);
      }
    });
    if (first) return fresh.length > 0 ? null : [];
    return fresh;
  }

  /** Every button that is down on the controller in use. */
  get holding(): PadButton[] {
    return [...(this.held.get(this.current) ?? [])].filter((button) => !this.spent.has(button));
  }

  /** What is down now has done its work: the press that starts the game is no jump in it. */
  spend(): void {
    for (const button of this.held.get(this.current) ?? []) this.spent.add(button);
  }

  /** Shakes the controller, both 0 to 1. A weaker shake never cuts off a stronger one. */
  rumble(strong: number, weak: number, ms: number, now: number): void {
    const power = Math.max(strong, weak) * this.force;
    if (power <= 0 || (now < this.rumbleUntil && power < this.rumblePower)) return;
    this.rumbleUntil = now + ms;
    this.rumblePower = power;
    // Some browsers and controllers can't, and say so with a rejection.
    void this.pad?.vibrationActuator?.playEffect?.('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: strong * this.force, weakMagnitude: weak * this.force })?.catch(() => {});
  }
}
