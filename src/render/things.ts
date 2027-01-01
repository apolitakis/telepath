import { Box3, BufferAttribute, BufferGeometry, Color, Group, InstancedMesh, Matrix4, Mesh, Quaternion, Sphere, Vector3, Vector4, type Frustum, type MeshStandardMaterial, type Object3D, type ShaderMaterial } from 'three';
import type { Prop } from '../content/night.ts';
import type { Shape } from './dress/shape.ts';
import { modelLoader } from './files.ts';
import { skinOf } from './real.ts';

type Part = { shape: BufferGeometry; material: ShaderMaterial };
interface Batch { near: InstancedMesh[]; far: InstancedMesh[]; spots: { ball: Sphere; turn: Matrix4 }[] }

/** What has a light file beside it, for the ones far away. */
const LIGHT = new Set(['bags', 'bench', 'bollard', 'bottles', 'bowl', 'battery', 'dumpster', 'cables', 'cctv', 'chair', 'cooler', 'crate', 'dish', 'downpipe', 'fruit', 'gas', 'gun', 'hood', 'lightbox', 'meter', 'railing', 'scaffold', 'scooter', 'steamer', 'stool', 'tank', 'transformer', 'tv', 'vending']);
/** What the city's walls and stalls ask for, besides the list in content/night.ts. */
const WALLS = ['cooler', 'downpipe', 'cables', 'lightbox', 'gun', 'crate', 'stool', 'dish', 'tank', 'fruit', 'bottles', 'steamer', 'bowl', 'tv', 'bench', 'chair', 'scaffold', 'railing', 'vending', 'battery', 'bags', 'cctv', 'plant-low', 'plant-tall', 'transformer', 'meter', 'hood'];
/** From here on nobody can tell. */
const NEAR = 8;
const parts = new Map<string, Part[]>();
const coming = new Map<string, Promise<void>>();

/** Gets every file the night needs. What each is made of stays here for whoever holds one, like a gun. */
export async function loadThings(props: readonly Prop[]): Promise<void> {
  const loader = modelLoader();
  const from = new URL('props/', document.baseURI).href;
  const files = [...new Set([...props.map((p) => p.file), ...WALLS])].flatMap((f) => (LIGHT.has(f) ? [f, `${f}-far`] : [f]));
  await Promise.all(files.map((file) => {
    if (!coming.has(file)) coming.set(file, (async () => {
      try {
        parts.set(file, partsOf((await loader.loadAsync(`${from}${file}.glb`)).scene));
      } catch (e) {
        console.warn(`The ${file} is missing.`, e);
      }
    })());
    return coming.get(file);
  }));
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
    if (!made.has(from)) made.set(from, skinOf(from, { value: new Color(0, 0, 0) }, { value: new Vector4(r, g, b, 0).multiplyScalar(from.emissiveIntensity) }, 0xffffff));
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

  /** Puts them where the map's list and its walls want them. */
  fill(props: readonly Prop[], things: Shape['things']): void {
    for (const { near, far } of this.batches) for (const m of [...near, ...far]) m.dispose();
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
        near: this.meshes(file, list.length), far: LIGHT.has(file) ? this.meshes(`${file}-far`, list.length) : [],
        spots: list.map((turn) => ({ ball: ball.clone().applyMatrix4(turn), turn })),
      };
    });
  }

  private meshes(file: string, many: number): InstancedMesh[] {
    return thing(file).map(({ shape, material }) => {
      const mesh = new InstancedMesh(shape, material, many);
      mesh.frustumCulled = false;
      this.group.add(mesh);
      return mesh;
    });
  }

  /** Draws what the camera can see: whole ones nearby, lighter ones farther off, and nothing smaller than a pixel. Without a camera's view, all of them. */
  update(eye: Vector3, seen: Frustum | null): void {
    for (const { near, far, spots } of this.batches) {
      let [a, b] = [0, 0];
      for (const { ball, turn } of spots) {
        const away = ball.center.distanceTo(eye) - ball.radius;
        if (seen && (away * 0.0008 > ball.radius || !seen.intersectsSphere(ball))) continue;
        if (far.length === 0 || away + ball.radius < NEAR) {
          for (const m of near) m.setMatrixAt(a, turn);
          a++;
        } else {
          for (const m of far) m.setMatrixAt(b, turn);
          b++;
        }
      }
      for (const [meshes, count] of [[near, a], [far, b]] as const) for (const m of meshes) {
        m.visible = count > 0;
        m.count = count;
        m.instanceMatrix.clearUpdateRanges();
        m.instanceMatrix.addUpdateRange(0, count * 16);
        m.instanceMatrix.needsUpdate = count > 0;
      }
    }
  }
}
