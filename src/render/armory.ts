import { Euler, Group, Matrix4, Mesh, Vector3, type ShaderMaterial } from 'three';
import type { Arm, GunId } from '../sim/guns.ts';
import type { Hold } from './grips.ts';
import { holding, type Triple } from './grips.ts';
import type { Pose } from './hands.ts';
import { thing } from './things.ts';

/**
 * What each gun is made of, how it is held, and how its parts move. All of it is in the gun's own space: barrel along -z,
 * the palm at the origin. The shapes are in art/props, and the rules are in src/sim/guns.ts.
 */
export interface Gear {
  /** The whole gun, and the parts that move on it, by the name of their file. */
  root: Group;
  parts: Record<string, Group>;
}

/** Where everything is right now. */
export interface Now {
  arm: Arm;
  /** How far the slide or bolt is back from the last shot, 0 to 1. */
  open: number;
  /** Seconds since the last shot. */
  since: number;
  /** How far loading is, 0 to 1, or -1. And how clumsy. */
  load: number;
  clumsy: number;
  /** How far the pump or the bolt is through its way, 0 to 1, or -1. */
  rack: number;
  seconds: number;
}

/** What the free hand is on, and where that is. */
export interface Touch { on: string; hold: Hold; at: Matrix4 }

interface Look {
  files: readonly string[];
  muzzle: Triple;
  /** Where cases come out. Without one they stay in, or a hand throws them out. */
  port: Triple | null;
  /** How big the cases are next to the pistol's, and the flame next to its own. */
  brass: number;
  flame: number;
  /** How hard it throws the hand, next to the pistol. */
  throws: number;
  /** What the right hand does: held up, and while it is loaded and worked. */
  up: Pose;
  load: Pose;
  work?: Pose;
  /** Puts the parts where they belong, and says what the left and the right hand are on, if not where they always are. */
  move(g: Gear, n: Now): { left?: Touch | null; right?: Touch | null };
}

export const ease = (t: number, from: number, to: number): number => {
  const k = Math.max(0, Math.min(1, (t - from) / (to - from)));
  return k * k * (3 - 2 * k);
};

const FRONT: Triple = [0.2, -0.45, 0.87];
const DOWN: Triple = [0.3, -0.6, 0.74];
const pose = (hold: Hold, at: Triple, turn: Triple = [0, 0, 0], elbow: Triple = FRONT): Pose => holding(hold, at, turn, elbow);

const [m, n, e] = [new Matrix4(), new Matrix4(), new Euler()];
/** Turns a part around an axis that goes through a point. */
function around(part: Group, at: Triple, x: number, z = 0): void {
  m.makeTranslation(...at).multiply(n.makeRotationFromEuler(e.set(x, 0, z))).multiply(n.makeTranslation(-at[0], -at[1], -at[2]));
  m.decompose(part.position, part.quaternion, part.scale);
  part.updateMatrix();
}
const put = (part: Group, x: number, y: number, z: number, turnX = 0, turnZ = 0): void => {
  part.position.set(x, y, z);
  part.rotation.set(turnX, 0, turnZ);
  part.updateMatrix();
};
const touch = (on: string, hold: Hold, from: Matrix4, ...by: [number, number, number]): Touch => ({ on, hold, at: from.clone().multiply(new Matrix4().makeTranslation(...by)) });

/**
 * The old magazine drops, a new one comes up, misses for whoever isn't trained, and goes in with a slap. `way` points out of
 * the well. Every gun with a magazine does it at the same parts of the time.
 */
function magazine(part: Group, n: Now, way: Triple, far: number, hold: Hold, deep: number): Touch | null {
  const t = n.load;
  part.visible = true;
  if (t < 0) {
    put(part, 0, 0, 0);
    return null;
  }
  let out: number;
  let aside = 0;
  if (t < 0.15) out = (Math.max(0, t - 0.05) / 0.1) ** 2 * 0.13;
  else {
    // Up to the edge, a knock against it, off to the side, and then in.
    out = (far + 0.155) - 0.155 * ease(t, 0.2, 0.42) + 0.03 * n.clumsy * ease(t, 0.43, 0.48) - 0.03 * n.clumsy * ease(t, 0.5, 0.62) - (far - 0.03) * ease(t, 0.62, 0.7) - 0.03 * ease(t, 0.74, 0.77);
    aside = n.clumsy * (0.016 * ease(t, 0.3, 0.42) + 0.012 * ease(t, 0.43, 0.49) - 0.028 * ease(t, 0.5, 0.63));
  }
  put(part, way[0] * out - aside, way[1] * out, way[2] * out + aside * 0.5, 0, -aside * 9);
  // The fingers slide down as it goes in, until only the palm pushes.
  return t > 0.16 && t < 0.78 ? touch('magazine', hold, part.matrix, 0, -Math.max(0, deep - out), 0) : null;
}

/** Up, back, forward, down. */
const bolt = (k: number): { lift: number; back: number } => ({ lift: ease(k, 0.02, 0.2) - ease(k, 0.78, 0.96), back: ease(k, 0.2, 0.46) - ease(k, 0.54, 0.78) });

const SHUT: Triple = [0, 0.064, 0];

export const ARMS: Record<GunId, Look> = {
  pistol: {
    files: ['pistol', 'pistol-slide', 'pistol-mag'], muzzle: [0, 0.052, -0.14], port: [0.014, 0.057, -0.022], brass: 0.75, flame: 1, throws: 1,
    up: pose('pistol', [0.1, -0.1, -0.43]), load: pose('pistol', [0.085, -0.035, -0.45], [0.5, 0.3, -0.5], DOWN),
    move({ parts }, now) {
      const empty = now.arm.rounds === 0 && now.since > 0.03;
      put(parts['pistol-slide'], 0, 0, Math.max(now.open, empty && now.load < 0.9 ? 0.9 : 0) * 0.038);
      return { left: magazine(parts['pistol-mag'], now, [0, -0.978, 0.208], 0.085, 'magazine', 0.085) };
    },
  },
  revolver: {
    files: ['revolver', 'revolver-drum', 'revolver-arm', 'revolver-rounds', 'revolver-loader', 'revolver-hammer'], muzzle: [0, 0.0631, -0.252], port: null, brass: 1.5, flame: 1.75, throws: 2.5,
    up: pose('revolver', [0.1, -0.112, -0.42]), load: pose('revolver', [0.13, -0.075, -0.44], [0.62, 0.42, 0.42], DOWN),
    move({ parts }, now) {
      const t = now.load;
      const [drum, arm, rounds, loader] = [parts['revolver-drum'], parts['revolver-arm'], parts['revolver-rounds'], parts['revolver-loader']];
      const swung = t < 0 ? 0 : ease(t, 0.04, 0.11) - ease(t, 0.84, 0.9);
      // One chamber on with every shot, before the hammer falls.
      const on = (now.arm.shots - (now.since < 0.09 ? 1 - ease(now.since, 0, 0.09) : 0)) * 1.256637;
      const far = t < 0 ? 0 : 0.17 * (1 - ease(t, 0.34, 0.6)) + 0.012 * now.clumsy * (ease(t, 0.46, 0.5) - ease(t, 0.52, 0.58));
      around(arm, [-0.004, 0.0265, 0], 0, 1.32 * swung);
      // The drum goes with its arm, and around itself.
      m.makeTranslation(0, 0.0485, -0.044);
      const middle = arm.matrix.clone().multiply(m);
      for (const [part, back] of [[drum, 0], [rounds, t >= 0 && t < 0.2 ? ease(t, 0.15, 0.2) * 0.024 : far], [loader, far]] as const) {
        n.copy(middle).multiply(m.makeRotationZ(-on)).multiply(m.makeTranslation(0, 0, back)).decompose(part.position, part.quaternion, part.scale);
        part.updateMatrix();
      }
      rounds.visible = t < 0.2 || t > 0.28;
      loader.visible = t > 0.28 && t < 0.68;
      around(parts['revolver-hammer'], [0, 0.046, 0.016], 0.6 * Math.max(0, 1 - now.since / 0.07));
      return { left: t > 0.28 && t < 0.68 ? touch('loader', 'loader', middle, 0, 0, far) : t > 0.7 && t < 0.9 ? touch('palm', 'revolverHelp', parts.revolver.matrix, 0, 0, 0) : null };
    },
  },
  twins: {
    files: ['twin', 'twin-bolt'], muzzle: [0, 0.056, -0.178], port: [0.018, 0.063, -0.03], brass: 0.7, flame: 0.95, throws: 0.55,
    up: pose('twins', [0.17, -0.125, -0.46], [0, 0.05, 0]), load: pose('twins', [0.2, -0.42, -0.34], [-0.5, 0.1, 0], DOWN),
    move({ parts }, now) {
      put(parts['twin-bolt'], 0, 0, now.open * 0.052);
      return { left: null };
    },
  },
  shotgun: {
    files: ['shotgun', 'shotgun-pump', 'shell'], muzzle: [0, 0.072, -0.492], port: [0.022, 0.066, -0.07], brass: 2.2, flame: 2.1, throws: 2.6,
    up: pose('shotgun', [0.125, -0.178, -0.37], [0, 0.02, 0]), load: pose('shotgun', [0.13, -0.1, -0.36], [0.34, 0.3, -0.8], DOWN), work: pose('shotgun', [0.125, -0.165, -0.34], [0.1, 0.05, 0.05]),
    move({ parts }, now) {
      const k = now.rack;
      const back = k < 0 ? 0 : 0.084 * (ease(k, 0.04, 0.42) - ease(k, 0.52, 0.9));
      put(parts['shotgun-pump'], 0, 0, back);
      const { shell } = parts;
      const t = now.load;
      shell.visible = t > 0.08 && t < 0.8;
      if (!shell.visible) return { left: t >= 0 ? null : touch('pump', 'shotgunHelp', parts['shotgun-pump'].matrix, 0, 0, 0) };
      // From below to the gate, nose first, and then forward into the tube.
      const [near, home] = [ease(t, 0.08, 0.42), ease(t, 0.46, 0.72)];
      put(shell, -0.02 * (1 - near), -0.15 * (1 - near) + 0.012 * near + 0.026 * home, 0.02 * (1 - near) - 0.07 * near - 0.03 * home, 0.62 - 0.5 * home);
      return { left: t < 0.58 ? touch('shell', 'loader', shell.matrix, 0, 0, -0.022) : null };
    },
  },
  carbine: {
    files: ['carbine', 'carbine-mag', 'carbine-bolt'], muzzle: [0, 0.07, -0.472], port: [0.02, 0.07, -0.052], brass: 0.95, flame: 1.25, throws: 0.8,
    up: pose('carbine', [0.115, -0.185, -0.36], [0, 0.015, 0]), load: pose('carbine', [0.12, -0.09, -0.37], [0.42, 0.28, -0.42], DOWN),
    move({ parts }, now) {
      const t = now.load;
      const pulled = t < 0 ? 0 : ease(t, 0.84, 0.89) - ease(t, 0.9, 0.93);
      put(parts['carbine-bolt'], 0, 0, pulled * 0.062);
      const mag = magazine(parts['carbine-mag'], now, [0, -0.985, 0.17], 0.1, 'carbineMag', 0.08);
      return { left: mag ?? (t > 0.79 && t < 0.92 ? touch('handle', 'bolt', parts['carbine-bolt'].matrix, 0.011, 0.041, -0.1375) : null) };
    },
  },
  rifle: {
    files: ['rifle', 'rifle-bolt', 'rifle-mag'], muzzle: [0, 0.064, -0.792], port: [0.022, 0.066, -0.07], brass: 1.5, flame: 2.2, throws: 2.4,
    up: pose('rifle', [0.12, -0.215, -0.34], [0, 0.02, 0]), load: pose('rifle', [0.13, -0.125, -0.34], [0.34, 0.26, -0.3], DOWN), work: pose('rifle', [0.11, -0.195, -0.35], [0.05, 0.1, -0.16]),
    move({ parts }, now) {
      // Empty, it stays open until there is something to push in.
      const t = now.load;
      const k = now.rack >= 0 ? now.rack : t >= 0 ? Math.max(0.5, Math.min(1, 0.5 + (t - 0.84) * 3.6)) : -1;
      const { lift, back } = k < 0 ? { lift: 0, back: 0 } : bolt(k);
      const part = parts['rifle-bolt'];
      around(part, SHUT, 0, 1.08 * lift);
      part.position.z += back * 0.074;
      part.updateMatrix();
      const mine = now.rack >= 0 ? now.rack < 0.95 : t > 0.8 && t < 0.98;
      const mag = magazine(parts['rifle-mag'], now, [0, -1, 0], 0.085, 'rifleMag', 0.06);
      return { left: mag ?? (t >= 0 && t < 0.8 ? null : undefined), right: mine ? touch('bolt', 'bolt', part.matrix, 0, 0, 0) : null };
    },
  },
  dart: {
    files: ['dart', 'dart-barrel', 'dart-needle'], muzzle: [0, 0.062, -0.247], port: null, brass: 0, flame: 0, throws: 0.35,
    up: pose('dart', [0.1, -0.108, -0.42]), load: pose('dart', [0.12, -0.12, -0.43], [0.84, -0.34, 0.12], DOWN),
    move({ parts }, now) {
      const t = now.load;
      const [barrel, needle] = [parts['dart-barrel'], parts['dart-needle']];
      const open = t < 0 ? 0 : ease(t, 0.03, 0.14) - ease(t, 0.76, 0.85);
      around(barrel, [0, 0.032, -0.092], -0.5 * open);
      needle.visible = t > 0.16 && t < 0.62;
      const out = 0.16 * (1 - ease(t, 0.2, 0.5)) + 0.02 * (1 - ease(t, 0.5, 0.56));
      n.copy(barrel.matrix).multiply(m.makeTranslation(-out * 0.15, 0.062 + out * 0.25, -0.042 + out)).decompose(needle.position, needle.quaternion, needle.scale);
      needle.updateMatrix();
      return { left: needle.visible && t < 0.6 ? touch('needle', 'loader', needle.matrix, 0, 0, -0.022) : t > 0.66 && t < 0.86 ? touch('barrel', 'dartHelp', parts.dart.matrix, 0, -0.01, -0.05) : null };
    },
  },
  taken: {
    files: ['gun'], muzzle: [0, 0.05, -0.29], port: [0.022, 0.05, -0.05], brass: 0.75, flame: 0.78, throws: 0.78,
    up: pose('taken', [0.13, -0.155, -0.47], [0, 0, 0], [0.2, -0.5, 0.84]), load: pose('taken', [0.13, -0.155, -0.47], [0, 0, 0], [0.2, -0.5, 0.84]),
    move: () => ({}),
  },
};

/** Puts one together out of its files. The first is what the others sit on. */
export function assemble(id: GunId, wear = (m: ShaderMaterial): ShaderMaterial => m): Gear {
  const root = new Group();
  const parts: Record<string, Group> = {};
  for (const file of ARMS[id].files) {
    const part = new Group();
    for (const { shape, material } of thing(file)) {
      const mesh = new Mesh(shape, wear(material));
      mesh.frustumCulled = false;
      part.add(mesh);
    }
    part.matrixAutoUpdate = false;
    parts[file] = part;
    root.add(part);
  }
  return { root, parts };
}

/** Lies still, whole and shut, the way it hangs on a shelf. */
export function rest(id: GunId, gear: Gear, arm: Arm): void {
  ARMS[id].move(gear, { arm: { ...arm, rounds: 1, shots: 0 }, open: 0, since: 9, load: -1, clumsy: 0, rack: -1, seconds: 0 });
}

/** The middle of a gun, so that it turns and hangs around that. */
export const middle = (id: GunId): Vector3 => new Vector3(0, { twins: 0.0, rifle: 0.06 }[id as string] ?? 0.02, (ARMS[id].muzzle[2] + ({ rifle: 0.26, carbine: 0.23, shotgun: 0.08 }[id as string] ?? 0.05)) / 2);
