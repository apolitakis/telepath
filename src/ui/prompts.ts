import { h } from './dom.ts';

/** What the player holds, and how each of its buttons is written. */

/** In the order browsers number them on a controller they know. South is the lowest of the four on the right. */
export const PAD = ['south', 'east', 'west', 'north', 'lb', 'rb', 'lt', 'rt', 'view', 'menu', 'l3', 'r3', 'up', 'down', 'left', 'right'] as const;
export type PadButton = (typeof PAD)[number];

export const DEVICES = ['keys', 'xbox', 'playstation', 'switch'] as const;
/** The keyboard and mouse, or whose names the controller's buttons carry. */
export type Device = (typeof DEVICES)[number];

const MAC = typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.platform);
/**
 * Control crouches everywhere. But in a browser on Windows, Control and W close the tab, and no page can prevent that.
 * There Caps Lock crouches as well, and it is the key that the game names. The program and a Mac have no such trouble.
 */
export const CTRL_CLOSES = typeof location !== 'undefined' && location.protocol !== 'game:' && !MAC;

/** Everything the player can do, by name: the key or mouse button, and the controller's button. */
export const ACTIONS = {
  spike: ['Mouse0', 'rt'], left: ['Mouse2', 'lt'], right: ['KeyE', 'rb'], listen: ['KeyQ', 'lb'],
  // What a hand does when its button is held, or aimed at somebody, has a key of its own here and none on a controller.
  pour: ['KeyF', 'rb'], lift: ['KeyZ', 'lt'], slam: ['KeyX', 'r3'], orb: ['KeyC', 'north'],
  quick: ['Mouse1', null], ring: ['Tab', null],
  jump: ['Space', 'south'], dash: ['ShiftLeft', 'east'], sprint: ['ShiftLeft', 'l3'], crouch: [CTRL_CLOSES ? 'CapsLock' : 'ControlLeft', 'r3'], use: ['KeyV', 'west'],
  next: ['Wheel', 'north'],
  gun: ['ArrowUp', 'right'], load: ['KeyR', 'west'],
  system: ['KeyG', 'up'], lab: ['Backquote', null], teach: ['KeyL', 'left'],
  // What a controller has no button for is on one of the pages. B is kept for switching the camera.
  freeze: ['KeyT', null], note: ['KeyN', null], god: ['KeyH', null], clip: ['KeyP', 'down'], skip: ['KeyK', null], earlier: ['BracketLeft', null], later: ['BracketRight', null], map: ['KeyM', 'view'], pause: ['Escape', 'menu'],
} as const satisfies Record<string, readonly [string, PadButton | null]>;
export type Action = keyof typeof ACTIONS;
/** These share their controller's button with `right` and `left`, which do both. */
export const SHARED: ReadonlySet<Action> = new Set<Action>(['pour', 'lift']);

const DRAWINGS: Record<string, string> = {
  cross: '<path d="M6 6l12 12M18 6L6 18"/>',
  circle: '<circle cx="12" cy="12" r="7.5"/>',
  square: '<path d="M5.5 5.5h13v13h-13z"/>',
  triangle: '<path d="M12 4.5l8 14H4z"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  mouse0: '<path d="M12 3a6 6 0 0 0-6 6v6a6 6 0 0 0 12 0V9a6 6 0 0 0-6-6z"/><path class="full" d="M12 3a6 6 0 0 0-6 6v2h6z"/>',
  mouse2: '<path d="M12 3a6 6 0 0 0-6 6v6a6 6 0 0 0 12 0V9a6 6 0 0 0-6-6z"/><path class="full" d="M12 3a6 6 0 0 1 6 6v2h-6z"/>',
};
// The cross, with the arm to press filled in.
const CROSS = '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>';
for (const [arm, path] of [['up', 'M9 3h6v7.5H9z'], ['down', 'M9 13.5h6V21H9z'], ['left', 'M3 9h7.5v6H3z'], ['right', 'M13.5 9H21v6h-7.5z']]) DRAWINGS[arm] = `${CROSS}<path class="full" d="${path}"/>`;
// A wheel between two buttons.
DRAWINGS.mouse1 = DRAWINGS.wheel = '<path d="M12 3a6 6 0 0 0-6 6v6a6 6 0 0 0 12 0V9a6 6 0 0 0-6-6z"/><path class="full" d="M10.4 6.5h3.2v6h-3.2z"/>';
const NAMES: Record<Exclude<Device, 'keys'>, Partial<Record<PadButton, string>>> = {
  xbox: { south: 'A', east: 'B', west: 'X', north: 'Y', lb: 'LB', rb: 'RB', lt: 'LT', rt: 'RT', view: 'View', l3: 'LS', r3: 'RS' },
  playstation: { lb: 'L1', rb: 'R1', lt: 'L2', rt: 'R2', view: 'Share', menu: 'Options', l3: 'L3', r3: 'R3' },
  switch: { south: 'B', east: 'A', west: 'Y', north: 'X', lb: 'L', rb: 'R', lt: 'ZL', rt: 'ZR', view: '−', menu: '+', l3: 'LS', r3: 'RS' },
};
const PLAYSTATION: Partial<Record<PadButton, string>> = { south: 'cross', east: 'circle', west: 'square', north: 'triangle' };
const KEY_NAMES: Record<string, string> = { Escape: 'Esc', ShiftLeft: 'Shift', ControlLeft: 'Ctrl', CapsLock: 'Caps Lock', BracketLeft: '[', BracketRight: ']', Backquote: '`', ArrowUp: '↑' };

/** What is printed on a key. */
export const keyName = (code: string): string => KEY_NAMES[code] ?? code.replace(/^(Key|Digit)/, '');

function drawing(name: string): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', name === 'mouse0' ? 'Left mouse button' : name === 'mouse2' ? 'Right mouse button' : name === 'mouse1' ? 'Middle mouse button' : name === 'wheel' ? 'Mouse wheel' : name);
  svg.innerHTML = DRAWINGS[name];
  return svg;
}

/** A key by what is printed on it. */
export const keycap = (name: string): HTMLElement => h('kbd', null, name);

/** A controller's button, the way it looks on what the player holds. */
export function padcap(pad: PadButton, device: Exclude<Device, 'keys'>): HTMLElement {
  // The cross is drawn whole, so it needs no frame.
  return h(['up', 'down', 'left', 'right'].includes(pad) ? 'kbd.cross' : 'kbd', null, NAMES[device][pad] ?? drawing((device === 'playstation' ? PLAYSTATION[pad] : undefined) ?? pad));
}

/** The key or button for an action, the way it looks on what the player holds. */
export function prompt(action: Action, device: Device): HTMLElement {
  const [key, pad] = ACTIONS[action];
  if (device === 'keys') {
    const mouse = key.startsWith('Mouse') || key === 'Wheel';
    return h('kbd', null, mouse ? drawing(key.toLowerCase()) : keyName(key));
  }
  if (pad === null) return keycap(keyName(key));
  return padcap(pad, device);
}

/** The same as `sentence`, but only letters, for where a picture can't stand. */
export const inWords = (text: string, device: Device): string => sentence(text, device).map((n) => (n instanceof HTMLElement ? n.textContent || n.querySelector('svg')?.getAttribute('aria-label') : n.textContent)).join('');

/** Fills a sentence such as "{jump} climbs" with what is in the player's hands. */
export function sentence(text: string, device: Device): Node[] {
  return text.split(/\{(\w+)\}/).map((part, i) => (i % 2 === 0 ? document.createTextNode(part) : prompt(part as Action, device)));
}
