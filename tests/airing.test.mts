// An episode whose day has come counts as out, even before TMDB moves it from "next" to "last".
import assert from 'node:assert/strict';
import { test } from 'node:test';

process.env.TZ = 'Asia/Kolkata';

const { counts, nextUp, nextAiring, latestAired, settle, continueWatching, wantsCheck } = await import('@/lib/tracking');
const { dayWord, onDate, isoDate } = await import('@/lib/dates');

type Track = Parameters<typeof counts>[0];

const TODAY = '2026-12-04';
const twentyTwo = Object.fromEntries(Array.from({ length: 22 }, (_, i) => [`s1e${i + 1}`, '2026-11-20']));

// The Exiled Heavy Knight: TMDB still says E22 is the last out and E23 is next, dated yesterday.
const knight = (over: Partial<Track> = {}): Track => ({
  status: 'watching',
  seen: twentyTwo,
  seasons: [{ n: 1, count: 26 }],
  lastAired: { season: 1, number: 22 },
  nextAir: { season: 1, number: 23, date: '2026-12-03' },
  ended: false,
  checkedAt: 0,
  startedAt: 0,
  ...over,
});

test('an episode dated yesterday is out and up next', () => {
  const t = knight();
  assert.deepEqual(latestAired(t, TODAY), { season: 1, number: 23 });
  assert.deepEqual(nextUp(t, TODAY), { season: 1, number: 23 });
  assert.deepEqual(counts(t, TODAY), { aired: 23, seen: 22, total: 26, left: 1 });
  assert.equal(nextAiring(t, TODAY), null, 'nothing still to air is dated');
});

test('an episode dated today counts as out, one dated tomorrow does not', () => {
  assert.equal(counts(knight({ nextAir: { season: 1, number: 23, date: TODAY } }), TODAY).aired, 23);
  const later = knight({ nextAir: { season: 1, number: 23, date: '2026-12-05' } });
  assert.equal(counts(later, TODAY).aired, 22);
  assert.equal(nextUp(later, TODAY), null);
  assert.deepEqual(nextAiring(later, TODAY), { season: 1, number: 23, date: '2026-12-05' });
});

test('the dated list in your time zone moves on too', () => {
  const t = knight({
    upcoming: [
      { season: 1, number: 23, date: '2026-12-03' },
      { season: 1, number: 24, date: '2026-12-10' },
    ],
  });
  assert.equal(counts(t, TODAY).aired, 23);
  assert.deepEqual(nextAiring(t, TODAY), { season: 1, number: 24, date: '2026-12-10' });
});

test('caught up on a passed episode stays watching, and Coming back goes by the next dated one', () => {
  const seen = { ...twentyTwo, s1e23: '2026-12-04' };
  const t = knight({ seen, upcoming: [{ season: 1, number: 23, date: '2026-12-03' }, { season: 1, number: 24, date: '2026-12-10' }] });
  assert.equal(settle(t, TODAY).status, 'watching');
  const w = (track: Track, id: string) => ({ id, track }) as unknown as Parameters<typeof continueWatching>[0][number];
  const soon = knight({ seen, nextAir: { season: 1, number: 23, date: '2026-12-02' }, upcoming: [{ season: 1, number: 24, date: '2026-12-06' }] });
  const groups = continueWatching([w(t, 'later'), w(soon, 'soon')], TODAY);
  assert.deepEqual(groups.comingBack.map((x) => x.id), ['soon', 'later']);
});

test('a show is looked up again once its dated episode’s day comes', () => {
  const HOUR = 60 * 60 * 1000;
  const now = Date.parse('2026-12-04T09:00:00+05:30');
  const checkedBefore = knight({ checkedAt: Date.parse('2026-12-02T20:00:00+05:30') });
  assert.equal(wantsCheck(checkedBefore, now, 48 * HOUR), true);
  const checkedSince = knight({ checkedAt: Date.parse('2026-12-03T08:00:00+05:30') });
  assert.equal(wantsCheck(checkedSince, now, 48 * HOUR), false, 'not again and again when TMDB is slow');
  assert.equal(wantsCheck(knight({ nextAir: null, checkedAt: now - HOUR }), now, 48 * HOUR), false);
});

test('days read right in the middle of a sentence', () => {
  const day = (n: number) => isoDate(new Date(Date.now() + n * 24 * 60 * 60 * 1000));
  assert.equal(onDate(day(0)), 'today');
  assert.equal(onDate(day(-1)), 'yesterday');
  assert.equal(onDate(day(1)), 'tomorrow');
  assert.match(onDate('2026-10-25'), /^on Sun 25 Oct 2026$/);
  assert.equal(dayWord(day(1)), 'tomorrow');
  assert.equal(dayWord('2026-10-25'), 'Sun 25 Oct 2026');
});
