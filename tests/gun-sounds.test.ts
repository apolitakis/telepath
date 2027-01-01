import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import SHEETS from '../src/assets/gun-sounds.json';
import { around, type Feeler } from '../src/audio/walls.ts';
import { takesOf } from '../src/audio/samples.ts';
import { SOUNDS } from '../src/audio/sfx.ts';
import { GUNS as ROSTER } from '../src/content/index.ts';
import { FIRING } from '../src/listen/firing.ts';

const NAMES = ['pistol', 'taken', 'revolver', 'twins', 'shotgun', 'carbine', 'rifle', 'dart'];
const EARS = { x: 0, y: 1.6, z: 0, yaw: 0 };

describe('the recordings', () => {
  it('has at least six shots of every gun, and every small part', () => {
    for (const gun of NAMES) {
      expect(takesOf('shots', gun, 'shot'), gun).toBeGreaterThanOrEqual(6);
      if (gun !== 'dart') expect(takesOf('shots', gun, 'far'), gun).toBeGreaterThanOrEqual(4);
      for (const part of ['home', 'dry', 'ready']) expect(takesOf('hands', `${gun}-hands`, part), `${gun} ${part}`).toBeGreaterThan(0);
    }
  });

  it('knows every gun that the game has', () => {
    for (const gun of Object.keys(ROSTER)) expect(NAMES).toContain(gun);
  });

  it('lists only what the files hold', () => {
    for (const sheet of ['shots', 'hands'] as const) {
      // A FLAC file says at its start how many samples it has, 48,000 a second.
      const long = Number(readFileSync(`public/sounds/${sheet}.flac`).readBigUInt64BE(18) & 0xf_ffff_ffffn) / 48_000;
      const takes = Object.values(SHEETS[sheet]).flatMap((parts) => Object.values(parts as Record<string, number[][]>).flat());
      for (const [at, seconds, loudest] of takes) {
        expect(at + seconds).toBeLessThanOrEqual(long);
        expect(loudest).toBeLessThan(seconds);
      }
    }
  });

  it('has a sound for all that the listening page plays', () => {
    for (const { shots, reload } of Object.values(FIRING)) for (const b of [...shots, ...reload]) expect(SOUNDS).toHaveProperty(b.what);
  });
});

describe('walls that answer', () => {
  /** One endless wall, ten meters to the right. */
  const wall: Feeler = (x, _y, _z, dx, _dy, _dz, far) => (dx > 0 && (10 - x) / dx <= far ? (10 - x) / dx : null);

  it('answers after the way there and back, from the side of the wall', () => {
    const { echoes, roof } = around(wall, { x: 0, y: 1.6, z: 0 }, EARS);
    expect(roof).toBe(0);
    const first = echoes.toSorted((a, b) => a.late - b.late)[0];
    expect(first.late).toBeGreaterThan(0.055);
    expect(first.late).toBeLessThan(0.065);
    expect(first.from.x).toBeGreaterThan(0);
  });

  it('hears nothing in the open and a roof in a room', () => {
    expect(around(() => null, { x: 0, y: 1, z: 0 }, EARS)).toEqual({ roof: 0, street: 0, echoes: [] });
    expect(around(() => 3, { x: 0, y: 1, z: 0 }, EARS).roof).toBeCloseTo(1);
  });
});
