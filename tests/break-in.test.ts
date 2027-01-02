import { describe, expect, it } from 'vitest';
import { BLOCK, DOORS, KINDS, POST, PRIZE, SITUATIONS, STANDS, START } from '../src/content/index.ts';
import { UP } from '../src/content/block.ts';
import { BUTTON, STILL, type InputFrame } from '../src/sim/input.ts';
import { headOf, type Person } from '../src/sim/people.ts';
import type { HalfId } from '../src/sim/powers.ts';
import { turnTo, Walker, type Waypoint } from '../src/sim/walker.ts';
import { createWorld, eyesOf, step, type Happening, type World } from '../src/sim/world.ts';

const at = (x: number, y: number, z: number, how?: Waypoint['how']): Waypoint => ({ x, y, z, how });
const situation = SITUATIONS.find((s) => s.id === 'break-in')!;
const HOME = [at(10.7, UP, -10), at(10.7, UP, -7.2), at(8, 0, -4.8), at(5, 0, 2, 'run'), at(6, 0, 14, 'run'), at(1, 0, 20, 'run')];

/** A pretend player who only has what a real one has: keys, a view and patience. */
class Thief {
  readonly w: World;
  readonly log: Happening[] = [];
  constructor(seed: string, left: HalfId | null = null, right: HalfId | null = null) {
    this.w = createWorld({ boxes: BLOCK, doors: DOORS, start: START, stands: STANDS, post: POST, prize: PRIZE }, seed, situation, KINDS);
    Object.assign(this.w.powers, { left, right });
  }
  get up(): boolean {
    return !this.w.player.gone;
  }
  did(what: Happening['what']): number {
    return this.log.filter((e) => e.what === what).length;
  }
  tick(input: Partial<InputFrame>): void {
    step(this.w, { ...STILL, yaw: this.w.player.yaw, ...input });
    this.log.push(...this.w.happened);
  }
  /** Walks, opens the doors on the way, and lets `also` press something else meanwhile. */
  walk(way: Waypoint[], seconds: number, also?: () => Partial<InputFrame> | null): boolean {
    const { w } = this;
    const walker = new Walker(way);
    for (let i = 0; i < seconds * 60 && !walker.done && this.up; i++) {
      const ridden = w.powers.ride ? w.people[w.powers.ride.who - 1] : null;
      const input = walker.read(ridden ? { ...w.player, x: ridden.x, y: ridden.y, z: ridden.z, climb: null } : w.player);
      const more = also?.();
      if (more) {
        this.tick(more);
        continue;
      }
      const [ex, , ez] = eyesOf(w);
      const door = w.space.doors.find((d) => !d.wide && Math.hypot((d.def.x0 + d.def.x1) / 2 - ex, (d.def.z0 + d.def.z1) / 2 - ez) < 1.5 && Math.abs(d.def.y0 - (ridden ?? w.player).y) < 1);
      if (door && i % 8 === 0) input.buttons |= BUTTON.use;
      this.tick(input);
    }
    return walker.done;
  }
  look(x: number, y: number, z: number): { yaw: number; pitch: number } {
    const [ex, ey, ez] = eyesOf(this.w);
    return { yaw: turnTo(x - ex, z - ez), pitch: Math.atan2(y - ey, Math.hypot(x - ex, z - ez)) };
  }
  at(p: Person): { yaw: number; pitch: number } {
    return this.look(p.x, headOf(p), p.z);
  }
  sees(p: Person, far: number): boolean {
    const [x, y, z] = eyesOf(this.w);
    return !p.down && Math.hypot(p.x - x, p.z - z) < far && this.w.space.clear(x, y, z, p.x, headOf(p), p.z);
  }
  grab(): void {
    const { x, y, z } = this.w.prize!;
    for (let i = 0; i < 60 && this.w.prize!.by < 0; i++) this.tick({ ...this.look(x, y, z), buttons: i % 12 === 2 ? BUTTON.use : 0 });
  }
  get state(): string {
    const { player: p, people, prize } = this.w;
    return `tick ${this.w.tick}, at ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}, health ${p.health}, prize ${prize?.by}, ` + people.map((o) => `${o.kind.id} ${o.down ? 'down' : o.mind.wants.do} ${o.x.toFixed(1)} ${o.y.toFixed(1)} ${o.z.toFixed(1)}`).join('; ');
  }
}

const SEEDS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
/** How often one plan gets the prize home. A clumsy bot wins with a good plan about half of the time, so two of eight leaves room for bad luck. */
function tries(plan: (seed: string) => Thief): Thief[] {
  const all = SEEDS.map(plan);
  if (process.env.SHOW) for (const t of all) console.log(t.w.prize?.won ? 'WON ' : 'lost', t.state, 'aims', t.did('aim'), 'hurt', t.did('hurt'));
  return all.filter((t) => t.w.prize?.won);
}

describe('the break-in', () => {
  it('works by climbing: over the workshop, along the plank and down the skylight', () => {
    const won = tries((seed) => {
      const t = new Thief(seed);
      t.walk([at(15, 0, 18.5), at(17, 0, 9.8), at(29.4, 0, 9.4), at(29.3, 0, 7.2), at(19.4, 5.6, 7.2), at(19.4, 5.6, 4), at(20.5, 5.6, -14), at(22.4, 5.6, -17), at(20.8, 7, -17), at(19, 8.1, -17), at(16, 8.35, -17), at(12.8, 8.4, -17), at(10.2, 8.4, -15.4), at(9.2, 8.4, -13.6), at(9.2, UP, -12.6)], 60);
      t.grab();
      t.walk(HOME, 20);
      return t;
    });
    expect(won.length).toBeGreaterThanOrEqual(2);
  });
  it('works by sneaking: the alley, the low hole, the archive and the duct', () => {
    const won = tries((seed) => {
      const t = new Thief(seed);
      t.walk([at(15.6, 0, 18.5), at(16, 0, 10), at(16.4, 0, -5, 'crouch'), at(16, 0, -10, 'crouch'), at(16, 0, -23.8), at(14.4, 0, -23.8, 'crouch'), at(12.8, 0, -23.8, 'crouch'), at(12.8, 0, -20, 'crouch'), at(12.2, 1.4, -18.3), at(13.2, 2.5, -18.2), at(13.2, UP, -17), at(12.7, UP, -15.8, 'crouch'), at(12, UP, -15, 'crouch'), at(10.6, UP, -14.2, 'crouch')], 90);
      t.grab();
      t.walk([at(12, UP, -15, 'crouch'), at(12.7, UP, -15.8, 'crouch'), at(12.7, UP, -17, 'crouch'), at(13, 2.5, -18, 'crouch'), at(12.8, 0, -20, 'crouch'), at(12.8, 0, -23.8, 'crouch'), at(14.4, 0, -23.8, 'crouch'), at(16, 0, -23.8), at(16, 0, -10), at(16.4, 0, -5, 'crouch'), at(16, 0, 10, 'crouch'), at(15.6, 0, 18.5), at(1, 0, 20)], 90);
      return t;
    });
    expect(won.length).toBeGreaterThanOrEqual(2);
  });
  it('works by lying: in through the front door behind a guard’s eyes', () => {
    const won = tries((seed) => {
      const t = new Thief(seed, 'take', 'enter');
      const [guard] = t.w.people;
      t.walk([at(12, 0, 17), at(11.4, 0, 12), at(11.2, 0, 3.4, 'crouch')], 20);
      // With somebody's calm in hand, the memory doesn't wake.
      for (let i = 0; i < 400 && !t.w.powers.ride; i++) t.tick({ ...t.at(guard), buttons: (i % 40 === 30 ? (t.w.powers.carry ? BUTTON.right : BUTTON.left) : 0) | BUTTON.crouch });
      if (process.env.SHOW) console.log('rides', t.w.powers.ride?.who, t.state);
      // In front of the door first: the host stands wherever it ran to, and the wall is in between.
      t.walk([at(3, 0, -6.6), at(3, 0, -10), at(2.4, 0, -14), at(2.2, 0, -17), at(0.3, 0, -17.2), at(0.3, 2.2, -24.4), at(4.6, 2.2, -24.4), at(4.6, UP, -16), at(5, UP, -12.8), at(9, UP, -12.7)], 60);
      if (process.env.SHOW) console.log('there', t.w.powers.ride?.who, t.state);
      t.grab();
      t.walk([at(5, UP, -12.8), at(4.6, UP, -16), at(4.6, 2.2, -24.4), at(0.3, 2.2, -24.4), at(0.3, 0, -17.2), at(2.2, 0, -17), at(2.4, 0, -14), at(3, 0, -10), at(3, 0, -4), at(5.5, 0, 3), at(6, 0, 12), at(0, 0, 13.6), at(0, 0, 18.4)], 60);
      return t;
    });
    expect(won.length).toBeGreaterThanOrEqual(2);
  });
  it('wakes the guards when the memory is lifted, and lets the calm have it', () => {
    for (const calm of [true, false]) {
      const t = new Thief('a');
      const { w } = t;
      Object.assign(w.player, { x: 9, y: UP, z: -12.6 });
      Object.assign(w.prize!, { x: 8, z: -13.4 });
      if (calm) w.powers.carry = { what: 'calm', much: 1 };
      t.grab();
      expect(w.prize!.by).toBe(0);
      expect(t.did('cry')).toBe(calm ? 0 : 1);
      expect(w.people.some((p) => p.mind.wants.do === 'search')).toBe(!calm);
    }
  });
  it('works by fighting: Spikes, up the stairs, and through the door they left open', () => {
    const won = tries((seed) => {
      const t = new Thief(seed);
      let next = 0;
      let strafe = 1;
      const fight = (): Partial<InputFrame> | null => {
        const { w } = t;
        const foe = w.people.filter((p) => p.kind.gun && t.sees(p, 13)).toSorted((a, b) => Math.hypot(a.x - w.player.x, a.z - w.player.z) - Math.hypot(b.x - w.player.x, b.z - w.player.z))[0];
        if (!foe) return null;
        // It steps from side to side, as anybody does who sees the black line.
        if (w.tick % 24 === 0) strafe = -strafe;
        const press = w.tick > next;
        if (press) next = w.tick + 26;
        return { ...t.at(foe), moveX: 127 * strafe, buttons: press ? BUTTON.spike : 0 };
      };
      t.walk([at(3, 0, 4), at(3, 0, -5), at(3, 0, -10), at(2.4, 0, -14), at(2.2, 0, -17), at(0.3, 0, -17.2), at(0.3, 2.2, -24.4), at(4.6, 2.2, -24.4), at(4.6, UP, -16), at(5, UP, -12.8), at(8.4, UP, -12.7)], 120, fight);
      t.grab();
      t.walk(HOME, 30, fight);
      return t;
    });
    expect(won.length).toBeGreaterThanOrEqual(1);
  });
});
