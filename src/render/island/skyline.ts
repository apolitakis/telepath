import { DataTexture, LinearFilter, RedFormat } from 'three';
import { shores } from '../../content/island/shores.ts';

/** How high the city stands, on a coarse chart of both sides of the rivers, which the water looks into to mirror it. */
const CELL = 50, X0 = -12000, Z0 = -19000, WIDE = 440, LONG = 600;
/** One step of the chart in meters of height. */
const STEP = 1.6;

export class Skyline {
  private readonly cells = new Uint8Array(WIDE * LONG);
  readonly chart = new DataTexture(this.cells, WIDE, LONG, RedFormat);

  constructor() {
    this.chart.minFilter = this.chart.magFilter = LinearFilter;
    for (const b of shores().boxes) this.add(b.x, b.z, b.base + b.high);
    this.chart.needsUpdate = true;
  }

  /** Something that stands this high at a place. Say `done` after the last of them. */
  add(x: number, z: number, high: number): void {
    const i = Math.floor((x - X0) / CELL), k = Math.floor((z - Z0) / CELL);
    if (i < 0 || k < 0 || i >= WIDE || k >= LONG) return;
    this.cells[k * WIDE + i] = Math.max(this.cells[k * WIDE + i], Math.min(255, high / STEP));
  }

  done(): void {
    this.chart.needsUpdate = true;
  }
}

/** The tidal river: "c" is what it looks like from its own depth, given the way back from the eye and the ripples' normal. Needs uniform sampler2D skyline. */
export const RIVER = /* glsl */ `
  uniform sampler2D skyline;
  /** What stands in the way of a line from the water at p: 0 nothing, else how far it is. */
  float seenInWater(vec2 p, vec3 way, float jitter) {
    float flat_ = max(length(way.xz), 1e-3), slope = way.y / flat_;
    vec2 out_ = way.xz / flat_;
    float d = 35.0 * (0.8 + 0.5 * jitter);
    for (int i = 0; i < 11; i++) {
      float high = textureLod(skyline, (p + out_ * d - vec2(${X0.toFixed(1)}, ${Z0.toFixed(1)})) / vec2(${(WIDE * CELL).toFixed(1)}, ${(LONG * CELL).toFixed(1)}), 0.0).r * ${(255 * STEP).toFixed(1)};
      if (high > 1.0 && d * slope - 3.2 < high) return d;
      d *= 1.48;
    }
    return 0.0;
  }`;
