import { Box3, BoxGeometry, Color, DataTexture, FloatType, GLSL3, Group, ImageBitmapLoader, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, LinearMipmapLinearFilter, Mesh, RedFormat, RGBAFormat, ShaderMaterial, Sphere, Texture, Vector3, type IUniform, type WebGLRenderer } from 'three';
import { CELL, EM, long, PAD, SHEET_HIGH, SHEET_WIDE, spotOf, whole, type MileSign } from '../content/mile/index.ts';
import type { Glow, Signs } from '../lab/art/grow/boards.ts';
import { base } from '../lab/art/grow/glass.ts';
import { growRain } from '../lab/art/grow/surfaces.ts';
import { arriving } from './files.ts';
import { mileUniforms } from './mile-light.ts';
import { ownOf } from './waking.ts';

/** How far each pixel of every letter is from its edge. Black until it is there, which is a letter nobody sees. */
const letters = { value: null as Texture | null };
let asked: Promise<void> | null = null;
/** Fetches the letters. Every sign shows them as soon as they are there. */
export const loadLetters = (): Promise<void> => (asked ??= arriving.of(new ImageBitmapLoader().setOptions({ imageOrientation: 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).loadAsync(new URL('screen/letters.webp', document.baseURI).href), 2.4e6).then((image) => {
  const t = new Texture(image as unknown as HTMLImageElement);
  t.format = RedFormat;
  t.flipY = false;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  letters.value = t;
}));

let weather: Texture | null = null;
/** Streaks of rain that every sign and far wall shares. */
export const rainOf = (renderer: WebGLRenderer): Texture => (weather ??= growRain(renderer, 512).texture);

const KIND = { tubes: 0, box: 1, paint: 2, lamps: 3 } as const;
/** Characters that lie down when a line runs down. */
const TURNS = new Set('ー〜－');
const ROW = 1024;

/** A ball around all of them. */
function ballOf(signs: readonly MileSign[]): Sphere {
  const box = new Box3(), p = new Vector3();
  for (const { at, wide, high } of signs) box.expandByPoint(p.set(at[0] - wide, at[1] - high, at[2] - wide)).expandByPoint(p.set(at[0] + wide, at[1] + high, at[2] + wide));
  return box.getBoundingSphere(new Sphere());
}

/**
 * Thousands of signs in one draw, each with its own words. A sign is a box that knows which letters lie on it, and its shader looks them up in
 * the picture of distances. So words stay sharp from close by, and from far away they fade to the color they add up to.
 */
export const growSignage = (renderer: WebGLRenderer, signs: readonly MileSign[]): Signs => whole(signageIn(renderer, signs));
/** The same in small steps. */
export function* signageIn(renderer: WebGLRenderer, signs: readonly MileSign[]): Generator<void, Signs> {
  void loadLetters();
  const list: number[] = [];
  const n = signs.length;
  const [at, size, how, back, ink] = [new Float32Array(n * 4), new Float32Array(n * 4), new Float32Array(n * 4), new Float32Array(n * 4), new Float32Array(n * 4)];
  const lamps: Glow[] = [];
  for (const [i, s] of signs.entries()) {
    if (i % 400 === 399) yield;
    const first = list.length / 8;
    let covered = 0, least = 9;
    for (const line of s.lines) {
      const chars = [...line.text];
      const em = line.size / EM;
      const add = (c: string, x: number, y: number, turned: boolean): void => {
        const spot = spotOf(c, line.face);
        if (!spot) return;
        list.push(x, y, em, (turned ? 1 : 0) + (line.back ? 2 : 0), spot.x, spot.y, spot.w, CELL);
        covered += line.size * line.size * 0.3;
      };
      least = Math.min(least, line.size);
      if (line.way === 'down') {
        const latin = chars.every((c) => c < '\u2000');
        const step = line.size * (latin ? 0.98 : 1.06);
        chars.forEach((c, k) => add(c, line.x, line.y + ((chars.length - 1) / 2 - k) * step, TURNS.has(c)));
      } else {
        let o = -long(line.text, line.face) / 2;
        for (const c of chars) {
          const w = long(c, line.face);
          const along = (o + w / 2) * line.size;
          if (line.way === 'turned') add(c, line.x, line.y - along, true);
          else add(c, line.x + along, line.y, false);
          o += w;
        }
      }
    }
    at.set([...s.at, (s.yaw * Math.PI) / 180], i * 4);
    size.set([s.wide + 0.06, s.high + 0.06, s.both ? 0.24 : s.wall ? 0.16 : 0.07, (s.both ? 1 : 0) + ownOf(...s.at) * 0.49], i * 4);
    how.set([first, list.length / 8 - first, KIND[s.kind] + s.rim * 8, s.band], i * 4);
    const [b, f] = [new Color(s.back), new Color(s.ink)];
    const cover = Math.min(0.5, covered / (s.wide * s.high));
    back.set([b.r, b.g, b.b, cover], i * 4);
    ink.set([f.r, f.g, f.b, s.power * (least > 0 ? 1 : 1)], i * 4);
    const glows = s.kind === 'tubes' || s.kind === 'lamps';
    const shine = glows ? f.clone().multiplyScalar(1.5) : s.kind === 'box' ? b.clone().lerp(f, cover).multiplyScalar(1.5) : b.clone().lerp(f, cover).multiplyScalar(0.35);
    // The boards over the windows are small and many, and the windows light the street already.
    if (s.wide * s.high > 1.6 && s.power > 0.5) lamps.push({ at: new Vector3(...s.at), yaw: s.yaw, wide: s.wide, high: s.high, color: shine.multiplyScalar(s.power), both: s.both, own: ownOf(...s.at) });
  }
  const rows = Math.max(1, Math.ceil(list.length / 4 / ROW));
  const data = new Float32Array(ROW * rows * 4);
  data.set(list);
  const glyphs = new DataTexture(data, ROW, rows, RGBAFormat, FloatType);
  glyphs.needsUpdate = true;

  const unit = new BoxGeometry(1, 1, 1);
  const g = new InstancedBufferGeometry();
  for (const name of ['position', 'normal']) g.setAttribute(name, unit.getAttribute(name));
  g.setIndex(unit.index);
  for (const [name, values] of [['at', at], ['size', size], ['how', how], ['back', back], ['ink', ink]] as const) g.setAttribute(name, new InstancedBufferAttribute(values, 4));
  g.instanceCount = n;
  const uniforms: Record<string, IUniform> = { ...mileUniforms, rain: { value: rainOf(renderer) }, seconds: { value: 0 }, squeeze: { value: 0 }, letters, glyphs: { value: glyphs } };
  const mesh = new Mesh(g, new ShaderMaterial({
    glslVersion: GLSL3, uniforms,
    vertexShader: /* glsl */ `
      in vec4 at, size, how, back, ink;
      out vec3 vWorld, vN;
      out vec2 vAt;
      flat out vec2 vHalf;
      flat out vec4 vHow, vBack, vInk;
      flat out float vFace, vSeed, vOwn;
      void main() {
        float s = sin(at.w), c = cos(at.w);
        vec3 p = position * size.xyz;
        // Flat ones stand before their wall, not half in it.
        p.z -= size.w > 0.5 ? 0.0 : size.z * 0.5;
        vWorld = at.xyz + vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c);
        vN = vec3(normal.x * c + normal.z * s, normal.y, -normal.x * s + normal.z * c);
        vFace = normal.z > 0.5 || (normal.z < -0.5 && size.w > 0.5) ? 1.0 : 0.0;
        vAt = vec2(position.x * (normal.z < -0.5 ? -1.0 : 1.0), position.y) * size.xy;
        vHalf = size.xy * 0.5; vHow = how; vBack = back; vInk = ink;
        vOwn = fract(size.w) / 0.49;
        vSeed = fract(dot(at.xyz, vec3(0.317, 0.713, 0.131)));
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (vWorld - cameraPosition), 1.0);
      }`,
    fragmentShader: /* glsl */ `${base(true)}
      in vec3 vWorld, vN;
      in vec2 vAt;
      flat in vec2 vHalf;
      flat in vec4 vHow, vBack, vInk;
      flat in float vFace, vSeed, vOwn;
      uniform sampler2D letters;
      uniform highp sampler2D glyphs;
      const vec2 SHEET = vec2(${SHEET_WIDE}.0, ${SHEET_HIGH}.0);
      void main() {
        vec4 weather = texture(rain, vec2(vWorld.x + vWorld.z, vWorld.y) / 3.0); weather.rgb *= weather.rgb;
        vec3 from, mean, light = lit(vWorld, normalize(vN), from, mean) + sunOn(vWorld, normalize(vN));
        float wear = (1.0 - 0.4 * weather.g * weather.g) * (1.0 - 0.5 * weather.r * weather.b);
        vec3 c = vec3(0.035) * (1.0 - 0.5 * weather.r) * light;
        vec2 rim = vHalf - 0.03 - abs(vAt);
        vec2 dx = dFdx(vAt), dy = dFdy(vAt);
        float pixel = max(length(dx), length(dy));
        if (vFace > 0.5 && min(rim.x, rim.y) > 0.0) {
          int kind = int(vHow.z) & 7, line = int(vHow.z) >> 3, first = int(vHow.x), many = int(vHow.y);
          bool down = vHalf.y > vHalf.x;
          float along = down ? 0.5 - vAt.y / (2.0 * vHalf.y) : vAt.x / (2.0 * vHalf.x) + 0.5;
          bool band = along < vHow.w;
          // How much of this spot a letter covers, how far it is from one, and whether that letter is as the board is.
          float far = -${PAD}.0, cover = 0.0;
          for (int i = 0; i < many; i++) {
            int k = (first + i) * 2;
            vec4 a = texelFetch(glyphs, ivec2(k % ${ROW}, k / ${ROW}), 0);
            vec4 b = texelFetch(glyphs, ivec2((k + 1) % ${ROW}, (k + 1) / ${ROW}), 0);
            vec2 p = vAt - a.xy, gx = dx, gy = dy;
            int way = int(a.w);
            if ((way & 1) == 1) { p = vec2(-p.y, p.x); gx = vec2(-gx.y, gx.x); gy = vec2(-gy.y, gy.x); }
            vec2 q = vec2(p.x, -p.y) / a.z + 0.5 * b.zw;
            if (q.x <= 0.0 || q.y <= 0.0 || q.x >= b.z || q.y >= b.w) continue;
            float one = a.z * 1.0;
            float d = (textureGrad(letters, (b.xy + clamp(q, vec2(0.6), b.zw - 0.6)) / SHEET, vec2(gx.x, -gx.y) / one / SHEET, vec2(gy.x, -gy.y) / one / SHEET).r - 0.502) * ${(PAD * 2.008).toFixed(3)};
            // A pixel on the screen is so many of the picture's.
            float wide = pixel / one;
            float here = clamp(d / max(wide, 0.35) + 0.5, 0.0, 1.0);
            // Too small to read: the gray it adds up to, with no shimmer.
            vec2 inner = smoothstep(vec2(0.0), vec2(${PAD}.0), q) * smoothstep(vec2(0.0), vec2(${PAD}.0), b.zw - q);
            here = mix(here, 0.34 * inner.x * inner.y, smoothstep(5.0, 11.0, wide));
            cover = max(cover, here);
            far = max(far, mix(d, -2.0, smoothstep(5.0, 11.0, wide)));
          }
          // One in fifteen has a bad contact.
          float on = (vSeed < 0.066 && value(vec2(seconds * 11.0 + vSeed * 900.0, 0.5), ivec2(9999), 5) < 0.3 ? 0.15 : 1.0) * vInk.a;
          vec3 ink = wake(vInk.rgb, vOwn);
          float edge = min(rim.x, rim.y), soft = max(pixel, 0.002);
          float frame = line == 0 ? 0.0 : smoothstep(0.011 + soft, 0.011, abs(edge - 0.055));
          if (kind == 0) {
            // A tube is white in its middle and its gas glows on the board behind it.
            float gas = exp(min(far, 0.0) * 0.62), core = clamp((far + 0.9) / 1.2, 0.0, 1.0);
            if (line == 2) {
              float s = abs(vAt.x) * vHalf.y > abs(vAt.y) * vHalf.x ? vAt.y : vAt.x;
              float bulb = smoothstep(0.03 + soft, 0.02, length(vec2(edge - 0.06, (fract(s / 0.14) - 0.5) * 0.14)));
              float run = step(0.5, fract(floor(s / 0.14) / 4.0 + seconds * 1.3));
              c += wake(vec3(1.0, 0.75, 0.38), vOwn) * bulb * (0.5 + 7.0 * run) * on;
            } else {
              gas = max(gas, line == 1 ? exp(-abs(edge - 0.055) * 30.0) * 0.8 : 0.0);
              core = max(core, frame);
            }
            c += (ink * (gas * 0.55 + core * 6.2) + (mix(0.05, 0.35, awakeAt(vOwn)) + ink) * core * core * 1.5) * on;
          } else if (kind == 3) {
            // Little lamps in rows, as many as the letters have dots.
            vec2 cell = vAt / 0.021, dot2 = fract(cell) - 0.5;
            float lamp = mix(smoothstep(0.46, 0.3, length(dot2)) * 1.9, 1.0, smoothstep(0.3, 0.8, pixel / 0.021));
            c += ink * (cover * 7.0 * lamp + 0.03 * lamp) * on;
          } else {
            vec3 board = band ? vInk.rgb : vBack.rgb, word = band ? vBack.rgb : vInk.rgb;
            if (line == 1) board = mix(board, vInk.rgb, smoothstep(soft, 0.0, abs(edge - 0.05) - 0.012));
            vec3 paint = mix(board, word, cover);
            paint = wakeSheet(paint, vOwn);
            if (kind == 1) {
              // The tubes behind the sheet show, and one is on its way out.
              float shortest = 2.0 * min(vHalf.x, vHalf.y), longest = 2.0 * max(vHalf.x, vHalf.y);
              float tubes = max(1.0, floor(longest / (shortest * 1.4) + 0.5)), t = along * tubes;
              float bad = floor(fract(vSeed * 37.0) * tubes * 3.0);
              float shade = mix(0.74, 1.0, smoothstep(0.5, 0.15, abs(fract(t) - 0.5))) * (floor(t) == bad ? 0.55 : 1.0) * smoothstep(-0.02, 0.07, edge + 0.01);
              c = paint * mix(light * 0.5, vec3(2.1 * shade), on) * wear;
            } else {
              // Two lamps over the board shine down on it.
              float lampAt = abs(fract(vAt.x / (2.0 * vHalf.x) * 2.0) - 0.5) * vHalf.x;
              float down2 = (vHalf.y - vAt.y) / (2.0 * vHalf.y);
              c = paint * (light + vec3(1.0, 0.86, 0.66) * 0.85 * on * exp(-down2 * 1.3) * mix(0.45, 1.0, exp(-lampAt * lampAt * 2.5))) * wear;
            }
          }
        }
        result = vec4(hazed(c, vWorld, cameraPosition), 1.0);
      }`,
  }));
  g.boundingSphere = ballOf(signs);
  const object = new Group();
  object.add(mesh);
  return {
    object, lamps,
    update: (seconds) => void (uniforms.seconds.value = seconds),
    dispose: () => {
      glyphs.dispose();
      g.dispose();
      mesh.material.dispose();
    },
  };
}
