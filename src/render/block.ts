import { BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, MeshBasicMaterial, ShaderMaterial } from 'three';
import { NOWHERE, type Area } from '../content/area.ts';
import { facesOf, SPREAD } from '../content/faces.ts';
import { linear, type Look } from '../content/looks.ts';
import { FLOORS, ROOMS, WALLS } from '../content/rooms.ts';
import type { Ground } from './craters.ts';
import { GRAIN } from './grain.ts';
import { LIGHT_PARS, shared, sharedBlock } from './light.ts';
import type { Mile } from '../content/mile/index.ts';
import { streetPaint } from './markings.ts';
import { nightBlock } from './night-paint.ts';
import { SKINS } from './night-surfaces.ts';
import { outlinedCorners } from './outlined.ts';


const paint = { value: SKINS.map(() => new Color()) };
/** 0 bare gray boxes, 1 every surface with its own grain. */
const grain = { value: 1 };
const lamps = { value: 1 };
/** Which set of surfaces: 0 bare, 1 seaside plaster, 2 wet concrete, 3 paper and lacquer. */
const style = { value: 0 };
const extra = { value: [new Color(), new Color(), new Color()] };

/** The paint of a look on the block. */
export function paintBlock(look: Look, area: Area, block: Mesh<BufferGeometry, ShaderMaterial>): void {
  block.userData.day ??= block.material;
  // Only the night has the roof across the canal.
  block.geometry.setDrawRange(0, look.style === 4 ? Infinity : block.userData.near);
  block.material = look.style === 4 ? (block.userData.night ??= nightBlock(VERTEX, lamps, area)) : block.userData.day;
  SKINS.forEach((s, i) => paint.value[i].setHex(look.skins[s]));
  lamps.value = look.lamps * (look.style === 4 ? 0.2 : 0.6);
  grain.value = look.style === 0 ? 0.25 : 1;
  style.value = look.style;
  look.extra.forEach((c, i) => extra.value[i].setHex(c));
}

/** Everything that stands still as one mesh, drawn in one go. What each surface looks like is worked out in its shader, so it stays sharp up close. */
export function blockMesh({ boxes, sheet: light }: Area): Mesh<BufferGeometry, ShaderMaterial> {
  const { faces, height } = facesOf(boxes, light);
  const n = faces.length;
  const position = new Float32Array(n * 12);
  const normal = new Int8Array(n * 12);
  const sheet = new Float32Array(n * 8);
  const edges = new Float32Array(n * 16);
  const skin = new Uint8Array(n * 4);
  const foot = new Float32Array(n * 8);
  const index = new Uint32Array(n * 6);
  faces.forEach((f, i) => {
    const [ku, kv] = SPREAD[f.axis];
    const b = boxes[f.box];
    [[f.u0, f.v0], [f.u1, f.v0], [f.u1, f.v1], [f.u0, f.v1]].forEach(([u, v], k) => {
      const o = i * 4 + k;
      position[o * 3 + f.axis] = f.at;
      position[o * 3 + ku] = u;
      position[o * 3 + kv] = v;
      normal[o * 3 + f.axis] = f.sign * 127;
      sheet[o * 2] = (f.lx + 0.5 + (u === f.u0 ? 0 : f.lw - 1)) / light.width;
      sheet[o * 2 + 1] = (f.ly + 0.5 + (v === f.v0 ? 0 : f.lh - 1)) / height;
      [u - f.u0, f.u1 - u, v - f.v0, f.v1 - v].forEach((d, e) => (edges[o * 4 + e] = f.open[e] ? d : 9));
      skin[o] = SKINS.indexOf(f.skin) + (f.v1 - f.v0 > f.u1 - f.u0 ? 64 : 0) + (b.own ? 128 : 0);
      foot[o * 2] = position[o * 3 + 1] - b.y0;
      foot[o * 2 + 1] = b.y1 - position[o * 3 + 1];
    });
    const q = i * 4;
    // Which way round the corners go depends on the axis.
    const way = (f.axis === 2 ? 1 : -1) * f.sign > 0;
    index.set(way ? [q, q + 1, q + 2, q, q + 2, q + 3] : [q, q + 2, q + 1, q, q + 3, q + 2], i * 6);
  });
  const g = new BufferGeometry(), more = outlinedCorners(boxes, n * 4), most = more.skin.length;
  const joined = <T extends Float32Array | Int8Array | Uint8Array | Uint32Array>(a: T, b: readonly number[]): T => {
    if (!b.length) return a;
    const all = new (a.constructor as new (length: number) => T)(a.length + b.length);
    all.set(a);
    all.set(b, a.length);
    return all;
  };
  g.setAttribute('position', new BufferAttribute(joined(position, more.position), 3));
  g.setAttribute('normal', new BufferAttribute(joined(normal, more.normal), 3, true));
  g.setAttribute('sheet', new BufferAttribute(most ? joined(sheet, Array.from({ length: most * 2 }, () => 0)) : sheet, 2));
  g.setAttribute('edges', new BufferAttribute(joined(edges, more.edges), 4));
  g.setAttribute('foot', new BufferAttribute(joined(foot, more.foot), 2));
  g.setAttribute('skin', new BufferAttribute(joined(skin, more.skin), 1));
  g.setIndex(new BufferAttribute(joined(index, more.index), 1));
  const mesh = new Mesh(g, new ShaderMaterial({ uniformsGroups: [sharedBlock], uniforms: { ...shared, paint, grain, lamps, style, extra }, vertexShader: VERTEX, fragmentShader: FRAGMENT }));
  mesh.frustumCulled = false;
  const across = faces.findIndex((f) => boxes[f.box].z0 > light.between);
  Object.assign(mesh.userData, { near: across < 0 ? Infinity : across * 6, rows: height, ground: { faces, boxes, width: light.width, rows: height } satisfies Ground });
  return mesh;
}

/** The ground of the square mile. Its light comes from the picture in mile-light.ts, so it needs no place in a light map. */
export function mileGround({ ground, ns, ew }: Pick<Mile, 'ground' | 'ns' | 'ew'>, area: Area): Mesh<BufferGeometry, ShaderMaterial> {
  const mesh = blockMesh({ ...area, boxes: ground, sheet: { density: 0, width: 4096, most: 1, deep: false, between: 1e9 } });
  mesh.material.dispose();
  mesh.material = nightBlock(VERTEX, lamps, { ...area, id: 'mile', rooms: [NOWHERE] }, true);
  const paint = streetPaint({ ns, ew });
  Object.assign(mesh.material.uniforms, paint);
  (mesh.userData.ground as Ground).paint = paint;
  return mesh;
}

/** The ground of a place whose pieces stand at any angle: what they have at every corner, drawn with the paint of the streets. */
export function pieceGround(parts: { position: Float32Array; normal: Int8Array; foot: Float32Array; skin: Uint8Array; index: Uint32Array; sheet?: Float32Array }, paint: ShaderMaterial): Mesh<BufferGeometry, ShaderMaterial> {
  const g = new BufferGeometry(), n = parts.skin.length;
  g.setAttribute('position', new BufferAttribute(parts.position, 3));
  g.setAttribute('normal', new BufferAttribute(parts.normal, 3, true));
  g.setAttribute('sheet', new BufferAttribute(parts.sheet ?? new Float32Array(n * 2), 2));
  g.setAttribute('edges', new BufferAttribute(new Float32Array(n * 4).fill(9), 4));
  g.setAttribute('foot', new BufferAttribute(parts.foot, 2));
  g.setAttribute('skin', new BufferAttribute(parts.skin, 1));
  g.setIndex(new BufferAttribute(parts.index, 1));
  return new Mesh(g, paint);
}
/** The paint for it. */
export const piecePaint = (area: Area): ShaderMaterial => nightBlock(VERTEX, lamps, { ...area, id: 'island', rooms: [NOWHERE] }, true);

export const flat = new MeshBasicMaterial({ side: DoubleSide });

const list = (type: string, name: string, of: readonly string[]): string => `const ${type} ${name}[${of.length}] = ${type}[${of.length}](${of.join(', ')});`;
const v3 = (v: readonly number[]): string => `vec3(${v.map((c) => c.toFixed(4)).join(', ')})`;
const inRooms = (name: string, call: (r: (typeof ROOMS)[number]) => readonly number[]): string => list('vec3', name, ROOMS.map((r) => v3(call(r))));
/** The rooms of the festival, as src/content/rooms.ts has them. */
const ROOM_PARS = [
  inRooms('ROOM_LO', (r) => r.lo), inRooms('ROOM_HI', (r) => r.hi), inRooms('ROOM_WALL', (r) => linear(r.wall)), inRooms('ROOM_SECOND', (r) => linear(r.second)),
  inRooms('ROOM_FLOOR', (r) => linear(r.floor)), inRooms('ROOM_FLOOR2', (r) => linear(r.floor2)), inRooms('ROOM_CEILING', (r) => linear(r.ceiling)),
  list('int', 'ROOM_WALLS', ROOMS.map((r) => String(WALLS.indexOf(r.walls)))), list('int', 'ROOM_FLOORS', ROOMS.map((r) => String(FLOORS.indexOf(r.floors)))),
].join('\n');

const VERTEX = /* glsl */ `
  attribute vec2 sheet, foot;
  attribute vec4 edges;
  attribute float skin;
  varying vec3 vPlace, vNormal;
  varying vec2 vSheet, vFoot;
  varying vec4 vEdges;
  flat varying int vSkin, vTall;
  void main() {
    vPlace = position;
    vNormal = normal;
    vSheet = sheet;
    vFoot = foot;
    vEdges = edges;
    vSkin = int(skin + 0.5) & 63;
    vTall = (int(skin + 0.5) >> 6) & 1;
    gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (position - cameraPosition), 1.0);
    // A place where the look stands its own furniture.
    #ifdef OWN
      if (skin > 127.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    #endif
  }`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D lightMap;
  uniform vec3 paint[${SKINS.length}];
  uniform float grain, time, lamps;
  uniform int style;
  uniform vec3 extra[3];
  varying vec3 vPlace, vNormal;
  varying vec2 vSheet, vFoot;
  varying vec4 vEdges;
  flat varying int vSkin, vTall;
  ${LIGHT_PARS}
  ${GRAIN}

  /** Squares of gold leaf that have started to flake. */
  float leafed(vec2 p) {
    vec2 id = floor(p / 0.11), f = fract(p / 0.11);
    float lost = hash1(id) * 0.6 + cloudy(p * 1.3) * 0.75 + cloudy(p * 11.0) * 0.35;
    return smoothstep(0.84, 0.8, lost) * step(0.02, min(f.x, f.y));
  }

  struct Surface { vec3 color; vec2 lean; float rough, shine, metal; };

  /** Money built over an old seaside town. */
  void seaside(inout Surface s, vec2 p, float wall, float big, float fine) {
    vec2 id, way;
    if (vSkin == 0) {
      // Terrazzo laid in waves, each one edged in brass.
      float d = scales(p, 1.5, id, way);
      float tone = hash1(id);
      vec3 c = mix(s.color, extra[0], smoothstep(0.35, 0.36, tone) * 0.85);
      c = mix(c, extra[1], step(0.86, tone) * 0.9);
      float px = length(fwidth(p)) + 1e-4, w = px / 1.5;
      float ring = smoothstep(0.52 - w, 0.52 + w, d) - smoothstep(0.76 - w, 0.76 + w, d);
      c = mix(c, mix(c, vec3(0.96, 0.9, 0.82), 0.62), ring);
      float near = clamp(1.0 - fwidth(p.x) * 45.0, 0.0, 1.0);
      vec2 q = p * 21.0 + 2.0 * vec2(soft(p * 14.0), soft(p * 14.0 + 7.0));
      float chip = step(0.52, hash1(floor(q)));
      vec3 stone = mix(vec3(0.97, 0.92, 0.85), mix(extra[1], extra[0] * 0.55, step(0.5, hash1(floor(q) + 4.0))), step(0.45, hash1(floor(q) + 9.0)));
      c = mix(c, stone, chip * 0.55 * near + 0.1 * (1.0 - near));
      float brass = line((1.0 - d) * 1.5, 0.016, px) + line((d - 0.52) * 1.5, 0.006, px) + line((d - 0.76) * 1.5, 0.006, px);
      s.color = mix(c * (0.84 + 0.26 * big), extra[2], clamp(brass, 0.0, 1.0));
      s.metal = clamp(brass, 0.0, 1.0);
      s.rough = 0.16 + 0.3 * fine;
      s.shine = 1.0;
    } else if (vSkin >= 2 && vSkin <= 4) {
      // Limewash over older limewash. The sea once stood a little over a meter up the walls.
      vec3 c = s.color * (0.84 + 0.34 * big);
      float flake = cloudy(p * 0.8 + 31.0) + 0.3 * cloudy(p * 6.0);
      float gone = smoothstep(0.86, 0.875, flake) * wall;
      vec3 old = mix(extra[1], vec3(0.95, 0.86, 0.76), step(0.93, flake + 0.05 * fine));
      c = mix(c, old * (0.85 + 0.25 * fine), gone);
      c = mix(c, vec3(1.0, 0.92, 0.84), line(flake - 0.868, 0.006) * wall * 0.7);
      float streak = cloudy(vec2(p.x * 5.0, p.y * 0.35));
      c = mix(c, c * c, clamp(smoothstep(1.4, 0.0, vFoot.y) * smoothstep(0.42, 0.75, streak) * 0.6, 0.0, 1.0) * wall);
      float tide = vPlace.y - 1.15 - 0.22 * (soft(p * vec2(0.7, 0.0)) - 0.5) - 0.06 * fine;
      vec3 salt = mix(vec3(0.93, 0.82, 0.74), extra[1], 0.22 + 0.3 * big);
      c = mix(c, salt * (0.72 + 0.4 * fine), wall * smoothstep(0.03, -0.05, tide) * (0.72 - 0.25 * big));
      c = mix(c, vec3(1.0, 0.97, 0.92), wall * (line(tide, 0.02) + 0.5 * line(tide + 0.16, 0.012) + 0.35 * line(tide + 0.37, 0.01)) * (0.4 + fine));
      s.color = c;
      s.lean = (vec2(cloudy(p * 2.6 + 0.05), cloudy(p * 2.6 + 9.0)) - 0.5) * 0.3 + gone * 0.1;
    } else if (vSkin == 6 || vSkin == 17 || vSkin == 12) {
      float d = scales(p, vSkin == 12 ? 0.22 : 0.11, id, way);
      float dim = clamp(1.0 - fwidth(p.x) * 5.0, 0.0, 1.0);
      s.color *= mix(0.95, mix(0.62, 1.3, hash1(id)) * (1.0 - 0.55 * smoothstep(0.78, 1.0, d)), dim);
      s.lean = (way * 0.3 + (vec2(hash1(id + 1.0), hash1(id + 2.0)) - 0.5) * 0.12) * dim;
      s.rough = 0.16;
      s.shine = 1.0;
    } else if (vSkin == 10 || vSkin == 11) {
      s.metal = 1.0;
      s.shine = 1.0;
      s.rough = 0.22 + 0.3 * big;
      s.color = mix(s.color, extra[1] * 0.8, smoothstep(0.5, 0.75, big + 0.2 * fine) * 0.6);
    }
  }

  /** Pale concrete that sweats, with things growing in every gap. */
  void hothouse(inout Surface s, vec2 p, float wall, float big, float fine) {
    if (vSkin == 0) {
      // Six-sided slabs. What grows between them is winning.
      vec2 q = p / 1.15, r = vec2(1.0, 1.7320508), h = r * 0.5;
      vec2 a = mod(q, r) - h, b = mod(q - h, r) - h;
      vec2 g = dot(a, a) < dot(b, b) ? a : b;
      vec2 id = floor((q - g) * 2.0 + 0.5);
      vec2 e = abs(g);
      float edge = (0.5 - max(e.x, dot(e, vec2(0.5, 0.8660254)))) * 1.15;
      float grown = 0.012 + 0.16 * smoothstep(0.45, 0.8, cloudy(p * 0.42 + 5.0)) * (0.35 + fine);
      float w = fwidth(p.x) + 1e-3;
      float moss = smoothstep(grown + w, grown - w, edge);
      vec3 c = s.color * mix(0.86, 1.08, hash1(id)) * (0.88 + 0.18 * fine);
      c = mix(c, c * extra[1] * 1.3, 0.4 * smoothstep(0.45, 0.75, big));
      vec3 green = mix(extra[0], extra[1], smoothstep(0.35, 0.7, cloudy(p * 2.0))) * (0.5 + 1.0 * cloudy(p * 24.0));
      s.color = mix(c, green, moss);
      s.lean = moss * (vec2(cloudy(p * 17.0), cloudy(p * 17.0 + 4.0)) - 0.5) * 1.2;
      float wet = smoothstep(0.52, 0.62, cloudy(p * 0.33 + 20.0)) * (1.0 - moss);
      s.color *= 1.0 - 0.42 * wet;
      s.rough = mix(0.8, 0.04, wet);
      s.shine = mix(0.15, 1.5, wet);
      s.lean *= 1.0 - wet;
    } else if ((vSkin >= 2 && vSkin <= 5) || vSkin == 17) {
      // Cast between rough boards. The marks of the bolts are still there.
      vec2 id, l;
      float on = tiles(vec2(p.x + floor(p.y / 0.19) * 1.7, p.y), vec2(4.2, 0.19), 0.002, id, l);
      float dim = clamp(1.0 - fwidth(p.y) * 6.0, 0.0, 1.0);
      vec3 c = s.color * mix(0.9, 1.07, hash1(id)) * mix(0.84, 1.0, on) * (0.9 + 0.16 * cloudy(vec2(p.x * 1.1, p.y * 30.0)) * dim + 0.12 * (big - 0.5));
      vec2 b = abs(mod(p + vec2(0.6, 0.45), vec2(1.7, 1.52)) - vec2(0.85, 0.76));
      float hole = length(b);
      c *= 1.0 - 0.6 * smoothstep(0.045, 0.03, hole) * wall * dim;
      float run = cloudy(vec2(p.x * 3.5, p.y * 0.22 + 3.0));
      float top = smoothstep(4.5, 0.0, vFoot.y) * smoothstep(0.46, 0.7, run) + smoothstep(1.3, 0.0, vFoot.x) * smoothstep(0.3, 0.75, big + 0.25 * run);
      c = mix(c, extra[1] * (0.55 + 0.6 * fine), clamp(top * 0.75, 0.0, 0.8) * wall * smoothstep(0.6, 3.5, vFoot.x + vFoot.y));
      s.color = c;
      s.lean = l * 0.5 + (hash1(id.yy) - 0.5) * vec2(0.0, 0.12);
      s.rough = 0.8;
      s.shine = 0.15;
    }
  }

  ${ROOM_PARS}
  /** Which room this surface belongs to, or -1 in the open. */
  int roomOf(vec3 at) {
    for (int i = 0; i < ${ROOMS.length}; i++) if (all(greaterThan(at, ROOM_LO[i])) && all(lessThan(at, ROOM_HI[i]))) return i;
    return -1;
  }

  void indoors(inout Surface s, int room, vec2 p, float up, float big, float fine) {
    vec2 id, l = vec2(0.0);
    vec3 second = ROOM_SECOND[room];
    float w = fwidth(p.x) + fwidth(p.y) + 1e-4;
    if (up < -0.5) {
      // Ceilings of paper on a frame of thin wood.
      float on = tiles(p, vec2(1.0, 0.5), 0.012, id, l);
      s.color = ROOM_CEILING[room] * mix(0.9, 1.06, hash1(id)) * (0.9 + 0.16 * fine) * mix(0.42, 1.0, on);
      return;
    }
    if (up > 0.5) {
      vec3 a = ROOM_FLOOR[room], b = ROOM_FLOOR2[room];
      int how = ROOM_FLOORS[room];
      float on = 1.0;
      s.rough = 0.3 + 0.25 * fine;
      s.shine = 0.7;
      if (how == 0) {
        // Rings that spread from where people walk in.
        float d = length(p - vec2(3.0, -11.6));
        float k = fract(d / 1.3);
        float band = smoothstep(0.0, w, (k - 0.7) * 1.3) * smoothstep(0.0, w, (1.0 - k) * 1.3);
        s.color = mix(a, b, band) * mix(0.93, 1.05, hash1(vec2(floor(d / 1.3), 3.0)));
        float gold = line((k - 0.62) * 1.3, 0.012, w);
        s.color = mix(s.color, second, gold);
        s.metal = gold;
        s.rough = 0.16 + 0.2 * fine;
        s.shine = 1.0;
      } else if (how == 1) {
        on = tiles(p, vec2(0.42), 0.004, id, l);
        float dim = clamp(1.0 - w * 1.4, 0.0, 1.0);
        s.color = mix(mix(a, b, 0.5), mix(a, b, mod(id.x + id.y, 2.0)), dim) * mix(0.88, 1.08, hash1(id));
        s.rough = 0.2 + 0.2 * fine;
        s.shine = 1.0;
      } else if (how == 2) {
        vec2 q = p;
        q.x += mod(floor(p.y / 0.13), 2.0) * 0.14;
        on = tiles(q, vec2(0.28, 0.13), 0.006, id, l);
        s.color = mix(a, b, hash1(id));
      } else if (how == 3) {
        // Mats, woven the other way from their neighbors, with a silk hem.
        vec2 g = floor(p / 1.8), q = mod(p, 1.8);
        if (mod(g.x + g.y, 2.0) > 0.5) q = q.yx;
        vec2 e = min(vec2(q.x, mod(q.y, 0.9)), vec2(1.8 - q.x, 0.9 - mod(q.y, 0.9)));
        float weave = sin(q.x * 330.0) * clamp(1.0 - w * 40.0, 0.0, 1.0);
        s.color = a * (0.92 + 0.08 * weave + 0.12 * (soft(vec2(q.x * 40.0, q.y * 3.0)) - 0.5));
        float hem = smoothstep(0.055, 0.045, e.y);
        s.color = mix(s.color, b, hem);
        on = 1.0 - 0.6 * line(min(e.x, e.y), 0.006, w);
        s.rough = 0.85;
        s.shine = 0.1;
      } else if (how == 4) {
        on = tiles(vec2(p.x + floor(p.y / 0.18) * 0.83, p.y), vec2(2.4, 0.18), 0.004, id, l);
        s.color = mix(a, b, hash1(id)) * mix(0.84, 1.1, cloudy(vec2(p.x * 1.4 + hash1(id) * 40.0, p.y * 26.0)));
      } else {
        float edge = cracks(p / 1.1, id) * 1.1;
        s.color = mix(a, b, step(0.74, hash1(id))) * mix(0.86, 1.08, hash1(id + 3.0));
        float vein = line(edge, 0.008 + 0.014 * soft(p * 3.0), w);
        s.color = mix(s.color, second, vein);
        s.metal = vein;
        s.rough = 0.12 + 0.2 * fine;
        s.shine = 1.1;
      }
      s.color *= mix(0.5, 1.0, on) * (0.88 + 0.22 * big);
      s.lean = l * 0.4;
      return;
    }
    vec3 c = ROOM_WALL[room];
    int how = ROOM_WALLS[room];
    float y = p.y - ROOM_LO[room].y;
    if (how == 0) {
      // Lacquer in frames, each with a thin gold ring let into it.
      float on = tiles(p, vec2(1.6, 1.95), 0.016, id, l);
      vec2 q = (fract(p / vec2(1.6, 1.95)) - 0.5) * vec2(1.6, 1.95);
      vec2 e = abs(q);
      c *= mix(0.88, 1.1, hash1(id)) * (0.86 + 0.24 * big);
      c = mix(c, c * 0.66, clamp(step(0.7, e.x) + step(0.87, e.y), 0.0, 1.0));
      float r = length(q);
      float gold = max(line(r - 0.52, 0.014, w), line(r - 0.44, 0.005, w)) * (0.55 + 0.45 * smoothstep(0.3, 0.5, fine));
      s.color = mix(c * mix(0.45, 1.0, on), second, gold);
      s.metal = gold;
      s.lean = l * 0.4;
      s.rough = 0.16;
      s.shine = 0.9;
    } else if (how == 1) {
      // Glazed scales as high as a hand reaches, wash above.
      vec2 way;
      float d = scales(p, 0.16, id, way);
      float dim = clamp(1.0 - w * 3.0, 0.0, 1.0);
      vec3 t = c * mix(1.0, mix(0.66, 1.3, hash1(id)) * (1.0 - 0.5 * smoothstep(0.78, 1.0, d)), dim);
      t = mix(t, second, step(0.93, hash1(id + 4.0)) * 0.85 * dim);
      float wash = smoothstep(2.56 - w, 2.56 + w, y);
      s.color = mix(t, mix(second, c, 0.12) * (0.84 + 0.24 * big), wash);
      float rail = line(y - 2.56, 0.035, w);
      s.color = mix(s.color, vec3(0.56, 0.05, 0.02), rail);
      s.lean = (way * 0.3 + (vec2(hash1(id + 1.0), hash1(id + 2.0)) - 0.5) * 0.12) * dim * (1.0 - wash);
      s.rough = mix(0.14, 0.8, wash);
      s.shine = mix(1.1, 0.1, wash);
    } else if (how == 2) {
      // Painted tiles: every one has two quarter circles, laid whichever way they came out of the box.
      float on = tiles(p, vec2(0.24), 0.003, id, l);
      vec2 q = fract(p / 0.24);
      if (hash1(id) > 0.5) q.x = 1.0 - q.x;
      float dim = clamp(1.0 - w * 4.0, 0.0, 1.0);
      float r = min(length(q), length(1.0 - q));
      float ink = max(line(r - 0.5, 0.13, w / 0.24), line(r - 0.25, 0.035, w / 0.24));
      ink = mix(0.36, ink, dim);
      s.color = mix(c, second * mix(0.75, 1.35, hash1(id + 2.0)), ink) * mix(0.6, 1.0, on) * (0.92 + 0.12 * big);
      s.lean = l * 0.5 + (vec2(hash1(id + 1.0), hash1(id + 5.0)) - 0.5) * 0.05;
      s.rough = 0.12;
      s.shine = 1.0;
    } else if (how == 3) {
      // Quilted silk, buttoned down.
      vec2 q = vec2(p.x + p.y, p.x - p.y) / 0.46, f = fract(q) - 0.5;
      float dim = clamp(1.0 - w * 2.4, 0.0, 1.0);
      float seam = 0.5 - max(abs(f.x), abs(f.y));
      s.color = c * mix(1.0, mix(0.62, 1.06, smoothstep(0.0, 0.16, seam)), dim) * (0.9 + 0.18 * big);
      s.lean = -vec2(f.x + f.y, f.x - f.y) * 0.75 * dim;
      vec2 b = fract(q + 0.5) - 0.5;
      float button = smoothstep(0.085, 0.07, length(b)) * dim;
      s.color = mix(s.color, second, button);
      s.metal = button;
      s.rough = 0.42;
      s.shine = 0.45;
      float rail = step(y, 0.24);
      s.color = mix(s.color, vec3(0.42, 0.05, 0.03), rail);
      s.lean *= 1.0 - rail;
    } else if (how == 4) {
      // Gold leaf that gets thicker the higher you climb.
      float gold = leafed(p) * smoothstep(0.98, 0.72, cloudy(p * 0.45 + 2.0) + 0.62 - y * 0.075);
      s.color = mix(c * (0.8 + 0.34 * big), second * (0.8 + 0.4 * hash1(floor(p / 0.11))), gold);
      s.metal = gold;
      s.rough = mix(0.5, 0.3, gold);
      s.shine = mix(0.4, 1.0, gold);
      s.lean = gold * (vec2(hash1(floor(p / 0.11)), hash1(floor(p / 0.11) + 3.0)) - 0.5) * 0.16;
    } else if (how == 6) {
      // Folded paper from floor to ceiling, like the inside of a fan.
      float k = p.x / 0.3, f = fract(k) - 0.5;
      float dim = clamp(1.0 - w * 2.2, 0.0, 1.0);
      s.color = c * (0.94 + 0.1 * fine) * mix(1.0, f < 0.0 ? 1.1 : 0.86, dim);
      s.lean = vec2(sign(f) * -0.42 * dim, 0.0);
      float band = line(y - 0.95, 0.06, w) + line(y - 3.2, 0.06, w);
      s.color = mix(s.color, second, clamp(band, 0.0, 1.0));
      s.rough = 0.8;
    } else {
      // Cut stone in rings, a hand high, with gold run into the seams.
      vec2 slab = vec2(1.85, 1.95), g = floor(p / slab), f = fract(p / slab) - 0.5;
      f = abs(f) * slab;
      vec2 q = f + 0.35 * vec2(cloudy(f * 1.6 + g), cloudy(f * 1.6 + g + 9.0));
      float r = length(q) * (3.2 + hash1(g)) + 2.2 * cloudy(q * 1.3 + g * 3.0);
      float ringed = 0.5 + 0.5 * sin(r * 6.0);
      float dim = clamp(1.0 - w * 3.0, 0.0, 1.0);
      s.color = c * mix(0.75, mix(0.3, 1.5, ringed * ringed), dim) * (0.85 + 0.3 * fine);
      vec2 e = slab * 0.5 - f;
      float seam = line(min(e.x, e.y), 0.012, w);
      s.color = mix(s.color, second, seam);
      s.metal = seam;
      s.rough = 0.08;
      s.shine = 1.2;
    }
  }

  /** Roofs are painted for whoever looks down on them. */
  void fromAbove(inout Surface s, vec2 p, float big, float fine) {
    vec2 id, way;
    float w = fwidth(p.x) + fwidth(p.y) + 1e-4;
    vec3 cream = vec3(0.8, 0.7, 0.5), red = extra[1], deep = vec3(0.02, 0.07, 0.36), jade = vec3(0.02, 0.32, 0.27);
    vec3 c;
    if (p.x > 17.0) {
      // Waves over the workshop.
      float d = scales(p, 1.6, id, way);
      float band = step(0.5, fract(d * 3.0 - 0.02));
      c = mix(mix(deep, extra[0], hash1(id)), cream, band * 0.8);
      c = mix(c, extra[2], line((1.0 - d) * 1.6, 0.03, w));
    } else if (p.x > -8.5) {
      // A sun over the office.
      vec2 q = p - vec2(1.5, -14.0);
      float r = length(q), a = atan(q.y, q.x) / 6.2831853 * 28.0;
      float ray = smoothstep(-w * 3.0, w * 3.0, (abs(fract(a) - 0.5) - 0.25) * r * 0.22);
      c = mix(red, cream, r < 3.2 ? step(2.7, r) : ray);
    } else if (p.y < -10.5) {
      // An eye over the shops.
      vec2 q = p - vec2(-22.0, -18.0);
      float lid = length(vec2(q.x * 0.62, abs(q.y) + 3.4)) - 6.4, r = length(q);
      c = lid > 0.0 ? mix(red, red * 0.6, step(0.5, fract(lid * 1.1))) : cream;
      if (lid < 0.0 && r < 2.5) c = r < 1.0 ? deep * 0.4 : mix(jade, extra[2], step(0.5, fract(atan(q.y, q.x) * 5.0)) * 0.6);
      c = mix(c, extra[2], line(lid, 0.07, w));
    } else {
      float d = scales(p, 0.55, id, way);
      c = jade * mix(0.7, 1.5, hash1(id)) * (1.0 - 0.45 * smoothstep(0.75, 1.0, d));
      c = mix(c, cream, step(0.9, hash1(id + 2.0)) * 0.8);
    }
    // Sun and feet have been at it for years.
    float gone = smoothstep(0.6, 0.72, cloudy(p * 0.7 + 11.0) + 0.25 * fine);
    s.color = mix(c * (0.78 + 0.34 * big), vec3(0.42, 0.33, 0.25) * (0.8 + 0.4 * fine), gone * 0.65);
    s.rough = 0.75;
    s.shine = 0.2;
  }

  /** Paper, lacquer and gold leaf over dead machines. */
  void festival(inout Surface s, vec2 p, float wall, float big, float fine) {
    vec2 id;
    float up = vNormal.y;
    int room = -1;
    if ((vSkin >= 2 && vSkin <= 4) || vSkin == 6 || vSkin == 7 || vSkin == 12) {
      room = roomOf(vPlace + vNormal * 0.1);
      if (room >= 0 && (ROOM_WALLS[room] != 5 || abs(up) > 0.5)) {
        indoors(s, room, p, up, big, fine);
        return;
      }
      if (room >= 0) s.color = ROOM_WALL[room];
      if (room < 0 && up > 0.5 && vPlace.y > 4.3 && vPlace.y < 9.0) {
        fromAbove(s, p, big, fine);
        return;
      }
    }
    if (vSkin == 0) {
      // Glazed slabs, broken and mended with gold.
      float edge = cracks(p / 1.7, id) * 1.7;
      float tone = hash1(id);
      vec3 c = mix(s.color, extra[0], step(0.72, tone) * 0.8) * mix(0.72, 1.3, hash1(id + 3.0));
      c = mix(c, vec3(0.93, 0.87, 0.76), step(0.93, tone));
      c *= 0.82 + 0.34 * big;
      float vein = line(edge, 0.012 + 0.022 * soft(p * 3.0));
      s.color = mix(c, extra[2], vein);
      s.metal = vein;
      s.lean = (vec2(hash1(id + 1.0), hash1(id + 2.0)) - 0.5) * 0.035 * (1.0 - vein);
      s.rough = mix(0.1 + 0.25 * fine, 0.3, vein);
      s.shine = 1.1;
    } else if (vSkin == 1) {
      // The alleys are paved with what was left over, set in rows of fans.
      vec2 way;
      float d = scales(p, 0.8, id, way);
      float ring = floor(d * 5.0), w = fwidth(p.x) + fwidth(p.y) + 1e-4;
      float a = atan(way.x, way.y) * (ring + 1.0) * 1.4;
      vec2 stone = vec2(ring + id.y * 7.0, floor(a) + id.x * 13.0);
      float gap = max(line((fract(d * 5.0) - 0.5) * 0.16 - 0.08, 0.008, w), line((fract(d * 5.0) - 0.5) * 0.16 + 0.08, 0.008, w));
      vec3 c = s.color * mix(0.72, 1.18, hash1(stone));
      c = mix(c, extra[1] * 0.9, step(0.9, hash1(stone + 4.0)) * 0.8);
      c = mix(c, vec3(0.12, 0.2, 0.5), step(0.93, hash1(stone + 8.0)) * 0.8);
      s.color = c * mix(1.0, 0.5, gap) * (0.8 + 0.3 * big);
      s.rough = 0.5;
      s.shine = 0.4;
    } else if (vSkin == 2 && room < 0) {
      // Lacquer boards in frames, rubbed through at shoulder height.
      vec2 l;
      float on = tiles(p, vec2(1.6, 2.1), 0.02, id, l);
      vec2 q = abs(fract(p / vec2(1.6, 2.1)) - 0.5) * vec2(1.6, 2.1);
      float frame = step(0.68, q.x) + step(0.93, q.y);
      vec3 c = s.color * mix(0.86, 1.1, hash1(id)) * (0.84 + 0.26 * big);
      c = mix(c, c * 0.72, clamp(frame, 0.0, 1.0));
      float rubbed = smoothstep(0.62, 0.72, cloudy(p * 1.4 + 3.0) + 0.22 * fine - 0.05 * abs(p.y - 1.2));
      c = mix(c, extra[1], rubbed * 0.8);
      s.color = c * mix(0.4, 1.0, on);
      s.lean = l * 0.4;
      s.rough = mix(0.14, 0.7, rubbed);
      s.shine = mix(1.0, 0.1, rubbed);
    } else if (vSkin == 3 || room >= 0) {
      // Sheet over sheet of pasted paper, corners lifting.
      vec3 c = s.color;
      vec2 l = vec2(0.0);
      for (int i = 0; i < 3; i++) {
        float k = float(i);
        vec2 size = vec2(0.62, 0.88) * (1.0 + 0.35 * k), q = p + vec2(k * 0.37, k * 0.53);
        q.x += floor(q.y / size.y) * 0.21;
        vec2 sheet = floor(q / size), f = fract(q / size) - 0.5;
        float h = hash1(sheet + k * 13.0);
        if (h < 0.45) continue;
        float tilt = (hash1(sheet + 2.0 + k) - 0.5) * 0.14;
        f = mat2(cos(tilt), sin(tilt), -sin(tilt), cos(tilt)) * f;
        vec2 e = 0.44 - abs(f) + (soft(p * 9.0 + k * 3.0) - 0.5) * 0.02;
        float d = min(e.x * size.x, e.y * size.y), w = fwidth(p.x) + 1e-3;
        float in_ = smoothstep(0.0, w, d);
        vec3 tint = h > 0.97 ? mix(extra[1], s.color, 0.25) : mix(s.color * vec3(1.0, 0.94, 0.8), vec3(0.95, 0.9, 0.8), hash1(sheet + 7.0));
        // Rows of brushed words nobody can read any more.
        float row = fract(f.y * 9.0), word = step(0.34, hash1(floor(vec2(f.x * 22.0, f.y * 9.0)) + sheet)) * step(abs(f.x), 0.34) * step(abs(f.y), 0.36);
        float ink = word * step(0.3, row) * step(row, 0.72) * clamp(1.0 - w * 14.0, 0.0, 1.0);
        tint = mix(tint, mix(extra[1], extra[0], step(0.72, h)) * 0.7, ink * 0.6 * step(h, 0.94));
        c = mix(c, tint * (0.9 + 0.14 * fine), in_);
        c *= 1.0 - 0.22 * in_ * smoothstep(0.02, 0.0, d);
        l += f * in_ * 0.12;
      }
      s.color = c * (0.86 + 0.2 * big);
      s.lean = l;
    } else if (vSkin == 4) {
      vec3 c = s.color * (0.8 + 0.34 * big);
      float gold = leafed(p) * smoothstep(0.5, 0.62, cloudy(p * 0.21 + 2.0));
      s.color = mix(c, extra[2] * (0.8 + 0.4 * hash1(floor(p / 0.11))), gold);
      s.metal = gold;
      s.rough = mix(0.6, 0.3, gold);
      s.shine = mix(0.3, 1.0, gold);
      s.lean = gold * (vec2(hash1(floor(p / 0.11)), hash1(floor(p / 0.11) + 3.0)) - 0.5) * 0.16;
    } else if (vSkin == 5 || vSkin == 17) {
      s.color *= 0.86 + 0.22 * big;
      s.rough = 0.12;
      s.shine = 1.0;
    } else if (vSkin == 16 || vSkin == 9 || vSkin == 10) {
      // Everything solid is somebody's old machine.
      vec2 l;
      float on = tiles(p, vec2(0.86, 0.22), 0.006, id, l);
      vec2 q = vec2(fract(p.x / 0.86) * 0.86, fract(p.y / 0.22) * 0.22);
      float what = hash1(id), dim = clamp(1.0 - fwidth(p.x) * 18.0, 0.0, 1.0);
      float inside = step(0.06, q.x) * step(q.x, 0.8) * step(0.045, q.y) * step(q.y, 0.175);
      float hole = what < 0.42 ? smoothstep(0.1, 0.3, abs(fract(q.x / 0.03) - 0.5)) : what < 0.7 ? step(max(abs(fract(q.x / 0.075) - 0.5), abs(fract(q.y / 0.065) - 0.5)), 0.32) : 0.0;
      s.color = mix(s.color, hash1(id + 8.0) > 0.86 ? extra[1] : s.color, 0.9) * mix(0.8, 1.14, hash1(id + 5.0)) * mix(1.0, 1.0 - 0.75 * hole * inside, dim) * mix(0.35, 1.0, on);
      s.lean = l * 0.5;
      s.rough = 0.35;
      s.shine = 0.6;
    }
  }

  /** A ceiling panel behind paper and a lattice, so that it is bright without being bare light. */
  vec3 papered(vec2 p) {
    vec2 q = abs(fract(p / 0.25) - 0.5) * 0.25;
    float w = fwidth(p.x) + fwidth(p.y) + 1e-4;
    float bar = max(line(q.x - 0.125, 0.012, w), line(q.y - 0.125, 0.012, w));
    vec3 c = paint[22] * lamps * 0.085 * (0.75 + 0.35 * cloudy(p * 9.0));
    return mix(c, c * vec3(0.3, 0.05, 0.03), max(bar, step(0.5, abs(vNormal.x) + abs(vNormal.z))));
  }

  void main() {
    vec3 n = normalize(vNormal);
    vec3 a = abs(n);
    // The surface laid flat: right and up along it, in meters.
    vec3 right = a.x > 0.5 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
    vec3 up = a.y > 0.5 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
    vec2 p = vec2(dot(vPlace, right), dot(vPlace, up));
    float wall = 1.0 - a.y;
    vec3 eye = cameraPosition - vPlace;
    float far = length(eye);
    vec3 look = eye / far;

    vec3 color = paint[vSkin];
    vec2 lean = vec2(0.0), id = vec2(0.0);
    float rough = 0.85, shine = 0.0;
    float big = cloudy(p * 0.45), fine = cloudy(p * 6.0);
    vec3 base = color;

    if (vSkin == 0) {
      // Paving: long slabs in broken rows, each cut from slightly different stone.
      vec2 q = p;
      q.x += floor(p.y / 0.62) * 0.47;
      float on = tiles(q, vec2(1.24, 0.62), 0.008, id, lean);
      float tone = hash1(id);
      color *= mix(0.86, 1.1, tone) * mix(vec3(1.0), vec3(1.05, 0.99, 0.93), hash1(id + 3.0));
      color *= mix(0.62, 1.0, on);
      rough = 0.55 + 0.3 * fine;
      shine = 0.25;
    } else if (vSkin == 1) {
      color *= 0.9 + 0.25 * fine * big;
      rough = 0.9;
    } else if (vSkin <= 4) {
      // Plaster: brushed by hand, darker near the ground and streaked under edges.
      float streak = cloudy(vec2(p.x * 5.0, p.y * 0.35));
      color *= 0.88 + 0.2 * big + 0.06 * fine;
      float low = smoothstep(1.1, 0.0, vFoot.x) * wall, high = smoothstep(1.4, 0.0, vFoot.y) * wall;
      color = mix(color, color * color * 0.8, clamp(low * (0.35 + 0.5 * streak) + high * smoothstep(0.42, 0.75, streak) * 0.55, 0.0, 0.7));
      lean = (vec2(cloudy(p * 3.0 + 0.05), cloudy(p * 3.0 + 9.0)) - 0.5) * 0.22;
    } else if (vSkin == 5) {
      color *= 0.94 + 0.1 * fine;
      rough = 0.6;
      shine = 0.2;
    } else if (vSkin == 6) {
      // Glazed tiles, never quite the same color twice.
      float on = tiles(p, vec2(0.15), 0.004, id, lean);
      color *= mix(0.7, 1.25, hash1(id)) * mix(0.55, 1.0, on);
      color = mix(color, color.gbr, 0.14 * step(0.86, hash1(id + 11.0)));
      lean += (vec2(hash1(id + 1.0), hash1(id + 2.0)) - 0.5) * 0.08;
      rough = 0.18;
      shine = 1.0;
    } else if (vSkin == 7) {
      // Floors in large squares, two tones.
      float on = tiles(p, vec2(0.6), 0.003, id, lean);
      float odd = mod(id.x + id.y, 2.0);
      float fade = clamp(1.0 - fwidth(p.x) * 1.6, 0.0, 1.0);
      color *= mix(1.0, mix(0.84, 1.08, odd), fade) * mix(0.8, 1.0, on);
      rough = 0.35;
      shine = 0.6;
    } else if (vSkin == 8 || vSkin == 9 || vSkin == 16) {
      // Planks along the longer way.
      vec2 q = vTall == 1 ? p.yx : p;
      float on = tiles(vec2(q.x + floor(q.y / 0.16) * 0.7, q.y), vec2(2.2, 0.16), 0.004, id, lean);
      float ring = cloudy(vec2(q.x * 1.4 + hash1(id) * 40.0, q.y * 26.0));
      color *= mix(0.78, 1.14, hash1(id)) * mix(0.78, 1.1, ring) * mix(0.45, 1.0, on);
      rough = 0.55;
      shine = 0.35;
    } else if (vSkin == 10 || vSkin == 11) {
      float on = tiles(p, vec2(0.9, 0.9), 0.005, id, lean);
      color *= mix(0.92, 1.06, hash1(id)) * mix(0.6, 1.0, on) * (0.95 + 0.08 * soft(vec2(p.x * 2.0, p.y * 220.0)));
      rough = 0.32;
      shine = 0.8;
    } else if (vSkin == 12) {
      color *= 0.86 + 0.24 * big + 0.1 * soft(p * 40.0);
      rough = 0.95;
    } else if (vSkin == 14 || vSkin == 15) {
      // Cloth in wide stripes, with the weave showing up close.
      float w = fwidth(p.x) * 0.7;
      float s = smoothstep(-w, w, abs(fract(p.x / 0.7) - 0.5) - 0.25);
      color = mix(color, mix(color, vec3(0.95, 0.9, 0.82), 0.8), s * grain);
      color *= 0.94 + 0.08 * sin(p.x * 260.0) * sin(p.y * 260.0) * clamp(1.0 - fwidth(p.x) * 120.0, 0.0, 1.0);
      lean = vec2(sin(p.x * 2.4 + p.y) * 0.1, 0.0);
      rough = 0.95;
    } else {
      color *= 0.9 + 0.2 * fine;
    }
    color = mix(base, color, mix(0.45, 1.0, step(0.9, grain)));
    Surface s = Surface(color, lean, rough, shine, 0.0);
    if (style > 0) {
      Surface own = Surface(base, vec2(0.0), 0.85, 0.0, 0.0);
      Surface was = own;
      if (style == 1) seaside(own, p, wall, big, fine);
      else if (style == 2) hothouse(own, p, wall, big, fine);
      else festival(own, p, wall, big, fine);
      if (own != was) s = own;
    }
    color = s.color;
    lean = s.lean;
    rough = s.rough;
    shine = s.shine;
    float metal = s.metal;

    // Edges in the open are rounded and rubbed pale.
    vec4 e = 1.0 - smoothstep(vec4(0.0), vec4(0.028), vEdges);
    lean += vec2(e.y - e.x, e.w - e.z) * 0.9;
    float worn = max(max(e.x, e.y), max(e.z, e.w));
    vec3 rubbed = style == 3 && vSkin == 5 ? extra[2] : mix(color, vec3(0.9), 0.35);
    color = mix(color, rubbed, worn * (0.4 + 0.6 * fine));
    n = normalize(n + right * lean.x + up * lean.y);

    vec3 bounced = texture2D(lightMap, vSheet).rgb;
    float sun = max(0.0, dot(n, sunWay));
    if (sun > 0.0) sun *= sunny(vPlace, normalize(vNormal));
    // Leaning surfaces catch the bounced light a little differently, or bumps vanish in the shade.
    bounced *= 1.0 + dot(n - normalize(vNormal), vec3(0.2, 0.9, 0.2)) * 0.8;
    vec3 c = color * (1.0 - metal) * (bounced + sunColor * sun + thoughts(vPlace, n));

    vec3 mirror = reflect(-look, n);
    float edgeOn = pow(1.0 - max(0.0, dot(n, look)), 5.0);
    vec3 amount = shine * mix(vec3((0.04 + 0.6 * edgeOn) * (1.0 - rough * 0.6)), mix(color, vec3(1.0), edgeOn * 0.6), metal);
    if (shine > 0.0) c += amount * reflected(vPlace, mirror, rough, bounced);
    float tight = mix(900.0, 14.0, sqrt(rough));
    c += sunColor * sun * shine * mix(vec3(0.06 + edgeOn), color, metal) * pow(max(0.0, dot(mirror, sunWay)), tight) * tight * 0.02;

    if (vSkin == 19 || vSkin == 20) c += color * 0.35;
    if (vSkin == 22) c = style == 3 ? papered(p) : color * lamps;
    if (vSkin == 21) c += color * (1.1 + 0.4 * sin(time * 2.0));
    gl_FragColor = vec4(hazed(c, far), 1.0);
  }`;
