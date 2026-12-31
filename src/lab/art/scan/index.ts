import {
  CubeCamera, HalfFloatType, LinearMipmapLinearFilter, LinearFilter, Mesh, NoColorSpace, PMREMGenerator, RepeatWrapping, SphereGeometry, SRGBColorSpace,
  Texture, TextureLoader, Vector2, Vector3, WebGLCubeRenderTarget, type IUniform, type Material, type Object3D,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import type { Art, Stage } from '../../art.ts';
import { CORNER } from '../../corner.ts';
import { Wet } from '../../wet.ts';
import { parked, person, RELAXED, thing } from './people.ts';
import { type Plume, steam } from './steam.ts';
import { surface, type Look, type Shared } from './surface.ts';
import { glass, panes, screen, sky, towers } from './towers.ts';

const FILES = import.meta.glob<string>(['./assets/*', '!./assets/*.json'], { query: '?url', import: 'default', eager: true });

/** How each scan behaves. Size is what one picture covers in meters. */
const SCANS: Record<string, Partial<Look>> = {
  asphalt: { size: 2, rough: [0.85, 0.0], wet: 1, puddles: 0.47, bump: 1 },
  paving: { size: 1.8, rough: [0.8, 0.0], wet: 0.9, puddles: 0.40, streaks: 0.4, soot: 0.5 }, slabs: { size: 1.8, rough: [0.7, 0.0], wet: 0.9, puddles: 0.41, soot: 0.4 }, tactile: { size: 0.6, wet: 0.7, puddles: 0.36, soot: 0.6 },
  plaster: { size: 2.2, mix: true, streaks: 0.9, soot: 0.6 }, paint: { size: 2, mix: true, streaks: 1, soot: 0.65 }, concrete: { size: 1.7, mix: true, streaks: 1, soot: 0.6 }, cast: { size: 2.7, streaks: 0.8, soot: 0.5 },
  stone: { size: 1.2, rough: [0.75, 0], mix: true, streaks: 0.6, soot: 0.6, wet: 0.7, puddles: 0.2 }, tiles: { size: 0.6, streaks: 0.45, soot: 0.6 }, marble: { size: 2.4, rough: [1, 0] },
  steel: { size: 0.5, metal: 0.9, rough: [0.6, 0.12], soot: 0.4 }, sheet: { size: 0.8, metal: 0, rough: [0.8, 0.05], streaks: 0.9, soot: 0.6 }, plate: { size: 0.5, metal: 0.6, rough: [0.7, 0], soot: 0.5, wet: 0.6, puddles: 0.2 },
  rubber: { size: 0.4, rough: [0.8, 0], soot: 0.2 }, plastic: { size: 0.4, rough: [0.7, 0], soot: 0.25 }, weave: { size: 0.4 }, canvas: { size: 0.3 }, timber: { size: 1.1, rough: [0.7, 0], soot: 0.35 }, boards: { size: 1 }, rust: { size: 0.45, metal: 0.25, rough: [0.85, 0], streaks: 0.5, bump: 1.4 },
};

export async function build({ renderer, scene, progress }: Stage): Promise<Art> {
  const names = Object.keys(FILES);
  let done = 0;
  const step = <T>(x: T): T => (progress(++done / names.length), x);
  const loader = new TextureLoader();
  const sharp = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const pictures = new Map<string, Texture>();
  const load = async (file: string): Promise<void> => {
    const t = await loader.loadAsync(FILES[`./assets/${file}`]);
    const name = file.replace(/\.\w+$/, '');
    const plain = /(_n|_s|^grime|^light)$/.test(name) || name === 'grime' || name === 'light';
    t.colorSpace = plain ? NoColorSpace : SRGBColorSpace;
    t.wrapS = t.wrapT = RepeatWrapping;
    t.anisotropy = sharp;
    t.minFilter = LinearMipmapLinearFilter;
    if (name === 'light') [t.generateMipmaps, t.minFilter] = [false, LinearFilter];
    pictures.set(name, step(t));
  };
  const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [city] = await Promise.all([
    gltf.loadAsync(FILES['./assets/city.glb']).then(step),
    ...names.map((n) => n.slice('./assets/'.length)).filter((n) => /\.(webp|jpg)$/.test(n)).map(load),
  ]);

  const shared: Shared = { light: { value: pictures.get('light')! }, grime: { value: pictures.get('grime')! }, roomPicture: { value: pictures.get('rooms')! }, time: { value: 0 }, feet: { value: CORNER.people.map((p) => new Vector3(p.at[0], p.at[2], 0)) } };
  const cube = new WebGLCubeRenderTarget(512, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter });
  const uniforms: Record<string, IUniform> = {
    street: { value: null }, mirrorOn: { value: 0 }, grimePicture: shared.grime, roomPicture: shared.roomPicture, time: shared.time,
    facePicture: { value: pictures.get('face') ?? new Texture() }, faceGrid: { value: new Vector2(5, 5) }, faceFrames: { value: 25 },
  };
  const wet = new Wet(0);
  const signs = { color: pictures.get('signs') };
  const shell = new Map<string, Material>();
  const material = (key: string): Material => {
    const [name, where] = key.split('|');
    const lit = where === 'map' ? 'map' : where === 'far' ? 'far' : 'corners';
    const scan = (n: string): Partial<Look> => ({ color: pictures.get(n), normal: pictures.get(`${n}_n`), surface: pictures.get(`${n}_s`) });
    if (name === 'curtain') return towers(uniforms);
    if (name === 'pane') return panes(uniforms);
    if (name === 'screen') return screen(uniforms);
    if (name === 'glass') return glass(uniforms);
    if (name.startsWith('p_')) return surface(shared, { ...scan(name), own: true, cut: /fern|plant/.test(name), lit });
    if (name === 'neon' || name === 'glow') return surface(shared, { lit, glow: name === 'neon' ? 'neon' : 'lamp', rough: [0.2, 0] });
    if (name === 'print' || name === 'enamel') return surface(shared, { ...plain(signs.color!), lit, own: true, metal: 0, rough: [name === 'print' ? 1.1 : 0.4, 0], streaks: 0.5, soot: 0.3 });
    if (name === 'lightbox') return surface(shared, { ...plain(signs.color!), lit, own: true, metal: 0, glow: 'box', rough: [0.5, 0] });
    if (name === 'hung') return surface(shared, { ...plain(signs.color!), lit, own: true, metal: 0, glow: 'through', side: 2, rough: [1.4, 0] });
    if (name === 'gloss') return surface(shared, { lit, rough: [0.25, 0.02], soot: 0.1 });
    if (name === 'bags') return surface(shared, { ...scan('plastic'), size: 0.3, lit, tint: [1, 1, 1], rough: [0.4, 0.05], bump: 2 });
    if (name === 'reflect') return surface(shared, { lit, rough: [0.3, 0.1] });
    return surface(shared, { size: 1, ...scan(name), ...SCANS[name], lit });
  };
  const still: Object3D[] = [];
  city.scene.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    const key = (o.material as Material).name;
    if (!shell.has(key)) shell.set(key, material(key));
    o.material = shell.get(key)!;
    o.frustumCulled = false;
    if (key === 'asphalt|map') {
      const m = o.material;
      const id = m.customProgramCacheKey();
      wet.soak(m, 1);
      m.customProgramCacheKey = () => `${id} wet`;
      m.envMapIntensity = 0;
      wet.hide(o);
    }
    if (key.startsWith('glass')) o.renderOrder = 2;
    still.push(o);
  });
  scene.add(city.scene);
  const dome = new Mesh(new SphereGeometry(1200, 32, 16), sky(uniforms));
  dome.frustumCulled = false;
  scene.add(dome);

  const [guard, passer] = CORNER.people;
  const [taxi, covered, ...people] = await Promise.all([
    gltf.loadAsync(`${import.meta.env.BASE_URL}props/taxi.glb`).then((g) => parked(g.scene, [-2.45, 0, -16.5], 180)),
    gltf.loadAsync(FILES['./assets/covered.glb']).then((g) => parked(g.scene, [3.4, 0, -13.2], 2, 1)),
    person(gltf, `${import.meta.env.BASE_URL}people/guard.glb`, { at: guard.at, yaw: guard.yaw, pose: RELAXED }),
      person(gltf, `${import.meta.env.BASE_URL}people/passer.glb`, {
        at: passer.at, yaw: passer.yaw, pose: RELAXED, breath: 1.15, holds: { side: 'r', at: [-0.235, 1.16, 0.22], elbow: [-0.5, -1, -0.15], fingers: [0.35, 0.05, 0.9], lean: [0.07, 1, -0.10] },
      }),
    person(gltf, `${import.meta.env.BASE_URL}people/cook.glb`, { at: [-10.95, 0.15, -8.15], yaw: 82, pose: { ...RELAXED, lowerarm_l: [-46, -48, 0], lowerarm_r: [-52, 50, 0], neck_01: [14, 0, 0] } }),
  ]);
  people[1].hold(await thing(gltf, `${import.meta.env.BASE_URL}props/umbrella.glb`));
  for (const p of people) scene.add(p.root);
  scene.add(taxi, covered, steam([
    ...[-9, -8.2, -7.35].map((z): Plume => ({ at: [-14.05, 1.46, z], size: [1.5, 1.5], color: [0.55, 0.48, 0.38], much: 0.32 })),
    { at: [-9.35, 1.14, -8.3], size: [0.5, 0.55], color: [0.6, 0.42, 0.26], much: 0.4 }, { at: [-9.35, 1.14, -5.35], size: [0.5, 0.55], color: [0.6, 0.42, 0.26], much: 0.4 },
    { at: [1.9, 0, -6.8], size: [2.2, 2.6], color: [0.10, 0.15, 0.13], much: 0.38 }, { at: [-2.3, 0, -13], size: [3, 3.4], color: [0.24, 0.10, 0.10], much: 0.5 },
  ], shared.time));

  // One look around from the middle of the street, for everything that mirrors it.
  const around = new CubeCamera(0.1, 1400, cube);
  around.position.set(0, 4, -5);
  scene.add(around);
  const tone = renderer.toneMapping;
  renderer.toneMapping = 0;
  around.update(renderer, scene);
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromCubemap(cube.texture).texture;
  renderer.toneMapping = tone;
  uniforms.street.value = cube.texture;
  uniforms.mirrorOn.value = 1;
  scene.remove(around);

  return {
    update(seconds, camera) {
      shared.time.value = seconds;
      for (const p of people) p.update(seconds);
      wet.draw(renderer, scene, camera);
    },
    resize: (w, h) => wet.resize(w, h),
    dispose() {
      for (const t of pictures.values()) t.dispose();
      for (const m of shell.values()) m.dispose();
      for (const o of still) (o as Mesh).geometry.dispose();
      cube.dispose();
      pmrem.dispose();
    },
  };
}

const flat = new Map<Texture, Partial<Look>>();
/** A picture alone, with an even surface. */
function plain(color: Texture): Partial<Look> {
  if (!flat.has(color)) {
    const one = (r: number, g: number, b: number): Texture => {
      const c = document.createElement('canvas');
      c.width = c.height = 1;
      const x = c.getContext('2d')!;
      x.fillStyle = `rgb(${r},${g},${b})`;
      x.fillRect(0, 0, 1, 1);
      const t = new Texture(c);
      t.needsUpdate = true;
      return t;
    };
    flat.set(color, { color, normal: one(128, 128, 255), surface: one(255, 150, 255) });
  }
  return flat.get(color)!;
}
