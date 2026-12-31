import { Bone, Color, Group, Matrix4, Quaternion, Skeleton, SkinnedMesh, Vector3, type PerspectiveCamera, Mesh } from 'three';
import type { Settings } from '../app/settings.ts';
import { bodyMaterial } from './body.ts';
import { GUN } from './figures.ts';
import { sculpt, type Lump } from './clay.ts';

/*
 * A right hand at rest: the wrist at 0, fingers toward -z, the palm down, the thumb toward -x. The left hand is its
 * mirror image. Bones: 0 forearm, 1 palm, then three each for the thumb, index, middle, ring and little finger.
 */
type Triple = readonly [number, number, number];
const FINGERS: readonly { root: Triple; bones: Triple; r: Triple; splay: number }[] = [
  { root: [-0.03, 0.003, -0.09], bones: [0.043, 0.026, 0.022], r: [0.0098, 0.0088, 0.0078], splay: 0.07 },
  { root: [-0.009, 0.006, -0.096], bones: [0.048, 0.03, 0.023], r: [0.0099, 0.009, 0.0079], splay: 0.01 },
  { root: [0.012, 0.004, -0.091], bones: [0.044, 0.028, 0.022], r: [0.0094, 0.0085, 0.0075], splay: -0.05 },
  { root: [0.0305, -0.001, -0.081], bones: [0.034, 0.021, 0.02], r: [0.0083, 0.0074, 0.0066], splay: -0.12 },
];
const THUMB: readonly Triple[] = [[-0.02, -0.009, -0.02], [-0.046, -0.016, -0.05], [-0.06, -0.015, -0.081], [-0.066, -0.012, -0.108]];

const SKIN = 0;
const NAIL = 1;
const CLOTH = 2;
const LINING = 3;
const BRASS = 4;

function handLumps(): Lump[] {
  const out: Lump[] = [
    // The forearm, its two bones showing at the wrist.
    { a: [0, 0, 0.26], b: [0, 0.001, 0.03], r: 0.036, rb: 0.0265, flat: [1, 0.86, 1], bone: 0, paint: SKIN, melt: 0.02 },
    { a: [0.017, 0.012, 0.018], r: 0.009, bone: 0, paint: SKIN, melt: 0.014 },
    { a: [0, 0, 0.03], b: [0, 0, -0.02], r: 0.0255, rb: 0.026, flat: [1.05, 0.68, 1], bone: 1, paint: SKIN, melt: 0.02 },
    // Ball of the thumb, and the pad across from it.
    { a: [-0.021, -0.01, -0.024], b: [-0.037, -0.013, -0.048], r: 0.0165, rb: 0.013, bone: 1, paint: SKIN, melt: 0.014 },
    { a: [0.022, -0.009, -0.02], b: [0.026, -0.007, -0.062], r: 0.0135, rb: 0.0115, bone: 1, paint: SKIN, melt: 0.014 },
  ];
  FINGERS.forEach(({ root, bones, r, splay }, f) => {
    // Bones in the back of the hand, with a knuckle on each.
    out.push({ a: [root[0] * 0.55, 0.002, -0.012], b: [root[0], root[1] - 0.002, root[2]], r: 0.0125, rb: 0.0118, bone: 1, paint: SKIN, melt: 0.011 });
    out.push({ a: [root[0], root[1] + 0.0025, root[2] + 0.001], r: 0.0106, bone: 1, paint: SKIN, melt: 0.006 });
    let [x, y, z] = root;
    for (const k of [0, 1, 2] as const) {
      const to: Triple = [x - Math.sin(splay) * bones[k], y - 0.0008 * k, z - Math.cos(splay) * bones[k]];
      const bone = 5 + f * 3 + k;
      out.push({ a: [x, y, z], b: to, r: r[k], rb: r[Math.min(2, k + 1)] * (k === 2 ? 0.93 : 1), bone, paint: SKIN, melt: 0.007 });
      // Joints are a little thicker than what lies between, and the pads underneath are soft.
      if (k > 0) out.push({ a: [x, y + 0.0012, z], r: r[k] * 1.03, bone, paint: SKIN, melt: 0.008 });
      out.push({ a: [(x + to[0]) / 2, y - 0.0026, (z + to[2]) / 2], r: r[k] * 0.84, flat: [1, 0.9, 1.35], bone, paint: SKIN, melt: 0.008 });
      if (k === 2) out.push({ a: [to[0], to[1] + 0.0052, to[2] + 0.0045], r: 0.0046, flat: [1.12, 0.45, 1.5], bone, paint: NAIL, melt: 0.0012 });
      [x, y, z] = to;
    }
  });
  THUMB.slice(0, 3).forEach((a, k) => {
    const r = [0.0165, 0.0118, 0.0104, 0.0088];
    out.push({ a, b: THUMB[k + 1], r: r[k], rb: r[k + 1], bone: 2 + k, paint: SKIN, melt: 0.007 });
  });
  out.push({ a: [-0.0685, -0.0055, -0.1055], r: 0.0056, flat: [0.9, 0.5, 1.4], bone: 4, paint: NAIL, melt: 0.0015 });
  return out;
}

/** The sleeve: a wide cuff of cloth, folded back to show its lining, with a brass ring where it is held. */
function sleeveLumps(): Lump[] {
  const out: Lump[] = [
    { a: [0, -0.004, 0.44], b: [0, -0.004, 0.155], r: 0.056, rb: 0.049, flat: [1, 0.9, 1], bone: 0, paint: CLOTH, melt: 0.01 },
    { a: [0, -0.004, 0.182], b: [0, -0.004, 0.152], r: 0.0545, rb: 0.058, flat: [1, 0.9, 1], bone: 0, paint: LINING, melt: 0.003 },
    { a: [0, -0.004, 0.23], b: [0, -0.004, 0.1], r: 0.043, rb: 0.049, flat: [1, 0.9, 1], bone: 0, paint: LINING, melt: 0.004, cut: true },
    { a: [0, 0.0005, 0.083], b: [0, 0.0005, 0.07], r: 0.0325, flat: [1, 0.87, 0.6], bone: 0, paint: BRASS, melt: 0.002 },
  ];
  // Folds that run along it.
  for (let i = 0; i < 9; i++) {
    const t = i * 0.698 + 0.3;
    out.splice(1, 0, { a: [Math.cos(t) * 0.051, Math.sin(t) * 0.047 - 0.004, 0.42], b: [Math.cos(t + 0.25) * 0.044, Math.sin(t + 0.25) * 0.04 - 0.004, 0.2], r: 0.008, rb: 0.006, bone: 0, paint: CLOTH, melt: 0.012 });
  }
  return out;
}

/** How a hand is held, in the eyes' space: right, up and back are positive. Angles in radians. */
export interface Pose {
  at: Triple;
  /** Pitch, yaw, roll of the hand. */
  turn: Triple;
  /** Thumb, index, middle, ring, little: 0 straight, 1 a fist. */
  curl: readonly [number, number, number, number, number];
  spread: number;
  /** How far the wrist bends back. */
  wrist?: number;
}

const N = 13;
function numbers(p: Pose): number[] {
  return [...p.at, ...p.turn, ...p.curl, p.spread, p.wrist ?? 0];
}

/** Poses are written for the right hand. The left one mirrors them. */
export const POSES = {
  rest: { at: [0.17, -0.175, -0.43], turn: [0.34, 0.3, -0.35], curl: [0.2, 0.16, 0.24, 0.33, 0.42], spread: 0.4, wrist: -0.1 },
  ready: { at: [0.185, -0.2, -0.43], turn: [0.45, 0.26, -0.3], curl: [0.15, 0.06, 0.12, 0.26, 0.36], spread: 0.75, wrist: 0.1 },
  run: { at: [0.21, -0.2, -0.38], turn: [0.6, 0.35, -0.8], curl: [0.55, 0.6, 0.65, 0.7, 0.72], spread: 0.1 },
  /** Two fingers go in, and the rest gets out of the way. */
  jab: { at: [0.085, -0.125, -0.55], turn: [0.45, 0.24, 0.12], curl: [0.8, 0.0, 0.03, 0.95, 1], spread: 0.05, wrist: -0.3 },
  wind: { at: [0.17, -0.14, -0.34], turn: [0.5, 0.4, -0.3], curl: [0.7, 0.25, 0.3, 0.85, 0.95], spread: 0.1, wrist: 0.35 },
  /** Hands beside the head, feeling for a sound. */
  listen: { at: [0.33, -0.13, -0.42], turn: [1.0, -0.05, 0.6], curl: [0.2, 0.06, 0.12, 0.22, 0.34], spread: 1.1, wrist: 0.35 },
  climb: { at: [0.17, 0.0, -0.44], turn: [0.95, 0.1, 0.1], curl: [0.4, 0.55, 0.55, 0.55, 0.55], spread: 0.3, wrist: 0.7 },
  hurt: { at: [0.12, -0.07, -0.38], turn: [1.1, 0.5, 0.4], curl: [0.3, 0.3, 0.3, 0.35, 0.4], spread: 0.8, wrist: 0.5 },
  /** Fingers wide, reaching into somebody. */
  grab: { at: [0.1, -0.1, -0.56], turn: [0.75, 0.2, 0.15], curl: [0.1, 0.12, 0.05, 0.12, 0.2], spread: 1.2, wrist: 0.45 },
  /** Closed around what it found, on the way back. */
  pull: { at: [0.16, -0.15, -0.33], turn: [0.6, 0.35, 0.9], curl: [0.75, 0.8, 0.85, 0.85, 0.85], spread: 0.2, wrist: -0.25 },
  /** Palm up, with something in it. */
  carry: { at: [0.17, -0.165, -0.42], turn: [0.35, 0.5, 2.5], curl: [0.35, 0.3, 0.3, 0.34, 0.4], spread: 0.8, wrist: -0.2 },
  fling: { at: [0.06, -0.08, -0.56], turn: [0.25, 0.15, -0.15], curl: [0.1, 0.0, 0.0, 0.02, 0.06], spread: 1.1, wrist: -0.35 },
  /** Thumb and finger hold a thread. */
  pinch: { at: [0.13, -0.12, -0.46], turn: [0.5, 0.35, 0.5], curl: [0.55, 0.42, 0.25, 0.3, 0.38], spread: 0.6, wrist: 0.1 },
  snap: { at: [0.24, -0.1, -0.42], turn: [0.55, 0.0, 0.9], curl: [0.5, 0.55, 0.7, 0.75, 0.8], spread: 0.2, wrist: 0.2 },
  /** Shows the inside of the wrist, where the knot sits. */
  wrist: { at: [0.13, -0.13, -0.4], turn: [0.75, 0.4, 2.0], curl: [0.6, 0.75, 0.8, 0.82, 0.85], spread: 0.1, wrist: 0.2 },
  /** Two fingers lead a thought through the air. */
  drag: { at: [0.1, -0.11, -0.52], turn: [0.4, 0.12, 0.25], curl: [0.5, 0.05, 0.08, 0.7, 0.8], spread: 0.15, wrist: -0.1 },
  plant: { at: [0.11, -0.15, -0.54], turn: [0.28, 0.1, 0.1], curl: [0.2, 0.05, 0.05, 0.1, 0.15], spread: 1.0, wrist: -0.4 },
  turn: { at: [0.12, -0.12, -0.5], turn: [0.6, 0.2, 0.9], curl: [0.3, 0.25, 0.25, 0.28, 0.32], spread: 0.7, wrist: 0.1 },
  /** The palm turns over, and so does a friend. */
  flip: { at: [0.12, -0.12, -0.5], turn: [0.55, 0.2, -1.6], curl: [0.15, 0.1, 0.1, 0.14, 0.2], spread: 0.8, wrist: 0.2 },
  wipe: { at: [0.02, -0.09, -0.54], turn: [0.9, 0.5, 0.25], curl: [0.15, 0.08, 0.06, 0.08, 0.12], spread: 0.35, wrist: 0.35 },
  reach: { at: [0.05, -0.05, -0.58], turn: [0.95, 0.1, 0.05], curl: [0.05, 0.05, 0.02, 0.05, 0.1], spread: 1.1, wrist: 0.6 },
  /** Holding strings that aren't there. */
  claw: { at: [0.12, -0.09, -0.5], turn: [0.62, 0.2, -0.1], curl: [0.55, 0.5, 0.55, 0.5, 0.55], spread: 1.2, wrist: -0.6 },
  /** One finger, at somebody or something. */
  point: { at: [0.1, -0.1, -0.57], turn: [0.22, 0.1, 0.1], curl: [0.55, 0.0, 0.82, 0.9, 0.95], spread: 0.05, wrist: -0.15 },
  /** Come here. */
  beckon: { at: [0.13, -0.11, -0.46], turn: [0.7, 0.35, 2.3], curl: [0.3, 0.45, 0.42, 0.42, 0.45], spread: 0.35, wrist: 0.5 },
  /** Everybody up. */
  raise: { at: [0.15, 0.02, -0.5], turn: [0.6, 0.2, 2.6], curl: [0.15, 0.12, 0.1, 0.14, 0.2], spread: 0.9, wrist: 0.2 },
  /** And down. */
  chop: { at: [0.09, -0.2, -0.55], turn: [0.1, 0.1, 0.2], curl: [0.6, 0.85, 0.88, 0.9, 0.92], spread: 0.1, wrist: -0.4 },
  numb: { at: [0.21, -0.24, -0.4], turn: [-0.1, 0.35, -0.6], curl: [0.35, 0.45, 0.5, 0.55, 0.6], spread: 0.1, wrist: -0.9 },
  /** Around the grip of somebody else's gun. */
  grip: { at: [0.185, -0.195, -0.42], turn: [0.42, 0.12, -1.15], curl: [0.5, 0.42, 0.72, 0.76, 0.8], spread: 0, wrist: 0.12 },
  /** On its stand, waiting to be taken. */
  offer: { at: [0.15, -0.02, -0.42], turn: [0.7, 0.45, 0.6], curl: [0.2, 0.15, 0.18, 0.24, 0.3], spread: 0.6, wrist: 0.2 },
} as const satisfies Record<string, Pose>;

let clay: ReturnType<typeof sculpt>[] | null = null;

/** One hand: clay on bones, and a spring on every number of its pose. */
export class Hand {
  readonly root = new Group();
  readonly material = bodyMaterial([
    { color: 0x8f5f45, shine: 0.13, stuff: 2 }, { color: 0xcf9a80, shine: 0.5 }, { color: 0xffb51f, shine: 0.05, stuff: 1 },
    { color: 0xd8265a, shine: 0.12, stuff: 1 }, { color: 0xe8b04a, shine: 0.9, stuff: 3 },
  ]);
  private readonly bones: Bone[];
  private readonly side: 1 | -1;
  private readonly now: number[];
  private readonly speed = Array.from({ length: N }, () => 0);
  private want: number[];
  /** How fast it goes where it wants, and how much it swings past. */
  private stiff = 170;
  private damp = 0.75;
  /** Seconds it still stands frozen. */
  hold = 0;
  private readonly tips: Vector3[] = Array.from({ length: 5 }, () => new Vector3());

  constructor(side: 1 | -1) {
    this.side = side;
    this.now = numbers(POSES.rest);
    this.want = numbers(POSES.rest);
    clay ??= [sculpt(handLumps(), 0.0029), sculpt(sleeveLumps(), 0.0052)];
    const bone = (parent: Bone | null, x: number, y: number, z: number, from: Triple = [0, 0, 0]): Bone => {
      const b = new Bone();
      b.position.set(x - from[0], y - from[1], z - from[2]);
      parent?.add(b);
      return b;
    };
    const arm = bone(null, 0, 0, 0);
    const palm = bone(arm, 0, 0, 0);
    this.bones = [arm, palm];
    let last = palm;
    THUMB.slice(0, 3).forEach((at, k) => {
      last = bone(last, ...at, k === 0 ? [0, 0, 0] : THUMB[k - 1]);
      this.bones.push(last);
    });
    for (const { root, bones, splay } of FINGERS) {
      let [x, y, z] = root;
      let before: Triple = [0, 0, 0];
      last = palm;
      for (const k of [0, 1, 2] as const) {
        last = bone(last, x, y, z, before);
        this.bones.push(last);
        before = [x, y, z];
        [x, y, z] = [x - Math.sin(splay) * bones[k], y - 0.0008 * k, z - Math.cos(splay) * bones[k]];
      }
    }
    this.root.add(arm);
    arm.updateMatrixWorld(true);
    const skeleton = new Skeleton(this.bones);
    for (const g of clay) {
      const mesh = new SkinnedMesh(g, this.material);
      mesh.frustumCulled = false;
      mesh.bind(skeleton, new Matrix4());
      this.root.add(mesh);
    }
    this.root.scale.x = side;
  }

  /** One paint all over, for a hand that is a statue. */
  paint(color: number): void {
    const { paints, kinds } = this.material.uniforms as { paints: { value: Color[] }; kinds: { value: { x: number; y: number }[] } };
    paints.value.forEach((p, i) => p.setHex(i === 1 || i === 4 ? 0xfff3d6 : color));
    kinds.value.forEach((k) => Object.assign(k, { x: 0.45, y: 0 }));
  }

  private own: { paints: Color[]; kinds: [number, number][] } | null = null;
  /** Somebody else's sleeve and glove, or with nothing, your own again. */
  wear(glove?: number, sleeve?: number, cuff?: number): void {
    const { paints, kinds } = this.material.uniforms as { paints: { value: Color[] }; kinds: { value: { x: number; y: number }[] } };
    this.own ??= { paints: paints.value.map((p) => p.clone()), kinds: kinds.value.map((k) => [k.x, k.y]) };
    const { own } = this;
    paints.value.forEach((p, i) => p.copy(own.paints[i]));
    kinds.value.forEach((k, i) => Object.assign(k, { x: own.kinds[i][0], y: own.kinds[i][1] }));
    if (glove === undefined) return;
    for (const i of [0, 1]) {
      paints.value[i].setHex(glove);
      Object.assign(kinds.value[i], { x: 0.3, y: 1 });
    }
    paints.value[3].setHex(sleeve!);
    paints.value[2].setHex(cuff!);
  }

  /** Heads for a pose. `stiff` is how eagerly, and `damp` under 1 swings past it. */
  go(pose: Pose, stiff = 170, damp = 0.75): void {
    this.want = numbers(pose);
    this.stiff = stiff;
    this.damp = damp;
  }

  /** Is there this instant. */
  snap(pose: Pose): void {
    this.go(pose);
    numbers(pose).forEach((v, i) => (this.now[i] = v));
    this.speed.fill(0);
  }

  /** A push, in the same space as poses: meters and radians a second. */
  push(x: number, y: number, z: number, pitch = 0, yaw = 0, roll = 0): void {
    [x, y, z, pitch, yaw, roll].forEach((v, i) => (this.speed[i] += v));
  }

  /** Throws every finger open or shut. */
  flick(much: number): void {
    for (let i = 6; i < 11; i++) this.speed[i] += much * (1 + (i % 3) * 0.3);
  }

  /** `sway` moves the whole hand a little: walking, breathing and turning. */
  update(dt: number, sway: Triple, tilt: Triple): void {
    if (this.hold > 0) this.hold -= dt;
    else {
      // Small steps keep stiff springs from blowing up when frames are long.
      for (let left = dt; left > 0; left -= 1 / 240) {
        const h = Math.min(left, 1 / 240);
        for (let i = 0; i < N; i++) {
          const k = this.stiff * (i > 5 ? 1.25 : 1);
          this.speed[i] += (this.want[i] - this.now[i]) * k * h - this.speed[i] * 2 * Math.sqrt(k) * this.damp * h;
          this.now[i] += this.speed[i] * h;
        }
      }
    }
    const [x, y, z, pitch, yaw, roll] = this.now;
    // A finger bends one way only, however hard it is thrown.
    const [thumb, index, middle, ring, little] = this.now.slice(6, 11).map((v) => Math.max(-0.12, Math.min(1.08, v)));
    const [spread, wrist] = this.now.slice(11);
    this.root.position.set((x + sway[0] * this.side) * this.side, y + sway[1], z + sway[2]);
    this.root.rotation.set(pitch + tilt[0], (yaw * 1 + tilt[1] * this.side) * this.side, (roll + tilt[2] * this.side) * this.side, 'YXZ');
    const b = this.bones;
    b[1].rotation.set(wrist, 0, 0);
    b[2].rotation.set(-thumb * 0.35, -0.25 - thumb * 0.5 + spread * 0.25, -thumb * 0.5);
    b[3].rotation.set(-thumb * 0.25, -thumb * 0.75, 0);
    b[4].rotation.set(-thumb * 0.2, -thumb * 0.95, 0);
    [index, middle, ring, little].forEach((c, f) => {
      const open = (1.5 - f) * 0.13 * spread;
      b[5 + f * 3].rotation.set(-c * 1.5, open, 0);
      b[6 + f * 3].rotation.set(-c * 1.75, 0, 0);
      b[7 + f * 3].rotation.set(-c * 1.15, 0, 0);
    });
  }

  /** Where a fingertip is in the world: 0 thumb to 4 little. */
  tip(finger: number): Vector3 {
    const out = this.tips[finger];
    if (finger === 0) out.set(THUMB[3][0] - THUMB[2][0], 0.003, THUMB[3][2] - THUMB[2][2]);
    else out.set(0, 0, -FINGERS[finger - 1].bones[2]);
    return this.bones[finger === 0 ? 4 : 4 + finger * 3].localToWorld(out);
  }

  /** The middle of the palm, a little under the skin. */
  palm(out: Vector3): Vector3 {
    return this.bones[1].localToWorld(out.set(0, -0.035, -0.06));
  }
}

const turned = new Quaternion();

/** Both hands, and everything that moves them besides a cast. */
export class Hands {
  readonly root = new Group();
  readonly right = new Hand(1);
  readonly left = new Hand(-1);
  /** In the right hand, while it is somebody else's. */
  readonly gun = new Mesh(sculpt(GUN.lumps, 0.006), bodyMaterial(GUN.paints));
  /** How far a shot throws it up, 0 to 1. */
  kick = 0;
  private yaw = 0;
  private pitch = 0;
  private lagX = 0;
  private lagY = 0;
  private hurt = 0;

  constructor() {
    this.gun.frustumCulled = this.gun.visible = false;
    this.root.add(this.right.root, this.left.root, this.gun);
  }

  /** Hangs the hands in front of the eyes and lets them lag behind a little. */
  update(dt: number, camera: PerspectiveCamera, eyes: { yaw: number; pitch: number }, body: { stride: number; pace: number; air: number; low: number; health: number }, seconds: number, settings: Settings): void {
    const turnX = eyes.yaw - this.yaw;
    const turnY = eyes.pitch - this.pitch;
    this.yaw = eyes.yaw;
    this.pitch = eyes.pitch;
    const ease = 1 - Math.exp(-dt * 11);
    const rate = dt > 0 ? 0.0042 / dt : 0;
    this.lagX += (Math.max(-0.05, Math.min(0.05, turnX * rate)) - this.lagX) * ease;
    this.lagY += (Math.max(-0.035, Math.min(0.035, -turnY * rate)) - this.lagY) * ease;
    this.root.position.copy(camera.position);
    this.root.quaternion.copy(turned.copy(camera.quaternion));
    this.root.updateMatrixWorld(true);
    const bob = body.pace * [0.35, 1, 1][settings.bob];
    const breath = Math.sin(seconds * 1.7);
    this.hurt += (1 - body.health / 100 - this.hurt) * (1 - Math.exp(-dt * 6));
    for (const hand of [this.right, this.left]) {
      const s = hand === this.right ? 1 : -1;
      const step = Math.sin(body.stride + (s > 0 ? 0 : Math.PI));
      hand.update(dt, [
        this.lagX + step * 0.004 * bob, this.lagY + breath * 0.0022 - Math.abs(Math.cos(body.stride)) * 0.012 * bob + body.air * 0.02 - body.low * 0.012, step * 0.028 * bob,
      ], [breath * 0.01 + this.lagY * 2 - body.air * 0.12, this.lagX * 2.4, step * 0.03 * bob]);
      hand.material.uniforms.ink.value = this.hurt;
      hand.root.updateMatrixWorld(true);
    }
    if (this.gun.visible) this.holdGun(dt);
  }

  private holdGun(dt: number): void {
    this.kick *= Math.exp(-dt * 14);
    const at = this.right.root.position;
    this.gun.position.set(at.x - 0.028, at.y + 0.022 + this.kick * 0.012, at.z - 0.075 + this.kick * 0.05);
    this.gun.rotation.set(0.05 + this.kick * 0.16, 0.05, 0);
    this.gun.updateMatrixWorld(true);
  }

  glow(hand: Hand, color: Color, much: number): void {
    (hand.material.uniforms.inner.value as Color).copy(color).multiplyScalar(much);
  }
}
