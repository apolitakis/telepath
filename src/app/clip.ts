import { captioned, gif } from './gif.ts';

/** How many seconds are kept, how many pictures a second, and how wide they are. Together that is a file of a few megabytes. */
export const SECONDS = 5;
const RATE = 12.5;
const WIDE = 480;
/** Below the picture: what was pressed, where, and how fast it ran. */
const LINE = 18;

interface Shot { picture: HTMLCanvasElement; pen: CanvasRenderingContext2D; line: string }

function fresh(tall: number): Shot {
  const picture = document.createElement('canvas');
  [picture.width, picture.height] = [WIDE, tall];
  const pen = picture.getContext('2d', { alpha: false })!;
  pen.imageSmoothingQuality = 'medium';
  return { picture, pen, line: '' };
}

/** Remembers the last few seconds of the picture, small, and makes a file of them. The copies stay on the graphics card until then, so playing pays next to nothing. */
export class Clip {
  private shots: Shot[] = [];
  private last = 0;
  private tall = 270;

  /** Right after the picture was drawn, while the canvas still holds it. */
  keep(now: number, canvas: HTMLCanvasElement, line: () => string): void {
    if (now - this.last < 1000 / RATE - 2) return;
    this.last = now;
    const tall = Math.round((WIDE * canvas.height) / canvas.width / 2) * 2;
    if (tall !== this.tall) this.shots = [];
    this.tall = tall;
    // The oldest one is painted over.
    const shot = this.shots.length >= SECONDS * RATE ? this.shots.shift()! : fresh(tall);
    shot.pen.drawImage(canvas, 0, 0, WIDE, tall);
    shot.line = line();
    this.shots.push(shot);
  }

  get seconds(): number {
    return this.shots.length / RATE;
  }

  async file(progress: (done: number) => void): Promise<Blob> {
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [WIDE, this.tall + LINE];
    const pen = canvas.getContext('2d', { willReadFrequently: true })!;
    pen.font = '600 11px ui-monospace, monospace';
    pen.textBaseline = 'middle';
    const pictures = this.shots.map(({ picture, line }) => {
      pen.fillStyle = '#0b0c0e';
      pen.fillRect(0, this.tall, WIDE, LINE);
      pen.drawImage(picture, 0, 0, WIDE, this.tall);
      pen.fillStyle = '#efece3';
      pen.fillText(line, 6, this.tall + LINE / 2 + 0.5, WIDE - 12);
      return pen.getImageData(0, 0, canvas.width, canvas.height).data;
    });
    const bytes = await gif(pictures, canvas.width, canvas.height, Math.round(100 / RATE), async (done) => {
      progress(done);
      await new Promise((go) => setTimeout(go));
    });
    return new Blob([bytes], { type: 'image/gif' });
  }
}

/** The clip with a note under it. */
export async function noted(file: Blob, words: string): Promise<Blob> {
  const said = words.trim();
  if (!said) return file;
  const canvas = document.createElement('canvas');
  const pen = canvas.getContext('2d', { willReadFrequently: true })!;
  const font = '600 13px ui-monospace, monospace';
  pen.font = font;
  const lines: string[] = [];
  for (const part of said.split('\n')) {
    let line = '';
    for (const word of part.split(' ')) {
      if (line && pen.measureText(`${line} ${word}`).width > WIDE - 16) {
        lines.push(line);
        line = word;
      } else line = line ? `${line} ${word}` : word;
    }
    lines.push(line);
  }
  [canvas.width, canvas.height] = [WIDE, lines.length * 18 + 12];
  pen.fillStyle = '#0b0c0e';
  pen.fillRect(0, 0, WIDE, canvas.height);
  pen.font = font;
  pen.textBaseline = 'middle';
  pen.fillStyle = '#efece3';
  lines.forEach((line, i) => pen.fillText(line, 8, 15 + i * 18, WIDE - 16));
  const bytes = captioned(new Uint8Array(await file.arrayBuffer()), pen.getImageData(0, 0, WIDE, canvas.height).data, canvas.height, said);
  return new Blob([bytes], { type: 'image/gif' });
}

interface Claude {
  use(name: 'downloads'): Promise<{ save(file: { filename: string; data: Blob }): Promise<unknown> } | null>;
  use(name: 'assets'): Promise<{ upload(file: Blob): Promise<{ id: string }> } | null>;
}
const claude = (window as { claude?: Claude }).claude;

/** On the private page a file goes through the page's own door. Anywhere else a link will do. */
export async function save(file: Blob, filename: string): Promise<void> {
  const door = await claude?.use('downloads').catch(() => null);
  if (door) return void (await door.save({ filename, data: file }));
  // Inside a page of another site a download without that door goes nowhere, and nothing says so.
  if (window.self !== window.top) throw new Error('No way to save from here');
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  Object.assign(a, { href: url, download: filename });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Leaves it on the private page, where Claude finds it. Null where that can't be done. */
export const shelf = claude?.use('assets').catch(() => null) ?? Promise.resolve(null);
