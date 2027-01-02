import { describe, expect, it } from 'vitest';
import { BLOCK, DOORS, KINDS, KITS, POST, PRIZE, SITUATIONS, STANDS, START } from '../src/content/index.ts';
import { BUTTON, STILL, type InputFrame } from '../src/sim/input.ts';
import { believe, feel, PLAYER, ruling } from '../src/sim/mind.ts';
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
  const lookAt = (p: Person): Partial<InputFrame> => {
    const [x, y, z] = eyesOf(w);
    return { yaw: turnTo(p.x - x, p.z - z), pitch: Math.atan2(headOf(p) - 0.2 - y, Math.hypot(p.x - x, p.z - z)) };
  };
  const cast = (hand: 'left' | 'right' | 'spike', p: Person | null, wait = 30, hold = 2): void => {
    const look = p ? lookAt(p) : { yaw: 0, pitch: 1.3 };
    run(hold, { ...look, buttons: BUTTON[hand] });
    run(wait, look);
  };
  const did = (what: Happening['what']): number => log.filter((e) => e.what === what).length;
  return { w, log, run, cast, did, look: lookAt };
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
    run(120);
    expect(g.mind.where.get(PLAYER)?.lie).toBe(false);
    cast('left', g, 2);
    expect(g.mind.where.get(PLAYER)?.lie).toBe(true);
    // How far off depends on what stands around there.
    const { x, z } = g.mind.where.get(PLAYER)!;
    expect(Math.hypot(x - w.player.x, z - w.player.z)).toBeGreaterThan(5);
    run(400);
    expect(did('doubt')).toBe(1);
    expect(g.mind.wary).toBeGreaterThan(0.2);
  });
});

describe('trading', () => {
  it('leaves the gun behind and takes the training along', () => {
    const { w, cast, run, did } = scene([guard(0, -4, 180), { kind: 'bystander', at: [2, 0, -5], yaw: 180 }], { x: 0, z: 3 }, null, 'trade');
    const [g, b] = w.people;
    run(90);
    const [was, other] = [g.mind, b.mind];
    cast('right', g, 200);
    expect([g.mind, b.mind]).toEqual([other, was]);
    expect(b.mind).toBe(was);
    expect(did('shot')).toBe(0);
    expect(b.mind.wants.do).toBe('fight');
  });
  it('puts a stranger into all three of a chorus', () => {
    const { w, cast } = scene([{ kind: 'chorus', at: [0, 0, -4] }, { kind: 'chorus', at: [-4, 0, -6] }, { kind: 'bystander', at: [1.4, 0, -4.4] }], { x: 0, z: 3 }, null, 'trade');
    cast('right', w.people[0], 5);
    expect(w.people.map((p) => p.mind.trained)).toEqual([false, false, true]);
  });
});

describe('memory', () => {
  it('forgets you, and you forget how to read', () => {
    const { w, cast, run } = scene([guard(0, -6, 180)], { x: 0, z: 3 }, 'forget');
    const [g] = w.people;
    run(110);
    expect(g.mind.where.has(PLAYER)).toBe(true);
    cast('left', g, 4);
    expect(g.mind.where.has(PLAYER)).toBe(false);
    expect(w.powers.blank).toBeGreaterThan(250);
  });
  it('plays your walk and your Spikes again', () => {
    const { w, cast, run, did } = scene([guard(0, -6, 180)], { x: 0, z: 3 }, null, 'echo');
    const [g] = w.people;
    cast('spike', g, 60);
    const { health } = g;
    Object.assign(w.player, { x: 8, z: 12 });
    run(2, { buttons: BUTTON.right });
    expect(w.powers.echo).not.toBeNull();
    run(20);
    expect(g.mind.where.get(PLAYER)?.lie).toBe(true);
    run(80);
    expect(g.health).toBeLessThan(health);
    expect(w.powers.echo).toBeNull();
    expect(did('faded')).toBe(1);
  });
});

describe('the wire moves people', () => {
  it('brings two together', () => {
    const { w, cast, run } = scene([guard(-4, -3), guard(4, -3)], { x: 0, z: 5 }, 'tie');
    const [a, b] = w.people;
    cast('left', a);
    cast('left', b);
    run(150);
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(2.2);
  });
  it('walks them as you walk, and off a roof', () => {
    const { w, cast, run } = scene([guard(0, -3, 180)], { x: 0, z: 3 }, null, 'knot');
    const [g] = w.people;
    cast('right', g, 4);
    const x = g.x;
    run(40, { yaw: 0, moveX: 127 });
    expect(g.x - x).toBeGreaterThan(1);
    Object.assign(g, { y: 5, grounded: false, vy: 0 });
    run(60);
    expect(g.health).toBeLessThan(60);
  });
});

describe('borrow and give', () => {
  const pick = (run: (n: number, i: Partial<InputFrame>) => void, thing: 'one' | 'two' | 'three' | 'four'): void => run(2, { buttons: BUTTON[thing] });
  it('takes the memory of you out of one mind and puts it into another', () => {
    const { w, cast, run } = scene([guard(-2, -4, 180), guard(4, -4, 0)], { x: 0, z: 3 }, 'borrow', 'give');
    const [a, b] = w.people;
    believe(a.mind, PLAYER, -6, 0, 2, 0.9, 0);
    pick(run, 'two');
    cast('left', a, 8);
    expect(a.mind.where.has(PLAYER)).toBe(false);
    expect(w.powers.memory).not.toBeNull();
    expect(w.powers.blank).toBeGreaterThan(0);
    cast('right', b, 8);
    expect(w.powers.memory).toBeNull();
    expect(b.mind.where.get(PLAYER)?.lie).toBe(true);
    expect(b.mind.where.get(PLAYER)!.x).toBeLessThan(-3);
  });
  it('gives somebody’s legs to somebody else, and the two meet', () => {
    const { w, cast, run } = scene([guard(-3, -4, 180), guard(3, -4, 180)], { x: 0, z: 3 }, 'borrow', 'give');
    pick(run, 'three');
    cast('left', w.people[0], 4);
    expect(together(w, PLAYER)).toContain(1);
    cast('right', w.people[1], 4);
    expect(together(w, PLAYER)).toEqual([PLAYER]);
    expect(together(w, 1)).toEqual([1, 2]);
  });
  it('gives the self you look out of another body', () => {
    const { w, cast, run } = scene([guard(-3, -4, 180, { what: 'fear', much: 0.4 }), { kind: 'bystander', at: [3, 0, -4] }], { x: 0, z: 3 }, 'borrow', 'give');
    const [a, b] = w.people;
    const [ma, mb] = [a.mind, b.mind];
    pick(run, 'four');
    cast('left', a, 10);
    expect(w.powers.ride?.who).toBe(1);
    cast('right', b, 4);
    expect(w.powers.ride).toBeNull();
    expect([a.mind, b.mind]).toEqual([mb, ma]);
  });
  it('goes through the four in a circle', () => {
    const { w, run } = scene([], { x: 0, z: 3 }, 'borrow', 'give');
    const seen: string[] = [];
    for (let i = 0; i < 4; i++) {
      run(1, { buttons: BUTTON.next });
      run(1);
      seen.push(w.powers.thing);
    }
    expect(seen).toEqual(['memory', 'legs', 'self', 'feeling']);
  });
});

describe('mixes', () => {
  it('whoever is knotted follows your echo while you stand still', () => {
    const { w, cast, run } = scene([guard(0, -3, 180)], { x: 0, z: 3 }, 'echo', 'knot');
    run(60, { moveX: 127 });
    cast('right', w.people[0], 4);
    const [{ x }, me] = [w.people[0], w.player.x];
    cast('left', null, 120);
    expect(w.people[0].x - x).toBeGreaterThan(2);
    expect(Math.abs(w.player.x - me)).toBeLessThan(0.3);
  });
  it('one knot moves a whole chorus', () => {
    const { w, cast, run } = scene([-6, 0, 6].map((x): Cast => ({ kind: 'chorus', at: [x, 0, -3], yaw: 180 })), { x: 0, z: 3 }, null, 'knot');
    cast('right', w.people[1], 4);
    run(60, { moveX: 127 });
    for (const [i, p] of w.people.entries()) expect(p.x).toBeGreaterThan(i * 6 - 5);
  });
  it('an angry guard shoots the friend he takes for you', () => {
    const { w, run, look, did } = scene([guard(0, -5, 180, { what: 'anger', much: 0.9 }), { kind: 'officer', at: [5, 0, 2] }], { x: -4, z: 6 }, 'place');
    run(3, { ...look(w.people[0]), buttons: BUTTON.left });
    run(20, { ...look(w.people[1]), buttons: BUTTON.left });
    run(260);
    expect(did('helmet')).toBe(1);
    expect(w.player.health).toBe(100);
  });
});

describe('those who are different', () => {
  const near: Cast = { kind: 'bystander', at: [1.5, 0, 3.5] };
  it('a listener comes for a cast, and a crowd covers it', () => {
    for (const crowd of [false, true]) {
      const { w, cast, run, did } = scene([{ kind: 'listener', at: [0, 0, -3] }, guard(6, 1, 90), ...(crowd ? [near] : [])], { x: 0, z: 3 }, 'take');
      w.people[1].mind.sides.set(PLAYER, 'none');
      cast('left', w.people[1], 5);
      expect(did('ring')).toBe(crowd ? 0 : 1);
      run(260);
      expect(did('hush') > 0).toBe(!crowd);
      if (!crowd) expect(w.powers.carry).toBeNull();
    }
  });
  it('a chorus feels, sees and suffers together', () => {
    const three: Cast[] = [[0, -4], [-7, -5], [7, -2]].map(([x, z], i) => ({ kind: 'chorus', at: [x, 0, z], yaw: i === 0 ? 180 : 0 }));
    const { w, run, cast } = scene(three, { x: 0, z: 3 }, null, 'throw');
    run(100);
    expect(w.people.every((p) => p.mind.where.has(PLAYER))).toBe(true);
    cast('spike', w.people[0], 5);
    expect(w.people.every((p) => p.health < 100)).toBe(true);
    w.powers.carry = { what: 'grief', much: 1 };
    cast('right', w.people[0], 5);
    expect(w.people.map((p) => ruling(p.mind))).toEqual(['grief', 'grief', 'grief']);
  });
  it('a drone tells its pilot, flees from their fear and falls with them', () => {
    const { w, run } = scene([guard(-9, -4, 90), { kind: 'drone', at: [1, 3.6, 4], pilot: 1 }], { x: 0, z: 3 });
    const [pilot, drone] = w.people;
    run(100);
    expect(pilot.mind.where.has(PLAYER)).toBe(true);
    feel(pilot.mind, 'fear', 1);
    run(120);
    expect(drone.y).toBeGreaterThan(7);
    hit(w, pilot, { hurt: 200, daze: 0, dx: 0, dz: 1, by: -1 });
    run(200);
    expect(drone.down).toBe(true);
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
    w.prize = { x: 0, y: 1, z: 14, by: -1, won: false, woken: false };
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
    Object.assign(w.player, { x: STANDS[4].x, z: STANDS[4].z + 1.4 });
    run(2);
    run(2, { buttons: BUTTON.left });
    expect([w.powers.left, w.powers.right]).toEqual([KITS[4].left, KITS[0].right]);
  });
});

describe('every situation', () => {
  // A bot that mashes everything, looking for numbers that break and states that can't be.
  it.each(SITUATIONS.filter((s) => s.people.length > 0).map((s) => s.id))('survives a mad player: %s', (id) => {
    const halves: [HalfId, HalfId][] = [['take', 'throw'], ['tie', 'knot'], ['place', 'trade'], ['enter', 'twitch'], ['forget', 'echo'], ['enter', 'trade'], ['take', 'echo'], ['borrow', 'give']];
    halves.forEach(([left, right], n) => {
      const rng = new Rng(`mad ${id} ${n}`, 'world');
      const w: World = createWorld(place, `mad ${n}`, SITUATIONS.find((s) => s.id === id)!, KINDS, spare);
      Object.assign(w.powers, { left, right });
      Object.assign(w.player, { x: rng.range(-4, 6), z: rng.range(-3, 3) });
      let input: InputFrame = STILL;
      for (let i = 0; i < 700; i++) {
        if (i % 12 === 0) {
          const [x, , z] = eyesOf(w);
          const p = w.people[rng.int(w.people.length)];
          const near = Math.hypot(p.x - x, p.z - z) < REACH;
          input = {
            ...STILL, yaw: near ? turnTo(p.x - x, p.z - z) : rng.range(-3, 3), pitch: rng.range(-0.3, 0.1), moveX: rng.range(-127, 127), moveY: rng.range(-60, 127), help: 0.07,
            buttons: [BUTTON.left, BUTTON.right, BUTTON.spike, BUTTON.sprint, BUTTON.listen, BUTTON.use, BUTTON.jump, BUTTON.next].filter(() => rng.range(0, 1) < 0.3).reduce((a, b) => a | b, 0),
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
