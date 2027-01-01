import type { Landmark } from './catalog.ts';

export const LANDMARKS: readonly Landmark[] = [
  {
    id: 'halo', name: 'Floating Garden', own: '浮庭', from: 'Umeda Sky Building, Osaka', high: 182,
    line: 'Two towers hold a garden with a hole in the middle. Glass escalators cross the drop.',
    at: [65.5, -181.5], half: [52, 39], cell: 3,
    rooms: [
      { lo: [-43, 167.6, -25], hi: [43, 177, 25], cell: 0.9, eye: [0, 170.5, 21], floors: [168.06] },
      { lo: [-41, 0.05, -21], hi: [-17, 8, 21], cell: 0.7, eye: [-28, 2.2, 14], floors: [0.02] },
    ],
    views: [
      { name: 'Whole tower', at: [150, 60, 190], to: [0, 92, 0], fov: 52, around: true },
      { name: 'Plaza', at: [3, 1.7, 46], to: [0, 62, 0], fov: 80 },
      { name: 'Lobby', at: [-22, 1.7, 17.5], to: [-30, 2.6, 2], fov: 72 },
      { name: 'Escalator', at: [-13.2, 136.2, 7], to: [8, 148, 7], fov: 75 },
      { name: 'Garden', at: [9, 169.8, 21.5], to: [-8, 168.6, -4], fov: 72 },
      { name: 'Over the edge', at: [0, 176, 17], to: [0, 120, -2], fov: 80 },
    ],
    spills: [[[-29, 4, 21], 0, 20, 6, 0xffe2b8, 1.2], [[29, 4, 21], 0, 20, 6, 0xffe2b8, 1.2], [[-29, 4, -21], 180, 20, 6, 0xffe2b8, 1.2], [[29, 4, -21], 180, 20, 6, 0xffe2b8, 1.2]],
  },
];
