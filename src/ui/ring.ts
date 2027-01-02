import type { Lit } from '../app/casts.ts';
import { h } from './dom.ts';
import { prompt, type Action, type Device } from './prompts.ts';

/** A wheel of things to choose from, around the middle of the screen. The mouse points, and letting go chooses. */

/** In the wheel's own pixels. */
const SIZE = 480, OUT = 226, IN = 104, GAP = 0.022;
/** How far from the middle the mouse has to go before it means anything, from 0 to 1. */
const DEAD = 0.28;
const SVG = 'http://www.w3.org/2000/svg';

export type Slice = Pick<Lit, 'name' | 'known'> & { color?: string; action?: Action };

export class Ring {
  readonly root = h('div.ring', { hidden: true });
  private slices: readonly Slice[] = [];
  private wedges: SVGPathElement[] = [];
  private names: HTMLElement[] = [];
  private readonly middle = h('div.hub');
  private readonly needle = h('i.needle');
  private at = -1;
  private start = -1;
  private device: Device = 'keys';

  get open(): boolean {
    return !this.root.hidden;
  }

  /** `at` is what is chosen now. */
  show(slices: readonly Slice[], at: number, device: Device): void {
    this.slices = slices;
    this.start = at;
    this.device = device;
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', `${-SIZE / 2} ${-SIZE / 2} ${SIZE} ${SIZE}`);
    const turn = (Math.PI * 2) / slices.length;
    this.wedges = slices.map((s, i) => {
      const [a, b] = [(i - 0.5) * turn - Math.PI / 2 + GAP, (i + 0.5) * turn - Math.PI / 2 - GAP];
      const on = (r: number, t: number): string => `${(Math.cos(t) * r).toFixed(1)} ${(Math.sin(t) * r).toFixed(1)}`;
      const far = turn > Math.PI ? 1 : 0;
      const path = document.createElementNS(SVG, 'path');
      path.setAttribute('d', `M${on(OUT, a)}A${OUT} ${OUT} 0 ${far} 1 ${on(OUT, b)}L${on(IN, b)}A${IN} ${IN} 0 ${far} 0 ${on(IN, a)}Z`);
      path.style.setProperty('--kind', s.color ?? 'var(--paper)');
      if (!s.known) path.classList.add('off');
      svg.append(path);
      return path;
    });
    this.names = slices.map((s, i) => {
      const t = i * turn - Math.PI / 2, r = (OUT + IN) / 2;
      const e = h(s.known ? 'span' : 'span.off', null, s.action ? prompt(s.action, device) : null, h('b', null, s.name));
      e.style.left = `${SIZE / 2 + Math.cos(t) * r}px`;
      e.style.top = `${SIZE / 2 + Math.sin(t) * r}px`;
      return e;
    });
    this.root.replaceChildren(svg, ...this.names, this.middle, this.needle);
    this.root.hidden = false;
    this.at = -2;
    this.point(0, 0);
  }

  /** Where the mouse points, from -1 to 1. True when that is another slice than before. */
  point(x: number, y: number): boolean {
    const l = Math.hypot(x, y), many = this.slices.length;
    // At rest it would stand in the middle of the words.
    this.needle.hidden = l < DEAD;
    this.needle.style.transform = `translate(${x * IN * 0.86}px, ${y * IN * 0.86}px)`;
    const to = l < DEAD ? this.start : (Math.round((Math.atan2(y, x) + Math.PI / 2) / ((Math.PI * 2) / many)) + many) % many;
    if (to === this.at) return false;
    const moved = this.at !== -2;
    this.at = to;
    this.wedges.forEach((e, i) => e.classList.toggle('on', i === to));
    this.names.forEach((e, i) => e.classList.toggle('on', i === to));
    const s = this.slices[to] as Slice | undefined;
    this.middle.replaceChildren(...(s ? [h('b', null, s.name), h('p', null, ...(s.known ? (s.action ? [prompt('quick', this.device), 'Quick Cast'] : []) : ['Locked']))] : []));
    return moved;
  }

  /** What was chosen, or -1 for nothing new or something you don't have yet. */
  close(): number {
    this.root.hidden = true;
    return this.at >= 0 && this.slices[this.at].known ? this.at : -1;
  }
}
