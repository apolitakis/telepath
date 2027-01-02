import { type BufferGeometry, Color, Frustum, Group, Matrix4, Mesh, type PerspectiveCamera, ShaderMaterial, Sphere, Vector3 } from 'three';
import { FEELING, PLAIN_THOUGHT } from '../content/feelings.ts';
import { PLAYER, sideOf, STRONG, type Feeling } from '../sim/mind.ts';
import { CONE } from '../sim/drone.ts';
import type { Person } from '../sim/people.ts';
import type { World } from '../sim/world.ts';
import { sculptParts } from './clay.ts';
import { armOf, YOU } from './figures.ts';
import { COVERS, Ribbons, Shards } from './light-lines.ts';
import type { Crowd } from './people.ts';

const plain = new Color(PLAIN_THOUGHT);
const colors = Object.fromEntries(Object.entries(FEELING).map(([k, f]) => [k, new Color(f.color)])) as Record<Feeling, Color>;
export const feelingColor = (f: Feeling): Color => colors[f];

let you: BufferGeometry | null = null;

/** You, where somebody believes you are. The surer they are, the more solid it stands. */
export class Ghost {
  readonly mesh: Mesh<BufferGeometry, ShaderMaterial>;
  show = 0;

  constructor(shape?: BufferGeometry) {
    if (!shape) you ??= sculptParts(YOU, 0.022, armOf);
    this.mesh = new Mesh(shape ?? you!, new ShaderMaterial({
      ...COVERS,
      uniforms: { color: { value: new Color(PLAIN_THOUGHT) }, much: { value: 0 }, sure: { value: 1 }, time: { value: 0 } },
      vertexShader: /* glsl */ `
        uniform float time, sure;
        varying vec3 vPlace, vNormal, vOwn;
        void main() {
          vec3 q = position;
          // A vague idea can't hold still.
          float loose = (1.0 - sure) * 0.05;
          q.x += sin(q.y * 9.0 + time * 2.3) * loose;
          q.z += cos(q.y * 7.0 - time * 1.9) * loose;
          vec4 p = modelMatrix * vec4(q, 1.0);
          vPlace = p.xyz;
          vOwn = position;
          vNormal = mat3(modelMatrix) * normal;
          gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (p.xyz - cameraPosition), 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 color;
        uniform float much, sure, time;
        varying vec3 vPlace, vNormal, vOwn;
        float hash(vec3 p) { p = fract(p * vec3(0.1031, 0.103, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
        float grain(vec3 p) {
          vec3 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          vec2 e = vec2(0.0, 1.0);
          return mix(mix(mix(hash(i), hash(i + e.yxx), f.x), mix(hash(i + e.xyx), hash(i + e.yyx), f.x), f.y),
                     mix(mix(hash(i + e.xxy), hash(i + e.yxy), f.x), mix(hash(i + e.xyy), hash(i + e.yyy), f.x), f.y), f.z);
        }
        void main() {
          float rim = pow(max(1.0 - abs(dot(normalize(vNormal), normalize(cameraPosition - vPlace))), 0.0), 1.7);
          float smoke = grain(vOwn * vec3(11.0, 5.0, 11.0) - vec3(0.0, time * 0.7, 0.0)) * 0.65 + grain(vOwn * 27.0 - vec3(0.0, time * 1.6, 0.0)) * 0.35;
          float solid = smoothstep(0.72 - sure * 0.75, 0.95 - sure * 0.65, smoke + rim * 0.25);
          // It stands on its own dusk, fades at the feet, and has threads running up through it.
          float feet = smoothstep(0.02, 0.45, vOwn.y);
          float strand = pow(0.5 + 0.5 * sin(vOwn.y * 60.0 + smoke * 14.0 - time * 5.0), 6.0);
          float near = smoothstep(0.7, 2.2, distance(cameraPosition, vPlace));
          float a = much * solid * feet * near;
          // Night inside, light at the edges: it has to stand out from a white wall as well as from a dark room.
          float body = much * near * feet * (0.35 + 0.65 * solid);
          vec3 light = color * (rim * rim * 3.4 + strand * 0.55) * a;
          gl_FragColor = vec4(light + vec3(0.045, 0.018, 0.16) * body, body * 0.88);
        }`,
    }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 38;
  }
}

/** What one Spike takes. */
const PIECE = 17;
const [a, b, c, d] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];

/** What minds see, believe and feel, drawn as light in the world so that nobody needs a menu to read them. */
export class Thoughts {
  readonly group = new Group();
  private readonly lines = new Ribbons();
  private readonly shards = new Shards();
  /** The same again through walls, for when you Listen. */
  private readonly linesThrough = new Ribbons(true);
  private readonly shardsThrough = new Shards(true);
  private readonly ghosts = new Map<number, Ghost>();
  private readonly seen = new Map<number, number>();
  /** How whole each mind was, and seconds since that changed. */
  private readonly whole = new Map<number, { health: number; since: number }>();

  constructor() {
    this.group.add(this.lines.mesh, this.shards.mesh, this.linesThrough.mesh, this.shardsThrough.mesh);
  }

  private readonly view = new Frustum();
  private readonly reach = new Matrix4();
  private readonly near = new Sphere(undefined, 1.5);

  reset(): void {
    for (const g of this.ghosts.values()) this.group.remove(g.mesh);
    this.ghosts.clear();
    this.seen.clear();
    this.whole.clear();
  }

  /** `known` shows where somebody thinks you are. Off since Alex found it more distracting than helpful. */
  update(w: World, crowd: Crowd, camera: PerspectiveCamera, dt: number, seconds: number, listening: number, known: boolean): void {
    const all = [this.lines, this.linesThrough];
    this.view.setFromProjectionMatrix(this.reach.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const l of all) l.begin(camera);
    this.shards.begin();
    this.shardsThrough.begin();
    // Whoever forgot along with somebody reads nothing for a while.
    const blank = w.powers.blank > 0;
    for (const p of w.people) {
      const head = crowd.headOf(p);
      if (p.kind.flies) {
        this.eye(w, p, head, crowd, seconds, listening, blank);
        continue;
      }
      if (blank) {
        for (const g of this.ghosts.values()) g.mesh.visible = false;
        continue;
      }
      if (p.kind.choir && !p.down) this.shared(w, p, head, crowd, seconds, listening);
      this.attention(w, p, head, camera, dt, seconds, listening, known);
      if (p.down) continue;
      // Around a head out of sight there is nothing to see.
      this.near.center.copy(head);
      if (this.view.intersectsSphere(this.near)) this.aura(p, head, seconds, listening);
      this.halo(p, head, dt, seconds, listening);
    }
    // Somebody's memory can be read through walls, as every mind can.
    if (w.powers.basic) listening = w.powers.slow;
    if (w.prize && w.prize.by < 0 && listening > 0.4) {
      const { x, y, z } = w.prize;
      for (const k of [0, 1, 2]) this.linesThrough.add((t, out) => {
        const [turn, r] = [t * Math.PI * 2 + seconds * (k - 1), 0.34 + k * 0.1];
        out.set(x + Math.cos(turn) * r, y + 0.1 + Math.sin(turn + k * 2) * r * 0.8, z + Math.sin(turn) * r * (k === 1 ? 1 : 0.3));
      }, colors[k === 1 ? 'calm' : 'longing'], () => 0.02, () => 1.3 * listening, 1.2);
    }
    for (const l of all) l.end();
    this.shards.end();
    this.shardsThrough.end();
  }

  /** A line of light that reaches for you as somebody notices you, and a figure where they think you are. */
  private attention(w: World, p: Person, head: Vector3, camera: PerspectiveCamera, dt: number, seconds: number, listening: number, known: boolean): void {
    const { mind } = p;
    const cares = sideOf(mind, PLAYER) === 'foe' && !p.down && !p.ridden;
    const sees = cares ? mind.sees.get(PLAYER) ?? 0 : 0;
    const was = this.seen.get(p.id) ?? 0;
    const now = was + (sees - was) * (1 - Math.exp(-dt * 14));
    this.seen.set(p.id, now);
    const color = mind.feels.much >= STRONG ? colors[mind.feels.what] : plain;
    const from = a.copy(head);
    if (now > 0.03) {
      // It ends at your chest, low in the view, so that every line from every head runs together there.
      const to = w.powers.ride ? b.set(w.player.x, w.player.y + 1.2, w.player.z) : b.set(0, -0.36, -0.62).applyQuaternion(camera.quaternion).add(camera.position);
      const [fx, fy, fz, tx, ty, tz] = [from.x, from.y, from.z, to.x, to.y, to.z];
      const far = from.distanceTo(to);
      const loose = (1 - now) * 0.35 + 0.02;
      const point = (t: number, out: Vector3): void => {
        // Closer together near you, where a meter covers more of the view.
        const k = (1 - (1 - t) ** 2.2) * now;
        out.set(fx + (tx - fx) * k, fy + (ty - fy) * k, fz + (tz - fz) * k);
        const w2 = Math.sin(k * Math.PI) * loose;
        out.x += Math.sin(k * far * 1.1 - seconds * 4) * w2 * 0.5;
        out.y += Math.cos(k * far * 0.9 - seconds * 3.1) * w2 * 0.6 + w2 * 0.3;
      };
      const taut = now > 0.97 ? 1 : 0;
      this.lines.add(point, color, (t) => 0.013 + 0.005 * taut - (0.0105 + 0.004 * taut) * t * now, (t) => (0.4 + 0.5 * t) * (1 - Math.max(0, t * now - 0.94) / 0.06), 1.15, taut ? 0.9 : 0, -seconds * 6);
    }

    const belief = cares && known ? mind.where.get(PLAYER) : undefined;
    let ghost = this.ghosts.get(p.id);
    const apart = belief ? Math.hypot(belief.x - w.player.x, belief.z - w.player.z) : 0;
    const want = belief && sees < 1 && apart > 1.1 ? Math.min(1, 0.35 + belief.sure * 0.75) : 0;
    if (!ghost) {
      if (want === 0) return;
      ghost = new Ghost();
      this.ghosts.set(p.id, ghost);
      this.group.add(ghost.mesh);
    }
    ghost.show += (want - ghost.show) * (1 - Math.exp(-dt * (want > ghost.show ? 9 : 5)));
    ghost.mesh.visible = ghost.show > 0.02;
    if (!ghost.mesh.visible) return;
    const u = ghost.mesh.material.uniforms;
    u.much.value = ghost.show;
    u.time.value = seconds;
    ghost.mesh.material.depthTest = listening < 0.4;
    if (belief) {
      u.sure.value = belief.sure;
      ghost.mesh.position.set(belief.x, belief.y, belief.z);
      ghost.mesh.rotation.y = Math.atan2(p.x - belief.x, p.z - belief.z) + Math.PI;
      (u.color.value as Color).copy(color);
      const [bx, by, bz] = [belief.x, belief.y + 1.35, belief.z];
      const [fx, fy, fz] = [from.x, from.y, from.z];
      const lines = listening > 0.4 ? this.linesThrough : this.lines;
      lines.add((t, out) => out.set(fx + (bx - fx) * t, fy + (by - fy) * t, fz + (bz - fz) * t), color, () => 0.02, (t) => ghost.show * (0.7 + 0.4 * Math.sin(t * Math.PI)), 1.1, 0.7, -seconds * 2.2);
    }
  }

  /** The round piece of street a drone sees, and the thread to whoever flies it. */
  private eye(w: World, p: Person, head: Vector3, crowd: Crowd, seconds: number, listening: number, blank: boolean): void {
    const pilot = w.people[p.pilot - 1];
    if (p.down || !pilot || pilot.down) return;
    const { what, much } = pilot.mind.feels;
    const strong = much >= STRONG;
    const color = strong ? colors[what] : plain;
    if (!blank) {
      const [fx, fy, fz] = [head.x, head.y, head.z];
      const to = crowd.headOf(pilot);
      const [tx, ty, tz] = [to.x, to.y, to.z];
      const lines = listening > 0.4 ? this.linesThrough : this.lines;
      lines.add((t, out) => out.set(fx + (tx - fx) * t, fy + (ty - fy) * t - Math.sin(t * Math.PI) * 0.5, fz + (tz - fz) * t), color, () => 0.014 + 0.012 * listening, () => 0.75 + 0.5 * listening, 1.1, 0.6, seconds * 4);
    }
    if (strong && (what === 'calm' || what === 'fear' || what === 'grief')) return;
    const down = w.space.ray(p.x, p.y - 0.1, p.z, 0, -1, 0, 12);
    if (!down) return;
    const sees = p.mind.sees.get(PLAYER) ?? 0;
    const [gx, gy, gz] = [p.x, p.y - 0.1 - down.t + 0.05, p.z];
    const r = CONE * (0.97 + 0.03 * Math.sin(seconds * 3));
    // It closes in on you as it makes up its mind.
    for (const k of sees > 0.02 ? [1, 1 - sees * 0.85] : [1]) for (const half of [0, 1, 2]) this.lines.add((t, out) => out.set(gx + Math.cos((t + half) * Math.PI * 2 / 3) * r * k, gy, gz + Math.sin((t + half) * Math.PI * 2 / 3) * r * k), color, () => 0.03 + 0.02 * sees, () => 0.8 + 0.6 * sees, 1.2);
  }

  /** Those who share a mind are strung together. */
  private shared(w: World, p: Person, head: Vector3, crowd: Crowd, seconds: number, listening: number): void {
    const color = p.mind.feels.much >= STRONG ? colors[p.mind.feels.what] : plain;
    const lines = listening > 0.4 ? this.linesThrough : this.lines;
    for (const o of w.people) {
      if (o.id <= p.id || !o.kind.choir || o.down) continue;
      const q = crowd.headOf(o);
      const [fx, fy, fz, tx, ty, tz] = [head.x, head.y + 0.2, head.z, q.x, q.y + 0.2, q.z];
      for (const s of [-1, 0, 1]) lines.add((t, out) => out.set(fx + (tx - fx) * t, fy + (ty - fy) * t + Math.sin(t * Math.PI) * (0.35 + s * 0.09 * Math.sin(seconds * 1.7 + s)), fz + (tz - fz) * t), color, () => 0.012, () => 0.8, 1.1, 0.5, seconds * 3 * (s || 1));
    }
  }

  /** What still holds a mind together: a ring around the head, with a piece gone for every Spike it took. */
  private halo(p: Person, head: Vector3, dt: number, seconds: number, listening: number): void {
    let own = this.whole.get(p.id);
    if (!own) this.whole.set(p.id, own = { health: p.health, since: 99 });
    if (p.health < own.health) own.since = 0;
    own.health = p.health;
    own.since += dt;
    const show = Math.max(Math.min(1, Math.max(0, 3.2 - own.since) * 2), listening * 0.9);
    if (show < 0.02) return;
    const pieces = Math.ceil(p.kind.health / PIECE);
    const left = Math.ceil(p.health / PIECE);
    const kick = Math.max(0, 1 - own.since * 3.5);
    const r = 0.27 + kick * 0.12;
    const lines = listening > 0.4 ? this.linesThrough : this.lines;
    const color = p.mind.feels.much >= STRONG ? colors[p.mind.feels.what] : plain;
    const [hx, hy, hz] = [head.x, head.y + 0.13, head.z];
    // It tilts more, and trembles more, the less there is of it.
    const worn = 1 - left / pieces;
    for (let i = 0; i < left; i++) lines.add((t, out) => {
      const turn = ((i + 0.1 + t * 0.8) / pieces) * Math.PI * 2 + seconds * 0.35;
      const [x, z] = [Math.cos(turn) * r, Math.sin(turn) * r];
      out.set(hx + x, hy + x * worn * 0.35 + Math.sin(seconds * 23 + i * 2.7) * 0.012 * worn, hz + z);
    }, color, () => 0.014 + kick * 0.012, () => show * (1.2 + kick), 1.2);
  }

  /** What somebody feels, around the head. Strong feelings show by themselves, the rest when you Listen. */
  private aura(p: Person, head: Vector3, seconds: number, listening: number): void {
    const { what, much } = p.mind.feels;
    const strong = Math.max(0, Math.min(1, (much - STRONG + 0.12) / 0.2));
    const show = Math.max(strong * 0.85, listening * (0.35 + much * 0.65));
    if (show < 0.02) return;
    const shards = listening > 0.4 ? this.shardsThrough : this.shards;
    const lines = listening > 0.4 ? this.linesThrough : this.lines;
    const color = colors[what];
    const size = 0.75 + much * 0.5;
    const t = seconds + p.id * 1.7;
    if (what === 'fear') {
      // Needles that shiver, pointing every way like fur on end.
      for (let i = 0; i < 26; i++) {
        const y = 1 - (2 * (i + 0.5)) / 26;
        const r = Math.sqrt(1 - y * y);
        const jump = Math.floor(t * 11 + i * 0.37);
        const shake = Math.sin(jump * 12.9898 + i * 78.2) * 0.14;
        b.set(Math.cos(i * 2.4 + shake) * r, y + shake, Math.sin(i * 2.4 + shake) * r).normalize();
        const long = (0.045 + 0.05 * Math.abs(Math.sin(jump * 3.7 + i * 5.1))) * size;
        c.copy(head).addScaledVector(b, 0.2 * size + long);
        shards.add(c, b, long, 0.0045, color, show * 1.5);
      }
    } else if (what === 'anger') {
      // Splinters that burst out, again and again.
      for (let i = 0; i < 24; i++) {
        const beat = (t * 1.5 + (i % 3) / 3) % 1;
        const y = 0.75 - (1.35 * (i + 0.5)) / 24;
        const r = Math.sqrt(1 - y * y);
        const turn = i * 2.4 + Math.floor(t * 1.5 + (i % 3) / 3) * 1.1;
        b.set(Math.cos(turn) * r, y, Math.sin(turn) * r).normalize();
        c.copy(head).addScaledVector(b, 0.16 + 0.3 * Math.sqrt(beat) * size);
        shards.add(c, b, 0.055 * size * (1 - beat * 0.6), 0.014 * (1 - beat), color, show * 1.9 * (1 - beat));
      }
    } else if (what === 'calm') {
      // Rings that widen like water.
      for (let i = 0; i < 3; i++) {
        const k = (t * 0.22 + i / 3) % 1;
        const r = 0.15 + k * 0.34 * size;
        const [hx, hy, hz] = [head.x, head.y + 0.16 - k * 0.1, head.z];
        lines.add((s, out) => out.set(hx + Math.cos(s * Math.PI * 2) * r, hy + Math.sin(s * Math.PI * 6 + t) * 0.008, hz + Math.sin(s * Math.PI * 2) * r), color, () => 0.011 * (1 - k * 0.5), () => show * 1.5 * Math.sin(k * Math.PI), 0.8);
      }
    } else if (what === 'grief') {
      // Drops that fall and never land.
      for (let i = 0; i < 22; i++) {
        const k = (t * 0.42 + i * 0.618) % 1;
        const r = 0.13 + 0.15 * ((i * 0.377) % 1) * size;
        c.set(head.x + Math.cos(i * 2.4) * r, head.y + 0.2 - k * k * 0.95, head.z + Math.sin(i * 2.4) * r);
        shards.add(c, d.set(0, 1, 0), 0.03 + k * 0.075, 0.0075 * (1 - k * 0.5), color, show * 1.9 * Math.sin(k * Math.PI));
      }
    } else {
      // Threads that lean toward what is missed.
      const want = p.mind.wants;
      if ('x' in want) d.set(want.x - p.x, 0.15, want.z - p.z).normalize();
      else d.set(0, 0.1, 1);
      for (let i = 0; i < 6; i++) {
        const turn = i * 1.047 + t * 0.15;
        const [hx, hy, hz] = [head.x + Math.cos(turn) * 0.13, head.y + 0.05 + Math.sin(turn * 2) * 0.09, head.z + Math.sin(turn) * 0.13];
        const long = (0.5 + 0.25 * Math.sin(t * 0.9 + i * 2)) * size;
        const [dx, dy, dz] = [d.x * long, d.y * long, d.z * long];
        lines.add((s, out) => out.set(hx + dx * s - dz * Math.sin(s * 5 - t * 2 + i) * 0.09 * s, hy + dy * s + Math.sin(s * 4 - t * 1.6 + i * 2) * 0.07 * s, hz + dz * s + dx * Math.sin(s * 5 - t * 2 + i) * 0.09 * s), color, (s) => 0.011 * (1 - s * 0.7), (s) => show * 1.5 * (1 - s), 0.8);
      }
    }
  }
}
