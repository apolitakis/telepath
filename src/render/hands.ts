import { Bone, Color, CustomBlending, Group, Matrix4, Mesh, OneFactor, OneMinusSrcAlphaFactor, Quaternion, SkinnedMesh, Sphere, Vector3, type BufferGeometry, type PerspectiveCamera, type ShaderMaterial } from 'three';
import type { Settings } from '../app/settings.ts';
import type { Climb } from '../sim/player.ts';
import { bodyMaterial } from './body.ts';
import { Bones } from './bones.ts';
import { GUN } from './figures.ts';
import { sculpt } from './clay.ts';
import { armFor, GRIPS, holding, type Arm, type Hold } from './grips.ts';
import { handUniforms, shapes, skinMaterial, sleeveMaterial } from './hand-skin.ts';
import { shared } from './light.ts';
import bonesOf from '../assets/hand-bones.json';

/*
 * A right hand at rest: the wrist at 0, fingers toward -z, the palm down, the thumb toward -x. The left hand is its
 * mirror image. Bones: 0 forearm, 1 palm, then three each for the thumb, index, middle, ring and little finger.
 * The shape, the skin and where the bones sit come from tools/hand.py.
 */
type Triple = readonly [number, number, number];
const { bones: BONES, tips: TIPS } = bonesOf as unknown as { bones: readonly Triple[]; tips: readonly Triple[] };

const at = new Vector3();
const back = new Quaternion();
const pull = new Quaternion();
const RIGHT = new Vector3(1, 0, 0);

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
  /** How far it bends sideways, toward the little finger. */
  bend?: number;
}

const N = 14;
function numbers(p: Pose): number[] {
  return [...p.at, ...p.turn, ...p.curl, p.spread, p.wrist ?? 0, p.bend ?? 0];
}

/**
 * Poses are written for the right hand. The left one mirrors them. A forearm turns the palm up over the thumb's side only,
 * so a hand that shows its palm has a roll near -2.5, never +2.5: that looks like a left hand on a right arm.
 */
export const POSES = {
  /** At your sides, under the picture. Nobody walks around with their hands up. */
  down: { at: [0.29, -0.47, -0.3], turn: [-0.75, 0.1, -0.9], curl: [0.25, 0.3, 0.38, 0.45, 0.52], spread: 0.2 },
  /** Right under the edge of the picture, where a hand starts that is needed now. */
  edge: { at: [0.23, -0.315, -0.37], turn: [0.1, 0.25, -0.5], curl: [0.2, 0.2, 0.25, 0.3, 0.36], spread: 0.4 },
  /** In the corner of the eye, for the next cast. */
  low: { at: [0.26, -0.265, -0.42], turn: [0.5, 0.28, -0.45], curl: [0.18, 0.12, 0.18, 0.28, 0.38], spread: 0.6, wrist: 0 },
  /** A sprint: the fist in front, and the fist behind you. */
  front: { at: [0.3, -0.13, -0.49], turn: [0.88, 0.62, -1.35], curl: [0.72, 0.88, 0.9, 0.92, 0.94], spread: 0, wrist: 0.05 },
  back: { at: [0.34, -0.43, -0.2], turn: [0.1, 0.1, -1.2], curl: [0.7, 0.85, 0.88, 0.9, 0.92], spread: 0, wrist: 0 },
  /** Arms out, with nothing under your feet. */
  aloft: { at: [0.345, -0.19, -0.44], turn: [0.45, -0.18, -0.2], curl: [0.1, 0.1, 0.16, 0.22, 0.3], spread: 1, wrist: 0.25 },
  /** They catch a hard landing. */
  brace: { at: [0.27, -0.25, -0.46], turn: [0.3, 0.3, -0.1], curl: [0.1, 0.12, 0.16, 0.2, 0.28], spread: 1, wrist: 0.3 },
  /** Up before you thought about it. */
  flinch: { at: [0.26, -0.18, -0.41], turn: [1.15, 0.5, -0.35], curl: [0.3, 0.3, 0.32, 0.36, 0.42], spread: 0.8, wrist: 0.45 },
  /** Bullet time: both hands feel for it, at the edges of your view. */
  slow: { at: [0.33, -0.2, -0.45], turn: [0.7, 0.1, -0.35], curl: [0.15, 0.05, 0.1, 0.2, 0.3], spread: 1.1, wrist: 0.3 },
  /** Held out to be looked at. */
  rest: { at: [0.17, -0.175, -0.43], turn: [0.34, 0.3, -0.35], curl: [0.2, 0.16, 0.24, 0.33, 0.42], spread: 0.4, wrist: -0.1 },
  ready: { at: [0.185, -0.2, -0.43], turn: [0.45, 0.26, -0.3], curl: [0.15, 0.06, 0.12, 0.26, 0.36], spread: 0.75, wrist: 0.1 },
  /** Two fingers go in, and the rest gets out of the way. */
  jab: { at: [0.085, -0.125, -0.55], turn: [0.45, 0.24, -0.15], curl: [0.8, 0.0, 0.03, 0.95, 1], spread: 0.05, wrist: -0.3 },
  wind: { at: [0.17, -0.14, -0.34], turn: [0.5, 0.4, -0.3], curl: [0.7, 0.25, 0.3, 0.85, 0.95], spread: 0.1, wrist: 0.35 },
  /** Hands beside the head, feeling for a sound. */
  listen: { at: [0.33, -0.13, -0.42], turn: [1.0, -0.05, -0.3], curl: [0.2, 0.06, 0.12, 0.22, 0.34], spread: 1.1, wrist: 0.35 },
  hurt: { at: [0.12, -0.07, -0.38], turn: [1.1, 0.5, -0.25], curl: [0.3, 0.3, 0.3, 0.35, 0.4], spread: 0.8, wrist: 0.5 },
  /** Fingers wide, reaching into somebody. */
  grab: { at: [0.1, -0.1, -0.56], turn: [0.75, 0.2, -0.15], curl: [0.1, 0.12, 0.05, 0.12, 0.2], spread: 1.2, wrist: 0.45 },
  /** Closed around what it found, on the way back. */
  pull: { at: [0.16, -0.15, -0.33], turn: [0.6, 0.35, -1.15], curl: [0.75, 0.8, 0.85, 0.85, 0.85], spread: 0.2, wrist: -0.25 },
  /** Palm up, with something in it. */
  carry: { at: [0.17, -0.165, -0.42], turn: [0.35, 0.5, -2.45], curl: [0.35, 0.3, 0.3, 0.34, 0.4], spread: 0.8, wrist: -0.2 },
  fling: { at: [0.06, -0.08, -0.56], turn: [0.25, 0.15, -0.15], curl: [0.1, 0.0, 0.0, 0.02, 0.06], spread: 1.1, wrist: -0.35 },
  /** Thumb and finger hold a thread. */
  pinch: { at: [0.13, -0.12, -0.46], turn: [0.5, 0.35, -0.75], curl: [0.55, 0.42, 0.25, 0.3, 0.38], spread: 0.6, wrist: 0.1 },
  snap: { at: [0.24, -0.1, -0.42], turn: [0.55, 0.0, -1.2], curl: [0.5, 0.55, 0.7, 0.75, 0.8], spread: 0.2, wrist: 0.2 },
  /** Shows the inside of the wrist, where the knot sits. */
  wrist: { at: [0.13, -0.13, -0.4], turn: [0.75, 0.4, -2.1], curl: [0.6, 0.75, 0.8, 0.82, 0.85], spread: 0.1, wrist: 0.2 },
  /** Two fingers lead a thought through the air. */
  drag: { at: [0.1, -0.11, -0.52], turn: [0.4, 0.12, -0.25], curl: [0.5, 0.05, 0.08, 0.7, 0.8], spread: 0.15, wrist: -0.1 },
  plant: { at: [0.11, -0.15, -0.54], turn: [0.28, 0.1, 0], curl: [0.2, 0.05, 0.05, 0.1, 0.15], spread: 1.0, wrist: -0.4 },
  turn: { at: [0.12, -0.12, -0.5], turn: [0.6, 0.2, -0.2], curl: [0.3, 0.25, 0.25, 0.28, 0.32], spread: 0.7, wrist: 0.1 },
  /** The palm turns over, and so does a friend. */
  flip: { at: [0.12, -0.12, -0.5], turn: [0.55, 0.2, -2.6], curl: [0.15, 0.1, 0.1, 0.14, 0.2], spread: 0.8, wrist: 0.2 },
  wipe: { at: [0.02, -0.09, -0.54], turn: [0.9, 0.5, -0.25], curl: [0.15, 0.08, 0.06, 0.08, 0.12], spread: 0.35, wrist: 0.35 },
  reach: { at: [0.05, -0.05, -0.58], turn: [0.95, 0.1, -0.05], curl: [0.05, 0.05, 0.02, 0.05, 0.1], spread: 1.1, wrist: 0.6 },
  /** Holding strings that aren't there. */
  claw: { at: [0.12, -0.09, -0.5], turn: [0.62, 0.2, -0.1], curl: [0.55, 0.5, 0.55, 0.5, 0.55], spread: 1.2, wrist: -0.6 },
  /** One finger, at somebody or something. */
  point: { at: [0.1, -0.1, -0.57], turn: [0.22, 0.1, -0.2], curl: [0.55, 0.0, 0.82, 0.9, 0.95], spread: 0.05, wrist: -0.15 },
  /** Come here. */
  beckon: { at: [0.13, -0.11, -0.46], turn: [0.7, 0.35, -2.3], curl: [0.3, 0.45, 0.42, 0.42, 0.45], spread: 0.35, wrist: 0.5 },
  /** Everybody up. */
  raise: { at: [0.15, 0.02, -0.5], turn: [0.6, 0.2, -2.5], curl: [0.15, 0.12, 0.1, 0.14, 0.2], spread: 0.9, wrist: 0.2 },
  /** And down. */
  chop: { at: [0.09, -0.2, -0.55], turn: [0.1, 0.1, -0.5], curl: [0.6, 0.85, 0.88, 0.9, 0.92], spread: 0.1, wrist: -0.4 },
  /** A fist beside the ribs, and then through whoever was there. */
  cock: { at: [0.2, -0.15, -0.31], turn: [0.45, 0.3, -1.2], curl: [0.8, 0.95, 0.97, 0.98, 1], spread: 0, wrist: 0.1 },
  punch: { at: [0.06, -0.08, -0.55], turn: [0.32, 0.1, -0.35], curl: [0.8, 0.95, 0.97, 0.98, 1], spread: 0, wrist: -0.12 },
  numb: { at: [0.21, -0.24, -0.4], turn: [-0.1, 0.35, -0.6], curl: [0.35, 0.45, 0.5, 0.55, 0.6], spread: 0.1, wrist: -0.9 },
  /** Around the grip of somebody else's gun. */
  grip: holding('taken', [0.13, -0.155, -0.47], [0, 0, 0], [0.2, -0.5, 0.84]),
  /** Around the pistol, one finger on the trigger. In guns.ts it moves with where the barrel points. */
  pistol: holding('pistol', [0.1, -0.1, -0.43], [0, 0, 0], [0.2, -0.45, 0.87]),
  /** Open to the left, so that the other hand finds the way in. */
  reload: holding('pistol', [0.085, -0.035, -0.45], [0.5, 0.3, -0.5], [0.3, -0.6, 0.74]),
  /** Brings a full magazine from below. */
  feed: { at: [0.1, -0.24, -0.34], turn: [0.9, 0.5, -2.3], curl: [0.42, 0.5, 0.55, 0.6, 0.65], spread: 0, wrist: 0.1 },
  /** Fingers bent around a weight that hangs over there. */
  hold: { at: [0.12, -0.07, -0.54], turn: [0.95, 0.12, -0.1], curl: [0.3, 0.3, 0.22, 0.28, 0.36], spread: 1.25, wrist: 0.5 },
  /** No. */
  halt: { at: [0.16, -0.1, -0.53], turn: [0.95, 0.14, -0.06], curl: [0.12, 0.02, 0.0, 0.02, 0.06], spread: 0.95, wrist: 0.65 },
  shove: { at: [0.06, -0.08, -0.62], turn: [1.0, 0.04, -0.02], curl: [0.05, 0.0, 0.0, 0.0, 0.03], spread: 1.1, wrist: 0.95 },
  /** Low and to the side, so that you see what pours out of it. */
  pour: { at: [0.23, -0.185, -0.54], turn: [0.72, 0.34, -0.3], curl: [0.1, 0.02, 0.0, 0.04, 0.1], spread: 1.15, wrist: 0.75 },
  /** Fingertips along a wall that is floor for the moment. */
  along: { at: [0.3, -0.06, -0.47], turn: [0.55, -0.5, 0.75], curl: [0.15, 0.08, 0.06, 0.08, 0.14], spread: 0.8, wrist: 0.35 },
  /** On its stand, waiting to be taken. */
  offer: { at: [0.15, -0.02, -0.42], turn: [0.7, 0.45, -0.6], curl: [0.2, 0.15, 0.18, 0.24, 0.3], spread: 0.6, wrist: 0.2 },
} as const satisfies Record<string, Pose>;

/** How much faster than the world your hands are. Only slow time changes it. */
export const tempo = { hand: 1 };

const spot = new Vector3();
const between = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
/**
 * A hand on the edge you climb. The edge stays where it is, so the hand goes down past your eyes as you come up. The palm
 * lies flat, and the forearm turns over it: from hanging below to pushing from above.
 */
export function onEdge(c: Climb, side: 1 | -1, camera: PerspectiveCamera, wider: number): Pose {
  const { x, z, dx, dz } = c.edge;
  const under = c.to.y - camera.position.y;
  spot.set(x - dz * 0.25 * side + dx * 0.02, c.to.y + 0.045, z + dx * 0.25 * side + dz * 0.02).sub(camera.position).applyQuaternion(back.copy(camera.quaternion).invert());
  const pitch = Math.asin(between(new Vector3(0, 0, -1).applyQuaternion(camera.quaternion).y, -1, 1));
  // Straight arms keep pressing at the bottom of the view for a moment before they let go.
  const least = -0.17 - 0.33 * between((c.t - 0.52) / 0.3, 0, 1);
  const high = between(spot.y / wider, least, 0.2);
  // A low edge is under the picture, and the hands stay in it. So they go where the top of the thing shows that far up.
  const nearer = under < 0 ? between((high * wider) / under, 0.58, 1) : 1;
  const ahead = spot.set(between(((spot.x * side) / wider) * nearer, 0.1, 0.36), high, between(spot.z, -0.58, -0.36));
  // An elbow never comes up over its shoulder.
  const lean = Math.max(between(0.5 + under * 2, -1.05, 1.05), Math.asin(between((ahead.y + 0.15) / 0.26, -1, 1)));
  // And when they let go it sinks first. On a wide screen the end of the sleeve would come into view.
  const arm = Math.max(lean, lean + (-0.35 - lean) * between((c.t - 0.62) / 0.2, 0, 1));
  const faces = Math.atan2(-dx, -dz) - Math.atan2(camera.matrixWorld.elements[8], camera.matrixWorld.elements[10]);
  const off = between(Math.atan2(Math.sin(faces), Math.cos(faces)), -0.5, 0.5);
  const hooked = between(under * 2.5, 0, 1);
  return {
    at: [ahead.x, ahead.y, ahead.z], turn: [arm - pitch, 0.28 + off * side, -0.05],
    curl: [0.12, 0.08 + hooked * 0.2, 0.06 + hooked * 0.2, 0.08 + hooked * 0.2, 0.12 + hooked * 0.2], spread: 0.85, wrist: -arm,
  };
}

const mixed = (a: readonly number[], b: readonly number[], k: number): number[] => a.map((v, i) => v + (b[i] - v) * k);
/** The three ends of a breast stroke: under the chin, stretched out ahead, and wide apart. */
const TUCKED: Pose = { at: [0.09, -0.27, -0.36], turn: [0.3, 0.35, -0.3], curl: [0.25, 0.15, 0.12, 0.15, 0.2], spread: 0.1, wrist: 0 };
const AHEAD: Pose = { at: [0.055, -0.2, -0.62], turn: [0.12, 0.08, -0.15], curl: [0.15, 0.05, 0.03, 0.05, 0.1], spread: 0.05, wrist: 0.05 };
const WIDE: Pose = { at: [0.37, -0.23, -0.47], turn: [0.2, -0.45, 0.75], curl: [0.15, 0.1, 0.08, 0.1, 0.14], spread: 0.15, wrist: 0.1 };
/** A swimmer's hand, by how far the stroke is, 0 to 1. The push outward begins with 0. Who swims nowhere paddles in place. */
export function paddling(way: number, moves: boolean, seconds: number, side: 1 | -1): Pose {
  const between_ = (a: Pose, b: Pose, k: number): Pose => { const e = k * k * (3 - 2 * k); return { at: mixed(a.at, b.at, e) as [number, number, number], turn: mixed(a.turn, b.turn, e) as [number, number, number], curl: mixed(a.curl, b.curl, e) as [number, number, number, number, number], spread: a.spread! + (b.spread! - a.spread!) * e, wrist: a.wrist! + (b.wrist! - a.wrist!) * e }; };
  if (!moves) return between_(TUCKED, WIDE, 0.5 + 0.28 * Math.sin(seconds * 2.3 + side * 0.25));
  return way < 0.42 ? between_(AHEAD, WIDE, way / 0.42) : way < 0.7 ? between_(WIDE, TUCKED, (way - 0.42) / 0.28) : between_(TUCKED, AHEAD, (way - 0.7) / 0.3);
}

/** Hand over hand up a wall: each holds on until it is at your chest, and then reaches over the other one. At the top both press on the edge. */
export function onRungs(c: Climb, side: 1 | -1, camera: PerspectiveCamera, wider: number): Pose {
  const top = c.over ?? c.to.y, late = side > 0 ? 0 : 0.5;
  const rung = Math.min(top, Math.floor(camera.position.y + 0.42 - late) + late);
  return onEdge({ ...c, to: { ...c.to, y: rung }, t: rung < top ? 0.3 : Math.max(0.3, c.t - 0.15) }, side, camera, wider);
}

/** One hand: a skin on bones, and a spring on every number of its pose. */
export class Hand {
  readonly root = new Group();
  readonly own = handUniforms();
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
  /** What the fingers are closed around, and how far they have come, 0 to 1. */
  private around: Hold | null = null;
  private closed = 0;
  private readonly fingers = Array.from({ length: 15 }, () => new Quaternion());
  /** The trigger finger, 0 to 1. */
  squeeze = 0;
  /** What the whole hand lies on, if anything, and how it got there. */
  private on: string | null = null;
  private way = 1;
  private readonly here: Arm = { at: new Vector3(), turn: new Quaternion(), wrist: 0, bend: 0 };
  private readonly left: Arm = { at: new Vector3(), turn: new Quaternion(), wrist: 0, bend: 0 };
  private readonly goal: Arm = { at: new Vector3(), turn: new Quaternion(), wrist: 0, bend: 0 };
  /** Where your real hand is while you look at yourself from outside. Whatever it holds goes there. */
  afar: Vector3 | null = null;
  private readonly tips: Vector3[] = Array.from({ length: 5 }, () => new Vector3());

  /** `plain` has fewer corners and no sleeve, for hands on a stand. */
  constructor(side: 1 | -1, plain = false) {
    this.side = side;
    this.now = numbers(POSES.down);
    this.want = numbers(POSES.down);
    this.bones = BONES.map(([x, y, z], i) => {
      const b = new Bone();
      const parent = i === 0 ? -1 : i === 1 ? 0 : (i - 2) % 3 === 0 ? 1 : i - 1;
      const from = parent < 0 ? [0, 0, 0] : BONES[parent];
      b.position.set(x - from[0], y - from[1], z - from[2]);
      return b;
    });
    this.bones.forEach((b, i) => i > 0 && this.bones[i === 1 ? 0 : (i - 2) % 3 === 0 ? 1 : i - 1].add(b));
    this.root.add(this.bones[0]);
    this.bones[0].updateMatrixWorld(true);
    const skeleton = new Bones(this.bones);
    const skins: [BufferGeometry, ShaderMaterial][] = [[plain ? shapes.plain : shapes.fine, skinMaterial(this.own)]];
    if (!plain) skins.push([shapes.sleeve, sleeveMaterial(this.own)]);
    for (const [g, material] of skins) {
      const mesh = new SkinnedMesh(g, material);
      mesh.bind(skeleton, new Matrix4());
      // Your own hands are always in view. The ones on a stand are within a meter of it.
      if (plain) mesh.boundingSphere = new Sphere(new Vector3(), 1);
      else mesh.frustumCulled = false;
      this.root.add(mesh);
    }
    this.root.scale.x = side;
  }

  /** Makes it a hand of light in one color. */
  paint(color: number): void {
    const { r, g, b } = new Color(color);
    this.own.glove.value.set(r, g, b, 2);
    for (const m of this.root.children) if (m instanceof SkinnedMesh) Object.assign(m.material as ShaderMaterial, { transparent: true, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor });
  }

  /** Somebody else's sleeve and glove, or with nothing, your own again. */
  wear(glove?: number, sleeve?: number, cuff?: number): void {
    const { own } = this;
    const { r, g, b } = new Color(glove ?? 0);
    own.glove.value.set(r, g, b, glove === undefined ? 0 : 1);
    own.shell.value.setHex(sleeve ?? 0x17181a);
    own.hem.value.setHex(cuff ?? 0x0b0b0c);
    if (glove === undefined) return;
    // At night every coat is a dark one.
    const night = shared.muted.value;
    for (const c of [own.shell.value, own.hem.value]) c.lerp(new Color(0.03, 0.03, 0.034), night * 0.75);
    own.glove.value.multiplyScalar(1 - night * 0.6).setW(1);
  }

  /** Heads for a pose. `stiff` is how eagerly, and `damp` under 1 swings past it. */
  go(pose: Pose, stiff = 170, damp = 0.75): void {
    this.want = numbers(pose);
    this.stiff = stiff;
    this.damp = damp;
  }

  /** A hand under the picture moves up to its edge, unseen, so that what it does next shows at once. */
  near(): void {
    if (this.now[1] >= POSES.edge.at[1]) return;
    numbers(POSES.edge).forEach((v, i) => (this.now[i] = v));
    if (this.on) return;
    // Light can leave its fingers in this very tick.
    this.update(0, [0, 0, 0], [0, 0, 0]);
    this.root.updateMatrixWorld(true);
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

  /** Closes the fingers around something, or opens them. */
  grasp(hold: Hold | null): void {
    // A hand that was open starts out in the right shape. One that held something else changes its grip.
    if (hold && hold !== this.around && this.closed < 0.1) GRIPS[hold].bones.forEach((q, i) => this.fingers[i].copy(q));
    this.around = hold;
  }

  private close(dt: number): void {
    this.closed += ((this.around ? 1 : 0) - this.closed) * (1 - Math.exp(-dt * 20));
    this.squeeze *= Math.exp(-dt * 13);
    if (this.closed < 0.004) return;
    const ease = 1 - Math.exp(-dt * 18);
    this.fingers.forEach((q, i) => {
      if (this.around) q.slerp(GRIPS[this.around].bones[i], ease);
      back.copy(q);
      if (i === 4 || i === 5) back.multiply(pull.setFromAxisAngle(RIGHT, -0.24 * this.squeeze));
      this.bones[i + 2].quaternion.slerp(back, this.closed);
    });
  }

  /**
   * Lays the hand on something that moves, or lets it go back to its pose. `on` names what: when that changes, the hand takes
   * a moment to get there. After `update`, every frame. `thing` is in the eyes' space.
   */
  lay(on: string | null, hold: Hold, thing: Matrix4, elbow: Triple, dt: number): void {
    const { root, here, left, goal } = this;
    const palm = this.bones[1];
    if (on !== this.on) {
      this.on = on;
      this.way = 0;
      Object.assign(left, { at: here.at.clone(), turn: here.turn.clone(), wrist: here.wrist, bend: here.bend });
    }
    this.way = Math.min(1, this.way + dt / 0.17);
    if (on) {
      armFor(hold, thing, elbow, this.side < 0, goal);
      if (this.side < 0) {
        goal.at.x *= -1;
        goal.turn.set(goal.turn.x, -goal.turn.y, -goal.turn.z, goal.turn.w);
      }
    } else {
      goal.at.copy(root.position);
      goal.turn.copy(root.quaternion);
      [goal.wrist, goal.bend] = [palm.rotation.x, -palm.rotation.y];
    }
    const k = this.way * this.way * (3 - 2 * this.way);
    here.at.lerpVectors(left.at, goal.at, k);
    here.turn.slerpQuaternions(left.turn, goal.turn, k);
    here.wrist = left.wrist + (goal.wrist - left.wrist) * k;
    here.bend = left.bend + (goal.bend - left.bend) * k;
    if (!on && k === 1) return;
    root.position.copy(here.at);
    root.quaternion.copy(here.turn);
    palm.rotation.set(here.wrist, -here.bend, 0);
    root.updateMatrixWorld(true);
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
    const [spread, wrist, bend] = this.now.slice(11);
    this.root.position.set((x + sway[0] * this.side) * this.side, y + sway[1], z + sway[2]);
    this.root.rotation.set(pitch + tilt[0], (yaw * 1 + tilt[1] * this.side) * this.side, (roll + tilt[2] * this.side) * this.side, 'YXZ');
    const b = this.bones;
    b[1].rotation.set(wrist, -bend, 0);
    b[2].rotation.set(-thumb * 0.35, -0.25 - thumb * 0.5 + spread * 0.25, -thumb * 0.5);
    b[3].rotation.set(-thumb * 0.25, -thumb * 0.75, 0);
    b[4].rotation.set(-thumb * 0.2, -thumb * 0.95, 0);
    [index, middle, ring, little].forEach((c, f) => {
      const open = (1.5 - f) * 0.13 * spread;
      b[5 + f * 3].rotation.set(-c * 1.5, open, 0);
      b[6 + f * 3].rotation.set(-c * 1.75, 0, 0);
      b[7 + f * 3].rotation.set(-c * 1.15, 0, 0);
    });
    this.close(dt);
  }

  /** Where a fingertip is in the world: 0 thumb to 4 little. */
  /**
   * Your own hands are drawn through a lens of their own, so what hangs on them in the world has to move out a little
   * to meet them on the screen.
   */
  eye: PerspectiveCamera | null = null;
  wider = 1;
  /** Where something in the hands' own lens is for everything else. */
  seen(p: Vector3): Vector3 {
    if (!this.eye) return p;
    p.sub(this.eye.position).applyQuaternion(back.copy(this.eye.quaternion).invert());
    p.x *= this.wider;
    p.y *= this.wider;
    return p.applyQuaternion(this.eye.quaternion).add(this.eye.position);
  }

  /** The palm, for whatever lies in it. */
  get held(): Matrix4 {
    return this.bones[1].matrixWorld;
  }

  tip(finger: number): Vector3 {
    const out = this.tips[finger];
    if (this.afar) return out.copy(this.afar);
    const bone = 4 + finger * 3;
    out.fromArray(TIPS[finger]).sub(at.fromArray(BONES[bone]));
    return this.seen(this.bones[bone].localToWorld(out));
  }

  /** The middle of the palm, a little under the skin. */
  palm(out: Vector3): Vector3 {
    if (this.afar) return out.copy(this.afar);
    return this.seen(this.bones[1].localToWorld(out.set(0, -0.035, -0.06)));
  }
}

const turned = new Quaternion();
const thrown = new Matrix4();
const LENS = Math.tan((52 * Math.PI) / 360);

/** Both hands, and everything that moves them besides a cast. */
export class Hands {
  readonly root = new Group();
  readonly right = new Hand(1);
  readonly left = new Hand(-1);
  /** In the right hand, while it is somebody else's. */
  readonly gun: Mesh<BufferGeometry, ShaderMaterial> = new Mesh(sculpt(GUN.lumps, 0.006), bodyMaterial(GUN.paints));
  /** How far a shot throws it up, 0 to 1. */
  kick = 0;
  private yaw = 0;
  private pitch = 0;
  private lagX = 0;
  private lagY = 0;
  private hurt = 0;
  /** How far your steps are, for arms that swing with them. */
  stride = 0;

  constructor() {
    this.gun.frustumCulled = this.gun.visible = this.gun.matrixAutoUpdate = false;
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
    this.stride = body.stride;
    const bob = body.pace * [0.35, 1, 1][settings.bob];
    const breath = Math.sin(seconds * 1.7);
    this.hurt += (1 - body.health / 100 - this.hurt) * (1 - Math.exp(-dt * 6));
    for (const hand of [this.right, this.left]) {
      hand.eye = camera;
      hand.wider = Math.tan((camera.fov * Math.PI) / 360) / LENS;
      const s = hand === this.right ? 1 : -1;
      const step = Math.sin(body.stride + (s > 0 ? 0 : Math.PI));
      hand.update(dt, [
        this.lagX + step * 0.004 * bob, this.lagY + breath * 0.0022 - Math.abs(Math.cos(body.stride)) * 0.012 * bob + body.air * 0.02 - body.low * 0.012, step * 0.028 * bob,
      ], [breath * 0.01 + this.lagY * 2 - body.air * 0.12, this.lagX * 2.4, step * 0.03 * bob]);
      hand.own.ink.value = this.hurt;
      hand.root.updateMatrixWorld(true);
    }
    this.holdGun(dt);
  }

  /** Swaps the gun for a better one. */
  arm(by: { shape: BufferGeometry; material: ShaderMaterial }): void {
    this.gun.geometry = by.shape;
    this.gun.material = by.material;
  }

  private holdGun(dt: number): void {
    this.kick *= Math.exp(-dt * 14);
    // Their gun lies in their palm, and a shot throws it back into it.
    this.gun.matrix.copy(this.root.matrixWorld).invert().multiply(this.right.held).multiply(GRIPS.taken.thing).multiply(thrown.makeRotationX(this.kick * 0.1).setPosition(0, this.kick * 0.008, this.kick * 0.03));
    this.gun.matrixWorldNeedsUpdate = true;
  }

  glow(hand: Hand, color: Color, much: number): void {
    hand.own.inner.value.copy(color).multiplyScalar(much);
  }
}
