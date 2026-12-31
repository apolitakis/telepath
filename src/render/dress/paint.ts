/** The pictures behind the signs. Drawn with a pen in the browser, so this file stays out of the baker's way. */
import { ART_SIZE, css, glyph, part, type Pen } from './art.ts';
import { Rng } from '../../sim/rng.ts';

export function paintArt(id: string, pen: Pen): void {
  pen.clearRect(0, 0, ART_SIZE, ART_SIZE);
  if (id === 'coral') coral(pen, new Rng('coral', 'looks'));
  else if (id === 'hothouse') hothouse(pen, new Rng('hothouse', 'looks'));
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
