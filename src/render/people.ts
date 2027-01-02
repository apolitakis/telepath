import { YOU } from '../sim/health.ts';
import { Bone, BoxGeometry, Color, Group, Sphere, type Frustum, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, Quaternion, SkinnedMesh, Vector3, type BufferGeometry, type ShaderMaterial } from 'three';
import { FEELING } from '../content/feelings.ts';
import { PLAYER, ruling, type Feeling } from '../sim/mind.ts';
import { asideOf, headOf, newPerson, stepOf, type Person } from '../sim/people.ts';
import type { Doll } from '../sim/doll.ts';
import type { Zone } from '../sim/guns.ts';
import type { World } from '../sim/world.ts';
import { flat } from './block.ts';
import { bodyMaterial } from './body.ts';
import { Bones } from './bones.ts';
import { sculpt, sculptParts } from './clay.ts';
import { Drape } from './drape.ts';
import { Drone } from './drone.ts';
import { armOf, B, EMPTY, FIGURES, GUN, JOINTS } from './figures.ts';
import { carries, footAt, runs, type Foot } from './gait.ts';
import { Real, realOf, type Joints } from './real.ts';
import type { Self } from './self.ts';
import { everywhere, inSunPicture, shared } from './light.ts';
import type { Hands } from './hands.ts';
import { thing } from './things.ts';
import type { Mark } from './wounds.ts';

type Triple = readonly [number, number, number];
const v = (t: Triple, side = 1): Vector3 => new Vector3(t[0] * side, t[1], t[2]);
const shapes = new Map<string, BufferGeometry>();
let gunShape: BufferGeometry | null = null;

const UP = new Vector3(0, 1, 0);
const blend = (a: number, b: number, k: number): number => a + (b - a) * k;
/** How sharply the hips go from one leg's reach to the other's. */
const HOLD = 45;
const tmp = [0, 1, 2, 3, 4, 5].map(() => new Vector3());
const [q1, q2, q3] = [new Quaternion(), new Quaternion(), new Quaternion()];

/** Eases a number toward another, the same way at any frame rate. */
const ease = (from: number, to: number, rate: number, dt: number): number => from + (to - from) * (1 - Math.exp(-rate * dt));

/** How somebody holds themselves. Everything they feel and want ends up in here, so that one look tells. */
interface Stance {
  /** Hands, in the figure's own space, right then left. */
  handR: Triple;
  handL: Triple;
  /** Bends forward, and how far the head hangs or lifts. */
  lean: number;
  nod: number;
  /** Shoulders up to the ears. */
  hunch: number;
  sink: number;
  /** Where the gun points: down and sideways from ahead. */
  gunDown: number;
  gunSide: number;
  /** How freely the arms swing along, if not at all a little. */
  loose?: number;
  /** Elbows back, for hands in pockets. Below 0 they come forward. */
  back?: number;
}
const STAND: Stance = { handR: [0.2, 1.0, -0.2], handL: [-0.05, 0.98, -0.3], lean: 0.02, nod: 0, hunch: 0, sink: 0, gunDown: 0.7, gunSide: 0.75 };
const STANCES = {
  stand: STAND,
  walk: { ...STAND, lean: 0.06 },
  ready: { ...STAND, handR: [0.18, 1.2, -0.22], handL: [-0.02, 1.2, -0.44], lean: 0.1, nod: 0.03, sink: 0.04, gunDown: 0.32, gunSide: 0.12 },
  aim: { ...STAND, handR: [0.12, 1.44, -0.26], handL: [-0.01, 1.44, -0.5], lean: 0.08, nod: 0.06, hunch: 0.35, sink: 0.05, gunDown: 0, gunSide: 0 },
  fear: { ...STAND, handR: [0.14, 1.42, -0.27], handL: [-0.14, 1.46, -0.27], lean: 0.24, nod: -0.12, hunch: 1, sink: 0.07, gunDown: 1.2, gunSide: 0.2 },
  cower: { ...STAND, handR: [0.12, 1.66, -0.08], handL: [-0.12, 1.66, -0.08], lean: 0.5, nod: 0.45, hunch: 1, sink: 0.1, gunDown: 1.4, gunSide: 0 },
  anger: { ...STAND, handR: [0.19, 1.3, -0.24], handL: [-0.03, 1.28, -0.46], lean: 0.26, nod: -0.1, hunch: 0.7, sink: 0.04, gunDown: 0.05, gunSide: 0 },
  calm: { ...STAND, loose: 1, handR: [0.27, 0.86, -0.05], handL: [-0.29, 0.86, 0.02], lean: -0.05, nod: 0.02, hunch: -0.3, gunDown: 1.45, gunSide: 0 },
  grief: { ...STAND, loose: 1, handR: [0.22, 0.76, -0.16], handL: [-0.1, 1.5, -0.14], lean: 0.34, nod: 0.62, hunch: 0.2, sink: 0.05, gunDown: 1.45, gunSide: 0 },
  longing: { ...STAND, loose: 1, handR: [0.26, 0.88, -0.06], handL: [-0.12, 1.24, -0.4], lean: 0.05, nod: -0.14, hunch: -0.2, gunDown: 1.45, gunSide: 0 },
  greet: { ...STAND, handR: [0.24, 0.84, -0.1], handL: [-0.34, 1.78, -0.16], lean: -0.04, nod: -0.06, hunch: -0.2, gunDown: 1.45, gunSide: 0 },
  /** Whose are these? */
  hands: { ...STAND, handR: [0.13, 1.28, -0.34], handL: [-0.13, 1.3, -0.34], lean: 0.12, nod: 0.5, hunch: 0.2, sink: 0.03, gunDown: 1.45, gunSide: 0.5 },
  /** On the phone with the police, and a radio at the shoulder. */
  call: { ...STAND, handR: [0.13, 1.6, -0.1], handL: [-0.16, 1.18, -0.24], lean: 0.1, nod: 0.12, hunch: 0.5, gunDown: 1.2, gunSide: 0.4 },
  radio: { ...STAND, handR: [0.2, 1.05, -0.24], handL: [-0.13, 1.45, -0.15], lean: 0.05, nod: 0.18, hunch: 0.2, gunDown: 0.9, gunSide: 0.5 },
  /** Both hands on a gun that hangs in a door, and both on the rim of a hatch. */
  door: { ...STAND, handR: [0.07, 1.16, -0.44], handL: [-0.07, 1.16, -0.44], lean: 0.16, nod: 0.02, hunch: 0.3, sink: 0.05, gunDown: 0, gunSide: 0 },
  hatch: { ...STAND, handR: [0.3, 1.0, -0.26], handL: [-0.3, 1.0, -0.26], lean: 0.08, nod: 0.02, hunch: 0.15, gunDown: 0, gunSide: 0 },
  daze: { ...STAND, handR: [0.13, 1.66, -0.1], handL: [-0.13, 1.68, -0.1], lean: 0.12, nod: 0.25, hunch: 0.6, sink: 0.08, gunDown: 1.2, gunSide: 0.6 },
  crack: { ...STAND, handR: [0.3, 1.0, -0.22], handL: [-0.3, 1.06, -0.18], lean: 0.42, nod: 0.5, hunch: 0, sink: 0.36, gunDown: 1.3, gunSide: 0.6 },
} as const satisfies Record<string, Stance>;
/** The wrist of a scanned person is behind the grip, and the grip is in the palm. */
const PALM = new Vector3(-0.028, 0.035, -0.085);
const NO_PALM = new Vector3();
/** What people without a gun do with their hands while nothing happens. */
const IDLE: readonly Stance[] = [
  { ...STAND, handR: [0.26, 0.84, -0.03], handL: [-0.26, 0.84, -0.05], loose: 1 },
  { ...STAND, handR: [0.215, 0.9, -0.03], handL: [-0.215, 0.9, -0.03], hunch: 0.35, nod: 0.06, back: 1 },
  { ...STAND, handR: [-0.11, 1.2, -0.27], handL: [0.09, 1.13, -0.23], back: -0.7, lean: -0.03, hunch: 0.15 },
];
/** And this is most of what they do. */
const PHONE: Stance = { ...STAND, handR: [0.085, 1.2, -0.27], handL: [-0.26, 0.84, -0.05], lean: 0.05, nod: 0.42, hunch: 0.3, loose: 0.6 };
const STROLL = IDLE[0];
/** In a train: hands in the lap, the same asleep, and one hand at a strap. */
const LAP: Stance = { ...STAND, handR: [0.07, 1.06, -0.27], handL: [-0.08, 1.07, -0.3], lean: -0.04, nod: 0.08, hunch: 0.1, loose: 1 };
const DOZE: Stance = { ...LAP, lean: 0.06, nod: 0.62, hunch: 0.25 };
const READS: Stance = { ...PHONE, lean: 0.02, handL: LAP.handL };
const STRAP: Stance = { ...STAND, handR: [0.16, 1.74, -0.3], handL: [-0.26, 0.84, -0.05], lean: 0.03, nod: 0.05, hunch: 0.15, loose: 1 };
/** At a window with a squeegee: across, a little lower, and back. */
const WASH: Stance = { ...STAND, handR: [0, 0, 0], handL: [-0.2, 1.08, -0.34], lean: 0.1, nod: -0.12, hunch: 0.1, loose: 0.5 };
function washes(id: number, seconds: number): Stance {
  const t = seconds * 0.9 + id * 1.7, row = (t / Math.PI) % 5;
  WASH.handR = [0.12 + 0.3 * Math.sin(t), 1.86 - row * 0.17, -0.44 + 0.05 * Math.cos(t * 2)];
  return WASH;
}
/** How high the hips are on a seat, in meters. */
const SEAT = 0.555;
/** While the evening tune plays: arms down, or a hand on the heart. */
const HEARS: readonly Stance[] = [
  { ...STAND, handR: [0.25, 0.84, -0.04], handL: [-0.25, 0.84, -0.04], lean: -0.03, nod: -0.05, hunch: -0.2, gunDown: 1.45, gunSide: 0 },
  { ...STAND, handR: [-0.05, 1.31, -0.2], handL: [-0.26, 0.84, -0.05], lean: -0.02, nod: -0.05, hunch: -0.15, gunDown: 1.45, gunSide: 0 },
];
const chance = (n: number): number => { const k = Math.sin(n * 127.1 + 11.7) * 43758.5453; return k - Math.floor(k); };

/** Whatever stands or flies for somebody in the rules. */
export interface Shown {
  readonly group: Group;
  readonly shade: Group;
  readonly head: Vector3;
  readonly muzzle: Vector3;
  update(p: Person, tick: number, part: number, frame: number, seconds: number, eye?: Vector3): void;
  /** A bullet ended in them. */
  mark?(place: Vector3, way: Vector3, zone: Zone, mark: Mark): void;
  /** Somebody took their gun. */
  disarm?(): void;
  /** What they stand in. */
  mans?: 'gunship' | 'tank' | 'patrol';
  /** A dart stays where it went in. */
  stick?(place: Vector3, way: Vector3): void;
}

/** One body: bones that answer to a Person of the rules. */
class Body implements Shown {
  readonly group = new Group();
  readonly shade = new Group();
  readonly material: ShaderMaterial;
  private readonly bones: Bone[];
  private readonly gun: Mesh | null = null;
  private readonly gunShade: Mesh | null = null;
  private readonly helmet: Mesh[] = [];
  /** Where the body was at the last two ticks, to draw between. */
  private from = { x: 0, y: 0, z: 0, yaw: 0, look: 0, steps: 0 };
  /** Where each foot last landed, left and right, and how far it was off its place in the step when it left the ground. */
  private feet = [-1, 1].map((side) => ({ side: side as -1 | 1, step: NaN, x: 0, z: 0, offX: 0, offZ: 0, at: new Vector3(), tip: 0, toe: 0, gait: { along: 0, up: 0, tip: 0, sole: 0, swung: -1 } as Foot }));
  private to = { x: 0, y: 0, z: 0, yaw: 0, look: 0, steps: 0 };
  private tick = -1;
  private readonly now: Record<string, number> = {};
  private readonly handR = v(STAND.handR);
  private readonly handL = v(STAND.handL);
  /** Springs that whip the head and chest: forward and sideways. */
  private readonly whip = { hx: 0, hz: 0, vhx: 0, vhz: 0, cx: 0, cz: 0, vcx: 0, vcz: 0 };
  private knocked = -999;
  private kick = 0;
  private shots = 0;
  private readonly drape = new Drape();
  private readonly tails = [0, 0];
  private struck = 0;
  /** Seconds the body still hangs in the moment of a hit. */
  private still = 0;
  /** Where the head is in the world this frame. */
  readonly head = new Vector3();
  /** The end of the gun. */
  readonly muzzle = new Vector3();

  /** At night, a scanned person moves with these bones instead of the clay. */
  readonly real: Real | null = null;
  private readonly joints: Joints = JOINTS as unknown as Joints;

  constructor(p: Person) {
    const figure = FIGURES[p.kind.id];
    const scan = shared.muted.value > 0 ? realOf(p.kind.id, p.id) : null;
    if (scan) {
      this.real = new Real(scan, figure.gun, figure.gear?.hood ?? false);
      this.joints = scan.model.joints;
    }
    let shape = shapes.get(p.kind.id);
    // Whoever was scanned needs no clay, and it takes half a second each.
    if (!shape && !scan) shapes.set(p.kind.id, shape = sculptParts(figure.lumps, 0.0125, armOf));
    const at = this.joints;
    const bone = (parent: Bone | null, place: Vector3, origin?: Vector3): Bone => {
      const b = new Bone();
      b.position.copy(place).sub(origin ?? tmp[0].set(0, 0, 0));
      parent?.add(b);
      return b;
    };
    const hips = bone(null, v(at.hips));
    const spine = bone(hips, v(at.spine), v(at.hips));
    const chest = bone(spine, v(at.chest), v(at.spine));
    const head = bone(chest, v(at.head), v(at.chest));
    this.bones = [hips, spine, chest, head];
    for (const s of [-1, 1]) {
      const upper = bone(chest, v(at.shoulder, s), v(at.chest));
      this.bones.push(upper, bone(upper, v(at.elbow, s), v(at.shoulder, s)));
    }
    for (const s of [-1, 1]) {
      const thigh = bone(hips, v(at.hip, s), v(at.hips));
      const shin = bone(thigh, v(at.knee, s), v(at.hip, s));
      this.bones.push(thigh, shin, bone(shin, v(at.ankle, s), v(at.knee, s)));
    }
    for (const x of [0, -0.1, 0.1]) this.bones.push(bone(hips, new Vector3(x, 0.94, 0.02), v(at.hips)));
    hips.updateMatrixWorld(true);
    const skeleton = new Bones(this.bones);
    const clothes = [figure.paints, ...figure.others ?? []];
    this.material = bodyMaterial(this.real && figure.gear ? figure.gear.paints : clothes[p.id % clothes.length]);
    if (this.real) {
      this.group.add(this.real.group);
      this.shade.add(this.real.shade);
    }
    this.group.scale.setScalar(figure.size);
    this.shade.scale.setScalar(figure.size);
    if (!this.real) for (const [material, group] of [[this.material, this.group], [flat, this.shade]] as const) {
      const mesh = new SkinnedMesh(shape, material);
      // Bones live in the figure's own space, and the group puts the whole figure into the world.
      mesh.bindMode = 'detached';
      mesh.bind(skeleton, new Matrix4());
      mesh.frustumCulled = false;
      group.add(mesh);
    }
    const hat = this.real ? figure.gear?.lumps : figure.helmet;
    if (hat) {
      const key = `${p.kind.id} ${this.real ? 'gear' : 'helmet'}`;
      let own = shapes.get(key);
      if (!own) shapes.set(key, own = scan ? sculpt(hat, 0.0055).translate(scan.model.eyes.x, scan.model.eyes.y, scan.model.eyes.z) : sculpt(hat, 0.0125));
      for (const [material, group] of [[this.material, this.group], [flat, this.shade]] as const) {
        const mesh = new SkinnedMesh(own, material);
        mesh.bindMode = 'detached';
        mesh.bind(skeleton, new Matrix4());
        mesh.frustumCulled = false;
        group.add(mesh);
        if (!this.real) this.helmet.push(mesh);
      }
    }
    if (figure.gun) {
      gunShape ??= sculpt(GUN.lumps, 0.0075);
      const real = scan && thing('gun')[0];
      this.gun = real ? new Mesh(real.shape, real.material) : new Mesh(gunShape, gunPaint());
      this.gunShade = new Mesh(gunShape, flat);
      this.gun.frustumCulled = this.gunShade.frustumCulled = false;
      this.group.add(this.gun);
      this.shade.add(this.gunShade);
    }
    if (this.real && !figure.gun) {
      this.phone = phone();
      this.group.add(this.phone);
    }
    this.reach(p);
    this.from = this.to;
  }
  mans?: 'gunship' | 'tank' | 'patrol';
  private phone: Group | null = null;
  private shot = false;
  /** Shows what was done to it. */
  marked = false;

  mark(place: Vector3, way: Vector3, zone: Zone, mark: Mark): void {
    this.shot = this.marked = true;
    this.real?.mark(place, way, zone, mark);
  }

  stick(place: Vector3, way: Vector3): void {
    this.real?.stick(place, way);
  }

  disarm(bare = true): void {
    if (this.gun && this.gunShade) this.gun.visible = this.gunShade.visible = !bare;
  }
  private bare = false;

  private reach(p: Person): void {
    this.from = this.to;
    this.to = { x: p.x, y: p.y, z: p.z, yaw: p.yaw, look: p.look, steps: p.steps };
  }

  private seconds = 0;
  private stance(p: Person): Stance {
    if (this.yours) return Math.hypot(p.vx, p.vz) > 0.5 ? STROLL : IDLE[0];
    if (p.says?.text === 'hands' && this.tick - p.says.tick < 100) return STANCES.hands;
    if (p.daze > 0) return p.dazed > 40 && p.daze > 12 ? STANCES.crack : STANCES.daze;
    const rules = ruling(p.mind);
    if (p.rides && rules !== 'grief') {
      const { how } = p.rides;
      if (how === 'doze') return DOZE;
      if (how === 'strap') return STRAP;
      if (how === 'wash') return washes(p.id, this.seconds);
      if (how === 'sit') return chance(p.id * 5 + p.since) < 0.45 ? READS : LAP;
    }
    if (p.aboard && rules !== 'fear' && rules !== 'grief') return this.mans === 'tank' ? STANCES.hatch : STANCES.door;
    if (p.report > 0) return this.gun ? STANCES.radio : STANCES.call;
    if (p.gun.phase === 'aim' || p.gun.phase === 'fire') return STANCES.aim;
    if (p.mind.wants.do === 'meet') return Math.hypot(p.vx, p.vz) > 0.5 ? STANCES.longing : STANCES.greet;
    if (rules === 'fear') return p.low > 0.5 ? STANCES.cower : STANCES.fear;
    if (rules === 'grief') return STANCES.grief;
    if (rules === 'longing') return STANCES.longing;
    if (rules === 'calm') return STANCES.calm;
    if (rules === 'anger') return STANCES.anger;
    if (p.mind.wants.do === 'fight' || p.mind.wants.do === 'search' || p.mind.wants.do === 'look') return STANCES.ready;
    // Only the evening tune makes somebody look up who wants nothing.
    if (p.pitch > 0.06 && p.mind.wants.do === 'post') return HEARS[!p.kind.gun && chance(p.id * 3) < 0.4 ? 1 : 0];
    const walks = Math.hypot(p.vx, p.vz) > 0.5;
    if (p.kind.gun || p.kind.flies) return walks ? STANCES.walk : STANCES.stand;
    // Every now and then they think of something else to do with their hands.
    const turn = Math.floor(this.seconds / 19 + p.id * 0.37);
    const k = chance(turn * 7 + p.id * 31);
    if (k < (walks ? 0.3 : 0.45) && !p.kind.ears) return PHONE;
    return walks ? (k > 0.75 ? IDLE[1] : STROLL) : IDLE[Math.floor(chance(turn * 3 + p.id * 17) * IDLE.length)];
  }

  /** This is you. Your feet and back move like anybody's, and `you` has the rest. */
  private yours = false;

  update(p: Person, tick: number, part: number, frame: number, seconds: number, eye?: Vector3): void {
    const J = this.joints;
    this.seconds = seconds;
    for (const m of this.helmet) m.visible = p.shut;
    // A hit holds the body for a moment before it answers.
    const dt = this.still > 0 ? 0 : frame;
    this.still -= frame;
    if (this.yours) {
      this.reach(p);
      this.from = this.to;
    } else if (this.tick !== tick) {
      this.reach(p);
      if (tick - this.tick > 4 || Math.hypot(this.to.x - this.from.x, this.to.z - this.from.z) > 1) this.from = this.to;
      this.tick = tick;
    }
    const { from, to, whip } = this;
    const mix = (a: number, b: number): number => a + (b - a) * part;
    const turn = to.yaw - from.yaw - Math.PI * 2 * Math.round((to.yaw - from.yaw) / (Math.PI * 2));
    const yaw = from.yaw + turn * part;
    this.group.position.set(mix(from.x, to.x), mix(from.y, to.y), mix(from.z, to.z));
    this.group.rotation.set(0, yaw, 0);
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    /** A direction in the world, as right and back in the figure's own space. */
    const own = (x: number, z: number): [number, number] => [x * c - z * s, x * s + z * c];

    if ((p.disarmed || p.aboard > 0) !== this.bare) this.disarm(this.bare = !this.bare);
    if (p.knock.tick !== this.knocked && p.knock.tick > 0) {
      this.knocked = p.knock.tick;
      const [x, z] = own(p.knock.x, p.knock.z);
      const how = p.knock.how > 40 ? 1.7 : 1;
      whip.vhx += z * 21 * how;
      whip.vhz -= x * 21 * how;
      whip.vcx += z * 7 * how;
      whip.vcz -= x * 7 * how;
      // A mind that was hit lights up in its color. A body that was hit doesn't.
      this.struck = this.shot || p.borne || p.flew > 0 ? 0 : how;
      this.shot = false;
      this.still = how > 1 ? 0.085 : 0.035;
    }
    for (let left = dt; left > 0; left -= 1 / 120) {
      const h = Math.min(left, 1 / 120);
      whip.vhx += (-whip.hx * 210 - whip.vhx * 13) * h;
      whip.vhz += (-whip.hz * 210 - whip.vhz * 13) * h;
      whip.vcx += (-whip.cx * 120 - whip.vcx * 12) * h;
      whip.vcz += (-whip.cz * 120 - whip.vcz * 12) * h;
      whip.hx += whip.vhx * h;
      whip.hz += whip.vhz * h;
      whip.cx += whip.vcx * h;
      whip.cz += whip.vcz * h;
    }
    this.struck = ease(this.struck, 0, 9, dt);

    const stance = this.stance(p);
    const n = this.now;
    const go = (name: string, want: number, rate = 10): number => (n[name] = n[name] === undefined ? want : ease(n[name], want, rate, dt));
    const quick = p.gun.phase === 'aim' ? 16 : p.daze > 0 ? 26 : 9;
    const [vx, vz] = own(p.vx, p.vz);
    const speed = go('speed', p.down ? 0 : Math.hypot(vx, vz), 9);
    const wayX = go('wayX', speed > 0.2 ? vx / Math.max(speed, 0.3) : 0, 8);
    const wayZ = go('wayZ', speed > 0.2 ? vz / Math.max(speed, 0.3) : -0, 8);
    const pace = Math.min(1, speed / 1.2);
    // A shot throws the gun up a little.
    const fired = p.gun.phase === 'fire' ? p.gun.left : 3;
    if (p.gun.phase === 'fire' && fired !== this.shots) this.kick = 1;
    this.shots = fired;
    this.kick = ease(this.kick, 0, 14, dt);

    // --- Hips and spine ---
    const seated = go('seated', p.rides?.how === 'sit' || p.rides?.how === 'doze' ? 1 : 0, 9);
    const low = go('low', seated > 0.5 ? 0 : p.low, 12);
    const steps = mix(from.steps, to.steps);
    // The right leg is ahead where its sine is 1.
    const phase = steps * Math.PI + Math.PI / 2;
    const run = runs(speed);
    const sink = go('sink', stance.sink, quick);
    const breath = Math.sin(seconds * (p.mind.feels.what === 'fear' ? 5.5 : 1.8) + p.id) * (p.down ? 0 : 1);
    const [hips, spine, chest, head] = this.bones;
    const lean = go('lean', stance.lean + speed * 0.035 + low * 0.35, quick);
    const swing = Math.sin(phase) * pace;
    // Nobody stands on both legs for long: the hip goes out over one, and the other knee gives.
    const leg = go('leg', Math.sin(seconds / (5.5 + chance(p.id) * 5) + p.id * 2.1) > 0 ? 1 : -1, 2.2);
    const rest = go('rest', p.down || p.daze > 0 || stance === STANCES.aim || stance === STANCES.cower || low > 0.1 || pace > 0.1 || seated > 0.1 ? 0 : p.kind.gun ? 0.55 : 1, 3);
    const hip = leg * rest;
    const aside = go('aside', asideOf(p), 8);
    const going = Math.min(1, speed / 0.45) ** 2;
    const onward = Math.max(0, -wayZ) * going;
    hips.position.set(hip * 0.035, J.hips[1] - low * 0.36 - sink * 0.9 - rest * 0.012 - run * 0.035, J.hips[2] + low * 0.08 + sink * 0.15);
    hips.position.y = blend(hips.position.y, SEAT, seated);
    // --- Where the feet are, and how high that lets the hips be ---
    let reach = 0;
    const length = stepOf(speed, aside);
    for (const f of this.feet) {
      const { side, gait, at } = f;
      const count = steps / 2 + (side < 0 ? 0.5 : 0);
      const u = count - Math.floor(count);
      footAt(u, speed, length, J.ankle[1], gait);
      const wide = J.ankle[0] + 0.005 + low * 0.03 + (stance === STANCES.aim ? 0.045 : 0) + aside * going * 0.07 + Math.max(0, -hip * side) * 0.045;
      const back = (1 - going) * side * (stance === STANCES.aim ? 0.13 : 0.03) - Math.max(0, -hip * side) * 0.09 + low * side * 0.12;
      at.set(side * wide + wayX * gait.sole * going, 0, J.ankle[2] + back + wayZ * gait.sole * going);
      // A foot that carries stays on the spot where it landed, however the body turns or slows down. What that made it miss is gone when it lands again.
      at.x = blend(at.x, side * (0.1 + chance(p.id * 3 + side) * 0.07), seated);
      at.z = blend(at.z, J.ankle[2] - 0.34 - chance(p.id * 7 + side) * 0.1, seated);
      const [x, z] = [this.group.position.x + at.x * c + at.z * s, this.group.position.z - at.x * s + at.z * c];
      if (gait.swung < 0) {
        if (f.step !== Math.floor(count) || Math.hypot(f.x - x, f.z - z) > 0.6) [f.step, f.x, f.z] = [Math.floor(count), x, z];
        const off = Math.hypot(f.x - x, f.z - z);
        const most = Math.min(1, 0.2 / Math.max(off, 0.001)) * going;
        [f.offX, f.offZ] = [(f.x - x) * most, (f.z - z) * most];
      }
      const still = gait.swung < 0 ? 1 : (1 - gait.swung) ** 2;
      const [dx, dz] = own(f.offX * still, f.offZ * still);
      at.x += dx;
      at.z += dz - (gait.along - gait.sole) * onward;
      // Going sideways, the feet close and part. Legs that cross would turn a coat inside out.
      at.x = side * Math.max(0.045, side * at.x);
      const flat = J.ankle[1] + Math.sin(Math.PI * Math.max(0, gait.swung)) * 0.07;
      at.y = blend(J.ankle[1], blend(flat, gait.up, onward / Math.max(0.01, going)), going);
      f.tip = gait.tip * onward;
      f.toe = Math.max(0, Math.min(0.8, f.tip)) * Math.max(0, 1 - Math.max(0, gait.swung) * 3);
      const leg = 0.992 * (Math.hypot(J.hip[1] - J.knee[1], J.hip[2] - J.knee[2], J.hip[0] - J.knee[0]) + Math.hypot(J.knee[1] - J.ankle[1], J.knee[2] - J.ankle[2], J.knee[0] - J.ankle[0]));
      const away = Math.hypot(at.x - side * J.hip[0] - hips.position.x, at.z - J.hip[2]);
      reach += Math.exp(-HOLD * (at.y + Math.sqrt(Math.max(0.1, leg * leg - away * away)) + J.hips[1] - J.hip[1]));
    }
    // No higher than either leg reaches, without a kink where one takes over from the other. Runners are off the ground between two steps.
    const soft = -Math.log(reach + Math.exp(-HOLD * hips.position.y)) / HOLD;
    hips.position.y = blend(hips.position.y, soft, going) + run * 0.04 * Math.cos(Math.PI * 2 * (steps - carries(speed, length) - 0.5));
    hips.rotation.set(-lean * 0.35, swing * 0.14 + hip * 0.05, Math.cos(phase) * 0.03 * pace + hip * 0.055);
    spine.rotation.set(-lean * 0.35 + whip.cx * 0.5, -swing * 0.12 - hip * 0.03, whip.cz * 0.5 - hip * 0.075);
    chest.rotation.set(-lean * 0.3 + breath * 0.012 + whip.cx * 0.6 + (stance === STANCES.aim ? this.kick * 0.05 : 0), -swing * 0.16 + (stance === STANCES.aim ? -0.12 : 0), whip.cz * 0.6);
    // Eyes wander, and the head goes along a little.
    const idle = IDLE.includes(stance) ? 1 : 0;
    const glance = go('glance', idle * (chance(Math.floor(seconds / 2.7 + p.id * 0.61) + p.id * 13) - 0.5) * 0.7, 5);
    const look = mix(from.look, to.look) + glance;
    // A car rocks whoever is in it, and a sleeper's head most.
    if (p.rides && p.rides.train >= 0) {
      const rock = Math.sin(seconds * 2.3 + p.rides.u * 0.4) * 0.012 + Math.sin(seconds * 5.9 + p.rides.u * 0.4) * 0.006;
      spine.rotation.z += rock;
      whip.hz += rock * (stance === DOZE ? 0.22 : 0.05);
    }
    head.rotation.set(lean * 0.75 - go('nod', stance.nod, quick) + p.pitch * 0.8 + whip.hx, look + (stance === STANCES.aim ? 0.12 : 0), whip.hz);
    head.position.set(0, J.head[1] - J.chest[1] - go('hunch', stance.hunch, quick) * 0.028, J.head[2] - J.chest[2]);

    hips.updateMatrixWorld(true);

    // --- Legs ---
    for (const side of [-1, 1] as const) {
      const [thigh, shin, foot] = side < 0 ? [B.thighL, B.shinL, B.footL] : [B.thighR, B.shinR, B.footR];
      const f = this.feet[side < 0 ? 0 : 1];
      this.limb(thigh, shin, f.at, tmp[3].set(side * 0.12 + wayX * 0.1, 0.1, -1));
      this.bones[foot].quaternion.copy(this.bones[shin].getWorldQuaternion(q1).invert());
      this.bones[foot].rotateX(-f.tip);
    }

    // --- Arms and gun ---
    const rate = stance === STANCES.aim || p.daze > 0 ? 20 : 9;
    for (const [hand, want] of [[this.handR, stance.handR], [this.handL, stance.handL]] as const) hand.lerp(tmp[0].set(...want), 1 - Math.exp(-rate * dt));
    chest.updateMatrixWorld(true);
    // Hands follow the chest, as far as it has moved from where it rests.
    const carry = (hand: Vector3, side: 1 | -1, out: Vector3): Vector3 => {
      out.copy(hand);
      // Hands are told for the clay figure's shoulders.
      out.y += J.shoulder[1] - JOINTS.shoulder[1] - J.chest[1];
      out.z += J.shoulder[2] - JOINTS.shoulder[2] - J.chest[2];
      const loose = stance.loose ?? 0.25;
      out.z += side * Math.sin(phase) * (0.16 + run * 0.1) * pace * loose;
      out.y += breath * 0.004;
      if (stance === STANCES.greet && side < 0) out.x += Math.sin(seconds * 9) * 0.09;
      if (stance === STANCES.aim) out.y += p.pitch * -hand.z * 0.8;
      if (stance === STANCES.fear || stance === STANCES.cower) out.x += Math.sin(seconds * 31 + side) * 0.006;
      return chest.localToWorld(out);
    };
    const elbow = 0.35 + go('back', stance.back ?? 0, 9) * 1.6;
    const right = carry(this.handR, 1, tmp[4]);
    const left = carry(this.handL, -1, tmp[5]);
    this.limb(B.armR, B.foreR, right, tmp[3].set(0.75, -0.75, elbow));
    this.limb(B.armL, B.foreL, left, tmp[3].set(-0.75, -0.75, elbow));
    if (this.gun && this.gunShade) {
      const down = go('gunDown', stance.gunDown, quick) - p.pitch * (stance === STANCES.aim ? 1 : 0) - this.kick * 0.12;
      const side = go('gunSide', stance.gunSide, quick);
      this.gun.position.copy(right).addScaledVector(UP, -0.0);
      this.gun.position.z += this.kick * 0.03;
      this.gun.rotation.set(-down, side, 0, 'YXZ');
      if (this.real) this.gun.position.add(tmp[0].copy(PALM).applyQuaternion(this.gun.quaternion));
    }

    if (this.yours) return;

    // --- Coat tails, dragged by how fast the hips move ---
    this.tails[0] = ease(this.tails[0], Math.max(-0.1, Math.min(0.9, -vz * 0.13)) + whip.cx * 0.8, 6, dt);
    this.tails[1] = ease(this.tails[1], Math.max(-0.5, Math.min(0.5, vx * 0.1)), 6, dt);
    const flap = Math.sin(phase * 2) * 0.06 * pace - seated * 1.35;
    this.bones[B.tail].rotation.set(this.tails[0] + flap + low * 0.7 - lean * 0.2, 0, this.tails[1]);
    this.bones[B.tailL].rotation.set(this.tails[0] * 0.6 + low * 0.3 - seated * 1.35 + swing * 0.12, 0, this.tails[1] - 0.04 * pace);
    this.bones[B.tailR].rotation.set(this.tails[0] * 0.6 + low * 0.3 - seated * 1.35 - swing * 0.12, 0, this.tails[1] + 0.04 * pace);
    if (this.gun) this.drape.hold(this.gun, this.bones[B.foreR], hips);
    const limp = this.drape.lay(p, this.bones, this.group, tick, part, frame);
    hips.updateMatrixWorld(true);
    if (this.gun && this.gunShade) {
      this.drape.gun(p.limp?.doll ?? null, this.gun, this.bones[B.foreR], this.group, part, this.real ? PALM : NO_PALM);
      this.gunShade.position.copy(this.gun.position);
      this.gunShade.quaternion.copy(this.gun.quaternion);
    }
    const reading = go('reading', (stance === PHONE || stance === READS || stance === STANCES.call) && !limp ? 1 : 0, 7);
    const crossed = go('crossed', stance === IDLE[2] && !limp ? 1 : 0, limp ? 60 : 6);
    const along = new Vector3(-0.25, 0.75, -0.62).normalize();
    if (this.phone) {
      this.phone.visible = reading > 0.6;
      this.real?.screen.value.set(0, 0, 0, reading > 0.6 ? 1 : 0);
      const face = new Vector3(0.05, 0.62, 0.78).addScaledVector(along, -new Vector3(0.05, 0.62, 0.78).dot(along)).normalize();
      this.phone.position.copy(right).addScaledVector(along, 0.105).addScaledVector(face, 0.03);
      if (this.real) {
        const { value } = this.real.screen;
        const { x, y, z } = this.group.localToWorld(this.phone.position.clone());
        value.set(x, y, z, value.w);
      }
      this.phone.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(new Vector3().crossVectors(along, face), along, face));
    }
    if (this.real) {
      const ahead = this.gun ? new Vector3(0, 0, -1).applyQuaternion(this.gun.quaternion) : null;
      const above = this.gun ? new Vector3(0, 1, 0).applyQuaternion(this.gun.quaternion) : null;
      const both = !limp && (stance === STANCES.aim || stance === STANCES.ready || stance === STANCES.anger || stance === STANCES.stand || stance === STANCES.walk);
      const across = this.gun ? new Vector3(1, 0, 0).applyQuaternion(this.gun.quaternion) : null;
      this.real.follow(this.bones, p.limp?.doll.loose ? [] : ahead && above && across ? [
        { side: 'r', fingers: ahead, thumb: above },
        ...(both ? [{ side: 'l' as const, fingers: ahead.clone().addScaledVector(across, 0.7), thumb: above.clone().multiplyScalar(0.5).addScaledVector(across, -0.6) }] : []),
      ] : [
        ...(reading > 0.02 ? [{ side: 'r' as const, fingers: along, thumb: new Vector3(0.9, 0.1, -0.45), much: reading }] : []),
        // One hand lies on the other arm, and the other one is tucked in.
        ...(crossed > 0.02 && reading < 0.5 ? [{ side: 'r' as const, fingers: new Vector3(-0.62, 0.2, 0.75), thumb: new Vector3(0.1, 1, 0), much: crossed }, { side: 'l' as const, fingers: new Vector3(0.6, 0.05, 0.8), thumb: new Vector3(-0.1, 1, 0), much: crossed }] : []),
      ], eye ? Math.hypot(eye.x - this.group.position.x, eye.y - this.group.position.y - 1.2, eye.z - this.group.position.z) : 0, p.shut, limp ? undefined : [this.feet[0].toe, this.feet[1].toe]);
    }

    this.group.updateMatrixWorld(true);
    this.shade.position.copy(this.group.position);
    this.shade.quaternion.copy(this.group.quaternion);
    this.head.set(0, 0.13, -0.01);
    head.localToWorld(this.head);
    this.group.localToWorld(this.head);
    if (this.gun) this.gun.localToWorld(this.real ? this.muzzle.set(0, 0.05, -0.29) : this.muzzle.set(0, 0.05, -0.42));
    else this.muzzle.copy(this.head);

    // The visor shows what rules the mind behind it.
    const rules = ruling(p.mind);
    const tint = this.material.uniforms.struck.value as Color;
    tint.setHex(FEELING[p.mind.feels.what].color).multiplyScalar(this.struck * 1.1);
    if (this.real) {
      this.real.struck.value.copy(tint);
      const want = tmp[0].set(1, 0.42, 0.1);
      if (rules && !p.down) want.setFromColor(new Color(FEELING[rules].color));
      const { value } = this.real.visor;
      const k = 1 - Math.exp(-6 * dt);
      value.set(value.x + (want.x - value.x) * k, value.y + (want.y - value.y) * k, value.z + (want.z - value.z) * k, value.w + ((p.down ? 0 : rules ? 1.8 : 0.8) - value.w) * k);
    }
    if (this.real?.tails) {
      // You, left standing. Your own light stays yours, and the coat hangs.
      this.real.visor.value.set(1, 1, 1, 0);
      this.real.blow(this.bones, this.group.quaternion, tmp[0].set(0, 0, 0), 0.02, dt);
    }
    this.visor(p.down ? null : rules, dt);
  }

  private readonly rest = Array.from({ length: 2 }, () => new Quaternion());
  private readonly walk: { bones: Quaternion[]; hips: Vector3; place: Vector3; turn: Quaternion } = { bones: [], hips: new Vector3(), place: new Vector3(), turn: new Quaternion() };

  /** You, seen from outside: on your feet, in the air, or between the two, and your arms where your hands are wanted. */
  you(self: Self, hands: Hands, tick: number, seconds: number, eye: Vector3): void {
    const { walk, group, bones } = this;
    const { flier: as, air } = self;
    if (air < 1) {
      this.yours = true;
      // Already smooth between two ticks, so it is where it is.
      this.update(self.dummy, tick, 1, self.passed, seconds, eye);
      this.yours = false;
      group.position.copy(self.feet);
      group.quaternion.setFromAxisAngle(UP, self.yaw);
      group.quaternion.premultiply(q1.setFromAxisAngle(tmp[0].set(-Math.sin(self.yaw), 0, -Math.cos(self.yaw)), self.lean));
      bones.forEach((b, i) => (walk.bones[i] ??= new Quaternion()).copy(b.quaternion));
      walk.hips.copy(bones[B.hips].position);
      walk.place.copy(group.position);
      walk.turn.copy(group.quaternion);
    }
    if (air > 0) {
      group.position.copy(as.place);
      group.quaternion.copy(as.turn);
      as.bend(bones, this.joints);
      if (air < 1) {
        bones.forEach((b, i) => b.quaternion.slerpQuaternions(walk.bones[i], q1.copy(b.quaternion), air));
        bones[B.hips].position.lerpVectors(walk.hips, tmp[0].copy(bones[B.hips].position), air);
        group.position.lerpVectors(walk.place, tmp[0].copy(group.position), air);
        group.quaternion.slerpQuaternions(walk.turn, q1.copy(group.quaternion), air);
      }
    }
    this.shade.position.copy(group.position);
    this.shade.quaternion.copy(group.quaternion);
    if (this.phone) this.phone.visible = false;
    group.updateMatrixWorld(true);
    bones[B.hips].updateMatrixWorld(true);

    // --- Arms, to where your hands are ---
    const held: { side: 'l' | 'r'; fingers: Vector3; thumb: Vector3; much: number }[] = [];
    const inside = q3.copy(group.quaternion).invert().clone();
    // Hands hang before your eyes, and a body that bends or runs carries its eyes elsewhere than the rules do.
    const off = tmp[5].set(0, 0, 0);
    if (!self.climbs) {
      bones[B.head].localToWorld(off.set(0, 0.1, -0.06));
      group.localToWorld(off).sub(self.eyes.position);
    }
    for (const [name, side, upper, lower] of [['left', -1, B.armL, B.foreL], ['right', 1, B.armR, B.foreR]] as const) {
      const { at, turn, much, curls } = self.reach[name];
      const { slip } = hands[name];
      if (this.real) this.real.curl(side < 0 ? 'l' : 'r', curls);
      slip.set(0, 0, 0);
      if (much < 0.01) continue;
      const goal = group.worldToLocal(tmp[4].copy(at).add(off));
      const [a, b] = this.rest;
      a.copy(bones[upper].quaternion);
      b.copy(bones[lower].quaternion);
      this.limb(upper, lower, goal, tmp[3].set(side * 0.8, -0.9, 0.3));
      bones[upper].quaternion.slerpQuaternions(a, q1.copy(bones[upper].quaternion), much);
      bones[lower].quaternion.slerpQuaternions(b, q1.copy(bones[lower].quaternion), much);
      bones[upper].updateMatrixWorld(true);
      // How far the wrist is from where the hand in first person has it, for whatever lies in that hand.
      bones[lower].localToWorld(slip.copy(v(this.joints.wrist, side)).sub(v(this.joints.elbow, side)));
      group.localToWorld(slip).sub(at);
      held.push({ side: side < 0 ? 'l' : 'r', fingers: new Vector3(0, 0, -1).applyQuaternion(turn).applyQuaternion(inside), thumb: new Vector3(-side, 0, 0).applyQuaternion(turn).applyQuaternion(inside), much });
    }
    if (this.real) {
      // The lines on the coat and the hands keep the color they have in your own eyes.
      this.real.visor.value.set(1, 1, 1, 0);
      if (as.began) this.real.tails?.rest();
      this.real.blow(this.bones, group.quaternion, as.way, as.floor - group.position.y, as.passed);
      const toe = (i: 0 | 1): number => this.feet[i].toe * (1 - air);
      this.real.follow(this.bones, held, eye.distanceTo(group.position), false, air < 1 ? [toe(0), toe(1)] : [0, 0]);
    }
    this.group.updateMatrixWorld(true);
    this.bones[B.head].localToWorld(this.head.set(0, 0.13, -0.01));
    this.group.localToWorld(this.head);
    for (const [i, side] of (['l', 'r'] as const).entries()) {
      if (this.real) this.real.palm(side, self.palms[i]);
      else this.bones[i ? B.foreR : B.foreL].localToWorld(self.palms[i].set(0, -0.3, -0.03));
    }
  }

  private glow = 0;
  private visor(rules: Feeling | null, dt: number): void {
    this.glow = ease(this.glow, rules ? 1 : 0, 5, dt);
    const paint = (this.material.uniforms.paints.value as Color[])[4];
    const kind = (this.material.uniforms.kinds.value as { z: number }[])[4];
    if (rules) paint.setHex(FEELING[rules].color);
    kind.z = this.glow * 2.4;
  }

  /** Two bones and a joint: puts the end of a limb where it should be, with the joint toward `pole`. */
  private limb(upper: number, lower: number, target: Vector3, pole: Vector3): void {
    const [a, b] = [this.bones[upper], this.bones[lower]];
    const root = a.getWorldPosition(new Vector3());
    const u = b.position.length();
    const end = lower === B.foreL || lower === B.foreR ? v(this.joints.wrist, lower === B.foreR ? 1 : -1).sub(v(this.joints.elbow, lower === B.foreR ? 1 : -1)) : this.bones[lower + 1].position.clone();
    const l = end.length();
    const to = target.clone().sub(root);
    const d = Math.min(u + l - 0.002, Math.max(Math.abs(u - l) + 0.01, to.length()));
    to.normalize();
    const side = pole.clone().addScaledVector(to, -pole.dot(to)).normalize();
    const cos = Math.max(-1, Math.min(1, (u * u + d * d - l * l) / (2 * u * d)));
    const dir = to.clone().multiplyScalar(cos).addScaledVector(side, Math.sqrt(1 - cos * cos));
    const joint = root.clone().addScaledVector(dir, u);
    q1.setFromUnitVectors(b.position.clone().normalize(), dir);
    a.parent!.getWorldQuaternion(q2).invert();
    a.quaternion.copy(q2.multiply(q1));
    a.updateMatrixWorld(true);
    const low = root.clone().addScaledVector(to, d).sub(joint).normalize();
    q3.setFromUnitVectors(end.normalize(), low);
    b.quaternion.copy(q1.invert().multiply(q3));
    b.updateMatrixWorld(true);
  }
}

/** For the shade around a body: a little under its hips, which is where it lies. */
const middle = ({ p }: Doll): { x: number; y: number; z: number } => ({ x: p[0], y: p[1] - 0.12, z: p[2] });

/** A sheet of glass with somebody's whole life on it, and the only light on their face. */
function phone(): Group {
  const g = new Group();
  const back = new Mesh(new BoxGeometry(0.072, 0.15, 0.008), new MeshBasicMaterial({ color: new Color(0.006, 0.006, 0.008) }));
  const glass = new Mesh(new PlaneGeometry(0.066, 0.142), new MeshBasicMaterial({ color: new Color(0.5, 0.75, 1).multiplyScalar(0.9), toneMapped: false }));
  glass.position.z = 0.0045;
  g.add(back, glass);
  return g;
}

let gunMaterial: ShaderMaterial | null = null;
function gunPaint(): ShaderMaterial {
  return (gunMaterial ??= bodyMaterial(GUN.paints));
}

/** Everybody, drawn from the rules' people. */
export class Crowd {
  readonly group = new Group();
  readonly shade = new Group();
  readonly bodies = new Map<number, Shown>();
  private readonly since = new Map<number, number>();
  private readonly at = new Vector3();
  private readonly ball = new Sphere();
  private world: World | null = null;
  /** Whose body is whose: a number can go to somebody new. */
  private readonly whose = new Map<number, Person>();
  private seconds = 0;
  private empty: { p: Person; body: Body } | null = null;

  /** Everybody gets a new body on the next frame, for a look with other people in it. */
  forget(): void {
    this.world = null;
    this.empty = null;
  }

  update(w: World, part: number, seconds: number, eye?: Vector3, self?: Self, hands?: Hands, seen?: Frustum): void {
    if (w !== this.world) {
      this.world = w;
      this.group.clear();
      this.shade.clear();
      this.bodies.clear();
      this.since.clear();
    }
    // Whoever is new, at the start or later. Somebody else on the same way through the city needs no scars.
    for (const p of w.people) if (!this.bodies.has(p.id) || this.whose.get(p.id) !== p || this.since.get(p.id) !== p.since) {
      const old = this.bodies.get(p.id);
      const same = this.whose.get(p.id) === p;
      this.since.set(p.id, p.since);
      if (same && old instanceof Body && !old.marked) continue;
      if (old) {
        this.group.remove(old.group);
        this.shade.remove(old.shade);
      }
      this.whose.set(p.id, p);
      const body: Shown = p.kind.flies ? new Drone(p) : new Body(p);
      this.bodies.set(p.id, body);
      this.group.add(body.group);
      this.shade.add(body.shade);
    }
    const dt = Math.max(0, Math.min(0.1, seconds - this.seconds));
    this.seconds = seconds;
    for (const p of w.people) {
      const body = this.bodies.get(p.id)!;
      // Nobody draws those at the other end of a large city, nor who walks far behind you.
      const far = eye ? Math.hypot(p.x - eye.x, p.y - eye.y, p.z - eye.z) : 0;
      if (p.gone || far > 260 || (far > 30 && seen && !seen.intersectsSphere(this.ball.set(this.at.set(p.x, p.y + 1, p.z), 4)))) {
        body.group.visible = body.shade.visible = false;
        body.head.set(p.x, headOf(p), p.z);
        continue;
      }
      body.group.visible = true;
      // Most of a large city stands outside the sun's picture, and nobody there needs drawing into it.
      const lies = p.limp ? middle(p.limp.doll) : p;
      body.shade.visible = inSunPicture(lies.x, lies.y + 1, lies.z, 4);
      body.update(p, w.tick, part, dt, seconds, eye);
      // From behind their eyes, their own head would be in the way.
      body.group.visible = !p.ridden;
    }
    if (eye) {
      // The closest few, and you, for the shade around their feet.
      const near = w.people.filter((p) => !p.kind.flies && !p.ridden && !p.gone && !p.aboard).map((p) => ({ p, far: Math.hypot(p.x - eye.x, p.z - eye.z) })).toSorted((a, b) => a.far - b.far);
      const { standA, standB } = everywhere;
      standA.value.forEach((a, i) => {
        const p = near[i - 1]?.p;
        const top = i === 0 ? null : p && this.bodies.get(p.id)?.head;
        const { x, y, z } = i === 0 ? w.player : p?.limp ? middle(p.limp.doll) : (p ?? { x: 0, y: -99, z: 0 });
        a.set(x, y + 0.12, z, i === 0 ? 0.16 : 0.19);
        standB.value[i].set(top?.x ?? x, (top?.y ?? y + 1.25) + (top ? 0 : 0.01), top?.z ?? z, 0);
      });
    }
    // While you're away, your body stands where you left it, with its head down.
    const away = w.powers.ride !== null;
    const { fallen } = w;
    if ((away || self || fallen) && !this.empty) {
      const p = newPerson(PLAYER, YOU, { kind: EMPTY, at: [0, 0, 0] });
      this.empty = { p, body: new Body(p) };
    }
    if (this.empty) {
      const { p, body } = this.empty;
      Object.assign(p, { x: w.player.x, y: w.player.y, z: w.player.z, yaw: w.player.yaw, low: w.player.low * 0.8 });
      if (fallen) {
        if (!body.group.parent) this.group.add(body.group);
        if (!body.shade.parent) this.shade.add(body.shade);
        body.update(fallen, w.tick, part, dt, seconds, eye);
        // While your eyes are still in it, your head would be in the way.
        body.group.visible = !eye || eye.distanceTo(body.head) > 0.75;
        body.shade.visible = true;
        return;
      }
      if (away) {
        if (!body.group.parent) this.group.add(body.group);
        if (!body.shade.parent) this.shade.add(body.shade);
        body.update(p, w.tick, part, dt, seconds);
      } else if (self && hands && eye) {
        if (!body.group.parent) this.group.add(body.group);
        if (!body.shade.parent) this.shade.add(body.shade);
        body.you(self, hands, w.tick, seconds, eye);
      }
      body.group.visible = body.shade.visible = away || self !== undefined;
    }
  }

  /** Any place on somebody's body, for light that comes out of it. */
  skinOf(p: Person, out: Vector3): Vector3 {
    const body = this.bodies.get(p.id);
    if (body instanceof Body && body.real) return body.real.point(out);
    const turn = Math.random() * Math.PI * 2;
    return p.kind.flies ? out.copy(this.headOf(p)) : out.set(p.x + Math.cos(turn) * 0.2, p.y + 0.1 + Math.random() * (headOf(p) - p.y), p.z + Math.sin(turn) * 0.2);
  }

  /** The drawn head of somebody, for thoughts to hang on. */
  headOf(p: Person): Vector3 {
    return this.bodies.get(p.id)?.head ?? new Vector3(p.x, headOf(p), p.z);
  }
}
