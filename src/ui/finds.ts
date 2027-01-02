import { toNext, TOP, type Growth, type Stat } from '../sim/growth.ts';
import { KIND_COLOR, STAT } from '../content/growing.ts';
import { h } from './dom.ts';

/** What you found, and what it did: a line with the level of its stat, or a new power in large letters. */
export class Finds {
  readonly root = h('div.finds', { hidden: true });
  private readonly name = h('b');
  private readonly level = h('span');
  private readonly fill = h('i');
  private readonly line = h('div.find', null, this.name, this.level, h('span.bar', null, this.fill));
  private readonly grand = h('div.grand', { hidden: true }, h('small'), h('strong'), h('p'));
  private lineGoes = 0;
  private grandGoes = 0;

  constructor() {
    this.root.append(this.grand, this.line);
    this.line.hidden = true;
  }

  /** One of a kind was found. */
  stat(g: Growth, s: Stat, up: boolean): void {
    const { has, of } = toNext(g.points[s]);
    this.root.hidden = this.line.hidden = false;
    this.line.style.setProperty('--kind', `#${KIND_COLOR[s].toString(16).padStart(6, '0')}`);
    this.name.textContent = STAT[s].name;
    this.level.textContent = g.level[s] >= TOP ? 'Max' : `Level ${g.level[s]}`;
    this.fill.style.width = `${(up && has === 0 ? 0.02 : has / of) * 100}%`;
    for (const c of ['in', 'up']) this.line.classList.remove(c);
    void this.line.offsetWidth;
    this.line.classList.add('in', ...(up ? ['up'] : []));
    clearTimeout(this.lineGoes);
    this.lineGoes = window.setTimeout(() => (this.line.hidden = true), up ? 3600 : 2400);
  }

  /** A power turns into something more, or there is a new one. */
  learned(above: string, name: string, how: readonly Node[], color: number): void {
    this.root.hidden = this.grand.hidden = false;
    this.grand.style.setProperty('--kind', `#${color.toString(16).padStart(6, '0')}`);
    [above, name].forEach((text, i) => (this.grand.children[i].textContent = text));
    this.grand.children[2].replaceChildren(...how);
    this.grand.classList.remove('in');
    void this.grand.offsetWidth;
    this.grand.classList.add('in');
    clearTimeout(this.grandGoes);
    this.grandGoes = window.setTimeout(() => (this.grand.hidden = true), 6500);
  }

  reset(): void {
    this.line.hidden = this.grand.hidden = true;
  }
}
