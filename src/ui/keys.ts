import { FREE, type Lit } from '../content/keys.ts';
import { h } from './dom.ts';
import { ACTIONS, keyName } from './prompts.ts';

/**
 * The left half of a keyboard and a mouse, with a light under every key that has a power. A key is dark until you have
 * its power, and gets brighter as the power grows.
 */

/** Where a key lies, in keys from the left and from the top, as on a real keyboard. */
const AT: Record<string, readonly [x: number, y: number, wide?: number]> = {
  Digit1: [0, 0], Digit2: [1, 0], Digit3: [2, 0], KeyQ: [0.5, 1], KeyW: [1.5, 1], KeyE: [2.5, 1], KeyA: [0.75, 2], KeyS: [1.75, 2], KeyD: [2.75, 2], KeyF: [3.75, 2],
  KeyZ: [1.25, 3], KeyX: [2.25, 3], KeyC: [3.25, 3], Space: [1.25, 4, 3],
};
const WALK = ['KeyW', 'KeyA', 'KeyS', 'KeyD'];
const MOUSE = { Mouse0: 'first', Mouse2: 'second' } as const;

export class Keys {
  readonly root: HTMLElement;
  private readonly caps = new Map<string, HTMLElement>();
  private readonly middle: HTMLElement;
  private drawn = '';

  /** `named` writes the power on each key. */
  constructor(named: boolean) {
    const cap = (code: string, kind: string): HTMLElement => {
      const e = h(`div.${kind}`, null, h('b', null, kind === 'key' ? keyName(code) : ''), named ? h('small') : null);
      this.caps.set(code, e);
      return e;
    };
    const keys = Object.entries(AT).map(([code, [x, y, wide = 1]]) => {
      const e = cap(code, 'key');
      e.style.cssText = `--x:${x};--y:${y};--w:${wide}`;
      if (WALK.includes(code)) e.classList.add('walk');
      else if (!(FREE as readonly string[]).includes(code)) e.classList.add('off');
      else e.classList.add('free');
      return e;
    });
    this.middle = h('div.middle', null, named ? h('small') : null);
    this.caps.set('Mouse1', this.middle);
    this.root = h(named ? 'div.board.named' : 'div.board', { 'aria-hidden': 'true' }, ...keys, h('div.mouse', null, ...Object.entries(MOUSE).map(([code, side]) => cap(code, side)), h('div.scroll'), this.middle));
  }

  /** `quick` is what the middle mouse button casts, and `fresh` what was just learned. */
  draw(all: readonly Lit[], quick: Lit | undefined, fresh: ReadonlySet<string> = new Set()): void {
    const now = JSON.stringify([all, quick, [...fresh]]);
    if (now === this.drawn) return;
    this.drawn = now;
    for (const p of all) this.light(this.caps.get(ACTIONS[p.action][0]), p, p.name, fresh.has(p.id));
    if (quick) this.light(this.middle, quick, `Quick Cast: ${quick.name}`, false);
  }

  private light(e: HTMLElement | undefined, p: Lit, words: string, fresh: boolean): void {
    if (!e) return;
    e.classList.toggle('off', !p.known);
    e.classList.toggle('fresh', fresh);
    e.style.setProperty('--kind', p.color);
    e.style.setProperty('--lit', String(Math.round(30 + 45 * p.level)));
    const small = e.querySelector('small');
    if (small) small.textContent = words;
  }
}
