/** Painted signs, murals and cut paper. Each look draws its own onto one large picture, and says here which part is which. */
import type { Paint } from './shape.ts';

export const ART_SIZE = 2048;
/** x, y, width and height in pixels, from the top left. */
const PARTS = {
  prices: [0, 0, 1024, 768],
  menu: [0, 0, 1024, 420],
  noren: [0, 420, 1024, 348],
  tides: [0, 768, 2048, 812],
  cables: [0, 768, 2048, 812],
  tagA: [1024, 0, 512, 768],
  tagB: [1536, 0, 512, 768],
  strip: [0, 1580, 2048, 234],
  strip2: [0, 1814, 2048, 234],
} as const;
export type Part = keyof typeof PARTS;

export const ART = {
  /** Paint that shows one part of the picture. The baker only knows the color it is given. */
  at(part: Part, paint: Paint, u0 = 0, u1 = 1): Paint {
    const [x, y, w, h] = PARTS[part];
    return { ...paint, uv: (u, v) => [(x + 1 + (w - 2) * (u0 + (u1 - u0) * u)) / ART_SIZE, 1 - (y + h - 1 - (h - 2) * v) / ART_SIZE] };
  },
};

export type Pen = CanvasRenderingContext2D;
/** Draws one part, with its own corner at 0, 0. */
export function part(pen: Pen, name: Part, call: (w: number, h: number) => void): void {
  const [x, y, w, h] = PARTS[name];
  pen.save();
  pen.beginPath();
  pen.rect(x, y, w, h);
  pen.clip();
  pen.translate(x, y);
  call(w, h);
  pen.restore();
}
export const css = (hex: number): string => `#${hex.toString(16).padStart(6, '0')}`;

/** Letters of a language nobody here speaks: a few strokes in a square. The same number is always the same letter. */
export function glyph(pen: Pen, x: number, y: number, size: number, which: number): void {
  let k = Math.imul(which + 1, 2654435761) >>> 0;
  const roll = (n: number): number => {
    k = (Math.imul(k, 1664525) + 1013904223) >>> 0;
    return (k >>> 12) % n;
  };
  pen.save();
  pen.translate(x, y);
  pen.lineWidth = size * 0.13;
  pen.lineCap = 'square';
  const p = [0.12, 0.5, 0.88].map((v) => v * size);
  const line = (a: number, b: number, c: number, d: number): void => {
    pen.beginPath();
    pen.moveTo(p[a], p[b]);
    pen.lineTo(p[c], p[d]);
    pen.stroke();
  };
  const top = roll(3);
  if (top !== 1) line(0, 0, 2, 0);
  if (top !== 2) line(roll(2) * 2, 0, roll(2) * 2, 2);
  if (roll(2)) line(0, 1, 2, 1);
  if (roll(3)) line(1, roll(2), 1, 2);
  if (roll(2)) line(roll(2), 2, 2, 2);
  if (roll(3) === 0) {
    pen.beginPath();
    pen.arc(p[1], p[1], size * 0.2, 0, 7);
    pen.stroke();
  }
  pen.restore();
}
