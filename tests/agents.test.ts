import { describe, expect, it } from 'vitest';
import { ARMOR, GUNS, KINDS, RESPONSE } from '../src/content/index.ts';
import { newAgent } from '../src/sim/agents.ts';
import { TAKING, want } from '../src/sim/alarm.ts';
import { newArm } from '../src/sim/guns.ts';
import { BUTTON, STILL, type InputFrame } from '../src/sim/input.ts';
import { believe, PLAYER } from '../src/sim/mind.ts';
import { headOf, hit, type Cast, type Person } from '../src/sim/people.ts';
import { turnTo } from '../src/sim/walker.ts';
import { createWorld, eyesOf, step, type Happening, type Place } from '../src/sim/world.ts';

/** A wide square with one low roof in the north. */
const square: Place = { boxes: [{ x0: -90, y0: -1, z0: -90, x1: 90, y1: 0, z1: 90, skin: 'paving' }, { x0: -8, y0: 0, z0: -34, x1: 8, y1: 9, z1: -20, skin: 'plaster' }], doors: [], start: { x: 0, y: 0, z: 8, yaw: 0 } };
const spare = createWorld(square, 'spare');
const agent = (x: number, z: number, yaw = 180): Cast => ({ kind: 'agent', at: [x, 0, z], yaw, side: 'foe' });
const passer = (x: number, z: number): Cast => ({ kind: 'bystander', at: [x, 0, z], yaw: 180 });

function scene(people: Cast[], seed = 'agents') {
  const w = createWorld(square, seed, { id: 't', name: 't', people }, KINDS, spare);
  const log: Happening[] = [];
  const run = (ticks: number, input: Partial<InputFrame> = {}, until: () => boolean = () => false): number => {
    for (let i = 0; i < ticks; i++) {
      if (until()) return i;
      step(w, { ...STILL, yaw: w.player.yaw, pitch: w.player.pitch, ...input });
      w.player.health = 100;
      log.push(...w.happened);
    }
    return ticks;
  };
  const look = (p: Person): Partial<InputFrame> => {
    const [ex, ey, ez] = eyesOf(w);
    return { yaw: turnTo(p.x - ex, p.z - ez), pitch: Math.atan2(headOf(p) - 0.4 - ey, Math.hypot(p.x - ex, p.z - ez)) };
  };
  /** They know where you are, as if they had just seen you. */
  const told = (): void => w.people.forEach((p) => p.agent && believe(p.mind, PLAYER, w.player.x, w.player.y, w.player.z, 0.95, w.tick));
  return { w, log, run, look, told, did: (what: Happening['what'], of?: string): number => log.filter((e) => e.what === what && (!of || e.of === of)).length };
}
/** The police know of you, and somebody is on the phone. */
function called(level = 3, seed = 'agents') {
  const s = scene([passer(0, -4), passer(30, 30)], seed);
  s.w.alarm.response = RESPONSE;
  s.run(200, {}, () => (s.w.people[0].mind.sees.get(PLAYER) ?? 0) >= 0.6);
  want(s.w, level);
  // No cars in this square, only the call.
  s.w.people[0].mind.tale = { deeds: [{ what: 'force', much: 3, tick: s.w.tick }], x: s.w.player.x, y: 0, z: s.w.player.z, from: s.w.tick + 5 };
  s.run(900, {}, () => s.did('taken') > 0);
  return s;
}

describe('an agent', () => {
  it('takes the place of somebody who finished a call, and that person is somewhere else', () => {
    const s = called(), caller = s.w.people[0];
    expect(s.did('taken')).toBe(1);
    const { x, z } = caller;
    s.run(TAKING + 2);
    const a = s.w.people.find((p) => p.agent)!;
    expect(s.did('arrives')).toBe(1);
    expect(Math.hypot(a.x - x, a.z - z)).toBeLessThan(1.5);
    expect(Math.hypot(caller.x - x, caller.z - z)).toBeGreaterThan(20);
    expect(caller.down).toBe(false);
  });
  it('doesn’t come that way if somebody hits the caller in time, or below the third threat', () => {
    const s = called();
    s.run(20);
    hit(s.w, s.w.people[0], { hurt: 5, daze: 60, dx: 0, dz: -1, by: PLAYER });
    s.run(TAKING + 30);
    expect(s.did('untaken')).toBe(1);
    expect(s.did('arrives')).toBe(0);
    expect(called(2).did('taken')).toBe(0);
  });
  it('steps out of the way of single shots until the breath is gone', () => {
    const s = scene([agent(0, -4)]), a = s.w.people[0], { arm, player: me } = s.w;
    Object.assign(arm, newArm({ ...arm, kinds: GUNS, armor: ARMOR }));
    s.run(1, { buttons: BUTTON.gun });
    s.run(60);
    const from = a.health;
    a.agent!.breath = 2;
    let hurtAt = 0;
    for (let i = 0; i < 12 && !hurtAt; i++) {
      // Nothing on their mind but you.
      const still = (): void => void (Object.assign(a, { x: 0, z: -4, vx: 0, vz: 0, yaw: Math.PI }), Object.assign(a.agent!, { does: 'hunts', cool: 99 }));
      still();
      arm.kickPitch = arm.kickYaw = 0;
      const way = { yaw: turnTo(a.x - me.x, a.z - me.z) - arm.yaw, pitch: Math.atan2(1.2 - 1.62, a.z - me.z < 0 ? me.z - a.z : 1) - arm.pitch };
      s.run(1, way);
      s.run(1, { ...way, buttons: BUTTON.spike });
      for (let t = 0; t < 18; t++) {
        still();
        s.run(1);
      }
      if (a.health < from) hurtAt = i + 1;
    }
    expect(s.did('sway')).toBeGreaterThanOrEqual(2);
    expect(hurtAt).toBeGreaterThan(2);
  });
  it('strikes with a warning, and is open afterwards', () => {
    const s = scene([agent(0, 1)]), a = s.w.people[0];
    s.told();
    s.run(400, {}, () => s.did('lunges', 'blow') > 0);
    expect(s.did('squares', 'blow')).toBeGreaterThan(0);
    s.run(60, {}, () => a.agent!.does === 'rests');
    expect(a.agent!.does).toBe('rests');
    const before = a.health;
    hit(s.w, a, { hurt: 20, daze: 30, dx: 0, dz: -1, by: PLAYER });
    expect(before - a.health).toBeGreaterThan(20);
    a.agent = newAgent();
    a.daze = a.dazed = 0;
    const now = a.health;
    hit(s.w, a, { hurt: 20, daze: 30, dx: 0, dz: -1, by: PLAYER });
    expect(now - a.health).toBeLessThan(15);
  });
  it('pulls you out of the air', () => {
    const s = scene([agent(0, 0)]);
    const up = { y: 7, vy: 0, flying: true, flown: 60, grounded: false };
    for (let i = 0; i < 500 && !s.did('grabs'); i++) {
      Object.assign(s.w.player, up);
      if (i % 60 === 0) s.told();
      s.run(1);
    }
    expect(s.did('grabs')).toBe(1);
    expect(s.w.player.flying).toBe(false);
    s.run(120, {}, () => s.w.player.grounded);
    expect(s.w.player.grounded).toBe(true);
  });
  it('hears a power from far away, and not somebody who only walks', () => {
    for (const leaps of [true, false]) {
      const s = scene([agent(60, -60, 0)]), a = s.w.people[0];
      [s.w.powers.left, s.w.powers.right, s.w.powers.basic] = ['hold', 'push', true];
      s.w.alarm.response = RESPONSE;
      a.yaw = -Math.PI / 4;
      s.run(30, { buttons: leaps ? BUTTON.jump : 0 });
      s.run(90);
      expect(a.mind.where.has(PLAYER)).toBe(leaps);
    }
  });
  it('follows you onto a roof', () => {
    const s = scene([agent(0, 5)]), a = s.w.people[0];
    Object.assign(s.w.player, { x: 0, y: 9, z: -27, vy: 0 });
    for (let i = 0; i < 8 && a.y < 8.9; i++) {
      s.told();
      s.run(60);
    }
    expect(s.did('vault')).toBeGreaterThan(0);
    expect(a.y).toBeGreaterThan(8.9);
  });
  it('goes home once filled with color, and nobody is hunted by them again', () => {
    const s = scene([agent(0, 2)]), a = s.w.people[0];
    [s.w.powers.left, s.w.powers.right] = ['pour', 'burst'];
    s.w.mercy = true;
    a.soak = 0.94;
    a.agent!.does = 'rests';
    a.agent!.lasts = 400;
    for (let i = 0; i < 300 && !s.did('freed'); i++) {
      s.w.player.lift = 1;
      s.run(1, { ...s.look(a), buttons: BUTTON.left });
    }
    expect(s.did('freed')).toBe(1);
    expect(a.shut).toBe(false);
    expect(a.down).toBe(false);
    const lunges = s.did('lunges');
    s.run(600);
    expect(s.did('lunges')).toBe(lunges);
  });
  it('does the same twice from the same seed', () => {
    const [a, b] = [0, 1].map(() => {
      const s = scene([agent(-10, -12), agent(12, -10)], 'twice');
      s.told();
      s.run(900, { moveX: 90 });
      return s.w.people.map((p) => [p.x, p.y, p.z, p.health, p.agent!.breath]);
    });
    expect(a).toEqual(b);
  });
});
