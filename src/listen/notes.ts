import { NAME } from '../content/name.ts';

/**
 * Alex's notes on the music and sounds. They live in the page's own database, where Claude reads and answers them. Until that is
 * reached, or without it, they wait in this browser.
 */
export interface Note {
  id: string;
  /** What it is about, in words: "Curfew, bar 21, Hunted". */
  about: string;
  song: string | null;
  bar: number | null;
  level: number | null;
  text: string;
  /** Milliseconds since 1970. */
  at: number;
  /** Which version of the music was playing. */
  build: string;
  sent: boolean;
  /** What Claude did about it. */
  answer: string;
}

interface Snapshot { id: string; data(): Record<string, unknown> | undefined }
interface Database {
  collection(path: string): { onSnapshot(next: (s: { docs: Snapshot[]; metadata: { fromCache: boolean } }) => void, error?: (e: unknown) => void): () => void };
  doc(path: string): { set(data: object): Promise<void>; update(data: object): Promise<void>; delete(): Promise<void> };
}
interface Comments {
  canSendToClaude(): Promise<string>;
  anchorFor(el: Element): Promise<unknown>;
  sendToClaude(target: { anchor: unknown; text: string }): Promise<unknown>;
}
declare global {
  interface Window {
    claude?: { use(name: 'db'): Promise<Database | null>; use(name: 'comments'): Promise<Comments | null> };
  }
}

const WAITING = 'telepath.sound-notes';

function readWaiting(): Note[] {
  try {
    return JSON.parse(localStorage.getItem(WAITING) ?? '[]') as Note[];
  } catch {
    return [];
  }
}

export class Notes {
  private db: Database | null = null;
  private comments: Comments | null = null;
  private stored: Note[] = [];
  /** Written here and not yet in the database. */
  private waiting = readWaiting();
  private readonly changed: () => void;

  constructor(changed: () => void) {
    this.changed = changed;
    void this.connect();
  }

  get all(): Note[] {
    const known = new Set(this.stored.map((n) => n.id));
    return [...this.stored, ...this.waiting.filter((n) => !known.has(n.id))].toSorted((a, b) => b.at - a.at);
  }

  private async connect(): Promise<void> {
    if (!window.claude) return;
    void window.claude.use('comments').then((c) => (this.comments = c), () => {});
    try {
      this.db = await window.claude.use('db');
    } catch {
      this.db = null;
    }
    this.db?.collection('notes').onSnapshot((s) => {
      this.stored = s.docs.map((d) => ({ sent: false, answer: '', about: '', text: '', ...d.data(), id: d.id }) as Note);
      this.changed();
    }, () => {
      this.db = null;
      this.changed();
    });
    for (const note of this.waiting) await this.push(note);
    this.changed();
  }

  /** Into the database, and out of this browser once it is there. */
  private async push(note: Note): Promise<void> {
    if (!this.db) return;
    try {
      const { id, ...body } = note;
      await this.db.doc(`notes/${id}`).set(body);
      if (!this.stored.some((n) => n.id === id)) this.stored.push(note);
      this.keep(this.waiting.filter((n) => n.id !== id));
    } catch {
      // It stays in this browser and is tried again on the next visit.
    }
  }

  private keep(waiting: Note[]): void {
    this.waiting = waiting;
    try {
      localStorage.setItem(WAITING, JSON.stringify(waiting));
    } catch {
      // Private windows may refuse. The note is still on the page.
    }
    this.changed();
  }

  add(note: Omit<Note, 'id' | 'at' | 'sent' | 'answer'>): void {
    const whole: Note = { ...note, id: crypto.randomUUID(), at: Date.now(), sent: false, answer: '' };
    this.keep([...this.waiting, whole]);
    void this.push(whole);
  }

  async remove(id: string): Promise<void> {
    this.keep(this.waiting.filter((n) => n.id !== id));
    if (!this.stored.some((n) => n.id === id)) return;
    await this.db?.doc(`notes/${id}`).delete();
    this.stored = this.stored.filter((n) => n.id !== id);
    this.changed();
  }

  /** The notes Claude hasn't been told about, as text, oldest first. */
  get unsent(): Note[] {
    return this.all.filter((n) => !n.sent).toReversed();
  }

  /** Hands the unsent notes to Claude, or says they have to be copied instead. */
  async send(from: Element): Promise<'sent' | 'copy'> {
    const notes = this.unsent;
    try {
      if (!this.comments || (await this.comments.canSendToClaude()) !== 'available') return 'copy';
      const anchor = await this.comments.anchorFor(from);
      // A comment holds 4 KiB. The database has every note in full.
      const text = `Notes on the sound of ${NAME}, also in this page's database under "notes":\n${asText(notes)}`;
      await this.comments.sendToClaude({ anchor, text: text.length > 1300 ? `${text.slice(0, 1300)}\n(the rest is in the database)` : text });
    } catch {
      return 'copy';
    }
    await this.markSent(notes);
    return 'sent';
  }

  async markSent(notes: Note[]): Promise<void> {
    const ids = new Set(notes.map((n) => n.id));
    this.stored = this.stored.map((n) => (ids.has(n.id) ? { ...n, sent: true } : n));
    this.keep(this.waiting.map((n) => (ids.has(n.id) ? { ...n, sent: true } : n)));
    for (const { id } of notes) await this.db?.doc(`notes/${id}`).update({ sent: true }).catch(() => {});
  }
}

export function asText(notes: Note[]): string {
  return notes.map((n) => `- ${n.about}: ${n.text}`).join('\n');
}
