import { linear } from './looks.ts';

/** What covers a room: how its walls are cut, and how its floor is laid. The shader in render/block.ts draws them in this order. */
export const WALLS = ['lacquer', 'glaze', 'tiles', 'quilt', 'leaf', 'paper', 'pleats', 'stone'] as const;
export const FLOORS = ['rings', 'checks', 'brick', 'mats', 'boards', 'mended'] as const;

export interface Room {
  id: string;
  lo: readonly [number, number, number];
  hi: readonly [number, number, number];
  wall: number;
  /** The wall's other color. */
  second: number;
  floor: number;
  floor2: number;
  ceiling: number;
  walls: (typeof WALLS)[number];
  floors: (typeof FLOORS)[number];
}

/** Every room of the festival has one color of its own. Rooms inside others come first. */
export const ROOMS: readonly Room[] = [
  { id: 'kitchen', lo: [-28, 0, -8], hi: [-22, 4.1, 10], wall: 0xe9e0cb, second: 0x1c47a6, floor: 0x9c3b22, floor2: 0x7c2c1a, ceiling: 0xece2ca, walls: 'tiles', floors: 'brick' },
  { id: 'noodle', lo: [-22, 0, -8], hi: [-13.99, 4.1, 10], wall: 0x1f9a8c, second: 0xe6dcc0, floor: 0xe2d3b0, floor2: 0x2a8f86, ceiling: 0xf0e6d0, walls: 'glaze', floors: 'checks' },
  { id: 'lobby', lo: [-8, 0, -16], hi: [14, 3.9, -7.99], wall: 0xb92a17, second: 0xe0a83a, floor: 0xe3d3b2, floor2: 0xb5402a, ceiling: 0xf0e4ca, walls: 'lacquer', floors: 'rings' },
  { id: 'break', lo: [-8, 0, -26], hi: [-1, 3.9, -16], wall: 0xd9776c, second: 0xe9b46a, floor: 0xb9b27c, floor2: 0xb53a28, ceiling: 0xf4d8c4, walls: 'quilt', floors: 'mats' },
  { id: 'stairs', lo: [-1, 0, -26], hi: [6, 8.1, -16], wall: 0x1b3f9c, second: 0xe0a83a, floor: 0x24549f, floor2: 0x183a80, ceiling: 0xf0e6d0, walls: 'leaf', floors: 'boards' },
  { id: 'archive', lo: [6, 0, -26], hi: [14, 3.9, -16], wall: 0xe4d6b6, second: 0xb8371f, floor: 0x7d4a2c, floor2: 0x5f3520, ceiling: 0xf0e2c2, walls: 'paper', floors: 'boards' },
  { id: 'vault', lo: [6.6, 4.2, -16.5], hi: [14, 8.1, -7.99], wall: 0x7a1440, second: 0xe0a83a, floor: 0xe6dcc4, floor2: 0x8a1a48, ceiling: 0x6a1c40, walls: 'stone', floors: 'mended' },
  { id: 'upstairs', lo: [-8, 4.2, -26], hi: [14, 8.1, -7.99], wall: 0x86b6cf, second: 0xe9e2cf, floor: 0xc98a52, floor2: 0xb0713c, ceiling: 0xf2ecdc, walls: 'pleats', floors: 'boards' },
];

/** The room whose surface this is, for a place a hand's width in front of it. */
export function roomAt(x: number, y: number, z: number): Room | undefined {
  return ROOMS.find(({ lo, hi }) => x > lo[0] && x < hi[0] && y > lo[1] && y < hi[1] && z > lo[2] && z < hi[2]);
}

/** Skins that take on the color of their room. The rest keep their own. */
export const FOLLOWS: ReadonlySet<string> = new Set(['plaster', 'plaster2', 'plaster3', 'tile', 'floor', 'roof']);

/** What the average of a surface is, in linear light, for the baker. */
export function roomPaint(r: Room, ny: number): [number, number, number] {
  if (ny < -0.5) return linear(r.ceiling);
  const [a, b, t] = ny > 0.5 ? [r.floor, r.floor2, 0.3] : [r.wall, r.second, r.walls === 'tiles' ? 0.35 : 0.1];
  const [p, q] = [linear(a), linear(b)];
  return [0, 1, 2].map((k) => p[k] + (q[k] - p[k]) * t) as [number, number, number];
}
