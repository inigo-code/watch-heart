// Trashing a show's viewing: when nothing of the show is left, it leaves Watching (afterTrash).
import assert from 'node:assert/strict';
import { test } from 'node:test';

const { afterTrash, newTrack } = await import('@/lib/tracking');

type Item = Parameters<typeof afterTrash>[0];
const item = (addedAt: number, startedAt: number | null): Item =>
  ({ id: 'w1', addedAt, track: startedAt === null ? undefined : newTrack(startedAt) }) as unknown as Item;

test('a show still with ticks or another viewing stays', () => {
  assert.equal(afterTrash(item(1000, 1000), 2, 0), 'keep');
  assert.equal(afterTrash(item(1000, 1000), 0, 1), 'keep');
});

test('a show tracked only because it was logged leaves the watchlist', () => {
  assert.equal(afterTrash(item(1000, 1003), 0, 0), 'remove');
});

test('a show that was on the watchlist before goes back to To watch', () => {
  assert.equal(afterTrash(item(1000, 1000 + 86_400_000), 0, 0), 'untrack');
});

test('an untracked item is left alone', () => {
  assert.equal(afterTrash(item(1000, null), 0, 0), 'keep');
});
