import { BufferAttribute, BufferGeometry, CanvasTexture, Color, Mesh, MeshStandardMaterial, SRGBColorSpace, Vector4 } from 'three';
import type { Sign } from '../../content/island/signs.ts';
import { skinOf } from '../real.ts';
// Inside the page, since a private page may not serve letters as files.
import transit from './inter.woff2?inline';
import road from './overpass.woff2?inline';

/** All the plates of a tile as one mesh with one picture, which is painted here from the names. */

/** A row of the picture, in pixels. */
const ROW = 64, WIDE = 512;
/** Road signs' letters, and the subway's. Both are free fonts: see docs/CREDITS.md. */
const FACES = { street: 'Island Road', station: 'Island Transit' };
let fonts: Promise<unknown> | null = null;
let ready = false;
function loadFonts(): Promise<unknown> {
  return (fonts ??= Promise.all(([[FACES.street, road], [FACES.station, transit]] as const).map(async ([family, file]) => {
    const face = new FontFace(family, `url(${file})`);
    document.fonts.add(await face.load());
  })).then(() => { ready = true; }, (e: unknown) => console.warn('The letters for the street signs are missing.', e)));
}

interface Row { kind: Sign['kind']; text: string; way: number; wide: number }

function paint(pen: CanvasRenderingContext2D, { kind, text, way, wide }: Row, y: number): void {
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  if (kind === 'oneway') {
    pen.fillStyle = '#0b0c0d';
    pen.fillRect(0, y, wide, ROW);
    // A white arrow across the black plate, with the words in it.
    pen.save();
    pen.translate(wide / 2, y + ROW / 2);
    pen.scale(way, 1);
    pen.fillStyle = '#f2f3ee';
    pen.beginPath();
    const [a, b] = [-wide / 2 + 8, wide / 2 - 8];
    pen.moveTo(a, -17); pen.lineTo(b - 44, -17); pen.lineTo(b - 44, -28); pen.lineTo(b, 0); pen.lineTo(b - 44, 28); pen.lineTo(b - 44, 17); pen.lineTo(a, 17);
    pen.fill();
    pen.restore();
    pen.fillStyle = '#0b0c0d';
    pen.font = `700 27px '${FACES.street}', sans-serif`;
    pen.fillText('ONE WAY', wide / 2 - way * 16, y + ROW / 2 + 2, wide - 70);
    return;
  }
  const station = kind === 'station';
  pen.fillStyle = station ? '#0b0c0d' : '#0c6a47';
  pen.fillRect(0, y, wide, ROW);
  pen.fillStyle = '#f4f6f2';
  if (station) pen.fillRect(6, y + 5, wide - 12, 3);
  else {
    pen.strokeStyle = '#f4f6f2';
    pen.lineWidth = 3;
    pen.strokeRect(4, y + 4, wide - 8, ROW - 8);
  }
  pen.font = station ? `700 34px '${FACES.station}', Helvetica, sans-serif` : `700 44px '${FACES.street}', sans-serif`;
  pen.fillText(text, wide / 2, y + ROW / 2 + (station ? 4 : 3), wide - 22);
}

/** How far the letters stand off the middle of their board. A station's has a board in its model, which the lighter model bends a little. */
const off = (s: Sign): number => (s.kind === 'station' ? 0.016 : 0.006);
const black = { value: new Color(0, 0, 0) };

export function signsMesh(signs: readonly Sign[]): { mesh: Mesh; gone: () => void } | null {
  if (!signs.length) return null;
  const rows: Row[] = [], known = new Map<string, number>();
  const rowOf = (s: Sign, way: number): number => {
    const key = `${s.kind} ${s.text} ${way}`;
    let row = known.get(key);
    if (row === undefined) {
      known.set(key, (row = rows.length));
      rows.push({ kind: s.kind, text: s.text, way, wide: Math.min(WIDE, Math.round((ROW * s.long) / s.high)) });
    }
    return row;
  };
  // Two faces for each plate, each of which reads from left to right.
  const faces = signs.flatMap((s) => [1, -1].map((side) => {
    const [nx, nz] = [-s.uz * side, s.ux * side];
    // The way to the right for whoever looks at this face.
    const [rx, rz] = [nz, -nx];
    return { s, nx, nz, rx, rz, row: rowOf(s, s.way ? s.way * Math.sign(rx * s.ux + rz * s.uz) : 0) };
  }));
  const canvas = document.createElement('canvas');
  canvas.width = WIDE;
  canvas.height = rows.length * ROW;
  const pen = canvas.getContext('2d')!;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  const draw = (): void => {
    rows.forEach((r, k) => paint(pen, r, k * ROW));
    texture.needsUpdate = true;
  };
  draw();
  let gone = false;
  if (!ready) void loadFonts().then(() => { if (!gone) draw(); });

  const n = faces.length, position = new Float32Array(n * 12), normal = new Float32Array(n * 12), uv = new Float32Array(n * 8), index = new Uint32Array(n * 6);
  faces.forEach(({ s, nx, nz, rx, rz, row }, i) => {
    const u = rows[row].wide / WIDE, v0 = 1 - (row + 1) / rows.length, v1 = 1 - row / rows.length;
    [[-1, -1, 0, v0], [1, -1, u, v0], [1, 1, u, v1], [-1, 1, 0, v1]].forEach(([a, b, q, r], k) => {
      position.set([s.x + (rx * a * s.long) / 2 + nx * off(s), s.y + (b * s.high) / 2, s.z + (rz * a * s.long) / 2 + nz * off(s)], (i * 4 + k) * 3);
      normal.set([nx, 0, nz], (i * 4 + k) * 3);
      uv.set([q, r], (i * 4 + k) * 2);
    });
    index.set([0, 1, 2, 0, 2, 3].map((k) => k + i * 4), i * 6);
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('normal', new BufferAttribute(normal, 3));
  geometry.setAttribute('uv', new BufferAttribute(uv, 2));
  geometry.setIndex(new BufferAttribute(index, 1));
  geometry.computeBoundingSphere();
  // Road signs send light back, so they are never quite dark.
  const from = new MeshStandardMaterial({ map: texture, emissiveMap: texture, emissive: 0xffffff, roughness: 0.45, metalness: 0 });
  const material = skinOf(from, black, { value: new Vector4(0.09, 0.09, 0.09, 0) }, 0xffffff);
  return {
    mesh: new Mesh(geometry, material),
    gone: () => {
      gone = true;
      texture.dispose();
      material.dispose();
      from.dispose();
    },
  };
}
