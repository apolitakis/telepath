import { h } from './dom.ts';
import { padcap, type Device, type PadButton } from './prompts.ts';

/** Letters for whoever holds a controller and no keyboard. */
const ROWS = ['1234567890', 'qwertyuiop', 'asdfghjkl’', 'zxcvbnm,.?'].map((row) => [...row]);
/** The last row, and how many letters wide each of its keys is. */
const WIDE = [['Shift', 2], ['Space', 4], ['Delete', 2], ['Done', 2]] as const;
const ACROSS = 10;
const MOST = 600;

/** A text, a grid of letters below it, and the buttons that type faster than the grid does. */
export class Typing {
  readonly root: HTMLElement;
  text = '';
  private x = 0;
  private y = 1;
  private shift = true;
  private readonly title: string;
  private readonly device: Exclude<Device, 'keys'>;
  /** Null when it was called off. */
  private readonly done: (text: string | null) => void;

  constructor(title: string, text: string, device: Exclude<Device, 'keys'>, done: (text: string | null) => void) {
    [this.title, this.text, this.device, this.done] = [title, text, device, done];
    this.shift = this.starts();
    this.root = h('div.typing', { role: 'dialog', 'aria-label': title });
    this.draw();
  }

  /** One step over the grid. It goes round at the sides, and a wide key counts as one. */
  move(dx: number, dy: number): void {
    const last = ROWS.length;
    if (dx !== 0 && this.y === last) {
      const at = (this.wide() + dx + WIDE.length) % WIDE.length;
      this.x = WIDE.slice(0, at).reduce((sum, [, n]) => sum + n, 0);
    } else this.x = (this.x + dx + ACROSS) % ACROSS;
    this.y = (this.y + dy + last + 1) % (last + 1);
    this.draw();
  }

  press(button: PadButton): void {
    if (button === 'south') {
      const key = this.y < ROWS.length ? ROWS[this.y][this.x] : WIDE[this.wide()][0];
      if (key === 'Done') return this.done(this.text.trim());
      if (key === 'Shift') this.shift = !this.shift;
      else if (key === 'Delete') this.cut();
      else this.add(key === 'Space' ? ' ' : this.shift ? key.toUpperCase() : key);
    } else if (button === 'west') this.cut();
    else if (button === 'north') this.add(' ');
    else if (button === 'lb' || button === 'lt' || button === 'l3') this.shift = !this.shift;
    else if (button === 'menu') return this.done(this.text.trim());
    else if (button === 'east') return this.done(null);
    this.draw();
  }

  private add(what: string): void {
    if (this.text.length < MOST) this.text += what;
    this.shift = this.starts();
  }

  private cut(): void {
    this.text = this.text.slice(0, -1);
    this.shift = this.starts();
  }

  /** A sentence starts here. */
  private starts(): boolean {
    return /(^|[.?]\s*)$/.test(this.text);
  }

  /** Which key of the last row lies under x. */
  private wide(): number {
    let end = 0;
    return WIDE.findIndex(([, n]) => this.x < (end += n));
  }

  private draw(): void {
    const hint = (button: PadButton, words: string): HTMLElement => h('span', null, padcap(button, this.device), words);
    const key = (words: string, on: boolean, span = 1, held = false): HTMLElement => h(`b${on ? '.on' : ''}${held ? '.held' : ''}`, { style: `grid-column: span ${span}` }, words);
    this.root.replaceChildren(
      h('p.line', null, this.text, h('i')),
      h('div.letters', null,
        ...ROWS.flatMap((row, y) => row.map((c, x) => key(this.shift ? c.toUpperCase() : c, x === this.x && y === this.y))),
        ...WIDE.map(([name, n], i) => key(name, this.y === ROWS.length && i === this.wide(), n, name === 'Shift' && this.shift))),
      h('p.nav', null, hint('south', 'Type'), hint('north', 'Space'), hint('west', 'Delete'), hint('lb', 'Shift'), hint('menu', 'Done'), hint('east', 'Cancel')),
    );
    this.root.firstElementChild!.setAttribute('aria-label', this.title);
  }
}
