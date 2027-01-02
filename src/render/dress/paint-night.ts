/** What is printed on the night city's light boxes, posters and boards. White is where the light comes through at full strength. */
import { Rng } from '../../sim/rng.ts';
import { CLAIM } from './claim.ts';
import { css, glyph, part, type Part, type Pen } from './art.ts';

const FONT = '"Arial Narrow", "Helvetica Neue", "Liberation Sans Narrow", "Liberation Sans", Arial, sans-serif';

const outline = (path: string): Path2D => new Path2D(path);

/** One line of letters as wide as it may be. */
function word(pen: Pen, text: string, x: number, y: number, wide: number, high: number, weight = 700): void {
  pen.save();
  pen.font = `${weight} ${high}px ${FONT}`;
  const w = pen.measureText(text).width;
  pen.translate(x + wide / 2, y + high * 0.86);
  pen.scale(Math.min(1.25, wide / w), 1);
  pen.textAlign = 'center';
  pen.fillText(text, 0, 0);
  pen.restore();
}

/** Years of rain, flies and sun on a sheet of plastic. */
function age(pen: Pen, rng: Rng, w: number, h: number, much = 1): void {
  for (let i = 0; i < 40 * much; i++) {
    const [x, len] = [rng.range(0, w), rng.range(0.05, 0.5) * h];
    const y = rng.next() < 0.7 ? 0 : rng.range(0, h);
    const g = pen.createLinearGradient(0, y, 0, y + len);
    g.addColorStop(0, `rgba(30,22,14,${rng.range(0.05, 0.22).toFixed(2)})`);
    g.addColorStop(1, 'rgba(30,22,14,0)');
    pen.fillStyle = g;
    pen.fillRect(x, y, rng.range(1, 7), len);
  }
  const g = pen.createLinearGradient(0, h * 0.86, 0, h);
  g.addColorStop(0, 'rgba(20,14,10,0)');
  g.addColorStop(1, 'rgba(20,14,10,0.45)');
  pen.fillStyle = g;
  pen.fillRect(0, h * 0.86, w, h * 0.14);
}

function row(pen: Pen, rng: Rng, x: number, y: number, size: number, n: number, color: string, gap = 1.18): void {
  pen.strokeStyle = color;
  const from = rng.int(90);
  for (let i = 0; i < n; i++) glyph(pen, x + i * size * gap, y, size, from + i);
}

export function night(pen: Pen): void {
  const rng = new Rng('night', 'looks');
  const tall = (name: Part, back: number, ink: number, band: number | null): void => part(pen, name, (w, h) => {
    pen.fillStyle = css(back);
    pen.fillRect(0, 0, w, h);
    const lines = name.split('|');
    if (band !== null) {
      pen.fillStyle = css(band);
      pen.fillRect(0, 0, w, h * 0.12);
      pen.fillRect(0, h * 0.94, w, h * 0.06);
      row(pen, rng, w * 0.12, h * 0.028, w * 0.2, 3, css(back), 1.3);
    }
    pen.fillStyle = css(ink);
    const top = band !== null ? 0.15 : 0.04;
    const each = (0.9 - top) / lines.length;
    lines.forEach((l, i) => word(pen, l, w * 0.09, h * (top + i * each), w * 0.82, h * each * 0.94));
    age(pen, rng, w, h);
  });
  tall('OPEN|ALL|NIGHT', 0xfff3dc, 0xc21a12, 0xc21a12);
  tall('MEM|ORY|BANK', 0x0b8f80, 0xeafffa, null);
  tall('QUI|ET|ROO|MS', 0xff7a2a, 0x1a0702, 0x1a0702);
  part(pen, 'PARK IN', (w, h) => {
    pen.fillStyle = css(0xffe04a);
    pen.fillRect(0, 0, w, h);
    pen.fillStyle = css(0x14110a);
    word(pen, 'PARK IN', w * 0.3, h * 0.14, w * 0.62, h * 0.72);
    pen.beginPath();
    pen.moveTo(w * 0.06, h * 0.34);
    for (const [x, y] of [[0.15, 0.34], [0.15, 0.16], [0.26, 0.5], [0.15, 0.84], [0.15, 0.66], [0.06, 0.66]]) pen.lineTo(w * x, h * y);
    pen.fill();
    age(pen, rng, w, h);
  });
  // Read from top to bottom.
  part(pen, 'RETURNS', (w, h) => {
    pen.fillStyle = css(0xdff6ee);
    pen.fillRect(0, 0, w, h);
    pen.strokeStyle = css(0x0b6f64);
    for (const i of [0, 1]) glyph(pen, w * 0.2, h * (0.035 + i * 0.12), w * 0.6, 31 + i);
    pen.fillStyle = css(0x0b6f64);
    pen.save();
    pen.translate(w, h * 0.3);
    pen.rotate(Math.PI / 2);
    word(pen, 'RETURNS', h * 0.01, w * 0.12, h * 0.66, w * 0.76);
    pen.restore();
    age(pen, rng, w, h);
  });
  const boxes: [number, number, string][] = [[0xf4f7ff, 0x1a3fae, 'KEYS'], [0xffe9c2, 0xa8170f, 'TEA'], [0xe9fff0, 0x0c6e3a, 'LOAN'], [0x2146c8, 0xffffff, 'BATH'], [0xfff7e2, 0x201a18, 'HAIR'], [0xd81f3c, 0xfff1e2, 'BAR'], [0xf0f3f5, 0xd01f5a, 'NAILS'], [0x111316, 0xf5e9c8, 'GHOSTS']];
  boxes.forEach(([back, ink, text], i) => part(pen, `box${i}` as Part, (w, h) => {
    pen.fillStyle = css(back);
    pen.fillRect(0, 0, w, h);
    row(pen, rng, w * 0.16, h * 0.12, w * 0.3, 2, css(ink), 1.25);
    row(pen, rng, w * 0.12, h * 0.5, w * 0.12, 5, css(ink), 1.3);
    pen.fillStyle = css(ink);
    word(pen, text, w * 0.1, h * 0.68, w * 0.8, h * 0.24);
    age(pen, rng, w, h);
  }));
  const bills = [['LOST', 'one summer', 0xd9d2c2, 0x191715], ['DO YOU', 'hear it too?', 0x16181c, 0xd8d5cb], ['WANTED', 'good childhoods', 0xc9b48c, 0x3a120c], ['SLEEP', 'is for sale', 0x5a1620, 0xe8dcc8], ['LISTEN', 'to nobody', 0xd2d6d4, 0x101418], ['MISSING', 'have you been him?', 0xe2ddd2, 0x111111], ['NO', 'thinking here', 0xb8bcc0, 0x8e1512], ['CHOIR', 'tonight, all minds', 0x22282e, 0xe4b04c]] as const;
  bills.forEach(([a, b, back, ink], i) => part(pen, `bill${i}` as Part, (w, h) => {
    pen.fillStyle = css(back);
    pen.fillRect(0, 0, w, h);
    pen.fillStyle = css(ink);
    word(pen, a, w * 0.08, h * 0.05, w * 0.84, h * 0.2);
    pen.fillRect(w * 0.08, h * 0.28, w * 0.84, h * 0.42);
    pen.fillStyle = css(back);
    // A face without a face.
    if (i % 2 === 0 || i === 5) {
      pen.beginPath();
      pen.ellipse(w * 0.5, h * 0.44, w * 0.13, h * 0.11, 0, 0, 7);
      pen.ellipse(w * 0.5, h * 0.7, w * 0.27, h * 0.13, 0, Math.PI, 0);
      pen.fill();
    } else for (let k = 0; k < 5; k++) {
      pen.beginPath();
      pen.arc(w * 0.5, h * 0.49, w * (0.05 + k * 0.065), 0, 7);
      pen.lineWidth = 3;
      pen.strokeStyle = css(back);
      pen.stroke();
    }
    pen.fillStyle = css(ink);
    word(pen, b, w * 0.08, h * 0.74, w * 0.84, h * 0.09, 400);
    row(pen, rng, w * 0.09, h * 0.88, w * 0.06, 11, css(ink), 1.3);
    age(pen, rng, w, h, 1.6);
    // Corners torn off.
    pen.globalCompositeOperation = 'destination-out';
    for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h]]) if (rng.next() < 0.55) {
      pen.beginPath();
      pen.moveTo(x, y);
      const r = rng.range(14, 60);
      pen.lineTo(x + (x ? -r : r), y);
      pen.lineTo(x + (x ? -r * 0.5 : r * 0.4), y + (y ? -r * 0.4 : r * 0.5));
      pen.lineTo(x, y + (y ? -r : r));
      pen.fill();
    }
    pen.globalCompositeOperation = 'source-over';
  }));
  part(pen, 'board', (w, h) => {
    pen.fillStyle = css(0xfff1d6);
    pen.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) {
      const x = (i / 8) * w;
      pen.fillStyle = css(i % 3 === 1 ? 0xb7201a : 0xfff8ea);
      pen.fillRect(x + 6, 10, w / 8 - 12, h - 20);
      const ink = css(i % 3 === 1 ? 0xfff1d6 : 0x2a1712);
      pen.save();
      pen.translate(x + w / 16 - 26, 24);
      pen.strokeStyle = ink;
      const from = rng.int(90);
      for (let k = 0; k < 3; k++) glyph(pen, 0, k * 62, 52, from + k);
      pen.restore();
      pen.fillStyle = ink;
      word(pen, String(6 + rng.int(14)), x + 30, h - 80, w / 8 - 60, 46);
    }
    age(pen, rng, w, h, 0.6);
  });
  ([[0x1d6b52, 0xf4ecd8, 'DRY GOODS'], [0xe8e4da, 0x8e1512, 'WATCHES'], [0x20262c, 0xe8c25a, 'LOCKS & MINDS'], [0x9c1b16, 0xf6ead2, 'TAILOR']] as const).forEach(([back, ink, text], i) => part(pen, `fascia${i}` as Part, (w, h) => {
    pen.fillStyle = css(back);
    pen.fillRect(0, 0, w, h);
    row(pen, rng, w * 0.03, h * 0.18, h * 0.62, 4, css(ink));
    pen.fillStyle = css(ink);
    word(pen, text, w * 0.42, h * 0.16, w * 0.54, h * 0.68);
    age(pen, rng, w, h, 1.4);
  }));
  part(pen, 'claim', (w, h) => {
    pen.fillStyle = '#000';
    pen.fillRect(0, 0, w, h);
    pen.fillStyle = '#fff';
    const size = Math.min((w * 0.93) / CLAIM.wide, (h * 0.5) / 100);
    pen.translate((w - CLAIM.wide * size) / 2, h / 2 - 50 * size);
    pen.scale(size, size);
    pen.fill(outline(CLAIM.path));
  });
  for (const k of [0, 1, 2, 3]) part(pen, `desk${k}` as Part, (w, h) => screen(pen, rng, w, h, k));
}

/** A screen at the company: somebody's day as a list, a wave, a grid of faces or a map of what goes with what. */
function screen(pen: Pen, rng: Rng, w: number, h: number, kind: number): void {
  pen.fillStyle = '#04070c';
  pen.fillRect(0, 0, w, h);
  pen.fillStyle = '#3d5a78';
  pen.fillRect(0, 0, w, 9);
  const inks = ['#6fb7ff', '#ff9a3c', '#b6c6d8', '#ff5548', '#8f7bff'];
  if (kind === 0) for (let y = 17; y < h - 8; y += 9) {
    pen.fillStyle = inks[rng.next() < 0.75 ? 2 : rng.int(5)];
    pen.fillRect(8, y, rng.range(20, 60), 3);
    pen.fillRect(80, y, rng.range(30, 150), 3);
  } else if (kind === 1) for (let k = 0; k < 4; k++) {
    pen.strokeStyle = inks[k];
    pen.lineWidth = 1.6;
    pen.beginPath();
    for (let x = 6; x < w - 6; x += 2) pen.lineTo(x, 32 + k * 30 + Math.sin(x * (0.05 + k * 0.03)) * 9 * Math.sin(x * 0.021 + k) + rng.range(-2, 2));
    pen.stroke();
  } else if (kind === 2) for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) {
    const [x, y] = [8 + i * 34, 16 + j * 44];
    pen.fillStyle = rng.next() < 0.2 ? '#5a2f16' : '#16283a';
    pen.fillRect(x, y, 29, 38);
    pen.fillStyle = rng.next() < 0.2 ? '#ff9a3c' : '#7fa2c4';
    pen.beginPath();
    pen.arc(x + 14.5, y + 15, 7, 0, 7);
    pen.arc(x + 14.5, y + 38, 12, Math.PI, 0);
    pen.fill();
  } else {
    const dots = Array.from({ length: 26 }, () => [rng.range(14, w - 14), rng.range(20, h - 12)]);
    pen.strokeStyle = '#35506c';
    pen.lineWidth = 1;
    for (const [i, [x, y]] of dots.entries()) for (const [a, b] of dots.slice(i + 1)) if (Math.hypot(a - x, b - y) < 48) {
      pen.beginPath();
      pen.moveTo(x, y);
      pen.lineTo(a, b);
      pen.stroke();
    }
    for (const [i, [x, y]] of dots.entries()) {
      pen.fillStyle = inks[i % 5];
      pen.beginPath();
      pen.arc(x, y, i % 6 === 0 ? 5 : 2.4, 0, 7);
      pen.fill();
    }
  }
}
