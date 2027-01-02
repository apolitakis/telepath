import { Color, Vector3 } from 'three';
import { SWAY, WINDS, type Agent } from '../sim/agents.ts';
import { TAKING } from '../sim/alarm.ts';
import type { Person } from '../sim/people.ts';
import type { World } from '../sim/world.ts';
import type { Casts } from './casts.ts';
import { ACTS, STAND, type Crowd, type Stance } from './people.ts';
import { grays } from './relit.ts';
import type { Manner, Sparks } from './sparks.ts';

/** They have the same sparks as you, held so still that nothing is left of the color. */
const PALE = new Color(0xdfe5ec), ASH = new Color(0x8a9098), SOOT = new Color(0x3a3e44), WHITE = new Color(0xf4f8ff);
const pick = (): Color => { const k = Math.random(); return k < 0.5 ? PALE : k < 0.85 ? ASH : SOOT; };
const SHED: Manner = { life: [0.25, 0.7], size: 0.0075, speed: 1, drag: 4, fall: 0.2, stray: 0.05, flicker: 0.05, hot: 0, glow: 2.2 };
const DRAWN: Manner = { life: [0.16, 0.3], size: 0.006, speed: 1, drag: 0.3, fall: 0, stray: 0.02, flicker: 0, hot: 0, glow: 3 };
const ASHES: Manner = { life: [0.9, 2.4], size: 0.007, speed: 1, drag: 2.2, fall: 0.35, stray: 0.22, flicker: 0.15, hot: 0, glow: 1.6 };
const DUST: Manner = { life: [0.3, 0.9], size: 0.008, speed: 1, drag: 4, fall: 0.6, stray: 0.1, flicker: 0, hot: 0, glow: 0.35 };
/** What one of them gives back in one moment, after all those years. */
const LOOSE: Manner = { life: [0.9, 2.8], size: 0.0085, speed: 1, drag: 2, fall: -0.5, stray: 0.3, flicker: 0.2, hot: 0, glow: 1.1, neon: true };
const NEON = [0xff2d6f, 0xff8a1f, 0xffe02e, 0x2dff8a, 0x21d4ff, 0x8a4dff].map((c) => new Color(c));

// --- How they hold themselves: as little as possible, until it's over in one move ---
const S = (o: Partial<Stance>): Stance => ({ ...STAND, haste: 12, stowed: true, gunDown: 1.45, gunSide: 0, ...o });
const POSES = {
  /** Nobody stands like this by accident. */
  stands: S({ handR: [0.25, 0.85, -0.05], handL: [-0.25, 0.85, -0.05], lean: -0.03, nod: 0.03, hunch: -0.2, loose: 0.5, haste: 7 }),
  runs: S({ handR: [0.25, 1.12, -0.18], handL: [-0.25, 1.12, -0.18], lean: 0.02, nod: -0.05, loose: 2, haste: 9 }),
  /** Down on the heels, with the arms behind. */
  grab: S({ handR: [0.3, 0.86, 0.3], handL: [-0.3, 0.86, 0.3], lean: 0.5, nod: -0.5, sink: 0.16 }),
  grabs: S({ handR: [0.18, 1.86, -0.5], handL: [-0.2, 1.72, -0.52], lean: 0.15, nod: -0.35, feet: [[0.02, 0.1, 0.5], [0, 0.34, 0.24]], haste: 20 }),
  flies: S({ handR: [0.36, 1.06, 0.22], handL: [-0.36, 1.06, 0.22], lean: 0.34, nod: -0.25, feet: [[0.02, 0.5, -0.1], [0, 0.18, 0.42]], haste: 11 }),
  lands: S({ handR: [0.16, 0.6, -0.42], handL: [-0.36, 1.02, 0.16], lean: 0.55, nod: -0.3, sink: 0.38, haste: 22 }),
  /** The fist goes back behind the ear, and the other hand measures. */
  blow: S({ handR: [0.3, 1.5, 0.16], handL: [-0.05, 1.42, -0.5], lean: 0.06, nod: -0.05, hunch: 0.2, sink: 0.11, back: 1 }),
  blows: S({ handR: [0.02, 1.48, -0.68], handL: [-0.26, 1.16, 0.12], lean: 0.42, nod: -0.34, sink: 0.08, feet: [[0, 0.1, 0.5], [0, 0.12, -0.28]], haste: 34 }),
  /** Too far forward, and for a moment nobody is home. */
  open: S({ handR: [0.2, 0.96, -0.42], handL: [-0.34, 1.0, 0.1], lean: 0.5, nod: 0.12, sink: 0.12, haste: 9 }),
  /** And then the tie is straightened. */
  tidies: S({ handR: [0.03, 1.36, -0.2], handL: [-0.25, 0.85, -0.05], lean: -0.02, nod: 0.1, haste: 8 }),
  taken: S({ handR: [0.23, 0.8, 0.02], handL: [-0.23, 0.8, 0.02], lean: -0.2, nod: -0.5, hunch: -0.3, haste: 16, feet: [[0, 0.1, 0], [0, 0.1, 0]] }),
} as const;

const [a, b] = [new Vector3(), new Vector3()];
const chance = (lo: number, hi: number): number => lo + Math.random() * (hi - lo);

/** What agents look like: how they move, the gray around them, and the sparks that nobody was meant to notice. */
export class Agents {
  private readonly sparks: Sparks;
  private readonly shock: (at: Vector3, far: number, much: number, life: number, way?: Vector3 | null) => void;
  /** How gray it is around each of them, and who has a pose from here. */
  private readonly gray = new Map<number, number>();
  private readonly posed = new Set<number>();
  private readonly landed = new Map<number, number>();

  constructor(sparks: Sparks, shock: Agents['shock']) {
    this.sparks = sparks;
    this.shock = shock;
  }

  reset(): void {
    this.gray.clear();
    this.posed.clear();
    this.landed.clear();
    grays.length = 0;
  }

  /** Off the whole body at once, which leaves the shape of it hanging in the air. */
  private shed(crowd: Crowd, p: Person, many: number, x: number, y: number, z: number, loose: number, how = SHED, color = pick): void {
    for (let i = 0; i < many * this.sparks.much; i++) {
      crowd.skinOf(p, a);
      this.sparks.add(a, b.set(x + chance(-loose, loose), y + chance(-loose, loose), z + chance(-loose, loose)), chance(...how.life), color(), how, p.y, undefined, 0, 0.6 + Math.random() ** 2);
    }
  }

  happen(w: World, crowd: Crowd, casts: Casts): void {
    for (const e of w.happened) {
      const p = w.people[e.who - 1];
      if (!p || !['taken', 'arrives', 'untaken', 'sway', 'vault', 'lands', 'lunges', 'grabs', 'collide', 'freed'].includes(e.what)) continue;
      const at = new Vector3(e.x, e.y, e.z), ground = at.clone().setY(p.y + 0.05);
      const [rx, rz] = [Math.cos(p.yaw), -Math.sin(p.yaw)];
      if (e.what === 'arrives') {
        this.gray.set(p.id, 1);
        if (e.how < 1) continue;
        // Whoever stood there is still there for a moment, as ash.
        for (let i = 0; i < 1700 * this.sparks.much; i++) {
          const t = Math.random() * 6.283, r = 0.24 * Math.sqrt(Math.random());
          a.set(at.x + Math.cos(t) * r, p.y + chance(0, 1.75), at.z + Math.sin(t) * r);
          this.sparks.add(a, b.set(Math.cos(t) * chance(0.4, 3), chance(-0.3, 1.2), Math.sin(t) * chance(0.4, 3)), chance(...ASHES.life), pick(), ASHES, p.y);
        }
        this.shock(at, 3.4, 0.8, 0.35);
        casts.light(at, WHITE, 2.2, 9, 0.35);
      } else if (e.what === 'untaken') this.shed(crowd, p, 300, 0, -0.5, 0, 1.2, ASHES);
      else if (e.what === 'sway') {
        const side = p.agent?.side ?? 1;
        this.shed(crowd, p, 900, -rx * side * 3.4, 0, -rz * side * 3.4, 0.2);
      } else if (e.what === 'vault' || e.what === 'lands') {
        if (e.what === 'lands') this.landed.set(p.id, w.tick);
        const much = e.what === 'lands' ? 0.5 + e.how : 0.6 + e.how * 0.6;
        this.sparks.ring(ground, Math.round(420 * much), ASH, DUST, p.y, 7 * much, 0.18);
        this.sparks.ring(ground, Math.round(160 * much), PALE, SHED, p.y, 9 * much, 0.1);
        if (much > 0.9) this.shock(ground, 2.6, 0.5, 0.3);
      } else if (e.what === 'lunges') {
        if (e.of !== 'shots') this.shed(crowd, p, 360, 0, 0, 0, 0.4);
        if (e.of !== 'shots') this.shock(at, 2.2, 0.5, 0.2);
      } else if (e.what === 'grabs' || e.what === 'collide') {
        this.shock(at, 3.2, 1, 0.3);
        for (let i = 0; i < 400 * this.sparks.much; i++) this.sparks.add(at, b.set(chance(-1, 1), chance(-1, 1), chance(-1, 1)).normalize().multiplyScalar(chance(1, 8)), chance(...SHED.life), pick(), SHED, p.y);
        casts.shake = Math.max(casts.shake, 0.7);
      } else if (e.what === 'freed') {
        // All of it comes back, and not only to them.
        this.gray.delete(p.id);
        // One color is theirs, and the rest only comes along.
        const own = NEON[p.id % NEON.length];
        this.shed(crowd, p, 2600, 0, 1.3, 0, 2.6, LOOSE, () => (Math.random() < 0.82 ? own : NEON[Math.floor(Math.random() * NEON.length)]));
        this.shock(at, 6, 1, 0.5);
        casts.light(at, own, 3, 12, 0.9);
      }
    }
  }

  private stance(w: World, p: Person, g: Agent): Stance | null {
    if (g.sways > 0) {
      const k = Math.sin((Math.min(1, (SWAY - g.sways + 3) / SWAY)) * Math.PI), { side } = g;
      // Out from under it, feet where they were.
      return { ...POSES.stands, tilt: side * 1.5 * k, lean: -0.75 * k, nod: -0.1 * k, sink: 0.16 * k, handR: [0.3 + 0.2 * k, 0.9 + 0.3 * k, 0.05], handL: [-0.3 - 0.2 * k, 0.9 + 0.3 * k, 0.05], haste: 30 };
    }
    if (p.daze > 0) return null;
    if (g.does === 'leaps') return POSES.flies;
    if (g.does === 'winds' && g.move === 'grab') return POSES.grab;
    if (g.does === 'winds' && g.move === 'blow') return POSES.blow;
    if (g.does === 'acts' && g.move !== 'shots') return g.move === 'grab' ? (g.done ? POSES.flies : POSES.grabs) : POSES.blows;
    if (g.move === 'shots' && (g.does === 'winds' || g.does === 'acts' || (g.does === 'rests' && g.at < 8))) {
      // One arm, straight out, and the other hand does nothing at all.
      const up = g.does === 'winds' ? Math.min(1, g.at / (WINDS.shots * 0.35)) : 1, y = Math.sin(p.pitch), z = Math.cos(p.pitch);
      return { ...POSES.stands, handR: [0.13, 0.85 + (0.62 + 0.6 * y) * up, -0.05 - 0.55 * z * up], gunDown: -p.pitch + 1.45 * (1 - up), lean: 0.04, hunch: 0.2, stowed: g.does === 'winds' && g.at < 4, haste: 26 };
    }
    if (w.tick - (this.landed.get(p.id) ?? -99) < 12) return POSES.lands;
    if (g.does === 'rests') return g.at < g.lasts * 0.55 ? POSES.open : POSES.tidies;
    if (g.does === 'free') return null;
    return Math.hypot(p.vx, p.vz) > 3 ? POSES.runs : POSES.stands;
  }

  update(w: World, crowd: Crowd, casts: Casts, eye: Vector3, dt: number): void {
    grays.length = 0;
    for (const id of this.posed) ACTS.delete(id);
    this.posed.clear();
    const pose = (p: Person, s: Stance | null): void => {
      if (!s) return;
      ACTS.set(p.id, s);
      this.posed.add(p.id);
    };
    const { taking } = w.alarm.agents;
    if (taking) {
      const p = w.people[taking.who - 1], k = Math.min(1, (w.tick - taking.since) / TAKING);
      pose(p, POSES.taken);
      grays.push({ at: new Vector3(p.x, p.y + 1, p.z), wide: 2 + 4 * k, tall: 2 + 3 * k, much: k });
      // It comes up out of the ground around them.
      for (let n = this.sparks.rate(700 * k + 60, dt); n > 0; n--) {
        const t = Math.random() * 6.283, r = chance(0.3, 0.65);
        this.sparks.add(a.set(p.x + Math.cos(t) * r, p.y + 0.02, p.z + Math.sin(t) * r), b.set(-Math.sin(t) * 1.6, chance(1.4, 4.2), Math.cos(t) * 1.6), chance(0.3, 0.7), pick(), DRAWN, p.y);
      }
    }
    for (const p of w.people) {
      const g = p.agent;
      if (!g || p.gone) continue;
      if (!p.down && !p.limp) pose(p, this.stance(w, p, g));
      const wants = p.down || g.does === 'free' ? 0 : 1, was = this.gray.get(p.id) ?? 0;
      const much = was + (wants - was) * (1 - Math.exp(-dt * (wants ? 1.6 : 2.4)));
      this.gray.set(p.id, much);
      if (much > 0.02 && eye.distanceTo(a.set(p.x, p.y + 1, p.z)) < 120) grays.push({ at: new Vector3(p.x, p.y + 1.2, p.z), wide: 8, tall: 7, much });
      if (g.does === 'free') continue;
      const palms = crowd.bodies.get(p.id)?.palms;
      // The warning: whatever there is of it runs into the hand.
      if (g.does === 'winds' && palms && !p.down) {
        const k = g.at / g.lasts, hands = g.move === 'grab' ? palms : [palms[0]];
        for (const hand of hands) for (let n = this.sparks.rate(900, dt); n > 0; n--) {
          b.set(chance(-1, 1), chance(-1, 1), chance(-1, 1)).normalize();
          const far = chance(0.25, 0.6), life = chance(...DRAWN.life);
          this.sparks.add(a.copy(hand).addScaledVector(b, far), b.multiplyScalar(-far / life), life, WHITE, DRAWN, p.y - 1);
        }
        casts.other = { at: palms[0].clone(), color: WHITE, power: 0.25 + 0.7 * k, reach: 4 };
      }
      if ((g.does === 'leaps' || g.does === 'acts') && !p.down) this.shed(crowd, p, 700 * dt, p.vx * 0.1, p.vy * 0.1, p.vz * 0.1, 0.2);
    }
    grays.sort((m, n) => m.at.distanceToSquared(eye) - n.at.distanceToSquared(eye));
  }
}
