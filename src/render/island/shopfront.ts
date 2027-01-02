import type { IslandHouse } from '../../content/island/index.ts';
import type { Builder } from '../../lab/art/grow/city.ts';
import { dice, type Kit } from '../../lab/art/grow/kit.ts';
import { flat, type P3 } from '../../lab/art/grow/newyork/pieces.ts';
import type { Skin } from '../../lab/art/grow/surfaces.ts';
import type { Stretch, Unit } from './storeplan.ts';

/**
 * The shop fronts: piers, bulkheads, frames, doors, shutters, awnings and what stands behind and before the glass. The glass itself, the rooms'
 * walls and every letter are drawn per tile by lettering.ts. x runs along the wall as you look at it, y up from the sidewalk, z out to the street.
 */

/** Where things lie on a front that is `high` meters: the sign band, the head over the glass, the top of the display windows. */
export function levels(high: number): { band0: number; band1: number; head: number; top: number } {
  const band1 = Math.min(4, high - 0.04), band0 = band1 - 0.7, head = band0 - 0.08;
  return { band0, band1, head, top: Math.min(2.7, head - 0.35) };
}
export const BULK: Record<Unit['look'], number> = { wood: 0.55, alu: 0.62, glass: 0.1, dark: 0.5, deli: 0.35, bright: 0.38, garage: 0, plain: 0, shut: 0, vacant: 0.45 };
/** Looks whose front one can see through. */
export const open = (u: Unit): boolean => u.look !== 'garage' && u.look !== 'plain' && u.look !== 'shut';
export const DEEP = 1.4, RECESS = 0.45, PANE = -0.06;
export const recess = (u: Unit): number => (u.look === 'deli' || u.x1 - u.x0 < 2.4 ? 0.06 : RECESS);

/** The stretches of window left and right of the door. */
export function displays(u: Unit): [x0: number, x1: number][] {
  const [d, w] = u.door;
  return ([[u.x0, d], [d + w, u.x1]] as [number, number][]).filter(([a, b]) => b - a > 0.3);
}

/** How the awning hangs: from the wall at `high` down to `low`, `out` meters in front, with a flap of `flap`. */
export const AWNING = { high: 0.04, drop: 0.5, out: 1.05, flap: 0.34 } as const;
/** A small sign out at right angles: from the wall, and under the band. */
export const BLADE = { z0: 0.12, z1: 0.9, high: 0.62 } as const;

const GOODS = [0xb8432f, 0xd8a23a, 0x3f6f4a, 0x32557e, 0xd8d2c2, 0x8a5a36, 0x6a3a62, 0x2a2c30, 0xc96f8a, 0x4a8a92];
const FRUIT = [0xd8481f, 0xe8a81c, 0x5f8f28, 0xb01c24, 0xe8d23a, 0x5a2a5a, 0x86a83a];

type Box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => void;

interface Pen { kit: Kit; near: boolean; box: Box }

/** A box without its back, and without its underside where nobody looks up at it. */
function solid(kit: Kit, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void {
  flat(kit, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
  flat(kit, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]);
  flat(kit, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
  flat(kit, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]);
  if (y0 > 1.5) flat(kit, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
}

/** Runs `what` for one stretch of wall, in its own frame. */
function framed(kit: Kit, s: Stretch, y0: number, near: boolean, what: (p: Pen) => void): void {
  const { a, b } = s.side;
  kit.put(a[0], y0, a[1], (Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 180) / Math.PI, () => {
    kit.pen.dirt = 0.45;
    // From far off only the face of a thing shows.
    const box: Box = (x0, y0_, z0, x1, y1, z1) => {
      if (near) solid(kit, x0, y0_, z0, x1, y1, z1);
      else flat(kit, [x0, y0_, z1], [x1, y0_, z1], [x1, y1, z1], [x0, y1, z1]);
    };
    what({ kit, near, box });
  });
}

/** The ground floor of one wall with shops, `high` meters of it. */
export function storefronts(b: Builder, h: IslandHouse, s: Stretch, y0: number, high: number, skin: Skin, tint: number): void {
  const { head, band1 } = levels(high);
  if (b.far) framed(b.kit, s, y0, false, ({ kit }) => {
    // The house's own wall: piers between the shops, and what lies over the glass. These stay at every distance.
    const wall = (x0: number, x1: number, ya: number, yb: number, out = 0.07): void => {
      if (x1 - x0 < 0.02 || yb - ya < 0.02) return;
      kit.use(skin, tint);
      flat(kit, [x0, ya, out], [x1, ya, out], [x1, yb, out], [x0, yb, out]);
      flat(kit, [x0, ya, -0.1], [x0, ya, out], [x0, yb, out], [x0, yb, -0.1]);
      flat(kit, [x1, ya, out], [x1, ya, -0.1], [x1, yb, -0.1], [x1, yb, out]);
    };
    let from = 0;
    const gaps: [number, number][] = [];
    for (const u of s.units) {
      gaps.push([from, u.x0]);
      wall(u.x0, u.x1, head, high, 0.02);
      from = u.x1;
    }
    gaps.push([from, s.long]);
    for (const [g0, g1] of gaps) {
      const door = s.doors.find((d) => d > g0 && d < g1);
      if (door === undefined) {
        wall(g0, g1, 0, high);
        continue;
      }
      const [x0, x1] = [door - 0.65, door + 0.65];
      wall(g0, x0, 0, high);
      wall(x1, g1, 0, high);
      wall(x0, x1, 2.85, high);
      lobby(kit, x0, x1);
    }
    // A line of trim closes the top where the signs end.
    kit.use('concrete', 0x8d8578);
    flat(kit, [0, band1 + 0.02, 0.1], [s.long, band1 + 0.02, 0.1], [s.long, band1 + 0.1, 0.1], [0, band1 + 0.1, 0.1]);
    flat(kit, [0, band1 + 0.1, 0.1], [s.long, band1 + 0.1, 0.1], [s.long, band1 + 0.1, 0.02], [0, band1 + 0.1, 0.02]);
  });
  if (b.far) framed(b.rough, s, y0, false, (p) => s.units.forEach((u) => front(p, h, u, high)));
  if (b.near) framed(b.fine, s, y0, true, (p) => s.units.forEach((u) => front(p, h, u, high)));
}

/** The way up to the flats: a painted door with a light over it, and bells beside. */
function lobby(kit: Kit, x0: number, x1: number): void {
  const paint = [0x2a1a14, 0x1c2a24, 0x16181c, 0x4a1c18][Math.floor(x0 * 7) & 3];
  const face = (a: number, y0: number, b: number, y1: number, z: number): void => flat(kit, [a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z]);
  kit.use('concrete', 0xa49a86);
  face(x0, 0, x0 + 0.1, 2.85, 0.09);
  face(x1 - 0.1, 0, x1, 2.85, 0.09);
  face(x0, 2.68, x1, 2.85, 0.12);
  kit.use('wood', paint, { rough: 0.7 });
  face(x0 + 0.1, 0, x1 - 0.1, 2.25, -0.08);
  kit.use('enamel', 0x14181c, { rough: 0.08 });
  face(x0 + 0.1, 2.32, x1 - 0.1, 2.68, -0.08);
  face(x0 + 0.28, 1.25, x1 - 0.28, 2.05, -0.07);
  kit.use('zinc', 0xb89a58, { metal: 1, rough: 0.4 });
  face(x1 - 0.28, 0.95, x1 - 0.23, 1.15, -0.06);
}

function front(p: Pen, h: IslandHouse, u: Unit, high: number): void {
  const { kit, near } = p, { head, band0, band1, top } = levels(high), rnd = dice(u.seed * 7 + 3);
  if (u.look === 'shut') shutter(p, u, head);
  else if (u.look === 'garage') garage(p, u, head);
  else if (u.look === 'plain') plainFront(p, h, u, head);
  else glazed(p, u, head, top);
  // The sign's body. Its face and letters are the tile's.
  if (u.band === 'box') {
    kit.use('enamel', 0x303236);
    p.box(u.x0 + 0.04, band0 + 0.06, -0.02, u.x1 - 0.04, band1 - 0.06, 0.17);
  }
  else if (u.band === 'painted') {
    kit.use('wood', u.board, { rough: 0.8 });
    p.box(u.x0, band0 + 0.02, 0, u.x1, band1 - 0.02, 0.085);
    if (near) {
      kit.use('wood', u.frame || 0x2a2018, { rough: 0.7 });
      p.box(u.x0 - 0.03, band1 - 0.06, 0, u.x1 + 0.03, band1 + 0.01, 0.16);
      p.box(u.x0, band0, 0, u.x1, band0 + 0.05, 0.12);
      for (const x of [u.x0, u.x1 - 0.1]) p.box(x, band0 - 0.18, 0, x + 0.1, band0, 0.11);
      // Goosenecks bend out over the board.
      kit.use('steel', 0x1c1e20);
      for (let x = u.x0 + 0.5; x < u.x1 - 0.3; x += 1.2) {
        kit.tube([[x, band1, 0.05], [x, band1 + 0.14, 0.14], [x, band1 + 0.12, 0.3], [x, band1 + 0.03, 0.34]], 0.012, 4, 0.08, false);
        kit.spin([[0.08, -0.06], [0.03, 0.03], [0, 0.04]], x, band1 + 0.02, 0.34, 8);
      }
    }
  } else if (u.band !== 'none') {
    kit.use(u.band === 'plate' ? 'zinc' : 'steel', u.board, { metal: 0.5, rough: 0.6 });
    p.box(u.x0 + 0.02, band0 + 0.04, 0, u.x1 - 0.02, band1 - 0.04, 0.085);
  }
  if (u.awning) awning(p, u, band0);
  if (u.blade) {
    const x = u.x1 - 0.08, y1 = band0 - 0.04, y0 = y1 - BLADE.high;
    kit.use('enamel', 0x202226);
    p.box(x - 0.045, y0, BLADE.z0, x + 0.045, y1, BLADE.z1);
    if (near) kit.box(x - 0.012, y1, 0, x + 0.012, y1 + 0.025, BLADE.z1 - 0.05, 0);
  }
  if (near && open(u) && u.look !== 'vacant') {
    goods(p, u, rnd, top);
    outside(p, u, rnd);
  }
}

/** Bulkhead, frames, transom and a door set back from the wall. */
function glazed(p: Pen, u: Unit, head: number, top: number): void {
  const { kit, near, box } = p, { x0, x1, look } = u, [d, w] = u.door, back = -recess(u), bulk = BULK[look];
  const wood = look === 'wood', thin = look === 'glass' ? 0.03 : look === 'wood' ? 0.09 : 0.06;
  const paint = (): void => { kit.use(wood ? 'wood' : look === 'glass' || look === 'alu' || look === 'bright' || look === 'deli' ? 'steel' : 'enamel', u.frame, wood ? { rough: 0.7 } : { metal: look === 'dark' ? 0 : 0.7, rough: 0.5 }); };
  for (const [a, c] of displays(u)) {
    // The bulkhead: tile, stone, painted wood or metal.
    if (look === 'alu' || look === 'deli' || look === 'bright') kit.use('concrete', u.tile, { rough: 0.25 });
    else if (look === 'dark') kit.use('concrete', 0x45423e, { rough: 0.6 });
    else paint();
    box(a, 0, -0.1, c, bulk, 0.04);
    paint();
    box(a, bulk, -0.1, c, bulk + 0.05, 0.07);
    box(a, top - thin, -0.09, c, top, 0.02);
    const panes = Math.max(1, Math.round((c - a) / (look === 'glass' ? 2.4 : 1.35)));
    for (let k = 0; k <= panes; k++) {
      const x = a + ((c - a - thin) * k) / panes;
      box(x, bulk, -0.09, x + thin, top, 0);
    }
    if (near && wood) for (let k = 0; k < panes; k++) {
      // Raised panels under the glass.
      const s = a + ((c - a) * k) / panes + 0.1, e = a + ((c - a) * (k + 1)) / panes - 0.1;
      box(s, 0.12, 0.04, e, bulk - 0.1, 0.06);
      box(s + 0.06, 0.18, 0.06, e - 0.06, bulk - 0.16, 0.075);
    }
    if (near && look === 'alu') {
      kit.use('concrete', 0x202224);
      for (let x = a + 0.2; x < c - 0.05; x += 0.2) box(x, 0.02, 0.04, x + 0.008, bulk - 0.02, 0.043);
      for (let y = 0.2; y < bulk - 0.05; y += 0.2) box(a, y, 0.04, c, y + 0.008, 0.043);
    }
  }
  // The transom over all of it.
  paint();
  box(x0, top, -0.09, x1, top + 0.1, 0.03);
  box(x0, head - 0.06, -0.09, x1, head, 0.03);
  const lights = Math.max(2, Math.round((x1 - x0) / (look === 'wood' ? 0.6 : 1.4)));
  if (look !== 'glass') for (let k = 0; k <= lights; k++) {
    const x = x0 + ((x1 - x0 - 0.04) * k) / lights;
    box(x, top + 0.1, -0.09, x + 0.04, head - 0.06, 0);
  }
  box(x0, 0, -0.1, x0 + thin, head, 0.03);
  box(x1 - thin, 0, -0.1, x1, head, 0.03);
  // The door in its recess, with a floor and returns.
  box(d, 0, back - 0.06, d + 0.07, top, back);
  box(d + w - 0.07, 0, back - 0.06, d + w, top, back);
  box(d, 2.38, back - 0.06, d + w, 2.46, back);
  box(d, top - 0.06, back - 0.06, d + w, top, back);
  box(d + 0.07, 0.03, back - 0.05, d + w - 0.07, wood ? 0.85 : 0.22, back - 0.01);
  if (!near) return;
  kit.use('concrete', u.tile, { rough: 0.5 }).box(d, 0, back, d + w, 0.03, 0.06, 0);
  paint();
  if (back < -0.2) for (const x of [d, d + w - 0.05]) box(x, 0, back, x + 0.05, top, PANE);
  kit.use('zinc', wood || look === 'dark' ? 0xb89a58 : 0xd0d2d2, { metal: 1, rough: 0.3 });
  if (wood || look === 'dark') kit.box(d + w - 0.2, 1, back + 0.01, d + w - 0.16, 1.14, back + 0.07, 0);
  else kit.box(d + 0.12, 1.02, back + 0.03, d + w - 0.12, 1.07, back + 0.07, 0).box(d + 0.13, 1.03, back, d + 0.16, 1.06, back + 0.04, 0).box(d + w - 0.16, 1.03, back, d + w - 0.13, 1.06, back + 0.04, 0);
  if (wood) {
    kit.use('wood', u.frame, { rough: 0.7 }).box(d + 0.18, 0.18, back - 0.01, d + w - 0.18, 0.68, back + 0.01, 0);
  }
}

/** A roll of steel slats down to the ground, with its box above and guides at the sides. */
function shutter(p: Pen, u: Unit, head: number): void {
  const { kit, near, box } = p, tint = [0x8a8e90, 0x777c7e, 0x9a9a94, 0x4a5a52, 0x6a3a30, 0x3a4456][u.seed % 6];
  // Plain paint: the slats are built, since the sheet metal of the city has its ridges upright.
  kit.use('enamel', tint, { metal: 0.3, rough: 1.4, dirt: 0.8 });
  box(u.x0, 0, -0.12, u.x1, head, -0.04);
  kit.use('steel', 0x55585a);
  box(u.x0, head - 0.32, -0.1, u.x1, head, 0.12);
  if (!near) return;
  for (let y = 0.1; y < head - 0.34; y += 0.105) kit.box(u.x0 + 0.06, y, -0.04, u.x1 - 0.06, y + 0.085, -0.022, 0);
  kit.use('steel', 0x3a3c3e).box(u.x0, 0, -0.06, u.x0 + 0.07, head - 0.3, 0.02, 0).box(u.x1 - 0.07, 0, -0.06, u.x1, head - 0.3, 0.02, 0).box(u.x0 + 0.06, 0.02, -0.04, u.x1 - 0.06, 0.12, 0.01, 0);
  kit.use('zinc', 0x9a9c9c, { metal: 1 }).box((u.x0 + u.x1) / 2 - 0.08, 0.14, -0.022, (u.x0 + u.x1) / 2 + 0.08, 0.2, 0.01, 0);
}

function garage(p: Pen, u: Unit, head: number): void {
  const { kit, near, box } = p, high = Math.min(3, head);
  const tint = [0x5a6062, 0x2f4a38, 0x7a2e26, 0x2c3a52, 0x9a9890][u.seed % 5];
  kit.use('steel', 0x4a4c4e);
  box(u.x0, high, -0.1, u.x1, head, 0.06);
  kit.use('worn', tint, { rough: 1.1 });
  box(u.x0 + 0.1, 0, -0.14, u.x1 - 0.1, high, -0.08);
  kit.use('concrete', 0x8a8880);
  box(u.x0, 0, -0.1, u.x0 + 0.1, high, 0.06);
  box(u.x1 - 0.1, 0, -0.1, u.x1, high, 0.06);
  if (!near) return;
  kit.use('worn', tint, { rough: 1.1 });
  for (let y = 0.05; y < high - 0.08; y += 0.16) kit.box(u.x0 + 0.1, y, -0.08, u.x1 - 0.1, y + 0.13, -0.065, 0);
  kit.use('enamel', 0x11161a, { rough: 0.1 });
  for (let x = u.x0 + 0.35; x < u.x1 - 0.7; x += 0.75) kit.box(x, 1.85, -0.065, x + 0.45, 2.1, -0.055, 0);
  // Yellow posts keep cars off the jambs.
  kit.use('enamel', 0xd8a818);
  for (const x of [u.x0 + 0.16, u.x1 - 0.16]) kit.spin([[0.07, 0], [0.07, 0.85], [0, 0.9]], x, 0, 0.18, 8);
}

/** Church, school and office: doors and plain windows in the house's own wall, without any sign. */
function plainFront(p: Pen, h: IslandHouse, u: Unit, head: number): void {
  const { kit, near, box } = p, mid = (u.x0 + u.x1) / 2, wide = Math.min(2, u.x1 - u.x0 - 0.2), church = u.shop?.trade === 'church';
  kit.use(h.year < 1945 ? 'concrete' : 'zinc', h.year < 1945 ? 0xada490 : 0x6a6e70);
  box(u.x0, 0, -0.1, mid - wide / 2, head, 0.04);
  box(mid + wide / 2, 0, -0.1, u.x1, head, 0.04);
  box(mid - wide / 2, 2.75, -0.1, mid + wide / 2, head, 0.04);
  kit.use(church ? 'wood' : 'enamel', church ? 0x5a2418 : [0x1c2a34, 0x2a2c2e, 0x3a2a1c][u.seed % 3], { rough: 0.6 });
  box(mid - wide / 2, 0, -0.24, mid + wide / 2, 2.75, -0.18);
  if (!near) return;
  kit.use('enamel', 0x12181c, { rough: 0.1 });
  if (!church) for (const s of [-1, 1]) kit.box(mid + s * 0.12, 0.9, -0.18, mid + (s * wide) / 2 - s * 0.12, 2.15, -0.17, 0);
  kit.box(mid - wide / 2 + 0.1, 2.35, -0.18, mid + wide / 2 - 0.1, 2.65, -0.17, 0);
  kit.use('zinc', 0xb89a58, { metal: 1, rough: 0.4 }).box(mid - 0.012, 0, -0.18, mid + 0.012, 2.25, -0.16, 0);
  for (const s of [-1, 1]) kit.box(mid + s * 0.07, 0.95, -0.18, mid + s * 0.09, 1.25, -0.12, 0);
  // Windows with bars on what is left at the sides.
  for (const [a, c] of [[u.x0, mid - wide / 2], [mid + wide / 2, u.x1]]) {
    for (let x = a + 0.35; x + 0.9 <= c - 0.2; x += 1.4) {
      kit.use('enamel', 0x161c20, { rough: 0.1 }).box(x, 1.1, 0.04, x + 0.9, 2.65, 0.05, 0);
      kit.use('steel', 0x222426);
      for (let k = 0; k <= 5; k++) kit.box(x + k * 0.178, 1.1, 0.06, x + k * 0.178 + 0.015, 2.65, 0.075, 0);
      kit.use('concrete', 0xb4ab96).box(x - 0.08, 1, 0.04, x + 0.98, 1.1, 0.12, 0).box(x - 0.08, 2.65, 0.04, x + 0.98, 2.8, 0.1, 0);
    }
  }
}

function awning({ kit, near }: Pen, u: Unit, band0: number): void {
  const [cloth, stripe] = u.awning!, a = u.x0 - 0.05, c = u.x1 + 0.05;
  const y1 = band0 + AWNING.high, y0 = y1 - AWNING.drop, z = AWNING.out, f = y0 - AWNING.flap;
  const many = near && stripe !== null ? Math.max(3, Math.round((c - a) / 0.22)) | 1 : 1;
  for (let k = 0; k < many; k++) {
    const p = a + ((c - a) * k) / many, q = a + ((c - a) * (k + 1)) / many;
    kit.use('polymer', stripe !== null && k % 2 ? stripe : cloth, { rough: 2.2 });
    flat(kit, [p, y0, z], [q, y0, z], [q, y1, 0.06], [p, y1, 0.06]);
    flat(kit, [p, f, z], [q, f, z], [q, y0, z], [p, y0, z]);
    if (!near) continue;
    // Its underside and the back of the flap.
    flat(kit, [p, y1 - 0.012, 0.06], [q, y1 - 0.012, 0.06], [q, y0 - 0.012, z - 0.01], [p, y0 - 0.012, z - 0.01]);
    flat(kit, [q, f, z - 0.006], [p, f, z - 0.006], [p, y0, z - 0.006], [q, y0, z - 0.006]);
  }
  kit.use('polymer', cloth, { rough: 2.2 });
  for (const x of [a, c]) {
    const left = x === a;
    const tri: P3[] = [[x, y0, 0.06], [x, y0, z], [x, y1, 0.06]];
    flat(kit, ...(left ? tri : tri.toReversed()));
    flat(kit, ...(left ? tri.toReversed() : tri));
  }
  if (!near) return;
  kit.use('steel', 0x2a2c2e);
  for (const x of [a + 0.02, c - 0.02]) kit.tube([[x, y0 - 0.01, 0.06], [x, y0 - 0.01, z - 0.02], [x, y1 - 0.02, 0.06]], 0.014, 4, 0, false);
  kit.tube([[a + 0.02, y0 - 0.01, z - 0.02], [c - 0.02, y0 - 0.01, z - 0.02]], 0.014, 4, 0, false);
}

/** What one sees through the glass, on the floor and on the walls of a room 1.4 m deep. */
function goods({ kit }: Pen, u: Unit, rnd: () => number, top: number): void {
  const a = u.x0 + 0.08, c = u.x1 - 0.08, wide = c - a, [d, dw] = u.door, z = -DEEP, bulk = BULK[u.look];
  const pick = <T>(l: readonly T[]): T => l[Math.floor(rnd() * l.length)];
  const item = (tint: number, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, glow = 0): void => solid(kit.use('polymer', tint, { rough: 1.5, glow }), x0, y0, z0, x1, y1, z1);
  /** Where a thing as wide as `w` can stand in a window, clear of the door. */
  const spots = (w: number, gap: number): number[] => displays(u).flatMap(([p, q]) => Array.from({ length: Math.max(0, Math.floor((q - p - 0.1) / (w + gap))) }, (_, k) => p + 0.1 + k * (w + gap)));
  const shelves = (from: number, count: number, step: number, deep: number, ware: () => [wide: number, high: number, tint: number]): void => {
    for (let j = 0; j < count; j++) {
      const y = from + j * step;
      item(0x4a3a2a, a, y - 0.03, z, c, y, z + deep);
      for (let x = a + 0.03; x < c - 0.1;) {
        const [w, h, tint] = ware();
        item(tint, x, y, z + 0.03, Math.min(c, x + w), y + h, z + deep - 0.03);
        x += w + 0.02 + (rnd() < 0.12 ? 0.18 : 0);
      }
    }
  };
  /** A ledge in the window to set things out on. */
  const ledge = (ware: (x: number, y: number) => void, w: number): void => {
    for (const [p, q] of displays(u)) item(0xcfc4ac, p + 0.08, bulk - 0.02, -0.55, q - 0.08, bulk + 0.02, -0.14);
    for (const x of spots(w, 0.22)) ware(x, bulk + 0.02);
  };
  if (u.stock === 'shelves') {
    shelves(0.55, 4, 0.46, 0.3, () => [0.1 + rnd() * 0.14, 0.14 + rnd() * 0.22, pick(GOODS)]);
    ledge((x, y) => {
      item(pick(GOODS), x, y, -0.45, x + 0.2, y + 0.15 + rnd() * 0.3, -0.25);
      item(pick(GOODS), x + 0.04, y, -0.3, x + 0.28, y + 0.08, -0.18);
    }, 0.28);
  } else if (u.stock === 'bread') {
    shelves(0.9, 3, 0.4, 0.32, () => [0.24, 0.1 + rnd() * 0.05, pick([0xb8803a, 0x9a6428, 0xd8a858])]);
    ledge((x, y) => { for (let k = 0; k < 3; k++) item(pick([0xc08838, 0x96602a]), x + k * 0.09, y, -0.42 + k * 0.08, x + k * 0.09 + 0.2, y + 0.09, -0.3 + k * 0.08); }, 0.4);
  } else if (u.stock === 'bottles') {
    shelves(1.15, 3, 0.4, 0.18, () => [0.07, 0.22 + rnd() * 0.08, pick([0x2f6a3a, 0x8a4a18, 0xd8d8d0, 0x7a1c1c, 0xc8a030])]);
    item(0x3a2216, a, 0, -1.0, c, 1.05, -0.75);
    item(0x8a6a40, a, 1.05, -1.02, c, 1.1, -0.68);
    for (let x = a + 0.35; x < c - 0.3; x += 0.6) {
      item(0x141414, x - 0.02, 0, -0.5, x + 0.02, 0.72, -0.46);
      item(0x7a2a1c, x - 0.17, 0.72, -0.65, x + 0.17, 0.8, -0.31);
    }
    for (let x = a + 0.5; x < c - 0.3; x += 1.1) item(0xffb860, x - 0.08, top - 0.35, -0.9, x + 0.08, top - 0.18, -0.74, 2.2);
  } else if (u.stock === 'clothes') {
    // A rail of coats along the back, and figures in the window.
    item(0x9a9c9c, a, 1.72, z + 0.3, c, 1.75, z + 0.33);
    for (let x = a + 0.05; x < c - 0.12; x += 0.09 + rnd() * 0.05) item(pick(GOODS), x, 0.75 + rnd() * 0.3, z + 0.1, x + 0.06, 1.7, z + 0.52);
    for (const x of spots(0.5, 0.55)) {
      const tint = pick(GOODS), mid = x + 0.25, y = bulk;
      item(0x2a2622, mid - 0.28, y - 0.02, -0.6, mid + 0.28, y + 0.04, -0.15);
      item(pick([0x22262e, 0x3a3028, 0x8a8070]), mid - 0.13, y + 0.04, -0.43, mid + 0.13, y + 0.8, -0.3);
      kit.use('polymer', tint, { rough: 1.8 }).spin([[0, 0], [0.16, 0.02], [0.13, 0.25], [0.21, 0.5], [0.19, 0.62], [0.06, 0.68], [0.05, 0.74], [0, 0.75]], mid, y + 0.72, -0.36, 8);
      kit.use('polymer', 0xd8c8b4).spin([[0, 0], [0.07, 0.05], [0.09, 0.14], [0.06, 0.22], [0, 0.24]], mid, y + 1.47, -0.36, 8);
    }
  } else if (u.stock === 'cases') {
    for (const x of spots(0.6, 0.2)) {
      item(0x2a1c14, x, 0, -0.6, x + 0.6, bulk + 0.35, -0.2);
      item(0xf0e8d8, x + 0.04, bulk + 0.35, -0.56, x + 0.56, bulk + 0.38, -0.24, 1.1);
      for (let k = 0; k < 5; k++) item(pick([0xd8b050, 0xd8dce0, 0x8a2a3a]), x + 0.08 + k * 0.1, bulk + 0.38, -0.42, x + 0.13 + k * 0.1, bulk + 0.43, -0.37);
    }
    shelves(1.3, 2, 0.45, 0.2, () => [0.14, 0.12 + rnd() * 0.16, pick(GOODS)]);
  } else if (u.stock === 'tables' || u.stock === 'counter') {
    // A counter at the back under its boards, and tables at the window.
    item(0x4a3222, a, 0, z + 0.25, a + wide * 0.6, 1.05, z + 0.55);
    item(0xc8b898, a, 1.05, z + 0.22, a + wide * 0.6, 1.1, z + 0.6);
    if (u.stock === 'counter') {
      for (let x = a + 0.1; x < c - 0.7; x += 0.8) {
        item(0x16181a, x, 1.9, z, x + 0.7, 2.4, z + 0.04);
        for (let k = 0; k < 4; k++) item(0xf0e8d0, x + 0.07, 1.98 + k * 0.1, z + 0.04, x + 0.25 + rnd() * 0.38, 2.01 + k * 0.1, z + 0.045, 0.8);
      }
      for (let x = a + 0.15; x < a + wide * 0.6 - 0.15; x += 0.28) item(pick(GOODS), x, 1.1, z + 0.35, x + 0.14, 1.2 + rnd() * 0.25, z + 0.48);
    } else {
      // One shelf of bottles, and pictures on the wall.
      item(0x4a3a2a, a, 1.52, z, a + wide * 0.6, 1.55, z + 0.18);
      for (let x = a + 0.1; x < a + wide * 0.6 - 0.1; x += 0.13 + rnd() * 0.08) item(pick([0x2f5a30, 0x6a3a14, 0xb8b4a8, 0x5a1616]), x, 1.55, z + 0.06, x + 0.06, 1.76 + rnd() * 0.1, z + 0.12);
      for (let x = a + wide * 0.68; x < c - 0.5; x += 0.7) {
        item(0x1a1410, x, 1.35, z, x + 0.5, 2, z + 0.03);
        item(pick(GOODS), x + 0.06, 1.41, z + 0.03, x + 0.44, 1.94, z + 0.035);
      }
    }
    for (const x of spots(0.65, 0.35)) {
      const m = x + 0.32, cloth = pick([0xe8e4da, 0x8a2a22, 0x3a2a1c, 0x2a3a30]);
      item(0x18181a, m - 0.02, 0, -0.56, m + 0.02, 0.72, -0.52);
      item(cloth, m - 0.3, 0.72, -0.82, m + 0.3, 0.77, -0.26);
      item(0xf4f0e4, m - 0.16, 0.77, -0.6, m - 0.04, 0.79, -0.48);
      item(0x8ab0b8, m + 0.08, 0.77, -0.5, m + 0.13, 0.9, -0.45);
      for (const s of [-1, 1]) {
        item(0x5a3a22, m + s * 0.33 - 0.15, 0.42, -0.72, m + s * 0.33 + 0.15, 0.47, -0.4);
        item(0x5a3a22, m + s * 0.47 - 0.025, 0.47, -0.72, m + s * 0.47 + 0.025, 0.95, -0.4);
        item(0x2a1a10, m + s * 0.33 - 0.02, 0, -0.58, m + s * 0.33 + 0.02, 0.42, -0.54);
      }
      item(0x111111, m - 0.005, top - 0.35, -0.55, m + 0.005, top, -0.54);
      item(0xffc070, m - 0.12, top - 0.55, -0.66, m + 0.12, top - 0.35, -0.42, 2);
    }
  } else if (u.stock === 'salon') {
    for (let x = a + 0.15; x < c - 0.6; x += 1.05) {
      item(0x8a6a40, x, 0.75, z, x + 0.65, 2.1, z + 0.04);
      item(0xc8d8e0, x + 0.05, 0.8, z + 0.04, x + 0.6, 2.05, z + 0.05, 0.55);
      item(0xd8d2c4, x, 0.72, z, x + 0.65, 0.76, z + 0.25);
      item(0x181818, x + 0.27, 0, z + 0.55, x + 0.38, 0.45, z + 0.65);
      item(pick([0x1a1a1c, 0x6a1c20, 0x2a2a30]), x + 0.1, 0.45, z + 0.4, x + 0.55, 0.6, z + 0.82);
      item(0x1a1a1c, x + 0.13, 0.6, z + 0.74, x + 0.52, 1.2, z + 0.84);
    }
    ledge((x, y) => { item(pick(GOODS), x, y, -0.35, x + 0.08, y + 0.2, -0.27); item(pick(GOODS), x + 0.12, y, -0.35, x + 0.2, y + 0.15, -0.27); }, 0.3);
  } else if (u.stock === 'washers') {
    for (let x = a + 0.05; x < c - 0.7 && x < a + 5; x += 0.72) for (const y of [0.15, 1.05]) {
      item(0xd8dcde, x, y, z, x + 0.68, y + 0.86, z + 0.55);
      item(0x8a9096, x + 0.04, y + 0.68, z + 0.55, x + 0.64, y + 0.82, z + 0.565);
      kit.use('steel', 0xaab0b4, { metal: 1, rough: 0.3 }).tube([[x + 0.34, y + 0.38, z + 0.55], [x + 0.34, y + 0.38, z + 0.6]], 0.25, 8, 0, false);
      kit.use('enamel', 0x0e1418, { rough: 0.1 }).tube([[x + 0.34, y + 0.38, z + 0.56], [x + 0.34, y + 0.38, z + 0.61]], 0.19, 8, 0);
    }
    for (const x of spots(0.9, 0.4)) {
      item(0xe8a030, x, 0.45, -0.6, x + 0.9, 0.5, -0.22);
      for (const s of [0.06, 0.8]) item(0x8a8e92, x + s, 0, -0.45, x + s + 0.04, 0.45, -0.4);
    }
  } else if (u.stock === 'gym') {
    item(0x22252a, a, 0, z, c, 0.06, -0.15);
    for (const x of spots(0.7, 0.35)) {
      item(0x14161a, x, 0.06, -1.0, x + 0.7, 0.24, -0.3);
      item(0x55585e, x + 0.05, 0.24, -0.9, x + 0.1, 1.25, -0.82);
      item(0x55585e, x + 0.6, 0.24, -0.9, x + 0.65, 1.25, -0.82);
      item(0x1a1c20, x + 0.05, 1.2, -0.95, x + 0.65, 1.38, -0.82);
      item(0xe04020, x + 0.28, 1.25, -0.82, x + 0.42, 1.33, -0.81, 1.2);
    }
    item(0xc8d8e0, a + 0.2, 0.4, z, c - 0.2, 2.3, z + 0.03, 0.4);
  } else if (u.stock === 'art') {
    for (let x = a + 0.3; x < c - 0.8;) {
      const w = 0.5 + rnd() * 0.8, h = 0.5 + rnd() * 0.8, y = 1.55 - h / 2;
      item(0x1a1816, x, y, z, Math.min(c, x + w), y + h, z + 0.04);
      item(pick(GOODS), x + 0.05, y + 0.05, z + 0.04, Math.min(c, x + w) - 0.05, y + h - 0.05, z + 0.045, 0.5);
      item(pick(GOODS), x + 0.12, y + 0.12, z + 0.045, x + w * (0.35 + rnd() * 0.4), y + h * (0.4 + rnd() * 0.4), z + 0.05, 0.6);
      x += w + 0.45;
    }
    for (const x of spots(0.35, 1.2)) {
      item(0xeeeae2, x, 0, -0.75, x + 0.35, 0.9, -0.4);
      kit.use('polymer', pick(GOODS), { rough: 0.4 }).spin([[0, 0], [0.12, 0.03], [0.05, 0.2], [0.13, 0.35], [0, 0.48]], x + 0.17, 0.9, -0.57, 8);
    }
  } else if (u.stock === 'flowers') {
    shelves(0.9, 3, 0.5, 0.28, () => [0.18, 0.18 + rnd() * 0.16, pick([0x3a6a2a, 0x4a7a32, 0xc83a5a, 0xe8c030])]);
    for (const x of spots(0.3, 0.1)) bucket(kit, x + 0.15, bulk, -0.35, rnd);
  }
  // A little light on the sill where the door is not.
  if (u.look === 'bright') for (let x = a + 0.2; x < c - 0.6; x += 1.3) if (x + 0.8 < d || x > d + dw) item(0xffffff, x, top - 0.03, -0.5, x + 0.8, top, -0.38, 2.4);
}

/** A bucket of cut flowers. */
function bucket(kit: Kit, x: number, y: number, z: number, rnd: () => number): void {
  kit.use('zinc', 0x8a9094, { metal: 0.6 }).spin([[0, 0], [0.09, 0], [0.12, 0.28], [0.1, 0.28]], x, y, z, 8);
  const head = [0xd8305a, 0xe8b020, 0xe8e4dc, 0x9a48b0, 0xe86020, 0xc81c24][Math.floor(rnd() * 6)];
  for (let k = 0; k < 6; k++) {
    const dx = (rnd() - 0.5) * 0.22, dz = (rnd() - 0.5) * 0.22, h = 0.34 + rnd() * 0.18;
    solid(kit.use('polymer', 0x3a6a2a, { rough: 2 }), x + dx - 0.012, y + 0.2, z + dz - 0.012, x + dx + 0.012, y + h, z + dz + 0.012);
    solid(kit.use('polymer', head, { rough: 2 }), x + dx - 0.045, y + h, z + dz - 0.045, x + dx + 0.045, y + h + 0.07, z + dz + 0.045);
  }
}

/** What stands out on the sidewalk: fruit on tiers before a grocer, buckets before a florist, a menu by a restaurant's door. */
function outside({ kit }: Pen, u: Unit, rnd: () => number): void {
  const trade = u.shop!.trade, [d, w] = u.door;
  if (u.look === 'deli' && trade !== 'butcher') for (const [a, c] of displays(u)) {
    if (c - a < 0.9) continue;
    const crates = Math.min(5, Math.floor((c - a - 0.1) / 0.52));
    for (let k = 0; k < crates; k++) {
      const x = a + 0.05 + k * ((c - a - 0.1) / crates), wide = (c - a - 0.1) / crates - 0.04;
      for (const [y, z] of [[0.72, 0.12], [0.5, 0.42]] as const) {
        kit.use('wood', 0x8a6a40, { rough: 1.6 }).box(x, y - 0.14, z, x + wide, y, z + 0.28, 0);
        const fruit = FRUIT[Math.floor(rnd() * FRUIT.length)], cols = Math.floor(wide / 0.1);
        for (let i = 0; i < cols; i++) for (let j = 0; j < 2; j++) {
          const px = x + 0.02 + i * 0.1 + rnd() * 0.015, pz = z + 0.035 + j * 0.12 + rnd() * 0.02;
          solid(kit.use('polymer', fruit, { rough: 0.6 }), px, y, pz, px + 0.08, y + 0.05 + rnd() * 0.04, pz + 0.085);
        }
      }
    }
    kit.use('steel', 0x3a3c3e);
    for (const x of [a + 0.08, c - 0.1]) kit.box(x, 0, 0.14, x + 0.025, 0.58, 0.165, 0).box(x, 0, 0.62, x + 0.025, 0.36, 0.645, 0);
    kit.use('polymer', 0x2f5a30, { rough: 2 }).box(a + 0.05, 0.18, 0.69, c - 0.05, 0.36, 0.71, 0);
  }
  if (trade === 'florist' || (trade === 'grocer' && rnd() < 0.5)) for (const [a, c] of displays(u)) for (let x = a + 0.2; x < c - 0.15 && x < a + 2.4; x += 0.42) {
    bucket(kit, x, 0, 0.9, rnd);
    if (trade === 'florist' && rnd() < 0.6) bucket(kit, x + 0.1, 0.26, 0.2, rnd);
  }
  if ((u.look === 'dark' || u.look === 'wood') && u.stock === 'tables') {
    const x = d > u.x0 + 0.5 ? d - 0.42 : d + w + 0.06;
    if (x > u.x0 && x + 0.36 < u.x1) {
      kit.use('wood', 0x1c1410).box(x, 1.15, 0.03, x + 0.36, 1.7, 0.09, 0);
      kit.use('polymer', 0xfff4dc, { glow: 0.7 }).box(x + 0.04, 1.2, 0.09, x + 0.32, 1.65, 0.095, 0);
      kit.use('polymer', 0x2a2620);
      for (let k = 0; k < 6; k++) kit.box(x + 0.08, 1.26 + k * 0.062, 0.096, x + 0.16 + rnd() * 0.13, 1.275 + k * 0.062, 0.097, 0);
    }
  }
}
