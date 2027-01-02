import { BufferAttribute, BufferGeometry, Color, CustomBlending, LinearFilter, LinearMipmapLinearFilter, Mesh, NoColorSpace, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, Texture, TextureLoader } from 'three';
import type { IslandHouse } from '../../content/island/index.ts';
import { dice } from '../../lab/art/grow/kit.ts';
import { LIGHT_PARS, shared, sharedBlock } from '../light.ts';
import { CHARS, FACES, SHEET } from './letters.ts';
import { AWNING, BLADE, DEEP, displays, levels, open, PANE, recess } from './shopfront.ts';
import { storesOf, type Stretch, type Unit } from './storeplan.ts';

/**
 * What a tile's shops need besides their frames, in two draws: one mesh of the rooms behind the glass, the faces of the signs and every letter on
 * them, and one of the glass itself.
 */

const sheet: { value: Texture | null } = { value: null };
let asked: Promise<void> | null = null;
/** Fetches the picture of the letters, once. */
export const loadShopLetters = (): Promise<void> => (asked ??= new TextureLoader().loadAsync(new URL('manhattan/letters.webp', document.baseURI).href).then((t) => {
  t.flipY = false;
  t.colorSpace = NoColorSpace;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.anisotropy = 8;
  sheet.value = t;
}));

const VERTEX = /* glsl */ `
  attribute vec3 tone;
  attribute vec2 shine;
  varying vec3 vPlace, vNormal, vTone;
  varying vec2 vAt, vShine;
  void main() {
    vPlace = (modelMatrix * vec4(position, 1.0)).xyz; vNormal = normal; vTone = tone; vAt = uv; vShine = shine;
    // Through the mesh's own matrix, which keeps millimeters where the world's numbers are large.
    gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (position - cameraPosition), 1.0);
  }`;

/** shine.x is light of its own, as at night; shine.y is how much of the street's light reaches it. */
const FACE = /* glsl */ `
  ${LIGHT_PARS}
  uniform sampler2D sheet;
  varying vec3 vPlace, vNormal, vTone;
  varying vec2 vAt, vShine;
  void main() {
    float cover = 1.0;
    if (vAt.x >= 0.0) {
      float d = texture2D(sheet, vAt).r, w = max(fwidth(d) * 0.75, 0.02);
      cover = smoothstep(0.5 - w, 0.5 + w, d);
      if (cover < 0.05) discard;
    }
    vec3 n = normalize(vNormal);
    float sun = max(dot(n, sunWay), 0.0);
    if (sun > 0.0) sun *= sunny(vPlace, n);
    float day = clamp(dayHow.x, 0.0, 1.0);
    vec3 c = vTone * ((air(vPlace, n) + sunColor * sun) * vShine.y + vShine.x * mix(1.0, 0.3, day) + thoughts(vPlace, n));
    gl_FragColor = vec4(hazed(c, distance(cameraPosition, vPlace)), cover);
  }`;

const GLASS = /* glsl */ `
  ${LIGHT_PARS}
  varying vec3 vPlace, vNormal, vTone;
  varying vec2 vAt, vShine;
  void main() {
    vec3 n = normalize(vNormal), v = normalize(cameraPosition - vPlace);
    vec3 r = reflect(-v, n);
    float mirror = 0.14 + 0.86 * pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 5.0);
    // The sky over the roofs, and the dull street under them.
    vec3 seen = mix(air(vPlace, r) * 0.4, skyLight(r) * 0.8, smoothstep(0.02, 0.5, r.y));
    // A slant of brightness across the pane, as a window has.
    float streak = smoothstep(0.55, 1.0, sin((vPlace.x + vPlace.z) * 1.7 + vPlace.y * 1.3)) * 0.025;
    gl_FragColor = vec4(hazed(seen, distance(cameraPosition, vPlace)) * mirror * 2.0 + air(vPlace, n) * streak, mirror * 0.8);
  }`;

let paints: [face: ShaderMaterial, glass: ShaderMaterial] | null = null;
const materials = (): [ShaderMaterial, ShaderMaterial] => (paints ??= [
  new ShaderMaterial({ uniformsGroups: [sharedBlock], uniforms: { ...shared, sheet }, vertexShader: VERTEX, fragmentShader: FACE, alphaToCoverage: true }),
  new ShaderMaterial({ uniformsGroups: [sharedBlock], uniforms: { ...shared }, vertexShader: VERTEX, fragmentShader: GLASS, transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor }),
]);

type P3 = [number, number, number];

/** Collects quads given in the frame of one wall. */
class Quads {
  private readonly p: number[] = [];
  private readonly n: number[] = [];
  private readonly uv: number[] = [];
  private readonly tone: number[] = [];
  private readonly shine: number[] = [];
  private readonly index: number[] = [];
  private o: P3 = [0, 0, 0];
  private u: [number, number] = [1, 0];
  /** Where the mesh stands: the first wall that was given. */
  private home: P3 | null = null;

  /** The wall that comes next: its left end, and one meter along it. */
  wall(o: P3, ux: number, uz: number): void {
    this.home ??= o;
    [this.o, this.u] = [[o[0] - this.home[0], o[1] - this.home[1], o[2] - this.home[2]], [ux, uz]];
  }

  /** Four corners counterclockwise as seen, in x along the wall, y up and z out. */
  add(corners: readonly P3[], color: Color, glow: number, take: number, uv?: readonly [number, number][]): void {
    const first = this.p.length / 3, [ux, uz] = this.u;
    // Out of the wall is (-uz, ux).
    const world = corners.map(([x, y, z]): P3 => [this.o[0] + ux * x - uz * z, this.o[1] + y, this.o[2] + uz * x + ux * z]);
    const [a, b, c] = world;
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const m = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...m) || 1;
    world.forEach((q, i) => {
      this.p.push(...q);
      this.n.push(m[0] / l, m[1] / l, m[2] / l);
      this.uv.push(...(uv ? uv[i] : [-1, -1]));
      this.tone.push(color.r, color.g, color.b);
      this.shine.push(glow, take);
    });
    this.index.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }

  /** A rectangle that faces the street. */
  face(x0: number, y0: number, x1: number, y1: number, z: number, color: Color, glow = 0, take = 1): void {
    this.add([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], color, glow, take);
  }

  mesh(material: ShaderMaterial): Mesh | null {
    if (!this.index.length) return null;
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.n), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(this.uv), 2));
    g.setAttribute('tone', new BufferAttribute(new Float32Array(this.tone), 3));
    g.setAttribute('shine', new BufferAttribute(new Float32Array(this.shine), 2));
    g.setIndex(this.index);
    g.computeBoundingSphere();
    const mesh = new Mesh(g, material);
    mesh.position.set(...this.home!);
    return mesh;
  }
}

const colors = new Map<number, Color>();
const hex = (v: number): Color => {
  let c = colors.get(v);
  if (!c) colors.set(v, (c = new Color(v)));
  return c;
};

const AT = new Map([...CHARS].map((c, i) => [c, i]));

interface Line {
  /** The middle of the text. */
  at: P3;
  /** One meter to the right as it reads, along the wall or out of it. */
  right?: [x: number, z: number];
  /** How high a capital is, and how wide the whole may get. */
  cap: number; most: number;
  face: number; color: Color; glow: number; take: number;
}

/** Writes one line, shrunk until it fits. */
function write(q: Quads, said: string, { at, right = [1, 0], cap, most, face, color, glow, take }: Line): void {
  const f = FACES[face], chars = [...said];
  const ems = chars.reduce((s, c) => s + (AT.has(c) ? f.wide[AT.get(c)!] : f.space) / 1000, 0);
  let high = cap / f.cap, squeeze = 1;
  if (ems * high > most) {
    // First a little narrower, then smaller.
    squeeze = Math.max(0.82, most / (ems * high));
    high *= Math.min(1, most / (ems * high * squeeze));
  }
  const wide = high * squeeze, base = at[1] - (high * f.cap) / 2, px = 1 / f.em;
  let x = (-ems * wide) / 2;
  for (const c of chars) {
    const k = AT.get(c);
    if (k === undefined) {
      x += (f.space / 1000) * wide;
      continue;
    }
    const n = face * CHARS.length + k, u = ((n % SHEET.cols) * SHEET.cellW) / SHEET.wide, v = (Math.floor(n / SHEET.cols) * SHEET.cellH) / SHEET.high;
    const [u1, v1] = [u + SHEET.cellW / SHEET.wide, v + SHEET.cellH / SHEET.high];
    const l = x - SHEET.pad * px * wide, r = l + SHEET.cellW * px * wide, top = base + SHEET.base * px * high, bottom = top - SHEET.cellH * px * high;
    const put = (s: number, y: number): P3 => [at[0] + right[0] * s, y, at[2] + right[1] * s];
    q.add([put(l, bottom), put(r, bottom), put(r, top), put(l, top)], color, glow, take, [[u, v1], [u1, v1], [u1, v], [u, v]]);
    x += (f.wide[k] / 1000) * wide;
  }
}

const titled = (s: string): string => s.toLowerCase().replace(/(^|[ \-/.&(])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase());
/** Condensed and bold letters shout; a script never does. */
const cased = (s: string, face: number, seed: number): string => (face === 3 ? titled(s) : face === 1 || seed % 2 ? s.toUpperCase() : s === s.toUpperCase() ? titled(s) : s);

const light = (c: number): boolean => hex(c).r * 0.3 + hex(c).g * 0.6 + hex(c).b * 0.1 > 0.4;

/** The room behind the glass: its walls, floor and ceiling with tubes, lit from inside. */
function room(q: Quads, u: Unit, head: number): void {
  const { x0, x1 } = u, z = -DEEP, f = -0.1, back = hex(u.back), bright = u.look === 'bright' ? 1.6 : 1, rnd = dice(u.seed + 5);
  q.face(x0, 0, x1, head, z, back, 0.34 * bright, 0.18);
  q.add([[x0, 0, f], [x0, 0, z], [x0, head, z], [x0, head, f]], back, 0.22 * bright, 0.15);
  q.add([[x1, 0, z], [x1, 0, f], [x1, head, f], [x1, head, z]], back, 0.22 * bright, 0.15);
  q.add([[x0, 0.02, f], [x1, 0.02, f], [x1, 0.02, z], [x0, 0.02, z]], hex(u.look === 'bright' ? 0xb8b4a8 : [0x5a4030, 0x6a6862, 0x8a7a68][u.seed % 3]), 0.16 * bright, 0.3);
  q.add([[x0, head, z], [x1, head, z], [x1, head, f], [x0, head, f]], back, 0.16 * bright, 0.15);
  // Tubes or lamps in the ceiling.
  for (const at of [-0.45, -1.05]) for (let x = x0 + 0.3; x < x1 - 0.5; x += 1.5) q.add([[x, head - 0.005, at], [x + (u.look === 'bright' ? 1.1 : 0.4), head - 0.005, at], [x + (u.look === 'bright' ? 1.1 : 0.4), head - 0.005, at + 0.09], [x, head - 0.005, at + 0.09]], hex(0xfff0d4), 2.6, 0);
  // A dado, and the door to the back.
  q.face(x0, 0, x1, 0.95, z + 0.004, hex(0x4a3a2c), 0.2, 0.2);
  const d = x0 + 0.2 + rnd() * Math.max(0, x1 - x0 - 1.4);
  q.face(d, 0, d + 0.85, 2.15, z + 0.008, hex(0x2a1e18), 0.12, 0.2);
  q.face(d + 0.15, 1.35, d + 0.7, 1.95, z + 0.012, hex(0xc8b890), 0.3, 0.2);
}

/** Paper over the windows of an empty shop, and a board that offers it. */
function papered(q: Quads, u: Unit, head: number): void {
  const rnd = dice(u.seed + 11);
  q.face(u.x0, 0, u.x1, head, -0.5, hex(0x201c18), 0, 0.2);
  for (const [a, b] of displays(u)) {
    for (let x = a, k = 0; x < b - 0.05; k++) {
      const w = Math.min(b - x, 0.55 + rnd() * 0.5), high = 2.2 + rnd() * 0.5;
      q.face(x, 0.4, x + w + 0.02, Math.min(high, head), -0.09 + k * 0.001, hex([0x9a7a50, 0xa88a5e, 0x8c6e48, 0xb8b0a0][Math.floor(rnd() * 4)]), 0, 0.8);
      x += w;
    }
  }
  const wide = displays(u).toSorted((p, r) => r[1] - r[0] - (p[1] - p[0]))[0];
  if (!wide || wide[1] - wide[0] < 0.9) return;
  const mid = (wide[0] + wide[1]) / 2, w = Math.min(1.5, wide[1] - wide[0] - 0.2) / 2;
  q.face(mid - w, 1.25, mid + w, 1.95, -0.05, hex(0xf0ece0), 0, 1);
  write(q, 'RETAIL SPACE', { at: [mid, 1.75, -0.046], cap: 0.1, most: w * 1.85, face: 1, color: hex(0x1a1a1a), glow: 0, take: 1 });
  write(q, 'FOR LEASE', { at: [mid, 1.5, -0.046], cap: 0.19, most: w * 1.85, face: 1, color: hex(0xb01818), glow: 0, take: 1 });
}

function signs(q: Quads, u: Unit, high: number): void {
  const { band0, band1, head } = levels(high), mid = (u.x0 + u.x1) / 2, wide = u.x1 - u.x0, cy = (band0 + band1) / 2;
  const ink = hex(u.ink), said = cased(u.name, u.face, u.seed);
  if (u.band === 'box') {
    q.face(u.x0 + 0.07, band0 + 0.09, u.x1 - 0.07, band1 - 0.09, 0.182, hex(u.board), u.awning ? 0.15 : light(u.board) ? 0.75 : 1, 0.7);
    if (!u.awning && said) write(q, said, { at: [mid, cy, 0.19], cap: 0.3, most: wide - 0.4, face: u.face, color: ink, glow: light(u.ink) ? 1.4 : 0, take: light(u.ink) ? 0.7 : 0.5 });
  } else if (u.band !== 'none') {
    const painted = u.band === 'painted', channel = u.band === 'channel';
    q.face(u.x0 + 0.01, band0 + 0.04, u.x1 - 0.01, band1 - 0.04, 0.096, hex(u.board), painted ? 0.14 : 0, 1);
    if (painted) for (const y of [band0 + 0.1, band1 - 0.115]) q.face(u.x0 + 0.08, y, u.x1 - 0.08, y + 0.014, 0.102, ink, 0.14, 1);
    if (!u.awning && said) {
      const line: Line = { at: [mid, cy, 0.108], cap: u.face === 3 ? 0.28 : channel ? 0.33 : 0.29, most: wide - 0.35, face: u.face, color: ink, glow: painted ? 0.14 : 0, take: 1 };
      if (channel) {
        // Letters that stand off the panel: their sides, and their faces, which light up.
        write(q, said, { ...line, at: [mid + 0.014, cy - 0.012, 0.125], color: hex(0x2a2826), glow: 0 });
        write(q, said, { ...line, at: [mid, cy, 0.155], glow: 1.5, take: 0.8 });
      } else if (u.band === 'plate') write(q, said, line);
      else {
        // A drop shadow, as sign painters give their letters.
        write(q, said, { ...line, at: [mid + 0.022, cy - 0.022, 0.1], color: hex(light(u.ink) ? 0x0c0a08 : 0xb89858), glow: 0 });
        write(q, said, { ...line, at: [mid, cy, 0.112] });
      }
    }
  }
  if (u.awning && said) {
    const [cloth, stripe] = u.awning, y = band0 + AWNING.high - AWNING.drop - AWNING.flap / 2;
    // On stripes the name gets a plain patch.
    if (stripe !== null) {
      const half = Math.min(wide - 0.3, said.length * 0.17) / 2 + 0.05;
      q.face(mid - half, y - 0.13, mid + half, y + 0.13, AWNING.out + 0.008, hex(cloth), 0, 1);
    }
    write(q, said, { at: [mid, y, AWNING.out + 0.016], cap: 0.19, most: wide - 0.2, face: u.face === 3 ? 3 : u.face === 4 ? 1 : u.face, color: hex(0xf2ecda), glow: 0.08, take: 1 });
  }
  if (u.blade && said) {
    const x = u.x1 - 0.08, y = band0 - 0.04 - BLADE.high / 2, z = (BLADE.z0 + BLADE.z1) / 2, half = (BLADE.z1 - BLADE.z0) / 2 - 0.04;
    const short = said.split(' ')[0].length <= 10 ? said.split(' ')[0] : said.slice(0, 10);
    for (const s of [1, -1]) {
      const px = x + s * 0.052, zs = [z + s * half, z - s * half];
      q.add([[px, y - BLADE.high / 2 + 0.05, zs[0]], [px, y - BLADE.high / 2 + 0.05, zs[1]], [px, y + BLADE.high / 2 - 0.05, zs[1]], [px, y + BLADE.high / 2 - 0.05, zs[0]]], hex(u.board), 0.5, 0.8);
      write(q, short, { at: [x + s * 0.06, y, z], right: [0, -s], cap: 0.16, most: half * 1.85, face: u.face === 3 ? 3 : 1, color: ink, glow: light(u.ink) ? 1 : 0, take: 0.7 });
    }
  }
  if (u.gold && u.name) {
    const window = displays(u).toSorted((p, r) => r[1] - r[0] - (p[1] - p[0]))[0];
    if (window && window[1] - window[0] > 1.1) {
      const at = (window[0] + window[1]) / 2, most = window[1] - window[0] - 0.3;
      write(q, said, { at: [at, Math.min(2.05, head - 0.8), PANE + 0.012], cap: 0.11, most, face: u.face === 1 ? 2 : u.face, color: hex(0xd9b45c), glow: 0.3, take: 1.4 });
    }
  }
}

/** Glass in the display windows, over them and in the door. */
function panes(q: Quads, u: Unit, high: number): void {
  const { head, top } = levels(high), dark = hex(0);
  for (const [a, b] of displays(u)) q.face(a, 0.1, b, top, PANE, dark);
  q.face(u.x0, top + 0.1, u.x1, head, PANE, dark);
  const [d, w] = u.door;
  q.face(d + 0.07, 0.25, d + w - 0.07, 2.38, -recess(u) - 0.03, dark);
}

function dressWall(solid: Quads, glass: Quads, s: Stretch): void {
  for (const u of s.units) {
    const { head } = levels(s.high);
    if (u.look === 'vacant') papered(solid, u, head);
    else if (open(u)) room(solid, u, head);
    if (open(u)) panes(glass, u, s.high);
    signs(solid, u, s.high);
  }
}

/** The rooms, signs and glass of all shops on these houses: at most two meshes. */
export function shopMeshes(houses: readonly IslandHouse[]): Mesh[] {
  void loadShopLetters();
  const solid = new Quads(), glass = new Quads();
  for (const h of houses) {
    for (const s of storesOf(h).values()) {
      const { a, b, y0 } = s.side, ux = (b[0] - a[0]) / s.long, uz = (b[1] - a[1]) / s.long;
      for (const q of [solid, glass]) q.wall([h.x + a[0], y0, h.z + a[1]], ux, uz);
      dressWall(solid, glass, s);
    }
  }
  const [face, pane] = materials();
  return [solid.mesh(face), glass.mesh(pane)].filter((m) => m !== null);
}
