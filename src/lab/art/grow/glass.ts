import { BufferAttribute, BufferGeometry, CustomBlending, FrontSide, GLSL3, NormalBlending, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, Vector3, type IUniform, type Texture } from 'three';
import { HAZE } from './air.ts';
import { FIELD_NONE, FIELD_READ, SKY } from './light.ts';
import { NOISE } from './noise.ts';
import { SHINE, SHINE_CITY, shared } from './skin.ts';

/** How a wall of windows is made up. All in meters. */
export interface Front {
  bay: number;
  floor: number;
  /** 0 offices behind curtain wall, 1 flats with punched windows, 2 a plant floor behind louvers. */
  kind: 0 | 1 | 2;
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
  leaning(a: P3, b: P3, c: P3, d: P3, f: Front, u0 = 0, v0 = 0): void {
    const [ox, oz, turn] = this.at;
    const [va, vb, vc, vd] = [a, b, c, d].map((p) => new Vector3(...p).applyAxisAngle(UP, (turn * Math.PI) / 180).add(new Vector3(ox, 0, oz)));
    const n = vb.clone().sub(va).cross(vd.clone().sub(va)).normalize();
    const [long, high] = [va.distanceTo(vb), c[1] - a[1]];
    const first = this.p.length / 3;
    for (const [q, u, v] of [[va, 0, 0], [vb, 1, 0], [vc, 1, 1], [vd, 0, 1]] as const) {
      this.p.push(q.x, q.y, q.z);
      this.n.push(n.x, n.y, n.z);
      this.cell.push(u0 + (u * long) / f.bay, v0 + (v * high) / f.floor, f.bay, f.floor);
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

/** What a shader for the city starts with. `alone` leaves out everything that only this corner has. */
export const base = (alone = false): string => `precision highp sampler3D;\nuniform sampler2D rain; uniform float seconds; out vec4 result;\n${NOISE}\n${alone ? FIELD_NONE : FIELD_READ}\n${SKY}\n${HAZE}\n${alone ? SHINE_CITY : SHINE}\n`;

/** Glass with rooms behind it. The rooms aren't there: each pixel follows its own line of sight into a box. */
export function windowGlass(uniforms: Record<string, IUniform> = shared, alone = false): ShaderMaterial {
  return new ShaderMaterial({
    glslVersion: GLSL3, uniforms, side: FrontSide,
    vertexShader: /* glsl */ `in vec4 cell, room, wall; in vec3 deep; out vec3 vWorld; out vec2 vCell; flat out vec3 vN; flat out vec2 vSize; flat out vec4 vRoom, vWall; flat out vec3 vDeep;
      void main() { vCell = cell.xy; vSize = cell.zw; vRoom = room; vWall = wall; vDeep = deep; vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `${base(alone)}
      in vec3 vWorld; in vec2 vCell; flat in vec3 vN; flat in vec2 vSize; flat in vec4 vRoom, vWall; flat in vec3 vDeep;
      vec3 warmth(float t) { // 2700 to 6500 kelvin
        return mix(mix(vec3(1.0, 0.60, 0.27), vec3(1.0, 0.82, 0.62), smoothstep(0.0, 0.5, t)), vec3(0.80, 0.92, 1.0), smoothstep(0.5, 1.0, t));
      }
      /** 1 inside lo to hi, soft over a pixel, and right on average when a pixel holds many. */
      float bar(float x, float lo, float hi, float w) { return clamp((min(x + w * 0.5, hi) - max(x - w * 0.5, lo)) / max(w, 1e-5), 0.0, 1.0); }
      vec3 inside(vec2 at, vec3 d, vec2 room, float deep, float light, float tone, vec3 rnd, float px, bool office) {
        // at: where the line enters, in meters from the room's lower left corner. d: x right, y up, z in.
        vec3 inv = 1.0 / (d + vec3(1e-5));
        vec3 t = vec3(((d.x > 0.0 ? room.x : 0.0) - at.x) * inv.x, ((d.y > 0.0 ? room.y : 0.0) - at.y) * inv.y, deep * inv.z);
        float far = min(min(t.x, t.y), t.z);
        vec3 q = vec3(at, 0.0) + d * far, lampTone = warmth(tone), c;
        vec3 paint = mix(vec3(0.62, 0.60, 0.56), office ? vec3(0.45, 0.47, 0.50) : vec3(0.60, 0.45, 0.32), rnd.x);
        float sink = 1.0 / (1.0 + 0.05 * q.z * q.z * 0.3);
        if (far == t.y && d.y > 0.0) {
          // Ceiling, with its lights.
          c = vec3(0.42) * light;
          if (office) {
            vec2 g = vec2(q.x / 1.5, q.z / 2.4), w = vec2(px * (1.0 + q.z * 0.6)) / vec2(1.5, 2.4);
            float on = bar(fract(g.x), 0.38, 0.62, w.x) * bar(fract(g.y), 0.2, 0.75, w.y);
            c += 9.0 * light * mix(on, 0.13, smoothstep(0.4, 1.2, max(w.x, w.y)));
          } else c += 7.0 * light * smoothstep(0.32, 0.22, length(q.xz - vec2(room.x * 0.5, deep * 0.45)));
        } else if (far == t.y) c = vec3(0.10, 0.09, 0.08) * light * (0.7 + 0.5 * rnd.y);
        else {
          c = paint * light * (0.55 + 0.45 * q.y / room.y);
          // Shelves, doors and pictures, in blocks.
          float along = far == t.z ? q.x : q.z;
          vec2 b = vec2(along / 0.9, q.y / 0.62); vec3 r = h3(ivec3(floor(b), int(rnd.z * 997.0)));
          vec3 thing = mix(vec3(0.16, 0.12, 0.09), vec3(0.5, 0.45, 0.42), r.y) * mix(vec3(1.0), 0.5 + r.zxy, 0.35);
          c = mix(c, thing * light * 0.8, step(0.52, r.x) * step(q.y, room.y * 0.72) * smoothstep(0.7, 0.3, px));
        }
        c *= sink;
        // What stands in the room, as a row of dark shapes: desks and screens, a sofa, somebody.
        for (int k = 0; k < 2; k++) {
          float z = deep * (k == 0 ? 0.16 : 0.5), s = z * inv.z;
          if (s > far) break;
          vec2 p = at + d.xy * s; float cellw = office ? 0.8 : 0.55; vec3 r = h3(ivec3(int(floor(p.x / cellw)), k, int(rnd.y * 991.0)));
          float tall = (r.x > 0.35 ? 0.72 + 0.45 * r.y : 0.0), x = fract(p.x / cellw) - 0.5;
          float body = step(0.955, r.z) * step(length(vec2(x * cellw, max(p.y - 1.05, 0.0) * 0.8 - 0.0)), 0.2 + 0.1 * step(p.y, 1.35)) * step(p.y, 1.72);
          float over = max(step(p.y, tall) * step(abs(x), 0.47), body);
          if (over > 0.0) { c = mix(c, vec3(0.07, 0.065, 0.06) * light * (0.5 + r.y) + (office && r.y > 0.55 && p.y > 0.78 && body < 0.5 ? vec3(0.25, 0.42, 0.6) * light * 1.4 : vec3(0.0)), smoothstep(1.0, 0.3, px)); break; }
        }
        return c * lampTone;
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
        if (kind == 0) {
          // Offices. Firms take some bays of a floor, or all of it, and light them together.
          int span = 3 + int(level.x * 6.0); int firm = (i.x + int(level.y * 40.0)) / span; int first = firm * span - int(level.y * 40.0);
          vec3 own = h3(ivec3(firm, i.y, sd + 3));
          float whole = step(level.z, vRoom.z * 0.45);
          lamp = max(whole, step(own.x, vRoom.z * 0.75)) * mix(0.35, 1.0, own.y) * mix(1.0, step(pane.x, 0.93), 0.7);
          float safety = 0.018 * step(0.5, own.z); lamp = max(lamp, safety);
          tone = clamp(mix(0.72, own.z, 0.75), 0.0, 1.0);
          lo = vec2(0.018, 0.20); hi = vec2(0.982, 0.985);
          glass = bar(f.x, lo.x, hi.x, w.x) * bar(f.y, lo.y, hi.y, w.y);
          vec2 at = vec2((vCell.x - float(first)) * vSize.x, f.y * vSize.y - 0.55);
          room = inside(at, d, vec2(float(span) * vSize.x, vSize.y - 0.75), vDeep.x, lamp, tone, own, px, true);
          // Blinds, each at its own height.
          float drop = more.x > 0.62 ? more.y * 0.85 : 0.0, down = bar(f.y, 1.0 - drop * 0.78, 1.0, w.y);
          float slat = mix(0.75 + 0.25 * step(0.35, fract(f.y * vSize.y / 0.05)), 0.9, smoothstep(0.01, 0.04, px));
          room = mix(room, warmth(tone) * lamp * vec3(0.55, 0.53, 0.5) * slat * (0.6 + 0.4 * f.y), down * 0.94);
        } else if (kind == 1) {
          // Flats. Every window is its own life.
          lamp = step(pane.x, vRoom.z) * mix(0.18, 1.0, pane.y * pane.y); tone = pane.z < 0.62 ? pane.z * 0.62 : 0.55 + 0.45 * more.z;
          float wide = 0.16 + 0.10 * h3(ivec3(i.x, 5, sd)).x; lo = vec2(wide, 0.30); hi = vec2(1.0 - wide, 0.86);
          glass = bar(f.x, lo.x, hi.x, w.x) * bar(f.y, lo.y, hi.y, w.y);
          float mid = mix(lo.x, hi.x, more.x > 0.5 ? 0.5 : 0.34), fw = 0.035 / vSize.x, fh = 0.035 / vSize.y;
          frame = max(bar(f.x, mid - fw, mid + fw, w.x), max(1.0 - bar(f.x, lo.x + fw, hi.x - fw, w.x), 1.0 - bar(f.y, lo.y + fh, hi.y - fh, w.y)));
          room = inside(f * vSize - vec2(0.0, 0.25), d, vec2(vSize.x, vSize.y - 0.3), vDeep.x, lamp, tone, more, px, false);
          float cloth = more.y < 0.6 ? 1.0 : 0.0, open_ = more.z * 0.45, x = (f.x - lo.x) / (hi.x - lo.x);
          float over = cloth * (1.0 - bar(x, 0.5 - open_, 0.5 + open_, w.x / (hi.x - lo.x)));
          vec3 dye = mix(vec3(0.62, 0.5, 0.36), 0.35 + 0.5 * h3(ivec3(i.yx, sd + 9)), 0.45);
          room = mix(room, warmth(tone) * lamp * dye * (0.55 + 0.35 * mix(sin(x * 70.0 + more.x * 30.0), 0.0, smoothstep(0.01, 0.05, px))) * smoothstep(-0.4, 1.0, f.y), over);
          // A television in the dark.
          if (more.x > 0.93) room += vec3(0.10, 0.17, 0.30) * (0.5 + 0.5 * value(vec2(seconds * 3.0 + pane.y * 90.0, 0.5), ivec2(9999), 3)) * (0.4 + 0.6 * f.y);
        } else {
          // Louvers in front of machines.
          glass = 0.0; float s = fract(vCell.y * vSize.y / 0.3); wallColor *= mix(0.35 + 0.65 * s, 0.65, smoothstep(0.1, 0.4, px));
        }
        room *= 0.42;
        // No pane sits quite straight, and each is a little pillow. It breaks every reflection into pieces.
        vec3 bent = normalize(n + t * ((pane.x - 0.5) * 0.022 + (f.x - 0.5) * 0.02 * (more.x - 0.3)) + vec3(0.0, (pane.y - 0.5) * 0.018 + (f.y - 0.5) * 0.014 * (more.y - 0.3), 0.0));
        float nv = clamp(dot(bent, v), 0.02, 1.0), mirror = 0.055 + 0.945 * pow(1.0 - nv, 5.0) + 0.05;
        vec3 r = reflect(-v, bent), from, mean, seen;
        if (near) seen = mirrored(vWorld, r, 0.03 + 0.12 * weather.g);
        else {
          // Other towers' windows, as a pane far away would show them.
          seen = skyGlow(r) * 1.3; vec2 g = vec2(atan(r.x, r.z) * 40.0, r.y * 70.0); vec3 k = h3(ivec3(floor(g), 5));
          seen += warmth(k.y) * 0.22 * step(0.86, k.x) * smoothstep(0.75, 0.1, abs(r.y)) * step(0.25, fract(g.x)) * step(0.4, fract(g.y));
        }
        vec3 e = lit(vWorld + n * 0.4, n, from, mean);
        vec3 pane_ = room * vec3(0.86, 0.95, 0.93) * (1.0 - mirror) + seen * mirror * vec3(0.92, 1.0, 1.02) + e * 0.018 * (0.4 + weather.g + weather.r);
        vec3 solid;
        if (kind == 1) {
          float run = weather.r * 0.65 + 0.5 * weather.g; float drip = smoothstep(0.3, 0.0, f.y) * bar(f.x, lo.x, hi.x, 0.08) * 0.5;
          solid = wallColor * (1.0 - 0.65 * clamp(run + drip, 0.0, 1.0)) * e;
        } else solid = shade(vWorld, n, bent, v, wallColor * (1.0 - 0.5 * weather.r), 0.3, 0.0, 1.0, 1.4);
        vec3 c = mix(solid, pane_, glass); c = mix(c, mix(solid, vec3(0.10, 0.10, 0.105) * e, float(kind == 1)), frame * glass);
        // Posts and floor edges for towers far away: a lit cheek, a dark one, and the shadow they lay on the glass.
        if (vDeep.y + vDeep.z > 0.0) {
          float px_ = abs(f.x - 0.5) * 2.0, py_ = f.y, wide = vDeep.y, tall = vDeep.z;
          float post = 1.0 - bar(f.x, wide * 0.5, 1.0 - wide * 0.5, w.x), edge = bar(f.y, 0.0, tall, w.y);
          c *= 1.0 - 0.5 * bar(f.y, 1.0 - tall * 0.9, 1.0, w.y) - 0.35 * wide * smoothstep(0.4, 1.0, px_);
          vec3 body = wallColor * 2.2 * e * (1.0 - 0.45 * weather.g);
          c = mix(c, body * (f.x < 0.5 ? 1.15 : 0.7), post); c = mix(c, body * 1.1, edge * (1.0 - post));
        }
        result = vec4(hazed(c, vWorld, cameraPosition), 1.0);
      }`,
  });
}

/** Clear glass you can look and walk through: it only adds what it mirrors, and a little dirt. */
export function clearGlass(): ShaderMaterial {
  return new ShaderMaterial({
    glslVersion: GLSL3, uniforms: shared, transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    vertexShader: 'out vec3 vWorld, vN; void main() { vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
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
    vertexShader: 'out vec3 vWorld, vN; out vec2 vUv; void main() { vUv = uv; vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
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
        c += shade(vWorld, n, n, v, paint * 0.5 * (1.0 - 0.5 * weather.g), 0.28, 0.0, 1.0, 1.0);
      #endif
        result = vec4(hazed(c, vWorld, cameraPosition), 1.0);
      }`,
  });
}


