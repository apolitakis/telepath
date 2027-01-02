import type { Name } from '../content/mile/names.ts';
import { h } from './dom.ts';

/** The name of the neighborhood you have entered, for a few seconds. The style sheet fades it. */
export class AreaName {
  readonly root = h('div.area', { hidden: true });
  private readonly en = h('b');
  private readonly ja = h('span', { lang: 'ja' });

  constructor() {
    this.root.append(this.en, this.ja);
    this.root.addEventListener('animationend', () => this.hide());
  }

  show({ en, ja }: Name): void {
    [this.en.textContent, this.ja.textContent] = [en, ja];
    // Out and in again, or a second name would take over the first one's fading.
    this.root.hidden = true;
    void this.root.offsetWidth;
    this.root.hidden = false;
  }
  hide(): void {
    this.root.hidden = true;
  }
}
