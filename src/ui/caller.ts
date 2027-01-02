import { CALLERS, type Caller } from '../content/story.ts';
import type { Speech } from '../app/story.ts';
import { h } from './dom.ts';
import { ui } from './fit.ts';

/**
 * Who is talking, in the corner: a face against the light that nobody could describe to the police, and what they say.
 * The picture comes over the same line as the voice, so each has its own way of falling apart.
 */

/** Pixels of the picture, as it is drawn on the page before it is scaled up with everything else. */
const SIZE = 132;
/** Seconds until the picture stands, and until it is gone. */
const TUNE_IN = 0.5, TUNE_OUT = 0.28;

/** How bad the line is: rows that slip sideways, snow, lines over the picture, squares that stick, and a second picture beside the first. */
interface Fault { slip: number; snow: number; rows: number; blocks: number; double: number }
const FAULTS: Record<Caller, Fault> = {
  iris: { slip: 0.25, snow: 0.16, rows: 0.1, blocks: 0, double: 0 },
  mako: { slip: 0.9, snow: 0.1, rows: 0.34, blocks: 0, double: 0 },
  hato: { slip: 0.1, snow: 0.03, rows: 0, blocks: 1, double: 0 },
  unknown: { slip: 0, snow: 0.05, rows: 0, blocks: 0, double: 1 },
  // A perfect line. That is what is wrong with it.
  hale: { slip: 0, snow: 0, rows: 0, blocks: 0, double: 0 },
};

export class CallerView {
  readonly root = h('div.call', { hidden: true });
  private readonly canvas = h('canvas', { width: SIZE, height: SIZE }) as HTMLCanvasElement;
  private readonly paper = this.canvas.getContext('2d')!;
  private readonly name = h('b');
  private readonly ja = h('span', { lang: 'ja' });
  private readonly words = h('p', { 'aria-live': 'polite' });
  private readonly bars = h('div.bars', { hidden: true }, h('i.life'), h('i.focus'));
  private readonly faces = new Map<Caller, HTMLImageElement>();
  private readonly snow = snowfall();
  private who: Caller = 'iris';
  /** 0 is off the air, 1 is as good as the line gets. */
  private shown = 0;
  private on = false;
  private time = 0;
  /** How loud they are, smoothed, and until when a glitch lasts. */
  private loud = 0;
  private glitch = 0;
  private next = 1;
  private seed = 1;

  constructor() {
    this.root.append(this.canvas, h('div', null, h('h3', null, this.name, this.ja), this.bars, this.words));
  }

  /** The pictures, ahead of the first call. */
  load(): void {
    for (const who of Object.keys(CALLERS) as Caller[]) {
      const face = new Image();
      face.src = new URL(`calls/${who}.webp`, document.baseURI).href;
      this.faces.set(who, face);
    }
  }

  say({ who, say, opens }: Speech, subtitles: boolean): void {
    if (who !== this.who || !this.on) this.shown = Math.min(this.shown, 0.15);
    else if (opens) this.glitch = 0.16;
    this.who = who;
    this.on = true;
    this.root.hidden = false;
    this.root.dataset.who = who;
    this.name.textContent = CALLERS[who].name;
    this.ja.textContent = CALLERS[who].ja;
    this.words.textContent = say;
    this.words.hidden = !subtitles;
  }

  quiet(): void {
    this.on = false;
    if (this.foe) this.words.hidden = true;
  }

  /** Who stands against you stays in the corner, with what is left of them: health, and the focus their powers cost. */
  private foe: { health: number; focus: number; spent: boolean } | null = null;
  fights(foe: CallerView['foe']): void {
    if (foe && !this.foe) this.say({ id: '', call: '', who: 'mako', say: '', opens: false, urgent: false }, false);
    this.bars.hidden = !foe;
    this.foe = foe;
    if (!foe) return;
    const [life, focus] = this.bars.children as unknown as HTMLElement[];
    life.style.width = `${(Math.max(0, Math.min(1, foe.health)) * 100).toFixed(1)}%`;
    focus.style.width = `${(Math.max(0, foe.focus) * 100).toFixed(1)}%`;
    this.root.classList.toggle('spent', foe.spent);
  }

  /** `loud` is the voice right now, 0 to 1. `much` 0 to 1 is how far the picture falls apart. Hidden under menus. */
  update(dt: number, loud: number, much: number, visible: boolean): void {
    const on = this.on || this.foe !== null;
    if (this.root.hidden && !on) return;
    // The picture goes with whoever is in it.
    if (this.foe) much += (1 - this.foe.health) * 2.4;
    this.root.classList.toggle('under', !visible);
    this.time += dt;
    this.shown = Math.max(0, Math.min(1, this.shown + (on ? dt / TUNE_IN : -dt / TUNE_OUT)));
    if (this.shown === 0 && !on) return void (this.root.hidden = true);
    this.root.style.opacity = String(Math.min(1, this.shown * 2.5));
    this.loud += (loud - this.loud) * (1 - Math.exp(-dt * (loud > this.loud ? 30 : 9)));
    this.glitch -= dt;
    this.next -= dt;
    if (this.next < 0) {
      this.glitch = 0.06 + this.dice() * 0.14;
      this.next = 0.7 + this.dice() * 2.6;
    }
    this.draw(much);
  }

  private dice(): number {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  private draw(much: number): void {
    const { paper: p, who, shown, time, loud } = this, n = Math.round(SIZE * Math.min(3, ui * devicePixelRatio));
    if (this.canvas.width !== n) this.canvas.width = this.canvas.height = n;
    const face = this.faces.get(who), fault = FAULTS[who], bad = this.glitch > 0 ? 1 : 0, off = 1 - shown;
    p.globalAlpha = 1;
    p.globalCompositeOperation = 'source-over';
    p.fillStyle = '#050607';
    p.fillRect(0, 0, n, n);
    if (!face?.complete || face.naturalWidth === 0) return;
    const w = face.naturalWidth;
    // They breathe, a little, and come nearer as they speak.
    const zoom = 1.05 + Math.sin(time * 0.9) * 0.008 + loud * 0.012 + (who === 'unknown' ? 0.05 * Math.sin(time * 0.31) : 0), from = (w - w / zoom) / 2, span = w / zoom;
    p.filter = `brightness(${(0.84 + loud * 0.34 - off * 0.3).toFixed(2)})`;
    const rows = 22, slip = (fault.slip * much * (0.12 + bad) + off * 1.6) * n * 0.05;
    if (slip > 0.2) for (let i = 0; i < rows; i++) {
      const dx = (this.dice() - 0.5) * 2 * slip * (this.dice() < 0.35 + off ? 1 : 0.06);
      p.drawImage(face, from, from + (span * i) / rows, span, span / rows, dx, Math.floor((n * i) / rows), n, Math.ceil(n / rows));
    } else p.drawImage(face, from, from, span, span, 0, 0, n, n);
    if (fault.double * much > 0) {
      // Somebody stands where they stand.
      const far = n * (0.012 + 0.03 * loud + bad * 0.03) * much;
      p.globalCompositeOperation = 'lighten';
      for (const side of [-1, 1]) {
        p.globalAlpha = 0.5;
        p.drawImage(face, from, from, span, span, side * far, Math.sin(time * 2.1 + side) * far * 0.4, n, n);
      }
    }
    p.filter = 'none';
    p.globalCompositeOperation = 'source-over';
    p.globalAlpha = 1;
    if (fault.blocks * much > 0 && (bad || off > 0.1)) for (let i = 0; i < 9; i++) {
      // Squares that come from elsewhere in the picture, as when a phone loses its tower.
      const s = n / 8, [x, y, u, v] = [this.dice(), this.dice(), this.dice(), this.dice()].map((r) => Math.floor(r * 8));
      p.drawImage(face, (u * w) / 8, (v * w) / 8, w / 8, w / 8, x * s, y * s, s * (1 + Math.floor(this.dice() * 2)), s);
    }
    if (fault.rows * much > 0) {
      p.fillStyle = `rgb(0 0 0 / ${fault.rows * much})`;
      const step = n / 44;
      for (let y = (time * 9 * step) % (step * 2) - step * 2; y < n; y += step * 2) p.fillRect(0, y, n, step);
    }
    const snow = Math.min(0.9, fault.snow * much * (1 + bad) + off * 0.9);
    if (snow > 0.01) {
      p.globalAlpha = snow;
      p.globalCompositeOperation = 'screen';
      p.drawImage(this.snow, -this.dice() * n, -this.dice() * n, n * 2, n * 2);
      p.globalAlpha = 1;
      p.globalCompositeOperation = 'source-over';
    }
  }
}

/** Gray noise, made once. */
function snowfall(): HTMLCanvasElement {
  const size = 128, c = h('canvas', { width: size, height: size }) as HTMLCanvasElement, p = c.getContext('2d')!, d = p.createImageData(size, size);
  let dice = 5;
  for (let i = 0; i < d.data.length; i += 4) {
    dice = (Math.imul(dice, 1664525) + 1013904223) >>> 0;
    const v = (dice >>> 24) ** 2 / 340;
    d.data.set([v, v, v, 255], i);
  }
  p.putImageData(d, 0, 0);
  return c;
}
