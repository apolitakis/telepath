import type { Paint } from './body.ts';
import type { Lump } from './clay.ts';

type Triple = readonly [number, number, number];

/** Where the joints of a standing figure are. It faces -z, and its right is +x. */
export const JOINTS = {
  hips: [0, 0.95, 0], spine: [0, 1.08, 0.01], chest: [0, 1.27, 0.015], head: [0, 1.5, 0],
  shoulder: [0.185, 1.415, 0.01], elbow: [0.265, 1.16, 0.035], wrist: [0.3, 0.92, -0.01],
  hip: [0.092, 0.92, 0], knee: [0.105, 0.5, -0.012], ankle: [0.11, 0.09, 0.02],
} as const satisfies Record<string, Triple>;

export const B = { hips: 0, spine: 1, chest: 2, head: 3, armL: 4, foreL: 5, armR: 6, foreR: 7, thighL: 8, shinL: 9, footL: 10, thighR: 11, shinR: 12, footR: 13, tail: 14, tailL: 15, tailR: 16 } as const;

/** Each arm is its own piece of clay. */
export const armOf = (bone: number): number => (bone === B.armL || bone === B.foreL ? 1 : bone === B.armR || bone === B.foreR ? 2 : 0);

/** What one kind of person looks like: a silhouette first, paint second. */
export interface Figure {
  paints: readonly Paint[];
  lumps: readonly Lump[];
  /** Taller or smaller than most. */
  size: number;
  gun: boolean;
  /** Worn over a scanned head. */
  gear?: { lumps: readonly Lump[]; paints: readonly Paint[]; hood?: boolean };
  /** Comes off. */
  helmet?: readonly Lump[];
  /** Other clothes, so that no two people nearby look the same. */
  others?: readonly (readonly Paint[])[];
}

const COAT = 0;
const TRIM = 1;
const HIDE = 2;
const HELM = 3;
const VISOR = 4;
const MARK = 5;

const flip = (l: Lump, bone: number): Lump => ({ ...l, a: [-l.a[0], l.a[1], l.a[2]], b: l.b && [-l.b[0], l.b[1], l.b[2]], bone });

/** A lump on the right side and its twin on the left. */
function pair(l: Lump, left: number): Lump[] {
  return [l, flip(l, left)];
}

/** What everybody has under the coat: legs, boots, arms, gloves. */
function limbs(sleeve: number, wide = 1): Lump[] {
  const { shoulder, elbow, wrist, hip, knee, ankle } = JOINTS;
  return [
    ...pair({ a: hip, b: knee, r: 0.082, rb: 0.06, bone: B.thighR, paint: HIDE, melt: 0.03 }, B.thighL),
    ...pair({ a: knee, b: ankle, r: 0.062, rb: 0.05, bone: B.shinR, paint: HIDE, melt: 0.02 }, B.shinL),
    ...pair({ a: [knee[0], 0.36, 0.004], b: [ankle[0], 0.12, 0.02], r: 0.07, rb: 0.062, bone: B.shinR, paint: TRIM, melt: 0.008 }, B.shinL),
    ...pair({ a: [ankle[0], 0.05, 0.05], b: [ankle[0] + 0.012, 0.04, -0.13], r: 0.05, rb: 0.042, flat: [1, 0.95, 1], bone: B.footR, paint: HIDE, melt: 0.012 }, B.footL),
    ...pair({ a: shoulder, b: elbow, r: 0.07 * wide, rb: 0.058 * wide, bone: B.armR, paint: sleeve, melt: 0.03 }, B.armL),
    ...pair({ a: elbow, b: [wrist[0] - 0.006, wrist[1] + 0.05, wrist[2] - 0.003], r: 0.058 * wide, rb: 0.062 * wide, bone: B.foreR, paint: sleeve, melt: 0.02 }, B.foreL),
    ...pair({ a: [wrist[0] - 0.004, wrist[1] + 0.055, wrist[2] - 0.004], r: 0.066 * wide, flat: [1, 0.45, 1], bone: B.foreR, paint: TRIM, melt: 0.005 }, B.foreL),
    // A mitten with a thumb is all a hand needs at this distance.
    ...pair({ a: wrist, b: [wrist[0] + 0.004, wrist[1] - 0.09, wrist[2] - 0.02], r: 0.034, rb: 0.028, flat: [0.72, 1, 1], bone: B.foreR, paint: HIDE, melt: 0.012 }, B.foreL),
    ...pair({ a: [wrist[0] - 0.012, wrist[1] - 0.02, wrist[2] - 0.03], b: [wrist[0] - 0.02, wrist[1] - 0.06, wrist[2] - 0.055], r: 0.013, rb: 0.011, bone: B.foreR, paint: HIDE, melt: 0.01 }, B.foreL),
  ];
}

/** A long coat that hangs from the shoulders and swings from the waist. */
function coat(hem: number, flare: number, paint = COAT, edge = TRIM): Lump[] {
  return [
    { a: [0, 0.98, 0.005], b: [0, 1.2, 0.01], r: 0.125, rb: 0.15, flat: [1.12, 1, 0.82], bone: B.spine, paint, melt: 0.05 },
    { a: [0, 1.22, 0.012], b: [0, 1.38, 0.015], r: 0.165, rb: 0.14, flat: [1.16, 1, 0.8], bone: B.chest, paint, melt: 0.05 },
    { a: [0, 0.94, 0.04], b: [0, hem, 0.1 + flare * 0.5], r: 0.115, rb: 0.12 + flare * 0.4, flat: [1.1, 1, 0.75], bone: B.tail, paint, melt: 0.035 },
    ...pair({ a: [0.09, 0.95, 0.01], b: [0.15 + flare, hem + 0.02, 0.03], r: 0.095, rb: 0.085 + flare * 0.3, flat: [0.8, 1, 1.1], bone: B.tailR, paint, melt: 0.035 }, B.tailL),
    ...pair({ a: [0.075, 0.94, -0.05], b: [0.12 + flare * 0.7, hem + 0.05, -0.09], r: 0.07, rb: 0.06, bone: B.thighR, paint, melt: 0.03 }, B.thighL),
    // Its hem in another paint.
    { a: [0, hem - 0.09, 0.105 + flare * 0.5], r: 0.13 + flare * 0.42, flat: [1.08, 0.24, 0.78], bone: B.tail, paint: edge, melt: 0.012 },
    { a: [0, 1.0, 0.003], r: 0.136, flat: [1.13, 0.2, 0.86], bone: B.spine, paint: edge, melt: 0.006 },
  ];
}

const guard: Lump[] = [
  ...limbs(COAT, 1.12),
  ...coat(0.56, 0.05),
  // Wide shoulder plates, a high collar, and a sash from one to the other.
  ...pair({ a: [0.2, 1.45, 0.01], b: [0.285, 1.4, 0.015], r: 0.082, rb: 0.07, flat: [1, 0.72, 1.12], bone: B.armR, paint: HELM, melt: 0.01 }, B.armL),
  { a: [0, 1.42, 0.03], b: [0, 1.515, 0.035], r: 0.1, rb: 0.115, flat: [1.05, 1, 1], bone: B.chest, paint: TRIM, melt: 0.008 },
  { a: [0, 1.56, 0.02], r: 0.094, flat: [1.08, 0.8, 1], bone: B.chest, paint: TRIM, melt: 0.004, cut: true },
  { a: [-0.125, 1.35, -0.098], b: [0.02, 1.19, -0.122], r: 0.03, flat: [1, 1, 0.55], bone: B.chest, paint: MARK, melt: 0.004 },
  { a: [0.02, 1.19, -0.122], b: [0.1, 1.05, -0.098], r: 0.03, flat: [1, 1, 0.55], bone: B.spine, paint: MARK, melt: 0.004 },
  // A smooth helmet with a fin, and one wide slit to look through.
  { a: [0, 1.625, 0.008], b: [0, 1.675, 0.012], r: 0.108, rb: 0.106, flat: [0.92, 1.02, 1.1], bone: B.head, paint: HELM, melt: 0.012 },
  { a: [0, 1.56, -0.045], r: 0.062, flat: [0.9, 0.85, 1], bone: B.head, paint: HELM, melt: 0.03 },
  { a: [0, 1.7, 0.125], b: [0, 1.8, -0.035], r: 0.036, rb: 0.018, flat: [0.42, 1.5, 1], bone: B.head, paint: MARK, melt: 0.006 },
  { a: [0, 1.62, 0.12], b: [0, 1.76, 0.13], r: 0.02, rb: 0.03, flat: [0.55, 1, 1], bone: B.head, paint: MARK, melt: 0.01 },
  { a: [-0.075, 1.648, -0.07], b: [0.075, 1.648, -0.07], r: 0.034, flat: [1, 0.72, 1.15], bone: B.head, paint: VISOR, melt: 0.003 },
];

/** A bell of brass over a long, heavy coat. The largest thing in any room. */
const officer: Lump[] = [
  ...limbs(COAT, 1.22),
  ...coat(0.34, 0.1),
  ...pair({ a: [0.19, 1.47, 0.01], b: [0.33, 1.43, 0.02], r: 0.07, rb: 0.055, flat: [1, 0.7, 1.4], bone: B.armR, paint: MARK, melt: 0.01 }, B.armL),
  { a: [0, 1.42, 0.02], b: [0, 1.5, 0.02], r: 0.105, rb: 0.1, bone: B.chest, paint: TRIM, melt: 0.01 },
  ...[1.14, 1.22, 1.3].flatMap((y) => pair({ a: [0.05, y, -0.135], r: 0.017, bone: B.chest, paint: MARK, melt: 0.002 }, B.chest)),
  // A bare head, for when the bell is off.
  { a: [0, 1.6, -0.005], b: [0, 1.66, 0], r: 0.085, rb: 0.09, flat: [0.92, 1.05, 1.06], bone: B.head, paint: HELM, melt: 0.02 },
  { a: [0, 1.5, 0.01], r: 0.055, bone: B.head, paint: HELM, melt: 0.02 },
  { a: [0, 1.705, 0.025], r: 0.085, flat: [0.98, 0.72, 1.08], bone: B.head, paint: HIDE, melt: 0.006 },
  { a: [-0.05, 1.655, -0.078], b: [0.05, 1.655, -0.078], r: 0.018, bone: B.head, paint: VISOR, melt: 0.003 },
];
const bell: Lump[] = [
  { a: [0, 1.7, 0.01], b: [0, 1.56, 0.01], r: 0.15, rb: 0.185, flat: [1, 1, 1.05], bone: B.head, paint: 5, melt: 0.03 },
  { a: [0, 1.5, 0.01], r: 0.215, flat: [1, 0.18, 1.05], bone: B.head, paint: 5, melt: 0.02 },
  { a: [0, 1.86, 0.01], b: [0, 1.92, 0.01], r: 0.03, rb: 0.042, bone: B.head, paint: 5, melt: 0.012 },
  { a: [0, 1.62, -0.15], r: 0.05, flat: [1, 1, 0.7], bone: B.head, paint: 2, melt: 0.004 },
  { a: [0, 1.62, -0.155], r: 0.066, flat: [1, 1, 0.45], bone: B.head, paint: 5, melt: 0.004 },
];

/** Whoever happens to be here: a short jacket, wide trousers, a bun and round glasses. */
const bystander: Lump[] = [
  ...limbs(COAT, 0.92),
  { a: [0, 1.0, 0.005], b: [0, 1.2, 0.01], r: 0.125, rb: 0.135, flat: [1.12, 1, 0.8], bone: B.spine, paint: COAT, melt: 0.05 },
  { a: [0, 1.22, 0.012], b: [0, 1.38, 0.015], r: 0.142, rb: 0.118, flat: [1.14, 1, 0.8], bone: B.chest, paint: COAT, melt: 0.05 },
  { a: [0, 0.97, 0.005], r: 0.145, flat: [1.12, 0.32, 0.88], bone: B.spine, paint: TRIM, melt: 0.01 },
  ...pair({ a: [0.095, 0.9, 0], b: [0.12, 0.3, 0.01], r: 0.09, rb: 0.11, bone: B.thighR, paint: HIDE, melt: 0.03 }, B.thighL),
  // A bag across the back.
  { a: [-0.12, 1.36, -0.09], b: [0.1, 1.02, -0.12], r: 0.017, bone: B.chest, paint: MARK, melt: 0.004 },
  { a: [0.17, 0.98, 0.05], r: 0.05, block: [0.02, 0.05, 0.07], bone: B.spine, paint: MARK, melt: 0.004 },
  { a: [0, 1.42, 0.02], b: [0, 1.54, 0.005], r: 0.05, bone: B.head, paint: HELM, melt: 0.02 },
  { a: [0, 1.6, -0.005], b: [0, 1.66, 0], r: 0.084, rb: 0.09, flat: [0.92, 1.05, 1.06], bone: B.head, paint: HELM, melt: 0.02 },
  { a: [0, 1.69, 0.03], r: 0.098, flat: [0.98, 0.85, 1.05], bone: B.head, paint: MARK, melt: 0.008 },
  { a: [0, 1.79, 0.08], r: 0.055, bone: B.head, paint: MARK, melt: 0.012 },
  ...pair({ a: [0.036, 1.645, -0.09], r: 0.027, flat: [1, 1, 0.4], bone: B.head, paint: VISOR, melt: 0.002 }, B.head),
];
const people = (jacket: number, trim: number, legs: number, skin: number, hair: number): Paint[] => [
  { color: jacket, shine: 0.1, stuff: 1 }, { color: trim, shine: 0.1, stuff: 1 }, { color: legs, shine: 0.08, stuff: 1 }, { color: skin, shine: 0.2 }, { color: 0x2b2140, shine: 1, stuff: 3 }, { color: hair, shine: 0.45 },
];

/** Blindfolded, with two great horns for ears. The rest is only there to carry them. */
const listener: Lump[] = [
  ...limbs(COAT, 1.3),
  ...coat(0.2, 0.09),
  { a: [0, 1.42, 0.02], b: [0, 1.52, 0.015], r: 0.09, rb: 0.075, bone: B.chest, paint: TRIM, melt: 0.012 },
  { a: [0, 1.6, -0.005], b: [0, 1.67, 0], r: 0.086, rb: 0.092, flat: [0.92, 1.05, 1.06], bone: B.head, paint: HELM, melt: 0.02 },
  { a: [0, 1.655, -0.004], r: 0.1, flat: [0.95, 0.26, 1.05], bone: B.head, paint: TRIM, melt: 0.004 },
  { a: [0, 1.5, 0.01], r: 0.055, bone: B.head, paint: HELM, melt: 0.02 },
  ...pair({ a: [0.075, 1.64, 0], b: [0.17, 1.7, -0.01], r: 0.024, rb: 0.036, bone: B.head, paint: MARK, melt: 0.01 }, B.head),
  ...pair({ a: [0.17, 1.7, -0.01], b: [0.33, 1.83, -0.09], r: 0.036, rb: 0.145, bone: B.head, paint: MARK, melt: 0.012 }, B.head),
  ...pair({ a: [0.27, 1.775, -0.06], b: [0.41, 1.9, -0.13], r: 0.05, rb: 0.17, bone: B.head, paint: HIDE, melt: 0.004, cut: true }, B.head),
];

/** One of three. A moon for a face, and a robe down to the ground. */
const chorus: Lump[] = [
  ...limbs(COAT, 1.35),
  ...coat(0.16, 0.03),
  ...pair({ a: [0.19, 1.44, 0.01], b: [0.25, 1.36, 0.015], r: 0.08, rb: 0.085, bone: B.armR, paint: COAT, melt: 0.03 }, B.armL),
  { a: [0, 1.44, 0.02], b: [0, 1.56, 0.03], r: 0.13, rb: 0.12, bone: B.head, paint: COAT, melt: 0.03 },
  { a: [0, 1.67, 0.03], r: 0.15, flat: [1, 1.12, 0.9], bone: B.head, paint: COAT, melt: 0.02 },
  { a: [0, 1.655, -0.085], r: 0.135, flat: [1, 1.05, 0.42], bone: B.head, paint: HELM, melt: 0.004 },
  { a: [-0.052, 1.675, -0.135], b: [0.052, 1.675, -0.135], r: 0.016, bone: B.head, paint: VISOR, melt: 0.002 },
  { a: [0, 1.6, -0.137], r: 0.02, flat: [1, 1.3, 0.5], bone: B.head, paint: MARK, melt: 0.002 },
];

/** You, as others picture you: a loose coat, bare head, and hands held out. Nobody remembers a face. */
export const YOU: readonly Lump[] = [
  ...limbs(0, 1.05).map((l) => ({ ...l, paint: 0 })),
  ...coat(0.42, 0.02, 0, 0),
  { a: [0, 1.62, 0], b: [0, 1.68, 0.01], r: 0.088, rb: 0.092, flat: [0.9, 1.05, 1.05], bone: B.head, paint: 0, melt: 0.03 },
  { a: [0, 1.4, 0.01], b: [0, 1.56, 0], r: 0.055, bone: B.head, paint: 0, melt: 0.03 },
];

/** Your body, when you aren't in it. */
export const EMPTY = 'you';

export const figureOf = (p: { kind: { id: string } }): Figure => FIGURES[p.kind.id];

/** What scanned people wear on their heads. Places are from between the eyes, on the skin. */
const EARS: Figure['gear'] = {
  paints: [{ color: 0x17181b, shine: 0.3, stuff: 1 }, { color: 0xa9acb0, shine: 0.8, stuff: 3 }, { color: 0x62656b, shine: 0.6, stuff: 3 }, { color: 0x121316, shine: 0.2, stuff: 1 }, { color: 0x7fe8ff, shine: 0.3, glow: 1 }, { color: 0x3fd8ff, shine: 0.2, glow: 5 }],
  lumps: [
    { a: [0, 0.005, 0.088], r: 0.1, flat: [0.87, 0.24, 1.05], bone: B.head, paint: HELM, melt: 0.004 },
    { a: [-0.035, 0.005, -0.017], b: [0.035, 0.005, -0.017], r: 0.006, bone: B.head, paint: VISOR, melt: 0.001 },
    ...pair({ a: [0.09, 0.0, 0.1], b: [0.07, 0.1, 0.1], r: 0.009, bone: B.head, paint: HIDE, melt: 0.008 }, B.head),
    ...pair({ a: [0.07, 0.1, 0.1], b: [0, 0.137, 0.1], r: 0.009, bone: B.head, paint: HIDE, melt: 0.008 }, B.head),
    ...pair({ a: [0.09, -0.01, 0.1], r: 0.044, flat: [0.5, 1, 1], bone: B.head, paint: HIDE, melt: 0.006 }, B.head),
    ...pair({ a: [0.1, 0, 0.095], b: [0.158, 0.025, 0.06], r: 0.02, rb: 0.088, bone: B.head, paint: 1, melt: 0.004 }, B.head),
    ...pair({ a: [0.128, 0.012, 0.078], b: [0.2, 0.044, 0.034], r: 0.016, rb: 0.112, bone: B.head, paint: HIDE, melt: 0.002, cut: true }, B.head),
    ...pair({ a: [0.12, 0.008, 0.083], b: [0.18, 0.035, 0.046], r: 0.005, bone: B.head, paint: HIDE, melt: 0.002 }, B.head),
    ...pair({ a: [0.184, 0.037, 0.043], r: 0.011, bone: B.head, paint: MARK, melt: 0.001 }, B.head),
  ],
};
const MOON: Figure['gear'] = {
  hood: true,
  paints: [{ color: 0x15161a, shine: 0.12, stuff: 1 }, { color: 0x24262a, shine: 0.5, stuff: 3 }, { color: 0x24262a, shine: 0.5, stuff: 3 }, { color: 0xcfc9bc, shine: 0.65 }, { color: 0xff5a36, shine: 0.3, glow: 1 }, { color: 0xff3a20, shine: 0.2, glow: 4 }],
  lumps: [
    { a: [0, 0.02, 0.105], r: 0.124, flat: [0.88, 1.08, 1.0], bone: B.head, paint: COAT, melt: 0.03 },
    { a: [0, -0.09, 0.11], b: [0, -0.16, 0.1], r: 0.088, rb: 0.1, bone: B.head, paint: COAT, melt: 0.04 },
    { a: [0, -0.035, 0.04], r: 0.112, flat: [0.82, 1.2, 0.86], bone: B.head, paint: HELM, melt: 0.004 },
    { a: [-0.036, 0.002, -0.05], b: [0.036, 0.002, -0.05], r: 0.011, bone: B.head, paint: VISOR, melt: 0.001 },
    { a: [0, -0.045, -0.0565], b: [0, -0.1, -0.044], r: 0.0035, bone: B.head, paint: MARK, melt: 0.001 },
  ],
};

export const FIGURES: Record<string, Figure> = {
  crew: {
    lumps: guard, size: 1.02, gun: true,
    paints: [
      { color: 0x6d7350, shine: 0.08, stuff: 1 }, { color: 0x2f3428, shine: 0.1, stuff: 1 }, { color: 0x3a3d2e, shine: 0.3 },
      { color: 0x565c42, shine: 0.6 }, { color: 0xffb545, shine: 1, stuff: 3 }, { color: 0xff5a36, shine: 0.35 },
    ],
  },
  officer: {
    lumps: officer, size: 1.12, gun: true, helmet: bell,
    paints: [
      { color: 0x0a7f5a, shine: 0.1, stuff: 1 }, { color: 0xffe2b0, shine: 0.1, stuff: 1 }, { color: 0x3a1f38, shine: 0.3 },
      { color: 0xa87458, shine: 0.2 }, { color: 0x2b2140, shine: 1, stuff: 3 }, { color: 0xe0a63a, shine: 0.95, stuff: 3 },
    ],
  },
  listener: {
    lumps: listener, size: 1.06, gun: false, gear: EARS,
    paints: [
      { color: 0xf0288c, shine: 0.1, stuff: 1 }, { color: 0xfff0d8, shine: 0.1, stuff: 1 }, { color: 0x5a1440, shine: 0.3 },
      { color: 0xc08a68, shine: 0.2 }, { color: 0x2b2140, shine: 1, stuff: 3 }, { color: 0xf2b134, shine: 0.95, stuff: 3 },
    ],
  },
  chorus: {
    lumps: chorus, size: 1.08, gun: true, gear: MOON,
    paints: [
      { color: 0x1d1748, shine: 0.12, stuff: 1 }, { color: 0xff5a36, shine: 0.1, stuff: 1 }, { color: 0xfff3d6, shine: 0.3 },
      { color: 0xfff6e4, shine: 0.55 }, { color: 0x2b2140, shine: 1, stuff: 3 }, { color: 0xff5a36, shine: 0.4 },
    ],
  },
  bystander: {
    lumps: bystander, size: 0.98, gun: false,
    paints: people(0x12b5a6, 0xffe2b0, 0xe8931c, 0x8f5f45, 0x2a1a2e),
    others: [people(0xf4b41a, 0xffffff, 0x7a2f8c, 0xc08a68, 0x5a2417), people(0xe8507f, 0xffd9a0, 0x1c6f8f, 0x6f4632, 0xf0dcc0), people(0xf5efe2, 0xe0532e, 0x2f7f4f, 0xa87458, 0x20141f)],
  },
  you: {
    lumps: [...YOU.map((l) => ({ ...l, paint: l.bone === B.head ? 3 : 0 })), { a: [0, 1.7, 0.03], r: 0.098, flat: [0.98, 0.85, 1.05], bone: B.head, paint: MARK, melt: 0.008 }], size: 1, gun: false,
    paints: [{ color: 0xd8265a, shine: 0.12, stuff: 1 }, { color: 0xffb51f, shine: 0.05, stuff: 1 }, { color: 0x5b2a4c, shine: 0.2 }, { color: 0x8f5f45, shine: 0.13 }, { color: 0x2b2140 }, { color: 0x20141f, shine: 0.4 }],
  },
  guard: {
    lumps: guard, size: 1.04, gun: true,
    paints: [
      { color: 0xffc814, shine: 0.08, stuff: 1 }, { color: 0x5a22b8, shine: 0.1, stuff: 1 }, { color: 0x3d2258, shine: 0.3 },
      { color: 0x6a2be0, shine: 0.75 }, { color: 0xffb545, shine: 1, stuff: 3 }, { color: 0xff5a36, shine: 0.35 },
    ],
  },
};

/** A stubby gun, pointing along -z with its grip at 0. */
export const GUN: { lumps: readonly Lump[]; paints: readonly Paint[] } = {
  lumps: [
    { a: [0, 0.045, -0.1], r: 0.012, block: [0.012, 0.03, 0.15], bone: 0, paint: 0, melt: 0.004 },
    { a: [0, 0.05, -0.27], b: [0, 0.05, -0.39], r: 0.019, rb: 0.022, bone: 0, paint: 1, melt: 0.004 },
    { a: [0, 0.05, -0.36], b: [0, 0.05, -0.42], r: 0.011, bone: 0, paint: 1, melt: 0.002, cut: true },
    { a: [0, 0.02, 0.005], b: [0, -0.06, 0.03], r: 0.018, rb: 0.016, bone: 0, paint: 1, melt: 0.006 },
    { a: [0, 0.03, 0.1], b: [0, 0.01, 0.2], r: 0.018, rb: 0.026, bone: 0, paint: 0, melt: 0.01 },
    { a: [0, -0.0, -0.13], b: [0, -0.08, -0.11], r: 0.016, bone: 0, paint: 2, melt: 0.004 },
    { a: [0, 0.095, -0.12], b: [0, 0.095, -0.02], r: 0.009, bone: 0, paint: 2, melt: 0.004 },
  ],
  paints: [{ color: 0xf3e6c8, shine: 0.6 }, { color: 0x3b3550, shine: 0.7, stuff: 3 }, { color: 0xff5a36, shine: 0.5 }],
};
