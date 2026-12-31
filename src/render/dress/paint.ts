/** The pictures behind the signs. Drawn with a pen in the browser, so this file stays out of the baker's way. */
import { ART_SIZE, css, glyph, part, type Pen } from './art.ts';
import { night } from './paint-night.ts';
import { Rng } from '../../sim/rng.ts';

export function paintArt(id: string, pen: Pen): void {
  pen.clearRect(0, 0, ART_SIZE, ART_SIZE);
  if (id === 'coral') coral(pen, new Rng('coral', 'looks'));
  else if (id === 'hothouse') hothouse(pen, new Rng('hothouse', 'looks'));
  else if (id === 'night') night(pen);
  else if (id === 'festival') festival(pen, new Rng('festival', 'looks'));
}

function coral(pen: Pen, rng: Rng): void {
  // A board of flaps, as in an old station, for whatever is traded here.
  part(pen, 'prices', (w, h) => {
    pen.fillStyle = css(0x0c5560);
    pen.fillRect(0, 0, w, h);
    const [cols, rows] = [13, 8];
    const [cw, ch] = [w / cols, h / rows];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const gap = i === 5 || i === 10;
      if (gap) continue;
      const pale = i > 10;
      pen.fillStyle = css(pale ? (rng.next() < 0.4 ? 0xee6a50 : 0xfff0e0) : rng.next() < 0.5 ? 0x0f6a74 : 0x11727b);
      pen.beginPath();
      pen.roundRect(i * cw + 4, j * ch + 5, cw - 8, ch - 10, 8);
      pen.fill();
      pen.strokeStyle = css(pale ? 0x0c5560 : 0xffe9d0);
      if (rng.next() < 0.9) glyph(pen, i * cw + cw * 0.22, j * ch + ch * 0.22, cw * 0.56, rng.int(26));
      pen.fillStyle = css(0x0a4650);
      pen.fillRect(i * cw + 4, j * ch + ch / 2 - 2, cw - 8, 4);
    }
  });
  part(pen, 'tides', (w, h) => {
    pen.fillStyle = css(0xf0cfb2);
    pen.fillRect(0, 0, w, h);
    const colors = [0xe98a68, 0xd8492f, 0xf2dfc8, 0x0a8d9c, 0x0a5568];
    colors.forEach((c, k) => {
      pen.fillStyle = css(c);
      pen.beginPath();
      pen.moveTo(0, h);
      for (let x = 0; x <= w; x += 8) pen.lineTo(x, h * (0.32 + k * 0.125) + Math.sin(x * 0.0061 * (1 + k * 0.13) + k * 1.9) * (92 - k * 9) + Math.sin(x * 0.017 + k) * 14);
      pen.lineTo(w, h);
      pen.fill();
    });
    pen.strokeStyle = css(0xfff0e0);
    pen.lineWidth = 5;
    for (let i = 1; i < 14; i++) {
      pen.beginPath();
      pen.arc((i * w) / 14, h * 0.13, 26, 0, 7);
      pen.stroke();
      pen.fillStyle = css(0xd29a34);
      pen.beginPath();
      pen.arc((i * w) / 14, h * 0.13, 26, Math.PI / 2, Math.PI * 1.5);
      const bulge = Math.cos((i / 14) * Math.PI * 2) * 26;
      pen.ellipse((i * w) / 14, h * 0.13, Math.abs(bulge), 26, 0, Math.PI * 1.5, Math.PI / 2, bulge < 0);
      pen.fill();
      glyph(pen, (i * w) / 14 - 15, h * 0.2, 30, i);
    }
  });
}

/** Labels, as a nursery that also has lawyers would print them. */
function hothouse(pen: Pen, rng: Rng): void {
  (['tagA', 'tagB'] as const).forEach((name, k) => part(pen, name, (w, h) => {
    const [ground, print, warm] = k ? [0xf2e6c4, 0x7a0f52, 0xf0930f] : [0x16a58a, 0xf7efd2, 0xffc93c];
    pen.fillStyle = css(ground);
    pen.beginPath();
    pen.moveTo(90, 0);
    pen.lineTo(w - 90, 0);
    pen.lineTo(w, 110);
    pen.lineTo(w, h);
    pen.lineTo(0, h);
    pen.lineTo(0, 110);
    pen.fill();
    pen.globalCompositeOperation = 'destination-out';
    pen.beginPath();
    pen.arc(w / 2, 70, 30, 0, 7);
    pen.fill();
    pen.globalCompositeOperation = 'source-over';
    pen.strokeStyle = pen.fillStyle = css(print);
    for (let i = 0; i < 4; i++) glyph(pen, 44 + i * 108, 140, 96, k * 9 + i + 3);
    // The plant itself, cut from a circle.
    pen.beginPath();
    pen.arc(w / 2, 420, 150, 0, 7);
    pen.fill();
    pen.fillStyle = css(ground);
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + (i - 3) * 0.44;
      pen.save();
      pen.translate(w / 2, 530);
      pen.rotate(a);
      pen.beginPath();
      pen.ellipse(118, 0, 92, k ? 19 : 26, 0, 0, 7);
      pen.fill();
      pen.restore();
    }
    pen.fillStyle = css(warm);
    pen.beginPath();
    pen.arc(w / 2, 530, 24, 0, 7);
    pen.fill();
    pen.fillStyle = css(print);
    for (let x = 44; x < w - 44;) {
      const bar = 3 + rng.int(4) * 4;
      pen.fillRect(x, 610, bar, 88);
      x += bar + 4 + rng.int(3) * 4;
    }
    pen.lineWidth = 3;
    for (let i = 0; i < 12; i++) glyph(pen, 44 + i * 36, 712, 26, 40 + i + k * 20);
  }));
}

/** Silk with gold on it, and paper that is mostly holes. */
function festival(pen: Pen, rng: Rng): void {
  (['tagA', 'tagB'] as const).forEach((name, k) => part(pen, name, (w, h) => {
    const [ground, deep] = k ? [0xc62d16, 0x8f1c10] : [0x17399a, 0x0f2768];
    pen.fillStyle = css(ground);
    pen.fillRect(0, 0, w, h);
    pen.strokeStyle = css(deep);
    pen.lineWidth = 7;
    // Traces of a circuit, woven in.
    for (let i = 0; i < 26; i++) {
      let [x, y] = [rng.int(16) * 34, rng.int(24) * 34];
      pen.beginPath();
      pen.moveTo(x, y);
      for (let j = 0; j < 5; j++) {
        if (j % 2) x += (rng.int(5) - 2) * 34;
        else y += (rng.int(7) - 3) * 34;
        pen.lineTo(x, y);
      }
      pen.stroke();
      pen.beginPath();
      pen.arc(x, y, 12, 0, 7);
      pen.stroke();
    }
    pen.strokeStyle = pen.fillStyle = css(0xe5ae42);
    pen.lineWidth = 10;
    pen.strokeRect(26, 26, w - 52, h - 52);
    // The old sign for being connected, turned into a rising sun.
    for (let i = 1; i <= 4; i++) {
      pen.lineWidth = 22;
      pen.beginPath();
      pen.arc(w / 2, 300, i * 46, Math.PI * 1.2, Math.PI * 1.8);
      pen.stroke();
    }
    pen.beginPath();
    pen.arc(w / 2, 292, 24, 0, 7);
    pen.fill();
    for (let i = 0; i < 3; i++) glyph(pen, w / 2 - 62, 356 + i * 126, 124, 60 + i + k * 11);
  }));
  part(pen, 'menu', (w, h) => {
    // Slips of wood, one for every bowl on offer. Some are turned around, because it has run out.
    pen.clearRect(0, 0, w, h);
    for (let i = 0; i < 12; i++) {
      const [x, wide] = [i * (w / 12) + 5, w / 12 - 10];
      const out = i === 4 || i === 9;
      pen.fillStyle = css(out ? 0x9a6a3c : [0xecdcbc, 0xe3cda2, 0xf0e2c6][i % 3]);
      pen.fillRect(x, 10 + rng.int(12), wide, h - 34);
      if (out) continue;
      pen.fillStyle = css(0xc62d16);
      pen.fillRect(x, 24, wide, 16);
      pen.strokeStyle = pen.fillStyle = css(i % 5 === 2 ? 0xc62d16 : 0x2a2140);
      for (let j = 0; j < 4; j++) glyph(pen, x + 9, 58 + j * 74, wide - 18, 200 + i * 4 + j);
    }
  });
  part(pen, 'noren', (w, h) => {
    // A door curtain in five strips, with one great bowl over all of them.
    pen.clearRect(0, 0, w, h);
    pen.fillStyle = css(0x17399a);
    for (let i = 0; i < 5; i++) pen.fillRect((i * w) / 5 + 5, 0, w / 5 - 10, h - rng.int(10));
    pen.globalCompositeOperation = 'source-atop';
    pen.fillStyle = pen.strokeStyle = css(0xf0e2c6);
    pen.beginPath();
    pen.arc(w / 2, 150, 128, 0, Math.PI);
    pen.fill();
    pen.fillRect(w / 2 - 60, 262, 120, 26);
    pen.lineWidth = 11;
    for (let i = 0; i < 7; i++) {
      pen.beginPath();
      for (let y = 0; y <= 12; y++) pen.lineTo(w / 2 - 96 + i * 32 + Math.sin(y * 1.1 + i) * 9, 20 + y * 10);
      pen.stroke();
    }
    for (const x of [90, w - 200]) glyph(pen, x, 110, 110, x);
    pen.globalCompositeOperation = 'source-over';
  });
  part(pen, 'cables', (w, h) => {
    // The old net as sailors would have drawn it: every cable that once lay in the sea, in gold.
    pen.fillStyle = css(0x123a86);
    pen.fillRect(0, 0, w, h);
    pen.lineWidth = 5;
    pen.strokeStyle = css(0x2b62b8);
    for (let y = 20; y < h + 40; y += 34) for (let x = (y / 34) % 2 ? 0 : 46; x < w + 60; x += 92) for (const r of [18, 32, 46]) {
      pen.beginPath();
      pen.arc(x, y, r, Math.PI, Math.PI * 2);
      pen.stroke();
    }
    const lands: [number, number, number][] = [[250, 250, 170], [520, 590, 140], [1010, 240, 190], [1190, 610, 120], [1560, 330, 210], [1880, 620, 130]];
    for (const [x, y, r] of lands) for (const [k, c] of [[1.12, 0xe5ae42], [1.05, 0xecdcbc], [0.8, 0xc62d16], [0.52, 0xe8643a], [0.24, 0xecdcbc]] as const) {
      pen.fillStyle = css(c);
      pen.beginPath();
      for (let a = 0; a < 64; a++) {
        const q = (a / 64) * Math.PI * 2;
        const d = r * k * (0.8 + 0.13 * Math.sin(q * 3 + x) + 0.09 * Math.sin(q * 5 + y) + 0.05 * Math.sin(q * 11));
        pen.lineTo(x + Math.cos(q) * d * 1.15, y + Math.sin(q) * d * 0.8);
      }
      pen.fill();
    }
    pen.strokeStyle = pen.fillStyle = css(0xeeb84a);
    for (let i = 0; i < 26; i++) {
      const [a, b] = [lands[i % 6], lands[(i * 5 + 1 + (i >> 2)) % 6]];
      if (a === b) continue;
      const from = [a[0] + (rng.next() - 0.5) * a[2] * 1.6, a[1] + (rng.next() - 0.5) * a[2]];
      const to = [b[0] + (rng.next() - 0.5) * b[2] * 1.6, b[1] + (rng.next() - 0.5) * b[2]];
      pen.lineWidth = 3 + rng.int(3);
      pen.beginPath();
      pen.moveTo(from[0], from[1]);
      const lift = (rng.next() - 0.5) * 420;
      pen.bezierCurveTo(from[0] + (to[0] - from[0]) * 0.3, from[1] + lift, from[0] + (to[0] - from[0]) * 0.7, to[1] + lift, to[0], to[1]);
      pen.stroke();
      for (const [x, y] of [from, to]) {
        pen.beginPath();
        pen.arc(x, y, 9, 0, 7);
        pen.fill();
      }
    }
    pen.lineWidth = 14;
    pen.strokeRect(16, 16, w - 32, h - 32);
    for (let i = 0; i < 4; i++) glyph(pen, w - 110, 60 + i * 74, 62, 300 + i);
  });
  (['strip', 'strip2'] as const).forEach((name, k) => part(pen, name, (w, h) => {
    const n = 8;
    const size = w / n;
    for (let i = 0; i < n; i++) {
      pen.save();
      pen.translate(i * size, 0);
      pen.globalCompositeOperation = 'source-over';
      pen.fillStyle = css((k ? [0xc62d16, 0xecdcbc, 0xe0a030, 0x17399a] : [0x17399a, 0xe0a030, 0xc62d16, 0xecdcbc])[i % 4]);
      pen.fillRect(6, 0, size - 12, h - 34);
      // A hem of points.
      for (let j = 0; j < 6; j++) {
        pen.beginPath();
        pen.arc(6 + ((j + 0.5) * (size - 12)) / 6, h - 36, (size - 12) / 12, 0, Math.PI);
        pen.fill();
      }
      pen.globalCompositeOperation = 'destination-out';
      const [cx, cy] = [size / 2, h * 0.44];
      const hole = (x: number, y: number, rx: number, ry: number, turn = 0): void => {
        pen.beginPath();
        pen.ellipse(x, y, rx, ry, turn, 0, 7);
        pen.fill();
      };
      const kind = (i + k * 3) % 4;
      if (kind === 0) for (let j = 0; j < 12; j++) hole(cx + Math.cos((j / 12) * 6.283) * 52, cy + Math.sin((j / 12) * 6.283) * 52, 22, 7, (j / 12) * 6.283);
      else if (kind === 1) {
        pen.lineWidth = 12;
        for (let j = 1; j <= 3; j++) {
          pen.beginPath();
          pen.arc(cx, cy + 40, j * 27, Math.PI * 1.18, Math.PI * 1.82);
          pen.stroke();
        }
      } else if (kind === 2) {
        hole(cx, cy, 70, 34);
        pen.globalCompositeOperation = 'source-over';
        hole(cx, cy, 25, 25);
        pen.globalCompositeOperation = 'destination-out';
        hole(cx, cy, 10, 10);
      } else for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if ((a + b) % 2 === 0) hole(cx + a * 27, cy + b * 27, 14, 14);
      if (kind === 0) hole(cx, cy, 17, 17);
      for (let j = 0; j < 7; j++) for (const y of [16, h - 58]) hole(28 + (j * (size - 56)) / 6, y, 7, 7);
      for (let j = 0; j < 4; j++) for (const x of [24, size - 24]) hole(x, 48 + j * 30, 6, 10);
      pen.restore();
    }
  }));
}
