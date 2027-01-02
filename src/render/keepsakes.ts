import { BoxGeometry, Color, Euler, Group, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, ShaderMaterial, Vector3, type PerspectiveCamera } from 'three';
import { KIND_COLOR } from '../content/growing.ts';
import { DRAW, hidden, isRare, kindOf, restsAt, type KeepsakeKind } from '../sim/keepsakes.ts';
import type { World } from '../sim/world.ts';
import type { Casts } from './casts.ts';
import { paneOf } from './pane.ts';
import { relight, stays } from './relit.ts';
import type { Manner, Sparks } from './sparks.ts';
import { thing } from './things.ts';
import type { Trials } from './trials.ts';

/**
 * Keepsakes, as you see them: an object that floats, turns and keeps its own colors, with a swirl of sparks around it and a
 * thread of light over it. Where one was found, the street has its colors back for good.
 */

const FILE: Readonly<Record<KeepsakeKind, string>> = { focus: 'musicbox', force: 'glove', reach: 'kite', tempo: 'watch', extra: 'lantern' };
/** What the large map has to fetch for them. */
export const TOKENS: readonly string[] = Object.values(FILE).filter((f) => f !== 'lantern');
/** From its middle to where the file has its origin, and how large it is drawn. */
const LIFTED: Partial<Record<KeepsakeKind, number>> = { extra: 0.36 };
/** As many of one kind as are drawn at once, and how far off they are still objects. Farther away only their light is left. */
const MANY = 24;
const SEEN = 130;
const SHINES = 260;
const WHOLE = 12;
/** A found place: how wide, how high, and how many of the nearest. */
const WIDE = 15;
const HIGH = 11;
const KEPT = 30;

const LOOSE: Manner = { life: [0.7, 2.2], size: 0.011, speed: 1, drag: 1.8, fall: -0.35, stray: 0.4, flicker: 0.2, hot: 0, glow: 1.05, neon: true };
const SHOT: Manner = { life: [0.4, 1.8], size: 0.010, speed: 1, drag: 3, fall: 0.6, stray: 0.2, flicker: 0.12, hot: 0, glow: 1, neon: true };
const SPLINTER: Manner = { life: [0.4, 1.3], size: 0.007, speed: 1, drag: 0.6, fall: 9.8, stray: 0.01, flicker: 0.9, hot: 0.3, glow: 1.6 };
const ICE = new Color(0xcfeaff);
/** Half of the case of a rare glove, and its twelve edges: the middle of each, and which way it runs. */
const [CASE, TALL, EDGE] = [0.39, 0.43, 0.011];
const EDGES = [-1, 1].flatMap((i) => [-1, 1].flatMap((j) => [[i * CASE, 0, j * CASE, 1], [0, i * TALL, j * CASE, 0], [i * CASE, j * TALL, 0, 2]] as const));
const chance = (lo: number, hi: number): number => lo + Math.random() * (hi - lo);
const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
const [m, q, e, size] = [new Matrix4(), new Quaternion(), new Euler(), new Vector3()];

interface Tone { main: Color; near: Color; far: Color }
const TONES = Object.fromEntries(Object.entries(KIND_COLOR).map(([k, hex]) => [k, { main: new Color(hex), near: new Color(hex).offsetHSL(0.08, 0, 0.05), far: new Color(hex).offsetHSL(-0.1, 0.05, 0) }])) as Record<KeepsakeKind, Tone>;

/** One that is drawn in this frame. */
interface Shown { id: string; kind: KeepsakeKind; rare: boolean; x: number; y: number; z: number; away: number; big: number; drawn: number; flees: boolean }

/** The same stuff, which the dark doesn't swallow: it has some light of its own, and its edges shine in the color of its kind. */
function awake(from: ShaderMaterial, tone: Tone): ShaderMaterial {
  const { side, alphaToCoverage, defines, uniformsGroups, uniforms, vertexShader, fragmentShader } = from;
  return new ShaderMaterial({
    side, alphaToCoverage, defines: { ...defines }, uniformsGroups, uniforms: { ...uniforms, struck: { value: tone.main.clone() } }, vertexShader,
    fragmentShader: fragmentShader.replace(/c \+= struck \* \(.*\);/, `{
      // A lamp over your shoulder that only it knows, so that it has a shape in the dark.
      vec3 own = normalize(look + vec3(0.35, 0.75, 0.2));
      float soft = 0.25 + 0.75 * max(0.0, dot(n, own)), shine = 0.12 + 1.4 * pow(max(0.0, dot(reflect(-look, n), own)), 6.0);
      c += color * mix(0.11 * soft, 0.13 * shine, metal) / (1.0 + dot(c, vec3(3.0))) + struck * 0.13 * pow(1.0 - max(0.0, dot(n, look)), 3.0);
    }`),
  });
}

export class Tokens {
  readonly group = new Group();
  private readonly meshes = new Map<KeepsakeKind, InstancedMesh[][]>();
  private readonly glass: InstancedMesh;
  private readonly edges = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial({ color: new Color(0.5, 0.66, 0.74).multiplyScalar(0.42) }), MANY * 12);
  private readonly sparks: Sparks;
  private readonly trials: Trials;
  private shown: Shown[] = [];
  /** Where each kite was lately, for its tail. */
  private readonly tails = new Map<string, Vector3[]>();
  private eye = new Vector3();

  constructor(sparks: Sparks, trials: Trials) {
    this.sparks = sparks;
    this.trials = trials;
    trials.more = (seconds) => this.shine(seconds);
    this.glass = new InstancedMesh(new BoxGeometry(CASE * 2, TALL * 2, CASE * 2), paneOf(), MANY);
    this.glass.frustumCulled = false;
    this.glass.renderOrder = 21;
    this.glass.count = 0;
    this.glass.visible = this.edges.visible = this.edges.frustumCulled = false;
    this.group.add(this.glass, this.edges);
  }

  /** Once their files are there. */
  arm(): void {
    for (const kind of Object.keys(FILE) as KeepsakeKind[]) {
      if (this.meshes.has(kind) || thing(FILE[kind]).length === 0) continue;
      this.meshes.set(kind, [FILE[kind], `${FILE[kind]}-far`].map((file) => thing(file).map(({ shape, material }) => {
        const mesh = new InstancedMesh(shape, awake(material, TONES[kind]), MANY);
        mesh.frustumCulled = false;
        mesh.count = 0;
        this.group.add(mesh);
        return mesh;
      })));
    }
  }

  reset(): void {
    this.tails.clear();
  }

  private pick(t: Tone): Color {
    const r = Math.random();
    return r < 0.6 ? t.main : r < 0.84 ? t.near : t.far;
  }

  private burst(at: Vector3, many: number, fast: number, t: Tone, floor: number): void {
    for (let i = 0; i < many * this.sparks.much; i++) {
      b.set(chance(-1, 1), chance(-0.7, 1.2), chance(-1, 1)).normalize().multiplyScalar(fast * chance(0.1, 1) ** 1.3);
      const late = i % 3 === 0;
      this.sparks.add(at, b, chance(...(late ? LOOSE : SHOT).life), this.pick(t), late ? LOOSE : SHOT, floor, undefined, 0, 0.5 + Math.random() ** 2);
    }
  }

  happen(w: World, casts: Casts): void {
    const p = w.player;
    for (const o of w.happened) {
      const at = a.set(o.x, o.y, o.z).clone();
      if (o.what === 'shard') {
        for (let i = 0; i < 420 * this.sparks.much; i++) this.sparks.add(a.copy(at).add(c.set(chance(-0.4, 0.4), chance(-0.4, 0.4), chance(-0.4, 0.4))), b.copy(c).multiplyScalar(chance(2, 15)).setY(b.y + chance(0, 3)), chance(...SPLINTER.life), ICE, SPLINTER, p.y, undefined, 0, chance(0.5, 1.8));
        this.burst(at, 700, 9, TONES.force, p.y);
        casts.light(at, TONES.force.main, 1.6, 9, 0.35);
        relight(at, 7);
      } else if (o.what === 'kite' || o.what === 'hop') {
        this.burst(at, 260, 5, TONES[o.what === 'kite' ? 'reach' : 'tempo'], -99);
      } else if (o.what === 'drawn') {
        this.burst(at, 240, 4, TONES[(o.of ?? 'focus') as KeepsakeKind], -99);
      } else if (o.what === 'plow') {
        this.burst(at, 700, 12, TONES.extra, p.y);
        casts.light(at, TONES.extra.main, 1.2, 8, 0.3);
        relight(at, 8);
      } else if (o.what === 'refund') {
        // It comes from where it was lost, and into you.
        for (let i = Math.min(260, 40 + o.how * 900) * this.sparks.much; i > 0; i--) {
          c.set(chance(-0.5, 0.5), chance(-0.5, 0.5), chance(-0.5, 0.5)).add(at);
          this.sparks.add(c, b.set(p.x, p.y + 1.2, p.z).sub(c).multiplyScalar(chance(1.8, 3.4)).add(size.set(p.vx, p.vy, p.vz)), chance(0.25, 0.5), this.pick(TONES.focus), SHOT, -99);
        }
      } else if (o.what === 'unready') {
        // A hand that is raised for nothing.
        b.set(-Math.sin(p.yaw), 0, -Math.cos(p.yaw));
        for (let i = 60 * this.sparks.much; i > 0; i--) this.sparks.add(a.copy(at).addScaledVector(b, 0.7).add(c.set(chance(-0.3, 0.3), chance(-0.35, 0.1), chance(-0.3, 0.3))), size.set(chance(-0.6, 0.6), chance(-0.4, 0.5), chance(-0.6, 0.6)), chance(0.3, 0.8), this.pick(TONES.tempo), LOOSE, p.y);
      } else if (o.what === 'keepsake' && w.meeting.last) {
        const t = TONES[kindOf(w.meeting.last.id)], grand = o.how >= 2;
        const from = new Vector3(p.x, p.y + 1, p.z);
        // Out of your hands and around you, in a ring.
        this.burst(from, grand ? 2600 : o.how === 1 ? 1100 : 420, grand ? 15 : 8, t, p.y);
        this.sparks.ring(from, grand ? 1600 : 320, t.near, LOOSE, p.y, grand ? 13 : 6, 0.25);
        if (grand) for (let i = 0; i < 500 * this.sparks.much; i++) {
          // And a pillar of it that goes up.
          const turn = Math.random() * 6.283, r = chance(0.4, 1.6);
          this.sparks.add(a.set(p.x + Math.cos(turn) * r, p.y + 0.1, p.z + Math.sin(turn) * r), b.set(0, chance(6, 26), 0), chance(0.8, 2.6), this.pick(t), LOOSE, p.y, undefined, chance(0, 0.5), 1);
        }
        casts.light(from, t.main, grand ? 2.6 : 1.1, grand ? 18 : 9, grand ? 1.1 : 0.45);
        relight(from, grand ? 34 : WIDE);
      }
    }
  }

  update(w: World, camera: PerspectiveCamera, dt: number, _part: number, seconds: number): void {
    this.eye.copy(camera.position);
    const { eye } = this;
    this.shown = [];
    stays.length = 0;
    const kept: { at: Vector3; away: number }[] = [];
    const { found } = w.growth;
    for (const k of hidden(w)) {
      const was = found.has(k.id);
      if (!k.on && (Math.abs(k.x - eye.x) > SHINES || Math.abs(k.z - eye.z) > SHINES)) continue;
      const n = was ? undefined : w.meeting.near.find((o) => o.keepsake === k);
      const at = n ?? restsAt(w, k);
      const away = Math.hypot(at.x - eye.x, at.y - eye.y, at.z - eye.z);
      if (away > SHINES) continue;
      if (was) {
        if (away < 150 && !k.on) kept.push({ at: new Vector3(at.x, at.y, at.z), away });
        continue;
      }
      const drawn = n?.phase === 'drawn' ? Math.min(1, n.t / DRAW) : 0;
      const kind = kindOf(k.id), rare = isRare(k.id);
      this.shown.push({ id: k.id, kind, rare, x: at.x, y: at.y, z: at.z, away, big: (rare ? 1.35 : 1) * (1 - 0.85 * drawn ** 3), drawn, flees: n?.phase === 'away' });
      if (drawn > 0) for (let i = this.sparks.rate(500, dt); i > 0; i--) this.sparks.add(a.set(at.x, at.y, at.z), b.set(chance(-1, 1), chance(-1, 1), chance(-1, 1)), chance(...LOOSE.life), this.pick(TONES[kind]), LOOSE, -99);
    }
    this.shown.sort((i, j) => i.away - j.away);
    // The color around those that are still there is a small promise of it.
    for (const s of this.shown.slice(0, 8)) stays.push({ at: new Vector3(s.x, s.y, s.z), tall: 4.5, wide: 4.5, much: 0.75 * Math.max(0, 1 - s.away / 70) });
    for (const { at, away } of kept.toSorted((i, j) => i.away - j.away).slice(0, KEPT)) stays.push({ at, tall: HIGH, wide: WIDE, much: Math.min(1, (150 - away) / 40) });
    this.place(seconds, dt);
  }

  private place(seconds: number, dt: number): void {
    const many = new Map<InstancedMesh[], number>();
    let boxes = 0;
    for (const s of this.shown) {
      const own = (s.x * 7.3 + s.z * 3.1) % 6.283;
      const bob = Math.sin(seconds * 1.7 + own) * 0.06;
      if (s.kind === 'reach') this.fly(s, seconds, dt);
      if (s.away > SEEN) continue;
      const levels = this.meshes.get(s.kind), level = levels?.[s.away < WHOLE ? 0 : 1];
      if (!level) continue;
      const i = many.get(level) ?? 0;
      if (i >= MANY) continue;
      many.set(level, i + 1);
      const fast = s.drawn > 0 ? 14 : 0.7;
      if (s.kind === 'focus') e.set(0.18 + Math.sin(seconds * 0.9 + own) * 0.06, seconds * fast * 0.8 + own, 0);
      else if (s.kind === 'force') e.set(0.12, seconds * fast * 1.2 + own, 0.35 + Math.sin(seconds * 1.1 + own) * 0.12, 'YXZ');
      else if (s.kind === 'reach') {
        // It leans into the wind, or along its way.
        const tail = this.tails.get(s.id), go = tail && s.flees ? c.subVectors(tail[0], tail[Math.min(6, tail.length - 1)]) : null;
        const yaw = go && go.lengthSq() > 0.01 ? Math.atan2(-go.x, -go.z) : Math.sin(seconds * 0.35 + own) * 0.9 + own;
        e.set(-0.45 + Math.sin(seconds * 1.3 + own) * 0.12, yaw, Math.sin(seconds * 1.9 + own) * 0.16, 'YXZ');
      } else if (s.kind === 'tempo') e.set(Math.sin(seconds * 2.1 + own) * 0.05, seconds * fast * 0.9 + own, Math.sin(seconds * 2.6 + own) * 0.28, 'YXZ');
      else e.set(0, seconds * 0.5 + own, Math.sin(seconds * 1.2 + own) * 0.07, 'YXZ');
      q.setFromEuler(e);
      size.setScalar(s.big);
      m.compose(a.set(s.x, s.y + bob + (LIFTED[s.kind] ?? 0) * s.big, s.z), q, size);
      for (const mesh of level) mesh.setMatrixAt(i, m);
      if (s.kind === 'force' && s.rare && s.drawn === 0 && boxes < MANY) {
        m.compose(a.set(s.x, s.y + bob, s.z), q.setFromEuler(e.set(0, own + seconds * 0.15, 0)), size.setScalar(1));
        this.glass.setMatrixAt(boxes, m);
        EDGES.forEach(([x, y, z, along], k) => {
          c.set(EDGE, EDGE, EDGE).setComponent(along, 2 * (along === 1 ? TALL : CASE) + EDGE);
          this.edges.setMatrixAt(boxes * 12 + k, m.compose(a.set(x, y, z).applyQuaternion(q).add(b.set(s.x, s.y + bob, s.z)), q, c));
        });
        boxes++;
      }
    }
    for (const levels of this.meshes.values()) for (const level of levels) for (const mesh of level) {
      mesh.count = many.get(level) ?? 0;
      mesh.visible = mesh.count > 0;
      mesh.instanceMatrix.needsUpdate = mesh.visible;
    }
    this.glass.count = boxes;
    this.edges.count = boxes * 12;
    for (const mesh of [this.glass, this.edges]) mesh.visible = mesh.instanceMatrix.needsUpdate = boxes > 0;
  }

  /** Remembers where a kite was. At rest, the wind takes its tail. */
  private fly(s: Shown, seconds: number, dt: number): void {
    let tail = this.tails.get(s.id);
    if (!tail) this.tails.set(s.id, (tail = Array.from({ length: 26 }, () => new Vector3(s.x, s.y, s.z))));
    const own = (s.x * 7.3 + s.z * 3.1) % 6.283;
    tail[0].set(s.x, s.y - 0.4 * s.big, s.z);
    for (let i = 1; i < tail.length; i++) {
      // Each knot follows the one before it on a short string, and hangs in the wind.
      const t = tail[i], k = tail[i - 1];
      t.y -= dt * 1.1;
      t.x += Math.sin(seconds * 1.4 + own + i * 0.35) * dt * 0.7;
      t.z += Math.cos(seconds * 1.1 + own + i * 0.3) * dt * 0.7;
      const l = t.distanceTo(k), long = 0.085 * s.big;
      if (l > long) t.lerpVectors(k, c.copy(t), long / l);
    }
    if (this.tails.size > 40) for (const id of this.tails.keys()) if (!this.shown.some((o) => o.id === id)) this.tails.delete(id);
  }

  /** The light around them, drawn with what the time trials are made of. */
  private shine(seconds: number): void {
    const { columns, rings, embers } = this.trials;
    const much = Math.min(1.6, 0.4 + 0.6 * this.sparks.much);
    for (const s of this.shown) {
      const { main, near, far } = TONES[s.kind];
      const large = s.rare || s.kind === 'extra';
      const k = (1 - s.drawn) * Math.min(1, (SHINES - s.away) / 60);
      const off = Math.min(1, Math.max(0, s.away - 1.2) / 5);
      // Plain ones have a short thread, which one sees from the next corner. The others can be seen over the roofs.
      const tall = large ? 46 : 7;
      if (s.away < (large ? SHINES : 150)) columns.add(s.x, s.y - 0.95, s.z, 0.035, 0, 1, 0, Math.max(31, tall), main, (large ? 0.7 : 0.34) * k * off);
      if (s.away < 60) rings.add(s.x, s.y - 0.94, s.z, 0.42 * (1 + 0.06 * Math.sin(seconds * 2)), 0, 1, 0, 0.012, main, 0.7 * k);
      const many = Math.round((s.away < 25 ? (large ? 90 : 46) : s.away < 80 ? 20 : 7) * much);
      for (let i = 0; i < many; i++) {
        // A swirl that runs around it and rises.
        const own = (i * 0.6180339) % 1, t = (seconds * (0.10 + 0.10 * ((i * 0.377) % 1)) + own) % 1;
        const turn = own * 31 + seconds * (1.1 + 0.8 * ((i * 0.71) % 1)), wide = (0.34 + 0.38 * ((i * 0.237) % 1)) * (large ? 1.5 : 1) * (1 - 0.45 * t);
        const [cx, sz] = [Math.cos(turn), Math.sin(turn)];
        embers.add(s.x + cx * wide, s.y - 0.9 + t * (large ? 3.2 : 2.1), s.z + sz * wide, 0.010 + 0.014 * ((i * 0.59) % 1), own, -sz * 2.2, 2.2, cx * 2.2, i % 5 < 3 ? main : i % 5 === 3 ? near : far, k * Math.min(1, t * 6) * (1 - t) * 1.5);
      }
      const tail = s.kind === 'reach' && s.away < 90 ? this.tails.get(s.id) : undefined;
      if (tail) for (let i = 1; i < tail.length; i++) {
        const [p, o] = [tail[i], tail[i - 1]];
        embers.add((p.x + o.x) / 2, (p.y + o.y) / 2, (p.z + o.z) / 2, 0.011 * (1 - (i / tail.length) * 0.6), 0.3, (o.x - p.x) * 90, (o.y - p.y) * 90, (o.z - p.z) * 90, i % 6 < 3 ? TONES.force.main : TONES.tempo.main, (1 - s.drawn) * 1.1);
      }
    }
  }
}
