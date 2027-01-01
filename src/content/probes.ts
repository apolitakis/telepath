import type { Grid } from './area.ts';

/** Grids of points in the air that know how much light arrives from where: one over the block, one over the roof across the canal. */
export const PROBES = { x0: -30, y0: 0, z0: -30, cell: 1.25, nx: 48, ny: 10, nz: 43 } as const;
export const HIGH = { x0: -26, y0: 13.6, z0: 62, nz: 22 } as const;
/** South of this line the second one counts. */
export const BETWEEN = 45;
/** Both lie in one box of numbers, with one empty layer between them. */
export const layersOf = (grids: readonly Grid[]): number => grids.reduce((sum, g) => sum + g.nz, grids.length - 1);

/** Where the middle of a probe is, by its number along each axis. */
export function probeAt(grids: readonly Grid[], ix: number, iy: number, iz: number): [number, number, number] | null {
  const [a, b] = grids;
  if (iz === a.nz) return null;
  const [g, k] = iz < a.nz ? [a, iz] : [b, iz - a.nz - 1];
  return [g.x0 + (ix + 0.5) * g.cell, g.y0 + (iy + 0.5) * g.cell, g.z0 + (k + 0.5) * g.cell];
}

/** For shaders: where a place is in that box, and how far outside its own grid, 0 to 1 within. What they read is in render/light.ts. */
export const AIR_PARS = /* glsl */ `
  uniform vec3 airFrom[2], airMany[2];
  uniform float airCell, airBetween, airHigh, airLayers;
  int airOf(vec3 p) { return p.z > airBetween || p.y > airHigh ? 1 : 0; }
  vec3 airIn(vec3 p) {
    int i = airOf(p);
    return (p - airFrom[i]) / (airCell * airMany[i]);
  }
  vec3 airFor(vec3 p, int i) {
    vec3 q = (p - airFrom[i]) / (airCell * airMany[i]);
    q.z = (clamp(q.z * airMany[i].z, 0.5, airMany[i].z - 0.5) + (i == 1 ? airMany[0].z + 1.0 : 0.0)) / airLayers;
    return q;
  }
  vec3 airAt(vec3 p) { return airFor(p, airOf(p)); }`;
