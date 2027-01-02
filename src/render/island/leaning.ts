import type { Tier } from '../../content/island/index.ts';
import { clipped, slopeOf } from '../../content/island/lean.ts';
import type { Builder } from '../../lab/art/grow/city.ts';
import type { Skin } from '../../lab/art/grow/surfaces.ts';
import { flat } from './landmarks/common.ts';

type P = [x: number, y: number, z: number];
const GLASS = [0x6f8aa6, 0x7c98b4, 0x67809a], FRAME = 0x93a4b2;

/**
 * A part with a top of one slope, and the walls that end under it. Where it climbs steeply it's the leaning glass front of a tower, with a line at
 * every floor and posts up the slope. Anything flatter is a shed's roof.
 */
export function leaning(b: Builder, t: Tier, wall: number, bare: Skin, lid: number, floor: number): void {
  const { kit } = b, { high, steep } = slopeOf(t);
  const two = (at: readonly number[]): [number, number][] => Array.from({ length: at.length / 2 }, (_, k) => [at[k * 2], at[k * 2 + 1]]);
  const faces: { at: P[]; from: P; top: boolean }[] = t.parts.map((q) => {
    const at = two(q).map(([x, z]): P => [x, high(x, z), z]);
    return { at, from: [at[0][0], -1e5, at[0][2]], top: true };
  });
  for (const r of t.rings) {
    const o = two(r.at);
    o.forEach(([ax, az], i) => {
      const [bx, bz] = o[(i + 1) % o.length], [ha, hb] = [high(ax, az), high(bx, bz)], l = Math.hypot(bx - ax, bz - az);
      if (l < 0.05 || Math.max(ha, hb) - t.y1 < 0.05) return;
      // A little inside of this wall, so that it looks out.
      const from: P = [(ax + bx) / 2 + (bz - az) / l, t.y1, (az + bz) / 2 - (bx - ax) / l];
      faces.push({ at: ([[ax, t.y1, az], [bx, t.y1, bz], [bx, hb, bz], [ax, ha, az]] as P[]).filter((p, k) => k < 2 || p[1] - t.y1 > 0.02), from, top: false });
    });
  }
  for (const { at, from, top } of faces) {
    if (at.length < 3) continue;
    if (!steep) {
      kit.use(top ? 'concrete' : bare, top ? lid : wall);
      flat(kit, at, from);
      continue;
    }
    const ys = at.map((p) => p[1]), most = Math.max(...ys);
    for (let k = Math.floor(Math.min(...ys) / floor); k * floor < most; k++) {
      const y = k * floor, band = (lo: number, hi: number): P[] => { const q = clipped(at, (p) => p[1] - lo); return q.length ? clipped(q, (p) => hi - p[1]) : q; };
      const [pane, sill] = [band(y + 0.5, y + floor), band(y, y + 0.5)];
      if (pane.length) { kit.use('enamel', GLASS[(k * 7) % 5 === 0 ? 1 : k % 2 ? 0 : 2], { metal: 1, rough: 0.09 }); flat(kit, pane, from); }
      if (sill.length) { kit.use('zinc', FRAME, { metal: 0.9, rough: 0.35 }); flat(kit, sill, from); }
    }
    // Posts along the way the face climbs, standing a hand out of the glass.
    const n = normal(at, from), level = Math.hypot(n[0], n[2]) || 1, [ux, uz] = [-n[2] / level, n[0] / level];
    const across = at.map((p) => p[0] * ux + p[2] * uz), [u0, u1] = [Math.min(...across), Math.max(...across)], many = Math.max(1, Math.round((u1 - u0) / 3));
    kit.use('zinc', FRAME, { metal: 0.9, rough: 0.35 });
    for (let k = 0; k <= many; k++) {
      const u = u0 + ((u1 - u0) * k) / many, d = (p: P): number => p[0] * ux + p[2] * uz - u;
      const q = clipped(at, (p) => d(p) + 0.07), strip = q.length ? clipped(q, (p) => 0.07 - d(p)) : q;
      if (strip.length) flat(kit, strip.map((p): P => [p[0] + n[0] * 0.06, p[1] + n[1] * 0.06, p[2] + n[2] * 0.06]), from);
    }
  }
}

/** Away from `from`, and one long. */
function normal(at: readonly P[], from: P): P {
  const n: P = [0, 0, 0];
  at.forEach((u, i) => {
    const v = at[(i + 1) % at.length];
    n[0] += (u[1] - v[1]) * (u[2] + v[2]);
    n[1] += (u[2] - v[2]) * (u[0] + v[0]);
    n[2] += (u[0] - v[0]) * (u[1] + v[1]);
  });
  const l = (Math.hypot(...n) || 1) * (n[0] * (at[0][0] - from[0]) + n[1] * (at[0][1] - from[1]) + n[2] * (at[0][2] - from[2]) < 0 ? -1 : 1);
  return [n[0] / l, n[1] / l, n[2] / l];
}
