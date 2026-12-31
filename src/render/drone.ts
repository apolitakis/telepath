import { Group, Mesh, Vector3, type BufferGeometry, type ShaderMaterial } from 'three';
import type { Person } from '../sim/people.ts';
import { flat } from './block.ts';
import { bodyMaterial, type Paint } from './body.ts';
import { sculpt, type Lump } from './clay.ts';
import type { Shown } from './people.ts';

/** A black moth made of folded fans, with one eye. Nothing that hangs over the plaza has wings. */
const MOTH: readonly Lump[] = [
  { a: [0, 0.2, -0.05], r: 0.15, flat: [1, 1, 1.15], bone: 0, paint: 0, melt: 0.02 },
  { a: [0, 0.2, 0.05], b: [0, 0.17, 0.42], r: 0.1, rb: 0.03, bone: 0, paint: 0, melt: 0.04 },
  ...[0.12, 0.2, 0.28].map((z): Lump => ({ a: [0, 0.195, z], r: 0.105 - z * 0.12, flat: [1, 1, 0.22], bone: 0, paint: 1, melt: 0.004 })),
  { a: [0, 0.2, -0.17], r: 0.115, flat: [1, 1, 0.6], bone: 0, paint: 2, melt: 0.004 },
  { a: [0, 0.195, -0.225], r: 0.058, flat: [1, 1, 0.6], bone: 0, paint: 3, melt: 0.003 },
  ...[-1, 1].map((x): Lump => ({ a: [x * 0.05, 0.31, -0.12], b: [x * 0.2, 0.5, -0.3], r: 0.012, rb: 0.024, bone: 0, paint: 1, melt: 0.01 })),
];
/** One wing: vanes of paper from the shoulder, long ones ahead and short ones behind, each with a gold tip. */
const wing = (side: number): Lump[] => Array.from({ length: 8 }, (_, i) => {
  const turn = -0.62 + i * 0.25;
  const long = i < 5 ? 0.78 - Math.abs(i - 1.6) * 0.05 : 0.5 - (i - 5) * 0.05;
  const [x, z] = [Math.cos(turn) * side, Math.sin(turn)];
  const at = (r: number): [number, number, number] => [x * r, i % 2 ? 0.014 : -0.006, z * r];
  return [
    { a: at(0.06), b: at(long), r: 0.02, rb: 0.088, flat: [1, 0.16, 1], bone: 0, paint: i % 2 ? 0 : 4, melt: 0.004 },
    { a: at(long + 0.02), r: 0.085, flat: [1, 0.19, 1], bone: 0, paint: 1, melt: 0.003 },
  ] satisfies Lump[];
}).flat();
const PAINTS: readonly Paint[] = [
  { color: 0x0d0716, shine: 0.25, stuff: 1 }, { color: 0xffc21f, shine: 0.6 }, { color: 0xfff6e4, shine: 0.5 }, { color: 0x0d0716, shine: 1 }, { color: 0x2a1140, shine: 0.15, stuff: 1 },
];
let shapes: [body: BufferGeometry, left: BufferGeometry, right: BufferGeometry] | null = null;

export class Drone implements Shown {
  readonly group = new Group();
  readonly shade = new Group();
  readonly head = new Vector3();
  readonly muzzle = new Vector3();
  private readonly material: ShaderMaterial = bodyMaterial(PAINTS);
  private readonly wings: Mesh[] = [];
  private from = { x: 0, y: 0, z: 0 };
  private to = { x: 0, y: 0, z: 0 };
  private tick = -1;
  private tip = 0;
  private roll = 0;
  private beat = 0;

  constructor(p: Person) {
    shapes ??= [sculpt(MOTH, 0.014), sculpt(wing(-1), 0.012), sculpt(wing(1), 0.012)];
    this.to = this.from = { x: p.x, y: p.y, z: p.z };
    for (const [material, group] of [[this.material, this.group], [flat, this.shade]] as const) {
      group.add(new Mesh(shapes[0], material));
      for (const i of [1, 2] as const) {
        const one = new Mesh(shapes[i], material);
        one.position.set(i === 1 ? -0.07 : 0.07, 0.26, 0.02);
        this.wings.push(one);
        group.add(one);
      }
      group.scale.setScalar(1.45);
    }
  }

  update(p: Person, tick: number, part: number, frame: number, seconds: number): void {
    if (tick !== this.tick) {
      this.tick = tick;
      this.from = this.to;
      this.to = { x: p.x, y: p.y, z: p.z };
    }
    const { from, to, group } = this;
    group.position.set(from.x + (to.x - from.x) * part, from.y + (to.y - from.y) * part + (p.down ? 0.2 : Math.sin(seconds * 2.1 + p.id) * 0.05), from.z + (to.z - from.z) * part);
    // It leans the way it goes, and lies on its side when nobody holds it up.
    const [s, c] = [Math.sin(p.yaw), Math.cos(p.yaw)];
    const [ahead, aside] = [-p.vx * s - p.vz * c, p.vx * c - p.vz * s];
    const k = 1 - Math.exp(-frame * 6);
    this.tip += ((p.down ? 0.5 : -ahead * 0.07 - 0.12) - this.tip) * k;
    this.roll += ((p.down ? 1.2 : -aside * 0.08) - this.roll) * k;
    group.rotation.set(this.tip, p.yaw, this.roll, 'YXZ');
    // It beats faster the harder it climbs, and folds its wings to dive.
    this.beat += frame * (p.vy < -2 ? 5 : 15 + Math.max(0, p.vy) * 3);
    const flap = p.down ? -0.5 : p.vy < -2 ? 0.95 : 0.18 + Math.sin(this.beat) * 0.55;
    for (const [i, one] of this.wings.entries()) one.rotation.z = (i % 2 ? 1 : -1) * flap;
    group.updateMatrixWorld(true);
    this.shade.position.copy(group.position);
    this.shade.quaternion.copy(group.quaternion);
    group.localToWorld(this.head.set(0, 0.2, 0));
    group.localToWorld(this.muzzle.set(0, 0.16, -0.3));
  }
}
