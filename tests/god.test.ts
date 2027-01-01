import { beforeEach, describe, expect, it, vi } from 'vitest';
import { lastSpot, stay } from '../src/app/stay.ts';
import { ARMOR, BLOCK, DOORS, GUNS, KINDS, START } from '../src/content/index.ts';
import { GUN_IDS, newArm, take } from '../src/sim/guns.ts';
import { BUTTON, STILL } from '../src/sim/input.ts';
import { PLAYER } from '../src/sim/mind.ts';
import { createWorld, step } from '../src/sim/world.ts';

const scene = (): ReturnType<typeof createWorld> => {
  const w = createWorld({ boxes: BLOCK, doors: DOORS, start: START }, 'god', { id: 'god', name: 'God', people: [] }, KINDS);
  Object.assign(w.arm, newArm({ ...w.arm, kinds: GUNS, armor: ARMOR }));
  Object.assign(w.powers, { left: 'hold', right: 'burst', basic: true });
  w.god = true;
  return w;
};

describe('God Mode', () => {
  it('nothing knocks you out, and focus is always full', () => {
    const w = scene();
    for (let i = 0; i < 300; i++) {
      w.hurtPlayer(80, PLAYER, 0, 1);
      step(w, { ...STILL, buttons: BUTTON.listen });
    }
    expect([w.player.gone, w.player.health, w.player.lift]).toEqual([false, 100, 1]);
    expect(w.powers.slow).toBe(1);
  });

  it('no gun runs dry', () => {
    for (const kind of GUN_IDS) {
      const w = scene();
      take(w.arm, kind);
      w.arm.out = true;
      let shots = 0;
      for (let i = 0; i < 3000 && shots <= GUNS[kind].rounds * 2; i++) {
        step(w, { ...STILL, buttons: i % 2 ? BUTTON.spike : 0 });
        shots += w.happened.filter((e) => e.what === 'fire').length;
        expect(w.happened.some((e) => e.what === 'dry' || e.what === 'toss' || e.what === 'load')).toBe(false);
      }
      expect(shots, kind).toBeGreaterThan(GUNS[kind].rounds * 2);
    }
  });

  it('the guard\u2019s gun hangs on the shelves, and only then', () => {
    for (const god of [true, false]) {
      const w = scene();
      w.god = god;
      for (let i = 0; i < 14; i++) step(w, { ...STILL, buttons: BUTTON.gun });
      step(w, { ...STILL, buttons: BUTTON.gun, pitch: 0.33 });
      expect(w.arm.shelves?.pick).toBe(god ? 'taken' : 'rifle');
    }
  });
});

describe('an update while you play', () => {
  const kept = new Map<string, string>();
  beforeEach(() => {
    kept.clear();
    vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v), removeItem: (k: string) => kept.delete(k) });
  });
  const where = (): { map: string; situation: string; system: string; hands: [string, string]; pitch: number } => ({ map: 'crossing', situation: 'mile', system: 'lucid', hands: ['hold', 'burst'], pitch: 0.2 });

  it('goes on where you were, once, and only in another build', () => {
    const w = scene();
    w.player.grounded = true;
    const clock = vi.spyOn(Date, 'now').mockReturnValue(1e12);
    stay('one', w, where);
    clock.mockRestore();
    const text = kept.get('telepath.spot')!;
    expect(lastSpot('one', 1e12 + 5000)).toBe(null);
    kept.set('telepath.spot', text);
    expect(lastSpot('two', 1e12 + 999_999)).toBe(null);
    kept.set('telepath.spot', text);
    expect(lastSpot('two', 1e12 + 5000)).toMatchObject({ map: 'crossing', god: true, at: [w.player.x, w.player.y, w.player.z, w.player.yaw, 0.2] });
    expect(lastSpot('two', 1e12 + 5000)).toBe(null);
  });
});
