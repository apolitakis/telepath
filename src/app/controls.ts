import { BUTTON, type InputFrame } from '../sim/input.ts';
import { ACTIONS, CTRL_CLOSES, SHARED, type Action, type Device, type PadButton } from '../ui/prompts.ts';
import { Gamepads } from './gamepad.ts';
import type { Settings } from './settings.ts';

export const MOVES: Record<string, readonly [right: number, ahead: number]> = {
  KeyW: [0, 1], KeyS: [0, -1], KeyA: [-1, 0], KeyD: [1, 0],
};
type Play = keyof typeof BUTTON;
/** Things around the game, which the rules never hear about. */
const TOOLS = ['freeze', 'ring', 'note', 'pause', 'system', 'lab', 'teach', 'clip', 'skip', 'map', 'god', 'earlier', 'later'] as const;
export type Tool = (typeof TOOLS)[number];

export const KEYS = new Map<string, (Action | Play)[]>();
export const PADS = new Map<PadButton, (Action | Play)[]>();
for (const [action, [key, pad]] of Object.entries(ACTIONS) as [Action, readonly [string, PadButton | null]][]) {
  KEYS.set(key, [...(KEYS.get(key) ?? []), action]);
  if (pad && !SHARED.has(action)) PADS.set(pad, [...(PADS.get(pad) ?? []), action]);
}
// For hands that expect it elsewhere.
KEYS.set('WheelUp', ['prev']).set('Digit1', ['one']).set('Digit2', ['two']).set('Digit3', ['three']).set('Digit4', ['four']);
KEYS.set('Mouse4', ['listen']).set('ControlLeft', ['crouch']).set('ControlRight', ['crouch']).set('CapsLock', ['crouch']);
// A tap runs until the stick lets go, as on most controllers.
const isPlay = (a: Action | Play): a is Play => a in BUTTON;
/** What the middle mouse button can be set to, by the button that it stands for. */
export type Quick = 'listen' | 'right' | 'pour' | 'orb' | 'left' | 'lift' | 'slam';
/** Steering on the wheel of powers: how far the mouse goes from the middle to the rim, in its own steps. */
const RIM = 130;

/** A hand resting on the mouse isn't playing with it, and a controller that shakes on the same table can move it. */
const MOUSE_WAKES = 4;
const MOUSE_WAITS = 700;
/** Letting go of the crouch button this soon, in ms, was a tap, and a tap keeps you down until the next. */
const TAP = 260;
/** Where the stick points between the shelves of guns, as angles: how far to the sides and up and down, around a middle below the eyes. */
const SHELVES = { wide: 0.4, high: 0.22, top: 0.38, middle: -0.05 };

/** Turns keys, the mouse or a controller into one InputFrame per tick, and a view that turns every frame. */
export class Controls {
  readonly pads = new Gamepads();
  device: Device = 'keys';
  yaw = 0;
  pitch = 0;
  /** Only then do keys and the mouse play. */
  active = false;
  onDevice: (() => void) | null = null;
  onTool: ((tool: Tool) => void) | null = null;
  /** Slows the stick near something worth aiming at, 0 to 1. Set by the game every frame. */
  drag = 0;
  /** How much slower the view turns through a long barrel, 0 to 1. Set by the game every frame. */
  zoom = 0;
  /** Whether you stand on something. Set by the game every frame. */
  grounded = true;
  /** Whether you fly. Crouching on a controller then only takes you down. Set by the game every frame. */
  flying = false;
  /** With the basic powers every key has one power. Otherwise E and the right mouse button are your two hands. */
  basic = true;
  /** What the middle mouse button casts. */
  quick: Quick = 'right';
  /** Where the mouse points on the wheel of powers, from -1 to 1, while that is open. The view stands still meanwhile. */
  ring: { x: number; y: number } | null = null;
  /** Where the shelves of guns are, while they are there. Set by the game every frame. */
  shelves: { yaw: number; pitch: number } | null = null;
  /** One shelf more, above the others. */
  god = false;
  private readonly settings: Settings;
  private readonly held = new Set<string>();
  /** Held at some time since the last tick, so that no quick tap is lost. */
  private tapped = 0;
  /** When the wheel last moved. */
  private turned = 0;
  private padRun = false;
  private spin = 0;
  /** When the controller was last touched. */
  private padAt = -Infinity;
  /** A tap on a controller keeps you crouched, since holding a stick down while you turn it hurts. */
  private low = false;
  private lowAt: number | null = null;
  /** Where you looked before the shelves came, and go back to after them. */
  private back: { yaw: number; pitch: number } | null = null;

  constructor(target: Window, settings: Settings) {
    this.settings = settings;
    target.addEventListener('keydown', (e) => {
      if (!e.metaKey && !e.altKey && e.key !== 'Shift' && (this.active || !e.ctrlKey)) this.use('keys');
      if (!this.active || e.metaKey || e.altKey) return;
      // You crouch with Control, so in play nothing that a browser does with it may happen.
      if (e.ctrlKey) e.preventDefault();
      if (e.code in MOVES || KEYS.has(e.code)) e.preventDefault();
      if (!e.repeat) this.down(e.code);
    });
    target.addEventListener('keyup', (e) => this.held.delete(e.code));
    target.addEventListener('mousedown', (e) => {
      this.use('keys');
      if (!this.active) return;
      e.preventDefault();
      // On the wheel of powers a click is a choice and not a cast.
      if (this.ring) return void this.held.delete('Tab');
      this.down(`Mouse${e.button}`);
    });
    target.addEventListener('mouseup', (e) => this.held.delete(`Mouse${e.button}`));
    target.addEventListener('wheel', (e) => {
      if (!this.active || Math.abs(e.deltaY) < 1) return;
      e.preventDefault();
      // One turn sends a burst, and a trackpad a flood.
      if (e.timeStamp - this.turned > 160) this.act(KEYS.get(e.deltaY > 0 ? 'Wheel' : 'WheelUp'));
      this.turned = e.timeStamp;
    }, { passive: false });
    target.addEventListener('contextmenu', (e) => e.preventDefault());
    target.addEventListener('blur', () => this.release());
    // Control and W, by mistake: the browser asks before it closes the tab.
    if (CTRL_CLOSES) target.addEventListener('beforeunload', (e) => {
      if (this.active && (this.held.has('ControlLeft') || this.held.has('ControlRight'))) e.preventDefault();
    });
    target.addEventListener('mousemove', (e) => {
      if (Math.hypot(e.movementX, e.movementY) >= MOUSE_WAKES && e.timeStamp - this.padAt > MOUSE_WAITS) this.use('keys');
      if (!this.active) return;
      // Browsers now and then report one huge jump just after the mouse is caught.
      if (Math.abs(e.movementX) > 600 || Math.abs(e.movementY) > 600) return;
      // A Mac may not say when a button came up that was pressed together with Control.
      for (const [button, bit] of [[0, 1], [2, 2], [1, 4]]) if (!(e.buttons & bit)) this.held.delete(`Mouse${button}`);
      if (this.ring) {
        const x = this.ring.x + e.movementX / RIM, y = this.ring.y + e.movementY / RIM, l = Math.max(1, Math.hypot(x, y));
        this.ring = { x: x / l, y: y / l };
        return;
      }
      const k = this.settings.mouse * 0.00028;
      this.turn(-e.movementX * k, -e.movementY * k);
    });
  }

  private down(code: string): void {
    this.held.add(code);
    this.act(KEYS.get(code)?.map((a) => this.meant(a)));
  }
  /** Whether a key is down. */
  holds(code: string): boolean {
    return this.held.has(code);
  }
  /** What a key does with the powers you have. A controller has fewer buttons, and its two hands sort that out themselves. */
  private meant(action: Action | Play): Action | Play {
    const a = action === 'quick' ? this.quick : action;
    return this.basic && a === 'right' ? 'burst' : this.basic && a === 'left' ? 'stop' : a;
  }
  private padded(button: PadButton): (Action | Play)[] {
    return (PADS.get(button) ?? []).filter((a) => a !== 'slam' || !this.flying);
  }

  private act(actions: (Action | Play)[] | undefined): void {
    for (const action of actions ?? []) {
      if (isPlay(action)) this.tapped |= BUTTON[action];
      else this.onTool?.(action as Tool);
    }
  }

  private use(device: Device): void {
    if (device === this.device) return;
    this.device = device;
    this.onDevice?.();
  }

  private turn(yaw: number, pitch: number): void {
    const k = 1 - this.zoom * 0.5;
    this.yaw += yaw * k;
    this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch + (this.settings.invert ? -pitch : pitch) * k));
  }

  /** Call every frame. `dt` in seconds. */
  look(now: number, dt: number): void {
    const { pads } = this;
    pads.read(now);
    if (pads.touched) {
      this.padAt = now;
      this.use(pads.device);
    }
    if (!this.active) return;
    for (const button of pads.pressed) {
      this.act(this.padded(button));
      if (button === 'l3') this.padRun = true;
      if (button === 'r3' && this.grounded && !this.low) this.lowAt = now;
      // Anything quick stands you up.
      if (button === 'r3' || button === 'l3' || button === 'south') this.low = false;
    }
    if (this.lowAt !== null && !pads.holding.includes('r3')) {
      this.low = this.grounded && now - this.lowAt < TAP;
      this.lowAt = null;
    }
    if (!this.grounded) this.low = false;
    if (Math.hypot(pads.move.x, pads.move.y) < 0.5) this.padRun = false;
    // Gentle near the middle for aiming, quick at the rim, and quicker still when held there.
    const { x, y } = pads.aim;
    const l = Math.hypot(x, y);
    if (this.browse(x, y, l, dt)) return;
    this.spin = l > 0.95 ? Math.min(1, this.spin + dt * 2.5) : 0;
    if (l === 0) return;
    const speed = this.settings.stick * 0.36 * l * l * (1 + this.spin * 0.5) * (1 - this.drag * 0.55) * dt;
    this.turn((-x / l) * speed, (y / l) * speed * 0.7);
  }

  /**
   * Between the shelves the stick points straight at a gun, and letting go of it changes nothing. Afterwards you look
   * where you looked before. True while it does any of that.
   */
  private browse(x: number, y: number, l: number, dt: number): boolean {
    const { shelves } = this;
    const near = (to: number, from: number, pull: number): number => from + (to - from) * (1 - Math.exp(-dt * pull));
    if (shelves) {
      if (this.device === 'keys') return false;
      this.back = shelves;
      if (l > 0.3) {
        this.yaw = near(shelves.yaw - x * SHELVES.wide, this.yaw, 16);
        this.pitch = near(shelves.pitch + SHELVES.middle + y * (this.god && y > 0 ? SHELVES.top : SHELVES.high), this.pitch, 16);
      }
      return true;
    }
    if (!this.back) return false;
    const { yaw, pitch } = this.back;
    if (l > 0.3 || this.device === 'keys' || Math.hypot(yaw - this.yaw, pitch - this.pitch) < 0.004) this.back = null;
    else [this.yaw, this.pitch] = [near(yaw, this.yaw, 14), near(pitch, this.pitch, 14)];
    return this.back !== null;
  }

  /** Forgets every key, so nobody walks on when a page opens. */
  release(): void {
    this.held.clear();
    this.pads.spend();
    this.tapped = 0;
    this.padRun = false;
  }

  /** How far off, as an angle, a mind can be aimed at and still be caught. */
  get help(): number {
    return [0.006, 0.07, 0.12][this.settings.help] * (this.device === 'keys' ? 1 : 1.5);
  }

  /** Something was pressed since the last tick. */
  get fresh(): boolean {
    return this.tapped !== 0;
  }

  read(): InputFrame {
    let right = 0;
    let ahead = 0;
    let buttons = this.tapped;
    this.tapped = 0;
    for (const code of this.held) {
      const move = MOVES[code];
      if (move) {
        right += move[0];
        ahead += move[1];
      }
      for (const key of KEYS.get(code) ?? []) {
        const action = this.meant(key);
        if (isPlay(action)) buttons |= BUTTON[action];
      }
    }
    for (const button of this.pads.holding) for (const action of this.padded(button)) if (isPlay(action) && action !== 'sprint') buttons |= BUTTON[action];
    if (this.padRun) buttons |= BUTTON.sprint;
    if (this.low) buttons |= BUTTON.crouch;
    const l = Math.hypot(right, ahead);
    const k = l > 0 ? 127 / l : 0;
    const stick = this.pads.move;
    return {
      moveX: Math.round(l > 0 ? right * k : stick.x * 127),
      moveY: Math.round(l > 0 ? ahead * k : stick.y * 127),
      yaw: this.yaw,
      pitch: this.pitch,
      // Off, some, more. A stick gets half as much again.
      help: this.help,
      buttons,
    };
  }
}
