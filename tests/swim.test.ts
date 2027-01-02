import { expect, test } from 'vitest';
import { CITY_AIR, CITY_HALF, cityTiles, cityWaters, course, landAt, rectOf, RIVERS, tileAt, TILES } from '../src/content/city/index.ts';
import { DISTRICT, DISTRICT_DOORS } from '../src/content/index.ts';
import { BUTTON } from '../src/sim/input.ts';
import { grownAt, levels } from '../src/sim/growth.ts';
import { movePlayer, newPlayer, PLAIN, type Gait, type Player } from '../src/sim/player.ts';
import { Space } from '../src/sim/solid.ts';

/** Somebody without any power, who holds the stick forward and nothing else. */
const gait: Gait = { ...PLAIN, fly: false, waters: cityWaters, grown: grownAt(levels(0)) };
const space = new Space(DISTRICT, DISTRICT_DOORS, [], cityTiles);

/** Swims one way until dry, and says how many seconds that took. */
function swim(x: number, z: number, yaw: number, seconds: number, buttons = 0): { p: Player; t: number; dry: boolean } {
  const p = newPlayer(x, -3.4, z, yaw);
  space.move(x, z);
  for (let t = 0; t < seconds * 60; t++) {
    space.move(p.x, p.z);
    movePlayer(space, p, { moveX: 0, moveY: 127, buttons, yaw, pitch: 0 } as never, gait, () => {});
    if (!p.climb && p.grounded && p.y > -2.9) return { p, t: t / 60, dry: true };
  }
  return { p, t: seconds, dry: false };
}

/** Straight ahead first. Who ends up under a bridge, or in the mouth of a river, swims on beside it and tries again. */
function out(x: number, z: number, yaw: number, seconds: number): Player | null {
  const first = swim(x, z, yaw, seconds);
  if (first.dry) return null;
  for (const turn of [Math.PI / 2, -Math.PI / 2]) {
    const beside = swim(first.p.x, first.p.z, yaw + turn, 20);
    if (beside.dry || swim(beside.p.x, beside.p.z, yaw, 34).dry) return null;
  }
  return first.p;
}
const at = (p: Player): string => `${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}`;

test('whoever falls into a river without any power gets out on either side, by swimming forward', () => {
  const stuck: string[] = [];
  for (const r of RIVERS) course(r).forEach((s, k) => {
    if (k % 4 || Math.max(Math.abs(s.x), Math.abs(s.z)) > CITY_HALF - 30 || landAt(...tileAt(s.x, s.z)) === 'sea') return;
    for (const side of [-1, 1]) {
      const p = out(s.x, s.z, Math.atan2(s.dz * side, -s.dx * side), s.half / 2.4 + 9);
      if (p) stuck.push(`${r.id} ${k} ${side}: ${at(p)}`);
    }
  });
  expect(stuck).toEqual([]);
});
test('and out of the sea along every shore', () => {
  const stuck: string[] = [];
  let many = 0;
  for (let j = 0; j < TILES; j++) for (let i = 0; i < TILES; i++) {
    if (landAt(i, j) === 'sea') continue;
    const [x0, z0, x1, z1] = rectOf(i, j);
    for (const [di, dj, yaw] of [[-1, 0, -Math.PI / 2], [1, 0, Math.PI / 2], [0, -1, Math.PI], [0, 1, 0]] as const) {
      const [a, b] = [i + di, j + dj];
      if (a >= 0 && b >= 0 && a < TILES && b < TILES && landAt(a, b) !== 'sea') continue;
      for (const k of [0.13, 0.37, 0.71]) {
        many++;
        const x = di ? (di < 0 ? x0 - 12 : x1 + 12) : x0 + (x1 - x0) * k, z = dj ? (dj < 0 ? z0 - 12 : z1 + 12) : z0 + (z1 - z0) * k;
        const p = out(x, z, yaw, 14);
        if (p) stuck.push(`${landAt(i, j)} ${i} ${j}: from ${x.toFixed(0)}, ${z.toFixed(0)} to ${at(p)}`);
      }
    }
  }
  expect(many).toBeGreaterThan(100);
  expect(stuck).toEqual([]);
});
test('from as far out as one can get, the tide brings a swimmer back in about a minute', () => {
  const x = CITY_HALF + 1150, z = -300, { p, t, dry } = swim(x, z, Math.PI / 2, 100, BUTTON.sprint);
  expect(dry, at(p)).toBe(true);
  expect(t).toBeLessThan(90);
});
test('water takes any fall and any dive without a scratch, and whoever dives in swims', () => {
  const river = course(RIVERS.find((r) => r.id === 'sumi')!), s = river[Math.floor(river.length * 0.56) + 6];
  for (const flying of [false, true]) {
    const p = newPlayer(s.x, 60, s.z, 0), heard: string[] = [];
    Object.assign(p, { grounded: false, vy: -45, flying, flown: 99 });
    space.move(p.x, p.z);
    let blows = 0;
    for (let t = 0; t < 400 && !p.swims; t++) {
      movePlayer(space, p, { moveX: 0, moveY: 127, buttons: flying ? BUTTON.sprint : 0, yaw: 0, pitch: -1.5 } as never, { ...gait, frail: true, fly: true }, (what) => heard.push(what), flying ? CITY_AIR : undefined);
      if (p.blow) blows++;
    }
    expect([p.swims, blows, heard.includes('splash'), heard.includes('land')], `flying ${flying}`).toEqual([true, 0, true, false]);
  }
});
test('flying low over the water stays over it', () => {
  const p = newPlayer(CITY_HALF + 300, -2, 0, 0);
  Object.assign(p, { grounded: false, flying: true, flown: 99 });
  space.move(p.x, p.z);
  for (let t = 0; t < 300; t++) { space.move(p.x, p.z); movePlayer(space, p, { moveX: 0, moveY: 127, buttons: 0, yaw: 0, pitch: -0.15 } as never, { ...gait, frail: true, fly: true }, () => {}, CITY_AIR); expect(p.y).toBeGreaterThan(cityWaters.level); }
  expect(p.flying).toBe(true);
});
