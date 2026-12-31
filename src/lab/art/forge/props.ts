import { NoColorSpace, type BufferGeometry, type Group, type Mesh, type MeshStandardMaterial, type SkinnedMesh, type Texture } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export interface Baked {
  geometry: BufferGeometry;
  maps: { color: Texture; normal: Texture; rest: Texture; glow: Texture | null };
  glow: number;
  /** For a person: the skinned shape, with its bones under `root`. */
  mesh: Mesh | SkinnedMesh;
  root: Group;
}

const loader = new GLTFLoader();

/** One object from public: its shape and its own pictures, for our own shaders. */
export async function loadProp(name: string): Promise<Baked> {
  const { scene } = await loader.loadAsync(`${name}.glb`);
  let mesh: Mesh | null = null;
  scene.traverse((o) => {
    if ((o as Mesh).isMesh) mesh ??= o as Mesh;
  });
  if (!mesh) throw new Error(`No shape in ${name}`);
  const found: Mesh = mesh, m = found.material as MeshStandardMaterial;
  const maps = { color: m.map!, normal: m.normalMap!, rest: m.roughnessMap!, glow: m.emissiveMap };
  for (const t of Object.values(maps)) if (t) t.colorSpace = NoColorSpace;
  return { geometry: found.geometry, maps, glow: m.emissiveIntensity, mesh: found, root: scene };
}
