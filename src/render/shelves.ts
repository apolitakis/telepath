import { AdditiveBlending, BoxGeometry, Color, Group, Mesh, MeshBasicMaterial, Quaternion, Euler, type Material, type PerspectiveCamera } from 'three';
import type { GunId } from '../sim/guns.ts';
import type { World } from '../sim/world.ts';
import { assemble, ease, middle, rest, type Gear } from './armory.ts';
import { hard } from './litter.ts';
import type { Hands } from './hands.ts';

/** Racks of guns that rush in from both sides while the button is held. What you look at comes closer. Rules in src/sim/guns.ts. */

/** How far off they stop, in meters, and how far off they start. */
const AWAY = 1.28;
const SIDE = 3.4;
/** Seconds to come, and to go. */
const COME = 0.26;
const GO = 0.16;

interface Hung { id: GunId; gear: Gear; hook: Group; near: number; row: number }
interface Row { root: Group; up: number; from: 1 | -1 }

export class Shelves {
  /** Hangs in front of the eyes, like the hands. */
  readonly group = new Group();
  private readonly hung: Hung[] = [];
  private readonly rows: Row[] = [];
  /** 0 away, 1 here. */
  private here = 0;
  private yaw = 0;
  private pitch = 0;
  private readonly turn = new Quaternion();

  constructor() {
    this.group.visible = false;
  }

  /** Needs the files. What hangs where is told by the rules. */
  fill(): void {
    const steel = hard(0x2b2e33, 0.42, 0.85);
    const strip = new MeshBasicMaterial({ color: new Color(0.62, 0.78, 0.86).multiplyScalar(0.9), blending: AdditiveBlending });
    this.strip = strip;
    const bar = (to: Group, material: Material, w: number, h: number, d: number, x: number, y: number, z: number): void => {
      const mesh = new Mesh(new BoxGeometry(w, h, d), material);
      mesh.position.set(x, y, z);
      mesh.frustumCulled = false;
      to.add(mesh);
    };
    for (const [i, up] of [0.16, -0.02, -0.25].entries()) {
      const root = new Group();
      root.position.set(0, Math.tan(up) * AWAY, -AWAY);
      const wide = 1.5;
      // A rail with a lit edge below the guns, a thinner one above, and posts behind them.
      const low = i === 2 ? -0.13 : i === 1 ? -0.115 : -0.085;
      bar(root, steel, wide, 0.018, 0.07, 0, low, -0.03);
      bar(root, strip, wide, 0.0025, 0.0025, 0, low + 0.0105, 0.006);
      for (let k = 0; k < 4; k++) bar(root, steel, 0.022, 0.24, 0.022, -wide / 2 + 0.05 + (k * (wide - 0.1)) / 3, low + 0.12, -0.075);
      this.group.add(root);
      this.rows.push({ root, up, from: i % 2 === 0 ? -1 : 1 });
    }
  }
  private strip: MeshBasicMaterial | null = null;

  /** One of each that has a place, the first time anybody asks. */
  private hang(w: World): void {
    for (const kind of Object.values(w.arm.kinds!)) {
      if (!kind.shelf) continue;
      const [left, up] = kind.shelf;
      const row = this.rows.findIndex((r) => Math.abs(r.up - up) < 0.05);
      const gear = assemble(kind.id);
      const hook = new Group();
      const m = middle(kind.id);
      gear.root.position.copy(m).negate();
      hook.add(gear.root);
      hook.position.x = -Math.tan(left) * AWAY;
      hook.rotation.y = Math.PI / 2;
      this.rows[row].root.add(hook);
      rest(kind.id, gear, w.arm);
      for (const [name, part] of Object.entries(gear.parts)) part.visible = !['revolver-loader', 'shell', 'dart-needle'].includes(name);
      this.hung.push({ id: kind.id, gear, hook, near: 0, row });
    }
  }

  update(w: World, hands: Hands, camera: PerspectiveCamera, dt: number): void {
    const { shelves } = w.arm;
    this.here = Math.max(0, Math.min(1, this.here + (shelves ? dt / COME : -dt / GO)));
    this.group.visible = this.here > 0 && this.rows.length > 0;
    if (!this.group.parent) hands.root.add(this.group);
    if (!this.group.visible) return;
    if (shelves) {
      this.yaw = shelves.yaw;
      this.pitch = shelves.pitch;
      if (this.hung.length === 0) this.hang(w);
    }
    // They stand still in the world while your eyes move over them.
    this.group.quaternion.copy(camera.quaternion).invert().multiply(this.turn.setFromEuler(new Euler(this.pitch, this.yaw, 0, 'YXZ')));
    this.rows.forEach((r, i) => {
      // One after the other, fast at first, and a hard stop.
      const k = shelves ? 1 - (1 - Math.min(1, this.here * 1.5 - i * 0.22)) ** 3 : ease(this.here, 0, 1);
      r.root.position.x = r.from * SIDE * (1 - Math.max(0, Math.min(1, k)));
      r.root.position.z = -AWAY - 0.6 * (1 - Math.max(0, Math.min(1, k)));
    });
    for (const h of this.hung) {
      const mine = shelves?.pick === h.id;
      h.near += ((mine ? 1 : 0) - h.near) * (1 - Math.exp(-dt * 18));
      h.hook.position.z = h.near * 0.2;
      h.hook.position.y = h.near * 0.02;
      h.hook.rotation.set(0, Math.PI / 2 - h.near * 0.32, 0);
    }
    if (this.strip) this.strip.color.setRGB(0.62, 0.78, 0.86).multiplyScalar(0.5 + this.here * 0.6);
  }

  /** Where the chosen one is, for whoever wants to light it. */
  get open(): number {
    return this.here;
  }
}

