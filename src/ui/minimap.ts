import { arrow, flag, watch } from './citymap.ts';
import type { Sheet } from './chart.ts';
import { h } from './dom.ts';

const SIZE = 190;
/** Somebody or something to show: police that come, for one, the marker of a time trial while it's in view, or the gates of a race. */
export interface Dot { x: number; z: number; color: string; as?: 'trial' | 'gate' | 'next' | 'keepsake' | 'rare'; /** How far over or under you it is, for an arrow beside it. */ up?: number }

/** The small map in the corner: a round window in the large one, with the way you look up, or north up. */
export class Minimap {
  readonly root = h('div.minimap', { hidden: true });
  chart: Sheet;
  private readonly canvas = h('canvas') as HTMLCanvasElement;
  private readonly en = h('b');
  private readonly ja = h('span');
  private scale = 1;
  private last = '';

  constructor(chart: Sheet) {
    this.chart = chart;
    this.root.append(this.canvas, h('p', null, this.en, this.ja));
  }

  /** `height` is how far over the ground you are: from high up one sees more. */
  draw(x: number, z: number, yaw: number, height: number, turns: boolean, mark: { x: number; z: number } | null, dots: readonly Dot[], ui: number, seconds: number): void {
    const px = Math.round(SIZE * ui * Math.min(2, devicePixelRatio));
    const want = 1.25 / (1 + Math.max(0, height - 6) / 55);
    this.scale += (want - this.scale) * Math.min(1, seconds * 2.5);
    const now = [x.toFixed(1), z.toFixed(1), turns ? yaw.toFixed(3) : 0, yaw.toFixed(2), this.scale.toFixed(3), mark?.x, mark?.z, px, dots.map((d) => `${d.x.toFixed(0)} ${d.z.toFixed(0)} ${Math.sign(Math.trunc((d.up ?? 0) / 3.5))}`)].join();
    if (now === this.last) return;
    const { canvas } = this;
    if (canvas.width !== px) canvas.width = canvas.height = px;
    const c = canvas.getContext('2d')!;
    const k = px / SIZE, scale = this.scale * k;
    const turn = turns ? yaw : 0;
    this.last = this.chart.ground(c, x, z, scale, turn, px, px, 3, false) ? now : '';
    const at = (wx: number, wz: number, rim: number): [number, number] => {
      const [a, b] = [(wx - x) * scale, (wz - z) * scale];
      let [u, v] = [a * Math.cos(turn) - b * Math.sin(turn), a * Math.sin(turn) + b * Math.cos(turn)];
      const far = Math.hypot(u, v), most = px / 2 - rim;
      if (far > most) [u, v] = [(u / far) * most, (v / far) * most];
      return [px / 2 + u, px / 2 + v];
    };
    for (const d of dots) {
      if (d.as === 'trial') {
        if (Math.hypot(d.x - x, d.z - z) * scale < px / 2 - 9 * k) watch(c, at(d.x, d.z, 9 * k), 6 * k, d.color);
        continue;
      }
      if (d.as === 'keepsake' || d.as === 'rare') {
        if (Math.hypot(d.x - x, d.z - z) * scale > px / 2 - 7 * k) continue;
        const [u, v] = at(d.x, d.z, 7 * k), r = (d.as === 'rare' ? 6.5 : 4.4) * k;
        c.beginPath();
        // A square on its corner, or an arrow where it's a good way up or down.
        const up = (d.up ?? 0) > 3.5 ? 1 : (d.up ?? 0) < -3.5 ? -1 : 0;
        for (const [a, b] of up ? [[0, -up], [1, up * 0.8], [-1, up * 0.8]] : [[0, -1], [1, 0], [0, 1], [-1, 0]]) c.lineTo(u + a * r, v + b * r);
        c.closePath();
        c.fillStyle = d.color;
        c.strokeStyle = '#08090b';
        c.lineWidth = 2 * k;
        c.stroke();
        c.fill();
        continue;
      }
      const [u, v] = at(d.x, d.z, 8 * k);
      c.beginPath();
      c.arc(u, v, (d.as === 'gate' ? 6.5 : d.as === 'next' ? 3.5 : 4.5) * k, 0, 7);
      c.fillStyle = d.color;
      c.strokeStyle = '#08090b';
      c.lineWidth = 2 * k;
      c.fill();
      c.stroke();
    }
    if (mark) flag(c, at(mark.x, mark.z, 11 * k), 6 * k);
    const [nx, nz] = this.chart.north;
    const [u, v] = at(x + nx * 1e5, z + nz * 1e5, 10 * k);
    c.font = `800 ${13 * k}px 'Schibsted Grotesk Variable', sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineWidth = 4 * k;
    c.strokeStyle = '#08090b';
    c.fillStyle = '#efece3';
    c.strokeText('N', u, v);
    c.fillText('N', u, v);
    arrow(c, [px / 2, px / 2], turns ? 0 : -yaw, 7.5 * k);
    const said = this.chart.caption(x, z);
    if (!said) return;
    const { en, ja } = said;
    if (this.en.textContent !== en || this.ja.textContent !== ja) [this.en.textContent, this.ja.textContent] = [en, ja];
  }
}
