import { Box3, BufferAttribute, BufferGeometry, Color, Group, InstancedMesh, Matrix4, Mesh, Quaternion, Sphere, Vector3, Vector4, type Frustum, type MeshStandardMaterial, type Object3D, type ShaderMaterial } from 'three';
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';
import type { AreaRoom } from '../content/area.ts';
import type { Prop } from '../content/night.ts';
import { FLYERS } from '../content/traffic.ts';
import type { Shape } from './dress/shape.ts';
import { arriving, modelLoader } from './files.ts';
import { paneOf } from './pane.ts';
import { skinOf } from './real.ts';
import { wardrobe } from './wardrobe.ts';

type Part = { shape: BufferGeometry; material: ShaderMaterial; name: string };
/** The same thing four times: whole, light, lighter still, and lightest for the other end of the street. */
interface Batch { file: string; levels: InstancedMesh[][]; spots: { ball: Sphere; turn: Matrix4; room: number }[] }

/** The train under the crossing, and what its platform has. */
const STATION = ['traincab', 'traindoor1', 'traindoor2', 'trainend', 'trainnose', 'trainroof', 'trainseat1', 'trainseat2', 'trainside1', 'trainside2', 'kiosk1', 'kiosk2', 'nextboard', 'stationname', 'stationpost'];
/** The hall of the crossing's mall. */
const HALLWAY = ['escfoot', 'escrun', 'eschead', 'photobooth1', 'photobooth2', 'mallmap', 'massage', 'kadomatsu', 'lottery', 'crepes', 'tilllamps', 'tillsweets', 'tillfish', 'tillhats', 'tillrecords', 'tilltv',
  'foodstall1', 'foodstall2', 'foodback1', 'foodback2', 'foodtable1', 'foodtable2', 'traypoint', 'moleride'];
/** On the skywalk over it. */
const SKYWALK = ['fortune', 'busker', 'viewer', 'walkpost', 'umbrellarack', 'shrine'];
/** What people keep on roofs. */
const ROOFS = ['pigeonloft', 'roofgarden', 'quiettent', 'laundry', 'coolingtower', 'mast'];
/** On sidewalks all over the city. */
const SIDEWALKS = ['chimepole', 'pigeon', 'pigeonfly', 'cradle', 'glasslift', 'newsboxes', 'parkmeter', 'busstop', 'steamstack', 'menuboard', 'jizo', 'ashcans', 'reel'];
/** In the parking house. */
const GARAGE = ['drumkit', 'amps', 'charger', 'paystation', 'scrubber', 'covercar'];
/** In the Memory Bank on the plaza. */
export const BANK = ['breaktable', 'coffeecorner', 'corkboard', 'teller', 'recliner', 'jarcart', 'copier', 'watercooler', 'whiteboard', 'fridge'];
/** In the garden on the plaza. */
const GARDEN = ['oldtree', 'toro', 'wishes', 'basin', 'gravel'];
/** In the Registry. */
const REGISTRY = ['scanner', 'scanarch', 'directory', 'queue', 'waiting', 'firstjar', 'catalogue', 'carrel', 'steps', 'armorrack', 'ropes', 'pallet', 'banners'];
/** On Manhattan's sidewalks. */
const NEWYORK = ['nylamp', 'nysignal', 'nysignalr', 'nysubway', 'nyhydrant', 'nybin', 'nyparklamp', 'nybench'];
/** What has a light file beside it, for the ones far away. */
const LIGHT = new Set(['arcade1', 'arcade2', 'arcade3', 'arcade4', 'archive1', 'archive2', 'bags', 'barrier', 'battery', 'beerfridge', 'beertable', 'bench', 'bicycle', 'bin', 'bollard', 'booth', 'bottles', 'bowl', 'cables', 'canbin', 'capsules', 'cargo', 'catch', 'cctv', 'chair', 'chiller', 'clerk1', 'clerk2', 'condiments', 'cone', 'cooler', 'coupe', 'crane', 'crate', 'dish', 'doorgun', 'downpipe', 'dumpster', 'extinguisher', 'fishtank', 'frontdesk', 'fruit', 'gas', 'gate', 'greens', 'gun', 'gunship', 'hands', 'hatwall', 'hood', 'hovertank', 'hydrant', 'keepshelf', 'kei', 'keys', 'kioskwall', 'lampwall', 'lantern', 'larder', 'lift', 'lightbox', 'lockers', 'mangashelf', 'masks', 'mealticket', 'memory1', 'memory2', 'memory3', 'menutags', 'meter', 'name1', 'name2', 'name3', 'name4', 'name5', 'name6', 'newsrack', 'noren', 'parts', 'patrol', 'pendant', 'post1', 'post2', 'postbox', 'prep', 'prizecase', 'railing', 'range', 'rack1', 'rack2', 'reader', 'records', 'roofbar', 'scaffold', 'scooter', 'shelter', 'signal', 'sink', 'skewers', 'snacks', 'sorting', 'spices', 'steamer', 'stool', 'streetlamp', 'sweets', 'tank', 'tankgun', 'tankturret', 'taxi', 'ticket', 'transformer', 'tree', 'tub', 'tv', 'tvwall', 'tyres', 'van', 'vending', 'worksite', 'wallfan', 'wallmap', 'wallpics', 'workbench', 'wreck']);
/** Cars that fly. Each has a paint of its own: see src/render/traffic.ts. */
const FLEET = new Set<string>([...FLYERS, 'nycab', 'nycross', 'nysedan', 'nyvan']);
for (const f of ['oak', 'elm', 'cherry', ...FLEET, ...STATION, ...HALLWAY, ...SKYWALK, ...ROOFS, ...GARAGE, ...SIDEWALKS, ...BANK, ...REGISTRY, ...GARDEN, ...NEWYORK]) LIGHT.add(f);
/** Every gun in its parts. What belongs together is in src/render/armory.ts. */
export const ARMORY = ['pistol', 'pistol-slide', 'pistol-mag', 'revolver', 'revolver-drum', 'revolver-arm', 'revolver-rounds', 'revolver-loader', 'revolver-hammer', 'twin', 'twin-bolt', 'shotgun', 'shotgun-pump', 'shell', 'carbine', 'carbine-mag', 'carbine-bolt', 'rifle', 'rifle-bolt', 'rifle-mag', 'dart', 'dart-barrel', 'dart-needle'];
/** What the city's walls and stalls ask for, besides the list in content/night.ts. */
const WALLS = ['bush', 'stalk', 'cooler', 'downpipe', 'cables', 'lightbox', 'gun', 'crate', 'stool', 'dish', 'tank', 'fruit', 'bottles', 'steamer', 'bowl', 'tv', 'bench', 'chair', 'scaffold', 'railing', 'vending', 'battery', 'bags', 'cctv', 'plant-low', 'plant-tall', 'transformer', 'meter', 'hood', 'beertable', 'cargo', 'chiller', 'patrol', 'gunship', 'doorgun', 'hovertank', 'tankturret', 'tankgun', 'catch', 'greens', 'hands', 'keys', 'masks', 'parts', 'skewers', 'spices', 'carleg', ...FLYERS, ...STATION, ...HALLWAY, ...ARMORY, 'archive1', 'archive2', 'clerk1', 'clerk2', 'frontdesk', 'memory1', 'memory2', 'memory3', 'post1', 'post2', 'rack1', 'rack2', 'reader', 'sorting'];
/** Meters from which on nobody can tell: the light ones, the lightest, and what is left of those for the far side of the crossing. */
const FROM = [8, 30, 45];
const parts = new Map<string, Part[]>();
const coming = new Map<string, Promise<void>>();
/** What somebody holds in a hand right before your eyes. It keeps its large pictures. */
const HELD = new Set(['gun']);
/** What has been given to the wardrobe, which decides who wears large pictures. */
const clothed = new Set<string>();

/** Gets every file the night needs. What each is made of stays here for whoever holds one, like a gun. */
export async function loadThings(props: readonly Prop[], more: readonly string[] = []): Promise<void> {
  const loader = modelLoader();
  const from = new URL('props/', document.baseURI).href;
  const files = [...new Set([...props.map((p) => p.file), ...WALLS, ...more])].flatMap((f) => (LIGHT.has(f) ? [f, `${f}-far`] : [f]));
  await Promise.all(files.map((file) => {
    if (!coming.has(file)) coming.set(file, (async () => {
      try {
        const [whence, only, down] = BARE[file] ?? [file, null, 0];
        const whole = file.replace(/-far$/, ''), fleet = FLEET.has(whence.replace(/-far$/, ''));
        // A build keeps the light one inside the whole one's file, since they share their corners. See `join` in tools/pack.ts.
        if (whole !== file) await coming.get(whole);
        if (!parts.has(file)) {
          const [{ scene }] = await Promise.all([loader.loadAsync(`${from}${whence}.glb`), MeshoptSimplifier.ready]);
          const light = scene.getObjectByName('far');
          light?.removeFromParent();
          parts.set(file, partsOf(scene, only, down, fleet));
          if (light) parts.set(`${file}-far`, partsOf(light, null, 0, fleet));
        }
        // What came without a light file gets one made here, and everything gets a third.
        if (LIGHT.has(file)) return;
        if (whole === file) parts.set(`${whole}-far`, lighter(parts.get(file)!, 0.3, 0.002));
        parts.set(`${whole}-tiny`, lighter(parts.get(file)!, whole === file ? 0.08 : 0.25, 0.012));
      } catch (e) {
        console.warn(`The ${file} is missing.`, e);
      }
    })());
    return arriving.of(coming.get(file)!, file.endsWith('-far') ? 0.3 : 1);
  }));
  for (const file of LIGHT) if (!HELD.has(file) && !clothed.has(file) && parts.has(file) && parts.has(`${file}-far`)) {
    clothed.add(file);
    wardrobe.keep(file, thing(file), thing(`${file}-far`));
  }
}

/** Plants without their pots, moved down until the pot's earth would be level with the ground: which file, which parts of it, and how far down. */
const BARE: Record<string, readonly [file: string, parts: RegExp, down: number]> = { bush: ['plant-low', /leaves/, 0.27], stalk: ['plant-tall', /stem|leaves/, 0.45] };

export const thing = (file: string): readonly Part[] => parts.get(file) ?? [];

/** The same corners with fewer triangles between them. `off` is how far it may stray, as a share of its size. */
function lighter(list: readonly Part[], share: number, off: number): Part[] {
  return list.map(({ shape, material, name }) => {
    const index = Uint32Array.from(shape.index!.array);
    const [fewer] = MeshoptSimplifier.simplify(index, shape.getAttribute('position').array as Float32Array, 3, Math.max(3, Math.floor((index.length / 3) * share)) * 3, off);
    const out = new BufferGeometry();
    for (const [name, a] of Object.entries(shape.attributes)) out.setAttribute(name, a);
    out.setIndex(new BufferAttribute(fewer, 1));
    return { shape: out, material, name };
  });
}

/** Its types don't know the last argument yet. */
type Simplify = (index: Uint32Array, places: Float32Array, stride: number, want: number, off: number, how: readonly string[]) => [Uint32Array, number];
/** Lighter than the lightest, for rooms that hold dozens of the same shelf. Its pictures still sit right. */
export function smallOf(file: string): readonly Part[] {
  const had = parts.get(`${file}-small`);
  if (had) return had;
  // Hundreds of bushes stand on walls and roofs. It may let go of small loose pieces, and of seams where nobody can see them any more.
  const made = (parts.get(`${file}-tiny`) ?? []).map(({ shape, material, name }) => {
    const index = Uint32Array.from(shape.index!.array);
    const [fewer] = (MeshoptSimplifier.simplify as Simplify)(index, shape.getAttribute('position').array as Float32Array, 3, Math.min(index.length, file === 'bush' ? 1050 : index.length > 30000 ? 4800 : 1800), 0.03, ['Permissive', 'Prune']);
    const out = new BufferGeometry();
    for (const [name, a] of Object.entries(shape.attributes)) out.setAttribute(name, a);
    out.setIndex(new BufferAttribute(fewer, 1));
    return { shape: out, material, name };
  });
  parts.set(`${file}-small`, made);
  return made;
}

/** A thing in about so many triangles, however far its outline strays for that. */
export function roughOf(file: string, want: number): readonly Part[] {
  const key = `${file}-${want}`, had = parts.get(key);
  if (had) return had;
  const from = parts.get(`${file}-tiny`) ?? [];
  const all = from.reduce((sum, { shape }) => sum + shape.index!.count / 3, 0);
  const made = from.map(({ shape, material, name }) => {
    const index = Uint32Array.from(shape.index!.array), places = shape.getAttribute('position').array as Float32Array;
    const most = Math.max(4, Math.floor((index.length / 3) * Math.min(1, want / Math.max(1, all)))) * 3;
    let [fewer] = (MeshoptSimplifier.simplify as Simplify)(index, places, 3, most, 0.03, ['Permissive', 'Prune']);
    // What has too many loose pieces to keep them all is melted down instead.
    if (fewer.length > most * 1.5) [fewer] = MeshoptSimplifier.simplifySloppy(index, places, 3, null, most, 1);
    const out = new BufferGeometry();
    for (const [name, a] of Object.entries(shape.attributes)) out.setAttribute(name, a);
    out.setIndex(new BufferAttribute(fewer, 1));
    return { shape: out, material, name };
  });
  parts.set(key, made);
  return made;
}

/** Meters from which on a thing in the mile is only a few hundred triangles, whatever they cost its shape. */
const DOT = 75;
/** As few triangles as still give its outline. Made when the first one is that far off. */
export function dotOf(file: string): Part[] {
  const had = parts.get(`${file}-dot`);
  if (had) return had;
  const from = parts.get(`${file}-tiny`) ?? [];
  const all = from.reduce((sum, { shape }) => sum + shape.index!.count / 3, 0);
  const share = Math.min(1, (file === 'tree' ? 1100 : 700) / Math.max(1, all));
  const made = share === 1 ? from : from.map(({ shape, material, name }) => {
    const index = Uint32Array.from(shape.index!.array);
    const [fewer] = MeshoptSimplifier.simplifySloppy(index, shape.getAttribute('position').array as Float32Array, 3, null, Math.max(4, Math.floor((index.length / 3) * share)) * 3, 1);
    const out = new BufferGeometry();
    for (const [name, a] of Object.entries(shape.attributes)) out.setAttribute(name, a);
    out.setIndex(new BufferAttribute(fewer, 1));
    return { shape: out, material, name };
  });
  parts.set(`${file}-dot`, made);
  return made;
}

function partsOf(scene: Object3D, only: RegExp | null, down: number, fleet: boolean): Part[] {
  scene.position.y -= down;
  scene.updateMatrixWorld(true);
  const made = new Map<MeshStandardMaterial, ShaderMaterial>();
  const out: Part[] = [];
  scene.traverse((m) => {
    if (!(m instanceof Mesh) || (only && !only.test(m.name) && !only.test(m.parent?.name ?? ''))) return;
    const from = m.material as MeshStandardMaterial;
    const { r, g, b } = from.emissive;
    from.userData.fleet = fleet;
    if (!made.has(from)) made.set(from, from.name === 'pane' ? paneOf() : skinOf(from, { value: new Color(0, 0, 0) }, { value: new Vector4(r, g, b, 0).multiplyScalar(from.emissiveIntensity) }, 0xffffff));
    out.push({ shape: unpacked(m.geometry as BufferGeometry, m.matrixWorld), material: made.get(from)!, name: from.name });
  });
  return out;
}

/** Corners in a file, and what came of them. The whole and the light one can share theirs. */
const corners = new WeakMap<object, BufferGeometry>();
/** Files keep places as small whole numbers. This gives them back in meters, already moved to where the file has them. */
function unpacked(g: BufferGeometry, by: Matrix4): BufferGeometry {
  const out = new BufferGeometry();
  const had = corners.get(g.getAttribute('position'));
  if (had) {
    for (const [name, a] of Object.entries(had.attributes)) out.setAttribute(name, a);
    return out.setIndex(g.index);
  }
  corners.set(g.getAttribute('position'), out);
  for (const name of ['position', 'normal', 'uv', 'color']) {
    const a = g.getAttribute(name);
    if (!a) continue;
    const n = a.itemSize;
    const list = new Float32Array(a.count * n);
    for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) list[i * n + k] = a.getComponent(i, k);
    out.setAttribute(name, new BufferAttribute(list, n));
  }
  out.setIndex(g.index);
  return out.applyMatrix4(by);
}

/** Things made after real ones, as files in public/props. All of one kind are drawn in one go. */
export class Props {
  readonly group = new Group();
  private batches: Batch[] = [];
  private readonly under = new Sphere();
  /** This map has a storey under the street. */
  private cellar = false;
  private rooms: readonly AreaRoom[] = [];

  /** Puts them where the map's list and its walls want them. */
  fill(props: readonly Prop[], things: Shape['things'], cellar: boolean, rooms: readonly AreaRoom[]): void {
    this.cellar = cellar;
    this.rooms = rooms;
    for (const { levels } of this.batches) for (const m of levels.flat()) m.dispose();
    this.group.clear();
    const spots = new Map<string, Matrix4[]>();
    const add = (file: string, m: Matrix4): void => void (spots.get(file)?.push(m) ?? spots.set(file, [m]));
    for (const p of props) add(p.file, new Matrix4().compose(new Vector3(...p.at), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), (p.turn * Math.PI) / 180), new Vector3(1, 1, 1).multiplyScalar(p.size ?? 1)));
    for (const { file, at } of things) add(file, new Matrix4().fromArray([...at, 0, 0, 0, 1]).transpose());
    this.batches = [...spots].map(([file, list]) => {
      const box = new Box3();
      for (const { shape } of thing(file)) box.union(new Box3().setFromBufferAttribute(shape.getAttribute('position') as BufferAttribute));
      const ball = box.getBoundingSphere(new Sphere());
      return {
        file,
        levels: [thing(file), thing(`${file}-far`), thing(`${file}-tiny`), smallOf(file)].map((of, i) => this.meshes(`${file} ${i}`, of, list.length)),
        spots: list.map((turn) => { const at = ball.clone().applyMatrix4(turn); return { ball: at, turn, room: this.roomAt(at.center) }; }),
      };
    });
  }

  /** Which room a place is in, or -1. */
  private roomAt({ x, y, z }: Vector3): number {
    return this.rooms.findIndex(({ lo, hi }) => x > lo[0] && x < hi[0] && y > lo[1] && y < hi[1] && z > lo[2] && z < hi[2]);
  }

  private meshes(name: string, of: readonly Part[], many: number): InstancedMesh[] {
    return of.map(({ shape, material }) => {
      const mesh = new InstancedMesh(shape, material, many);
      mesh.name = name;
      mesh.frustumCulled = false;
      if (material.transparent) mesh.renderOrder = 20;
      this.group.add(mesh);
      return mesh;
    });
  }

  /** Leaves out what is far off while the street's mirror is drawn, which blurs it, and brings it back. */
  lighten(on: boolean): void {
    for (const { levels } of this.batches) for (const k of [2, 3]) for (const m of levels[k]) m.visible = !on && m.count > 0;
  }

  /**
   * Draws what the camera can see, or what the wet ground at `wet` mirrors: whole ones nearby, lighter ones farther off, and
   * nothing that looks smaller than `least`, or six times that inside another room. Without a camera's view, in every direction.
   */
  update(eye: Vector3, seen: Frustum | null, wet = 0, least = 0.0025): void {
    const below = eye.y < -1;
    const mine = this.roomAt(eye);
    for (const { file, levels, spots } of this.batches) {
      const many = [0, 0, 0, 0];
      for (const { ball, turn, room } of spots) {
        const away = ball.center.distanceTo(eye) - ball.radius;
        if (away * least > ball.radius) continue;
        // From far off a window or a door shows little of a room.
        if (room >= 0 && room !== mine && away > 25 && away * least * 6 > ball.radius) continue;
        // Nobody sees far into the station from the street, nor out of it.
        if (this.cellar && away > 15 && ball.center.y < -1 !== below) continue;
        if (seen && !seen.intersectsSphere(ball)) {
          if (away * 0.006 > ball.radius) continue;
          this.under.copy(ball).center.y = 2 * wet - ball.center.y;
          if (!seen.intersectsSphere(this.under)) continue;
        }
        const k = away + ball.radius < FROM[0] ? 0 : away < FROM[1] ? 1 : away < FROM[2] ? 2 : 3;
        if (k === 0) wardrobe.ask(file, away);
        const at = grown(turn, away, ball.radius / least);
        for (const m of levels[k]) m.setMatrixAt(many[k], at);
        many[k]++;
      }
      levels.forEach((meshes, k) => meshes.forEach((m) => {
        m.visible = many[k] > 0;
        m.count = many[k];
        m.instanceMatrix.clearUpdateRanges();
        m.instanceMatrix.addUpdateRange(0, many[k] * 16);
        m.instanceMatrix.needsUpdate = many[k] > 0;
      }));
    }
  }
}

const small = new Matrix4();
/** Nothing pops in: over the last fifth of the way to where it stops being drawn, at `end`, a thing grows up from its foot. */
function grown(turn: Matrix4, away: number, end: number): Matrix4 {
  const size = (end - away) / (end * 0.2);
  if (size >= 1) return turn;
  return small.copy(turn).scale(by.setScalar(Math.max(0.01, size)));
}
const by = new Vector3();

/** One place in a large map where things stand, and what stands there. */
export interface Heap { x: number; z: number; r: number; spots: { file: string; ball: Sphere; turn: Matrix4 }[] }

/**
 * Things all over a map that is too large to look through for every picture: they lie in heaps, and only heaps close by are asked. Heaps can come
 * and go while you walk.
 */
export class Scatter {
  readonly group = new Group();
  private readonly heaps = new Set<Heap>();
  private readonly kinds = new Map<string, { ball: Sphere; levels: { meshes: InstancedMesh[]; room: number; many: number; from: Float32Array }[] }>();
  private readonly under = new Sphere();

  private kind(file: string): NonNullable<ReturnType<Scatter['kinds']['get']>> {
    let k = this.kinds.get(file);
    if (k) return k;
    const box = new Box3();
    for (const { shape } of thing(file)) box.union(new Box3().setFromBufferAttribute(shape.getAttribute('position') as BufferAttribute));
    k = { ball: box.getBoundingSphere(new Sphere()), levels: [0, 1, 2, 3].map(() => ({ meshes: [], room: 0, many: 0, from: new Float32Array(0) })) };
    this.kinds.set(file, k);
    return k;
  }

  /** How large a thing is, in its own space. */
  ballOf(file: string): Sphere {
    return this.kind(file).ball;
  }

  add(list: readonly { file: string; turn: Matrix4 }[]): Heap {
    const spots = list.map(({ file, turn }) => ({ file, turn, ball: this.kind(file).ball.clone().applyMatrix4(turn) }));
    const box = new Box3();
    for (const { ball } of spots) box.union(ball.getBoundingBox(new Box3()));
    const all = box.getBoundingSphere(new Sphere());
    const heap = { x: all.center.x, z: all.center.z, r: all.radius, spots };
    this.heaps.add(heap);
    return heap;
  }
  remove(heap: Heap): void {
    this.heaps.delete(heap);
  }

  /** As in Props. */
  lighten(on: boolean): void {
    for (const { levels } of this.kinds.values()) for (const k of [2, 3]) for (const m of levels[k].meshes) m.visible = !on && m.count > 0;
  }

  /** As in Props, but nothing farther than `most` meters. */
  update(eye: Vector3, seen: Frustum | null, wet: number, least: number, most: number): void {
    for (const { levels } of this.kinds.values()) for (const l of levels) l.many = 0;
    for (const { x, z, r, spots } of this.heaps) {
      if (Math.hypot(x - eye.x, z - eye.z) - r > most) continue;
      for (const { file, ball, turn } of spots) {
        const away = ball.center.distanceTo(eye) - ball.radius;
        if (away > most || away * least > ball.radius) continue;
        if (seen && !seen.intersectsSphere(ball)) {
          if (away * 0.006 > ball.radius) continue;
          this.under.copy(ball).center.y = 2 * wet - ball.center.y;
          if (!seen.intersectsSphere(this.under)) continue;
        }
        const l = this.kinds.get(file)!.levels[away + ball.radius < FROM[0] ? 0 : away < FROM[1] ? 1 : away < DOT ? 2 : 3];
        if (away + ball.radius < FROM[0]) wardrobe.ask(file, away);
        if (l.many >= l.room) {
          l.room = Math.max(16, l.room * 2);
          const wider = new Float32Array(l.room * 16);
          wider.set(l.from);
          l.from = wider;
        }
        grown(turn, away, Math.min(most, ball.radius / least)).toArray(l.from, l.many++ * 16);
      }
    }
    for (const [file, { levels }] of this.kinds) levels.forEach((l, i) => {
      // More of them than ever before: new buffers.
      if (l.many && (l.meshes[0]?.instanceMatrix.count ?? 0) < l.room) {
        for (const m of l.meshes) {
          this.group.remove(m);
          m.dispose();
        }
        l.meshes = (i === 3 ? dotOf(file) : thing(file + ['', '-far', '-tiny'][i])).map(({ shape, material }) => {
          const m = new InstancedMesh(shape, material, l.room);
          m.instanceMatrix.array = l.from;
          m.frustumCulled = false;
          if (material.transparent) m.renderOrder = 20;
          this.group.add(m);
          return m;
        });
      }
      for (const m of l.meshes) {
        m.visible = l.many > 0;
        m.count = l.many;
        m.instanceMatrix.clearUpdateRanges();
        m.instanceMatrix.addUpdateRange(0, l.many * 16);
        m.instanceMatrix.needsUpdate = l.many > 0;
      }
    });
  }
}
