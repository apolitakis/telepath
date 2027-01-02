import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ROOM_PROPS } from '../src/render/rooms/index.ts';
import { ROOM_FOR_BLOCKS } from '../src/render/rooms/paint.ts';
import { KIT_PIECES, pieceOf } from '../src/render/rooms/pieces.ts';
import { INDOORS } from '../src/content/words.ts';
import { CLIPS, lampOf, MOST_BLOCKS, roomOf } from '../src/render/rooms/plan.ts';

/** A few hundred rooms of every kind and size that towers have. */
const rooms = [0, 1, 3].flatMap((kind) => Array.from({ length: 200 }, (_, n) => {
  const [i, j, seed] = [n % 23, Math.floor(n / 23), 17 * n + kind];
  const bay = kind ? [3.1, 2.6][n % 2] : [1.5, 3, 2][n % 3];
  const { first, span } = lampOf(kind, i, j, seed, 0.4);
  return roomOf(kind, first, j, seed, 0.4, bay, kind ? 2.95 : 4, kind ? 4.5 : 9, first, first + span);
}));

describe('rooms behind the windows', () => {
  it('have only things that exist', () => {
    for (const what of new Set(rooms.flatMap((r) => r.pieces.map((p) => p.what)))) {
      if (what in KIT_PIECES) expect(pieceOf(what).index!.count, what).toBeGreaterThan(0);
      else {
        expect(ROOM_PROPS, what).toContain(what);
        expect(existsSync(`public/props/${what}.glb`), what).toBe(true);
      }
    }
  });
  it('keep their things between their walls', () => {
    for (const r of rooms) for (const { what, at, size } of r.pieces) {
      expect([...at, ...size].every(Number.isFinite), what).toBe(true);
      expect(at[0], what).toBeGreaterThan(-0.01);
      expect(at[0], what).toBeLessThan(r.wide + 0.01);
      expect(at[1], what).toBeGreaterThan(-0.01);
      expect(at[2], what).toBeGreaterThan(-0.01);
      expect(at[2], what).toBeLessThan(r.deep + 0.01);
    }
  });
  it('fit into the picture that the shaders read', () => {
    expect(ROOM_FOR_BLOCKS).toBe(true);
    for (const r of rooms) expect(r.blocks.length).toBeLessThanOrEqual(MOST_BLOCKS);
  });
  it('come out the same every time', () => {
    const again = (): unknown => roomOf(0, 4, 7, 99, 0.4, 1.5, 4, 9, 4, 9);
    expect(again()).toEqual(again());
  });
  it('have somebody home who stays inside and has something to think', () => {
    const people = rooms.flatMap((r) => r.tenants.map((t) => ({ r, t })));
    expect(new Set(people.map(({ t }) => t.clip)).size).toBeGreaterThan(CLIPS.length - 4);
    for (const { r, t } of people) {
      expect([...t.at, t.turn, t.from].every(Number.isFinite), t.clip).toBe(true);
      // Whoever walks up and down needs 75 cm to each side.
      const more = t.clip === 'paces' ? 0.9 : 0.15;
      expect(t.at[0], t.clip).toBeGreaterThan(more);
      expect(t.at[0], t.clip).toBeLessThan(r.wide - more);
      expect(t.at[2], t.clip).toBeGreaterThan(0.3);
      expect(t.at[2], t.clip).toBeLessThan(r.deep - 0.3);
    }
    for (const c of CLIPS) expect(INDOORS[c][1].length, c).toBeGreaterThan(2);
  });
  it('switch their lamps now and then, a few at a time', () => {
    const lit = (s: number): boolean[] => Array.from({ length: 900 }, (_, n) => lampOf(1, n % 30, Math.floor(n / 30), 5, 0.4, s).lamp > 0);
    const [a, b, c] = [lit(0), lit(10), lit(3000)];
    expect(a.filter((on, n) => on !== b[n]).length).toBeLessThan(25);
    expect(a.filter((on, n) => on !== c[n]).length).toBeGreaterThan(120);
    expect(Math.abs(c.filter(Boolean).length / 900 - 0.4)).toBeLessThan(0.06);
  });
  it('gives every bay of a floor to one firm', () => {
    for (let seed = 0; seed < 40; seed++) for (let i = 0; i < 30; i++) {
      const { first, span } = lampOf(0, i, 3, seed, 0.4);
      expect(i).toBeGreaterThanOrEqual(first);
      expect(i).toBeLessThan(first + span);
      expect(lampOf(0, first, 3, seed, 0.4).first).toBe(first);
    }
  });
});
