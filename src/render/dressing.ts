import {
  Box3, BufferAttribute, BufferGeometry, CanvasTexture, DoubleSide, Group, LinearMipmapLinearFilter, Mesh, ShaderMaterial, Sphere, SRGBColorSpace, Vector3, type Texture,
} from 'three';
import { NOWHERE, type Area } from '../content/area.ts';
import { BLOCK } from '../content/block.ts';
import type { Look } from '../content/looks.ts';
import { ART_SIZE } from './dress/art.ts';
import { dressOf, leavesOf } from './dress/index.ts';
import { paintArt } from './dress/paint.ts';
import { GLOWING, MATS, type Shape } from './dress/shape.ts';
import { foliage, foliageShadow } from './foliage.ts';
import { GRAIN } from './grain.ts';
import { arriving } from './files.ts';
import { bakedFor, LIGHT_PARS, shared, sharedBlock } from './light.ts';
import { nightDress } from './night-paint.ts';
import { ownOf } from './waking.ts';

const art = { value: null as Texture | null };

/** What a look adds to the bare block: shells, silk, signs and leaves. Taking on a look swaps all of it. */
export class Dressing {
  readonly group = new Group();
  /** The same things for the shadow map. */
  readonly shade = new Group();

  private readonly art = { value: null as Texture | null };
  /** What the night wears, made for this map's rooms. */
  private dark: ShaderMaterial | null = null;

  /** Files from public/props that hang on it. */
  things: Shape['things'] = [];

  /** Gets a look ready. Nothing changes until the function it gives back is called. */
  async load(look: Look, area: Area): Promise<() => void> {
    const name = area.id === 'plaza' ? look.id : area.id;
    const shape = dressOf(name);
    const g = geometry(shape, await arriving.of(bakedFor(name, shape.mat.length), 4));
    const picture = pictureOf(look.id);
    return () => {
      for (const o of [...this.group.children, ...this.shade.children] as Mesh<BufferGeometry, ShaderMaterial>[]) {
        o.geometry.dispose();
        if (o.material !== material && o.material !== this.dark && o.material !== shadow) o.material.dispose();
      }
      this.group.clear();
      this.shade.clear();
      this.art.value?.dispose();
      art.value = this.art.value = picture;
      this.things = shape.things;
      const leaves = foliage(look.style === 4 ? area.boxes.filter((b) => b.x1 - b.x0 > 6) : [...BLOCK, ...leavesOf(look.id)], look, shape.sprigs);
      const paint = look.style === 4 ? (this.dark ??= nightDress(VERTEX, this.art, area)) : material;
      if (area.id !== 'plaza') {
        // A large map in pieces, so that what is behind you isn't drawn.
        const pieces = split(g);
        this.group.add(...pieces.map((p) => new Mesh(p, paint)), leaves);
        this.shade.add(...pieces.map((p) => new Mesh(p, shadow)), foliageShadow(leaves));
        return;
      }
      const worn = still(new Mesh(g, paint));
      // Rooms behind closed doors are drawn only from in and around the office.
      worn.onBeforeRender = (_, __, camera) => {
        const [x, , z] = camera.position.toArray();
        g.setDrawRange(0, x > -15 && x < 19 && z < -5 ? Infinity : shape.far);
      };
      this.group.add(worn, leaves);
      const shade = still(new Mesh(g, shadow));
      shade.onBeforeRender = () => g.setDrawRange(0, Infinity);
      this.shade.add(shade, foliageShadow(leaves));
    };
  }

  /** You came to this map from another, which had other pictures. */
  enter(): void {
    art.value = this.art.value;
  }
}

/** Meters of ground that one piece of a large map covers. */
const PIECE = 24;

/** The same corners, with the triangles of each square of ground in a list of its own. */
function split(g: BufferGeometry): BufferGeometry[] {
  const [at, index] = [g.getAttribute('position'), g.index!.array];
  const lists = new Map<number, number[]>();
  for (let i = 0; i < index.length; i += 3) {
    const k = Math.floor(at.getX(index[i]) / PIECE) * 1000 + Math.floor(at.getZ(index[i]) / PIECE) + (at.getY(index[i]) < -0.4 ? 1e6 : 0);
    const list = lists.get(k) ?? [];
    if (list.length === 0) lists.set(k, list);
    list.push(index[i], index[i + 1], index[i + 2]);
  }
  return [...lists.values()].map((list) => {
    const out = new BufferGeometry();
    for (const name of Object.keys(g.attributes)) out.setAttribute(name, g.getAttribute(name));
    out.setIndex(new BufferAttribute(new Uint32Array(list), 1));
    const box = new Box3();
    const p = new Vector3();
    for (const i of list) box.expandByPoint(p.set(at.getX(i), at.getY(i), at.getZ(i)));
    out.boundingBox = box;
    out.boundingSphere = box.expandByScalar(0.3).getBoundingSphere(new Sphere());
    return out;
  });
}

function still(m: Mesh): Mesh {
  m.frustumCulled = false;
  return m;
}

/** The same for shapes that come and go in the mile, lit by the light in the air. They share the pictures of the map's own dress. */
/** `lamps` is light of its own for every corner, on top of that. */
export const shapeMesh = (s: Shape, paint: ShaderMaterial, lamps?: Float32Array): Mesh => new Mesh(geometry(s, lamps ? lamps.map((v) => -1 - v) : null), paint);
export function milePaint(area: Area): ShaderMaterial {
  return nightDress(VERTEX, art, { ...area, id: 'mile', rooms: [NOWHERE] });
}

/** Everything that shines and was drawn in one go is one sign, and wakes at one moment: where that stands in the order, 0 to 255 for each corner. See waking.ts. */
function ordered(s: Shape): Uint8Array {
  const own = new Uint8Array(s.mat.length);
  let last = -1, now = 0;
  s.mat.forEach((m, i) => {
    if (!GLOWING.has(MATS[m])) return;
    const [x, y, z] = [0, 1, 2].map((k) => s.position[i * 3 + k]);
    if (last < 0 || Math.hypot(x - s.position[last * 3], y - s.position[last * 3 + 1], z - s.position[last * 3 + 2]) > 2.5) now = Math.floor(ownOf(x, y, z) * 256);
    own[i] = now;
    last = i;
  });
  return own;
}

function geometry(s: Shape, light: Float32Array | null): BufferGeometry {
  const n = s.mat.length;
  const color = new Uint8Array(n * 4);
  s.color.forEach((c, i) => color.set([c >> 16, (c >> 8) & 255, c & 255, Math.min(255, s.sway[i] * 510)], i * 4));
  const g = new BufferGeometry(), own = ordered(s), kind = new Uint8Array(n * 2);
  s.mat.forEach((m, i) => kind.set([m, own[i]], i * 2));
  g.setAttribute('position', new BufferAttribute(new Float32Array(s.position), 3));
  g.setAttribute('normal', new BufferAttribute(Int8Array.from(s.normal, (v) => Math.round(v * 127)), 3, true));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(s.uv), 2));
  g.setAttribute('paint', new BufferAttribute(color, 4, true));
  g.setAttribute('kind', new BufferAttribute(kind, 2));
  // Without a bake that fits, the light in the air has to do.
  g.setAttribute('light', new BufferAttribute(light ?? new Float32Array(n * 3).fill(-1), 3));
  g.setIndex(new BufferAttribute(new Uint32Array(s.index), 1));
  return g;
}

function pictureOf(id: string): Texture {
  const canvas = document.createElement('canvas');
  // Twice as fine as the numbers in `ART` say: some of these signs are ten meters wide.
  canvas.width = canvas.height = ART_SIZE * 2;
  const pen = canvas.getContext('2d')!;
  pen.scale(2, 2);
  paintArt(id, pen);
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  t.minFilter = LinearMipmapLinearFilter;
  t.anisotropy = 8;
  return t;
}

const WIND = /* glsl */ `
  uniform float time;
  vec3 blown(vec3 p, float how) {
    float a = time * 1.1 + p.x * 0.55 + p.z * 0.4;
    return p + how * vec3(sin(a) * 0.5 + sin(a * 2.3 + p.y) * 0.25, sin(a * 1.4 + 1.0) * 0.18, cos(a * 0.9 + p.y * 0.7) * 0.5 + sin(a * 2.9) * 0.2);
  }`;

const VERTEX = /* glsl */ `
  attribute vec4 paint;
  attribute vec2 kind;
  attribute vec3 light;
  varying vec3 vPlace, vNormal, vPaint, vLight;
  varying vec2 vUv;
  flat varying int vKind;
  flat varying float vOwn;
  ${WIND}
  void main() {
    // Nearly everything is in its place already. A big wheel is not.
    vPlace = blown((modelMatrix * vec4(position, 1.0)).xyz, paint.a * 0.5);
    vNormal = mat3(modelMatrix) * normal;
    vPaint = mix(paint.rgb / 12.92, pow((paint.rgb + 0.055) / 1.055, vec3(2.4)), step(0.04045, paint.rgb));
    vLight = light;
    vUv = uv;
    vKind = int(kind.x + 0.5);
    vOwn = kind.y / 255.0;
    gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (vPlace - cameraPosition), 1.0);
  }`;

const material = new ShaderMaterial({
  uniformsGroups: [sharedBlock], uniforms: { ...shared, art }, side: DoubleSide,
  vertexShader: VERTEX,
  fragmentShader: /* glsl */ `
    uniform sampler2D art;
    uniform float time;
    varying vec3 vPlace, vNormal, vPaint, vLight;
    varying vec2 vUv;
    flat varying int vKind;
    ${LIGHT_PARS}
    ${GRAIN}
    void main() {
      vec3 eye = cameraPosition - vPlace;
      float far = length(eye);
      vec3 look = eye / far;
      vec3 n0 = normalize(vNormal);
      bool thin = vKind == 3 || vKind == 5 || vKind == 7 || vKind == 9;
      if (thin ? dot(n0, look) < 0.0 : !gl_FrontFacing) n0 = -n0;
      // Which way the surface's own right and up go, from how its places change across the screen.
      vec3 px = dFdx(vPlace), py = dFdy(vPlace);
      vec2 ux = dFdx(vUv), uy = dFdy(vUv);
      vec3 right = px * uy.y - py * ux.y, up = py * ux.x - px * uy.x;
      float turned = sign(ux.x * uy.y - uy.x * ux.y);
      right = normalize(right * turned + 1e-9);
      up = normalize(up * turned + 1e-9);

      vec2 p = vUv;
      vec3 color = vPaint;
      vec2 lean = vec2(0.0), id = vec2(0.0);
      float rough = 0.85, shine = 0.0, metal = 0.0, through = 0.0;
      float big = cloudy(p * 0.9 + vPlace.xy * 0.2), fine = cloudy(p * 7.0);
      if (vKind == 0) {
        color *= 0.86 + 0.2 * big + 0.08 * fine;
        lean = (vec2(cloudy(p * 4.0), cloudy(p * 4.0 + 9.0)) - 0.5) * 0.25;
      } else if (vKind == 1) {
        // Metal, beaten by hand and dull where fingers don't reach.
        lean = (vec2(soft(p * 9.0), soft(p * 9.0 + 5.0)) - 0.5) * 0.16 * clamp(1.0 - fwidth(p.x) * 12.0, 0.0, 1.0);
        rough = 0.22 + 0.35 * big;
        color *= 0.86 + 0.25 * fine;
        metal = 1.0;
        shine = 1.0;
      } else if (vKind == 2) {
        lean = vec2(sin(p.x * 42.0) * 0.16 * clamp(1.0 - fwidth(p.x) * 14.0, 0.0, 1.0), (soft(p * 1.3) - 0.5) * 0.05);
        color *= 0.55 + 0.6 * soft(p * 0.7 + 3.0);
        rough = 0.05;
        shine = 2.6;
      } else if (vKind == 3) {
        float weave = sin(p.x * 420.0) * sin(p.y * 420.0) * clamp(1.0 - fwidth(p.x) * 190.0, 0.0, 1.0);
        color *= 0.93 + 0.1 * weave + 0.1 * big;
        lean = vec2(cloudy(vec2(p.x * 5.0, p.y * 0.8)) - 0.5, cloudy(p * 1.7) - 0.5) * 0.35;
        through = 0.62;
      } else if (vKind == 4) {
        // Lacquer: many clear coats over deep color, rubbed through at the high places.
        color *= 0.86 + 0.22 * big;
        color = mix(color, color * vec3(1.35, 1.7, 1.5) + 0.03, smoothstep(0.64, 0.8, fine) * 0.35);
        lean = (vec2(soft(p * 1.7), soft(p * 1.7 + 4.0)) - 0.5) * 0.03;
        rough = 0.08;
        shine = 1.25;
      } else if (vKind == 5) {
        float fiber = cloudy(vec2(p.x * 3.0 + p.y * 9.0, p.y * 22.0 - p.x * 4.0));
        color *= 0.88 + 0.2 * fiber;
        lean = (vec2(cloudy(p * 6.0), cloudy(p * 6.0 + 3.0)) - 0.5) * 0.3;
        through = 0.7;
      } else if (vKind == 6) {
        float on = tiles(p, vec2(3.4, 0.17), 0.002, id, lean);
        color *= mix(0.92, 1.06, hash1(id.yy)) * mix(0.82, 1.0, on) * (0.93 + 0.1 * cloudy(vec2(p.x * 1.2, p.y * 34.0)));
        lean *= 0.5;
      } else if (vKind == 7) {
        // A leaf. Across runs from -1 to 1, along from the stem at 0 to the tip at 1.
        float a = abs(p.x);
        float vein = line(fract((p.y * 9.0 - a * 2.2)) - 0.5, 0.045);
        float mid = line(p.x, 0.035);
        vec3 pale = mix(color, vec3(1.0, 0.86, 0.42), 0.55);
        color *= 0.8 + 0.4 * soft(p * vec2(3.0, 5.0));
        color = mix(color, pale, max(mid, vein * 0.6 * (1.0 - a * 0.6)));
        lean = vec2(0.0, (fract(p.y * 9.0 - a * 2.2) - 0.5) * 0.35);
        through = 0.75;
        shine = 0.7;
        rough = 0.35;
      } else if (vKind == 8) {
        color *= 0.9 + 0.15 * fine;
        shine = 0.4;
        rough = 0.5;
      } else if (vKind == 9) {
        vec4 t = texture2D(art, vUv);
        if (t.a < 0.5) discard;
        color = t.rgb * (0.94 + 0.1 * cloudy(vPlace.xy * 5.0 + vPlace.zz));
        through = 0.5;
      } else if (vKind == 10) {
        // A dead machine: drawers in a rack, each with vents, sockets or a blank face.
        float on = tiles(p, vec2(0.86, 0.22), 0.006, id, lean);
        vec2 q = vec2(fract(p.x / 0.86) * 0.86, fract(p.y / 0.22) * 0.22);
        float what = hash1(id), dim = clamp(1.0 - fwidth(p.x) * 18.0, 0.0, 1.0);
        color *= mix(0.8, 1.12, hash1(id + 5.0));
        float hole = 0.0;
        float inside = step(0.06, q.x) * step(q.x, 0.8) * step(0.045, q.y) * step(q.y, 0.175);
        if (what < 0.4) hole = inside * smoothstep(0.1, 0.3, abs(fract(q.x / 0.03) - 0.5) );
        else if (what < 0.65) hole = inside * step(max(abs(fract(q.x / 0.075) - 0.5), abs(fract(q.y / 0.065) - 0.5)), 0.32);
        else if (what < 0.8) hole = inside * step(length(vec2(fract(q.x / 0.18) - 0.5, (q.y - 0.11) / 0.18)), 0.33) ;
        color *= mix(1.0 - 0.32 * inside * step(what, 0.8), 1.0 - 0.78 * hole, dim) * mix(0.35, 1.0, on);
        rough = 0.35;
        shine = 0.5;
      } else if (vKind == 11) {
        float on = tiles(p, vec2(2.6, 0.18), 0.004, id, lean);
        color *= mix(0.8, 1.12, hash1(id)) * mix(0.55, 1.0, on) * mix(0.82, 1.1, cloudy(vec2(p.x * 1.5 + hash1(id) * 40.0, p.y * 24.0)));
        shine = 0.3;
        rough = 0.55;
      } else if (vKind == 12) {
        vec2 way;
        float d = scales(p, 0.17, id, way);
        color *= mix(0.62, 1.25, hash1(id)) * (1.0 - 0.55 * smoothstep(0.78, 1.0, d));
        lean = way * 0.35 + (vec2(hash1(id + 1.0), hash1(id + 2.0)) - 0.5) * 0.1;
        rough = 0.16;
        shine = 1.1;
      } else {
        float a = max(0.0, dot(n0, look));
        color *= 0.8 + 0.3 * cos(vec3(0.0, 2.1, 4.2) + a * 7.0 + big * 5.0);
        color = mix(color, vPaint, 0.4);
        rough = 0.2;
        shine = 1.2;
      }
      vec3 n = normalize(n0 + right * lean.x + up * lean.y);

      vec3 bounced = vLight.x < 0.0 ? air(vPlace, n) : vLight * (1.0 + dot(n - n0, vec3(0.2, 0.9, 0.2)) * 0.8);
      float facing = dot(n, sunWay);
      float shade = facing > 0.0 || through > 0.0 ? sunny(vPlace, dot(n0, sunWay) < 0.0 && through > 0.0 ? -n0 : n0) : 0.0;
      vec3 direct = sunColor * shade;
      vec3 c = color * (1.0 - metal) * (bounced + direct * max(0.0, facing) + thoughts(vPlace, n));
      // What shines through thin things comes out in their own color, twice as strong.
      if (through > 0.0) c += color * mix(vec3(1.0), color, 0.6) * direct * max(0.0, -facing) * through * 1.5;
      if (shine > 0.0) {
        vec3 mirror = reflect(-look, n);
        float edgeOn = pow(1.0 - max(0.0, dot(n, look)), 5.0);
        vec3 tint = mix(vec3(0.045 + 0.7 * edgeOn * (1.0 - rough * 0.5)), mix(color, vec3(1.0), edgeOn * 0.6), metal);
        c += shine * tint * reflected(vPlace, mirror, rough, bounced);
        float tight = mix(1200.0, 14.0, sqrt(rough));
        c += direct * shine * mix(vec3(0.05 + edgeOn), color, metal) * step(0.0, dot(n0, sunWay)) * pow(max(0.0, dot(mirror, sunWay)), tight) * (tight * 0.02 + 0.2);
      }
      gl_FragColor = vec4(hazed(c, far), 1.0);
    }`,
});

/** Paper cuts let the sun through their holes. */
const shadow = new ShaderMaterial({
  uniforms: { ...shared, art }, side: DoubleSide,
  vertexShader: /* glsl */ `
    attribute float kind;
    varying vec2 vUv;
    flat varying int vKind;
    void main() {
      vUv = uv;
      vKind = int(kind + 0.5);
      gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (position - cameraPosition), 1.0);
    }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D art;
    varying vec2 vUv;
    flat varying int vKind;
    void main() {
      if (vKind == 9 && texture2D(art, vUv).a < 0.5) discard;
      gl_FragColor = vec4(1.0);
    }`,
});
