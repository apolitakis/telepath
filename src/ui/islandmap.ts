import { BRIDGES, LIBERTY } from '../content/island/bridges.ts';
import { CELL, ISLAND_AIR, islandChart, islandTileAside, TILE, X0, Z0, type IslandTile } from '../content/island/index.ts';
import { PIERS } from '../content/island/piers.ts';
import { shores } from '../content/island/shores.ts';
import { ISLAND_LIFTS } from '../content/island/lifts.ts';
import { districtAt, ISLAND_PLACES, type IslandPlace } from '../content/island/places.ts';
import { cornerAt, stretches, type Stretch } from '../content/island/streets.ts';
import type { Group, Name, Rect } from '../content/mile/index.ts';
import { INK, labeller, roof, type Found, type Sheet } from './chart.ts';

/**
 * The map of Manhattan, in the look of the city's own. From close up it is drawn from the same outlines the streets are built from, and from
 * far off from the island's picture of cells ten meters wide. Up is uptown.
 */
const SIDE = 256;
/** Pixels a meter at which pictures of outlines are kept. Below the first, cells are enough. */
const SCALES = [0.25, 0.5, 1, 2, 4, 8, 16];
/** Houses of the next tile hang over this far. */
const OVER = 60;
/** What covers what, from the bottom. */
const SKINS = { water: INK.sea, road: INK.road, paving: INK.walk, floor: INK.lot, leaf: INK.park, path: INK.square } as const;
const COLORS = { district: '#ffd21a', landmark: '#f4f5f8', park: '#8fe0b0', water: '#6f93ad' } as const;
/** From how many pixels a meter the map shows elevators. */
const LIFTS_FROM = 0.3;
const KINDS = { district: 'Neighborhood', landmark: 'Landmark', park: 'Park', water: 'Water' } as const;
const name = (en: string): Name => ({ en, ja: '' });
/** Across the water everything is quieter than on the island: nobody looks for an address there. */
const ACROSS = { land: INK.lot, park: '#16301f', street: INK.line } as const;
/** Crosstown streets that everybody knows, which show before the others. */
const MAIN = /^([EW] )?(14|23|34|42|57|72|79|86|96|110|125|145|155|181) St$|^([EW] )?(Houston|Canal|Chambers|Delancey) St$|^Wall St$|^Dyckman St$/;
const AVENUE = /\bAv\b|^Broadway$|^Bowery$|^Central Park West$|^West St$|^Riverside Dr$|^FDR Dr$|Blvd$|^Henry Hudson Pkwy$|^West End Av$/;

interface House { x: number; z: number; top: number; low: Path2D; tiers: [path: Path2D, y: number][] }
/** What the map keeps of one tile of the island. */
interface Sketch { ground: [skin: keyof typeof SKINS, path: Path2D][]; houses: House[]; trees: [x: number, z: number][] }

function outline(path: Path2D, at: readonly number[], x = 0, z = 0): void {
  path.moveTo(at[0] + x, at[1] + z);
  for (let k = 2; k < at.length; k += 2) path.lineTo(at[k] + x, at[k + 1] + z);
  path.closePath();
}
function sketch(t: IslandTile): Sketch {
  const ground = new Map<keyof typeof SKINS, Path2D>();
  for (const p of t.pieces) {
    let path = ground.get(p.skin);
    if (!path) ground.set(p.skin, (path = new Path2D()));
    outline(path, p.at);
  }
  return {
    ground: (Object.keys(SKINS) as (keyof typeof SKINS)[]).flatMap((skin) => { const path = ground.get(skin); return path ? [[skin, path] as Sketch['ground'][number]] : []; }),
    houses: t.houses.map((h) => {
      const tiers = h.tiers.toSorted((a, b) => a.y1 - b.y1).map((q): [Path2D, number] => {
        const path = new Path2D();
        for (const r of q.rings) outline(path, r.at, h.x, h.z);
        return [path, q.y1];
      });
      return { x: h.x, z: h.z, top: h.top, low: tiers[0][0], tiers };
    }),
    trees: [...t.props.filter((p) => p.file === 'tree').map((p) => [p.at[0], p.at[2]] as [number, number]), ...t.trees.map((q) => [q.x, q.z] as [number, number])],
  };
}

export class IslandChart implements Sheet {
  readonly here = 'manhattan';
  readonly sorts = false;
  shown = new Set<Group>();
  readonly bounds: Rect = [ISLAND_AIR.x0 + 1500, ISLAND_AIR.z0 + 600, ISLAND_AIR.x1 - 3000, ISLAND_AIR.z1 - 500];
  /** The grid leans 29 degrees, so north is up and to the left. */
  readonly north = [-0.475, -0.88] as const;
  private cells: HTMLCanvasElement | null = null;
  private across: Record<keyof typeof ACROSS, Path2D> | null = null;
  private readonly sketches = new Map<string, Sketch | null>();
  private readonly tiles = new Map<string, HTMLCanvasElement>();
  private said: { x: number; z: number; name: Name } | null = null;

  /** The island every ten meters, one pixel for each cell. */
  private far(): HTMLCanvasElement {
    if (this.cells) return this.cells;
    const { cells, wide, long } = islandChart();
    const picture = document.createElement('canvas');
    [picture.width, picture.height] = [wide, long];
    const c = picture.getContext('2d')!;
    const inks = [INK.sea, INK.walk, INK.road, INK.park].map((ink) => [1, 3, 5].map((k) => parseInt(ink.slice(k, k + 2), 16)));
    // Water lets the shores behind it through.
    const data = c.createImageData(wide, long);
    cells.forEach((what, i) => data.data.set([...inks[what], what ? 255 : 0], i * 4));
    c.putImageData(data, 0, 0);
    return (this.cells = picture);
  }

  /** The land across the water, under the island's own picture. */
  private shores(c: CanvasRenderingContext2D, x: number, z: number, scale: number): void {
    if (!this.across) {
      const { pieces, streets } = shores();
      this.across = { land: new Path2D(), park: new Path2D(), street: new Path2D() };
      for (const p of pieces) outline(p.park ? this.across.park : this.across.land, p.at);
      for (const { at } of streets) {
        this.across.street.moveTo(at[0], at[1]);
        for (let k = 2; k < at.length; k += 2) this.across.street.lineTo(at[k], at[k + 1]);
      }
    }
    c.save();
    c.scale(scale, scale);
    c.translate(-x, -z);
    for (const what of ['land', 'park'] as const) {
      c.fillStyle = c.strokeStyle = ACROSS[what];
      // Neighbors touch, and a thin line in their own color closes the seam.
      c.lineWidth = 0.6 / scale;
      c.fill(this.across[what]);
      c.stroke(this.across[what]);
    }
    c.strokeStyle = ACROSS.street;
    c.lineWidth = Math.max(0.7 / scale, 14);
    c.stroke(this.across.street);
    c.restore();
  }

  private known(i: number, j: number): Sketch | null | undefined {
    return this.sketches.get(`${i} ${j}`);
  }

  ground(c: CanvasRenderingContext2D, x: number, z: number, scale: number, turn: number, wide: number, high: number, most = 1e9): boolean {
    c.save();
    c.fillStyle = INK.sea;
    c.fillRect(0, 0, wide, high);
    c.translate(wide / 2, high / 2);
    c.rotate(turn);
    this.shores(c, x, z, scale);
    const far = this.far();
    c.drawImage(far, (X0 - x) * scale, (Z0 - z) * scale, far.width * CELL * scale, far.height * CELL * scale);
    const reach = (turn ? Math.hypot(wide, high) : 0) / 2;
    const [rx, rz] = [(reach || wide / 2) / scale, (reach || high / 2) / scale];
    const level = SCALES.find((s) => s >= scale * 0.75) ?? SCALES.at(-1)!;
    let whole = true;
    if (scale < 0.2) this.avenues(c, x, z, scale, rx, rz);
    else {
      const meters = SIDE / level, until = performance.now() + most;
      const seen: [i: number, j: number][] = [];
      for (let i = Math.floor((x - rx) / meters); i <= Math.floor((x + rx) / meters); i++) for (let j = Math.floor((z - rz) / meters); j <= Math.floor((z + rz) / meters); j++) seen.push([i, j]);
      // The nearest first.
      const away = ([i, j]: [number, number]): number => Math.hypot((i + 0.5) * meters - x, (j + 0.5) * meters - z);
      for (const [i, j] of seen.toSorted((a, b) => away(a) - away(b))) {
        const key = `${level} ${i} ${j}`;
        let picture = this.tiles.get(key);
        if (!picture) {
          const parts = this.parts(i * meters - OVER, j * meters - OVER, (i + 1) * meters + OVER, (j + 1) * meters + OVER);
          for (const [a, b] of parts) if (this.known(a, b) === undefined && performance.now() < until) {
            const t = islandTileAside(a, b);
            this.sketches.set(`${a} ${b}`, t && sketch(t));
          }
          const ready = parts.map(([a, b]) => this.known(a, b));
          if (ready.includes(undefined)) { whole = false; continue; }
          if (this.tiles.size > 500) this.tiles.delete(this.tiles.keys().next().value!);
          this.tiles.set(key, (picture = this.paint(level, i, j, ready.filter((s): s is Sketch => !!s))));
        }
        // A hair larger than it is, or the seams show.
        c.drawImage(picture, (i * meters - x) * scale - 0.3, (j * meters - z) * scale - 0.3, meters * scale + 0.6, meters * scale + 0.6);
      }
    }
    this.crossings(c, x, z, scale);
    c.restore();
    return whole;
  }

  /** The tiles of the island between four lines. */
  private parts(x0: number, z0: number, x1: number, z1: number): [i: number, j: number][] {
    const out: [number, number][] = [];
    for (let i = Math.floor((x0 - X0) / TILE); i <= Math.floor((x1 - X0) / TILE); i++) for (let j = Math.floor((z0 - Z0) / TILE); j <= Math.floor((z1 - Z0) / TILE); j++) out.push([i, j]);
    return out;
  }

  /** From far off, the long streets are drawn as lines, or the grid would be lost in gray. */
  private avenues(c: CanvasRenderingContext2D, x: number, z: number, scale: number, rx: number, rz: number): void {
    c.strokeStyle = INK.line;
    c.lineWidth = Math.max(0.8, 16 * scale);
    c.lineCap = 'round';
    c.beginPath();
    for (const s of stretches()) {
      if (s.path || !(AVENUE.test(s.name) || (scale > 0.09 && MAIN.test(s.name)))) continue;
      if (Math.max(s.x0, s.x1) < x - rx || Math.min(s.x0, s.x1) > x + rx || Math.max(s.z0, s.z1) < z - rz || Math.min(s.z0, s.z1) > z + rz) continue;
      c.moveTo((s.x0 - x) * scale, (s.z0 - z) * scale);
      c.lineTo((s.x1 - x) * scale, (s.z1 - z) * scale);
    }
    c.stroke();
  }

  /** Piers, the statue's island and the bridges, over the water. */
  private crossings(c: CanvasRenderingContext2D, x: number, z: number, scale: number): void {
    c.fillStyle = INK.walk;
    c.beginPath();
    for (const [, ring] of PIERS) {
      c.moveTo((ring[0] - x) * scale, (ring[1] - z) * scale);
      for (let k = 2; k < ring.length; k += 2) c.lineTo((ring[k] - x) * scale, (ring[k + 1] - z) * scale);
      c.closePath();
    }
    c.fill();
    c.beginPath();
    c.arc((LIBERTY.x - x) * scale, (LIBERTY.z - z) * scale, LIBERTY.island * scale, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = INK.road;
    c.lineCap = 'butt';
    for (const b of BRIDGES) {
      c.lineWidth = Math.max(2, b.half * 2 * scale);
      c.beginPath();
      for (const [k, [px, pz]] of b.course.pts.entries()) c[k ? 'lineTo' : 'moveTo']((px - x) * scale, (pz - z) * scale);
      c.stroke();
    }
  }

  private paint(level: number, i: number, j: number, parts: Sketch[]): HTMLCanvasElement {
    const picture = document.createElement('canvas');
    picture.width = picture.height = SIDE;
    const c = picture.getContext('2d')!, meters = SIDE / level;
    const [x0, z0, x1, z1] = [i * meters, j * meters, (i + 1) * meters, (j + 1) * meters];
    const far = this.far();
    c.drawImage(far, (X0 - x0) * level, (Z0 - z0) * level, far.width * CELL * level, far.height * CELL * level);
    c.setTransform(level, 0, 0, level, -i * SIDE, -j * SIDE);
    c.lineJoin = 'round';
    for (const skin of Object.keys(SKINS) as (keyof typeof SKINS)[]) for (const s of parts) for (const [own, path] of s.ground) if (own === skin) {
      c.fillStyle = c.strokeStyle = SKINS[skin];
      // Neighbors touch, and a thin line in their own color closes the seam.
      c.lineWidth = 0.6 / level;
      c.fill(path);
      c.stroke(path);
    }
    const houses = parts.flatMap((s) => s.houses).filter((h) => h.x > x0 - OVER && h.x < x1 + OVER && h.z > z0 - OVER && h.z < z1 + OVER).toSorted((a, b) => a.top - b.top);
    const edge = Math.max(0.35, 0.8 / level);
    // A shadow to the south-east says how high something is.
    c.fillStyle = '#0007';
    for (const h of houses) {
      const o = Math.min(26, h.top * 0.085);
      if (o * level < 0.5) continue;
      for (const by of [o / 2, o]) {
        c.save();
        c.translate(by, by);
        c.fill(h.low, 'evenodd');
        c.restore();
      }
    }
    c.lineWidth = edge;
    c.strokeStyle = INK.edge;
    for (const h of houses) for (const [path, y] of h.tiers) {
      c.fillStyle = roof(y);
      c.fill(path, 'evenodd');
      c.stroke(path);
    }
    c.fillStyle = INK.tree;
    c.globalAlpha = 0.85;
    for (const s of parts) for (const [x, z] of s.trees) if (x > x0 - 4 && x < x1 + 4 && z > z0 - 4 && z < z1 + 4) {
      c.beginPath();
      c.arc(x, z, 2.1, 0, 7);
      c.fill();
    }
    return picture;
  }

  /** Neighborhoods, parks, landmarks, and the names along the streets, each fading in as one comes closer. */
  names(c: CanvasRenderingContext2D, x: number, z: number, scale: number, wide: number, high: number, size: number): void {
    const { put } = labeller(c, x, z, scale, wide, high);
    const fade = (from: number): number => Math.max(0, Math.min(1, (scale / from - 1) * 3));
    const show = (p: IslandPlace, from: number, px: number, face: string): void => {
      c.globalAlpha = fade(from);
      if (c.globalAlpha > 0) put(p.name, '', p.x, p.z, px, COLORS[p.kind], 0, face);
    };
    for (const p of ISLAND_PLACES) {
      if (p.name === 'Central Park') show(p, 0.02, size * (scale < 0.07 ? 1 : 1.4), '700');
      else if (p.kind === 'district' && scale < 1.1) show(p, 0.02, size * (scale < 0.07 ? 0.95 : 1.3), '400');
    }
    // Rivers give way to neighborhoods, where both want the same room.
    for (const p of ISLAND_PLACES) if (p.kind === 'water') show(p, 0.02, size, '600');
    for (const p of ISLAND_PLACES) {
      if (p.kind === 'landmark') show(p, 0.2, size * 0.95, '700');
      if (p.kind === 'park' && p.name !== 'Central Park') show(p, 0.18, size * 0.9, '700');
    }
    this.streetNames(put, c, x, z, scale, wide, high, size);
    this.lifts(c, x, z, scale, wide, high, size);
    // OpenStreetMap asks for its name on every map made from it.
    c.save();
    Object.assign(c, { globalAlpha: 0.45, fillStyle: '#f4f5f8', textAlign: 'right', textBaseline: 'bottom', font: `400 ${Math.round(size * 0.7)}px 'Schibsted Grotesk Variable', sans-serif` });
    c.fillText('NYC Open Data, Overture Maps, © OpenStreetMap contributors', wide - size, high - size * 0.6);
    c.restore();
    c.globalAlpha = 1;
  }

  /** An arrow up wherever an elevator goes to a roof. */
  private lifts(c: CanvasRenderingContext2D, x: number, z: number, scale: number, wide: number, high: number, size: number): void {
    const s = size * 0.48;
    c.globalAlpha = Math.max(0, Math.min(1, (scale / LIFTS_FROM - 1) * 3));
    if (!c.globalAlpha) return;
    for (const { stops: [{ fronts: [f] }] } of ISLAND_LIFTS) {
      const [u, v] = [wide / 2 + (f.x - x) * scale, high / 2 + (f.z - z) * scale];
      if (u < -s || v < -s || u > wide + s || v > high + s) continue;
      c.fillStyle = '#0b0c10';
      c.fillRect(u - s - 1.5, v - s - 1.5, 2 * s + 3, 2 * s + 3);
      c.fillStyle = '#ffd9a0';
      c.fillRect(u - s, v - s, 2 * s, 2 * s);
      c.fillStyle = '#0b0c10';
      c.beginPath();
      c.moveTo(u, v - s * 0.6);
      c.lineTo(u + s * 0.62, v + s * 0.5);
      c.lineTo(u - s * 0.62, v + s * 0.5);
      c.fill();
    }
  }

  private streetNames(put: ReturnType<typeof labeller>['put'], c: CanvasRenderingContext2D, x: number, z: number, scale: number, wide: number, high: number, size: number): void {
    if (scale < 0.13) return;
    const [rx, rz] = [wide / 2 / scale, high / 2 / scale];
    // Once on each stretch of about this length, which is some 500 pixels.
    const every = Math.max(160, 2 ** Math.round(Math.log2(480 / scale)));
    const best = new Map<string, { s: Stretch; rank: number; score: number }>();
    for (const s of stretches()) {
      if (s.path) continue;
      const [mx, mz] = [(s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2];
      if (Math.abs(mx - x) > rx || Math.abs(mz - z) > rz) continue;
      const rank = AVENUE.test(s.name) ? 0 : MAIN.test(s.name) ? 1 : 2;
      if (scale < [0.13, 0.22, 0.65][rank]) continue;
      const [i, j] = [Math.floor(mx / every), Math.floor(mz / every)], key = `${s.name} ${i} ${j}`;
      // The piece nearest the middle of its square, so that a name stays put while the map is dragged.
      const score = Math.hypot(mx - (i + 0.5) * every, mz - (j + 0.5) * every) - Math.hypot(s.x1 - s.x0, s.z1 - s.z0);
      const had = best.get(key);
      if (!had || score < had.score) best.set(key, { s, rank, score });
    }
    // The same name isn't said twice close together.
    const said: [name: string, u: number, v: number][] = [];
    for (const { s, rank } of [...best.values()].toSorted((a, b) => a.rank - b.rank || b.s.wide - a.s.wide)) {
      let turn = Math.atan2(s.z1 - s.z0, s.x1 - s.x0);
      // Never upside down, and streets that run uptown read from the bottom.
      if (turn > Math.PI / 2 - 0.3) turn -= Math.PI;
      else if (turn < -Math.PI / 2 - 0.3) turn += Math.PI;
      c.globalAlpha = Math.max(0, Math.min(1, (scale / [0.13, 0.22, 0.65][rank] - 1) * 4 + 0.25));
      const [u, v] = [((s.x0 + s.x1) / 2) * scale, ((s.z0 + s.z1) / 2) * scale];
      if (said.some(([n, a, b]) => n === s.name && Math.hypot(a - u, b - v) < size * 18)) continue;
      if (put(s.name, '', (s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2, size * (rank < 2 ? 0.84 : 0.76), '#efece3', turn, '600')) said.push([s.name, u, v]);
    }
  }

  private wet(x: number, z: number): number {
    const { cells, wide, long } = islandChart();
    const [i, k] = [Math.floor((x - X0) / CELL), Math.floor((z - Z0) / CELL)];
    return i >= 0 && k >= 0 && i < wide && k < long ? cells[k * wide + i] : 0;
  }

  /** What is at a place, most exactly first: a named place, a house, a park, or the corner. Water is nowhere to go. */
  at(x: number, z: number, scale: number): Found | null {
    const district = name(districtAt(x, z));
    const found = (title: string, what: string, wx = x, wz = z): Found => {
      const here = name(districtAt(wx, wz));
      const corner = cornerAt(wx, wz);
      // What the title says already isn't said again.
      return { name: name(title), what, where: name(corner === title ? '' : corner), district: name(here.en === title ? '' : here.en), x: wx, z: wz };
    };
    const reach = 16 / Math.max(scale, 0.02);
    const lift = scale > LIFTS_FROM * 1.2 && ISLAND_LIFTS.find(({ stops: [{ fronts: [f] }] }) => Math.hypot(f.x - x, f.z - z) * scale < 11);
    if (lift) return found('Elevator', `To the ${lift.stops[1].name}, ${Math.round(lift.stops[1].fronts[0].y)} m up`, lift.stops[0].fronts[0].x, lift.stops[0].fronts[0].z);
    let best: IslandPlace | null = null, near = 1;
    for (const p of ISLAND_PLACES) {
      if (p.kind === 'water' || (p.kind === 'district' ? scale >= 1.1 : scale < 0.18 && p.name !== 'Central Park')) continue;
      // A name is much wider than it is tall.
      const d = Math.hypot((p.x - x) / (reach * 3), (p.z - z) / reach);
      if (d < near) [best, near] = [p, d];
    }
    if (best) return found(best.name, KINDS[best.kind], best.x, best.z);
    const [a, b] = [Math.floor((x - X0) / TILE), Math.floor((z - Z0) / TILE)];
    if (scale > 0.35) {
      const probe = document.createElement('canvas').getContext('2d')!;
      for (const [i, j] of [[a, b], [a - 1, b], [a + 1, b], [a, b - 1], [a, b + 1]]) for (const h of this.known(i, j)?.houses ?? []) {
        if (Math.abs(h.x - x) > 200 || Math.abs(h.z - z) > 200 || !h.tiers.some(([path]) => probe.isPointInPath(path, x, z, 'evenodd'))) continue;
        return found(cornerAt(x, z) || 'Building', `Building, ${Math.round(h.top)} m`);
      }
    }
    const what = this.wet(x, z);
    if (what === 0) return null;
    return found(cornerAt(x, z) || district.en || 'Manhattan', what === 3 ? 'Park' : 'Street');
  }

  street(x: number, z: number): Name {
    return name(cornerAt(x, z));
  }
  /** The corner, and under it the neighborhood. Looked up again every few steps. */
  caption(x: number, z: number): Name {
    if (!this.said || Math.hypot(x - this.said.x, z - this.said.z) > 4) {
      const corner = cornerAt(x, z), district = districtAt(x, z);
      // Deep in a park there is no corner, and the park says where you are.
      this.said = { x, z, name: { en: corner || district, ja: corner ? district : '' } };
    }
    return this.said.name;
  }
  count(): null {
    return null;
  }
  clear(): void {
    this.tiles.clear();
  }
}
