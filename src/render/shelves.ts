import { AdditiveBlending, BoxGeometry, Color, DynamicDrawUsage, Euler, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Quaternion, ShaderMaterial, Uniform, UniformsGroup, Vector3, Vector4, type Material, type PerspectiveCamera } from 'three';
import type { GunId } from '../sim/guns.ts';
import type { World } from '../sim/world.ts';
import { assemble, ease, middle, rest, type Gear } from './armory.ts';
import { everywhere, sharedBlock } from './light.ts';
import { hard } from './litter.ts';
import type { Hands } from './hands.ts';

/** Racks of guns that rush in from both sides while the button is held. What you look at comes closer. Rules in src/sim/guns.ts. */

/** How far off they stop, in meters, and how far off they start. */
const AWAY = 1.28;
const SIDE = 3.4;
/** Seconds to come, and to go. */
const COME = 0.26;
const GO = 0.16;

/** Lamps of their own, since a street at night shows black guns as holes: to the side, up, toward you, and how strong. The last one follows your eyes. */
const LAMPS = [[-0.9, 0.75, 0.75, 0.4], [0.9, 0.75, 0.75, 0.4], [0, -0.7, 0.55, 0.12], [0, 0, 0.55, 0.55]] as const;
const WHITE = new Color(0.86, 0.95, 1);

interface Hung { id: GunId; gear: Gear; hook: Group; near: number; row: number }
interface Row { root: Group; up: number; from: 1 | -1; /** Only there in God Mode. */ found: boolean }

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
  /** The block that everything lit reads, with these lamps in the place of the lights of casts. */
  private readonly lit = {
    thoughtAt: new Uniform(everywhere.thoughtAt.value.map(() => new Vector4(0, -99, 0, 1))),
    thoughtColor: new Uniform(everywhere.thoughtColor.value.map(() => new Color(0, 0, 0))),
  };
  private readonly block = new UniformsGroup();
  private readonly worn = new Map<ShaderMaterial, ShaderMaterial>();
  /** The street steps back while you choose. */
  private readonly dusk = new Mesh(new PlaneGeometry(16, 12), new MeshBasicMaterial({ color: 0x05070a, transparent: true, opacity: 0, depthWrite: false }));

  constructor() {
    this.block.setName(sharedBlock.name);
    this.block.setUsage(DynamicDrawUsage);
    for (const one of Object.values({ ...everywhere, ...this.lit })) this.block.add(one);
    this.group.visible = this.dusk.visible = false;
    this.dusk.position.z = -2.4;
    this.dusk.renderOrder = -10;
  }

  /** The same paint under these lamps. */
  private wear = (m: ShaderMaterial): ShaderMaterial => {
    let own = this.worn.get(m);
    if (!own) this.worn.set(m, (own = new ShaderMaterial({ side: m.side, defines: { ...m.defines }, transparent: m.transparent, depthWrite: m.depthWrite, blending: m.blending, alphaToCoverage: m.alphaToCoverage, vertexShader: m.vertexShader, fragmentShader: m.fragmentShader, uniforms: { ...m.uniforms }, uniformsGroups: [this.block] })));
    return own;
  };

  /** Needs the files. What hangs where is told by the rules. */
  fill(): void {
    const steel = this.wear(hard(0x1c1e22, 0.45, 0.6));
    const strip = new MeshBasicMaterial({ color: new Color(0.62, 0.78, 0.86).multiplyScalar(0.9), blending: AdditiveBlending });
    this.strip = strip;
    const bar = (to: Group, material: Material, w: number, h: number, d: number, x: number, y: number, z: number): void => {
      const mesh = new Mesh(new BoxGeometry(w, h, d), material);
      mesh.position.set(x, y, z);
      mesh.frustumCulled = false;
      to.add(mesh);
    };
    for (const [i, up] of [0.16, -0.02, -0.25, 0.33].entries()) {
      const root = new Group();
      root.position.set(0, Math.tan(up) * AWAY, -AWAY);
      const wide = 1.5;
      // A rail with a lit edge below the guns, a thinner one above, and posts behind them.
      const low = i === 2 ? -0.13 : i === 1 ? -0.115 : -0.085;
      bar(root, steel, wide, 0.018, 0.07, 0, low, -0.03);
      bar(root, strip, wide, 0.0025, 0.0025, 0, low + 0.0105, 0.006);
      for (let k = 0; k < 4; k++) bar(root, steel, 0.022, 0.24, 0.022, -wide / 2 + 0.05 + (k * (wide - 0.1)) / 3, low + 0.12, -0.075);
      this.group.add(root);
      this.rows.push({ root, up, from: i % 2 === 0 ? -1 : 1, found: i === 3 });
    }
  }
  private strip: MeshBasicMaterial | null = null;
  private readonly spot = new Vector3();
  private readonly off = new Vector3();

  /** One of each that has a place, the first time anybody asks. */
  private hang(w: World): void {
    for (const kind of Object.values(w.arm.kinds!)) {
      if (!kind.shelf) continue;
      const [left, up] = kind.shelf;
      const row = this.rows.findIndex((r) => Math.abs(r.up - up) < 0.05);
      const gear = assemble(kind.id, this.wear);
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
    this.group.visible = this.dusk.visible = this.here > 0 && this.rows.length > 0;
    if (!this.group.parent) hands.root.add(this.group, this.dusk);
    this.dusk.material.opacity = 0.8 * ease(this.here, 0, 1);
    if (!this.group.visible) return;
    if (shelves) {
      this.yaw = shelves.yaw;
      this.pitch = shelves.pitch;
      if (this.hung.length === 0) this.hang(w);
    }
    // They stand still in the world while your eyes move over them.
    this.group.quaternion.copy(camera.quaternion).invert().multiply(this.turn.setFromEuler(new Euler(this.pitch, this.yaw, 0, 'YXZ')));
    this.rows.forEach((r, i) => {
      r.root.visible = !r.found || w.god;
      // One after the other, fast at first, and a hard stop.
      const k = shelves ? 1 - (1 - Math.min(1, this.here * 1.5 - i * 0.22)) ** 3 : ease(this.here, 0, 1);
      r.root.position.x = r.from * SIDE * (1 - Math.max(0, Math.min(1, k)));
      r.root.position.z = -AWAY - 0.6 * (1 - Math.max(0, Math.min(1, k)));
    });
    for (const h of this.hung) {
      const mine = shelves?.pick === h.id;
      h.near += ((mine ? 1 : 0) - h.near) * (1 - Math.exp(-dt * 18));
      h.hook.position.z = h.near * 0.3;
      h.hook.position.y = h.near * 0.02;
      h.hook.rotation.set(0, Math.PI / 2 - h.near * 0.32, 0);
    }
    this.group.updateMatrixWorld(true);
    LAMPS.forEach(([x, y, z, power], i) => {
      const on = i === 3 ? this.hung.find((h) => h.id === shelves?.pick) : undefined;
      const at = on ? on.hook.getWorldPosition(this.spot) : this.spot.set(0, 0, -AWAY).applyMatrix4(this.group.matrixWorld);
      at.add(this.off.set(x, y + (on ? 0.25 : 0), z).applyQuaternion(this.group.getWorldQuaternion(this.turn)));
      this.lit.thoughtAt.value[i].set(at.x, at.y, at.z, 4);
      this.lit.thoughtColor.value[i].copy(WHITE).multiplyScalar(i === 3 && !on ? 0 : power * this.here);
    });
    if (this.strip) this.strip.color.setRGB(0.62, 0.78, 0.86).multiplyScalar(0.5 + this.here * 0.6);
  }
}
