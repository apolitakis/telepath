import type { Device } from './prompts.ts';

/** The height the menus and prompts were drawn for. Taller screens get them larger, by the same share. */
const DRAWN_FOR = 900;
/** The levels of the Interface Scale setting. */
const SIZES = [0.85, 1, 1.2];
/** With a controller you most likely sit on a couch, where the smallest text has to be about 26 pixels on a full HD screen. */
const COUCH = 1.3;

let fitted = '';

/** How much larger than drawn the menus and prompts are now. For what is placed by hand, such as words over heads. */
export let ui = 1;

/**
 * Sizes the menus, prompts and tutorial text for this screen. They grow with its height, and on a screen wider
 * than 16:9 they keep to the middle 16:9, where the eyes are. Cheap enough to ask for on every frame.
 */
export function fit(size: number, device: Device): void {
  const couch = device !== 'keys';
  const now = `${innerWidth} ${innerHeight} ${size} ${couch}`;
  if (now === fitted) return;
  fitted = now;
  ui = Math.max(1, innerHeight / DRAWN_FOR) * SIZES[size] * (couch ? COUCH : 1);
  const side = Math.max(0, (innerWidth - (innerHeight * 16) / 9) / 2);
  const { style } = document.documentElement;
  style.setProperty('--ui', ui.toFixed(3));
  // Lengths inside a scaled panel are scaled with it, so the margin is given in the panel's own measure.
  style.setProperty('--edge', `${(side / ui).toFixed(1)}px`);
}
