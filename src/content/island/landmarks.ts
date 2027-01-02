/**
 * What is solid of the famous houses beyond the city's own tiers, so that one can stand on a deck, a crown or an eagle.
 * In meters from the middle of the house: x0, x1, z0, z1, y0, y1. `cut` drops the data's tiers over that height. Their looks: src/render/island/landmarks.
 */
export interface Perch { cut?: number; boxes: readonly (readonly [number, number, number, number, number, number])[] }

const block = (x: number, z: number, half: number, y0: number, y1: number): [number, number, number, number, number, number] => [x - half, x + half, z - half, z + half, y0, y1];

/** The eagles of the Chrysler Building stand out from the corners under its crown. */
const EAGLES = [[1, 1], [1, -1], [-1, 1], [-1, -1]].flatMap(([sx, sz]) => [1.8, 3.6].map((out) => block(4.75 + sx * (10.8 + out * 0.71), 2.65 + sz * (10.6 + out * 0.71), 1, 222.5, 223.7)));

export const PERCHES: ReadonlyMap<number, Perch> = new Map<number, Perch>([
  // Empire State: the 86th floor deck is the top of the tiers. In its middle the mast, its drum and the antenna.
  [1015862, { cut: 320, boxes: [block(3.9, 1.65, 6, 320, 362), block(3.9, 1.65, 4.4, 362, 372), block(3.9, 1.65, 2.6, 372, 381), block(3.9, 1.65, 1, 381, 443)] }],
  // Chrysler: the crown in steps, and the needle.
  [1036156, { cut: 224, boxes: [block(4.75, 2.65, 10, 224, 236), block(4.75, 2.65, 7.5, 236, 250), block(4.75, 2.65, 5, 250, 264), block(4.75, 2.65, 2.5, 264, 282), block(4.75, 2.65, 0.5, 282, 319), ...EAGLES] }],
  // One World Trade Center: a square that gets narrower between the turned one at its top, its roof and spire.
  [1088469, { cut: 0, boxes: [block(-0.3, 1.6, 32.6, -1, 57), block(-0.3, 1.6, 28, 57, 170), block(-0.3, 1.6, 23, 170, 320), block(-0.3, 1.6, 18, 320, 417), [-25.3, 24.7, -5.9, 9.1, 410, 417], [-7.8, 7.2, -23.4, 26.6, 410, 417], block(-0.3, 1.6, 3, 417, 440), block(-0.3, 1.6, 0.6, 440, 541)] }],
  // 40 Wall and Woolworth: their steep roofs in steps.
  [1001018, { cut: 230, boxes: [block(6, 4, 9, 230, 246), block(6, 4, 5, 246, 262), block(6, 4, 2, 262, 283)] }],
  [1087167, { cut: 194, boxes: [block(13, 1, 9.5, 194, 205), block(13, 1, 6, 205, 220), block(13, 1, 2.5, 220, 243)] }],
  // Citigroup's slope, in four steps.
  [1036474, { cut: 242, boxes: [[-48.3, 1, -12.5, 19.6, 242, 251], [-48.3, 1, -12.5, 8.9, 251, 260], [-48.3, 1, -12.5, -1.8, 260, 269], [-48.3, 1, -12.5, -9, 269, 279]] }],
  // 432 Park: the data has the whole lot as high as the tower, which is a square of 28 m.
  [1088817, { cut: 0, boxes: [block(0, 0, 14.3, -1, 425.5)] }],
]);
