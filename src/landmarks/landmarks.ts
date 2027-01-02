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
      { name: 'Whole Tower', at: [125, 128, 185], to: [0, 88, 0], fov: 52, around: true },
      { name: 'Plaza', at: [3, 1.7, 46], to: [0, 62, 0], fov: 80 },
      { name: 'Lobby', at: [-22, 1.7, 17.5], to: [-30, 2.6, 2], fov: 72 },
      { name: 'Escalator', at: [-13.2, 136.2, 7], to: [8, 148, 7], fov: 75 },
      { name: 'Garden', at: [3, 169.7, -22.6], to: [-9, 169.9, -18], fov: 74 },
      { name: 'Over the Edge', at: [0, 170.6, 11.9], to: [0, 140, -4], fov: 88, feet: [0, 170.1, 13.6] },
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
      { name: 'Whole Tower', at: [-132, 122, 190], to: [0, 92, 0], fov: 52, around: true },
      { name: 'Plaza', at: [20, 1.7, 45], to: [-4, 26, 0], fov: 78 },
      { name: 'Under the Belly', at: [-13.5, 1.7, 20], to: [5, 13, -8], fov: 78 },
      { name: 'Atrium', at: [-11.2, 37.7, 12.6], to: [5, 29, -12], fov: 82 },
      { name: 'Banking Floor', at: [12.6, 17.7, -22], to: [20, 18.6, 12], fov: 72 },
      { name: 'Roof Cranes', at: [16, 184.5, 24], to: [-6, 181, -8], fov: 72, feet: [12, 177.7, 6.5] },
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
      { name: 'Whole Tower', at: [128, 112, 168], to: [0, 74, 0], fov: 52, around: true },
      { name: 'Alley', at: [0.4, 1.7, 27], to: [-0.6, 9, 0], fov: 80 },
      { name: 'Front Desk', at: [-8.6, 1.65, 26], to: [-18.5, 1.6, 20], fov: 74 },
      { name: 'Bridge', at: [-14.6, 92.7, 0.5], to: [14, 84, 10], fov: 76 },
      { name: 'Your Room', at: [15.1, 92.72, 23.95], to: [15.95, 92.1, 27], fov: 82 },
      { name: 'Look Up', at: [-0.4, 1.4, 1.5], to: [0.4, 40, -3], fov: 92 },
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
      { name: 'Whole Tower', at: [165, 205, 245], to: [0, 168, 0], fov: 56, around: true },
      { name: 'The Arches', at: [-40, 254, 50], to: [0, 258, 0], fov: 66 },
      { name: 'Street', at: [14, 1.7, 62], to: [-1, 70, 0], fov: 84 },
      { name: 'Lobby', at: [5.5, 1.7, 42.5], to: [-1.5, 4, 22], fov: 78 },
      { name: 'Club', at: [8, 223.75, 10.5], to: [-5, 226.2, -8], fov: 78 },
      { name: 'Eagle', at: [32.5, 223.4, 17.5], to: [24.6, 221.8, 25], fov: 62, feet: [22.5, 225.1, 20.5] },
    ],
    spills: [[[0, 5, 46], 0, 24, 9, 0xffd8a0, 1.3]],
  },
  {
    id: 'twist', name: 'The Twist', own: '捻塔', from: 'Leeza SOHO, Beijing, and Shanghai Tower', high: 204,
    line: 'One tower split in two, turning around the gap. You can see up through all of it.',
    at: [188, 64.5], half: [46, 53.5], cell: 3,
    rooms: [
      { lo: [-27, 0.05, -29], hi: [27, 14, 29], cell: 1, eye: [0, 4, 10], floors: [0.03, 0.1], closed: true },
      { lo: [-12, 14, -14], hi: [12, 190, 14], cell: 2.2, eye: [0, 60, 0], floors: [], closed: true },
    ],
    views: [
      { name: 'Whole Tower', at: [72, 112, 212], to: [0, 104, 0], fov: 54, around: true },
      { name: 'Street', at: [-26, 1.7, 58], to: [2, 54, 0], fov: 82 },
      { name: 'Atrium', at: [5, 1.7, 24], to: [-1, 20, -4], fov: 84 },
      { name: 'Look Up', at: [1.5, 1.4, 3], to: [0, 60, 0.5], fov: 92 },
      { name: 'Skybridge', at: [-4, 99.7, 0], to: [8, 100.4, 1], fov: 80 },
      { name: 'Pool', at: [-9.5, 1.5, 17], to: [6, 2.4, -8], fov: 72 },
    ],
    spills: [[[0, 6, 30], 0, 50, 11, 0xeaf2ff, 1.4], [[0, 6, -30], 180, 50, 11, 0xeaf2ff, 1.4], [[28, 6, 0], 90, 50, 11, 0xeaf2ff, 1.2], [[-28, 6, 0], -90, 50, 11, 0xeaf2ff, 1.2]],
  },
  {
    id: 'loop', name: 'The Loop', own: '環', from: 'CCTV Headquarters, Beijing', high: 200,
    line: 'Two towers lean together and meet over nothing. The hall up there has holes in the floor.',
    at: [-65.5, 189], half: [52, 47], cell: 3.4,
    rooms: [
      { lo: [-11, 150.05, -38], hi: [41, 159.4, -6.5], cell: 0.9, eye: [16, 153.5, -20], floors: [150.03], closed: true },
      { lo: [-16, 0.05, -44], hi: [50, 14, 14], cell: 1.6, eye: [18, 4, -14], floors: [] },
    ],
    views: [
      { name: 'Whole Tower', at: [186, 118, -166], to: [0, 104, 0], fov: 54, around: true },
      { name: 'Under the Overhang', at: [41, 1.7, -40], to: [0, 62, 0], fov: 86 },
      { name: 'Hall', at: [-7.5, 151.75, -12], to: [20, 152, -24], fov: 78 },
      { name: 'Glass Floor', at: [15.2, 151.8, -18.6], to: [18.6, 140, -23.6], fov: 84 },
      { name: 'On Air', at: [24.5, 151.7, -14.5], to: [34, 152.2, -24], fov: 72 },
      { name: 'Plaza', at: [35, 1.7, -36], to: [-2, 9, 0], fov: 82 },
    ],
    spills: [],
  },
];
