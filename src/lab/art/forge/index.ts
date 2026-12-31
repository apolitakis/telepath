import {
  BufferAttribute, BufferGeometry, ClampToEdgeWrapping, Color, Data3DTexture, FrontSide, DoubleSide, GLSL3, Group, InstancedMesh, LinearFilter, Matrix4, Mesh, NoColorSpace, PMREMGenerator, RGBFormat,
  RepeatWrapping, ShaderMaterial, TextureLoader, UnsignedInt5999Type, Vector2, Vector3, WebGLCubeRenderTarget, type IUniform, type Object3D, type Texture,
} from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import type { Art, Stage } from '../../art.ts';
import { Finish } from './finish.ts';
import { FILM, GLOW, PANE, SCREEN, SURFACE, VERTEX, WINDOW } from './glsl.ts';
import { Mirror } from './mirror.ts';
import { Person } from './people.ts';
import { loadProp, type Baked } from './props.ts';
import grips from './people/hold.json';
import { dome } from './umbrella.ts';
import { rain, steam } from './weather.ts';

const FILES = import.meta.glob<string>('./assets/*', { query: '?url', import: 'default', eager: true });
/** Props that only this corner needs lie beside it, so that the game doesn't download them. */
const prop = (file: string): string => FILES[`./assets/${file}.glb`] ?? `props/${file}.glb`;
const PEOPLE = import.meta.glob<string>('./people/*.glb', { query: '?url', import: 'default', eager: true });
const url = (name: string): string => {
  const u = FILES[`./assets/${name}`];
  if (!u) throw new Error(`No file ${name}`);
  return u;
};

type Range = [start: number, bytes: number];
interface Shape {
  /** 'static', or the prop it belongs to. */
  kind: string;
  base: string;
  thin: boolean;
  where: 'near' | 'far';
  count: number;
  faces: number;
  low: [number, number, number];
  scale: number;
  position: Range;
  normal: Range;
  uv: Range;
  tint: Range;
  light?: Range;
  index: Range;
}
interface Stuff { tile: string | null; tint: string; metal?: number; rough?: [number, number]; meters: number }
interface Lamp { at: [number, number, number]; axis: [number, number, number]; color: [number, number, number] }
interface Info {
  range: number;
  shapes: Shape[];
  props: Record<string, number[][]>;
  /** Props that have a file in public/props. */
  baked: string[];
  /** Where somebody stands, and their yaw. */
  people: Record<string, number[]>;
  stuff: Record<string, Stuff>;
  volumes: { low: number[]; high: number[]; size: [number, number, number] }[];
  lamps: Lamp[];
}

/** Built in Blender by script, lit by Cycles. See docs/NIGHT.md and tools/forge. */
export async function build({ renderer, scene, progress }: Stage): Promise<Art> {
  await MeshoptDecoder.ready;
  const names = Object.keys(FILES).length;
  let done = 0;
  const tick = <T>(v: T): T => (progress((++done / names) * 0.8), v);
  const loader = new TextureLoader();
  const sharp = renderer.capabilities.getMaxAnisotropy();
  const picture = async (name: string, repeat = true): Promise<Texture> => {
    const t = tick(await loader.loadAsync(url(name)));
    t.colorSpace = NoColorSpace;
    t.wrapS = t.wrapT = repeat ? RepeatWrapping : ClampToEdgeWrapping;
    t.anisotropy = Math.min(8, sharp);
    return t;
  };
  const [info, bin, volume] = await Promise.all([
    fetch(url('shapes.json')).then((r) => r.json() as Promise<Info>).then(tick),
    fetch(url('shapes.bin')).then((r) => r.arrayBuffer()).then(tick),
    fetch(url('volume.bin')).then((r) => r.arrayBuffer()).then(tick),
  ]);
  const tileNames = [...new Set(Object.values(info.stuff).map((s) => s.tile))].filter((t): t is string => !!t && t !== 'prints');
  const tiles = new Map<string, { color: Texture; relief: Texture }>();
  const [cloud, prints, rooms, film, light0, light1, light2] = await Promise.all([
    picture('cloud.webp'), picture('prints.webp', false), picture('rooms.webp', false), picture('film.webp', false), picture('light0.webp', false), picture('light1.webp', false), picture('light2.webp', false),
    ...tileNames.map(async (n) => {
      const [color, relief] = await Promise.all([picture(`${n}-color.webp`), picture(`${n}-relief.jpg`)]);
      tiles.set(n, { color, relief });
    }),
  ]) as Texture[];
  for (const t of [light0, light1, light2]) t.anisotropy = 2;

  const shared: Record<string, IUniform> = {
    time: { value: 0 }, inMirror: { value: true }, hazeMuch: { value: 0.0011 }, cloud: { value: cloud }, prints: { value: prints }, rooms: { value: rooms }, film: { value: film },
    light0: { value: light0 }, light1: { value: light1 }, light2: { value: light2 }, lightRange: { value: info.range },
    lampAt: { value: info.lamps.map((l) => new Vector3(...l.at)) }, lampColor: { value: info.lamps.map((l) => new Vector3(...l.color)) }, lampAxis: { value: info.lamps.map((l) => new Vector3(...l.axis)) },
    aroundStreet: { value: null }, aroundBar: { value: null }, aroundLobby: { value: null }, aroundHigh: { value: null },
    mirrorPicture: { value: null }, mirrorMatrix: { value: new Matrix4() },
  };
  let from = 0;
  info.volumes.forEach(({ low, high, size: [x, y, z] }, i) => {
    const count = x * y * z * 6;
    const t = new Data3DTexture(new Uint32Array(volume, from, count) as unknown as Uint8Array<ArrayBuffer>, x, y, z * 6);
    from += count * 4;
    t.format = RGBFormat;
    t.type = UnsignedInt5999Type;
    t.minFilter = t.magFilter = LinearFilter;
    t.needsUpdate = true;
    const s = 'AB'[i];
    shared[`volume${s}`] = { value: t };
    shared[`low${s}`] = { value: new Vector3(...low) };
    shared[`size${s}`] = { value: new Vector3(high[0] - low[0], high[1] - low[1], high[2] - low[2]) };
    shared[`count${s}`] = { value: new Vector3(x, y, z) };
  });
  const mirror = new Mirror();
  shared.mirrorMatrix.value = mirror.matrix;

  const pmrem = new PMREMGenerator(renderer);
  const black = new WebGLCubeRenderTarget(4).texture;
  for (const k of ['aroundStreet', 'aroundBar', 'aroundLobby', 'aroundHigh']) shared[k].value = black;

  const make = (fragmentShader: string, defines: Record<string, unknown>, uniforms: Record<string, IUniform> = {}, side: typeof FrontSide | typeof DoubleSide = FrontSide): ShaderMaterial =>
    new ShaderMaterial({ glslVersion: GLSL3, vertexShader: VERTEX, fragmentShader, defines, uniforms: { ...shared, ...uniforms }, side });
  const looks = new Map<string, ShaderMaterial>();
  const look = (base: string, thin: boolean): ShaderMaterial => {
    const key = `${base} ${thin}`;
    let m = looks.get(key);
    if (m) return m;
    if (base === 'home' || base === 'office') m = make(WINDOW, {}, { room: { value: base === 'office' ? new Vector3(6.4, 3.4, 6) : new Vector3(3, 2.5, 3.6) }, row: { value: base === 'office' ? 0 : 1 }, lit: { value: base === 'office' ? 0.42 : 0.46 } });
    else if (base === 'screen') m = make(SCREEN, {});
    else if (base === 'glow' || base === 'neon' || base === 'lit' || base === 'beacon') m = make(GLOW, { ...(base === 'lit' && { PRINTED: '' }), ...(base === 'neon' && { TUBE: '' }), ...(base === 'beacon' && { BEACON: '' }) });
    else if (base === 'pane' || base === 'lobbyglass') {
      m = make(PANE, {}, {}, DoubleSide);
      m.transparent = true;
      m.depthWrite = false;
    } else {
      const s = info.stuff[base];
      const tile = s.tile === 'prints' ? { color: prints, relief: tiles.get('cloth')!.relief } : s.tile ? tiles.get(s.tile)! : null;
      const wet = base === 'asphalt' || base === 'pavers';
      const c = new Color(`#${s.tint}`);
      m = make(SURFACE, {
        ...(tile && (s.tile === 'prints' ? { PRINT: '' } : { TILED: '' })), ...(thin && { THIN: '' }), ...(wet && { HEIGHT: '', WET: '' }), ...(base === 'asphalt' && { SURFACE_ROAD: '' }), ...(base === 'pavers' && { SURFACE_WALK: '' }),
      }, { tileColor: { value: tile?.color ?? null }, tileRelief: { value: tile?.relief ?? null }, meters: { value: s.meters }, own: { value: new Vector3(c.r, c.g, c.b) }, metal: { value: s.metal ?? 0 }, roughness: { value: new Vector2(...(s.rough ?? [1, 0])) } }, thin ? DoubleSide : FrontSide);
    }
    looks.set(key, m);
    return m;
  };

  const ownLook = (b: Baked): ShaderMaterial => {
    for (const t of Object.values(b.maps)) if (t) t.anisotropy = Math.min(8, sharp);
    return make(SURFACE, { BAKED: '', THIN: '', ...(b.maps.glow && { BAKED_GLOW: '' }) }, {
      bakedColor: { value: b.maps.color }, bakedNormal: { value: b.maps.normal }, bakedRest: { value: b.maps.rest }, bakedGlow: { value: b.maps.glow }, glowMuch: { value: b.glow }, meters: { value: 1 }, own: { value: new Vector3(1, 1, 1) }, roughness: { value: new Vector2(1, 0) },
    }, DoubleSide);
  };
  // Objects with pictures of their own come as files that any scene can use. From afar and in the mirror a lighter copy stands in.
  const baked = new Map<string, Promise<Baked>>();
  const NEAR = 16;
  const placing = Object.entries(info.props).flatMap(([name, places]) => {
    if (!info.baked.includes(name)) return [];
    return ['', '-far'].map(async (end) => {
      const file = name + end;
      if (!baked.has(file)) baked.set(file, loadProp(prop(file)));
      const b = await baked.get(file)!;
      const m = ownLook(b);
      const close = places.filter((p) => Math.hypot(p[12], p[13] - 2, p[14] + 3) < NEAR), away = places.filter((p) => !close.includes(p));
      // Layer 1 is for the player's eye alone, 2 for the mirror alone.
      for (const [some, layer] of (end ? [[close, 2], [away, 0]] : [[close, 1]]) as [number[][], number][]) {
        if (!some.length) continue;
        const mesh = new InstancedMesh(b.geometry, m, some.length);
        some.forEach((place, i) => mesh.setMatrixAt(i, new Matrix4().fromArray(place)));
        mesh.computeBoundingSphere();
        mesh.matrixAutoUpdate = false;
        mesh.layers.set(layer);
        scene.add(mesh);
      }
    });
  });
  const people: Person[] = [];
  const coming = Object.entries(info.people).map(async ([name, place], i) => {
    const [near, far] = await Promise.all([loadProp(PEOPLE[`./people/${name}.glb`]), loadProp(PEOPLE[`./people/${name}-far.glb`])]);
    const p = new Person(near, far, ownLook, place, i);
    scene.add(p.root);
    const grip = (grips as Record<string, { at: number[]; up: number[] }>)[name];
    if (grip) {
      const [frame, light] = await Promise.all([loadProp(prop('brolly')), loadProp(prop('brolly-far'))]);
      const it = new Group(), steel = new Mesh(frame.geometry, ownLook(frame)), low = new Mesh(light.geometry, ownLook(light));
      steel.layers.set(1);
      low.layers.set(2);
      const film = make(FILM, {}, {}, DoubleSide);
      film.transparent = true;
      film.depthWrite = false;
      const cover = new Mesh(dome(), film);
      cover.renderOrder = 3;
      it.add(steel, low, cover);
      p.hold(it, grip.at, grip.up);
    }
    p.update(0);
    people.push(p);
  });
  await Promise.all([...placing, ...coming]);

  const bytes = new Uint8Array(bin);
  const read = (count: number, size: number, [start, length]: Range, mode: 'ATTRIBUTES' | 'TRIANGLES'): Uint8Array<ArrayBuffer> => {
    const out = new Uint8Array(count * size);
    MeshoptDecoder.decodeGltfBuffer(out, count, size, bytes.subarray(start, start + length), mode);
    return out;
  };
  const underWater: Object3D[] = [];
  for (const s of info.shapes) {
    const g = new BufferGeometry();
    const index = new Uint32Array(read(s.faces * 3, 4, s.index, 'TRIANGLES').buffer);
    g.setIndex(new BufferAttribute(s.count < 65536 ? new Uint16Array(index) : index, 1));
    const q = new Uint16Array(read(s.count, 8, s.position, 'ATTRIBUTES').buffer);
    // Plain meters: they cost memory the card has, and spare every shader a detour.
    const p = new Float32Array(s.count * 3);
    for (let i = 0; i < s.count; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = s.low[k] + (q[i * 4 + k] / 65535) * s.scale;
    g.setAttribute('position', new BufferAttribute(p, 3));
    const n = new Int8Array(read(s.count, 4, s.normal, 'ATTRIBUTES').buffer);
    const n3 = new Int8Array(s.count * 4);
    n3.set(n);
    g.setAttribute('normal', new BufferAttribute(n3, 4, true));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(read(s.count, 8, s.uv, 'ATTRIBUTES').buffer), 2));
    g.setAttribute('tint', new BufferAttribute(read(s.count, 4, s.tint, 'ATTRIBUTES'), 4, true));
    if (s.light) g.setAttribute('light', new BufferAttribute(new Uint16Array(read(s.count, 4, s.light, 'ATTRIBUTES').buffer), 2, true));
    const m = look(s.base, s.thin);
    let mesh: Mesh;
    if (s.kind === 'static') mesh = new Mesh(g, m);
    else {
      const places = info.props[s.kind];
      const many = (mesh = new InstancedMesh(g, m, places.length));
      places.forEach((place, i) => many.setMatrixAt(i, new Matrix4().fromArray(place)));
      many.computeBoundingSphere();
    }
    mesh.matrixAutoUpdate = false;
    if (s.base === 'asphalt') underWater.push(mesh);
    if (m.transparent) mesh.renderOrder = 2;
    scene.add(mesh);
  }
  scene.background = null;
  scene.add(rain(shared), steam(shared));
  renderer.setClearColor(0x000000, 1);

  // Pictures of the surroundings, taken twice: the second time, what is mirrored has mirrors in it.
  progress(0.85);
  renderer.setClearColor(0x05050a, 1);
  const shoot = ([x, y, z]: [number, number, number]): Texture => pmrem.fromScene(scene, 0, 0.05, 900, { size: 256, position: new Vector3(x, y, z) }).texture;
  const eyes: Record<string, [number, number, number]> = { aroundStreet: [0.4, 2.2, -4], aroundBar: [-10.6, 1.6, -7], aroundLobby: [13, 2.2, -8], aroundHigh: [0, 24, -8] };
  const first = shoot(eyes.aroundStreet);
  shared.aroundStreet.value = shared.aroundHigh.value = first;
  const taken = Object.entries(eyes).map(([k, at]) => [k, shoot(at)] as const);
  for (const [k, t] of taken) shared[k].value = t;
  first.dispose();
  renderer.setClearColor(0x000000, 1);
  pmrem.dispose();
  progress(1);

  const finish = new Finish(shared);
  let camera: Stage['camera'] | null = null;
  return {
    update: (seconds, eye) => {
      shared.time.value = seconds;
      camera = eye;
      eye.layers.enable(1);
      for (const p of people) p.update(seconds);
    },
    draw: (seconds) => {
      if (!camera) return;
      shared.inMirror.value = true;
      shared.mirrorPicture.value = null;
      mirror.draw(renderer, scene, camera, underWater);
      shared.mirrorPicture.value = mirror.target.texture;
      shared.inMirror.value = false;
      finish.draw(renderer, scene, camera, seconds);
    },
    resize: (w, h2) => {
      mirror.resize(w, h2, 0.5);
      finish.resize(Math.round(w), Math.round(h2));
    },
    dispose: () => {
      finish.dispose();
      mirror.target.dispose();
      for (const o of scene.children) if (o instanceof Mesh) o.geometry.dispose();
      for (const m of looks.values()) m.dispose();
      for (const t of [cloud, prints, rooms, film, light0, light1, light2, ...[...tiles.values()].flatMap((t) => [t.color, t.relief])]) t.dispose();
    },
  };
}
