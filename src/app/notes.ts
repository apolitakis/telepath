import { NAME } from '../content/name.ts';
import type { World } from '../sim/world.ts';

const KEY = 'telepath.notes';

/** What Alex thought, with where and when. They stay in this browser until somebody copies them out. */
export interface Note {
  text: string;
  at: string;
  place: string;
  more: string;
  version: string;
}

export function readNotes(): Note[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]') as Note[];
  } catch {
    return [];
  }
}

export function addNote(w: World, text: string, more: string, version: string): Note[] {
  const p = w.player;
  const round = (v: number, k = 10): number => Math.round(v * k) / k;
  const degrees = (v: number): number => Math.round((v * 180) / Math.PI);
  // The place is written the way the address bar takes it, so a note can be stood in.
  const note: Note = { text, at: new Date().toISOString(), place: [round(p.x), round(p.y), round(p.z), degrees(p.yaw), degrees(p.pitch)].join(), more, version };
  const notes = [...readNotes(), note];
  try {
    localStorage.setItem(KEY, JSON.stringify(notes));
  } catch {
    // This frame keeps nothing. The caller still has the list for this visit.
  }
  return notes;
}

export function asText(notes: readonly Note[]): string {
  return [`Notes on ${NAME}`, ...notes.map((n) => `- "${n.text}" (at ${n.place}, ${n.more}, build ${n.version}, ${n.at.slice(0, 16).replace('T', ' ')} UTC)`)].join('\n');
}

export function clearNotes(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing kept, nothing to clear.
  }
}
