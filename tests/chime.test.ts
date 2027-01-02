import { describe, expect, it } from 'vitest';
import { CHIME, chimeAt, dreams } from '../src/sim/chime.ts';
import { STILL } from '../src/sim/input.ts';
import { PLAYER } from '../src/sim/mind.ts';
import { createWorld, step, type Place } from '../src/sim/world.ts';
import { KINDS } from '../src/content/index.ts';
import { box } from '../src/content/shape.ts';

const place: Place = { boxes: [box(-40, -1, -40, 40, 0, 40, 'paving')], doors: [], start: { x: 0, y: 0, z: 9, yaw: 0 }, reach: [-20, -20, 20, 20, 3], speaker: () => ({ x: 20, y: 7, z: 0 }) };
const ticks = (seconds: number): number => Math.round(seconds * 60);

describe('the evening tune', () => {
  it('plays at the same times for everybody', () => {
    expect([chimeAt(0), chimeAt(CHIME.first - 0.1), chimeAt(CHIME.first + CHIME.long + 1)]).toEqual([-1, -1, -1]);
    expect(chimeAt(CHIME.first + CHIME.every + 3)).toBeCloseTo(3);
  });

  it('stops walkers, lets them look up, and then they go on', () => {
    const w = createWorld(place, 'chime', { id: 'x', name: 'x', people: [{ kind: 'bystander', at: [-15, 0, 0], route: [[15, 0, 0], [-15, 0, 0]] }] }, KINDS);
    w.sky = CHIME.first - 2;
    const [p] = w.people;
    for (let i = 0; i < ticks(2); i++) step(w, STILL);
    const before = p.x;
    for (let i = 0; i < ticks(5); i++) step(w, STILL);
    const during = p.x;
    expect(dreams(w, p)).toBe(true);
    for (let i = 0; i < ticks(5); i++) step(w, STILL);
    expect(Math.abs(p.x - during)).toBeLessThan(0.05);
    expect(p.pitch).toBeGreaterThan(0.25);
    for (let i = 0; i < ticks(14); i++) step(w, STILL);
    expect(Math.abs(p.x - during)).toBeGreaterThan(3);
    expect(Math.abs(p.pitch)).toBeLessThan(0.05);
    expect(before).not.toBe(during);
  });

  it('dulls a guard who looks at you, and gives focus back', () => {
    const seen = (sky: number): [number, number] => {
      const w = createWorld(place, 'chime', { id: 'x', name: 'x', people: [{ kind: 'guard', at: [0, 0, 0], yaw: 180 }] }, KINDS);
      w.sky = sky;
      w.player.lift = 0.2;
      w.player.grounded = false;
      for (let i = 0; i < 40; i++) step(w, STILL);
      return [w.people[0].mind.sees.get(PLAYER) ?? 0, w.player.lift];
    };
    const [wide, dull] = [seen(0), seen(CHIME.first + 6)];
    expect(wide[0]).toBeGreaterThan(0.3);
    expect(dull[0]).toBeLessThan(wide[0] * 0.5);
  });
});
