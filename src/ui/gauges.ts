import type { Player } from '../sim/player.ts';
import { h } from './dom.ts';

/**
 * A small find for whoever flies fast: hold Sprint in the air for a moment, and three plain numbers fade in beside the
 * minimap. Nothing in the game mentions them, and nobody needs them. Alex wants them no fancier than this.
 */
const DEG = 180 / Math.PI;
const MPH = 2.2369;
/** How long you have to fly fast before they show, and how long they stay after, in seconds. */
const AFTER = 0.8, STAYS = 2.5;
/** They never get as strong as what you need to read. */
const FAINT = 0.72;
/** How often they change, in seconds. Faster than this nobody can read them. */
const EVERY = 0.1;

/** Heading and pitch in degrees, 0 north and 90 east, and the speed in miles an hour, as they are written. */
export function read(p: Pick<Player, 'vx' | 'vy' | 'vz'>, yaw: number, pitch: number): [heading: string, pitch: string, speed: string] {
  const heading = ((Math.round(-yaw * DEG) % 360) + 360) % 360;
  const nose = Math.round(pitch * DEG);
  return [`${heading}°`, `${nose < 0 ? '−' : ''}${Math.abs(nose)}°`, `${Math.round(Math.hypot(p.vx, p.vy, p.vz) * MPH)} mph`];
}

export class Gauges {
  private readonly cells = ['Heading', 'Pitch', 'Speed'].map((name) => ({ name, value: h('b') }));
  readonly root = h('div.gauges', null, ...this.cells.map(({ name, value }) => h('p', null, h('span', null, name), value)));
  private shown = 0;
  /** How long you have flown fast, and how long they stay from now. */
  private fast = 0;
  private stays = 0;
  private rest = 0;

  update(p: Player, yaw: number, pitch: number, on: boolean, seconds: number): void {
    this.fast = p.flying && p.running ? this.fast + seconds : 0;
    this.stays = !p.flying ? 0 : this.fast > AFTER ? STAYS : Math.max(0, this.stays - seconds);
    const was = this.shown;
    this.shown = on ? Math.max(0, Math.min(1, was + (this.stays > 0 ? seconds : -seconds) / 0.5)) : 0;
    this.root.hidden = this.shown === 0;
    if (this.shown === 0) return;
    this.root.style.opacity = String(this.shown * FAINT);
    this.rest -= seconds;
    if (this.rest > 0 && was > 0) return;
    this.rest = EVERY;
    read(p, yaw, pitch).forEach((text, i) => (this.cells[i].value.textContent = text));
  }
}
