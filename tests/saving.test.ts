import { expect, it, vi } from 'vitest';
import type { Kept } from '../src/app/keepsakes.ts';

it('What was found is saved with the page and comes back, also where the browser keeps nothing', async () => {
  const saved: { doc: Kept | null } = { doc: { since: 0, ids: ['reach-mile-4'] } };
  vi.useFakeTimers();
  vi.stubGlobal('localStorage', { getItem: () => { throw new Error('not in this frame'); }, setItem: () => { throw new Error('not in this frame'); } });
  vi.stubGlobal('claude', { use: () => Promise.resolve({ doc: () => ({ get: () => Promise.resolve({ exists: saved.doc !== null, data: () => saved.doc }), set: (what: Kept) => Promise.resolve(void (saved.doc = what)) }) }) });
  const { Keepsakes } = await import('../src/app/keepsakes.ts');
  const store = new Keepsakes(), more = vi.fn();
  store.onMore = more;
  await vi.advanceTimersByTimeAsync(10);
  expect(more).toHaveBeenCalledWith(['reach-mile-4']);
  store.add('force-mile-0');
  await vi.advanceTimersByTimeAsync(5000);
  expect(saved.doc?.ids.toSorted()).toEqual(['force-mile-0', 'reach-mile-4']);
  store.startOver();
  await vi.advanceTimersByTimeAsync(5000);
  expect(saved.doc?.ids).toEqual([]);
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
