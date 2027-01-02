import type { Player } from '../sim/player.ts';
import { h } from './dom.ts';

/**
 * A small find for whoever flies fast: hold Sprint in the air for a moment, and what a pilot reads fades in beside the
 * minimap. Speed in knots on the left, altitude in feet on the right with a bar for climbing, the heading on top, and
 * between them the horizon, tipped as far as you lean. Nothing in the game mentions it, and nobody needs it.
 */
const WIDE = 210, HIGH = 190;
const DEG = 180 / Math.PI;
const KNOTS = 1.9438, FEET = 3.2808;
/** How long you have to fly fast before it shows, and how long it stays after, in seconds. */
const AFTER = 0.8, STAYS = 2.5;
/** It never gets as strong as what you need to read. */
const FAINT = 0.72;
const LIGHT = '#eef2f5', DARK = 'rgb(8 9 11 / 0.72)';

export interface Reading { knots: number; feet: number; /** 0 is north, 90 east. */ heading: number; /** Feet a minute. */ climb: number }
export function read(p: Pick<Player, 'y' | 'vx' | 'vy' | 'vz'>, yaw: number): Reading {
  const heading = (((-yaw * DEG) % 360) + 360) % 360;
  return { knots: Math.hypot(p.vx, p.vy, p.vz) * KNOTS, feet: p.y * FEET, heading, climb: p.vy * FEET * 60 };
}

export class Gauges {
  readonly root = h('div.gauges');
  private readonly canvas = h('canvas') as HTMLCanvasElement;
  private shown = 0;
  /** How long you have flown fast, and how long it stays from now. */
  private fast = 0;
  private stays = 0;
  /** What pulls on you, in g, and the speed it's worked out from. */
  private load = 1;
  private before: [number, number, number] | null = null;

  constructor() {
    this.root.append(this.canvas);
  }

  /** `bank` is how far you lean, right positive. */
  update(p: Player, yaw: number, pitch: number, bank: number, on: boolean, ui: number, seconds: number): void {
    this.fast = p.flying && p.running ? this.fast + seconds : 0;
    this.stays = !p.flying ? 0 : this.fast > AFTER ? STAYS : Math.max(0, this.stays - seconds);
    this.shown = on ? Math.max(0, Math.min(1, this.shown + (this.stays > 0 ? seconds : -seconds) / 0.5)) : 0;
    this.root.hidden = this.shown === 0;
    if (seconds > 0) {
      const was = this.before ?? [p.vx, p.vy, p.vz];
      const pull = Math.hypot(p.vx - was[0], p.vy - was[1] + 9.81 * seconds, p.vz - was[2]) / (9.81 * seconds);
      this.load += (Math.min(9.9, pull) - this.load) * (1 - Math.exp(-seconds * 4));
      this.before = [p.vx, p.vy, p.vz];
    }
    if (this.shown === 0) return;
    this.root.style.opacity = String(this.shown * FAINT);
    this.draw(read(p, yaw), p, yaw, pitch, bank, ui);
  }

  private draw(now: Reading, p: Player, yaw: number, pitch: number, bank: number, ui: number): void {
    const k = ui * Math.min(2, devicePixelRatio);
    const [w, t] = [Math.round(WIDE * k), Math.round(HIGH * k)];
    const { canvas } = this;
    if (canvas.width !== w || canvas.height !== t) [canvas.width, canvas.height] = [w, t];
    const c = canvas.getContext('2d')!;
    c.setTransform(k, 0, 0, k, 0, 0);
    c.clearRect(0, 0, WIDE, HIGH);
    c.lineCap = 'round';
    c.textBaseline = 'middle';
    // Everything once dark and wide, so that it also reads in front of a lit window, and then light.
    const lines = (thick: number, ...list: [number, number, number, number][]): void => {
      c.beginPath();
      for (const [a, b, d, e] of list) { c.moveTo(a, b); c.lineTo(d, e); }
      stroke(thick);
    };
    const stroke = (thick: number): void => {
      c.strokeStyle = DARK;
      c.lineWidth = thick + 2.6;
      c.stroke();
      c.strokeStyle = LIGHT;
      c.lineWidth = thick;
      c.stroke();
    };
    const text = (what: string, x: number, y: number, size: number, align: CanvasTextAlign, heavy = 650): void => {
      c.font = `${heavy} ${size}px 'Schibsted Grotesk Variable', sans-serif`;
      c.textAlign = align;
      c.lineJoin = 'round';
      c.strokeStyle = DARK;
      c.lineWidth = 3.2;
      c.strokeText(what, x, y);
      c.fillStyle = LIGHT;
      c.fillText(what, x, y);
    };
    const within = (x: number, y: number, wide: number, high: number, paint: () => void): void => {
      c.save();
      c.beginPath();
      c.rect(x, y, wide, high);
      c.clip();
      paint();
      c.restore();
    };

    // A tape: `x` is its line, `way` the side its numbers are on. The one you have now stands in a frame in the middle.
    const [top, mid, low] = [34, 101, 168];
    const tape = (x: number, way: 1 | -1, value: number, each: number, long: number, px: number): void => {
      lines(1.4, [x, top, x, low]);
      for (const [y0, y1] of [[top - 6, mid - 15], [mid + 15, low + 6]]) within(way < 0 ? 0 : x - 4, y0, way < 0 ? x + 4 : WIDE, y1 - y0, () => {
        const first = Math.ceil((value - (low - mid) / px) / each) * each;
        for (let v = Math.max(0, first); v <= value + (mid - top) / px; v += each) {
          const y = mid - (v - value) * px, big = Math.round(v / each) % long === 0;
          lines(1.4, [x, y, x + way * (big ? 8 : 4.5), y]);
          if (big && Math.abs(y - mid) > 20) text(v.toLocaleString('en-US'), x + way * 12, y, 12, way < 0 ? 'right' : 'left');
        }
      });
      c.beginPath();
      c.moveTo(x - way * 1, mid);
      for (const [a, b] of [[7, -12], [way < 0 ? 43 : 52, -12], [way < 0 ? 43 : 52, 12], [7, 12]]) c.lineTo(x + way * a, mid + b);
      c.closePath();
      c.fillStyle = 'rgb(8 9 11 / 0.55)';
      c.fill();
      stroke(1.6);
      text(Math.max(0, Math.round(value)).toLocaleString('en-US'), x + way * (way < 0 ? 39 : 48), mid + 0.5, 16, way < 0 ? 'left' : 'right', 800);
    };
    const [left, right] = [46, 156], cx = (left + right) / 2;
    tape(left, -1, now.knots, 5, 4, 1.7);
    tape(right, 1, now.feet, 20, 5, 0.34);
    text('KT', left - 2, HIGH - 8, 12, 'right');
    text('FT', right + 2, HIGH - 8, 12, 'left');
    // Climbing, as a bar beside the line, full at 4,000 feet a minute.
    const rise = Math.max(-1, Math.min(1, now.climb / 4000)) * (mid - top);
    if (Math.abs(rise) > 1.5) lines(3, [right - 7, mid, right - 7, mid - rise]);

    // The heading, with the quarters as letters and the rest in tens of degrees, as on a runway.
    within(left + 9, 0, right - left - 18, 46, () => {
      for (let d = Math.ceil((now.heading - 50) / 10) * 10; d <= now.heading + 50; d += 10) {
        const x = cx + (d - now.heading) * 1.35, at = ((d % 360) + 360) % 360;
        lines(1.4, [x, 24, x, at % 30 === 0 ? 31 : 28]);
        if (at % 30 === 0) text(at % 90 === 0 ? 'NESW'[at / 90] : String(at / 10).padStart(2, '0'), x, 38, 12, 'center');
      }
    });
    text(String(Math.round(now.heading) % 360).padStart(3, '0'), cx, 9, 16, 'center', 800);

    // The horizon: where you look against it, and a small ring where you really go.
    const px = 1.45, nose = pitch * DEG;
    within(left + 9, 50, right - left - 18, 110, () => {
      c.save();
      c.translate(cx, mid + 4);
      c.rotate(-bank);
      for (let d = -60; d <= 60; d += 20) {
        const y = (nose - d) * px;
        if (Math.abs(y) > 70) continue;
        if (d === 0) lines(1.8, [-52, y, -14, y], [14, y, 52, y]);
        else lines(1.3, [-25, y, -14, y], [14, y, 25, y], [-25, y, -25, y + Math.sign(d) * 4], [25, y, 25, y + Math.sign(d) * 4]);
      }
      c.restore();
    });
    const pace = Math.hypot(p.vx, p.vz);
    if (pace > 3) {
      const off = Math.atan2(-p.vx, -p.vz) - yaw, side = -(off - Math.PI * 2 * Math.round(off / (Math.PI * 2))) * DEG, rises = Math.atan2(p.vy, pace) * DEG - nose;
      const [x, y] = [cx + Math.max(-32, Math.min(32, side * px)), mid + 4 - Math.max(-36, Math.min(36, rises * px))];
      c.beginPath();
      c.arc(x, y, 4.2, 0, 7);
      c.moveTo(x - 4.2, y); c.lineTo(x - 11, y);
      c.moveTo(x + 4.2, y); c.lineTo(x + 11, y);
      c.moveTo(x, y - 4.2); c.lineTo(x, y - 8);
      stroke(1.7);
    }
    text(`${this.load.toFixed(1)} G`, cx, HIGH - 8, 12, 'center');
  }
}
