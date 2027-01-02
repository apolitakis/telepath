import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import type { About } from '../../src/landmarks/file.ts';
import { DISTRICT_LANDMARKS, LANDMARKS } from '../../src/landmarks/landmarks.ts';
import { opened } from '../../src/landmarks/pack.ts';
import { lotFile } from './lot-file.ts';

/**
 * What the rules of the game know of a landmark: upright boxes. Its surfaces are put into small cubes, a body walks and flies through all of them
 * from outside, and wherever it can't get is solid. So gaps too small for anybody are closed, and rooms without a way in don't exist.
 * node tools/landmarks/boxes.ts loop crown
 */
const C = 0.25;
/** A body, in cubes: one to each side of its middle, and seven high. */
const TALL = 7;
/** Steps of what isn't level. A tower that turns has a wall of its own at every height, so its steps are larger: 1 m there is 20 cm to the side. */
const STEPS: Record<string, number> = { twist: 1, ship: 1, sail: 2, willow: 1 };
/** How far a tower leans out over the streets beside its block. */
const REACH: Record<string, number> = { ship: 26 };
/** How far walls stand out from their glass, so that one meets the steel and the brick and not the pane behind them. */
const OUT: Record<string, number> = { loop: 0.62, crown: 0.45, halo: 0.45, twist: 0.3, hung: 0.85, rooms: 0.01 };
/** Panes at least this high are walls too, and stand behind the same steel. Those of an escalator aren't. */
const PANES: Record<string, number> = { loop: 4.2, hung: 3.5 };
/** Stairs in cages and lifts in lattice, which nobody can enter above the ground, as the blocks they fill. */
const FILLED: Record<string, readonly (readonly number[])[]> = {
  hung: [[-18, 144], [0, 176], [18, 112]].flatMap(([mid, top]) => [[27.6, 3.8, mid - 7.4, 32.8, top, mid + 7.6], [-32.8, 3.8, mid - 7.6, -27.6, top, mid + 7.4]]),
};
/** Where a tower is open steelwork: between these heights, walls are as fine as half a meter. */
const COARSE: Record<string, readonly (readonly [from: number, to: number])[]> = { well: [[13, 56], [70, 99.5], [113, 139.75], [153, 177]], hung: [[62, 190]], ship: [[14, 183]], sail: [[12, 174]], forest: [[6, 51], [58, 87], [95, 144]], toll: [[2, 24]], pair: [[14, 98], [116, 282]], willow: [[12, 104], [152, 238], [256, 346]] };
/** Things of many small pieces, as a few blocks. */
const PLAIN: Record<string, readonly (readonly number[])[]> = { crane: [[-1.4, 0, -1.4, 1.4, 1.6, 1.4], [-0.9, 1.6, -0.6, 0.9, 4.6, 2.1]], desk: [[-0.9, 0, -0.4, 0.9, 0.78, 0.4]] };
/** Parts that give way, revolving doors among them, and those that are only a stem for whoever walks into them. */
const SOFT = /grass|tuft|leaf|wash|lantern|car|bush|flood|spot|tube|palm|reed|green|fern|hedge|glow|rod|drum|^up$/, STEM = /tree|willow|maple|pine|birch|^red$/;
/** Steel in front of glass, which the wall already reaches, and water. The belts of an escalator are left out everywhere, or nobody fits between them. */
const SKIN = new Set(['net', 'glazing', 'pool', 'basin', 'wires']);

for (const id of process.argv.slice(2)) {
  const l = [...LANDMARKS, ...DISTRICT_LANDMARKS].find((q) => q.id === id)!;
  const { about, lists } = await opened<About>(new Uint8Array(readFileSync(`art/landmarks/${id}.ktx2`)).buffer);
  const [ex, ez] = [l.half[0] + (REACH[id] ?? 2), l.half[1] + 2];
  const [nx, ny, nz] = [Math.ceil((ex * 2) / C), Math.ceil((l.high + 6) / C), Math.ceil((ez * 2) / C)];
  /** 0 is free. Anything else is solid, and says how high in this cube its highest surface is. */
  const full = new Uint8Array(nx * ny * nz);
  const dot = (x: number, y: number, z: number): void => {
    if (y < 0.06) return;
    const [a, b, c] = [Math.floor((x + ex) / C), Math.floor(y / C), Math.floor((z + ez) / C)];
    if (a < 0 || b < 0 || c < 0 || a >= nx || b >= ny || c >= nz) return;
    const k = b + ny * (a + nx * c), h = 1 + Math.round((y / C - b) * 250);
    if (h > full[k]) full[k] = h;
  };
  type V = readonly [number, number, number];
  /** What one can stand on, as it is in the very middle of each column, in meters. */
  const tops = new Map<number, number>();
  const tri = (p: V, q: V, r: V, out = 0, n: V = [0, 0, 0]): void => {
    const turn = (q[0] - p[0]) * (r[2] - p[2]) - (r[0] - p[0]) * (q[2] - p[2]);
    const [lx, lz] = [(q[1] - p[1]) * (r[2] - p[2]) - (q[2] - p[2]) * (r[1] - p[1]), (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])];
    if (Math.abs(turn) > 1e-7 && Math.hypot(lx, lz) < Math.abs(turn) * 1.02) {
      const [a0, a1] = [Math.min(p[0], q[0], r[0]), Math.max(p[0], q[0], r[0])].map((v) => (v + ex) / C - 0.5), [c0, c1] = [Math.min(p[2], q[2], r[2]), Math.max(p[2], q[2], r[2])].map((v) => (v + ez) / C - 0.5);
      for (let c = Math.max(0, Math.ceil(c0)); c <= Math.min(nz - 1, c1); c++) for (let a = Math.max(0, Math.ceil(a0)); a <= Math.min(nx - 1, a1); a++) {
        const [x, z] = [(a + 0.5) * C - ex, (c + 0.5) * C - ez];
        const v = ((x - p[0]) * (r[2] - p[2]) - (r[0] - p[0]) * (z - p[2])) / turn, w = ((q[0] - p[0]) * (z - p[2]) - (x - p[0]) * (q[2] - p[2])) / turn;
        if (v < -1e-6 || w < -1e-6 || v + w > 1 + 1e-6) continue;
        const y = p[1] + v * (q[1] - p[1]) + w * (r[1] - p[1]), b = Math.floor(y / C);
        if (y < 0.06 || b >= ny) continue;
        const k = b + ny * (a + nx * c);
        tops.set(k, Math.max(tops.get(k) ?? 0, y));
      }
    }
    const long = Math.max(Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), Math.hypot(r[0] - p[0], r[1] - p[1], r[2] - p[2]), Math.hypot(r[0] - q[0], r[1] - q[1], r[2] - q[2]));
    const many = Math.max(1, Math.ceil(long / 0.17));
    for (let i = 0; i <= many; i++) for (let j = 0; j <= many - i; j++) {
      const [u, v] = [i / many, j / many], w = 1 - u - v;
      const [x, y, z] = [p[0] * w + q[0] * u + r[0] * v, p[1] * w + q[1] * u + r[1] * v, p[2] * w + q[2] * u + r[2] * v];
      for (let o = 0; o <= out; o += 0.155) dot(x + n[0] * o, y + n[1] * o, z + n[2] * o);
    }
  };
  /** The five sides of a block that one can touch. */
  const block = ([x0, y0, z0, x1, y1, z1]: readonly number[], each: (p: V, q: V, r: V) => void): void => {
    for (const [a, b, c, d] of [[[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]]] as [V, V, V, V][]) { each(a, b, c); each(a, c, d); }
  };
  const mesh = (name: string, each: (p: V, q: V, r: V, n: V) => void): void => {
    const [p, ix, n] = [lists[`${name} p`], lists[`${name} i`], lists[`${name} n`]];
    if (!ix) return;
    const at = (k: number): V => [p[ix[k] * 3] / 2048, p[ix[k] * 3 + 1] / 2048, p[ix[k] * 3 + 2] / 2048];
    for (let k = 0; k < ix.length; k += 3) each(at(k), at(k + 1), at(k + 2), [n[ix[k] * 4] / 127, n[ix[k] * 4 + 1] / 127, n[ix[k] * 4 + 2] / 127]);
  };
  const out = OUT[id] ?? 0, steps = STEPS[id] ?? 0.5;
  /** Where people walk, steps stay small. */
  const stepAt = (y: number): number => COARSE[id]?.every(([y0, y1]) => y < y0 || y > y1) ? 0.5 : steps;
  about.sections.forEach(({ name }, i) => { if (!(out && SKIN.has(name)) && !/belts|strand/.test(name)) mesh(`section${i}`, (p, q, r) => tri(p, q, r)); });
  mesh('panes', (p, q, r, n) => tri(p, q, r, Math.max(p[1], q[1], r[1]) - Math.min(p[1], q[1], r[1]) > (PANES[id] ?? 1e9) && (id !== 'hung' || Math.max(Math.abs(p[0]), Math.abs(p[2])) > 24) ? out : 0, n));
  const [wp, wn, wi] = [lists['windows position'], lists['windows normal'], lists['windows index']];
  if (wi) for (let k = 0; k < wi.length; k += 3) {
    const at = (j: number): V => [wp[wi[j] * 3], wp[wi[j] * 3 + 1], wp[wi[j] * 3 + 2]];
    tri(at(k), at(k + 1), at(k + 2), out, [wn[wi[k] * 3], wn[wi[k] * 3 + 1], wn[wi[k] * 3 + 2]]);
  }
  for (const [x0, y0, z0, x1, y1, z1] of FILLED[id] ?? []) for (let x = x0 + C / 2; x < x1; x += C) for (let z = z0 + C / 2; z < z1; z += C) for (let y = y0 + C / 2; y < y1; y += C) dot(x, y - 1e-3 + C / 2, z);
  // Floors with no way in, as the tower itself draws them at every height.
  const { solid, ramps = [] } = (await import(`./towers/${id}.ts`)) as { solid?: (y: number) => (readonly (readonly [number, number])[])[]; ramps?: readonly ((x: number, z: number) => number | null)[] };
  if (solid) for (let y = C / 2; y < l.high; y += C) for (const ring of solid(y)) {
    const [low, high] = [Math.min(...ring.map((p) => p[1])), Math.max(...ring.map((p) => p[1]))];
    for (let z = (Math.ceil((low + ez) / C) + 0.5) * C - ez; z < high; z += C) {
      const cuts = ring.flatMap((p, i) => { const q = ring[(i + 1) % ring.length]; return p[1] > z === q[1] > z ? [] : [p[0] + ((z - p[1]) / (q[1] - p[1])) * (q[0] - p[0])]; }).toSorted((u, v) => u - v);
      for (let i = 0; i + 1 < cuts.length; i += 2) for (let x = (Math.ceil((cuts[i] + ex) / C) + 0.5) * C - ex; x < cuts[i + 1]; x += C) dot(x, y - 1e-3 + C / 2, z);
    }
  }
  let from = 0;
  about.parts.forEach(({ name, many, far }, i) => {
    const stem = STEM.test(name);
    if (!SOFT.test(name) && !(id === 'hung' && name === 'frame')) for (let k = from; k < from + many; k++) {
      const w = lists.where, to = ([x, y, z]: V): V => [0, 1, 2].map((r) => w[k * 12 + r] * x + w[k * 12 + 3 + r] * y + w[k * 12 + 6 + r] * z + w[k * 12 + 9 + r]) as unknown as V;
      if (PLAIN[name]) { for (const b of PLAIN[name]) block(b, (p, q, r) => tri(to(p), to(q), to(r))); continue; }
      if (stem) { const a: V[] = [[-0.15, 0, 0], [0.15, 0, 0], [0.15, 4, 0], [-0.15, 4, 0]]; tri(to(a[0]), to(a[1]), to(a[2])); tri(to(a[0]), to(a[2]), to(a[3])); continue; }
      const heavy = lists[`part${i} i`].length > 6000 && far === 'own';
      mesh(`part${i}${heavy ? ' far' : ''}`, (p, q, r) => tri(to(p), to(q), to(r)));
    }
    from += many;
  });

  // Stairs and escalators are slopes with room over them. Each column keeps its own height there, so that every step is small enough to walk.
  const slope = new Map<number, number>();
  for (const ramp of ramps) for (let c = 0; c < nz; c++) for (let a = 0; a < nx; a++) {
    const y = ramp((a + 0.5) * C - ex, (c + 0.5) * C - ez);
    if (y === null) continue;
    const of = ny * (a + nx * c), b = Math.max(0, Math.ceil(y / C) - 1);
    for (let k = Math.max(0, b - 1); k < Math.min(ny, b + 11); k++) full[of + k] = k > b ? 0 : 251;
    full[of + b] = 1 + Math.round((y / C - b) * 250);
    slope.set(of + b, Math.round(y * 100));
  }

  // Where the middle of a body can't be: too close to anything on any side, or with something at the height of its head.
  const row = (a: number, c: number): number => ny * (a + nx * c);
  const shut = new Uint8Array(full.length);
  for (let c = 0; c < nz; c++) for (let a = 0; a < nx; a++) {
    const to = row(a, c);
    for (let dc = -1; dc <= 1; dc++) for (let da = -1; da <= 1; da++) {
      if (a + da < 0 || a + da >= nx || c + dc < 0 || c + dc >= nz) continue;
      const of = row(a + da, c + dc);
      let last = 1e9;
      for (let b = ny - 1; b >= 0; b--) { if (full[of + b]) last = b; if (last - b < TALL) shut[to + b] = 1; }
    }
  }
  // From every edge and from the sky, into all it can reach. 2 is reached.
  const todo: number[] = [];
  const go = (k: number): void => { if (!shut[k]) { shut[k] = 2; todo.push(k); } };
  for (let a = 0; a < nx; a++) for (let c = 0; c < nz; c++) { go(row(a, c) + ny - 1); if (!a || !c || a === nx - 1 || c === nz - 1) for (let b = 0; b < ny; b++) go(row(a, c) + b); }
  while (todo.length) {
    const k = todo.pop()!, b = k % ny, a = ((k - b) / ny) % nx, c = Math.floor(k / ny / nx);
    if (b) go(k - 1); if (b < ny - 1) go(k + 1);
    if (a) go(k - ny); if (a < nx - 1) go(k + ny);
    if (c) go(k - ny * nx); if (c < nz - 1) go(k + ny * nx);
  }
  // All that such a body sweeps is air.
  const air = new Uint8Array(full.length);
  for (let c = 0; c < nz; c++) for (let a = 0; a < nx; a++) for (let dc = -1; dc <= 1; dc++) for (let da = -1; da <= 1; da++) {
    if (a + da < 0 || a + da >= nx || c + dc < 0 || c + dc >= nz) continue;
    const [of, to] = [row(a + da, c + dc), row(a, c)];
    let last = -1e9;
    for (let b = 0; b < ny; b++) { if (shut[of + b] === 2) last = b; if (b - last < TALL) air[to + b] = 1; }
  }
  for (const [y0, y1] of COARSE[id] ?? []) for (let c = 0; c + 1 < nz; c += 2) for (let a = 0; a + 1 < nx; a += 2) {
    const four = [row(a, c), row(a + 1, c), row(a, c + 1), row(a + 1, c + 1)];
    for (let b = Math.round(y0 / C); b < Math.min(ny, Math.round(y1 / C)); b++) {
      if (four.every((of) => air[of + b])) continue;
      const top = Math.max(...four.map((of) => full[of + b]));
      for (const of of four) { air[of + b] = 0; full[of + b] = top; }
    }
  }
  if (process.env.SLICE) { // SLICE=y,x0,z0,x1,z1 draws a layer as letters
    const [y, x0, z0, x1, z1] = process.env.SLICE.split(',').map(Number);
    for (let z = z0; z < z1; z += C * 2) console.log(Array.from({ length: Math.round((x1 - x0) / C) }, (_, i) => { const k = row(Math.floor((x0 + i * C + ex) / C), Math.floor((z + ez) / C)) + Math.floor(y / C); return full[k] ? '#' : air[k] ? '.' : ' '; }).join(''), z);
    continue;
  }
  // What is left, as upright pieces of every column. Tops keep their real height where there is one.
  const columns: string[][] = [];
  /** Columns whose top is a real one that one can stand on, and how high exactly, by their place and the piece. */
  const ground = new Map<number, { s: string; y: number; low: number }[]>();
  /** What leans may reach into the cube above at the edge of a column, and still be in the one below at its middle. */
  const real = (k: number): number | undefined => tops.get(k) ?? (k % ny ? tops.get(k - 1) : undefined);
  /** Level ground keeps its height. Whatever leans or bulges comes in steps, or every column would be a box of its own. */
  const height = (a: number, c: number, b: number): number => {
    const own = slope.get(row(a, c) + b);
    if (own !== undefined) return own;
    const h = full[row(a, c) + b], exact = b * C + ((h - 1) / 250) * C;
    if (!h) return (b + 1) * C * 100;
    // Level means that a meter to two of its sides it's as high, give or take a carpet.
    const same = (da: number, dc: number): boolean => a + da >= 0 && a + da < nx && c + dc >= 0 && c + dc < nz && !air[row(a + da, c + dc) + b] && full[row(a + da, c + dc) + b] > 0 && Math.abs(full[row(a + da, c + dc) + b] - h) < 22;
    const like = [[4, 0], [-4, 0], [0, 4], [0, -4]].filter(([da, dc]) => same(da, dc)).length;
    // A narrow landing is level too, if three of the four columns beside it are.
    const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([da, dc]) => same(da, dc)).length;
    if (like > 1 || (near > 2 && ramps.length)) return Math.round(exact * 50) * 2;
    // Something low on a floor, like the rim of a pool, would become a wall that nobody sees.
    const y = real(row(a, c) + b);
    if (y !== undefined) return Math.round(y * 50) * 2;
    // Two by two columns go together.
    let top = 0;
    for (let c1 = c & ~1; c1 < Math.min(nz, (c & ~1) + 2); c1++) for (let a1 = a & ~1; a1 < Math.min(nx, (a & ~1) + 2); a1++) {
      const of = row(a1, c1);
      if (air[of + b] && (b < 8 || air[of + b - 8])) continue;
      let t = b;
      while (t < ny - 1 && t < b + 12 && !air[of + t + 1]) t++;
      while (t > b - 8 && air[of + t]) t--;
      top = Math.max(top, t + 1);
    }
    const step = stepAt(top * C);
    return Math.ceil((top * C) / step) * step * 100;
  };
  for (let c = 0; c < nz; c++) for (let a = 0; a < nx; a++) {
    const list: string[] = [], of = row(a, c);
    for (let b = 0; b < ny; b++) {
      if (air[of + b]) continue;
      const y0 = b;
      while (b < ny && !air[of + b]) b++;
      // Where a wall leans out, it begins in steps too.
      const low = stepAt(y0 * C) > 0.5 && (b - y0) * C > 3 ? Math.floor((y0 * C) / steps) * steps : y0 * C;
      const s = `${Math.round(low * 100)} ${height(a, c, b - 1)}`, y = real(of + b - 1);
      list.push(s);
      if (y !== undefined && !slope.has(of + b - 1)) ground.set(a + nx * c, [...(ground.get(a + nx * c) ?? []), { s, y, low: low * 100 }]);
    }
    columns.push(list);
  }
  // Walls that turn are as fine as half a meter: four columns that stand together get the same pieces.
  if (steps > 0.5) for (let c = 0; c + 1 < nz; c += 2) for (let a = 0; a + 1 < nx; a += 2) {
    const four = [a + nx * c, a + 1 + nx * c, a + nx * (c + 1), a + 1 + nx * (c + 1)].map((k) => columns[k]);
    const walls = four.map((l) => l.filter((s) => { const [y0, y1] = s.split(' ').map(Number); return y1 - y0 > 300; }));
    if (walls.some((w) => w.length !== walls[0].length)) continue;
    for (let i = 0; i < walls[0].length; i++) {
      const ends = walls.map((w) => w[i].split(' ').map(Number)), [y0, y1] = [Math.min(...ends.map((e) => e[0])), Math.max(...ends.map((e) => e[1]))];
      // Only if they are pieces of one wall.
      if (Math.max(...ends.map((e) => e[0])) >= Math.min(...ends.map((e) => e[1]))) continue;
      four.forEach((l, k) => { l[l.indexOf(walls[k][i])] = `${y0} ${y1}`; });
    }
  }
  // What leans becomes boxes with a leaning top: a stretch of columns as long as they lie in one plane.
  const slopes: number[][] = [];
  const at = (a: number, c: number, y: number): { s: string; y: number; low: number } | undefined => (a < nx && c < nz ? ground.get(a + nx * c)?.find((g) => Math.abs(g.y - y) < 0.02 && columns[a + nx * c].includes(g.s)) : undefined);
  const beside = (a: number, c: number, y: number): number | undefined => (a < nx && c < nz ? ground.get(a + nx * c)?.find((g) => Math.abs(g.y - y) < C && columns[a + nx * c].includes(g.s))?.y : undefined);
  for (let c = 0; c < nz; c++) for (let a = 0; a < nx; a++) for (const g of ground.get(a + nx * c) ?? []) {
    if (!columns[a + nx * c].includes(g.s)) continue;
    const [u1, w1] = [beside(a + 1, c, g.y), beside(a, c + 1, g.y)];
    if (u1 === undefined || w1 === undefined) continue;
    // How it leans, measured over as far as it goes on like that.
    let [u, w] = [u1 - g.y, w1 - g.y];
    for (let i = 2; i < 9; i++) { const y = at(a + i, c, g.y + u * i)?.y; if (y === undefined) break; u = (y - g.y) / i; }
    for (let i = 2; i < 9; i++) { const y = at(a, c + i, g.y + w * i)?.y; if (y === undefined) break; w = (y - g.y) / i; }
    if (Math.hypot(u, w) < C * 0.012 || Math.hypot(u, w) > C * 1.02) continue;
    const fits = (i: number, j: number): boolean => at(a + i, c + j, g.y + u * i + w * j) !== undefined;
    // A thin floor that leans stays thin: it may not climb by more than half a meter in one piece.
    const long = g.y * 100 - g.low < 250 ? Math.max(2, Math.floor(0.6 / Math.max(Math.abs(u), Math.abs(w)))) : 400;
    let [wide, deep] = [1, 1];
    while (wide < long && fits(wide, 0)) wide++;
    for (; deep < long; deep++) { let all = true; for (let i = 0; all && i < wide; i++) all = fits(i, deep); if (!all) break; }
    if (wide < 2 || deep < 2) continue;
    const corner = (i: number, j: number): number => g.y + u * (i - 0.5) + w * (j - 0.5), ends = [corner(0, 0), corner(wide, 0), corner(0, deep), corner(wide, deep)].map((y) => y * 100);
    const parts = Array.from({ length: wide * deep }, (_, n) => { const [i, j] = [n % wide, Math.floor(n / wide)]; return { list: columns[a + i + nx * (c + j)], of: at(a + i, c + j, g.y + u * i + w * j)! }; });
    const foot = Math.round(Math.max(Math.min(...parts.map((q) => q.of.low)), Math.floor((Math.min(...ends) - 5) / 25) * 25));
    for (const { list, of } of parts) {
      list.splice(list.indexOf(of.s), 1);
      if (of.low < foot) list.push(`${Math.round(of.low)} ${foot}`);
    }
    slopes.push([Math.round((a * C - ex) * 100), foot, Math.round((c * C - ez) * 100), Math.round(((a + wide) * C - ex) * 100), Math.round(Math.max(...ends)), Math.round(((c + deep) * C - ez) * 100), Math.round((u / C) * 1e4), Math.round((w / C) * 1e4)]);
  }
  const boxes: number[][] = [];
  const has = (a: number, c: number, s: string): boolean => columns[a + nx * c].includes(s);
  for (let c = 0; c < nz; c++) for (let a = 0; a < nx; a++) for (const s of columns[a + nx * c].slice()) {
    let [w, d] = [1, 1];
    while (a + w < nx && has(a + w, c, s)) w++;
    for (; c + d < nz; d++) { let all = true; for (let i = 0; all && i < w; i++) all = has(a + i, c + d, s); if (!all) break; }
    for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) { const list = columns[a + i + nx * (c + j)]; list.splice(list.indexOf(s), 1); }
    const [y0, y1] = s.split(' ').map(Number);
    if (y1 > y0) boxes.push([Math.round((a * C - ex) * 100), y0, Math.round((c * C - ez) * 100), Math.round(((a + w) * C - ex) * 100), y1, Math.round(((c + d) * C - ez) * 100)]);
  }
  mkdirSync('src/content/mile/lots', { recursive: true });
  writeFileSync(`src/content/mile/lots/${id}.json`, lotFile(boxes, slopes));
  console.log(`${id}: ${boxes.length} boxes and ${slopes.length} with a leaning top`);
}
