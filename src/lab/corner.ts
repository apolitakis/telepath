/**
 * One street corner of the night city, in meters, for trying out ways to make things. Every way builds the same corner
 * and is looked at from the same places. North is -z, up is +y. The numbers say how large things are, not how detailed.
 */
export type Block = [x0: number, y0: number, z0: number, x1: number, y1: number, z1: number];

export const CORNER = {
  /** The road, wet, a hand lower than the sidewalks. */
  road: [-4.5, -0.15, -90, 4.5, 0, 14] as Block,
  walks: [[-9, -0.15, -90, -4.5, 0.15, 14], [4.5, -0.15, -90, 9, 0.15, 14]] as Block[],
  /** Old housing in concrete: balconies, coolers, pipes, laundry. 14 floors. */
  housing: [-23, 0, -30, -9, 46, 10] as Block,
  /** A noodle bar in its ground floor, open to the street, with a counter, stools and a cook's kitchen in warm light. */
  bar: [-14.5, 0.15, -11, -9, 3.6, -3] as Block,
  /** A company's tower in steel and glass, with a lobby you can see into. It goes on far above. */
  tower: [9, 0, -34, 41, 210, 6] as Block,
  lobby: [9, 0.15, -13, 21, 7, -3] as Block,
  /** A rail line on pillars across the street. */
  rail: [-60, 8.6, -46, 60, 10.4, -39] as Block,
  /** Towers down the street and behind: where they stand, how wide, how high. */
  far: [
    [-34, -78, 24, 150], [30, -84, 30, 240], [-28, -120, 28, 310], [36, -132, 26, 180], [-46, -170, 40, 220], [22, -190, 34, 360],
    [-14, -250, 40, 280], [58, -230, 44, 260], [-80, -110, 36, 190], [80, -120, 40, 300], [-70, -30, 30, 130], [70, -40, 30, 170],
  ] as [x: number, z: number, wide: number, high: number][],
  /** Signs: middle, size in meters, which way they face in degrees (0 is south, 90 east), color. They light the street. */
  signs: [
    { at: [-8.2, 4.6, -7], size: [6.4, 1.3], yaw: 90, color: 0xff3d6e, says: 'the noodle bar' },
    { at: [-7.4, 9.5, -14], size: [1.4, 7], yaw: 0, color: 0x23e0ff, says: 'a pharmacy, upright' },
    { at: [-7.6, 17, -20], size: [1.6, 9], yaw: 0, color: 0xffa21f, says: 'a love hotel, upright' },
    { at: [8.7, 13, -8], size: [12, 7], yaw: -90, color: 0x7a5cff, says: 'a moving face, as large as a house' },
    { at: [0, 7.6, -38.6], size: [9, 1], yaw: 0, color: 0x3dff9a, says: 'the rail line' },
    { at: [8.6, 3.2, -22], size: [2.4, 0.8], yaw: -90, color: 0xffe14a, says: 'a parking hall' },
  ] as { at: [number, number, number]; size: [number, number]; yaw: number; color: number; says: string }[],
  /** Two people. Yaw as for the signs. */
  people: [
    { who: 'guard', at: [2.2, 0, -3.4], yaw: -12 },
    { who: 'passer-by with an umbrella', at: [-6.2, 0.15, -5.2], yaw: 60 },
  ] as { who: string; at: [number, number, number]; yaw: number }[],
};

/** Where it's judged from. Yaw grows to the left and 0 looks north, pitch looks up, both in degrees. */
export const EYES: Record<string, { at: [number, number, number]; yaw: number; pitch: number; fov?: number }> = {
  street: { at: [-1.2, 1.65, 6], yaw: 0, pitch: 7 },
  up: { at: [0.5, 1.65, 2], yaw: -14, pitch: 44 },
  bar: { at: [-3.2, 1.65, -3.6], yaw: 62, pitch: 2 },
  guard: { at: [1.75, 1.6, -1.9], yaw: -17, pitch: -1, fov: 55 },
  face: { at: [2.02, 1.66, -2.55], yaw: -12, pitch: 0, fov: 40 },
  wall: { at: [-8.1, 1.6, 2.5], yaw: 72, pitch: 0 },
  ground: { at: [0.4, 0.8, 2.4], yaw: 6, pitch: -22 },
  lobby: { at: [6, 1.65, -6], yaw: -78, pitch: 6 },
};
