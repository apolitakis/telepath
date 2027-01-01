/** The room of the noodle bar where people eat: beams, boards around the walls, pipes, wires and what hangs on hooks. What stands in it is in `PROPS`. */
import { add, hang, lerp, type Paint, type Shape, type V3 } from './shape.ts';

const BEAM: Paint = { mat: 'wood', color: 0x33231a };
const BOARD: Paint = { mat: 'wood', color: 0x4b3222 };
const IRON: Paint = { mat: 'steel', color: 0x3a3c3e };
const PIPE: Paint = { mat: 'steel', color: 0x85898c };
const PALE: Paint = { mat: 'rubber', color: 0xa8a290 };
const CABLE: Paint = { mat: 'rubber', color: 0x101113 };
const BRASS: Paint = { mat: 'steel', color: 0xb08a4a };

/** The room from wall to wall, and its ceiling. */
const [X0, X1, Z0, Z1, TOP] = [-21.94, -14.3, -7.7, 9.7, 4.1];
const BEAMS = [-6.6, -4.4, -2.2, 0, 2.2, 4.4, 6.6, 8.8];

export function dining(s: Shape): void {
  ceiling(s);
  // Boards to the height of a table's edge, wherever nothing stands before them: along which wall, from, to.
  for (const [way, a, b] of [['n', X0, X1], ['s', X0, -20.08], ['s', -18.72, X1], ['e', Z0, -4.08], ['e', 0.68, 1.34], ['e', 1.34, 6.06], ['e', 6.06, Z1], ['w', -5.92, -3.3], ['w', 4.3, 7.92]] as const) boards(s, way, a, b);
  wires(s);
  hooks(s);
}

/** Beams from wall to wall, each on two blocks, and two long ones that carry them. */
function ceiling(s: Shape): void {
  for (const z of BEAMS) {
    s.box(X0, TOP - 0.24, z - 0.085, X1, TOP + 0.01, z + 0.085, BEAM, 0.016);
    for (const [x, k] of [[X0, 1], [X1, -1]] as const) {
      s.box(Math.min(x, x + k * 0.22), TOP - 0.4, z - 0.07, Math.max(x, x + k * 0.22), TOP - 0.235, z + 0.07, BEAM, 0.014);
      // An iron strap with two bolts holds it.
      s.box(x + k * 0.3 - 0.022, TOP - 0.246, z - 0.091, x + k * 0.3 + 0.022, TOP, z + 0.091, IRON, 0.003);
      for (const y of [0.06, 0.17]) for (const e of [-1, 1]) s.put([x + k * 0.3, TOP - y, z + e * 0.091], [e * 90, 0, 0], 1, () => s.lathe([[0.013, 0], [0.012, 0.008], [0, 0.01]], IRON, { round: 6 }));
    }
  }
  for (const x of [-19.4, -16.85]) s.box(x - 0.05, TOP - 0.07, Z0, x + 0.05, TOP + 0.01, Z1, BEAM, 0.01);
}

/** Upright boards with a ledge on top and a skirting below. */
function boards(s: Shape, way: 'n' | 's' | 'e' | 'w', a: number, b: number): void {
  const [at, turn]: [V3, number] = way === 'n' ? [[a, 0, Z0], 0] : way === 's' ? [[b, 0, Z1], 180] : way === 'e' ? [[X1, 0, a], -90] : [[X0, 0, b], 90];
  const long = b - a;
  // Under the window the ledge is the window's own.
  const high = way === 'e' && a > 1 && a < 2 ? 0.86 : 1.06;
  s.put(at, [0, turn, 0], 1, () => {
    const n = Math.max(1, Math.round(long / 0.14));
    for (let i = 0; i < n; i++) {
      const tone = s.rng.range(0.86, 1.14);
      const c = (k: number): number => Math.min(255, Math.round(((0x4b3222 >> k) & 255) * tone));
      s.box((i / n) * long + 0.0015, 0.1, 0, ((i + 1) / n) * long - 0.0015, high - 0.02, 0.014 + s.rng.range(0, 0.002), { mat: 'wood', color: (c(16) << 16) | (c(8) << 8) | c(0) }, 0.003);
    }
    s.box(0, 0.02, 0, long, 0.12, 0.022, BEAM, 0.004);
    s.box(0, high - 0.03, 0, long, high, 0.05, BEAM, 0.006);
    s.box(0, high - 0.055, 0, long, high - 0.03, 0.024, BOARD, 0.004);
  });
}

/** Gray pipe with clips, boxes where it turns, switches, sockets, and the cables to fridge and fan. */
function wires(s: Shape): void {
  const pipe = (line: readonly V3[], out: V3): void => {
    s.tube(line, 0.011, PIPE, 8);
    for (let i = 1; i < line.length; i++) {
      const [p, q] = [line[i - 1], line[i]];
      const long = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
      for (let d = 0.3; d < long - 0.1; d += 0.85) {
        const m: V3 = [lerp(p[0], q[0], d / long), lerp(p[1], q[1], d / long), lerp(p[2], q[2], d / long)];
        const b = add(m, out, -0.012);
        s.box(b[0] - (out[0] ? 0.004 : 0.02), b[1] - 0.02, b[2] - (out[2] ? 0.004 : 0.02), b[0] + (out[0] ? 0.03 : 0.02), b[1] + 0.02, b[2] + (out[2] ? 0.03 : 0.02), IRON, 0.003);
      }
    }
  };
  const box = (x: number, y: number, z: number, w: number, h: number, turn: number, kind: 'joint' | 'switch' | 'socket'): void => s.put([x, y, z], [0, turn, 0], 1, () => {
    s.box(-w / 2, -h / 2, 0, w / 2, h / 2, kind === 'joint' ? 0.04 : 0.014, kind === 'joint' ? PIPE : PALE, 0.005);
    if (kind === 'switch') for (const q of [-0.026, 0, 0.026]) s.box(q - 0.01, -0.02, 0.014, q + 0.01, 0.02, 0.02, PALE, 0.003);
    if (kind === 'socket') for (const y_ of [-0.024, 0.024]) for (const q of [-0.007, 0.007]) s.box(q - 0.0012, y_ - 0.006, 0.0135, q + 0.0012, y_ + 0.006, 0.0146, CABLE, 0.0004);
  });
  // North wall: from the kitchen to the television, and on to the ticket machine.
  pipe([[X0 + 0.02, 3.55, Z0 + 0.014], [X1 - 0.4, 3.55, Z0 + 0.014]], [0, 0, 1]);
  box(-20.2, 3.55, Z0, 0.1, 0.1, 0, 'joint');
  pipe([[-20.2, 3.5, Z0 + 0.014], [-20.2, 3.02, Z0 + 0.014]], [0, 0, 1]);
  box(X1 - 0.4, 3.55, Z0, 0.1, 0.1, 0, 'joint');
  pipe([[X1 - 0.014, 3.55, Z0 + 0.1], [X1 - 0.014, 3.55, -5.5], [X1 - 0.014, 1.5, -5.5]], [-1, 0, 0]);
  box(X1, 1.44, -5.5, 0.075, 0.12, -90, 'socket');
  s.tube(hang([X1 - 0.03, 1.42, -5.49], [X1 - 0.12, 0.9, -5.2], 0.05, 10), 0.005, CABLE, 6);
  // South wall: to the fridge, over the door.
  pipe([[X1 - 0.02, 3.3, Z1 - 0.014], [X0 + 0.02, 3.3, Z1 - 0.014]], [0, 0, -1]);
  box(-17.9, 3.3, Z1, 0.1, 0.1, 180, 'joint');
  pipe([[-17.9, 3.25, Z1 - 0.014], [-17.9, 1.62, Z1 - 0.014]], [0, 0, -1]);
  box(-17.9, 1.56, Z1, 0.075, 0.12, 180, 'socket');
  s.tube(hang([-17.9, 1.58, Z1 - 0.02], [-18.06, 1.3, Z1 - 0.06], 0.06, 8), 0.005, CABLE, 6);
  box(-18.62, 1.35, Z1, 0.115, 0.12, 180, 'switch');
  // East wall: to the fan, and the switch by the way in.
  pipe([[X1 - 0.014, 3.3, Z1 - 0.1], [X1 - 0.014, 3.3, 7.72], [X1 - 0.014, 2.42, 7.72]], [-1, 0, 0]);
  box(X1, 2.36, 7.72, 0.075, 0.12, -90, 'socket');
  box(X1, 1.35, 1.0, 0.115, 0.12, -90, 'switch');
  // The cables of the lamps run along the beams to their hooks.
  for (const [x, z, beam] of [[-17.5, -6.1, -6.6], [-17.5, 7.1, 6.6], [-16.7, 3.1, 2.2]] as const) {
    s.tube(hang([X1 - 0.3, TOP - 0.13, beam + 0.096], [x, TOP - 0.05, beam + 0.096], 0.03, 8), 0.005, CABLE, 5);
    s.tube(hang([x, TOP - 0.05, beam + 0.096], [x, TOP - 0.01, z], 0.05, 8), 0.005, CABLE, 5);
  }
}

/** A rail by the door with coats on it, and the umbrellas nobody has come back for. */
function hooks(s: Shape): void {
  s.put([X1, 1.72, 8.75], [0, -90, 0], 1, () => {
    s.box(-0.62, -0.045, 0, 0.62, 0.045, 0.02, BOARD, 0.005);
    for (let i = 0; i < 6; i++) s.put([-0.5 + i * 0.2, 0, 0.02], [0, 0, 0], 1, () => s.tube([[0, 0.02, 0], [0, 0.03, 0.035], [0, 0.01, 0.06], [0, -0.03, 0.05], [0, -0.035, 0]], 0.005, BRASS, 6));
    // Coats: cloth gathered on a hook, wider below, in deep folds.
    for (const [x, color, long, wide, seed] of [[-0.5, 0x1d232c, 1.12, 0.2, 1], [-0.1, 0x3d2a1c, 0.98, 0.17, 4], [0.3, 0x262b22, 0.84, 0.16, 7]] as const) s.put([x, -0.02, 0.055], [0, 0, 0], 1, () => {
      const at = (u: number, v: number): V3 => {
        const a = (u - 0.5) * Math.PI * 1.06;
        const open = Math.min(1, 0.16 + v * 3.4 - Math.max(0, v - 0.25) * 0.5);
        const fold = 1 + 0.2 * Math.sin(u * 23 + seed + v * 1.6) * Math.min(1, v * 3) + 0.1 * Math.sin(u * 41 + seed * 2);
        return [Math.sin(a) * wide * open * fold * (1 + v * 0.16), -v * long + 0.02 * Math.sin(u * 23 + seed) * v, -0.035 + Math.cos(a) * 0.15 * open * fold];
      };
      s.grid(44, 22, at, { mat: 'cloth', color }, (_, v) => [0, -v * long, -0.06]);
      // A sleeve on either side.
      for (const k of [-1, 1]) s.tube([[k * wide * 0.72, -0.16, 0.02], [k * wide * 1.02, -0.38, 0.045], [k * wide * 1.06, -0.72, 0.06]], (t) => 0.05 - t * 0.008 + 0.004 * Math.sin(t * 24 + seed), { mat: 'cloth', color }, 12);
    });
  });
  // A bucket of umbrellas.
  s.put([X1 - 0.2, 0.02, 1.0], [0, 0, 0], 1, () => {
    s.lathe([[0, 0.004], [0.11, 0.004], [0.125, 0.4], [0.13, 0.405], [0.128, 0.41], [0.12, 0.4], [0.105, 0.012], [0, 0.012]], PIPE, { round: 28 });
    for (const [a, lean, color] of [[0.4, 9, 0x14161a], [2.1, 7, 0x3a1014], [3.6, 10, 0x1c2a3a], [5.2, 6, 0x14161a]] as const) s.put([Math.cos(a) * 0.04, 0.015, Math.sin(a) * 0.04], [Math.sin(a) * lean, (a * 180) / Math.PI, -Math.cos(a) * lean], 1, () => {
      s.tube([[0, 0, 0], [0, 0.78, 0]], 0.0045, PIPE, 6);
      s.lathe([[0.006, 0.05], [0.022, 0.16], [0.03, 0.4], [0.034, 0.6], [0.012, 0.64]], { mat: 'cloth', color }, { round: 24, ribs: 8, deep: 0.22 });
      s.tube([[0, 0.76, 0], [0, 0.85, 0], [0.018, 0.885, 0], [0.045, 0.88, 0], [0.055, 0.85, 0]], 0.009, { mat: 'wood', color: 0x3a2314 }, 8);
    });
  });
}
