import type { World } from '../sim/world.ts';
import { probe } from './probe.ts';

/**
 * The private page moves to a new version by itself, also while somebody plays. So the game tells the page's database
 * that it is being played, which is looked at before an update, and after one it starts again where you were.
 */

const SPOT = 'telepath.spot';
/** Milliseconds between two looks at where you are, between two words to the database, and how old a place may be. */
const LOOK = 2000;
const TELL = 60_000;
const OLD = 120_000;

export interface Spot { map: string; situation: string; system: string; at: [x: number, y: number, z: number, yaw: number, pitch: number]; hands: [string, string]; god: boolean }
interface Kept extends Spot { build: string; when: number }

interface Shelf { doc(path: string): { set(what: object): Promise<unknown> } }
const claude = (globalThis as { claude?: { use(name: 'db'): Promise<Shelf | null> } }).claude;
const db = claude?.use('db').catch(() => null);

/** Where you were, if the game has changed under you a moment ago. Your own reload begins at the title as always. */
export function lastSpot(build: string, now = Date.now()): Spot | null {
  try {
    const kept = JSON.parse(localStorage.getItem(SPOT) ?? 'null') as Kept | null;
    localStorage.removeItem(SPOT);
    if (!kept || kept.build === build || now - kept.when > OLD || kept.at.length !== 5 || !kept.at.every(Number.isFinite)) return null;
    return kept;
  } catch {
    return null;
  }
}

let looked = 0;
let said = 0;
/** Called on every frame that is played. */
export function stay(build: string, w: World, where: () => Omit<Spot, 'at' | 'god'> & { pitch: number }): void {
  const now = Date.now();
  if (now - looked > LOOK && w.player.grounded && !w.player.gone) {
    looked = now;
    const { pitch, ...rest } = where();
    const { x, y, z, yaw } = w.player;
    const kept: Kept = { ...rest, at: [x, y, z, yaw, pitch], god: w.god, build, when: now };
    try {
      localStorage.setItem(SPOT, JSON.stringify(kept));
    } catch {
      // No storage in this frame, so an update starts at the title.
    }
  }
}

/** Tells the database that somebody plays. Called on every frame that is played, tutorials included. */
export function tell(build: string): void {
  const now = Date.now();
  if (now - said < TELL || !db) return;
  said = now;
  void db.then((d) => d?.doc('play/last').set({ at: now, build })).catch(() => {});
}

/** Tells the database that the game is loading, and once the title shows, after how many seconds. A loading that never ends stays there without them. */
export function opening(build: string, seconds: number | null = null): void {
  void db?.then((d) => d?.doc('play/open').set({ at: Date.now(), build, seconds, agent: navigator.userAgent })).catch(() => {});
  if (seconds !== null) void db?.then(async (d) => d?.doc('play/store').set({ at: Date.now(), build, agent: navigator.userAgent, ...(await probe()) })).catch(() => {});
}
