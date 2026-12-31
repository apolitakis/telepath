import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter } from 'three';
import { dice, type Kit } from './kit.ts';

type Point = [number, number];
type Stroke = Point[];

/**
 * The city writes in a script of its own: up to a few strokes in a square, built from parts that come back, as in a real one.
 * Points run from 0 to 1, up is up.
 */
const PARTS: Stroke[][] = [
  [[[0, 0.9], [1, 0.9]], [[0.5, 0.9], [0.5, 0]], [[0.12, 0.45], [0.88, 0.45]]],
  [[[0.1, 1], [0.1, 0], [0.9, 0], [0.9, 1], [0.1, 1]], [[0.1, 0.5], [0.9, 0.5]]],
  [[[0.5, 1], [0.05, 0.35]], [[0.42, 0.8], [0.95, 0.3]], [[0.5, 0.42], [0.5, 0]]],
  [[[0, 0.72], [1, 0.72]], [[0.3, 1], [0.3, 0.2], [0.05, 0]], [[0.72, 1], [0.72, 0.1], [0.98, 0.1], [0.98, 0.25]]],
  [[[0.05, 1], [0.95, 1], [0.95, 0.05], [0.75, 0.12]], [[0.05, 0.62], [0.7, 0.62]], [[0.05, 0.3], [0.7, 0.3]]],
  [[[0.15, 0.95], [0.3, 0.78]], [[0.05, 0.6], [0.2, 0.46]], [[0.05, 0], [0.32, 0.36]], [[0.45, 0.85], [0.98, 0.85]], [[0.72, 0.85], [0.72, 0.05], [0.5, 0.05]]],
  [[[0, 0.5], [1, 0.5]], [[0.5, 1], [0.5, 0]], [[0.18, 0.86], [0.32, 0.64]], [[0.82, 0.86], [0.68, 0.64]]],
  [[[0.1, 0.92], [0.9, 0.92], [0.12, 0.05]], [[0.36, 0.5], [0.95, 0.02]]],
  [[[0.05, 0.98], [0.05, 0.02], [0.98, 0.02]], [[0.4, 0.98], [0.4, 0.4], [0.9, 0.4], [0.9, 0.98]]],
  [[[0, 1], [1, 1]], [[0.1, 0.66], [0.9, 0.66]], [[0.2, 0.36], [0.8, 0.36]], [[0, 0.02], [1, 0.02]]],
];

export function glyph(seed: number): Stroke[] {
  const rnd = dice(seed * 7919 + 13);
  const pick = (x0: number, y0: number, x1: number, y1: number): Stroke[] =>
    PARTS[Math.floor(rnd() * PARTS.length)].map((s) => s.map(([x, y]): Point => [x0 + x * (x1 - x0), y0 + y * (y1 - y0)]));
  const how = rnd();
  if (how < 0.4) return [...pick(0, 0, 0.36, 1), ...pick(0.48, 0, 1, 1)];
  if (how < 0.75) return [...pick(0.06, 0.58, 0.94, 1), ...pick(0, 0, 1, 0.46)];
  if (how < 0.88) return [[[0, 0], [0, 1], [1, 1], [1, 0]], ...pick(0.2, 0.08, 0.8, 0.78)];
  return pick(0, 0, 1, 1);
}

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
export function board(wide: number, high: number, paint: (c: CanvasRenderingContext2D, write: (seed: number, x: number, y: number, size: number, weight?: number) => void) => void, crisp = false): CanvasTexture {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [wide, high];
  const c = canvas.getContext('2d')!;
  c.lineCap = 'square';
  c.lineJoin = 'miter';
  paint(c, (seed, x, y, size, weight = 0.11) => {
    c.lineWidth = size * weight;
    const pad = c.lineWidth / 2;
    for (const s of glyph(seed)) {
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
