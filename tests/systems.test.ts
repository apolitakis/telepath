import { describe, expect, it } from 'vitest';
import { BLOCK, DOORS, KINDS, LESSONS, POST, PRIZE, SITUATIONS, STANDS, START, SYSTEMS } from '../src/content/index.ts';
import { hintsOf } from '../src/content/hints.ts';
import { BUTTON, STILL, type InputFrame } from '../src/sim/input.ts';
import { PLAYER, ruling } from '../src/sim/mind.ts';
import { headOf, hit, type Cast, type Person } from '../src/sim/people.ts';
import { turnTo } from '../src/sim/walker.ts';
import { createWorld, eyesOf, step, type Happening } from '../src/sim/world.ts';

const place = { boxes: BLOCK, doors: DOORS, start: START, stands: STANDS, post: POST, prize: PRIZE };
const spare = createWorld(place, 'spare');

function scene(system: string, people: Cast[], at = { x: 0, z: 8 }, prize = false) {
  const w = createWorld(place, 'test', { id: 'test', name: 'Test', people, prize, start: { x: at.x, y: 0, z: at.z, yaw: 0 } }, KINDS, spare);
  [w.powers.left, w.powers.right] = SYSTEMS.find((s) => s.id === system)!.hands;
  const log: Happening[] = [];
  const run = (ticks: number, input: Partial<InputFrame> = {}): void => {
    for (let i = 0; i < ticks; i++) {
      step(w, { ...STILL, yaw: w.player.yaw, pitch: w.player.pitch, ...input });
      log.push(...w.happened);
    }
  };
  const lookTo = (x: number, y: number, z: number): Partial<InputFrame> => {
    const [ex, ey, ez] = eyesOf(w);
    return { yaw: turnTo(x - ex, z - ez), pitch: Math.atan2(y - ey, Math.hypot(x - ex, z - ez)) };
  };
  const press = (hand: 'left' | 'right', to: Person | readonly [number, number, number], hold = 2): void => {
    const look = 'mind' in to ? lookTo(to.x, headOf(to) - 0.15, to.z) : lookTo(to[0], to[1], to[2]);
    run(hold, { ...look, buttons: BUTTON[hand] });
    run(26, look);
  };
  const did = (what: Happening['what']): number => log.filter((e) => e.what === what).length;
  return { w, log, run, press, did, lookTo };
}
const calm = (kind: string, x: number, z: number, yaw = 0): Cast => ({ kind, at: [x, 0, z], yaw, side: 'none' });
const gap = (a: { x: number; z: number }, x: number, z: number): number => Math.hypot(a.x - x, a.z - z);

describe('Suggest', () => {
  it('sends somebody to a place, and then they look where the idea came from', () => {
    const { w, press, run, did } = scene('suggest', [{ kind: 'guard', at: [-3, 0, 2], yaw: 0 }]);
    const [g] = w.people;
    press('left', g);
    expect(w.powers.whom).toBe(1);
    press('right', [4, 0, 1]);
    run(260);
    expect(gap(g, 4, 1)).toBeLessThan(1.5);
    const { x, z } = w.player;
    run(260);
    expect(did('wonder')).toBe(1);
    expect(g.mind.where.has(PLAYER)).toBe(true);
    expect(gap(w.player, x, z)).toBeLessThan(0.1);
  });
  it('makes two people talk, or one attack the other', () => {
    for (const rough of [false, true]) {
      const { w, press, run } = scene('suggest', [calm('bystander', -3, 2), calm('bystander', 2, 1)]);
      w.powers.rough = rough;
      press('left', w.people[0]);
      press('right', w.people[1]);
      run(400);
      if (rough) expect(w.people[1].health).toBeLessThan(50);
      else expect(w.people[1].mind.wants.do).toBe('meet');
    }
  });
  it('lets ideas wait their turn', () => {
    const { w, press, run } = scene('suggest', [calm('bystander', -3, 3)]);
    const [p] = w.people;
    press('left', p);
    press('right', [2, 0, 3]);
    press('right', [-4, 0, 6]);
    expect(p.mind.plans.map((o) => o.act)).toEqual(['go']);
    expect(gap(p.mind.plans[0] as { x: number; z: number }, -4, 6)).toBeLessThan(0.6);
    // Each place in turn.
    for (const [x, z] of [[2, 3], [-4, 6]]) {
      for (let i = 0; i < 90 && gap(p, x, z) > 1.2; i++) run(10);
      expect(gap(p, x, z)).toBeLessThan(1.6);
    }
  });
  it('asks nothing of the frightened that takes courage', () => {
    const { w, press, did } = scene('suggest', [calm('bystander', -3, 2), calm('guard', 2, 1)]);
    w.powers.rough = true;
    press('left', w.people[0]);
    w.people[0].mind.feels = { what: 'fear', much: 1, about: -1 };
    press('right', w.people[1]);
    expect(did('wont')).toBe(1);
  });
  it('has a guard fetch the memory and bring it to you', () => {
    const { w, press, run, lookTo } = scene('suggest', [{ kind: 'guard', at: [2, 0, 2], yaw: 0, side: 'none' }], undefined, true);
    press('left', w.people[0]);
    // From right in front of it, since you have to see it to ask for it.
    Object.assign(w.player, { x: PRIZE.x, y: PRIZE.y - 1, z: PRIZE.z + 1.4 });
    run(2, { ...lookTo(PRIZE.x, PRIZE.y, PRIZE.z), buttons: BUTTON.right });
    Object.assign(w.player, { x: 0, y: 0, z: 8 });
    for (let i = 0; i < 40 && w.prize!.by !== PLAYER; i++) run(100);
    expect(w.prize!.by).toBe(PLAYER);
  });
});

describe('Mirage', () => {
  it('shows them a you that isn’t there, until one of them touches it', () => {
    const { w, press, run, did } = scene('mirage', [{ kind: 'guard', at: [0, 0, 0], yaw: 180 }]);
    const [g] = w.people;
    w.powers.shape = 'you';
    press('left', [6, 0, 3]);
    run(30);
    expect(g.mind.where.get(PLAYER)?.lie).toBe(true);
    for (let i = 0; i < 20 && did('shatter') === 0 && w.powers.mirages.length > 0; i++) run(100);
    expect(w.powers.mirages.length).toBe(0);
  });
  it('puts a wall between you and their eyes', () => {
    for (const wall of [true, false]) {
      const { w, press, run } = scene('mirage', [{ kind: 'guard', at: [0, 0, -4], yaw: 0 }], { x: 0, z: 8 });
      const [g] = w.people;
      w.powers.shape = 'wall';
      if (wall) press('left', [0, 0, 3]);
      g.yaw = Math.PI;
      g.post.yaw = Math.PI;
      run(150);
      expect(g.mind.sees.has(PLAYER)).toBe(!wall);
    }
  });
  it('scares them with a beast, and hides whoever stands in a veil', () => {
    const { w, press, run } = scene('mirage', [{ kind: 'guard', at: [0, 0, 0], yaw: 180 }], { x: 0, z: 9 });
    const [g] = w.people;
    w.powers.shape = 'beast';
    press('left', [0, 0, 4.5]);
    run(20);
    expect(ruling(g.mind)).toBe('fear');
    const other = scene('mirage', [{ kind: 'guard', at: [0, 0, 0], yaw: 180 }], { x: 0, z: 9 });
    other.w.powers.shape = 'veil';
    other.press('left', [0, 0, 8.3]);
    other.w.people[0].mind.sees.clear();
    other.run(200);
    expect(other.w.people[0].mind.sees.has(PLAYER)).toBe(false);
  });
  it('keeps three at most, and they wear out', () => {
    const { w, press, run } = scene('mirage', []);
    for (const x of [-3, -1, 1, 3]) press('left', [x, 0, 3]);
    expect(w.powers.mirages.length).toBe(3);
    run(1200);
    expect(w.powers.mirages.length).toBe(0);
  });
});

describe('Choir', () => {
  const crowd = [calm('bystander', -2, 3), calm('bystander', 0, 2.5), calm('bystander', 2, 3)];
  it('follows you, goes where you point, and comes back', () => {
    const { w, press, run } = scene('choir', crowd);
    for (const p of w.people) press('left', p);
    expect(w.powers.choir).toEqual([1, 2, 3]);
    run(200);
    for (const p of w.people) expect(gap(p, w.player.x, w.player.z)).toBeLessThan(4.5);
    press('right', [1, 0, -2]);
    run(420);
    for (const p of w.people) expect(gap(p, 1, -2)).toBeLessThan(2.6);
    press('right', [0, -20, 7.9]);
    run(420);
    for (const p of w.people) expect(gap(p, w.player.x, w.player.z)).toBeLessThan(4.5);
  });
  it('shouts a helmet off with four voices, and not with one', () => {
    for (const voices of [0, 3]) {
      const { w, press, run, log } = scene('choir', [...crowd, { kind: 'officer', at: [0, 0, 4.4], yaw: 0, side: 'none' }]);
      for (const p of w.people.slice(0, voices)) press('left', p);
      run(60);
      const [officer] = w.people.slice(3);
      Object.assign(w.player, { x: officer.x, z: officer.z + 1.6 });
      press('right', [0, 1.5, 0], 95);
      expect(log.some((e) => e.what === 'helmet' && e.who === officer.id && e.how === 1)).toBe(voices > 0);
    }
  });
  it('hurts you with them', () => {
    const { w, press } = scene('choir', crowd);
    for (const p of w.people) press('left', p);
    hit(w, w.people[0], { hurt: 20, daze: 10, dx: 0, dz: 0, by: -1 });
    expect(w.player.health).toBeLessThan(100);
    expect(w.people[1].health).toBe(50);
  });
  it('won’t take somebody who is set on you, unless a Spike opened them', () => {
    const { w, press, run } = scene('choir', [{ kind: 'guard', at: [0, 0, 0], yaw: 180 }]);
    const [g] = w.people;
    run(100);
    expect(g.mind.wants.do).toBe('fight');
    press('left', g);
    expect(w.powers.choir.length).toBe(0);
    g.daze = 60;
    press('left', g);
    expect(w.powers.choir).toEqual([1]);
  });
});

describe('lessons', () => {
  it('start with people who stand somewhere real, and say what every hand does', () => {
    for (const lesson of LESSONS) {
      const w = createWorld(place, 'test', { id: lesson.id, name: lesson.name, people: lesson.people }, KINDS, spare);
      for (const p of w.people) expect(w.space.fits(p.x, p.y + 0.05, p.z, 0.3, 1.7, true), `${lesson.id} ${p.id}`).toBe(true);
      for (const s of lesson.steps) expect(s.say.length).toBeLessThan(90);
    }
  });
  it('hints never fail, whatever the hands hold and wherever they point', () => {
    for (const { hands } of SYSTEMS) for (const situation of SITUATIONS.slice(0, 7)) {
      const w = createWorld(place, 'test', situation, KINDS, spare);
      [w.powers.left, w.powers.right] = hands;
      for (let i = 0; i < 40; i++) {
        const input = { ...STILL, yaw: i * 0.4, pitch: ((i % 5) - 2) * 0.4, buttons: i % 3 === 0 ? BUTTON.left : i % 3 === 1 ? BUTTON.right : BUTTON.next };
        step(w, input);
        expect(typeof hintsOf(w, input).left).toBe('string');
      }
    }
  });
});
