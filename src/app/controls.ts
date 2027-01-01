import { BUTTON, type InputFrame } from '../sim/input.ts';
import { ACTIONS, type Action, type Device, type PadButton } from '../ui/prompts.ts';
import { Gamepads } from './gamepad.ts';
import type { Settings } from './settings.ts';

export const MOVES: Record<string, readonly [right: number, ahead: number]> = {
  KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
};
type Play = keyof typeof BUTTON;
/** Things around the game, which the rules never hear about. */
const TOOLS = ['freeze', 'minds', 'note', 'pause', 'system', 'lab', 'teach', 'clip', 'skip', 'earlier', 'later'] as const;
export type Tool = (typeof TOOLS)[number];

export const KEYS = new Map<string, (Action | Play)[]>();
export const PADS = new Map<PadButton, (Action | Play)[]>();
for (const [action, [key, pad]] of Object.entries(ACTIONS) as [Action, readonly [string, PadButton | null]][]) {
  KEYS.set(key, [...(KEYS.get(key) ?? []), action]);
  if (pad) PADS.set(pad, [...(PADS.get(pad) ?? []), action]);
}
// For hands that expect it elsewhere.
KEYS.set('WheelUp', ['prev']).set('Digit1', ['one']).set('Digit2', ['two']).set('Digit3', ['three']).set('Digit4', ['four']);
KEYS.set('Mouse1', ['right']).set('KeyX', ['dash']).set('Mouse3', ['dash']).set('Mouse4', ['listen']);
// A tap runs until the stick lets go, as on most controllers.
const isPlay = (a: Action | Play): a is Play => a in BUTTON;

/** A hand resting on the mouse isn't playing with it. */
const MOUSE_WAKES = 4;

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
  private readonly settings: Settings;
  private readonly held = new Set<string>();
  /** Held at some time since the last tick, so that no quick tap is lost. */
  private tapped = 0;
  /** When the wheel last moved. */
  private turned = 0;
  private padRun = false;
  private spin = 0;

  constructor(target: Window, settings: Settings) {
    this.settings = settings;
    target.addEventListener('keydown', (e) => {
      if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key !== 'Shift') this.use('keys');
      if (!this.active || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code in MOVES || KEYS.has(e.code)) e.preventDefault();
      if (!e.repeat) this.down(e.code);
    });
    target.addEventListener('keyup', (e) => this.held.delete(e.code));
    target.addEventListener('mousedown', (e) => {
      this.use('keys');
      if (!this.active) return;
      e.preventDefault();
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
    target.addEventListener('mousemove', (e) => {
      if (Math.hypot(e.movementX, e.movementY) >= MOUSE_WAKES) this.use('keys');
      if (!this.active) return;
      // Browsers now and then report one huge jump just after the mouse is caught.
      if (Math.abs(e.movementX) > 600 || Math.abs(e.movementY) > 600) return;
      const k = this.settings.mouse * 0.00028;
      this.turn(-e.movementX * k, -e.movementY * k);
    });
  }

  private down(code: string): void {
    this.held.add(code);
    this.act(KEYS.get(code));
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
    if (pads.touched) this.use(pads.device);
    if (!this.active) return;
    for (const button of pads.pressed) {
      this.act(PADS.get(button));
      if (button === 'l3') this.padRun = true;
    }
    if (Math.hypot(pads.move.x, pads.move.y) < 0.5) this.padRun = false;
    // Gentle near the middle for aiming, quick at the rim, and quicker still when held there.
    const { x, y } = pads.aim;
    const l = Math.hypot(x, y);
    this.spin = l > 0.95 ? Math.min(1, this.spin + dt * 2.5) : 0;
    if (l === 0) return;
    const speed = this.settings.stick * 0.36 * l * l * (1 + this.spin * 0.5) * (1 - this.drag * 0.55) * dt;
    this.turn((-x / l) * speed, (y / l) * speed * 0.7);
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
      for (const action of KEYS.get(code) ?? []) if (isPlay(action)) buttons |= BUTTON[action];
    }
    for (const button of this.pads.holding) for (const action of PADS.get(button) ?? []) if (isPlay(action) && action !== 'sprint') buttons |= BUTTON[action];
    if (this.padRun) buttons |= BUTTON.sprint;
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
