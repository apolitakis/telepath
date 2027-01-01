import { Quaternion, Vector3, type Bone } from 'three';

/** The tails of a long coat: chains of bones that hang from the hips, drag behind in the wind and lie over the legs. */

/** Around the hips, from the front of the left half to the front of the right one. The coat is open between the first and the last. */
export const CHAINS = ['fl', 'l', 'bl', 'br', 'r', 'fr'] as const;
const LINKS = 4;
/** Which chains one piece of cloth joins. Left and right only meet above the slit. */
const SEAMS = [[0, 1], [1, 2], [3, 4], [4, 5]] as const;

const GRAVITY = 9.8;
/** How hard still air holds the cloth back, for each meter a second. It falls no faster than about 4. */
const DRAG = 2.4;
/** What the cloth itself swallows, so that it swings and doesn't ring. */
const DAMP = 5;
/** How firmly each link keeps its cut, as a pull for each meter it is off. The seat of the coat is stiff, its hem is loose. */
const STIFF = [850, 300, 120, 60];
/** How thick a leg is under the cloth, at the hip, the knee and the ankle. */
const LEG = [0.1, 0.075, 0.07];
/** How far each link bends at most, so that the coat never folds over your back or turns inside out. */
const BEND = [0.8, 0.6, 0.55, 0.6];
/** The wind and a change of speed never pull harder than this, in meters a second squared. */
const GALE = 34;
const JERK = 14;

export interface Hips {
  /** The turn of the hips in the world, and where each place of the figure is, from any fixed point. */
  turn: Quaternion;
  at: Vector3;
}

interface Chain { first: Vector3; ways: Vector3[]; longs: number[]; out: Vector3; points: Vector3[]; olds: Vector3[]; speeds: Vector3[]; turns: Quaternion[] }

export class Tails {
  private readonly chains: Chain[];
  private readonly apart: number[][];
  private readonly way = new Vector3();
  private readonly pull = new Vector3();
  private seconds = 0;
  private fresh = true;

  /** `lay` is where each bone rests, in the figure's own space: -z ahead. Null for a body without a coat. */
  static of(lay: (bone: string) => Vector3 | null): Tails | null {
    const hips = lay('pelvis');
    const places = CHAINS.map((c) => Array.from({ length: LINKS }, (_, i) => lay(`tail_${c}_0${i + 1}`)));
    return hips && places.flat().every(Boolean) ? new Tails(places.map((c) => c.map((p) => p!.clone().sub(hips)))) : null;
  }

  private constructor(rest: Vector3[][]) {
    this.chains = rest.map((p) => {
      const ways = p.slice(1).map((to, i) => to.clone().sub(p[i]));
      // Nothing marks the hem, so the last link is as long as the one before.
      ways.push(ways[LINKS - 2].clone());
      const longs = ways.map((w) => w.length());
      ways.forEach((w) => w.normalize());
      return { first: p[0], ways, longs, out: p[0].clone().setY(0).normalize(), points: ways.map(() => new Vector3()), olds: ways.map(() => new Vector3()), speeds: ways.map(() => new Vector3()), turns: ways.map(() => new Quaternion()) };
    });
    const ends = rest.map((p, c) => [...p.slice(1), p[LINKS - 1].clone().addScaledVector(this.chains[c].ways[LINKS - 1], this.chains[c].longs[LINKS - 1])]);
    this.apart = SEAMS.map(([a, b]) => ends[a].map((p, i) => p.distanceTo(ends[b][i])));
  }

  /** Hangs still, the next time it's seen. */
  rest(): void {
    this.fresh = true;
  }

  /** `way` is how fast the body goes. `legs` are hip, knee and ankle of each leg and `floor` the ground, all from the same fixed point as the hips. */
  update({ turn, at }: Hips, way: Vector3, legs: readonly (readonly [Vector3, Vector3, Vector3])[], floor: number, dt: number): void {
    const { chains, pull } = this;
    if (this.fresh) {
      this.way.copy(way);
      for (const c of chains) {
        let from = a.copy(c.first).applyQuaternion(turn).add(at);
        c.points.forEach((p, i) => (from = p.copy(c.ways[i]).applyQuaternion(turn).multiplyScalar(c.longs[i]).add(from)));
        for (const s of c.speeds) s.set(0, 0, 0);
      }
      this.fresh = false;
    }
    if (dt > 0) {
      pull.copy(way).sub(this.way).divideScalar(dt).clampLength(0, JERK);
      this.way.copy(way);
      const steps = Math.min(20, Math.ceil(dt * 120));
      const h = Math.min(dt, steps / 60) / steps;
      for (let s = 0; s < steps; s++) this.step(turn, at, legs, floor, h);
    }
    // From places to turns: each link turns from its cut to where its end went.
    for (const c of chains) {
      let from = a.copy(c.first).applyQuaternion(turn).add(at);
      q1.copy(turn);
      c.points.forEach((p, i) => {
        b.copy(p).sub(from).applyQuaternion(q2.copy(q1).invert()).normalize();
        q1.multiply(c.turns[i].setFromUnitVectors(c.ways[i], b));
        from = p;
      });
    }
  }

  private step(turn: Quaternion, at: Vector3, legs: readonly (readonly [Vector3, Vector3, Vector3])[], floor: number, h: number): void {
    const { way, pull, chains } = this;
    this.seconds += h;
    const t = this.seconds;
    const speed = way.length();
    const gale = Math.min(speed * DRAG, GALE) / Math.max(speed, 1e-3);
    chains.forEach((c, n) => {
      const out = b.copy(c.out).applyQuaternion(turn);
      let from = a.copy(c.first).applyQuaternion(turn).add(at);
      q1.copy(turn);
      c.points.forEach((p, i) => {
        const v = c.speeds[i];
        c.olds[i].copy(p);
        // Seen from the body, the air comes at it and every change of speed pulls the other way.
        v.addScaledVector(way, -gale * h).addScaledVector(pull, -h);
        v.y -= GRAVITY * h;
        // Waves run down the cloth, quicker in a stronger wind, and each part has its own.
        const wave = Math.sin(t * (2.2 + speed * 0.55) - i * 1.3 + n * 2.4) + 0.5 * Math.sin(t * (3.7 + speed * 0.9) - i * 2.1 + n * 4.1);
        v.addScaledVector(out, wave * (0.5 + Math.min(speed, 30) * 0.85) * (i + 1) / LINKS * h);
        // The cut of the coat pulls it back to how it hangs.
        d.copy(c.ways[i]).applyQuaternion(q1);
        v.addScaledVector(e.copy(d).multiplyScalar(c.longs[i]).add(from).sub(p), STIFF[i] * h);
        v.multiplyScalar(Math.exp(-(DRAG + DAMP) * h));
        p.addScaledVector(v, h);
        this.hold(c, i, from);
        from = p;
      });
    });
    for (let round = 0; round < 2; round++) {
      SEAMS.forEach(([x, y], s) => chains[x].points.forEach((p, i) => {
        const q = chains[y].points[i];
        const now = d.copy(q).sub(p).length();
        const want = Math.max(this.apart[s][i] * 0.6, Math.min(this.apart[s][i] * 1.2, now));
        if (now > 1e-4) {
          d.multiplyScalar((now - want) / now / 2);
          p.add(d);
          q.sub(d);
        }
      }));
      for (const c of chains) {
        const out = b.copy(c.out).applyQuaternion(turn);
        let from = a.copy(c.first).applyQuaternion(turn).add(at);
        q1.copy(turn);
        c.points.forEach((p, i) => {
          for (const [hip, knee, ankle] of legs) {
            clear(p, hip, knee, LEG[0], LEG[1], out);
            clear(p, knee, ankle, LEG[1], LEG[2], out);
          }
          if (p.y < floor) p.y = floor;
          this.hold(c, i, from);
          from = p;
        });
      }
    }
    for (const c of chains) c.points.forEach((p, i) => c.speeds[i].copy(p).sub(c.olds[i]).divideScalar(h));
  }

  /** A link never stretches, and bends only so far from the one before, whose turn q1 holds. Turns q1 on to this one. */
  private hold(c: Chain, i: number, from: Vector3): void {
    const p = c.points[i];
    d.copy(c.ways[i]).applyQuaternion(q1);
    e.copy(p).sub(from).normalize();
    q2.setFromUnitVectors(d, e);
    const far = 2 * Math.acos(Math.min(1, Math.abs(q2.w)));
    if (far > BEND[i]) q2.slerp(q3.identity(), 1 - BEND[i] / far);
    p.copy(from).addScaledVector(d.applyQuaternion(q2), c.longs[i]);
    q1.premultiply(q2);
  }

  /** Puts the turns on the bones. The file looks the other way than the figure. */
  bend(bones: ReadonlyMap<string, Bone>): void {
    CHAINS.forEach((name, n) => this.chains[n].turns.forEach((q, i) => bones.get(`tail_${name}_0${i + 1}`)?.quaternion.set(-q.x, q.y, -q.z, q.w)));
  }

  /** Where the links end, for whoever wants to check them. */
  get ends(): readonly (readonly Vector3[])[] {
    return this.chains.map((c) => c.points);
  }
}

/** Moves a place out of a leg, sooner to the coat's own side of it than through it. */
function clear(p: Vector3, from: Vector3, to: Vector3, thick: number, thin: number, out: Vector3): void {
  f.copy(to).sub(from);
  const along = Math.max(0, Math.min(1, g.copy(p).sub(from).dot(f) / f.lengthSq()));
  const room = thick + (thin - thick) * along;
  g.copy(p).sub(f.multiplyScalar(along).add(from));
  const far = g.length();
  if (far >= room) return;
  g.addScaledVector(out, 0.6 * (room - far)).normalize();
  p.copy(f).addScaledVector(g, room);
}

const [a, b, d, e, f, g] = Array.from({ length: 6 }, () => new Vector3());
const [q1, q2, q3] = [new Quaternion(), new Quaternion(), new Quaternion()];
