import { describe, expect, it } from 'vitest';
import { joined } from '../src/app/keepsakes.ts';
import { KINDS } from '../src/content/index.ts';
import { can, COSTS, EXTRAS, grownAt, HALFWAY, levelOf, levels, meaning, newGrowth, PLAINLY, POWER_IDS, POWERS, progress, tally, TOP } from '../src/sim/growth.ts';
import { BUTTON, STILL, type InputFrame } from '../src/sim/input.ts';
import { keepsakesNear, type Keepsake } from '../src/sim/keepsakes.ts';
import type { Cast } from '../src/sim/people.ts';
import { createWorld, step, type Happening, type Place } from '../src/sim/world.ts';

const floor: Place['boxes'] = [{ x0: -60, y0: -1, z0: -60, x1: 60, y1: 0, z1: 60, skin: 'paving' }, { x0: -2, y0: 0, z0: -30, x1: 2, y1: 0.9, z1: -28, skin: 'plaster' }];
const many = (stat: string, n: number): string[] => Array.from({ length: n }, (_, i) => `${stat}-mile-${i}`);

function scene(keepsakes: Keepsake[], found: string[] = [], people: Cast[] = [], strength: Place['strength'] = 'found') {
  const w = createWorld({ air: { x0: -60, z0: -60, x1: 60, z1: 60, top: 40 }, boxes: floor, doors: [], start: { x: 0, y: 0, z: 8, yaw: 0 }, strength, keepsakes }, 'growth', { id: 't', name: 't', people }, KINDS);
  for (const id of found) w.growth.found.add(id);
  tally(w.growth);
  [w.powers.left, w.powers.right] = ['hold', 'push'];
  w.powers.basic = w.mercy = true;
  const log: Happening[] = [];
  const run = (ticks: number, input: Partial<InputFrame> = {}): void => {
    for (let i = 0; i < ticks; i++) {
      step(w, { ...STILL, yaw: w.player.yaw, pitch: w.player.pitch, ...input });
      log.push(...w.happened);
    }
  };
  return { w, run, log, did: (what: Happening['what']): number => log.filter((e) => e.what === what).length };
}

describe('Progress in the whole game', () => {
  const far = (points: number, extras: number, strength: 'found' | 'plain' | 'full' = 'found'): number =>
    progress(newGrowth([...['focus', 'force', 'reach', 'tempo'].flatMap((s) => many(s, points)), ...EXTRAS.slice(0, extras).map((x) => `extra-${x}`)], strength));
  it('goes from 0 to 1, and every Keepsake on the way counts', () => {
    expect(far(0, 0)).toBe(0);
    for (let n = 1; n <= 230; n++) expect(far(n, 0), `${n} of each`).toBeGreaterThan(far(n - 1, 0));
    expect(far(0, 1)).toBeGreaterThan(0);
    expect(far(230, EXTRAS.length)).toBe(1);
    expect(far(340, EXTRAS.length)).toBe(1);
  });
  it('is over wherever nothing has to be found', () => expect([far(0, 0, 'plain'), far(0, 0, 'full')]).toEqual([1, 1]));
});

describe('Levels', () => {
  it('take few keepsakes at first and many later', () => {
    expect(COSTS).toHaveLength(TOP);
    expect([0, 1, 2, 3, 4, 5, 6].map(levelOf)).toEqual([0, 1, 2, 2, 3, 3, 4]);
    expect(levelOf(30)).toBe(HALFWAY);
    expect(levelOf(229)).toBe(TOP - 1);
    expect(levelOf(5000)).toBe(TOP);
  });
  it('make every number better, and leave it as it was first built halfway', () => {
    const [low, top] = [grownAt(levels(0)), grownAt(levels(TOP))];
    for (const k of Object.keys(PLAINLY) as (keyof typeof PLAINLY)[]) {
      const less = ['crawl', 'again', 'conjure', 'hail'].includes(k);
      expect(less ? low[k] > PLAINLY[k] && PLAINLY[k] > top[k] : low[k] < PLAINLY[k] && PLAINLY[k] < top[k], k).toBe(true);
    }
  });
  it('turn each power into something more once the two stats it leans on are halfway together', () => {
    for (const p of POWER_IDS) {
      const [a, b] = POWERS[p].of;
      expect(can(newGrowth([...many(a, 30), ...many(b, 29)], 'found'), true, POWERS[p].step), p).toBe(false);
      expect(can(newGrowth([...many(a, 30), ...many(b, 30)], 'found'), true, POWERS[p].step), p).toBe(true);
    }
  });
  it('count a rare one as five and an extra as a move, and nothing for what nobody knows', () => {
    expect(meaning('reach-finance-r2')).toEqual({ stat: 'reach', rare: true });
    expect(meaning('luck-mile-1')).toBe(null);
    const g = newGrowth(['reach-finance-r2', 'extra-walls', 'luck-mile-1'], 'found');
    expect(g.points).toEqual({ focus: 0, force: 0, reach: 5, tempo: 0 });
    expect([...g.moves]).toEqual(['walls']);
  });
  it('have everything in a sandbox, whatever was found', () => {
    const g = newGrowth([], 'full');
    expect(g.now).toEqual(grownAt(levels(TOP)));
    expect(g.moves.size).toBe(POWER_IDS.length + EXTRAS.length);
  });
});

describe('Keepsakes', () => {
  it('come into your hands when you touch them, once, and make you stronger', () => {
    const { w, run, did } = scene([{ id: 'force-mile-0', x: 0, y: 1, z: 4 }]);
    const before = w.growth.now.leap;
    expect(keepsakesNear(w, 50)).toHaveLength(1);
    run(90, { moveY: 127 });
    expect(did('keepsake')).toBe(1);
    expect(w.growth.level.force).toBe(1);
    expect(w.growth.now.leap).toBeGreaterThan(before);
    expect(keepsakesNear(w, 50)).toHaveLength(0);
    run(200, { moveY: -127 });
    expect(did('keepsake')).toBe(1);
  });
  it('lie on top of whatever somebody has built in their place', () => {
    const { w, run } = scene([{ id: 'force-mile-0', x: 0, y: 1, z: -29 }]);
    w.player.z = -20;
    run(2);
    expect(w.meeting.near[0].y).toBeCloseTo(1.9);
  });
  it('in glass only come out when it breaks', () => {
    const { w, run, did } = scene([{ id: 'force-mile-r0', x: 0, y: 1, z: 4 }]);
    run(60, { moveY: 127 });
    expect(did('keepsake')).toBe(0);
    w.player.z = 8;
    run(2, { buttons: BUTTON.right });
    run(60);
    expect([did('shard'), did('keepsake')]).toEqual([1, 1]);
    expect(w.growth.points.force).toBe(5);
  });
  it('that hop let you close once time crawls', () => {
    const watch: Keepsake = { id: 'tempo-mile-r0', x: 0, y: 1, z: 4, spots: [{ x: 9, y: 1, z: 0 }, { x: -9, y: 1, z: 0 }, { x: 0, y: 1, z: -9 }] };
    const fast = scene([watch]);
    fast.run(60, { moveY: 127 });
    expect([fast.did('hop') > 0, fast.did('keepsake')]).toEqual([true, 0]);
    const slow = scene([watch]);
    slow.run(160, { moveY: 127, buttons: BUTTON.listen });
    expect(slow.did('keepsake')).toBe(1);
  });
  it('that fly go their round, and the stream holds them', () => {
    const way = [{ x: 0, y: 2, z: 0 }, { x: 0, y: 3, z: -20 }, { x: 20, y: 3, z: -20 }, { x: 20, y: 3, z: 0 }];
    const { w, run, did } = scene([{ id: 'reach-mile-r0', x: 0, y: 2, z: 0, way }]);
    run(40);
    expect(did('kite')).toBe(1);
    expect(w.meeting.near[0].z).toBeLessThan(-2);
    expect(did('keepsake')).toBe(0);
  });
  it('are nowhere to be seen where powers are only shown, or are all there', () => {
    for (const strength of ['plain', 'full'] as const) {
      const { w, run, did } = scene([{ id: 'force-mile-0', x: 0, y: 1, z: 6 }], [], [], strength);
      run(60, { moveY: 127 });
      expect([did('keepsake'), keepsakesNear(w, 50).length]).toEqual([0, 0]);
    }
  });
});

describe('The step changes', () => {
  const crowd: Cast[] = [0, 1, 2, 3].map((i) => ({ kind: 'bystander', at: [i * 5, 0, 4 - i], yaw: 180 }));
  const hitBy = (found: string[]): { down: number; arcs: number } => {
    const { w, run, did } = scene([], found, crowd);
    run(2, { buttons: BUTTON.right });
    run(60);
    return { down: w.people.filter((p) => p.soak > 0).length, arcs: did('arc') };
  };
  it('send lightning from one to the next after a Burst', () => {
    expect(hitBy([])).toEqual({ down: 1, arcs: 0 });
    const grown = hitBy([...many('force', 30), ...many('reach', 30)]);
    expect(grown.arcs).toBe(3);
    expect(grown.down).toBe(4);
  });
  it('give you wings', () => {
    const up = (found: string[]): boolean => {
      const { w, run } = scene([], found);
      run(40, { buttons: BUTTON.jump });
      run(10);
      run(3, { buttons: BUTTON.jump });
      return w.player.flying;
    };
    expect(up([])).toBe(false);
    expect(up([...many('force', 30), ...many('tempo', 30)])).toBe(true);
  });
});

it('Two computers know together what either has found, until somebody starts over', () => {
  expect(joined({ since: 0, ids: ['a', 'b'] }, { since: 0, ids: ['b', 'c'] })).toEqual({ since: 0, ids: ['a', 'b', 'c'] });
  expect(joined({ since: 5, ids: [] }, { since: 0, ids: ['b', 'c'] })).toEqual({ since: 5, ids: [] });
});
