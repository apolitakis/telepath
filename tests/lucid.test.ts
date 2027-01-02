import { describe, expect, it } from 'vitest';
import { BLOCK, BLOCK_AIR, DECK, DOORS, KINDS, POST, PRIZE, ROOFTOP, ROOF_AIR, STANDS, START } from '../src/content/index.ts';
import { BUTTON, STILL, type InputFrame } from '../src/sim/input.ts';
import { pace } from '../src/sim/lucid.ts';
import { PLAYER, ruling, sideOf } from '../src/sim/mind.ts';
import { headOf, type Cast, type Person } from '../src/sim/people.ts';
import { turnTo } from '../src/sim/walker.ts';
import { createWorld, eyesOf, step, type Happening, type Place } from '../src/sim/world.ts';

const city: Place = { boxes: BLOCK, doors: DOORS, start: START, stands: STANDS, post: POST, prize: PRIZE, air: BLOCK_AIR };
const roof: Place = { boxes: ROOFTOP, doors: [], start: DECK, reach: [-13, 64.5, 28.5, 87.5, DECK.y + 5], air: ROOF_AIR };
/** Nothing but a street, a wall on the right at x = 2, and one across at z = -20. */
const street: Place = { boxes: [{ x0: -40, y0: -1, z0: -40, x1: 40, y1: 0, z1: 40, skin: 'paving' }, { x0: 2, y0: 0, z0: -30, x1: 3, y1: 12, z1: 30, skin: 'plaster' }, { x0: -40, y0: 0, z0: -21, x1: 2, y1: 6, z1: -20, skin: 'plaster' }], doors: [], start: { x: 0, y: 0, z: 8, yaw: 0 } };
const spares = new Map([city, roof, street].map((p) => [p, createWorld(p, 'spare')]));

function scene(people: Cast[] = [], place = street, at: Place['start'] = { x: 0, y: 0, z: 8, yaw: 0 }) {
  const w = createWorld(place, 'lucid', { id: 't', name: 't', people, start: at }, KINDS, spares.get(place) ?? spares.get(street));
  [w.powers.left, w.powers.right] = ['hold', 'push'];
  const log: Happening[] = [];
  const run = (ticks: number, input: Partial<InputFrame> = {}, each: () => void = () => {}): void => {
    for (let i = 0; i < ticks; i++) {
      step(w, { ...STILL, yaw: w.player.yaw, pitch: w.player.pitch, ...input });
      log.push(...w.happened);
      each();
    }
  };
  const look = (p: Person): Partial<InputFrame> => {
    const [ex, ey, ez] = eyesOf(w);
    return { yaw: turnTo(p.x - ex, p.z - ez), pitch: Math.atan2(headOf(p) - 0.3 - ey, Math.hypot(p.x - ex, p.z - ez)) };
  };
  const did = (what: Happening['what']): number => log.filter((e) => e.what === what).length;
  return { w, run, look, did, log };
}
const guard = (x: number, z: number, side: Cast['side'] = 'none'): Cast => ({ kind: 'guard', at: [x, 0, z], yaw: 180, side });

describe('Only the basic powers', () => {
  const basic = (...args: Parameters<typeof scene>): ReturnType<typeof scene> => {
    const s = scene(...args);
    s.w.powers.basic = true;
    return s;
  };
  it('kicks whoever you look at, from farther off than a dash', () => {
    const { w, run, look, did } = basic([guard(0, 1)]);
    run(2, { ...look(w.people[0]), buttons: BUTTON.spike });
    run(60);
    expect(did('kick')).toBe(1);
    expect(did('jab') + did('cast')).toBe(0);
    expect(w.people[0].z).toBeLessThan(-1);
  });
  it('kicks down from the air, and out of flight', () => {
    for (const fly of [false, true]) {
      const { w, run, look, did } = basic([guard(0, 0)], { ...street, air: { x0: -30, z0: -19, x1: 1, z1: 20, top: 20 } });
      run(40, { buttons: BUTTON.jump });
      if (fly) { run(10); run(3, { buttons: BUTTON.jump }); run(10); }
      expect(w.player.flying).toBe(fly);
      expect(w.player.y).toBeGreaterThan(3);
      for (let i = 0; i < 90 && did('kick') === 0; i++) run(1, { ...look(w.people[0]), moveY: 127, buttons: i % 2 ? BUTTON.spike : 0 });
      expect(did('kick')).toBe(1);
      expect(w.player.flying).toBe(false);
    }
  });
  it('steps forward at nobody, once for each press', () => {
    const { w, run, did } = basic();
    run(120, { buttons: BUTTON.spike });
    expect(did('dash')).toBe(1);
    expect(w.player.z).toBeLessThan(7);
    expect(w.player.z).toBeGreaterThan(4);
  });
  it('kicks without any focus left', () => {
    const { w, run, look, did } = basic([guard(0, 4)]);
    w.player.lift = 0;
    run(30, { ...look(w.people[0]), buttons: BUTTON.spike });
    expect(did('kick')).toBe(1);
    expect(w.player.lift).toBeGreaterThanOrEqual(0);
  });
  it('lifts, pushes and slams nobody, and runs along no wall', () => {
    const { w, run, look, did } = basic([guard(0, 4)]);
    run(40, { ...look(w.people[0]), buttons: BUTTON.left });
    run(10);
    run(40, { ...look(w.people[0]), buttons: BUTTON.right });
    run(10, { pitch: -1.2, buttons: BUTTON.right });
    run(40, { pitch: 0, buttons: BUTTON.jump });
    run(200, { buttons: BUTTON.crouch | BUTTON.slam });
    expect(['grip', 'push', 'recoil', 'snatch', 'plunge', 'slam'].map((e) => did(e as Happening['what']))).toEqual([0, 0, 0, 0, 0, 0]);
    expect(w.people[0].borne).toBeNull();
    const on = basic([], street, { x: 1.2, y: 0, z: 8, yaw: -0.1 });
    const ahead = { moveY: 127, yaw: -0.1 };
    on.run(25, { ...ahead, buttons: BUTTON.sprint });
    on.run(12, { ...ahead, buttons: BUTTON.sprint | BUTTON.jump });
    on.run(45, { ...ahead, buttons: BUTTON.sprint });
    expect(on.did('wall')).toBe(0);
  });
  it('still slows time, stops bullets and sends them back', () => {
    const { w, run, look, did } = basic([guard(0, -2, 'foe')]);
    for (let i = 0; i < 900 && !w.shots.some((s) => s.held); i++) run(1, { ...look(w.people[0]), buttons: BUTTON.left });
    run(30, { ...look(w.people[0]), buttons: BUTTON.left });
    run(2, { ...look(w.people[0]), buttons: BUTTON.left | BUTTON.right });
    run(30, { buttons: BUTTON.listen });
    expect(did('stopped')).toBeGreaterThan(0);
    expect(did('return')).toBe(1);
    expect(w.powers.slow).toBe(1);
  });
});

describe('A body that is free', () => {
  it('hops on a tap, and leaps about nine meters while the button is held', () => {
    const top = (ticks: number, hands = true): number => {
      const { w, run } = scene();
      if (!hands) w.powers.left = w.powers.right = null;
      let most = 0;
      run(ticks, { buttons: BUTTON.jump }, () => (most = Math.max(most, w.player.y)));
      run(150, {}, () => (most = Math.max(most, w.player.y)));
      return most;
    };
    expect(top(2)).toBeLessThan(1.6);
    expect(top(80)).toBeGreaterThan(8);
    expect(top(80)).toBeLessThan(11);
    expect(top(80, false)).toBeLessThan(1.6);
  });
  it('runs along a wall, and kicks off it', () => {
    const { w, run, did } = scene([], street, { x: 1.2, y: 0, z: 8, yaw: -0.1 });
    const ahead = { moveY: 127, yaw: -0.1 };
    run(25, { ...ahead, buttons: BUTTON.sprint });
    run(12, { ...ahead, buttons: BUTTON.sprint | BUTTON.jump });
    run(45, { ...ahead, buttons: BUTTON.sprint });
    expect(did('wall')).toBe(1);
    expect(w.player.wall).not.toBeNull();
    expect(w.player.y).toBeGreaterThan(1);
    const { x } = w.player;
    run(20, { ...ahead, buttons: BUTTON.sprint | BUTTON.jump });
    expect(did('kickoff')).toBe(1);
    expect(w.player.x).toBeLessThan(x - 0.8);
  });
  it('comes down hard and throws people over', () => {
    const { w, run, did } = scene([guard(1, 6), guard(-1, 9), guard(0, -8)]);
    run(40, { buttons: BUTTON.jump });
    run(5);
    run(3, { buttons: BUTTON.slam });
    run(120);
    expect(did('slam')).toBe(1);
    expect(w.people[0].health).toBeLessThan(100);
    expect(w.people[1].health).toBeLessThan(100);
    expect(w.people[2].health).toBe(100);
    expect(w.people.every((p) => p.borne === null)).toBe(true);
  });
  it('kicks whoever it dashes into', () => {
    const { w, run, did } = scene([guard(0, 5.4)]);
    run(2, { buttons: BUTTON.dash, moveY: 127 });
    run(90);
    expect(did('kick')).toBe(1);
    expect(w.people[0].z).toBeLessThan(2.5);
  });
});

describe('Time', () => {
  it('crawls while you listen, until the store is empty, and then waits for a new try', () => {
    const { w, run, did } = scene();
    run(10, { buttons: BUTTON.listen });
    expect(pace(w)).toBeCloseTo(0.2, 2);
    run(200, { buttons: BUTTON.listen });
    expect(pace(w)).toBe(1);
    expect(did('crawl')).toBe(1);
    run(200);
    run(10, { buttons: BUTTON.listen });
    expect(did('crawl')).toBe(2);
  });
  it('runs as always with other powers in your hands', () => {
    const { w, run } = scene();
    [w.powers.left, w.powers.right] = ['borrow', 'give'];
    run(20, { buttons: BUTTON.listen });
    expect(pace(w)).toBe(1);
  });
});

describe('Hold and push', () => {
  it('lifts somebody, holds them there, and throws them into a wall', () => {
    const { w, run, look, did } = scene([guard(0, 1)]);
    const [g] = w.people;
    const to = look(g);
    run(60, { ...to, buttons: BUTTON.left });
    expect(g.borne).toBe('held');
    run(40, { yaw: 0, pitch: 0.35, buttons: BUTTON.left });
    expect(g.y).toBeGreaterThan(1.2);
    run(2, { yaw: 0, pitch: 0.1, buttons: BUTTON.left | BUTTON.right });
    run(160, { yaw: 0 });
    expect(did('thud')).toBeGreaterThan(0);
    expect(g.health).toBeLessThan(70);
    expect(g.borne).toBeNull();
    expect(g.z).toBeLessThan(-8);
  });
  it('takes a gun with a tap, and then he comes with his hands', () => {
    const { w, run, look, did } = scene([guard(0, 2, 'foe')]);
    const [g] = w.people;
    run(5, { ...look(g), buttons: BUTTON.left });
    run(400);
    expect(did('snatch')).toBe(1);
    expect(g.disarmed).toBe(true);
    expect(did('shot')).toBe(0);
  });
  it('stops every bullet, and sends them home', () => {
    const { w, run, did, look } = scene([guard(0, -4, 'foe')]);
    w.mercy = true;
    const [g] = w.people;
    for (let i = 0; i < 900 && w.shots.length === 0; i++) run(1, { yaw: 0 });
    expect(w.shots.length).toBe(1);
    run(40, { yaw: 0, buttons: BUTTON.left });
    expect(did('stopped')).toBe(3);
    expect(did('hurt')).toBe(0);
    expect(w.shots.every((s) => s.held)).toBe(true);
    const { health } = g;
    run(2, { ...look(g), buttons: BUTTON.left | BUTTON.right });
    run(40, { yaw: 0 });
    expect(did('return')).toBe(1);
    expect(g.health).toBeLessThan(health);
  });
  it('lets them fall when the hand opens', () => {
    const { w, run, did } = scene([guard(0, -4, 'foe')]);
    for (let i = 0; i < 900 && w.shots.length === 0; i++) run(1, { yaw: 0 });
    run(40, { yaw: 0, buttons: BUTTON.left });
    run(1, { yaw: 0 });
    expect(did('spill')).toBe(3);
    expect(w.shots.length).toBe(0);
  });
  it('pushes you off a wall when nobody is there', () => {
    const { w, run, did } = scene();
    run(4, { pitch: -1.4, buttons: BUTTON.right });
    let top = 0;
    run(70, {}, () => (top = Math.max(top, w.player.y)));
    expect(did('recoil')).toBe(1);
    expect(top).toBeGreaterThan(2.5);
  });
  it('gives some of the store back for a close call', () => {
    const { w, run, did } = scene();
    w.player.lift = 0.3;
    w.player.grounded = false;
    w.shots.push({ x: 0.7, y: 1.3, z: 0, dx: 0, dy: 0, dz: 1, by: 1, age: 0 });
    run(20);
    expect(did('close')).toBe(1);
  });
  it('frightens whoever sees it often enough', () => {
    const { w, run, look } = scene([guard(0, 2), guard(-3, 1), guard(-4, 3)]);
    w.mercy = true;
    for (let i = 0; i < 40; i++) run(3, { yaw: 0.4 });
    for (let k = 0; k < 8 && ruling(w.people[1].mind) !== 'fear'; k++) {
      run(40, { ...look(w.people[0]), buttons: BUTTON.left });
      w.player.lift = 1;
      run(50, { yaw: 0.3 });
    }
    expect(ruling(w.people[1].mind)).toBe('fear');
    expect(sideOf(w.people[0].mind, PLAYER)).toBe('foe');
  });
});

describe('Anything can happen', () => {
  it('keeps everybody in the world while somebody plays wildly', () => {
    for (const [place, start] of [[city, { x: 2, y: 0, z: 8, yaw: 0 }], [roof, DECK]] as const) {
      const { w, run, did } = scene([guard(0, 0), guard(4, 2, 'foe'), { kind: 'officer', at: [-3, 0, 3] }, { kind: 'bystander', at: [3, 0, 5] }].map((p) => ({ ...p, at: [p.at[0] + (place === roof ? 9 : 0), start.y, p.at[2] + (place === roof ? 73 : 0)] }) as Cast), place, start);
      w.mercy = true;
      const bits = [BUTTON.jump, BUTTON.left, BUTTON.right, BUTTON.dash, BUTTON.crouch, BUTTON.listen, BUTTON.sprint, BUTTON.spike];
      let yaw = 0;
      let buttons = 0;
      for (let i = 0; i < 700; i++) {
        if (w.rng.next() < 0.5) buttons ^= bits[w.rng.int(bits.length)];
        yaw += (w.rng.next() - 0.5) * 1.5;
        run(6, { yaw, pitch: w.rng.next() * 2 - 1, buttons, moveY: 127 });
        for (const o of [w.player, ...w.people]) expect([o.x, o.y, o.z, o.vx, o.vy, o.vz].every(Number.isFinite)).toBe(true);
      }
      expect(w.people.filter((p) => p.y < -3).length).toBe(0);
      expect(did('back')).toBe(0);
    }
  });
});
