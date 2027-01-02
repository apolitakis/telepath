import type { World } from '../sim/world.ts';
import { h } from './dom.ts';

/** How long what you have just lost stays to be seen, in seconds, and how fast it goes then, in health a second. */
const STAYS = 0.55;
const DRAINS = 70;

/** How you are, above the small map. */
export class HealthBar {
  readonly root = h('div.health', { hidden: true });
  private readonly lost = h('i.lost');
  private readonly left = h('i');
  private was = 100;
  private trail = 100;
  private stays = 0;

  constructor() {
    this.root.append(h('b', null, '+'), h('span', null, this.lost, this.left));
  }

  /** Without the small map it moves down into the corner. */
  update(w: World, on: boolean, map: boolean, dt: number): void {
    this.root.hidden = !on;
    if (!on) return;
    const { health, hurtAt } = w.player;
    if (health < this.was - 0.01) this.stays = STAYS;
    this.was = health;
    this.stays -= dt;
    this.trail = health >= this.trail ? health : this.stays > 0 ? this.trail : Math.max(health, this.trail - DRAINS * dt);
    this.left.style.width = `${health.toFixed(1)}%`;
    this.lost.style.width = `${this.trail.toFixed(1)}%`;
    this.root.classList.toggle('low', health < 30);
    this.root.classList.toggle('hurt', w.tick - hurtAt < 9);
    this.root.classList.toggle('alone', !map);
  }
}

const meters = (n: number): string => `${Math.round(n)} m`;
/** What knocked you out, in a line. */
export function causeOf({ cause, fell }: World['player']): string {
  switch (cause) {
    case 'fall': return `You fell ${meters(fell)}`;
    case 'crash': return `You crashed at ${Math.round(fell * 3.6)} km/h`;
    case 'strain': return 'You used powers without Focus';
    case 'shot': return 'You were shot';
    case 'train': return 'You were hit by a train';
    case 'car': return 'You were hit by a vehicle';
    case 'blast': return 'You were caught in an explosion';
    case 'drone': return 'You were hit by a drone';
    case 'mind': return 'Your powers turned on you';
    default: return 'You were knocked out';
  }
}
