import { SETTINGS, within, type Setting, type SettingName, type Settings } from '../app/settings.ts';
import { h } from './dom.ts';
import { ACTIONS, prompt, type Action, type Device } from './prompts.ts';

export const CONTROLS: [Action, string][] = [
  ['spike', 'Spike'], ['listen', 'Listen'], ['left', 'Left hand'], ['right', 'Right hand'], ['next', 'Choose'], ['system', 'Next power'], ['jump', 'Jump, climb'], ['dash', 'Dash'],
  ['sprint', 'Run'], ['crouch', 'Crouch'], ['use', 'Use'], ['gun', 'Gun'], ['load', 'Reload'], ['lab', 'Powers and tools'], ['teach', 'Teach me this'], ['clip', 'Clip the last 5 seconds'], ['skip', 'Next song'], ['note', 'Leave a note'], ['freeze', 'Stop time'], ['minds', 'Show minds'],
];

/** What some of them do with the basic powers. Those with no words have nothing to do then. */
const BASIC: Partial<Record<Action, string>> = { spike: 'Strike', listen: 'Bullet Time', left: 'Stop Bullets', right: 'Send bullets back', next: '', system: '', minds: '' };

/** What the lines in the world mean. */
const LEGEND = (): HTMLElement => h('p.legend', null, h('i.gaze'), 'Somebody’s eyes', h('i.gun'), 'A gun', h('i.wire'), 'Your wire');

/** One line of a page: a name and something to change, or something to do. */
export interface Row {
  label: string;
  /** What it's set to. Without it the row is a thing to press. */
  value?: () => string;
  /** One step up or down. */
  change?: (by: number) => void;
  press?: () => void;
  tip?: string | (() => string);
}
export type Page = 'title' | 'pause' | 'lab' | 'clip';

/** What the page of a clip shows: the picture, the one thing to do with it, and the rest. */
export interface Film { picture: Node; words?: Node; main: Row; rows: Row[]; note: string }

/** The strip on the left: the title, the pause with its settings, or the powers and tools. */
export class Pages {
  readonly root = h('div');
  /** A choice was made that the game has to act on. */
  onGo: () => void = () => {};
  onSet: () => void = () => {};
  /** What the game adds under the controls, such as notes that are waiting. */
  extra: () => Node | null = () => null;
  /** What the title offers below its button. */
  first: Row[] = [];
  /** What the page of powers and tools offers. */
  tools: () => Row[] = () => [];
  /** The song that plays, below how loud it is. */
  song: Row | null = null;
  /** Starts over, first below the button to go on. No key does it, so nobody does it by accident. */
  again: Row | null = null;
  film: Film | null = null;
  device: Device = 'keys';
  open: Page | null = null;
  private readonly settings: Settings;
  private at = 0;
  private rows: { e: HTMLElement; row?: Row; say?: () => void }[] = [];
  private tip = h('p.tip');

  constructor(settings: Settings) {
    this.settings = settings;
  }

  show(page: Page | null, message = ''): void {
    if (page !== this.open) this.at = page === 'lab' ? 1 : 0;
    this.open = page;
    this.draw(message);
  }

  draw(message = ''): void {
    // Whoever is typing goes on typing, also when the song changes meanwhile.
    const typing = document.activeElement;
    this.fill(message);
    if (typing instanceof HTMLTextAreaElement && !typing.disabled && this.root.contains(typing)) typing.focus();
  }

  private fill(message: string): void {
    this.rows = [];
    if (this.open === 'clip' && this.film) {
      const { picture, words, main, rows, note } = this.film;
      const button = h('button.main', { onclick: () => main.press?.(), type: 'button' }, main.label);
      this.rows.push({ e: button, row: main });
      this.root.replaceChildren(h('section.strip.clip', null, h('h1', null, 'Clip'), picture, words ?? null, button, h('p.small', null, note), h('div.rows', null, ...rows.map((row) => this.row(row))), this.tip));
      this.at = Math.min(this.at, this.rows.length - 1);
      return this.mark();
    }
    if (!this.open) {
      this.root.replaceChildren();
      return;
    }
    const go = h('button.main', { onclick: () => this.onGo(), type: 'button' }, this.open === 'title' ? 'Start' : 'Go on');
    this.rows.push({ e: go });
    if (this.open === 'title') {
      this.root.replaceChildren(h('section.strip.title', null, h('h1', null, 'Telepath'), go, message ? h('p.small', null, message) : null, h('div.rows', null, ...this.first.map((row) => this.row(row)))));
    } else {
      const from = this.open === 'lab' ? this.tools() : [...(this.again ? [this.again] : []), ...(Object.keys(SETTINGS) as SettingName[]).flatMap((name) => (name === 'music' && this.song ? [this.setting(name), this.song] : [this.setting(name)]))];
      const list = h('div.rows', null, ...from.map((row) => this.row(row)));
      const keys = h('div.keys', null, ...CONTROLS.map(([action, words]): [Action, string] => [action, this.settings.powers === 0 ? BASIC[action] ?? words : words]).filter(([action, words]) => words && ( this.device === 'keys' || ACTIONS[action][1] !== null)).flatMap(([action, words]) => [prompt(action, this.device), h('span', null, words)]));
      const note = message ? h('p.small', null, message) : null;
      this.root.replaceChildren(this.open === 'lab'
        ? h('section.strip.lab', null, h('h1', null, 'Powers'), go, note, list, this.tip)
        : h('section.strip', null, h('h1', null, 'Paused'), go, note, list, this.tip, keys, LEGEND(), this.extra()));
    }
    this.at = Math.min(this.at, this.rows.length - 1);
    this.mark();
  }

  private setting(name: SettingName): Row {
    const s: Setting = SETTINGS[name];
    return {
      label: s.label, tip: s.tip,
      value: () => {
        const v = this.settings[name];
        return 'min' in s.levels ? `${v}${s.levels.unit ?? ''}` : s.levels[v];
      },
      change: (by) => {
        this.settings[name] = within(name, this.settings[name] + by * ('min' in s.levels ? s.levels.step : 1));
        this.onSet();
      },
    };
  }

  private row(row: Row): HTMLElement {
    const value = h('span');
    const say = (): void => void (value.textContent = row.value?.() ?? '');
    say();
    const change = (by: number): void => {
      row.change?.(by);
      // One choice can move another.
      for (const r of this.rows) r.say?.();
      this.mark();
    };
    const arrow = (by: number, sign: string): HTMLElement => h('button', { type: 'button', tabIndex: -1, 'aria-label': by < 0 ? `Less ${row.label}` : `More ${row.label}`, onclick: () => change(by) }, sign);
    const e = row.change
      ? h('div.row', null, h('span', null, row.label), h('span.value', null, arrow(-1, '−'), value, arrow(1, '+')))
      : h('button.row', { type: 'button', tabIndex: -1, onclick: () => row.press?.() }, h('span', null, row.label), h('span.value', null, value));
    if (row.tip) e.dataset.tip = '1';
    e.addEventListener('mouseenter', () => {
      this.at = this.rows.findIndex((r) => r.e === e);
      this.mark();
    });
    e.addEventListener('change-by', (o) => change((o as CustomEvent<number>).detail));
    this.rows.push({ e, row, say });
    return e;
  }

  private mark(): void {
    this.rows.forEach(({ e }, i) => e.classList.toggle('on', i === this.at));
    const tip = this.rows[this.at]?.row?.tip;
    this.tip.textContent = (typeof tip === 'function' ? tip() : tip) ?? '';
    this.rows[this.at]?.e.scrollIntoView({ block: 'nearest' });
  }

  /** One step of a choice, from arrow keys or a stick. */
  move(dx: number, dy: number): void {
    if (!this.open) return;
    if (dy !== 0) {
      this.at = (this.at + dy + this.rows.length) % this.rows.length;
      this.mark();
    } else if (dx !== 0) this.rows[this.at].e.dispatchEvent(new CustomEvent('change-by', { detail: dx }));
  }

  /** Enter, or the lowest button. */
  press(): void {
    const { row } = this.rows[this.at];
    if (!row) this.onGo();
    else if (row.press) row.press();
    else this.move(1, 0);
  }
}
