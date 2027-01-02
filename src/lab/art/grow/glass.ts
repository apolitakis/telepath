import { BufferAttribute, BufferGeometry, CustomBlending, FrontSide, GLSL3, NormalBlending, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, Vector3, type IUniform, type Texture } from 'three';
import { HAZE } from './air.ts';
import { FIELD_NONE, FIELD_READ, SKY } from './light.ts';
import { MANNER_GLASS, MANNER_GLAZED, MANNER_LIKE } from './newyork/index.ts';
import { NOISE } from './noise.ts';
import { SHINE, SHINE_CITY, shared } from './skin.ts';

/** How a wall of windows is made up. All in meters. */
export interface Front {
  bay: number;
  floor: number;
  /**
   * 0 offices behind curtain wall, 1 flats with punched windows, 2 a plant floor behind louvers, 3 flats with glass doors to a balcony,
   * 4 a loft with tall windows, 5 a brick house with sashes, 6 a wooden house, 7 a hall with a strip of glass under its eaves.
   * From 8 on they are the fronts of New York, in newyork/index.ts. */
  kind: number;
  seed: number;
  /** Part of the rooms with light on. */
  awake: number;
  /** 0 is close by and mirrors the street, 1 is far off. */
  far: 0 | 1;
  /** The solid parts between the panes. */
  wall: number;
  /** Rooms' depth. */
  deep?: number;
  /** Posts and floor edges drawn by the shader, as parts of a bay and of a floor, for towers too far off to build them. */
  post?: number;
  slab?: number;
}

type P3 = [number, number, number];
const UP = new Vector3(0, 1, 0);

/** Collects walls of windows into one mesh. */
export class Windows {
  /** Everything added is moved here: x, z and a turn in degrees. */
  at: [x: number, z: number, turn: number] = [0, 0, 0];
  private p: number[] = [];
  private n: number[] = [];
  private cell: number[] = [];
  private room: number[] = [];
  private more: number[] = [];
  private wall: number[] = [];
  private index: number[] = [];

  /** A wall from a to b, seen from the side where a is on the left. */
  pane(a: [number, number], b: [number, number], y0: number, y1: number, f: Front, u0 = 0, v0 = 0): void {
    this.leaning([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], f, u0, v0);
  }

  /** The same between any four corners: lower left, lower right, upper right, upper left. */
  leaning(a: P3, b: P3, c: P3, d: P3, f: Front, u0 = 0, v0 = 0, bays?: number, from?: number, to?: number): void {
    const [ox, oz, turn] = this.at;
    const [va, vb, vc, vd] = [a, b, c, d].map((p) => new Vector3(...p).applyAxisAngle(UP, (turn * Math.PI) / 180).add(new Vector3(ox, 0, oz)));
    const n = vb.clone().sub(va).cross(vd.clone().sub(va)).normalize();
    const [long, high] = [va.distanceTo(vb), c[1] - a[1]];
    const first = this.p.length / 3;
    for (const [q, u, v] of [[va, 0, 0], [vb, 1, 0], [vc, 1, 1], [vd, 0, 1]] as const) {
      this.p.push(q.x, q.y, q.z);
      this.n.push(n.x, n.y, n.z);
      this.cell.push(u0 + (bays ? u * bays : (u * long) / f.bay), from !== undefined && to !== undefined ? from + v * (to - from) : v0 + (v * high) / f.floor, f.bay, f.floor);
      this.room.push(f.seed, f.kind, f.awake, f.far);
      this.more.push(f.deep ?? (f.kind === 0 ? 9 : 4.5), f.post ?? 0, f.slab ?? 0);
      this.wall.push((f.wall >> 16) & 255, (f.wall >> 8) & 255, f.wall & 255, 255);
    }
    this.index.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }

  geometry(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.n), 3));
    g.setAttribute('cell', new BufferAttribute(new Float32Array(this.cell), 4));
    g.setAttribute('room', new BufferAttribute(new Float32Array(this.room), 4));
    g.setAttribute('deep', new BufferAttribute(new Float32Array(this.more), 3));
    g.setAttribute('wall', new BufferAttribute(new Uint8Array(this.wall), 4, true));
    g.setIndex(this.index);
    return g;
  }
}

/** What a television shows, as far as a room can tell: one cut after another, each in another light. */
export const TELLY = /* glsl */ `
vec3 telly(float t, float own) {
  float at = t / 2.7 + own * 91.0; vec3 cut = h3(ivec3(int(floor(at)), int(own * 9973.0), 77)), next = h3(ivec3(int(floor(at)) + 9000, int(own * 9973.0), 78));
  return mix(vec3(0.16, 0.34, 0.80), cut.x < 0.3 ? vec3(0.95, 0.62, 0.34) : cut.x < 0.5 ? vec3(0.30, 0.62, 0.42) : vec3(0.52, 0.62, 0.80), cut.z * 0.8) * (0.45 + 0.85 * mix(cut.y, next.y, fract(at) * 0.5));
}
`;

/** From which number on a flat has its television on. */
export const TV_OWNERS = 0.91;
export const FLAT_TURN = 900, FIRM_TURN = 1500;
/** What is known about every room without looking in: how bright, how warm, and where its window is. Needs NOISE. */
export const ROOMS = /* glsl */ `
struct RoomLight { float lamp, tone; int first, span; vec3 own; };
vec3 warmth(float t) { // 2700 to 6500 kelvin
  return mix(mix(vec3(1.0, 0.60, 0.27), vec3(1.0, 0.82, 0.62), smoothstep(0.0, 0.5, t)), vec3(0.80, 0.92, 1.0), smoothstep(0.5, 1.0, t));
}
/** The window in its cell, as parts of a bay and a floor: left, bottom, right, top. */
// 0 is a wall of glass, 1 a window of a flat, 2 none, 3 doors to a balcony. Then the tall windows of a loft, of a brick house, of a wooden one, and those under the eaves of a hall.
/** Fronts of New York bring their own holes, and borrow one of the city's windows. */
int like(int kind) {
${MANNER_LIKE}
  return kind;
}
/** Curtain walls, whose glass takes the color given as their wall. */
bool glazed(int kind) {
${MANNER_GLAZED}
  return false;
}
vec4 opening(int kind) {
${MANNER_GLASS}
  return kind == 0 ? vec4(0.018, 0.20, 0.982, 0.985) : kind == 1 ? vec4(0.18, 0.30, 0.82, 0.86) : kind == 4 ? vec4(0.13, 0.17, 0.87, 0.88)
    : kind == 5 ? vec4(0.24, 0.20, 0.76, 0.80) : kind == 6 ? vec4(0.14, 0.30, 0.86, 0.78) : kind == 7 ? vec4(0.06, 0.60, 0.94, 0.86) : vec4(0.07, 0.03, 0.93, 0.84);
}
/** Most rooms are plain. One in thirty is a bar, a studio or somebody with a lamp they like. */
vec3 mood(float a, float b) { return a > 0.033 ? vec3(1.0) : b < 0.3 ? vec3(1.3, 0.25, 0.75) : b < 0.55 ? vec3(0.25, 0.8, 1.2) : b < 0.8 ? vec3(1.4, 0.3, 0.2) : vec3(0.4, 1.1, 0.6); }
/** Seconds after which everybody has thought again about their lamp, each flat and each firm at a moment of its own. */
const float FLAT_TURN = ${FLAT_TURN.toFixed(1)}, FIRM_TURN = ${FIRM_TURN.toFixed(1)};
float again(float was, float moment, float turn) { return fract(was + 0.618034 * floor(seconds / turn + fract(moment * 7.31))); }
RoomLight roomLight(int kind, ivec2 i, int sd, float awake) {
  kind = like(kind);
  RoomLight r; vec3 pane = h3(ivec3(i, sd)), more = h3(ivec3(i, sd + 7)), level = h3(ivec3(i.y, 13, sd));
  if (kind == 0) {
    // Offices. Firms take some bays of a floor, or all of it, and light them together.
    r.span = 3 + int(level.x * 6.0); int firm = (i.x + int(level.y * 40.0)) / r.span; r.first = firm * r.span - int(level.y * 40.0);
    r.own = h3(ivec3(firm, i.y, sd + 3));
    float whole = step(level.z, awake * 0.45);
    r.lamp = max(whole, step(again(r.own.x, r.own.y, FIRM_TURN), awake * 0.75)) * mix(0.35, 1.0, r.own.y) * mix(1.0, step(pane.x, 0.93), 0.7);
    r.lamp = max(r.lamp, 0.018 * step(0.5, r.own.z));
    r.tone = clamp(mix(0.72, r.own.z, 0.75), 0.0, 1.0);
  } else {
    // Flats. Every window is its own life.
    r.span = 1; r.first = i.x; r.own = more;
    r.lamp = kind == 2 ? 0.0 : step(again(pane.x, pane.z, FLAT_TURN), awake) * mix(0.18, 1.0, pane.y * pane.y); r.tone = pane.z < 0.62 ? pane.z * 0.62 : 0.55 + 0.45 * more.z;
  }
  return r;
}
`;

/** A picture of the real rooms near you, see src/render/rooms, and how far they reach. 0 while nobody draws any. Its alpha is how far the glass is that each pixel was seen through. */
export const roomPicture = { rooms: { value: null as Texture | null }, roomsFar: { value: 0 } };

/** What a shader for the city starts with. `alone` leaves out everything that only this corner has. */
export const base = (alone = false): string => `precision highp sampler3D;\nuniform sampler2D rain; uniform float seconds; out vec4 result;\n${NOISE}\n${alone ? FIELD_NONE : FIELD_READ}\n${SKY}\n${HAZE}\n${alone ? SHINE_CITY : SHINE}\n`;

/** Glass with rooms behind it. The rooms aren't there: each pixel follows its own line of sight into a box. */
export function windowGlass(uniforms: Record<string, IUniform> = shared, alone = false): ShaderMaterial {
  return new ShaderMaterial({
    glslVersion: GLSL3, uniforms: alone ? { ...uniforms, ...roomPicture } : uniforms, side: FrontSide, defines: alone ? { ALONE: 1 } : {},
    vertexShader: /* glsl */ `in vec4 cell, room, wall; in vec3 deep; out vec3 vWorld; out vec2 vCell; flat out vec3 vN; flat out vec2 vSize; flat out vec4 vRoom, vWall; flat out vec3 vDeep;
      void main() { vCell = cell.xy; vSize = cell.zw; vRoom = room; vWall = wall; vDeep = deep; vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (w.xyz - cameraPosition), 1.0); }`,
    fragmentShader: /* glsl */ `${base(alone)}
      in vec3 vWorld; in vec2 vCell; flat in vec3 vN; flat in vec2 vSize; flat in vec4 vRoom, vWall; flat in vec3 vDeep;
      ${ROOMS}
      ${TELLY}
      uniform float reach, tidy;
      ${alone ? 'uniform samplerCube city; uniform vec4 cityAt; uniform sampler2D rooms; uniform float roomsFar;' : ''}
      /** 1 inside lo to hi, soft over a pixel, and right on average when a pixel holds many. */
      float bar(float x, float lo, float hi, float w) { return clamp((min(x + w * 0.5, hi) - max(x - w * 0.5, lo)) / max(w, 1e-5), 0.0, 1.0); }
      /** A dark shape in a room, seen from the window: 0 desk with a screen, 1 somebody standing, 2 a plant, 3 a shelf, 4 a chair. p in meters from the middle of its place, on the floor. */
      float shape(int what, vec2 p, float r) {
        if (what == 0) return max(step(abs(p.x), 0.72) * step(abs(p.y - 0.72), 0.025), max(step(abs(abs(p.x) - 0.66), 0.03) * step(p.y, 0.72), step(abs(p.x - 0.1 + 0.3 * r), 0.27) * step(abs(p.y - 1.02), 0.17)));
        if (what == 1) { float h = 1.45 + 0.16 * r; return max(step(length((p - vec2(0.0, h + 0.1)) * vec2(1.15, 1.0)), 0.115), max(step(abs(p.x), 0.2 - 0.12 * smoothstep(h - 0.14, h, p.y)) * step(abs(p.y - h * 0.76), h * 0.24), step(abs(abs(p.x) - 0.08), 0.068) * step(p.y, h * 0.55))); }
        if (what == 2) { float a = atan(p.x, p.y - 0.75), l = length(p - vec2(0.0, 0.85)); return max(step(l, 0.42 * (0.55 + 0.45 * abs(sin(a * 4.5 + r * 9.0)))), step(abs(p.x), 0.14 + p.y * 0.06) * step(p.y, 0.4)); }
        if (what == 3) return step(abs(p.x), 0.5) * step(p.y, 1.9) * max(step(0.42, abs(p.x) ), max(step(fract(p.y / 0.38), 0.1), step(fract(p.y / 0.38), 0.45 + 0.4 * h3(ivec3(floor(p.x / 0.07), floor(p.y / 0.38), 5)).x)));
        return max(step(abs(p.x), 0.24) * step(abs(p.y - 0.78), 0.26), step(abs(p.x), 0.05) * step(p.y, 0.5));
      }
      vec3 inside(vec2 at, vec3 d, vec2 room, float deep, float light, float tone, vec3 rnd, float px, bool office) {
        // at: where the line enters, in meters from the room's lower left corner. d: x right, y up, z in.
        vec3 inv = 1.0 / (d + vec3(1e-5));
        vec3 t = vec3(((d.x > 0.0 ? room.x : 0.0) - at.x) * inv.x, ((d.y > 0.0 ? room.y : 0.0) - at.y) * inv.y, deep * inv.z);
        float far = min(min(t.x, t.y), t.z), fine = smoothstep(0.35, 0.06, px);
        vec3 q = vec3(at, 0.0) + d * far, lampTone = warmth(tone), c;
        vec3 paint = mix(vec3(0.62, 0.60, 0.56), office ? vec3(0.40, 0.44, 0.50) : mix(vec3(0.62, 0.44, 0.30), vec3(0.34, 0.45, 0.42), step(0.6, rnd.z)), rnd.x);
        // Where the lamp is. A flat has one or two, an office has a ceiling full.
        vec3 bulb = vec3(room.x * (0.2 + 0.6 * rnd.y), rnd.x > 0.45 ? room.y - 0.5 : 1.3, deep * (0.25 + 0.5 * rnd.z));
        vec3 wn = far == t.y ? vec3(0.0, -sign(d.y), 0.0) : far == t.z ? vec3(0.0, 0.0, -1.0) : vec3(-sign(d.x), 0.0, 0.0), to = bulb - q;
        float fall_ = office ? 0.6 + 0.25 * q.y / room.y : 0.16 + 2.3 * max(dot(wn, to) / length(to), 0.1) / (0.7 + dot(to, to));
        float sink = 1.0 / (1.0 + 0.012 * q.z * q.z), w_ = px * (1.0 + q.z * 0.35);
        if (far == t.y && d.y > 0.0) {
          if (office) {
            // Four kinds of ceilings: panels in tiles, long lines of light, small spots, and bare concrete with pipes and hanging tubes.
            int type = int(rnd.x * 97.0) % 4; float on, off = h3(ivec3(floor(q.xz / vec2(1.8, 2.4)), int(rnd.y * 99.0))).x; c = vec3(0.34) * light;
            vec2 tile = abs(fract(q.xz / 0.6) - 0.5); c *= 1.0 - 0.3 * fine * step(type == 3 ? 9.0 : 0.47, max(tile.x, tile.y));
            if (type == 0) { vec2 g = q.xz / vec2(1.8, 2.4), w = vec2(w_) / vec2(1.8, 2.4); on = bar(fract(g.x), 0.34, 0.66, w.x) * bar(fract(g.y), 0.25, 0.75, w.y) * step(0.14, off) * 3.6; }
            else if (type == 1) { float g = q.z / 1.9 + rnd.y; on = bar(fract(g), 0.46, 0.54, w_ / 1.9) * 7.5 * step(0.25, q.x) * step(q.x, room.x - 0.25); }
            else if (type == 2) { vec2 g = fract(q.xz / 1.25) - 0.5; on = mix(smoothstep(0.055 + w_ * 0.5, 0.045, length(g) * 1.25) * 9.0, 0.09, smoothstep(0.1, 0.5, w_)); c *= 0.75; }
            else {
              c *= 0.22; float pipe = bar(fract(q.x / 1.7 + rnd.z), 0.4, 0.56, w_ / 1.7); c = mix(c, vec3(0.16, 0.165, 0.17) * light * (0.6 + 0.8 * fract(q.x / 1.7 + rnd.z)), pipe * 0.8);
              float g = q.x / 1.5; on = bar(fract(g), 0.47, 0.53, w_ / 1.5) * bar(fract(q.z / 2.1), 0.1, 0.8, w_ / 2.1) * 9.0;
            }
            c += on * light;
          } else { c = vec3(0.5) * light * fall_; c += 5.0 * light * smoothstep(0.24 + w_, 0.2, length(q.xz - bulb.xz)) * step(room.y - 0.6, bulb.y); }
        } else if (far == t.y) {
          c = mix(vec3(0.11, 0.10, 0.095), vec3(0.20, 0.12, 0.07), office ? 0.0 : step(0.4, rnd.x)) * light * fall_ * 1.4;
          c *= 0.85 + 0.3 * step(0.5, fract(q.x / (office ? 1.0 : 0.16))) * fine;
        } else {
          c = paint * light * fall_; float along = far == t.z ? q.x : q.z;
          // Doors, shelves, pictures and panels, each about the size it should be.
          float b = floor(along / 1.3), x = fract(along / 1.3) * 1.3; vec3 r = h3(ivec3(int(b), far == t.z ? 1 : 2, int(rnd.z * 997.0)));
          vec3 thing = mix(vec3(0.16, 0.12, 0.09), vec3(0.5, 0.45, 0.42), r.y) * mix(vec3(1.0), 0.5 + r.zxy, 0.5); float in_ = 0.0;
          if (r.x < 0.22) in_ = bar(x, 0.15, 1.05, w_) * bar(q.y, 0.0, 2.1, w_);
          else if (r.x < 0.5) { in_ = bar(x, 0.05, 1.25, w_) * bar(q.y, 0.0, 1.2 + r.z, w_); vec2 book = vec2(x / 0.06, q.y / 0.36); thing = mix(thing, h3(ivec3(floor(book), int(b))) * 0.5, 0.7 * step(0.12, fract(book.y)) * smoothstep(0.1, 0.03, w_)); }
          else if (r.x < 0.72) in_ = bar(x, 0.25, 0.95, w_) * bar(q.y, 1.3, 1.9, w_);
          c = mix(c, thing * light * fall_ * 1.2, in_ * 0.9);
          c *= 1.0 - 0.35 * smoothstep(0.25, 0.0, room.y - q.y) * (office ? 0.0 : 1.0) - 0.3 * smoothstep(0.3, 0.0, q.y);
        }
        c *= sink;
        // What stands in the room in three rows, dark against the light.
        for (int k = 0; k < 3; k++) {
          float z = k == 0 ? 0.55 : k == 1 ? 2.4 : 5.2, s = z * inv.z;
          if (s > far || z > deep) break;
          vec2 p = at + d.xy * s; float cellw = k == 0 ? 1.3 : 1.7; int n_ = int(floor(p.x / cellw)); vec3 r = h3(ivec3(n_, k, int(rnd.y * 991.0) + int(rnd.x * 83.0)));
          if (r.x < 0.3) continue;
          int what = office ? (r.y < 0.52 ? 0 : r.y < 0.62 ? 1 : r.y < 0.74 ? 2 : r.y < 0.86 ? 3 : 4) : (r.y < 0.22 ? 2 : r.y < 0.36 ? 1 : r.y < 0.62 ? 3 : r.y < 0.8 ? 4 : 0);
          vec2 o = vec2((fract(p.x / cellw) - 0.5) * cellw, p.y); 
          // People shift their weight, and now and then take a step.
          if (what == 1) { float st = seconds / (5.0 + 6.0 * r.x) + r.z * 40.0; o.x += 0.34 * (mix(h3(ivec3(int(floor(st)), n_, 3)).x, h3(ivec3(int(floor(st)) + 1, n_, 3)).x, smoothstep(0.72, 1.0, fract(st))) - 0.5); }
          float over = shape(what, o, r.z);
          if (over > 0.0) {
            vec3 dark = (what == 2 ? vec3(0.035, 0.07, 0.03) : what == 1 ? mix(vec3(0.05), vec3(0.22, 0.20, 0.19), r.z) : vec3(0.09, 0.085, 0.08)) * light * (0.55 + 0.5 * r.z);
            if (what == 0 && office && abs(o.y - 1.02) < 0.15 && r.z > 0.35) dark += mix(vec3(0.18, 0.36, 0.60), vec3(0.5), r.x - 0.3) * max(light, 0.25) * 0.9;
            c = mix(c, dark, fine); break;
          }
        }
        return c * lampTone * mood(fract(rnd.x * 53.7 + rnd.z * 91.3), rnd.y);
      }
      void main() {
        vec3 n = vN, v = normalize(cameraPosition - vWorld), t = normalize(cross(vec3(0.0, 1.0, 0.0), n));
        vec2 w = fwidth(vCell); vec2 id = floor(vCell), f = vCell - id;
        float seed = vRoom.x; int kind = int(vRoom.y + 0.5); bool near = vRoom.w < 0.5;
        ivec2 i = ivec2(id); int sd = int(seed);
        vec3 pane = h3(ivec3(i, sd)), more = h3(ivec3(i, sd + 7)), level = h3(ivec3(i.y, 13, sd));
        vec3 d = vec3(dot(-v, t), -v.y, dot(v, n)), wallColor = pow(vWall.rgb, vec3(2.2));
        float px = max(w.x * vSize.x, w.y * vSize.y);
        vec4 weather = texture(rain, vec2((vWorld.x + vWorld.z) / 9.0, vWorld.y / 9.0)); weather.rgb *= weather.rgb;
        float glass, frame = 0.0; vec3 room = vec3(0.0); float lamp = 0.0, tone;
        vec2 lo, hi;
        RoomLight about = roomLight(kind, i, sd, vRoom.z); lamp = about.lamp; tone = about.tone; vec4 hole = opening(kind); lo = hole.xy; hi = hole.zw; kind = like(kind);
        // Close by, somebody has furnished the room for real.
        float real = 0.0; vec3 there = vec3(0.0);
      #ifdef ALONE
        float away = distance(cameraPosition, vWorld);
        if (away < roomsFar) { vec4 seen_ = texelFetch(rooms, ivec2(gl_FragCoord.xy), 0); there = seen_.rgb; real = smoothstep(roomsFar, roomsFar * 0.8, away) * step(abs(seen_.a - away), 0.2 + 0.03 * away); }
      #endif
        if (kind == 0) {
          int span = about.span, first = about.first; vec3 own = about.own;
          glass = bar(f.x, lo.x, hi.x, w.x) * bar(f.y, lo.y, hi.y, w.y);
          vec2 at = vec2((vCell.x - float(first)) * vSize.x, f.y * vSize.y - 0.55);
          if (real < 1.0) room = inside(at, d, vec2(float(span) * vSize.x, vSize.y - 0.75), vDeep.x, lamp, tone, own, px, true);
          // Blinds, each at its own height.
          float drop = more.x > 0.62 ? more.y * 0.85 : 0.0, down = bar(f.y, 1.0 - drop * 0.78, 1.0, w.y);
          float slat = mix(0.75 + 0.25 * step(0.35, fract(f.y * vSize.y / 0.05)), 0.9, smoothstep(0.01, 0.04, px));
          room = mix(room, warmth(tone) * lamp * vec3(0.55, 0.53, 0.5) * slat * (0.6 + 0.4 * f.y), down * 0.94);
        } else if (kind != 2) {
          glass = bar(f.x, lo.x, hi.x, w.x) * bar(f.y, lo.y, hi.y, w.y);
          float mid = mix(lo.x, hi.x, more.x > 0.5 ? 0.5 : 0.34), fw = 0.035 / vSize.x, fh = 0.035 / vSize.y;
          if (kind >= 3) mid = kind == 3 ? mix(lo.x, hi.x, more.x > 0.5 ? 0.34 : 0.66) : mix(lo.x, hi.x, 0.5);
          frame = max(bar(f.x, mid - fw, mid + fw, w.x), max(1.0 - bar(f.x, lo.x + fw, hi.x - fw, w.x), 1.0 - bar(f.y, lo.y + fh, hi.y - fh, w.y)));
          // Sashes meet halfway up. A loft has small panes, and so has a hall.
          if (kind == 5) frame = max(frame * (1.0 - bar(f.x, mid - fw, mid + fw, w.x)), bar(f.y, mix(lo.y, hi.y, 0.5) - fh, mix(lo.y, hi.y, 0.5) + fh, w.y));
          if (kind == 4 || kind == 7) {
            vec2 g = (f - lo) / (hi - lo) * (kind == 4 ? vec2(4.0, 5.0) : vec2(6.0, 2.0)), gw = w / (hi - lo) * (kind == 4 ? vec2(4.0, 5.0) : vec2(6.0, 2.0)), p_ = abs(fract(g + 0.5) - 0.5);
            frame = max(frame, max((1.0 - smoothstep(0.03, 0.03 + gw.x, p_.x)) * (1.0 - min(1.0, gw.x)), (1.0 - smoothstep(0.03, 0.03 + gw.y, p_.y)) * (1.0 - min(1.0, gw.y))) * 0.9);
          }
          if (real < 1.0) room = inside(f * vSize - vec2(0.0, 0.25), d, vec2(vSize.x, vSize.y - 0.3), vDeep.x, lamp, tone, more, px, false);
          float cloth = more.y < 0.6 ? 1.0 : 0.0, open_ = more.z * 0.45, x = (f.x - lo.x) / (hi.x - lo.x);
          float over = cloth * (1.0 - bar(x, 0.5 - open_, 0.5 + open_, w.x / (hi.x - lo.x)));
          vec3 dye = mix(vec3(0.62, 0.5, 0.36), 0.35 + 0.5 * h3(ivec3(i.yx, sd + 9)), 0.45);
          room = mix(room, warmth(tone) * lamp * dye * (0.55 + 0.35 * mix(sin(x * 70.0 + more.x * 30.0), 0.0, smoothstep(0.01, 0.05, px))) * smoothstep(-0.4, 1.0, f.y), over);
          // A television in the dark.
          if (more.x > ${TV_OWNERS}) room += telly(seconds, more.y) * mix(0.24, 0.1, lamp) * (1.15 - 0.5 * f.y) * (1.0 - 0.45 * over);
        } else {
          // Louvers in front of machines.
          glass = 0.0; float s = fract(vCell.y * vSize.y / 0.3); wallColor *= mix(0.35 + 0.65 * s, 0.65, smoothstep(0.1, 0.4, px));
        }
        room = mix(room, there, real) * 0.42;
        // No pane sits quite straight, and each is a little pillow. It breaks every reflection into pieces.
        vec3 bent = normalize(n + t * ((pane.x - 0.5) * 0.022 + (f.x - 0.5) * 0.02 * (more.x - 0.3)) + vec3(0.0, (pane.y - 0.5) * 0.018 + (f.y - 0.5) * 0.014 * (more.y - 0.3), 0.0));
        float nv = clamp(dot(bent, v), 0.02, 1.0), mirror = 0.055 + 0.945 * pow(1.0 - nv, 5.0) + 0.05;
        vec3 r = reflect(-v, bent), from, mean, seen;
        if (near) seen = mirrored(vWorld, r, 0.03 + 0.12 * weather.g);
        else {
          seen = skyGlow(r) * 1.3;
        #ifdef ALONE
          // The sun flares in panes that stand right for it.
          float flare = max(dot(r, dayWay), 0.0);
          if (daySun.r > 0.0) seen += daySun * (5.0 * pow(flare, 700.0) + 0.5 * pow(flare, 40.0)) * dayShadow(vWorld, n, 1.3);
        #endif
        #ifdef ALONE
          // The rest of the city, from a picture taken in the middle of it. What's in it stands about 90 meters away.
          vec3 p = vWorld - cityAt.xyz; float b_ = dot(p, r), h_ = b_ * b_ - dot(p, p) + 8100.0;
          // The picture is of the place where it was taken. On the island, walls far from there would show that other place in dark slanting shapes.
          float stale = tidy * smoothstep(60.0, 220.0, distance(vWorld.xz, cityAt.xz));
          if (cityAt.w > 0.0 && h_ > 0.0) seen = mix(min(textureLod(city, p + r * (sqrt(h_) - b_), 0.6 + 2.0 * weather.g).rgb, vec3(14.0)) + (daySun.r > 0.0 ? daySun * 4.0 * pow(flare, 700.0) * dayShadow(vWorld, n, 1.3) : vec3(0.0)), seen, stale);
        #endif
        }
        vec3 e = lit(vWorld + n * 0.4, n, from, mean);
        #ifdef ALONE
          e += sunOn(vWorld, n);
          // By day most lamps are off, and daylight falls a little way in. Furnished rooms have both already.
          room = mix(room * mix(1.0, 0.45, dayHow.x) + e * vec3(0.055, 0.052, 0.046) * dayHow.x * (0.5 + pane.y), room, real);
        #endif
        vec3 pane_ = room * vec3(0.86, 0.95, 0.93) * (1.0 - mirror) + seen * mirror * vec3(0.92, 1.0, 1.02) + e * 0.018 * (0.4 + weather.g + weather.r);
        if (glazed(int(vRoom.y + 0.5))) pane_ = (room * (1.0 - mirror) + seen * (mirror + 0.07) + e * 0.012) * (wallColor * 2.2 + 0.06);
        vec3 solid;
        if (kind != 0 && kind != 2) {
          float run = (weather.r * 0.65 + 0.5 * weather.g) * (1.0 - 0.75 * tidy); float drip = smoothstep(0.3, 0.0, f.y) * bar(f.x, lo.x, hi.x, 0.08) * 0.5;
          solid = wallColor * (1.0 - 0.65 * clamp(run + drip, 0.0, 1.0)) * e;
        } else solid = shade(vWorld, n, bent, v, wallColor * (1.0 - 0.5 * weather.r * (1.0 - 0.75 * tidy)), 0.3, 0.0, 1.0, 1.4);
        vec3 c = mix(solid, pane_, glass); c = mix(c, mix(solid, vec3(0.10, 0.10, 0.105) * e, float(kind != 0 && kind != 2)), frame * glass);
        // Posts and floor edges for towers far away: a lit cheek, a dark one, and the shadow they lay on the glass.
        float drawn = smoothstep(reach * 0.88, reach, distance(cameraPosition, vWorld) - 1.0);
        if (vDeep.y + vDeep.z > 0.0 && drawn > 0.0) {
          vec3 plain = c;
          float px_ = abs(f.x - 0.5) * 2.0, py_ = f.y, wide = vDeep.y, tall = vDeep.z;
          float post = 1.0 - bar(f.x, wide * 0.5, 1.0 - wide * 0.5, w.x), edge = bar(f.y, 0.0, tall, w.y);
          c *= 1.0 - 0.5 * bar(f.y, 1.0 - tall * 0.9, 1.0, w.y) - 0.35 * wide * smoothstep(0.4, 1.0, px_);
          vec3 body = wallColor * 2.2 * e * (1.0 - 0.45 * weather.g);
          c = mix(c, body * (f.x < 0.5 ? 1.15 : 0.7), post); c = mix(c, body * 1.1, edge * (1.0 - post));
          c = mix(plain, c, drawn);
        }
        result = vec4(hazed(c, vWorld, cameraPosition), 1.0);
      }`,
  });
}

/** Clear glass you can look and walk through: it only adds what it mirrors, and a little dirt. */
export function clearGlass(): ShaderMaterial {
  return new ShaderMaterial({
    glslVersion: GLSL3, uniforms: shared, transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    vertexShader: 'out vec3 vWorld, vN; void main() { vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (w.xyz - cameraPosition), 1.0); }',
    fragmentShader: /* glsl */ `${base()} in vec3 vWorld, vN;
      void main() {
        vec3 n = normalize(vN), v = normalize(cameraPosition - vWorld); if (dot(n, v) < 0.0) n = -n;
        vec2 at = vec2(vWorld.x + vWorld.z, vWorld.y);
        vec4 weather = texture(rain, vec2(at / 5.0)); weather.rgb *= weather.rgb;
        vec3 t = normalize(cross(vec3(0.0, 1.0, 0.0), n));
        vec3 bent = normalize(n + t * 0.004 * grad(at * 0.9, ivec2(4096), 3) + vec3(0.0, 0.004 * grad(at * 0.7, ivec2(4096), 5), 0.0));
        float mirror = 0.05 + 0.95 * pow(1.0 - clamp(dot(bent, v), 0.0, 1.0), 5.0) + 0.045, dirt = 0.05 * weather.g + 0.10 * weather.r * smoothstep(3.0, 0.0, vWorld.y) + 0.10 * smoothstep(0.7, 0.0, vWorld.y) * weather.b;
        vec3 from, mean, e = lit(vWorld + n * 0.3, n, from, mean);
        result = vec4(mirrored(vWorld, reflect(-v, bent), 0.02) * mirror + e * 0.35 * dirt, mirror + dirt);
      }`,
  });
}

/** A lit picture: a light box, a poster or a screen. `glow` 0 is paper. With `dots` it's made of lamps, that many across and up. */
export function panel(map: Texture, glow: number, dots?: [number, number]): ShaderMaterial {
  return new ShaderMaterial({
    glslVersion: GLSL3, uniforms: { ...shared, map: { value: map }, glow: { value: glow } }, blending: NormalBlending, defines: dots ? { DOTS: `vec2(${dots[0].toFixed(1)}, ${dots[1].toFixed(1)})` } : {},
    vertexShader: 'out vec3 vWorld, vN; out vec2 vUv; void main() { vUv = uv; vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (w.xyz - cameraPosition), 1.0); }',
    fragmentShader: /* glsl */ `${base()} in vec3 vWorld, vN; in vec2 vUv; uniform sampler2D map; uniform float glow;
      void main() {
        vec3 n = normalize(vN), v = normalize(cameraPosition - vWorld); vec2 at = vec2(vWorld.x + vWorld.z, vWorld.y);
        vec4 weather = texture(rain, vec2(at / 3.0)); weather.rgb *= weather.rgb;
        vec3 c;
      #ifdef DOTS
        vec2 g = vUv * DOTS, w = fwidth(g); vec2 q = (floor(g) + 0.5) / DOTS;
        vec3 far = texture(map, vUv).rgb, one = textureLod(map, q, 0.0).rgb; vec2 p = fract(g) - 0.5;
        // Three little lamps for each dot: red, green and blue side by side.
        vec3 lamp = vec3(length(vec2(p.x + 0.25, p.y)), length(p), length(vec2(p.x - 0.25, p.y))), s = smoothstep(0.17, 0.09, lamp) * 11.0;
        c = mix(one * s, far, smoothstep(0.18, 0.55, max(w.x, w.y))) * glow;
      #else
        c = texture(map, vUv).rgb; vec3 paint = c;
        c *= glow * (1.0 - 0.45 * weather.g * weather.g) * (1.0 - 0.6 * weather.r * weather.b);
      #endif
      #ifndef DOTS
        c += shade(vWorld, n, n, v, paint * 0.5 * (1.0 - 0.5 * weather.g), 0.62, 0.0, 1.0, 1.0);
      #endif
        result = vec4(hazed(c, vWorld, cameraPosition), 1.0);
      }`,
  });
}


