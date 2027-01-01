import { BufferAttribute, BufferGeometry, Color, Group, InstancedMesh, Matrix4, Mesh, Quaternion, Vector3, Vector4, type MeshStandardMaterial, type Object3D, type ShaderMaterial } from 'three';
import { PROPS } from '../content/night.ts';
import type { Shape } from './dress/shape.ts';
import { modelLoader } from './files.ts';
import { paneOf } from './pane.ts';
import { skinOf } from './real.ts';

type Part = { shape: BufferGeometry; material: ShaderMaterial };
interface Batch { near: InstancedMesh[]; far: InstancedMesh[]; spots: { at: Vector3; turn: Matrix4 }[] }

/** What has a light file beside it, for the ones far away. */
const LIGHT = new Set(['bags', 'battery', 'beertable', 'bench', 'bin', 'bollard', 'bottles', 'bowl', 'cables', 'canbin', 'capsules', 'cargo', 'cctv', 'chair', 'chiller', 'condiments', 'cooler', 'crate', 'dish', 'downpipe', 'dumpster', 'fruit', 'gas', 'gate', 'gun', 'hood', 'hydrant', 'larder', 'lightbox', 'lockers', 'meter', 'newsrack', 'prep', 'railing', 'range', 'scaffold', 'scooter', 'shelter', 'signal', 'sink', 'snacks', 'steamer', 'stool', 'streetlamp', 'tank', 'ticket', 'transformer', 'tree', 'tub', 'tv', 'van', 'vending', 'wallmap']);
/** What the city's walls and stalls ask for, besides the list in content/night.ts. */
const WALLS = ['cooler', 'downpipe', 'cables', 'lightbox', 'gun', 'crate', 'stool', 'dish', 'tank', 'fruit', 'bottles', 'steamer', 'bowl', 'tv', 'bench', 'chair', 'scaffold', 'railing', 'vending', 'battery', 'bags', 'cctv', 'plant-low', 'plant-tall', 'transformer', 'meter', 'hood', 'beertable', 'cargo', 'chiller'];
/** From here on nobody can tell. */
const NEAR = 8;
const parts = new Map<string, Part[]>();
let coming: Promise<void> | null = null;

/** Gets every file the night needs. What each is made of stays here for whoever holds one, like a gun. */
export function loadThings(): Promise<void> {
  return (coming ??= (async () => {
    const loader = modelLoader();
    const from = new URL('props/', document.baseURI).href;
    const files = [...new Set([...PROPS.map((p) => p.file), ...WALLS])];
    await Promise.all(files.flatMap((f) => (LIGHT.has(f) ? [f, `${f}-far`] : [f])).map(async (file) => {
      try {
        parts.set(file, partsOf((await loader.loadAsync(`${from}${file}.glb`)).scene));
      } catch (e) {
        console.warn(`The ${file} is missing.`, e);
      }
    }));
  })());
}

export const thing = (file: string): readonly Part[] => parts.get(file) ?? [];

function partsOf(scene: Object3D): Part[] {
  scene.updateMatrixWorld(true);
  const made = new Map<MeshStandardMaterial, ShaderMaterial>();
  const out: Part[] = [];
  scene.traverse((m) => {
    if (!(m instanceof Mesh)) return;
    const from = m.material as MeshStandardMaterial;
    const { r, g, b } = from.emissive;
    if (!made.has(from)) made.set(from, from.name === 'pane' ? paneOf() : skinOf(from, { value: new Color(0, 0, 0) }, { value: new Vector4(r, g, b, 0).multiplyScalar(from.emissiveIntensity) }, 0xffffff));
    out.push({ shape: unpacked(m.geometry as BufferGeometry, m.matrixWorld), material: made.get(from)! });
  });
  return out;
}

/** Files keep places as small whole numbers. This gives them back in meters, already moved to where the file has them. */
function unpacked(g: BufferGeometry, by: Matrix4): BufferGeometry {
  const out = new BufferGeometry();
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
  private readonly last = new Vector3(1e9, 0, 0);

  /** Puts them where the list in content/night.ts and the city's walls want them. */
  fill(things: Shape['things']): void {
    for (const { near, far } of this.batches) for (const m of [...near, ...far]) m.dispose();
    this.group.clear();
    this.last.set(1e9, 0, 0);
    const spots = new Map<string, Matrix4[]>();
    const add = (file: string, m: Matrix4): void => void (spots.get(file)?.push(m) ?? spots.set(file, [m]));
    for (const p of PROPS) add(p.file, new Matrix4().compose(new Vector3(...p.at), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), (p.turn * Math.PI) / 180), new Vector3(1, 1, 1).multiplyScalar(p.size ?? 1)));
    for (const { file, at } of things) add(file, new Matrix4().fromArray([...at, 0, 0, 0, 1]).transpose());
    this.batches = [...spots].map(([file, list]) => ({
      near: this.meshes(file, list.length), far: LIGHT.has(file) ? this.meshes(`${file}-far`, list.length) : [],
      spots: list.map((turn) => ({ at: new Vector3().setFromMatrixPosition(turn), turn })),
    }));
  }

  private meshes(file: string, many: number): InstancedMesh[] {
    return thing(file).map(({ shape, material }) => {
      const mesh = new InstancedMesh(shape, material, many);
      mesh.frustumCulled = false;
      if (material.transparent) mesh.renderOrder = 20;
      this.group.add(mesh);
      return mesh;
    });
  }

  /** Sorts them by how far away they are, whenever you have gone a step. */
  update(eye: Vector3): void {
    if (eye.distanceTo(this.last) < 0.7) return;
    this.last.copy(eye);
    for (const { near, far, spots } of this.batches) {
      const close = (s: Batch['spots'][number]): boolean => far.length === 0 || s.at.distanceTo(eye) < NEAR;
      for (const [list, meshes] of [[spots.filter(close), near], [spots.filter((s) => !close(s)), far]] as const) for (const mesh of meshes) {
        list.forEach((s, i) => mesh.setMatrixAt(i, s.turn));
        mesh.count = list.length;
        mesh.visible = list.length > 0;
        mesh.instanceMatrix.needsUpdate = true;
      }
    }
  }
}
