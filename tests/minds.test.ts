import { describe, expect, it } from 'vitest';
import { BLOCK, DOORS, KINDS, SITUATIONS, START } from '../src/content/index.ts';
import { BUTTON, STILL, type InputFrame } from '../src/sim/input.ts';
import { believe, feel, PLAYER, recall } from '../src/sim/mind.ts';
import type { Cast, Person } from '../src/sim/people.ts';
import { Rng } from '../src/sim/rng.ts';
import { turnTo } from '../src/sim/walker.ts';
import { createWorld, step, type Happening, type World } from '../src/sim/world.ts';

const place = { boxes: BLOCK, doors: DOORS, start: START };
const spare = createWorld(place, 'spare');

/** Guards in the plaza, and the player at a place of their own. Everything that happens is kept. */
function scene(people: Cast[], at: { x: number; z: number; yaw?: number }, seed = 'test'): { w: World; log: Happening[]; run: (ticks: number, input?: Partial<InputFrame>, until?: () => boolean) => number } {
  const w = createWorld(place, seed, { id: 'test', name: 'Test', people, start: { x: at.x, y: 0, z: at.z, yaw: at.yaw ?? 0 } }, KINDS, spare);
  const log: Happening[] = [];
  const run = (ticks: number, input: Partial<InputFrame> = {}, until: () => boolean = () => false): number => {
    for (let i = 0; i < ticks; i++) {
      if (until()) return i;
      step(w, { ...STILL, yaw: w.player.yaw, ...input });
      log.push(...w.happened);
    }
    return ticks;
  };
  return { w, log, run };
}
const guard = (x: number, z: number, yaw = 0): Cast => ({ kind: 'guard', at: [x, 0, z], yaw });
const at = (p: Person): { x: number; z: number } => ({ x: p.x, z: p.z });
const gap = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
/** Looks straight at somebody. */
const aim = (w: World, p: Person): Partial<InputFrame> => ({ yaw: turnTo(p.x - w.player.x, p.z - w.player.z), pitch: 0 });

describe('seeing', () => {
  it('notices somebody straight ahead within a second and a half, calls out and shoots', () => {
    const { w, log, run } = scene([guard(0, -5, 180)], { x: 0, z: 6 });
    const [g] = w.people;
    expect(run(90, {}, () => g.mind.where.get(PLAYER)?.sure === 1)).toBeLessThan(90);
    expect(g.mind.wants.do).toBe('fight');
    run(240);
    expect(log.some((e) => e.what === 'call')).toBe(true);
    expect(log.some((e) => e.what === 'shot')).toBe(true);
    expect(w.player.health).toBeLessThan(100);
  });
  it('notices nobody behind its back who stands still', () => {
    const { w, run } = scene([guard(0, -5, 0)], { x: 0, z: 2 });
    run(600);
    expect(w.people[0].mind.where.has(PLAYER)).toBe(false);
  });
  it('hears running, and not creeping', () => {
    for (const [buttons, heard] of [[BUTTON.sprint, true], [BUTTON.crouch, false]] as const) {
      const { w, run } = scene([guard(0, -5, 0)], { x: -6, z: 3 });
      run(45, { yaw: -Math.PI / 2, moveY: 127, buttons });
      expect(w.people[0].mind.where.has(PLAYER)).toBe(heard);
    }
  });
});

describe('believing', () => {
  it('walks to where a lie puts you, finds nobody and gets wary', () => {
    // Which cover it takes first is up to the dice, and some of it lies further off or shows it the real you. So most of the time, not always.
    let [nearer, home] = [0, 0];
    for (let k = 0; k < 8; k++) {
      const { w, log, run } = scene([guard(0, -5, 0)], { x: 12, z: 18 }, `lie ${k}`);
      const [g] = w.people;
      believe(g.mind, PLAYER, -10, 0, 2, 0.9, 0, true);
      const from = gap(g, { x: -10, z: 2 });
      // Long enough to wait behind something first.
      run(1500, {}, () => recall(g.mind, 'lied', w.tick) !== undefined);
      expect(recall(g.mind, 'lied', w.tick)).toBeDefined();
      if (gap(g, { x: -10, z: 2 }) < from + 0.01) nearer++;
      expect(g.mind.wary).toBeGreaterThan(0.3);
      expect(log.some((e) => e.what === 'doubt')).toBe(true);
      run(2400);
      if (gap(g, g.post) < 1) home++;
    }
    expect(nearer, 'goes there, or sees from where it stands').toBeGreaterThanOrEqual(5);
    expect(home, 'gives up and goes home').toBeGreaterThanOrEqual(4);
  });
  it('passes a belief on by calling, unless somebody breaks its concentration', () => {
    for (const jab of [false, true]) {
      // The second guard looks at a wall.
      const { w, run } = scene([guard(0, -4, 180), guard(-9, -5, 0)], { x: 0, z: 6 });
      const [a, b] = w.people;
      run(100, {}, () => a.call > 0);
      expect(a.call).toBeGreaterThan(0);
      if (jab) run(1, { ...aim(w, a), buttons: BUTTON.spike });
      run(50);
      expect(b.mind.where.has(PLAYER)).toBe(!jab);
    }
  });
});

describe('feeling', () => {
  const run = (what: Parameters<typeof feel>[1], about = PLAYER): World => {
    const s = scene(about === 2 ? [guard(0, -4, 180), guard(3, -4, 180)] : [guard(0, -4, 180)], { x: 0, z: 6 });
    s.run(60);
    feel(s.w.people[0].mind, what, 1, about);
    s.run(300);
    return s.w;
  };
  it('fear runs from what it is about', () => {
    const w = run('fear');
    expect(w.people[0].mind.wants.do).toBe('flee');
    expect(gap(w.people[0], w.player)).toBeGreaterThan(11);
  });
  it('calm ignores a foe in plain sight', () => {
    const w = run('calm');
    expect(w.people[0].mind.wants.do).toBe('post');
    expect(w.people[0].gun.phase).toBe('down');
  });
  it('anger turns a guard on another guard', () => {
    const w = run('anger', 2);
    expect(w.people[1].health).toBeLessThan(100);
  });
  it('longing follows somebody around', () => {
    const w = run('longing');
    expect(gap(w.people[0], w.player)).toBeLessThan(3.5);
  });
  it('grief stops everything', () => {
    const w = run('grief', 1);
    expect(w.people[0].mind.wants.do).toBe('mourn');
  });
});

describe('Spike', () => {
  it('lands three ticks after the press, and five put a guard down', () => {
    const { w, log, run } = scene([guard(0, 0, 0)], { x: 0, z: 6 });
    const [g] = w.people;
    run(1, { ...aim(w, g), buttons: BUTTON.spike });
    expect(w.happened.map((e) => e.what)).toContain('cast');
    run(3, aim(w, g));
    expect(log.filter((e) => e.what === 'jab')).toHaveLength(1);
    run(110, { ...aim(w, g), buttons: BUTTON.spike }, () => g.down);
    expect(g.down).toBe(true);
    expect(log.filter((e) => e.what === 'jab' || e.what === 'crack')).toHaveLength(5);
  });
  it('goes deep at once when the mind is taking aim', () => {
    const { w, log, run } = scene([guard(0, -3, 180)], { x: 0, z: 6 });
    const [g] = w.people;
    run(400, {}, () => g.gun.phase === 'aim' && g.gun.t < 30);
    run(6, { ...aim(w, g), buttons: BUTTON.spike });
    expect(log.some((e) => e.what === 'crack')).toBe(true);
    expect(g.gun.phase).toBe('down');
  });
  it('does not go through walls', () => {
    const { w, log, run } = scene([guard(-4, -21, 0)], { x: -4, z: 0 });
    run(10, { ...aim(w, w.people[0]), buttons: BUTTON.spike });
    expect(log.some((e) => e.what === 'miss')).toBe(true);
  });
});

it('friends forgive one bullet, not two', () => {
  const { w, run } = scene([guard(0, 0, 0), guard(0, -8, 0)], { x: 20, z: 20 });
  const [a, b] = w.people;
  for (const times of [1, 2]) {
    w.shots.push({ x: a.x, y: 1.3, z: a.z - 1, dx: 0, dy: 0, dz: -1, by: 1, age: 0 });
    run(60);
    expect(b.mind.sides.get(1)).toBe(times === 1 ? 'friend' : 'foe');
  }
});

it.each(SITUATIONS.map((s) => [s.id, s] as const))('%s survives two minutes of mashing, the same way twice', (_, situation) => {
  const play = (): string => {
    const w = createWorld(place, 'mash', situation, KINDS, spare);
    const dice = new Rng('mash', 'looks');
    let input: InputFrame = STILL;
    for (let t = 0; t < 7200; t++) {
      if (t % 20 === 0) input = { moveX: dice.int(255) - 127, moveY: dice.int(255) - 127, yaw: dice.range(-3, 3), pitch: dice.range(-0.6, 0.4), buttons: dice.int(512), help: 0.05 };
      step(w, input);
      w.player.health = 100;
      for (const p of w.people) {
        expect(Number.isFinite(p.x + p.y + p.z + p.yaw + p.look)).toBe(true);
        expect(p.y).toBeGreaterThan(-0.5);
        // Whoever lies there can lie closer to a wall than anybody stands.
        if (p.limp) expect(w.space.fits(p.x, p.limp.doll.p[1], p.z, 0.03, 0.03, false)).toBe(true);
        else if (!(p.kind.flies ? w.space.fits(p.x, p.y + 0.14, p.z, 0.2, 0.2, false) : w.space.fits(p.x, p.y + 0.35, p.z, 0.2, 1.2, false))) throw new Error(`${p.kind.id} ${p.id} is in a wall at ${p.x}, ${p.y}, ${p.z}`);
      }
    }
    return JSON.stringify([w.player, w.people.map((p) => [at(p), p.health, p.mind.feels, p.mind.wants])]);
  };
  expect(play()).toBe(play());
}, 30_000);
