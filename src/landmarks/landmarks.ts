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
];
