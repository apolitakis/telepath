import type { Landmark } from './catalog.ts';

export const LANDMARKS: readonly Landmark[] = [
  {
    id: 'halo', name: 'Floating Garden', own: '浮庭', from: 'Umeda Sky Building, Osaka', high: 182,
    line: 'Two towers hold a garden with a hole in the middle. Glass escalators cross the drop.',
    at: [65.5, -181.5], half: [52, 39], cell: 3,
    rooms: [
      { lo: [-43, 167.6, -25], hi: [43, 177, 25], cell: 0.9, eye: [0, 170.5, 21], floors: [168.06] },
      { lo: [-41, 0.05, -21], hi: [-17, 8, 21], cell: 0.7, eye: [-28, 2.2, 14], floors: [0.02], closed: true },
    ],
    views: [
      { name: 'Whole tower', at: [125, 128, 185], to: [0, 88, 0], fov: 52, around: true },
      { name: 'Plaza', at: [3, 1.7, 46], to: [0, 62, 0], fov: 80 },
      { name: 'Lobby', at: [-22, 1.7, 17.5], to: [-30, 2.6, 2], fov: 72 },
      { name: 'Escalator', at: [-13.2, 136.2, 7], to: [8, 148, 7], fov: 75 },
      { name: 'Garden', at: [15.5, 169.9, 17.5], to: [-12, 168.3, -6], fov: 72 },
      { name: 'Over the edge', at: [0, 170.1, 13.4], to: [0, 120, -3], fov: 84 },
    ],
    spills: [[[-29, 4, 21], 0, 20, 6, 0xffe2b8, 1.2], [[29, 4, 21], 0, 20, 6, 0xffe2b8, 1.2], [[-29, 4, -21], 180, 20, 6, 0xffe2b8, 1.2], [[29, 4, -21], 180, 20, 6, 0xffe2b8, 1.2]],
  },
  {
    id: 'hung', name: 'Hung House', own: '吊楼', from: 'HSBC Building, Hong Kong', high: 192,
    line: 'Every floor hangs from eight masts. The ground under it stays open to everybody.',
    at: [-185, -64.5], half: [43, 53.5], cell: 3,
    rooms: [
      { lo: [-26.6, 16.05, -26.6], hi: [26.6, 63.6, 26.6], cell: 1.2, eye: [0, 30, 0], floors: [16.02], closed: true },
      { lo: [-34, 0.05, -34], hi: [34, 11, 34], cell: 1, eye: [0, 3, 8], floors: [] },
    ],
    views: [
      { name: 'Whole tower', at: [-132, 122, 190], to: [0, 92, 0], fov: 52, around: true },
      { name: 'Plaza', at: [20, 1.7, 45], to: [-4, 26, 0], fov: 78 },
      { name: 'Under the belly', at: [-13.5, 1.7, 20], to: [5, 13, -8], fov: 78 },
      { name: 'Atrium', at: [-9.2, 25.8, 23.5], to: [3, 30, -12], fov: 80 },
      { name: 'Banking floor', at: [12.6, 17.7, -22], to: [20, 18.6, 12], fov: 72 },
      { name: 'Roof cranes', at: [16, 184.5, 24], to: [-6, 181, -8], fov: 72 },
    ],
    spills: [[[0, 6, 30], 0, 50, 9, 0xfff0dc, 1.4], [[0, 6, -30], 180, 50, 9, 0xfff0dc, 1.4], [[30, 6, 0], 90, 50, 9, 0xfff0dc, 1.1], [[-30, 6, 0], -90, 50, 9, 0xfff0dc, 1.1]],
  },
  {
    id: 'rooms', name: 'Ten Thousand Rooms', own: '満室', from: 'Nakagin Capsule Tower, Tokyo', high: 165,
    line: 'Rooms the size of a van, bolted to concrete shafts. One of them is open.',
    at: [298.5, -64.5], half: [47.5, 53.5], cell: 3,
    rooms: [
      { lo: [14.5, 91.15, 23.3], hi: [16.9, 93.25, 26.95], cell: 0.2, eye: [15.6, 92.5, 25.2], floors: [], closed: true },
      { lo: [-25.8, 0.05, 20.4], hi: [-3.2, 4.1, 26.7], cell: 0.4, eye: [-14, 1.8, 24], floors: [0.02], closed: true },
      { lo: [-5, 0.05, -30], hi: [4.5, 8, 31], cell: 0.7, eye: [0, 2, 8], floors: [] },
    ],
    views: [
      { name: 'Whole tower', at: [128, 112, 168], to: [0, 74, 0], fov: 52, around: true },
      { name: 'Alley', at: [0.4, 1.7, 27], to: [-0.6, 9, 0], fov: 80 },
      { name: 'Front desk', at: [-8.6, 1.65, 26], to: [-18.5, 1.6, 20], fov: 74 },
      { name: 'Bridge', at: [-14.6, 92.7, 0.5], to: [14, 84, 10], fov: 76 },
      { name: 'Your room', at: [15.1, 92.72, 23.95], to: [15.95, 92.1, 27], fov: 82 },
      { name: 'Look up', at: [-0.4, 1.4, 1.5], to: [0.4, 40, -3], fov: 92 },
    ],
    spills: [[[0, 4, 33], 0, 30, 7, 0xffc890, 1.1], [[0, 4, -32], 180, 30, 7, 0xffc890, 0.9]],
  },
  {
    id: 'crown', name: 'The Crown', own: '王冠', from: 'Chrysler Building, New York', high: 330,
    line: 'Brick in steps, then arches of steel with lamps in them. The club is under the arches.',
    at: [-502.5, -480], half: [50, 51], cell: 4,
    rooms: [
      { lo: [-16, 222.1, -16], hi: [16, 230.4, 16], cell: 0.6, eye: [0, 225, 4], floors: [222.03], closed: true },
      { lo: [-12, 0.05, 20], hi: [12, 10.5, 44.6], cell: 0.6, eye: [0, 3, 34], floors: [0.03], closed: true },
    ],
    views: [
      { name: 'Whole tower', at: [165, 205, 245], to: [0, 168, 0], fov: 56, around: true },
      { name: 'The arches', at: [-46, 262, 58], to: [0, 264, 0], fov: 62 },
      { name: 'Street', at: [14, 1.7, 62], to: [-1, 70, 0], fov: 84 },
      { name: 'Lobby', at: [5.5, 1.7, 42.5], to: [-1.5, 4, 22], fov: 78 },
      { name: 'Club', at: [11.5, 223.75, 12.8], to: [-4, 224.9, -6], fov: 78 },
      { name: 'Eagle', at: [15.1, 223.8, 20.6], to: [24, 221.6, 14], fov: 74 },
    ],
    spills: [[[0, 5, 46], 0, 24, 9, 0xffd8a0, 1.3]],
  },
];
