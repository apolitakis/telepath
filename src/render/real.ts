import {
  Bone, Box3, BufferAttribute, BufferGeometry, Color, DataArrayTexture, DoubleSide, FrontSide, Group, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, NoColorSpace, Quaternion, RepeatWrapping,
  ShaderMaterial, SkinnedMesh, SRGBColorSpace, Texture, Vector3, Vector4, type MeshStandardMaterial, type Object3D, type Skeleton, type WebGLRenderer,
} from 'three';
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';
import { flat } from './block.ts';
import { Bones } from './bones.ts';
import { eased, peeking } from './eased.ts';
import { B, type JOINTS } from './figures.ts';
import { arriving, modelLoader } from './files.ts';
import { GRAIN } from './grain.ts';
import { LIGHT_PARS, shared, sharedBlock } from './light.ts';
import { SHAPED } from './shaped.ts';
import { Tails } from './tails.ts';
import { thing } from './things.ts';
import type { Zone } from '../sim/guns.ts';
import { Wounds, WOUNDS, WOUNDS_VERTEX, type Mark } from './wounds.ts';

type Triple = [number, number, number];
export type Joints = { [K in keyof typeof JOINTS]: Triple };

/** One scanned person as a file: everything twice, for up close and for far away, on the same bones. */
interface Model {
  near: SkinnedMesh[];
  far: SkinnedMesh[];
  /** The far one with nothing but its outline, for shadows: one piece for each skeleton in the file. */
  outlines: Outline[];
  /** The far one as the picture draws it, again one piece for each skeleton, and the pictures of all its parts. Missing where a browser couldn't stack them. */
  wholes: { pieces: Whole[]; stacks: Stacks } | null;
  /** Bones, parents first, with where they sit on their parent. */
  bones: { name: string; parent: number; at: Vector3 }[];
  /** Where the bones are from the ground, in the file. */
  lay: Map<string, Vector3>;
  scale: number;
  joints: Joints;
  /** How high and far ahead the eyes are, in the game's own space. */
  eyes: Vector3;
}

/** Everything of a body that hangs on one skeleton, as one shape: the hair first, then the body, then the helmet, so that any of the ways it is worn is one run of triangles. */
interface Outline { shape: BufferGeometry; from: SkinnedMesh; runs: Run[] }
/** Where a weight's triangles start in a shape, and how many of them are hair, body and helmet. */
interface Run { start: number; hair: number; body: number; helmet: number }
/** Where a whole body's triangles lie for each way it is worn: with its hair, with neither hair nor helmet, and with its helmet. */
interface Worn { hairy: Span; bare: Span; hatted: Span }
interface Span { start: number; count: number }
/** Meters up to which a body's shadow has all its triangles. Up close it falls on the body itself, where a missing fold would show. */
const WHOLE_SHADE = 12;

/** The parts of a file by the skeleton they hang on, and in each of those the hair, the body and the helmet. */
function bySkeleton(far: readonly SkinnedMesh[]): SkinnedMesh[][][] {
  const sets: SkinnedMesh[][] = [];
  for (const m of far) {
    const set = sets.find(([first]) => first.skeleton === m.skeleton && first.bindMatrix.equals(m.bindMatrix));
    if (set) set.push(m);
    else sets.push([m]);
  }
  return sets.map((set) => ['hair', 'body', 'helmet'].map((part) => set.filter((m) => m.userData.part === part)));
}

/** As many parts as one piece of a body may have. */
export const PARTS = 12;
/** How wide the pictures in a stack are. Finer ones go into a stack of twice that, whose layers count from 64. */
const SIDE = 512;
/** Meters from which on a body is drawn lighter, and lighter still. Each step strays less than a pixel from the one before, on a screen 4,000 pixels wide. */
const LIGHTER = [20, 45];
/** Whether far bodies and their shadows are drawn lighter. The view sets it from Character Detail, and it is off as the game starts. */
export const lighter = { on: false };
/** What share of its triangles each weight keeps at most, and how far it may stray, as a share of the body's size. */
const WEIGHTS = [[1, 0], [0.3, 0.004], [0.1, 0.012]];

export interface Stacks { maps: DataArrayTexture; reliefs: DataArrayTexture; mapsBig: DataArrayTexture; reliefsBig: DataArrayTexture; reliefsOdd: DataArrayTexture }
/** What a layer's number says besides its place in a stack: the fine stack, the stack of another size, or a picture of half the side laid four times. */
const [FINE, ODD, HALF] = [64, 128, 192];
/**
 * A far body in one piece: ten parts were ten draws, three times a frame, and a street has ninety people. Every corner says which part it belongs
 * to, and the shader looks up what that part is made of. The triangles are there in three weights, each with hair, body and helmet in that order.
 */
export interface Whole {
  shape: BufferGeometry;
  from: SkinnedMesh;
  runs: Worn[];
  /** Every part but the hair, and where its triangles lie at full weight, in the order of the file. */
  laid: { m: SkinnedMesh; start: number; count: number }[];
  parts: { paint: MeshStandardMaterial; most: Color }[];
  /** For each part: roughness, metal, where its picture is cut away, and 1 for skin, 2 for hair, 4 for what a bullet marks, 8 for one side only. */
  looks: Vector4[];
  /** For each part, the layers of its color, relief, roughness and glow, or -1. */
  layers: Vector4[];
  toRest: Matrix4;
}

/**
 * Copies pictures into one stack. Each stays as it is, so a far body looks exactly as its ten parts did: one of half the side lies in its layer four
 * times and is read at half the scale, which gives every mip level the same texels. Only a size no stack has is brought to the stack's size.
 */
async function stackOf(renderer: WebGLRenderer, pictures: readonly Texture[], side: number, colors: boolean): Promise<DataArrayTexture> {
  const stack = new DataArrayTexture(null, side, side, Math.max(1, pictures.length));
  stack.colorSpace = colors ? SRGBColorSpace : NoColorSpace;
  stack.minFilter = LinearMipmapLinearFilter;
  stack.magFilter = LinearFilter;
  stack.wrapS = stack.wrapT = RepeatWrapping;
  stack.generateMipmaps = true;
  // There is room to make, and nothing to send yet.
  stack.source.dataReady = false;
  stack.needsUpdate = true;
  renderer.initTexture(stack);
  for (const [layer, from] of pictures.entries()) {
    const image = from.image as ImageBitmap;
    const fits = image.width === side && image.height === side;
    if (image.width * 2 === side && image.height * 2 === side) {
      for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) renderer.copyTextureToTexture(from, stack, null, new Vector3(x * image.width, y * image.height, layer));
      continue;
    }
    const fitted = fits ? from : new Texture(await createImageBitmap(image, { resizeWidth: side, resizeHeight: side, resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));
    renderer.copyTextureToTexture(fitted, stack, null, new Vector3(0, 0, layer));
    if (!fits) (fitted.image as ImageBitmap).close();
  }
  return stack;
}

async function wholesOf(renderer: WebGLRenderer, far: readonly SkinnedMesh[], lay: ReadonlyMap<string, Vector3>): Promise<Model['wholes']> {
  const lists = { maps: [] as Texture[], reliefs: [] as Texture[], mapsBig: [] as Texture[], reliefsBig: [] as Texture[], reliefsOdd: [] as Texture[] };
  // The first size that is neither the stack's nor half of it gets a stack of its own. Only reliefs come in one, and the shader has room for one more stack.
  let odd = 0;
  const layerOf = (t: Texture | null, colors: boolean): number => {
    if (!t) return -1;
    const { width } = t.image as ImageBitmap;
    const fine = width > SIDE;
    const half = !fine && !colors && width * 2 === SIDE;
    if (!fine && !colors && !half && width !== SIDE && (odd === 0 || odd === width)) odd = width;
    const other = !fine && !colors && odd === width;
    const list = other ? lists.reliefsOdd : lists[`${colors ? 'maps' : 'reliefs'}${fine ? 'Big' : ''}`];
    const at = list.includes(t) ? list.indexOf(t) : list.push(t) - 1;
    if (at >= FINE) throw new Error(`A stack of ${at + 1} pictures, and a layer's number has room for ${FINE}.`);
    return at + (fine ? FINE : other ? ODD : half ? HALF : 0);
  };
  const pieces = bySkeleton(far).map((order): Whole => {
    const all = order.flat();
    if (all.length > PARTS) throw new Error(`A body of ${all.length} parts, and a piece holds ${PARTS}.`);
    const corners = all.reduce((sum, m) => sum + m.geometry.getAttribute('position').count, 0);
    const [places, normals, uvs, weights, softs, whose] = [3, 3, 2, 4, 1, 1].map((n) => new Float32Array(corners * n));
    const joints = new Uint16Array(corners * 4);
    let at = 0;
    let part = 0;
    const each: { m: SkinnedMesh; own: number[] }[] = [];
    const full = order.map((list) => {
      const index: number[] = [];
      for (const m of list) {
        const own: number[] = [];
        each.push({ m, own });
        const g = m.geometry;
        const [p, n, u, b, w, c] = ['position', 'normal', 'uv', 'skinIndex', 'skinWeight', 'color'].map((name) => g.getAttribute(name) as BufferAttribute | undefined);
        for (let i = 0; i < p!.count; i++) {
          const k = at + i;
          for (let j = 0; j < 3; j++) {
            places[k * 3 + j] = p!.getComponent(i, j);
            normals[k * 3 + j] = n!.getComponent(i, j);
          }
          for (let j = 0; j < 2; j++) uvs[k * 2 + j] = u!.getComponent(i, j);
          for (let j = 0; j < 4; j++) {
            joints[k * 4 + j] = b!.getComponent(i, j);
            weights[k * 4 + j] = w!.getComponent(i, j);
          }
          softs[k] = c && (m.material as MeshStandardMaterial).vertexColors ? c.getComponent(i, 1) : 1;
          whose[k] = part;
        }
        for (let i = 0; i < g.index!.count; i++) own.push(g.index!.getX(i) + at);
        for (const i of own) index.push(i);
        at += p!.count;
        part++;
      }
      return index;
    });
    const index: number[] = [];
    // At full weight the triangles lie in the order of the file, which is the order its parts were drawn in one by one. Far away two
    // layers a hair apart come to the same depth, and there the later one shows.
    const filed = each.toSorted((a, b) => far.indexOf(a.m) - far.indexOf(b.m));
    const laid: Whole['laid'] = [];
    const without = (...parts: string[]): Span => {
      const start = index.length;
      for (const { m, own } of filed) if (!parts.includes(m.userData.part as string)) {
        if (parts.length === 1 && parts[0] === 'hair') laid.push({ m, start: index.length, count: own.length });
        for (const i of own) index.push(i);
      }
      return { start, count: index.length - start };
    };
    const hatted = without('hair');
    const bare = full[2].length ? without('hair', 'helmet') : hatted;
    const whole: Worn = { bare, hairy: full[0].length ? without('helmet') : bare, hatted };
    const runs = WEIGHTS.map(([share, off]): Worn => {
      if (share === 1) return whole;
      const start = index.length;
      const [hair, body, helmet] = full.map((list) => {
        const kept = list.length === 0 ? list : MeshoptSimplifier.simplify(Uint32Array.from(list), places, 3, Math.max(3, Math.floor((list.length / 3) * share) * 3), off)[0];
        for (const i of kept) index.push(i);
        return kept.length;
      });
      return { hairy: { start, count: hair + body }, bare: { start: start + hair, count: body }, hatted: { start: start + hair, count: body + helmet } };
    });
    const shape = new BufferGeometry();
    for (const [name, list, n] of [['position', places, 3], ['normal', normals, 3], ['uv', uvs, 2], ['skinIndex', joints, 4], ['skinWeight', weights, 4], ['soft', softs, 1], ['part', whose, 1]] as const) shape.setAttribute(name, new BufferAttribute(list, n));
    shape.setIndex(index);
    const [first] = all;
    const lead = first.skeleton.bones.findIndex((b) => lay.has(b.name));
    const { x, y, z } = lay.get(first.skeleton.bones[lead]?.name) ?? new Vector3();
    return {
      shape, from: first, runs, laid,
      parts: all.map((m) => ({ paint: m.material as MeshStandardMaterial, most: m.userData.most as Color })),
      looks: all.map((m) => {
        // The cut is the number a part drawn alone has in its shader, which is written with two decimals.
        const paint = m.material as MeshStandardMaterial;
        const hair = paint.name.startsWith('hair');
        return new Vector4(paint.roughness, paint.metalness, Number(paint.alphaTest.toFixed(2)), (paint.name === 'skin' ? 1 : 0) + (hair ? 2 : 4) + (paint.side === DoubleSide ? 0 : 8));
      }),
      layers: all.map((m) => {
        const paint = m.material as MeshStandardMaterial;
        return new Vector4(layerOf(paint.map, true), layerOf(paint.normalMap, false), layerOf(paint.roughnessMap, false), layerOf(paint.emissiveMap, true));
      }),
      toRest: new Matrix4().makeTranslation(x, y, z).multiply(first.skeleton.boneInverses[lead] ?? new Matrix4()).multiply(first.bindMatrix),
    };
  });
  const [maps, reliefs, mapsBig, reliefsBig, reliefsOdd] = await Promise.all([
    stackOf(renderer, lists.maps, SIDE, true), stackOf(renderer, lists.reliefs, SIDE, false), stackOf(renderer, lists.mapsBig, SIDE * 2, true), stackOf(renderer, lists.reliefsBig, SIDE * 2, false),
    stackOf(renderer, lists.reliefsOdd, odd || 4, false),
  ]);
  return { pieces, stacks: { maps, reliefs, mapsBig, reliefsBig, reliefsOdd } };
}

function outlinesOf(far: readonly SkinnedMesh[]): Outline[] {
  return bySkeleton(far).map((order) => {
    const set = order.flat();
    const corners = set.reduce((sum, m) => sum + m.geometry.getAttribute('position').count, 0);
    const [places, bones, weights] = [new Float32Array(corners * 3), new Uint16Array(corners * 4), new Float32Array(corners * 4)];
    let at = 0;
    const full = order.map((list) => {
      const index: number[] = [];
      for (const m of list) {
        const g = m.geometry;
        const [p, b, w] = [g.getAttribute('position'), g.getAttribute('skinIndex'), g.getAttribute('skinWeight')];
        for (let i = 0; i < p.count; i++) {
          for (let k = 0; k < 3; k++) places[(at + i) * 3 + k] = p.getComponent(i, k);
          for (let k = 0; k < 4; k++) {
            bones[(at + i) * 4 + k] = b.getComponent(i, k);
            weights[(at + i) * 4 + k] = w.getComponent(i, k);
          }
        }
        for (let i = 0; i < g.index!.count; i++) index.push(g.index!.getX(i) + at);
        at += p.count;
      }
      return index;
    });
    // A shadow is a few centimeters to the pixel. Past the nearest bodies, each part keeps a sixth of its triangles, none of them more than a hundredth of the body's size from where it was.
    const light = full.map((index) => (index.length ? [...MeshoptSimplifier.simplify(Uint32Array.from(index), places, 3, Math.max(3, Math.floor(index.length / 18) * 3), 0.01)[0]] : index));
    const runs = [full, light].map((parts, i): Run => ({ start: i === 0 ? 0 : full.flat().length, hair: parts[0].length, body: parts[1].length, helmet: parts[2].length }));
    const shape = new BufferGeometry();
    shape.setAttribute('position', new BufferAttribute(places, 3));
    shape.setAttribute('skinIndex', new BufferAttribute(bones, 4));
    shape.setAttribute('skinWeight', new BufferAttribute(weights, 4));
    shape.setIndex([...full.flat(), ...light.flat()]);
    return { shape, from: set[0], runs };
  });
}

/** Which file plays which kind, and the paints its coat can have. White leaves the scan as it is. */
const CAST: Record<string, { files: string[]; coats: number[] }> = {
  guard: { files: ['guard'], coats: [0xffffff] },
  officer: { files: ['officer'], coats: [0xffffff] },
  // The same armor in the olive of their vehicles.
  crew: { files: ['guard'], coats: [0x8f9678] },
  // The player, as seen from outside. The coat's tails hang on bones of their own: tail_fl_01 and on.
  you: { files: ['you'], coats: [0xffffff] },
  bystander: { files: ['passer', 'clerk', 'courier', 'cook'], coats: [0xffffff, 0x8f9aa8, 0xb8a58c, 0x9c6f6a] },
  // Their heads are covered by what makes them who they are: see `gear` in figures.ts.
  listener: { files: ['clerk'], coats: [0x9fb4c4] },
  chorus: { files: ['passer'], coats: [0x7d7f8c] },
};
const models = new Map<string, Model>();
let coming: Promise<void> | null = null;

export function loadPeople(renderer: WebGLRenderer): Promise<void> {
  return (coming ??= (async () => {
    const loader = modelLoader();
    const from = new URL('people/', document.baseURI).href;
    await Promise.all([...new Set(Object.values(CAST).flatMap((c) => c.files))].map(async (file) => {
      const [near, far] = await arriving.of(Promise.all([loader.loadAsync(`${from}${file}.glb`), loader.loadAsync(`${from}${file}-far.glb`), MeshoptSimplifier.ready]), 3);
      const model = modelOf(near.scene, far.scene);
      model.wholes = await wholesOf(renderer, model.far, model.lay).catch((e: unknown) => {
        console.warn(`The far ${file} stays in its parts.`, e);
        return null;
      });
      models.set(file, model);
    }));
  })().catch((e: unknown) => console.warn('Some models are missing, so simpler ones stand in.', e)));
}

const numbers = (g: BufferGeometry, name: string, n: number): Float32Array => {
  const a = g.getAttribute(name);
  return Float32Array.from({ length: a.count * n }, (_, i) => a.getComponent(Math.floor(i / n), i % n));
};

/** Lets a sleeve pull at the coat over a hand's width instead of at one row of stitches. */
function ease(m: SkinnedMesh): void {
  const g = m.geometry;
  if (!g.index) return;
  const cloth = eased({ place: numbers(g, 'position', 3), index: g.index.array, bones: numbers(g, 'skinIndex', 4), pulls: numbers(g, 'skinWeight', 4) }, (bone) => /arm_|hand_/.test(m.skeleton.bones[bone].name));
  if (!cloth) return;
  g.setAttribute('skinIndex', new BufferAttribute(cloth.bones, 4));
  g.setAttribute('skinWeight', new BufferAttribute(cloth.pulls, 4));
}

/** Takes the shirt out from under the coat. */
function bare(parts: SkinnedMesh[]): void {
  const of = (name: string): SkinnedMesh | undefined => parts.find((m) => (m.material as MeshStandardMaterial).name === name);
  const [coat, shirt] = [of('coat'), of('knit')];
  if (!coat?.geometry.index || !shirt?.geometry.index) return;
  // Each part is packed into a box of its own. Its first bone says where that was.
  const placed = (m: SkinnedMesh): Float32Array => {
    const list = numbers(m.geometry, 'position', 3);
    const turn = m.skeleton.boneInverses[0].clone().multiply(m.bindMatrix);
    const p = new Vector3();
    for (let i = 0; i < list.length; i += 3) p.fromArray(list, i).applyMatrix4(turn).toArray(list, i);
    return list;
  };
  const left = peeking({ place: placed(shirt), face: numbers(shirt.geometry, 'normal', 3), index: shirt.geometry.index.array }, { place: placed(coat), index: coat.geometry.index.array });
  shirt.geometry.setIndex(left);
}

function modelOf(near: Object3D, far: Object3D): Model {
  const meshes = (o: Object3D): SkinnedMesh[] => {
    const out: SkinnedMesh[] = [];
    o.traverse((m) => {
      if (!(m instanceof SkinnedMesh)) return;
      // What can be taken off is its own part of the file.
      m.userData.part = [m.name, m.parent?.name ?? ''].map((n) => /^(helmet|hair)/.exec(n)?.[1]).find(Boolean) ?? ((m.material as MeshStandardMaterial).name === 'hair' ? 'hair' : 'body');
      // Corners hold how open they lie, times the paint of the cloth.
      const c = m.geometry.getAttribute('color');
      const most = [1e-4, 1e-4, 1e-4];
      if (c) for (let i = 0; i < c.count; i++) for (let k = 0; k < 3; k++) most[k] = Math.max(most[k], c.getComponent(i, k));
      m.userData.most = c ? new Color(...most as Triple) : new Color(1, 1, 1);
      m.userData.eyes = (m.material as MeshStandardMaterial).name === 'eyes';
      if (/^(coat|cloth)$/.test((m.material as MeshStandardMaterial).name)) ease(m);
      out.push(m);
    });
    bare(out);
    return out;
  };
  const bones: Model['bones'] = [];
  const lay = new Map<string, Vector3>();
  const walk = (o: Object3D, parent: number, from: Vector3): void => {
    if ((o as Bone).isBone) {
      const at = from.clone().add(o.position);
      lay.set(o.name, at);
      parent = bones.push({ name: o.name, parent, at: o.position.clone() }) - 1;
      from = at;
    }
    for (const c of o.children) walk(c, parent, from);
  };
  walk(near, -1, new Vector3());
  // Everybody is drawn as tall as the figure of the rules, whose head sits 1.5 m up.
  const scale = 1.5 / lay.get('head')!.y;
  // The file looks toward +z, the game's figures toward -z.
  const at = (name: string): Triple => {
    const p = lay.get(name)!;
    return [-p.x * scale, p.y * scale, -p.z * scale];
  };
  const joints: Joints = {
    hips: at('pelvis'), spine: at('spine_01'), chest: at('spine_03'), head: at('head'), shoulder: at('upperarm_r'), elbow: at('lowerarm_r'), wrist: at('hand_r'), hip: at('thigh_r'), knee: at('calf_r'), ankle: at('foot_r'),
  };
  const light = meshes(far);
  const eyes = new Vector3(0, 1.62, -0.1);
  const pair = light.find((m) => m.userData.eyes);
  if (pair) {
    // Places in the file only mean something through the bones that carry them.
    const { bones: own, boneInverses } = pair.skeleton;
    const i = own.findIndex((o) => o.name === 'head');
    const head = lay.get('head')!;
    const box = new Box3().setFromBufferAttribute(pair.geometry.getAttribute('position') as BufferAttribute).applyMatrix4(new Matrix4().makeTranslation(head.x, head.y, head.z).multiply(boneInverses[i]));
    eyes.set(0, ((box.min.y + box.max.y) / 2) * scale, -box.max.z * scale);
  }
  return { near: meshes(near), far: light, outlines: outlinesOf(light), wholes: null, bones, lay, scale, joints, eyes };
}

export function realOf(kind: string, id: number): { model: Model; coat: number } | null {
  const c = CAST[kind];
  const model = c && models.get(c.files[id % c.files.length]);
  return model ? { model, coat: c.coats[Math.floor(id / c.files.length) % c.coats.length] } : null;
}

const [q1, q2] = [new Quaternion(), new Quaternion()];
/** Turns something said about the figure into what it is for the file, which looks the other way. */
const about = (q: Quaternion): Quaternion => q.set(-q.x, q.y, -q.z, q.w);
const turned = (d: Vector3): Vector3 => new Vector3(-d.x, d.y, -d.z);
const basis = (f: Vector3, u: Vector3): Quaternion => {
  const x = f.clone().normalize();
  const y = u.clone().addScaledVector(x, -u.dot(x)).normalize();
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, new Vector3().crossVectors(x, y)));
};
/** Which bone of the figure each bone of the file follows. */
const FOLLOW: Record<string, number> = {
  pelvis: B.hips, spine_01: B.spine, spine_02: B.spine, spine_03: B.chest, clavicle_l: B.chest, clavicle_r: B.chest, neck_01: B.chest, head: B.head, upperarm_l: B.armL, upperarm_r: B.armR, lowerarm_l: B.foreL, lowerarm_r: B.foreR,
  hand_l: B.foreL, hand_r: B.foreR, thigh_l: B.thighL, thigh_r: B.thighR, calf_l: B.shinL, calf_r: B.shinR, foot_l: B.footL, foot_r: B.footR, ball_l: B.footL, ball_r: B.footR,
};

/** A scanned person who does what a figure's bones do. */
export class Real {
  readonly group = new Group();
  readonly shade = new Group();
  readonly struck = { value: new Color(0, 0, 0) };
  /** What the visor shows, or for a face without one, nothing. */
  readonly visor = { value: new Vector4(1, 0.55, 0.2, 1) };
  /** The phone in their hand, and whether it's on. It lights whoever reads it. */
  readonly screen = { value: new Vector4(0, 0, 0, 0) };
  /** What bullets did to them. */
  readonly wounds = new Wounds();
  private readonly bones: Bone[];
  private readonly turns: Quaternion[];
  private readonly byName: ReadonlyMap<string, Bone>;
  private readonly model: Model;
  private readonly hood: boolean;
  private readonly shades: { mesh: SkinnedMesh; of: Outline }[];
  private readonly meshes: { near: SkinnedMesh[]; far: SkinnedMesh[] };
  private readonly wholes: { mesh: SkinnedMesh; of: Whole }[];
  /** The same bodies in as many draws as the order of the file asks for. */
  private readonly runs: { mesh: SkinnedMesh; helmet: boolean }[];
  /** The way each hand rests, to turn it from. */
  private readonly palms: Record<'l' | 'r', Quaternion>;
  /** The tails of a long coat, for whoever wears one. */
  readonly tails: Tails | null;

  constructor({ model, coat }: { model: Model; coat: number }, armed: boolean, hood: boolean) {
    this.model = model;
    this.hood = hood;
    this.bones = model.bones.map(({ name, at }) => {
      const b = new Bone();
      b.name = name;
      b.position.copy(at);
      return b;
    });
    model.bones.forEach(({ parent }, i) => (parent < 0 ? this.group : this.bones[parent]).add(this.bones[i]));
    this.turns = this.bones.map(() => new Quaternion());
    this.tails = Tails.of((name) => {
      const at = model.lay.get(name);
      return at ? turned(at).multiplyScalar(model.scale) : null;
    });
    this.byName = new Map(this.bones.map((b) => [b.name, b]));
    for (const g of [this.group, this.shade]) {
      g.rotation.y = Math.PI;
      g.scale.setScalar(model.scale);
    }
    const { byName } = this;
    // Parts of one body that hang on the same bones share them.
    const hung = new Map<Skeleton, Bones>();
    const hang = (mesh: SkinnedMesh, m: SkinnedMesh): SkinnedMesh => {
      mesh.frustumCulled = false;
      const bones = hung.get(m.skeleton) ?? new Bones(m.skeleton.bones.map((b) => byName.get(b.name)!), m.skeleton.boneInverses);
      hung.set(m.skeleton, bones);
      mesh.bind(bones, m.bindMatrix);
      return mesh;
    };
    const dress = (from: SkinnedMesh[]): SkinnedMesh[] => from.map((m) => {
      // Each part of the file has numbers of its own. Through its bones they become places on the body at rest.
      const lead = m.skeleton.bones.findIndex((b) => model.lay.has(b.name));
      const { x, y, z } = model.lay.get(m.skeleton.bones[lead]?.name) ?? v1.set(0, 0, 0);
      const toRest = new Matrix4().makeTranslation(x, y, z).multiply(m.skeleton.boneInverses[lead] ?? new Matrix4()).multiply(m.bindMatrix);
      const mesh = hang(new SkinnedMesh(m.geometry, skinOf(m.material as MeshStandardMaterial, this.struck, this.visor, coat, m.userData.most as Color, this.screen, { by: this.wounds, toRest })), m);
      mesh.userData.part = m.userData.part as string;
      this.group.add(mesh);
      return mesh;
    });
    // A piece is one draw. Which run of its triangles is drawn belongs to this body, so the shape is its own and only the numbers are shared.
    const own = (from: BufferGeometry): BufferGeometry => {
      const shape = new BufferGeometry();
      for (const [name, a] of Object.entries(from.attributes)) shape.setAttribute(name, a);
      shape.setIndex(from.index);
      return shape;
    };
    const { wholes } = model;
    const near = dress(model.near);
    this.wholes = (wholes?.pieces ?? []).map((of) => {
      const mesh = hang(new SkinnedMesh(own(of.shape), wholeOf(wholes!.stacks, of, this.struck, this.visor, coat, this.screen, this.wounds)), of.from);
      this.group.add(mesh);
      return { mesh, of };
    });
    // Unless Character Detail is Low, a far body is drawn in the order of its file, as its parts were one by one: each run of parts
    // that follow each other is one draw, and hair stays a part of its own between them. Hair in the whole's shader is the same
    // arithmetic in another order, which moves a few pixels of its shine, and another order of draws moves a few where layers meet.
    const hairs: SkinnedMesh[] = [];
    this.runs = [];
    const run = { of: null as Whole | null, helmet: false, start: 0, count: 0 };
    const end = (): void => {
      if (!run.of) return;
      const mesh = hang(new SkinnedMesh(own(run.of.shape), wholeOf(wholes!.stacks, run.of, this.struck, this.visor, coat, this.screen, this.wounds)), run.of.from);
      mesh.geometry.setDrawRange(run.start, run.count);
      this.group.add(mesh);
      this.runs.push({ mesh, helmet: run.helmet });
      run.of = null;
    };
    for (const m of wholes ? model.far : []) {
      if (m.userData.part === 'hair') {
        end();
        hairs.push(...dress([m]));
        continue;
      }
      const of = wholes!.pieces.find((piece) => piece.laid.some((l) => l.m === m))!;
      const at = of.laid.find((l) => l.m === m)!;
      const helmet = m.userData.part === 'helmet';
      if (run.of === of && run.helmet === helmet && run.start + run.count === at.start) run.count += at.count;
      else {
        end();
        Object.assign(run, { of, helmet, start: at.start, count: at.count });
      }
    }
    end();
    this.meshes = { near, far: wholes ? hairs : dress(model.far) };
    this.shades = model.outlines.map((of) => {
      const mesh = hang(new SkinnedMesh(own(of.shape), flat), of.from);
      this.shade.add(mesh);
      return { mesh, of };
    });
    this.palms = { l: this.rest('l', armed ? 0.75 : 0.3), r: this.rest('r', armed ? 1 : 0.35) };
  }

  /** Any place on the skin or the coat, where it is right now. */
  /** The middle of a palm, after `follow`. */
  palm(side: 'l' | 'r', out: Vector3): Vector3 {
    const at = this.model.bones.findIndex((b) => b.name === `middle_01_${side}`);
    return at < 0 ? out.copy(this.group.position) : this.bones[at].getWorldPosition(out);
  }

  point(out: Vector3): Vector3 {
    const all = this.wholes.length ? this.wholes.map((w) => w.mesh) : this.meshes.far;
    let i = Math.floor(Math.random() * all.reduce((sum, m) => sum + m.geometry.attributes.position.count, 0));
    const mesh = all.find((m) => (i -= m.geometry.attributes.position.count) < 0)!;
    mesh.getVertexPosition(i + mesh.geometry.attributes.position.count, out);
    return out.applyMatrix4(mesh.matrixWorld);
  }

  /** A bullet ended here. */
  mark(place: Vector3, way: Vector3, zone: Zone, mark: Mark): void {
    this.wounds.add(place, way, zone, mark, this.bones, this.model.lay);
  }

  /** A dart ended here, and hangs on the nearest bone. */
  stick(place: Vector3, way: Vector3): void {
    let least = Infinity;
    let near = this.bones[0];
    for (const b of this.bones) {
      const far = b.getWorldPosition(v1).distanceTo(place);
      if (far < least) [least, near] = [far, b];
    }
    const dart = new Group();
    for (const { shape, material } of thing('dart-needle')) dart.add(new Mesh(shape, material));
    dart.position.copy(place).addScaledVector(way, -0.02);
    dart.quaternion.setFromUnitVectors(v2.set(0, 0, -1), way);
    this.group.add(dart);
    near.attach(dart);
  }

  /** Closes a hand that far, and tells how it lies. */
  private rest(side: 'l' | 'r', shut: number): Quaternion {
    const lay = (n: string): Vector3 => this.model.lay.get(`${n}_${side}`)!;
    const reach = lay('middle_01').clone().sub(lay('hand')).normalize();
    const across = lay('index_01').clone().sub(lay('pinky_01'));
    const palm = lay('thumb_03').clone().sub(lay('index_01'));
    across.addScaledVector(reach, -across.dot(reach)).normalize();
    palm.addScaledVector(reach, -palm.dot(reach)).addScaledVector(across, -palm.dot(across)).normalize();
    const axis = new Vector3().crossVectors(reach, palm).normalize();
    const bend = (name: string, much: number): void => {
      const i = this.bones.findIndex((b) => b.name === `${name}_${side}`);
      if (i >= 0) this.bones[i].quaternion.setFromAxisAngle(axis, much * shut);
    };
    for (const [f, more] of [['index', 0.85], ['middle', 1], ['ring', 1.08], ['pinky', 1.15]] as const) [1.1, 1.35, 0.85].forEach((a, k) => bend(`${f}_0${k + 1}`, a * more));
    bend('thumb_02', 0.45);
    bend('thumb_03', 0.55);
    return basis(reach, across).invert();
  }

  /** Lets the coat hang and blow. The figure has its pose already, `turn` is how it's turned in the world. */
  blow(figure: readonly Bone[], turn: Quaternion, way: Vector3, floor: number, dt: number): void {
    if (!this.tails) return;
    const place = (i: number): Vector3 => new Vector3().setFromMatrixPosition(figure[i].matrixWorld).applyQuaternion(turn);
    const legs = [[B.thighL, B.shinL, B.footL], [B.thighR, B.shinR, B.footR]].map(([a, b, c]) => [place(a), place(b), place(c)] as const);
    this.tails.update({ turn: figure[B.hips].getWorldQuaternion(new Quaternion()).premultiply(turn), at: place(B.hips) }, way, legs, floor, dt);
    this.tails.bend(this.byName);
  }

  private bent: Record<'l' | 'r', { bone: Bone; axis: Vector3; finger: number; much: number }[]> | null = null;
  /** Bends the fingers, each from open to a fist, 0 to 1, from the thumb to the little one. Before `follow`. */
  curl(side: 'l' | 'r', curls: readonly number[]): void {
    this.bent ??= { l: this.joints('l'), r: this.joints('r') };
    for (const { bone, axis, finger, much } of this.bent[side]) bone.quaternion.setFromAxisAngle(axis, (Math.max(-0.1, Math.min(1, curls[finger])) - 0.2) * much);
  }

  /** Fingers bend around the line from the first to the last of them, toward the palm. */
  private joints(side: 'l' | 'r'): { bone: Bone; axis: Vector3; finger: number; much: number }[] {
    const at = (name: string): Vector3 => this.model.lay.get(`${name}_${side}`)?.clone() ?? new Vector3();
    const across = at('pinky_01').sub(at('index_01')).normalize();
    const along = (name: string): Vector3 => at(`${name}_02`).sub(at(`${name}_01`)).normalize();
    // They rest a little bent already, which says what's in and what's out.
    const bends = ['index', 'middle', 'ring', 'pinky'].reduce((sum, name) => sum + along(name).cross(at(`${name}_03`).sub(at(`${name}_02`)).normalize()).dot(across), 0);
    if (bends < 0) across.negate();
    const inward = across.clone().cross(along('middle')).normalize();
    return ['thumb', 'index', 'middle', 'ring', 'pinky'].flatMap((name, finger) => [1, 2, 3].flatMap((n) => {
      const bone = this.byName.get(`${name}_0${n}_${side}`);
      if (!bone) return [];
      // The thumb comes over from its side.
      if (finger === 0) return [{ bone, finger, axis: along('thumb').cross(inward.clone().addScaledVector(at('pinky_01').sub(at('index_01')).normalize(), 0.8)).normalize(), much: [0.25, 0.5, 0.7][n - 1] }];
      return [{ bone, finger, axis: across, much: [1.35, 1.65, 1.05][n - 1] }];
    }));
  }

  /** Copies a pose. `hands` says where the fingers and the thumb's side point, in the figure's own space, for hands that hold something. */
  follow(figure: readonly Bone[], hands: { side: 'l' | 'r'; fingers: Vector3; thumb: Vector3; much?: number }[], far: number, shut: boolean, toes: readonly [l: number, r: number] = [0, 0]): void {
    const { bones, turns, model } = this;
    model.bones.forEach(({ name, parent }, i) => {
      const lead = FOLLOW[name];
      if (lead === undefined) {
        // Fingers and the like keep their own bend.
        turns[i].copy(parent < 0 ? q1.identity() : turns[parent]).multiply(bones[i].quaternion);
        return;
      }
      figure[lead].matrixWorld.decompose(v1, q1, v2);
      if (name === 'pelvis') bones[i].position.set(-v1.x, v1.y, -v1.z).divideScalar(model.scale);
      if (name === 'neck_01') q1.slerp(figure[B.head].getWorldQuaternion(q2), 0.45);
      // Toes stay flat on the ground while the heel lifts.
      if (name === 'ball_l' || name === 'ball_r') q1.multiply(q2.setFromAxisAngle(ACROSS, toes[name === 'ball_l' ? 0 : 1]));
      const held = hands.find((h) => name === `hand_${h.side}`);
      if (held) {
        const to = basis(turned(held.fingers), turned(held.thumb)).clone().multiply(this.palms[held.side]);
        about(q1);
        q1.slerp(to, held.much ?? 1);
      } else about(q1);
      turns[i].copy(q1);
      bones[i].quaternion.copy(parent < 0 ? q2.identity() : q2.copy(turns[parent]).invert()).multiply(q1);
    });
    const close = far < 7;
    const hidden = this.hood || (shut && this.meshes.near.some((m) => m.userData.part === 'helmet'));
    if (!shut) this.wounds.unhelm();
    const worn = (m: SkinnedMesh): boolean => m.userData.part === 'helmet' ? shut : m.userData.part !== 'hair' || !hidden;
    for (const m of this.meshes.near) m.visible = close && worn(m);
    const apart = this.wholes.length === 0 || !lighter.on;
    for (const m of this.meshes.far) m.visible = !close && apart && worn(m);
    for (const { mesh, helmet } of this.runs) mesh.visible = !close && apart && (shut || !helmet);
    const run = (mesh: SkinnedMesh, { start, hair, body, helmet }: Run): number => {
      const [some, hat] = [hidden ? 0 : hair, shut ? helmet : 0];
      mesh.geometry.setDrawRange(start + hair - some, some + body + hat);
      return some + body + hat;
    };
    const weight = !lighter.on || far < LIGHTER[0] ? 0 : far < LIGHTER[1] ? 1 : 2;
    for (const { mesh, of } of this.wholes) {
      // A helmet that is shut hides the hair, so no body wears both.
      const { start, count } = of.runs[weight][!hidden ? 'hairy' : shut ? 'hatted' : 'bare'];
      mesh.geometry.setDrawRange(start, count);
      mesh.visible = count > 0 && !close && !apart;
    }
    for (const { mesh, of } of this.shades) mesh.visible = run(mesh, of.runs[!lighter.on || far < WHOLE_SHADE ? 0 : 1]) > 0;
  }
}
const [v1, v2] = [new Vector3(), new Vector3()];
const ACROSS = new Vector3(1, 0, 0);

const VERTEX = /* glsl */ `
  varying vec3 vPlace, vNormal;
  varying vec2 vUv;
  varying float vSoft;
  ${WOUNDS_VERTEX}
  #ifdef SOFT
    attribute vec4 color;
    uniform float most;
  #endif
  #ifdef FLEET
    attribute vec4 coat;
    flat varying vec4 vCoat;
  #endif
  #ifdef ONE
    attribute float soft, part;
    uniform float mosts[PARTS];
    flat varying int vPart;
  #endif
  #include <skinning_pars_vertex>
  void main() {
    #include <skinbase_vertex>
    vec3 objectNormal = normal;
    #include <skinnormal_vertex>
    vec3 transformed = position;
    #include <skinning_vertex>
    #ifdef USE_INSTANCING
      transformed = (instanceMatrix * vec4(transformed, 1.0)).xyz;
      objectNormal = mat3(instanceMatrix) * objectNormal;
    #endif
    vec4 p = modelMatrix * vec4(transformed, 1.0);
    vPlace = p.xyz;
    #ifdef MARKED
      vRest = (toRest * vec4(position, 1.0)).xyz;
      vRestN = mat3(toRest) * normal;
    #endif
    vUv = uv;
    vSoft = 1.0;
    #ifdef SOFT
      vSoft = min(1.0, color.g / most);
    #endif
    #ifdef ONE
      vPart = int(part + 0.5);
      // The same division as a part drawn alone does, so a corner on the edge of a shaded patch falls on the same side of it.
      vSoft = min(1.0, soft / mosts[vPart]);
    #endif
    vNormal = mat3(modelMatrix) * objectNormal;
    #ifdef FLEET
      vCoat = coat;
    #endif
    gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (p.xyz - cameraPosition), 1.0);
  }`;

/** One shader for a part with pictures of its own, and with ONE for a whole body whose parts say what they are corner by corner. */
const FRAGMENT = /* glsl */ `
      #ifdef ONE
        // A whole body in one piece. Which part a corner belongs to comes with it, and says what the part is made of and where its pictures lie in the stacks.
        precision highp sampler2DArray;
        uniform sampler2DArray maps, reliefs, mapsBig, reliefsBig, reliefsOdd;
        uniform vec3 tints[PARTS];
        uniform vec4 looks[PARTS], layers[PARTS];
        flat varying int vPart;
        vec4 pictureOf(sampler2DArray small, sampler2DArray big, float layer, vec2 at, vec4 none) {
          if (layer < 0.0) return none;
          return layer >= 64.0 ? texture(big, vec3(at, layer - 64.0)) : texture(small, vec3(at, layer));
        }
        // A relief can also lie in the stack of another size, or four times in its layer at half the side.
        vec4 reliefOf(float layer, vec2 at, vec4 none) {
          if (layer >= 192.0) return texture(reliefs, vec3(at * 0.5, layer - 192.0));
          if (layer >= 128.0) return texture(reliefsOdd, vec3(at, layer - 128.0));
          return pictureOf(reliefs, reliefsBig, layer, at, none);
        }
        #define MAP_AT pictureOf(maps, mapsBig, lay.x, vUv, vec4(1.0))
        #define BUMP_AT reliefOf(lay.y, vUv, vec4(0.5, 0.5, 1.0, 1.0))
        #define ORM_AT reliefOf(lay.z, vUv, vec4(1.0))
        #define GLOWS_AT pictureOf(maps, mapsBig, lay.w, vUv, vec4(0.0))
        #define ONLY(what) if (what)
        #define HAIRY (isHair ? 0.2 : 1.0)
      #else
        uniform sampler2D map, bump, orm, glows;
        uniform vec3 tint;
        uniform float rough_, metal_;
        #define MAP_AT texture2D(map, vUv)
        #define BUMP_AT texture2D(bump, vUv)
        #define ORM_AT texture2D(orm, vUv)
        #define GLOWS_AT texture2D(glows, vUv)
        #define ONLY(what)
      #endif
      uniform vec3 struck;
      uniform vec4 visor, screen;
      uniform float time;
      varying vec3 vPlace, vNormal;
      varying vec2 vUv;
      varying float vSoft;
      #ifdef FLEET
        // The paint of this one car, and how bright its lamps are.
        flat varying vec4 vCoat;
      #endif
      ${LIGHT_PARS}
      ${GRAIN}
      ${SHAPED}
      ${WOUNDS}
      #ifndef ONE
        #ifdef HAIR
          const float HAIRY = 0.2;
        #else
          const float HAIRY = 1.0;
        #endif
      #endif
      void main() {
        #ifdef ONE
          vec4 made = looks[vPart], lay = layers[vPart];
          vec3 tint = tints[vPart];
          float rough_ = made.x, metal_ = made.y, cut = made.z;
          int kind = int(made.w + 0.5);
          bool isFlesh = (kind & 1) != 0, isHair = (kind & 2) != 0, isMarked = (kind & 4) != 0;
          // A part with one side only is not seen from behind.
          if ((kind & 8) != 0 && !gl_FrontFacing) discard;
        #endif
        vec3 color = tint;
        #ifdef MAP
          vec4 t = MAP_AT;
          color *= t.rgb;
          #ifdef FLEET
            // The picture says how much of a texel is bare paint, which the forge left at half gray.
            color *= mix(vec3(1.0), vCoat.rgb * 2.0, t.a);
          #endif
          #ifdef CUT
            #ifdef ONE
              float a = cut > 0.0 ? (t.a - cut) / max(fwidth(t.a), 1e-3) + 0.5 : 1.0;
            #else
              float a = (t.a - CUT) / max(fwidth(t.a), 1e-3) + 0.5;
            #endif
            if (a < 0.02) discard;
          #endif
        #endif
        #ifdef ONE
          vec3 n0 = normalize(vNormal) * (isHair || gl_FrontFacing ? 1.0 : -1.0);
        #elif defined(HAIR)
          // Strips are seen from both sides, and both of them face out of the head.
          vec3 n0 = normalize(vNormal);
        #else
          vec3 n0 = normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0);
        #endif
        vec3 eye = cameraPosition - vPlace;
        float far = length(eye);
        vec3 look = eye / far;
        #ifdef CLOTH
          // Cloth that is pulled tight or folded over no longer faces where it did when it was sewn. Which way it faces now, the triangle itself knows.
          vec3 flatly = cross(dFdx(vPlace), dFdy(vPlace));
          flatly *= (dot(flatly, look) < 0.0 ? -1.0 : 1.0) / max(length(flatly), 1e-12);
          n0 = normalize(n0 + flatly * 3.0 * (1.0 - smoothstep(0.55, 0.92, dot(n0, flatly))));
        #endif
        vec3 n = n0;
        #ifdef BUMP
          ONLY(lay.y >= 0.0) {
            vec3 right, up;
            axes(vPlace, vUv, n0, right, up);
            // How far it looks out follows from its two slopes. The pictures don't say it: see squeeze in tools/forge/glb.py.
            vec2 b = BUMP_AT.xy * 2.0 - 1.0;
            n = normalize(right * b.x + up * b.y + n0 * sqrt(max(1.0 - dot(b, b), 0.0025)));
          }
        #endif
        float rough = rough_, metal = metal_, open = clamp(vSoft * 1.1, 0.0, 1.0);
        #ifdef ORM
          ONLY(lay.z >= 0.0) {
            vec3 o = ORM_AT.rgb;
            rough *= o.g;
            metal *= o.b;
            open *= mix(1.0, o.r, 0.7);
          }
        #endif
        #ifdef MARKED
          ONLY(isMarked) {
            if (markMany > 0) n = dented(n, marked(color, rough, metal));
          }
        #endif
        rough = clamp(rough, 0.08, 1.0);
        vec3 give = vec3(0.0);
        #ifdef FLESH
          ONLY(isFlesh) {
            give = vec3(0.3, 0.1, 0.05);
          }
        #endif
        vec3 nr = normalize(mix(n, n0, give.r * 2.2)), ng = normalize(mix(n, n0, give.r));
        vec4 lamp = lampOf(vPlace);
        vec3 strong = air(vPlace, lamp.xyz) * lamp.w;
        vec3 toward = max(vec3(0.0), (vec3(dot(nr, lamp.xyz), dot(ng, lamp.xyz), dot(n, lamp.xyz)) + give) / (1.0 + give));
        vec3 light = max(vec3(air(vPlace, nr).r, air(vPlace, ng).g, air(vPlace, n).b), 0.0) * mix(1.0, 0.55, lamp.w) + strong * toward * 0.8;
        float facing = dot(n, sunWay);
        float shade = facing > -0.1 ? sunny(vPlace, n0) : 0.0;
        light = light * open + sunColor * shade * max(0.0, facing) + thoughts(vPlace, n) + vec3(0.010, 0.012, 0.016);
        if (screen.w > 0.0) {
          vec3 to = screen.xyz - vPlace;
          float l2 = dot(to, to);
          light += vec3(0.45, 0.7, 1.0) * 0.028 * max(0.0, (dot(ng, to) / sqrt(l2) + give.r * 0.5) / (1.0 + give.r * 0.5)) / (0.02 + l2) * smoothstep(0.7, 0.3, l2);
        }
        vec3 way = reflect(-look, n);
        float edgeOn = pow(1.0 - max(0.0, dot(n, look)), 5.0);
        vec3 bounced = air(vPlace, n0);
        vec3 f = mix(vec3(0.04), color, metal);
        vec3 f1 = f + (max(vec3(1.0 - rough), f) - f) * edgeOn;
        // People are lit a little better than the street, so nobody gets lost in it.
        vec3 c = color * (1.0 - metal) * light * 1.35;
        #ifdef LEAF
          c += color * vec3(0.8, 1.1, 0.4) * air(vPlace, -n) * 0.6;
        #endif
        // A cracked, folded thing mirrors less of the street than a pane does.
        #ifdef FLESH
          ONLY(isFlesh) {
            // A face has to be read, also in the dark: as much light as there is around it, from over your shoulder, so nose and brow keep a shade side.
            vec3 over = normalize(look + vec3(look.z, 0.0, -look.x) * 0.9 + vec3(0.0, 0.8, 0.0));
            vec3 there = bounced + strong * 0.25;
            c += color * open * (mix(vec3(dot(there, vec3(0.33))), there, 0.5) * 0.7 + 0.035) * pow(max(vec3(0.0), (vec3(dot(nr, over), dot(ng, over), dot(n, over)) + give) / (1.0 + give)), vec3(1.5));
          }
        #endif
        c += HAIRY * f1 * reflected(vPlace, way, rough, bounced) * mix(0.35, 1.0, open) * (vSoft < 0.2 ? 0.4 : 1.0);
        c += HAIRY * f * strong * min(glint(n, look, lamp.xyz, max(rough, 0.22)) * 3.1416, 9.0) * open;
        c += f1 * gleam(vPlace, way, rough) * (1.0 - rough) * 3.0;
        #if defined(FLEET) && defined(MAP)
          // Over the paint lies clear lacquer, smoother than what is under it and dull where there is dirt. From the sides and from below, a whole city shines on it.
          float lacquer = t.a * (1.0 - smoothstep(0.35, 0.75, rough));
          c *= 1.0 - 0.3 * lacquer;
          c += (0.055 + 0.8 * edgeOn) * lacquer * (reflected(vPlace, way, 0.05, bounced) + gleam(vPlace, way, 0.1) * 2.0) * mix(0.5, 1.0, open);
          c += color * (1.0 - metal) * open * vec3(0.085, 0.075, 0.08) * (1.0 - 0.7 * max(0.0, n.y)) * smoothstep(3.0, 14.0, vPlace.y);
        #endif
        c += f * sunColor * shade * glint(n, look, sunWay, rough) * 3.1416;
        #ifdef HAIR
          ONLY(isHair) {
            // Each strand is a thin glass rod: a white line across all of them where the light meets their skin, and under it
            // a wider one in the hair's own color, from light that went in and came out again.
            vec3 along, aside;
            axes(vPlace, vUv, n0, aside, along);
            along = normalize(along + 1e-5);
            float lock = cloudy(vec2(vUv.x * 190.0, vUv.y * 4.0)) + 0.5 * cloudy(vec2(vUv.x * 620.0, vUv.y * 7.0)) - 0.75;
            vec3 one = normalize(along + n0 * (0.10 + 0.5 * lock)), two = normalize(along + n0 * (-0.16 + 0.6 * lock));
            vec3 sheen = vec3(0.0);
            vec3 from[3] = vec3[3](lamp.xyz, normalize(look + vec3(look.z, 1.4, -look.x)), normalize(vec3(-look.x, 1.2, -look.z)));
            vec3 much[3] = vec3[3](strong, bounced * 0.9 + 0.02, air(vPlace, from[2]) * 0.9);
            for (int i = 0; i < 3; i++) {
              vec3 h = normalize(look + from[i]);
              float a1 = dot(one, h), a2 = dot(two, h);
              sheen += much[i] * smoothstep(-0.35, 0.5, dot(n0, from[i])) * (0.11 * pow(max(1.0 - a1 * a1, 0.0), 60.0) + (color * 1.6 + 0.01) * pow(max(1.0 - a2 * a2, 0.0), 9.0));
            }
            c += sheen * open;
          }
        #endif
        // Light from behind catches the edge of wet cloth.
        float fuzzy = 1.0;
        #if defined(FLEET) && defined(MAP)
          fuzzy = 1.0 - t.a;
        #endif
        c += fuzzy * (color * 0.5 + 0.05) * pow(1.0 - max(0.0, dot(n, look)), 3.0) * (air(vPlace, -look) * 1.5 + bounced * 0.5) * mix(0.4, 1.0, open);
        #ifdef GLOWS
          ONLY(lay.w >= 0.0) {
            vec3 lit = GLOWS_AT.rgb;
            #ifdef FLEET
              lit *= vCoat.a;
            #endif
            // A thing glows in its own colors, a visor in its owner's.
            c += visor.w > 0.0 ? visor.rgb * visor.w * dot(lit, vec3(0.34)) * 9.0 : lit * visor.rgb;
          }
        #endif
        c += struck * (0.03 + color * 0.4 + 0.8 * pow(1.0 - max(0.0, dot(n, look)), 2.5) + 0.22 * step(0.985, sin(vPlace.y * 90.0 - time * 60.0)));
        #ifdef CUT
          gl_FragColor = vec4(hazed(c, far), clamp(a, 0.0, 1.0));
        #else
          gl_FragColor = vec4(hazed(c, far), 1.0);
        #endif
      }`;

/** The paint of a whole far body: what is the same for everybody from one file comes from the file, the rest is this body's own. */
function wholeOf(stacks: Stacks, of: Whole, struck: { value: Color }, visor: { value: Vector4 }, coat: number, screen: { value: Vector4 }, wounds: Wounds): ShaderMaterial {
  const fill = <T>(list: readonly T[], with_: T): T[] => [...list, ...Array.from({ length: PARTS - list.length }, () => with_)];
  const tints = of.parts.map(({ paint, most }) => paint.color.clone().multiply(new Color(paint.name === 'coat' || paint.name === 'cloth' ? coat : 0xffffff)).multiply(most));
  return new ShaderMaterial({
    side: DoubleSide, alphaToCoverage: true,
    defines: { STEADY: 1, ONE: 1, PARTS, MARKED: 1, MAP: 1, BUMP: 1, ORM: 1, GLOWS: 1, CUT: 1, FLESH: 1, HAIR: 1 },
    uniformsGroups: [sharedBlock], uniforms: {
      ...shared, struck, visor, screen, maps: { value: stacks.maps }, reliefs: { value: stacks.reliefs }, mapsBig: { value: stacks.mapsBig }, reliefsBig: { value: stacks.reliefsBig }, reliefsOdd: { value: stacks.reliefsOdd },
      tints: { value: fill(tints, new Color(0)) }, mosts: { value: fill(of.parts.map(({ paint, most }) => (paint.vertexColors ? most.g : 1)), 1) }, looks: { value: fill(of.looks, new Vector4()) }, layers: { value: fill(of.layers, new Vector4(-1, -1, -1, -1)) },
      marks: wounds.at, markWays: wounds.way, markMany: wounds.many, toRest: { value: of.toRest },
    },
    vertexShader: VERTEX, fragmentShader: FRAGMENT,
  });
}

/** The scan's own pictures under the city's own light. */
export function skinOf(m: MeshStandardMaterial, struck: { value: Color }, visor: { value: Vector4 }, coat: number, most = new Color(1, 1, 1), screen = { value: new Vector4(0, 0, 0, 0) }, marks?: { by: Wounds; toRest: Matrix4 }): ShaderMaterial {
  const has = (t: unknown, name: string): Record<string, number> => (t ? { [name]: 1 } : {});
  const cloth = m.name === 'coat' || m.name === 'cloth';
  return new ShaderMaterial({
    side: m.side === DoubleSide ? DoubleSide : FrontSide, alphaToCoverage: m.alphaTest > 0,
    defines: { STEADY: 1, ...(m.userData.fleet ? { FLEET: 1 } : {}), ...(marks && !m.name.startsWith('hair') ? { MARKED: 1 } : {}), ...has(m.map, 'MAP'), ...has(m.normalMap, 'BUMP'), ...has(m.roughnessMap, 'ORM'), ...has(m.emissiveMap, 'GLOWS'), ...has(m.vertexColors, 'SOFT'), ...(m.alphaTest > 0 ? { CUT: m.alphaTest.toFixed(2) } : {}), ...(m.name === 'skin' ? { FLESH: 1 } : {}), ...(cloth ? { CLOTH: 1 } : {}), ...(m.name.startsWith('hair') ? { HAIR: 1 } : {}), ...(m.name.includes('leaves') ? { LEAF: 1 } : {}) },
    uniformsGroups: [sharedBlock], uniforms: {
      ...shared, struck, visor, screen, map: { value: m.map }, bump: { value: m.normalMap }, orm: { value: m.roughnessMap }, glows: { value: m.emissiveMap }, tint: { value: m.color.clone().multiply(new Color(cloth ? coat : 0xffffff)).multiply(most) }, most: { value: most.g }, rough_: { value: m.roughness }, metal_: { value: m.metalness },
      ...(marks ? { marks: marks.by.at, markWays: marks.by.way, markMany: marks.by.many, toRest: { value: marks.toRest } } : {}),
    },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
  });
}
