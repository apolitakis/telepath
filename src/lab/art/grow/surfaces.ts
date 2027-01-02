import {
  GLSL3, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Mesh, NearestFilter, NoBlending, OrthographicCamera, PlaneGeometry, RawShaderMaterial,
  RepeatWrapping, Scene, WebGLArrayRenderTarget, WebGLRenderTarget, type Blending, type Texture, type WebGLRenderer,
} from 'three';
import { NOISE } from './noise.ts';

/**
 * Every surface of the corner, made by the graphics card when it starts. Each is written as a little history: what it is made of, then what
 * happened to it, in that order. `u` runs 0 to 1 across a tile that repeats. A surface says its color (linear), how high it stands in
 * millimeters, how rough and how metallic it is, and where paint of any color may go.
 */
interface Surface {
  /** How wide one tile is in the world, in meters. */
  size: number;
  code: string;
}

const paint = /* glsl */ `
  // Primer and rust show where the paint has come off. It starts at knocks and creeps outward under the edge.
  void chipped(vec2 u, float much, float mm, inout vec3 c, inout float h, inout float r, inout float m, inout float tint) {
    float knocks = fbm(u, ivec2(9), 6, 0.62, 40) + 0.35 * fbm(u, ivec2(60), 3, 0.5, 47);
    float bare = smoothstep(0.0, 0.035, knocks - (0.92 - much));
    float primer = smoothstep(0.0, 0.03, knocks - (0.86 - much));
    float bleed = smoothstep(-0.22, 0.0, knocks - (0.92 - much)) * sat(0.5 + fbm(u, ivec2(30, 6), 4, 0.6, 50));
    float flake = fbm(u, ivec2(70), 4, 0.6, 55);
    vec3 rust = mix(vec3(0.05, 0.017, 0.008), vec3(0.26, 0.085, 0.022), sat(0.5 + flake));
    c = mix(c, vec3(0.2, 0.17, 0.15), primer * 0.8);
    c = mix(c, rust, max(bare, bleed * 0.35));
    h += -mm * primer - mm * 0.4 * bare + bare * flake * 0.12;
    r = mix(r, 0.86 + 0.1 * flake, max(bare, bleed * 0.4));
    tint = 1.0 - max(primer * 0.9, max(bare, bleed * 0.35));
  }
`;

export const SURFACES = {
  /** Render on concrete, painted twice, peeling where water got behind it. */
  plaster: { size: 3, code: /* glsl */ `
    float hand = fbm(u, ivec2(5), 4, 0.5, 1), grit = fbm(u, ivec2(180), 3, 0.7, 6);
    float damp = fbm(u, ivec2(3, 2), 6, 0.58, 10);
    float lost = smoothstep(0.0, 0.02, damp - 0.52 + 0.12 * fbm(u, ivec2(50), 3, 0.6, 17));
    float old = smoothstep(0.0, 0.02, damp - 0.34 + 0.14 * fbm(u, ivec2(36), 4, 0.6, 21));
    vec4 k = cells(u * 7.0 + 0.35 * vec2(fbm(u, ivec2(9), 5, 0.6, 24), fbm(u, ivec2(9), 5, 0.6, 29)), ivec2(7), 0.9, 33);
    float crack = (1.0 - smoothstep(0.002, 0.012, k.y)) * smoothstep(-0.1, 0.25, fbm(u, ivec2(4), 3, 0.5, 35));
    c = vec3(0.60, 0.59, 0.56) * (1.0 + 0.10 * fbm(u, ivec2(7), 5, 0.6, 37));
    c = mix(c, vec3(0.42, 0.43, 0.42), old * 0.85);
    c = mix(c, vec3(0.27, 0.26, 0.245) * (1.0 + 0.35 * grit), lost);
    c *= 1.0 - 0.8 * crack;
    c = mix(c, c * vec3(0.55, 0.52, 0.47), 0.55 * smoothstep(0.05, 0.6, damp) * (1.0 - lost));
    h = hand * 1.6 + grit * 0.14 - old * 0.25 - lost * 1.3 - crack * 1.2 + lost * grit * 0.7;
    // The rim of a peeling coat curls away from the wall.
    h += 0.8 * smoothstep(-0.05, 0.0, damp - 0.52) * (1.0 - lost);
    r = 0.72 + 0.12 * lost + 0.08 * grit;
    tint = 1.0 - lost;` },
  /** Poured concrete, with the boards' seams, holes of the ties and air bubbles. */
  concrete: { size: 3, code: /* glsl */ `
    float grit = fbm(u, ivec2(200), 3, 0.7, 1), cloud = fbm(u, ivec2(4), 7, 0.56, 5);
    vec2 board = vec2(u.x * 2.0, u.y * 4.0), b = fract(board);
    vec3 own = h2(wrap(ivec2(floor(board)), ivec2(2, 4)), 3);
    float seam = min(min(b.x, 1.0 - b.x) * 1.5, min(b.y, 1.0 - b.y) * 0.75);
    vec4 air = cells(u * 90.0, ivec2(90), 1.0, 9);
    float bubble = step(0.93, air.z) * smoothstep(0.34 * air.w + 0.04, 0.0, air.x);
    vec2 t = abs(fract(vec2(u.x * 4.0, u.y * 4.0)) - 0.5) * 0.75;
    float hole = 1.0 - smoothstep(0.011, 0.014, length(t));
    c = vec3(0.30, 0.295, 0.28) * (1.0 + 0.32 * cloud + 0.10 * grit + 0.16 * (own.x - 0.5));
    c = mix(c, vec3(0.48, 0.47, 0.44), 0.3 * smoothstep(0.3, 0.8, fbm(u, ivec2(14, 5), 5, 0.6, 14)));
    c *= 1.0 - 0.6 * max(bubble, hole) - 0.35 * (1.0 - smoothstep(0.0, 0.006, seam));
    h = grit * 0.14 + cloud * 0.6 + own.y * 0.9 - bubble * 2.0 - hole * 9.0 + 0.9 * (1.0 - smoothstep(0.0, 0.004, seam));
    r = 0.78 + 0.1 * grit;` },
  /** Stones in tar. Wheels have polished the tops, and the tar has sunk between them. */
  asphalt: { size: 2, code: /* glsl */ `
    vec2 w = u + 0.0012 * vec2(fbm(u, ivec2(120), 2, 0.5, 1), fbm(u, ivec2(120), 2, 0.5, 4));
    vec4 big = cells(w * 150.0, ivec2(150), 0.95, 6), small = cells(w * 330.0, ivec2(330), 0.95, 9);
    float stone = smoothstep(0.02, 0.2, big.y) * step(0.32, big.z), chip = smoothstep(0.02, 0.24, small.y) * step(0.3, small.z);
    float worn = sat(0.5 + 0.8 * fbm(u, ivec2(5), 5, 0.6, 12));
    vec3 tar = vec3(0.022, 0.022, 0.024), rock = mix(vec3(0.075, 0.073, 0.07), vec3(0.17, 0.165, 0.155), big.w * big.w);
    c = mix(tar, mix(vec3(0.05), vec3(0.11, 0.108, 0.10), small.w), chip * 0.8);
    c = mix(c, rock, stone * (0.35 + 0.65 * worn));
    vec4 k = cells(u * 3.0 + 0.3 * vec2(fbm(u, ivec2(6), 6, 0.62, 20), fbm(u, ivec2(6), 6, 0.62, 27)), ivec2(3), 0.9, 34);
    float crack = (1.0 - smoothstep(0.003, 0.011, k.y)) * smoothstep(-0.05, 0.12, fbm(u, ivec2(3), 3, 0.5, 38));
    c *= 1.0 - 0.75 * crack;
    h = 1.9 * stone * (0.7 + 0.5 * big.w) + 0.8 * chip + 2.2 * fbm(u, ivec2(9), 4, 0.5, 41) - 7.0 * crack;
    r = mix(0.9, 0.62, stone * worn);
    // On the ground, this says how high it stands, so that water knows where to lie.
    tint = sat(0.5 + h * 0.09);` },
  /** Slabs of pressed concrete, 40 cm, walked on for thirty years. */
  paving: { size: 2, code: /* glsl */ `
    vec2 p = u * 5.0, f = fract(p);
    ivec2 i = ivec2(floor(p));
    vec3 own = h2(wrap(i, ivec2(5)), 1), more = h2(wrap(i, ivec2(5)), 2);
    float grit = fbm(u, ivec2(260), 3, 0.7, 3), cloud = fbm(u, ivec2(6), 6, 0.6, 7);
    float edge = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)) * 0.4;
    edge -= 0.006 * sat(fbm(u, ivec2(40), 4, 0.6, 13)) * step(0.4, own.z);
    float joint = 1.0 - smoothstep(0.003, 0.0045, edge);
    vec4 pit = cells(u * 170.0, ivec2(170), 1.0, 17), gum = cells(u * 9.0, ivec2(9), 1.0, 19);
    float hole = step(0.7, pit.z) * smoothstep(0.35, 0.1, pit.x);
    float blob = step(0.6, gum.z) * smoothstep(0.075, 0.062, gum.x + 0.02 * fbm(u, ivec2(70), 2, 0.5, 23));
    vec4 k = cells(p * 0.8 + 0.25 * vec2(fbm(u, ivec2(8), 5, 0.6, 26), fbm(u, ivec2(8), 5, 0.6, 31)), ivec2(4), 1.0, 36);
    float crack = (1.0 - smoothstep(0.002, 0.008, k.y)) * step(0.55, more.x);
    c = vec3(0.21, 0.205, 0.195) * (0.78 + 0.4 * own.x) * (1.0 + 0.3 * cloud + 0.16 * grit);
    c = mix(c, vec3(0.028), 0.85 * max(joint, crack * 0.8));
    c = mix(c, vec3(0.05, 0.048, 0.046), blob * 0.85);
    c *= 1.0 - 0.4 * hole;
    h = grit * 0.16 + (own.y - 0.5) * 2.5 + ((f.x - 0.5) * (more.y - 0.5) + (f.y - 0.5) * (more.z - 0.5)) * 5.0;
    h += -5.0 * joint - hole * 0.8 - 2.0 * crack + blob * 0.7 - 1.6 * (1.0 - smoothstep(0.0, 0.012, edge));
    r = 0.74 + 0.1 * grit - 0.2 * blob;
    tint = sat(0.5 + h * 0.09);` },
  /** Glazed tiles, 5 by 10 cm, on every old wall in town. Some cracked, some gone, all of them set by hand. */
  tile: { size: 2, code: /* glsl */ `
    vec2 p = u * vec2(20.0, 40.0), f = fract(p);
    ivec2 i = ivec2(floor(p)), n = ivec2(20, 40);
    vec3 own = h2(wrap(i, n), 1), more = h2(wrap(i, n), 2);
    float gone = step(0.7, fbm(u, ivec2(5), 4, 0.6, 3) + 0.75 * (more.z - 0.62));
    f += 0.018 * (own.yz - 0.5) * vec2(1.0, 2.0);
    vec2 q = (0.5 - abs(f - 0.5)) * vec2(0.1, 0.05);
    float edge = min(q.x, q.y);
    vec2 corner = max(0.004 - q, 0.0);
    edge = min(edge, 0.004 - length(corner) + min(max(q.x, q.y) - 0.004, 0.0));
    float body = smoothstep(0.0009, 0.0016, edge) * (1.0 - gone);
    vec4 k = cells(p * vec2(0.5, 0.25) + 0.2 * vec2(own.x, more.x) , ivec2(10), 1.0, 9);
    float crack = (1.0 - smoothstep(0.004, 0.014, k.y)) * step(0.82, more.y) * body;
    float grit = fbm(u, ivec2(240), 3, 0.7, 12), grime = sat(0.45 + 0.9 * fbm(u, ivec2(7, 4), 6, 0.6, 16));
    vec3 glaze = vec3(0.56, 0.57, 0.54) * (0.80 + 0.32 * own.x);
    c = mix(vec3(0.13, 0.125, 0.115) * (1.0 + 0.4 * grit), glaze, body);
    // Soot sits where a cloth never reaches: along the joints and in the lower corners.
    float soot = sat((1.0 - smoothstep(0.0, 0.011, edge)) * 0.8 + 0.5 * grime * (1.0 - f.y));
    c = mix(c, vec3(0.05, 0.043, 0.035), 0.62 * soot * grime + 0.7 * crack);
    h = body * (2.0 + 0.7 * (own.y - 0.5)) + body * 1.0 * smoothstep(0.0, 0.007, edge) + (f.x - 0.5) * (own.z - 0.5) * 0.9 * body + (f.y - 0.5) * (more.x - 0.5) * 0.7 * body;
    h += (1.0 - body) * grit * 0.25 - gone * 2.0 - crack * 0.5 + body * 0.05 * fbm(u, ivec2(50), 3, 0.5, 28);
    r = mix(0.9, 0.17 + 0.3 * grime * soot + 0.14 * grime, body);
    tint = body * (1.0 - 0.6 * soot * grime);` },
  /** Sheet metal in stove enamel. */
  enamel: { size: 1.5, code: /* glsl */ `
    float peel = fbm(u, ivec2(190), 2, 0.5, 1), dent = fbm(u, ivec2(4), 3, 0.5, 4);
    float scratch = 0.0;
    for (int k = 0; k < 5; k++) {
      vec2 q = u * vec2(float(3 + k), float(2 + 2 * k)) + 0.06 * fbm(u, ivec2(3), 2, 0.5, 60 + k);
      scratch = max(scratch, (1.0 - smoothstep(0.0, 0.0035, abs(fract(q.x + q.y) - 0.5))) * step(0.62, value(u * 14.0, ivec2(14), 70 + k)));
    }
    c = vec3(0.62) * (1.0 + 0.05 * fbm(u, ivec2(5), 5, 0.6, 7));
    h = peel * 0.018 + dent * 0.9;
    r = 0.36 + 0.14 * sat(0.5 + fbm(u, ivec2(9), 5, 0.6, 12));
    chipped(u, 0.24, 0.12, c, h, r, m, tint);
    c = mix(c, vec3(0.3), 0.4 * scratch * tint); h -= 0.05 * scratch; r = mix(r, 0.55, scratch * 0.6);` },
  /** Enamel after twenty more years. */
  worn: { size: 1.5, code: /* glsl */ `
    float peel = fbm(u, ivec2(190), 2, 0.5, 1), dent = fbm(u, ivec2(5), 4, 0.55, 4);
    c = vec3(0.55) * (1.0 + 0.16 * fbm(u, ivec2(5), 6, 0.6, 7));
    h = peel * 0.02 + dent * 1.6;
    r = 0.5 + 0.2 * sat(0.5 + fbm(u, ivec2(9), 5, 0.6, 12));
    chipped(u, 0.56, 0.16, c, h, r, m, tint);` },
  /** Galvanized steel, in its crystals, gone dull and white at the edges. */
  zinc: { size: 1, code: /* glsl */ `
    vec4 a = cells(u * 34.0 + 0.3 * fbm(u, ivec2(30), 3, 0.5, 1), ivec2(34), 1.0, 4);
    float rub = fbm(u, ivec2(3, 160), 3, 0.6, 8), dull = sat(0.45 + 0.8 * fbm(u, ivec2(6), 6, 0.6, 12));
    c = vec3(0.50, 0.51, 0.52) * (0.8 + 0.3 * a.z);
    c = mix(c, vec3(0.40, 0.40, 0.39), dull * 0.6);
    h = 0.02 * rub + 0.9 * fbm(u, ivec2(4), 3, 0.5, 20) + 0.01 * a.z;
    m = 1.0 - 0.55 * dull; r = 0.34 + 0.2 * a.w * 0.6 + 0.26 * dull;
    float rusty = smoothstep(0.42, 0.75, fbm(u, ivec2(7), 6, 0.62, 25));
    c = mix(c, vec3(0.16, 0.06, 0.022), rusty * 0.8); m *= 1.0 - rusty; r = mix(r, 0.9, rusty);` },
  /** Steel brushed one way, in lobbies and kitchens. */
  steel: { size: 0.8, code: /* glsl */ `
    float brush = fbm(u, ivec2(3, 420), 3, 0.6, 1);
    float hands = sat(0.4 + fbm(u, ivec2(6), 6, 0.6, 5));
    c = vec3(0.55, 0.545, 0.53) * (1.0 + 0.07 * brush); m = 1.0;
    h = brush * 0.012 + 0.3 * fbm(u, ivec2(3), 2, 0.5, 9); r = 0.24 + 0.1 * hands + 0.05 * brush;` },
  /** Rust all the way through. */
  rust: { size: 1, code: /* glsl */ `
    float a = fbm(u, ivec2(8), 7, 0.62, 1), b = fbm(u, ivec2(60), 4, 0.65, 9), sheet = smoothstep(0.0, 0.05, fbm(u, ivec2(11), 6, 0.6, 14) - 0.1);
    c = mix(vec3(0.045, 0.019, 0.012), vec3(0.24, 0.085, 0.024), sat(0.45 + 0.6 * a + 0.3 * b));
    c = mix(c, vec3(0.32, 0.15, 0.05), 0.4 * smoothstep(0.3, 0.8, b));
    h = 0.9 * a + 0.3 * b + 0.6 * sheet; r = 0.92 - 0.12 * sheet; m = 0.1;` },
  /** A counter of oiled wood, wiped every night. */
  wood: { size: 1.2, code: /* glsl */ `
    vec2 p = vec2(u.x * 6.0, u.y);
    ivec2 i = wrap(ivec2(floor(p)), ivec2(6, 1));
    vec3 own = h2(i, 1);
    vec2 g = vec2(u.x, fract(u.y + own.x));
    float ring = fbm(g, ivec2(9, 1), 5, 0.55, 3), line = fbm(g, ivec2(190, 3), 4, 0.65, 9);
    float grain = 0.5 + 0.5 * sin(60.0 * (g.x + 0.09 * ring) + own.y * 40.0);
    float seam = min(fract(p.x), 1.0 - fract(p.x)) * 0.2;
    c = mix(vec3(0.115, 0.052, 0.022), vec3(0.30, 0.155, 0.068), sat(0.35 + 0.45 * grain + 0.4 * line)) * (0.75 + 0.5 * own.z);
    c *= 1.0 - 0.8 * (1.0 - smoothstep(0.0005, 0.0016, seam));
    h = 0.12 * line + 0.05 * grain - 1.0 * (1.0 - smoothstep(0.0005, 0.0018, seam));
    r = 0.34 + 0.16 * sat(0.5 + fbm(u, ivec2(7), 5, 0.6, 20)) + 0.08 * line;` },
  /** Twill, waxed against rain. The threads are 0.8 mm. */
  cloth: { size: 0.2, code: /* glsl */ `
    vec2 p = u * 250.0 + 0.35 * vec2(fbm(u, ivec2(18), 3, 0.5, 1), fbm(u, ivec2(18), 3, 0.5, 4));
    ivec2 i = ivec2(floor(p));
    vec2 f = fract(p) - 0.5;
    bool over = ((i.x + i.y) % 4 + 4) % 4 < 2;
    float across = over ? f.x : f.y, along = over ? f.y : f.x;
    float thread = sqrt(sat(1.0 - 3.6 * across * across)) * (0.75 + 0.25 * cos(along * 3.1));
    vec3 own = h2(wrap(over ? ivec2(i.x, 0) : ivec2(0, i.y), ivec2(250)), 7);
    float fuzz = fbm(u, ivec2(120), 3, 0.7, 9);
    c = vec3(0.55) * (0.45 + 0.6 * thread) * (0.85 + 0.3 * own.x) * (1.0 + 0.12 * fuzz);
    h = 0.16 * thread + 0.05 * own.y + 0.06 * fuzz; r = 0.82 - 0.12 * thread;` },
  /** Leather and rubber: cells between creases. */
  leather: { size: 0.25, code: /* glsl */ `
    vec2 w = u + 0.004 * vec2(fbm(u, ivec2(20), 3, 0.5, 1), fbm(u, ivec2(20), 3, 0.5, 4));
    vec4 a = cells(w * 110.0, ivec2(110), 0.9, 6), b = cells(w * 26.0, ivec2(26), 1.0, 9);
    float grain = smoothstep(0.0, 0.3, a.y), fold = smoothstep(0.0, 0.16, b.y);
    float use = sat(0.45 + 0.8 * fbm(u, ivec2(5), 5, 0.6, 12));
    c = vec3(0.5) * (0.7 + 0.3 * grain) * (0.8 + 0.2 * fold) * (0.85 + 0.3 * use);
    h = 0.10 * grain + 0.12 * fold; r = 0.56 - 0.16 * use * grain;` },
  /** Molded plastic and composite armor, scuffed. */
  polymer: { size: 0.4, code: /* glsl */ `
    float grain = fbm(u, ivec2(260), 2, 0.6, 1), scuff = 0.0;
    for (int k = 0; k < 7; k++) {
      float a = float(k) * 2.4;
      ivec2 d = ivec2(round(vec2(cos(a), sin(a)) * 3.0));
      float t = fract(dot(u, vec2(d)) * float(2 + k) + 0.05 * fbm(u, ivec2(3), 2, 0.5, 20 + k) + 0.37 * float(k));
      scuff = max(scuff, (1.0 - smoothstep(0.0, 0.0022 * float(2 + k), abs(t - 0.5))) * smoothstep(0.66, 0.8, value(u * 11.0, ivec2(11), 30 + k)));
    }
    float dust = sat(0.4 + 0.8 * fbm(u, ivec2(5), 6, 0.62, 12));
    c = vec3(0.5) * (0.94 + 0.12 * dust); c = mix(c, vec3(0.62), 0.18 * scuff);
    h = 0.022 * grain - 0.02 * scuff; r = 0.42 + 0.06 * grain + 0.14 * dust + 0.1 * scuff; tint = 1.0 - 0.3 * scuff;` },
  /** Skin: a net of fine lines with a pore at every knot, over warm and cool patches. */
  skin: { size: 0.09, code: /* glsl */ `
    vec2 w = u + 0.006 * vec2(fbm(u, ivec2(14), 3, 0.5, 1), fbm(u, ivec2(14), 3, 0.5, 4));
    vec4 a = cells(w * 95.0, ivec2(95), 1.0, 6), b = cells(w * 46.0, ivec2(46), 1.0, 9);
    float net = smoothstep(0.0, 0.22, a.y), pore = step(0.3, b.z) * smoothstep(0.24, 0.05, b.x);
    float flush = fbm(u, ivec2(4), 5, 0.6, 12);
    c = mix(vec3(0.62, 0.56, 0.52), vec3(0.62, 0.47, 0.42), sat(0.5 + flush)) * (0.93 + 0.07 * net) * (1.0 - 0.22 * pore);
    h = 0.028 * net - 0.05 * pore + 0.03 * fbm(u, ivec2(24), 3, 0.5, 20); r = 0.46 + 0.12 * flush + 0.12 * pore;` },
  /** Polished granite. */
  granite: { size: 1.2, code: /* glsl */ `
    vec4 a = cells(u * 420.0, ivec2(420), 1.0, 1), b = cells(u * 210.0, ivec2(210), 1.0, 4);
    float cloud = fbm(u, ivec2(5), 5, 0.6, 7);
    c = mix(vec3(0.016, 0.017, 0.019), vec3(0.07, 0.069, 0.066), a.z * a.z * a.z);
    c = mix(c, vec3(0.16, 0.155, 0.15), step(0.93, b.z) * smoothstep(0.02, 0.1, b.y)) * (1.0 + 0.2 * cloud);
    h = 0.001 * a.z; r = 0.14 + 0.05 * cloud;` },
  /** Plastic film, trash bags and tarpaulin. */
  film: { size: 0.5, code: /* glsl */ `
    vec4 a = cells(u * 7.0 + 0.6 * vec2(fbm(u, ivec2(7), 4, 0.5, 1), fbm(u, ivec2(7), 4, 0.5, 6)), ivec2(7), 1.0, 11);
    vec4 b = cells(u * 19.0 + 0.5 * vec2(fbm(u, ivec2(12), 3, 0.5, 15), fbm(u, ivec2(12), 3, 0.5, 19)), ivec2(19), 1.0, 24);
    c = vec3(0.5) * (0.9 + 0.2 * a.z);
    h = 5.0 * min(a.y, 0.3) + 1.3 * min(b.y, 0.3) + 0.5 * fbm(u, ivec2(9), 4, 0.5, 30); r = 0.26 + 0.1 * b.z;` },
  /**
   * Not a surface: what weather does to one. Red runs down in streaks, green is blotches, blue is fine grime. Its height is a long, soft noise.
   */
  weather: { size: 6, code: /* glsl */ `
    float run = 0.0;
    for (int k = 0; k < 4; k++) {
      ivec2 n = ivec2(22 << k, 3 + k);
      vec2 w = vec2(u.x + 0.004 * fbm(u, ivec2(6), 3, 0.5, 3 + k), u.y);
      float s = value(w * vec2(n), n, 11 + k);
      run += smoothstep(0.52, 0.98, s) * pow(0.62, float(k));
    }
    c = vec3(sat(run * 0.72), sat(0.5 + 0.8 * fbm(u, ivec2(4), 7, 0.6, 20)), sat(0.5 + 0.8 * fbm(u, ivec2(26), 5, 0.65, 30)));
    h = 0.0; tint = sat(0.5 + 0.62 * fbm(u, ivec2(3), 4, 0.45, 40)); r = 0.5;` },
} satisfies Record<string, Surface>;

/** Skins that exist only as photographs, for the houses of the city. */
const PHOTOGRAPHED = ['brick', 'oldbrick', 'rooftile', 'corrugated', 'planks'] as const;
export type Skin = keyof typeof SURFACES | (typeof PHOTOGRAPHED)[number];
export const LAYER = Object.fromEntries([...Object.keys(SURFACES), ...PHOTOGRAPHED].map((name, i) => [name, i])) as Record<Skin, number>;
export const SIZES = Object.values(SURFACES).map((s) => s.size);

const HEAD = 'precision highp float; precision highp int; precision highp sampler2D;\n';
const VERT = 'in vec3 position; out vec2 u; void main() { u = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';

/** Draws with a full-screen shader into whatever target is set. */
export class Press {
  private readonly scene = new Scene();
  private readonly camera = new OrthographicCamera();
  private readonly mesh = new Mesh(new PlaneGeometry(2, 2));
  private readonly renderer: WebGLRenderer;
  constructor(renderer: WebGLRenderer) {
    this.renderer = renderer;
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);
  }
  static shader(fragment: string, uniforms: Record<string, { value: unknown }> = {}, blending: Blending = NoBlending): RawShaderMaterial {
    return new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: HEAD + VERT, fragmentShader: `${HEAD}precision highp sampler3D; precision highp samplerCube; precision highp sampler2DArray;\nin vec2 u;\n${fragment}`, uniforms, depthTest: false, depthWrite: false, blending });
  }
  run(material: RawShaderMaterial, target: WebGLRenderTarget | null, layer = 0): void {
    this.mesh.material = material;
    this.renderer.setRenderTarget(target, layer);
    this.renderer.render(this.scene, this.camera);
  }
}

export interface Surfaces {
  /** Color, square-rooted, and where paint may go. */
  color: Texture;
  /** Slope across and up, roughness, metal. */
  relief: Texture;
  dispose(): void;
}

/** Makes them all. `side` is how many pixels a tile has. */
export async function growSurfaces(renderer: WebGLRenderer, side: number, step: (much: number) => Promise<void>): Promise<Surfaces> {
  const press = new Press(renderer);
  const names = Object.keys(SURFACES) as (keyof typeof SURFACES)[];
  const raw = new WebGLRenderTarget(side, side, { count: 2, type: HalfFloatType, minFilter: NearestFilter, magFilter: NearestFilter, wrapS: RepeatWrapping, wrapT: RepeatWrapping, depthBuffer: false });
  const array = (): WebGLArrayRenderTarget => {
    const t = new WebGLArrayRenderTarget(side, side, names.length, { depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, wrapT: RepeatWrapping });
    t.texture.mipmapsAutoUpdate = false;
    t.texture.anisotropy = Math.min(12, renderer.capabilities.getMaxAnisotropy());
    return t;
  };
  const [color, relief] = [array(), array()];
  const from = { raw0: { value: raw.textures[0] }, raw1: { value: raw.textures[1] }, wide: { value: 1 } };
  const toColor = Press.shader('uniform sampler2D raw0, raw1; out vec4 o; void main() { o = vec4(sqrt(clamp(texture(raw0, u).rgb, 0.0, 1.0)), texture(raw1, u).b); }', from);
  const toRelief = Press.shader(`uniform sampler2D raw0, raw1; uniform float wide; out vec4 o;
    float h(int x, int y) { ivec2 s = textureSize(raw0, 0); return texelFetch(raw0, ((ivec2(gl_FragCoord.xy) + ivec2(x, y)) % s + s) % s, 0).a; }
    void main() {
      // Millimeters up over millimeters along. A Sobel cross keeps it from looking stamped.
      float px = wide * 1000.0 / float(textureSize(raw0, 0).x);
      float dx = (h(1, -1) + 2.0 * h(1, 0) + h(1, 1) - h(-1, -1) - 2.0 * h(-1, 0) - h(-1, 1)) / (8.0 * px);
      float dy = (h(-1, 1) + 2.0 * h(0, 1) + h(1, 1) - h(-1, -1) - 2.0 * h(0, -1) - h(1, -1)) / (8.0 * px);
      vec2 slope = -vec2(dx, dy) / sqrt(1.0 + dx * dx + dy * dy);
      vec4 b = texture(raw1, u);
      o = vec4(slope * 0.5 + 0.5, clamp(b.r, 0.04, 1.0), b.g);
    }`, from);
  for (const [i, name] of names.entries()) {
    const { size, code } = SURFACES[name];
    const make = Press.shader(`layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1;\n${NOISE}\n${paint}
      void main() { vec3 c = vec3(0.5); float h = 0.0, r = 0.5, m = 0.0, tint = 1.0;\n${code}\no0 = vec4(c, h); o1 = vec4(r, m, tint, 1.0); }`);
    press.run(make, raw);
    from.wide.value = size;
    // Smaller copies of all layers are made once, after the last.
    color.texture.mipmapsAutoUpdate = relief.texture.mipmapsAutoUpdate = i === names.length - 1;
    press.run(toColor, color, i);
    press.run(toRelief, relief, i);
    make.dispose();
    await step((i + 1) / names.length);
  }
  renderer.setRenderTarget(null);
  raw.dispose();
  for (const m of [toColor, toRelief]) m.dispose();
  return { color: color.texture, relief: relief.texture, dispose: () => (color.dispose(), relief.dispose()) };
}

/** What weather does to a wall, as one small picture for places that only need that. */
export function growRain(renderer: WebGLRenderer, side = 1024): WebGLRenderTarget {
  const t = new WebGLRenderTarget(side, side, { depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, wrapT: RepeatWrapping });
  t.texture.anisotropy = 4;
  const make = Press.shader(`out vec4 o;\n${NOISE}\nvoid main() { vec3 c = vec3(0.5); float h = 0.0, r = 0.5, m = 0.0, tint = 1.0;\n${SURFACES.weather.code}\no = vec4(sqrt(c), tint); }`);
  new Press(renderer).run(make, t);
  make.dispose();
  renderer.setRenderTarget(null);
  return t;
}
