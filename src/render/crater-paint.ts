import { AddEquation, BufferAttribute, BufferGeometry, Color, CustomBlending, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Mesh, MinEquation, NoBlending, OneFactor, OneMinusSrcAlphaFactor, OrthographicCamera, Scene, ShaderMaterial, Vector3, Vector4, WebGLRenderTarget, type IUniform, type Texture, type WebGLRenderer } from 'three';
import type { Area } from '../content/area.ts';
import { layerOf } from '../content/night.ts';
import type { Fracture } from './fracture.ts';
import { shared, sharedBlock } from './light.ts';
import type { StreetPaint } from './markings.ts';
import { nightCommon, nightUniforms } from './night-paint.ts';
import { SKINS } from './night-surfaces.ts';

/** How far around a crack its distance is kept, in meters. */
const MARGIN = 0.07;

/** Turns a broken slab into a picture of it: how high each plate is, how far the next crack is, the same for fine ones, and each plate's own number. */
export class FracturePress {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, -1, 1);
  private readonly plates: Mesh;
  private readonly cracks: Mesh;

  constructor(renderer: WebGLRenderer) {
    this.renderer = renderer;
    this.plates = new Mesh(new BufferGeometry(), new ShaderMaterial({
      depthTest: false, depthWrite: false, side: 2, blending: NoBlending,
      vertexShader: 'attribute float tone; varying float vHigh; flat varying float vTone; void main() { vHigh = position.z; vTone = tone; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: 'varying float vHigh; flat varying float vTone; void main() { gl_FragColor = vec4(vHigh, 1.0, 1.0, vTone); }',
    }));
    // The nearest crack wins, whatever order they come in.
    this.cracks = new Mesh(new BufferGeometry(), new ShaderMaterial({
      depthTest: false, depthWrite: false, side: 2, blending: CustomBlending, blendEquation: MinEquation, blendSrc: OneFactor, blendDst: OneFactor,
      vertexShader: 'attribute vec4 ends; attribute vec3 how; flat varying vec4 vEnds; flat varying vec3 vHow; varying vec2 vAt; void main() { vEnds = ends; vHow = how; vAt = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: /* glsl */ `
        flat varying vec4 vEnds;
        flat varying vec3 vHow;
        varying vec2 vAt;
        void main() {
          vec2 ab = vEnds.zw - vEnds.xy, ap = vAt - vEnds.xy;
          float t = clamp(dot(ap, ab) / max(dot(ab, ab), 1e-9), 0.0, 1.0);
          float d = length(ap - ab * t) - mix(vHow.x, vHow.y, t);
          gl_FragColor = vHow.z < 0.5 ? vec4(1e3, d, 1e3, 1e3) : vec4(1e3, 1e3, d, 1e3);
        }`,
    }));
    this.plates.frustumCulled = this.cracks.frustumCulled = false;
    this.cracks.renderOrder = 1;
    this.scene.add(this.plates, this.cracks);
  }

  press({ plates, cracks }: Fracture, wide: number, side: number): WebGLRenderTarget {
    const target = new WebGLRenderTarget(side, side, { type: HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter });
    target.texture.anisotropy = 8;
    // Under all of it a sheet that says: nothing here.
    const at = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0, ...plates];
    const g = this.plates.geometry = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
    let [tone, last] = [0, ''];
    g.setAttribute('tone', new BufferAttribute(Float32Array.from({ length: at.length / 3 }, (_, i) => {
      if (i < 6) return 0.5;
      const mid = Math.floor(i / 3) * 9;
      const key = `${at[mid]} ${at[mid + 1]}`;
      if (key !== last) [tone, last] = [Math.random(), key];
      return tone;
    }), 1));
    const n = cracks.length;
    const [place, ends, how] = [new Float32Array(n * 18), new Float32Array(n * 24), new Float32Array(n * 18)];
    const m = MARGIN / wide;
    cracks.forEach(([x0, z0, x1, z1, w0, w1, fine], i) => {
      const l = Math.hypot(x1 - x0, z1 - z0) || 1e-6;
      const w = Math.max(w0, w1) + (fine ? m * 0.5 : m);
      const [ux, uz] = [((x1 - x0) / l) * w, ((z1 - z0) / l) * w];
      const corner = [[x0 - ux + uz, z0 - uz - ux], [x1 + ux + uz, z1 + uz - ux], [x1 + ux - uz, z1 + uz + ux], [x0 - ux - uz, z0 - uz + ux]];
      [0, 1, 2, 0, 2, 3].forEach((c, k) => {
        place.set([...corner[c], 0], (i * 6 + k) * 3);
        ends.set([x0, z0, x1, z1], (i * 6 + k) * 4);
        how.set([w0, w1, fine], (i * 6 + k) * 3);
      });
    });
    const c = this.cracks.geometry = new BufferGeometry();
    c.setAttribute('position', new BufferAttribute(place, 3));
    c.setAttribute('ends', new BufferAttribute(ends, 4));
    c.setAttribute('how', new BufferAttribute(how, 3));
    const old = this.renderer.getRenderTarget();
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.scene, this.camera);
    this.renderer.setRenderTarget(old);
    g.dispose();
    c.dispose();
    return target;
  }
}

/** What one broken surface needs to know. */
export interface Spot extends Record<string, IUniform> {
  broken: IUniform<Texture | null>;
  /** Where the blow fell. */
  blow: IUniform<Vector3>;
  /** The ground around it, folded flat: a crack that runs into a wall goes on up the wall. */
  foldX: IUniform<Vector3>;
  foldZ: IUniform<Vector3>;
  facing: IUniform<Vector3>;
  /** The sheet this is on: its two directions, and its edges along them. */
  along: IUniform<Vector3>;
  across: IUniform<Vector3>;
  edges: IUniform<Vector4>;
  /** Its place in the map of baked light, from and how much. */
  sheetAt: IUniform<Vector4>;
  /** Radius, how far plates heave, how deep cracks are, and where plates end (as a part of the radius). */
  size: IUniform<Vector4>;
  skin: IUniform<number>;
  /** 0 baked light, 1 the picture of the mile's streets, 2 light in the air. */
  light: IUniform<number>;
  /** How far out the cracks have come, and seconds since the blow. */
  front: IUniform<number>;
  since: IUniform<number>;
  /** Steps a look takes into the ground. */
  steps: IUniform<number>;
  spark: IUniform<Color>;
}

export const newSpot = (): Spot => ({
  broken: { value: null }, blow: { value: new Vector3() }, foldX: { value: new Vector3(1, 0, 0) }, foldZ: { value: new Vector3(0, 0, 1) }, facing: { value: new Vector3(0, 1, 0) },
  along: { value: new Vector3(1, 0, 0) }, across: { value: new Vector3(0, 0, 1) }, edges: { value: new Vector4() }, sheetAt: { value: new Vector4() }, size: { value: new Vector4(1, 0, 0, 0) },
  skin: { value: 0 }, light: { value: 0 }, front: { value: 0 }, since: { value: 0 }, steps: { value: 40 }, spark: { value: new Color() },
});

const INSIDE = layerOf({ of: 'dirty_concrete', bright: 1 });

/**
 * Broken ground, drawn over the whole one. It is one flat sheet: each pixel follows its look down into the slab, over plates that lean and into
 * the gaps between them, and says how far away what it found is. So plates hide each other, feet stand behind a raised edge, and the ground
 * itself never changes. Where nothing broke, nothing is drawn.
 */
export function craterPaint(area: Area, spot: Spot, mile: StreetPaint | null): ShaderMaterial {
  return new ShaderMaterial({
    uniformsGroups: [sharedBlock], uniforms: { ...shared, ...nightUniforms, ...mile, ...spot }, defines: mile ? { MILE: 1 } : {},
    transparent: true, depthWrite: true, side: 2, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    vertexShader: /* glsl */ `
      uniform vec3 along, across;
      uniform vec4 edges;
      uniform vec3 blow, facing;
      varying vec3 vSheet3;
      void main() {
        vec2 k = position.xy * 0.5 + 0.5;
        vSheet3 = facing * dot(blow, facing) + along * mix(edges.x, edges.z, k.x) + across * mix(edges.y, edges.w, k.y);
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (vSheet3 - cameraPosition), 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform mat4 projectionMatrix;
      uniform sampler2D lightMap, broken;
      uniform vec3 blow, foldX, foldZ, facing, along, across, spark;
      uniform vec4 edges, sheetAt, size;
      uniform float front, since, steps;
      uniform int skin, light;
      varying vec3 vSheet3;
      ${nightCommon(area)}

      float lod_;
      /** From a place on the sheet to one on the disc. */
      vec2 discOf(vec3 p) { vec3 d = p - blow; d -= facing * dot(d, facing); return vec2(dot(d, foldX), dot(d, foldZ)) / size.x; }
      /** 0 before the cracks get here, 1 after. They don't come as a circle. */
      float come(vec2 q) { return smoothstep(0.0, 0.07, front - length(q) - 0.1 * (soft(q * 9.0 + blow.xz) - 0.5)); }
      /** How far a gap's floor lies under its rim. */
      float gape(float d) { return smoothstep(0.002, -0.014, d * size.x); }
      float highAt(vec2 q) {
        vec4 t = textureLod(broken, q * 0.5 + 0.5, lod_);
        float c = come(q), r = length(q);
        // They jump, and then they settle.
        float jump = c * (1.0 + 0.5 * exp(-since * 7.0) * sin(since * 26.0 - r * 9.0));
        float crumbs = r < size.w ? (soft(q * size.x * 21.0) - 0.5) * 0.02 * smoothstep(-0.55, -1.0, t.r) : 0.0;
        return t.r * size.y * jump + crumbs - gape(t.g) * size.z * c * (1.0 - smoothstep(0.35, 1.0, r) * 0.7);
      }

      void main() {
        vec3 ray = normalize(vSheet3 - cameraPosition);
        float down = -dot(ray, facing);
        if (down < 0.004 || wetOn < 0.0) discard;
        vec2 q0 = discOf(vSheet3);
        if (length(q0) > 1.3 || front < 0.01) discard;
        float pixel = length(fwidth(vSheet3)) * 0.7;
        lod_ = clamp(log2(max(length(fwidth(q0)) * 0.35 * float(textureSize(broken, 0).x), 1e-3)), 0.0, 9.0);

        // --- Down into it ---
        float top = size.y * 1.05 + 0.01, bottom = -(size.y * 1.35 + size.z);
        vec3 at = vSheet3;
        float h = 0.0;
        bool deep = length(q0) * size.x < size.w * size.x * 1.15 + top / down * length(ray - facing * dot(ray, facing)) && size.w > 0.0;
        if (deep || distance(cameraPosition, vSheet3) < 9.0) {
          if (!deep) { top = 0.0; bottom = -size.z; }
          float many = deep ? steps : 12.0;
          vec3 from = vSheet3 - ray * (top / down), go = ray * ((top - bottom) / down);
          // Seen flat, a look would cross the whole street. Nothing stands that far up.
          float a = 0.0, b = 0.0, was = top - highAt(discOf(from));
          bool found = was <= 0.0;
          for (float i = 1.0; i <= many && !found; i += 1.0) {
            a = b;
            b = i / many;
            float gap = top + (bottom - top) * b - highAt(discOf(from + go * b));
            if (gap <= 0.0) found = true;
            else was = gap;
          }
          for (int i = 0; i < 6; i++) {
            float m = (a + b) * 0.5;
            if (top + (bottom - top) * m - highAt(discOf(from + go * m)) <= 0.0) b = m;
            else a = m;
          }
          at = from + go * b;
          h = top + (bottom - top) * b;
        }
        vec2 uv = vec2(dot(at, along), dot(at, across));
        vec2 q = discOf(at);
        float r = length(q);
        // A street ends where its curb begins, and a roof at its edge.
        if (any(lessThan(uv, edges.xy - 1e-3)) || any(greaterThan(uv, edges.zw + 1e-3)) || r > 1.0) discard;

        vec4 t = textureLod(broken, q * 0.5 + 0.5, lod_);
        float here = come(q);
        float e = max(1.5 / float(textureSize(broken, 0).x), pixel / size.x * 0.6) * 2.0;
        vec2 slope = vec2(highAt(q + vec2(e, 0.0)) - highAt(q - vec2(e, 0.0)), highAt(q + vec2(0.0, e)) - highAt(q - vec2(0.0, e))) / (2.0 * e * size.x);
        float moved = smoothstep(0.0015, 0.008, abs(t.r) * size.y * here);
        vec3 flat_ = facing;
        vec3 foldU = foldX - facing * dot(foldX, facing), foldV = foldZ - facing * dot(foldZ, facing);
        vec3 n = normalize(flat_ - clamp(slope.x, -4.0, 4.0) * foldU - clamp(slope.y, -4.0, 4.0) * foldV);
        float steep = smoothstep(0.35, 1.0, length(slope));

        // --- What it is made of: the street's own skin on top, and raw stone in every break ---
        vec3 right = abs(facing.y) > 0.5 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 0.0, -sign(facing.x)) + vec3(sign(facing.z), 0.0, 0.0) * step(0.5, abs(facing.z));
        vec3 up = abs(facing.y) > 0.5 ? vec3(0.0, 0.0, -1.0) : vec3(0.0, 1.0, 0.0);
        vec2 p = vec2(dot(at, right), dot(at, up));
        vec4 wa = WEAR_A[skin], wb = WEAR_B[skin];
        vec3 color;
        vec2 lean;
        float rough;
        photo(int(wa.x), p / wa.y, color, lean, rough);
        color = mix(vec3(dot(color, LUMA)), color, wb.w) * wb.rgb;
        rough = clamp(rough * wa.z, 0.04, 1.0);
        float big = cloudy(p * 0.31 + float(skin)), fine = cloudy(p * 5.0);
        color *= 0.7 + 0.6 * big;
        float mirror = 0.0, rest = 0.0;
        if (facing.y > 0.5) {
          painted(at - facing * h, skin, color, rough, lean);
          if (skin == 18) color *= 0.8;
          else if (!roofed(at + facing * 0.3)) {
            float damp = 0.55 + 0.45 * big;
            color *= mix(1.0, 0.5, damp);
            rough = mix(rough, rough * 0.42 + 0.06, damp);
          }
          mirror = wetOn > 0.0 && wetAt(at - facing * h) ? 1.0 : 0.0;
        }
        // No plate is as dark as the next, since each turned its own way.
        color *= mix(1.0, 0.75 + 0.5 * t.a, moved);

        vec3 raw;
        vec2 rawLean;
        float rawRough;
        // A break goes down, so what is seen in it is laid on from the side.
        vec2 side = vec2(dot(n, right), dot(n, up));
        vec2 inner = mix(p, abs(side.x) > abs(side.y) ? vec2(p.y, h + p.x * 0.2) : vec2(p.x, h + p.y * 0.2), step(0.5, steep));
        photo(${INSIDE}, inner / 1.1, raw, rawLean, rawRough);
        vec2 id;
        float stones = cracks(inner * 24.0, id), pebble = smoothstep(0.06, 0.2, stones);
        raw = mix(vec3(dot(raw, LUMA)), raw, 0.4) * 2.1 * mix(0.7, 0.75 + 0.55 * hash1(id), pebble) * (0.6 + 0.8 * cloudy(inner * 9.0));
        // Under the blow lies only rubble.
        float crushed = smoothstep(-0.5, -0.95, t.r) * here * step(r, size.w);
        float gap = smoothstep(0.0, -0.006, t.g * size.x + pixel * 0.3) * here;
        float bare = clamp(max(max(steep * max(moved, gap), crushed * (0.55 + 0.45 * step(0.4, hash1(id)))), gap), 0.0, 1.0);
        // Along every crack the skin chipped off.
        // In some places a hand's width, in most of them nothing.
        float loose = smoothstep(0.42, 0.72, cloudy(p * 2.3 + 11.0) + 0.25 * (1.0 - smoothstep(0.0, 0.7, r)));
        float small = min(1.0, 0.2 + size.x * 0.16);
        float chips = (1.0 - smoothstep(0.0, (0.004 + 0.026 * smoothstep(0.35, 0.65, cloudy(p * 6.0 + 5.0)) + 0.055 * loose) * small, t.g * size.x + 0.03 * small * (cloudy(p * 21.0) - 0.45))) * here * (1.0 - smoothstep(0.8, 1.0, r));
        float chipped = smoothstep(0.35, 0.6, chips) * (0.5 + 0.5 * loose);
        bare = max(bare, chipped * 0.85);
        color = mix(color, raw, bare);
        rough = mix(rough, 0.95, bare);
        lean = mix(lean, rawLean * 1.3 + (vec2(soft(inner * 60.0), soft(inner * 60.0 + 9.0)) - 0.5) * 0.8, bare);
        mirror *= 1.0 - bare;

        // --- Dust: thick where it broke, thin and streaky further out ---
        float turn = atan(q.y, q.x);
        float streaks = soft(vec2(turn * 7.0 + blow.x, r * 2.0)) * 0.6 + soft(vec2(turn * 23.0, r * 5.0 + blow.z)) * 0.4;
        float powder = (smoothstep(size.w * 1.5 + 0.28, 0.0, r + (streaks - 0.5) * 0.45) * (0.45 + 0.75 * cloudy(p * 2.7)) + chips * 0.3) * smoothstep(0.0, 0.5, since) * here;
        powder = clamp(powder * (0.4 + 0.6 * smoothstep(0.0, 4.0, size.x)), 0.0, 0.85) * max(0.0, dot(n, facing));
        const vec3 DUST = vec3(0.3, 0.285, 0.26);
        color = mix(color, DUST * (0.75 + 0.5 * fine), powder * 0.7);
        rough = mix(rough, 0.97, powder);
        mirror *= (1.0 - powder * 0.9) * (1.0 - 0.5 * moved);

        // --- Cracks: as wide as they are, and fainter when that is less than a pixel ---
        float w = max(pixel, 1e-4);
        float main_ = clamp(0.5 - t.g * size.x / w, 0.0, 1.0), hair = clamp(0.5 - t.b * size.x / w, 0.0, 1.0);
        float black = max(main_, hair * 0.85) * here;
        // The deeper, the less light finds its way down, and the less of it comes from the sides.
        float under = max(0.0, max(max(highAt(q + vec2(0.09 / size.x, 0.0)), highAt(q - vec2(0.09 / size.x, 0.0))), max(highAt(q + vec2(0.0, 0.09 / size.x)), highAt(q - vec2(0.0, 0.09 / size.x)))) - h);
        float open = exp(-under * 9.0) * mix(1.0, 0.16, gap);

        // --- Light ---
        vec3 eye = cameraPosition - at;
        float far = length(eye);
        vec3 look = eye / far, n1 = n;
        lean *= (smoothstep(26.0, 6.0, far) * 0.85 + 0.15) * smoothstep(0.03, 0.006, pixel);
        n = normalize(n + right * lean.x + up * lean.y);
        vec3 stand = at - facing * min(h, 0.0);
        vec3 bounced;
        if (light == 0) bounced = texture2D(lightMap, sheetAt.xy + sheetAt.zw * uv).rgb;
        #ifdef MILE
          else if (light == 1) bounced = mileHere(at.xz) + mileAt(at.xz, 5.0) * 0.3 + mileSmog(0.0, 1.0);
        #endif
        else bounced = airNight(stand + facing * 0.3, facing);
        bounced = daylit(bounced, stand + facing * 0.45, facing);
        vec3 even = air(stand + facing * 0.45, facing), bent = air(stand + facing * 0.45, n);
        bounced *= clamp((bent + 0.004) / (even + 0.004), 0.25, 1.7);
        // Plates stand in each other's way of the strongest lamp.
        vec4 lamp = lampOf(stand + facing * 0.3);
        if (size.w > 0.0 && r < size.w * 1.5) {
          vec3 way = lamp.xyz;
          float rise = max(dot(way, facing), 0.12), shade = 0.0;
          for (float i = 1.0; i <= 7.0; i += 1.0) {
            float s = i * i * 0.011 * max(1.0, size.x * 0.25);
            shade = max(shade, (highAt(discOf(at + way * s)) - h - s * rise - 0.006) / (0.02 + s * 0.35));
          }
          bounced *= 1.0 - clamp(shade, 0.0, 1.0) * 0.72 * clamp(lamp.w * 1.4, 0.0, 1.0);
        }
        bounced *= open;
        rest = 0.15 * pow(rough, 4.0) + dot(lean, lean) * 0.03 + 5e-5;
        // Dust and raw stone mirror nothing, and at night that little would be most of what one sees.
        float sunned = max(dot(n, sunWay), 0.0);
        vec3 direct = sunColor * (sunned > 0.0 ? sunned * sunny(stand, flat_) : 0.0) * open;
        vec3 dull = color * (bounced * beside(stand, flat_) + direct + thoughts(stand, n));
        vec3 c = mix(lit(stand, flat_, n, look, color, rough, wa.w * (1.0 - bare), bounced, mirror, rest) * mix(1.0, open, 0.7), dull, max(max(bare, min(1.0, powder * 1.8)), light == 2 ? 0.85 : 0.0));
        // While they run, something shines up through the cracks: what lies under a street that everybody agreed on.
        float hot = exp(-max(0.0, since - r * 0.5) * 7.0) * here;
        float glow = gap * smoothstep(0.03, 0.3, -h) * hot * 0.4;
        c += spark * glow;

        // Where the ground is as it was, only dust and lines go over it.
        float whole = max(moved, max(gap, chipped * 0.9) * smoothstep(0.02, 0.008, pixel));
        float lines = black * (1.0 - whole);
        vec3 over = DUST * (0.75 + 0.5 * fine) * (bounced + direct);
        // A plate that stands up keeps light from the ground beside it.
        float dim = (1.0 - exp(-under * 7.0)) * 0.75 * (1.0 - whole);
        float dark = max(lines, dim), veil = 1.0 - (1.0 - powder * 0.75) * (1.0 - dark);
        vec3 thin = over * open * (powder * 0.75) * (1.0 - dark) / max(veil, 1e-4);
        float a = mix(veil, 1.0, whole);
        if (a < 0.004) discard;
        c = mix(thin * veil, c, whole);
        gl_FragColor = vec4(hazedAt(c / a, far, at) * a, a);

        // Under the ground's own skin it would be hidden by it, so what is down there says that it lies on top.
        vec3 shown = h > 0.0 ? at : vSheet3;
        vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * (shown - ray * (0.004 + far * 0.0012) - cameraPosition), 1.0);
        gl_FragDepth = clip.z / clip.w * 0.5 + 0.5;
      }`,
  });
}
export const skinNumber = (s: (typeof SKINS)[number]): number => SKINS.indexOf(s);
