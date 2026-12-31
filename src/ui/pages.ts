import { SETTINGS, within, type Setting, type SettingName, type Settings } from '../app/settings.ts';
import { h } from './dom.ts';
import { prompt, type Action, type Device } from './prompts.ts';

const CONTROLS: [Action, string][] = [
  ['spike', 'Spike'], ['listen', 'Listen'], ['left', 'Left hand'], ['right', 'Right hand'], ['next', 'What to borrow'], ['jump', 'Jump, climb'], ['dash', 'Dash'],
  ['sprint', 'Run'], ['crouch', 'Crouch'], ['use', 'Use'], ['note', 'Leave a note'], ['reset', 'Start over'], ['freeze', 'Freeze time'], ['minds', 'Show minds'],
];

/** What the lines in the world mean. */
const LEGEND = (): HTMLElement => h('p.legend', null, h('i.gaze'), 'Somebody’s eyes', h('i.gun'), 'A gun', h('i.wire'), 'Your wire');

/** The strip of paint on the left: the title, or the pause with its settings. */
export class Pages {
  readonly root = h('div');
  /** A choice was made that the game has to act on. */
  onGo: () => void = () => {};
  onSet: () => void = () => {};
  /** What the game adds under the controls, such as notes that are waiting. */
  extra: () => Node | null = () => null;
  device: Device = 'keys';
  open: 'title' | 'pause' | null = null;
  private readonly settings: Settings;
  private at = 0;
  private rows: HTMLElement[] = [];
  private tip = h('p.tip');

  constructor(settings: Settings) {
    this.settings = settings;
  }

  show(page: 'title' | 'pause' | null, message = ''): void {
    this.open = page;
    this.at = 0;
    this.draw(message);
  }

  draw(message = ''): void {
    this.rows = [];
    if (!this.open) {
      this.root.replaceChildren();
      return;
    }
    const go = h('button.main', { onclick: () => this.onGo(), type: 'button' }, this.open === 'title' ? 'Start' : 'Go on');
    this.rows.push(go);
    if (this.open === 'title') {
      this.root.replaceChildren(h('section.strip.title', null, h('h1', null, 'Telepath'), go, message ? h('p.small', null, message) : null));
    } else {
      const list = h('div.rows', null, ...(Object.keys(SETTINGS) as SettingName[]).map((name) => this.row(name)));
      const keys = h('div.keys', null, ...CONTROLS.flatMap(([action, words]) => [prompt(action, this.device), h('span', null, words)]));
      this.root.replaceChildren(h('section.strip', null, h('h1', null, 'Paused'), go, message ? h('p.small', null, message) : null, list, this.tip, keys, LEGEND(), this.extra()));
    }
    this.mark();
  }

  private row(name: SettingName): HTMLElement {
    const s: Setting = SETTINGS[name];
    const value = h('span');
    const say = (): void => {
      const v = this.settings[name];
      value.textContent = 'min' in s.levels ? `${v}${s.levels.unit ?? ''}` : s.levels[v];
    };
    say();
    const change = (by: number): void => {
      this.settings[name] = within(name, this.settings[name] + by * ('min' in s.levels ? s.levels.step : 1));
      say();
      this.onSet();
    };
    const arrow = (by: number, sign: string): HTMLElement => h('button', { type: 'button', tabIndex: -1, 'aria-label': by < 0 ? `Less ${s.label}` : `More ${s.label}`, onclick: () => change(by) }, sign);
    const row = h('div.row', null, h('span', null, s.label), h('span.value', null, arrow(-1, '−'), value, arrow(1, '+')));
    if (s.tip) row.dataset.tip = s.tip;
    row.addEventListener('mouseenter', () => {
      this.at = this.rows.indexOf(row);
      this.mark();
    });
    row.addEventListener('change-by', (e) => change((e as CustomEvent<number>).detail));
    this.rows.push(row);
    return row;
  }

  private mark(): void {
    this.rows.forEach((r, i) => r.classList.toggle('on', i === this.at));
    this.tip.textContent = this.rows[this.at]?.dataset.tip ?? '';
    this.rows[this.at]?.scrollIntoView({ block: 'nearest' });
  }

  /** One step of a choice, from arrow keys or a stick. */
  move(dx: number, dy: number): void {
    if (!this.open) return;
    if (dy !== 0) {
      this.at = (this.at + dy + this.rows.length) % this.rows.length;
      this.mark();
    } else if (dx !== 0) this.rows[this.at].dispatchEvent(new CustomEvent('change-by', { detail: dx }));
  }

  /** Enter, or the lowest button. */
  press(): void {
    if (this.at === 0) this.onGo();
    else this.move(1, 0);
  }
}
