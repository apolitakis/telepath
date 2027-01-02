import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import type { About } from '../../src/landmarks/file.ts';
import { LANDMARKS } from '../../src/landmarks/landmarks.ts';
import { opened } from '../../src/landmarks/pack.ts';

/**
 * What the rules of the game know of a landmark: upright boxes. Its surfaces are put into small cubes, a body walks and flies through all of them
 * from outside, and wherever it can't get is solid. So gaps too small for anybody are closed, and rooms without a way in don't exist.
 * node tools/landmarks/boxes.ts loop crown
 */
const C = 0.25;
/** A body, in cubes: one to each side of its middle, and seven high. */
const TALL = 7;
/** Steps of what isn't level. A tower that turns has a wall of its own at every height, so its steps are larger: 1 m there is 20 cm to the side. */
const STEPS: Record<string, number> = { twist: 1 };
/** How far walls stand out from their glass, so that one meets the steel and the brick and not the pane behind them. */
const OUT: Record<string, number> = { loop: 0.62, crown: 0.45, halo: 0.45, twist: 0.3 };
/** Parts that give way, and those that are only a stem for whoever walks into them. */
const SOFT = /grass|tuft|leaf|wash|lantern|car|bush|flood|spot|tube|palm|reed|^up$/, STEM = /tree|maple|pine/;
/** Steel in front of glass, which the wall already reaches, and water. */
const SKIN = new Set(['net', 'glazing', 'pool', 'basin', 'wires']);

for (const id of process.argv.slice(2)) {
  const l = LANDMARKS.find((q) => q.id === id)!;
  const { about, lists } = await opened<About>(new Uint8Array(readFileSync(`art/landmarks/${id}.ktx2`)).buffer);
  const [ex, ez] = [l.half[0] + 2, l.half[1] + 2];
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
  const tri = (p: V, q: V, r: V, out = 0, n: V = [0, 0, 0]): void => {
    const long = Math.max(Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), Math.hypot(r[0] - p[0], r[1] - p[1], r[2] - p[2]), Math.hypot(r[0] - q[0], r[1] - q[1], r[2] - q[2]));
    const many = Math.max(1, Math.ceil(long / 0.17));
    for (let i = 0; i <= many; i++) for (let j = 0; j <= many - i; j++) {
      const [u, v] = [i / many, j / many], w = 1 - u - v;
      const [x, y, z] = [p[0] * w + q[0] * u + r[0] * v, p[1] * w + q[1] * u + r[1] * v, p[2] * w + q[2] * u + r[2] * v];
      for (let o = 0; o <= out; o += 0.155) dot(x + n[0] * o, y + n[1] * o, z + n[2] * o);
    }
  };
  const mesh = (name: string, each: (p: V, q: V, r: V, n: V) => void): void => {
    const [p, ix, n] = [lists[`${name} p`], lists[`${name} i`], lists[`${name} n`]];
    if (!ix) return;
    const at = (k: number): V => [p[ix[k] * 3] / 2048, p[ix[k] * 3 + 1] / 2048, p[ix[k] * 3 + 2] / 2048];
    for (let k = 0; k < ix.length; k += 3) each(at(k), at(k + 1), at(k + 2), [n[ix[k] * 4] / 127, n[ix[k] * 4 + 1] / 127, n[ix[k] * 4 + 2] / 127]);
  };
  const out = OUT[id] ?? 0, steps = STEPS[id] ?? 0.5;
  about.sections.forEach(({ name }, i) => { if (!(out && SKIN.has(name))) mesh(`section${i}`, (p, q, r) => tri(p, q, r)); });
  // Tall panes are walls of glass, and stand behind the same steel.
  mesh('panes', (p, q, r, n) => tri(p, q, r, id === 'loop' && Math.max(p[1], q[1], r[1]) - Math.min(p[1], q[1], r[1]) > 4.2 ? out : 0, n));
  const [wp, wn, wi] = [lists['windows position'], lists['windows normal'], lists['windows index']];
  if (wi) for (let k = 0; k < wi.length; k += 3) {
    const at = (j: number): V => [wp[wi[j] * 3], wp[wi[j] * 3 + 1], wp[wi[j] * 3 + 2]];
    tri(at(k), at(k + 1), at(k + 2), out, [wn[wi[k] * 3], wn[wi[k] * 3 + 1], wn[wi[k] * 3 + 2]]);
  }
  let from = 0;
  about.parts.forEach(({ name, many, far }, i) => {
    const stem = STEM.test(name);
    if (!SOFT.test(name)) for (let k = from; k < from + many; k++) {
      const w = lists.where, to = ([x, y, z]: V): V => [0, 1, 2].map((r) => w[k * 12 + r] * x + w[k * 12 + 3 + r] * y + w[k * 12 + 6 + r] * z + w[k * 12 + 9 + r]) as unknown as V;
      if (stem) { const a: V[] = [[-0.15, 0, 0], [0.15, 0, 0], [0.15, 4, 0], [-0.15, 4, 0]]; tri(to(a[0]), to(a[1]), to(a[2])); tri(to(a[0]), to(a[2]), to(a[3])); continue; }
      const heavy = lists[`part${i} i`].length > 6000 && far === 'own';
      mesh(`part${i}${heavy ? ' far' : ''}`, (p, q, r) => tri(to(p), to(q), to(r)));
    }
    from += many;
  });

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
  if (process.env.SLICE) { // SLICE=y,x0,z0,x1,z1 draws a layer as letters
    const [y, x0, z0, x1, z1] = process.env.SLICE.split(',').map(Number);
    for (let z = z0; z < z1; z += C * 2) console.log(Array.from({ length: Math.round((x1 - x0) / C) }, (_, i) => { const k = row(Math.floor((x0 + i * C + ex) / C), Math.floor((z + ez) / C)) + Math.floor(y / C); return full[k] ? '#' : air[k] ? '.' : ' '; }).join(''), z);
    continue;
  }
  // What is left, as upright pieces of every column. Tops keep their real height where there is one.
  const columns: string[][] = [];
  /** Level ground keeps its height. Whatever leans or bulges comes in steps, or every column would be a box of its own. */
  const height = (a: number, c: number, b: number): number => {
    const h = full[row(a, c) + b], exact = b * C + ((h - 1) / 250) * C;
    if (!h) return (b + 1) * C * 100;
    // Level means that a meter to two of its sides it's as high, give or take a carpet.
    const same = (da: number, dc: number): boolean => a + da >= 0 && a + da < nx && c + dc >= 0 && c + dc < nz && !air[row(a + da, c + dc) + b] && full[row(a + da, c + dc) + b] > 0 && Math.abs(full[row(a + da, c + dc) + b] - h) < 22;
    const like = [[4, 0], [-4, 0], [0, 4], [0, -4]].filter(([da, dc]) => same(da, dc)).length;
    if (like > 1) return Math.round(exact * 50) * 2;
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
    return Math.ceil((top * C) / steps) * steps * 100;
  };
  for (let c = 0; c < nz; c++) for (let a = 0; a < nx; a++) {
    const list: string[] = [], of = row(a, c);
    for (let b = 0; b < ny; b++) {
      if (air[of + b]) continue;
      const y0 = b;
      while (b < ny && !air[of + b]) b++;
      // Where a wall leans out, it begins in steps too.
      const low = steps > 0.5 && (b - y0) * C > 3 ? Math.floor((y0 * C) / steps) * steps : y0 * C;
      list.push(`${Math.round(low * 100)} ${height(a, c, b - 1)}`);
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
  // Corner by corner as whole centimeters from the middle of the lot, 100 m added so that none is below zero.
  const words = Uint16Array.from(boxes.toSorted((p, q) => p[1] - q[1]).flatMap((b) => b.map((v, k) => (k % 3 === 1 ? v : v + 10000))));
  mkdirSync('src/content/mile/lots', { recursive: true });
  writeFileSync(`src/content/mile/lots/${id}.json`, `{ "boxes": "${Buffer.from(words.buffer).toString('base64')}" }\n`);
  console.log(`${id}: ${boxes.length} boxes`);
}
