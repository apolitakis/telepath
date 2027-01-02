import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter } from 'three';
import { PHRASES, RUNNING } from '../../../content/mile/phrases.ts';
import { CALLED, TRADES } from '../../../content/mile/trades.ts';
import STROKES from '../../../content/strokes.json' with { type: 'json' };
import { dice, type Kit } from './kit.ts';

type Point = [number, number];
type Stroke = Point[];

/** The strokes of every letter that signs use, along the middle of a thin typeface: tools/letters/bake.py. Points run from 0 to 1, up is up. */
const known = new Map<string, Stroke[]>();
export function strokesOf(c: string): Stroke[] {
  let s = known.get(c);
  if (!s) known.set(c, (s = ((STROKES as Record<string, number[][]>)[c] ?? []).map((p) => Array.from({ length: p.length / 2 }, (_, i): Point => [p[i * 2], p[i * 2 + 1]]))));
  return s;
}
const SAID = [...PHRASES.slice(0, 32).map(([, ja]) => ja), ...Object.values(TRADES).map((t) => t.ja), ...CALLED.map(([, ja]) => ja)].map((w) => [...w]);
/** Something to write in so many characters, or a few less: always a real word. */
export function word(seed: number, most: number): string[] {
  const fit = SAID.filter((w) => w.length <= most && w.length >= Math.min(most, 2) && w.length > most * 0.55);
  const from = fit.length ? fit : SAID.filter((w) => w.length <= Math.max(1, most));
  return from[Math.floor(dice(seed * 7919 + 13)() * from.length)] ?? ['夜'];
}
/** One character of what is printed small, which reads on from number to number. */
export const printed = (i: number): string => RUNNING[((i % RUNNING.length) + RUNNING.length) % RUNNING.length];

/** Bends glass tubes along a character. They hang on little stands in front of the board, and are painted black where they go back in. */
export function neon(kit: Kit, strokes: Stroke[], x: number, y: number, size: number, out: number, tint: number, glow: number, radius = 0.011, dirt = 0.5): void {
  for (const s of strokes) {
    const line = s.map(([a, b]) => [x + a * size, y + b * size, out] as [number, number, number]);
    kit.use('polymer', tint, { glow, rough: 0.4, dirt });
    kit.tube(line, radius, 7, size * 0.06);
    const [first, last] = [line[0], line.at(-1)!];
    kit.use('polymer', 0x15151a, { dirt: 0.5 });
    for (const e of [first, last]) kit.tube([[e[0], e[1], out], [e[0], e[1], out * 0.35], [e[0], e[1], 0]], radius * 1.35, 6);
    kit.use('polymer', 0xb8c4c8, { rough: 0.4 });
    for (let i = 1; i < line.length; i++) {
      const m = line[i - 1].map((v, k) => (v + line[i][k]) / 2);
      kit.tube([[m[0], m[1], 0], [m[0], m[1], out - radius]], radius * 0.45, 5);
    }
  }
}

/** Writes on a sign's face. Colors are as a painter would mix them. */
export function board(wide: number, high: number, paint: (c: CanvasRenderingContext2D, write: (letter: string | number, x: number, y: number, size: number, weight?: number) => void) => void, crisp = false): CanvasTexture {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [wide, high];
  const c = canvas.getContext('2d')!;
  c.lineCap = 'square';
  c.lineJoin = 'miter';
  paint(c, (letter, x, y, size, weight = 0.11) => {
    c.lineWidth = size * weight;
    const pad = c.lineWidth / 2;
    for (const s of strokesOf(typeof letter === 'number' ? printed(letter) : letter)) {
      c.beginPath();
      s.forEach(([a, b], i) => c[i ? 'lineTo' : 'moveTo'](x + pad + a * (size - pad * 2), y + size - pad - b * (size - pad * 2)));
      c.stroke();
    }
  });
  const t = new CanvasTexture(canvas);
  // Signs work in light, not in screen colors.
  t.colorSpace = 'srgb';
  t.minFilter = crisp ? LinearFilter : LinearMipmapLinearFilter;
  t.anisotropy = 8;
  return t;
}
