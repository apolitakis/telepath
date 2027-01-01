import { Matrix4, Vector3, Vector4, type Bone } from 'three';
import type { Zone } from '../sim/guns.ts';

/** What bullets leave on somebody. Part of the experiment with guns: see src/sim/guns.ts. */
export type Mark = 'dent' | 'broken' | 'wound';
const MOST = 12;
/** How wide each is. A broken plate comes off in pieces as far as this from where it gave way. */
const WIDE: Record<Mark, number> = { dent: 0.048, broken: 0.15, wound: 0.055 };

/** Marks live where the body lies at rest, so they move with the cloth and the steel they are in. */
export class Wounds {
  /** Place, and how wide: below 0 it is a wound, over 0.1 a broken plate. */
  readonly at = { value: Array.from({ length: MOST }, () => new Vector4()) };
  /** Which way the bullet flew. */
  readonly way = { value: Array.from({ length: MOST }, () => new Vector3(0, 0, 1)) };
  readonly many = { value: 0 };
  private heads: boolean[] = [];

  /** `bones` and where they `lay` at rest turn a place in the world into one on the body. */
  add(place: Vector3, way: Vector3, zone: Zone, mark: Mark, bones: readonly Bone[], lay: ReadonlyMap<string, Vector3>): void {
    // The middles of the parts a bullet can go through, and how far from them it still finds something.
    const parts: [string, string, number][] = zone === 'head' ? [['head', 'head', 0.07]] : zone === 'legs'
      ? [['thigh_l', 'calf_l', 0.045], ['thigh_r', 'calf_r', 0.045], ['calf_l', 'foot_l', 0.035], ['calf_r', 'foot_r', 0.035]] : [['spine_03', 'neck_01', 0.15], ['spine_01', 'spine_03', 0.13], ['pelvis', 'spine_01', 0.13]];
    let best: { p: Vector3; w: Vector3; c: Vector3; wide: number; far: number } | null = null;
    for (const [name, next, wide] of parts) {
      const bone = bones.find((b) => b.name === name);
      const [a, b] = [lay.get(name), lay.get(next)];
      if (!bone || !a || !b) continue;
      const back = new Matrix4().copy(bone.matrixWorld).invert();
      const p = place.clone().applyMatrix4(back).add(a);
      const w = way.clone().transformDirection(back);
      const c = a.clone().lerp(b, 0.5);
      if (name === 'head') c.y += 0.1;
      const far = p.distanceTo(c);
      if (!best || far < best.far) best = { p, w, c, wide, far };
    }
    if (!best) return;
    const { p, w, c, wide } = best;
    // To where the line is closest to the middle, and back onto the body if it would go past.
    p.addScaledVector(w, c.clone().sub(p).dot(w));
    const side = new Vector3(0, 1, 0).cross(w).normalize();
    const off = p.clone().sub(c).dot(side);
    p.addScaledVector(side, Math.max(-wide, Math.min(wide, off)) - off);
    // A full body loses its oldest mark.
    if (this.many.value === MOST) this.drop(0);
    const i = this.many.value++;
    this.at.value[i].set(p.x, p.y, p.z, mark === 'wound' ? -WIDE.wound : WIDE[mark]);
    this.way.value[i].copy(w);
    this.heads[i] = zone === 'head' && mark !== 'wound';
  }

  /** The helmet took its dents along. */
  unhelm(): void {
    for (let i = this.many.value - 1; i >= 0; i--) if (this.heads[i]) this.drop(i);
  }

  private drop(i: number): void {
    for (const list of [this.at.value, this.way.value, this.heads] as unknown[][]) list.push(list.splice(i, 1)[0]);
    this.many.value--;
  }
}

export const WOUNDS_VERTEX = /* glsl */ `
  #ifdef MARKED
    uniform mat4 toRest;
    varying vec3 vRest, vRestN;
  #endif`;

/** Changes the paint, and gives how deep the surface is there, for the light. */
export const WOUNDS = /* glsl */ `
  #ifdef MARKED
    uniform vec4 marks[${MOST}];
    uniform vec3 markWays[${MOST}];
    uniform int markMany;
    varying vec3 vRest, vRestN;
    float marked(inout vec3 color, inout float rough, inout float metal) {
      float deep = 0.0;
      for (int i = 0; i < markMany; i++) {
        vec3 w = markWays[i], d = vRest - marks[i].xyz;
        float size = abs(marks[i].w), along = dot(d, w);
        vec3 a = d - w * along;
        float r = length(a) / size;
        if (r > 1.0 || abs(along) > 0.3 || dot(normalize(vRestN), w) > 0.15) continue;
        vec3 s = normalize(cross(w, vec3(0.0, 1.0, 0.03))), t = cross(s, w);
        vec2 q = vec2(dot(a, s), dot(a, t)) / size;
        float seed = fract(dot(marks[i].xyz, vec3(91.7, 47.3, 73.1))) * 40.0;
        float turn = atan(q.y, q.x);
        float ragged = r * (0.72 + 0.6 * soft(vec2(turn * 2.4 + seed, seed)));
        if (marks[i].w < 0.0) {
          // Cloth with a hole in it, and what soaks through, most of it downward.
          vec2 down = vec2(q.x, q.y > 0.0 ? q.y * 1.5 : q.y * 0.75);
          float wet = smoothstep(0.85, 0.35, length(down) + 0.45 * (cloudy(q * 2.6 + seed) - 0.5));
          float hole = 1.0 - smoothstep(0.08, 0.14, ragged);
          color = mix(color, color * vec3(0.35, 0.06, 0.05) + vec3(0.016, 0.0006, 0.0006), wet * 0.9) * (1.0 - hole * 0.9);
          rough = mix(rough, 0.24, wet);
          deep += hole * 0.004;
        } else if (size > 0.1) {
          // The plate went to pieces. Some still hang there, and between them lies the yellow fiber it was sewn onto: that is where to aim.
          vec2 id;
          float gap = cracks(q * 3.2 + seed, id);
          float gone = step(r * 1.15 + (hash1(id + seed) - 0.5) * 0.55, 0.62);
          float edge = (1.0 - smoothstep(0.02, 0.10, gap)) * step(r + (hash1(id) - 0.5) * 0.5, 0.95);
          float weave = 0.6 + 0.4 * sin(vRest.x * 1900.0) * sin(vRest.y * 1900.0);
          color = mix(mix(color, vec3(0.30, 0.29, 0.27), edge * (1.0 - gone) * 0.8), vec3(0.58, 0.40, 0.13) * weave * (0.55 + 0.6 * smoothstep(0.0, 0.25, gap)), gone);
          metal = mix(metal, 0.0, gone);
          rough = mix(mix(rough, 0.5, edge), 0.92, gone);
          deep += gone * 0.007 + edge * (1.0 - gone) * 0.0015;
        } else {
          // Lead on steel: a small deep place, bare metal round it, and scratches to all sides.
          float pit = 1.0 - smoothstep(0.16, 0.30, ragged);
          float bare = smoothstep(0.20, 0.30, ragged) * (1.0 - smoothstep(0.42, 0.62, ragged));
          float rays = smoothstep(0.62, 0.9, soft(vec2(turn * 7.0 + seed, r * 1.5))) * (1.0 - r) * step(0.3, r);
          float soot = (1.0 - smoothstep(0.3, 1.0, r)) * 0.5;
          color = mix(color * (1.0 - soot), vec3(0.52, 0.50, 0.47), max(bare, rays * 0.7));
          color = mix(color, vec3(0.05, 0.048, 0.045), pit);
          metal = max(metal, max(max(bare, pit), rays * 0.7));
          rough = mix(rough, 0.34, max(bare, rays));
          deep += pit * 0.0045 - bare * 0.0012;
        }
      }
      return deep;
    }
    /** Leans a surface by how its depth changes from one pixel to the next. */
    vec3 dented(vec3 n, float deep) {
      vec3 x = dFdx(vPlace), y = dFdy(vPlace), r1 = cross(y, n), r2 = cross(n, x);
      float det = dot(x, r1);
      return normalize(abs(det) * n + sign(det) * (dFdx(deep) * r1 + dFdy(deep) * r2));
    }
  #endif`;
