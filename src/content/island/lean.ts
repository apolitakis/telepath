import type { Tier } from './index.ts';

/** Roofs of one slope. Many of them are no roofs: a glass tower that narrows upward is drawn in the map data as parts whose tops lean, hundreds of meters high. */

/** How high the slope is over a place, in meters over the street. */
export function slopeOf(t: Tier): { high: (x: number, z: number) => number; steep: boolean } {
  const [c, s] = [Math.cos(t.lean!), Math.sin(t.lean!)], at = t.rings[0].at;
  let [low, far] = [Infinity, -Infinity];
  for (let k = 0; k < at.length; k += 2) { const d = at[k] * c + at[k + 1] * s; low = Math.min(low, d); far = Math.max(far, d); }
  const run = Math.max(0.1, far - low);
  return { high: (x, z) => t.y1 + (t.up * (far - x * c - z * s)) / run, steep: t.up > 8 && t.up > run * 1.2 };
}

/** What is left of an outline where `f` is not below zero. */
export function clipped<P extends readonly number[]>(at: readonly P[], f: (p: P) => number): P[] {
  const out: P[] = [];
  at.forEach((p, i) => {
    const q = at[(i + 1) % at.length], [a, b] = [f(p), f(q)];
    if (a >= 0) out.push(p);
    if (a >= 0 !== b >= 0) { const u = a / (a - b); out.push(p.map((v, k) => v + (q[k] - v) * u) as unknown as P); }
  });
  return out.length > 2 ? out : [];
}

/** The same slope as steps of about this height, for whatever can't lean: what is solid, and the view from afar. */
export function stepsOf(t: Tier, each: number): { y0: number; y1: number; parts: number[][] }[] {
  const { high } = slopeOf(t), many = Math.max(1, Math.round(t.up / each));
  return Array.from({ length: many }, (_, k) => {
    const [y0, y1] = [t.y1 + (t.up * k) / many, t.y1 + (t.up * (k + 1)) / many], mid = (y0 + y1) / 2;
    const parts = t.parts.map((q) => clipped(Array.from({ length: q.length / 2 }, (_v, i): [number, number] => [q[i * 2], q[i * 2 + 1]]), ([x, z]) => high(x, z) - mid).flat());
    return { y0, y1, parts: parts.filter((q) => q.length > 5) };
  });
}
