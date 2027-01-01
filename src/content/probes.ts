/** Grids of points in the air that know how much light arrives from where: one over the block, one over the roof across the canal. */
export const PROBES = { x0: -30, y0: 0, z0: -30, cell: 1.25, nx: 48, ny: 10, nz: 43 } as const;
export const HIGH = { x0: -26, y0: 13.6, z0: 62, nz: 22 } as const;
/** South of this line the second one counts. */
export const BETWEEN = 45;
/** Both lie in one box of numbers, with one empty layer between them. */
export const LAYERS = PROBES.nz + 1 + HIGH.nz;

/** Where the middle of a probe is, by its number along each axis. */
export function probeAt(ix: number, iy: number, iz: number): [number, number, number] | null {
  if (iz === PROBES.nz) return null;
  const [from, k] = iz < PROBES.nz ? [PROBES, iz] : [HIGH, iz - PROBES.nz - 1];
  return [from.x0 + (ix + 0.5) * PROBES.cell, from.y0 + (iy + 0.5) * PROBES.cell, from.z0 + (k + 0.5) * PROBES.cell];
}

const v3 = (...v: number[]): string => `vec3(${v.map((c) => c.toFixed(3)).join(', ')})`;
/** For shaders: where a place is in that box, and how far outside its own grid, 0 to 1 within. */
export const AIR_PARS = /* glsl */ `
  vec3 airIn(vec3 p) {
    bool high = p.z > ${BETWEEN}.0;
    return (p - (high ? ${v3(HIGH.x0, HIGH.y0, HIGH.z0)} : ${v3(PROBES.x0, PROBES.y0, PROBES.z0)})) / (${PROBES.cell} * vec3(${PROBES.nx}.0, ${PROBES.ny}.0, high ? ${HIGH.nz}.0 : ${PROBES.nz}.0));
  }
  vec3 airAt(vec3 p) {
    bool high = p.z > ${BETWEEN}.0;
    vec3 q = airIn(p);
    float many = high ? ${HIGH.nz}.0 : ${PROBES.nz}.0;
    q.z = (clamp(q.z * many, 0.5, many - 0.5) + (high ? ${PROBES.nz + 1}.0 : 0.0)) / ${LAYERS}.0;
    return q;
  }`;
