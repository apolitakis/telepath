import { Color, Group, InstancedMesh, Matrix4, Mesh, Quaternion, Vector3, Vector4, type Material, type MeshStandardMaterial, type Object3D } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { PROPS, type Prop } from '../content/night.ts';
import { skinOf } from './real.ts';

interface Batch { near: InstancedMesh[]; far: InstancedMesh[]; spots: { at: Vector3; turn: Matrix4 }[] }

/** Things made after real ones, as files in public/props. Each file is drawn in one go, with its light version for the ones far away. */
export class Props {
  readonly group = new Group();
  private readonly batches: Batch[] = [];
  private readonly last = new Vector3(1e9, 0, 0);

  async load(): Promise<void> {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const from = new URL('props/', document.baseURI).href;
    const fetch = async (file: string): Promise<Object3D> => (await loader.loadAsync(`${from}${file}.glb`)).scene;
    const files = [...new Set(PROPS.map((p) => p.file))];
    await Promise.all(files.map(async (file) => {
      const spots = PROPS.filter((p) => p.file === file);
      const light = spots[0].light;
      const [near, far] = await Promise.all([fetch(file), light ? fetch(`${file}-far`) : null]);
      this.batches.push({
        near: this.meshes(near, spots.length), far: far ? this.meshes(far, spots.length) : [],
        spots: spots.map((p) => ({ at: new Vector3(...p.at), turn: place(p) })),
      });
    }));
  }

  private meshes(scene: Object3D, many: number): InstancedMesh[] {
    const out: InstancedMesh[] = [];
    scene.updateMatrixWorld(true);
    const made = new Map<Material, Material>();
    scene.traverse((m) => {
      if (!(m instanceof Mesh)) return;
      const from = m.material as MeshStandardMaterial;
      if (!made.has(from)) made.set(from, skinOf(from, { value: new Color(0, 0, 0) }, { value: new Vector4(1, 0.95, 0.85, 1) }, 0xffffff));
      const mesh = new InstancedMesh(m.geometry, made.get(from)!, many);
      mesh.frustumCulled = false;
      mesh.userData.own = m.matrixWorld.clone();
      this.group.add(mesh);
      out.push(mesh);
    });
    return out;
  }

  /** Sorts them by how far away they are, whenever you have gone a step. */
  update(eye: Vector3): void {
    if (eye.distanceTo(this.last) < 0.7) return;
    this.last.copy(eye);
    const m = new Matrix4();
    for (const { near, far, spots } of this.batches) {
      const close = far.length > 0 ? spots.filter((s) => s.at.distanceTo(eye) < 9) : spots;
      const rest = far.length > 0 ? spots.filter((s) => s.at.distanceTo(eye) >= 9) : [];
      for (const [list, meshes] of [[close, near], [rest, far]] as const) for (const mesh of meshes) {
        list.forEach((s, i) => mesh.setMatrixAt(i, m.multiplyMatrices(s.turn, mesh.userData.own as Matrix4)));
        mesh.count = list.length;
        mesh.instanceMatrix.needsUpdate = true;
      }
    }
  }
}

function place(p: Prop): Matrix4 {
  const size = p.size ?? 1;
  return new Matrix4().compose(new Vector3(...p.at), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), (p.turn * Math.PI) / 180), new Vector3(size, size, size));
}
