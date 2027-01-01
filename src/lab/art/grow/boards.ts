import { BoxGeometry, BufferAttribute, BufferGeometry, Color, DataTexture, GLSL3, Group, ImageBitmapLoader, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, Mesh, Quaternion, ShaderMaterial, Texture, Vector2, Vector3, Vector4, WebGLRenderTarget, type IUniform, type WebGLRenderer } from 'three';
import { stuff } from './city.ts';
import { mileUniforms } from '../../../render/mile-light.ts';
import { base } from './glass.ts';
import { dice, Kit } from './kit.ts';
import { board, glyph, neon } from './script.ts';
import { ANDROID } from './android.ts';
import { FACE } from './screen.ts';
import { growRain, Press } from './surfaces.ts';

/**
 * Signs for a night city, a few hundred at a time, in two draws: glass tubes and light boxes in the city's own script. Like the towers, they know
 * nothing about the street corner. `lamps` says what light they give, for whoever lights the scene.
 */
export interface Sign {
  /** Its middle, in meters. */
  at: [number, number, number];
  wide: number;
  high: number;
  /** Where it looks, in degrees: 0 is +z, 90 is +x. */
  yaw: number;
  seed: number;
  /** Bent glass tubes on a dark case, or a light box. Without one, the seed decides. */
  kind?: 'tubes' | 'box';
  /** Without one, the seed picks from the city's inks. */
  color?: number;
  /** Lit on its back too, for signs that stand out from a wall. */
  both?: boolean;
  /** How far away the wall is that holds it, in meters: behind it, or for `both` to its left (negative) or right. */
  wall?: number;
  /** 1 is as bright as they usually are. */
  power?: number;
}
export interface Glow {
  at: Vector3;
  yaw: number;
  wide: number;
  high: number;
  /** Linear light per square meter, over the whole face. */
  color: Color;
  both: boolean;
}

const INKS: [paper: number, ink: number][] = [[0xf4f1e6, 0xc3262e], [0xd8322a, 0xfff3d8], [0xffcf2e, 0xa01818], [0x13233f, 0x6fd3ff], [0xf7f7f2, 0x1c4f9a], [0x123c2b, 0xc6ffd4], [0xfff0f4, 0xe0457b], [0xff7d26, 0xffffff], [0x2a1030, 0xff8ad0], [0xe9f6ff, 0x2456b8], [0x0c6a63, 0xf4ffe9], [0x191919, 0xffb43a]];
const TUBES = [0xff1f3a, 0xffa01c, 0x20d4ff, 0x35ff8e, 0xff4fc4, 0x4f7dff, 0xffe14a, 0xf2f6ff, 0xff5a1c, 0xa57bff];
const css = (c: number): string => `#${c.toString(16).padStart(6, '0')}`;

export interface Signs {
  object: Group;
  lamps: Glow[];
  update(seconds: number): void;
  dispose(): void;
}

interface Cell { s: Omit<Sign, 'kind'>; ink: [number, number]; rnd: () => number; x: number; y: number; w: number; h: number }

/** Paints one light box: paper, letters, a band or a round mark, and the tubes behind the sheet. */
function paintBox(c: CanvasRenderingContext2D, write: (seed: number, x: number, y: number, size: number, weight?: number) => void, { s, ink: [back, front], rnd, x, y, w, h }: Cell): void {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.fillStyle = css(back);
  c.fillRect(x, y, w, h);
  const down = h > w;
  const [long, short] = [Math.max(w, h), Math.min(w, h)];
  // A band at one end, a frame, or a round mark: how sign painters fill a board.
  const band = rnd() > 0.45 ? short * (0.7 + rnd() * 0.4) : 0;
  c.fillStyle = c.strokeStyle = css(front);
  if (band) c.fillRect(x, y, down ? w : band, down ? band : h);
  if (band && rnd() > 0.4) {
    c.fillStyle = css(back);
    c.beginPath();
    c.arc(x + (down ? w : band) / 2, y + (down ? band : h) / 2, short * 0.27, 0, 7);
    c.fill();
  } else if (band) {
    c.strokeStyle = css(back);
    write(s.seed * 17 + 9, x + (down ? w - short * 0.62 : band - short * 0.62) / 2, y + (down ? band - short * 0.62 : h - short * 0.62) / 2, short * 0.62, 0.13);
  }
  c.strokeStyle = css(front);
  const foot = rnd() > 0.5 && long > short * 3 ? short * 0.5 : 0;
  const room = long - band - foot;
  const many = Math.max(1, Math.round(room / (short * 0.95)));
  const size = Math.min(short * 0.72, (room / many) * 0.82);
  for (let i = 0; i < many; i++) {
    const o = band + (room * (i + 0.5)) / many - size / 2;
    write(s.seed * 17 + i, x + (down ? (w - size) / 2 : o), y + (down ? o : (h - size) / 2), size, 0.12);
  }
  const small = short * 0.17;
  if (foot) for (let i = 0; i < 4; i++) write(s.seed * 19 + i, x + (down ? w * 0.08 + i * w * 0.215 : w - foot + (i % 2) * foot * 0.45), y + (down ? h - foot * 0.7 : h * 0.12 + (i >> 1) * h * 0.4), small, 0.11);
  // The tubes behind the sheet show, and one is on its way out.
  const tubes = Math.max(1, Math.round(long / (short * 1.4)));
  const bad = Math.floor(rnd() * tubes * 3);
  for (let i = 0; i < tubes; i++) {
    const [a, b] = [(long * i) / tubes, (long * (i + 1)) / tubes];
    const g = down ? c.createLinearGradient(0, y + a, 0, y + b) : c.createLinearGradient(x + a, 0, x + b, 0);
    const dark = i === bad ? 0.55 : 0.22;
    g.addColorStop(0, `rgba(8,8,16,${dark})`);
    g.addColorStop(0.5, `rgba(8,8,16,${i === bad ? 0.4 : 0})`);
    g.addColorStop(1, `rgba(8,8,16,${dark})`);
    c.fillStyle = g;
    c.fillRect(x + (down ? 0 : a), y + (down ? a : 0), down ? w : b - a, down ? b - a : h);
  }
  c.restore();
}

export function growSigns(renderer: WebGLRenderer, signs: readonly Sign[]): Signs {
  const rain = growRain(renderer, 512);
  const uniforms: Record<string, IUniform> = { ...mileUniforms, rain: { value: rain.texture }, seconds: { value: 0 }, squeeze: { value: 0 } };
  const kit = new Kit();
  const lamps: Glow[] = [];
  const boxes: Cell[] = [];
  for (const s of signs) {
    const rnd = dice(s.seed * 31 + 5);
    const kind = s.kind ?? (rnd() > 0.55 ? 'tubes' : 'box');
    const ink = INKS[Math.floor(rnd() * INKS.length)];
    const [w, h] = [s.wide, s.high];
    const deep = s.both ? 0.13 : 0.16;
    const tube = s.color ?? TUBES[Math.floor(rnd() * TUBES.length)];
    // Every twelfth has a bad contact.
    const dirt = rnd() < 0.08 ? -2 : 0;
    kit.put(...s.at, s.yaw, () => {
      const back = s.both ? -deep : -deep * 2;
      kit.use('worn', kind === 'tubes' ? 0x1b1819 : 0x3a3b3b, { dirt: 0.6 }).box(-w / 2 - 0.03, -h / 2 - 0.03, back, w / 2 + 0.03, h / 2 + 0.03, s.both ? deep : 0, 0.02);
      const wall = s.wall ?? 0;
      if (wall) {
        kit.use('rust', 0x7a4a36);
        if (s.both) {
          const x = (Math.sign(wall) * w) / 2;
          for (const k of [-0.38, 0.38]) kit.box(x, h * k - 0.03, -0.03, x + wall, h * k + 0.03, 0.03, 0.004).tube([[x + wall, h * k + Math.abs(wall) * 0.7, 0], [x, h * k, 0]], 0.013, 5);
        } else for (const k of [-0.4, 0.4]) kit.box(w * k - 0.03, h * 0.3, back - Math.abs(wall), w * k + 0.03, h * 0.3 + 0.06, back, 0.004).box(w * k - 0.03, -h * 0.3, back - Math.abs(wall), w * k + 0.03, -h * 0.3 + 0.06, back, 0.004);
      }
      if (kind === 'box') return;
      const down = h > w;
      const size = Math.min(w, h) * 0.68;
      const many = Math.max(1, Math.floor((down ? h : w) * 0.92 / (size * 1.28)));
      const second = TUBES[Math.floor(rnd() * TUBES.length)];
      const rim = rnd() > 0.35;
      for (const turn of s.both ? [0, 180] : [0]) kit.put(0, 0, 0, turn, () => {
        const z = s.both ? deep : 0;
        kit.put(0, 0, z, 0, () => {
          for (let i = 0; i < many; i++) {
            const o = (i - (many - 1) / 2) * size * 1.28;
            neon(kit, glyph(s.seed * 13 + i), (down ? 0 : o) - size / 2, (down ? -o : 0) - size / 2, size, 0.08, tube, 14, Math.max(0.011, size * 0.014), dirt);
          }
          if (rim) kit.use('polymer', second, { glow: 10, dirt }).tube([[-w / 2 + 0.06, -h / 2 + 0.06, 0.05], [w / 2 - 0.06, -h / 2 + 0.06, 0.05], [w / 2 - 0.06, h / 2 - 0.06, 0.05], [-w / 2 + 0.06, h / 2 - 0.06, 0.05], [-w / 2 + 0.06, -h / 2 + 0.06, 0.05]], Math.max(0.011, size * 0.013), 6, 0.06);
        });
      });
    });
    const shine = new Color(kind === 'tubes' ? tube : ink[0]);
    if (kind === 'box') {
      shine.lerp(new Color(ink[1]), 0.25).multiplyScalar(1.6);
      boxes.push({ s, ink, rnd, x: 0, y: 0, w: 0, h: 0 });
    } else shine.multiplyScalar(1.7);
    lamps.push({ at: new Vector3(...s.at), yaw: s.yaw, wide: w, high: h, color: shine.multiplyScalar(s.power ?? 1), both: s.both ?? false });
  }

  const object = new Group();
  object.add(new Mesh(kit.geometry(), stuff(uniforms)));
  let paper: ReturnType<typeof board> | null = null;
  if (boxes.length) {
    // All light boxes share one picture, row by row, tallest first.
    const side = 4096;
    const area = boxes.reduce((sum, { s }) => sum + (s.wide + 0.05) * (s.high + 0.05), 0);
    let fine = Math.min(230, Math.sqrt((side * side * 0.8) / area));
    const sorted = boxes.toSorted((a, b) => b.s.high - a.s.high);
    for (;;) {
      let [x, y, row] = [0, 0, 0];
      for (const b of sorted) {
        [b.w, b.h] = [Math.round(b.s.wide * fine), Math.round(b.s.high * fine)];
        if (x + b.w + 4 > side) [x, y, row] = [0, y + row + 4, 0];
        [b.x, b.y] = [x, y];
        x += b.w + 4;
        row = Math.max(row, b.h);
      }
      if (y + row <= side) break;
      fine *= 0.92;
    }
    paper = board(side, side, (c, write) => {
      for (const b of boxes) paintBox(c, write, b);
    });
    const [p, n, uv, power, index]: number[][] = [[], [], [], [], []];
    const up = new Vector3(0, 1, 0);
    for (const { s, x, y, w, h, rnd } of boxes) for (const turn of s.both ? [0, 180] : [0]) {
      const q = new Quaternion().setFromAxisAngle(up, ((s.yaw + turn) * Math.PI) / 180);
      const face = new Vector3(0, 0, 1).applyQuaternion(q);
      const first = p.length / 3;
      const much = (1.6 + rnd()) * (s.power ?? 1);
      for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        const v = new Vector3((a - 0.5) * s.wide, (b - 0.5) * s.high, s.both ? 0.134 : 0.004).applyQuaternion(q);
        p.push(s.at[0] + v.x, s.at[1] + v.y, s.at[2] + v.z);
        n.push(face.x, face.y, face.z);
        uv.push((x + 0.5 + a * (w - 1)) / side, 1 - (y + h - 0.5 - b * (h - 1)) / side);
        power.push(much);
      }
      index.push(first, first + 1, first + 2, first, first + 2, first + 3);
    }
    const g = new BufferGeometry();
    for (const [name, list, size] of [['position', p, 3], ['normal', n, 3], ['uv', uv, 2], ['power', power, 1]] as const) g.setAttribute(name, new BufferAttribute(new Float32Array(list), size));
    g.setIndex(index);
    object.add(new Mesh(g, new ShaderMaterial({
      glslVersion: GLSL3, uniforms: Object.assign(uniforms, { map: { value: paper } }),
      vertexShader: 'in float power; out vec3 vWorld; out vec2 vUv; out float vPower; void main() { vUv = uv; vPower = power; vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: /* glsl */ `${base(true)} in vec3 vWorld; in vec2 vUv; in float vPower; uniform sampler2D map;
        void main() {
          vec4 weather = texture(rain, vec2(vWorld.x + vWorld.z, vWorld.y) / 3.0); weather.rgb *= weather.rgb;
          vec3 c = texture(map, vUv).rgb * vPower * (1.0 - 0.45 * weather.g * weather.g) * (1.0 - 0.6 * weather.r * weather.b);
          result = vec4(hazed(c, vWorld, cameraPosition), 1.0);
        }`,
    })));
  }
  return {
    object, lamps,
    update: (seconds) => void (uniforms.seconds.value = seconds),
    dispose: () => {
      rain.dispose();
      paper?.dispose();
      for (const m of object.children as Mesh[]) m.geometry.dispose();
    },
  };
}

/** A picture from public/screen, there once and for all. Until it arrives there is nothing to see in it. */
const pictures = new Map<string, Promise<Texture>>();
const none = new DataTexture(new Uint8Array(4), 1, 1);
none.needsUpdate = true;
function picture(name: string, size?: [number, number]): Promise<Texture> {
  let p = pictures.get(name);
  if (!p) pictures.set(name, p = new ImageBitmapLoader().setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...(size && { resizeWidth: size[0], resizeHeight: size[1], resizeQuality: 'high' as const }) }).loadAsync(new URL(`screen/${name}.webp`, document.baseURI).href).then((image) => {
    const t = new Texture(image as unknown as HTMLImageElement);
    t.flipY = false;
    t.generateMipmaps = false;
    t.minFilter = t.magFilter = LinearFilter;
    t.needsUpdate = true;
    return t;
  }));
  return p;
}
/** Fetches what the screens show. `part` is how fine the android's pictures are kept: 1 is one dot of them for each lamp, and 190 MB on the graphics card. */
export const loadFilms = (part = 1): Promise<unknown> => Promise.all([picture('words'), picture('android', part < 1 ? [ANDROID.across * ANDROID.side * part, ANDROID.down * ANDROID.side * part] : undefined), picture('android-flow')]);

/** Which two pictures of the android's film a moment lies between, and how far. */
export function frameAt(seconds: number): [from: number, to: number, part: number] {
  const { long, times } = ANDROID;
  const s = ((seconds % long) + long) % long;
  const next = times.findIndex((t) => t > s);
  const [a, b] = next < 0 ? [times.length - 1, 0] : [(next + times.length - 1) % times.length, next];
  const from = times[a] > s ? times[a] - long : times[a];
  const to = times[b] <= from ? times[b] + long : times[b];
  return [a, b, (s - from) / (to - from)];
}

/** A screen as large as a house, of real lamps, with one of the films from screen.ts on it. */
export function growScreen(renderer: WebGLRenderer, at: [number, number, number], wide: number, high: number, yaw: number, film = FACE): { object: Mesh; update(seconds: number): void; dispose(): void } {
  const rain = growRain(renderer, 256);
  const dots = [Math.round((wide / high) * 720), 720];
  const shown = new WebGLRenderTarget(dots[0], dots[1], { depthBuffer: false, type: 1016, generateMipmaps: true, minFilter: 1008 });
  const now = new Vector4();
  const show = Press.shader(film, { seconds: { value: 0 }, shape: { value: wide / high }, wide: { value: new Vector2(...dots) }, now: { value: now }, words: { value: none }, film: { value: none }, flow: { value: none } });
  for (const [name, to] of [['words', 'words'], ...(film === FACE ? [['android', 'film'], ['android-flow', 'flow']] : [])]) void picture(name).then((t) => (show.uniforms[to].value = t));
  const press = new Press(renderer);
  const g = new BufferGeometry();
  const [x, y] = [wide / 2, high / 2];
  g.setAttribute('position', new BufferAttribute(new Float32Array([-x, -y, 0, x, -y, 0, x, y, 0, -x, y, 0]), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const object = new Mesh(g, new ShaderMaterial({
    glslVersion: GLSL3, uniforms: { ...mileUniforms, map: { value: shown.texture }, rain: { value: rain.texture }, seconds: { value: 0 }, squeeze: { value: 0 } },
    vertexShader: 'out vec3 vWorld; out vec2 vUv; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */ `${base(true)} in vec3 vWorld; in vec2 vUv; uniform sampler2D map;
      void main() {
        const vec2 DOTS = vec2(${dots[0]}.0, ${dots[1]}.0);
        vec2 g = vUv * DOTS, w = fwidth(g), q = (floor(g) + 0.5) / DOTS, p = fract(g) - 0.5;
        vec3 far = texture(map, vUv).rgb, one = textureLod(map, q, 0.0).rgb;
        // Three little lamps for each dot: red, green and blue side by side.
        vec3 lamp = vec3(length(vec2(p.x + 0.25, p.y)), length(p), length(vec2(p.x - 0.25, p.y))), s = smoothstep(0.17, 0.09, lamp) * 11.0;
        vec3 c = mix(one * s, far, smoothstep(0.18, 0.55, max(w.x, w.y))) * 2.6;
        // Tiles of half a meter, of which some have aged more than others.
        vec2 tile = floor(vUv * DOTS / 48.0); c *= 0.985 + 0.03 * h2(ivec2(tile), 3).x;
        result = vec4(hazed(c, vWorld, cameraPosition), 1.0);
      }`,
  }));
  object.position.set(...at);
  object.rotation.y = (yaw * Math.PI) / 180;
  return {
    object,
    update: (seconds) => {
      show.uniforms.seconds.value = seconds;
      now.set(...frameAt(seconds), 0);
      press.run(show, shown);
      renderer.setRenderTarget(null);
    },
    dispose: () => {
      rain.dispose();
      shown.dispose();
      g.dispose();
    },
  };
}

/** A sign of the many: letters that glow in the sign's color, or a lit box in its own inks. */
export interface Plain extends Omit<Sign, 'kind'> { kind: 'glow' | 'box'; color: number; wall: number }

/** Thousands of signs in one draw. Those with the same seed and size share their place in the picture, which is why there can be so many. */
export function growMany(renderer: WebGLRenderer, signs: readonly Plain[]): Signs {
  const rain = growRain(renderer, 512);
  const key = (s: Plain): string => `${s.seed} ${s.wide} ${s.high}`;
  const cells = new Map<string, Cell & { glows: boolean }>();
  for (const s of signs) if (!cells.has(key(s))) {
    const rnd = dice(s.seed * 31 + 5);
    cells.set(key(s), { s, ink: INKS[Math.floor(rnd() * INKS.length)], rnd, x: 0, y: 0, w: 0, h: 0, glows: s.kind === 'glow' });
  }
  const side = 4096;
  const sorted = [...cells.values()].toSorted((a, b) => b.s.high - a.s.high);
  for (let fine = 200; ; fine *= 0.95) {
    let [x, y, row] = [0, 0, 0];
    for (const b of sorted) {
      // Nobody gets close to the large ones.
      const k = Math.min(b.s.wide, b.s.high) > 2 ? fine * 0.38 : fine;
      [b.w, b.h] = [Math.round(b.s.wide * k), Math.round(b.s.high * k)];
      if (x + b.w + 6 > side) [x, y, row] = [0, y + row + 6, 0];
      [b.x, b.y] = [x, y];
      x += b.w + 6;
      row = Math.max(row, b.h);
    }
    if (y + row <= side) break;
  }
  const paper = board(side, side, (c, write) => {
    for (const b of sorted) if (!b.glows) paintBox(c, write, b);
    // Only light and dark are painted here. The color comes with every sign.
    for (const { s, rnd, x, y, w, h } of sorted.filter((b) => b.glows)) {
      c.save();
      c.beginPath();
      c.rect(x, y, w, h);
      c.clip();
      c.fillStyle = '#000';
      c.fillRect(x, y, w, h);
      const down = h > w, short = Math.min(w, h), long = Math.max(w, h);
      const size = short * 0.66, many = Math.max(1, Math.floor((long * 0.9) / (size * 1.26)));
      const rim = rnd() > 0.45;
      const draw = (weight: number): void => {
        for (let i = 0; i < many; i++) {
          const o = (i - (many - 1) / 2) * size * 1.26;
          write(s.seed * 13 + i, x + w / 2 - size / 2 + (down ? 0 : o), y + h / 2 - size / 2 + (down ? o : 0), size, weight);
        }
        c.lineWidth = size * weight * 0.7;
        if (rim) c.strokeRect(x + short * 0.07, y + short * 0.07, w - short * 0.14, h - short * 0.14);
      };
      // The glow on the board behind the tubes, then the tubes.
      c.filter = `blur(${(short * 0.07).toFixed(1)}px)`;
      c.strokeStyle = '#999';
      draw(0.13);
      c.filter = 'none';
      c.strokeStyle = '#fff';
      draw(0.065);
      c.restore();
    }
  });
  const lamps: Glow[] = [];
  const unit = new BoxGeometry(1, 1, 1);
  const g = new InstancedBufferGeometry();
  for (const name of ['position', 'normal']) g.setAttribute(name, unit.getAttribute(name));
  g.setIndex(unit.index);
  const n = signs.length;
  const [at, size, cell, ink] = [new Float32Array(n * 4), new Float32Array(n * 4), new Float32Array(n * 4), new Float32Array(n * 4)];
  signs.forEach((s, i) => {
    const { x, y, w, h, ink: [back, front] } = cells.get(key(s))!;
    const glows = s.kind === 'glow';
    at.set([...s.at, (s.yaw * Math.PI) / 180], i * 4);
    size.set([s.wide + 0.06, s.high + 0.06, s.both ? 0.26 : 0.16, s.both ? 1 : 0], i * 4);
    cell.set([(x + 0.5) / side, 1 - (y + h - 0.5) / side, (w - 1) / side, (h - 1) / side], i * 4);
    const color = new Color(s.color);
    ink.set(glows ? [color.r, color.g, color.b, 1] : [1, 1, 1, 0], i * 4);
    const shine = glows ? color.multiplyScalar(1.5) : new Color(back).lerp(new Color(front), 0.25).multiplyScalar(1.5);
    lamps.push({ at: new Vector3(...s.at), yaw: s.yaw, wide: s.wide, high: s.high, color: shine.multiplyScalar(s.power ?? 1), both: s.both ?? false });
  });
  for (const [name, list] of [['at', at], ['size', size], ['cell', cell], ['ink', ink]] as const) g.setAttribute(name, new InstancedBufferAttribute(list, 4));
  g.instanceCount = n;
  const uniforms: Record<string, IUniform> = { ...mileUniforms, rain: { value: rain.texture }, seconds: { value: 0 }, squeeze: { value: 0 }, map: { value: paper } };
  const mesh = new Mesh(g, new ShaderMaterial({
    glslVersion: GLSL3, uniforms,
    vertexShader: /* glsl */ `
      in vec4 at, size, cell, ink;
      out vec3 vWorld, vN;
      out vec2 vUv;
      flat out vec4 vInk;
      flat out float vFace, vSeed;
      void main() {
        float s = sin(at.w), c = cos(at.w);
        vec3 p = position * size.xyz;
        // Flat ones stand before their wall, not half in it.
        p.z -= size.w > 0.5 ? 0.0 : size.z * 0.5;
        vWorld = at.xyz + vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c);
        vN = vec3(normal.x * c + normal.z * s, normal.y, -normal.x * s + normal.z * c);
        vFace = normal.z > 0.5 || (normal.z < -0.5 && size.w > 0.5) ? 1.0 : 0.0;
        vUv = cell.xy + (vec2(position.x * (normal.z < -0.5 ? -1.0 : 1.0), position.y) + 0.5) * cell.zw;
        vInk = ink;
        vSeed = fract(dot(at.xyz, vec3(0.317, 0.713, 0.131)));
        gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
      }`,
    fragmentShader: /* glsl */ `${base(true)}
      in vec3 vWorld, vN;
      in vec2 vUv;
      flat in vec4 vInk;
      flat in float vFace, vSeed;
      uniform sampler2D map;
      void main() {
        vec4 weather = texture(rain, vec2(vWorld.x + vWorld.z, vWorld.y) / 3.0); weather.rgb *= weather.rgb;
        vec3 from, mean, c = vec3(0.035) * (1.0 - 0.5 * weather.r) * (lit(vWorld, normalize(vN), from, mean) + sunOn(vWorld, normalize(vN)));
        if (vFace > 0.5) {
          vec3 t = texture(map, vUv).rgb;
          // One in fifteen has a bad contact.
          float on = vSeed < 0.066 && value(vec2(seconds * 11.0 + vSeed * 900.0, 0.5), ivec2(9999), 5) < 0.3 ? 0.15 : 1.0;
          if (vInk.a > 0.5) c += (vInk.rgb * (t.g * t.g * 7.0 + t.g * 0.8) + vec3(1.6) * smoothstep(0.75, 1.0, t.g) * (0.35 + vInk.rgb)) * on;
          else c = t * 2.1 * on * (1.0 - 0.45 * weather.g * weather.g) * (1.0 - 0.6 * weather.r * weather.b);
        }
        result = vec4(hazed(c, vWorld, cameraPosition), 1.0);
      }`,
  }));
  mesh.frustumCulled = false;
  const object = new Group();
  object.add(mesh);
  return {
    object, lamps,
    update: (seconds) => void (uniforms.seconds.value = seconds),
    dispose: () => {
      rain.dispose();
      paper.dispose();
      g.dispose();
      mesh.material.dispose();
    },
  };
}
