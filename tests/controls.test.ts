import { describe, expect, it } from 'vitest';
import { KEYS, MOVES, PADS } from '../src/app/controls.ts';
import { CONTROLS } from '../src/ui/pages.ts';
import { ACTIONS } from '../src/ui/prompts.ts';

/** What may share a button, because only one of the two can happen at a time. */
const SHARED = [
  // A tap and a hold.
  'dash+sprint',
  // Reload only works with nothing to use in reach, and the keyboard has a key for each.
  'load+use',
];

describe('The controls', () => {
  it('give every key and button one thing to do', () => {
    const doubles = [...KEYS, ...PADS].filter(([, does]) => does.length > 1).map(([button, does]) => `${button} ${does.toSorted().join('+')}`);
    expect(doubles.filter((d) => !SHARED.includes(d.split(' ')[1]))).toEqual([]);
    expect(KEYS.get('KeyR')).toEqual(['load']);
    expect([...KEYS.keys()].filter((key) => key in MOVES)).toEqual([]);
  });

  it('do what the controls page says, which lists every one of them', () => {
    for (const [action, [key, pad]] of Object.entries(ACTIONS)) {
      expect(KEYS.get(key), `${action} on ${key}`).toContain(action);
      if (pad) expect(PADS.get(pad), `${action} on ${pad}`).toContain(action);
    }
    const listed = CONTROLS.flatMap(([, actions]) => actions.map(([action]) => action));
    expect(Object.keys(ACTIONS).filter((a) => !listed.includes(a as keyof typeof ACTIONS))).toEqual([]);
    expect(listed.filter((a, i) => listed.indexOf(a) !== i)).toEqual([]);
  });
});
