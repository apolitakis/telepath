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
  // The night city: its four large light boxes, eight small ones, eight posters, the bar's menu and four fascias.
  'OPEN|ALL|NIGHT': [0, 0, 282, 1024],
  'MEM|ORY|BANK': [290, 0, 366, 1024],
  'QUI|ET|ROO|MS': [664, 0, 230, 1024],
  'PARK IN': [900, 0, 1024, 315],
  box0: [900, 330, 250, 330], box1: [1156, 330, 250, 330], box2: [1412, 330, 250, 330], box3: [1668, 330, 250, 330],
  box4: [900, 680, 250, 330], box5: [1156, 680, 250, 330], box6: [1412, 680, 250, 330], box7: [1668, 680, 250, 330],
  bill0: [0, 1030, 250, 360], bill1: [256, 1030, 250, 360], bill2: [512, 1030, 250, 360], bill3: [768, 1030, 250, 360],
  bill4: [1024, 1030, 250, 360], bill5: [1280, 1030, 250, 360], bill6: [1536, 1030, 250, 360], bill7: [1792, 1030, 250, 360],
  board: [0, 1400, 1024, 320],
  fascia0: [1030, 1400, 1010, 150], fascia1: [1030, 1556, 1010, 150], fascia2: [1030, 1712, 1010, 150], fascia3: [1030, 1868, 1010, 150],
  claim: [0, 1730, 1024, 160],
  // What the company has on its screens.
  desk0: [0, 1896, 250, 150], desk1: [256, 1896, 250, 150], desk2: [512, 1896, 250, 150], desk3: [768, 1896, 250, 150],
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
