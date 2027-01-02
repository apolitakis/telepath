import { Bone, DataTexture, FloatType, Matrix4, NearestFilter, Quaternion, RGBAFormat, Vector3, Vector4, type BufferGeometry, type IUniform, type ShaderMaterial } from 'three';
import { B } from '../figures.ts';
import { Real, realOf, type Joints } from '../real.ts';
import { tenantPaint } from './paint.ts';
import { CLIPS, type Clip } from './plan.ts';

type P3 = [x: number, y: number, z: number];
interface Hand { fingers: P3; thumb: P3 }
/** How somebody holds themselves, in meters in front of their own feet: they look toward -z, and x is to their right. */
interface Pose {
  /** How high the hips are and how far back. */
  hips: number; back?: number; side?: number;
  lean?: number; sway?: number; twist?: number; nod?: number; look?: number; tilt?: number;
  r: P3; l: P3; rh?: Hand; lh?: Hand;
  feet?: [l: P3, r: P3]; knees?: P3;
  /** Flat on their back. */
  lies?: boolean;
  /** Where all of it stands, and how it is turned. */
  at?: [x: number, z: number]; turn?: number;
}
const wave = (t: number, times = 1, from = 0): number => Math.sin((t * times + from) * Math.PI * 2);
const soft = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** 0, and for a while in the middle of `a` to `b` 1. */
const during = (t: number, a: number, b: number, ease = 0.04): number => soft(a, a + ease, t) * (1 - soft(b - ease, b, t));
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const mix3 = (a: P3, b: P3, t: number): P3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

const SEAT = 0.56, STOOD = 0.935;
const DOWN: Hand = { fingers: [0, -1, -0.1], thumb: [0, 0, -1] };
const FLAT_R: Hand = { fingers: [-0.15, -0.15, -1], thumb: [-1, 0, 0] }, FLAT_L: Hand = { fingers: [0.15, -0.15, -1], thumb: [1, 0, 0] };
const LAP_R: Hand = { fingers: [-0.5, -0.25, -1], thumb: [-1, 0.2, 0.2] }, LAP_L: Hand = { fingers: [0.5, -0.25, -1], thumb: [1, 0.2, 0.2] };
const EAR: Hand = { fingers: [-0.1, 1, 0.25], thumb: [0, 0, -1] };
const PHONE: Hand = { fingers: [-0.25, 0.75, -0.62], thumb: [0.9, 0.1, -0.45] };
const sat = (forward = 0.38): Pose['feet'] => [[-0.13, 0.09, -forward], [0.12, 0.09, -forward + 0.06]];

/** What people do at home and at work: how long it takes, in how many pictures, and how they hold themselves at a time from 0 to 1. Each ends as it begins. */
const DONE: Record<Clip, readonly [seconds: number, keys: number, pose: (t: number) => Pose]> = {
  type: [9, 54, (t) => {
    const rests = during(t, 0.6, 0.78), reads = during(t, 0.2, 0.34);
    const tap = (k: number): number => Math.max(0, wave(t, 18, k)) * 0.018 * (1 - rests) * (1 - reads);
    return {
      hips: SEAT, lean: 0.1 - reads * 0.05 + rests * -0.08, nod: 0.16 - reads * 0.1, look: wave(t) * 0.08, tilt: wave(t, 2) * 0.03, feet: sat(0.34),
      r: mix3([0.1, 0.79 + tap(0), -0.4], [0.09, 1.1, -0.17], rests), l: [-0.12, 0.79 + tap(0.37), -0.4], rh: rests > 0.5 ? EAR : FLAT_R, lh: FLAT_L,
    };
  }],
  think: [13, 26, (t) => ({
    hips: SEAT, back: 0.02, lean: 0.24 + wave(t) * 0.015, nod: 0.02 + wave(t, 2) * 0.03, look: -0.12 + wave(t, 1, 0.3) * 0.16, tilt: 0.1, feet: sat(0.3),
    r: [0.06, 1.05, -0.26], l: [-0.1, 0.78, -0.4], rh: { fingers: [-0.35, 0.9, 0.2], thumb: [-0.2, 0.3, 1] }, lh: LAP_L,
  })],
  call: [10, 40, (t) => ({
    hips: SEAT, lean: -0.08 + wave(t) * 0.04, nod: 0.05 + wave(t, 5) * 0.03, look: wave(t, 1, 0.2) * 0.35, tilt: 0.12, twist: wave(t) * 0.12, feet: sat(0.4),
    r: [0.14, 1.19, -0.08], l: [-0.22 - Math.max(0, wave(t, 4)) * 0.06, 0.86 + Math.max(0, wave(t, 4)) * 0.16, -0.34], rh: EAR, lh: FLAT_L,
  })],
  talk: [8, 40, (t) => {
    const a = wave(t, 3) * 0.5 + 0.5, b = wave(t, 5, 0.2) * 0.5 + 0.5, on = 1 - during(t, 0.62, 0.92);
    return {
      hips: SEAT, lean: 0.06 + wave(t) * 0.05, nod: wave(t, 6) * 0.04 * on, look: wave(t, 2) * 0.3, twist: wave(t, 2) * 0.1, feet: sat(0.36),
      r: mix3([0.1, 0.8, -0.34], [0.24, 1.0 + a * 0.1, -0.34], on), l: mix3([-0.1, 0.8, -0.34], [-0.22, 0.92 + b * 0.12, -0.34], on), rh: { fingers: [0.1, 0.3, -1], thumb: [-0.3, 1, 0.2] }, lh: { fingers: [-0.1, 0.3, -1], thumb: [0.3, 1, 0.2] },
    };
  }],
  present: [11, 44, (t) => {
    const shows = Math.max(during(t, 0.08, 0.34), during(t, 0.55, 0.72));
    return {
      hips: STOOD, side: wave(t) * 0.03, sway: wave(t) * 0.03, lean: 0.02, twist: shows * -0.35 + wave(t, 2) * 0.1, look: shows * -0.3 + wave(t, 3) * 0.2, nod: wave(t, 5) * 0.03,
      r: mix3([0.2, 1.02, -0.26], [0.5, 1.5 + wave(t, 4) * 0.05, 0.06], shows), l: [-0.18, 1.0 + Math.max(0, wave(t, 4, 0.2)) * 0.1, -0.24],
      rh: shows > 0.5 ? { fingers: [1, 0.4, 0.2], thumb: [0, 1, 0] } : { fingers: [-0.3, 0.1, -1], thumb: [-0.2, 1, 0] }, lh: { fingers: [0.3, 0.1, -1], thumb: [0.2, 1, 0] },
    };
  }],
  /** At the window with their arms crossed, looking out over the street. */
  window: [17, 34, (t) => ({
    hips: STOOD - 0.01, side: wave(t) * 0.035, sway: wave(t) * 0.045, lean: -0.02, nod: 0.12 + wave(t, 1, 0.4) * 0.14, look: wave(t, 1, 0.15) * 0.5 + wave(t, 3) * 0.08, twist: wave(t) * 0.05,
    r: [-0.1, 1.17, -0.25], l: [0.09, 1.1, -0.21], rh: { fingers: [-0.62, 0.2, 0.75], thumb: [0.1, 1, 0] }, lh: { fingers: [0.8, 0.1, 0.5], thumb: [0, 1, 0] },
  })],
  /** They have seen you: a hand on the glass, and the other waves. */
  waves: [3, 24, (t) => ({
    hips: STOOD - 0.01, lean: 0.12, nod: -0.04, look: wave(t) * 0.05, tilt: wave(t) * 0.06, sway: wave(t) * 0.03,
    r: [0.2, 1.38, -0.34], l: [-0.34 + wave(t, 3) * 0.09, 1.66, -0.18], rh: { fingers: [0, 1, -0.1], thumb: [-1, 0, 0] }, lh: { fingers: [wave(t, 3) * 0.25, 1, 0], thumb: [1, 0, 0] },
  })],
  scroll: [12, 36, (t) => ({
    hips: SEAT, lean: -0.1, nod: 0.38 - during(t, 0.6, 0.72) * 0.3, look: during(t, 0.6, 0.72) * 0.5, tilt: wave(t) * 0.04, feet: sat(0.42),
    r: [0.06, 1.02 + wave(t, 3) * 0.006, -0.3], l: [-0.1, 0.72, -0.3], rh: PHONE, lh: LAP_L,
  })],
  watch: [14, 42, (t) => {
    const laughs = during(t, 0.4, 0.55);
    return {
      hips: SEAT, back: 0.05, lean: -0.24 + laughs * (0.18 + wave(t, 42) * 0.03), nod: -0.16 + laughs * 0.2, look: wave(t) * 0.05, tilt: 0.05, feet: sat(0.46),
      r: [0.16, 0.74, -0.24], l: [-0.34, 0.86, -0.12], rh: LAP_R, lh: { fingers: [-0.3, -0.2, -1], thumb: [1, 0.2, 0] },
    };
  }],
  /** With a controller, on the edge of the seat. */
  plays: [7, 42, (t) => {
    const close = during(t, 0.3, 0.6), x = wave(t, 4) * 0.03 * (1 + close);
    return {
      hips: SEAT, back: -0.06, lean: 0.24 + close * 0.14, nod: -0.2 - close * 0.06, tilt: x * 3, sway: x * 1.6, feet: sat(0.34),
      r: [0.08 + x, 0.87 + wave(t, 7) * 0.008 + close * 0.05, -0.38], l: [-0.08 + x, 0.87 + wave(t, 5) * 0.008 + close * 0.05, -0.38], rh: { fingers: [-0.5, 0.1, -1], thumb: [-0.5, 1, 0] }, lh: { fingers: [0.5, 0.1, -1], thumb: [0.5, 1, 0] },
    };
  }],
  cook: [8, 48, (t) => {
    const tastes = during(t, 0.66, 0.84), round = 1 - tastes;
    return {
      hips: STOOD, side: 0.03, sway: 0.03 + wave(t) * 0.02, lean: 0.1, nod: 0.3 - tastes * 0.3, look: 0.1 + during(t, 0.2, 0.34) * -0.7,
      r: mix3([0.16 + wave(t, 8) * 0.05 * round, 1.14, -0.36 + wave(t, 8, 0.25) * 0.05 * round], [0.06, 1.42, -0.2], tastes), l: [-0.24, 1.0, -0.28],
      rh: { fingers: [-0.1, -0.35, -1], thumb: [-0.5, 0.9, 0] }, lh: FLAT_L,
    };
  }],
  eat: [9, 45, (t) => {
    const bite = Math.max(during(t, 0.08, 0.26, 0.07), during(t, 0.42, 0.6, 0.07));
    return {
      hips: SEAT - 0.03, lean: 0.2 + bite * 0.06, nod: 0.24 - bite * 0.14, look: during(t, 0.68, 0.94) * 0.4, feet: sat(0.3),
      r: mix3([0.12, 0.86, -0.36], [0.05, 1.1, -0.25], bite), l: [-0.14, 0.8, -0.36], rh: { fingers: [-0.6, 0.1, -0.7], thumb: [-0.2, 0.9, 0.3] }, lh: { fingers: [0.7, 0.1, -0.7], thumb: [0.2, 1, 0] },
    };
  }],
  /** On their heels at a low table. */
  kneel: [11, 44, (t) => {
    const sips = during(t, 0.3, 0.48, 0.07);
    return {
      hips: 0.33, back: 0.06, lean: 0.08, nod: 0.1 - sips * 0.1, look: wave(t) * 0.3, tilt: wave(t, 2) * 0.04, feet: [[-0.09, 0.1, 0.28], [0.09, 0.1, 0.28]], knees: [0, 0.2, -1],
      r: mix3([0.1, 0.52, -0.28], [0.05, 0.93, -0.18], sips), l: mix3([-0.1, 0.52, -0.28], [-0.05, 0.91, -0.2], sips), rh: { fingers: [-0.6, 0.1, -0.7], thumb: [-0.2, 0.9, 0.3] }, lh: { fingers: [0.6, 0.1, -0.7], thumb: [0.2, 0.9, 0.3] },
    };
  }],
  naps: [6, 24, (t) => ({
    hips: 0.95, lies: true, nod: 0.08, look: 0.35, tilt: 0.06, lean: wave(t) * 0.006, feet: [[-0.12, 0.09, 0], [0.13, 0.09, 0.02]],
    r: [0.06, 1.1, -0.17 - wave(t) * 0.006], l: [-0.07, 1.04, -0.16 - wave(t) * 0.006], rh: { fingers: [-1, 0.15, -0.1], thumb: [0, 1, 0] }, lh: { fingers: [1, 0.15, -0.1], thumb: [0, 1, 0] },
  })],
  /** Alone, with the music up. */
  dance: [8, 96, (t) => {
    const beat = 16, hip = wave(t, beat / 2), up = during(t, 0.5, 0.98, 0.08), bob = Math.abs(wave(t, beat / 2)) * 0.035;
    return {
      hips: STOOD - 0.05 + bob, side: hip * 0.07, sway: hip * 0.09, twist: wave(t, 4) * 0.22, lean: 0.05, nod: 0.05 + wave(t, beat) * 0.07, look: wave(t, 2) * 0.35, tilt: hip * 0.08, turn: wave(t, 1) * 0.6,
      r: mix3([0.3 + hip * 0.06, 1.1 + wave(t, beat / 2, 0.2) * 0.08, -0.24], [0.26 + hip * 0.1, 1.78, -0.08], up), l: mix3([-0.3 + hip * 0.06, 1.1 - wave(t, beat / 2, 0.2) * 0.08, -0.24], [-0.26 + hip * 0.1, 1.8, -0.08], up),
      rh: { fingers: [0, 1, -0.6], thumb: [-1, 0, 0] }, lh: { fingers: [0, 1, -0.6], thumb: [1, 0, 0] },
      feet: [[-0.13, 0.09 + Math.max(0, hip) * 0.06, 0.02], [0.13, 0.09 + Math.max(0, -hip) * 0.06, 0.02]],
    };
  }],
  /** Up and down the room with somebody on the phone. Starts at their left end and goes 1.5 m to the right. */
  paces: [8.4, 100, (t) => {
    const half = (t * 2) % 1, back = t >= 0.5, long = 1.5, far = soft(0, 0.68, half) * long, spin = soft(0.68, 1, half);
    const step = far / 0.25, turning = Math.sin(spin * Math.PI);
    const foot = (k: number): P3 => {
      const u = ((step / 4 + k) % 1 + 1) % 1, flat = u < 0.5;
      const going = Math.sin(Math.min(1, half / 0.68) * Math.PI);
      const z = (flat ? -0.25 + u : 0.25 - (u - 0.5)) * Math.min(1, going * 2.5);
      const lift = (flat ? 0 : Math.sin((u - 0.5) * 2 * Math.PI) * 0.08) * Math.min(1, going * 2.5) + Math.max(0, Math.sin(spin * Math.PI * 4 + k * Math.PI * 2)) * 0.05 * turning;
      return [k ? 0.1 : -0.1, 0.09 + lift, z];
    };
    return {
      hips: STOOD - 0.02, lean: 0.04, nod: 0.1 + wave(t, 7) * 0.03, look: wave(t, 3) * 0.15, tilt: 0.1, sway: wave(step / 4) * 0.02, feet: [foot(0), foot(0.5)],
      r: [0.14, 1.56, -0.08], l: [-0.28 + Math.max(0, wave(t, 6)) * 0.04, 0.92 + Math.max(0, wave(t, 6)) * 0.24, -0.1 - Math.max(0, wave(t, 6)) * 0.2], rh: EAR, lh: DOWN,
      at: [(back ? long - far : far) - long / 2, 0], turn: -Math.PI / 2 + (back ? Math.PI : 0) + spin * Math.PI,
    };
  }],
};

const v = (p: readonly number[], side = 1): Vector3 => new Vector3(p[0] * side, p[1], p[2]);
const way = ({ fingers, thumb }: Hand): { fingers: Vector3; thumb: Vector3 } => ({ fingers: v(fingers).normalize(), thumb: v(thumb).normalize() });

/** The bones of a figure, as `people.ts` has them, for somebody who never leaves their flat. */
class Puppet {
  readonly bones: Bone[];
  private readonly j: Joints;
  constructor(j: Joints) {
    this.j = j;
    const bone = (parent: Bone | null, at: Vector3, from?: Vector3): Bone => {
      const b = new Bone();
      b.position.copy(at);
      if (from) b.position.sub(from);
      parent?.add(b);
      return b;
    };
    const hips = bone(null, v(j.hips)), spine = bone(hips, v(j.spine), v(j.hips)), chest = bone(spine, v(j.chest), v(j.spine)), head = bone(chest, v(j.head), v(j.chest));
    this.bones = [hips, spine, chest, head];
    for (const s of [-1, 1]) {
      const upper = bone(chest, v(j.shoulder, s), v(j.chest));
      this.bones.push(upper, bone(upper, v(j.elbow, s), v(j.shoulder, s)));
    }
    for (const s of [-1, 1]) {
      const thigh = bone(hips, v(j.hip, s), v(j.hips)), shin = bone(thigh, v(j.knee, s), v(j.hip, s));
      this.bones.push(thigh, shin, bone(shin, v(j.ankle, s), v(j.knee, s)));
    }
  }

  hold(p: Pose): void {
    const [hips, spine, chest, head] = this.bones;
    const { lean = 0, sway = 0, twist = 0 } = p;
    hips.position.set(p.side ?? 0, p.hips + this.j.hips[1] - 0.95, (p.back ?? 0) + this.j.hips[2]);
    hips.rotation.set(-lean * 0.35, twist * 0.3, sway * 0.6);
    spine.rotation.set(-lean * 0.35, twist * 0.35, -sway * 0.5);
    chest.rotation.set(-lean * 0.3, twist * 0.35, -sway * 0.5);
    head.rotation.set(lean * 0.75 - (p.nod ?? 0), p.look ?? 0, p.tilt ?? 0);
    hips.updateMatrixWorld(true);
    const feet = p.feet ?? [[-0.1, 0.09, 0.03], [0.11, 0.09, 0]];
    for (const side of [0, 1]) {
      const [thigh, shin, foot] = side ? [B.thighR, B.shinR, B.footR] : [B.thighL, B.shinL, B.footL];
      const at = v(feet[side]);
      at.y += this.j.ankle[1] - 0.09;
      this.limb(thigh, shin, this.bones[foot].position, at, v(p.knees ?? [side ? 0.12 : -0.12, 0.1, -1]));
      if (!p.knees) this.bones[foot].quaternion.copy(this.bones[shin].getWorldQuaternion(new Quaternion()).invert());
      else this.bones[foot].rotation.set(-1.1, 0, 0);
    }
    for (const side of [0, 1]) {
      const [arm, fore] = side ? [B.armR, B.foreR] : [B.armL, B.foreL];
      const at = v(side ? p.r : p.l);
      at.y += this.j.shoulder[1] - 1.415;
      this.limb(arm, fore, v(this.j.wrist, side ? 1 : -1).sub(v(this.j.elbow, side ? 1 : -1)), at, new Vector3(side ? 0.75 : -0.75, -0.75, 0.35));
    }
    hips.updateMatrixWorld(true);
  }

  private limb(upper: number, lower: number, end: Vector3, target: Vector3, pole: Vector3): void {
    const [a, b] = [this.bones[upper], this.bones[lower]];
    const root = a.getWorldPosition(new Vector3());
    const [u, l] = [b.position.length(), end.length()];
    const to = target.clone().sub(root);
    const d = Math.min(u + l - 0.002, Math.max(Math.abs(u - l) + 0.01, to.length()));
    to.normalize();
    const side = pole.clone().addScaledVector(to, -pole.dot(to)).normalize();
    const cos = Math.max(-1, Math.min(1, (u * u + d * d - l * l) / (2 * u * d)));
    const dir = to.clone().multiplyScalar(cos).addScaledVector(side, Math.sqrt(1 - cos * cos));
    const joint = root.clone().addScaledVector(dir, u);
    const q = new Quaternion().setFromUnitVectors(b.position.clone().normalize(), dir);
    a.quaternion.copy(a.parent!.getWorldQuaternion(new Quaternion()).invert().multiply(q));
    a.updateMatrixWorld(true);
    const low = root.clone().addScaledVector(to, d).sub(joint).normalize();
    b.quaternion.copy(q.clone().invert().multiply(new Quaternion().setFromUnitVectors(end.clone().normalize(), low)));
    b.updateMatrixWorld(true);
  }
}

/** One kind of person in a room, in three weights that share their corners. */
export interface Tenant { shapes: BufferGeometry[]; cost: number[]; paint: ShaderMaterial }
/** Everybody's poses, worked out once: a row for every picture of every clip, three texels for every bone. */
let all: Tenant[] | null = null;

export function tenants(facts: IUniform, city: Record<string, IUniform>): Tenant[] {
  if (all) return all;
  const cast = [0, 1, 2, 3].map((i) => realOf('bystander', i));
  if (cast.some((c) => !c?.model.wholes)) return [];
  const keys = CLIPS.reduce((sum, c) => sum + DONE[c][1], 0);
  const wide = Math.max(...cast.flatMap((c) => c!.model.wholes!.pieces.map((p) => p.from.skeleton.bones.length))) * 3;
  const data = new Float32Array(wide * keys * cast.length * 4);
  const poses = { value: new DataTexture(data, wide, keys * cast.length, RGBAFormat, FloatType) };
  poses.value.minFilter = poses.value.magFilter = NearestFilter;
  poses.value.needsUpdate = true;
  let start = 0;
  const clips = { value: CLIPS.map((c) => { const at = new Vector4(start, DONE[c][1], 1 / DONE[c][0], 0); start += DONE[c][1]; return at; }) };
  const [m, out] = [new Matrix4(), new Matrix4()];
  all = cast.map((c, n): Tenant => {
    const { model } = c!;
    const puppet = new Puppet(model.joints);
    const real = new Real(c!, false, false);
    const byName = new Map<string, Bone>();
    real.group.traverse((o) => { if ((o as Bone).isBone) byName.set(o.name, o as Bone); });
    const [of] = model.wholes!.pieces;
    const { bones, boneInverses } = of.from.skeleton;
    const mine = bones.map((b) => byName.get(b.name)!);
    let row = n * keys;
    for (const clip of CLIPS) for (let k = 0; k < DONE[clip][1]; k++, row++) {
      const p = DONE[clip][2](k / DONE[clip][1]);
      puppet.hold(p);
      real.follow(puppet.bones, [...(p.rh ? [{ side: 'r' as const, ...way(p.rh) }] : []), ...(p.lh ? [{ side: 'l' as const, ...way(p.lh) }] : [])], 99, false);
      real.group.updateMatrixWorld(true);
      // Things in rooms have their front toward +z.
      out.makeRotationY(Math.PI + (p.turn ?? 0));
      if (p.at) out.setPosition(-p.at[0], 0, -p.at[1]);
      if (p.lies) out.setPosition(0, 0.63, 0).multiply(m.makeRotationX(Math.PI / 2)).multiply(m.makeTranslation(0, -0.95, 0));
      mine.forEach((b, i) => {
        m.copy(out).multiply(b.matrixWorld).multiply(boneInverses[i]).multiply(of.from.bindMatrix);
        const e = m.elements;
        for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++) data[((row * wide + i * 3 + r) * 4) + q] = e[q * 4 + r];
      });
    }
    const shapes = of.runs.map(({ hairy }) => {
      const g = of.shape.clone();
      g.setIndex([...of.shape.index!.array.subarray(hairy.start, hairy.start + hairy.count)]);
      return g;
    });
    return { shapes, cost: of.runs.map((r) => r.hairy.count / 3), paint: tenantPaint(facts, city, { poses, clips, rowAt: { value: n * keys } }, model.wholes!) };
  });
  return all;
}
