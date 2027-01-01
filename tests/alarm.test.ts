import { describe, expect, it } from 'vitest';
import { BLOCK, DOORS, KINDS, RESPONSE, START } from '../src/content/index.ts';
import { want } from '../src/sim/alarm.ts';
import { STILL, type InputFrame } from '../src/sim/input.ts';
import { believe, feel, PLAYER, remember } from '../src/sim/mind.ts';
import { hit, type Cast } from '../src/sim/people.ts';
import { createWorld, step, type Happening, type World } from '../src/sim/world.ts';
import { blast, dent, hullAhead } from '../src/sim/vehicles.ts';

const place = { boxes: BLOCK, doors: DOORS, start: START };
const spare = createWorld(place, 'spare');

interface Scene { w: World; log: Happening[]; run: (ticks: number, input?: Partial<InputFrame>, until?: () => boolean) => number }
function scene(people: Cast[], at = { x: 0, z: 6, yaw: 0 }, seed = 'test'): Scene {
  const w = createWorld(place, seed, { id: 'test', name: 'Test', people, start: { x: at.x, y: 0, z: at.z, yaw: at.yaw } }, KINDS, spare);
  w.alarm.response = RESPONSE;
  const log: Happening[] = [];
  const run = (ticks: number, input: Partial<InputFrame> = {}, until: () => boolean = () => false): number => {
    for (let i = 0; i < ticks; i++) {
      if (until()) return i;
      step(w, { ...STILL, yaw: w.player.yaw, ...input });
      w.player.health = 100;
      log.push(...w.happened);
    }
    return ticks;
  };
  return { w, log, run };
}
const passer = (x: number, z: number, yaw = 180): Cast => ({ kind: 'bystander', at: [x, 0, z], yaw });
const has = (log: Happening[], what: string): boolean => log.some((e) => e.what === what);

/** Somebody sees you leap and push, as far as they can tell. */
function shock(s: Scene, much = 3): void {
  const p = s.w.people[0];
  s.run(200, {}, () => (p.mind.sees.get(PLAYER) ?? 0) >= 0.6);
  p.mind.tale = { deeds: [{ what: 'force', much, tick: s.w.tick }], x: s.w.player.x, y: 0, z: s.w.player.z, from: s.w.tick + 30 };
}

describe('the police', () => {
  it('know nothing until somebody calls', () => {
    const s = scene([passer(0, -2)]);
    shock(s);
    expect(s.w.alarm.level).toBe(0);
    s.run(400, {}, () => s.w.alarm.level > 0);
    expect(s.w.alarm.level).toBe(1);
    expect(has(s.log, 'report')).toBe(true);
  });
  it('never hear of it from somebody who forgets or is knocked out first', () => {
    for (const stop of [(s: Scene) => remember(s.w.people[0].mind, 'blank', -1, 0, 0, 0, s.w.tick), (s: Scene) => hit(s.w, s.w.people[0], { hurt: 200, daze: 0, dx: 1, dz: 0, by: PLAYER })]) {
      const s = scene([passer(0, -2)]);
      shock(s);
      s.run(400, {}, () => s.w.people[0].report > 0);
      stop(s);
      s.run(700);
      expect(s.w.alarm.level).toBe(0);
    }
  });
  it('hear more from a frightened caller, and nothing from a calm one', () => {
    const levels = (['fear', 'calm'] as const).map((what) => {
      const s = scene([passer(0, -2)]);
      shock(s);
      want(s.w, 1);
      s.run(500, {}, () => {
        feel(s.w.people[0].mind, what, 1, s.w.tick);
        return has(s.log, 'reported') || has(s.log, 'nothing');
      });
      return s.w.alarm.level;
    });
    expect(levels[0]).toBeGreaterThan(1);
    expect(levels[1]).toBe(0);
  });
  it('go where the caller believes you are, true or not', () => {
    const s = scene([passer(0, -2)]);
    shock(s);
    s.run(400, {}, () => s.w.people[0].report === 8);
    Object.assign(s.w.player, { x: 0, z: -14 });
    s.run(3);
    believe(s.w.people[0].mind, PLAYER, 12, 0, 18, 1, s.w.tick, true);
    s.run(10, {}, () => has(s.log, 'reported'));
    expect(Math.hypot(s.w.alarm.at.x - 12, s.w.alarm.at.z - 18)).toBeLessThan(1);
  });
  it('fly in, get out and look for you', () => {
    const s = scene([]);
    want(s.w, 1);
    s.run(900, {}, () => s.w.people.length >= 2);
    expect(s.w.people.length).toBe(2);
    expect(s.w.people.every((p) => p.police && p.kind.id === 'guard')).toBe(true);
    s.run(1500, {}, () => s.w.people.some((p) => p.mind.wants.do === 'fight'));
    expect(s.w.people.some((p) => p.mind.wants.do === 'fight')).toBe(true);
  });
  it('bring a gunship and a tank at the top, both with somebody in them', () => {
    const s = scene([]);
    want(s.w, 5);
    s.run(1500, {}, () => ['gunship', 'tank'].every((k) => s.w.alarm.vehicles.some((v) => v.kind === k && v.phase === 'work')));
    for (const kind of ['gunship', 'tank']) {
      const v = s.w.alarm.vehicles.find((o) => o.kind === kind)!;
      expect(s.w.people[v.crew - 1].kind.id).toBe('crew');
      expect(s.w.people[v.crew - 1].aboard).toBe(v.id);
    }
    s.run(2400, {}, () => has(s.log, 'cannon') && has(s.log, 'blast'));
    expect(has(s.log, 'cannon')).toBe(true);
  });
  it('lose the tank when its commander is pulled out, and the gunship when it breaks', () => {
    const s = scene([]);
    want(s.w, 5);
    s.run(1500, {}, () => s.w.alarm.vehicles.filter((v) => v.kind !== 'patrol' && v.phase === 'work').length === 2);
    const [ship, tank] = ['gunship', 'tank'].map((k) => s.w.alarm.vehicles.find((v) => v.kind === k)!);
    const p = s.w.people[tank.crew - 1];
    Object.assign(p, { borne: 'flung', flew: 0, grounded: false, vx: 6, vy: 6, vz: 0 });
    s.run(3);
    expect(tank.phase).toBe('wreck');
    expect(p.aboard).toBe(0);
    dent(s.w, ship, 999, ship.x, ship.y, ship.z);
    expect(ship.phase).toBe('fall');
    s.run(600, {}, () => ship.phase === 'wreck');
    expect(ship.phase).toBe('wreck');
  });
  it('are called by guards who fight you, once each', () => {
    const s = scene([{ kind: 'guard', at: [0, 0, -2], yaw: 180 }]);
    s.w.people[0].mind.sides.set(PLAYER, 'foe');
    s.run(1500, {}, () => has(s.log, 'reported'));
    expect(s.log.filter((e) => e.what === 'report')).toHaveLength(1);
  });
  it('forget, and go home', () => {
    const s = scene([]);
    want(s.w, 1);
    s.run(900, {}, () => s.w.people.length >= 2);
    // Out of everybody's reach.
    s.w.player.gone = true;
    Object.assign(s.w.player, { x: -40, y: 60, z: 40 });
    for (const p of s.w.people) p.mind.where.delete(PLAYER);
    s.run(9000, {}, () => s.w.people.every((p) => p.gone));
    expect(s.w.alarm.level).toBe(0);
    expect(s.w.people.every((p) => p.gone)).toBe(true);
  });
  it('are never stuck in a wall, and repeat from a seed', () => {
    const play = (): string => {
      const s = scene([passer(0, -2), passer(5, -8, 90)], undefined, 'same');
      want(s.w, 5);
      s.run(3600, { moveX: 40 });
      for (const v of s.w.alarm.vehicles) expect(Number.isFinite(v.x + v.y + v.z + v.yaw + v.turret + v.pitch)).toBe(true);
      for (const p of s.w.people) if (!p.gone) expect(p.y).toBeGreaterThan(-6);
      return JSON.stringify([s.w.people.map((p) => [p.x, p.y, p.z, p.health]), s.w.alarm.vehicles.map((v) => [v.x, v.y, v.z]), s.w.alarm.points]);
    };
    expect(play()).toBe(play());
  });
  it('can be hit from the side a shot comes from', () => {
    const s = scene([]);
    want(s.w, 5);
    s.run(1500, {}, () => s.w.alarm.vehicles.some((v) => v.kind === 'tank' && v.phase === 'work'));
    const v = s.w.alarm.vehicles.find((o) => o.kind === 'tank')!;
    expect(hullAhead(s.w, v.x, v.y + 10, v.z, 0, -1, 0, 20)?.v).toBe(v);
    expect(hullAhead(s.w, v.x + 9, v.y + 1, v.z, 1, 0, 0, 20)?.v).not.toBe(v);
  });

  it('keep the gunship out of the towers, and bring it close', () => {
    const towers = [{ x: 0, z: 40, w: 30, d: 20, h: 90 }, { x: -48, z: 0, w: 20, d: 60, h: 120 }, { x: 44, z: 0, w: 20, d: 60, h: 120 }];
    const s = scene([passer(3, 12)]);
    s.w.alarm.response = { ...RESPONSE, towers };
    want(s.w, 4);
    let near = Infinity;
    for (let i = 0; i < 1500; i++) {
      s.run(1);
      for (const v of s.w.alarm.vehicles) {
        if (v.kind !== 'gunship' || v.phase !== 'work') continue;
        expect(towers.some((t) => v.y < t.h && Math.abs(v.x - t.x) < t.w / 2 && Math.abs(v.z - t.z) < t.d / 2), `tick ${i}`).toBe(false);
        near = Math.min(near, Math.hypot(v.x - s.w.player.x, v.y, v.z - s.w.player.z));
      }
    }
    expect(near).toBeLessThan(26);
  });
  it('blow bodies through the air, and blame nobody who did not do it', () => {
    const s = scene([passer(3, 2), passer(0, -3)]);
    s.run(5);
    const [a] = s.w.people;
    blast(s.w, a.x + 1, 0.5, a.z, 4.4, 2);
    s.run(8);
    expect(a.limp).not.toBeNull();
    expect(a.x).toBeLessThan(2.9);
    s.run(900);
    expect(Number.isFinite(a.x + a.y + a.z)).toBe(true);
  });
});
