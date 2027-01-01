/** Letters as one bent line each, the way a glass tube is laid. On a grid 4 wide and 6 high, from the lower left. */
import { curve, type V3 } from './shape.ts';

type P = readonly [number, number];
/** `~` first means a smooth line through the points. */
const LETTERS: Record<string, { line: readonly P[]; smooth?: boolean }[]> = {
  N: [{ line: [[0, 0], [0, 6], [4, 0], [4, 6]] }],
  O: [{ line: [[2, 6], [0.5, 5.2], [0, 3], [0.5, 0.8], [2, 0], [3.5, 0.8], [4, 3], [3.5, 5.2], [2.2, 6]], smooth: true }],
  D: [{ line: [[0.4, 6], [0, 6], [0, 0], [1.6, 0]] }, { line: [[1.6, 0], [3.4, 0.8], [4, 3], [3.4, 5.2], [1.6, 6], [0.8, 6]], smooth: true }],
  L: [{ line: [[0, 6], [0, 0], [3.6, 0]] }],
  E: [{ line: [[3.6, 6], [0, 6], [0, 0], [3.6, 0]] }, { line: [[0.4, 3.1], [3, 3.1]] }],
  T: [{ line: [[0, 6], [4, 6]] }, { line: [[2, 5.6], [2, 0]] }],
  H: [{ line: [[0, 0], [0, 6]] }, { line: [[4, 0], [4, 6]] }, { line: [[0.4, 3], [3.6, 3]] }],
  S: [{ line: [[3.8, 5], [3, 5.9], [1.4, 5.9], [0.2, 4.8], [0.9, 3.5], [3, 2.6], [3.8, 1.3], [2.8, 0.1], [1.1, 0.1], [0.1, 1.1]], smooth: true }],
  P: [{ line: [[0, 0], [0, 6], [1.8, 6]] }, { line: [[1.8, 6], [3.4, 5.5], [3.7, 4.4], [3.2, 3.2], [1.8, 2.8], [0.4, 2.8]], smooth: true }],
  R: [{ line: [[0, 0], [0, 6], [1.8, 6]] }, { line: [[1.8, 6], [3.4, 5.5], [3.7, 4.4], [3.2, 3.2], [1.8, 2.8], [0.4, 2.8]], smooth: true }, { line: [[1.9, 2.6], [3.9, 0]] }],
  A: [{ line: [[0, 0], [2, 6], [4, 0]] }, { line: [[0.95, 2.1], [3.05, 2.1]] }],
  M: [{ line: [[0, 0], [0.3, 6], [2, 2.2], [3.7, 6], [4, 0]] }],
  G: [{ line: [[3.8, 5], [2.6, 6], [1, 5.7], [0, 3.6], [0.3, 1.2], [1.8, 0], [3.4, 0.5], [3.9, 2.6]], smooth: true }, { line: [[3.9, 2.6], [2.4, 2.6]] }],
  W: [{ line: [[0, 6], [0.9, 0], [2, 4.2], [3.1, 0], [4, 6]] }],
  K: [{ line: [[0, 0], [0, 6]] }, { line: [[3.7, 6], [0.5, 2.9], [3.9, 0]] }],
  U: [{ line: [[0, 6], [0, 1.9], [0.7, 0.5], [2, 0], [3.3, 0.5], [4, 1.9], [4, 6]], smooth: true }],
  Z: [{ line: [[0, 6], [4, 6], [0, 0], [4, 0]] }],
  '+': [{ line: [[1.2, 0.4], [1.2, 2.1], [-0.4, 2.1], [-0.4, 3.9], [1.2, 3.9], [1.2, 5.6], [2.8, 5.6], [2.8, 3.9], [4.4, 3.9], [4.4, 2.1], [2.8, 2.1], [2.8, 0.4], [1.2, 0.4]] }],
};

/** The tubes of one letter in a box `w` by `h` with its lower left corner at x, y. */
export function tubesOf(letter: string, x: number, y: number, w: number, h: number): V3[][] {
  return (LETTERS[letter] ?? []).map(({ line, smooth }) => {
    const p = line.map(([a, b]): V3 => [x + (a / 4) * w, y + (b / 6) * h, 0]);
    if (smooth) return curve(p, 5);
    // Glass bends, it has no corners.
    return p.flatMap((q, i): V3[] => {
      if (i === 0 || i === p.length - 1) return [q];
      const near = (o: V3): V3 => {
        const d = Math.hypot(o[0] - q[0], o[1] - q[1]);
        const k = Math.min(0.4, (0.05 * h) / d);
        return [q[0] + (o[0] - q[0]) * k, q[1] + (o[1] - q[1]) * k, 0];
      };
      const [a, b] = [near(p[i - 1]), near(p[i + 1])];
      return [a, [(a[0] + b[0] + q[0] * 2) / 4, (a[1] + b[1] + q[1] * 2) / 4, 0], b];
    });
  });
}
