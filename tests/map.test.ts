import { describe, expect, it } from 'vitest';
import { cityAddress, landAt, streetsOf, tile, TILES } from '../src/content/city/index.ts';
import { address, frontsOf, kanji, mile, shopsOf, streetName } from '../src/content/mile/index.ts';
import { fill } from '../src/content/mile/shops.ts';
import { whole } from '../src/content/mile/steps.ts';

describe('the shops of the mile', () => {
  const all = [...shopsOf().values()].flat();
  it('fill the streets, the same way every time', () => {
    expect(all.length).toBeGreaterThan(8000);
    expect([...whole(fill(mile())).values()].flat()).toEqual(all);
  });
  it('stand inside their front', () => {
    const houses = new Map(mile().houses.map((h) => [h.seed, h]));
    for (const s of all) {
      const long = frontsOf(houses.get(s.house)!)[s.side][3];
      expect(s.along - s.wide / 2).toBeGreaterThan(-0.01);
      expect(s.along + s.wide / 2).toBeLessThan(long + 0.01);
    }
  });
  it('gather as they do in Manhattan and Tokyo: karaoke stands with karaoke far more often than by chance', () => {
    const near = (a: string, b: string): number => {
      const from = all.filter((s) => s.trade === a), to = all.filter((s) => s.trade === b);
      const many = from.reduce((n, s) => n + to.filter((o) => o !== s && Math.hypot(o.x - s.x, o.z - s.z) < 40).length, 0);
      const around = from.reduce((n, s) => n + all.filter((o) => o !== s && Math.hypot(o.x - s.x, o.z - s.z) < 40).length, 0);
      return many / around / (to.length / all.length);
    };
    // By chance it would be 1. There are only 100 to 140 of them, so one block more or less in the city moves this between 2 and 6.7.
    expect(near('karaoke', 'karaoke')).toBeGreaterThan(1.5);
    expect(near('books', 'books')).toBeGreaterThan(2);
    expect(near('cafe', 'cafe')).toBeLessThan(1.6);
  });
});

describe('names on the map', () => {
  it('number the streets in both languages', () => {
    expect([10, 21, 50, 99, 110].map(kanji)).toEqual(['十', '二十一', '五十', '九十九', '百十']);
    expect(streetName('ew', mile().ew.find((s) => s.at === 0)!)).toEqual({ en: '50th Street', ja: '五十丁目' });
  });
  it('give every avenue a name of its own, and every house an address', () => {
    const { ns, houses } = mile();
    expect(new Set(ns.map((s) => streetName('ns', s).en)).size).toBe(ns.length);
    for (const h of houses.slice(0, 200)) expect(address(h, Math.max(0, h.sides.indexOf('street')), 3).en).toMatch(/^\d+ \S/);
  });
  it('give no two streets of a tile the same name, anywhere in the city', () => {
    for (let j = 0; j < TILES; j++) for (let i = 0; i < TILES; i++) {
      const names = streetsOf(i, j).map((s) => s.name.en);
      expect(new Set(names).size, `${landAt(i, j)} ${i} ${j}: ${names}`).toBe(names.length);
      for (const { name } of streetsOf(i, j)) expect(`${name.en} ${name.ja}`).not.toMatch(/undefined|NaN/);
    }
    for (const [i, j] of [[12, 2], [12, 21], [4, 5]]) for (const h of tile(i, j)!.plan.houses.slice(0, 40)) expect(cityAddress(h, Math.max(0, h.sides.indexOf('street')), 3).en).toMatch(/^\d+ \S/);
  });
});
