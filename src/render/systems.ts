import { BoxGeometry, BufferGeometry, Color, CylinderGeometry, Group, Mesh, ShaderMaterial, Vector3, type PerspectiveCamera } from 'three';
import { BREATH, reachOf, TAP } from '../sim/choir.ts';
import type { InputFrame } from '../sim/input.ts';
import { PLAYER } from '../sim/mind.ts';
import { LASTS, VEIL, WALL, WALL_HIGH, type Mirage, type Shape } from '../sim/mirage.ts';
import { sentenceNow } from '../sim/suggest.ts';
import type { Wish } from '../sim/wishes.ts';
import type { Happening, World } from '../sim/world.ts';
import type { Casts } from './casts.ts';
import { sculpt, type Lump } from './clay.ts';
import { POSES, type Hands } from './hands.ts';
import { clouds } from './smoke.ts';
import { COVERS } from './light-lines.ts';
import type { Crowd } from './people.ts';
import type { Works } from './powers.ts';
import { mannerOf, teach } from './sparks.ts';
import { Ghost } from './thoughts.ts';

/** Every system has a color that nothing else in the city wears for long. */
export const IDEA = new Color(0x2f9dff);
export const DREAMT = new Color(0x7df9ff);
export const SONG = new Color(0xff6a1f);
const REFUSED = new Color(0xff2f4a);
// An idea is exact, a mirage is glass dust that the light catches, and a song is embers over a fire.
teach(IDEA, { life: [0.3, 0.8], size: 0.006, speed: 2.6, drag: 6, fall: 0, stray: 0.004, flicker: 0, hot: 0.1, glow: 2.4 });
teach(DREAMT, { life: [0.8, 2.2], size: 0.006, speed: 1.1, drag: 2.4, fall: 0.35, stray: 0.1, flicker: 0.95, hot: 0.5, glow: 2.2 });
teach(SONG, { life: [0.7, 1.8], size: 0.008, speed: 2, drag: 1.8, fall: -1.1, stray: 0.1, flicker: 0.3, hot: 0.6, glow: 2.5 });
teach(REFUSED, { life: [0.2, 0.5], size: 0.007, speed: 3, drag: 3, fall: 7, stray: 0.01, flicker: 0.4, hot: 0.4, glow: 2.5 });
const [a, b] = [new Vector3(), new Vector3()];
const chance = (lo: number, hi: number): number => lo + Math.random() * (hi - lo);

/** Too many legs, and a head that hangs low between them. It faces -z. */
const BEAST_LUMPS: readonly Lump[] = [
  { a: [0, 1.75, 0.5], b: [0, 1.95, -0.35], r: 0.42, rb: 0.52, flat: [0.8, 1, 1], bone: 0, paint: 0, melt: 0.16 },
  { a: [0, 2.05, -0.55], b: [0, 1.55, -1.25], r: 0.3, rb: 0.17, bone: 0, paint: 0, melt: 0.14 },
  { a: [0, 1.45, -1.3], b: [0, 1.22, -1.75], r: 0.25, rb: 0.1, flat: [0.8, 0.8, 1], bone: 0, paint: 0, melt: 0.08 },
  { a: [0, 1.2, -1.35], b: [0, 0.98, -1.66], r: 0.13, rb: 0.05, bone: 0, paint: 0, melt: 0.05 },
  ...[-1, 1].flatMap((s): Lump[] => [
    ...[[-0.55, -1.0], [-0.1, -0.15], [0.35, 0.75], [0.7, 1.55]].flatMap(([from, to]): Lump[] => [
      { a: [s * 0.3, 1.85, from], b: [s * 0.95, 2.45, (from + to) / 2], r: 0.13, rb: 0.075, bone: 0, paint: 0, melt: 0.08 },
      { a: [s * 0.95, 2.45, (from + to) / 2], b: [s * 1.25, 0.02, to], r: 0.08, rb: 0.018, bone: 0, paint: 0, melt: 0.05 },
    ]),
    { a: [s * 0.13, 1.55, -1.35], b: [s * 0.42, 2.25, -1.5], r: 0.06, rb: 0.012, bone: 0, paint: 0, melt: 0.04 },
  ]),
  ...[0, 1, 2, 3, 4].map((i): Lump => ({ a: [0, 2.3 + Math.sin(i) * 0.03, -0.4 + i * 0.25], b: [0, 2.72 - i * 0.08, -0.28 + i * 0.29], r: 0.07, rb: 0.01, bone: 0, paint: 0, melt: 0.05 })),
];

/** A wall that can't quite decide what it's made of, and a curtain of light. */
function panel(veil: boolean): ShaderMaterial {
  return new ShaderMaterial({
    ...COVERS, side: 2, uniforms: { color: { value: DREAMT }, much: { value: 0 }, time: { value: 0 }, worn: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec3 vOwn, vPlace, vNormal;
      void main() {
        vOwn = position;
        vec4 p = modelMatrix * vec4(position, 1.0);
        vPlace = p.xyz;
        vNormal = mat3(modelMatrix) * normal;
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (p.xyz - cameraPosition), 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 color;
      uniform float much, time, worn;
      varying vec3 vOwn, vPlace, vNormal;
      float hash(vec2 p) { vec3 q = fract(p.xyx * vec3(0.1031, 0.103, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float grain(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      void main() {
        float rim = pow(max(1.0 - abs(dot(normalize(vNormal), normalize(cameraPosition - vPlace))), 0.0), 2.0);
        ${veil ? /* glsl */ `
        float turn = atan(vOwn.x, vOwn.z);
        float thread = pow(0.5 + 0.5 * sin(turn * 46.0 + grain(vec2(turn * 5.0, vOwn.y * 0.7 - time * 0.5)) * 5.0), 9.0);
        float fall = 0.35 + 0.65 * grain(vec2(turn * 30.0, vOwn.y * 1.6 + time * 1.7));
        float edge = smoothstep(1.25, 0.6, abs(vOwn.y)) + 0.0;
        float a = much * (thread * fall * 0.9 + rim * 0.35) * edge * (1.0 - worn);
        gl_FragColor = vec4(color * a * 1.3 + vec3(0.01, 0.02, 0.05) * a, a * 0.5);` : /* glsl */ `
        // Tiles, each a moment late, with light in the joints.
        vec2 at = vec2(vOwn.x + vOwn.z, vOwn.y);
        vec2 tile = vec2(0.46, 0.23);
        float row = floor(at.y / tile.y);
        vec2 cell = vec2(floor(at.x / tile.x + mod(row, 2.0) * 0.5), row);
        vec2 in_ = vec2(fract(at.x / tile.x + mod(row, 2.0) * 0.5), fract(at.y / tile.y));
        vec2 to = min(in_, 1.0 - in_) * tile;
        float joint = 1.0 - smoothstep(0.004, 0.016, min(to.x, to.y));
        float own = hash(cell);
        float gone = step(own, worn * 1.15);
        float blink = smoothstep(0.92, 1.0, sin(time * (0.7 + own * 2.0) + own * 40.0));
        float solid = much * (1.0 - gone);
        vec3 brick = mix(vec3(0.012, 0.02, 0.035), vec3(0.03, 0.05, 0.08), grain(at * 38.0) * 0.6 + own * 0.4);
        vec3 light = color * (joint * 0.85 + blink * 0.12 + rim * 0.5 + pow(grain(vec2(at.x * 1.4, at.y * 1.4 - time * 0.4)), 4.0) * 0.35);
        gl_FragColor = vec4((brick + light) * solid, solid * 0.93);`}
      }`,
  });
}

interface Shown {
  mesh: Mesh<BufferGeometry, ShaderMaterial>;
  shape: Shape;
  show: number;
}

/** What Suggest, Mirage and Choir look like. It draws with the hands and the light of Works. */
export class Systems {
  readonly group = new Group();
  private readonly works: Works;
  private readonly shown = new Map<Mirage | 'draft', Shown>();
  private readonly pulses: { at: Vector3; far: number; age: number; much: number }[] = [];
  private static beast: BufferGeometry | null = null;

  constructor(works: Works) {
    this.works = works;
  }

  reset(): void {
    for (const { mesh } of this.shown.values()) this.group.remove(mesh);
    this.shown.clear();
    this.pulses.length = 0;
  }

  /** Something to look at for each kind. Beasts take a moment to sculpt, so View asks for one early. */
  make(shape: Shape): Shown {
    let mesh: Shown['mesh'];
    if (shape === 'you') ({ mesh } = new Ghost());
    else if (shape === 'beast') {
      Systems.beast ??= sculpt(BEAST_LUMPS, 0.045);
      ({ mesh } = new Ghost(Systems.beast));
    } else mesh = new Mesh<BufferGeometry, ShaderMaterial>(shape === 'wall' ? new BoxGeometry(WALL * 2, WALL_HIGH, 0.12).translate(0, WALL_HIGH / 2, 0) : new CylinderGeometry(VEIL * 0.9, VEIL, 2.5, 48, 1, true), panel(shape === 'veil'));
    if (shape === 'you' || shape === 'beast') mesh.material.uniforms.color.value = DREAMT.clone();
    mesh.renderOrder = 37;
    mesh.frustumCulled = false;
    return { mesh, shape, show: 0 };
  }

  happen(w: World, e: Happening, hands: Hands, crowd: Crowd, casts: Casts): void {
    const { works } = this;
    const at = new Vector3(e.x, e.y, e.z);
    const head = (who: number) => (): Vector3 => crowd.headOf(w.people[who - 1]);
    const { sparks } = works;
    const floor = e.who > 0 ? w.people[e.who - 1].y : w.player.y;
    const spray = (from: Vector3, color: Color, n: number, speed: number, long = 0.05, life = 0.4): void => {
      sparks.burst(from, n * 7 * Math.min(1, long * 20), color, mannerOf(color), floor, { size: Math.min(1, long * 20), speed: (speed * 0.9) / mannerOf(color).speed, round: 0.1 });
      for (let i = 0; i < n; i++) casts.bit(from, b.set(chance(-1, 1), chance(-1, 1), chance(-1, 1)).normalize().multiplyScalar(chance(0.4, 1) * speed), long, 0.009, color, 2, chance(0.4, 1) * life, 4.5);
    };
    const ring = (from: Vector3, color: Color, n: number, speed: number, life: number): void => {
      sparks.ring(from, n * 7, color, mannerOf(color), floor, speed * 1.2);
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2;
        casts.bit(from, b.set(Math.cos(t) * speed, 0, Math.sin(t) * speed), 0.11, 0.012, color, 2, life, 3);
      }
    };
    switch (e.what) {
      case 'whom': {
        works.move('left', [POSES.point, 0.26, 1500, 0.7], [POSES.ready, 0.15, 200, 0.7]);
        hands.left.push(0, 0.5, -5);
        const tip = hands.left.tip(1).clone();
        works.flights.push({ from: () => tip, to: head(e.who), color: IDEA, feeling: null, age: 0, life: 0.09, much: 1.2, land: () => {
          ring(head(e.who)().clone(), IDEA, 22, 1.6, 0.35);
          casts.light(head(e.who)().clone(), IDEA, 1.8, 4.5, 0.35);
        } });
        break;
      }
      case 'wish': {
        works.move('right', [POSES.point, 0.3, 1700, 0.7], [POSES.ready, 0.15, 200, 0.7]);
        hands.right.push(0, 0.5, -6);
        hands.right.flick(5);
        const tip = hands.right.tip(1).clone();
        // Past the goal and into the head, as if it had come from there.
        works.flights.push({ from: () => tip, to: () => at, color: IDEA, feeling: null, age: 0, life: 0.1, much: 1.2, land: () => {
          ring(at, IDEA, 26, 2.2, 0.4);
          sparks.stream((out) => {
            const turn = Math.random() * Math.PI * 2;
            out.set(at.x + Math.cos(turn) * 0.4, at.y + Math.random() * 0.3, at.z + Math.sin(turn) * 0.4);
          }, 700, IDEA, mannerOf(IDEA), head(e.who)().clone(), [0.25, 0.6], 0.25);
          works.flights.push({ from: () => at, to: head(e.who), color: IDEA, feeling: null, age: 0, life: 0.2, much: 1.8, high: 0.22, land: () => {
            const to = head(e.who)().clone();
            spray(to, IDEA, 40, 2.8, 0.07, 0.5);
            casts.light(to, IDEA, 2.4, 5, 0.45);
          } });
        } });
        break;
      }
      case 'wont':
        works.move('right', [POSES.point, 0.1, 1700, 0.7], [POSES.hurt, 0.25, 500, 0.45]);
        hands.right.push(0, 0.3, 2.4, 2);
        spray(at, REFUSED, 26, 2.6, 0.06, 0.35);
        casts.light(at, REFUSED, 1.6, 4, 0.25);
        break;
      case 'wonder':
        ring(at, IDEA, 14, 0.9, 0.6);
        break;
      case 'dream':
        works.move('left', [POSES.plant, 0.25, 900, 0.5], [POSES.ready, 0.15, 160, 0.7]);
        hands.left.flick(9);
        ring(a.set(e.x, e.y - 1.1, e.z).clone(), DREAMT, 40, 4, 0.6);
        spray(at, DREAMT, 40, 2.6, 0.08, 0.7);
        // It comes up out of the ground, grain by grain.
        for (let i = 0; i < 900 * sparks.much; i++) {
          const turn = Math.random() * Math.PI * 2;
          const r = chance(0.3, 1.4);
          sparks.add(a.set(e.x + Math.cos(turn) * r, e.y - 1.15, e.z + Math.sin(turn) * r), b.set(0, chance(0.5, 2), 0), chance(0.3, 0.9), DREAMT, mannerOf(DREAMT), 0, a.clone().set(e.x + chance(-0.5, 0.5), e.y + chance(-1, 1), e.z + chance(-0.5, 0.5)), chance(0, 0.3));
        }
        casts.light(at, DREAMT, 2.4, 6, 0.6);
        break;
      case 'send': {
        works.move('right', [POSES.fling, 0.2, 1500, 0.7], [POSES.ready, 0.2, 180, 0.6]);
        hands.right.push(-0.6, 0.8, -6, -2);
        const from = hands.right.palm(new Vector3());
        works.flights.push({ from: () => from, to: () => at, color: DREAMT, feeling: null, age: 0, life: 0.18, much: 1.2, land: () => ring(at, DREAMT, 24, 2, 0.4) });
        break;
      }
      case 'shatter':
      case 'unmade': {
        const hard = e.what === 'shatter';
        for (let i = 0; i < (hard ? 120 : 40); i++) casts.bit(a.set(e.x + chance(-0.7, 0.7), e.y + chance(-1.1, 1.1), e.z + chance(-0.7, 0.7)), b.set(chance(-1, 1), chance(-0.2, 1), chance(-1, 1)).multiplyScalar(hard ? 3.4 : 0.8), chance(0.03, 0.12), 0.016, DREAMT, 2, chance(0.3, 1), 2.4, 3);
        sparks.burst(at, hard ? 1600 : 500, DREAMT, { ...mannerOf(DREAMT), fall: hard ? 5 : 0.4 }, e.y - 1.2, { round: 1.1, speed: hard ? 3 : 0.7 });
        if (!hard) break;
        casts.light(at, DREAMT, 3, 8, 0.5);
        works.move('left', [POSES.hurt, 0.3, 700, 0.45]);
        for (const h of [hands.left, hands.right]) h.push(0, 0.2, 2.4, 2);
        break;
      }
      case 'join': {
        works.move('left', [POSES.beckon, 0.34, 700, 0.55], [POSES.ready, 0.15, 180, 0.7]);
        hands.left.flick(7);
        const palm = (): Vector3 => hands.left.palm(new Vector3());
        works.flights.push({ from: head(e.who), to: palm, color: SONG, feeling: null, age: 0, life: 0.24, much: 1.5, high: 0.12 });
        sparks.stream((out) => void crowd.skinOf(w.people[e.who - 1], out), 600, SONG, mannerOf(SONG), 'left', [0.35, 0.7], 0.3);
        ring(at, SONG, 26, 2.2, 0.45);
        spray(at, SONG, 24, 2, 0.06, 0.5);
        casts.light(at, SONG, 2, 5, 0.45);
        break;
      }
      case 'unjoin':
        spray(at, SONG, 20, 1.4, 0.04, 0.6);
        break;
      case 'order':
        works.move('right', [POSES.point, 0.24, 1500, 0.65], [POSES.ready, 0.2, 200, 0.7]);
        hands.right.push(0, 0.4, -5);
        ring(at, SONG, 34, 3, 0.45);
        for (const id of w.powers.choir) works.flights.push({ from: () => hands.right.tip(1).clone(), to: head(id), color: SONG, feeling: null, age: 0, life: 0.16, much: 0.9 });
        break;
      case 'shout': {
        if (e.who === PLAYER) {
          works.move('right', [POSES.chop, 0.22, 2200, 0.6], [POSES.ready, 0.3, 140, 0.8]);
          hands.right.push(0, -2.4, -4);
          casts.flash = Math.min(0.42, 0.1 + e.how * 0.05);
          casts.shake = Math.min(1.6, 0.5 + e.how * 0.2);
        }
        const far = reachOf(w.powers.choir.length + 1, Math.min(1, e.how / (w.powers.choir.length + 1)));
        this.pulses.push({ at, far, age: 0, much: Math.min(1.6, 0.6 + e.how * 0.2) });
        for (const y of [-0.9, 0, 0.3]) sparks.ring(a.set(at.x, at.y + y, at.z).clone(), 500 * Math.min(2, 0.6 + e.how * 0.25), SONG, { ...mannerOf(SONG), drag: 2.6, fall: y < 0 ? 0 : 1.5 }, floor, far * 2.9, 0.06);
        casts.light(at.clone().setY(at.y + 1.1), SONG, 1.3, far * 1.4, 0.5);
      }
    }
  }

  update(w: World, hands: Hands, crowd: Crowd, camera: PerspectiveCamera, dt: number, seconds: number, input: InputFrame, mark: Vector3 | null): void {
    const { lines, shards, sparks } = this.works;
    const s = w.powers;
    const circle = (x: number, y: number, z: number, r: number, color: Color, wide: number, much: number, turn = 0, part = 1): void => {
      lines.add((t, out) => out.set(x + Math.cos(t * Math.PI * 2 * part + turn) * r, y, z + Math.sin(t * Math.PI * 2 * part + turn) * r), color, () => wide, () => much, 1);
    };
    const arc = (p: Vector3, q: Vector3, color: Color, wide: number, much: number, high: number): void => {
      const [from, to] = [p.clone(), q.clone()];
      lines.add((t, out) => {
        out.lerpVectors(from, to, t);
        out.y += Math.sin(t * Math.PI) * high;
      }, color, () => wide, (t) => much * (0.55 + 0.45 * t), 1, 0.7, -seconds * 5);
      // What runs along it, all in one direction.
      const far = from.distanceTo(to);
      for (let n = sparks.rate(70 * much * Math.min(3, far / 3), dt); n > 0; n--) {
        const t = Math.random();
        a.lerpVectors(from, to, t).y += Math.sin(t * Math.PI) * high;
        b.copy(to).sub(from).divideScalar(far || 1).multiplyScalar(1.6).y += Math.cos(t * Math.PI) * high;
        b.x += chance(-0.15, 0.15);
        b.z += chance(-0.15, 0.15);
        sparks.add(a, b, chance(0.3, 0.9), color, mannerOf(color), -99);
      }
    };

    /** An idea shows on whoever has it, all over. */
    const hum = (who: number, much: number): void => {
      const p = w.people[who - 1];
      for (let n = sparks.rate(much, dt); n > 0; n--) {
        crowd.skinOf(p, a);
        b.set(a.x - p.x, 0, a.z - p.z).normalize();
        sparks.add(a.addScaledVector(b, 0.05), b.multiplyScalar(0.5).setY(chance(1.5, 4)), chance(0.5, 1.1), IDEA, mannerOf(IDEA), p.y, undefined, 0, 1.7);
      }
    };

    // --- Suggest: the sentence you're about to say, and the ones that are being done ---
    if (s.whom > 0 && s.right === 'wish') {
      const head = crowd.headOf(w.people[s.whom - 1]).clone();
      hum(s.whom, 320);
      for (const k of [0, 1, 2]) circle(head.x, head.y + 0.02, head.z, 0.27, IDEA, 0.016, 1.8, seconds * 2.4 + k * 2.094, 0.22);
      const now = sentenceNow(w, input);
      if (now) {
        const { ask } = now;
        const to = ask.who > 0 ? crowd.headOf(w.people[ask.who - 1]).clone() : ask.who === PLAYER ? new Vector3(w.player.x, w.player.y + 0.1, w.player.z) : new Vector3(ask.x, ask.y + (ask.door >= 0 ? 1.1 : 0.06), ask.z);
        arc(head, to, s.rough ? REFUSED : IDEA, 0.014, 0.9, 0.3 + head.distanceTo(to) * 0.1);
        if (ask.who < 0 && ask.door < 0) circle(to.x, to.y, to.z, 0.38 + Math.sin(seconds * 5) * 0.04, s.rough ? REFUSED : IDEA, 0.022, 1.3);
        else if (ask.act !== 'rest') circle(to.x, to.y, to.z, 0.34 + Math.sin(seconds * 5) * 0.03, s.rough ? REFUSED : IDEA, 0.018, 1.3);
      }
    }
    for (const p of w.people) {
      const { wants, plans } = p.mind;
      if (p.down || wants.do !== 'wish' || !wants.from) continue;
      // The way it's going to go, step by step.
      hum(p.id, 130);
      let from = crowd.headOf(p).clone();
      for (const wish of [wants, ...plans] as Wish[]) {
        const to = wish.who > 0 ? crowd.headOf(w.people[wish.who - 1]).clone() : wish.who === PLAYER ? new Vector3(w.player.x, w.player.y + 0.5, w.player.z) : new Vector3(wish.x, wish.y + 0.08, wish.z);
        if (wish.act !== 'rest') arc(from, to, IDEA, 0.009, wish === wants ? 0.6 : 0.35, 0.25);
        if (wish.who < 0) circle(to.x, to.y, to.z, 0.22, IDEA, 0.012, 0.7);
        from = to;
      }
      const h = crowd.headOf(p);
      const left = 1 - wants.t / wants.long;
      circle(h.x, h.y + 0.3, h.z, 0.1, IDEA, 0.012, 1.4, -Math.PI / 2, Math.max(0.02, left));
    }

    // --- Mirage ---
    const all = new Set<Mirage | 'draft'>(s.mirages);
    if (s.dream) all.add('draft');
    for (const key of all) {
      const m = key === 'draft' ? { ...s.dream!, shape: s.shape, left: 1, age: 0, to: null } : key;
      let own = this.shown.get(key);
      if (own && own.shape !== m.shape) {
        this.group.remove(own.mesh);
        own = undefined;
      }
      if (!own) {
        this.shown.set(key, own = this.make(m.shape));
        this.group.add(own.mesh);
      }
      const want = key === 'draft' ? 0.45 : 1;
      own.show += (want - own.show) * (1 - Math.exp(-dt * 11));
      const worn = key === 'draft' ? 0.15 : Math.max(0, 1 - m.left / (LASTS[m.shape] * 0.28)) * 0.9;
      const u = own.mesh.material.uniforms;
      u.time.value = seconds;
      u.much.value = own.show * (m.shape === 'you' || m.shape === 'beast' ? 1 - worn : 1);
      if (u.worn) u.worn.value = worn;
      if (u.sure) u.sure.value = key === 'draft' ? 0.5 : 1 - worn * 0.5;
      // Dust that never settles, off everything that isn't there.
      const dust = mannerOf(DREAMT);
      for (let n = sparks.rate(key === 'draft' ? 60 : 90 + worn * 260, dt); n > 0; n--) {
        const turn = Math.random() * Math.PI * 2;
        const wide = m.shape === 'veil' ? VEIL : m.shape === 'beast' ? 1 : 0.25;
        if (m.shape === 'wall') {
          const x = chance(-WALL, WALL);
          a.set(m.x + Math.cos(m.yaw) * x, m.y + Math.random() * WALL_HIGH, m.z - Math.sin(m.yaw) * x);
        } else a.set(m.x + Math.cos(turn) * wide, m.y + Math.random() * (m.shape === 'veil' ? 2.5 : 1.8), m.z + Math.sin(turn) * wide);
        sparks.add(a, b.set(Math.cos(turn) * 0.15, chance(0, 0.3), Math.sin(turn) * 0.15), chance(...dust.life), DREAMT, dust, m.y);
      }
      const step = 'to' in m && m.to && m.shape !== 'wall' ? Math.abs(Math.sin(seconds * 9)) * 0.07 : 0;
      own.mesh.position.set(m.x, m.y + step + (m.shape === 'veil' ? 1.25 : 0), m.z);
      own.mesh.rotation.y = m.yaw + (m.shape === 'beast' && key === 'draft' ? 0 : 0);
      own.mesh.scale.y = m.shape === 'wall' ? Math.min(1, 0.15 + own.show) : 1;
      if (m.shape === 'veil') clouds.push({ at: [m.x, m.y, m.z], shape: 'ring', wide: VEIL, high: 3, much: 0.035 * own.show * (1 - worn), glow: [DREAMT.r * 0.4, DREAMT.g * 0.4, DREAMT.b * 0.4], seed: 5 });
      if (m.shape === 'veil') circle(m.x, m.y + 0.05, m.z, VEIL, DREAMT, 0.026, 1.3 * own.show, seconds * 0.4);
      else if (key === 'draft') circle(m.x, m.y + 0.05, m.z, 0.5, DREAMT, 0.02, 1.2, seconds);
      if (m.shape === 'beast' && key !== 'draft') for (const k of [-1, 1]) {
        // Eyes, so that you know which end to stay away from.
        a.set(Math.cos(m.yaw) * k * 0.12 - Math.sin(m.yaw) * 1.55, 1.46 + step, -Math.sin(m.yaw) * k * 0.12 - Math.cos(m.yaw) * 1.55).add(own.mesh.position);
        shards.add(a.clone(), b.set(0, 1, 0), 0.055, 0.05, REFUSED, 2.4 * own.show);
      }
    }
    for (const [key, own] of this.shown) if (!all.has(key)) {
      this.group.remove(own.mesh);
      this.shown.delete(key);
    }
    if (s.dream) arc(hands.left.tip(1).clone(), a.set(s.dream.x, s.dream.y + 0.6, s.dream.z), DREAMT, 0.007, 0.7, 0.1);

    // --- Choir: a mouth over every head, and threads to the hand that leads ---
    if (s.choir.length > 0 || s.swell) {
      const breath = s.swell && s.swell.t >= TAP ? s.swell.t / BREATH : 0;
      const palm = hands.right.palm(new Vector3());
      const beat = Math.sin(seconds * 3.4) * 0.5 + 0.5;
      s.choir.forEach((id, i) => {
        const h = crowd.headOf(w.people[id - 1]).clone();
        const open = 0.1 + 0.05 * beat + breath * 0.2;
        for (const k of [0, 1]) {
          const rise = (seconds * 0.55 + k * 0.5 + i * 0.17) % 1;
          circle(h.x, h.y + 0.24 + rise * 0.34, h.z, open * (0.6 + rise), SONG, 0.013 + breath * 0.012, (1.5 + breath) * Math.sin(rise * Math.PI));
        }
        arc(h, palm, SONG, 0.006 + breath * 0.012, 0.5 + breath, -0.25);
        const person = w.people[id - 1];
        sparks.stream((out) => void crowd.skinOf(person, out), sparks.rate(22 + breath * 420, dt) / sparks.much, SONG, mannerOf(SONG), 'right', [0.6, 1.2], 0);
        if (breath > 0) circle(w.people[id - 1].x, w.people[id - 1].y + 0.06, w.people[id - 1].z, reachOf(s.choir.length + 1, breath), SONG, 0.03, 0.4 + breath);
      });
      if (breath > 0) {
        circle(w.player.x, w.player.y + 0.06, w.player.z, reachOf(s.choir.length + 1, breath), SONG, 0.03, 0.4 + breath);
        const up = b.set(0, 1, 0).applyQuaternion(camera.quaternion).multiplyScalar(0.06).add(palm).clone();
        for (let i = 0; i < 14; i++) {
          const t = i * 2.4 + seconds * 5;
          a.set(Math.cos(t), Math.sin(i * 1.7), Math.sin(t));
          shards.add(up.clone().addScaledVector(a, 0.02 + breath * 0.05), a.normalize().clone(), 0.012 + breath * 0.035, 0.003, SONG, 2);
        }
      }
    }
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const p = this.pulses[i];
      p.age += dt;
      const k = p.age / 0.45;
      if (k >= 1) {
        this.pulses.splice(i, 1);
        continue;
      }
      const r = p.far * (1 - (1 - k) ** 3);
      for (const [y, much] of [[-0.7, 0.7], [0, 1], [0.35, 0.6]]) circle(p.at.x, p.at.y + y * (1 + k), p.at.z, r, SONG, 0.05 * (1 - k), 2.2 * p.much * much * (1 - k));
    }

    // --- What a lesson points at ---
    if (mark) {
      const [x, y, z] = [mark.x, mark.y + 0.62 + Math.abs(Math.sin(seconds * 3)) * 0.16, mark.z];
      const [rx, rz] = [Math.cos(camera.rotation.y), -Math.sin(camera.rotation.y)];
      const size = Math.max(0.16, camera.position.distanceTo(mark) * 0.022);
      lines.add((t, out) => {
        const k = t * 2 - 1;
        out.set(x + rx * k * size, y + Math.abs(k) * size * 0.9, z + rz * k * size);
      }, WHITE, () => size * 0.16, () => 2, 3);
    }
  }
}
const WHITE = new Color(0xffffff);
