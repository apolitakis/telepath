import SHEET from '../letters.json' with { type: 'json' };

/** The letters that signs are set in: eight typefaces in one picture, public/screen/letters.webp, which tools/letters/bake.py draws. */
export const FACES = ['gothic', 'heavy', 'comic', 'brush', 'round', 'dots', 'tube', 'serif'] as const;
export type Face = (typeof FACES)[number];
export const { em: EM, pad: PAD, wide: SHEET_WIDE, high: SHEET_HIGH } = SHEET;
export const CELL = EM + PAD * 2;
const LATIN = Array.from({ length: 94 }, (_, i) => String.fromCharCode(33 + i)).join('');

interface Spot { x: number; y: number; w: number }
/** Where each letter lies, packed the way the script packed them. */
const spots: Map<string, Spot>[] = (() => {
  let [x, y] = [0, 0];
  return FACES.map((face) => {
    const out = new Map<string, Spot>();
    const put = (c: string, w: number): void => {
      if (x + w > SHEET.wide) [x, y] = [0, y + CELL];
      out.set(c, { x, y, w });
      x += w;
    };
    for (const c of SHEET.ja) put(c, CELL);
    [...LATIN].forEach((c, i) => put(c, SHEET.widths[face][i] + PAD * 2));
    [x, y] = [0, y + CELL];
    return out;
  });
})();
export const spotOf = (c: string, face: Face): Spot | undefined => spots[FACES.indexOf(face)].get(c);
/** How wide a text is, in heights of its letters. */
export const long = (text: string, face: Face): number => [...text].reduce((n, c) => n + (c === ' ' ? 0.32 : ((spotOf(c, face)?.w ?? CELL) - PAD * 2) / EM), 0);
/** Whether every character of it can be drawn. */
export const known = (text: string): boolean => [...text].every((c) => c === ' ' || spotOf(c, 'gothic'));
