import type { Name } from '../content/mile/index.ts';
import { partAt } from '../content/city/index.ts';
import type { Group } from '../content/mile/index.ts';
import { Chart, GROUP_IDS, KINDS, type Found, type Here, type Pin, type Sheet } from './chart.ts';
import { h } from './dom.ts';

const [NEAR, WIDE] = [14, 0.085];
/** What the list calls the markers of the time trials, and their color there. */
const TRIALS = { name: 'Time Trials', color: '#efece3' };

/** What the list can show alone. */
type Kind = Group | 'trials';

/** Somebody on the map: where, and the way they look, in the game's radians. */
export interface You { x: number; z: number; yaw: number }

/** The large map: drag and zoom, names, shops by kind, and a card for what one picks. The game and the page that stands alone both show it. */
export class CityMap {
  readonly root = h('div.citymap', { hidden: true });
  chart: Sheet;
  you: You | null = null;
  /** Where the player wants to go. */
  mark: { x: number; z: number } | null = null;
  /** Where the time trials start. */
  pins: readonly Pin[] = [];
  /** What the button does with a place. Without it there is none. */
  onTravel: ((to: Found, roof: boolean) => void) | null = null;
  onMark: (to: { x: number; z: number } | null) => void = () => {};
  /** Pixels for each pixel of the layout, and how much larger words are. */
  ui = 1;
  private readonly canvas = h('canvas') as HTMLCanvasElement;
  private readonly side = h('div.strip');
  private readonly card = h('div.place');
  private readonly kinds = h('div.kinds');
  private readonly tag = h('div.tag', { hidden: true });
  private readonly foot: HTMLElement;
  private x = 0;
  private z = 0;
  private scale = 0.9;
  private picked: Found | null = null;
  private over: Found | null = null;
  private mouse: [number, number] | null = null;
  private held: { x: number; y: number; far: number } | null = null;
  private stale = true;
  /** What the list says about how many shops there are, in the order of its rows. */
  private said = '';
  /** With a controller, a cross in the middle picks. */
  private cross = false;

  constructor(from: Here | Sheet, foot: HTMLElement) {
    this.chart = typeof from === 'string' ? new Chart(from) : from;
    this.foot = h('footer', null, foot);
    this.side.append(h('h1', null, 'Map'), this.card, this.kinds, this.foot);
    this.root.append(this.canvas, this.side, this.tag);
    const { canvas } = this;
    canvas.addEventListener('pointerdown', (e) => {
      this.held = { x: e.clientX, y: e.clientY, far: 0 };
      try { canvas.setPointerCapture(e.pointerId); } catch { /* A press from a script has no pointer to hold on to. */ }
    });
    canvas.addEventListener('pointermove', (e) => {
      this.cross = false;
      this.mouse = this.place(e);
      if (this.held) {
        const k = this.density() / this.scale;
        this.x -= (e.clientX - this.held.x) * k;
        this.z -= (e.clientY - this.held.y) * k;
        this.held = { x: e.clientX, y: e.clientY, far: this.held.far + Math.abs(e.clientX - this.held.x) + Math.abs(e.clientY - this.held.y) };
      }
      this.point(e.clientX, e.clientY);
    });
    canvas.addEventListener('pointerup', (e) => {
      if (this.held && this.held.far < 6) this.pick(this.found(this.place(e)));
      this.held = null;
      this.stale = true;
    });
    canvas.addEventListener('pointerleave', () => { this.mouse = null; this.over = null; this.tag.hidden = true; });
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.zoom(Math.exp(-e.deltaY * 0.0016), this.place(e));
      this.point(e.clientX, e.clientY);
    }, { passive: false });
    addEventListener('resize', () => (this.stale = true));
    void document.fonts?.ready.then(() => (this.stale = true));
    this.list();
    this.tell();
  }

  /** Shows another place. */
  change(from: Here | Sheet): void {
    this.chart = typeof from === 'string' ? new Chart(from) : from;
    this.mark = this.picked = null;
    this.scale = (from === 'plaza' ? 5 : 0.9) * this.ui;
    this.list();
    this.tell();
  }
  legend(keys: HTMLElement): void {
    this.foot.replaceChildren(keys);
  }

  get open(): boolean { return !this.root.hidden; }

  /** Opens it over where the player is. */
  show(on: boolean): void {
    this.root.hidden = !on;
    this.stale = true;
    if (!on) return;
    if (this.you) [this.x, this.z] = [this.you.x, this.you.z];
    this.picked = null;
    this.list();
    this.tell();
  }
  look(x: number, z: number, scale = this.scale): void {
    [this.x, this.z, this.scale, this.stale] = [x, z, scale, true];
  }

  /** From a controller: the way the stick points, how the triggers zoom, and for how long. */
  steer(dx: number, dz: number, zoom: number, seconds: number): void {
    if (!dx && !dz && !zoom) return;
    this.cross = true;
    this.mouse = null;
    this.x += (dx * seconds * 620) / this.scale * this.ui;
    this.z += (dz * seconds * 620) / this.scale * this.ui;
    this.zoom(Math.exp(zoom * seconds * 1.7), [this.canvas.width / 2, this.canvas.height / 2]);
    this.point(0, 0);
  }
  /** What the controller's lowest button does: picks what is under the cross, then goes there. */
  press(): void {
    const f = this.found([this.canvas.width / 2, this.canvas.height / 2]);
    if (f && this.picked && f.name.en === this.picked.name.en && this.onTravel) this.onTravel(this.picked, false);
    else this.pick(f);
  }
  /** Sets or clears the way to what is picked, or to what is under the cross. */
  flag(): void {
    const f = this.picked ?? this.found([this.canvas.width / 2, this.canvas.height / 2]);
    if (f) this.point_to(f);
  }

  private density(): number { return this.canvas.width / Math.max(1, this.canvas.clientWidth); }
  private place(e: { clientX: number; clientY: number }): [number, number] {
    const r = this.canvas.getBoundingClientRect(), k = this.density();
    return [(e.clientX - r.left) * k, (e.clientY - r.top) * k];
  }
  /** The markers to show: all of them, unless one looks for a kind of shop. */
  private get trials(): readonly Pin[] { return this.chart.shown.size === 1 ? [] : this.pins; }
  private found([u, v]: readonly [number, number]): Found | null {
    const [x, z] = [this.x + (u - this.canvas.width / 2) / this.scale, this.z + (v - this.canvas.height / 2) / this.scale];
    const away = (p: Pin): number => Math.hypot(p.x - x, p.z - z) * this.scale;
    const pin = this.trials.toSorted((a, b) => away(a) - away(b))[0];
    if (!pin || away(pin) > 15 * this.density() * this.ui) return this.chart.at(x, z, this.scale);
    return { name: { en: pin.name, ja: 'タイムトライアル' }, what: pin.line, where: this.chart.street(pin.x, pin.z), district: partAt(pin.x, pin.z), x: pin.x, z: pin.z, pin };
  }
  private zoom(by: number, [u, v]: readonly [number, number]): void {
    // All of the city fits, on a small window too.
    const [x0, z0, x1, z1] = this.chart.bounds;
    const all = Math.min(this.canvas.width / (x1 - x0), this.canvas.height / (z1 - z0)) / 1.06;
    const next = Math.min(NEAR * this.ui, Math.max(Math.min(WIDE * this.ui, all), this.scale * by));
    const [a, b] = [u - this.canvas.width / 2, v - this.canvas.height / 2];
    this.x += a / this.scale - a / next;
    this.z += b / this.scale - b / next;
    this.scale = next;
    this.stale = true;
  }
  private point(cx: number, cy: number): void {
    const [x0, z0, x1, z1] = this.chart.bounds;
    this.x = Math.min(x1, Math.max(x0, this.x));
    this.z = Math.min(z1, Math.max(z0, this.z));
    this.stale = true;
    this.over = this.cross ? this.found([this.canvas.width / 2, this.canvas.height / 2]) : this.mouse && !(this.held && this.held.far > 6) ? this.found(this.mouse) : null;
    this.canvas.style.cursor = this.held ? 'grabbing' : this.over?.pin || this.over?.shop || this.over?.house ? 'pointer' : 'grab';
    this.tag.hidden = !this.over;
    if (!this.over) return;
    this.tag.replaceChildren(h('b', null, this.over.name.en), this.over.name.ja && ` ${this.over.name.ja}`, h('small', null, this.over.what));
    const r = this.canvas.getBoundingClientRect();
    const [x, y] = this.cross ? [r.left + r.width / 2, r.top + r.height / 2] : [cx, cy];
    this.tag.style.transform = `translate(${x + 18 > innerWidth - 260 * this.ui ? x - 18 - this.tag.offsetWidth * this.ui : x + 18}px, ${y + 16}px) scale(${this.ui})`;
  }

  private pick(f: Found | null): void {
    this.picked = f;
    this.stale = true;
    this.tell();
  }
  private point_to(f: Found): void {
    const same = this.mark && Math.hypot(this.mark.x - f.x, this.mark.z - f.z) < 1;
    this.mark = same ? null : { x: f.x, z: f.z };
    this.onMark(this.mark);
    this.stale = true;
    this.tell();
  }

  /** The card of what is picked. */
  private tell(): void {
    const f = this.picked;
    const both = (n: Name): string => (n.ja ? `${n.en}  ${n.ja}` : n.en);
    if (!f) return this.card.replaceChildren(h('p', null, this.chart.here === 'plaza' ? 'The plaza and the rooftop.' : 'Select a place to see details.'));
    const marked = this.mark && Math.hypot(this.mark.x - f.x, this.mark.z - f.z) < 1;
    this.card.replaceChildren(
      h('h2', null, f.name.en), f.name.ja && h('b', null, f.name.ja), h('p', null, f.what), f.pin ? h('p', null, f.pin.best) : '', h('p', null, f.where === f.district ? '' : both(f.where)), h('p', null, both(f.district)),
      h('div.do', null,
        this.onTravel && h('button.main', { onclick: () => this.onTravel!(f, false) }, 'Travel Here'),
        this.onTravel && f.roof !== undefined && h('button', { onclick: () => this.onTravel!(f, true) }, 'Travel to Roof'),
        this.you && h('button', { onclick: () => this.point_to(f) }, marked ? 'Clear Waypoint' : 'Set Waypoint')),
    );
  }

  /** The kinds of shops, each with its color and how many there are. */
  private list(): void {
    if (!this.chart.sorts) return this.kinds.replaceChildren();
    const row = (id: Kind, { name, color }: { name: string; color: string }, on: boolean, count?: number): HTMLElement => {
      const dot = h(`i.kind${id === 'trials' ? '.round' : ''}`);
      dot.style.background = on ? color : 'transparent';
      dot.style.borderColor = color;
      return h(`button.row${on ? '' : '.dim'}`, { onclick: () => this.only(id), 'aria-pressed': String(on) }, h('span', null, dot, name), h('span.value', null, count === undefined ? '' : String(count)));
    };
    this.kinds.replaceChildren(...(this.pins.length ? [row('trials', TRIALS, this.chart.shown.size !== 1, this.pins.length)] : []), ...GROUP_IDS.map((id) => row(id, KINDS[id], this.chart.shown.has(id))));
    this.said = '';
  }
  /** How many shops of each kind are in view. Where the map is too small to show them, it says nothing. */
  private tally(): void {
    const { canvas } = this;
    const many = this.chart.count(this.x, this.z, this.scale, canvas.width, canvas.height);
    const said = GROUP_IDS.map((id) => (many ? (many.get(id) ?? 0).toLocaleString('en-US') : ''));
    if (said.join() === this.said) return;
    this.said = said.join();
    const cells = [...this.kinds.querySelectorAll('.value')].slice(-GROUP_IDS.length);
    cells.forEach((cell, i) => (cell.textContent = said[i]));
  }
  /** The kind that is shown alone. */
  private get alone(): Kind | null {
    const { shown } = this.chart;
    return shown.size === 0 ? 'trials' : shown.size === 1 ? [...shown][0] : null;
  }
  /** Shows one kind alone, then all again. */
  only(id: Kind): void {
    this.chart.shown = this.alone === id ? new Set(GROUP_IDS) : new Set(id === 'trials' ? [] : [id]);
    this.chart.clear();
    this.stale = true;
    this.list();
  }
  /** The next kind alone, from a controller's cross. */
  turn(by: number): void {
    if (!this.chart.sorts) return;
    const { alone } = this;
    const all: Kind[] = this.pins.length ? ['trials', ...GROUP_IDS] : GROUP_IDS;
    const next = (alone ? all.indexOf(alone) : by > 0 ? -1 : all.length) + by;
    const kind = all[next] ?? alone;
    if (kind) this.only(kind);
  }

  /** Draws what changed. Call it once a frame while it's open. */
  draw(ui: number): void {
    if (!this.open) return;
    const { canvas } = this;
    if (ui !== this.ui) [this.scale, this.ui] = [(this.scale * ui) / this.ui, ui];
    const k = Math.min(2, devicePixelRatio);
    const [w, t] = [Math.round(canvas.clientWidth * k), Math.round(canvas.clientHeight * k)];
    if (w !== canvas.width || t !== canvas.height) [canvas.width, canvas.height, this.stale] = [w, t, true];
    if (!this.stale || !w) return;
    const c = canvas.getContext('2d')!;
    // A few tiles a frame, so that dragging never waits for them.
    this.stale = !this.chart.ground(c, this.x, this.z, this.scale, 0, w, t, 14);
    this.tally();
    this.chart.names(c, this.x, this.z, this.scale, w, t, 15 * k * ui, this.trials);
    const at = (x: number, z: number): [number, number] => [(x - this.x) * this.scale + w / 2, (z - this.z) * this.scale + t / 2];
    for (const p of this.trials) watch(c, at(p.x, p.z), 9 * k * ui, p.color);
    if (this.picked) ring(c, at(this.picked.x, this.picked.z), 11 * k * ui);
    if (this.mark) flag(c, at(this.mark.x, this.mark.z), 9 * k * ui);
    if (this.you) arrow(c, at(this.you.x, this.you.z), -this.you.yaw, 11 * k * ui);
    if (this.cross) {
      c.strokeStyle = '#efece3';
      c.lineWidth = 2 * k * ui;
      c.beginPath();
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        c.moveTo(w / 2 + a * 6 * k * ui, t / 2 + b * 6 * k * ui);
        c.lineTo(w / 2 + a * 16 * k * ui, t / 2 + b * 16 * k * ui);
      }
      c.stroke();
    }
  }
}

function ring(c: CanvasRenderingContext2D, [u, v]: [number, number], r: number): void {
  for (const [color, wide] of [['#08090b', r * 0.5], ['#ffd21a', r * 0.24]] as const) {
    c.strokeStyle = color;
    c.lineWidth = wide;
    c.beginPath();
    c.arc(u, v, r, 0, 7);
    c.stroke();
  }
}
/** Where one wants to go: a yellow diamond. */
export function flag(c: CanvasRenderingContext2D, [u, v]: readonly [number, number], r: number): void {
  c.beginPath();
  for (const [a, b] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) c.lineTo(u + a * r, v + b * r);
  c.closePath();
  c.lineWidth = r * 0.5;
  c.strokeStyle = '#08090b';
  c.stroke();
  c.fillStyle = '#ffd21a';
  c.fill();
}
/** A stopwatch: a time trial starts here. */
export function watch(c: CanvasRenderingContext2D, [u, v]: readonly [number, number], r: number, color: string): void {
  const shape = (wide: number): void => {
    c.beginPath();
    c.arc(u, v, r + wide, 0, 7);
    c.rect(u - r * 0.3 - wide, v - r * 1.45 - wide, r * 0.6 + wide * 2, r * 0.7 + wide);
    c.fill();
  };
  c.fillStyle = '#08090b';
  shape(r * 0.28);
  c.fillStyle = color;
  shape(0);
  c.strokeStyle = '#08090b';
  c.lineWidth = r * 0.28;
  c.lineCap = 'round';
  c.beginPath();
  for (const [a, b] of [[0, -0.55], [0, 0], [0.4, 0.3]]) c.lineTo(u + a * r, v + b * r);
  c.stroke();
}
/** The player, and the way they look. */
export function arrow(c: CanvasRenderingContext2D, [u, v]: readonly [number, number], turn: number, r: number): void {
  c.save();
  c.translate(u, v);
  c.rotate(turn);
  c.beginPath();
  for (const [a, b] of [[0, -1.15], [0.8, 0.9], [0, 0.45], [-0.8, 0.9]]) c.lineTo(a * r, b * r);
  c.closePath();
  c.lineJoin = 'round';
  c.lineWidth = r * 0.5;
  c.strokeStyle = '#08090b';
  c.stroke();
  c.fillStyle = '#efece3';
  c.fill();
  c.restore();
}
