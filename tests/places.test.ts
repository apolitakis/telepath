import { describe, expect, it } from 'vitest';
import { known, mile, mileSigns, placeOf, THEMES } from '../src/content/mile/index.ts';
import { solidsOf } from '../src/content/mile/places.ts';
import { placeShape } from '../src/render/dress/places.ts';

const places = mile().open.filter((o) => o.kind !== 'parking').map(placeOf);

describe('parks and squares', () => {
  it('has every kind of place at least once', () => {
    expect(Object.keys(THEMES).filter((t) => !places.some((p) => p.theme === t))).toEqual([]);
  });
  it('keeps every piece on its own land', () => {
    for (const { at: [x0, z0, x1, z1], pieces, theme } of places) for (const p of pieces) {
      if (p.kind === 'string') continue;
      const [w, d] = p.turn % 180 ? [p.d, p.w] : [p.w, p.d];
      const out = Math.max(x0 - (p.x - w / 2), p.x + w / 2 - x1, z0 - (p.z - d / 2), p.z + d / 2 - z1);
      expect(out, `${p.kind} of ${theme} at ${x0.toFixed(0)}, ${z0.toFixed(0)}`).toBeLessThan(0.3);
    }
  });
  it('keeps every thing on its own land', () => {
    for (const { at: [x0, z0, x1, z1], props, theme } of places) for (const { file, at: [x, , z] } of props) {
      expect(Math.min(x - x0, x1 - x, z - z0, z1 - z), `${file} of ${theme} at ${x0.toFixed(0)}, ${z0.toFixed(0)}`).toBeGreaterThan(0.3);
    }
  });
  it('leaves the ways through a shrine clear', () => {
    for (const { at, ways, pieces } of places) if (ways) {
      expect(ways.doors.length).toBe(4);
      const boxes = pieces.flatMap(solidsOf).filter((b) => b.y0 < 1.6 && b.y1 > 0.35);
      for (const [a, b] of ways.links) for (let i = 0; i <= 20; i++) {
        const [p, q] = [ways.spots[a], ways.spots[b]], x = p[0] + ((q[0] - p[0]) * i) / 20, z = p[1] + ((q[1] - p[1]) * i) / 20;
        const hit = boxes.find((o) => x > o.x0 - 0.3 && x < o.x1 + 0.3 && z > o.z0 - 0.3 && z < o.z1 + 0.3);
        expect(hit && [hit, x - at[0], z - at[1]], `${a} to ${b}`).toBeUndefined();
      }
    }
  });
  it('draws them with no broken numbers', () => {
    const seen = new Set<string>();
    for (const p of places) {
      if (seen.has(p.theme)) continue;
      seen.add(p.theme);
      const s = placeShape(p);
      expect(s.position.every(Number.isFinite), p.theme).toBe(true);
      expect(s.normal.every(Number.isFinite), p.theme).toBe(true);
    }
  });
  it('writes every sign in letters it has', () => {
    const missing = new Set(mileSigns().flatMap((s) => s.lines.flatMap((l) => [...l.text].filter((c) => c !== ' ' && !known(c)))));
    expect([...missing]).toEqual([]);
  });
});
