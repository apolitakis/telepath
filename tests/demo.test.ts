import { describe, expect, it } from 'vitest';
import { BLOCK, BLOCK_AIR, DECK, DEMO, DOORS, HALVES, KINDS, ROOF_AIR, ROOFTOP, scenesFor, START, SYSTEMS } from '../src/content/index.ts';
import { Demo } from '../src/app/demo.ts';
import { PLAYER, sideOf } from '../src/sim/mind.ts';
import { newPowers } from '../src/sim/powers.ts';
import { createWorld, step, type Happening, type Place, type World } from '../src/sim/world.ts';

const PLACES: Record<'roof' | 'plaza', Place> = {
  roof: { boxes: ROOFTOP, doors: [], start: DECK, reach: [-13, 64.5, 28.5, 87.5, DECK.y + 5], air: ROOF_AIR },
  plaza: { boxes: BLOCK, doors: DOORS, start: START, air: BLOCK_AIR },
};
const spare = { roof: createWorld(PLACES.roof, 'spare'), plaza: createWorld(PLACES.plaza, 'spare') };

/** Plays one scene as the game does, and calls `each` after every tick. */
function play(id: string, each: (w: World) => void = () => {}, basic = DEMO.find((s) => s.id === id)?.only === 'basic'): { w: World; log: Happening[]; ticks: number } {
  const demo = new Demo();
  demo.scenes = scenesFor(basic);
  const { name, people, start, hands, where } = demo.start(demo.scenes.findIndex((s) => s.id === id));
  const w = createWorld({ ...PLACES[where] }, 'first', { id, name, people, start }, KINDS, spare[where]);
  w.mercy = true;
  Object.assign(w.powers, newPowers(), { left: hands?.[0] ?? null, right: hands?.[1] ?? null, basic });
  const log: Happening[] = [];
  for (let ticks = 0; ticks < 3000; ticks++) {
    const input = demo.next(w);
    if (!input) return { w, log, ticks };
    step(w, input);
    log.push(...w.happened);
    each(w);
  }
  throw new Error(`${id} never ends`);
}

/** What has to happen in each scene for it to show anything, in order. */
const SHOWS: Record<string, readonly Happening['what'][]> = {
  spike: ['jab', 'jab', 'crack'], feeling: ['take', 'throw'], memory: ['forget', 'lie'], legs: ['knot', 'given'], self: ['enter', 'trade'],
  go: ['whom', 'wish', 'wonder'], talk: ['wish'], follow: ['wish'], rest: ['wish'], hit: ['thing', 'wish', 'shot'], leave: ['wish'], door: ['wish', 'door', 'thing', 'wish', 'door'], plans: ['wish', 'wish', 'wish'],
  leap: ['leap'], slam: ['leap', 'plunge', 'slam', 'thud'], strike: ['lunge', 'kick', 'thud', 'leap', 'lunge', 'kick', 'thud'], fly: ['leap', 'soar'], burst: ['bloom', 'release'], stream: ['pour', 'brim', 'release'], orb: ['conjure', 'orb', 'fold', 'nova'], bloom: ['bloom', 'release', 'bloom'], pour: ['pour', 'brim', 'release'], crawl: ['shot', 'crawl', 'resume'], stop: ['palm', 'shot', 'stopped', 'stopped', 'stopped', 'return'], lift: ['grip', 'push', 'thud'], push: ['push', 'thud', 'recoil'], snatch: ['grip', 'snatch', 'kick', 'thud'],
  you: ['dream', 'send'], wall: ['dream'], beast: ['dream'], veil: ['dream'],
  gather: ['join', 'join', 'join', 'order', 'order'], shout: ['join', 'join', 'join', 'shout', 'helmet'],
  throw: ['take', 'throw', 'shot'], tie: ['tie', 'tie', 'share'], knot: ['knot'], place: ['draft', 'lie'], trade: ['trade'], forget: ['forget'], echo: ['echo', 'faded'], ride: ['enter', 'twitch', 'leave'],
};

describe('The demonstration', () => {
  it('has every system and every half in it', () => {
    expect(SYSTEMS.map((s) => s.id).filter((id) => !DEMO.some((s) => s.system === id))).toEqual([]);
    const used = new Set(DEMO.flatMap((s) => s.hands ?? []));
    expect(Object.keys(HALVES).filter((id) => !used.has(id as never))).toEqual([]);
  });

  for (const { id } of DEMO) it(`shows ${id}`, () => {
    let most = 100;
    const { log, ticks } = play(id, (w) => (most = Math.min(most, w.player.health)));
    if (process.env.TELL) process.stderr.write([id, (ticks / 60).toFixed(1), Math.round(most), log.filter((e) => !['tread', 'step'].includes(e.what)).map((e) => e.what).join(' ')].join(' ') + '\n');
    let at = 0;
    for (const e of log) if (e.what === SHOWS[id]?.[at]) at++;
    expect((SHOWS[id] ?? []).slice(at)).toEqual([]);
    expect(ticks).toBeLessThan(1300);
  });

  it('shows eight powers when only the basic ones are on', () => {
    const scenes = scenesFor(true);
    expect(scenes.map((s) => s.id)).toEqual(['leap', 'fly', 'crawl', 'stop', 'burst', 'stream', 'orb', 'strike']);
    for (const { id } of scenes) {
      let at = 0;
      for (const e of play(id, () => {}, true).log) if (e.what === SHOWS[id][at]) at++;
      expect([id, ...SHOWS[id].slice(at)]).toEqual([id]);
    }
  });

  it('asks for what it says', () => {
    const acts = (id: string): string[] => {
      const seen: string[] = [];
      play(id, (w) => {
        const { wants } = w.people[0].mind;
        if (wants.do === 'wish' && seen.at(-1) !== `${wants.act} ${wants.x.toFixed(1)}`) seen.push(`${wants.act} ${wants.x.toFixed(1)}`);
      });
      return seen.map((s) => s.split(' ')[0]);
    };
    expect(Object.fromEntries(['go', 'talk', 'follow', 'rest', 'hit', 'leave', 'door', 'plans', 'gather'].map((id) => [id, acts(id)]))).toEqual({
      go: ['go'], talk: ['talk'], follow: ['follow'], rest: ['rest'], hit: ['hit'], leave: ['leave'], door: ['open', 'shut'], plans: ['go', 'go', 'talk'], gather: ['follow', 'go', 'follow'],
    });
  });

  it('hides you behind the wall and under the veil', () => {
    for (const id of ['wall', 'veil']) expect(play(id).log.filter((e) => e.what === 'hurt')).toEqual([]);
    expect(sideOf(play('veil').w.people[0].mind, PLAYER)).toBe('foe');
  });
});
