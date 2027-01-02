/**
 * Which keepsakes you have, and which calls you heard, kept in this browser, and in the page's database where there is one, so that two computers
 * know the same. Both lists are put together, and nothing that was found is lost again, except when you start over.
 */

const KEY = 'telepath.keepsakes';
const PATH = 'play/keepsakes';
/** `since` is when somebody last started over. Lists from before that no longer count. */
export interface Kept { since: number; ids: string[] }

interface Doc { get(): Promise<{ exists: boolean; data(): unknown }>; set(what: object): Promise<unknown> }
const claude = (globalThis as { claude?: { use(name: 'db'): Promise<{ doc(path: string): Doc } | null> } }).claude;

const proper = (kept: unknown): kept is Kept => typeof kept === 'object' && kept !== null && Array.isArray((kept as Kept).ids) && typeof (kept as Kept).since === 'number';
/** Two lists as one. The later start wins, and of two with the same start everything counts. */
export function joined(a: Kept, b: Kept): Kept {
  if (a.since !== b.since) return a.since > b.since ? a : b;
  return { since: a.since, ids: [...new Set([...a.ids, ...b.ids])].toSorted() };
}

export class Keepsakes {
  private readonly key: string;
  private kept: Kept = { since: 0, ids: [] };
  private doc: Promise<Doc | null>;
  private saving = 0;
  /** Another computer knew more. */
  onMore: (ids: readonly string[]) => void = () => {};

  constructor(key = KEY, path = PATH) {
    this.key = key;
    try {
      const kept: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
      if (proper(kept)) this.kept = kept;
    } catch {
      // No storage in this frame, so they last until the page closes.
    }
    this.doc = claude?.use('db').then((d) => d?.doc(path) ?? null).catch(() => null) ?? Promise.resolve(null);
    void this.fetch();
  }

  get ids(): readonly string[] {
    return this.kept.ids;
  }

  add(id: string): void {
    if (this.kept.ids.includes(id)) return;
    this.kept = { ...this.kept, ids: [...this.kept.ids, id] };
    this.keep();
  }

  startOver(): void {
    this.kept = { since: Date.now(), ids: [] };
    this.keep();
  }

  private keep(): void {
    try {
      localStorage.setItem(this.key, JSON.stringify(this.kept));
    } catch {
      // See above.
    }
    // A few found one after the other are one thing to say.
    clearTimeout(this.saving);
    this.saving = globalThis.setTimeout(() => void this.send(), 4000) as unknown as number;
  }

  private async fetch(): Promise<void> {
    try {
      const snap = await (await this.doc)?.get();
      const theirs = snap?.exists ? snap.data() : null;
      if (!proper(theirs)) return;
      const both = joined(this.kept, theirs);
      if (both.since === this.kept.since && both.ids.length === this.kept.ids.length) return;
      this.kept = { since: both.since, ids: [...both.ids] };
      this.onMore(this.kept.ids);
      localStorage.setItem(this.key, JSON.stringify(this.kept));
    } catch {
      // Without the database this computer knows its own.
    }
  }

  /** Reads before it writes, so that what the other computer found meanwhile stays. */
  private async send(): Promise<void> {
    await this.fetch();
    await (await this.doc)?.set(this.kept).catch(() => {});
  }
}
