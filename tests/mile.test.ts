import { describe, expect, it } from 'vitest';
import { DISTRICT, DISTRICT_DOORS } from '../src/content/index.ts';
import { BEYOND, builtOf, farBoxes, HALF, INNER, mile } from '../src/content/mile/index.ts';
import { Space } from '../src/sim/solid.ts';

const space = new Space(DISTRICT, DISTRICT_DOORS, farBoxes());
const m = mile();
const towers = m.houses.flatMap((h) => h.tower ?? []);

describe('the square mile', () => {
  it('is a mile of streets with skyscrapers in it, the same every time', () => {
    expect(HALF * 2).toBeGreaterThan(1580);
    expect(towers.length).toBeGreaterThan(350);
    expect(Math.max(...towers.map((t) => t.y! + t.h))).toBeGreaterThan(280);
  });

  it('has a floor under every step: no holes between the crossing, its corners and the blocks', () => {
    for (let x = -HALF + 7; x < HALF; x += 13.7) for (let z = -HALF + 5; z < HALF; z += 11.9) {
      // Inside a house there is its roof.
      const y = space.fits(x, 0.02, z, 0.2, 1.7) ? space.floor(x, 0.2, z, 0.2) : space.floor(x, 500, z, 0.2);
      expect(y, `at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeGreaterThan(Math.abs(x) < 70 && Math.abs(z) < 58 ? -6 : -0.2);
    }
  });

  it('lets you walk from the crossing out to the last street, along both streets', () => {
    for (let a = 30; a < HALF - 40; a += 1.1) for (const [x, z] of [[a, 1], [-a, 1], [1, a], [1, -a]]) expect(space.fits(x, 0.05, z, 0.35, 1.75), `at ${x}, ${z}`).toBe(true);
  });

  it('has a roof to stand on over every tower that has one, with nothing in the way where you come down', () => {
    let roofs = 0;
    for (const t of towers) for (const deck of builtOf(t).decks.slice(t.plan === 'twins' ? -2 : -1)) {
      const [x0, z0, x1, z1] = deck.free;
      if (x1 - x0 < 6 || z1 - z0 < 6) continue;
      let open = 0;
      for (let i = 1; i < 12; i++) for (let k = 1; k < 12; k++) {
        const [x, z] = [t.x + x0 + ((x1 - x0) * i) / 12, t.z + z0 + ((z1 - z0) * k) / 12];
        const y = space.floor(x, deck.y + 2, z, 0.3);
        if (Math.abs(y - deck.y) < 0.01 && space.fits(x, y + 0.01, z, 0.35, 1.75)) open++;
      }
      expect(open, `a roof of ${t.plan} at ${t.x.toFixed(0)}, ${deck.y.toFixed(0)}, ${t.z.toFixed(0)}`).toBeGreaterThan(0);
      roofs++;
    }
    expect(roofs).toBeGreaterThan(300);
  });

  it('keeps streets free of houses, and cars out of crossings', () => {
    for (const h of m.houses) {
      for (const s of m.ns) expect(h.x1 <= s.at - s.line + 1e-6 || h.x0 >= s.at + s.line - 1e-6 || (Math.abs(h.x0 + h.x1) < INNER * 2 && Math.abs(h.z0 + h.z1) < INNER * 2)).toBe(true);
    }
    for (const p of m.props.filter((q) => q.file === 'taxi' && q.at[1] < 0)) {
      const inside = (at: number, list: typeof m.ns): boolean => list.some((s) => Math.abs(at - s.at) < s.road);
      expect(inside(p.at[0], m.ns) && inside(p.at[2], m.ew)).toBe(false);
    }
  });

  it('ends in more city', () => {
    for (const t of BEYOND) expect(Math.max(Math.abs(t.x), Math.abs(t.z))).toBeGreaterThan(HALF);
  });
});
