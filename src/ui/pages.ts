import { GROUPS, SETTINGS, settle, within, type Group, type Setting, type SettingName, type Settings } from '../app/settings.ts';
import { NAME } from '../content/name.ts';
import { h } from './dom.ts';
import { ACTIONS, keycap, padcap, prompt, sentence, SHARED, type Action, type Device } from './prompts.ts';

/** The controls page, in the groups a player looks for. The wording follows `docs/WRITING.md`. */
export const CONTROLS: [string, [Action, string][]][] = [
  ['Movement', [['jump', 'Jump / Climb'], ['sprint', 'Sprint'], ['dash', 'Dash'], ['crouch', 'Crouch'], ['use', 'Interact']]],
  ['Powers', [['spike', 'Spike'], ['listen', 'Listen'], ['left', 'Left Hand Power'], ['right', 'Right Hand Power'], ['pour', 'Stream'], ['lift', 'Lift'], ['orb', 'Black Hole (Hold for Meteors)'], ['slam', 'Ground Slam'], ['quick', 'Quick Cast'], ['ring', 'Choose Quick Cast (Hold)'], ['next', 'Switch Mode'], ['system', 'Next Power Set']]],
  ['Weapons', [['gun', 'Draw Weapon (Hold to Choose)'], ['load', 'Reload']]],
  ['Menus', [['pause', 'Pause'], ['map', 'Map'], ['lab', 'Debug Menu'], ['teach', 'Start / Skip Tutorial'], ['skip', 'Next Music Track'], ['earlier', 'Previous Time of Day'], ['later', 'Next Time of Day'], ['clip', 'Save Clip (Last 5 s)'], ['note', 'Add Feedback Note'], ['god', 'God Mode'], ['freeze', 'Freeze Time']]],
];

/** What some of them do with the basic powers. Those with no words have nothing to do then. */
const BASIC: Partial<Record<Action, string>> = { spike: 'Strike', listen: 'Bullet Time', left: 'Stop Bullets / Lift', right: 'Burst (Hold to Stream)', next: '', system: '' };
/** What the picture of the keys already says. */
const PICTURED: ReadonlySet<Action> = new Set<Action>(['spike', 'listen', 'left', 'right', 'pour', 'lift', 'orb', 'slam']);

/** What the lines in the world mean. */
const LEGEND = (): HTMLElement => h('p.legend', null, h('i.gaze'), 'Line of Sight', h('i.gun'), 'Weapon Aim', h('i.wire'), 'Your Link');

/** One line of a page: a name and something to change, or something to do. */
export interface Row {
  label: string;
  /** What it's set to. Without it the row is a thing to press. */
  value?: () => string;
  /** How full its bar is, from 0 to 1, for a row that is a number. */
  fill?: () => number;
  /** Where something changes along the bar, from 0 to 1, and the bar's color. */
  notch?: number;
  color?: number;
  /** Not there yet, and drawn paler. */
  faint?: boolean;
  /** One step up or down. */
  change?: (by: number) => void;
  press?: () => void;
  /** The description line. */
  tip?: string | (() => string);
  /** A heading above this row, which starts a group. */
  head?: string;
  /** Only there while a controller is in use. */
  pad?: boolean;
  /** Opens another page, and shows it with an arrow. */
  opens?: boolean;
}
/** The pages a player can be on. Settings and controls lie one level below the title and the pause. */
export type Page = 'title' | 'pause' | 'settings' | 'controls' | 'lab' | 'clip' | 'map' | 'powers' | 'over';
const BELOW: readonly Page[] = ['settings', 'controls', 'powers'];
/** The name of the row that leads to each of them. */
const NAMED: Partial<Record<Page, string>> = { settings: 'Settings', controls: 'Controls', powers: 'Powers' };

/** What the page of a clip shows: the picture, the one thing to do with it, and the rest. */
export interface Film { picture: Node; words?: Node; main: Row; rows: Row[]; note: string }

/** The panel on the left: the title, the pause menu, settings, controls, or the debug menu. */
export class Pages {
  readonly root = h('div');
  /** A choice was made that the game has to act on. */
  onGo: () => void = () => {};
  onSet: () => void = () => {};
  /** What the game adds to the pause menu, such as notes that are waiting. */
  extra: () => Row[] = () => [];
  /** What the title offers below its button. */
  first: Row[] = [];
  /** The way out of the program, at the end of the title and the pause menu. A page in a browser has none. */
  out: Row | null = null;
  /** Says which controller is there, above its settings. */
  plugged: Row | null = null;
  /** What the debug menu offers. */
  tools: () => Row[] = () => [];
  /** The track that plays, below how loud it is. */
  song: Row | null = null;
  /** Restarts, first below the button to resume. No key does it, so nobody does it by accident. */
  again: Row | null = null;
  /** Opens the map, from the pause menu. */
  map: Row | null = null;
  /** How far the powers have grown, in tabs. */
  growth: { tabs: readonly string[]; rows: (tab: number) => Row[] } | null = null;
  private sheet = 0;
  film: Film | null = null;
  /** What knocked you out, for the last page. */
  cause = '';
  device: Device = 'keys';
  /** The keys with the powers on them, for the page of controls. Set by the game. */
  picture: () => HTMLElement | null = () => null;
  open: Page | null = null;
  /** The tab of the settings page. */
  tab: Group = GROUPS[0];
  /** Where Back leads from settings and controls. */
  private above: Page = 'pause';
  private readonly settings: Settings;
  private at = 0;
  private rows: { e: HTMLElement; row?: Row; say?: () => void }[] = [];
  private tip = h('p.tip');

  constructor(settings: Settings) {
    this.settings = settings;
  }

  /** The page at the top of the stack: the title while its settings are open. */
  get base(): Page | null {
    return this.open && BELOW.includes(this.open) ? this.above : this.open;
  }

  show(page: Page | null, message = ''): void {
    if (page !== this.open) {
      if (page && BELOW.includes(page) && this.open && !BELOW.includes(this.open)) this.above = this.open;
      // The first thing to change, not the way back.
      this.at = page === 'lab' || page === 'settings' || page === 'powers' ? 1 : 0;
    }
    this.open = page;
    this.draw(message);
  }

  /** One level up. False when there is none, and the game should go on. */
  back(): boolean {
    if (!this.open || !BELOW.includes(this.open)) return false;
    const from = this.open;
    this.show(this.above);
    // Back on the row that led there.
    const row = this.rows.findIndex((r) => r.row?.label === NAMED[from]);
    if (row >= 0) this.at = row;
    this.mark();
    return true;
  }

  /** The next tab, from Q and E or the shoulder buttons. */
  turn(by: number): void {
    if (this.open === 'powers' && this.growth) {
      this.sheet = (this.sheet + by + this.growth.tabs.length) % this.growth.tabs.length;
      this.at = 1;
      return this.draw();
    }
    if (this.open !== 'settings') return;
    this.tab = GROUPS[(GROUPS.indexOf(this.tab) + by + GROUPS.length) % GROUPS.length];
    this.at = 1;
    this.draw();
  }

  draw(message = ''): void {
    // Whoever is typing goes on typing, also when the song changes meanwhile.
    const typing = document.activeElement;
    this.fill(message);
    if (typing instanceof HTMLTextAreaElement && !typing.disabled && this.root.contains(typing)) typing.focus();
  }

  private fill(message: string): void {
    this.rows = [];
    const { open } = this;
    // The map draws itself: src/ui/citymap.ts.
    if (!open || open === 'map') return this.root.replaceChildren();
    const note = message ? h('p.small', null, message) : null;
    const list = (rows: Row[]): HTMLElement => h('div.rows', null, ...rows.flatMap((row) => (row.head ? [h('h2', null, row.head), this.row(row)] : [this.row(row)])));
    const main = (label: string, press: () => void): HTMLElement => {
      const button = h('button.main', { onclick: press, type: 'button' }, label);
      this.rows.push({ e: button, row: { label, press } });
      return button;
    };
    const out = this.out ? [this.out] : [];
    const to = (label: string, page: Page): Row => ({ label, opens: true, press: () => this.show(page) });
    if (open === 'over') {
      this.root.replaceChildren(h('section.over', null, h('h1', null, 'Connection Lost'), h('p', null, this.cause), main('Reconnect', () => this.onGo()), this.foot()));
    } else if (open === 'clip' && this.film) {
      const { picture, words, main: first, rows, note: says } = this.film;
      this.root.replaceChildren(h('section.strip.clip', null, h('h1', null, 'Clip'), picture, words ?? null, main(first.label, () => first.press?.()), h('p.small', null, says), list(rows.filter((row) => !row.pad || this.device !== 'keys')), this.foot(false)));
    } else if (open === 'title') {
      this.root.replaceChildren(h('section.strip.title', null, h('h1', null, NAME), main('Play', () => this.onGo()), note, list([...this.first, to('Settings', 'settings'), to('Controls', 'controls'), ...out]), this.foot()));
    } else if (open === 'pause') {
      const rows = [...(this.map ? [this.map] : []), ...(this.growth ? [to('Powers', 'powers')] : []), ...(this.again ? [this.again] : []), to('Settings', 'settings'), to('Controls', 'controls'), to('Debug Menu', 'lab'), ...this.extra(), ...out];
      this.root.replaceChildren(h('section.strip', null, h('h1', null, 'Paused'), main('Resume', () => this.onGo()), note, list(rows), this.foot()));
    } else if (open === 'lab') {
      this.root.replaceChildren(h('section.strip.lab', null, h('h1', null, 'Debug Menu'), main('Resume', () => this.onGo()), note, list(this.tools()), this.foot(true)));
    } else if (open === 'powers' && this.growth) {
      this.root.replaceChildren(h('section.strip.wide.powers', null, this.up(), h('h1', null, 'Powers'), this.tabs(this.growth.tabs, this.sheet), list(this.growth.rows(this.sheet)), this.foot()));
    } else if (open === 'settings') {
      const tabs = this.tabs(GROUPS, GROUPS.indexOf(this.tab));
      const names = (Object.keys(SETTINGS) as SettingName[]).filter((name) => (SETTINGS[name] as Setting).group === this.tab);
      const rows = names.flatMap((name) => (name === 'music' && this.song ? [this.setting(name), this.song] : [this.setting(name)]));
      if (this.tab === 'Controls' && this.plugged) rows.unshift(this.plugged);
      rows.push({ label: 'Reset to Defaults', press: () => this.reset(names), tip: `Restores every ${this.tab} setting.` });
      this.root.replaceChildren(h('section.strip.wide', null, this.up(), h('h1', null, 'Settings'), tabs, list(rows), this.foot(true)));
    } else {
      // With the basic powers some buttons do something else, and some do nothing.
      const named = (action: Action, words: string): string => (this.settings.powers === 0 ? BASIC[action] ?? words : words);
      const picture = this.device === 'keys' ? this.picture() : null;
      const there = (action: Action): boolean => (this.device === 'keys' ? !(picture && PICTURED.has(action)) : ACTIONS[action][1] !== null && !SHARED.has(action));
      const shown = CONTROLS.map(([group, actions]) => [group, actions.map(([action, words]): [Action, string] => [action, named(action, words)]).filter(([action, words]) => words && there(action))] as const).filter(([, actions]) => actions.length > 0);
      // One grid for all of them, so that the keys of every group stand in the same two columns.
      const keys = h('div.keys', null, ...shown.flatMap(([group, actions], i) => {
        const cells = [...(i === 0 ? this.sticks() : []), ...actions.flatMap(([action, words]) => [h('span.cap', null, prompt(action, this.device)), h('span', null, words)])];
        // An odd number leaves half a line open, and the next heading starts a new one anyway.
        return [h('h2', null, group), group === 'Powers' ? picture : null, ...cells].filter((e) => e !== null);
      }));
      this.root.replaceChildren(h('section.strip.wide', null, this.up(), h('h1', null, 'Controls'), keys, h('h2', null, 'World Markers'), LEGEND(), this.foot()));
    }
    this.at = Math.max(0, Math.min(this.at, this.rows.length - 1));
    this.mark();
  }

  private tabs(names: readonly string[], on: number): HTMLElement {
    return h('nav.tabs', null, ...this.shoulders(0), ...names.map((name, i) => h(i === on ? 'button.on' : 'button', { type: 'button', tabIndex: -1, onclick: () => this.turn(i - on) }, name)), ...this.shoulders(1));
  }

  /** The way back, above the heading of a page one level down. */
  private up(): HTMLElement {
    const press = (): void => void this.back();
    const e = h('button.back', { type: 'button', tabIndex: -1, onclick: press }, 'Back');
    this.rows.push({ e, row: { label: 'Back', press } });
    return e;
  }

  /** Walking and looking, which have no single key. */
  private sticks(): Node[] {
    const keys = this.device === 'keys';
    const caps = (...names: string[]): HTMLElement => h('span.cap', null, ...names.map(keycap));
    return [keys ? caps('W', 'A', 'S', 'D') : caps('Left Stick'), h('span', null, 'Move'), keys ? caps('Mouse') : caps('Right Stick'), h('span', null, 'Look')];
  }

  /** The buttons that go through the tabs, on either side of them. */
  private shoulders(side: 0 | 1): HTMLElement[] {
    return [this.device === 'keys' ? keycap(side ? 'E' : 'Q') : padcap(side ? 'rb' : 'lb', this.device)];
  }

  /** The foot of every page, which stays in view: what the marked row does, and which buttons work the menu. */
  private foot(changes?: boolean): HTMLElement {
    return h('footer', null, this.tip, changes === undefined || changes ? this.keys(changes ?? false) : null);
  }

  private keys(changes: boolean): HTMLElement {
    const pad = this.device === 'keys' ? null : this.device;
    const one = (caps: HTMLElement[], words: string): HTMLElement => h('span', null, ...caps, words);
    return h('p.nav', null,
      this.open === 'over' ? null : one(pad ? [padcap('up', pad), padcap('down', pad)] : [keycap('↑'), keycap('↓')], 'Navigate'),
      changes ? one(pad ? [padcap('left', pad), padcap('right', pad)] : [keycap('←'), keycap('→')], 'Adjust') : null,
      one([pad ? padcap('south', pad) : keycap('Enter')], 'Select'),
      this.open === 'title' || this.open === 'over' ? null : one([pad ? padcap('east', pad) : keycap('Esc')], this.open === 'pause' || this.open === 'lab' ? 'Resume' : 'Back'),
    );
  }

  private setting(name: SettingName): Row {
    const s: Setting = SETTINGS[name];
    const { levels } = s;
    return {
      label: s.label, tip: s.tip,
      value: () => {
        const v = this.settings[name];
        return 'min' in levels ? `${v}${levels.unit ?? ''}` : levels[v];
      },
      fill: 'min' in levels ? () => (this.settings[name] - levels.min) / (levels.max - levels.min) : undefined,
      change: (by) => {
        this.settings[name] = within(name, this.settings[name] + by * ('min' in levels ? levels.step : 1));
        settle(this.settings, name);
        this.onSet();
      },
    };
  }

  private reset(names: SettingName[]): void {
    for (const name of names) this.settings[name] = SETTINGS[name].start;
    settle(this.settings, names[0]);
    this.onSet();
    this.draw();
  }

  private row(row: Row): HTMLElement {
    const value = h('span');
    const bar = row.fill ? h('i') : null;
    const meter = bar ? h('span.bar', row.color === undefined ? null : { style: `--kind: #${row.color.toString(16).padStart(6, '0')}` }, bar, row.notch === undefined ? null : h('em', { style: `left: ${row.notch * 100}%` })) : null;
    const say = (): void => {
      value.textContent = row.value?.() ?? '';
      if (bar) bar.style.width = `${Math.round(row.fill!() * 100)}%`;
    };
    say();
    const change = (by: number): void => {
      row.change?.(by);
      // One choice can move another.
      for (const r of this.rows) r.say?.();
      this.mark();
    };
    const arrow = (by: number): HTMLElement => h('button', { type: 'button', tabIndex: -1, 'aria-label': `${by < 0 ? 'Previous' : 'Next'} ${row.label}`, onclick: () => change(by) }, by < 0 ? '‹' : '›');
    const e = row.change
      ? h(bar ? 'div.row.range' : 'div.row', null, h('span', null, row.label), h('span.value', null, arrow(-1), meter, value, arrow(1)))
      : h(row.opens ? 'button.row.opens' : 'button.row', { type: 'button', tabIndex: -1, onclick: () => row.press?.() }, h('span', null, row.label), h('span.value', null, meter, value));
    if (row.faint) e.classList.add('faint');
    if (!row.press && !row.change) e.classList.add('still');
    e.addEventListener('mouseenter', () => {
      // A page that opens under a mouse nobody holds is no choice.
      if (this.device !== 'keys') return;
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
    this.tip.replaceChildren(...sentence((typeof tip === 'function' ? tip() : tip) ?? '', this.device));
    this.rows[this.at]?.e.scrollIntoView({ block: 'nearest' });
  }

  /** One step of a choice, from arrow keys or a stick. */
  move(dx: number, dy: number): void {
    if (!this.open || this.rows.length === 0) return;
    // A page with nothing to choose from scrolls instead.
    if (dy !== 0 && this.rows.length === 1) this.root.querySelector('.strip')?.scrollBy({ top: dy * 120, behavior: 'smooth' });
    else if (dy !== 0) {
      this.at = (this.at + dy + this.rows.length) % this.rows.length;
      this.mark();
    } else if (dx !== 0) this.rows[this.at].e.dispatchEvent(new CustomEvent('change-by', { detail: dx }));
  }

  /** Enter, or the lowest button. */
  press(): void {
    const row = this.rows[this.at]?.row;
    if (!row) return;
    if (row.press) row.press();
    else this.move(1, 0);
  }
}
