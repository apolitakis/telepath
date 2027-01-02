import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Controls } from '../src/app/controls.ts';
import { loadSettings } from '../src/app/settings.ts';
import { casts, CASTS, FREE, QUICK } from '../src/content/keys.ts';
import { GUNS, KINDS } from '../src/content/index.ts';
import { tally } from '../src/sim/growth.ts';
import { BUTTON, STILL, type InputFrame } from '../src/sim/input.ts';
import { FIRST, knows } from '../src/sim/known.ts';
import { headOf, type Cast, type Person } from '../src/sim/people.ts';
import { turnTo } from '../src/sim/walker.ts';
import { createWorld, eyesOf, step, type Happening, type Place } from '../src/sim/world.ts';
import { ACTIONS } from '../src/ui/prompts.ts';

const street: Place = { air: { x0: -60, z0: -60, x1: 60, z1: 60, top: 60 }, boxes: [{ x0: -60, y0: -1, z0: -60, x1: 60, y1: 0, z1: 60, skin: 'paving' }], doors: [], start: { x: 0, y: 0, z: 8, yaw: 0 } };
const guard = (x: number, z: number, side: Cast['side'] = 'none'): Cast => ({ kind: 'guard', at: [x, 0, z], yaw: 180, side });
function scene(people: Cast[] = [], strength: 'found' | 'plain' | 'full' = 'plain', found: string[] = [], basic = true) {
  const w = createWorld(street, 'known', { id: 't', name: 't', people }, KINDS);
  for (const id of found) w.growth.found.add(id);
  w.growth.strength = strength;
  tally(w.growth);
  [w.powers.left, w.powers.right] = ['hold', 'push'];
  w.powers.basic = basic;
  w.mercy = true;
  const log: Happening[] = [];
  const run = (ticks: number, input: Partial<InputFrame> = {}): void => {
    for (let i = 0; i < ticks; i++) {
      step(w, { ...STILL, yaw: w.player.yaw, pitch: w.player.pitch, ...input });
      log.push(...w.happened);
    }
  };
  const look = (p: Person): Partial<InputFrame> => {
    const [ex, ey, ez] = eyesOf(w);
    return { yaw: turnTo(p.x - ex, p.z - ez), pitch: Math.atan2(headOf(p) - 0.4 - ey, Math.hypot(p.x - ex, p.z - ez)) };
  };
  const did = (what: Happening['what']): number => log.filter((e) => e.what === what).length;
  return { w, run, look, did, lacked: () => log.filter((e) => e.what === 'unready').map((e) => e.lacks) };
}

describe('A key for each power', () => {
  it('bursts without streaming afterwards, however long it is held', () => {
    const { w, run, look, did } = scene([guard(0, 4)]);
    run(90, { ...look(w.people[0]), buttons: BUTTON.burst });
    expect([did('bloom'), w.powers.flow]).toEqual([1, null]);
  });
  it('streams without a burst before, until you let go', () => {
    const { w, run, look, did } = scene([guard(0, 4)]);
    run(40, { ...look(w.people[0]), buttons: BUTTON.pour });
    expect(w.powers.flow?.t).toBeGreaterThan(20);
    expect(did('bloom')).toBe(0);
    expect(w.people[0].soak).toBeGreaterThan(0);
    run(2);
    expect(w.powers.flow).toBeNull();
  });
  it('streams after a burst while that is still held, as on a controller', () => {
    const { w, run, look, did } = scene([guard(0, 4)]);
    run(60, { ...look(w.people[0]), buttons: BUTTON.right });
    expect(did('bloom')).toBe(1);
    expect(w.powers.flow?.t).toBeGreaterThan(0);
  });
  it('lifts with one and stops bullets with the other', () => {
    const lift = scene([guard(0, 4)], 'full');
    lift.run(60, { ...lift.look(lift.w.people[0]), buttons: BUTTON.lift });
    expect(lift.w.powers.grip?.who).toBe(1);
    const stop = scene([guard(0, 4)], 'full');
    stop.run(60, { ...stop.look(stop.w.people[0]), buttons: BUTTON.stop });
    expect(stop.w.powers.grip?.who).not.toBe(1);
    expect(stop.w.powers.grip).not.toBeNull();
    stop.run(3);
    expect(stop.w.powers.grip).toBeNull();
  });
  it('comes down hard from a jump and out of flight, and never by crouching', () => {
    const { w, run, did } = scene([], 'full');
    const up = (): void => { run(30, { buttons: BUTTON.jump }); run(2); run(2, { buttons: BUTTON.jump }); run(20); };
    up();
    expect(w.player.flying).toBe(true);
    run(4, { buttons: BUTTON.crouch });
    expect([w.player.flying, did('plunge')]).toEqual([true, 0]);
    run(1, { buttons: BUTTON.slam });
    expect([w.player.flying, did('plunge')]).toEqual([false, 1]);
    run(120);
    expect(did('slam')).toBe(1);
  });
  it('gathers a black hole with a gun in the hand, and lowers the gun for it', () => {
    const { w, run } = scene([guard(0, -4)]);
    Object.assign(w.arm, { kinds: GUNS, out: true });
    run(20, { buttons: BUTTON.orb });
    expect(w.powers.orb.held).not.toBeNull();
    expect(w.arm.away).toBeGreaterThan(0);
  });
});

describe('Powers you do not have yet', () => {
  it('come with the first Keepsakes: Stream, and then Black Hole', () => {
    const none = scene([], 'found');
    expect(casts(none.w).filter((p) => p.known).map((p) => p.id)).toEqual(['slow', 'burst', 'strike', 'leap']);
    none.run(5, { buttons: BUTTON.pour });
    none.run(5);
    none.run(5, { buttons: BUTTON.orb });
    none.run(5);
    none.run(5, { buttons: BUTTON.stop });
    none.run(30);
    none.run(5, { buttons: BUTTON.lift });
    expect(none.lacked()).toEqual(['pour', 'orb', 'stop', 'hold']);
    expect([none.w.powers.flow, none.w.powers.orb.held, none.w.powers.grip]).toEqual([null, null, null]);
    const some = scene([], 'found', ['focus-mile-0', 'reach-mile-0']);
    expect([knows(some.w, 'pour'), knows(some.w, 'orb')]).toEqual([true, false]);
    const more = scene([], 'found', ['focus-mile-0', 'focus-mile-1', 'force-mile-0', 'force-mile-1', 'force-mile-2', 'force-mile-3']);
    expect(knows(more.w, 'orb')).toBe(true);
  });
  it('are all there at full strength', () => {
    expect(casts(scene([], 'full').w).every((p) => p.known)).toBe(true);
    expect(casts(scene([], 'found', [], false).w).every((p) => p.known)).toBe(true);
  });
  it('do nothing while they are dark, and a jump is a jump', () => {
    const { w, run, look, lacked, did } = scene([guard(0, 6)]);
    w.dark = new Set(FIRST);
    run(3, { buttons: BUTTON.right });
    run(40);
    run(3, { ...look(w.people[0]), buttons: BUTTON.spike });
    run(3, { buttons: BUTTON.listen });
    expect(w.powers.slow).toBe(0);
    expect([did('bloom'), did('kick'), lacked()]).toEqual([0, 0, ['burst', 'strike', 'slow']]);
    run(30);
    run(1, { buttons: BUTTON.jump });
    let top = 0;
    for (let i = 0; i < 80; i++) { run(1, { buttons: BUTTON.jump }); top = Math.max(top, w.player.y); }
    expect(top).toBeGreaterThan(0.8);
    expect(top).toBeLessThan(2);
  });
});

describe('The keyboard', () => {
  let target = new EventTarget();
  let controls: Controls;
  const key = (type: string, code: string, more: object = {}): Event => {
    const e = Object.assign(new Event(type, { cancelable: true }), { code, key: code, ctrlKey: false, metaKey: false, altKey: false, repeat: false, ...more });
    target.dispatchEvent(e);
    return e;
  };
  const press = (code: string): number => {
    key('keydown', code);
    const { buttons } = controls.read();
    key('keyup', code);
    controls.read();
    return buttons;
  };
  const mouse = (type: string, button: number): void => void target.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { button }));
  beforeEach(() => {
    target = new EventTarget();
    vi.stubGlobal('localStorage', undefined);
    controls = new Controls(target as Window, loadSettings());
    controls.active = true;
  });

  it('has one power on each key, and none on the keys that are free', () => {
    expect(['KeyQ', 'KeyE', 'KeyF', 'KeyC', 'KeyX', 'KeyZ', 'Space', 'ArrowUp', 'KeyV', 'KeyR'].map(press)).toEqual(
      [BUTTON.listen, BUTTON.burst, BUTTON.pour, BUTTON.orb, BUTTON.slam, BUTTON.lift, BUTTON.jump, BUTTON.gun, BUTTON.use, BUTTON.load]);
    expect(press('ShiftLeft')).toBe(BUTTON.dash | BUTTON.sprint);
    const taken = CASTS.map((c) => ACTIONS[c.action][0]);
    expect(new Set(taken).size).toBe(CASTS.length);
    for (const code of [...FREE, 'KeyB']) expect(taken).not.toContain(code);
    expect(press('KeyB')).toBe(0);
  });
  it('gives E and the right mouse button to your hands with all powers', () => {
    controls.basic = false;
    expect(press('KeyE')).toBe(BUTTON.right);
  });
  it('casts whatever is chosen with the middle mouse button', () => {
    for (const { action } of QUICK) {
      controls.quick = action;
      mouse('mousedown', 1);
      const { buttons } = controls.read();
      expect(buttons).toBe(action === 'right' ? BUTTON.burst : action === 'left' ? BUTTON.stop : BUTTON[action]);
      mouse('mouseup', 1);
      controls.read();
    }
  });
  it('crouches with Control, and lets no other key with it reach the browser', () => {
    key('keydown', 'ControlLeft', { ctrlKey: true });
    const e = key('keydown', 'KeyS', { ctrlKey: true });
    expect(e.defaultPrevented).toBe(true);
    const { buttons, moveY } = controls.read();
    expect([buttons, moveY]).toEqual([BUTTON.crouch, -127]);
    key('keyup', 'ControlLeft');
    key('keyup', 'KeyS', { ctrlKey: true });
    expect(press('CapsLock')).toBe(BUTTON.crouch);
  });
  it('steers the wheel of powers with the mouse, and the view stands still', () => {
    controls.ring = { x: 0, y: 0 };
    target.dispatchEvent(Object.assign(new Event('mousemove'), { movementX: 400, movementY: 0, buttons: 0 }));
    expect(controls.ring).toEqual({ x: 1, y: 0 });
    expect(controls.yaw).toBe(0);
  });
});
