import { describe, expect, it } from 'vitest';
import { BLOCK, DOORS, KINDS, KITS, POST, PRIZE, SITUATIONS, STANDS, START } from '../src/content/index.ts';
import { BUTTON, STILL, type InputFrame } from '../src/sim/input.ts';
import { believe, feel, PLAYER, ruling, sideOf } from '../src/sim/mind.ts';
import { headOf, hit, type Cast, type Person } from '../src/sim/people.ts';
import { REACH, together, type HalfId } from '../src/sim/powers.ts';
import { Rng } from '../src/sim/rng.ts';
import { turnTo } from '../src/sim/walker.ts';
import { createWorld, eyesOf, step, type Happening, type World } from '../src/sim/world.ts';

const place = { boxes: BLOCK, doors: DOORS, start: START, stands: STANDS, post: POST, prize: PRIZE };
const spare = createWorld(place, 'spare');

function scene(people: Cast[], at: { x: number; y?: number; z: number }, left: HalfId | null = null, right: HalfId | null = null) {
  const w = createWorld(place, 'test', { id: 'test', name: 'Test', people, start: { x: at.x, y: at.y ?? 0, z: at.z, yaw: 0 } }, KINDS, spare);
  Object.assign(w.powers, { left, right });
  const log: Happening[] = [];
  const run = (ticks: number, input: Partial<InputFrame> = {}): void => {
    for (let i = 0; i < ticks; i++) {
      step(w, { ...STILL, yaw: w.player.yaw, ...input });
      log.push(...w.happened);
    }
  };
  /** Looks at somebody and presses a button, then waits. */
  const at_ = (p: Person): Partial<InputFrame> => {
    const [x, y, z] = eyesOf(w);
    return { yaw: turnTo(p.x - x, p.z - z), pitch: Math.atan2(headOf(p) - 0.2 - y, Math.hypot(p.x - x, p.z - z)) };
  };
  const cast = (hand: 'left' | 'right' | 'spike', p: Person | null, wait = 30, hold = 2): void => {
    const look = p ? at_(p) : { yaw: 0, pitch: 1.3 };
    run(hold, { ...look, buttons: BUTTON[hand] });
    run(wait, look);
  };
  const did = (what: Happening['what']): number => log.filter((e) => e.what === what).length;
  return { w, log, run, cast, did, look: at_ };
}
const guard = (x: number, z: number, yaw = 0, temper?: Cast['temper']): Cast => ({ kind: 'guard', at: [x, 0, z], yaw, temper });

describe('take and throw', () => {
  it('takes calm, leaves fear, and puts calm into somebody else', () => {
    const { w, cast } = scene([guard(-2, -3), guard(2, -3, 0, { what: 'anger', much: 0.5 })], { x: 0, z: 3 }, 'take', 'throw');
    const [a, b] = w.people;
    cast('left', a, 3);
    expect(w.powers.carry?.what).toBe('calm');
    expect(ruling(a.mind)).toBe('fear');
    cast('right', b, 3);
    expect(ruling(b.mind)).toBe('calm');
    expect(w.powers.carry).toBeNull();
  });
  it('makes a guard shoot the friend he looks at', () => {
    const { w, cast, did } = scene([guard(0, -4), guard(0, -7, 0)], { x: 0, z: 2 }, 'take', 'throw');
    w.powers.carry = { what: 'anger', much: 1 };
    w.people[0].mind.sees.set(2, 1);
    cast('right', w.people[0], 200);
    expect(did('shot')).toBeGreaterThan(0);
    expect(w.people[1].health).toBeLessThan(100);
  });
  it('tears out your own when you carry nothing', () => {
    const { w, cast } = scene([guard(0, -4)], { x: 0, z: 2 }, null, 'throw');
    cast('right', w.people[0], 3);
    expect(w.player.health).toBe(88);
    expect(ruling(w.people[0].mind)).toBe('calm');
  });
});

describe('wires', () => {
  it('shares wounds and feelings', () => {
    const { w, cast } = scene([guard(-2, -3), guard(2, -3)], { x: 0, z: 3 }, 'tie', 'throw');
    const [a, b] = w.people;
    cast('left', a);
    expect(w.powers.wires).toHaveLength(0);
    cast('left', b);
    expect(together(w, 1)).toEqual([1, 2]);
    cast('spike', a);
    expect(a.health).toBe(83);
    expect(b.health).toBeCloseTo(100 - 17 * 0.7);
    w.powers.carry = { what: 'grief', much: 1 };
    cast('right', a, 3);
    expect([ruling(a.mind), ruling(b.mind)]).toEqual(['grief', 'grief']);
  });
  it('ties somebody to you, so that shooting you hurts', () => {
    const { w, cast } = scene([guard(0, -4, 180)], { x: 0, z: 3 }, null, 'knot');
    cast('right', w.people[0], 4);
    w.hurtPlayer(20, 1, 0, 1);
    expect(w.people[0].health).toBe(68);
    hit(w, w.people[0], { hurt: 10, daze: 0, dx: 0, dz: 1, by: -1 });
    expect(w.player.health).toBe(77);
  });
  it('is cut by a door that shuts, and by the fall of either end', () => {
    const door = DOORS.find((d) => !d.locked)!;
    const x = (door.x0 + door.x1) / 2;
    const z = (door.z0 + door.z1) / 2;
    const alongX = door.x1 - door.x0 < door.z1 - door.z0;
    const { w, run } = scene([], { x: 0, z: 21 });
    const spots = alongX ? [[x - 2, z], [x + 2, z]] : [[x, z - 2], [x, z + 2]];
    const g = scene(spots.map(([gx, gz]) => ({ kind: 'guard', at: [gx, door.y0, gz], temper: { what: 'calm', much: 0.5 } }) as Cast), { x: 0, z: 21 });
    const d = g.w.space.doors.find((o) => o.def === door)!;
    d.wide = true;
    d.swing = 1;
    g.w.powers.wires.push({ a: 1, b: 2, tick: 0 });
    g.run(5);
    expect(g.w.powers.wires).toHaveLength(1);
    d.wide = false;
    g.run(60);
    expect(g.w.powers.wires).toHaveLength(0);
    run(1);
    expect(w.powers.wires).toHaveLength(0);
  });
});

describe('lies', () => {
  it('sends a guard who sees you somewhere else, until he looks', () => {
    const { w, cast, run, did } = scene([guard(0, -6, 180)], { x: 0, z: 3 }, 'place');
    const [g] = w.people;
    run(60);
    expect(g.mind.where.get(PLAYER)?.lie).toBe(false);
    cast('left', g, 2);
    expect(g.mind.where.get(PLAYER)?.lie).toBe(true);
    expect(g.mind.where.get(PLAYER)!.z).toBeLessThan(-6);
    run(400);
    expect(did('doubt')).toBe(1);
    expect(g.mind.wary).toBeGreaterThan(0.2);
  });
  it('makes you a friend until you hurt him', () => {
    const { w, cast, did } = scene([guard(0, -6, 180)], { x: 0, z: 3 }, null, 'swap');
    const [g] = w.people;
    cast('right', g, 240);
    expect(sideOf(g.mind, PLAYER)).toBe('friend');
    expect(did('shot')).toBe(0);
    cast('spike', g);
    expect(sideOf(g.mind, PLAYER)).toBe('foe');
    expect(did('doubt')).toBe(1);
  });
  it('turns a friend into a foe by dragging', () => {
    const { w, run, look, did } = scene([guard(-3, -5, -90), guard(3, -5, 90)], { x: 0, z: 3 }, null, 'swap');
    const [a, b] = w.people;
    run(3, { ...look(a), buttons: BUTTON.right });
    run(20, { ...look(b), buttons: BUTTON.right });
    run(1, look(b));
    expect(sideOf(a.mind, 2)).toBe('foe');
    run(300, { yaw: Math.PI });
    expect(did('shot')).toBeGreaterThan(0);
  });
});

describe('riding', () => {
  it('walks somebody else, shoots with their hands, and the blame is theirs', () => {
    const { w, cast, run, did, look } = scene([guard(0, -3), guard(0, -7)], { x: 0, z: 3 }, 'enter', 'twitch');
    const [a, b] = w.people;
    cast('left', a, 10);
    expect(w.powers.ride?.who).toBe(1);
    const { x, z } = w.player;
    run(40, { yaw: Math.PI / 2, moveY: 127 });
    expect(a.x).toBeLessThan(-1);
    expect([w.player.x, w.player.z]).toEqual([x, z]);
    run(2, { ...look(b), buttons: BUTTON.right });
    run(40, look(b));
    expect(did('shot')).toBe(3);
    expect(b.health).toBeLessThan(100);
    cast('left', null, 10);
    expect(w.powers.ride).toBeNull();
    expect(a.ridden).toBe(false);
  });
  it('throws you out when your body is hurt or the host falls', () => {
    const one = scene([guard(0, -3)], { x: 0, z: 3 }, 'enter');
    one.cast('left', one.w.people[0], 10);
    one.w.hurtPlayer(10, 5, 0, 1);
    expect(one.w.powers.ride).toBeNull();
    const two = scene([guard(0, -3)], { x: 0, z: 3 }, 'enter');
    two.cast('left', two.w.people[0], 10);
    hit(two.w, two.w.people[0], { hurt: 200, daze: 0, dx: 0, dz: 1, by: -1 });
    two.run(2);
    expect(two.w.powers.ride).toBeNull();
    expect(two.w.player.health).toBeLessThan(90);
  });
  it('gets the prize home on somebody else’s legs', () => {
    const { w, cast, run, did } = scene([{ kind: 'guard', at: [0, 0, 14], yaw: 180 }], { x: 3, z: 14 }, 'enter');
    w.prize = { x: 0, y: 1, z: 14, by: -1, won: false };
    cast('left', w.people[0], 10);
    run(2, { buttons: BUTTON.use });
    expect(w.prize.by).toBe(1);
    run(130, { yaw: Math.PI, moveY: 127 });
    expect(did('win')).toBe(1);
  });
});

describe('officers', () => {
  it('let nothing in until somebody knocks the helmet off', () => {
    const { w, cast, did } = scene([{ kind: 'officer', at: [0, 0, -4], yaw: 0 }], { x: 0, z: 2 }, 'take');
    const [o] = w.people;
    cast('left', o);
    cast('spike', o);
    expect(did('refuse')).toBe(2);
    expect(o.health).toBe(130);
    w.shots.push({ x: 0, y: 1.3, z: 0, dx: 0, dy: 0, dz: -1, by: 7, age: 0 });
    cast('left', null, 20);
    expect(o.shut).toBe(false);
    cast('left', o);
    expect(w.powers.carry).not.toBeNull();
  });
});

describe('stands', () => {
  it('give a whole kit, or half of one', () => {
    const { w, run } = scene([], { x: STANDS[0].x, z: STANDS[0].z + 1.4 });
    run(2, { buttons: BUTTON.use });
    expect([w.powers.left, w.powers.right]).toEqual([KITS[0].left, KITS[0].right]);
    Object.assign(w.player, { x: STANDS[3].x, z: STANDS[3].z + 1.4 });
    run(2);
    run(2, { buttons: BUTTON.left });
    expect([w.powers.left, w.powers.right]).toEqual([KITS[3].left, KITS[0].right]);
  });
});

describe('every situation', () => {
  // A bot that mashes everything, looking for numbers that break and states that can't be.
  it.each(SITUATIONS.filter((s) => s.people.length > 0).map((s) => s.id))('survives a mad player: %s', (id) => {
    const halves: [HalfId, HalfId][] = [['take', 'throw'], ['tie', 'knot'], ['place', 'swap'], ['enter', 'twitch'], ['take', 'knot'], ['tie', 'twitch'], ['enter', 'swap'], ['tie', 'throw']];
    halves.forEach(([left, right], n) => {
      const rng = new Rng(`mad ${id} ${n}`, 'world');
      const w: World = createWorld(place, `mad ${n}`, SITUATIONS.find((s) => s.id === id)!, KINDS, spare);
      Object.assign(w.powers, { left, right });
      Object.assign(w.player, { x: rng.range(-4, 6), z: rng.range(-3, 3) });
      let input: InputFrame = STILL;
      for (let i = 0; i < 900; i++) {
        if (i % 12 === 0) {
          const [x, , z] = eyesOf(w);
          const p = w.people[rng.int(w.people.length)];
          const near = Math.hypot(p.x - x, p.z - z) < REACH;
          input = {
            ...STILL, yaw: near ? turnTo(p.x - x, p.z - z) : rng.range(-3, 3), pitch: rng.range(-0.3, 0.1), moveX: rng.range(-127, 127), moveY: rng.range(-60, 127), help: 0.07,
            buttons: [BUTTON.left, BUTTON.right, BUTTON.spike, BUTTON.sprint, BUTTON.listen, BUTTON.use, BUTTON.jump, 0].filter(() => rng.range(0, 1) < 0.3).reduce((a, b) => a | b, 0),
          };
        }
        if (w.player.gone) Object.assign(w.player, { gone: false, health: 100 });
        step(w, input);
        const all = [w.player, ...w.people];
        if (!all.every((o) => Number.isFinite(o.x + o.y + o.z + o.vx + o.vz + o.health) && o.y > -3)) throw new Error(`${left} ${right} at ${i}: ${JSON.stringify(all.map((o) => [o.x, o.y, o.z, o.health]))}`);
        const ridden = w.people.filter((o) => o.ridden);
        if (ridden.length !== (w.powers.ride ? 1 : 0)) throw new Error(`${ridden.length} ridden at ${i}`);
        if (w.people.some((o) => o.down && (o.health > 0 || o.ridden))) throw new Error(`the dead walk at ${i}`);
      }
    });
  });
});

it('keeps feelings and beliefs from leaking into the shared temper', () => {
  const { w } = scene([guard(0, 0)], { x: 5, z: 5 });
  const [g] = w.people;
  const before = { ...g.mind.temper };
  feel(g.mind, 'anger', 1);
  believe(g.mind, PLAYER, 0, 0, 0, 1, 0);
  expect(g.mind.temper).toEqual(before);
});
