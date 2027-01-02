import { frontsOf, shopsOf, stairsOf, units, type House, type Mile } from '../../content/mile/index.ts';
import { facadeOf } from '../../content/city/index.ts';
import { onFront, type Front } from './common.ts';
import { entry } from './district.ts';
import { along, doorstep, STREET_WALL } from './doorsteps.ts';
import { cooler, posters, side } from './night.ts';
import { hang, lerp, Shape, type Paint } from './shape.ts';
import { shopfront, shuttered } from './shopfront.ts';

const STEEL: Paint = { mat: 'steel', color: 0x6d7074 };
const DARK: Paint = { mat: 'steel', color: 0x2b2d30 };
const FIN: Paint = { mat: 'steel', color: 0x24262a };
const CABLE: Paint = { mat: 'rubber', color: 0x141516 };
const WALL: Record<House['quarter'], readonly number[]> = { money: [0x5a5c60], homes: [0x6a655c, 0x5c6460, 0x6b5f54], old: [0x6e6252, 0x5c5a52, 0x6a5148], works: [0x565a5c, 0x5f5a50] };
/** How high the shops are that the towers' own walls leave room for. */
const HIGH = 4.1;

/** What one front of a house has at street level. The same house always has the same. */
export function streetFront(h: House, i: number, plan?: Mile): Shape {
  const s = new Shape(`mile ${h.seed} ${i}`);
  const r = s.rng;
  const [x, z, turn, long] = frontsOf(h)[i];
  const f: Front = { name: 'mile', at: [x, 0, z], turn, long, foot: HIGH, top: h.top };
  if (h.sides[i] === 'alley') {
    s.put([x, 0, z], [0, turn, 0], 1, () => side(s, long, Math.min(h.top, 13), h.seed % 3));
    onFront(s, f, () => {
      // A lamp in a cage over the back door, which every alley has.
      const at = long * r.range(0.3, 0.7);
      s.box(at - 0.5, 0, 0, at + 0.5, 2.15, 0.06, { mat: 'rust', color: 0x4c443c }, 0.015);
      s.box(at - 0.12, 2.5, 0, at + 0.12, 2.7, 0.2, DARK, 0.02);
      s.box(at - 0.09, 2.48, 0.03, at + 0.09, 2.5, 0.17, { mat: 'neon', color: [0xffc890, 0xe6efff, 0xffb46a][h.seed % 3] }, 0.004);
    });
    return s;
  }
  if (h.quarter === 'money' && h.seed % 5 < (h.look ? 2 : 3)) {
    lobby(s, f, h.seed + i);
    return s;
  }
  const own = facadeOf(h);
  onFront(s, f, () => {
    const tone = WALL[h.quarter];
    s.box(0, 0, 0, long, HIGH, 0.03, own ? { mat: STREET_WALL[own.how.make], color: own.how.make === 'iron' ? own.paint : own.wall } : { mat: 'concrete', color: tone[(h.seed + i) % tone.length] }, 0);
  });
  const shops = (shopsOf(plan).get(h.seed) ?? []).filter((k) => k.side === i && k.floor === 0);
  const stairs = new Set(stairsOf(h, long));
  onFront(s, f, () => {
    const n = units(long), w = long / n;
    const out = 0.03;
    for (let k = 0; k < n; k++) s.put([(k + 0.5) * w, 0, out], [0, 0, 0], 1, () => {
      const seed = h.seed * 5 + i + k * 3;
      const shop = shops.find((o) => Math.abs(o.along - (k + 0.5) * w) < 0.1);
      if (shop?.open) shopfront(s, shop, Math.min(w - 0.35, 3.2));
      else if (shop) {
        shuttered(s, shop, Math.min(w - 0.35, 3.2));
        if (r.next() < 0.5) s.put([r.range(-0.9, 0.9), 4.2, 0], [0, 0, 0], 1, () => cooler(s, r.next()));
      } else if (own) doorstep(s, own.how.make, w, seed, stairs.has(k) || n === 1, own.paint);
      else if (stairs.has(k)) {
        s.put([-0.5, 0, 0], [0, 0, 0], 1, () => entry(s, seed));
        posters(s, [1.15, 1.65, 0.01], 0, 1, seed);
      } else {
        posters(s, [0, 1.7, 0.01], 0, 1 + (seed % 3), seed);
        s.put([-1.3, 0, 0], [0, 0, 0], 1, () => s.thing('downpipe'));
        for (const x of [-0.6, 0.7]) s.put([x, 3, 0], [0, 0, 0], 1, () => cooler(s, r.next()));
      }
    });
    if (own) along(s, own.how.make, long, n, HIGH, own.wall, own.paint);
    // A band of concrete where the houses begin.
    else s.box(0, 3.4, out, long, 3.58, 0.19, { mat: 'concrete', color: 0x6a6a68 }, 0.02);
    for (let k = 0; k < 3; k++) {
      let at = 0;
      while (at < long - 0.5) {
        const to = Math.min(long, at + r.range(2.2, 4.4));
        s.tube(hang([at, 3.75 + k * 0.06, 0.1 + k * 0.02], [to, 3.75 + k * 0.06 + r.range(-0.05, 0.05), 0.1 + k * 0.02], r.range(0.05, 0.28), 6), 0.013, CABLE, 4);
        at = to;
      }
    }
  });
  return s;
}

/** The glass hall of a firm: black fins, a canopy with lines of light under it, and steel doors. */
function lobby(s: Shape, f: Front, seed: number): void {
  const { long } = f;
  onFront(s, f, () => {
    const n = Math.max(2, Math.round(long / 3.5));
    for (let i = 0; i <= n; i++) s.box((i * long) / n - 0.05, 0, 0, (i * long) / n + 0.05, HIGH, 0.34, FIN, 0.012);
    s.box(0, 0, 0, long, 0.3, 0.1, { mat: 'concrete', color: 0x3c3e42 }, 0.01);
    const w = Math.min(6, long * 0.5), at = ((Math.round(n / 2) - 0.5) * long) / n;
    s.box(at - w / 2, 3, 0, at + w / 2, 3.22, 2, FIN, 0.03);
    const tint = [0xc9dcff, 0xffe2b4, 0xe6f2ff][seed % 3];
    for (const z of [0.5, 1, 1.5]) s.box(at - w / 2 + 0.3, 2.985, z - 0.03, at + w / 2 - 0.3, 3.002, z + 0.03, { mat: 'neon', color: tint }, 0.004);
    for (const k of [-1, 1]) s.box(at + (k < 0 ? -1.1 : 0.03), 0.04, 0.05, at + (k < 0 ? -0.03 : 1.1), 2.5, 0.09, { mat: 'steel', color: 0x777b7e }, 0.006);
    for (const k of [-0.16, 0.16]) s.tube([[at + k, 0.8, 0.13], [at + k, 1.7, 0.13]], 0.016, STEEL, 6);
    // Names of firms in thin light, and a mat.
    s.grid(1, 1, (u, v) => [lerp(at - w * 0.4, at + w * 0.4, u), lerp(3.28, 3.7, v), 1.9], { mat: 'rubber', color: 0x0c0c0d }, () => [0, 0, -9]);
    s.box(at - 1.2, 0, 0.1, at + 1.2, 0.015, 1.5, { mat: 'rubber', color: 0x111112 }, 0.004);
  });
}
