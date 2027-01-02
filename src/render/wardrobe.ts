import type { IUniform, ShaderMaterial, Texture } from 'three';

/** A thing's large pictures, the small ones it wears otherwise, and how it stands with them right now. */
interface Suit { sheets: { at: IUniform<Texture>; large: Texture; small: Texture }[]; bytes: number; away: number; here: boolean; seen: number }
interface Worn { material: ShaderMaterial; name?: string }

const SHEETS = ['map', 'bump', 'orm', 'glows'];
/** Who is already here gives up its place only to what is this much nearer, so that nothing swaps back and forth. */
const HOLD = 0.7;

/**
 * Pictures lie on the graphics card without any packing, and the large ones of one thing take up to 200 MB there. So all things wear their small
 * ones, and the nearest get their large ones as long as there is room. What leaves makes room only when somebody else needs it.
 */
export class Wardrobe {
  private readonly suits = new Map<string, Suit>();
  /** Bytes of large pictures on the card right now. */
  held = 0;
  private frame = 0;
  private busy = false;

  /** `whole` and `light` are the same thing twice, with the same names for what is painted alike. */
  keep(file: string, whole: readonly Worn[], light: readonly Worn[]): void {
    const sheets: Suit['sheets'] = [];
    const done = new Set<ShaderMaterial>();
    for (const { material, name } of whole) {
      const other = light.find((l) => l.name === name)?.material;
      if (!other || done.has(material)) continue;
      done.add(material);
      for (const k of SHEETS) {
        const at = material.uniforms[k] as IUniform<Texture | null> | undefined, small = other.uniforms[k]?.value as Texture | null | undefined;
        if (at?.value && small) sheets.push({ at: at as IUniform<Texture>, large: at.value, small });
      }
    }
    if (!sheets.length) return;
    this.suits.set(file, { sheets, bytes: [...new Set(sheets.map((s) => s.large))].reduce((n, t) => n + weight(t), 0), away: Infinity, here: false, seen: 0 });
    for (const s of sheets) s.at.value = s.small;
  }

  /** Somebody is about to draw this thing, so many meters away. */
  ask(file: string, away: number): void {
    const s = this.suits.get(file);
    if (!s) return;
    if (s.seen !== this.frame) s.away = Infinity;
    s.seen = this.frame;
    s.away = Math.min(s.away, Math.max(0, away));
  }

  /** Everybody in small pictures, for a look around that is small itself. */
  plain(): void {
    for (const { sheets } of this.suits.values()) for (const s of sheets) s.at.value = s.small;
  }

  /** Before each picture: who wears what. `room` is in bytes. With `atOnce` nobody waits for a picture that is still being opened. */
  settle(room: number, atOnce: boolean): void {
    const all = [...this.suits.values()];
    const near = all.filter((s) => s.seen === this.frame && s.away < Infinity).toSorted((a, b) => a.away * (a.here ? HOLD : 1) - b.away * (b.here ? HOLD : 1));
    let left = room;
    const may = new Set(near.filter((s) => s.bytes <= left && ((left -= s.bytes), true)));
    for (const s of near) {
      if (s.here || !may.has(s)) continue;
      if (atOnce) this.enter(s, may, room);
      else if (!this.busy) void this.open(s);
    }
    if (this.held > room) this.leave(all, may, room);
    for (const s of all) for (const q of s.sheets) q.at.value = s.here ? q.large : q.small;
    this.frame++;
  }

  private enter(s: Suit, may: ReadonlySet<Suit>, room: number): void {
    s.here = true;
    this.held += s.bytes;
    if (this.held > room) this.leave([...this.suits.values()], may, room);
  }

  /** Who was seen longest ago goes first, then who is farthest. */
  private leave(all: readonly Suit[], may: ReadonlySet<Suit>, room: number): void {
    for (const s of all.filter((q) => q.here && !may.has(q)).toSorted((a, b) => a.seen - b.seen || b.away - a.away)) {
      if (this.held <= room) return;
      s.here = false;
      this.held -= s.bytes;
      for (const q of s.sheets) q.large.dispose();
    }
  }

  /** Opens the pictures beside the game, one thing at a time, so that nothing stutters when they arrive. */
  private async open(s: Suit): Promise<void> {
    this.busy = true;
    try {
      const sheets = [...new Set(s.sheets.map((q) => q.large))];
      const opened = await Promise.all(sheets.map((t) => createImageBitmap(t.image as HTMLImageElement, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })));
      sheets.forEach((t, i) => {
        const packed: unknown = t.image;
        t.image = opened[i];
        t.onUpdate = () => {
          // It is on the card now. What stays here is the packed one, for the next time.
          t.image = packed;
          t.onUpdate = null;
          opened[i].close();
        };
      });
    } catch {
      // Then the card's own way has to do, which holds up one picture.
    }
    if (!s.here) this.held += s.bytes;
    s.here = true;
    this.busy = false;
  }
}

/** What a picture takes on the card, with its smaller copies. */
const weight = (t: Texture): number => {
  const { width, height } = t.image as { width: number; height: number };
  return Math.round((width * height * 4 * 4) / 3);
};

export const wardrobe = new Wardrobe();
/** Room for large pictures at each level of the setting, in bytes. */
export const ROOM = [0, 0.75e9, 2e9, Infinity] as const;
